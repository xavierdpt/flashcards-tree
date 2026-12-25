// What the sources study (shared/evidence.js): storing it, the choices of the filters, the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';
import { EVIDENCE, SUBJECTS } from '../shared/evidence.js';
import { LABELS } from '../shared/labels.js';

const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };

const sandbox = {};
vm.runInNewContext(fs.readFileSync(new URL('../server/site/evidence.js', import.meta.url), 'utf8'), sandbox);
const { matches } = sandbox.FcEvidence;

test('filter: every use case; a document nobody looked at is neither in nor out', () => {
  const docs = ['humans', 'humans animals', 'animals', 'animals lab', 'lab', 'none', 'synthesis', ''];
  const find = (wanted, answer = true) => docs.filter((d) => matches(d, wanted) === answer);
  const [w, o] = ['with', 'without'];
  assert.deepEqual(find({}), docs);
  assert.deepEqual(find({ humans: w }), ['humans', 'humans animals']);
  assert.deepEqual(find({ humans: w }, null), ['']);
  assert.deepEqual(find({ humans: w, animals: o }), ['humans']);
  assert.deepEqual(find({ humans: w, animals: w }), ['humans animals']);
  assert.deepEqual(find({ humans: o, animals: w }), ['animals', 'animals lab']);
  assert.deepEqual(find({ humans: o, animals: o }), ['lab', 'none', 'synthesis']);
  assert.deepEqual(find({ humans: o, animals: o, lab: o, synthesis: o }), ['none']);
  for (const l of Object.values(LABELS)) {
    assert.deepEqual(Object.keys(l.evidenceNames), EVIDENCE);
    assert.deepEqual(Object.keys(l.subjects), SUBJECTS);
  }
});

test('sources: subjects stored in one order, refused when they make no sense; several at once; an old database gets the column', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-subjects-')), 'x.db');
  let fc = new FlashcardsTree(file, { imageDir: null, toolsDir: null, sceneDir: null });
  const add = (n, over) => runOp(fc, 'add_source', { title: `S${n}`, url: `https://example.org/${n}`, ...over });
  const a = await add(1);
  assert.equal(a.subjects, null);
  assert.deepEqual((await add(2, { subjects: ['lab', 'humans'] })).subjects, ['humans', 'lab']);
  for (const bad of [[], ['none', 'humans'], ['synthesis', 'lab'], ['mice']]) {
    assert.match(await acode(runOp(fc, 'update_source', { id: a.id, subjects: bad })), /INVALID/, String(bad));
  }
  assert.deepEqual((await runOp(fc, 'find_sources', { no_subjects: true })).map((s) => s.id), [a.id]);
  const b = await add(3), c = await add(4);
  assert.deepEqual(await runOp(fc, 'set_subjects', { sources: [{ ids: [a.id, b.id], subjects: ['synthesis'] }, { ids: [c.id], subjects: ['none'] }] }), { set: 3, left: 0 });
  assert.equal(await acode(runOp(fc, 'set_subjects', { sources: [{ ids: [a.id, 99], subjects: null }] })), 'NOT_FOUND');
  assert.deepEqual(fc.getSource(a.id).subjects, ['synthesis']); // nothing was written
  assert.equal((await runOp(fc, 'update_source', { id: a.id, subjects: null })).subjects, null);
  fc.db.exec('ALTER TABLE sources DROP COLUMN subjects');
  fc.close();
  fc = new FlashcardsTree(file, { imageDir: null, toolsDir: null, sceneDir: null });
  assert.equal(fc.getSource(c.id).subjects, null);
  fc.close();
});

test('site: references.html filters on it, the search does not, and each source shows it', () => {
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'], cards: [1, 2, 3].map((i) => ({ question: `Q${i}?`, short_answer: 'A' })) }).id;
  const [one, two] = fc.cardsOf(deck).map((c) => c.id);
  const src = (n, subjects) => fc.addSource({ title: `S${n}`, url: `https://example.org/${n}`, subjects }).id;
  const [h, a, u] = [src(1, ['humans']), src(2, ['animals', 'lab']), src(3, null)];
  for (const [card, source] of [[one, h], [one, u], [two, a]]) fc.cite({ cardId: card, sourceId: source, stance: 'supports', justification: 'j' });
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-evidence-')), 'site');
  exportSite(fc, dir);
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const refs = read('references.html');
  assert.match(refs, new RegExp(`id="source-${a}" data-subjects="animals lab">.*<span class="kind subjects">animals \\+ lab</span>`));
  assert.match(refs, new RegExp(`id="source-${u}" data-subjects="">.*<span class="kind subjects unclassified">not classified yet</span>`));
  assert.match(refs, /<label>Humans <select data-evidence="humans"><option value="">any<\/option><option value="with">with</);
  assert.doesNotMatch(read('search.html') + read('data/search.json'), /evidence|humans/);
  assert.deepEqual(JSON.parse(read(`data/decks/${deck}.json`)).cards[0].references.map((r) => r.subjects), [['humans'], undefined]);
});
