// The rules of the game mode (game.html), without the DOM: window.FcGame in the browser, loaded
// with node:vm by test/game.test.js. The game state is a plain JSON object, saved as it is in
// localStorage; the functions below change it in place. `rng` is a function returning a number in
// [0, 1), Math.random in the browser.
//
// Rules:
//   - The game master gives the players (in turn order), the number of rounds (one round = one
//     turn for each player) and the pool: the decks picked in the tree (see the tree helpers).
//   - A turn: a deck is drawn at random among the pool decks that still have unasked questions
//     (a deck may come up again, for any player). The player takes it, for 10 points, or picks
//     another deck, for 5 points, among those with unasked questions, except the decks this
//     player has already picked (taking a drawn deck does not count as picking it).
//   - A card of the deck that has not been asked in this game is shown; the game master says
//     whether the answer is correct: the player scores 10 or 5, or 0 when it is wrong.
//   - The game master can remove the drawn deck from the game: it is out for everyone (neither
//     drawn nor picked) until put back, and another deck is drawn for the same player at no cost.
//   - Cards can be left out of the game from the start (those the reader disagrees with): they count
//     as already asked. The rounds that can be played are worked out from the others.
//   - Disagreeing with the card shown replaces it by another card of the same deck, for the same
//     points; after the last card of the deck, another deck is drawn for the same player, as at the
//     start of a turn. When the questions left are all needed to finish the round, the card stays:
//     a disagreement never cancels a round.
//   - The game ends after the last round, or at the last complete round: a round starts only if
//     the pool has at least one unasked question per player (a turn asks exactly one question).
//     If removing decks leaves too few questions to finish the round under way, that round is
//     cancelled: its points are taken back and the game ends at the round before.
(function (root) {
  'use strict';

  var VERSION = 1;
  var POINTS = { drawn: 10, picked: 5 };

  function fail(code, message) {
    var e = new Error(code + ': ' + message);
    e.code = code;
    throw e;
  }

  // ---- tree helpers (data/tree.json: {root, title, nodes[{id, title, kind, lang, parent,
  // children? (categories), cards? (decks), page}]}) ----

  /** {root, byId, decks: deck ids in tree order} */
  function makeTree(json) {
    var byId = {};
    json.nodes.forEach(function (n) { byId[n.id] = n; });
    var t = { root: json.root, title: json.title, byId: byId, decks: [] };
    t.decks = decksUnder(t, json.root);
    return t;
  }

  /** Deck ids of the subtree of `id` (itself if it is a deck), in tree order. */
  function decksUnder(t, id) {
    var out = [];
    (function walk(nid) {
      var n = t.byId[nid];
      if (!n) return;
      if (n.kind === 'deck') out.push(n.id);
      else (n.children || []).forEach(walk);
    })(id);
    return out;
  }

  /** Titles from the root down to the node (the root excluded). */
  function pathTitles(t, id) {
    var out = [];
    for (var n = t.byId[id]; n && n.id !== t.root; n = t.byId[n.parent]) out.unshift(n.title);
    return out;
  }

  /**
   * State of a node in the picker, `checked` being {deckId: true}: "checked", "unchecked",
   * "partial" (a category whose decks are only partly checked) or "empty" (a category without
   * decks with cards).
   */
  function selectionState(t, checked, id) {
    var decks = decksUnder(t, id).filter(function (d) { return t.byId[d].cards > 0; });
    if (!decks.length) return 'empty';
    var n = decks.filter(function (d) { return checked[d]; }).length;
    return n === 0 ? 'unchecked' : n === decks.length ? 'checked' : 'partial';
  }

  /** Tick the whole subtree of `id`, or untick it when it is fully ticked. Changes `checked`. */
  function toggle(t, checked, id) {
    var on = selectionState(t, checked, id) !== 'checked';
    decksUnder(t, id).forEach(function (d) {
      if (on && t.byId[d].cards > 0) checked[d] = true;
      else delete checked[d];
    });
    return checked;
  }

  /**
   * The tree cut down to `deckIds` and the categories above them: nested {id, title, kind,
   * children[]} from the root (null when no deck is kept). The picker of "choose another deck".
   */
  function projectTree(t, deckIds) {
    var keep = {};
    deckIds.forEach(function (d) { keep[d] = true; });
    return (function walk(id) {
      var n = t.byId[id];
      if (!n) return null;
      if (n.kind === 'deck') return keep[id] ? { id: n.id, title: n.title, kind: 'deck', children: [] } : null;
      var children = (n.children || []).map(walk).filter(function (c) { return c; });
      return children.length ? { id: n.id, title: n.title, kind: 'category', children: children } : null;
    })(t.root);
  }

  /** The checked decks with cards, in tree order. */
  function poolOf(t, checked) {
    return t.decks.filter(function (d) { return checked[d] && t.byId[d].cards > 0; });
  }

  // ---- the game ----

  function unasked(s, deck) {
    return (s.cards[deck] || 0) - (s.asked[deck] || []).length;
  }

  function inPlay(s, deck) {
    return s.pool.indexOf(deck) >= 0 && s.removed.indexOf(deck) < 0;
  }

  /** Decks that can be drawn: in play, with unasked questions. */
  function drawable(s) {
    return s.pool.filter(function (d) { return inPlay(s, d) && unasked(s, d) > 0; });
  }

  /** Decks the current player can pick instead of the drawn one. */
  function pickable(s) {
    if (s.phase !== 'draw') return [];
    var picked = s.picked[s.turn];
    return drawable(s).filter(function (d) { return d !== s.current.deck && picked.indexOf(d) < 0; });
  }

  /**
   * Why the current player cannot pick `deck`, or null if they can: "drawn" (the deck just
   * drawn), "picked" (already picked by this player), "removed", "empty" (no question left).
   */
  function pickBlock(s, deck) {
    if (s.phase === 'draw' && s.current.deck === deck) return 'drawn';
    if (s.picked[s.turn] && s.picked[s.turn].indexOf(deck) >= 0) return 'picked';
    if (s.removed.indexOf(deck) >= 0) return 'removed';
    if (unasked(s, deck) <= 0) return 'empty';
    return null;
  }

  /** Unasked questions left in the decks in play. */
  function remaining(s) {
    return s.pool.reduce(function (sum, d) { return sum + (inPlay(s, d) ? Math.max(0, unasked(s, d)) : 0); }, 0);
  }

  function totalQuestions(pool, cards) {
    return pool.reduce(function (sum, d) { return sum + (cards[d] || 0); }, 0);
  }

  /** The rounds that can be played with `questions`, at most `rounds`. */
  function roundsPossible(questions, players, rounds) {
    return players > 0 ? Math.min(rounds, Math.floor(questions / players)) : 0;
  }

  /**
   * A new game. setup: {players: [names], rounds, pool: [deck ids], cards: {deckId: card count},
   * excluded?: {deckId: [card ids]}}: the cards left out, which must be cards of the deck. With fewer
   * questions than turns, the game has the rounds that can be played.
   * Refused (INVALID_GAME) without players, without rounds, or with fewer questions than players.
   */
  function newGame(setup, rng) {
    var names = (setup.players || []).map(function (p) { return String(p).trim(); })
      .filter(function (p) { return p; });
    if (!names.length) fail('INVALID_GAME', 'no players');
    var rounds = Number(setup.rounds);
    if (!(rounds >= 1) || Math.floor(rounds) !== rounds) fail('INVALID_GAME', 'the number of rounds must be a whole number, at least 1');
    var cards = {};
    var pool = [];
    var asked = {};
    var questions = 0;
    (setup.pool || []).forEach(function (d) {
      var out = (setup.excluded && setup.excluded[d]) || [];
      if (pool.indexOf(d) >= 0 || !(setup.cards[d] > out.length)) return;
      pool.push(d);
      cards[d] = setup.cards[d];
      if (out.length) asked[d] = out.slice();
      questions += cards[d] - out.length;
    });
    if (questions < names.length) {
      fail('INVALID_GAME', 'the decks picked have fewer questions than there are players');
    }
    var s = {
      version: VERSION,
      players: names.map(function (n) { return { name: n, score: 0 }; }),
      rounds: roundsPossible(questions, names.length, rounds),
      pool: pool,
      cards: cards,
      asked: asked,
      removed: [],
      picked: names.map(function () { return []; }),
      round: 1,
      turn: 0,
      phase: 'draw',
      current: null,
      history: [],
      end: null,
    };
    beginTurn(s, rng);
    return s;
  }

  function finish(s, reason) {
    s.phase = 'over';
    s.current = null;
    s.end = { reason: reason, rounds: s.round - 1 };
  }

  function draw(s, rng) {
    var ds = drawable(s);
    s.phase = 'draw';
    s.current = { deck: ds[Math.floor(rng() * ds.length)], mode: 'drawn', card: null };
  }

  function beginTurn(s, rng) {
    if (s.turn === 0) {
      if (s.round > s.rounds) return finish(s, 'rounds');
      if (remaining(s) < s.players.length) return finish(s, 'questions');
    }
    draw(s, rng);
  }

  function expect(s, phase) {
    if (s.phase !== phase) fail('WRONG_PHASE', 'the game is in phase ' + s.phase + ', not ' + phase);
  }

  /** The player takes the drawn deck (10 points if correct). */
  function accept(s) {
    expect(s, 'draw');
    s.current.mode = 'drawn';
    s.phase = 'question';
  }

  /** The player picks another deck (5 points if correct). */
  function pick(s, deck) {
    expect(s, 'draw');
    if (s.pool.indexOf(deck) < 0 || pickBlock(s, deck)) fail('NOT_PICKABLE', 'deck ' + deck + ' cannot be picked');
    s.picked[s.turn].push(deck);
    s.current = { deck: deck, mode: 'picked', card: null };
    s.phase = 'question';
  }

  /** Choose the card to ask among `cardIds` (the deck's cards, from its JSON). */
  function chooseCard(s, cardIds, rng) {
    expect(s, 'question');
    var deck = s.current.deck;
    if (s.current.card != null) return s.current.card;
    var asked = s.asked[deck] || (s.asked[deck] = []);
    var left = cardIds.filter(function (id) { return asked.indexOf(id) < 0; });
    if (!left.length) fail('NO_CARD_LEFT', 'every card of deck ' + deck + ' has been asked');
    s.cards[deck] = cardIds.length; // the deck as published, should it differ from the outline
    var card = left[Math.floor(rng() * left.length)];
    asked.push(card);
    s.current.card = card;
    return card;
  }

  /** The game master's verdict on the current card; moves on to the next turn. */
  function answer(s, correct, rng) {
    expect(s, 'question');
    if (s.current.card == null) fail('NO_CARD', 'no card has been chosen');
    var points = correct ? POINTS[s.current.mode] : 0;
    s.players[s.turn].score += points;
    s.history.push({ round: s.round, player: s.turn, deck: s.current.deck, card: s.current.card,
      mode: s.current.mode, correct: !!correct, points: points });
    s.current = null;
    s.turn += 1;
    if (s.turn === s.players.length) { s.turn = 0; s.round += 1; }
    beginTurn(s, rng);
  }

  /** Whether the current card can be replaced: enough questions are left to finish the round without it. */
  function canReplace(s) {
    return s.phase === 'question' && remaining(s) >= s.players.length - s.turn;
  }

  /**
   * Replace the current card, for the same player. Returns "card" (choose another one in the same
   * deck), "deck" (it was the last one: another deck is drawn) or "kept" (no spare question).
   */
  function replaceCard(s, rng) {
    expect(s, 'question');
    if (s.current.card == null) fail('NO_CARD', 'no card has been chosen');
    if (!canReplace(s)) return 'kept';
    if (unasked(s, s.current.deck) > 0) { s.current.card = null; return 'card'; }
    draw(s, rng);
    return 'deck';
  }

  /** Remove the drawn deck from the game and draw another one for the same player, at no cost. */
  function removeDeck(s, rng) {
    expect(s, 'draw');
    s.removed.push(s.current.deck);
    if (remaining(s) < s.players.length - s.turn) return cancelRound(s);
    draw(s, rng);
  }

  /** Put a removed deck back in the game (it may be drawn or picked again). */
  function restoreDeck(s, deck) {
    expect(s, 'draw');
    var i = s.removed.indexOf(deck);
    if (i >= 0) s.removed.splice(i, 1);
  }

  function cancelRound(s) {
    s.history.forEach(function (h) {
      if (h.round === s.round && !h.cancelled) {
        s.players[h.player].score -= h.points;
        h.cancelled = true;
      }
    });
    finish(s, 'cancelled');
  }

  /** Players by score, best first: [{index, name, score, place}], ties share a place. */
  function ranking(s) {
    var rows = s.players.map(function (p, i) { return { index: i, name: p.name, score: p.score }; });
    rows.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    rows.forEach(function (r) {
      r.place = 1 + rows.filter(function (o) { return o.score > r.score; }).length;
    });
    return rows;
  }

  root.FcGame = {
    VERSION: VERSION, POINTS: POINTS,
    makeTree: makeTree, decksUnder: decksUnder, pathTitles: pathTitles,
    selectionState: selectionState, toggle: toggle, poolOf: poolOf, projectTree: projectTree,
    newGame: newGame, roundsPossible: roundsPossible, canReplace: canReplace, replaceCard: replaceCard, accept: accept, pick: pick, chooseCard: chooseCard, answer: answer,
    removeDeck: removeDeck, restoreDeck: restoreDeck,
    unasked: unasked, drawable: drawable, pickable: pickable, pickBlock: pickBlock, remaining: remaining,
    totalQuestions: totalQuestions, ranking: ranking,
  };
})(typeof window !== 'undefined' ? window : this);
