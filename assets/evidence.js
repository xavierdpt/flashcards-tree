// The filter of references.html on what the documents study: window.FcEvidence, without the DOM except
// read() and write(); tested in test/evidence.test.js.
//   - `subjects`: what a document studies, separated by spaces ("humans lab"); empty when nobody looked.
//   - `wanted`: {humans: 'with' | 'without', ...}, one answer for each menu that is set.
(function (root) {
  'use strict';
  /** true, false, or null when nobody looked at the document. */
  function matches(subjects, wanted) {
    var names = Object.keys(wanted);
    if (!names.length) return true;
    if (!subjects) return null;
    var has = subjects.split(' ');
    return names.every(function (n) { return (has.indexOf(n) >= 0) === (wanted[n] === 'with'); });
  }

  function menus(form) { return Array.prototype.slice.call(form.querySelectorAll('[data-evidence]')); }

  root.FcEvidence = {
    matches: matches,
    menus: menus,
    /** What the menus of the form ask for. */
    read: function (form) {
      var wanted = {};
      menus(form).forEach(function (m) { if (m.value) wanted[m.getAttribute('data-evidence')] = m.value; });
      return wanted;
    },
    /** Set the menus of the form; what is not a choice is ignored. */
    write: function (form, wanted) {
      menus(form).forEach(function (m) {
        var v = wanted[m.getAttribute('data-evidence')];
        m.value = v === 'with' || v === 'without' ? v : '';
      });
    },
  };
})(typeof window !== 'undefined' ? window : this);
