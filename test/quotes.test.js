// The quotes of citations (server/quotes.js): checked in the text of the source, limits, version, display.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { runOp } from '../server/ops.js';
import { passages } from '../server/quotes.js';

const acode = async (p) => { try { await p; } catch (e) { return e.code || e.message; } return 'no error'; };
const TEXT = `Methods\nWe gave 1,000 µg a day.\nResults\nAbout “1–2%” of the dose was ab-\nsorbed by passive   diffusion, in\nall the groups we studied.\n${'More words here. '.repeat(400)}\nThe end.`;

function setup() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-quotes-'));
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null, fulltextDir: path.join(tmp, 'fulltexts') });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'], cards: [{ question: 'Q?', short_answer: 'A', explanation: 'E' }] }).id;
  const card = fc.cardsOf(deck)[0].id;
  const cite = (n) => {
    const source = fc.addSource({ title: `S${n}`, url: `https://example.org/${n}` }).id;
    fc.cite({ cardId: card, sourceId: source, stance: 'supports', justification: 'j' });
    return source;
  };
  const save = (name, text) => { const f = path.join(tmp, name); fs.writeFileSync(f, text); return f; };
  const version = () => fc.getNode(deck).cards[0].version;
  const quote = (source, quotes, over = {}) => runOp(fc, 'quote', { card_id: card, source_id: source, quotes, ...over });
  return { tmp, fc, deck, card, cite, save, version, quote };
}
const countPassages = (...a) => passages(...a).length;
const q = (start, end, over = {}) => ({ start, ...(end ? { end } : {}), origin: 'full_text', ...over });

test('passages: word for word, whatever the typography; the end comes after the start', () => {
  assert.equal(countPassages(TEXT, 'About "1-2%" of the dose was absorbed by passive diffusion'), 1);
  assert.equal(countPassages(TEXT, '1,000 μg a day', 'all the groups'), 1); // the other mu
  assert.equal(countPassages(TEXT, 'all the groups', '1,000 μg'), 0);
  assert.equal(countPassages(TEXT, 'About "1-3%"'), 0);
  assert.equal(countPassages(TEXT, 'We gave', 'The end.'), 0); // too far
  assert.equal(passages(TEXT, 'More words here.').length, 400);
  assert.deepEqual(passages('One  two\nthree, four.', 'One two', 'four.'), ['One two three, four.'.length]);
  assert.equal(countPassages('a change of −5 points', 'change of 5 points'), 0);
  assert.equal(countPassages('low-\ndose aspirin', 'low-dose aspirin'), 1);
});

test('quotes: found in the collected full text or in the file given; replaced, removed; one version per call', async () => {
  const { fc, card, cite, save, version, quote } = setup();
  const s = cite(1);
  assert.equal(await acode(quote(s, [q('We gave')])), 'QUOTE_NO_TEXT');
  const abstract = save('abstract.txt', 'https://example.org/1\n\nShort abstract: it works.');
  await quote(s, [q('Short abstract', null, { origin: 'abstract' })], { file: abstract });
  await runOp(fc, 'add_fulltext', { file: save('full.txt', TEXT), source_id: s });
  const v = version();
  assert.equal(await acode(quote(s, [q('Short abstract')])), 'QUOTE_NOT_FOUND');
  const two = [q('We gave', 'a day.', { locator: 'Methods' }), q('More  words\nhere')];
  assert.deepEqual((await quote(s, two)).ambiguous, [{ start: 'More words here', passages: 400 }]);
  assert.equal(version(), v + 1);
  await quote(s, two);
  assert.equal(version(), v + 1);
  const stored = [{ start: 'We gave', end: 'a day.', length: 23, origin: 'full_text', locator: 'Methods' }, { start: 'More words here', end: '', length: 15, origin: 'full_text', locator: '' }];
  assert.deepEqual(fc._citations([card]).get(card)[0].quotes, stored);
  assert.deepEqual(fc.getSource(s).cards[0].quotes, stored);
  fc.cite({ cardId: card, sourceId: s, stance: 'nuances', justification: 'other' }); // the quotes stay
  assert.equal(fc._citations([card]).get(card)[0].quotes.length, 2);
  await quote(s, []);
  assert.equal(fc._citations([card]).get(card)[0].quotes, undefined);
});

test('quotes: 255 characters, start and end together; 3 per card, all sources together; gone with the citation', async () => {
  const { fc, card, cite, save, quote } = setup();
  const [a, b] = [cite(1), cite(2)];
  const file = save('t.txt', TEXT);
  assert.equal(await acode(quote(a, [q('x'.repeat(200), 'y'.repeat(56))], { file })), 'QUOTE_TOO_LARGE');
  await quote(a, [q('We gave'), q('Results')], { file });
  assert.equal(await acode(quote(b, [q('We gave'), q('Results')], { file })), 'TOO_MANY_QUOTES');
  await quote(b, [q('We gave')], { file });
  assert.throws(() => fc.db.prepare("INSERT INTO card_quotes(card_id, source_id, start_text, length, origin) VALUES (?, ?, 'x', 1, 'abstract')").run(card, a), /TOO_MANY_QUOTES/);
  assert.equal(await acode(quote(99, [q('We gave')], { file })), 'NOT_FOUND');
  fc.uncite(card, a);
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_quotes').pluck().get(), 1);
  fc.deleteCards([card], { reason: 'r' });
  assert.equal(fc.db.prepare('SELECT count(*) FROM card_quotes').pluck().get(), 0);
});

test('site: the quotes are in the deck JSON and on references.html, escaped', async () => {
  const { tmp, fc, deck, cite, save, quote } = setup();
  const s = cite(1);
  await quote(s, [q('a < b', 'the end', { locator: 'p. 3' })], { file: save('t.txt', 'so a < b and then the end') });
  const dir = path.join(tmp, 'site');
  exportSite(fc, dir);
  const [ref] = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'decks', `${deck}.json`), 'utf8')).cards[0].references;
  assert.deepEqual(ref.quotes, [{ start: 'a < b', end: 'the end', length: 22, origin: 'full_text', locator: 'p. 3' }]);
  assert.match(fs.readFileSync(path.join(dir, 'references.html'), 'utf8'),
    /<q>a &lt; b <span class="cut">\[…\]<\/span> the end<\/q> <cite>Full text, p\. 3, 22 characters<\/cite>/);
});
