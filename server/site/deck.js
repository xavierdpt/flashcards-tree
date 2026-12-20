// Deck pages: one card at a time.
//   - Previous / Next buttons and the left / right arrow keys move between the cards of the deck,
//     whatever has been revealed on the current card. Next on the last card goes back to the
//     first one; Previous is disabled on the first card.
//   - A card first shows its question; one click reveals the short answer, another the
//     explanation. Moving to another card hides them again.
//   - The address keeps the current card (#card-<id>), so a card can be linked to and reloading
//     stays on it.
// The cards are not in the page: they are fetched from the deck's JSON (data/decks/<id>.json, the
// data-src of the card list) and built by card-view.js. Without JavaScript the page says so.
(function () {
  'use strict';
  function start() {
    var list = document.querySelector('.cards[data-src]');
    var nav = document.querySelector('.deck-nav');
    var status = document.querySelector('[data-status]');
    if (!list || !nav) return;
    var L = FcCards.labels(document.documentElement.lang);
    status.textContent = L.loading;
    status.hidden = false;
    FcCards.load(list.getAttribute('data-src')).then(function (deck) {
      deck.cards.forEach(function (card) { list.appendChild(FcCards.render(card, deck.lang)); });
      status.hidden = true;
      FcCards.typeset(list);
      navigate(list, nav);
    }, function (err) {
      status.textContent = L.loadError;
      if (window.console) console.error(err);
    });
  }

  function navigate(list, nav) {
    var cards = Array.prototype.slice.call(list.children);
    if (!cards.length) return;
    var prev = nav.querySelector('[data-prev]');
    var next = nav.querySelector('[data-next]');
    var position = nav.querySelector('[data-position]');
    var current = 0;

    function reset(card) {
      card.classList.remove('show-answer', 'show-explanation');
    }

    function show(index, updateAddress) {
      current = Math.max(0, Math.min(cards.length - 1, index));
      cards.forEach(function (card, i) {
        card.classList.toggle('current', i === current);
        if (i !== current) reset(card);
      });
      position.textContent = (current + 1) + ' / ' + cards.length;
      prev.disabled = current === 0;
      if (updateAddress && window.history && history.replaceState) {
        history.replaceState(null, '', '#' + cards[current].id);
      }
    }

    function fromHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return i;
      return 0;
    }

    function goNext() { show((current + 1) % cards.length, true); }
    prev.addEventListener('click', function () { show(current - 1, true); });
    next.addEventListener('click', goNext);
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (FcCards.zoomOpen()) return; // an enlarged image is open: the arrows scroll it
      if (e.key === 'ArrowLeft') { show(current - 1, true); e.preventDefault(); }
      if (e.key === 'ArrowRight') { goNext(); e.preventDefault(); }
    });
    window.addEventListener('hashchange', function () { show(fromHash(), false); });

    nav.hidden = false;
    show(fromHash(), false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
