// The rules of the game mode (server/site/game-logic.js), loaded as the browser loads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = {};
vm.runInNewContext(fs.readFileSync(new URL('../server/site/game-logic.js', import.meta.url), 'utf8'), sandbox);
const G = sandbox.FcGame;
const plain = (v) => JSON.parse(JSON.stringify(v)); // objects of the vm context → this context

/** A deterministic random generator (mulberry32). */
function seeded(seed = 1) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1 root > 2 Textile (> 3 Sewing deck (4), 4 Digital (> 5 deck (3), 6 empty deck)), 7 Root finding deck (10)
const TREE = {
  root: 1, title: 'Flashcards',
  nodes: [
    { id: 1, title: 'Flashcards', kind: 'category', lang: 'en', parent: null, children: [2, 7] },
    { id: 2, title: 'Textile crafts', kind: 'category', lang: 'en', parent: 1, children: [3, 4] },
    { id: 3, title: 'Sewing', kind: 'deck', lang: 'en', parent: 2, cards: 4 },
    { id: 4, title: 'Digital garment making', kind: 'category', lang: 'en', parent: 2, children: [5, 6] },
    { id: 5, title: 'Time', kind: 'deck', lang: 'fr', parent: 4, cards: 3 },
    { id: 6, title: 'Empty', kind: 'deck', lang: 'en', parent: 4, cards: 0 },
    { id: 7, title: 'Root finding', kind: 'deck', lang: 'en', parent: 1, cards: 10 },
  ],
};
const CARDS = { 3: [31, 32, 33, 34], 5: [51, 52, 53], 7: [71, 72, 73, 74, 75, 76, 77, 78, 79, 80] };
const counts = (pool) => Object.fromEntries(pool.map((d) => [d, CARDS[d].length]));
const game = (players, rounds, pool, rng = seeded()) => G.newGame({ players, rounds, pool, cards: counts(pool) }, rng);

/** Play the current turn: take the drawn deck (or pick `pick`), ask a card, give the verdict. */
function play(s, rng, { pick = null, correct = true } = {}) {
  if (pick != null) G.pick(s, pick); else G.accept(s);
  const card = G.chooseCard(s, CARDS[s.current.deck], rng);
  G.answer(s, correct, rng);
  return card;
}

test('tree picker: tri-state categories, toggles, pool, projection, paths', () => {
  const t = G.makeTree(TREE);
  assert.deepEqual(plain(t.decks), [3, 5, 6, 7]);
  const checked = {};
  assert.equal(G.selectionState(t, checked, 2), 'unchecked');
  G.toggle(t, checked, 2); // Textile crafts, all of it
  assert.deepEqual(plain(checked), { 3: true, 5: true }); // not the empty deck
  assert.equal(G.selectionState(t, checked, 2), 'checked');
  assert.equal(G.selectionState(t, checked, 1), 'partial');
  assert.equal(G.selectionState(t, checked, 6), 'empty');
  G.toggle(t, checked, 4); // but not Digital garment making
  assert.equal(G.selectionState(t, checked, 4), 'unchecked');
  assert.equal(G.selectionState(t, checked, 2), 'partial');
  G.toggle(t, checked, 7); // and Root finding
  assert.deepEqual(plain(G.poolOf(t, checked)), [3, 7]);
  G.toggle(t, checked, 1);
  assert.deepEqual(plain(G.poolOf(t, checked)), [3, 5, 7]);
  G.toggle(t, checked, 1);
  assert.deepEqual(plain(G.poolOf(t, checked)), []);

  assert.deepEqual(plain(G.pathTitles(t, 5)), ['Textile crafts', 'Digital garment making', 'Time']);
  assert.deepEqual(plain(G.projectTree(t, [5, 7])), {
    id: 1, title: 'Flashcards', kind: 'category', children: [
      { id: 2, title: 'Textile crafts', kind: 'category', children: [
        { id: 4, title: 'Digital garment making', kind: 'category', children: [{ id: 5, title: 'Time', kind: 'deck', children: [] }] }] },
      { id: 7, title: 'Root finding', kind: 'deck', children: [] }],
  });
  assert.equal(G.projectTree(t, []), null);
});

test('new game: validation, first draw from the pool', () => {
  assert.throws(() => game(['', ' '], 3, [3]), /INVALID_GAME: no players/);
  assert.throws(() => game(['A'], 0, [3]), /INVALID_GAME/);
  assert.throws(() => game(['A'], 1.5, [3]), /INVALID_GAME/);
  assert.throws(() => game(['A', 'B', 'C', 'D', 'E'], 1, [3]), /fewer questions than there are players/);
  const s = game([' Ann ', 'Bob', ''], 2, [3, 7]);
  assert.deepEqual(plain(s.players), [{ name: 'Ann', score: 0 }, { name: 'Bob', score: 0 }]);
  assert.equal(s.phase, 'draw');
  assert.ok([3, 7].includes(s.current.deck));
  assert.equal(G.remaining(s), 14);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))), JSON.stringify(s)); // plain JSON, for localStorage
});

