import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  FlashcardsTree, MAX_ANSWER, MAX_CARDS, MAX_DESCRIPTION, MAX_EXPLANATION, MAX_QUESTION, TARGET_CARDS,
} from '../server/db.js';
import { runOp } from '../server/ops.js';

function fresh() {
  const fc = new FlashcardsTree(':memory:');
  const root = fc.createNode({ kind: 'category', title: 'root' });
  return { fc, root: root.id };
}
const cat = (fc, parentId, title, extra = {}) => fc.createNode({ parentId, kind: 'category', title, ...extra }).id;
const deck = (fc, parentId, title, extra = {}) => fc.createNode({ parentId, kind: 'deck', title, tags: ['t'], ...extra }).id;
const cards = (n, prefix = 'q') => Array.from({ length: n }, (_, i) => ({ question: `${prefix}${i}`, short_answer: `a${i}` }));
const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const raw = (fn) => { try { fn(); } catch (e) { return e.message; } return 'no error'; };
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));

test('single root, which is a category', () => {
  const fc = new FlashcardsTree(':memory:');
  assert.equal(code(() => fc.createNode({ kind: 'deck', title: 'r', tags: ['x'] })), 'INVALID_KIND');
  const root = fc.createNode({ kind: 'category', title: 'r' }).id;
  assert.equal(code(() => fc.createNode({ kind: 'category', title: 'r2' })), 'ROOT_EXISTS');
  assert.equal(code(() => fc.createNode({ parentId: root, kind: 'other', title: 'x' })), 'INVALID_KIND');
});

test('decks are leaves with 1-10 tags; categories have no tags and no cards', () => {
  const { fc, root } = fresh();
  assert.equal(code(() => fc.createNode({ parentId: root, kind: 'deck', title: 'd' })), 'INVALID_TAGS');
  assert.equal(code(() => deck(fc, root, 'd', { tags: [] })), 'INVALID_TAGS');
  assert.equal(code(() => deck(fc, root, 'd', { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) })), 'INVALID_TAGS');
  assert.equal(code(() => cat(fc, root, 'c', { tags: ['x'] })), 'INVALID_TAGS');
  assert.equal(code(() => cat(fc, root, 'c', { cards: cards(1) })), 'NOT_A_DECK');
  const d = fc.createNode({ parentId: root, kind: 'deck', title: 'd', tags: ['Linear Algebra', 'linear_algebra', 'Dérivée'] });
  assert.deepEqual(d.tags, ['derivee', 'linear-algebra']);
  assert.equal(code(() => cat(fc, d.id, 'under a deck')), 'DECK_IS_LEAF');
  const c = cat(fc, root, 'c');
  assert.equal(code(() => fc.moveNode(c, d.id)), 'DECK_IS_LEAF');
  assert.equal(code(() => fc.updateNode(c, { tags: ['x'] })), 'INVALID_TAGS');
  assert.equal(code(() => fc.addCards(c, cards(1))), 'NOT_A_DECK');
  // the database refuses it too
  assert.match(raw(() => fc.db.prepare("INSERT INTO node_tags VALUES (?, 'x')").run(c)), /only decks have tags/);
  assert.match(raw(() => fc.db.prepare("INSERT INTO nodes(parent_id, kind, title) VALUES (?, 'deck', 'x')").run(d.id)), /cannot have child nodes/);
  assert.match(raw(() => fc.db.prepare("UPDATE nodes SET kind = 'category' WHERE id = ?").run(d.id)), /cannot change/);
});

test('max 5 children per category, then split', () => {
  const { fc, root } = fresh();
  const kids = [1, 2, 3, 4, 5].map((i) => deck(fc, root, `d${i}`));
  assert.equal(code(() => deck(fc, root, 'd6')), 'PARENT_FULL');
  const { node, groups } = fc.splitNode(root, [
    { title: 'g1', children: kids.slice(0, 3) },
    { title: 'g2', description: 'second group', children: kids.slice(3) },
  ], { description: 'restructured' });
  assert.equal(node.children.length, 2);
  assert.equal(node.description, 'restructured');
  assert.equal(groups[0].children.length, 3);
  assert.equal(groups[1].kind, 'category');
  deck(fc, root, 'd6');
  assert.deepEqual(fc.check().problems, []);
  assert.equal(code(() => fc.splitNode(kids[0], [{ title: 'g', children: [] }])), 'INVALID_SPLIT');
});

