// Card illustrations (svg_images.md): stable card ids, "no image" verdicts, candidates, checks,
// and the images in the exported site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';
import { generatorFiles, imageIds, imageKey, imageKeys, imageTitle, parseImageKey, svgProblems } from '../shared/svg-image.js';
import { lilyTitle, toCardSvg } from '../svg-tools/lilypond/render.mjs';

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const GOOD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><title>A circle</title><circle cx="160" cy="100" r="50"/></svg>\n';

function setup() {
  const dir = tmp('fc-img-');
  const imageDir = path.join(dir, 'svg');
  const toolsDir = path.join(dir, 'svg-tools');
  fs.mkdirSync(imageDir);
  fs.mkdirSync(path.join(toolsDir, 'node', 'generators'), { recursive: true });
  const fc = new FlashcardsTree(':memory:', { imageDir, toolsDir });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({
    parentId: root, kind: 'deck', title: 'Deck', tags: ['t'],
    cards: [1, 2, 3, 4].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}`, explanation: i === 4 ? '' : `E${i}` })),
  }).id;
  const ids = fc.cardsOf(deck).map((c) => c.id);
  const image = (id, svg = GOOD) => fs.writeFileSync(path.join(imageDir, `${id}.svg`), svg);
  const generator = (id) => fs.writeFileSync(path.join(toolsDir, 'node', 'generators', `${id}.mjs`), '');
  return { dir, fc, root, deck, ids, image, generator };
}

test('card ids are never reused, so an image file keeps naming the same card', () => {
  const { fc, deck, ids } = setup();
  const last = ids.at(-1);
  fc.deleteCards([last]);
  const { added } = fc.addCards(deck, [{ question: 'New?', short_answer: 'yes' }]);
  assert.ok(added[0] > last);
});

test('migration: an old cards table gets AUTOINCREMENT with the same ids, texts and full-text index', () => {
  const file = path.join(tmp('fc-mig-'), 'old.db');
  let fc = new FlashcardsTree(file);
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'],
    cards: [{ question: 'Alpha question?', short_answer: 'a' }, { question: 'Beta question?', short_answer: 'b' }] }).id;
  const ids = fc.cardsOf(deck).map((c) => c.id);
  fc.close();
  // rebuild the table as it was before (plain INTEGER PRIMARY KEY)
  const db = new Database(file);
  db.exec(`PRAGMA foreign_keys = OFF; DROP TABLE card_no_image;
    CREATE TABLE old AS SELECT id, deck_id, position, question, short_answer, explanation, created_at, updated_at FROM cards; DROP TABLE cards;
    CREATE TABLE cards (id INTEGER PRIMARY KEY, deck_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE RESTRICT,
      position INTEGER NOT NULL DEFAULT 0, question TEXT NOT NULL, short_answer TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO cards SELECT * FROM old; DROP TABLE old;`);
  db.close();
  fc = new FlashcardsTree(file);
  assert.match(fc.db.prepare("SELECT sql FROM sqlite_schema WHERE name = 'cards'").pluck().get(), /AUTOINCREMENT/);
  assert.deepEqual(fc.cardsOf(deck).map((c) => [c.id, c.question]), [[ids[0], 'Alpha question?'], [ids[1], 'Beta question?']]);
  assert.equal(fc.searchText('beta').filter((h) => h.card_id === ids[1]).length, 1);
  assert.equal(code(() => fc.addCards(deck, [{ question: 'x'.repeat(400), short_answer: 'a' }])), 'QUESTION_TOO_LARGE');
  fc.deleteCards([ids[1]]);
  assert.ok(fc.addCards(deck, [{ question: 'Gamma?', short_answer: 'c' }]).added[0] > ids[1]);
  assert.deepEqual(fc.check().problems, []);
  fc.close();
  // opening again does not touch the file
  const before = fs.statSync(file).mtimeMs;
  new FlashcardsTree(file).close();
  assert.equal(fs.statSync(file).mtimeMs, before);
});

test('candidates leave out cards with an image and cards marked "no image"', async () => {
  const { fc, ids, image } = setup();
  image(ids[0]);
  let r = await runOp(fc, 'image_candidates', {});
  assert.deepEqual(r.cards.map((c) => c.id).sort(), ids.slice(1).sort());
  assert.deepEqual(r.stats, { cards: 4, with_image: 1, no_image: 0, unreviewed: 3 });
  assert.equal(r.cards[0].deck, 'Root > Deck');
  assert.ok('question' in r.cards[0] && 'short_answer' in r.cards[0] && 'explanation' in r.cards[0]);

  const m = await runOp(fc, 'mark_no_image', { ids: [ids[1], ids[2]], reason: 'a plain fact' });
  assert.deepEqual(m.stats, { cards: 4, with_image: 1, no_image: 2, unreviewed: 1 });
  r = await runOp(fc, 'image_candidates', { count: 15 });
  assert.deepEqual(r.cards.map((c) => c.id), [ids[3]]);
  assert.equal(code(() => fc.markNoImage([ids[0]])), 'IMAGE_EXISTS');
  assert.equal(code(() => fc.markNoImage([9999])), 'NOT_FOUND');

  const cards = fc.getNode(fc._card(ids[0]).deck_id).cards;
  assert.equal(cards[0].image, `svg/${ids[0]}.svg`);
  assert.equal(cards[1].no_image, 'a plain fact');

  assert.deepEqual((await runOp(fc, 'unmark_no_image', { ids: [ids[1], ids[3]] })).unmarked, [ids[1]]);
  fc.deleteCards([ids[2]]); // the verdict goes with the card
  assert.equal(fc.imageStats().no_image, 0);
});

test('candidates can be drawn from some subtrees only', async () => {
  const { fc, root, deck, ids, image } = setup();
  const cat = fc.createNode({ parentId: root, kind: 'category', title: 'Cat' }).id;
  const other = fc.createNode({ parentId: cat, kind: 'deck', title: 'Other', tags: ['o'],
    cards: [1, 2, 3].map((i) => ({ question: `O${i}?`, short_answer: `o${i}` })) }).id;
  const otherIds = fc.cardsOf(other).map((c) => c.id);
  image(ids[0]);
  image(otherIds[0]);
  fc.markNoImage([ids[1], otherIds[1]]);
  const r = await runOp(fc, 'image_candidates', { root_ids: [cat] });
  assert.deepEqual(r.cards.map((c) => c.id), [otherIds[2]]);
  assert.deepEqual(r.stats, { cards: 7, with_image: 2, no_image: 2, unreviewed: 3,
    scope: { root_ids: [cat], cards: 3, with_image: 1, no_image: 1, unreviewed: 1 } });
  assert.equal(fc.imageCandidates(50, { rootIds: [deck, other] }).cards.length, 3);
  assert.equal(fc.imageCandidates(50).stats.scope, undefined);
  assert.equal(code(() => fc.imageCandidates(5, { rootIds: [9999] })), 'NOT_FOUND');
});

test('deleting a card with an image reports the orphaned file; check warns about it', () => {
  const { fc, ids, image, generator } = setup();
  image(ids[0]);
  generator(ids[0]);
  fc.syncMedia();
  const imageWarnings = () => fc.check().warnings.filter((w) => /svg|generator/.test(w));
  assert.deepEqual(fc.check().problems, []);
  assert.deepEqual(imageWarnings(), []);
  assert.deepEqual(fc.deleteCards([ids[0]]).orphaned_images, [`svg/${ids[0]}.svg`]);
  assert.match(imageWarnings().join('\n'), /belongs to no card/);
});

test('check: invalid images, verdict conflicts, generators without images and images without generators', () => {
  const { fc, ids, image, generator, dir } = setup();
  image(ids[0], '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>');
  image(ids[1]);
  generator(ids[1]);
  fc.db.prepare('INSERT INTO card_no_image(card_id) VALUES (?)').run(ids[1]);
  generator(ids[2]);
  fs.writeFileSync(path.join(dir, 'svg-tools', 'node', 'generators', 'README.md'), 'not a generator');
  const { problems, warnings } = fc.check();
  assert.match(problems.join('\n'), new RegExp(`svg/${ids[0]}.svg: .*xmlns`));
  assert.match(problems.join('\n'), /no <script>/);
  assert.match(problems.join('\n'), new RegExp(`card ${ids[1]} has an image but is marked "no image"`));
  assert.match(warnings.join('\n'), new RegExp(`svg/${ids[0]}.svg has no generator`));
  assert.match(warnings.join('\n'), new RegExp(`generator for image ${ids[2]} has no image`));
});

test('svg rules: self-contained, scalable, with alternative text; animations are allowed', () => {
  assert.deepEqual(svgProblems(GOOD), []);
  assert.equal(imageTitle(GOOD), 'A circle');
  const animated = GOOD.replace('<circle', '<style>@keyframes s{to{opacity:0}} circle{animation:s 2s infinite}@media (prefers-reduced-motion: reduce){circle{animation:none}}</style><circle')
    .replace('r="50"/>', 'r="50"><animate attributeName="r" values="40;50;40" dur="2s" repeatCount="indefinite"/></circle>');
  assert.deepEqual(svgProblems(animated), []);
  const bad = (from, to) => svgProblems(GOOD.replace(from, to));
  assert.match(bad('<title>A circle</title>', '').join(), /title/);
  assert.match(bad(' viewBox="0 0 320 200"', '').join(), /viewBox/);
  assert.match(bad('viewBox="0 0 320 200"', 'viewBox="0 0 320 600"').join(), /too tall/);
  assert.match(bad('width="320"', 'width="100%"').join(), /number of px/);
  assert.match(bad('<circle', '<image href="https://example.com/a.png"/><circle').join(), /external/);
  assert.match(bad('<circle', '<foreignObject/><circle').join(), /foreignObject/);
  assert.match(bad('<circle', '<circle onclick="x()"').join(), /event handler/);
  assert.match(bad('<circle', '<style>@import "x.css";</style><circle').join(), /@import/);
  assert.deepEqual(bad('<circle', '<defs><linearGradient id="g"/></defs><circle fill="url(#g)"'), []);
  assert.match(svgProblems('<html></html>').join(), /does not start with an <svg>/);
});

test('export: images go in the deck JSON (shown under the explanation), copied with a cache-busting version', () => {
  const { fc, ids, image } = setup();
  image(ids[0]);
  image(ids[3]); // a card without explanation still shows its image
  assert.equal(code(() => exportSite(fc, path.join(tmp('fc-img-site-'), 'site'))), 'MEDIA_NOT_SYNCED');
  assert.deepEqual(fc.syncMedia(), { cards: [{ id: ids[0], version: 2 }, { id: ids[3], version: 2 }] });
  const site = path.join(tmp('fc-img-site-'), 'site');
  const r = exportSite(fc, site);
  assert.equal(r.images, 2);
  assert.equal(fs.readFileSync(path.join(site, 'svg', `${ids[0]}.svg`), 'utf8'), GOOD);
  const page = fs.readdirSync(site).find((f) => f.endsWith('-deck.html'));
  const deck = JSON.parse(fs.readFileSync(path.join(site, 'data', 'decks', `${parseInt(page, 10)}.json`), 'utf8'));
  const byId = new Map(deck.cards.map((c) => [c.id, c]));
  assert.match(byId.get(ids[0]).image.src, new RegExp(`^svg/${ids[0]}.svg\\?v=[a-z0-9]+$`));
  assert.equal(byId.get(ids[0]).image.alt, 'A circle');
  assert.equal(byId.get(ids[0]).explanation, '<p>E1</p>\n');
  assert.equal(byId.get(ids[3]).explanation, ''); // no explanation, but its image is still shown
  assert.match(byId.get(ids[3]).image.src, new RegExp(`^svg/${ids[3]}.svg`));
  assert.equal(deck.cards.filter((c) => c.image).length, 2);
});

test('image slots: keys, file names, ratio limits by slot', () => {
  assert.equal(imageKey(12), '12');
  assert.equal(imageKey(12, 'question'), '12-q');
  assert.equal(imageKey(12, 'answer'), '12-a');
  assert.deepEqual(parseImageKey('12-a'), { id: 12, slot: 'answer' });
  assert.deepEqual(parseImageKey('12'), { id: 12, slot: 'explanation' });
  assert.equal(parseImageKey('12-x'), null);
  const { dir, ids, image } = setup();
  image(`${ids[0]}-q`);
  image(`${ids[0]}-a`);
  image(ids[1]);
  fs.writeFileSync(path.join(dir, 'svg', `${ids[2]}-z.svg`), GOOD); // not an image name
  assert.deepEqual([...imageKeys(path.join(dir, 'svg'))].sort(), [`${ids[0]}-a`, `${ids[0]}-q`, `${ids[1]}`].sort());
  assert.deepEqual([...imageIds(path.join(dir, 'svg'))], [ids[1]]);
  assert.deepEqual([...imageIds(path.join(dir, 'svg'), 'answer')], [ids[0]]);
  fs.mkdirSync(path.join(dir, 'svg-tools', 'lilypond', 'generators'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'svg-tools', 'lilypond', 'generators', `${ids[0]}-a.ly`), '');
  assert.ok(generatorFiles(path.join(dir, 'svg-tools')).has(`${ids[0]}-a`));
  const tall = GOOD.replace('viewBox="0 0 320 200"', 'viewBox="0 0 320 400"');
  assert.deepEqual(svgProblems(tall), []); // 1.25 is fine for an explanation
  assert.match(svgProblems(tall, 'answer').join(), /too tall.*max 1 for a answer image|too tall/);
  assert.deepEqual(svgProblems(GOOD.replace('viewBox="0 0 320 200"', 'viewBox="0 0 320 56"'), 'answer'), []); // 0.175
});

test('question and answer images: get_node, check, orphans, export', () => {
  const { fc, deck, ids, image, generator, dir } = setup();
  image(`${ids[0]}-q`);
  image(`${ids[0]}-a`);
  generator(`${ids[0]}-q`);
  generator(`${ids[0]}-a`);
  fc.markNoImage([ids[0]], 'the answer image is enough'); // the verdict is about the explanation only
  const card = fc.getNode(deck).cards[0];
  assert.equal(card.question_image, `svg/${ids[0]}-q.svg`);
  assert.equal(card.answer_image, `svg/${ids[0]}-a.svg`);
  assert.equal(card.image, undefined);
  assert.match(fc.check().problems.join('\n'), /run sync_media/);
  assert.deepEqual(fc.syncMedia().cards, [{ id: ids[0], version: 2 }]); // two images, counted once
  assert.deepEqual(fc.check().problems, []);
  assert.deepEqual(fc.check().warnings.filter((w) => /svg|generator/.test(w)), []);
  image(`${ids[1]}-a`, GOOD.replace('viewBox="0 0 320 200"', 'viewBox="0 0 320 400"'));
  assert.match(fc.check().problems.join('\n'), new RegExp(`svg/${ids[1]}-a.svg: .*too tall`));
  fs.rmSync(path.join(dir, 'svg', `${ids[1]}-a.svg`));

  const site = path.join(tmp('fc-img-site-'), 'site');
  assert.equal(exportSite(fc, site).images, 2);
  const page = fs.readdirSync(site).find((f) => f.endsWith('-deck.html'));
  const json = JSON.parse(fs.readFileSync(path.join(site, 'data', 'decks', `${parseInt(page, 10)}.json`), 'utf8'));
  const c = json.cards.find((x) => x.id === ids[0]);
  assert.match(c.question_image.src, new RegExp(`^svg/${ids[0]}-q.svg\\?v=`));
  assert.match(c.answer_image.src, new RegExp(`^svg/${ids[0]}-a.svg\\?v=`));
  assert.equal(c.answer_image.alt, 'A circle');
  assert.equal(c.image, null);
  assert.ok(fs.existsSync(path.join(site, 'svg', `${ids[0]}-a.svg`)));

  assert.deepEqual(fc.deleteCards([ids[0]]).orphaned_images.sort(), [`svg/${ids[0]}-a.svg`, `svg/${ids[0]}-q.svg`]);
});

test('lilypond: the cropped SVG becomes a card image on the 320-unit canvas', () => {
  assert.equal(lilyTitle('\\version "2.24.0"\n% title: Polka rhythm\n'), 'Polka rhythm');
  assert.equal(lilyTitle('{ c d e }'), '');
  const lily = '<svg xmlns="http://www.w3.org/2000/svg" version="1.2" width="30mm" height="10mm" viewBox="-1 0 52 13">'
    + '<a xlink:href="textedit:///x.ly:1:2"><path fill="currentColor" d="M0 0h1"/></a><line stroke="currentColor"/></svg>';
  const svg = toCardSvg(lily, 'Polka <rhythm>');
  assert.deepEqual(svgProblems(svg, 'answer'), []);
  assert.equal(imageTitle(svg), 'Polka <rhythm>');
  assert.match(svg, /viewBox="0 0 320 92"/); // 13 * 304 / 52 = 76, plus 2 * 8 of margin
  assert.doesNotMatch(svg, /currentColor|textedit|<a\b/);
});

test('lilypond: a coloured notehead keeps its colour, and only the notehead', () => {
  const lily = '<svg viewBox="0 0 52 13"><g color="rgb(11.7600%, 53.3300%, 89.8000%)"><g transform="scale(1)">'
    + '<path d="M0 0h1" fill="currentColor"/></g></g><path d="M1 0h1" fill="currentColor"/></svg>';
  const svg = toCardSvg(lily, 'Blue');
  assert.match(svg, /<path d="M0 0h1" fill="#1e88e5"\/>/);
  assert.match(svg, /<path d="M1 0h1" fill="#162142"\/>/);
});
