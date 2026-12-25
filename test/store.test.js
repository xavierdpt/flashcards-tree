// What the site keeps in the browser (server/site/store.js), over a fake storage with a limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = {};
vm.runInNewContext(fs.readFileSync(new URL('../server/site/store.js', import.meta.url), 'utf8'), sandbox);
const { create, clean, cleanLines, MAX_REASON, MAX_NOTE } = sandbox.FcStore;
const plain = (v) => JSON.parse(JSON.stringify(v));
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

/** A storage that counts the characters of its keys and values, as browsers do. */
function fake(limit = Infinity, initial = {}) {
  const data = { ...initial };
  const size = () => Object.entries(data).reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    data, size,
    get length() { return Object.keys(data).length; },
    key: (i) => Object.keys(data)[i],
    setLimit(n) { limit = n; },
    getItem: (k) => (k in data ? data[k] : null),
    removeItem: (k) => { delete data[k]; },
    setItem(k, v) {
      const before = k in data ? k.length + data[k].length : 0;
      if (size() - before + k.length + v.length > limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
      data[k] = String(v);
    },
  };
}
const store = (s) => create(() => s);

test('reasons: optional, line breaks kept, 1000 characters at most; removed', () => {
  const s = fake();
  const S = store(s);
  S.setReason(12, '');
  S.setReason(5, '  two\nlines\t"quoted" ');
  assert.deepEqual(plain(S.reasons()), { 5: 'two\nlines "quoted"', 12: '' });
  assert.deepEqual(plain(S.disagreed()), [5, 12]);
  S.setReason(5, 'x'.repeat(1100));
  assert.equal(S.reasons()[5].length, 1000);
  S.removeReason(12);
  assert.deepEqual(plain(S.disagreed()), [5]);
  assert.equal(clean('a'.repeat(254) + '😀', 255), 'a'.repeat(254)); // not half an emoji
  assert.equal(clean('a😀b', 255), 'a😀b');
});

test('disagreements: the version disagreed with; those stored before versions are at version 1', () => {
  const s = fake(5000, { 'flashcards-tree:reasons': '{"3":"old","7":""}' });
  const S = store(s);
  assert.deepEqual(plain(S.disagreements()), { 3: { version: 1, reason: 'old' }, 7: { version: 1, reason: '' } });
  S.setReason(9, 'why', 4);
  S.setReason(9, 'because'); // editing the reason keeps the version
  assert.deepEqual(plain(S.disagreements())[9], { version: 4, reason: 'because' });
  S.setReason(3, S.reasons()[3], 2); // still disagrees, with version 2
  assert.equal(s.data['flashcards-tree:reasons'], '{"3":[2,"old"],"7":"","9":[4,"because"]}');
  assert.deepEqual(plain(S.reasons()), { 3: 'old', 7: '', 9: 'because' });
  S.removeReason(3);
  assert.deepEqual(plain(S.disagreed()), [7, 9]);
});

test('reserving: whatever is typed fits in the room held, which is given back', () => {
  for (const text of ['x'.repeat(MAX_REASON), '"'.repeat(MAX_REASON), '\\'.repeat(1200), 'a\n'.repeat(600), '\u0001\ud800'.repeat(600), '😀'.repeat(600)]) {
    const s = fake(10000);
    const S = store(s);
    S.setReason(1, 'first');
    const token = S.reserveReason(123456);
    s.setLimit(s.size()); // other data takes all the rest
    S.setReason(123456, text, 123456, token);
    assert.equal(S.reasons()[123456], cleanLines(text, MAX_REASON));
    assert.equal(s.data['flashcards-tree:reserve'], undefined);
  }
  const s = fake(10000);
  const S = store(s);
  const token = S.reserveFolder();
  s.setLimit(s.size());
  S.addFolder('"'.repeat(80), token);
  assert.equal(S.currentFolder().name, '"'.repeat(60));
});

test('reserving: refused when full, two at a time, suspended when leaving the page', () => {
  const s = fake(100);
  const S = store(s);
  assert.equal(code(() => S.reserveReason(1)), 'FULL');
  assert.equal(s.size(), 0);
  s.setLimit(5000);
  const a = S.reserveReason(1), b = S.reserveFolder();
  const both = s.data['flashcards-tree:reserve'].length;
  S.release(a);
  assert.ok(s.data['flashcards-tree:reserve'].length < both);
  S.suspend();
  assert.equal(s.data['flashcards-tree:reserve'], undefined);
  S.resume();
  assert.ok(s.data['flashcards-tree:reserve']);
  S.release(b);
  S.release(b);
  assert.equal(s.data['flashcards-tree:reserve'], undefined);
});

test('a save that fails changes nothing and holds the room again', () => {
  const s = fake(5000, { 'flashcards-tree:reasons': '{"7":""}' });
  const S = store(s);
  const token = S.reserveReason(1);
  const before = { ...s.data };
  s.setLimit(20); // another tab took the room
  assert.equal(code(() => S.setReason(1, 'hello', 1, token)), 'FULL');
  assert.deepEqual(plain(S.disagreed()), [7]);
  assert.equal(s.data['flashcards-tree:reasons'], before['flashcards-tree:reasons']);
  s.setLimit(5000);
  S.setReason(1, 'hello', 1, token);
  assert.deepEqual(plain(S.reasons()), { 1: 'hello', 7: '' });
});