test('split refuses bad groups and leaves the tree unchanged', () => {
  const { fc, root } = fresh();
  const kids = [1, 2, 3, 4].map((i) => deck(fc, root, `d${i}`));
  const c = cat(fc, root, 'c');
  const other = deck(fc, c, 'grandchild');
  assert.equal(code(() => fc.splitNode(root, [{ title: 'g', children: [other] }])), 'INVALID_SPLIT');
  assert.equal(code(() => fc.splitNode(root, [{ title: 'g', children: [kids[0]] }])), 'INVALID_SPLIT');
  assert.equal(fc.childCount(root), 5);
  assert.equal(fc.db.prepare('SELECT count(*) FROM fc_bulk').pluck().get(), 0);
});

test(`cards: up to ${MAX_CARDS} per deck, field limits, order, move, delete`, () => {
  const { fc, root } = fresh();
  const a = deck(fc, root, 'a', { cards: cards(TARGET_CARDS) });
  const b = deck(fc, root, 'b');
  assert.equal(fc.getNode(a).card_count, TARGET_CARDS);
  fc.addCards(a, cards(MAX_CARDS - TARGET_CARDS, 'extra'));
  assert.equal(code(() => fc.addCards(a, cards(1))), 'DECK_FULL');
  assert.match(raw(() => fc.db.prepare("INSERT INTO cards(deck_id, question, short_answer) VALUES (?, 'q', 'a')").run(a)), /at most/);

  assert.equal(code(() => fc.addCards(b, [{ question: 'x'.repeat(MAX_QUESTION + 1), short_answer: 'a' }])), 'QUESTION_TOO_LARGE');
  assert.equal(code(() => fc.addCards(b, [{ question: 'q', short_answer: 'x'.repeat(MAX_ANSWER + 1) }])), 'ANSWER_TOO_LARGE');
  assert.equal(code(() => fc.addCards(b, [{ question: 'q', short_answer: 'a', explanation: 'x'.repeat(MAX_EXPLANATION + 1) }])), 'EXPLANATION_TOO_LARGE');
  assert.equal(code(() => fc.addCards(b, [{ question: '  ', short_answer: 'a' }])), 'INVALID_CARD');
  const [c1] = fc.addCards(b, [{ question: '  q  ', short_answer: 'a', explanation: 'x'.repeat(MAX_EXPLANATION) }]).added;
  assert.equal(fc.getNode(b).cards[0].question, 'q'); // stored trimmed
  assert.equal(code(() => fc.updateCard(c1, { short_answer: 'x'.repeat(MAX_ANSWER + 1) })), 'ANSWER_TOO_LARGE');
  assert.equal(fc.updateCard(c1, { short_answer: 'b' }).card.short_answer, 'b');

  // rebalancing: 15 + 1 -> 10 + 6
  const aCards = fc.getNode(a).cards.map((c) => c.id);
  assert.equal(code(() => fc.moveCards([c1], a)), 'DECK_FULL');
  const dry = fc.moveCards(aCards.slice(10), b, { dryRun: true });
  assert.equal(dry.dry_run, true);
  assert.equal(fc.cardCount(a), MAX_CARDS);
  const m = fc.moveCards(aCards.slice(10), b);
  assert.deepEqual(m.card_counts, { [a]: 10, [b]: 6 });
  assert.deepEqual(fc.getNode(b).cards.map((c) => c.position), [0, 1, 2, 3, 4, 5]);

  const bIds = fc.getNode(b).cards.map((c) => c.id);
  assert.equal(code(() => fc.orderCards(b, bIds.slice(1))), 'INVALID_INPUT');
  fc.orderCards(b, [...bIds].reverse());
  assert.equal(fc.getNode(b).cards[0].id, bIds.at(-1));
  fc.deleteCards([bIds[0], bIds[1]]);
  assert.equal(fc.cardCount(b), 4);
  assert.deepEqual(fc.getNode(b).cards.map((c) => c.position), [0, 1, 2, 3]);
  assert.equal(code(() => fc.deleteNode(b)), 'HAS_CARDS');
  assert.deepEqual(fc.check().problems, []);
});

test('check warns about decks to rebalance and empty categories', () => {
  const { fc, root } = fresh();
  const small = deck(fc, root, 'small', { cards: cards(4) });
  deck(fc, root, 'ok', { cards: cards(10) });
  const big = deck(fc, root, 'big', { cards: cards(11) });
  const empty = cat(fc, root, 'empty');
  const { problems, warnings } = fc.check();
  assert.deepEqual(problems, []);
  assert.equal(warnings.length, 3);
  assert.ok(warnings.some((w) => w.startsWith(`deck ${small} `)));
  assert.ok(warnings.some((w) => w.startsWith(`deck ${big} `)));
  assert.ok(warnings.some((w) => w.startsWith(`category ${empty} `)));
});