test('cards are never asked twice; scores 10 drawn, 5 picked, 0 wrong; the game ends after its rounds', () => {
  const rng = seeded(7);
  const s = game(['Ann', 'Bob'], 3, [3, 5, 7], rng);
  const asked = [];
  asked.push(play(s, rng)); // Ann takes the drawn deck, correct: 10
  assert.deepEqual([s.players[0].score, s.turn, s.round], [10, 1, 1]);
  const other = G.pickable(s)[0];
  asked.push(play(s, rng, { pick: other })); // Bob picks another deck, correct: 5
  assert.deepEqual(plain(s.picked), [[], [other]]);
  assert.deepEqual([s.players[1].score, s.turn, s.round], [5, 0, 2]);
  asked.push(play(s, rng, { correct: false })); // Ann, wrong: 0
  assert.equal(s.players[0].score, 10);
  asked.push(play(s, rng));
  asked.push(play(s, rng));
  asked.push(play(s, rng));
  assert.equal(s.phase, 'over');
  assert.deepEqual(plain(s.end), { reason: 'rounds', rounds: 3 });
  assert.equal(new Set(asked).size, 6);
  assert.equal(s.history.length, 6);
  assert.deepEqual(s.players.map((p) => p.score), [20, 25]);
  assert.deepEqual(plain(G.ranking(s)).map((r) => [r.name, r.place]), [['Bob', 1], ['Ann', 2]]);
});

test('picking: not the drawn deck, not a deck this player already picked; taking a drawn deck is not picking it', () => {
  const rng = seeded(3);
  const s = game(['Ann'], 10, [3, 5, 7], rng);
  const drawn = s.current.deck;
  assert.equal(G.pickBlock(s, drawn), 'drawn');
  assert.throws(() => G.pick(s, drawn), /NOT_PICKABLE/);
  G.accept(s);
  G.chooseCard(s, CARDS[drawn], rng);
  G.answer(s, true, rng);
  assert.deepEqual(plain(s.picked), [[]]); // a drawn deck is not a picked one
  const target = [3, 5, 7].find((d) => d !== s.current.deck);
  play(s, rng, { pick: target });
  // next turns: the deck picked once cannot be picked again by Ann, even when drawn by chance
  if (s.current.deck !== target) {
    assert.equal(G.pickBlock(s, target), 'picked');
    assert.throws(() => G.pick(s, target), /NOT_PICKABLE/);
  }
  assert.ok(!plain(G.pickable(s)).includes(target));
  assert.throws(() => G.pick(s, 6), /NOT_PICKABLE/); // not in the pool
  assert.throws(() => G.answer(s, true, rng), /WRONG_PHASE/);
});

test('removing a deck: out for everyone, redrawn at no cost, can be put back', () => {
  const rng = seeded(11);
  const s = game(['Ann', 'Bob'], 5, [3, 5, 7], rng);
  const first = s.current.deck;
  G.removeDeck(s, rng);
  assert.equal(s.phase, 'draw');
  assert.equal(s.turn, 0); // still Ann's turn
  assert.equal(s.players[0].score, 0);
  assert.notEqual(s.current.deck, first);
  assert.equal(G.pickBlock(s, first), 'removed');
  assert.ok(!plain(G.drawable(s)).includes(first));
  assert.throws(() => G.pick(s, first), /NOT_PICKABLE/);
  G.restoreDeck(s, first);
  assert.ok(plain(G.drawable(s)).includes(first));
});

test('the rounds are cut down to those that can be played', () => {
  const rng = seeded(5);
  assert.deepEqual([G.roundsPossible(9, 2, 5), G.roundsPossible(10, 2, 5), G.roundsPossible(100, 2, 5), G.roundsPossible(3, 0, 5)], [4, 5, 5, 0]);
  const s = game(['Ann', 'Bob', 'Cid'], 10, [3], rng); // 4 questions, 3 players: one round only
  assert.equal(s.rounds, 1);
  for (let i = 0; i < 3; i++) play(s, rng);
  assert.equal(s.phase, 'over');
  assert.deepEqual(plain(s.end), { reason: 'rounds', rounds: 1 });
  assert.equal(G.remaining(s), 1); // the fourth question is never asked
});

