// What the site keeps in the browser (server/site/store.js), over a fake storage with a limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = {};
vm.runInNewContext(fs.readFileSync(new URL('../server/site/store.js', import.meta.url), 'utf8'), sandbox);
const { create, clean, MAX_REASON } = sandbox.FcStore;
const plain = (v) => JSON.parse(JSON.stringify(v));
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

/** A storage that counts the characters of its keys and values, as browsers do. */
function fake(limit = Infinity, initial = {}) {
  const data = { ...initial };
  const size = () => Object.entries(data).reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    data, size,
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

test('reasons: optional, one line, 255 characters at most; removed', () => {
  const s = fake();
  const S = store(s);
  S.setReason(12, '');
  S.setReason(5, '  two\nlines\t"quoted" ');
  assert.deepEqual(plain(S.reasons()), { 5: 'two lines "quoted"', 12: '' });
  assert.deepEqual(plain(S.disagreed()), [5, 12]);
  S.setReason(5, 'x'.repeat(300));
  assert.equal(S.reasons()[5].length, 255);
  S.removeReason(12);
  assert.deepEqual(plain(S.disagreed()), [5]);
  assert.equal(clean('a'.repeat(254) + '😀', 255), 'a'.repeat(254)); // not half an emoji
  assert.equal(clean('a😀b', 255), 'a😀b');
});

test('disagreements: the version disagreed with; those stored before versions are at version 1', () => {
  const s = fake(5000, { 'fc-reasons': '{"3":"old"}', 'fc-disagreements': '[7]' });
  const S = store(s);
  assert.deepEqual(plain(S.disagreements()), { 3: { version: 1, reason: 'old' }, 7: { version: 1, reason: '' } });
  S.setReason(9, 'why', 4);
  S.setReason(9, 'because'); // editing the reason keeps the version
  assert.deepEqual(plain(S.disagreements())[9], { version: 4, reason: 'because' });
  S.setReason(3, S.reasons()[3], 2); // still disagrees, with version 2
  assert.equal(s.data['fc-reasons'], '{"3":[2,"old"],"7":"","9":[4,"because"]}');
  assert.deepEqual(plain(S.reasons()), { 3: 'old', 7: '', 9: 'because' });
  S.removeReason(3);
  assert.deepEqual(plain(S.disagreed()), [7, 9]);
});

test('reserving: whatever is typed fits in the room held, which is given back', () => {
  for (const text of ['x'.repeat(MAX_REASON), '"'.repeat(MAX_REASON), '\\'.repeat(400), '\u0001\ud800'.repeat(200), '😀'.repeat(200)]) {
    const s = fake(10000);
    const S = store(s);
    S.setReason(1, 'first');
    const token = S.reserveReason(123456);
    s.setLimit(s.size()); // other data takes all the rest
    S.setReason(123456, text, 123456, token);
    assert.equal(S.reasons()[123456], clean(text, MAX_REASON));
    assert.equal(s.data['fc-reserve'], undefined);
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
  const both = s.data['fc-reserve'].length;
  S.release(a);
  assert.ok(s.data['fc-reserve'].length < both);
  S.suspend();
  assert.equal(s.data['fc-reserve'], undefined);
  S.resume();
  assert.ok(s.data['fc-reserve']);
  S.release(b);
  S.release(b);
  assert.equal(s.data['fc-reserve'], undefined);
});

test('a save that fails changes nothing and holds the room again', () => {
  const s = fake(5000, { 'fc-disagreements': '[7]' });
  const S = store(s);
  const token = S.reserveReason(1);
  const before = { ...s.data };
  s.setLimit(20); // another tab took the room
  assert.equal(code(() => S.setReason(1, 'hello', 1, token)), 'FULL');
  assert.deepEqual(plain(S.disagreed()), [7]);
  assert.equal(s.data['fc-disagreements'], before['fc-disagreements']);
  s.setLimit(5000);
  S.setReason(1, 'hello', 1, token);
  assert.deepEqual(plain(S.reasons()), { 1: 'hello', 7: '' });
  assert.equal(s.data['fc-disagreements'], undefined);
});

test('storage turned off: reads are empty, writes say so', () => {
  const S = create(() => { throw new Error('denied'); });
  assert.deepEqual(plain(S.reasons()), {});
  assert.equal(S.folders().folders.length, 1);
  assert.equal(code(() => S.toggleBookmark(1)), 'OFF');
  assert.equal(code(() => S.reserveFolder()), 'OFF');
  assert.equal(code(() => S.write('fc-game', {})), 'OFF');
});

test('folders: the first version is merged in; the star acts on the current folder only', () => {
  const s = fake(5000, { 'fc-bookmarks': '[4,2,9]' });
  const S = store(s);
  assert.deepEqual(plain(S.folders()), { current: 1, folders: [{ id: 1, name: '', cards: [4, 2, 9] }] });
  const exam = S.addFolder(' Exam ');
  assert.equal(s.data['fc-bookmarks'], undefined);
  assert.equal(s.data['fc-folders'], '{"a":2,"f":[[1,"",[4,2,9]],[2,"Exam",[]]]}');
  S.toggleBookmark(2);
  assert.deepEqual(plain(S.currentFolder().cards), [2]);
  assert.deepEqual(plain(S.folders().folders[0].cards), [4, 2, 9]); // in both
  S.toggleBookmark(2);
  assert.deepEqual(plain(S.currentFolder().cards), []);
  s.data['fc-bookmarks'] = '[33]'; // written by a tab still running the old code
  S.setCurrent(1);
  assert.deepEqual(plain(S.currentFolder().cards), [4, 2, 9, 33]);
  S.renameFolder(exam, 'Final');
  assert.equal(S.folders().folders[1].name, 'Final');
});

test('moving cards: out of the first folder, once in the other, last added; deleting folders', () => {
  const S = store(fake(5000, { 'fc-folders': '{"a":1,"f":[[1,"",[1,2,3]],[5,"B",[2,8]]]}' }));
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
