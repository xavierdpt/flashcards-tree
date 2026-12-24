// The collected full texts and their analysis (server/fulltexts.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { runOp } from '../server/ops.js';

const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };
const body = (seed, n = 4000) => `${seed} word `.repeat(Math.ceil(n / (seed.length + 6)));
const article = (title) => `${title}\nMethods\n${body(title, 16000)}\nResults\nfound\nDiscussion\nwell`;

function setup() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-fulltexts-'));
  const pages = path.join(tmp, 'pages');
  fs.mkdirSync(pages);
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null, fulltextDir: path.join(tmp, 'fulltexts') });
  const page = (name, url, text) => { const f = path.join(pages, name); fs.writeFileSync(f, url ? `${url}\n\n${text}` : text); return f; };
  return { fc, pages, page, op: (name, a = {}) => runOp(fc, name, a) };
}

test('fulltexts: add, draw, record, reset; the text is copied', async () => {
  const { fc, page, op } = setup();
  const s = fc.addSource({ title: 'A long enough title for a study of sleep', url: 'https://example.org/a', doi: '10.1000/a' }).id;
  const f = page('a.txt', null, article('A long enough title\n  for a study of sleep'));
  const a = await op('add_fulltext', { file: f });
  assert.deepEqual([a.source.id, a.title, a.status], [s, 'A long enough title for a study of sleep', 'to_analyze']);
  fs.rmSync(f);
  assert.ok(fs.existsSync(a.file));
  const b = await op('add_fulltext', { file: page('b.txt', 'https://example.org/b', body('other')), title: 'Other' });
  assert.deepEqual([b.source, b.url, b.title], [undefined, 'https://example.org/b', 'Other']);

  assert.equal((await op('fulltext_candidates')).fulltexts.length, 1);
  assert.equal((await op('fulltext_candidates', { count: 9 })).fulltexts.length, 2);
  await op('record_fulltext', { id: a.id, outcome: 'analyzed', note: 'two cards corrected' });
  for (let i = 0; i < 5; i++) assert.deepEqual((await op('fulltext_candidates', { count: 9 })).fulltexts.map((x) => x.id), [b.id]);
  await op('record_fulltext', { id: b.id, outcome: 'dismissed', note: 'not an article' });
  assert.deepEqual(await op('fulltext_candidates'), { stats: { fulltexts: 2, analyzed: 1, dismissed: 1, to_analyze: 0 }, fulltexts: [] });
  assert.deepEqual((await op('find_fulltexts', { status: 'analyzed' })).fulltexts.map((x) => x.note), ['two cards corrected']);
  await op('reset_fulltexts', { ids: [b.id] });
  assert.equal((await op('find_fulltexts', { query: 'other', status: 'to_analyze' })).fulltexts[0].note, '');
  assert.equal(await acode(op('record_fulltext', { id: b.id, outcome: 'analyzed', note: 'x', source_id: s })), 'FULLTEXT_EXISTS');
  assert.equal(await acode(op('record_fulltext', { id: 99, outcome: 'analyzed', note: 'x' })), 'NOT_FOUND');

  fs.rmSync(b.file);
  assert.equal((await op('fulltext_candidates')).fulltexts[0].missing, true);
  fc.deleteSource(s);
  assert.equal(fc.db.prepare('SELECT source_id FROM fulltexts WHERE id = ?').pluck().get(a.id), null);
});

test('fulltexts: one per source, address and content; replace puts a better copy to analyse', async () => {
  const { fc, page, op } = setup();
  const s = fc.addSource({ title: 'S', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12/' }).id;
  const a = await op('add_fulltext', { file: page('a.txt', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12', body('one')) });
  assert.equal(a.source.id, s);
  const again = page('b.txt', 'https://elsewhere.org/x', body('two'));
  assert.equal(await acode(op('add_fulltext', { file: again, source_id: s })), 'FULLTEXT_EXISTS');
  assert.equal(await acode(op('add_fulltext', { file: page('c.txt', 'https://elsewhere.org/y', body('one')) })), 'FULLTEXT_EXISTS');
  await op('record_fulltext', { id: a.id, outcome: 'analyzed', note: 'n' });
  const r = await op('add_fulltext', { file: again, source_id: s, replace: true });
  assert.deepEqual([r.id, r.status, r.replaced, r.url], [a.id, 'to_analyze', true, 'https://elsewhere.org/x']);
  assert.match(fs.readFileSync(r.file, 'utf8'), /two word/);
  assert.equal(await acode(op('add_fulltext', { file: page('d.txt', null, '%PDF-1.7 ...') })), 'INVALID_FULLTEXT');
  assert.equal(await acode(op('add_fulltext', { file: page('e.txt', null, 'short') })), 'INVALID_FULLTEXT');
  assert.equal(await acode(op('add_fulltext', { file: 'work/no-such-file.txt' })), 'INVALID_FULLTEXT');
});

test('fulltexts: collect takes the new full texts of a folder only', async () => {
  const { fc, pages, page, op } = setup();
  const web = fc.addSource({ title: 'A short web page', url: 'https://example.org/web', access: 'full_text' }).id;
  const dup = fc.addSource({ title: 'Two copies', url: 'https://example.org/two', doi: '10.1000/two' }).id;
  page('article.txt', 'https://example.org/article', article('Some article that no source has'));
  page('web.txt', 'https://example.org/web/', body('short', 900));
  page('two1.txt', 'https://example.org/two', article('Two copies'));
  page('two2.txt', 'https://doi.org/10.1000/two', `${article('Two copies')} and more`);
  page('pubmed.txt', 'https://pubmed.ncbi.nlm.nih.gov/1/', article('An abstract page'));
  page('abstract.txt', 'https://example.org/abs', body('abstract', 2000));
  page('long.txt', 'https://example.org/long', body('long', 16000));
  const dry = await op('collect_fulltexts', { dir: pages, dry_run: true });
  assert.deepEqual([dry.added.length, dry.stats.fulltexts], [3, 0]);
  const r = await op('collect_fulltexts', { dir: pages });
  assert.deepEqual(r.added.map((x) => x.source_id).sort(), [web, dup, null].sort());
  assert.equal(r.already_there, 1);
  assert.deepEqual(r.doubtful.map((x) => x.url), ['https://example.org/long']);
  await op('add_fulltext', { file: r.doubtful[0].file });
  const next = await op('collect_fulltexts', { dir: pages });
  assert.deepEqual([next.added, next.doubtful, next.stats.fulltexts], [[], [], 4]);
});

test('fulltexts: a source named only in the references is not the source of the text', async () => {
  const { fc, page, op } = setup();
  fc.addSource({ title: 'A long enough title for the article that is cited', url: 'https://example.org/cited', doi: '10.1000/cited' });
  const f = page('citing.txt', 'https://example.org/citing', `Another article\n${body('own', 2000)}\nReferences\nA long enough title for the article that is cited. 10.1000/cited`);
  assert.equal((await op('add_fulltext', { file: f })).source_id, null);
});
