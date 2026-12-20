// Bibliographic references and fact-checking (references.md): sources stored once, citations with
// stance and justification, "no source" verdicts, fact-check verdicts, candidates and checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree, normalizeDoi } from '../server/db.js';
import { citeHtml, exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';

const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };

function setup() {
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({
    parentId: root, kind: 'deck', title: 'Deck', tags: ['t'],
    cards: [1, 2, 3, 4].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}`, explanation: `E${i}` })),
  }).id;
  const ids = fc.cardsOf(deck).map((c) => c.id);
  const src = (over = {}) => fc.addSource({ title: 'A study', venue: 'Some Journal', year: 2020, url: 'https://example.org/a', ...over }).id;
  return { fc, deck, ids, src };
}

test('sources: stored once by url or doi, doi normalized, url from doi', () => {
  const { fc, src } = setup();
  const a = src({ doi: 'https://doi.org/10.1000/ABC' });
  assert.equal(fc._source(a).doi, '10.1000/abc');
  assert.equal(code(() => src()), 'SOURCE_EXISTS');
  assert.equal(code(() => src({ url: 'https://example.org/b', doi: 'doi:10.1000/abc' })), 'SOURCE_EXISTS');
  const b = fc.addSource({ title: 'B', doi: '10.2000/x' });
  assert.equal(fc._source(b.id).url, 'https://doi.org/10.2000/x');
  assert.equal(code(() => fc.addSource({ title: 'C' })), 'INVALID_SOURCE');
  assert.equal(code(() => fc.addSource({ title: 'C', url: 'ftp://x' })), 'INVALID_SOURCE');
  assert.equal(code(() => fc.addSource({ title: '  ', url: 'https://c' })), 'INVALID_SOURCE');
  assert.equal(code(() => fc.addSource({ title: 'x'.repeat(501), url: 'https://c' })), 'SOURCE_TOO_LARGE');
  assert.equal(code(() => fc.updateSource(b.id, { url: 'https://example.org/a' })), 'SOURCE_EXISTS');
  assert.equal(fc.updateSource(b.id, { venue: 'J', doi: null }).doi, null);
  assert.equal(code(() => normalizeDoi('abc')), 'INVALID_SOURCE');
  assert.deepEqual(fc.findSources('journal').map((s) => s.id), [a]);
  assert.equal(fc.findSources().length, 2);
});

test('citations: stance, justification, one source on several cards, get_source lists them', () => {
  const { fc, ids, src } = setup();
  const s = src();
  fc.cite({ cardId: ids[0], sourceId: s, stance: 'supports', justification: 'shows it' });
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'nuances', justification: 'only in adults', locator: 'table 2' });
  assert.equal(code(() => fc.cite({ cardId: ids[2], sourceId: s, stance: 'maybe', justification: 'x' })), 'INVALID_STANCE');
  assert.equal(code(() => fc.cite({ cardId: ids[2], sourceId: s, stance: 'supports', justification: ' ' })), 'INVALID_CITATION');
  assert.equal(code(() => fc.cite({ cardId: ids[2], sourceId: s, stance: 'supports', justification: 'x'.repeat(1001) })), 'JUSTIFICATION_TOO_LARGE');
  const got = fc.getSource(s);
  assert.deepEqual(got.cards.map((c) => [c.card_id, c.stance]), [[ids[0], 'supports'], [ids[1], 'nuances']]);
  assert.equal(got.cards[0].deck, 'Root > Deck');
  assert.deepEqual(got.cited_by, { supports: 1, nuances: 1 });
  // re-citing replaces
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'supports', justification: 'better' });
  assert.equal(fc.getSource(s).cards[1].justification, 'better');
  // get_node shows citations
  const node = fc.getNode(fc._card(ids[0]).deck_id);
  assert.equal(node.cards[0].citations[0].title, 'A study');
  assert.equal(node.cards[2].citations, undefined);
  assert.equal(code(() => fc.deleteSource(s)), 'SOURCE_CITED');
  fc.uncite(ids[0], s); fc.uncite(ids[1], s);
  assert.deepEqual(fc.deleteSource(s), { deleted: s });
});

test('fact check needs a supporting or nuancing source; the last one cannot be removed', () => {
  const { fc, ids, src } = setup();
  const s1 = src();
  const s2 = src({ url: 'https://example.org/2' });
  fc.cite({ cardId: ids[0], sourceId: s1, stance: 'contradicts', justification: 'finds no effect' });
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 'searched both ways' })), 'SOURCE_REQUIRED');
  assert.ok(fc.check().problems.some((p) => p.includes(`card ${ids[0]} is cited only by contradicting`)));
  fc.cite({ cardId: ids[0], sourceId: s2, stance: 'supports', justification: 'finds an effect' });
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: ' ' })), 'INVALID_FACT_CHECK');
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'ok', summary: 's' })), 'INVALID_VERDICT');
  const r = fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 'for: "x effect"; against: "x no effect"' });
  assert.equal(r.verdict, 'confirmed');
  assert.equal(code(() => fc.uncite(ids[0], s2)), 'SOURCE_REQUIRED');
  assert.equal(code(() => fc.cite({ cardId: ids[0], sourceId: s2, stance: 'contradicts', justification: 'x' })), 'SOURCE_REQUIRED');
  fc.uncite(ids[0], s1); // a contradicting source can go
  assert.deepEqual(fc.check().problems, []);
  // the triggers hold even for raw writes
  assert.throws(() => fc.db.prepare("INSERT INTO card_fact_check(card_id, verdict, summary, card_hash) VALUES (?, 'confirmed', 's', 'h')").run(ids[1]), /SOURCE_REQUIRED/);
  fc.resetFactCheck([ids[0]]);
  fc.uncite(ids[0], s2);
});

test('an edited card is flagged stale; deleting a card drops its citations and verdict', () => {
  const { fc, ids, src } = setup();
  const s = src();
  fc.cite({ cardId: ids[0], sourceId: s, stance: 'supports', justification: 'yes' });
  fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 's' });
  assert.deepEqual(fc.check().warnings.filter((w) => w.includes('fact check')), []);
  fc.updateCard(ids[0], { short_answer: 'changed' });
  assert.ok(fc.check().warnings.some((w) => w.includes(`card ${ids[0]} changed since its fact check`)));
  assert.equal(fc.getNode(fc._card(ids[0]).deck_id).cards[0].fact_check.stale, true);
  fc.recordFactCheck({ cardId: ids[0], verdict: 'corrected', summary: 's2' });
  assert.equal(fc.getNode(fc._card(ids[0]).deck_id).cards[0].fact_check.stale, undefined);
  fc.deleteCards([ids[0]]);
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_sources').pluck().get(), 0);
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_fact_check').pluck().get(), 0);
  assert.ok(fc.check().warnings.some((w) => w.includes(`source ${s} `) && w.includes('cited by no card')));
});

test('candidates leave out "no source" and fact-checked cards; marks exclude citations', () => {
  const { fc, ids, src } = setup();
  const s = src();
  fc.markNoSource([ids[0]], 'definition');
  assert.equal(code(() => fc.cite({ cardId: ids[0], sourceId: s, stance: 'supports', justification: 'x' })), 'NO_SOURCE_MARKED');
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'supports', justification: 'x' });
  assert.equal(code(() => fc.markNoSource([ids[1]])), 'HAS_SOURCES');
  fc.recordFactCheck({ cardId: ids[1], verdict: 'confirmed', summary: 's' });
  fc.cite({ cardId: ids[2], sourceId: s, stance: 'nuances', justification: 'x' });
  const c = fc.sourceCandidates(50);
  assert.deepEqual(c.cards.map((x) => x.id).sort((a, b) => a - b), [ids[2], ids[3]]);
  assert.equal(c.cards.find((x) => x.id === ids[2]).citations.length, 1);
  assert.deepEqual(c.stats, { cards: 4, checked: 1, no_source: 1, in_progress: 1, unreviewed: 1, sources: 1, citations: 2 });
  assert.ok(fc.check().warnings.some((w) => w.includes(`card ${ids[2]} has citations but no fact-check verdict`)));
  assert.deepEqual(fc.unmarkNoSource([ids[0], ids[3]]), { unmarked: [ids[0]], not_marked: [ids[3]], stats: fc.sourceStats() });
  assert.equal(fc.getNode(fc._card(ids[0]).deck_id).cards[0].no_source, undefined);
});

test('ops: the tools validate their input and run', async () => {
  const { fc, ids } = setup();
  const s = await runOp(fc, 'add_source', { title: 'Guide', venue: 'WHO', year: 2023, url: 'https://who.int/g', kind: 'guideline' });
  assert.equal(s.kind, 'guideline');
  assert.equal(await acode(runOp(fc, 'add_source', { title: 'X', url: 'https://x', kind: 'blog' })), 'INVALID_INPUT');
  await runOp(fc, 'cite', { card_id: ids[0], source_id: s.id, stance: 'supports', justification: 'states it' });
  await runOp(fc, 'record_fact_check', { card_id: ids[0], verdict: 'confirmed', summary: 'both ways' });
  await runOp(fc, 'mark_no_source', { ids: [ids[1]], reason: 'vocabulary' });
  const c = await runOp(fc, 'source_candidates', { count: 10 });
  assert.equal(c.cards.length, 2);
  assert.equal((await runOp(fc, 'get_source', { id: s.id })).cards.length, 1);
  assert.equal((await runOp(fc, 'find_sources', {})).length, 1);
  assert.equal((await runOp(fc, 'update_source', { id: s.id, year: 2024 })).year, 2024);
  assert.deepEqual((await runOp(fc, 'reset_fact_check', { ids: [ids[0]] })).reset, [ids[0]]);
  await runOp(fc, 'uncite', { card_id: ids[0], source_id: s.id });
  await runOp(fc, 'unmark_no_source', { ids: [ids[1]] });
  assert.deepEqual(await runOp(fc, 'delete_source', { id: s.id }), { deleted: s.id });
});

test('find_sources with include_cards lists the citing cards with their deck path', () => {
  const { fc, ids, src } = setup();
  const s = src();
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'contradicts', justification: 'no' });
  fc.cite({ cardId: ids[0], sourceId: s, stance: 'supports', justification: 'yes' });
  const [got] = fc.findSources('', 10, { includeCards: true });
  assert.deepEqual(got.cards.map((c) => [c.card_id, c.stance, c.deck]), [[ids[0], 'supports', 'Root > Deck'], [ids[1], 'contradicts', 'Root > Deck']]);
  assert.equal(fc.findSources('')[0].cards, undefined);
});

test('site: references under the cards, references.html, header link only when something is cited', () => {
  const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-refs-')), 'site');
  const { fc, deck, ids, src } = setup();
  let dir = tmp();
  exportSite(fc, dir);
  assert.ok(!fs.existsSync(path.join(dir, 'references.html')));
  assert.ok(!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('references.html'));

  const s = src({ title: 'Trial <A>', venue: 'J & B' });
  src({ url: 'https://example.org/unused', title: 'Unused' });
  fc.cite({ cardId: ids[0], sourceId: s, stance: 'nuances', justification: 'Only *adults*', locator: 'p. 3' });
  dir = tmp();
  const r = exportSite(fc, dir);
  assert.equal(r.sources, 1);
  const json = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'decks', `${deck}.json`), 'utf8'));
  const ref = json.cards[0].references[0];
  assert.equal(ref.stance, 'nuances');
  assert.equal(ref.source, s);
  assert.equal(ref.cite, 'J &amp; B, <a href="https://example.org/a" rel="noopener">Trial &lt;A&gt;</a>, 2020');
  assert.match(ref.justification, /<em>adults<\/em>/);
  assert.equal(ref.locator, 'p. 3');
  assert.equal(json.cards[1].references, undefined);
  const refs = fs.readFileSync(path.join(dir, 'references.html'), 'utf8');
  assert.match(refs, new RegExp(`id="source-${s}"`));
  assert.ok(refs.includes(`#card-${ids[0]}"`));
  assert.ok(!refs.includes('Unused'));
  assert.ok(fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('href="references.html"'));
  assert.equal(citeHtml({ url: 'https://x', title: 'T', venue: '', year: null }), '<a href="https://x" rel="noopener">T</a>');
});

