import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree, MAX_CARDS, MAX_QUESTION } from '../server/db.js';
import { parseNodeFile, serializeNode } from '../server/deck-file.js';
import { runOp } from '../server/ops.js';

const cards = (n, prefix = 'q') => Array.from({ length: n }, (_, i) => ({ question: `${prefix}${i}`, short_answer: `a${i}` }));

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-edit-'));
  const fc = new FlashcardsTree(':memory:', { editDir: dir });
  const root = fc.createNode({ kind: 'category', title: 'root', description: 'the root' }).id;
  const op = (name, args = {}) => runOp(fc, name, args);
  const file = (id) => path.join(dir, `${id}.md`);
  const read = (id) => fs.readFileSync(file(id), 'utf8');
  const write = (id, text) => fs.writeFileSync(file(id), text);
  return { dir, fc, root, op, read, write };
}

test('deck file: serialize and parse round-trip, with maths and code fences', () => {
  const deckCards = [
    { id: 4, question: 'What is $\\int_0^1 x\\,dx$?', short_answer: '$\\frac12$', explanation: 'Because\n\n$$\n\\int_0^1 x\\,dx = \\frac12\n$$' },
    { id: 7, question: 'Code?', short_answer: 'yes', explanation: '```\n## Card 99\n```' },
    { id: 9, question: 'No explanation', short_answer: 'ok', explanation: '' },
  ];
  const text = serializeNode({ kind: 'deck', description: 'About integrals.' }, deckCards);
  const parsed = parseNodeFile(text, 'deck');
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.description, 'About integrals.');
  assert.deepEqual(parsed.cards.map(({ line, ...c }) => c), deckCards);
  assert.match(parseNodeFile('x\n\n## Card 3\n\n### Question\n\nq\n', 'deck').errors[0], /needs the headings/);
  assert.match(parseNodeFile('## Card new\n', 'category').errors[0], /category holds no cards/);
});

test('edit session: edit, reorder, move between decks, add, delete, all in one transaction', async () => {
  const { dir, fc, root, op, read, write } = setup();
  const a = fc.createNode({ parentId: root, kind: 'deck', title: 'a', tags: ['t'], cards: cards(3, 'a') }).id;
  const b = fc.createNode({ parentId: root, kind: 'deck', title: 'b', tags: ['t'], cards: cards(2, 'b') }).id;
  const c = fc.createNode({ parentId: root, kind: 'deck', title: 'c', tags: ['t'], cards: cards(1, 'c') }).id;
  const [a0, a1, a2] = fc.getNode(a).cards.map((x) => x.id);

  await assert.rejects(op('edit_dump', { ids: [a] }), (e) => e.code === 'EDIT_NO_SESSION');
  fs.writeFileSync(path.join(dir, 'stale.md'), 'left over');
  await op('edit_start');
  assert.deepEqual(fs.readdirSync(dir), ['.session.json']);
  await assert.rejects(op('edit_dump', { ids: [a, 999] }), (e) => e.code === 'NOT_FOUND');
  await op('edit_dump', { ids: [root, a, b, c] });
  assert.equal(read(root), 'the root\n');

  // card a2 moves to deck b; a0 is edited; a1 goes to the end; one new card in b; description of a
  const aText = read(a);
  const sec = (t, id) => {
    const start = t.indexOf(`## Card ${id}\n`);
    const next = t.indexOf('## Card ', start + 1);
    return t.slice(start, next < 0 ? t.length : next).trimEnd();
  };
  write(a, `Deck about A.\n\n${sec(aText, a0).replace('### Short answer\n\na0', '### Short answer\n\nA0 $x^2$')}\n\n${sec(aText, a1)}\n`);
  write(b, `${read(b)}\n${sec(aText, a2)}\n\n## Card new\n\n### Question\n\nnew q\n\n### Short answer\n\nnew a\n\n### Explanation\n`);
  // re-dumping never overwrites an edit in progress; a new session refuses to drop edits
  assert.equal((await op('edit_dump', { ids: [a] }))[0].modified, true);
  await assert.rejects(op('edit_start'), (e) => e.code === 'EDIT_SESSION_OPEN');
  // the tools refuse to change a dumped node
  await assert.rejects(op('add_cards', { deck_id: a, cards: cards(1) }), (e) => e.code === 'EDIT_SESSION_OPEN');
  await assert.rejects(op('move_cards', { ids: [a0], to: c }), (e) => e.code === 'EDIT_SESSION_OPEN');

  const st = await op('edit_status');
  assert.deepEqual(st.nodes.filter((n) => n.modified).map((n) => n.id), [a, b]);
  assert.equal(st.nodes.find((n) => n.id === b).card_count, 4);

  const r = await op('edit_close');
  assert.deepEqual(r.updated.map((n) => n.id), [a, b]);
  assert.deepEqual(r.cards_moved, [{ id: a2, from: a, to: b }]);
  assert.equal(r.cards_created.length, 1);
  assert.deepEqual(r.unchanged, [root, c]);
  const na = fc.getNode(a);
  assert.equal(na.description, 'Deck about A.');
  assert.deepEqual(na.cards.map((x) => [x.id, x.short_answer]), [[a0, 'A0 $x^2$'], [a1, 'a1']]);
  assert.deepEqual(fc.getNode(b).cards.map((x) => x.question), ['b0', 'b1', 'a2', 'new q']);
  assert.deepEqual(fs.readdirSync(dir), []);
  assert.deepEqual(fc.check().problems, []);
  fs.rmSync(dir, { recursive: true });
});

