// What a page read turned out to be, and whether its tab can be closed (browser/daemon.mjs).
// A tab is closed only on a certain outcome; in doubt it stays open, so that the user can still
// find a full text in it (a button the text does not show, an embedded reader, a login).

/** Shorter than this, a page holds nothing usable, not even an abstract. */
export const EMPTY = 250;
/** A PDF with less text is a scan, a cover page or a preview. */
export const PDF_FULL = 8000;
/** The text of an article before its references; abstract pages stay well below. */
export const HTML_FULL = 15000;

/** PubMed Central: reviews have no standard sections, but a long page there is the article. */
const PMC = /^https?:\/\/(pmc\.ncbi\.nlm\.nih\.gov\/articles|www\.ncbi\.nlm\.nih\.gov\/pmc\/articles)\//;
/** PubMed has abstracts and search lists only, however long. */
const NEVER_FULL = /^https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\//;

/** Offers to buy the article: the page is long because of something else (readers' comments,
 *  references). "Access this article" alone is not one: open articles of Springer have it. */
const PAYWALL = /get full (text )?access|purchase (access|options)|log in, subscribe or purchase|unlock the full|buy this article|do not currently have access/i;

const SECTIONS = [
  /^(materials?|patients|subjects|participants|methods?|study design)\b.{0,40}$|^.{0,30}\bmethods?$/i,
  /^results?\b.{0,30}$|^findings$/i,
  /^(discussion|conclusions?|concluding remarks|comment)\b.{0,30}$/i,
];
const REFERENCES = /^(\d+\.?\s*)?(references|bibliography|literature cited|works cited)( \(\d+\))?$/i;

/** The text without its list of references: an abstract page with 100 references is long too. */
export function withoutReferences(text) {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) if (REFERENCES.test(lines[i].trim())) return lines.slice(0, i).join('\n');
  return text;
}

function hasArticleSections(text) {
  const found = new Set();
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/^\d+(\.\d+)*\.?\s*/, '');
    if (!line || line.length > 60) continue;
    SECTIONS.forEach((re, i) => { if (re.test(line)) found.add(i); });
  }
  return found.size >= 2;
}

/** {outcome, close, reason} of a read. `embedded`: the page shows a reader or a frame whose text
 *  was not read. Outcomes: full_text, partial, empty, http_error, unreachable, blocked. */
export function judge({ url = '', text = '', pdf = false, blocked = false, failed = false, status = 0, embedded = false }) {
  const length = text.trim().length;
  const keep = (outcome, reason) => ({ outcome, close: false, reason });
  const close = (outcome, reason) => ({ outcome, close: true, reason });
  if (blocked) return keep('blocked', 'robot check: the user can pass it');
  if (failed) return close('unreachable', 'the page could not be reached');
  if (status >= 400 && length < 3000) return close('http_error', `HTTP error ${status}`);
  if (pdf) {
    return length >= PDF_FULL ? close('full_text', 'the PDF was read in full')
      : keep('partial', 'little text in the PDF: a scan, a preview or a short document');
  }
  if (!PMC.test(url) && PAYWALL.test(text)) return keep('partial', 'the page offers to buy the full text');
  const body = withoutReferences(text);
  if (body.length >= HTML_FULL && !NEVER_FULL.test(url) && (PMC.test(url) || hasArticleSections(body))) return close('full_text', 'the page holds the full text');
  if (embedded) return keep('partial', 'the page has an embedded reader or frame, which was not read');
  if (length < EMPTY) return close('empty', 'no usable content');
  return keep('partial', 'not certain to be the full text');
}
