// Automatic software checks (software_checks.md): recording, correcting, going stale, the log, the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { readLog, publishedLog } from '../server/check-log.js';
import { exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';

const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };

function setup(file = ':memory:') {
  const fc = new FlashcardsTree(file, { imageDir: null, toolsDir: null, sceneDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'], cards: [1, 2].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}`, explanation: 'E' })) }).id;
  const [a, b] = fc.cardsOf(deck).map((c) => c.id);
  const run = (over = {}) => runOp(fc, 'record_software_check', { card_id: a, environment: 'Node 26', program: 'console.log(1 < 2)', output: 'true\n', reason: 'It holds.', ...over });
  return { fc, root, deck, a, b, run, get: (id = a) => fc.getNode(deck).cards.find((c) => c.id === id) };
}

test('software check: recorded with what was run; a correction in the same call, with both texts in the log', async () => {
  const { fc, a, run, get } = setup();
  const r = await run();
  assert.deepEqual([r.software_check.verdict, r.software_check.output, r.version], ['confirmed', 'true', 1]);
  assert.equal(readLog(fc).entries[0].before, null);
  const c = await run({ short_answer: 'B', reason: 'The run gives B.' });
  assert.deepEqual([c.software_check.verdict, c.version, get().short_answer], ['corrected', 2, 'B']);
  const [e] = readLog(fc, { kind: 'tested' }).entries;
  assert.deepEqual([e.before.short_answer, e.after.short_answer, e.reason, e.summary], ['A1', 'B', 'The run gives B.', 'Node 26\nconsole.log(1 < 2)\ntrue']);
  const log = publishedLog(fc, { href: () => 'x', questionOf: () => 'q', sourceTitle: () => '' });
  assert.deepEqual(log.map((x) => x.kind), ['tested', 'tested']); // the change is part of the check
  assert.deepEqual(log[0].changes, [{ field: 'short_answer', parts: [['A1', 'B']] }]);
  for (const missing of ['environment', 'program', 'output', 'reason']) assert.equal(await acode(run({ [missing]: '' })), 'INVALID_INPUT', missing);
  assert.equal(await acode(run({ output: ' \n ' })), 'INVALID_SOFTWARE_CHECK');
  assert.equal(await acode(run({ card_id: 99 })), 'NOT_FOUND');
  assert.throws(() => fc.db.prepare("UPDATE card_software_check SET output = 'x' WHERE card_id = ?").run(a), /REASON_REQUIRED/);
});

test('software check: a change of the card needs a reason and ends it; drawing, resetting', async () => {
  const { fc, root, a, b, run, get } = setup();
  await run();
  const left = async () => (await runOp(fc, 'software_candidates', { root_ids: [root] })).cards.map((c) => c.id).sort();
  assert.deepEqual(await left(), [b]);
  assert.equal(code(() => fc.updateCard(a, { short_answer: 'C' })), 'REASON_REQUIRED');
  fc.updateCard(a, { short_answer: 'C' }, { reason: 'r' });
  assert.equal(get().software_check.stale, true);
  assert.deepEqual(await left(), [a, b]);
  assert.ok(fc.sourceCheck().warnings.some((w) => w.includes('software check')));
  await run();
  assert.equal(get().software_check.stale, undefined);
  assert.deepEqual((await runOp(fc, 'reset_software_check', { ids: [a, b], reason: 'r' })), { reset: [a], not_checked: [b] });
  assert.equal(get().software_check, undefined);
  assert.deepEqual(readLog(fc).entries.map((e) => e.kind), ['reset', 'tested', 'changed', 'tested']);
});

test('software check: beside a fact check, each keeps its own state', async () => {
  const { fc, a, run, get } = setup();
  const s = fc.addSource({ title: 'S', url: 'https://example.org/' }).id;
  fc.cite({ cardId: a, sourceId: s, stance: 'supports', justification: 'j' });
  await run({ short_answer: 'B' });
  fc.recordFactCheck({ cardId: a, verdict: 'corrected', summary: 's', reason: 'r' });
  assert.equal(readLog(fc, { kind: 'corrected' }).entries[0].before.short_answer, 'A1'); // still known to the fact check under way
  assert.equal(get().fact_check.verdict, 'corrected');
  fc.deleteCards([a], { reason: 'r' });
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_software_check').pluck().get(), 0);
});

test('software check: the site has the label, what was run and the filter, until the card changes', async () => {
  const { fc, deck, a, run } = setup();
  await run({ program: 'a < b' });
  const out = () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-soft-')), 'site');
    exportSite(fc, dir);
    const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    return { cards: JSON.parse(read(`data/decks/${deck}.json`)).cards, index: JSON.parse(read('data/search.json')).cards, page: read(`${deck}-d.html`) };
  };
  let r = out();
  assert.deepEqual([r.cards[0].tested.program, r.cards[0].tested.environment, r.cards[1].tested], ['a < b', 'Node 26', undefined]);
  assert.deepEqual(r.index.map((c) => c.tested), [true, undefined]);
  assert.match(r.page, /state-tested">Auto software check<\/span> 1</);
  fc.updateCard(a, { short_answer: 'C' }, { reason: 'r' });
  r = out();
  assert.deepEqual([r.cards[0].tested, r.index[0].tested], [undefined, undefined]);
});

test('migration: the log of an older database accepts software checks and keeps its entries', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-soft-')), 'x.db');
  let { fc, a, run } = setup(file);
  await run();
  fc.updateCard(a, { short_answer: 'C' }, { reason: 'kept' });
  for (const { name } of fc.db.prepare("SELECT name FROM sqlite_schema WHERE type = 'trigger'").all()) fc.db.exec(`DROP TRIGGER ${name}`);
  fc.db.exec("DELETE FROM check_log WHERE kind = 'tested'; DROP TABLE card_software_check");
  fc.db.unsafeMode();
  fc.db.pragma('writable_schema = ON');
  fc.db.exec("UPDATE sqlite_schema SET sql = replace(sql, ', ''tested''', '') WHERE name = 'check_log'");
  fc.close();
  fc = new FlashcardsTree(file, { imageDir: null, toolsDir: null, sceneDir: null });
  assert.deepEqual(readLog(fc).entries.map((e) => [e.id, e.kind, e.reason]), [[2, 'changed', 'kept']]);
  fc.recordSoftwareCheck({ cardId: a, environment: 'e', program: 'p', output: 'o', reason: 'r' });
  assert.deepEqual(readLog(fc).entries.map((e) => [e.id, e.kind]), [[3, 'tested'], [2, 'changed']]);
  assert.throws(() => fc.db.exec('DELETE FROM check_log'), /LOG_FIXED/); // its triggers are back
  fc.close();
});
