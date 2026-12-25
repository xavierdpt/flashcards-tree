// The collected full texts, analysed one by one (references.md, "Analysing the collected full
// texts"). The database holds one row per text: where it comes from, the source it is the text of,
// and whether it was analysed. The texts themselves are copyrighted and stay out of git: adding one
// copies it to <fulltextDir>/<id>.txt (work/fulltexts/, git-ignored).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EMPTY, HTML_FULL, judge, PDF_FULL, withoutReferences } from '../browser/outcome.mjs';
import { FcError, normalizeDoi, ROOT_DIR } from './db.js';
import { MAX_FULLTEXT_NOTE, MAX_SOURCE_TITLE } from './limits.js';

export const FULLTEXT_OUTCOMES = ['analyzed', 'dismissed'];
export const FULLTEXT_STATUSES = ['to_analyze', ...FULLTEXT_OUTCOMES];

const HEAD = 6000; // where an article gives its title and DOI
const hashOf = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
const pmcOf = (s) => /PMC\d+/i.exec(s ?? '')?.[0].toUpperCase() ?? null;
const urlKey = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
/** Letters and digits only: titles broken over lines or spaced by a PDF still match. */
const squash = (s) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const PUBMED = /^https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\//i; // abstracts and search lists only

const dirOf = (fc) => {
  if (!fc.fulltextDir) throw new FcError('FULLTEXT_NO_DIR', 'no full-text folder (in-memory database?)');
  return fc.fulltextDir;
};
/** The file of a full text, or null without a full-text folder. */
export const fulltextFile = (fc, id) => (fc.fulltextDir ? fileOf(fc, id) : null);
const fileOf = (fc, id) => path.join(dirOf(fc), `${id}.txt`);
const shown = (file) => { const r = path.relative(ROOT_DIR, file); return r.startsWith('..') ? file : r; };

function row(fc, id) {
  const r = fc.db.prepare('SELECT * FROM fulltexts WHERE id = ?').get(id);
  if (!r) throw new FcError('NOT_FOUND', `full text ${id} does not exist`);
  return r;
}

/** What the tools show of a full text: its file, its status and its source. */
function out(fc, r) {
  const { hash, outcome, ...rest } = r;
  const file = fc.fulltextDir ? fileOf(fc, r.id) : null;
  const source = r.source_id && fc.db.prepare(`SELECT id, title, venue, year, authors, doi, url, kind, access, note,
    (SELECT count(*) FROM card_sources WHERE source_id = s.id) AS citations FROM sources s WHERE id = ?`).get(r.source_id);
  return {
    ...rest, status: outcome ?? 'to_analyze', file: file && shown(file),
    ...(file && !fs.existsSync(file) ? { missing: true } : {}), ...(source ? { source } : {}),
  };
}

export function fulltextStats(fc) {
  const n = (where) => fc.db.prepare(`SELECT count(*) FROM fulltexts WHERE ${where}`).pluck().get();
  return { fulltexts: n('1'), analyzed: n("outcome = 'analyzed'"), dismissed: n("outcome = 'dismissed'"), to_analyze: n('outcome IS NULL') };
}

/** `count` random full texts not analysed yet. */
export function fulltextCandidates(fc, count = 1) {
  const rows = fc.db.prepare('SELECT * FROM fulltexts WHERE outcome IS NULL ORDER BY random() LIMIT ?').all(count);
  return { stats: fulltextStats(fc), fulltexts: rows.map((r) => out(fc, r)) };
}

export function findFulltexts(fc, { query = '', status = null, limit = 50 } = {}) {
  const q = `%${query.trim().toLowerCase()}%`;
  const rows = fc.db.prepare(`
    SELECT f.* FROM fulltexts f LEFT JOIN sources s ON s.id = f.source_id
    WHERE (lower(f.title) LIKE @q OR lower(coalesce(f.url, '')) LIKE @q OR lower(f.note) LIKE @q
      OR lower(coalesce(s.title, '')) LIKE @q OR lower(coalesce(s.authors, '')) LIKE @q OR lower(coalesce(s.doi, '')) LIKE @q)
      AND (@status IS NULL OR coalesce(f.outcome, 'to_analyze') = @status)
    ORDER BY f.id LIMIT @limit`).all({ q, status, limit });
  return { stats: fulltextStats(fc), fulltexts: rows.map((r) => out(fc, r)) };
}

