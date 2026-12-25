// The quotes of a citation (references.md, "Quotes"): where to look in the source, in its own words.
// A quote is the start of a passage and, optionally, its end: a few words of each, short because the
// texts are copyrighted. It is stored only when its text is found, word for word, in the text it comes
// from: the collected full text of the source, or a saved file (an abstract). The length of the whole
// passage is measured there, so that a reader knows how much text to look for.
import fs from 'node:fs';
import { FcError } from './db.js';
import { fulltextFile, readText } from './fulltexts.js';
import { MAX_CARD_QUOTES, MAX_LOCATOR, MAX_QUOTE, QUOTE_ORIGINS } from './limits.js';

const PASSAGE = 5000; // the end of a passage is looked for within this many characters after its start

/** One spelling for the characters that only typography tells apart, with single spaces. */
const plain = (s) => s.normalize('NFKC')
  .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '') // soft hyphens, invisible characters
  .replace(/[\u2018\u2019\u201a\u201b\u2032]/g, "'").replace(/[\u201c-\u201f\u2033\u00ab\u00bb]/g, '"')
  .replace(/[\u2010-\u2015\u2212]/g, '-')
  .replace(/\s+/g, ' ').trim();

/** What is compared: without spaces, since PDFs lose or add some. */
const flat = (s) => plain(s).replace(/ /g, '');

/** The text as it is, and with the words cut at the end of a line joined again. */
const readings = (text) => [plain(text), plain(text.replace(/(\p{L})[-\u2010\u00ad][ \t]*\r?\n\s*(?=\p{L})/gu, '$1'))];

/**
 * The passages of the text that begin with `start` and, when it is given, finish with `end` (the first one
 * after the start): their lengths in characters, a line break or several spaces counting for one.
 */
export function passages(text, start, end = '') {
  const [s, e] = [flat(start), flat(end)];
  if (!s) return [];
  const found = readings(text).map((t) => {
    const at = []; // position in t of each character that is compared
    for (let i = 0; i < t.length; i++) if (t[i] !== ' ') at.push(i);
    const f = t.replace(/ /g, '');
    const lengths = [];
    for (let i = f.indexOf(s); i >= 0; i = f.indexOf(s, i + 1)) {
      let last = i + s.length - 1;
      if (e) {
        const k = f.slice(i + s.length, i + s.length + PASSAGE).indexOf(e);
        if (k < 0) continue;
        last = i + s.length + k + e.length - 1;
      }
      lengths.push(at[last] - at[i] + 1);
    }
    return lengths;
  });
  return found[1].length > found[0].length ? found[1] : found[0];
}

/** The text to look in: the file given, or the collected full text of the source. */
function textOf(fc, sourceId, file) {
  if (file) return { text: readText(file).text, name: file };
  const id = fc.db.prepare('SELECT id FROM fulltexts WHERE source_id = ?').pluck().get(sourceId);
  const stored = id && fulltextFile(fc, id);
  if (!stored || !fs.existsSync(stored)) {
    throw new FcError('QUOTE_NO_TEXT', `source ${sourceId} has no collected full text on this machine: give the file its text was saved in (work/pages/...)`);
  }
  return { text: readText(stored).text, name: `full text ${id}` };
}

/** Set the quotes of a citation: they replace those it had ([] removes them). */
export function setQuotes(fc, { cardId, sourceId, quotes, file }) {
  const clean = quotes.map((q) => {
    const [start, end, locator] = [q.start, q.end, q.locator].map((s) => String(s ?? '').replace(/\s+/g, ' ').trim());
    if (!start) throw new FcError('INVALID_QUOTE', 'a quote needs the start of the passage');
    if (!QUOTE_ORIGINS.includes(q.origin)) throw new FcError('INVALID_QUOTE', `origin must be one of ${QUOTE_ORIGINS.join(', ')}`);
    if (start.length + end.length > MAX_QUOTE) {
      throw new FcError('QUOTE_TOO_LARGE', `the start and the end are ${start.length + end.length} characters together, the maximum is ${MAX_QUOTE}`);
    }
    if (locator.length > MAX_LOCATOR) throw new FcError('QUOTE_TOO_LARGE', `the locator is ${locator.length} characters, the maximum is ${MAX_LOCATOR}`);
    return { start, end, length: 0, origin: q.origin, locator };
  });
  return fc.tx(() => {
    const card = fc._card(cardId);
    fc._source(sourceId);
    if (!fc.db.prepare('SELECT 1 FROM card_sources WHERE card_id = ? AND source_id = ?').get(cardId, sourceId)) {
      throw new FcError('NOT_FOUND', `card ${cardId} does not cite source ${sourceId}: cite it first`);
    }
    const others = fc.db.prepare('SELECT count(*) FROM card_quotes WHERE card_id = ? AND source_id <> ?').pluck().get(cardId, sourceId);
    if (others + clean.length > MAX_CARD_QUOTES) {
      throw new FcError('TOO_MANY_QUOTES', `a card has at most ${MAX_CARD_QUOTES} quotes, all its sources together: ${others} are on its other sources`);
    }
    const ambiguous = [];
    if (clean.length) {
      const { text, name } = textOf(fc, sourceId, file);
      for (const q of clean) {
        const found = passages(text, q.start, q.end);
        if (!found.length) {
          throw new FcError('QUOTE_NOT_FOUND', `not word for word in ${name}: "${q.start}"${q.end ? ` […] "${q.end}"` : ''}` +
            (q.end && passages(text, q.start).length ? ' (the start is there, but not the end after it)' : ''));
        }
        q.length = found[0];
        if (found.length > 1) ambiguous.push({ start: q.start, passages: found.length });
      }
    }
    const before = fc._citations([cardId]).get(cardId).find((c) => c.source_id === sourceId).quotes ?? [];
    if (JSON.stringify(before) !== JSON.stringify(clean)) {
      fc.db.prepare('DELETE FROM card_quotes WHERE card_id = ? AND source_id = ?').run(cardId, sourceId);
      const add = fc.db.prepare('INSERT INTO card_quotes(card_id, source_id, start_text, end_text, length, origin, locator) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const q of clean) add.run(cardId, sourceId, q.start, q.end, q.length, q.origin, q.locator);
      // the triggers raise the version for each row: one call counts once
      fc.db.prepare('UPDATE cards SET version = ? WHERE id = ?').run(card.version + 1, cardId);
    }
    return { card_id: cardId, source_id: sourceId, quotes: clean, ...(ambiguous.length ? { ambiguous } : {}) };
  });
}
