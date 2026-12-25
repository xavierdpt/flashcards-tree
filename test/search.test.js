// The card search of the site: the exported index, and the logic of server/site/search.js, loaded
// as the browser loads it but without a DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { FlashcardsTree } from '../server/db.js';
import { editClose, editDump, editStart } from '../server/edit-session.js';
import { exportSite } from '../server/export.js';
import { mathText, searchText } from '../shared/render.js';

const sandbox = { TextDecoder };
vm.runInNewContext(fs.readFileSync(new URL('../server/site/search.js', import.meta.url), 'utf8'), sandbox);
const S = sandbox.FcSearch;
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><title>A circle</title><circle cx="160" cy="100" r="50"/></svg>\n';

function site() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-search-'));
  const imageDir = path.join(base, 'svg');
  fs.mkdirSync(imageDir);
  const fc = new FlashcardsTree(':memory:', { imageDir });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const craft = fc.createNode({ parentId: root, kind: 'category', title: 'Crafts' }).id;
  const deck = (parentId, title, questions, lang) => fc.createNode({ parentId, kind: 'deck', title, tags: ['t'], lang,
    cards: questions.map((question) => ({ question, short_answer: 'secret' })) }).id;
  const other = deck(root, 'Other', ['What is a seam in *mining*?']);
  const sewing = deck(craft, 'Sewing', ['What is a **seam**?', 'What is a hem?']);
  const french = deck(craft, 'Couture', ['Qu’est-ce qu’un ourlet cousu à la main, réalisé ?'], 'fr');
  const [seam, hem] = fc.cardsOf(sewing).map((c) => c.id);
  fs.writeFileSync(path.join(imageDir, `${hem}-q.svg`), SVG); // an image in any slot counts
  fc.syncMedia(); // the card is now at version 2
  const dir = path.join(base, 'site');
  exportSite(fc, dir);
  const json = fs.readFileSync(path.join(dir, 'data', 'search.json'));
  const index = S.prepare(JSON.parse(json), (html) => html.replace(/<[^>]*>/g, ''));
  return { dir, json, index, root, craft, other, sewing, french, seam, hem };
}

test('search: search.html has the form with the exact size of the index, which holds the questions only', () => {
  const s = site();
  const read = (f) => fs.readFileSync(path.join(s.dir, f), 'utf8');
  const page = read('search.html');
  assert.match(page, new RegExp(`data-root="${s.root}" data-src="data/search.json\\?v=[0-9a-f]{10}" data-bytes="${s.json.length}"`));
  for (const f of ['labels.js', 'card-view.js', 'search.js']) assert.ok(page.includes(`src="assets/${f}"`), f);
  assert.deepEqual([...page.matchAll(/data-filter="(\w+)"/g)].map((m) => m[1]), ['media', 'checked', 'tested', 'bookmarked', 'disagreed', 'updated', 'noted', 'flagged']);
  assert.deepEqual(JSON.parse(s.json).cards.filter((c) => c.version).map((c) => [c.id, c.version]), [[s.hem, 2]]); // 1 is left out
  assert.deepEqual([s.seam, s.hem].map((id) => s.index.cards.find((c) => c.id === id).version), [1, 2]);
  assert.doesNotMatch(s.json.toString(), /secret/);
});

test('search: linked from every header, and from the other nodes for their subtree', () => {
  const s = site();
  const read = (f) => fs.readFileSync(path.join(s.dir, f), 'utf8');
  for (const f of ['index.html', 'game.html', 'search.html', `${s.craft}-crafts.html`, `${s.sewing}-sewing.html`]) {
    assert.match(read(f), /<header>.*href="search.html".*<\/header>/, f);
  }
  assert.match(read(`${s.craft}-crafts.html`), new RegExp(`href="search.html\\?in=${s.craft}">Search the cards of Crafts<`));
  assert.match(read(`${s.french}-couture.html`), new RegExp(`href="search.html\\?in=${s.french}"`));
  assert.doesNotMatch(read('index.html'), /\?in=/);
  assert.doesNotMatch(read(`${s.craft}-crafts.html`), /search.js|<form/);
});

test('search: every word, markup, case and accents ignored, restricted to the subtree, media filter', () => {
  const s = site();
  const ids = (query, scope, media = false, only = null) => [...S.search(s.index, query, scope, media, only)].map((c) => c.id);
  assert.equal(ids('SEAM', s.root).length, 2);
  assert.deepEqual(ids('seam what', s.craft), [s.seam]);
  assert.deepEqual(ids('seam', s.french), []);
  assert.deepEqual(ids('strong', s.root), []);
  assert.equal(ids("realise qu'un", s.craft).length, 1);
  assert.deepEqual(ids('', s.root, true), [s.hem]);
  assert.deepEqual(ids('seam', s.root, true), []);
  assert.deepEqual(ids('', s.root, false, [s.hem, s.seam, 9999]), [s.seam, s.hem]); // bookmarks; a deleted card is ignored
  assert.equal(ids('', s.root).length, 4); // no words: every card
  assert.deepEqual(ids('hem', s.root, false, [s.seam]), []);
  assert.deepEqual(ids('', s.french, false, [s.seam]), []);
  assert.deepEqual(ids('', s.root, false, []), []);
  const data = JSON.parse(s.json);
  data.cards.find((c) => c.id === s.seam).checked = true; // as exported for a fact-checked card (test/sources.test.js)
  const flagged = S.prepare(data, (html) => html);
  const checked = (query, scope, media = false, only = null) => [...S.search(flagged, query, scope, media, only, true)].map((c) => c.id);
  assert.deepEqual(checked('', s.root), [s.seam]);
  assert.deepEqual(checked('hem', s.root), []);
  assert.deepEqual(checked('', s.root, true), []); // the filters add up
  assert.deepEqual(checked('', s.root, false, [s.hem]), []);
  assert.deepEqual([...S.pathOf(s.index, s.sewing)].map((n) => n.title), ['Root', 'Crafts', 'Sewing']);
});

