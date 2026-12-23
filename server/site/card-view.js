// Cards of the site, built from the deck JSON written by server/export.js
// (data/decks/<id>.json, card HTML already rendered by shared/render.js). Used by the deck pages
// (deck.js) and the game (game.js), so that a card looks and behaves the same in both:
//   - first the question; a button reveals the short answer, then another the explanation, when
//     the card has one; each part shows its image under its text, when the card has one
//     (svg_images.md: question_image, answer_image, image);
//   - a click (or Enter) on an image opens it over the page, as large as the screen allows; a click
//     on the enlarged image zooms it further (scroll or drag to move around), a click beside it,
//     the close button or Escape closes it (see zoom() below);
//   - the references of the card (references.md), when it has some, close the explanation: a
//     folded list of the sources with their stance and justification, each linking to the source
//     and to its entry on references.html;
//   - a card marked "to be fact-checked" (references.md, to_check) says so above its question, from
//     the start;
//   - a star at the top right bookmarks the card: the ids of the bookmarked cards are kept in the
//     browser (localStorage, "fc-bookmarks"), and the search can be limited to them (search.js);
//   - beside it, a thumb down marks the card as one the reader disagrees with, kept the same way
//     ("fc-disagreements"), with its own filter in the search;
//   - window.FcCards.labels(lang): the interface words (assets/labels.js, from shared/labels.js);
//   - window.FcCards.typeset(element): MathJax on the maths of the element, once MathJax is ready
//     (before that, MathJax typesets the whole page when it starts).
(function () {
  'use strict';

  function labels(lang) {
    var all = window.FC_LABELS || {};
    var l = String(lang || 'en');
    return all[l] || all[l.split('-')[0]] || all.en || {};
  }

  function el(tag, className, html) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function button(reveal, text) {
    var b = el('button', 'reveal');
    b.type = 'button';
    b.setAttribute('data-reveal', reveal);
    b.textContent = text;
    return b;
  }

  // ---- enlarged images: one overlay for the page, opened by a click on any card image ----
  var overlay = null;

  /** Width of the image when it fits the screen, and when zoomed (in CSS px). */
  function zoomWidths(img) {
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var ratio = img.naturalWidth && img.naturalHeight ? img.naturalHeight / img.naturalWidth : 0.5;
    var fit = Math.max(200, Math.min(vw - 24, (vh - 72) / ratio));
    return { fit: fit, zoomed: Math.min(fit * 2.5, Math.max(fit, 1800)) };
  }

  function closeZoom() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove('zoom-open');
  }

  /** Show `source` (a card image) enlarged over the page. */
  function zoom(source, L) {
    closeZoom();
    overlay = el('div', 'zoom');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    if (source.alt) overlay.setAttribute('aria-label', source.alt);
    var close = el('button', 'zoom-close');
    close.type = 'button';
    close.setAttribute('aria-label', L.close || 'Close');
    close.textContent = '×';
    var img = el('img', 'zoom-image');
    img.src = source.src;
    img.alt = source.alt;
    img.title = L.zoomMore || '';
    var zoomed = false;
    function size() {
      var w = zoomWidths(source);
      img.style.width = (zoomed ? w.zoomed : w.fit) + 'px';
      overlay.classList.toggle('zoomed', zoomed);
    }
    overlay.addEventListener('click', function (e) {
      if (e.target !== img) { closeZoom(); return; }
      // zoom around the point clicked: keep it under the pointer
      var r = img.getBoundingClientRect();
      var fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      zoomed = !zoomed;
      size();
      var r2 = img.getBoundingClientRect();
      overlay.scrollLeft += r2.left + fx * r2.width - e.clientX;
      overlay.scrollTop += r2.top + fy * r2.height - e.clientY;
    });
    overlay.appendChild(close);
    overlay.appendChild(img);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('zoom-open');
    size();
    close.focus();
  }

  document.addEventListener('keydown', function (e) {
    if (overlay && e.key === 'Escape') { closeZoom(); e.preventDefault(); }
  });
  window.addEventListener('resize', function () { if (overlay) closeZoom(); });

  function image(parent, img, className, L) {
    if (!img) return;
    var e = el('img', 'card-image' + (className ? ' ' + className : ''));
    e.src = img.src;
    e.alt = img.alt || '';
    e.tabIndex = 0;
    e.setAttribute('role', 'button');
    e.title = L.zoomImage || '';
    e.addEventListener('click', function () { zoom(e, L); });
    e.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { zoom(e, L); ev.preventDefault(); }
    });
    parent.appendChild(e);
  }

  /** A 3D scene (three_scenes.md); its player and three.js are loaded only when it is on screen. */
  function scene(parent, s, L) {
    if (!s) return;
    var box = el('div', 'card-scene');
    parent.appendChild(box);
    // import() in a script resolves against the script (assets/), the others against the page
    import('./scene-view.js').then(function (player) {
      player.mountScene(box, {
        src: new URL(s.src, document.baseURI).href, three: new URL('assets/three.js', document.baseURI).href,
        title: s.title, labels: L,
      });
    }).catch(function (err) {
      if (window.console) console.error(err);
      box.textContent = L.sceneUnsupported || '';
      var reason = el('small', 'scene-reason');
      reason.textContent = String((err && err.message) || err);
      box.appendChild(reason);
    });
  }

  function references(parent, refs, L) {
    if (!refs || !refs.length) return;
    var d = el('details', 'references');
    var sum = el('summary');
    sum.textContent = (L.references || 'References') + ' (' + refs.length + ')';
    d.appendChild(sum);
    var ul = el('ul');
    refs.forEach(function (r) {
      var li = el('li', 'reference');
      var badge = el('span', 'stance stance-' + r.stance);
      badge.textContent = L[r.stance] || r.stance;
      li.appendChild(badge);
      li.appendChild(document.createTextNode(' '));
      li.appendChild(el('span', 'cite', r.cite));
      var more = el('a', 'ref-more', '↗');
      more.href = 'references.html#source-' + r.source;
      more.title = L.allCitations || '';
      li.appendChild(document.createTextNode(' '));
      li.appendChild(more);
      var j = el('div', 'justification', r.justification);
      if (r.locator) {
        var loc = el('span', 'muted locator');
        loc.textContent = r.locator;
        j.appendChild(loc);
      }
      li.appendChild(j);
      ul.appendChild(li);
    });
    d.appendChild(ul);
    parent.appendChild(d);
  }

  // ---- marks: the cards bookmarked, and those the reader disagrees with. Each kind is a JSON array
  // of card ids in localStorage, read again at each use, so that several tabs do not overwrite each
  // other. The label of a button is the interface word named after its kind. ----
  var THUMB_DOWN = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">' +
    '<path d="M7 3.5h9.5v11L12 21.5c-1.6 0-2.4-1-2.1-2.5l.8-4H4.6c-1.3 0-2.2-1.2-1.9-2.4l1.8-7.4c.3-1 1.2-1.7 2.5-1.7zM19 3.5h2.5v11H19z"/></svg>';
  var MARKS = {
    bookmark: { key: 'fc-bookmarks', off: '☆', on: '★' },
    disagree: { key: 'fc-disagreements', off: THUMB_DOWN, on: THUMB_DOWN }, // filled by the style sheet when on
  };

  /** The ids of the cards with a mark, oldest mark first. */
  function marked(kind) {
    try {
      var ids = JSON.parse(localStorage.getItem(MARKS[kind].key) || '[]');
      return Array.isArray(ids) ? ids : [];
    } catch (e) { return []; }
  }

  function drawMark(b, kind, ids) {
    var on = ids.indexOf(Number(b.getAttribute('data-card'))) >= 0;
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = on ? MARKS[kind].on : MARKS[kind].off;
  }

  /** Update every button of a kind: a card can be both in the deck and in the search results. */
  function drawMarks(kind) {
    var ids = marked(kind);
    document.querySelectorAll('[data-mark="' + kind + '"]').forEach(function (b) { drawMark(b, kind, ids); });
  }

  function toggleMark(kind, id) {
    var ids = marked(kind);
    var kept = ids.filter(function (x) { return x !== id; });
    if (kept.length === ids.length) kept.push(id);
    try {
      localStorage.setItem(MARKS[kind].key, JSON.stringify(kept));
    } catch (e) { if (window.console) console.error(e); } // storage off or full: the button does not change
    drawMarks(kind);
  }

  window.addEventListener('storage', function (e) { // changed in another tab
    Object.keys(MARKS).forEach(function (kind) {
      if (e.key === MARKS[kind].key || e.key === null) drawMarks(kind);
    });
  });

  function markButton(kind, id, L) {
    var b = el('button', 'mark mark-' + kind);
    b.type = 'button';
    b.setAttribute('data-mark', kind);
    b.setAttribute('data-card', id);
    b.setAttribute('aria-label', L[kind] || kind);
    b.title = L[kind] || kind;
    drawMark(b, kind, marked(kind));
    b.addEventListener('click', function () { toggleMark(kind, id); });
    return b;
  }

  /** A <li class="card"> for `card` ({id, question, answer, explanation, question_image, answer_image, image, scene, to_check}). */
  function render(card, lang) {
    var L = labels(lang);
    var li = el('li', 'card');
    li.id = 'card-' + card.id;
    var marks = el('div', 'marks');
    marks.appendChild(markButton('disagree', card.id, L));
    marks.appendChild(markButton('bookmark', card.id, L));
    li.appendChild(marks);
    if (card.to_check) {
      var note = el('p', 'to-check-note');
      var label = el('span', 'to-check');
      label.textContent = L.toCheck;
      note.appendChild(label);
      note.appendChild(document.createTextNode(' ' + L.toCheckNote));
      li.appendChild(note);
    }
    var q = el('div', 'question', card.question);
    image(q, card.question_image, 'card-image-inline', L);
    li.appendChild(q);
    li.appendChild(button('answer', L.showAnswer));
    var a = el('div', 'answer', card.answer);
    image(a, card.answer_image, 'card-image-inline', L);
    li.appendChild(a);
    if (card.explanation || card.image || card.scene || (card.references && card.references.length)) {
      li.appendChild(button('explanation', L.showExplanation));
      var ex = el('div', 'explanation');
      var h = el('h3');
      h.textContent = L.explanation;
      ex.appendChild(h);
      if (card.explanation) ex.insertAdjacentHTML('beforeend', card.explanation);
      image(ex, card.image, null, L);
      scene(ex, card.scene, L);
      references(ex, card.references, L);
      li.appendChild(ex);
    }
    li.addEventListener('click', function (e) {
      var b = e.target.closest('[data-reveal]');
      if (!b) return;
      li.classList.add(b.getAttribute('data-reveal') === 'answer' ? 'show-answer' : 'show-explanation');
    });
    return li;
  }

  function typeset(element) {
    var M = window.MathJax;
    if (M && M.startup && M.startup.promise && M.typesetPromise) {
      M.startup.promise.then(function () { return M.typesetPromise([element]); })
        .catch(function (err) { if (window.console) console.error(err); });
    }
  }

  /** Fetch a deck's JSON; resolves to {id, title, lang, math, cards}. */
  function load(src) {
    return fetch(src).then(function (r) {
      if (!r.ok) throw new Error(src + ': HTTP ' + r.status);
      return r.json();
    });
  }

  window.FcCards = { labels: labels, render: render, typeset: typeset, load: load, marked: marked, zoomOpen: function () { return !!overlay; } };
})();
