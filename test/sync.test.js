// Moving the reader's data to another device (server/site/sync.js), without the DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const sandbox = { TextEncoder, TextDecoder, Uint8Array };
vm.createContext(sandbox);
for (const f of ['store.js', 'sync.js']) vm.runInContext(fs.readFileSync(new URL(`../server/site/${f}`, import.meta.url), 'utf8'), sandbox);
const { FcSync: Y, FcStore } = sandbox;
const plain = (v) => JSON.parse(JSON.stringify(v));
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const bytes = (text) => new TextEncoder().encode(text);
const DATE = new Date(2026, 11, 25, 14, 5, 9);

function fake(initial = {}, limit = Infinity) {
  const data = { ...initial };
  return {
    data,
    get length() { return Object.keys(data).length; },
    key: (i) => Object.keys(data)[i],
    getItem: (k) => (k in data ? data[k] : null),
    removeItem: (k) => { delete data[k]; },
    setItem(k, v) {
      const rest = Object.entries(data).reduce((n, [x, y]) => n + (x === k ? 0 : x.length + y.length), 0);
      if (rest + k.length + v.length > limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
      data[k] = v;
    },
  };
}
const DATA = { 'flashcards-tree:notes': '{"5":"é 😀\\nligne 2"}', 'flashcards-tree:flags': '[5,6]', 'flashcards-tree:folders': '{"a":2,"f":[[1,"",[4,5]],[2,"B",[5]]]}' };

test('sync: the three forms come back as they were, with the history', () => {
  for (const form of Y.FORMS) {
    const file = Y.pack(DATA, form, 'phone', [[1000, 'zip', 'computer', 'abc']], DATE);
    assert.equal(file.name, `flashcards-2026-12-25-140509.${form}`);
    assert.equal(file.type, form === 'zip' ? 'application/zip' : 'text/plain');
    const back = Y.unpack(file.bytes);
    assert.deepEqual(plain(back.data), DATA);
    assert.equal(back.time, DATE.getTime());
    assert.deepEqual(plain(back.exports), [[DATE.getTime(), form, 'phone', Y.fingerprint(DATA)], [1000, 'zip', 'computer', 'abc']]);
  }
  const many = Array.from({ length: 20 }, (_, i) => [i, 'txt', 'phone', 'x']);
  assert.equal(Y.pack(DATA, 'txt', 'phone', many, DATE).exports.length, Y.MAX_EXPORTS);
});

test('sync: the zip is one other programs can read', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-sync-'));
  try {
    const file = path.join(dir, 'x.zip');
    fs.writeFileSync(file, Y.pack(DATA, 'zip', 'computer', [], DATE).bytes);
    const script = 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(z.namelist(), z.infolist()[0].date_time)';
    let out;
    try { out = execFileSync('python3', ['-I', '-c', script, file], { encoding: 'utf8' }); } catch (e) {
      if (e.code === 'ENOENT') return; // no Python here
      throw e;
    }
    assert.equal(out.trim(), "['flashcards-data.json'] (2026, 12, 25, 14, 5, 8)");
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('sync: other files, damaged files and later versions are refused', () => {
  const zip = Y.pack(DATA, 'zip', 'phone', [], DATE).bytes;
  const damaged = Uint8Array.from(zip);
  damaged[80] ^= 1;
  const file = (o) => bytes(JSON.stringify({ format: 'flashcards-tree-data', version: 1, exported: DATE.toISOString(), data: {}, ...o }));
  for (const b of [damaged, zip.slice(0, 60), bytes(''), bytes('hello'), bytes('[]'), bytes('null'), file({ format: 'x' }), file({ data: null }),
    file({ exported: 'x' }), file({ data: { 'flashcards-tree:notes': '{' } }), file({ data: { 'flashcards-tree:notes': '3' } }), file({ data: { 'flashcards-tree:game': '{"version":1}' } }), file({ data: { 'flashcards-tree:notes': {} } })]) {
    assert.equal(code(() => Y.unpack(b)), 'BAD');
  }
  assert.equal(code(() => Y.unpack(file({ version: 2 }))), 'NEWER');
  const odd = Y.unpack(file({ data: { other: '{}', 'flashcards-tree:sync': '{}', 'flashcards-tree:flags': '[1]' }, exports: [1, null, ['x', 'zip', 'phone', 'a']] }));
  assert.deepEqual(plain([odd.data, odd.exports]), [{ 'flashcards-tree:flags': '[1]' }, []]);
});

test('sync: counts, fingerprint, and the state whatever is stored', () => {
  assert.deepEqual(plain(Y.count(DATA)), { bookmarks: 2, disagreements: 0, notes: 1, flags: 2, game: false });
  assert.equal(Y.fingerprint({ a: '1', b: '2' }), Y.fingerprint({ b: '2', a: '1' }));
  assert.notEqual(Y.fingerprint({ a: '1' }), Y.fingerprint({ a: '2' }));
  for (const raw of [null, [], 3, { f: 'rar', e: 4, i: 'x' }]) assert.deepEqual(plain(Y.state(raw)), { f: 'zip', e: [], i: null });
});

test('sync: an import replaces everything of the site and nothing else; all or nothing', () => {
  const s = fake({ 'flashcards-tree:reasons': '{"9":"old"}', 'flashcards-tree:later': '[1]', 'flashcards-tree:notes': '{}', 'flashcards-tree:flags': '[9]', other: 'kept', 'fc-x': 'kept' });
  const S = FcStore.create(() => s);
  assert.deepEqual(plain(Object.keys(S.dump()).sort()), ['flashcards-tree:flags', 'flashcards-tree:notes', 'flashcards-tree:reasons']);
  S.restore(DATA, { f: 'txt', e: [], i: [2, 1] });
  assert.deepEqual(s.data, { ...DATA, other: 'kept', 'fc-x': 'kept', 'flashcards-tree:sync': '{"f":"txt","e":[],"i":[2,1]}' });
  assert.deepEqual(plain(S.dump()), DATA);

  const small = fake({ 'flashcards-tree:flags': '[9]', 'flashcards-tree:sync': '{"f":"zip"}' }, 100);
  const before = { ...small.data };
  assert.equal(code(() => FcStore.create(() => small).restore(DATA, {})), 'FULL');
  assert.deepEqual(small.data, before);
});

test('sync: an import takes the keys of the registry only, and moves the former names', () => {
  const file = (data) => bytes(JSON.stringify({ format: 'flashcards-tree-data', version: 1, exported: DATE.toISOString(), data }));
  const back = Y.unpack(file({
    'fc-reasons': '{"3":[2,"why"]}', 'fc-bookmarks': '[4]', 'fc-game': '{"score":3}', 'fc-other': '{}', other: '{}',
    'flashcards-tree:notes': '{"5":"n"}', 'flashcards-tree:unknown': '{}', 'flashcards-tree:sync': '{}',
  }));
  assert.deepEqual(plain(back.data), { 'flashcards-tree:notes': '{"5":"n"}', 'flashcards-tree:reasons': '{"3":[2,"why"]}',
    'flashcards-tree:folders': '{"a":1,"f":[[1,"",[4]]]}' });
});