test(`descriptions are at most ${MAX_DESCRIPTION} characters`, () => {
  const { fc, root } = fresh();
  const big = 'x'.repeat(MAX_DESCRIPTION + 1);
  assert.equal(code(() => cat(fc, root, 'c', { description: big })), 'DESCRIPTION_TOO_LARGE');
  const c = cat(fc, root, 'c', { description: 'x'.repeat(MAX_DESCRIPTION) });
  assert.equal(code(() => fc.updateNode(c, { description: big })), 'DESCRIPTION_TOO_LARGE');
  assert.match(raw(() => fc.db.prepare('UPDATE nodes SET description = ? WHERE id = ?').run(big, c)), /DESCRIPTION_TOO_LARGE/);
});

test('language: a node not in English imposes its language on its subtree', () => {
  const { fc, root } = fresh();
  const fr = cat(fc, root, 'Français', { lang: 'FR' });
  assert.equal(fc.getNode(fr).lang, 'fr');
  const inherited = deck(fc, fr, 'Dérivées');
  assert.equal(fc.getNode(inherited).lang, 'fr'); // inherited
  assert.equal(code(() => deck(fc, fr, 'x', { lang: 'en' })), 'INVALID_LANG');
  assert.equal(code(() => deck(fc, fr, 'x', { lang: 'de' })), 'INVALID_LANG');
  assert.equal(code(() => deck(fc, root, 'x', { lang: 'not a code' })), 'INVALID_LANG');
  // English nodes may hold any language
  const en = cat(fc, root, 'en');
  const de = deck(fc, en, 'de', { lang: 'de' });
  assert.equal(code(() => fc.moveNode(de, fr)), 'INVALID_LANG');
  assert.equal(code(() => fc.updateNode(inherited, { lang: 'en' })), 'INVALID_LANG');
  // switching a subtree to French changes the whole subtree
  const sub = cat(fc, en, 'sub');
  const leaf = deck(fc, sub, 'leaf');
  fc.updateNode(en, { lang: 'fr' });
  assert.deepEqual([en, sub, leaf, de].map((i) => fc.getNode(i).lang), ['fr', 'fr', 'fr', 'fr']);
  // back to English: the node only
  fc.updateNode(en, { lang: 'en' });
  assert.deepEqual([en, sub, leaf].map((i) => fc.getNode(i).lang), ['en', 'fr', 'fr']);
  fc.moveNode(sub, fr); // French under French
  // split groups take the parent's language
  const fr2 = cat(fc, root, 'fr2', { lang: 'fr' });
  const k = [1, 2].map((i) => deck(fc, fr2, `k${i}`));
  const { groups } = fc.splitNode(fr2, [{ title: 'g', children: k }]);
  assert.equal(groups[0].lang, 'fr');
  assert.equal(code(() => fc.splitNode(en, [{ title: 'g', lang: 'de', children: [] }])), 'INVALID_SPLIT');
  // the database refuses it too
  assert.match(raw(() => fc.db.prepare("UPDATE nodes SET lang = 'en' WHERE id = ?").run(leaf)), /INVALID_LANG/);
  assert.match(raw(() => fc.db.prepare("INSERT INTO nodes(parent_id, kind, title, lang) VALUES (?, 'category', 'x', 'it')").run(fr)), /INVALID_LANG/);
  assert.deepEqual(fc.check().problems, []);
});

test('links only to non-ancestors, also after moves', () => {
  const { fc, root } = fresh();
  const a = cat(fc, root, 'a');
  const b = deck(fc, a, 'b');
  const c = cat(fc, root, 'c');
  assert.equal(code(() => fc.addLink(b, a)), 'INVALID_LINK');
  assert.equal(code(() => fc.addLink(b, root)), 'INVALID_LINK');
  assert.equal(code(() => fc.addLink(b, b)), 'INVALID_LINK');
  fc.addLink(a, b);
  fc.addLink(b, c);
  assert.equal(code(() => fc.moveNode(a, c)), 'INVALID_LINK');
  assert.equal(fc.getNode(a).parent_id, root);
});

test('find by tags and full-text search over cards', () => {
  const { fc, root } = fresh();
  const x = deck(fc, root, 'x', { tags: ['integrals', 'calculus'], cards: [{ question: 'Antiderivative of cos?', short_answer: '$\\sin x$' }] });
  const y = deck(fc, root, 'y', { tags: ['integrals-by-parts'], description: 'By parts' });
  assert.deepEqual(fc.findByTags(['integrals', 'calculus']).map((r) => r.id), [x]);
  assert.deepEqual(fc.findByTags(['integrals'], { partial: true }).map((r) => r.id).sort(), [x, y].sort());
  const hits = fc.searchText('antiderivative');
  assert.equal(hits[0].id, x);
  assert.ok(hits[0].card_id);
  assert.equal(fc.searchText('parts')[0].id, y);
});

