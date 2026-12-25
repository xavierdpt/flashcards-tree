// What the reader keeps in the browser (localStorage), without the DOM: window.FcStore, tested with
// a small fake storage in test/store.test.js.
//   - reasons: the cards disagreed with, {"<card id>": "<reason, may be empty>"}, with the
//     version of the card the reader disagreed with: [version, "<reason>"], or the reason alone for
//     version 1;
//   - notes: the notes on the cards, {"<card id>": "<note>"}, independent of the disagreements;
//   - flags: the cards flagged, [card ids], a yes / no the reader uses for anything;
//   - folders: the bookmark folders, {a: id of the current one, f: [[id, name, [card ids, in the
//     order they were added]]]}. The empty name is the first folder, shown as "Bookmarks";
//   - game, game-setup: the game under way and its last setup (game.js);
//   - sync: the exports and the import of all this (sync.js);
//   - log-view: how log.html shows the changes, {v: view};
//   - reserve: room held while a text is typed (reserve() below), as spaces.
// Every key starts with PREFIX, because the storage is shared by all the sites of the same address
// (<user>.github.io), and is listed in KEY_REGISTRY, with the names it had before: a key that is not
// there can't be written. An export takes the keys of the registry marked `data`, an import clears the
// keys with the prefix and nothing else.
// The data is kept small (no titles, no dates) and read again at each use, so that several tabs do
// not overwrite each other. The keys written before there was this prefix (fc-...) are moved to the
// new ones when a page opens (migrate() below).
// Every write may throw an error whose code is "FULL" (no room left; the stored data is unchanged)
// or "OFF" (the browser does not let the site store data).
(function (root) {
  'use strict';
  var PREFIX = 'flashcards-tree:';
  var REASONS = PREFIX + 'reasons', NOTES = PREFIX + 'notes', FLAGS = PREFIX + 'flags', FOLDERS = PREFIX + 'folders';
  var GAME = PREFIX + 'game', GAME_SETUP = PREFIX + 'game-setup', SYNC = PREFIX + 'sync', LOG_VIEW = PREFIX + 'log-view', RESERVE = PREFIX + 'reserve';

  function isMap(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function isIds(v) { return Array.isArray(v) && v.every(function (id) { return typeof id === 'number'; }); }
  function isReasons(v) {
    return isMap(v) && Object.keys(v).every(function (id) {
      return /^\d+$/.test(id) && (typeof v[id] === 'string' || (Array.isArray(v[id]) && typeof v[id][0] === 'number' && typeof v[id][1] === 'string'));
    });
  }
  function isNotes(v) { return isMap(v) && Object.keys(v).every(function (id) { return /^\d+$/.test(id) && typeof v[id] === 'string'; }); }
  function isFolders(v) {
    return isMap(v) && Array.isArray(v.f) && v.f.every(function (f) { return Array.isArray(f) && typeof f[0] === 'number' && typeof f[1] === 'string' && isIds(f[2]); });
  }
  function isGame(v) { return isMap(v) && typeof v.version === 'number' && Array.isArray(v.players) && Array.isArray(v.pool); }
  function isSetup(v) { return isMap(v) && Array.isArray(v.players) && isMap(v.checked); }

  // Every key the site uses, or has used. `valid`: whether a value (parsed) has the shape of this key;
  // `data`: it is exported and imported; `old`: its former names, with the shape each had, which are
  // moved to the new one only when they have it, since another site may use the same name.
  var KEY_REGISTRY = {};
  KEY_REGISTRY[REASONS] = { data: true, valid: isReasons, old: { 'fc-reasons': isReasons, 'fc-disagreements': isIds } };
  KEY_REGISTRY[NOTES] = { data: true, valid: isNotes, old: {} };
  KEY_REGISTRY[FLAGS] = { data: true, valid: isIds, old: {} };
  KEY_REGISTRY[FOLDERS] = { data: true, valid: isFolders, old: { 'fc-folders': isFolders, 'fc-bookmarks': isIds } };
  KEY_REGISTRY[GAME] = { data: true, valid: isGame, old: { 'fc-game': isGame } };
  KEY_REGISTRY[GAME_SETUP] = { data: true, valid: isSetup, old: { 'fc-game-setup': isSetup } };
  KEY_REGISTRY[SYNC] = { data: false, valid: isMap, old: {} };
  KEY_REGISTRY[LOG_VIEW] = { data: false, valid: isMap, old: {} };
  KEY_REGISTRY[RESERVE] = { data: false, valid: null, old: {} }; // spaces; its former name is only removed

  var MAX_REASON = 1000;
  var MAX_NOTE = 1000;
  var MAX_FOLDER = 60;
  // In JSON, a quote, a backslash or a line break takes two characters; clean() and cleanLines() leave nothing that takes more.
  var REASON_ROOM = 2 * MAX_REASON + 32; // with the card id, the version and the punctuation
  var NOTE_ROOM = 2 * MAX_NOTE + 32;
  var FOLDER_ROOM = 2 * MAX_FOLDER + 80; // with the first folder, not written until then

  function fail(code, cause) {
    var e = new Error(code + ': ' + ((cause && cause.message) || 'local storage'));
    e.code = code;
    throw e;
  }

  /** One line of at most `max` characters, without control characters or half characters. */
  function clean(text, max) {
    return String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim().slice(0, max)
      .replace(/[\ud800-\udbff](?![\udc00-\udfff])/g, '').replace(/(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1').trim();
  }

  /** Text of at most `max` characters that keeps its line breaks, cleaned as by clean() otherwise. */
  function cleanLines(text, max) {
    var lines = String(text == null ? '' : text).replace(/\r\n?|[\u2028\u2029]/g, '\n').split('\n');
    return lines.map(function (l) { return clean(l, Infinity); }).join('\n').trim().slice(0, max)
      .replace(/[\ud800-\udbff]$/, '').trim();
  }

  function registered(key) { return Object.prototype.hasOwnProperty.call(KEY_REGISTRY, key) ? KEY_REGISTRY[key] : null; }

  /** Whether an export takes this key. */
  function isData(key) { return !!registered(key) && registered(key).data; }

  /** `getStorage` returns the storage; it may throw, as window.localStorage does when it is turned off. */
  function create(getStorage) {
    var holds = {}; // what this tab reserves: token -> number of characters
    var nextToken = 1;

    function storage() {
      var s = null;
      try { s = getStorage(); } catch (e) { fail('OFF', e); }
      if (!s) fail('OFF');
      return s;
    }

    function getText(key) {
      try { return storage().getItem(key); } catch (e) { return null; }
    }

    function read(key) {
      try { return JSON.parse(getText(key) || 'null'); } catch (e) { return null; }
    }

    function setText(key, text) {
      if (!registered(key)) throw new Error('not in KEY_REGISTRY: ' + key);
      putText(key, text);
    }

    function putText(key, text) {
      var s = storage();
      try { s.setItem(key, text); } catch (e) {
        // a browser that forbids storage may also say "quota exceeded", with nothing stored at all
        var quota = e && (/quota/i.test(e.name || '') || e.code === 22 || e.code === 1014);
        fail(quota ? 'FULL' : 'OFF', e);
      }
    }

    function remove(key) {
      try { storage().removeItem(key); } catch (e) { /* off: there is nothing to remove */ }
    }

    // ---- room reserved while typing ----

    function applyHolds() {
      var n = Object.keys(holds).reduce(function (sum, t) { return sum + holds[t]; }, 0);
      if (n) setText(RESERVE, ' '.repeat(n)); else remove(RESERVE);
    }

    /** Hold room for `n` characters; returns the token for release(). Throws when there is no room. */
    function reserve(n) {
      var token = nextToken++;
      holds[token] = Math.max(1, n);
      try { applyHolds(); } catch (e) { delete holds[token]; throw e; }
      return token;
    }

    function release(token) {
      if (!(token in holds)) return;
      delete holds[token];
      try { applyHolds(); } catch (e) { remove(RESERVE); }
    }

    /** Leaving the page: give the room back (nothing is forgotten, resume() takes it again). */
    function suspend() { if (Object.keys(holds).length) remove(RESERVE); }
    function resume() { try { if (Object.keys(holds).length) applyHolds(); } catch (e) { /* saving will tell */ } }

    /**
     * Write `value`, using the room held by `token`, if any.
     * When it fails, everything is as before, and the room is held again if possible.
     */
    function save(key, value, token) {
      var held = token in holds ? holds[token] : 0;
      if (held) release(token);
      try {
        setText(key, JSON.stringify(value));
      } catch (e) {
        if (held) {
          holds[token] = held;
          try { applyHolds(); } catch (e3) { delete holds[token]; }
        }
        throw e;
      }
    }

    /** The card ids stored as an array under `key`. */
    function cardIds(key) {
      var ids = read(key);
      return Array.isArray(ids) ? ids.filter(function (id) { return typeof id === 'number'; }) : [];
    }

    // ---- disagreements ----

    /** As stored: {card id: reason or [version, reason]} */
    function rawReasons() {
      var r = read(REASONS);
      if (!r || typeof r !== 'object' || Array.isArray(r)) r = {};
      return r;
    }

    function disagreed() { return Object.keys(rawReasons()).map(Number); }

    /** {card id: {version, reason}}: `version` is the one the reader disagreed with. */
    function disagreements() {
      var raw = rawReasons(), out = {};
      Object.keys(raw).forEach(function (id) {
        var v = raw[id];
        out[id] = Array.isArray(v) ? { version: Number(v[0]) || 1, reason: String(v[1] || '') } : { version: 1, reason: String(v || '') };
      });
      return out;
    }

    /** {card id: reason} */
    function reasons() {
      var all = disagreements();
      Object.keys(all).forEach(function (id) { all[id] = all[id].reason; });
      return all;
    }

    /** `version`: the version of the card disagreed with; without it, the one stored is kept. */
    function setReason(id, text, version, token) {
      var r = rawReasons();
      var v = version || (id in r ? disagreements()[id].version : 1);
      var reason = cleanLines(text, MAX_REASON);
      r[id] = v > 1 ? [v, reason] : reason;
      save(REASONS, r, token);
    }

    function removeReason(id, token) {
      var r = rawReasons();
      delete r[id];
      save(REASONS, r, token);
    }

    /** Hold the room a reason may need for this card, beyond what its present one takes. */
    function reserveReason(id) {
      var now = reasons()[id];
      return reserve(REASON_ROOM - (now == null ? 0 : JSON.stringify(now).length));
    }

    // ---- notes and flags ----

    /** {card id: note} */
    function notes() {
      var raw = read(NOTES), out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      Object.keys(raw).forEach(function (id) { if (raw[id]) out[id] = String(raw[id]); });
      return out;
    }

    function noted() { return Object.keys(notes()).map(Number); }

    /** An empty note is removed. */
    function setNote(id, text, token) {
      var all = notes();
      var note = cleanLines(text, MAX_NOTE);
      if (note) all[id] = note; else delete all[id];
      save(NOTES, all, token);
    }

    /** Hold the room a note may need for this card, beyond what its present one takes. */
    function reserveNote(id) {
      var now = notes()[id];
      return reserve(NOTE_ROOM - (now == null ? 0 : JSON.stringify(now).length));
    }

    /** The note of the card with the reason `text` added below it; it may be longer than MAX_NOTE. */
    function joined(id, text) {
      return [notes()[id], cleanLines(text, Infinity)].filter(Boolean).join('\n');
    }

    /**
     * Remove the disagreement, and add its reason, as edited in `text`, to the note of the card.
     * Throws "LONG" when both do not fit in a note; whatever the error, nothing is changed.
     */
    function moveReason(id, text, token) {
      var note = joined(id, text);
      if (note.length > MAX_NOTE) fail('LONG');
      var held = holds[token];
      var before = getText(REASONS);
      removeReason(id, token); // first, for the room it gives back
      try { setNote(id, note); } catch (e) {
        if (before == null) remove(REASONS); else setText(REASONS, before);
        if (held) {
          holds[token] = held;
          try { applyHolds(); } catch (e2) { delete holds[token]; }
        }
        throw e;
      }
    }

    function flagged() { return cardIds(FLAGS); }

    function toggleFlag(id) {
      var ids = flagged();
      var kept = without(ids, [id]);
      if (kept.length === ids.length) kept.push(id);
      save(FLAGS, kept);
    }

    // ---- bookmark folders ----

    /** {current: folder id, folders: [{id, name, cards[]}]}: at least one folder. */
    function folders() { return parseFolders(read(FOLDERS)); }

    function parseFolders(raw) {
      var list = raw && Array.isArray(raw.f) ? raw.f.filter(Array.isArray).map(function (f) {
        return { id: f[0], name: String(f[1] || ''), cards: Array.isArray(f[2]) ? f[2] : [] };
      }) : [];
      if (!list.length) list = [{ id: 1, name: '', cards: [] }];
      var known = raw && list.some(function (f) { return f.id === raw.a; });
      return { current: known ? raw.a : list[0].id, folders: list };
    }

    function saveFolders(d, token) {
      save(FOLDERS, { a: d.current, f: d.folders.map(function (f) { return [f.id, f.name, f.cards]; }) }, token);
    }

    function find(d, id) { return d.folders.filter(function (f) { return f.id === id; })[0]; }

    function currentFolder() {
      var d = folders();
      return find(d, d.current);
    }

    function without(cards, ids) { return cards.filter(function (c) { return ids.indexOf(c) < 0; }); }

    /** Add the card to the current folder, or take it out. */
    function toggleBookmark(id) {
      var d = folders();
      var f = find(d, d.current);
      var kept = without(f.cards, [id]);
      if (kept.length === f.cards.length) kept.push(id);
      f.cards = kept;
      saveFolders(d);
    }

    function setCurrent(id) {
      var d = folders();
      if (!find(d, id) || d.current === id) return;
      d.current = id;
      saveFolders(d);
    }

    /** A new, empty folder, which becomes the current one; returns its id. */
    function addFolder(name, token) {
      var d = folders();
      var id = 1 + Math.max.apply(null, d.folders.map(function (f) { return f.id; }));
      d.folders.push({ id: id, name: clean(name, MAX_FOLDER), cards: [] });
      d.current = id;
      saveFolders(d, token);
      return id;
    }

    function renameFolder(id, name, token) {
      var d = folders();
      var f = find(d, id);
      if (!f) return;
      f.name = clean(name, MAX_FOLDER);
      saveFolders(d, token);
    }

    function deleteFolder(id) {
      var d = folders();
      if (d.folders.length < 2 || !find(d, id)) return;
      d.folders = d.folders.filter(function (f) { return f.id !== id; });
      if (d.current === id) d.current = d.folders[0].id;
      saveFolders(d);
    }

    /** Move cards: out of `from`, and last added in `to`, once each. */
    function moveCards(ids, from, to) {
      var d = folders();
      var a = find(d, from), b = find(d, to);
      if (!a || !b || a === b) return;
      var moved = a.cards.filter(function (c) { return ids.indexOf(c) >= 0; });
      a.cards = without(a.cards, moved);
      b.cards = without(b.cards, moved).concat(moved);
      saveFolders(d);
    }

    function removeCards(ids, from) {
      var d = folders();
      var f = find(d, from);
      if (!f) return;
      f.cards = without(f.cards, ids);
      saveFolders(d);
    }

    /** Hold the room for the name of a new folder, or for another name for folder `id`. */
    function reserveFolder(id) {
      var f = id == null ? null : find(folders(), id);
      return reserve(FOLDER_ROOM - (f ? JSON.stringify(f.name).length : 0));
    }

    // ---- everything at once, for sync.js ----

    /** The keys of this site in the storage. */
    function ownKeys() {
      var keys = [];
      try {
        var s = storage();
        for (var i = 0; i < s.length; i++) if (s.key(i).indexOf(PREFIX) === 0) keys.push(s.key(i));
      } catch (e) { /* off: there is nothing */ }
      return keys;
    }

    /** {key: stored text} of what the reader keeps. */
    function dump() {
      var out = {};
      ownKeys().filter(isData).forEach(function (k) { out[k] = getText(k); });
      return out;
    }

    /** Replace everything by `data`, as given by dump(), and the key "sync" by `sync`; when it fails, nothing is changed. */
    function restore(data, sync) {
      var before = dump(), after = {};
      if (getText(SYNC) != null) before[SYNC] = getText(SYNC);
      Object.keys(data).filter(isData).forEach(function (k) { after[k] = data[k]; });
      after[SYNC] = JSON.stringify(sync);
      function put(all) {
        ownKeys().forEach(remove);
        Object.keys(all).forEach(function (k) { setText(k, all[k]); });
      }
      suspend();
      try { put(after); } catch (e) { put(before); throw e; } finally { resume(); }
    }

    // ---- the room used, for storage.js ----

    /**
     * Characters used, keys included: {keys: {key: n} for each key of this site, own: their total, others:
     * the total of the other sites of the address}. The room held while typing is left out.
     */
    function audit() {
      var out = { keys: {}, own: 0, others: 0 };
      try {
        var s = storage();
        for (var i = 0; i < s.length; i++) {
          var key = s.key(i);
          if (key === RESERVE) continue;
          var n = key.length + (s.getItem(key) || '').length;
          if (key.indexOf(PREFIX) === 0) { out.keys[key] = n; out.own += n; } else out.others += n;
        }
      } catch (e) { /* off: nothing is used */ }
      return out;
    }

    /** The `n` longest notes and reasons: [{kind: 'note' or 'reason', id, text, size}]. */
    function largest(n) {
      var items = [];
      function add(kind, all) {
        Object.keys(all).forEach(function (id) {
          if (all[id]) items.push({ kind: kind, id: Number(id), text: all[id], size: JSON.stringify(all[id]).length });
        });
      }
      add('note', notes());
      add('reason', reasons());
      return items.sort(function (a, b) { return b.size - a.size; }).slice(0, n);
    }

    /** Remove one key of this site. */
    function clear(key) {
      if (key.indexOf(PREFIX) !== 0) throw new Error('not a key of this site: ' + key);
      storage(); // throws when it is off
      remove(key);
    }

    // ---- the keys used before PREFIX ----

    /**
     * Move the old keys to the new ones. When both are there, a page opened before the change wrote the
     * old one since: it is merged in, and for the game, it is the latest. The arrays of the very first
     * version (fc-disagreements, fc-bookmarks) become a reason and a folder. A value without the shape
     * given in the registry is not ours: it is left alone. When there is no room, the old keys stay, and
     * the next page tries again.
     */
    function migrate() {
      function move(key, merge) {
        var shapes = registered(key).old;
        var olds = Object.keys(shapes);
        var ours = olds.map(function (k) { return getText(k) != null && shapes[k](read(k)); });
        if (ours.indexOf(true) < 0) return;
        var texts = olds.map(getText);
        var value = merge.apply(null, olds.map(function (k, i) { return ours[i] ? read(k) : null; }));
        olds.forEach(function (k, i) { if (ours[i]) remove(k); });
        try { setText(key, JSON.stringify(value)); } catch (e) {
          olds.forEach(function (k, i) { if (ours[i]) putText(k, texts[i]); });
        }
      }
      if (/^ +$/.test(getText('fc-reserve') || '')) remove('fc-reserve');
      move(REASONS, function (old, ids) {
        var all = rawReasons();
        Object.keys(old || {}).forEach(function (id) { if (!(id in all)) all[id] = old[id]; });
        (ids || []).forEach(function (id) { if (!(id in all)) all[id] = ''; });
        return all;
      });
      move(FOLDERS, function (old, ids) {
        var fresh = getText(FOLDERS) == null;
        var from = parseFolders(old), d = fresh ? from : folders();
        function add(folder, cards) { folder.cards = folder.cards.concat(without(cards, folder.cards)); }
        if (!fresh) from.folders.forEach(function (f) { add(find(d, f.id) || d.folders[0], f.cards); });
        add(d.folders[0], ids || []);
        return { a: d.current, f: d.folders.map(function (f) { return [f.id, f.name, f.cards]; }) };
      });
      move(GAME, function (old) { return old; });
      move(GAME_SETUP, function (old) { return old; });
    }
    migrate();

    return {
      read: read, write: function (key, value) { if (value == null) remove(key); else setText(key, JSON.stringify(value)); },
      reserve: reserve, release: release, suspend: suspend, resume: resume,
      disagreements: disagreements, reasons: reasons, disagreed: disagreed, setReason: setReason, removeReason: removeReason, reserveReason: reserveReason,
      notes: notes, noted: noted, setNote: setNote, reserveNote: reserveNote, joined: joined, moveReason: moveReason,
      flagged: flagged, toggleFlag: toggleFlag,
      folders: folders, currentFolder: currentFolder, toggleBookmark: toggleBookmark, setCurrent: setCurrent,
      addFolder: addFolder, renameFolder: renameFolder, deleteFolder: deleteFolder, moveCards: moveCards, removeCards: removeCards,
      reserveFolder: reserveFolder, audit: audit, largest: largest, clear: clear, dump: dump, restore: restore,
    };
  }

  root.FcStore = { create: create, clean: clean, cleanLines: cleanLines, MAX_REASON: MAX_REASON, MAX_NOTE: MAX_NOTE, MAX_FOLDER: MAX_FOLDER,
    PREFIX: PREFIX, KEY_REGISTRY: KEY_REGISTRY, isData: isData, SYNC_KEY: SYNC, LOG_VIEW_KEY: LOG_VIEW, GAME_KEY: GAME, SETUP_KEY: GAME_SETUP,
    KEYS: { bookmark: [FOLDERS], disagree: [REASONS], note: [NOTES], flag: [FLAGS] } };
  if (typeof document === 'undefined') return;
  root.FcStore.local = create(function () { return root.localStorage; });
  root.addEventListener('pagehide', root.FcStore.local.suspend);
  root.addEventListener('pageshow', function (e) { if (e.persisted) root.FcStore.local.resume(); });
})(typeof window !== 'undefined' ? window : this);
