// my-cards.html: what the reader keeps in the browser (store.js).
//   - The bookmark folders. The folder shown is the current one, which the star and the search use.
//     Its cards are listed last added first; they are moved to another folder by drag and drop (a
//     selected card takes the whole selection with it), or with the "Move to…" list, for touch
//     screens and the keyboard. Moving a card always takes it out of the folder it comes from.
//   - The cards disagreed with, with their reasons: first those updated since the reader disagreed
//     (the version of the card is now greater than the one stored), which can be shown alone.
//   - Their export: a JSON file of [{id, title, reason, version, current_version}], where the title is
//     the text of the question, and version the one disagreed with; title and current_version are
//     null for a card that is no longer on the site. Exporting stores nothing and removes nothing.
//   - The questions come from the search index (data/search.json). Until it is loaded, the lists wait.
// The page is drawn again after each change, here or in another tab; the texts being typed stay.
(function () {
  'use strict';
  var PAGE_SIZE = 50;

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(text, onclick, className, disabled) {
    var b = el('button', className || 'btn small', text);
    b.type = 'button';
    b.disabled = !!disabled;
    b.addEventListener('click', onclick);
    return b;
  }

  function start() {
    var root = document.getElementById('my-cards');
    if (!root) return;
    var C = window.FcCards;
    var S = window.FcStore.local;
    var L = C.labels(document.documentElement.lang);
    var cards = null;      // card id -> {question (HTML), deck}, once the index is loaded
    var nodes = {};        // node id -> {title, parent, lang, page}
    var selected = {};     // card id -> true, in the current folder
    var shownFolder = null;
    var limits = { folder: PAGE_SIZE, reasons: PAGE_SIZE };
    var onlyUpdated = false;
    var dragged = null;    // ids of the cards being dragged
    var typing = null;     // {id: folder id or null for a new one, form}

    root.className = 'my-cards';
    var folderList = el('ul', 'folder-list');
    var newFolder = el('div');
    var status = el('p', 'muted');
    status.setAttribute('role', 'status');
    var error = el('p', 'mark-message');
    error.setAttribute('role', 'alert');
    var loading = el('p', 'muted', L.loading);
    var toolbar = el('div', 'toolbar');
    var bookmarks = el('ul', 'bookmark-list');
    var exportRow = el('div', 'toolbar');
    var reasons = el('ul', 'reason-list');
    var stored = el('p', 'muted');
    var folders = el('section'); // the list of folders stays in view within it
    [el('h2', null, L.folders), folderList, newFolder, el('p', 'muted', L.dragHint), error, toolbar, status, loading, bookmarks]
      .forEach(function (e) { folders.appendChild(e); });
    [folders, el('h2', null, L.disagreements), exportRow, reasons, stored].forEach(function (e) { root.appendChild(e); });

    /** Run a change of the store, and say why when it fails. */
    function attempt(kind, change, full) {
      error.textContent = '';
      try { change(); } catch (err) { error.textContent = C.errorText(err, L, full); return false; }
      C.changed(kind);
      return true;
    }

    // ---- what is common to both lists ----

    function pathOf(deck) {
      var path = [];
      for (var n = nodes[deck]; n && n.parent != null; n = nodes[n.parent]) path.unshift(n.title);
      return path.join(' › ');
    }

    /** The question of the card and a link to it on its deck page. */
    function body(id) {
      var div = el('div', 'body');
      var card = cards[id];
      if (!card) {
        div.appendChild(el('div', 'question muted', '#' + id + ' (' + L.gone + ')'));
        return div;
      }
      var q = el('div', 'question');
      q.innerHTML = card.question;
      div.appendChild(q);
      var where = el('div', 'where');
      var a = el('a', null, pathOf(card.deck));
      a.href = nodes[card.deck].page + '#card-' + id;
      a.draggable = false; // the card is dragged, not its link
      where.appendChild(a);
      div.appendChild(where);
      div.lang = nodes[card.deck].lang;
      return div;
    }

    function fill(list, ids, row, limit) {
      list.textContent = '';
      ids.slice(0, limits[limit]).forEach(function (id) { list.appendChild(row(id)); });
      if (ids.length > limits[limit]) {
        var li = el('li');
        li.appendChild(button(L.searchMore, function () { limits[limit] += PAGE_SIZE; draw(); }, 'btn'));
        list.appendChild(li);
      }
      C.typeset(list);
    }

    // ---- folders ----

    function type(folder) {
      error.textContent = '';
      if (typing) typing.form.remove();
      typing = null;
      try {
        typing = { id: folder ? folder.id : null, form: C.folderForm(L, folder, function () { typing = null; draw(); }) };
      } catch (err) { error.textContent = C.errorText(err, L, 'folderFull'); }
      draw();
      if (typing) typing.form.querySelector('input').focus();
    }

    function move(ids, from, to) {
      var target = S.folders().folders.filter(function (f) { return f.id === to; })[0];
      if (!target || !ids.length) return;
      if (!attempt('bookmark', function () { S.moveCards(ids, from, to); selected = {}; }, 'bookmarkFull')) return;
      status.textContent = ids.length + ' ' + (ids.length === 1 ? L.card : L.cards) + ' ' + L.moved + ' ' + C.folderName(target, L);
    }

    function folderRow(f, d) {
      var li = el('li', f.id === d.current ? 'current' : '');
      li.setAttribute('data-folder', f.id);
      if (typing && typing.id === f.id) { li.appendChild(typing.form); return li; }
      var name = C.folderName(f, L);
      var open = button(name + ' (' + f.cards.length + ')', function () {
        attempt('bookmark', function () { S.setCurrent(f.id); }, 'bookmarkFull');
      }, 'open');
      open.setAttribute('aria-pressed', String(f.id === d.current));
      li.appendChild(open);
      li.appendChild(button(L.folderRename, function () { type(f); }, 'btn small quiet'));
      li.appendChild(button(L.folderDelete, function () {
        var ask = L.folderDeleteAsk.replace('{n}', f.cards.length).replace('{name}', function () { return name; });
        if (f.cards.length && !window.confirm(ask)) return;
        attempt('bookmark', function () { S.deleteFolder(f.id); }, 'removeFull');
      }, 'btn small quiet', d.folders.length < 2));
      if (f.id !== d.current) {
        li.addEventListener('dragover', function (e) {
          if (!dragged) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          li.classList.add('drop');
        });
        li.addEventListener('dragleave', function (e) { if (!li.contains(e.relatedTarget)) li.classList.remove('drop'); });
        li.addEventListener('drop', function (e) {
          e.preventDefault();
          var ids = dragged;
          dragged = null;
          if (ids) move(ids, d.current, f.id);
        });
      }
      return li;
    }

    function selection(folder) { return folder.cards.filter(function (id) { return selected[id]; }); }

    function drawToolbar(d, folder) {
      var ids = selection(folder);
      toolbar.textContent = '';
      toolbar.hidden = !folder.cards.length;
      function select(on) {
        selected = {};
        if (on) folder.cards.forEach(function (id) { selected[id] = true; });
        draw();
      }
      toolbar.appendChild(button(L.selectAll, function () { select(true); }));
      toolbar.appendChild(button(L.selectNone, function () { select(false); }));
      var to = el('select');
      to.setAttribute('aria-label', L.moveTo);
      to.appendChild(new Option(L.moveTo, ''));
      d.folders.forEach(function (f) { if (f !== folder) to.appendChild(new Option(C.folderName(f, L), f.id)); });
      to.disabled = !ids.length || d.folders.length < 2;
      to.addEventListener('change', function () { if (to.value) move(ids, folder.id, Number(to.value)); });
      toolbar.appendChild(to);
      toolbar.appendChild(button(L.remove, function () {
        if (attempt('bookmark', function () { S.removeCards(ids, folder.id); }, 'removeFull')) selected = {};
      }, 'btn small quiet', !ids.length));
      toolbar.appendChild(el('span', 'muted', ids.length + ' ' + L.selected));
    }

    function bookmarkRow(id, d, folder) {
      var li = el('li', 'card current bookmarked');
      li.draggable = true;
      li.setAttribute('data-id', id);
      var box = el('input');
      box.type = 'checkbox';
      box.checked = !!selected[id];
      li.classList.toggle('selected', box.checked);
      var b = body(id);
      box.setAttribute('aria-label', b.querySelector('.question').textContent);
      box.addEventListener('change', function () {
        if (box.checked) selected[id] = true; else delete selected[id];
        li.classList.toggle('selected', box.checked);
        drawToolbar(d, folder);
      });
      li.appendChild(box);
      li.appendChild(b);
      li.addEventListener('dragstart', function (e) {
        dragged = selected[id] ? selection(folder) : [id];
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragged.join(',')); // Firefox needs some data
        if (dragged.length > 1) {
          var badge = el('div', 'drag-count', dragged.length + ' ' + L.cards);
          document.body.appendChild(badge);
          e.dataTransfer.setDragImage(badge, 0, 0);
          setTimeout(function () { badge.remove(); }, 0);
        }
      });
      li.addEventListener('dragend', function () {
        dragged = null;
        folderList.querySelectorAll('.drop').forEach(function (x) { x.classList.remove('drop'); });
      });
      return li;
    }

    // ---- disagreements ----

    function isUpdated(id, d) { return !!cards[id] && cards[id].version > d.version; }

    function reasonRow(id, d) {
      var reason = d.reason;
      var updated = isUpdated(id, d);
      var li = el('li', 'card current');
      li.setAttribute('data-id', id);
      li.appendChild(body(id));
      if (updated) li.appendChild(el('p', 'updated-since', C.updatedText(L, d.version, cards[id].version)));
      if (reason) li.appendChild(el('p', 'why', reason));
      var row = el('div', 'toolbar');
      row.appendChild(button(L.edit, function () { C.openReason(li, id, L); }));
      if (updated) {
        row.appendChild(button(L.stillDisagree, function () {
          attempt('disagree', function () { S.setReason(id, reason, cards[id].version); }, 'removeFull');
        }));
      }
      row.appendChild(button(L.remove, function () {
        attempt('disagree', function () { S.removeReason(id); }, 'removeFull');
      }, 'btn small quiet'));
      li.appendChild(row);
      return li;
    }

    function exportJson() {
      var all = S.disagreements();
      var parser = new DOMParser();
      var list = Object.keys(all).map(function (id) {
        var card = cards[id];
        return { id: Number(id), reason: all[id].reason, version: all[id].version, current: card ? card.version : null,
          title: card ? parser.parseFromString(card.question, 'text/html').body.textContent.replace(/\s+/g, ' ').trim() : null };
      }).map(function (x) { return { id: x.id, title: x.title, reason: x.reason, version: x.version, current_version: x.current }; });
      var url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2) + '\n'], { type: 'application/json' }));
      var a = el('a');
      a.href = url;
      a.download = 'flashcards-disagreements-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    // ---- drawing ----

    function draw() {
      var d = S.folders();
      var folder = d.folders.filter(function (f) { return f.id === d.current; })[0];
      if (shownFolder !== folder.id) { // another folder: nothing is selected in it
        shownFolder = folder.id;
        selected = {};
        limits.folder = PAGE_SIZE;
        status.textContent = '';
      }
      if (typing && typing.id != null && !d.folders.some(function (f) { return f.id === typing.id; })) typing = null;
      var active = document.activeElement; // a text being typed keeps the keyboard
      folderList.textContent = '';
      d.folders.forEach(function (f) { folderList.appendChild(folderRow(f, d)); });
      newFolder.textContent = '';
      newFolder.appendChild(typing && typing.id == null ? typing.form : button(L.folderNew, function () { type(null); }));

      var all = S.disagreements();
      var disagreed = Object.keys(all).map(Number);
      var updated = cards ? disagreed.filter(function (id) { return isUpdated(id, all[id]); }) : [];
      exportRow.textContent = '';
      exportRow.appendChild(button(L.exportJson, exportJson, 'btn primary', !cards || !disagreed.length));
      exportRow.appendChild(el('span', 'muted', disagreed.length ? disagreed.length + ' ' + (disagreed.length === 1 ? L.card : L.cards) : L.disagreementsNone));
      if (updated.length) {
        var only = el('label');
        var box = el('input');
        box.type = 'checkbox';
        box.checked = onlyUpdated;
        box.addEventListener('change', function () {
          onlyUpdated = box.checked;
          limits.reasons = PAGE_SIZE;
          draw();
          exportRow.querySelector('input').focus({ preventScroll: true });
        });
        only.appendChild(box);
        only.appendChild(document.createTextNode(' ' + L.onlyUpdated + ' (' + updated.length + ')'));
        exportRow.appendChild(only);
      } else onlyUpdated = false;

      drawToolbar(d, folder);
      if (cards) {
        fill(bookmarks, folder.cards.slice().reverse(), function (id) { return bookmarkRow(id, d, folder); }, 'folder');
        if (!folder.cards.length) bookmarks.appendChild(el('li', 'muted', L.folderEmpty));
        var open = {};
        reasons.querySelectorAll('.mark-panel').forEach(function (p) { open[p.closest('[data-id]').getAttribute('data-id')] = p; });
        var others = onlyUpdated ? [] : disagreed.filter(function (id) { return updated.indexOf(id) < 0; });
        fill(reasons, updated.concat(others), function (id) {
          var li = reasonRow(id, all[id]);
          if (open[id]) li.querySelector('.question').after(open[id]);
          return li;
        }, 'reasons');
      }
      if (active && active !== document.activeElement && active.isConnected) active.focus({ preventScroll: true });

      var u = S.usage();
      function kb(n) { return (n / 1000).toFixed(1) + ' kB'; }
      stored.textContent = L.stored + ': ' + L.storedBookmarks + ' ' + kb(u.bookmarks) + ', ' +
        L.storedDisagreements + ' ' + kb(u.disagreements) + ', ' + L.storedGame + ' ' + kb(u.game) + '.';
    }

    window.addEventListener('fc-change', draw);
    draw();
    function load() {
      loading.textContent = L.loading;
      C.load(root.getAttribute('data-src')).then(function (index) {
        var byId = {};
        index.nodes.forEach(function (n) { nodes[n.id] = n; });
        index.cards.forEach(function (c) { byId[c.id] = { question: c.question, deck: c.deck, version: c.version || 1 }; });
        cards = byId;
        loading.hidden = true;
        draw();
      }).catch(function (err) {
        console.error(err);
        loading.textContent = L.loadError + ' ';
        loading.appendChild(button('↻', load));
      });
    }
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
