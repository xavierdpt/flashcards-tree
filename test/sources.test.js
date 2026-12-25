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

test('sources: access and the day it was checked, filter, migration of an older database', () => {
  const { fc, deck, ids, src } = setup();
  const a = src();
  assert.deepEqual([fc._source(a).access, fc._source(a).access_checked], ['unknown', null]);
  assert.match(fc.updateSource(a, { access: 'abstract_untried' }).access_checked, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(fc.updateSource(a, { access: 'abstract_paywalled', access_checked: '2026-01-31' }).access_checked, '2026-01-31');
  assert.equal(fc.updateSource(a, { note: 'n' }).access_checked, '2026-01-31');
  assert.equal(code(() => fc.updateSource(a, { access: 'partly' })), 'INVALID_SOURCE');
  assert.equal(code(() => fc.updateSource(a, { access_checked: '2026-02-30' })), 'INVALID_SOURCE');
  const b = src({ url: 'https://example.org/b', access: 'full_text' });
  assert.deepEqual(fc.findSources('', 50, { access: 'full_text' }).map((s) => s.id), [b]);
  assert.deepEqual(fc.findSources('example.org/b', 50, { access: 'abstract_paywalled' }), []);
  assert.equal(fc.findSources().length, 2);
  assert.equal(fc.findSources('', 50, { access: ['full_text', 'abstract_paywalled'] }).length, 2);
  fc.cite({ cardId: ids[0], sourceId: a, stance: 'supports', justification: 'x' });
  assert.deepEqual(fc.findSources('', 50, { rootIds: [deck] }).map((s) => s.id), [a]);
  assert.deepEqual(fc.findSources('', 50, { rootIds: [deck], access: ['full_text'] }), []);
  assert.equal(fc.updateSource(a, { access: 'unknown' }).access_checked, null);

  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-access-')), 'old.db');
  const old = new FlashcardsTree(file);
  const id = old.addSource({ title: 'Old', url: 'https://old.example' }).id;
  old.db.exec('ALTER TABLE sources DROP COLUMN access_checked; ALTER TABLE sources DROP COLUMN access;');
  old.close();
  const again = new FlashcardsTree(file);
  assert.deepEqual([again._source(id).title, again._source(id).access], ['Old', 'unknown']);
  assert.throws(() => again.db.prepare("UPDATE sources SET access = 'x'").run(), /CHECK/);
  again.close();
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
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 'searched both ways', reason: 'r' })), 'SOURCE_REQUIRED');
  assert.ok(fc.check().problems.some((p) => p.includes(`card ${ids[0]} is cited only by contradicting`)));
  fc.cite({ cardId: ids[0], sourceId: s2, stance: 'supports', justification: 'finds an effect' });
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: ' ', reason: 'r' })), 'INVALID_FACT_CHECK');
  assert.equal(code(() => fc.recordFactCheck({ cardId: ids[0], verdict: 'ok', summary: 's', reason: 'r' })), 'INVALID_VERDICT');
  const r = fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 'for: "x effect"; against: "x no effect"', reason: 'r' });
  assert.equal(r.verdict, 'confirmed');
  assert.equal(code(() => fc.uncite(ids[0], s2)), 'SOURCE_REQUIRED');
  assert.equal(code(() => fc.cite({ cardId: ids[0], sourceId: s2, stance: 'contradicts', justification: 'x' })), 'SOURCE_REQUIRED');
  fc.uncite(ids[0], s1, { reason: 'r' }); // a contradicting source can go
  assert.deepEqual(fc.check().problems, []);
  // the triggers hold even for raw writes
  assert.throws(() => fc.db.prepare("INSERT INTO card_fact_check(card_id, verdict, summary, card_hash) VALUES (?, 'confirmed', 's', 'h')").run(ids[1]), /SOURCE_REQUIRED/);
  fc.resetFactCheck([ids[0]], { reason: 'r' });
  fc.uncite(ids[0], s2);
});