test('candidates can be drawn from some subtrees only', () => {
  const { fc, ids } = setup();
  const root = fc.root().id;
  const cat = fc.createNode({ parentId: root, kind: 'category', title: 'Cat' }).id;
  const other = fc.createNode({ parentId: cat, kind: 'deck', title: 'Other', tags: ['o'],
    cards: [{ question: 'O1?', short_answer: 'o1' }, { question: 'O2?', short_answer: 'o2' }] }).id;
  const otherIds = fc.cardsOf(other).map((c) => c.id);
  fc.markNoSource([otherIds[0]], 'definition');
  const c = fc.sourceCandidates(50, { rootIds: [cat] });
  assert.deepEqual(c.cards.map((x) => x.id), [otherIds[1]]);
  assert.deepEqual(c.stats.scope, { root_ids: [cat], cards: 2, checked: 0, no_source: 1, in_progress: 0, unreviewed: 1 });
  assert.equal(c.stats.cards, 6);
  const d = fc.sourceCandidates(50, { rootIds: [fc._card(ids[0]).deck_id, other] });
  assert.equal(d.cards.length, 5);
  assert.equal(fc.sourceCandidates(50).stats.scope, undefined);
  assert.equal(code(() => fc.sourceCandidates(5, { rootIds: [9999] })), 'NOT_FOUND');
});
