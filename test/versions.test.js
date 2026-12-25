// The version of a card (cards.version): what raises it and what does not, the media, old databases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { editClose, editDump, editStart } from '../server/edit-session.js';
import { exportSite } from '../server/export.js';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><title>T</title></svg>\n';

function setup(file = ':memory:') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-version-'));
  const dirs = { imageDir: path.join(dir, 'svg'), sceneDir: path.join(dir, 'scenes'), editDir: path.join(dir, 'edit'), toolsDir: null };
  for (const d of Object.values(dirs)) if (d) fs.mkdirSync(d);
  const db = file === ':memory:' ? file : path.join(dir, file);
  const fc = new FlashcardsTree(db, dirs);
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = (title) => fc.createNode({ parentId: root, kind: 'deck', title, tags: ['t'],
    cards: [1, 2].map((i) => ({ question: `${title}${i}?`, short_answer: 'A', explanation: 'E' })) }).id;
  const [a, b] = [deck('a'), deck('b')];
  const [card, other] = fc.cardsOf(a).map((c) => c.id);
  const version = (id = card) => fc.db.prepare('SELECT version FROM cards WHERE id = ?').pluck().get(id);
  return { dir, db, dirs, fc, a, b, card, other, version };
}

test('text: raised once per call, when it differs; not by moves, order or question_text', () => {
  const { fc, a, b, card, other, version } = setup();
  assert.equal(version(), 1);
  assert.equal(fc.updateCard(card, { question: 'New?', short_answer: 'B', explanation: '' }).card.version, 2);
  fc.updateCard(card, { question: 'New?', short_answer: 'B' });
  fc.updateCard(card, { question_text: 'words' });
  fc.orderCards(a, [other, card]);
  fc.moveCards([card], b);
  assert.equal(version(), 2);
  assert.equal(version(other), 1);
  assert.equal(fc.getNode(b).cards.at(-1).version, 2);
});

test('editing session: only the cards whose text changed', () => {
  const { fc, a, card, other, version } = setup();
  editStart(fc);
  const { file } = editDump(fc, [a])[0];
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('a1?', 'a one?'));
  editClose(fc);
  assert.deepEqual([version(card), version(other)], [2, 1]);
});

test('citations: added, changed, removed; not the source itself, the verdict or the marks', () => {
  const { fc, card, other, version } = setup();
  fc.markToCheck([card], 'x');
  const sourceId = fc.addSource({ title: 'S', url: 'https://example.org/s' }).id;
  const cite = (over) => fc.cite({ cardId: card, sourceId, stance: 'supports', justification: 'j', ...over });
  cite();
  assert.equal(version(), 2);
  cite();
  assert.equal(version(), 2);
  cite({ justification: 'other' });
  cite({ justification: 'other', stance: 'nuances' });
  cite({ justification: 'other', stance: 'nuances', locator: 'p. 3' });
  assert.equal(version(), 5);
  fc.updateSource(sourceId, { title: 'S2', access: 'full_text' });
  fc.recordFactCheck({ cardId: card, verdict: 'confirmed', summary: 's', reason: 'r' });
  fc.resetFactCheck([card], { reason: 'r' });
  assert.equal(version(), 5);
  fc.uncite(card, sourceId);
  assert.equal(version(), 6);
  assert.equal(version(other), 1);
  cite();
  fc.deleteCards([card], { reason: 'r' }); // its citations go with it
});

test('media: added, changed, removed, counted once by syncMedia', () => {
  const { fc, dirs, card, other, version } = setup();
  const image = path.join(dirs.imageDir, `${card}-q.svg`);
  const scene = path.join(dirs.sceneDir, `${other}.js`);
  fs.writeFileSync(image, SVG);
  fs.writeFileSync(scene, 'one');
  assert.deepEqual(fc.mediaChanges(), [card, other]);
  assert.deepEqual(fc.syncMedia().cards, [{ id: card, version: 2 }, { id: other, version: 2 }]);
  assert.deepEqual(fc.syncMedia().cards, []);
  fs.writeFileSync(image, SVG.replace('>T<', '>U<'));
  assert.deepEqual(fc.syncMedia().cards, [{ id: card, version: 3 }]);
  fs.rmSync(image);
  fs.rmSync(scene);
  fc.syncMedia();
  assert.deepEqual([version(card), version(other)], [4, 3]);
  assert.deepEqual(fc.syncMedia().cards, []);
});

test('migration: every card at version 1, the present media counted, and opening again writes nothing', () => {
  const { fc, db, dirs, card, version } = setup('old.db');
  fc.updateCard(card, { short_answer: 'B' });
  for (const t of ['text', 'cite', 'uncite', 'recite', 'fact', 'unfact', 'assess', 'quote', 'unquote']) fc.db.exec(`DROP TRIGGER cards_version_${t}`);
  fc.db.exec('DROP TABLE card_media; ALTER TABLE cards DROP COLUMN version');
  fc.close();
  fs.writeFileSync(path.join(dirs.imageDir, `${card}.svg`), SVG);
  const again = new FlashcardsTree(db, dirs);
  assert.deepEqual(again.db.prepare('SELECT DISTINCT version FROM cards').pluck().all(), [1]);
  assert.deepEqual(again.mediaChanges(), []);
  again.close();
  const before = fs.readFileSync(db);
  const third = new FlashcardsTree(db, dirs);
  assert.ok(before.equals(fs.readFileSync(db)));
  assert.equal(third.updateCard(card, { short_answer: 'C' }).card.version, 2);
  third.close();
});

test('export: the version is in the deck file', () => {
  const { fc, dir, a, card } = setup();
  fc.updateCard(card, { short_answer: 'B' });
  exportSite(fc, path.join(dir, 'site'));
  const { cards } = JSON.parse(fs.readFileSync(path.join(dir, 'site', 'data', 'decks', `${a}.json`), 'utf8'));
  assert.deepEqual(cards.map((c) => c.version), [2, 1]);
});
