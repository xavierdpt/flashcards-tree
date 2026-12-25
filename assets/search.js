// Card search (search.html): the cards whose question has every word typed (case and accents
// ignored), optionally only those with an image or a 3D scene, only those that are fact-checked, only
// those bookmarked in the current folder, only those the reader disagrees with, only those updated
// since the reader disagreed, only those with a note, or only those flagged (all kept in the browser, store.js).
//   - The address holds the search: ?in=<node id> limits it to a subtree (the links of the category
//     and deck pages), q=<words> and <filter>=1 are written by each search, so that reloading, or
//     coming back from a card, runs it again.
//   - A search without words gives all the cards, within the filters checked.
//   - The index (data/search.json: the outline of the tree and the question of every card) is
//     downloaded by the first search only, then kept in memory.
//   - Progress: the response is read chunk by chunk and compared with the size of the file, which
//     the page knows (data-bytes). Content-Length would not do: GitHub Pages compresses the file,
//     so it gives the compressed size, while the chunks read are decompressed.
//   - The bar takes at least MIN_LOAD_MS to fill, so that it does not flash by on a fast network:
//     it shows the download or the elapsed time, whichever is further behind.
//   - The results are the cards themselves (card-view.js), with their reveal buttons. The question
//     comes from the index; the rest from the deck's JSON, loaded when the result nears the screen.
// The first part, without the DOM, is window.FcSearch (tested in test/search.test.js).
(function (root) {
  'use strict';
  var MIN_LOAD_MS = 3000;
  var PAGE_SIZE = 50;

  /** Lowercase, without accents, with straight apostrophes. */
  function normalize(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u2019/g, "'").toLowerCase();
  }

  /** The index ready for searching; `toText` turns the HTML of a question into its text, for the
   *  questions without a text of their own (those with maths, or with a handwritten question_text, have one). */
  function prepare(data, toText) {
    var nodes = {};
    data.nodes.forEach(function (n) { nodes[n.id] = n; });
    return {
      nodes: nodes,
      cards: data.cards.map(function (c) {
        return { id: c.id, deck: c.deck, question: c.question, image: !!c.image, scene: !!c.scene, checked: !!c.checked, tested: !!c.tested, version: c.version || 1, text: normalize(c.text != null ? c.text : toText(c.question)) };
      }),
    };
  }

  /** The nodes from the root to `id`. */
  function pathOf(index, id) {
    var path = [];
    for (var n = index.nodes[id]; n; n = index.nodes[n.parent]) path.unshift(n);
    return path;
  }

  /** The cards under node `scope` with every word of `query`, in tree order;
   *  `only`, when given, is the list of card ids to look in (the bookmarks, the disagreements). */
  function search(index, query, scope, mediaOnly, only, checkedOnly, testedOnly) {
    var words = normalize(query).split(/\s+/).filter(Boolean);
    var inScope = {};
    return index.cards.filter(function (c) {
      if (only && only.indexOf(c.id) < 0) return false;
      if (mediaOnly && !c.image && !c.scene) return false;
      if (checkedOnly && !c.checked) return false;
      if (testedOnly && !c.tested) return false;
      if (!(c.deck in inScope)) inScope[c.deck] = pathOf(index, c.deck).some(function (n) { return n.id === scope; });
      return inScope[c.deck] && words.every(function (w) { return c.text.indexOf(w) >= 0; });
    });
  }

  /** What the bar shows (0 to 1): the download or the minimum time, whichever is further behind. */
  function progress(received, total, elapsed) {
    return Math.min(1, total > 0 ? received / total : 0, elapsed / MIN_LOAD_MS);
  }

  /** Fetch JSON, calling onBytes(bytes received so far, decompressed) after each chunk. */
  async function download(url, onBytes) {
    var response = await fetch(url);
    if (!response.ok) throw new Error(url + ': HTTP ' + response.status);
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var text = '';
    var received = 0;
    for (;;) {
      var part = await reader.read();
      if (part.done) break;
      received += part.value.length;
      text += decoder.decode(part.value, { stream: true });
      onBytes(received);
    }
    return JSON.parse(text + decoder.decode());
  }

  root.FcSearch = {
    MIN_LOAD_MS: MIN_LOAD_MS, normalize: normalize, prepare: prepare, pathOf: pathOf,
    search: search, progress: progress, download: download,
  };
  if (typeof document === 'undefined') return;

  // ---- the search form of the page ----

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function addScript(src, onload) {
    var s = el('script');
    s.src = src;
    if (onload) s.onload = onload;
    document.head.appendChild(s);
  }

  /** MathJax on `element`; loaded now if the page did not need it so far. */
  var requested = false;
  function typeset(element, url) {
    if (!element.querySelector('.math')) return;
    if (!root.MathJax) {
      if (requested) return;
      requested = true;
      addScript('assets/mathjax-config.js', function () { addScript(url); }); // typesets the page when it starts
      return;
    }
    var M = root.MathJax;
    if (!M.startup || !M.startup.promise) return; // still loading: it will typeset the page
    M.startup.promise.then(function () { return M.typesetPromise([element]); })
      .catch(function (err) { console.error(err); });
  }

  function start() {
    var form = document.querySelector('.search');
    if (!form) return;
    var FcCards = root.FcCards;
    var L = FcCards.labels(document.documentElement.lang);
    var input = form.querySelector('[type=search]');
    var filters = {}; // name -> checkbox
    form.querySelectorAll('[data-filter]').forEach(function (box) { filters[box.getAttribute('data-filter')] = box; });
    var submit = form.querySelector('[type=submit]');
    var loading = document.querySelector('.search-loading');
    var bar = loading.querySelector('progress');
    var percent = loading.querySelector('[data-percent]');
    var status = document.querySelector('.search-status');
    var results = document.querySelector('.search-results');
    var params = new URLSearchParams(location.search);
    var scope = Number(params.get('in')) || Number(form.getAttribute('data-root'));
    var total = Number(form.getAttribute('data-bytes'));
    var mathjax = form.getAttribute('data-mathjax');
    var index = null;
    var decks = {}; // deck id -> promise of its cards
    var observer = null; // completes the results that come near the screen
    var busy = false;

    async function load() {
      var begun = performance.now();
      var received = 0;
      var frame = 0;
      function draw() {
        var p = progress(received, total, performance.now() - begun);
        bar.value = p;
        percent.textContent = Math.floor(p * 100) + ' %';
        frame = requestAnimationFrame(draw);
      }
      loading.hidden = false;
      draw();
      try {
        var done = await Promise.all([
          download(form.getAttribute('data-src'), function (n) { received = n; }),
          new Promise(function (resolve) { setTimeout(resolve, MIN_LOAD_MS); }),
        ]);
        var parser = new DOMParser();
        return prepare(done[0], function (html) { return parser.parseFromString(html, 'text/html').body.textContent; });
      } finally {
        cancelAnimationFrame(frame);
        loading.hidden = true;
      }
    }

    /** The cards of a deck by id, from its JSON (loaded once, and again after a failure). */
    function loadDeck(id) {
      if (!decks[id]) {
        decks[id] = FcCards.load('data/decks/' + id + '.json').then(function (deck) {
          var byId = {};
          deck.cards.forEach(function (c) { byId[c.id] = c; });
          return byId;
        });
        decks[id].catch(function () { delete decks[id]; });
      }
      return decks[id];
    }

    /** `card` as on the deck pages, with a line under it: its deck (a link to the card there) and its media. */
    function cardElement(found, card) {
      var path = pathOf(index, found.deck);
      var deck = path[path.length - 1];
      var li = FcCards.render(card, deck.lang);
      li.classList.add('current');
      li.lang = deck.lang;
      var where = el('div', 'muted where');
      var a = el('a', null, path.slice(1).map(function (n) { return n.title; }).join(' › '));
      a.href = deck.page + '#card-' + found.id;
      where.appendChild(a);
      if (found.image) where.appendChild(el('span', 'media-badge', L.image));
      if (found.scene) where.appendChild(el('span', 'media-badge', L.scene));
      li.appendChild(where);
      return li;
    }

    /** Put the whole card in place of `li`, which has only the question, from the index. */
    function complete(li, found) {
      loadDeck(found.deck).then(function (cards) {
        if (!li.isConnected) return; // another search since
        var full = cardElement(found, cards[found.id]);
        if (li.classList.contains('show-answer')) full.classList.add('show-answer'); // clicked meanwhile
        var active = document.activeElement;
        var focused = li.contains(active);
        var panels = li.querySelectorAll('.mark-panel, .mark-message[data-notice]'); // opened meanwhile, maybe with a text
        li.replaceWith(full);
        panels.forEach(function (p) { full.querySelector('.question').after(p); });
        if (focused && full.contains(active)) active.focus({ preventScroll: true });
        else if (focused) full.querySelector(full.classList.contains('show-answer') ? '.where a' : '.reveal').focus({ preventScroll: true });
        typeset(full, mathjax);
      }).catch(function (err) {
        console.error(err);
        li.querySelector('.answer').textContent = L.loadError;
      });
    }

    /** The ids of the cards to look in, from the marks kept in the browser; null for all the cards. */
    function markedIds() {
      var lists = [];
      if (filters.bookmarked.checked) lists.push(FcCards.marked('bookmark'));
      if (filters.disagreed.checked) lists.push(FcCards.marked('disagree'));
      if (filters.noted.checked) lists.push(FcCards.marked('note'));
      if (filters.flagged.checked) lists.push(FcCards.marked('flag'));
      if (filters.updated.checked) {
        var mine = root.FcStore.local.disagreements();
        lists.push(index.cards.filter(function (c) { return mine[c.id] && c.version > mine[c.id].version; })
          .map(function (c) { return c.id; }));
      }
      if (!lists.length) return null;
      return lists[0].filter(function (id) { return lists.every(function (ids) { return ids.indexOf(id) >= 0; }); });
    }

    /** Write the search in the address. */
    function remember() {
      var p = new URLSearchParams();
      if (params.get('in')) p.set('in', params.get('in'));
      p.set('q', input.value);
      Object.keys(filters).forEach(function (name) { if (filters[name].checked) p.set(name, '1'); });
      history.replaceState(null, '', '?' + p);
    }

    function show() {
      remember();
      var found = search(index, input.value, scope, filters.media.checked, markedIds(), filters.checked.checked, filters.tested.checked);
      var shown = 0;
      status.textContent = found.length ? found.length + ' ' + (found.length === 1 ? L.card : L.cards) : L.searchNone;
      results.textContent = '';
      if (observer) observer.disconnect();
      var waiting = new Map(); // result -> what the index says of its card
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          observer.unobserve(e.target);
          complete(e.target, waiting.get(e.target));
        });
      }, { rootMargin: '300px' });
      var list = el('ul');
      var more = el('button', 'btn', L.searchMore);
      more.type = 'button';
      function next() {
        found.slice(shown, shown + PAGE_SIZE).forEach(function (card) {
          var li = cardElement(card, { id: card.id, version: card.version, question: card.question, answer: '' });
          list.appendChild(li);
          waiting.set(li, card);
          observer.observe(li);
          typeset(li, mathjax);
        });
        shown += PAGE_SIZE;
        more.hidden = shown >= found.length;
      }
      more.addEventListener('click', next);
      results.appendChild(list);
      results.appendChild(more);
      next();
    }

    async function run() {
      if (busy) return;
      if (!index) {
        busy = submit.disabled = true;
        status.textContent = '';
        try {
          index = await load();
        } catch (err) {
          console.error(err);
          status.textContent = L.searchError;
          return;
        } finally {
          busy = submit.disabled = false;
        }
      }
      show();
    }

    // the filter of the bookmarks names the current folder
    var folder = el('span');
    filters.bookmarked.parentNode.appendChild(folder);
    function nameFolder() { folder.textContent = ' (' + FcCards.folderName(root.FcStore.local.currentFolder(), L) + ')'; }
    root.addEventListener('fc-change', nameFolder);
    nameFolder();

    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    Object.keys(filters).forEach(function (name) {
      filters[name].addEventListener('change', function () { if (index) run(); });
    });

    // the subtree searched, named with a link to its page
    if (params.get('in')) {
      FcCards.load('data/tree.json').then(function (tree) {
        var node = tree.nodes.filter(function (n) { return n.id === scope; })[0];
        if (!node) return;
        var line = document.querySelector('.search-scope');
        var a = line.querySelector('[data-scope]');
        a.textContent = node.title;
        a.href = node.page;
        line.hidden = false;
      }).catch(function (err) { console.error(err); });
    }
    // the search of the address
    input.value = params.get('q') || '';
    Object.keys(filters).forEach(function (name) { filters[name].checked = params.get(name) === '1'; });
    if (params.has('q') || Object.keys(filters).some(function (name) { return filters[name].checked; })) run();
    else input.focus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : this);
