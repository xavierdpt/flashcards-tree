// What the reader keeps in the browser (localStorage), without the DOM: window.FcStore, tested with
// a small fake storage in test/store.test.js.
//   - fc-reasons: the cards disagreed with, {"<card id>": "<reason, may be empty>"}, with the
//     version of the card the reader disagreed with: [version, "<reason>"], or the reason alone for
//     version 1, as it was written before cards had versions;
//   - fc-folders: the bookmark folders, {a: id of the current one, f: [[id, name, [card ids, in the
//     order they were added]]]}. The empty name is the first folder, shown as "Bookmarks";
//   - fc-reserve: room held while a text is typed (reserve() below), as spaces.
// The data is kept small (no titles, no dates) and read again at each use, so that several tabs do
// not overwrite each other. The arrays of the first version (fc-bookmarks, fc-disagreements) are
// merged in when read, and removed by the first write. Their keys are not reused: a tab still
// running the old code would take the new format for an empty list and overwrite it.
// Every write may throw an error whose code is "FULL" (no room left; the stored data is unchanged)
// or "OFF" (the browser does not let the site store data).
(function (root) {
  'use strict';
  var REASONS = 'fc-reasons', FOLDERS = 'fc-folders', RESERVE = 'fc-reserve';
  var OLD_DISAGREED = 'fc-disagreements', OLD_BOOKMARKS = 'fc-bookmarks';
  var MAX_REASON = 255;
  var MAX_FOLDER = 60;
  // In JSON, a quote or a backslash takes two characters; clean() leaves nothing that takes more.
  var REASON_ROOM = 2 * MAX_REASON + 32; // with the card id, the version and the punctuation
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
     * Write `value`, using the room held by `token`, if any, and dropping the old key it replaces.
     * When it fails, everything is as before, and the room is held again if possible.
     */
    function save(key, value, oldKey, token) {
      var held = token in holds ? holds[token] : 0;
      if (held) release(token);
      var old = oldKey ? getText(oldKey) : null;
      if (old != null) remove(oldKey);
      try {
        setText(key, JSON.stringify(value));
      } catch (e) {
        if (old != null) try { setText(oldKey, old); } catch (e2) { /* cannot happen: it was there */ }
        if (held) {
          holds[token] = held;
          try { applyHolds(); } catch (e3) { delete holds[token]; }
        }
        throw e;
      }
    }

    function oldIds(key) {
      var ids = read(key);
      return Array.isArray(ids) ? ids.filter(function (id) { return typeof id === 'number'; }) : [];
    }

    // ---- disagreements ----

    /** As stored: {card id: reason or [version, reason]} */
    function rawReasons() {
      var r = read(REASONS);
      if (!r || typeof r !== 'object' || Array.isArray(r)) r = {};
      oldIds(OLD_DISAGREED).forEach(function (id) { if (!(id in r)) r[id] = ''; });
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
      var reason = clean(text, MAX_REASON);
      r[id] = v > 1 ? [v, reason] : reason;
      save(REASONS, r, OLD_DISAGREED, token);
    }

    function removeReason(id, token) {
      var r = rawReasons();
      delete r[id];
      save(REASONS, r, OLD_DISAGREED, token);
    }

    /** Hold the room a reason may need for this card, beyond what its present one takes. */
    function reserveReason(id) {
      var now = reasons()[id];
      return reserve(REASON_ROOM - (now == null ? 0 : JSON.stringify(now).length));
    }

    // ---- bookmark folders ----

    /** {current: folder id, folders: [{id, name, cards[]}]}: at least one folder. */
    function folders() {
      var raw = read(FOLDERS);
      var list = raw && Array.isArray(raw.f) ? raw.f.filter(Array.isArray).map(function (f) {
        return { id: f[0], name: String(f[1] || ''), cards: Array.isArray(f[2]) ? f[2] : [] };
      }) : [];
      if (!list.length) list = [{ id: 1, name: '', cards: [] }];
      oldIds(OLD_BOOKMARKS).forEach(function (id) { if (list[0].cards.indexOf(id) < 0) list[0].cards.push(id); });
      var known = raw && list.some(function (f) { return f.id === raw.a; });
      return { current: known ? raw.a : list[0].id, folders: list };
    }

    function saveFolders(d, token) {
      save(FOLDERS, { a: d.current, f: d.folders.map(function (f) { return [f.id, f.name, f.cards]; }) }, OLD_BOOKMARKS, token);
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

    /** Characters stored under each kind of key. */
    function usage() {
      function size(keys) {
        return keys.reduce(function (n, k) { var t = getText(k); return n + (t == null ? 0 : k.length + t.length); }, 0);
      }
      return {
        bookmarks: size([FOLDERS, OLD_BOOKMARKS]), disagreements: size([REASONS, OLD_DISAGREED]),
        game: size(['fc-game', 'fc-game-setup']),
      };
    }

    return {
      read: read, write: function (key, value) { if (value == null) remove(key); else setText(key, JSON.stringify(value)); },
      reserve: reserve, release: release, suspend: suspend, resume: resume,
      disagreements: disagreements, reasons: reasons, disagreed: disagreed, setReason: setReason, removeReason: removeReason, reserveReason: reserveReason,
      folders: folders, currentFolder: currentFolder, toggleBookmark: toggleBookmark, setCurrent: setCurrent,
      addFolder: addFolder, renameFolder: renameFolder, deleteFolder: deleteFolder, moveCards: moveCards, removeCards: removeCards,
      reserveFolder: reserveFolder, usage: usage,
    };
  }

  root.FcStore = { create: create, clean: clean, MAX_REASON: MAX_REASON, MAX_FOLDER: MAX_FOLDER,
    KEYS: { bookmark: [FOLDERS, OLD_BOOKMARKS], disagree: [REASONS, OLD_DISAGREED] } };
  if (typeof document === 'undefined') return;
  root.FcStore.local = create(function () { return root.localStorage; });
  root.addEventListener('pagehide', root.FcStore.local.suspend);
  root.addEventListener('pageshow', function (e) { if (e.persisted) root.FcStore.local.resume(); });
})(typeof window !== 'undefined' ? window : this);