test('storage turned off: reads are empty, writes say so', () => {
  const S = create(() => { throw new Error('denied'); });
  assert.deepEqual(plain(S.reasons()), {});
  assert.equal(S.folders().folders.length, 1);
  assert.equal(code(() => S.toggleBookmark(1)), 'OFF');
  assert.equal(code(() => S.reserveFolder()), 'OFF');
  assert.equal(code(() => S.write('flashcards-tree:game', {})), 'OFF');
});

test('folders: the first version is merged in; the star acts on the current folder only', () => {
  const s = fake(5000, { 'fc-bookmarks': '[4,2,9]' });
  const S = store(s);
  assert.deepEqual(plain(S.folders()), { current: 1, folders: [{ id: 1, name: '', cards: [4, 2, 9] }] });
  const exam = S.addFolder(' Exam ');
  assert.equal(s.data['fc-bookmarks'], undefined);
  assert.equal(s.data['flashcards-tree:folders'], '{"a":2,"f":[[1,"",[4,2,9]],[2,"Exam",[]]]}');
  S.toggleBookmark(2);
  assert.deepEqual(plain(S.currentFolder().cards), [2]);
  assert.deepEqual(plain(S.folders().folders[0].cards), [4, 2, 9]); // in both
  S.toggleBookmark(2);
  assert.deepEqual(plain(S.currentFolder().cards), []);
  S.setCurrent(1);
  S.renameFolder(exam, 'Final');
  assert.equal(S.folders().folders[1].name, 'Final');
});

test('moving cards: out of the first folder, once in the other, last added; deleting folders', () => {
  const S = store(fake(5000, { 'flashcards-tree:folders': '{"a":1,"f":[[1,"",[1,2,3]],[5,"B",[2,8]]]}' }));
  const cards = () => plain(S.folders().folders.map((f) => f.cards));
  S.moveCards([3, 2, 77], 1, 5);
  assert.deepEqual(cards(), [[1], [8, 2, 3]]);
  S.moveCards([1], 1, 1);
  S.moveCards([1], 1, 99);
  assert.deepEqual(cards(), [[1], [8, 2, 3]]);
  S.removeCards([8, 1], 5);
  assert.deepEqual(cards(), [[1], [2, 3]]);
  S.deleteFolder(1);
  assert.equal(S.folders().current, 5);
  S.deleteFolder(5); // the last one stays
  assert.deepEqual(cards(), [[2, 3]]);
});

test('notes and flags: independent of the disagreements', () => {
  const s = fake();
  const S = store(s);
  S.setReason(1, 'wrong', 2);
  S.setNote(1, ' one\r\ntwo\n\nfour ');
  S.setNote(8, 'x'.repeat(1100));
  S.toggleFlag(8);
  S.toggleFlag(3);
  assert.equal(S.notes()[1], 'one\ntwo\n\nfour');
  assert.equal(S.notes()[8].length, MAX_NOTE);
  assert.deepEqual(plain(S.noted()), [1, 8]);
  assert.deepEqual(plain(S.flagged()), [8, 3]);
  S.removeReason(1);
  S.setNote(8, '  ');
  S.toggleFlag(8);
  assert.deepEqual(plain(S.notes()), { 1: 'one\ntwo\n\nfour' });
  assert.deepEqual(plain(S.flagged()), [3]);
});

test('moving a reason to the note: added below it, refused when too long, all or nothing', () => {
  const s = fake(5000);
  const S = store(s);
  S.setReason(1, 'why', 3);
  S.moveReason(1, 'why\nnot');
  assert.deepEqual([plain(S.disagreed()), S.notes()[1]], [[], 'why\nnot']);
  S.setReason(1, 'again', 4);
  S.moveReason(1, 'again');
  assert.equal(S.notes()[1], 'why\nnot\nagain');
  S.setReason(1, 'y'.repeat(990), 5);
  const before = { ...s.data };
  assert.equal(code(() => S.moveReason(1, 'y'.repeat(990))), 'LONG');
  assert.deepEqual(s.data, before);
  S.setReason(2, 'short');
  const kept = { ...s.data };
  s.setLimit(s.size());
  assert.equal(code(() => S.moveReason(2, 'z'.repeat(900))), 'FULL'); // no room held
  assert.deepEqual(s.data, kept);
  s.setLimit(10000);
  const token = S.reserveReason(2);
  s.setLimit(s.size());
  S.moveReason(2, '"'.repeat(1000), token); // it fits in the room held
  assert.equal(S.notes()[2], '"'.repeat(1000));
  assert.equal(s.data['flashcards-tree:reserve'], undefined);
});

