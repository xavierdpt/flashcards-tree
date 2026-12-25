// my-cards.html: what the reader keeps in the browser (store.js).
//   - The bookmark folders. The folder shown is the current one, which the star and the search use.
//     Its cards are listed last added first; they are moved to another folder by drag and drop (a
//     selected card takes the whole selection with it), or with the "Move to…" list, for touch
//     screens and the keyboard. Moving a card always takes it out of the folder it comes from.
//   - The cards disagreed with, with their reasons: first those updated since the reader disagreed
//     (the version of the card is now greater than the one stored), which can be shown alone.
//   - The cards with a note, and those flagged. A card can be in several lists.
//   - Their export. "Disagreements only", the default, is made to be sent: a JSON file of [{id, title, reason,
//     version, current_version}], with no note nor flag. Without it, the three lists: a JSON file of [{id, title, disagreed, reason, version, current_version, note,
//     flagged}], where the title is the text of the question, and version the one disagreed with;
//     reason and version are null without a disagreement, note is null without a note, and title and
//     current_version are null for a card that is no longer on the site. Exporting stores nothing and removes nothing.
//   - Moving everything to another device, with an export to a file and an import: sync.js.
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
    var limits = { folder: PAGE_SIZE, reasons: PAGE_SIZE, notes: PAGE_SIZE, flags: PAGE_SIZE };
    var onlyUpdated = false;
    var onlyDisagreements = true; // what is exported: private notes only when the reader asks for them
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
    var filterRow = el('div', 'toolbar');
    var notes = el('ul', 'note-list');
    var flags = el('ul', 'flag-list');
    var exportRow = el('div', 'toolbar');
    var exportNote = el('p', 'export-note'); // what the file does not hold: it is not a backup
    var reasons = el('ul', 'reason-list');
    var stored = el('p', 'muted');
    var sync = el('section', 'sync');
    window.FcSync.mount(sync, L);
    var folders = el('section'); // the list of folders stays in view within it
    [el('h2', null, L.folders), folderList, newFolder, el('p', 'muted', L.dragHint), error, toolbar, status, loading, bookmarks]
      .forEach(function (e) { folders.appendChild(e); });
    [folders, el('h2', null, L.disagreements), filterRow, reasons, el('h2', null, L.notes), notes,
      el('h2', null, L.flags), flags, el('h2', null, L.exportTitle), exportRow, exportNote, el('h2', null, L.syncTitle), sync, stored].forEach(function (e) { root.appendChild(e); });

    /** Run a change of the store, and say why when it fails. */
    function attempt(kind, change, full) {
      error.textContent = '';
      try { change(); } catch (err) { C.tell(error, C.errorText(err, L, full)); return false; }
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
      } catch (err) { C.tell(error, C.errorText(err, L, 'folderFull')); }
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
        error.textContent = '';
        try { C.removeDisagreement(id, L); } catch (err) { C.tell(error, C.errorText(err, L, 'removeFull')); }
      }, 'btn small quiet'));
      li.appendChild(row);
      return li;
    }

    // ---- notes and flags ----

    function noteRow(id, note) {
      var li = el('li', 'card current');
      li.setAttribute('data-id', id);
      li.appendChild(body(id));
      li.appendChild(el('p', 'why', note));
      var row = el('div', 'toolbar');
      row.appendChild(button(L.edit, function () { C.openNote(li, id, L); }));
      li.appendChild(row);
      return li;
    }

    function flagRow(id) {
      var li = el('li', 'card current');
      li.setAttribute('data-id', id);
      li.appendChild(body(id));
      var row = el('div', 'toolbar');
      row.appendChild(button(L.unflag, function () { attempt('flag', function () { S.toggleFlag(id); }, 'removeFull'); }, 'btn small quiet'));
      li.appendChild(row);
      return li;
    }

    /** fill(), keeping the panels open in the list, with the text typed in them. */
    function refill(list, ids, row, limit) {
      var open = {};
      list.querySelectorAll('.mark-panel').forEach(function (p) { open[p.closest('[data-id]').getAttribute('data-id')] = p; });
      fill(list, ids, function (id) {
        var li = row(id);
        if (open[id]) li.querySelector('.question').after(open[id]);
        return li;
      }, limit);
    }

    /** The ids of the cards to export, in increasing order. */
    function exported() {
      var ids = {};
      S.disagreed().concat(S.noted(), S.flagged()).forEach(function (id) { ids[id] = true; });
      return Object.keys(ids).map(Number);
    }

    function titleOf(id) {
      return cards[id] ? new DOMParser().parseFromString(cards[id].question, 'text/html').body.textContent.replace(/\s+/g, ' ').trim() : null;
    }

    function download(list, name) {
      var url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2) + '\n'], { type: 'application/json' }));
      var a = el('a');
      a.href = url;
      a.download = 'flashcards-' + name + '-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    /** The disagreements alone: this file is made to be sent, so it holds nothing else of the reader's. */
    function exportDisagreements() {
      var all = S.disagreements();
      download(S.disagreed().map(function (id) {
        return { id: id, title: titleOf(id), reason: all[id].reason, version: all[id].version, current_version: cards[id] ? cards[id].version : null };
      }), 'disagreements');
    }

    /** Everything, for the reader: private notes and flags included. */
    function exportAll() {
      var all = S.disagreements(), written = S.notes(), flagged = S.flagged();
      download(exported().map(function (id) {
        var d = all[id];
        return {
          id: id, title: titleOf(id),
          disagreed: !!d, reason: d ? d.reason : null, version: d ? d.version : null, current_version: cards[id] ? cards[id].version : null,
          note: written[id] || null, flagged: flagged.indexOf(id) >= 0,
        };
      }), 'my-cards');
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
      var written = S.notes(), noted = S.noted(), flagged = S.flagged().reverse(); // last flagged first
      var count = onlyDisagreements ? disagreed.length : exported().length;
      exportRow.textContent = '';
      exportRow.appendChild(button(L.exportJson, onlyDisagreements ? exportDisagreements : exportAll, 'btn primary', !cards || !count));
      var choice = el('label');
      var alone = el('input');
      alone.type = 'checkbox';
      alone.checked = onlyDisagreements;
      alone.addEventListener('change', function () {
        onlyDisagreements = alone.checked;
        draw();
        exportRow.querySelector('input').focus({ preventScroll: true });
      });
      choice.appendChild(alone);
      choice.appendChild(document.createTextNode(' ' + L.exportOnlyDisagreements));
      exportRow.appendChild(choice);
      exportRow.appendChild(el('span', 'muted', count + ' ' + (count === 1 ? L.card : L.cards)));
      exportNote.textContent = (onlyDisagreements ? L.exportOnlyNote : L.exportNote) + ' ' + L.exportNotAll;
      filterRow.textContent = '';
      filterRow.appendChild(el('span', 'muted', disagreed.length ? disagreed.length + ' ' + (disagreed.length === 1 ? L.card : L.cards) : L.disagreementsNone));
      if (updated.length) {
        var only = el('label');
        var box = el('input');
        box.type = 'checkbox';
        box.checked = onlyUpdated;
        box.addEventListener('change', function () {
          onlyUpdated = box.checked;
          limits.reasons = PAGE_SIZE;
          draw();
          filterRow.querySelector('input').focus({ preventScroll: true });
        });
        only.appendChild(box);
        only.appendChild(document.createTextNode(' ' + L.onlyUpdated + ' (' + updated.length + ')'));
        filterRow.appendChild(only);
      } else onlyUpdated = false;

      drawToolbar(d, folder);
      if (cards) {
        fill(bookmarks, folder.cards.slice().reverse(), function (id) { return bookmarkRow(id, d, folder); }, 'folder');
        if (!folder.cards.length) bookmarks.appendChild(el('li', 'muted', L.folderEmpty));
        var others = onlyUpdated ? [] : disagreed.filter(function (id) { return updated.indexOf(id) < 0; });
        refill(reasons, updated.concat(others), function (id) { return reasonRow(id, all[id]); }, 'reasons');
        refill(notes, noted, function (id) { return noteRow(id, written[id]); }, 'notes');
        if (!noted.length) notes.appendChild(el('li', 'muted', L.notesNone));
        refill(flags, flagged, flagRow, 'flags');
        if (!flagged.length) flags.appendChild(el('li', 'muted', L.flagsNone));
      }
      if (active && active !== document.activeElement && active.isConnected) active.focus({ preventScroll: true });

      var a = S.audit();
      stored.textContent = L.stored + ': ' + a.own.toLocaleString(document.documentElement.lang) + ' ' + L.characters + '. ';
      var manage = el('a', null, L.storageManage);
      manage.href = 'storage.html';
      stored.appendChild(manage);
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