test('an edited card is flagged stale; deleting a card drops its citations and verdict', () => {
  const { fc, ids, src } = setup();
  const s = src();
  fc.cite({ cardId: ids[0], sourceId: s, stance: 'supports', justification: 'yes' });
  fc.recordFactCheck({ cardId: ids[0], verdict: 'confirmed', summary: 's', reason: 'r' });
  assert.deepEqual(fc.check().warnings.filter((w) => w.includes('fact check')), []);
  fc.updateCard(ids[0], { short_answer: 'changed' }, { reason: 'r' });
  assert.ok(fc.check().warnings.some((w) => w.includes(`card ${ids[0]} changed since its fact check`)));
  assert.equal(fc.getNode(fc._card(ids[0]).deck_id).cards[0].fact_check.stale, true);
  fc.recordFactCheck({ cardId: ids[0], verdict: 'corrected', summary: 's2', reason: 'r' });
  assert.equal(fc.getNode(fc._card(ids[0]).deck_id).cards[0].fact_check.stale, undefined);
  fc.deleteCards([ids[0]], { reason: 'r' });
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
  fc.recordFactCheck({ cardId: ids[1], verdict: 'confirmed', summary: 's', reason: 'r' });
  fc.cite({ cardId: ids[2], sourceId: s, stance: 'nuances', justification: 'x' });
  const c = fc.sourceCandidates(50);
  assert.deepEqual(c.cards.map((x) => x.id).sort((a, b) => a - b), [ids[2], ids[3]]);
  assert.equal(c.cards.find((x) => x.id === ids[2]).citations.length, 1);
  assert.deepEqual(c.stats, { cards: 4, checked: 1, no_source: 1, in_progress: 1, to_check: 0, unreviewed: 1, sources: 1, citations: 2 });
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
  await runOp(fc, 'record_fact_check', { card_id: ids[0], verdict: 'confirmed', summary: 'both ways', reason: 'r', advice: [] });
  await runOp(fc, 'mark_no_source', { ids: [ids[1]], reason: 'vocabulary' });
  const c = await runOp(fc, 'source_candidates', { count: 10 });
  assert.equal(c.cards.length, 2);
  assert.equal((await runOp(fc, 'get_source', { id: s.id, include_cards: true })).cards.length, 1);
  const alone = await runOp(fc, 'get_source', { id: s.id, include_cards: false });
  assert.equal(alone.cards, undefined);
  assert.deepEqual(alone.cited_by, { supports: 1 });
  assert.equal(await acode(runOp(fc, 'get_source', { id: s.id })), 'INVALID_INPUT'); // include_cards has no default
  assert.equal((await runOp(fc, 'find_sources', {})).length, 1);
  assert.equal((await runOp(fc, 'update_source', { id: s.id, year: 2024 })).year, 2024);
  assert.deepEqual((await runOp(fc, 'reset_fact_check', { ids: [ids[0]], reason: 'r' })).reset, [ids[0]]);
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
  assert.deepEqual(c.stats.scope, { root_ids: [cat], cards: 2, checked: 0, no_source: 1, in_progress: 0, to_check: 0, unreviewed: 1 });
  assert.equal(c.stats.cards, 6);
  const d = fc.sourceCandidates(50, { rootIds: [fc._card(ids[0]).deck_id, other] });
  assert.equal(d.cards.length, 5);
  assert.equal(fc.sourceCandidates(50).stats.scope, undefined);
  assert.equal(code(() => fc.sourceCandidates(5, { rootIds: [9999] })), 'NOT_FOUND');
});