test('search: questions with maths have a string version', () => {
  assert.equal(mathText('\\lambda \\le x_{1}'), 'λ lambda <= x_1 λ<=x_1');
  assert.equal(mathText('\\frac{a}{\\norm{b}}'), 'a/ norm b a/normb');
  assert.equal(mathText('x = 10\\,000'), 'x = 10000 x=10000');
  assert.equal(searchText('Is **`a < b`** true for $x = -2$?'), 'Is a < b true for x = -2 x=-2?');
  const index = S.prepare({ nodes: [{ id: 1, parent: null }], cards: [
    { id: 1, deck: 1, question: '<p>html</p>', text: searchText('Sign of $\\lambda$ when $x = -2$?') }] }, () => 'unused');
  for (const q of ['lambda', 'λ sign', 'x=-2', 'x = -2']) assert.equal(S.search(index, q, 1, false).length, 1, q);
  assert.equal(S.search(index, 'unused', 1, false).length, 0);
});

test('question_text: automatic, handwritten, reset, editing session, export, old databases', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-text-'));
  const file = path.join(base, 'a.db');
  let fc = new FlashcardsTree(file);
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'], cards: [
    { question: 'What is $x = 1$?', short_answer: 'a' }, { question: 'What is **this**?', short_answer: 'b', question_text: 'polka rhythm' }] }).id;
  const texts = () => fc.cardsOf(deck).map((c) => [c.question_text, c.question_text_custom]);
  const [a, b] = fc.cardsOf(deck).map((c) => c.id);
  assert.deepEqual(texts(), [['What is x = 1 x=1?', 0], ['polka rhythm', 1]]);
  assert.deepEqual(fc.getNode(deck).cards.map((c) => c.question_text), [undefined, 'polka rhythm']);
  fc.updateCard(a, { question: 'What is $y$?' });
  fc.updateCard(b, { question: 'What is *that*?' }); // the handwritten text stays
  assert.deepEqual(texts(), [['What is y?', 0], ['polka rhythm', 1]]);
  assert.throws(() => fc.updateCard(a, { question_text: 'x'.repeat(601) }), { code: 'QUESTION_TEXT_TOO_LARGE' });

  editStart(fc);
  const md = editDump(fc, [deck])[0].file;
  const text = fs.readFileSync(md, 'utf8');
  assert.equal(text.match(/### Question text/g).length, 1);
  fs.writeFileSync(md, text.replace('polka rhythm', 'waltz').replace('What is $y$?', 'What is $z$?'));
  editClose(fc);
  assert.deepEqual(texts(), [['What is z?', 0], ['waltz', 1]]);
  exportSite(fc, path.join(base, 'site'));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(base, 'site', 'data', 'search.json'))).cards.map((c) => c.text), ['What is z?', 'waltz']);
  editStart(fc);
  editDump(fc, [deck]);
  fs.writeFileSync(md, fs.readFileSync(md, 'utf8').replace('### Question text\n\nwaltz\n\n', ''));
  editClose(fc);
  assert.deepEqual(texts()[1], ['What is that?', 0]);
  assert.deepEqual(fc.check().problems, []);
  fc.db.prepare("UPDATE cards SET question = 'Other?' WHERE id = ?").run(b);
  assert.match(fc.check().problems.join(), new RegExp(`card ${b}: its automatic question_text`));
  fc.updateCard(b, { question_text: '' });
  assert.deepEqual(fc.check().problems, []);

  // a database from before the column
  fc.db.exec('ALTER TABLE cards DROP COLUMN question_text; ALTER TABLE cards DROP COLUMN question_text_custom');
  fc.close();
  fc = new FlashcardsTree(file);
  assert.deepEqual(texts(), [['What is z?', 0], ['Other?', 0]]);
  fc.close();
  const before = fs.readFileSync(file);
  new FlashcardsTree(file).close(); // opening again writes nothing
  assert.deepEqual(fs.readFileSync(file), before);
});

test('search: the bar follows the slower of the download and the minimum time', () => {
  assert.equal(S.progress(100, 100, 1500), 0.5);
  assert.equal(S.progress(25, 100, 10000), 0.25);
  assert.equal(S.progress(120, 100, 3000), 1);
  assert.equal(S.MIN_LOAD_MS, 3000);
});

test('search: download reports each chunk, survives a character cut in two, rejects HTTP errors', async () => {
  const bytes = new TextEncoder().encode('{"a":"é"}');
  sandbox.fetch = async () => new Response(new ReadableStream({
    start(c) { c.enqueue(bytes.slice(0, 7)); c.enqueue(bytes.slice(7)); c.close(); },
  }));
  const seen = [];
  assert.equal((await S.download('x', (n) => seen.push(n))).a, 'é');
  assert.deepEqual(seen, [7, bytes.length]);
  sandbox.fetch = async () => new Response('', { status: 404 });
  await assert.rejects(S.download('x', () => {}), /HTTP 404/);
});
