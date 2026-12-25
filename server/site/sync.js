// Moving what the reader keeps in the browser (store.js) to another device: an export to a file,
// shared or downloaded, and an import that replaces everything (my-cards.html).
//   - The file holds the stored texts of the data keys (FcStore.KEY_REGISTRY) as they are, and an
//     import clears the keys of the site only: {format, version, exported, data: {key: text},
//     exports}. Three forms: .zip (the JSON file in a zip), .zip.txt (the same zip under another
//     name, for the browsers and applications that refuse to share a zip: Chrome does) and .txt (the
//     JSON itself). An import looks at the content, not at the name.
//   - The key "sync" of the storage, {f: form chosen, e: exports, i: import}: the form belongs to this browser. The last
//     exports, [time, form, device, fingerprint of the data], last first, travel with the data, the
//     export under way included, so that every device tells which export its data comes from. The
//     import is [time, time of the export]. An export is recorded once it succeeded: when the share is
//     done, or when the download is started (the page can't know more).
// The first part, without the DOM, is window.FcSync (tested in test/sync.test.js).
(function (root) {
  'use strict';
  var FORMAT = 'flashcards-tree-data', VERSION = 1;
  var INNER = 'flashcards-data.json';
  var FORMS = ['zip', 'zip.txt', 'txt'];
  var MAX_EXPORTS = 10;

  function fail(code) {
    var e = new Error(code);
    e.code = code;
    throw e;
  }

  function isObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  // ---- a zip with one file, not compressed ----

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (var k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  /** The bytes of little-endian numbers: number(size in bytes, value), ... */
  function numbers() {
    var out = [];
    for (var i = 0; i < arguments.length; i += 2) {
      for (var b = 0; b < arguments[i]; b++) out.push(Math.floor(arguments[i + 1] / Math.pow(256, b)) % 256);
    }
    return out;
  }

  function zip(name, text, date) {
    var file = new TextEncoder().encode(text), label = new TextEncoder().encode(name);
    var time = date.getHours() * 2048 + date.getMinutes() * 32 + (date.getSeconds() >> 1);
    var day = (date.getFullYear() - 1980) * 512 + (date.getMonth() + 1) * 32 + date.getDate();
    // version needed, UTF-8 name, stored, time, day, checksum, sizes, length of the name, no extra field
    var common = numbers(2, 20, 2, 0x0800, 2, 0, 2, time, 2, day, 4, crc32(file), 4, file.length, 4, file.length, 2, label.length, 2, 0);
    var local = numbers(4, 0x04034b50).concat(common);
    var central = numbers(4, 0x02014b50, 2, 20).concat(common, numbers(2, 0, 2, 0, 2, 0, 4, 0, 4, 0));
    var start = local.length + label.length + file.length;
    var end = numbers(4, 0x06054b50, 2, 0, 2, 0, 2, 1, 2, 1, 4, central.length + label.length, 4, start, 2, 0);
    var parts = [local, label, file, central, label, end];
    var out = new Uint8Array(parts.reduce(function (n, p) { return n + p.length; }, 0)), at = 0;
    parts.forEach(function (p) { out.set(p, at); at += p.length; });
    return out;
  }

  /** The text of the only file of a zip made by zip(). */
  function unzip(bytes) {
    function number(at, size) {
      var n = 0;
      while (size--) n = n * 256 + (bytes[at + size] || 0);
      return n;
    }
    var size = number(18, 4), start = 30 + number(26, 2) + number(28, 2);
    if (number(8, 2) !== 0 || start + size > bytes.length) fail('BAD');
    var file = bytes.subarray(start, start + size);
    if (crc32(file) !== number(14, 4)) fail('BAD');
    return new TextDecoder().decode(file);
  }

  // ---- the content of the file ----

  /** A short fingerprint of the data, to tell whether it changed. */
  function fingerprint(data) {
    var text = JSON.stringify(Object.keys(data).sort().map(function (k) { return [k, data[k]]; }));
    return crc32(new TextEncoder().encode(text)).toString(36);
  }

  /** The exports that can be read in `list`, whatever it is. */
  function cleanExports(list) {
    return (Array.isArray(list) ? list : []).filter(function (e) {
      return Array.isArray(e) && isFinite(new Date(e[0])) && typeof e[0] === 'number' && FORMS.indexOf(e[1]) >= 0 &&
        (e[2] === 'phone' || e[2] === 'computer') && typeof e[3] === 'string';
    }).slice(0, MAX_EXPORTS);
  }

  /** What the key "sync" says, ready to use. */
  function state(raw) {
    var s = isObject(raw) ? raw : {};
    return { f: FORMS.indexOf(s.f) >= 0 ? s.f : FORMS[0], e: cleanExports(s.e), i: Array.isArray(s.i) && s.i.length === 2 ? s.i : null };
  }

  /** The export of `data`: {name, type, bytes, exports}; `exports` is what to record when it succeeded. */
  function pack(data, form, device, before, date) {
    var exports = [[date.getTime(), form, device, fingerprint(data)]].concat(before).slice(0, MAX_EXPORTS);
    var text = JSON.stringify({ format: FORMAT, version: VERSION, exported: date.toISOString(), data: data, exports: exports }, null, 1) + '\n';
    function two(n) { return (n < 10 ? '0' : '') + n; }
    var stamp = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate()), two(date.getHours()) + two(date.getMinutes()) + two(date.getSeconds())].join('-');
    return {
      name: 'flashcards-' + stamp + '.' + form, type: form === 'zip' ? 'application/zip' : 'text/plain',
      bytes: form === 'txt' ? new TextEncoder().encode(text) : zip(INNER, text, date), exports: exports,
    };
  }

  /** The store over a copy of `data` kept in memory: opening it moves the former names of the keys, as in the browser. */
  function inMemory(data) {
    var all = {};
    Object.keys(data).forEach(function (k) { if (typeof data[k] === 'string') all[k] = data[k]; });
    return root.FcStore.create(function () {
      return {
        get length() { return Object.keys(all).length; },
        key: function (i) { return Object.keys(all)[i]; },
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(all, k) ? all[k] : null; },
        setItem: function (k, v) { all[k] = v; },
        removeItem: function (k) { delete all[k]; },
      };
    });
  }

  /**
   * Read an exported file: {data, exports, time}. Throws "BAD" for a file that is not an export or is
   * damaged, "NEWER" for one made by a later version of the site.
   */
  function unpack(bytes) {
    var isZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;
    var text = isZip ? unzip(bytes) : new TextDecoder().decode(bytes);
    var file = null;
    try { file = JSON.parse(text); } catch (e) { fail('BAD'); }
    if (!isObject(file) || file.format !== FORMAT) fail('BAD');
    if (file.version > VERSION) fail('NEWER');
    var time = Date.parse(file.exported);
    if (!isObject(file.data) || isNaN(time)) fail('BAD');
    Object.keys(file.data).forEach(function (key) {
      if (!root.FcStore.isData(key)) return;
      var value = null;
      try { value = JSON.parse(file.data[key]); } catch (e) { fail('BAD'); }
      if (typeof file.data[key] !== 'string' || !root.FcStore.KEY_REGISTRY[key].valid(value)) fail('BAD');
    });
    var data = inMemory(file.data).dump(); // the keys of the registry, the former names moved to the new ones
    return { data: data, exports: cleanExports(file.exports), time: time };
  }

  /** How much there is in `data`: {bookmarks, disagreements, notes, flags, game}. */
  function count(data) {
    var S = inMemory(data);
    var cards = {};
    S.folders().folders.forEach(function (f) { f.cards.forEach(function (id) { cards[id] = true; }); });
    return { bookmarks: Object.keys(cards).length, disagreements: S.disagreed().length, notes: S.noted().length, flags: S.flagged().length, game: root.FcStore.GAME_KEY in data };
  }

  root.FcSync = { FORMS: FORMS, MAX_EXPORTS: MAX_EXPORTS, zip: zip, fingerprint: fingerprint, state: state, pack: pack, unpack: unpack, count: count };
  if (typeof document === 'undefined') return;

  // ---- the section of my-cards.html ----

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(text, onclick, className) {
    var b = el('button', className || 'btn', text);
    b.type = 'button';
    b.addEventListener('click', onclick);
    return b;
  }

  /** Whether the browser says it can share a file of this form. */
  function canShare(form) {
    try {
      var file = new File(['x'], 'flashcards.' + form, { type: form === 'zip' ? 'application/zip' : 'text/plain' });
      return !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [file] });
    } catch (e) { return false; }
  }

  function device() { return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'phone' : 'computer'; }

  function current() { return state(root.FcStore.local.read(root.FcStore.SYNC_KEY)); }

  function changedSince(s) { return !!s.e.length && fingerprint(root.FcStore.local.dump()) !== s.e[0][3]; }

  /** Whether the browser holds something that is not in the last export. */
  root.FcSync.unsaved = function () {
    var s = current();
    return Object.keys(root.FcStore.local.dump()).length > 0 && (!s.e.length || changedSince(s));
  };

  /** The export of what is stored now, in the form `form`. */
  function make(form) { return pack(root.FcStore.local.dump(), form, device(), current().e, new Date()); }

  /** Record an export that succeeded; throws as the store does. */
  function record(file) {
    var s = current();
    s.e = file.exports;
    root.FcStore.local.write(root.FcStore.SYNC_KEY, s);
  }

  /** Download an export, in the form chosen by the reader unless given, and record it; returns the name of the file. */
  root.FcSync.download = function (form) {
    var file = make(form || current().f);
    var url = URL.createObjectURL(new Blob([file.bytes], { type: file.type }));
    var a = el('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    record(file);
    return file.name;
  };

  root.FcSync.mount = function (box, L) {
    var S = root.FcStore.local, C = root.FcCards;
    var KEY = root.FcStore.SYNC_KEY;
    var shareable = FORMS.filter(canShare);

    function when(time) {
      return new Date(time).toLocaleString(document.documentElement.lang, { dateStyle: 'medium', timeStyle: 'short' });
    }
    function describe(e) { return when(e[0]) + ', ' + (e[2] === 'phone' ? L.syncPhone : L.syncComputer) + ', .' + e[1]; }

    var intro = el('p', 'muted', L.syncIntro + ' ');
    var guide = el('a', null, L.learnMore);
    guide.href = 'guide-data.html#moving-to-another-device';
    intro.appendChild(guide);
    box.appendChild(intro);
    var status = el('div', 'sync-status');
    box.appendChild(status);
    var row = el('div', 'toolbar');
    var label = el('label', null, L.syncForm + ' ');
    var select = el('select');
    FORMS.forEach(function (f) { select.appendChild(new Option('.' + f, f)); });
    label.appendChild(select);
    row.appendChild(label);
    var share = button(L.syncShare, function () { send(true); }, 'btn primary');
    share.hidden = !shareable.length;
    row.appendChild(share);
    row.appendChild(button(L.syncDownload, function () { send(false); }, shareable.length ? 'btn' : 'btn primary'));
    var input = el('input');
    input.type = 'file'; // no filter on the names: phones would refuse some of the three forms
    input.hidden = true;
    row.appendChild(button(L.syncImport, function () { input.click(); }));
    row.appendChild(input);
    box.appendChild(row);
    var hint = el('p', 'muted');
    box.appendChild(hint);
    var done = el('p', 'muted');
    done.setAttribute('role', 'status');
    box.appendChild(done);
    var error = el('p', 'mark-message');
    error.setAttribute('role', 'alert');
    box.appendChild(error);

    function say(text, problem) { done.textContent = problem ? '' : text; C.tell(error, problem ? text : ''); }

    function draw() {
      var s = current();
      select.value = s.f;
      share.disabled = shareable.indexOf(s.f) < 0;
      hint.textContent = share.hidden ? L.syncNoShare : share.disabled ? L.syncOtherForm.replace('{form}', '.' + s.f) : L.syncForms;
      status.textContent = '';
      status.appendChild(el('p', null, s.e.length ? L.syncLast + ' ' + describe(s.e[0]) + '.' : L.syncNever));
      if (s.e.length) status.appendChild(el('p', changedSince(s) ? 'updated-since' : 'muted', changedSince(s) ? L.syncChanged : L.syncUnchanged));
      if (s.i) status.appendChild(el('p', null, L.syncImported.replace('{time}', when(s.i[0])).replace('{from}', when(s.i[1]))));
      if (s.e.length > 1) {
        var d = el('details');
        d.appendChild(el('summary', null, L.syncHistory));
        var ul = el('ul');
        s.e.forEach(function (e) { ul.appendChild(el('li', null, describe(e))); });
        d.appendChild(ul);
        status.appendChild(d);
      }
      if (s.e.length) status.appendChild(el('p', 'muted sync-note', L.syncInexact));
    }

    select.addEventListener('change', function () {
      var s = current();
      s.f = select.value;
      try { S.write(KEY, s); } catch (err) { say(C.errorText(err, L, 'syncNotRecorded'), true); return; }
      say('');
      draw();
    });

    /** Record or download, then say it; `change` returns the name of the file. */
    function finish(change) {
      try { say(L.syncDone.replace('{name}', change())); } catch (err) { say(C.errorText(err, L, 'syncNotRecorded'), true); }
      draw();
    }

    function send(sharing) {
      say('');
      if (!sharing) { finish(function () { return root.FcSync.download(select.value); }); return; }
      var file = make(select.value);
      navigator.share({ files: [new File([file.bytes], file.name, { type: file.type })] }).then(function () {
        finish(function () { record(file); return file.name; });
      }, function (err) {
        if (err && err.name === 'AbortError') return; // the reader changed their mind
        console.error(err);
        say(L.syncShareFailed, true);
      });
    }

    input.addEventListener('change', function () {
      var chosen = input.files[0];
      if (!chosen) return;
      say('');
      chosen.arrayBuffer().then(function (buffer) { ask(unpack(new Uint8Array(buffer))); }).catch(function (err) {
        console.error(err);
        say(err.code === 'NEWER' ? L.syncNewer : L.syncBad, true);
      });
      input.value = ''; // the same file can be chosen again
    });

    /** Say what is lost and what comes, before replacing everything. */
    function ask(file) {
      function amounts(data) {
        var n = count(data);
        return [L.storedBookmarks + ' (' + n.bookmarks + ')', L.storedDisagreements + ' (' + n.disagreements + ')',
          L.syncNotes + ' (' + n.notes + ')', L.syncFlags + ' (' + n.flags + ')'].concat(n.game ? [L.syncGame] : []).join(', ');
      }
      var d = el('dialog', 'mark-dialog mark-panel');
      d.setAttribute('aria-label', L.syncAskTitle);
      d.appendChild(el('h2', null, L.syncAskTitle));
      d.appendChild(el('p', 'mark-message', L.syncWarning));
      var mine = S.dump();
      if (root.FcSync.unsaved()) d.appendChild(el('p', 'updated-since', L.syncUnsaved));
      d.appendChild(el('p', null, L.syncHere + ' ' + amounts(mine) + '.'));
      d.appendChild(el('p', null, L.syncFile.replace('{time}', when(file.time)) + ' ' + amounts(file.data) + '.'));
      var actions = el('div', 'mark-actions');
      var cancel = button(L.cancel, function () { d.close(); }, 'btn small primary');
      actions.appendChild(cancel);
      actions.appendChild(button(L.syncReplace, function () {
        d.close();
        try {
          S.restore(file.data, { f: current().f, e: file.exports, i: [Date.now(), file.time] });
          say(L.syncImportDone);
        } catch (err) { say(C.errorText(err, L, 'syncImportFull'), true); }
        ['bookmark', 'disagree', 'note', 'flag'].forEach(C.changed);
      }, 'btn small'));
      d.appendChild(actions);
      d.addEventListener('close', function () { d.remove(); });
      document.body.appendChild(d);
      d.showModal();
      cancel.focus();
    }

    root.addEventListener('fc-change', draw);
    root.addEventListener('storage', function (e) { if (e.key === null || e.key.indexOf(root.FcStore.PREFIX) === 0) draw(); });
    draw();
  };
})(typeof window !== 'undefined' ? window : this);
