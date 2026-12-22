// Card search on the category and deck pages: the cards of the page's subtree whose question has
// every word typed (case and accents ignored), optionally only those with an image or a 3D scene.
//   - The index (data/search.json: the outline of the tree and the question of every card) is
//     downloaded by the first search of the page only, then kept in memory.
//   - Progress: the response is read chunk by chunk and compared with the size of the file, which
//     the page knows (data-bytes). Content-Length would not do: GitHub Pages compresses the file,
//     so it gives the compressed size, while the chunks read are decompressed.
//   - The bar takes at least MIN_LOAD_MS to fill, so that it does not flash by on a fast network:
//     it shows the download or the elapsed time, whichever is further behind.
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
        return { id: c.id, deck: c.deck, question: c.question, image: !!c.image, scene: !!c.scene, text: normalize(c.text != null ? c.text : toText(c.question)) };
      }),
    };
  }

  /** The nodes from the root to `id`. */
  function pathOf(index, id) {
    var path = [];
    for (var n = index.nodes[id]; n; n = index.nodes[n.parent]) path.unshift(n);
    return path;
  }

  /** The cards under node `scope` with every word of `query`, in tree order. */
  function search(index, query, scope, mediaOnly) {
    var words = normalize(query).split(/\s+/).filter(Boolean);
    var inScope = {};
    return index.cards.filter(function (c) {
      if (mediaOnly && !c.image && !c.scene) return false;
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
  function typeset(element, url) {
    if (!element.querySelector('.math')) return;
    if (!root.MathJax) {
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
    var lang = document.documentElement.lang;
    var L = root.FC_LABELS[lang] || root.FC_LABELS[lang.split('-')[0]] || root.FC_LABELS.en;
    var input = form.querySelector('[type=search]');
    var media = form.querySelector('[type=checkbox]');
    var submit = form.querySelector('[type=submit]');
    var loading = document.querySelector('.search-loading');
    var bar = loading.querySelector('progress');
    var percent = loading.querySelector('[data-percent]');
    var status = document.querySelector('.search-status');
    var results = document.querySelector('.search-results');
    var scope = Number(form.getAttribute('data-node'));
    var total = Number(form.getAttribute('data-bytes'));
    var index = null;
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

    function item(card) {
      var path = pathOf(index, card.deck);
      var deck = path[path.length - 1];
      var li = el('li');
      li.lang = deck.lang;
      var a = el('a');
      a.href = deck.page + '#card-' + card.id;
      var question = el('div', 'question');
      question.innerHTML = card.question; // rendered by the site generator, like the deck JSON
      a.appendChild(question);
      li.appendChild(a);
      var where = el('div', 'muted where', path.slice(1).map(function (n) { return n.title; }).join(' › '));
      if (card.image) where.appendChild(el('span', 'media-badge', L.image));
      if (card.scene) where.appendChild(el('span', 'media-badge', L.scene));
      li.appendChild(where);
      if (deck.id === scope) {
        // a card of this very page: deck.js shows it when the address changes
        a.addEventListener('click', function () {
          setTimeout(function () {
            var target = document.getElementById('card-' + card.id);
            if (target) target.scrollIntoView({ block: 'center' });
          }, 50);
        });
      }
      return li;
    }

    function show() {
      var found = search(index, input.value, scope, media.checked);
      var shown = 0;
      status.textContent = found.length ? found.length + ' ' + (found.length === 1 ? L.card : L.cards) : L.searchNone;
      results.textContent = '';
      var list = el('ul');
      var more = el('button', 'btn', L.searchMore);
      more.type = 'button';
      function next() {
        found.slice(shown, shown + PAGE_SIZE).forEach(function (card) {
          var li = item(card);
          list.appendChild(li);
          typeset(li, form.getAttribute('data-mathjax'));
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
      if (!input.value.trim() && !media.checked) {
        status.textContent = '';
        results.textContent = '';
        return;
      }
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

    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    media.addEventListener('change', function () { if (index) run(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : this);
