// The game mode (game.html), in English only. The rules are in game-logic.js (window.FcGame);
// this file draws the three screens and saves the game in localStorage, so that reloading the
// page resumes it:
//   - setup: the players (turn order), the number of rounds, and the decks (a tree of checkboxes
//     over data/tree.json: ticking a category ticks its subtree, a partly ticked category shows
//     as indeterminate);
//   - play: the scoreboard, the deck drawn for the current player (shown by its full path, since
//     deck titles depend on their context), "play this deck" (10 points) or "choose another deck"
//     (5 points, in a tree picker cut down to the game's decks), the game master's "remove this
//     deck", then the card (card-view.js, deck loaded on demand) and Correct / Wrong; disagreeing
//     with the card replaces it;
//   - over: the ranking and the turns played.
(function () {
  'use strict';
  var G = window.FcGame;
  var C = window.FcCards;
  var KEY_GAME = window.FcStore.GAME_KEY;
  var KEY_SETUP = window.FcStore.SETUP_KEY;
  var S = window.FcStore && window.FcStore.local;
  var rng = Math.random;

  var root;          // the #game element
  var tree;          // G.makeTree(data/tree.json)
  var cardIds;       // data/cards.json: {deckId: [card ids]}
  var setup;         // {players[], rounds, leaveOut, checked{deckId: true}, expanded{categoryId: true}}
  var state = null;  // the game (game-logic.js), null on the setup screen
  var ui = { picking: false, collapsed: {} }; // not saved
  var decks = {};    // deck id -> promise of its JSON
  var renderId = 0;  // a render cancels the pending work of the previous one

  // ---- small helpers ----

  function h(tag, props, children) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list') e[k] = v;
      else e.setAttribute(k, v);
    });
    (children || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }

  function button(text, onclick, cls, disabled) {
    return h('button', { type: 'button', text: text, onclick: onclick, class: cls || 'btn', disabled: !!disabled });
  }

  /** Save; when it cannot be, the game still runs and a line above it says what will be lost. */
  var warning = null;
  function write(key, value) {
    var text = '';
    try { S.write(key, value); } catch (e) {
      text = e.code === 'OFF' ? 'This browser does not let the site store data: reloading the page will lose the game.'
        : key === KEY_GAME ? 'This browser’s storage is full, so the game can no longer be saved: reloading the page will lose the latest turns. ' +
          'You can make room in {storage}.'
          : 'This browser’s storage is full: this setup will not be remembered.';
    }
    if (!warning) {
      warning = h('p', { class: 'error', role: 'alert' });
      root.before(warning);
    }
    C.tell(warning, text);
    warning.hidden = !text;
  }

  function saveGame() { write(KEY_GAME, state); }
  function saveSetup() { write(KEY_SETUP, setup); }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  /** A deck by its full path: the categories above it, muted, then its title. */
  function deckLabel(id) {
    var titles = G.pathTitles(tree, id);
    if (!titles.length) return h('span', { class: 'deck-path', text: 'Deck #' + id + ' (no longer on the site)' });
    var last = titles.pop();
    return h('span', { class: 'deck-path' }, [
      titles.length ? h('span', { class: 'muted', text: titles.join(' › ') + ' › ' }) : null,
      h('strong', { text: last }),
    ]);
  }

  function langBadge(node) {
    return node.lang && node.lang !== 'en' ? h('span', { class: 'lang-badge', text: node.lang }) : null;
  }

  function loadDeck(id) {
    if (!decks[id]) {
      decks[id] = C.load('data/decks/' + id + '.json');
      decks[id].catch(function () { delete decks[id]; });
    }
    return decks[id];
  }

  function render() {
    renderId += 1;
    root.innerHTML = '';
    if (!state) renderSetup();
    else if (state.phase === 'over') renderOver();
    else renderPlay();
  }

  // ---- setup ----

  function defaultSetup() {
    return { players: ['', ''], rounds: 5, leaveOut: true, checked: {}, expanded: {} };
  }

  function cardsOf(pool) {
    var cards = {};
    pool.forEach(function (d) { cards[d] = tree.byId[d].cards; });
    return cards;
  }

  /** The cards the reader disagrees with in these decks, {deckId: [card ids]}, when the setup leaves them out. */
  function excludedOf(pool) {
    var out = {};
    var disagreed = {};
    if (setup.leaveOut) S.disagreed().forEach(function (id) { disagreed[id] = true; });
    pool.forEach(function (d) { out[d] = (cardIds[d] || []).filter(function (id) { return disagreed[id]; }); });
    return out;
  }

  function countIn(byDeck) { return Object.keys(byDeck).reduce(function (n, d) { return n + byDeck[d].length; }, 0); }

  function renderSetup() {
    var players = h('ol', { class: 'players' });
    function drawPlayers() {
      players.innerHTML = '';
      setup.players.forEach(function (name, i) {
        players.appendChild(h('li', null, [
          h('input', { type: 'text', value: name, placeholder: 'Player ' + (i + 1), 'aria-label': 'Player ' + (i + 1),
            oninput: function (e) { setup.players[i] = e.target.value; saveSetup(); drawCounter(); } }),
          button('↑', function () { move(i, -1); }, 'btn small', i === 0),
          button('↓', function () { move(i, 1); }, 'btn small', i === setup.players.length - 1),
          button('✕', function () { setup.players.splice(i, 1); saveSetup(); drawPlayers(); drawCounter(); }, 'btn small', setup.players.length === 1),
        ]));
      });
    }
    function move(i, by) {
      var p = setup.players.splice(i, 1)[0];
      setup.players.splice(i + by, 0, p);
      saveSetup();
      drawPlayers();
    }
    drawPlayers();

    var picker = h('ul', { class: 'tree-picker' });
    var counter = h('p', { class: 'pool-count' });
    function drawPicker() {
      picker.innerHTML = '';
      (tree.byId[tree.root].children || []).forEach(function (id) { picker.appendChild(pickerRow(id, drawPicker)); });
      drawCounter();
    }
    /** What the game can hold, without the cards left out. */
    function drawCounter() {
      var pool = G.poolOf(tree, setup.checked);
      var out = excludedOf(pool);
      var cards = cardsOf(pool);
      var questions = G.totalQuestions(pool, cards) - countIn(out);
      var players = setup.players.filter(function (p) { return p.trim(); }).length;
      var text = 'Selected: ' + plural(pool.filter(function (d) { return cards[d] > out[d].length; }).length, 'deck') +
        ', ' + plural(questions, 'question') + '.';
      if (players && setup.rounds >= 1) text += ' Rounds that can be played: ' + G.roundsPossible(questions, players, setup.rounds) + ' of ' + setup.rounds + '.';
      counter.textContent = text;
      left.textContent = setup.leaveOut ? ' (' + countIn(out) + ' in the selected decks)' : '';
    }
    var left = h('span', { class: 'muted' });
    var leaveOut = h('label', { class: 'leave-out' }, [
      h('input', { type: 'checkbox', checked: setup.leaveOut,
        onchange: function (e) { setup.leaveOut = e.target.checked; saveSetup(); drawCounter(); } }),
      ' Leave out the cards I disagree with', left]);
    drawPicker();

    function setAll(on) {
      setup.checked = {};
      if (on) G.toggle(tree, setup.checked, tree.root);
      saveSetup();
      drawPicker();
    }
    function expandAll(on) {
      setup.expanded = {};
      if (on) Object.keys(tree.byId).forEach(function (id) { if (tree.byId[id].kind === 'category') setup.expanded[id] = true; });
      saveSetup();
      drawPicker();
    }

    var rounds = h('input', { type: 'number', min: '1', step: '1', value: String(setup.rounds), class: 'rounds',
      oninput: function (e) { setup.rounds = Number(e.target.value); saveSetup(); drawCounter(); } });
    var error = h('p', { class: 'error', hidden: true });

    root.appendChild(h('section', { class: 'setup' }, [
      h('h2', { text: 'Players' }),
      h('p', { class: 'muted', text: 'In turn order.' }),
      players,
      button('+ Add player', function () { setup.players.push(''); saveSetup(); drawPlayers(); drawCounter(); }),
      h('h2', { text: 'Rounds' }),
      h('label', null, [rounds, ' rounds (one turn for each player per round)']),
      h('h2', { text: 'Decks' }),
      h('p', { class: 'muted', text: 'The decks are drawn from the parts of the tree you tick.' }),
      h('div', { class: 'toolbar' }, [
        button('Select all', function () { setAll(true); }),
        button('Select none', function () { setAll(false); }),
        button('Expand all', function () { expandAll(true); }),
        button('Collapse all', function () { expandAll(false); }),
      ]),
      picker,
      leaveOut,
      counter,
      error,
      button('Start the game', function () {
        var pool = G.poolOf(tree, setup.checked);
        try {
          state = G.newGame({ players: setup.players, rounds: setup.rounds, pool: pool, cards: cardsOf(pool), excluded: excludedOf(pool) }, rng);
        } catch (e) {
          error.textContent = e.message.replace(/^[A-Z_]+: /, '').replace(/^./, function (c) { return c.toUpperCase(); }) + '.';
          error.hidden = false;
          return;
        }
        ui = { picking: false, collapsed: {} };
        saveGame();
        render();
      }, 'btn primary start'),
    ]));
  }

  function pickerRow(id, redraw) {
    var node = tree.byId[id];
    var st = G.selectionState(tree, setup.checked, id);
    var box = h('input', { type: 'checkbox', checked: st === 'checked', disabled: st === 'empty',
      onchange: function () { G.toggle(tree, setup.checked, id); saveSetup(); redraw(); } });
    box.indeterminate = st === 'partial';
    var li = h('li', { class: node.kind });
    if (node.kind === 'category') {
      var open = !!setup.expanded[id];
      var n = G.decksUnder(tree, id).length;
      li.appendChild(h('div', { class: 'row' }, [
        button(open ? '▾' : '▸', function () {
          if (open) delete setup.expanded[id]; else setup.expanded[id] = true;
          saveSetup();
          redraw();
        }, 'twisty', !node.children || !node.children.length),
        h('label', null, [box, ' ', node.title]),
        langBadge(node),
        h('span', { class: 'muted', text: plural(n, 'deck') }),
      ]));
      if (open) {
        var ul = h('ul');
        node.children.forEach(function (c) { ul.appendChild(pickerRow(c, redraw)); });
        li.appendChild(ul);
      }
    } else {
      li.appendChild(h('div', { class: 'row' }, [
        h('span', { class: 'twisty-space' }),
        h('label', null, [box, ' ', node.title]),
        langBadge(node),
        h('span', { class: 'muted', text: plural(node.cards, 'card') }),
      ]));
    }
    return li;
  }

  // ---- play ----

  function scoreboard() {
    return h('aside', { class: 'scoreboard' }, [
      h('h2', { text: 'Round ' + Math.min(state.round, state.rounds) + ' of ' + state.rounds }),
      h('ol', null, state.players.map(function (p, i) {
        return h('li', { class: i === state.turn ? 'current' : '' }, [
          h('span', { class: 'name', text: p.name }), h('span', { class: 'score', text: String(p.score) }),
        ]);
      })),
      h('p', { class: 'muted', text: plural(G.remaining(state), 'question') + ' left in the game.' }),
      removedList(),
      button('Abandon the game', function () {
        if (!window.confirm('Abandon this game? The scores will be lost.')) return;
        state = null;
        saveGame();
        render();
      }, 'btn small quiet'),
    ]);
  }

  function removedList() {
    if (!state.removed.length) return null;
    return h('details', { class: 'removed' }, [
      h('summary', { text: 'Removed decks (' + state.removed.length + ')' }),
      h('ul', null, state.removed.map(function (d) {
        return h('li', null, [deckLabel(d), ' ',
          state.phase === 'draw' ? button('Put back', function () { G.restoreDeck(state, d); saveGame(); render(); }, 'btn small') : null]);
      })),
    ]);
  }

  function renderPlay() {
    var player = state.players[state.turn];
    var panel = h('section', { class: 'turn' }, [h('h2', null, [h('span', { class: 'player', text: player.name }), '’s turn'])]);
    root.appendChild(h('div', { class: 'game-play' }, [panel, scoreboard()]));
    if (state.phase === 'draw') drawPhase(panel);
    else questionPhase(panel);
  }

  function drawPhase(panel) {
    var deck = state.current.deck;
    var canPick = G.pickable(state).length > 0;
    if (ui.lastCard) panel.appendChild(h('p', { class: 'muted', text: 'That was the last card of the deck: another deck is drawn, at no cost.' }));
    panel.appendChild(h('div', { class: 'drawn' }, [
      h('p', { class: 'muted', text: 'Drawn deck' }),
      h('p', { class: 'deck' }, [deckLabel(deck)]),
      h('p', { class: 'muted', text: plural(G.unasked(state, deck), 'question') + ' left in this deck.' }),
    ]));
    panel.appendChild(h('div', { class: 'choices' }, [
      button('Play this deck (10 points)', function () { G.accept(state); ui.picking = false; saveGame(); render(); }, 'btn primary'),
      button(ui.picking ? 'Hide the other decks' : 'Choose another deck (5 points)', function () {
        ui.picking = !ui.picking;
        render();
      }, 'btn', !canPick),
    ]));
    if (!canPick) panel.appendChild(h('p', { class: 'muted', text: 'No other deck can be picked by this player.' }));
    if (ui.picking && canPick) panel.appendChild(deckChooser());
    panel.appendChild(h('div', { class: 'master' }, [
      h('span', { class: 'muted', text: 'Game master: ' }),
      button('Remove this deck from the game', function () {
        if (!window.confirm('Remove "' + G.pathTitles(tree, deck).join(' › ') + '" from the game, for every player? ' +
          'Another deck is drawn, at no cost for ' + state.players[state.turn].name + '.')) return;
        G.removeDeck(state, rng);
        ui.picking = false;
        saveGame();
        render();
      }, 'btn small quiet'),
    ]));
  }

  var BLOCKED = { drawn: 'the drawn deck', picked: 'already picked', removed: 'removed', empty: 'no question left' };

  /** The tree cut down to the game's decks; a click on a deck that can be picked picks it. */
  function deckChooser() {
    var projected = G.projectTree(tree, state.pool);
    function row(n) {
      if (n.kind === 'deck') {
        var why = G.pickBlock(state, n.id);
        return h('li', { class: 'deck' }, [
          why ? h('span', { class: 'blocked' }, [n.title, ' ', h('span', { class: 'muted', text: '(' + BLOCKED[why] + ')' })])
            : button(n.title, function () { G.pick(state, n.id); ui.picking = false; saveGame(); render(); }, 'pick'),
        ]);
      }
      var open = !ui.collapsed[n.id];
      return h('li', { class: 'category' }, [
        h('div', { class: 'row' }, [
          button(open ? '▾' : '▸', function () {
            if (open) ui.collapsed[n.id] = true; else delete ui.collapsed[n.id];
            render();
          }, 'twisty'),
          h('span', { text: n.title }),
        ]),
        open ? h('ul', null, n.children.map(row)) : null,
      ]);
    }
    return h('div', { class: 'chooser' }, [
      h('p', { class: 'muted', text: 'Pick a deck (5 points if correct):' }),
      h('ul', { class: 'tree-picker' }, projected ? projected.children.map(row) : []),
    ]);
  }

  function questionPhase(panel) {
    var cur = state.current;
    var points = G.POINTS[cur.mode];
    ui.lastCard = false;
    panel.appendChild(h('p', { class: 'deck' }, [deckLabel(cur.deck), ' ',
      h('span', { class: 'tag', text: (cur.mode === 'drawn' ? 'drawn deck: ' : 'picked deck: ') + points + ' points' })]));
    var list = h('ol', { class: 'cards game-card' });
    var status = h('p', { class: 'muted', text: 'Loading the card…' });
    function judge(correct) {
      if (!C.saveNotes(list)) return; // a note being typed; its panel says why it could not be saved
      G.answer(state, correct, rng);
      saveGame();
      render();
    }
    var verdict = h('div', { class: 'verdict', hidden: true }, [
      h('span', { class: 'muted', text: 'Game master: ' }),
      button('Correct (+' + points + ')', function () { judge(true); }, 'btn correct'),
      button('Wrong (0)', function () { judge(false); }, 'btn wrong'),
    ]);
    panel.appendChild(status);
    panel.appendChild(list);
    panel.appendChild(verdict);
    var mine = renderId;
    loadDeck(cur.deck).then(function (deck) {
      if (mine !== renderId) return;
      var id = G.chooseCard(state, deck.cards.map(function (c) { return c.id; }), rng);
      saveGame();
      var card = deck.cards.filter(function (c) { return c.id === id; })[0];
      var li = C.render(card, 'en', { disagree: { canReplace: G.canReplace(state), done: function () {
        var what = G.replaceCard(state, rng);
        if (what === 'kept') return;
        ui.lastCard = what === 'deck';
        saveGame();
        render();
      } } });
      li.classList.add('current');
      list.appendChild(li);
      status.hidden = true;
      verdict.hidden = false;
      C.typeset(list);
    }).catch(function (err) {
      if (mine !== renderId) return;
      if (window.console) console.error(err);
      status.textContent = 'The card could not be loaded. ';
      status.appendChild(button('Try again', render, 'btn small'));
    });
  }

  // ---- over ----

  function renderOver() {
    var n = state.end.rounds;
    var why = state.end.reason === 'rounds' ? 'All ' + plural(n, 'round') + ' played.'
      : state.end.reason === 'questions' ? 'The questions ran out: the game stopped after ' + plural(n, 'complete round') + '.'
        : 'Removing decks left too few questions to finish round ' + (n + 1) + ': its points were taken back, ' +
          'and the game stopped after ' + plural(n, 'complete round') + '.';
    var turns = state.history.filter(function (t) { return !t.cancelled; });
    root.appendChild(h('section', { class: 'over' }, [
      h('h2', { text: 'Game over' }),
      h('p', { text: why }),
      h('ol', { class: 'ranking' }, G.ranking(state).map(function (r) {
        return h('li', { class: r.place === 1 ? 'winner' : '' }, [
          h('span', { class: 'place', text: String(r.place) }), h('span', { class: 'name', text: r.name }),
          h('span', { class: 'score', text: plural(r.score, 'point') }),
        ]);
      })),
      h('div', { class: 'choices' }, [
        button('New game, same setup', function () {
          var pool = state.pool.filter(function (d) { return tree.byId[d] && tree.byId[d].cards > 0; });
          try {
            state = G.newGame({ players: state.players.map(function (p) { return p.name; }), rounds: setup.rounds,
              pool: pool, cards: cardsOf(pool), excluded: excludedOf(pool) }, rng);
          } catch (e) { window.alert(e.message); return; }
          ui = { picking: false, collapsed: {} };
          saveGame();
          render();
        }, 'btn primary'),
        button('Change the setup', function () { state = null; saveGame(); render(); }),
      ]),
      turns.length ? h('details', { class: 'history' }, [
        h('summary', { text: 'The turns (' + turns.length + ')' }),
        h('ol', null, turns.map(function (t) {
          return h('li', null, [
            h('span', { class: 'muted', text: 'Round ' + t.round + ', ' }), state.players[t.player].name, ': ', deckLabel(t.deck),
            h('span', { class: 'muted', text: ' (' + t.mode + ') ' }), t.correct ? '+' + t.points : 'wrong',
          ]);
        })),
      ]) : null,
    ]));
  }

  // ---- start ----

  function start() {
    root = document.getElementById('game');
    if (!root || !G || !C || !S) return;
    Promise.all([C.load('data/tree.json'), C.load('data/cards.json')]).then(function (loaded) {
      tree = G.makeTree(loaded[0]);
      cardIds = loaded[1];
      setup = S.read(KEY_SETUP) || defaultSetup();
      if (setup.leaveOut == null) setup.leaveOut = true; // a setup saved before there was a choice
      var known = {};
      Object.keys(setup.checked || {}).forEach(function (d) { if (tree.byId[d] && tree.byId[d].cards > 0) known[d] = true; });
      setup.checked = known;
      setup.expanded = setup.expanded || {};
      if (!setup.players || !setup.players.length) setup.players = ['', ''];
      var saved = S.read(KEY_GAME);
      state = saved && saved.version === G.VERSION ? saved : null;
      render();
    }).catch(function (err) {
      if (window.console) console.error(err);
      root.innerHTML = '';
      root.appendChild(h('p', { class: 'error', text: 'The tree of decks could not be loaded.' }));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
