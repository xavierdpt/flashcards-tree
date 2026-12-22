// HTTP backend: JSON API over the shared operations + the built React app.
//   POST /api/ops/:name   body = operation input  ->  { result } | { error: { code, message } }
//   GET  /api/ops         list of operations
//   GET  /api/cards/:id   { result: { id, deck_id } }, for the viewer's addresses of cards (#card-<id>)
// Read-only: write operations are refused (403). Content is edited only from Claude
// sessions through the MCP / command line tools.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashcardsTree } from './db.js';
import { ops, runOp } from './ops.js';
import { threeBundle } from '../shared/scene.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';

const fc = new FlashcardsTree();
const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/ops', (req, res) => {
  res.json(Object.fromEntries(Object.entries(ops).filter(([, op]) => !op.write && !op.local).map(([k, op]) => [k, op.description])));
});

const STATUS = { NOT_FOUND: 404, UNKNOWN_OP: 404 };

app.post('/api/ops/:name', async (req, res) => {
  if (ops[req.params.name]?.write || ops[req.params.name]?.local) {
    return res.status(403).json({ error: { code: 'READ_ONLY',
      message: 'the web API is read-only: edit content from a Claude session with the MCP / command line tools' } });
  }
  try {
    const result = await runOp(fc, req.params.name, req.body ?? {});
    res.json({ result });
  } catch (e) {
    const status = STATUS[e.code] || (e.code ? 400 : 500);
    res.status(status).json({ error: { code: e.code || 'ERROR', message: e.message } });
  }
});

app.get('/api/cards/:id', (req, res) => {
  const id = Number(req.params.id), deck = Number.isSafeInteger(id) ? fc.deckOfCard(id) : null;
  if (deck == null) return res.status(404).json({ error: { code: 'NOT_FOUND', message: `no card ${req.params.id}` } });
  res.json({ result: { id, deck_id: deck } });
});

// Card illustrations (svg_images.md), shown with <img>; never cached, so a rebuilt image shows at once.
if (fc.imageDir) app.use('/svg', express.static(fc.imageDir, { cacheControl: false, etag: true, setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));

// 3D scenes (three_scenes.md): the scene modules, and three.js for them
if (fc.sceneDir) app.use('/scenes', express.static(fc.sceneDir, { cacheControl: false, setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));
app.get('/three/three.js', (req, res) => res.type('text/javascript').set('Cache-Control', 'no-cache').send(threeBundle()));

const dist = path.join(ROOT, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/|svg\/|scenes\/|three\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, HOST, () => console.log(`flashcards-tree viewer on http://${HOST}:${PORT}`));
