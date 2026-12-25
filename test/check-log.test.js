// The log of the fact-checking: what the triggers of server/db.js write and refuse, and what the site shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { diffParts, publishedLog, readLog, seedLog } from '../server/check-log.js';
import { editClose, editDump, editStart } from '../server/edit-session.js';
import { exportSite } from '../server/export.js';
import { MAX_LOG_SIZE } from '../server/limits.js';
import { runOp } from '../server/ops.js';

const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };
const why = { reason: 'because' };

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-log-'));
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null, editDir: path.join(dir, 'edit') });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'],
    cards: [1, 2, 3].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}`, explanation: 'one two three' })) }).id;
  const ids = fc.cardsOf(deck).map((c) => c.id);
  const source = fc.addSource({ title: 'S', url: 'https://example.org/' }).id;
  const cite = (card, over = {}) => fc.cite({ cardId: card, sourceId: source, stance: 'supports', justification: 'j', ...over });
  const check = (card, verdict = 'confirmed', reason = 'because') => fc.recordFactCheck({ cardId: card, verdict, summary: 'sum', reason });
  const kinds = (cardId) => readLog(fc, { cardId, limit: 100 }).entries.map((e) => e.kind).reverse();
  return { dir, fc, deck, ids, source, cite, check, kinds };
}

test('log: writing and preparing a card leaves no entry; its verdict has the text before the check', () => {
  const { fc, ids: [a], source, cite, check, kinds } = setup();
  fc.updateCard(a, { short_answer: 'draft' }); // not in fact-checking yet
  cite(a);
  fc.updateCard(a, { short_answer: 'first' });
  fc.updateCard(a, { short_answer: 'final' });
  assert.deepEqual(kinds(a), []);
  check(a, 'corrected', ' It was wrong. ');
  const [e] = readLog(fc, { cardId: a }).entries;
  assert.deepEqual([e.kind, e.origin, e.reason, e.before.short_answer, e.after.short_answer, e.summary, e.sources],
    ['corrected', 'logged', 'It was wrong.', 'draft', 'final', 'sum', [{ id: source, stance: 'supports' }]]);
  check(a);
  assert.equal(readLog(fc, { cardId: a }).entries[0].before, null); // nothing changed since
});

test('log: what concerns a checked card needs a reason, by every path, and is logged', async () => {
  const { fc, deck, ids: [a, b, c], source, cite, check, kinds } = setup();
  const other = fc.addSource({ title: 'T', url: 'https://example.org/t' }).id;
  cite(a);
  assert.equal(code(() => check(a, 'confirmed', ' ')), 'REASON_REQUIRED');
  check(a);
  assert.equal(code(() => fc.updateCard(a, { short_answer: 'x' })), 'REASON_REQUIRED');
  assert.equal(code(() => fc.resetFactCheck([a])), 'REASON_REQUIRED');
  assert.equal(code(() => fc.deleteCards([b, a])), 'REASON_REQUIRED');
  assert.throws(() => fc.db.prepare("UPDATE cards SET question = 'raw' WHERE id = ?").run(a), /REASON_REQUIRED/);
  assert.equal(code(() => fc.updateCard(a, { short_answer: 'x' }, { reason: 'y'.repeat(501) })), 'REASON_TOO_LARGE');
  assert.equal(await acode(runOp(fc, 'record_fact_check', { card_id: a, verdict: 'confirmed', summary: 's' })), 'INVALID_INPUT');
  assert.deepEqual(kinds(a), ['confirmed']);
  assert.equal(fc.db.prepare('SELECT count(*) FROM fc_reason').pluck().get(), 0);

  fc.updateCard(a, { question_text: 'words' }); // not the text of the card
  fc.updateCard(a, { short_answer: 'A1' }); // the same
  fc.updateCard(a, { short_answer: 'x' }, why);
  fc.cite({ cardId: a, sourceId: other, stance: 'nuances', justification: 'j' });
  cite(a, { stance: 'nuances' });
  cite(a, { stance: 'nuances', locator: 'p. 2' }); // only the place
  assert.equal(code(() => fc.uncite(a, other)), 'REASON_REQUIRED');
  fc.uncite(a, other, why);
  await runOp(fc, 'reset_fact_check', { ids: [a], ...why });
  fc.updateCard(a, { short_answer: 'y' });
  fc.deleteCards([a], why);
  assert.deepEqual(kinds(a), ['confirmed', 'changed', 'evidence', 'evidence', 'evidence', 'reset', 'deleted']);
  assert.equal(readLog(fc, { cardId: a, kind: 'deleted' }).entries[0].before.short_answer, 'y');
  fc.deleteCards([c]); // never in fact-checking
  assert.deepEqual(kinds(c), []);

  // the editing session
  cite(b);
  check(b);
  editStart(fc);
  const [{ file }] = editDump(fc, [deck]);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('A2', 'edited'));
  assert.equal(code(() => editClose(fc)), 'REASON_REQUIRED');
  editClose(fc, why);
  assert.deepEqual(kinds(b), ['confirmed', 'changed']);
  assert.ok(source);
});

test('log: entries are fixed, those rebuilt from git can go; the oldest go past the size', () => {
  const { fc, ids: [a], cite, check } = setup();
  seedLog(fc, [{ at: '2026-01-01 00:00:00', kind: 'corrected', card_id: a, reason: 'old', before: { question: 'x' }, after: { question: 'y' } }]);
  cite(a);
  check(a);
  assert.equal(code(() => seedLog(fc, [])), 'LOG_FIXED');
  assert.throws(() => fc.db.exec("UPDATE check_log SET reason = 'z'"), /LOG_FIXED/);
  assert.throws(() => fc.db.exec("DELETE FROM check_log WHERE origin = 'logged'"), /LOG_FIXED/);
  fc.db.exec("DELETE FROM check_log WHERE origin = 'reconstructed'");
  const add = fc.db.prepare("INSERT INTO check_log(kind, card_id, before) VALUES ('changed', 1, ?)");
  for (let i = 0; i < 12; i++) add.run(JSON.stringify('x'.repeat(5_000_000)));
  const { total, size, max_size: max } = readLog(fc);
  assert.equal(max, MAX_LOG_SIZE);
  assert.ok(size <= max && size > max - 5_100_000);
  assert.equal(total, 9);
  assert.throws(() => fc.db.exec('DELETE FROM check_log'), /LOG_FIXED/);
});

test('published log: a verdict takes in what led to it; the changes by words', () => {
  const { fc, ids: [a, b], source, cite, check } = setup();
  const show = (limit) => publishedLog(fc, { href: (id) => `d#${id}`, questionOf: (id) => `q${id}`, sourceTitle: () => 'S', limit });
  cite(a); check(a);
  cite(b); check(b);
  fc.updateCard(a, { explanation: 'one <2> three' }, { reason: 'step' });
  assert.deepEqual(show().map((e) => [e.card, e.kind]), [[a, 'changed'], [b, 'confirmed'], [a, 'confirmed']]);
  cite(a, { stance: 'nuances' });
  check(a, 'corrected', 'done');
  const log = show();
  assert.deepEqual(log.map((e) => [e.card, e.kind]), [[a, 'corrected'], [b, 'confirmed'], [a, 'confirmed']]);
  assert.deepEqual(log[0].changes, [{ field: 'explanation', parts: ['one', ['two', '<2>'], 'three'] }]);
  assert.deepEqual(log[0].evidence, [{ source, title: 'S', from: 'supports', to: 'nuances' }]);
  assert.equal(show(1).length, 1);
  const far = Array.from({ length: 40 }, (_, i) => `w${i}`).join(' ');
  const near = '… w32 w33 w34 w35 w36 w37 w38 w39';
  assert.deepEqual(diffParts(`${far} end`, `${far} END`), [near, ['end', 'END']]);
  assert.deepEqual(diffParts('a b c d e', 'A b C d e'), [['a b c', 'A b C'], 'd e']); // no lone word between changes
  assert.deepEqual(diffParts('', 'new'), [['', 'new']]);
});

test('site: log.html, its data, and the link from the cards that have a history', () => {
  const { dir, fc, deck, ids: [a], cite, check } = setup();
  cite(a); check(a);
  exportSite(fc, path.join(dir, 'site'));
  const read = (f) => fs.readFileSync(path.join(dir, 'site', f), 'utf8');
  const { entries, labels } = JSON.parse(read('data/check-log.json'));
  assert.deepEqual(entries.map((e) => [e.card, e.kind, e.reason]), [[a, 'confirmed', 'because']]);
  assert.equal(labels.kinds.confirmed, 'Confirmed');
  assert.deepEqual(JSON.parse(read(`data/decks/${deck}.json`)).cards.map((c) => !!c.history), [true, false, false]);
  assert.match(read('index.html'), /<a href="log.html">Fact-checking log<\/a>/);
  assert.doesNotMatch(read('log.html'), /illustrative/); // nothing rebuilt here
});