test('old keys: moved to the prefix, merged when an old page wrote them since, kept when there is no room', () => {
  const old = { 'fc-reasons': '{"3":[2,"why"]}', 'fc-disagreements': '[7]', 'fc-folders': '{"a":2,"f":[[1,"",[1]],[2,"B",[2]]]}',
    'fc-bookmarks': '[1,5]', 'fc-game': '{"version":1,"players":[],"pool":[1]}', 'fc-game-setup': '{"players":[],"checked":{}}', 'fc-reserve': '   ', other: 'kept' };
  const s = fake(5000, old);
  const S = store(s);
  assert.deepEqual(s.data, { other: 'kept', 'flashcards-tree:reasons': '{"3":[2,"why"],"7":""}',
    'flashcards-tree:folders': '{"a":2,"f":[[1,"",[1,5]],[2,"B",[2]]]}', 'flashcards-tree:game': '{"version":1,"players":[],"pool":[1]}', 'flashcards-tree:game-setup': '{"players":[],"checked":{}}' });
  S.setReason(3, 'new', 4);
  Object.assign(s.data, { 'fc-reasons': '{"3":"x","8":"later"}', 'fc-folders': '{"a":1,"f":[[1,"",[9]],[6,"C",[2,10]]]}', 'fc-game': '{"version":1,"players":[],"pool":[2]}' });
  const T = store(s);
  assert.deepEqual(plain(T.disagreements()), { 3: { version: 4, reason: 'new' }, 7: { version: 1, reason: '' }, 8: { version: 1, reason: 'later' } });
  assert.deepEqual(plain(T.folders()), { current: 2, folders: [{ id: 1, name: '', cards: [1, 5, 9, 2, 10] }, { id: 2, name: 'B', cards: [2] }] });
  assert.equal(s.data['flashcards-tree:game'], '{"version":1,"players":[],"pool":[2]}');
  assert.deepEqual(Object.keys(s.data).filter((k) => k.startsWith('fc-')), []);

  const full = fake(5000, { 'fc-reasons': '{"3":"why"}' });
  full.setLimit(full.size());
  store(full);
  assert.deepEqual(full.data, { 'fc-reasons': '{"3":"why"}' });
});

test('key registry: every key has the prefix, no other can be written, and keys that are not ours stay', () => {
  const { KEY_REGISTRY, PREFIX } = sandbox.FcStore;
  assert.ok(Object.keys(KEY_REGISTRY).every((k) => k.startsWith(PREFIX)));
  const theirs = { 'fc-game': '{"score":3}', 'fc-reasons': '["a"]', 'fc-folders': '{"f":"x"}', 'fc-bookmarks': 'not JSON', 'fc-reserve': 'table 4', 'fc-other': '1' };
  const s = fake(5000, theirs);
  const S = store(s);
  assert.deepEqual(s.data, theirs);
  assert.throws(() => S.write('fc-game', {}), /KEY_REGISTRY/);
  assert.throws(() => S.write(PREFIX + 'new', {}), /KEY_REGISTRY/);
  s.data['fc-bookmarks'] = '[4]'; // ours, beside one that is not
  store(s);
  assert.equal(s.data['flashcards-tree:folders'], '{"a":1,"f":[[1,"",[4]]]}');
  assert.equal(s.data['fc-folders'], theirs['fc-folders']);
  // the other scripts of the site take their keys from the registry
  const dir = new URL('../server/site/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'store.js')) {
    assert.doesNotMatch(fs.readFileSync(new URL(f, dir), 'utf8'), /'fc-(?!change')|flashcards-tree:|localStorage[.[]/, f);
  }
});

test('audit: sizes by key, the other sites apart; the longest texts; removing a key', async () => {
  const { KEY_REGISTRY, PREFIX } = sandbox.FcStore;
  const s = fake(5000, { other: '12345', 'flashcards-tree:notes': '{"1":"abc","2":"a\\nb and more"}' });
  const S = store(s);
  S.setReason(4, 'x'.repeat(30), 3);
  S.setReason(5, '');
  const token = S.reserveNote(1);
  const a = plain(S.audit());
  assert.equal(a.others, 10);
  assert.deepEqual(Object.keys(a.keys).sort(), ['flashcards-tree:notes', 'flashcards-tree:reasons']);
  assert.equal(a.own + a.others + s.data['flashcards-tree:reserve'].length + 'flashcards-tree:reserve'.length, s.size());
  S.release(token);
  assert.deepEqual(plain(S.largest(2)).map((x) => [x.kind, x.id, x.size]), [['reason', 4, 32], ['note', 2, 15]]);
  S.setReason(4, ''); // as storage.html does: the disagreement and its version stay
  assert.deepEqual(plain(S.disagreements()[4]), { version: 3, reason: '' });
  S.clear('flashcards-tree:notes');
  assert.deepEqual(plain(S.notes()), {});
  assert.throws(() => S.clear('other'));
  assert.equal(s.data.other, '12345');
  // every key has a name on the page
  const { LABELS } = await import('../shared/labels.js');
  const names = Object.keys(KEY_REGISTRY).map((k) => k.slice(PREFIX.length)).filter((k) => k !== 'reserve').sort();
  for (const l of Object.keys(LABELS)) assert.deepEqual(Object.keys(LABELS[l].storageNames).sort(), names, l);
});