test('"to be fact-checked" marks: exclusive with "no source" and verdicts, drawn on request', async () => {
  const { fc, deck, ids, src } = setup();
  const s = src();
  const card = (i) => fc.getNode(deck).cards[i];
  fc.markNoSource([ids[0]], 'definition');
  await runOp(fc, 'mark_to_check', { ids: [ids[0], ids[1]], reason: 'health claim' });
  assert.equal(card(0).to_check, 'health claim');
  assert.equal(card(0).no_source, undefined);
  assert.equal(fc.sourceStats().to_check, 2);
  assert.equal(fc.sourceStats().unreviewed, 2);
  const drawn = await runOp(fc, 'source_candidates', { count: 10, to_check: true });
  assert.deepEqual(drawn.cards.map((c) => c.id).sort((a, b) => a - b), [ids[0], ids[1]]);
  assert.equal(drawn.cards[0].to_check, 'health claim');
  assert.equal(fc.sourceCandidates(10).cards.length, 4);

  fc.markNoSource([ids[0]]);
  assert.equal(card(0).to_check, undefined);

  // citing keeps the mark, the verdict removes it, a reset puts it back
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'supports', justification: 'x' });
  assert.equal(card(1).to_check, 'health claim');
  assert.deepEqual([fc.sourceStats().in_progress, fc.sourceStats().to_check, fc.sourceStats().unreviewed], [1, 0, 2]);
  fc.recordFactCheck({ cardId: ids[1], verdict: 'confirmed', summary: 's', reason: 'r' });
  assert.equal(card(1).to_check, undefined);
  assert.equal(code(() => fc.markToCheck([ids[1]])), 'ALREADY_CHECKED');
  assert.deepEqual(fc.check().problems, []);
  fc.resetFactCheck([ids[1], ids[2]], { reason: 'r' });
  assert.ok(card(1).to_check);
  assert.equal(card(2).to_check, undefined); // it was not checked
  const r = await runOp(fc, 'unmark_to_check', { ids: [ids[1], ids[2]] });
  assert.deepEqual([r.unmarked, r.not_marked], [[ids[1]], [ids[2]]]);
  assert.equal(code(() => fc.markToCheck([9999])), 'NOT_FOUND');
});

test('site: the cards fact-checked, to be, or needing no check say so, and each deck counts them; the others say nothing', () => {
  const { fc, deck, ids, src } = setup();
  const s = src();
  const out = () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-check-')), 'site');
    exportSite(fc, dir);
    return {
      flags: JSON.parse(fs.readFileSync(path.join(dir, 'data', 'decks', `${deck}.json`), 'utf8')).cards.map((c) => c.state),
      page: fs.readFileSync(path.join(dir, `${deck}-deck.html`), 'utf8'),
      search: fs.readFileSync(path.join(dir, 'search.html'), 'utf8'),
      checked: JSON.parse(fs.readFileSync(path.join(dir, 'data', 'search.json'), 'utf8')).cards.filter((c) => c.checked).map((c) => c.id),
    };
  };
  fc.cite({ cardId: ids[1], sourceId: s, stance: 'supports', justification: 'x' });
  assert.deepEqual(out().checked, []); // cited, but no verdict yet
  fc.recordFactCheck({ cardId: ids[1], verdict: 'confirmed', summary: 's', reason: 'r' });
  let r = out();
  assert.deepEqual(r.checked, [ids[1]]); // the "Fact-checked only" filter of the search
  assert.match(r.search, /data-filter="checked"> Fact-checked only/);
  assert.deepEqual(r.flags, [undefined, 'checked', undefined, undefined]);
  assert.match(r.page, /Fact-checked<\/span> 1<\/span><\/p>/);
  fc.markToCheck([ids[0]]);
  fc.markNoSource([ids[2]], 'definition');
  fc.updateCard(ids[1], { short_answer: 'changed' }, { reason: 'r' });
  r = out();
  assert.deepEqual(r.flags, ['to_check', 'to_check', 'no_check', undefined]);
  assert.deepEqual(r.checked, []);
  assert.match(r.page, /To be fact-checked<\/span> 2</);
  fc.cite({ cardId: ids[3], sourceId: s, stance: 'supports', justification: 'x' }); // a check under way
  assert.equal(out().flags[3], 'to_check');
});

test('cards can be marked "to be fact-checked" as they are created', async () => {
  const { fc, deck } = setup();
  const n = await runOp(fc, 'create_node', { parent_id: fc.root().id, kind: 'deck', title: 'New', tags: ['n'],
    cards: [{ question: 'A?', short_answer: 'a', to_check: 'effect size' }, { question: 'B?', short_answer: 'b' }] });
  assert.deepEqual(n.cards.map((c) => c.to_check), ['effect size', undefined]);
  await runOp(fc, 'add_cards', { deck_id: deck, cards: [{ question: 'C?', short_answer: 'c', to_check: 'dose' }] });
  assert.equal(fc.getNode(deck).cards.at(-1).to_check, 'dose');
  assert.equal(fc.sourceStats().to_check, 2);
});

