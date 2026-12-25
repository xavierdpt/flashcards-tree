// Verbatim facts: written once, never changed, always on at least one card, shown on the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { compareFacts, factReport, parseFactList } from '../server/fact-list.js';
import { runOp } from '../server/ops.js';

const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };
const SOURCE = 'A book Chapter 1';
const names = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-sources-')), 'fact_sources.json');

function setup(opts = {}) {
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null, factSourcesFile: names(), ...opts });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'Deck', tags: ['t'],
    cards: [1, 2, 3].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}`, explanation: '' })) }).id;
  return { fc, deck, ids: fc.cardsOf(deck).map((c) => c.id) };
}

test('facts: stored once, attached to cards, never changed nor deleted', async () => {
  const { fc, deck, ids } = setup();
  const r = await runOp(fc, 'add_facts', { source: SOURCE, facts: [
    { code: 'F1-001', text: 'The sky is green.', cards: [ids[0], ids[1]] }, { code: 'F1-002', text: 'Water is dry 100%.' }] });
  assert.deepEqual(r, { source_id: 1, added: ['F1-001', 'F1-002'], known: [] });
  const card = (i) => fc.getNode(deck).cards[i];
  assert.deepEqual(card(0).facts, [{ id: 1, code: 'F1-001', text: 'The sky is green.', source_id: 1, source: SOURCE }]);
  assert.equal(card(2).facts, undefined);
  assert.equal(card(0).version, 2);
  assert.deepEqual(fc.addFacts(SOURCE, [{ code: 'F1-001', text: 'The sky is green.', cards: [ids[2]] }]).known, ['F1-001']);
  assert.equal(card(2).facts.length, 1);
  assert.equal(code(() => fc.addFacts(SOURCE, [{ code: 'F1-001', text: 'The sky is blue.' }])), 'FACT_FIXED');
  assert.equal(code(() => fc.addFacts('Other', [{ code: 'F1-001', text: 'The sky is green.' }])), 'FACT_FIXED');
  assert.equal(code(() => fc.tx(() => fc.db.exec("UPDATE facts SET text = 'x'"))), 'FACT_FIXED');
  assert.equal(code(() => fc.tx(() => fc.db.exec('DELETE FROM facts'))), 'FACT_FIXED');
  assert.equal(code(() => fc.addFacts(SOURCE, [{ code: 'F1-003', text: 'x'.repeat(1001) }])), 'FACT_TOO_LARGE');
  // the text of the card changes, the fact stays
  fc.updateCard(ids[0], { short_answer: 'The sky is blue.' });
  assert.equal(card(0).facts[0].text, 'The sky is green.');
  const found = await runOp(fc, 'find_facts', { unattached: true });
  assert.deepEqual([found.total, found.unattached, found.facts.map((f) => f.code)], [2, 1, ['F1-002']]);
  assert.deepEqual(fc.findFacts('100%').facts.map((f) => f.code), ['F1-002']);
  assert.deepEqual(fc.findFacts('F1-001').facts[0].cards.map((c) => c.card_id), ids);
});

test('facts: the assessment is written by id, and nothing else can be', async () => {
  const { fc, deck, ids } = setup();
  fc.addFacts(SOURCE, [{ code: 'F1', text: 'One.', cards: [ids[0]] }, { code: 'F2', text: 'Two.' }]);
  const fact = () => fc.findFacts('F1').facts[0];
  const { id, version } = { id: fact().id, version: fc.getNode(deck).cards[0].version };
  assert.deepEqual([fact().assessment, fact().assessed_at, fc.getNode(deck).cards[0].facts[0].assessment], ['', null, undefined]);
  const r = await runOp(fc, 'assess_fact', { fact_id: id, assessment: ' Not confirmed. ' });
  assert.deepEqual([r.code, r.text, r.source_id, r.assessment], ['F1', 'One.', 1, 'Not confirmed.']);
  assert.ok(r.assessed_at);
  assert.equal(fc.getNode(deck).cards[0].facts[0].assessment, 'Not confirmed.');
  assert.equal(fc.getNode(deck).cards[0].version, version + 1);
  for (const extra of [{ text: 'x' }, { code: 'x' }, { source: 'x' }]) {
    assert.equal(await acode(runOp(fc, 'assess_fact', { fact_id: id, assessment: 'a', ...extra })), 'INVALID_INPUT');
  }
  assert.equal(await acode(runOp(fc, 'assess_fact', { fact_id: 'F1', assessment: 'a' })), 'INVALID_INPUT');
  assert.equal(await acode(runOp(fc, 'assess_fact', { fact_id: 99, assessment: 'a' })), 'NOT_FOUND');
  assert.equal(await acode(runOp(fc, 'assess_fact', { fact_id: id, assessment: 'x'.repeat(2001) })), 'ASSESSMENT_TOO_LARGE');
  for (const col of ['text', 'code', 'source_id']) {
    assert.equal(code(() => fc.tx(() => fc.db.exec(`UPDATE facts SET assessment = 'a', ${col} = 9 WHERE id = ${id}`))), 'FACT_FIXED');
  }
  assert.deepEqual((await runOp(fc, 'find_facts', { unassessed: true })).facts.map((f) => f.code), ['F2']);
  assert.equal(fc.assessFact(id, '').assessed_at, null);
  assert.equal(fact().text, 'One.');
});

test('facts: a fact never leaves its last card', async () => {
  const { fc, deck, ids } = setup();
  fc.addFacts(SOURCE, [{ code: 'F1', text: 'One.', cards: [ids[0]] }]);
  assert.equal(await acode(runOp(fc, 'detach_facts', { card_id: ids[0], codes: ['F1'] })), 'FACT_LAST_CARD');
  assert.equal(await acode(runOp(fc, 'delete_cards', { ids: [ids[0]] })), 'CARD_HAS_FACTS');
  await runOp(fc, 'attach_facts', { card_id: ids[1], codes: ['F1'] });
  assert.equal(await acode(runOp(fc, 'delete_cards', { ids: [ids[0]] })), 'CARD_HAS_FACTS');
  assert.deepEqual((await runOp(fc, 'detach_facts', { card_id: ids[0], codes: ['F1'] })).facts, []);
  fc.deleteCards([ids[0]]);
  assert.equal(await acode(runOp(fc, 'attach_facts', { card_id: ids[1], codes: ['F9'] })), 'NOT_FOUND');
  const r = await runOp(fc, 'add_cards', { deck_id: deck, cards: [{ question: 'Q?', short_answer: 'A', facts: ['F1'] }] });
  assert.equal(fc.getNode(deck).cards.find((c) => c.id === r.added[0]).facts[0].code, 'F1');
  assert.deepEqual(fc.check().problems, []);
});

test('facts: exported with their source; the editing session refuses to delete their card', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-facts-'));
  const { fc, deck, ids } = setup({ editDir: path.join(dir, 'edit') });
  fc.addFacts('Earlier book', [{ code: 'E1', text: 'Zero.' }]);
  fc.addFacts(SOURCE, [{ code: 'F1', text: 'One *thing*.', cards: [ids[0]] }]);
  await runOp(fc, 'export_site', { dir: path.join(dir, 'site') });
  // the name of the source is nowhere on the site, only its number
  for (const f of fs.readdirSync(path.join(dir, 'site'), { recursive: true, withFileTypes: true }).filter((x) => x.isFile())) {
    assert.ok(!fs.readFileSync(path.join(f.parentPath, f.name), 'utf8').includes(SOURCE), f.name);
  }
  const { cards } = JSON.parse(fs.readFileSync(path.join(dir, 'site', 'data', 'decks', `${deck}.json`), 'utf8'));
  assert.equal(cards[0].facts[0].source_id, 2);
  assert.equal(cards[0].facts[0].source, undefined);
  assert.match(cards[0].facts[0].text, /One <em>thing<\/em>\./);
  assert.equal(cards[1].facts, undefined);
  await runOp(fc, 'edit_start');
  const [{ file }] = await runOp(fc, 'edit_dump', { ids: [deck] });
  const text = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, text.slice(0, text.indexOf(`## Card ${ids[0]}`)) + text.slice(text.indexOf(`## Card ${ids[1]}`)));
  await assert.rejects(runOp(fc, 'edit_close', { allow_delete: true }), /verbatim facts \(F1\)/);
  fs.rmSync(dir, { recursive: true });
});