test('removing decks that leaves too few questions cancels the round under way', () => {
  const rng = seeded(9);
  const s = game(['Ann', 'Bob', 'Cid'], 10, [3, 5], rng); // 7 questions
  for (let i = 0; i < 3; i++) play(s, rng); // round 1: 4 left
  play(s, rng); // round 2, Ann scores 10: 3 left, 2 turns to play
  assert.equal(s.players[0].score, 20);
  while (s.phase === 'draw') G.removeDeck(s, rng); // until too few questions are left for Bob and Cid
  assert.equal(s.phase, 'over');
  assert.deepEqual(plain(s.end), { reason: 'cancelled', rounds: 1 });
  assert.equal(s.players[0].score, 10); // round 2's points taken back
  assert.deepEqual(plain(s.history.map((h) => !!h.cancelled)), [false, false, false, true]);
});

test('ranking: ties share a place', () => {
  const s = { players: [{ name: 'A', score: 5 }, { name: 'B', score: 10 }, { name: 'C', score: 5 }] };
  assert.deepEqual(plain(G.ranking(s)).map((r) => [r.name, r.place]), [['B', 1], ['A', 2], ['C', 2]]);
});

test('cards left out: neither counted nor asked; a deck without any other card is not in the game', () => {
  const rng = seeded(4);
  const make = (excluded, players = ['Ann', 'Bob']) => G.newGame({ players, rounds: 5, pool: [5, 7], cards: counts([5, 7]), excluded }, rng);
  const s = make({ 5: [51, 52, 53], 7: [71] });
  assert.deepEqual(plain(s.pool), [7]);
  assert.equal(G.remaining(s), 9);
  assert.equal(s.rounds, 4); // 9 questions, 2 players
  const asked = [];
  while (s.phase !== 'over') asked.push(play(s, rng));
  assert.equal(new Set(asked).size, 8);
  assert.ok(!asked.includes(71));
  assert.throws(() => make({ 5: CARDS[5], 7: CARDS[7].slice(1) }), /fewer questions than there are players/);
});

/** Take the drawn deck and show a card. */
function show(s, rng) {
  G.accept(s);
  return G.chooseCard(s, CARDS[s.current.deck], rng);
}

test('replacing a card: another one of the same deck, for the same player and points; it never comes back', () => {
  const rng = seeded(2);
  const s = game(['Ann', 'Bob'], 3, [7], rng);
  const first = show(s, rng);
  assert.equal(G.replaceCard(s, rng), 'card');
  assert.deepEqual([s.phase, s.turn, s.current.deck, s.current.mode, s.current.card], ['question', 0, 7, 'drawn', null]);
  const asked = [G.chooseCard(s, CARDS[7], rng)];
  G.answer(s, true, rng);
  while (s.phase !== 'over') asked.push(play(s, rng));
  assert.ok(!asked.includes(first));
  assert.deepEqual(s.players.map((p) => p.score), [30, 30]);
});

test('replacing the last card of a deck draws another deck, with the choice of another one', () => {
  const rng = seeded(2);
  const s = G.newGame({ players: ['Ann'], rounds: 2, pool: [3, 5, 7], cards: counts([3, 5, 7]), excluded: { 5: [51, 52] } }, rng);
  s.current.deck = 5;
  assert.equal(show(s, rng), 53);
  assert.equal(G.replaceCard(s, rng), 'deck');
  assert.deepEqual([s.phase, s.turn, s.round], ['draw', 0, 1]);
  assert.notEqual(s.current.deck, 5);
  assert.equal(G.pickBlock(s, 5), 'empty');
  assert.equal(G.pickable(s).length, 1);
});

test('no spare question (2 players, 10 questions, 5 rounds): the card stays, no point is taken back', () => {
  const rng = seeded(6);
  // round 5: neither player can have the card replaced
  const s = game(['Ann', 'Bob'], 5, [7], rng);
  for (let i = 0; i < 8; i++) play(s, rng);
  for (const player of [0, 1]) {
    const card = show(s, rng);
    assert.equal(s.turn, player);
    assert.equal(G.canReplace(s), false);
    assert.equal(G.replaceCard(s, rng), 'kept');
    assert.equal(s.current.card, card);
    G.answer(s, true, rng);
  }
  assert.deepEqual(plain(s.end), { reason: 'rounds', rounds: 5 });
  assert.deepEqual(s.players.map((p) => p.score), [50, 50]);
  // round 1: replaced, and the game stops after round 4
  const t = game(['Ann', 'Bob'], 5, [7], rng);
  show(t, rng);
  assert.equal(G.replaceCard(t, rng), 'card');
  G.chooseCard(t, CARDS[7], rng);
  G.answer(t, true, rng);
  while (t.phase !== 'over') play(t, rng);
  assert.deepEqual(plain(t.end), { reason: 'questions', rounds: 4 });
  assert.deepEqual(t.players.map((p) => p.score), [40, 40]);
});
