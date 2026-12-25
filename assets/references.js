// references.html: the filter, and unfolding the source an address points to.
//   - The filter keeps the sources whose title, authors, year or publisher have every word typed (case
//     and accents ignored), and that study what is chosen (humans, animals...), unfolds the publishers that hold them, and hides what is left empty.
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
    var E = window.FcEvidence;
    var unclassified = form.querySelector('[data-unclassified]'); // only those nobody looked at: the menus do not apply
    var status = form.querySelector('[role="status"]');
    var L = window.FC_LABELS[document.documentElement.lang] || window.FC_LABELS.en;
    var venues = all(document, '.venue').map(function (el) {
      var name = el.querySelector('.venue-name').textContent;
      return {
        el: el,
        sources: all(el, '.source').map(function (s) {
          var authors = s.querySelector('.authors');
          return { el: s, subjects: s.getAttribute('data-subjects'), text: normalize([name, s.querySelector('.cite').textContent, authors ? authors.textContent : ''].join(' ')) };
        }),
      };
    });
    var groups = all(document, '.venue-subject').concat(all(document, '.venue-type')); // inner ones first

    function filter() {
      var words = normalize(input.value).split(/\s+/).filter(Boolean);
      E.menus(form).forEach(function (m) { m.disabled = unclassified.checked; });
      var wanted = unclassified.checked ? {} : E.read(form);
      var any = words.length > 0 || Object.keys(wanted).length > 0 || unclassified.checked;
      var found = 0, unsure = 0; // unsure: they would match if someone had looked at them
      venues.forEach(function (v) {
        var kept = 0;
        v.sources.forEach(function (s) {
          var suits = unclassified.checked ? !s.subjects : E.matches(s.subjects, wanted), named = words.every(function (w) { return s.text.indexOf(w) >= 0; });
          var keep = named && suits === true;
          if (named && suits === null) unsure += 1;
          s.el.hidden = !keep;
          if (keep) kept += 1;
        });
        v.el.hidden = !kept;
        v.el.open = any && kept > 0;
        found += kept;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.venue:not([hidden])'); });
      status.textContent = !any ? '' : found ? found + ' ' + (found === 1 ? L.source : L.sources) : L.filterNone;
      if (unsure) status.textContent += ' ' + L.evidenceUnsure.replace('{n}', unsure);
    }

    function reveal() {
      var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      input.value = '';
      E.write(form, {});
      unclassified.checked = false;
      filter(); // the target may be filtered out
      var venue = target.closest('.venue');
      if (venue) venue.open = true;
      target.scrollIntoView({ block: 'start' });
    }

    input.addEventListener('input', filter);
    E.menus(form).concat(unclassified).forEach(function (m) { m.addEventListener('change', filter); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    window.addEventListener('hashchange', reveal);
    filter(); // what the browser kept by the browser on reload
    reveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