test('edit session: any problem writes nothing and keeps the session open', async () => {
  const { dir, fc, root, op, read, write } = setup();
  const a = fc.createNode({ parentId: root, kind: 'deck', title: 'a', tags: ['t'], cards: cards(MAX_CARDS, 'a') }).id;
  const b = fc.createNode({ parentId: root, kind: 'deck', title: 'b', tags: ['t'], cards: cards(2, 'b') }).id;
  const other = fc.createNode({ parentId: root, kind: 'deck', title: 'o', tags: ['t'], cards: cards(1, 'o') }).id;
  const [b0, b1] = fc.getNode(b).cards.map((x) => x.id);
  const o0 = fc.getNode(other).cards[0].id;
  await op('edit_start');
  await op('edit_dump', { ids: [a, b] });
  const original = { a: read(a), b: read(b) };
  const expectInvalid = async (re) => {
    await assert.rejects(op('edit_close'), (e) => e.code === 'EDIT_INVALID' && re.test(e.message));
    assert.equal(fc.cardCount(a), MAX_CARDS);
    assert.equal(fc.cardCount(b), 2);
  };

  write(b, original.b.replace('### Question\n\nb0', `### Question\n\n${'x'.repeat(MAX_QUESTION + 1)}`));
  await expectInvalid(/question is 301 characters/);
  write(b, original.b.replace('### Short answer\n\na0', '### Answer\n\na0'));
  await expectInvalid(/needs the headings/);
  write(b, `${original.b}\n## Card ${b0}\n\n### Question\n\nq\n\n### Short answer\n\na\n\n### Explanation\n`);
  await expectInvalid(new RegExp(`card ${b0} appears twice`));
  write(b, `${original.b}\n## Card ${o0}\n\n### Question\n\nq\n\n### Short answer\n\na\n\n### Explanation\n`);
  await expectInvalid(/not a card of a dumped deck/);
  write(a, `${original.a}\n## Card new\n\n### Question\n\nq\n\n### Short answer\n\na\n\n### Explanation\n`);
  write(b, original.b);
  await expectInvalid(/would have 16 cards/);
  write(a, original.a);
  // a card removed from every file is deleted only with allow_delete
  write(b, original.b.slice(0, original.b.indexOf(`## Card ${b1}`)));
  await expectInvalid(new RegExp(`card\\(s\\) ${b1} are in no file`));
  // changed in the database since the dump
  fc.updateCard(b0, { short_answer: 'changed elsewhere' });
  await expectInvalid(/changed in the database/);
  fc.updateCard(b0, { short_answer: 'a0' });
  fs.writeFileSync(path.join(dir, 'stray.md'), 'x');
  await expectInvalid(/files not dumped/);
  fs.rmSync(path.join(dir, 'stray.md'));

  const r = await op('edit_close', { allow_delete: true });
  assert.deepEqual(r.cards_deleted, [b1]);
  assert.deepEqual(fc.getNode(b).cards.map((x) => x.id), [b0]);

  // discard
  await op('edit_start');
  await op('edit_dump', { ids: [b] });
  write(b, 'nope');
  await op('edit_start', { discard: true });
  await op('edit_close', { discard: true });
  assert.equal(fc.cardCount(b), 1);
  fs.rmSync(dir, { recursive: true });
});