/** A saved text: the pages of read_page start with their url and an empty line. */
export function readText(file) {
  const abs = path.resolve(ROOT_DIR, file);
  let raw;
  try { raw = fs.readFileSync(abs); } catch { throw new FcError('INVALID_FULLTEXT', `cannot read ${file} (the tools only see the project folder)`); }
  if (raw.includes(0) || raw.subarray(0, 5).toString() === '%PDF-') {
    throw new FcError('INVALID_FULLTEXT', `${file} is not text: convert it first (pdftotext -layout)`);
  }
  const s = raw.toString('utf8');
  const m = /^(https?:\/\/\S+)[ \t]*\r?\n/.exec(s);
  return { abs, url: m?.[1] ?? null, text: (m ? s.slice(m[0].length) : s).trim() };
}

/** Finds the stored source a text belongs to: {source, by}, by address, then title, then DOI. */
function sourceMatcher(fc) {
  const sources = fc.db.prepare('SELECT id, url, doi, title, access FROM sources').all();
  const byUrl = new Map(), byPmc = new Map(), byDoi = new Map();
  for (const s of sources) {
    byUrl.set(urlKey(s.url), s);
    if (pmcOf(s.url)) byPmc.set(pmcOf(s.url), s);
    if (s.doi) byDoi.set(s.doi, s);
  }
  const titles = sources.map((s) => [squash(s.title).slice(0, 60), s]).filter(([t]) => t.length >= 25);
  return ({ url, text, name = '' }) => {
    const doiIn = (s) => { try { return normalizeDoi(decodeURIComponent(/10\.\d{4,9}\/[^\s?#]+/.exec(s)?.[0] ?? '')); } catch { return null; } };
    const address = (url && (byUrl.get(urlKey(url)) ?? byDoi.get(doiIn(url)))) || byPmc.get(pmcOf(url) ?? pmcOf(name));
    if (address) return { source: address, by: 'address' };
    const own = withoutReferences(text).slice(0, HEAD); // the articles it cites are not itself
    const head = squash(own);
    // an article can name others (comments, related articles): the title that comes first is its own
    const [first] = titles.map(([t, s]) => [head.indexOf(t), s]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
    if (first) return { source: first[1], by: 'title' };
    for (const m of own.matchAll(/10\.\d{4,9}\/[^\s"<>;,]+/g)) {
      const s = byDoi.get(m[0].toLowerCase().replace(/[.)\]]+$/, ''));
      if (s) return { source: s, by: 'doi' };
    }
    return { source: null, by: null };
  };
}

/** The full text already stored that is this one: same source, address or content. */
function sameFulltext(fc, { url, hash, sourceId }) {
  const found = fc.db.prepare('SELECT * FROM fulltexts WHERE hash = ? OR (source_id IS NOT NULL AND source_id = ?) OR url = ?')
    .get(hash, sourceId ?? null, url ?? null);
  if (found || !url) return found ?? null;
  const pmc = pmcOf(url);
  return fc.db.prepare('SELECT * FROM fulltexts WHERE url IS NOT NULL').all()
    .find((r) => urlKey(r.url) === urlKey(url) || (pmc && pmcOf(r.url) === pmc)) ?? null;
}

/** The titles of the pages, from the log that read_page keeps next to them: file name -> title. */
function loggedTitles(folder) {
  const titles = new Map();
  let lines = [];
  try { lines = fs.readFileSync(path.join(folder, 'log.jsonl'), 'utf8').split('\n'); } catch { /* no log */ }
  for (const l of lines) {
    let e;
    try { e = JSON.parse(l); } catch { continue; }
    const t = e.title?.replace(/\s+/g, ' ').replace(/ [-|] (PMC|PubMed|NCBI Bookshelf)$/, '').trim();
    if (e.file && t && t !== '(PDF)') titles.set(path.basename(e.file), t.slice(0, MAX_SOURCE_TITLE));
  }
  return titles;
}

/** A first title for a text without a source; recording the analysis can correct it. */
const NOT_TITLE = /https?:|doi|official website|author manuscript|peer review|permission|\b(19|20)\d\d [A-Z][a-z]{2}\b.*;/i;
function guessTitle(text, name) {
  const line = text.slice(0, HEAD).split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).find((l) => l.length >= 30 && !NOT_TITLE.test(l));
  return (line ?? name).slice(0, MAX_SOURCE_TITLE);
}

function checkTitle(title) {
  const t = title.trim();
  if (!t) throw new FcError('INVALID_FULLTEXT', 'the title is empty');
  if (t.length > MAX_SOURCE_TITLE) throw new FcError('INVALID_FULLTEXT', `the title is ${t.length} characters, the maximum is ${MAX_SOURCE_TITLE}`);
  return t;
}

/** The file is written inside the transaction: a failed copy leaves no row behind. */
function insert(fc, { url, title, sourceId, text, hash }) {
  const id = Number(fc.db.prepare('INSERT INTO fulltexts(source_id, url, title, length, hash) VALUES (?, ?, ?, ?, ?)')
    .run(sourceId ?? null, url, title, text.length, hash).lastInsertRowid);
  write(fc, id, url, text);
  return id;
}

function write(fc, id, url, text) {
  fs.mkdirSync(dirOf(fc), { recursive: true });
  fs.writeFileSync(fileOf(fc, id), url ? `${url}\n\n${text}` : text);
}

/** Add the full text held by one file; `replace`: put a better copy in place of the stored one. */
export function addFulltext(fc, { file, url, title, sourceId, replace = false }) {
  dirOf(fc);
  const read = readText(file);
  if (read.text.length < EMPTY) throw new FcError('INVALID_FULLTEXT', `${file} holds only ${read.text.length} characters`);
  const address = url ?? read.url;
  return fc.tx(() => {
    if (sourceId) fc._source(sourceId);
    const source = sourceId ? fc._source(sourceId) : sourceMatcher(fc)({ url: address, text: read.text, name: path.basename(file) }).source;
    const hash = hashOf(read.text);
    const same = sameFulltext(fc, { url: address, hash, sourceId: source?.id });
    if (same && !replace) {
      throw new FcError('FULLTEXT_EXISTS', `full text ${same.id} ("${same.title}", ${same.outcome ?? 'to analyze'}) has the same source, ` +
        'address or content: pass replace to put this copy in its place');
    }
    const name = title !== undefined ? checkTitle(title) : source?.title ?? same?.title ?? guessTitle(read.text, path.basename(file));
    let id = same?.id;
    if (same) {
      fc.db.prepare(`UPDATE fulltexts SET source_id = ?, url = ?, title = ?, length = ?, hash = ?, outcome = NULL, note = '', analyzed_at = NULL
        WHERE id = ?`).run(source?.id ?? same.source_id, address ?? same.url, name, read.text.length, hash, id);
      write(fc, id, address ?? same.url, read.text);
    } else id = insert(fc, { url: address, title: name, sourceId: source?.id, text: read.text, hash });
    return { ...out(fc, row(fc, id)), ...(same ? { replaced: true } : {}) };
  });
}

/**
 * Add every new full text of a folder of saved texts (by default the pages of read_page). A text is
 * taken when it is long enough to be an article (outcome.mjs), or is the page of a source recorded
 * as read in full. Long texts that are neither are returned in `doubtful`, to add by hand.
 */
export function collectFulltexts(fc, { dir, dryRun = false } = {}) {
  dirOf(fc);
  const folder = path.resolve(ROOT_DIR, dir ?? 'work/pages');
  if (!fs.existsSync(folder)) throw new FcError('INVALID_FULLTEXT', `no folder ${dir ?? 'work/pages'}`);
  const match = sourceMatcher(fc);
  const logged = loggedTitles(folder);
  const taken = [], doubtful = [];
  for (const name of fs.readdirSync(folder).filter((f) => f.endsWith('.txt')).sort()) {
    const file = path.join(folder, name);
    let read;
    try { read = readText(file); } catch (e) { if (e.code === 'INVALID_FULLTEXT') continue; throw e; }
    const { url, text } = read;
    if (text.length < EMPTY || (url && PUBMED.test(url))) continue;
    const { source, by } = match({ url, text, name });
    const full = url ? judge({ url, text, pdf: /pdf/i.test(url) || text.includes('\f') }).outcome === 'full_text' : text.length >= PDF_FULL;
    const item = { file: shown(file), url, length: text.length, source_id: source?.id ?? null, title: source?.title ?? logged.get(name) ?? guessTitle(text, name) };
    if (full ? url || source : by === 'address' && source.access === 'full_text') {
      taken.push({ item, text, hash: hashOf(text), rank: (full ? 4 : 0) + (by === 'address' ? 2 : 0) });
    } else if (text.length >= (url ? HTML_FULL : PDF_FULL)) doubtful.push(item);
  }
  // several copies of one article: the surest one, then the longest
  taken.sort((a, b) => b.rank - a.rank || b.text.length - a.text.length);
  const known = (i) => sameFulltext(fc, { url: i.url, hash: hashOf(readText(i.file).text), sourceId: i.source_id });
  const ROLLBACK = new Error('dry run');
  const added = [];
  let duplicates = 0;
  let fresh = [];
  const run = () => {
    for (const { item, text, hash } of taken) {
      if (sameFulltext(fc, { url: item.url, hash, sourceId: item.source_id })) { duplicates++; continue; }
      const values = { url: item.url, title: item.title, sourceId: item.source_id, text, hash };
      if (dryRun) {
        fc.db.prepare('INSERT INTO fulltexts(source_id, url, title, length, hash) VALUES (?, ?, ?, ?, ?)')
          .run(item.source_id, item.url, item.title, item.length, hash);
        added.push(item);
      } else added.push({ id: insert(fc, values), ...item });
    }
    fresh = doubtful.filter((i) => !known(i));
    if (dryRun) throw ROLLBACK;
  };
  try { fc.tx(run); } catch (e) { if (e !== ROLLBACK) throw e; }
  return { ...(dryRun ? { dry_run: true } : {}), added, already_there: duplicates, doubtful: fresh, stats: fulltextStats(fc) };
}

/** Record that a full text was analysed, or dismissed (not a full text, wrong article, ...). */
export function recordFulltext(fc, { id, outcome, note, title, sourceId }) {
  return fc.tx(() => {
    const r = row(fc, id);
    const n = note.trim();
    if (!n) throw new FcError('INVALID_FULLTEXT', 'a record needs a note: what was found, or why the text is dismissed');
    if (n.length > MAX_FULLTEXT_NOTE) throw new FcError('INVALID_FULLTEXT', `the note is ${n.length} characters, the maximum is ${MAX_FULLTEXT_NOTE}`);
    if (sourceId) {
      fc._source(sourceId);
      const other = fc.db.prepare('SELECT id FROM fulltexts WHERE source_id = ? AND id <> ?').pluck().get(sourceId, id);
      if (other) throw new FcError('FULLTEXT_EXISTS', `source ${sourceId} already has the full text ${other}`);
    }
    fc.db.prepare("UPDATE fulltexts SET outcome = ?, note = ?, title = ?, source_id = ?, analyzed_at = datetime('now') WHERE id = ?")
      .run(outcome, n, title !== undefined ? checkTitle(title) : r.title, sourceId === undefined ? r.source_id : sourceId, id);
    return { ...out(fc, row(fc, id)), stats: fulltextStats(fc) };
  });
}

/** Put full texts back among those to analyse. */
export function resetFulltexts(fc, ids) {
  return fc.tx(() => {
    for (const id of ids) row(fc, id);
    const up = fc.db.prepare("UPDATE fulltexts SET outcome = NULL, note = '', analyzed_at = NULL WHERE id = ?");
    for (const id of ids) up.run(id);
    return { reset: ids, stats: fulltextStats(fc) };
  });
}