test('fact list: parsing, and comparison with the tree', () => {
  const { facts, corrections } = parseFactList(`- **F4-nnn**: a code
- **F4-001** Two lobes. (implied)
- **F4-002** Preferred. [1, 13–15] ⚠
- **F4-003** Better version. (correction of F4-002)
| code | herb | effect |
| **F4-004** | Lemon balm (*Melissa*) | blocks it |`);
  assert.deepEqual(facts, [{ code: 'F4-001', text: 'Two lobes. (implied)' }, { code: 'F4-002', text: 'Preferred.' },
    { code: 'F4-004', text: 'Lemon balm (*Melissa*): blocks it' }]);
  assert.deepEqual(corrections, ['F4-003']);
  const { fc, ids } = setup();
  fc.addFacts(SOURCE, [{ code: 'F4-001', text: 'Three lobes.', cards: [ids[0]] }, { code: 'F4-002', text: 'Preferred.' }]);
  const c = compareFacts(fc, 1, facts);
  assert.deepEqual([c.missing, c.different.map((d) => d.code), c.not_in_list, c.on_no_card], [['F4-004'], ['F4-001'], [], ['F4-002']]);
  assert.match(factReport(fc, 1), /## F4-002\n\n> Preferred\.\n\n- \*\*on no card\*\*/);
});

test('fact sources: the database holds only their numbers, the names are in the private file', () => {
  const file = names();
  const { fc, deck, ids } = setup({ factSourcesFile: file });
  assert.equal(fc.addFacts(SOURCE, [{ code: 'F1', text: 'One.', cards: [ids[0]] }]).source_id, 1);
  assert.equal(fc.addFacts('Other book', [{ code: 'G1', text: 'Two.' }]).source_id, 2);
  assert.equal(fc.addFacts(1, [{ code: 'F2', text: 'Three.' }]).source_id, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { 1: SOURCE, 2: 'Other book' });
  assert.ok(!fc.db.serialize().includes(SOURCE));
  assert.equal(code(() => fc.addFacts(7, [{ code: 'H1', text: 'x' }])), 'NOT_FOUND');
  fs.rmSync(path.dirname(file), { recursive: true }); // the submodule is not checked out
  assert.deepEqual(fc.getNode(deck).cards[0].facts, [{ id: 1, code: 'F1', text: 'One.', source_id: 1 }]);
  assert.equal(code(() => fc.addFacts('Third book', [{ code: 'H1', text: 'x' }])), 'NO_FACT_SOURCES');
  assert.equal(fc.addFacts(2, [{ code: 'G2', text: 'Four.' }]).source_id, 2);
});
