// Cards of the site, built from the deck JSON written by server/export.js
// (data/decks/<id>.json, card HTML already rendered by shared/render.js). Used by the deck pages
// (deck.js) and the game (game.js), so that a card looks and behaves the same in both:
//   - first the question; a button reveals the short answer, then another the explanation (with
//     the card's image under it), when the card has one;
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

  /** A <li class="card"> for `card` ({id, question, answer, explanation, image}). */
  function render(card, lang) {
    var L = labels(lang);
    var li = el('li', 'card');
    li.id = 'card-' + card.id;
    li.appendChild(el('div', 'question', card.question));
    li.appendChild(button('answer', L.showAnswer));
    li.appendChild(el('div', 'answer', card.answer));
    if (card.explanation || card.image) {
      li.appendChild(button('explanation', L.showExplanation));
      var ex = el('div', 'explanation');
      var h = el('h3');
      h.textContent = L.explanation;
      ex.appendChild(h);
      if (card.explanation) ex.insertAdjacentHTML('beforeend', card.explanation);
      if (card.image) {
        var img = el('img', 'card-image');
        img.src = card.image.src;
        img.alt = card.image.alt || '';
        ex.appendChild(img);
      }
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

  window.FcCards = { labels: labels, render: render, typeset: typeset, load: load };
})();
