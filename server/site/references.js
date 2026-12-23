// references.html: the filter, and unfolding the source an address points to.
//   - The filter keeps the sources whose title, authors, year or publisher have every word typed (case
//     and accents ignored), unfolds the publishers that hold them, and hides what is left empty.
//     Clearing it folds everything again.
//   - #source-<id> (the links from the cards) unfolds the publisher of that source and scrolls to it.
// Without JavaScript the publishers still unfold (<details>); only the filter is missing.
(function () {
  'use strict';
  function normalize(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u2019/g, "'").toLowerCase();
  }
  function all(root, selector) { return Array.prototype.slice.call(root.querySelectorAll(selector)); }

  function start() {
    var form = document.querySelector('.sources-filter');
    if (!form) return;
    var input = form.querySelector('input');
    var status = form.querySelector('[role="status"]');
    var L = window.FC_LABELS[document.documentElement.lang] || window.FC_LABELS.en;
    var venues = all(document, '.venue').map(function (el) {
      var name = el.querySelector('.venue-name').textContent;
      return {
        el: el,
        sources: all(el, '.source').map(function (s) {
          var authors = s.querySelector('.authors');
          return { el: s, text: normalize([name, s.querySelector('.cite').textContent, authors ? authors.textContent : ''].join(' ')) };
        }),
      };
    });
    var groups = all(document, '.venue-subject').concat(all(document, '.venue-type')); // inner ones first

    function filter() {
      var words = normalize(input.value).split(/\s+/).filter(Boolean);
      var found = 0;
      venues.forEach(function (v) {
        var kept = 0;
        v.sources.forEach(function (s) {
          var keep = words.every(function (w) { return s.text.indexOf(w) >= 0; });
          s.el.hidden = !keep;
          if (keep) kept += 1;
        });
        v.el.hidden = !kept;
        v.el.open = words.length > 0 && kept > 0;
        found += kept;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.venue:not([hidden])'); });
      status.textContent = !words.length ? '' : found ? found + ' ' + (found === 1 ? L.source : L.sources) : L.filterNone;
    }

    function reveal() {
      var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      if (input.value) { input.value = ''; filter(); } // the target may be filtered out
      var venue = target.closest('.venue');
      if (venue) venue.open = true;
      target.scrollIntoView({ block: 'start' });
    }

    input.addEventListener('input', filter);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    window.addEventListener('hashchange', reveal);
    if (input.value) filter(); // kept by the browser on reload
    reveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
