// Warnings on cards ("this is not medical advice"), and what a complete fact check records.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';

const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-advice-'));
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null, fulltextDir: path.join(dir, 'fulltexts') });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = (lang) => fc.createNode({ parentId: root, kind: 'deck', title: `D${lang}`, lang, tags: ['t'], cards: [1, 2, 3].map((i) => ({ question: `${i}?`, short_answer: 'A' })) }).id;
  const [en, fr] = [deck('en'), deck('fr')];
  return { dir, fc, en, fr, cards: fc.cardsOf(en).map((c) => c.id), op: (name, a = {}) => runOp(fc, name, a) };
}

test('kinds: some to begin with, others added or changed as data', async () => {
  const { op, cards } = setup();
  assert.deepEqual((await op('list_advice')).map((k) => k.code), ['financial', 'legal', 'medical', 'safety']);
  assert.equal(await acode(op('set_advice', { ids: cards, advice: ['veterinary'] })), 'INVALID_ADVICE');
  await op('define_advice', { code: 'veterinary', texts: { en: 'Ask a vet.' } });
  assert.deepEqual(await op('define_advice', { code: 'veterinary', texts: { en: 'Not for animals. ', fr: 'x' } }), { code: 'veterinary', texts: { en: 'Not for animals.', fr: 'x' }, cards: 0 });
  await op('set_advice', { ids: cards, advice: ['veterinary', 'medical'] });
  assert.equal((await op('list_advice')).find((k) => k.code === 'veterinary').cards, 3);
  for (const bad of [{ code: 'none', texts: { en: 'x' } }, { code: 'Bad Code', texts: { en: 'x' } }, { code: 'ok', texts: { fr: 'x' } }, { code: 'ok', texts: { en: 'x'.repeat(301) } }]) {
    assert.equal(await acode(op('define_advice', bad)), 'INVALID_ADVICE');
  }
});

test('cards: "none needed" is not "nobody looked"; replaced, cleared; no new version', async () => {
  const { fc, op, en, cards: [a, b, c] } = setup();
  const seen = () => fc.getNode(en).cards.map((x) => x.advice);
  await op('set_advice', { ids: [a], advice: ['medical', 'legal', 'medical'] });
  await op('set_advice', { ids: [b], advice: [] });
  assert.deepEqual(seen(), [['legal', 'medical'], [], undefined]);
  await op('set_advice', { ids: [a], advice: ['medical'] });
  await op('set_advice', { ids: [b], advice: null });
  assert.deepEqual(seen(), [['medical'], undefined, undefined]);
  assert.equal(fc.getNode(en).cards[0].version, 1);
  assert.equal(await acode(op('set_advice', { ids: [a, 999], advice: [] })), 'NOT_FOUND');
  assert.deepEqual(seen()[0], ['medical']); // nothing was written
  assert.throws(() => fc.db.prepare("INSERT INTO card_advice(card_id, kind) VALUES (?, 'none')").run(a), /INVALID_ADVICE/);
  fc.deleteCards([a, c]);
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_advice').pluck().get(), 0);
});

test('fact check: the warnings are required, and what is still missing is told; the gaps of the older checks', async () => {
  const { dir, fc, op, cards: [a, b] } = setup();
  const s = fc.addSource({ title: 'S', url: 'https://example.org/' }).id;
  for (const card of [a, b]) fc.cite({ cardId: card, sourceId: s, stance: 'supports', justification: 'j' });
  const record = (over) => op('record_fact_check', { card_id: a, verdict: 'confirmed', summary: 's', reason: 'r', ...over });
  assert.equal(await acode(record()), 'INVALID_INPUT');
  assert.deepEqual((await record({ advice: ['medical'] })).missing, ['quotes', `subjects of source ${s}`]);
  assert.equal(await acode(record({ advice: ['nothing'] })), 'INVALID_ADVICE');
  fc.recordFactCheck({ cardId: b, verdict: 'confirmed', summary: 's', reason: 'r' }); // as before the warnings existed
  assert.deepEqual((await op('fact_check_gaps')).without, { advice: 1, quotes: 2, subjects: 2 });
  await op('set_subjects', { sources: [{ ids: [s], subjects: ['humans'] }] });
  fs.writeFileSync(path.join(dir, 'x.txt'), 'some words');
  await op('quote', { card_id: a, source_id: s, quotes: [{ start: 'some words', origin: 'abstract' }], file: path.join(dir, 'x.txt') });
  assert.equal((await record({ advice: [] })).missing, undefined);
  const gaps = await op('fact_check_gaps', { count: 9 });
  assert.deepEqual([gaps.fact_checked, gaps.incomplete, gaps.cards.map((c) => [c.id, c.missing])], [2, 1, [[b, ['advice', 'quotes']]]]);
});

test('site: the warning in the language of the card, and nothing for the others', async () => {
  const { dir, fc, op, en, fr, cards: [a, b] } = setup();
  await op('set_advice', { ids: [a, fc.cardsOf(fr)[0].id], advice: ['medical'] });
  await op('set_advice', { ids: [b], advice: [] });
  await op('define_advice', { code: 'odd', texts: { en: 'Only in English.' } });
  await op('set_advice', { ids: [fc.cardsOf(fr)[1].id], advice: ['odd'] });
  exportSite(fc, path.join(dir, 'site'));
  const cards = (d) => JSON.parse(fs.readFileSync(path.join(dir, 'site', 'data', 'decks', `${d}.json`), 'utf8')).cards.map((c) => c.advice?.[0]);
  assert.match(cards(en)[0], /^This is not medical advice/);
  assert.deepEqual(cards(en).slice(1), [undefined, undefined]);
  assert.match(cards(fr)[0], /^Ceci n’est pas un avis médical/);
  assert.equal(cards(fr)[1], 'Only in English.');
});
