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
//     folded list of the sources with their stance, justification and quotes, each linking to the source
//     and to its entry on references.html;
//   - the verbatim facts of the card (CLAUDE.md, "Verbatim facts") come after the explanation, each
//     with the number of its source, whose name is not disclosed: they stay as the source states them, whatever fact-checking changes above;
//   - a card says above its question, from the start, whether its code was run (`tested`), and whether it was
//     fact-checked, is to be, or needs no check (`state`); under its answer, what advice it is not (`advice`); without a label, nobody reviewed it yet;
//   - a star at the top right bookmarks the card in the current folder, and the arrow beside it
//     chooses this folder or makes a new one; the search can be limited to the folder (search.js);
//   - a thumb down marks the card as one the reader disagrees with, and opens a panel for an
//     optional reason; in the game, it also replaces the card. Removing a disagreement that has a
//     reason asks what to do with it (removeDisagreement below). A pencil opens the note of the card,
//     independent of the disagreement, and a flag is a yes / no for anything. All are kept in the browser by
//     store.js, and managed on my-cards.html (my-cards.js);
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

  /** The quotes of a citation: where to look in the source, by the start and the end of the passages. */
  function quotes(parent, list, L) {
    if (!list || !list.length) return;
    var box = el('div', 'quotes');
    list.forEach(function (x) {
      var b = el('blockquote');
      var q = el('q');
      q.textContent = x.start;
      if (x.end) {
        q.appendChild(document.createTextNode(' '));
        q.appendChild(el('span', 'cut', '[…]'));
        q.appendChild(document.createTextNode(' ' + x.end));
      }
      b.appendChild(q);
      b.appendChild(document.createTextNode(' '));
      var from = el('cite');
      from.textContent = [L.quoteOrigins[x.origin], x.locator, x.end && x.length + ' ' + L.characters].filter(Boolean).join(', ');
      b.appendChild(from);
      box.appendChild(b);
    });
    parent.appendChild(box);
  }

  /** `history`: the id of the card when the log of the fact-checking has entries on it. */
  function references(parent, refs, L, history) {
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
      if (r.subjects) {
        var studied = el('span', 'subjects');
        studied.textContent = r.subjects.map(function (s) { return L.subjects[s]; }).join(' + ');
        li.appendChild(document.createTextNode(' '));
        li.appendChild(studied);
      }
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
      quotes(li, r.quotes, L);
      ul.appendChild(li);
    });
    d.appendChild(ul);
    var help = el('p', 'muted ref-help');
    explain(help, 'the-references', L);
    if (history) {
      var log = el('a');
      log.href = 'log.html?card=' + history;
      log.textContent = L.history;
      help.appendChild(document.createTextNode(' · '));
      help.appendChild(log);
    }
    d.appendChild(help);
    parent.appendChild(d);
  }

  // ---- marks: the star bookmarks a card in the current folder, the thumb down records that the
  // reader disagrees with it, with an optional reason, the pencil opens its note, and the flag is a
  // yes / no. Everything is kept by store.js; what is typed
  // is typed in panels under the question, which hold the room it needs in the storage. ----
  var S = window.FcStore.local;
  var THUMB_DOWN = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">' +
    '<path d="M7 3.5h9.5v11L12 21.5c-1.6 0-2.4-1-2.1-2.5l.8-4H4.6c-1.3 0-2.2-1.2-1.9-2.4l1.8-7.4c.3-1 1.2-1.7 2.5-1.7zM19 3.5h2.5v11H19z"/></svg>';
  var PENCIL = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">' +
    '<path d="M3.5 20.5l1.2-5L16.2 4a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8.5 19.3z"/></svg>';
  var FLAG = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">' +
    '<path d="M5.5 21.5v-18M5.5 4c4-2 8 2 13.5 0v9.5c-5.5 2-9.5-2-13.5 0z"/></svg>';
  var MARKS = {
    bookmark: { off: '☆', on: '★' },
    disagree: { off: THUMB_DOWN, on: THUMB_DOWN }, // filled by the style sheet when on
    note: { off: PENCIL, on: PENCIL },
    flag: { off: FLAG, on: FLAG },
  };

  /** The ids of the cards with a mark; the bookmarks are those of the current folder. */
  function marked(kind) {
    if (kind === 'bookmark') return S.currentFolder().cards;
    return kind === 'note' ? S.noted() : kind === 'flag' ? S.flagged() : S.disagreed();
  }

  function folderName(folder, L) { return folder.name || L.defaultFolder; }

  function drawMark(b, kind, ids) {
    var L = labels(b.getAttribute('data-lang'));
    var on = ids.indexOf(Number(b.getAttribute('data-card'))) >= 0;
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = on ? MARKS[kind].on : MARKS[kind].off;
    b.title = L[kind] + (kind === 'bookmark' ? ' (' + folderName(S.currentFolder(), L) + ')' : '');
    b.setAttribute('aria-label', b.title);
  }

  /** After a change: update every button of the kind (a card can be on the page twice), and tell the page. */
  function changed(kind) {
    var ids = marked(kind);
    document.querySelectorAll('[data-mark="' + kind + '"]').forEach(function (b) { drawMark(b, kind, ids); });
    window.dispatchEvent(new CustomEvent('fc-change', { detail: kind }));
  }

  window.addEventListener('storage', function (e) { // changed in another tab
    Object.keys(MARKS).forEach(function (kind) {
      if (e.key === null || window.FcStore.KEYS[kind].indexOf(e.key) >= 0) changed(kind);
    });
  });

  /** What to tell the reader when a write failed; `full` names the message for a full storage. */
  function errorText(err, L, full) {
    if (err.code === 'LONG') return L.noteTooLong;
    if (err.code !== 'FULL' && err.code !== 'OFF') throw err;
    return err.code === 'FULL' ? L[full] : L.storageOff;
  }

  /** Show `text` in `node`; "{storage}" becomes a link to storage.html, in another tab: a text may be being typed here. */
  function tell(node, text) {
    var parts = text.split('{storage}');
    node.textContent = parts[0];
    parts.slice(1).forEach(function (rest) {
      var a = el('a');
      a.href = 'storage.html';
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = labels(document.documentElement.lang).storagePage;
      node.appendChild(a);
      node.appendChild(document.createTextNode(rest));
    });
  }

  function message(text) {
    var p = el('p', 'mark-message');
    p.setAttribute('role', 'alert');
    tell(p, text);
    return p;
  }

  /** Show a message under the question of the card, in place of the previous one ('' for none). */
  function notice(host, text) {
    var old = host.querySelector('.mark-message[data-notice]');
    if (old) old.remove();
    if (!text) return;
    var p = message(text);
    p.setAttribute('data-notice', '');
    host.querySelector('.question').after(p);
  }

  function action(text, onclick, cls) {
    var b = el('button', cls || 'btn small');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', onclick);
    return b;
  }

  // The room held for a text is given back when it is saved or closed, or, for one that left the page
  // with its card (another search, another turn of the game), the next time something is opened.
  var held = []; // {node, token}
  function hold(node, token) { held.push({ node: node, token: token }); }
  function sweep() {
    held = held.filter(function (h) {
      if (h.node.isConnected) return true;
      S.release(h.token);
      return false;
    });
  }

  function panel(host, name) {
    var p = el('div', 'mark-panel');
    p.setAttribute('data-panel', name);
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') { p.remove(); sweep(); } });
    host.querySelector('.question').after(p);
    return p;
  }

  /** A labelled box for a text of at most `max` characters, with their count; returns the textarea.
   *  `length`, when given, is what to count instead of the text in the box. */
  function textBox(parent, text, value, max, length) {
    var label = el('label');
    label.textContent = text;
    var box = el('textarea');
    box.rows = 3;
    box.maxLength = max;
    box.value = value || '';
    var count = el('span', 'muted mark-count');
    function draw() { count.textContent = (length ? length(box.value) : box.value.length) + ' / ' + max; }
    box.addEventListener('input', draw);
    draw();
    label.appendChild(box);
    parent.appendChild(label);
    parent.appendChild(count);
    return box;
  }

  /**
   * Remove the disagreement with a card, then call `done`. When it has a reason, a dialog asks first
   * what to do with it: Save adds it, as edited, to the note of the card; Clear deletes it; OK only
   * asks the reader to choose; Escape changes nothing. `typed`: {text, token} of an open panel, for
   * a reason not saved yet, with the room it holds.
   */
  function removeDisagreement(id, L, done, typed) {
    var stored = S.disagreements()[id];
    var reason = (typed && window.FcStore.cleanLines(typed.text, window.FcStore.MAX_REASON)) || (stored && stored.reason);
    function finish() {
      changed('disagree');
      changed('note');
      if (done) done();
    }
    if (!reason) {
      S.removeReason(id, typed && typed.token);
      finish();
      return;
    }
    sweep();
    var d = el('dialog', 'mark-dialog mark-panel');
    var title = el('h2');
    title.textContent = L.keepTitle;
    d.setAttribute('aria-label', L.keepTitle);
    d.appendChild(title);
    var text = el('p');
    text.textContent = L.keepText;
    d.appendChild(text);
    var box = textBox(d, L.keepReason, reason, window.FcStore.MAX_REASON, function (t) { return S.joined(id, t).length; });
    var note = S.notes()[id];
    if (note) {
      var name = el('p', 'muted');
      name.textContent = L.keepNote;
      d.appendChild(name);
      var kept = el('p', 'why');
      kept.textContent = note;
      d.appendChild(kept);
    }
    var alertLine = message('');
    d.appendChild(alertLine);
    var token = typed && typed.token, own = null;
    if (token == null) {
      try { token = own = S.reserveReason(id); } catch (err) { // it can still be kept as it is, or deleted
        box.readOnly = true;
      }
    }
    function choose(change) {
      return function () {
        try { change(); } catch (err) { tell(alertLine, errorText(err, L, 'removeFull')); return; }
        d.close();
        finish();
      };
    }
    var actions = el('div', 'mark-actions');
    var ok = action(L.ok, function () { alertLine.textContent = L.keepChoose; }, 'btn small primary');
    actions.appendChild(ok);
    actions.appendChild(action(L.keepSave, choose(function () { S.moveReason(id, box.value, token); })));
    actions.appendChild(action(L.keepClear, choose(function () { S.removeReason(id, token); })));
    d.appendChild(actions);
    d.addEventListener('keydown', function (e) { e.stopPropagation(); }); // not the shortcuts of the page
    d.addEventListener('close', function () { if (own != null) S.release(own); d.remove(); });
    document.body.appendChild(d);
    if (own != null) hold(d, own);
    d.showModal();
    ok.focus();
  }

  /** The panel of the note of a card, in `host`; closed when it is open. */
  function openNote(host, id, L) {
    var open = host.querySelector('[data-panel="note"]');
    if (open) { open.remove(); sweep(); return; }
    sweep();
    notice(host, '');
    var token;
    try { token = S.reserveNote(id); } catch (err) { notice(host, errorText(err, L, 'noteFull')); return; }
    var before = S.notes()[id];
    var p = panel(host, 'note');
    hold(p, token);
    var box = textBox(p, L.noteLabel, before, window.FcStore.MAX_NOTE);
    var alertLine = message('');
    p.appendChild(alertLine);
    function close() { p.remove(); sweep(); }
    function write(text) {
      try { S.setNote(id, text, token); } catch (err) { tell(alertLine, errorText(err, L, 'noteFull')); return false; }
      close();
      changed('note');
      return true;
    }
    p.fcSave = function () { return box.value === (before || '') || write(box.value); };
    var actions = el('div', 'mark-actions');
    p.appendChild(actions);
    actions.appendChild(action(L.save, function () { write(box.value); }, 'btn small primary'));
    actions.appendChild(action(L.close, close));
    if (before) actions.appendChild(action(L.noteRemove, function () { write(''); }, 'btn small quiet'));
    box.focus();
  }

  /** Save the notes being typed in `root`, before its cards go; false when one could not be saved. */
  function saveNotes(root) {
    return Array.prototype.every.call(root.querySelectorAll('[data-panel="note"]'), function (p) { return p.fcSave(); });
  }

  /** "Updated since you disagreed (version 1 → 3)" */
  function updatedText(L, from, to) { return L.updatedSince.replace('{from}', from).replace('{to}', to); }

  /**
   * The panel of a disagreement, in `host` (an element with a .question); closed when it is open.
   * On the pages, the card is marked at once and the reason is optional. In the game (`game`:
   * {canReplace, done()}), nothing is recorded before the button is clicked, then done() is called.
   * `version` is that of the card shown, stored with the disagreement; when the card was updated
   * since, the panel says so. Editing the reason keeps the version stored.
   */
  function openReason(host, id, L, game, version) {
    var open = host.querySelector('[data-panel="reason"]');
    if (open) { open.remove(); sweep(); return; }
    sweep();
    notice(host, '');
    var stored = S.disagreements()[id];
    var before = stored && stored.reason;
    if (before == null && !game) {
      try { S.setReason(id, '', version); } catch (err) { notice(host, errorText(err, L, 'disagreeFull')); return; }
      changed('disagree');
    }
    var p = panel(host, 'reason');
    var token = null, box = null;
    var alertLine = message('');
    try { token = S.reserveReason(id); } catch (err) {
      tell(alertLine, errorText(err, L, before == null && !game ? 'markedFull' : 'reasonFull'));
    }
    function close() { p.remove(); sweep(); }
    if (token != null) {
      hold(p, token);
      box = textBox(p, L.reason, before, window.FcStore.MAX_REASON);
    }
    if (stored && version > stored.version) {
      var updated = el('p', 'updated-since');
      updated.textContent = updatedText(L, stored.version, version);
      p.insertBefore(updated, p.firstChild);
    }
    if (game && !game.canReplace) {
      var spare = el('p', 'muted');
      spare.textContent = L.noSpare;
      p.appendChild(spare);
    }
    p.appendChild(alertLine);
    var actions = el('div', 'mark-actions');
    p.appendChild(actions);
    if (game) {
      var failed = false;
      var confirm = action(game.canReplace ? L.disagreeReplace : L.disagreeKeep, function () {
        if (!saveNotes(host)) return; // the card may go
        if (!failed) {
          try {
            if (box) S.setReason(id, box.value, version, token);
            else S.setReason(id, before || '', version);
          } catch (err) { // the text stays; the next click goes on without recording it
            failed = true;
            tell(alertLine, errorText(err, L, 'disagreeFull'));
            confirm.textContent = L.disagreeSkip;
            return;
          }
          changed('disagree');
        }
        close();
        game.done();
      }, 'btn small primary');
      actions.appendChild(confirm);
      actions.appendChild(action(L.cancel, close));
    } else {
      if (box) {
        actions.appendChild(action(L.save, function () {
          try { S.setReason(id, box.value, null, token); } catch (err) {
            tell(alertLine, errorText(err, L, 'reasonFull'));
            return;
          }
          close();
          changed('disagree');
        }, 'btn small primary'));
      }
      if (stored && version > stored.version) {
        actions.appendChild(action(L.stillDisagree, function () { // with the reason as it is typed
          try { S.setReason(id, box ? box.value : before, version, token); } catch (err) {
            tell(alertLine, errorText(err, L, 'removeFull'));
            return;
          }
          close();
          changed('disagree');
        }));
      }
      actions.appendChild(action(L.close, close));
      actions.appendChild(action(L.disagreeRemove, function () {
        try { removeDisagreement(id, L, close, box && { text: box.value, token: token }); } catch (err) {
          tell(alertLine, errorText(err, L, 'removeFull'));
        }
      }, 'btn small quiet'));
    }
    if (box) box.focus();
  }

  /**
   * A form for the name of a new folder, or of folder `folder`; `done` is called when it closes.
   * Throws, before anything is typed, when the storage has no room for a name.
   */
  function folderForm(L, folder, done) {
    sweep();
    var token = S.reserveFolder(folder ? folder.id : null);
    var form = el('form', 'folder-form');
    var input = el('input');
    input.type = 'text';
    input.maxLength = window.FcStore.MAX_FOLDER;
    input.value = folder ? folderName(folder, L) : '';
    input.placeholder = L.folderName;
    input.setAttribute('aria-label', L.folderName);
    var submit = el('button', 'btn small primary');
    submit.type = 'submit';
    submit.textContent = folder ? L.save : L.create;
    var alertLine = message('');
    function close() { S.release(token); form.remove(); done(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = window.FcStore.clean(input.value, input.maxLength);
      if (!name) { input.focus(); return; }
      try {
        if (folder) S.renameFolder(folder.id, name, token); else S.addFolder(name, token);
      } catch (err) { tell(alertLine, errorText(err, L, 'folderFull')); return; }
      close();
      changed('bookmark');
    });
    form.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    [input, submit, action(L.cancel, close), alertLine].forEach(function (x) { form.appendChild(x); });
    hold(form, token);
    return form;
  }

  /** The menu beside the star: the current folder, or a new one. */
  function openFolders(host, L) {
    var open = host.querySelector('[data-panel="folders"]');
    if (open) { open.remove(); sweep(); return; }
    notice(host, '');
    var p = panel(host, 'folders');
    var title = el('p', 'muted');
    title.textContent = L.folderChoose;
    p.appendChild(title);
    var list = el('div', 'mark-actions');
    p.appendChild(list);
    var d = S.folders();
    d.folders.forEach(function (f) {
      var b = action(folderName(f, L) + ' (' + f.cards.length + ')', function () {
        try { S.setCurrent(f.id); } catch (err) { p.appendChild(message(errorText(err, L, 'bookmarkFull'))); return; }
        p.remove();
        changed('bookmark');
      }, 'btn small' + (f.id === d.current ? ' primary' : ''));
      b.setAttribute('aria-pressed', String(f.id === d.current));
      list.appendChild(b);
    });
    var add = action(L.folderNew, function () {
      var form;
      try { form = folderForm(L, null, function () { p.remove(); }); } catch (err) {
        add.replaceWith(message(errorText(err, L, 'folderFull')));
        return;
      }
      add.replaceWith(form);
      form.querySelector('input').focus();
    }, 'btn small quiet');
    list.appendChild(add);
  }

  function markButton(kind, id, lang, onclick) {
    var b = el('button', 'mark mark-' + kind);
    b.type = 'button';
    b.setAttribute('data-mark', kind);
    b.setAttribute('data-card', id);
    b.setAttribute('data-lang', lang || 'en');
    drawMark(b, kind, marked(kind));
    b.addEventListener('click', function () { onclick(b.closest('.card')); });
    return b;
  }

  /** The buttons at the top right of a card. */
  function marksOf(id, lang, L, game, version) {
    var marks = el('div', 'marks');
    marks.appendChild(markButton('flag', id, lang, function (host) {
      notice(host, '');
      try { S.toggleFlag(id); } catch (err) { notice(host, errorText(err, L, 'flagFull')); return; }
      changed('flag');
    }));
    marks.appendChild(markButton('note', id, lang, function (host) { openNote(host, id, L); }));
    marks.appendChild(markButton('disagree', id, lang, function (host) { openReason(host, id, L, game, version); }));
    marks.appendChild(markButton('bookmark', id, lang, function (host) {
      notice(host, '');
      try { S.toggleBookmark(id); } catch (err) { notice(host, errorText(err, L, 'bookmarkFull')); return; }
      changed('bookmark');
    }));
    var menu = action('▾', function () { openFolders(menu.closest('.card'), L); }, 'mark mark-folders');
    menu.title = L.folderChoose;
    menu.setAttribute('aria-label', L.folderChoose);
    marks.appendChild(menu);
    return marks;
  }

  /** A link to the section of the user guide that explains a label, in another tab: a game or a text may be under way here. */
  function explain(parent, section, L) {
    var a = el('a');
    a.href = 'guide-labels.html#' + section;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = L.guideMean;
    parent.appendChild(document.createTextNode(' '));
    parent.appendChild(a);
  }

  /** The automatic check of a card on software: what was run, on what, and what it gave. */
  function software(parent, t, L) {
    if (!t) return;
    var d = el('details', 'software-check');
    var sum = el('summary');
    sum.textContent = L.testRun + ' (' + t.environment + ')';
    d.appendChild(sum);
    var run = el('pre'), name = el('p', 'muted'), out = el('pre');
    run.textContent = t.program;
    name.textContent = L.testOutput;
    out.textContent = t.output;
    [run, name, out].forEach(function (e) { d.appendChild(e); });
    parent.appendChild(d);
  }

  /** The verbatim facts of a card: what their source states, whatever the card says. */
  function verbatim(parent, facts, L) {
    if (!facts || !facts.length) return;
    var box = el('div', 'facts');
    var h = el('h3');
    h.textContent = facts.length > 1 ? L.facts : L.fact;
    box.appendChild(h);
    facts.forEach(function (f) {
      var quote = el('blockquote', 'fact', f.text);
      var by = el('cite');
      by.textContent = L.factSource + ' ' + f.source_id;
      quote.appendChild(by);
      box.appendChild(quote);
      if (f.assessment) {
        var found = el('div', 'assessment', f.assessment);
        var name = el('strong');
        name.textContent = L.assessment;
        found.insertBefore(name, found.firstChild);
        box.appendChild(found);
      }
    });
    var note = el('p', 'muted');
    note.textContent = L.factNote;
    explain(note, 'verbatim-facts', L);
    box.appendChild(note);
    parent.appendChild(box);
  }

  /** A <li class="card"> for `card` ({id, version, question, answer, explanation, question_image, answer_image, image, scene, state, checked_on, tested, advice, facts});
   *  `options.disagree`, in the game: see openReason(). */
  function render(card, lang, options) {
    var L = labels(lang);
    var li = el('li', 'card');
    li.id = 'card-' + card.id;
    li.appendChild(marksOf(card.id, lang, L, options && options.disagree, card.version));
    [['tested', card.tested && card.tested.date], [card.state, card.checked_on]].forEach(function (x) {
      if (!x[0] || (x[0] === 'tested' && !card.tested)) return;
      var note = el('p', 'state-note');
      var label = el('span', 'state state-' + x[0]);
      label.textContent = L.states[x[0]];
      note.appendChild(label);
      note.appendChild(document.createTextNode(' ' + L.stateNotes[x[0]].replace('{date}', x[1] || '')));
      explain(note, 'the-state-of-a-card', L);
      li.appendChild(note);
    });
    var q = el('div', 'question', card.question);
    image(q, card.question_image, 'card-image-inline', L);
    li.appendChild(q);
    li.appendChild(button('answer', L.showAnswer));
    var a = el('div', 'answer', card.answer);
    image(a, card.answer_image, 'card-image-inline', L);
    (card.advice || []).forEach(function (text) { // shown with the answer: what it could be taken for
      var warning = el('p', 'advice');
      warning.textContent = text;
      a.appendChild(warning);
    });
    li.appendChild(a);
    if (card.explanation || card.image || card.scene || (card.references && card.references.length) || (card.facts && card.facts.length) || card.tested) {
      li.appendChild(button('explanation', L.showExplanation));
      var ex = el('div', 'explanation');
      var h = el('h3');
      h.textContent = L.explanation;
      ex.appendChild(h);
      if (card.explanation) ex.insertAdjacentHTML('beforeend', card.explanation);
      image(ex, card.image, null, L);
      scene(ex, card.scene, L);
      verbatim(ex, card.facts, L);
      software(ex, card.tested, L);
      references(ex, card.references, L, card.history && card.id);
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

  window.FcCards = { labels: labels, render: render, typeset: typeset, load: load, marked: marked, folderName: folderName, folderForm: folderForm,
    openReason: openReason, openNote: openNote, saveNotes: saveNotes, removeDisagreement: removeDisagreement, updatedText: updatedText, errorText: errorText, tell: tell, changed: changed, zoomOpen: function () { return !!overlay; } };
})();