test('ops validate input', async () => {
  const { fc } = fresh();
  await assert.rejects(runOp(fc, 'get_node', { id: 'x' }), /id/);
  await assert.rejects(runOp(fc, 'nope', {}), /unknown operation/);
  await assert.rejects(runOp(fc, 'create_node', { kind: 'deck', title: 'x', extra: 1 }), (e) => e.code === 'INVALID_INPUT');
  assert.equal((await runOp(fc, 'search_text', { query: 'root' })).length, 1);
});

test('retire_node: children and links move, decks must be empty first', () => {
  const { fc, root } = fresh();
  const hub = cat(fc, root, 'hub');
  const into = cat(fc, root, 'into');
  const other = deck(fc, root, 'other');
  const k1 = deck(fc, hub, 'k1');
  const k2 = deck(fc, hub, 'k2', { cards: cards(3) });
  fc.addLink(hub, other, 'hub->other');
  fc.addLink(other, hub, 'other->hub');
  fc.addLink(k1, into, 'k1->into'); // into becomes k1's parent: dropped
  const dry = fc.retireNode(hub, into, { dryRun: true });
  assert.deepEqual(dry.children_moved, [k1, k2]);
  assert.equal(fc.getNode(hub).children.length, 2);
  const r = fc.retireNode(hub, into);
  assert.deepEqual(fc.getNode(into).children.map((c) => c.id), [k1, k2]);
  assert.deepEqual(r.links_moved_in, [{ from_id: other, to_id: into, note: 'other->hub' }]);
  assert.deepEqual(r.links_moved_out, [{ from_id: into, to_id: other, note: 'hub->other' }]);
  assert.deepEqual(r.links_dropped.map((d) => [d.was.from_id, d.was.to_id]), [[k1, into]]);
  // merging deck k2 into deck k1: cards first
  assert.equal(code(() => fc.retireNode(k2, k1)), 'HAS_CARDS');
  fc.moveCards(fc.getNode(k2).cards.map((c) => c.id), k1);
  fc.retireNode(k2, k1);
  assert.equal(fc.cardCount(k1), 3);
  // a category with children cannot be retired into a deck
  const c2 = cat(fc, root, 'c2');
  deck(fc, c2, 'z');
  assert.equal(code(() => fc.retireNode(c2, k1)), 'INVALID_RETIRE');
  assert.equal(code(() => fc.retireNode(root, into)), 'INVALID_RETIRE');
  assert.deepEqual(fc.check().problems, []);
});

test('copy_links: out and in, move, skips invalid and existing', () => {
  const { fc, root } = fresh();
  const src = deck(fc, root, 'src');
  const dst = cat(fc, root, 'dst');
  const x = deck(fc, root, 'x');
  const child = deck(fc, dst, 'child');
  fc.addLink(src, x, 'about x');
  fc.addLink(src, dst, 'to dst');
  fc.addLink(child, src, 'child->src');
  const r = fc.copyLinks(src, dst, { ids: [x, dst] });
  assert.deepEqual(r.copied, [{ from_id: dst, to_id: x, note: 'about x' }]);
  assert.equal(r.skipped.length, 1);
  const m = fc.copyLinks(src, dst, { direction: 'in', move: true });
  assert.equal(m.skipped[0].from_id, child);
  assert.deepEqual(fc.check().problems, []);
});

test('the database file is complete after each write (no WAL) and snapshots work', async () => {
  const dir = tmp('fc-snap-');
  const file = path.join(dir, 'f.db');
  const fc = new FlashcardsTree(file);
  assert.equal(fc.db.pragma('journal_mode', { simple: true }), 'delete');
  const root = fc.createNode({ kind: 'category', title: 'root' }).id;
  deck(fc, root, 'a', { cards: cards(2) });
  assert.equal(fs.existsSync(`${file}-wal`), false);
  // another connection sees the data straight from the file
  const other = new FlashcardsTree(file);
  assert.equal(other.getTree().child_count, 1);
  other.close();
  const s = await runOp(fc, 'snapshot', { label: 'before-x' });
  assert.equal(s.cards, 2);
  await assert.rejects(runOp(fc, 'snapshot', { label: 'before-x' }), (e) => e.code === 'SNAPSHOT_EXISTS');
  await assert.rejects(runOp(fc, 'snapshot', { label: '../evil' }), (e) => e.code === 'INVALID_LABEL');
  assert.deepEqual((await runOp(fc, 'list_snapshots')).map((x) => x.label), ['before-x']);
  fc.close();
  // opening (and reading) never writes to the file, so a committed database stays unmodified
  const bytes = fs.readFileSync(file);
  const again = new FlashcardsTree(file);
  again.getTree();
  again.check();
  again.close();
  assert.ok(fs.readFileSync(file).equals(bytes));
  fs.rmSync(dir, { recursive: true });
});
