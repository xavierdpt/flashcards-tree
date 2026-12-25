// log.html: the log of the fact-checking, from data/check-log.json ({labels, stances, entries}, made by
// server/check-log.js, all of it text). ?card=<id> shows one card.
// A change is a list of parts: a text that stays, or [what goes, what comes]. It is shown in one of three ways, chosen by
// the reader and kept in the browser (store.js): the two versions one above the other, side by side, or together in the text.
(function () {
  'use strict';
  var PAGE_SIZE = 30;

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function start() {
    var root = document.getElementById('check-log');
    if (!root) return;
    fetch(root.getAttribute('data-src')).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(show).catch(function (err) {
      console.error(err);
      root.textContent = root.getAttribute('data-error');
    });

    function show(data) {
      var L = data.labels;
      var card = Number(new URLSearchParams(location.search).get('card')) || null;
      var limit = PAGE_SIZE;
      var S = window.FcStore.local, KEY = window.FcStore.LOG_VIEW_KEY;
      var view = (S.read(KEY) || {}).v;
      if (!Object.prototype.hasOwnProperty.call(L.views, view)) view = 'stacked';
      var bar = el('div', 'toolbar');
      var label = el('label', null, L.filter + ' ');
      var select = el('select');
      select.appendChild(new Option(L.all, ''));
      Object.keys(L.kinds).forEach(function (k) {
        var n = data.entries.filter(function (e) { return e.kind === k; }).length;
        if (n) select.appendChild(new Option(L.kinds[k] + ' (' + n + ')', k));
      });
      label.appendChild(select);
      bar.appendChild(label);
      var display = el('label', null, L.display + ' ');
      var views = el('select');
      Object.keys(L.views).forEach(function (v) { views.appendChild(new Option(L.views[v], v)); });
      views.value = view;
      views.addEventListener('change', function () {
        view = views.value;
        try { S.write(KEY, { v: view }); } catch (err) { /* it is not remembered */ }
        draw();
      });
      display.appendChild(views);
      bar.appendChild(display);
      if (card) {
        bar.appendChild(el('span', 'muted', L.oneCard));
        var all = el('a', null, L.everyCard);
        all.href = 'log.html';
        bar.appendChild(all);
      }
      var list = el('ul', 'log-list');
      var more = el('button', 'btn', L.more);
      more.type = 'button';
      root.textContent = '';
      [bar, list, more].forEach(function (e) { root.appendChild(e); });

      /** One paragraph of a change: `sides` are the versions it holds, 0 for what goes and 1 for what comes. */
      function paragraph(parts, sides, className) {
        var p = el('p', className);
        parts.forEach(function (part) {
          var pieces = typeof part === 'string' ? [document.createTextNode(part)]
            : sides.filter(function (s) { return part[s]; }).map(function (s) { return el(s ? 'ins' : 'del', null, part[s]); });
          pieces.forEach(function (piece) {
            if (p.firstChild) p.appendChild(document.createTextNode(' '));
            p.appendChild(piece);
          });
        });
        return p;
      }

      function diff(parts) {
        var box = el('div', 'log-diff log-' + view);
        if (view === 'inline') box.appendChild(paragraph(parts, [0, 1], ''));
        else {
          [paragraph(parts, [0], 'log-before'), paragraph(parts, [1], 'log-after')].forEach(function (p) {
            if (p.firstChild || view === 'side') box.appendChild(p); // a field that was empty has one version
          });
        }
        return box;
      }

      function entry(e) {
        var li = el('li', 'log-entry');
        var head = el('p', 'log-head');
        head.appendChild(el('span', 'log-kind log-' + e.kind, L.kinds[e.kind]));
        head.appendChild(el('span', 'muted', ' ' + e.date + (e.sources ? ' · ' + e.sources + ' ' + (e.sources === 1 ? L.source : L.sources) : '')));
        if (e.reconstructed) head.appendChild(el('span', 'log-seed', L.reconstructed));
        li.appendChild(head);
        var q = el(e.href ? 'a' : 'span', 'log-question', e.question);
        if (e.href) q.href = e.href;
        li.appendChild(q);
        if (e.reason) li.appendChild(el('p', 'log-reason', e.reason));
        else if (e.kind === 'confirmed' || e.kind === 'corrected') li.appendChild(el('p', 'muted', L.noReason));
        (e.changes || []).forEach(function (c) {
          li.appendChild(el('p', 'log-field', L.fields[c.field]));
          li.appendChild(diff(c.parts));
        });
        if (e.unknown) li.appendChild(el('p', 'muted', L.unknown));
        if (e.evidence) {
          var ul = el('ul', 'log-evidence');
          e.evidence.forEach(function (v) {
            var what = v.from === null ? L.added + ' (' + data.stances[v.to] + ')' : v.to === null ? L.removed
              : v.from === v.to ? L.completed : data.stances[v.from] + ' → ' + data.stances[v.to];
            var item = el('li');
            var a = el(v.title ? 'a' : 'span', null, v.title || L.source + ' ' + v.source);
            if (v.title) a.href = 'references.html#source-' + v.source;
            item.appendChild(a);
            item.appendChild(document.createTextNode(': ' + what + (v.reason && v.reason !== e.reason ? '. ' + v.reason : '')));
            ul.appendChild(item);
          });
          li.appendChild(ul);
        }
        return li;
      }

      function draw() {
        var found = data.entries.filter(function (e) { return (!select.value || e.kind === select.value) && (!card || e.card === card); });
        list.textContent = '';
        found.slice(0, limit).forEach(function (e) { list.appendChild(entry(e)); });
        if (!found.length) list.appendChild(el('li', 'muted', L.none));
        more.hidden = found.length <= limit;
      }
      select.addEventListener('change', function () { limit = PAGE_SIZE; draw(); });
      more.addEventListener('click', function () { limit += PAGE_SIZE; draw(); });
      draw();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
