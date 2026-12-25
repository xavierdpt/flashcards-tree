// storage.html: what takes room in the browser's storage, and removing it.
//   - The room used, by this site (each key of FcStore.KEY_REGISTRY) and by the other sites of the
//     same address, which share the storage: only their total is told, and nothing of theirs can be removed here.
//   - Browsers do not tell the limit: CAPACITY is what most of them allow, so the bar is an estimate.
//   - "Remove all" for a key asks first, says whether its content was exported (sync.js), and offers to
//     export. A single note or reason only needs a confirmation. Nothing can be undone.
//   - The largest notes and reasons, with the question of their card, from the search index.
(function () {
  'use strict';
  var CAPACITY = 5 * 1024 * 1024; // characters, keys included
  var LARGEST = 20;

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(text, onclick, className) {
    var b = el('button', className || 'btn small', text);
    b.type = 'button';
    b.addEventListener('click', onclick);
    return b;
  }

  function start() {
    var root = document.getElementById('storage');
    if (!root) return;
    var C = window.FcCards, S = window.FcStore.local, PREFIX = window.FcStore.PREFIX;
    var L = C.labels(document.documentElement.lang);
    var cards = null; // card id -> {question (HTML), href, lang}, once the index is loaded

    var summary = el('div');
    var status = el('p', 'muted');
    status.setAttribute('role', 'status');
    var error = el('p', 'mark-message');
    error.setAttribute('role', 'alert');
    var categories = el('div', 'storage-table');
    var largest = el('ul', 'largest-list');
    [summary, status, error, el('h2', null, L.storageByKind), categories, el('h2', null, L.storageLargest), largest]
      .forEach(function (e) { root.appendChild(e); });

    function amount(n) { return n.toLocaleString(document.documentElement.lang) + ' ' + L.characters; }
    function percent(n, total) { return total ? (100 * n / total).toFixed(n && n < total / 100 ? 1 : 0) + ' %' : '0 %'; }
    function name(key) { return L.storageNames[key.slice(PREFIX.length)] || key; }

    /** Run a change of the store, tell the page, and say how it went. */
    function attempt(change, done) {
      status.textContent = error.textContent = '';
      try { change(); status.textContent = done; } catch (err) { C.tell(error, C.errorText(err, L, 'removeFull')); }
      ['bookmark', 'disagree', 'note', 'flag'].forEach(C.changed); // draws again
    }

    /** Ask before removing all of `key`. */
    function askAll(key, size) {
      var d = el('dialog', 'mark-dialog mark-panel');
      var title = L.storageAsk.replace('{name}', function () { return name(key); });
      d.setAttribute('aria-label', title);
      d.appendChild(el('h2', null, title));
      d.appendChild(el('p', 'mark-message', L.storageWarning.replace('{size}', amount(size))));
      var exported = window.FcStore.isData(key);
      var state = el('p');
      function drawState() {
        state.className = window.FcSync.unsaved() ? 'updated-since' : 'muted';
        state.textContent = window.FcSync.unsaved() ? L.syncUnsaved : L.storageExported;
      }
      if (exported) { drawState(); d.appendChild(state); }
      var said = el('p', 'muted');
      said.setAttribute('role', 'status');
      d.appendChild(said);
      var actions = el('div', 'mark-actions');
      var cancel = button(L.cancel, function () { d.close(); }, 'btn small primary');
      actions.appendChild(cancel);
      if (exported) {
        actions.appendChild(button(L.storageExportFirst, function () {
          try { said.textContent = L.syncDone.replace('{name}', window.FcSync.download()); } catch (err) {
            C.tell(said, C.errorText(err, L, 'syncNotRecorded'));
          }
          drawState();
          draw();
        }));
      }
      actions.appendChild(button(L.storageRemoveAll, function () {
        d.close();
        attempt(function () { S.clear(key); }, L.storageRemoved.replace('{name}', function () { return name(key); }));
      }));
      d.appendChild(actions);
      d.addEventListener('close', function () { d.remove(); });
      document.body.appendChild(d);
      d.showModal();
      cancel.focus();
    }

    function drawSummary(a) {
      var total = a.own + a.others;
      summary.textContent = '';
      var bar = el('div', 'storage-bar');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', percent(total, CAPACITY));
      [['own', a.own], ['others', a.others]].forEach(function (x) {
        var part = el('span', x[0]);
        part.style.width = Math.min(100, 100 * x[1] / CAPACITY) + '%';
        bar.appendChild(part);
      });
      summary.appendChild(bar);
      summary.appendChild(el('p', null, L.storageUsed.replace('{used}', amount(total)).replace('{percent}', percent(total, CAPACITY))
        .replace('{left}', amount(Math.max(0, CAPACITY - total)))));
      summary.appendChild(el('p', null, L.storageOwn + ' ' + amount(a.own) + '. ' + L.storageOthers + ' ' + amount(a.others) + '.'));
      var estimate = el('p', 'muted', L.storageEstimate + ' ');
      var guide = el('a', null, L.learnMore);
      guide.href = 'guide-data.html#making-room';
      estimate.appendChild(guide);
      summary.appendChild(estimate);
    }

    function drawCategories(a) {
      categories.textContent = '';
      Object.keys(a.keys).sort(function (x, y) { return a.keys[y] - a.keys[x]; }).forEach(function (key) {
        var size = a.keys[key];
        var row = el('div', 'storage-row');
        row.setAttribute('data-key', key);
        row.appendChild(el('strong', null, name(key)));
        row.appendChild(el('span', 'muted', amount(size) + ' (' + percent(size, a.own) + ')'));
        row.appendChild(button(L.storageRemoveAll, function () { askAll(key, size); }, 'btn small quiet'));
        categories.appendChild(row);
      });
      if (!categories.firstChild) categories.appendChild(el('p', 'muted', L.storageEmpty));
    }

    function itemRow(item) {
      var li = el('li', 'card current');
      li.setAttribute('data-id', item.id);
      li.setAttribute('data-kind', item.kind);
      var card = cards && cards[item.id];
      var q = el('div', 'question' + (card ? '' : ' muted'), card ? null : '#' + item.id + (cards ? ' (' + L.gone + ')' : ''));
      if (card) {
        q.innerHTML = card.question;
        li.lang = card.lang;
      }
      li.appendChild(q);
      li.appendChild(el('p', 'why', item.text));
      var row = el('div', 'toolbar');
      row.appendChild(el('span', 'muted', (item.kind === 'note' ? L.note : L.storageReason) + ', ' + amount(item.size)));
      if (card) {
        var a = el('a', null, L.storageOpenCard);
        a.href = card.href;
        row.appendChild(a);
      }
      row.appendChild(button(L.remove, function () {
        if (!window.confirm(item.kind === 'note' ? L.storageAskNote : L.storageAskReason)) return;
        attempt(function () { if (item.kind === 'note') S.setNote(item.id, ''); else S.setReason(item.id, ''); }, L.storageItemRemoved);
      }, 'btn small quiet'));
      li.appendChild(row);
      return li;
    }

    function draw() {
      var a = S.audit();
      drawSummary(a);
      drawCategories(a);
      largest.textContent = '';
      S.largest(LARGEST).forEach(function (item) { largest.appendChild(itemRow(item)); });
      if (!largest.firstChild) largest.appendChild(el('li', 'muted', L.storageNoText));
      C.typeset(largest);
    }

    window.addEventListener('fc-change', draw);
    window.addEventListener('storage', draw); // any key: the other sites count too
    draw();
    C.load(root.getAttribute('data-src')).then(function (index) {
      var nodes = {};
      index.nodes.forEach(function (n) { nodes[n.id] = n; });
      cards = {};
      index.cards.forEach(function (c) { cards[c.id] = { question: c.question, href: nodes[c.deck].page + '#card-' + c.id, lang: nodes[c.deck].lang }; });
      draw();
    }).catch(function (err) { console.error(err); }); // the sizes and the texts are there without the questions
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