test('venues: type and category, listed, checked, forgotten with their last source', async () => {
  const { fc, src } = setup();
  const a = src({ venue: 'Gut' });
  const b = src({ venue: 'NICE', url: 'https://example.org/b' });
  src({ venue: '', url: 'https://example.org/c' }); // no venue: nothing to classify
  const warned = () => fc.check().warnings.filter((w) => w.startsWith('venue'));
  assert.equal(warned().length, 2);
  await runOp(fc, 'set_venues', { names: ['NICE'], type: 'institution' });
  const r = await runOp(fc, 'set_venues', { names: ['Gut'], type: 'journal' });
  assert.equal(r.unclassified, 1);
  assert.deepEqual(warned(), ['venue "Gut" has no category: set it (set_venues)']);
  fc.setVenues(['Gut'], 'journal', 'gastroenterology');
  assert.deepEqual(warned(), []);
  assert.deepEqual(await runOp(fc, 'list_venues', {}), [
    { name: 'Gut', type: 'journal', category: 'gastroenterology', sources: 1 },
    { name: 'NICE', type: 'institution', category: null, sources: 1 },
  ]);
  assert.deepEqual(fc.listVenues({ type: 'journal' }).map((v) => v.name), ['Gut']);
  assert.equal(code(() => fc.setVenues(['Gutt'], 'journal')), 'NOT_FOUND');
  assert.equal(code(() => fc.setVenues(['Gut'], 'magazine')), 'INVALID_VENUE');
  assert.equal(code(() => fc.setVenues(['Gut'], 'journal', 'cooking')), 'INVALID_VENUE');
  assert.equal(code(() => fc.setVenues(['NICE'], 'institution', 'nutrition')), 'INVALID_VENUE');
  fc.updateSource(a, { venue: 'BMJ' });
  fc.deleteSource(b);
  assert.equal(fc.db.prepare('SELECT count(*) FROM venues').pluck().get(), 0);
  assert.deepEqual(fc.listVenues({ unclassified: true }).map((v) => v.name), ['BMJ']);
});

test('site: references.html groups the sources by type of publisher, subject and publisher', () => {
  const { fc, ids, src } = setup();
  const add = (n, over) => {
    const id = src({ url: `https://example.org/${n}`, title: `T${n}`, ...over });
    fc.cite({ cardId: ids[0], sourceId: id, stance: 'supports', justification: 'x' });
    return id;
  };
  const old = add(1, { venue: 'The Lancet', year: 1999 });
  const undated = add(2, { venue: 'The Lancet', year: null });
  const recent = add(3, { venue: 'The Lancet', year: 2024, kind: 'meta-analysis', authors: 'Doe <J>' });
  add(4, { venue: 'NICE', access: 'abstract_paywalled' });
  add(5, { venue: 'Unknown press' });
  add(6, { venue: 'Gut' });
  add(7, { venue: 'QJM' });
  add(8, { venue: 'BMJ' });
  fc.setVenues(['The Lancet', 'QJM', 'BMJ'], 'journal', 'general-medicine');
  fc.setVenues(['Gut'], 'journal'); // no subject yet: last of the journals
  fc.setVenues(['NICE'], 'institution');
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-venues-')), 'site');
  exportSite(fc, dir);
  const html = fs.readFileSync(path.join(dir, 'references.html'), 'utf8');
  const order = (...parts) => {
    const at = parts.map((p) => html.indexOf(p));
    assert.ok(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1])), `${parts.join(', ')}: ${at}`);
  };
  order('id="type-journal"', 'id="subject-general-medicine"', '>BMJ<', '>The Lancet<', '>QJM<',
    'id="subject-other"', '>Gut<', 'id="type-institution"', '>NICE<', 'id="type-other"', '>Unknown press<');
  order(`id="source-${recent}"`, `id="source-${old}"`, `id="source-${undated}"`);
  assert.doesNotMatch(html, /id="type-reference"|id="subject-nutrition"/); // empty: not shown
  assert.match(html, /<span class="venue-name">The Lancet<\/span> <span class="count">3<\/span>/);
  assert.match(html, /<a href="#type-journal">Journals<\/a> <span class="count">6<\/span>/);
  assert.match(html, /kind-meta-analysis">meta-analysis</);
  assert.match(html, /Doe &lt;J&gt;/);
  assert.equal(html.match(/class="kind access">abstract only \(paywalled\)</g).length, 1);
  assert.ok(fs.existsSync(path.join(dir, 'assets', 'references.js')));
});
