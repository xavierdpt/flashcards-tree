// Visible browser for reading sources (references.md). Runs in the flashcards-browser container
// (browser/Dockerfile), started and driven by server/browser.js over HTTP:
//   GET  /health                    {ok: true}
//   GET  /tabs                      the open tabs: number, title, url, what the last read found
//   POST /open  {url}               open the url in a new tab, return at once (manual mode:
//                                   the user passes any robot check, then says the page is ready)
//   POST /read  {url?, tab?, wait_seconds, offset, limit}
//                                   open the url (if given) in a new tab, wait until the page is no
//                                   longer a robot check (or wait_seconds pass), then return its
//                                   text; without url, read the tab given, or the one shown now
//   POST /close {tabs}              close these tabs
//
// Every url gets a tab of its own, and the older tabs stay: the user can go back to one and find a
// full text in it. After a read, the tab is closed only when the outcome is certain (outcome.mjs):
// the full text was read, the page is a hard error, or it holds nothing usable.
//
// Robot checks (Cloudflare Turnstile and the like) score the whole browser, and an automated one
// fails them. So Google Chrome runs here as a plain process: no automation flags, no driver
// attached. Its DevTools port is only reachable inside the container. While a page loads, the
// daemon only lists the tabs (title and url, over the DevTools HTTP endpoint, which attaches
// nothing to the page); it connects to the page, to navigate it or to read its text, only before
// a navigation and once the page is no longer a check.
// One window, with a persistent profile (/profile): cookies and passed checks are kept. The text
// of every page read is saved in /pages (work/pages/ on the host). PDFs are fetched with the
// browser's cookies and converted with pdftotext.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { EMPTY, judge } from './outcome.mjs';

const PORT = Number(process.env.FC_BROWSER_PORT || 39217);
const CDP_PORT = 9223; // inside the container only
const CDP = `http://127.0.0.1:${CDP_PORT}`;
const PROFILE = process.env.FC_BROWSER_PROFILE || '/profile';
const PAGES = process.env.FC_BROWSER_PAGES || '/pages';
const CHROME = process.env.FC_CHROME || '/opt/google/chrome/chrome';

const CHALLENGE_TITLE = /just a moment|attention required|checking (your )?browser|security check|verif(y|ying|ication)|are you a robot|one moment|un instant|captcha|access denied|request blocked/i;
const CHALLENGE = /checking your browser|verify(ing)? (that )?you are (a )?human|are you a robot|captcha|cookies must be enabled|enable (javascript and )?cookies|just a moment|access denied|unusual traffic|request blocked|press (and hold|& hold)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let chrome = null;
let current = null; // the target id of the tab opened last
let pending = null; // {url, text}: a PDF that open() downloaded without a tab, for the next read
let last = null; // the last page read, for its next parts (offset): its tab may be closed
const numbers = new Map(); // target id -> the short tab number shown to the caller
const notes = new Map(); // target id -> {asked, outcome, reason}
let nextNumber = 1;

async function cdpUp() {
  try { return (await fetch(`${CDP}/json/version`, { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; }
}

async function startChrome() {
  if (chrome && await cdpUp()) return;
  // a profile left locked by a previous container
  for (const f of ['SingletonLock', 'SingletonSocket', 'SingletonCookie']) fs.rmSync(path.join(PROFILE, f), { force: true });
  chrome = spawn(CHROME, [
    `--user-data-dir=${PROFILE}`,
    `--remote-debugging-port=${CDP_PORT}`, '--remote-debugging-address=127.0.0.1',
    '--no-first-run', '--no-default-browser-check', '--start-maximized', '--password-store=basic',
    ...(process.env.FC_CHROME_NO_SANDBOX ? ['--no-sandbox'] : []),
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  chrome.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
  chrome.on('exit', () => { chrome = null; });
  for (let i = 0; i < 60; i++) {
    if (await cdpUp()) return;
    if (!chrome) break;
    await sleep(250);
  }
  throw new Error(`Chrome did not start: ${err.split('\n').filter(Boolean).slice(-5).join(' | ')}`);
}

async function tabs() {
  await startChrome();
  return (await (await fetch(`${CDP}/json/list`)).json()).filter((t) => t.type === 'page');
}

function numberOf(id) {
  if (!numbers.has(id)) numbers.set(id, nextNumber++);
  return numbers.get(id);
}

/** Open a url in a new tab, in front. */
async function newTab(url) {
  await startChrome();
  const r = await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!r.ok) throw new Error(`could not open a tab: HTTP ${r.status}`);
  const t = await r.json();
  await fetch(`${CDP}/json/activate/${t.id}`).catch(() => {});
  numberOf(t.id);
  return t;
}

async function tabById(id) {
  const t = (await tabs()).find((x) => x.id === id);
  if (!t) throw new Error('the tab was closed, or turned into a download, before it was read');
  return t;
}

async function tabByNumber(n) {
  const t = (await tabs()).find((x) => numbers.get(x.id) === n);
  if (!t) throw Object.assign(new Error(`no open tab ${n}`), { status: 400 });
  return t;
}

/** The tab the user is looking at. Tabs whose title says "robot check" are not connected to: when
 *  no other tab is in front, it is one of them. */
async function shownTab() {
  const list = await tabs();
  for (const t of list.filter((x) => !CHALLENGE_TITLE.test(x.title))) {
    try {
      const r = await cdp(t.webSocketDebuggerUrl, 'Runtime.evaluate', { expression: 'document.visibilityState', returnByValue: true }, 3000);
      if (r.result.value === 'visible' && t.url !== 'about:blank') return t;
    } catch { /* a tab that does not answer is not the one */ }
  }
  const t = list.find((x) => CHALLENGE_TITLE.test(x.title)) ?? list.find((x) => x.id === current) ?? list.find((x) => x.url !== 'about:blank');
  if (!t) throw Object.assign(new Error('no page is open'), { status: 400 });
  return t;
}

async function closeTab(id) {
  // Chrome quits with its last tab
  if ((await tabs()).length === 1) await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' });
  await fetch(`${CDP}/json/close/${id}`);
  // Chrome answers before a heavy page is gone: wait, so that it is not listed as open
  let gone = false;
  for (let i = 0; i < 25 && !gone; i++) {
    gone = !(await tabs()).some((t) => t.id === id);
    if (!gone) await sleep(200);
  }
  if (!gone) return false;
  numbers.delete(id);
  notes.delete(id);
  if (current === id) current = null;
  return true;
}

/** The tabs still open, without the blank one. */
async function listTabs() {
  return (await tabs()).filter((t) => t.url !== 'about:blank')
    .map((t) => ({ tab: numberOf(t.id), title: t.title, url: t.url, ...notes.get(t.id) })).sort((a, b) => a.tab - b.tab);
}

/** One DevTools command on a target, over a short-lived websocket. */
function cdp(wsUrl, method, params = {}, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { ws.close(); reject(new Error(`${method}: timeout`)); }, timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id !== 1) return;
      clearTimeout(timer);
      ws.close();
      if (msg.error) reject(new Error(`${method}: ${msg.error.message}`)); else resolve(msg.result);
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error(`${method}: websocket error`)); };
  });
}

async function browserWs() {
  return (await (await fetch(`${CDP}/json/version`)).json()).webSocketDebuggerUrl;
}

/** Fetch `url` with the browser's cookies and user agent; the text if it is a PDF, else null. */
async function pdfText(url) {
  let headers = {};
  try {
    const ws = await browserWs();
    const [{ cookies }, version] = await Promise.all([
      cdp(ws, 'Storage.getCookies'),
      (await fetch(`${CDP}/json/version`)).json(),
    ]);
    const host = new URL(url).hostname;
    const jar = cookies.filter((c) => host === c.domain.replace(/^\./, '') || host.endsWith(c.domain.startsWith('.') ? c.domain : `.${c.domain}`));
    headers = { 'user-agent': version['User-Agent'], ...(jar.length ? { cookie: jar.map((c) => `${c.name}=${c.value}`).join('; ') } : {}) };
  } catch { /* no cookies: plain fetch */ }
  let res;
  try { res = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(60000) }); } catch { return null; }
  const body = Buffer.from(await res.arrayBuffer());
  if (!(res.headers.get('content-type') || '').includes('pdf') && body.subarray(0, 5).toString() !== '%PDF-') return null;
  const file = path.join('/tmp', `fc-${crypto.randomUUID()}.pdf`);
  fs.writeFileSync(file, body);
  try {
    return execFileSync('pdftotext', ['-layout', file, '-'], { maxBuffer: 64 * 1024 * 1024 }).toString();
  } finally {
    fs.rmSync(file, { force: true });
  }
}

const looksLikePdf = (url) => /\.pdf($|[?#])/i.test(url);

/** Open a url in a new tab. A PDF that can be downloaded with its full text needs none; a scan or a
 *  preview gets one too, so that the user can look at it. */
async function open(url) {
  pending = null;
  let pdf = null;
  if (looksLikePdf(url)) {
    const text = await pdfText(url);
    if (text != null) pdf = { url, text };
    if (pdf && judge({ url, text, pdf: true }).close) { pending = pdf; return { pdf }; }
  }
  const t = await newTab(url);
  current = t.id;
  notes.set(t.id, { asked: url });
  return { pdf, id: t.id };
}

/** Links to a full text, which the page's text misses when they are image buttons: every link of
 *  PubMed's "Full text links", and elsewhere those whose label (text, title or image) speaks of a
 *  full text or a PDF, outside the reference lists. Runs in the page. */
function fullTextLinks() {
  const wanted = /full.?text|free (access|article|pdf)|open access|\bpdf\b/i;
  const seen = new Set();
  const links = [];
  for (const a of document.querySelectorAll('a[href]')) {
    if (!/^https?:/.test(a.href) || a.getAttribute('href').startsWith('#')) continue;
    const label = [a.innerText, a.getAttribute('aria-label'), a.title, ...[...a.querySelectorAll('img')].map((i) => i.alt)]
      .map((x) => (x || '').replace(/\s+/g, ' ').trim()).filter((x, i, all) => x && all.indexOf(x) === i).join(' | ').slice(0, 160);
    const listed = a.closest('.full-text-links, .full-text-links-list');
    if (!listed && (!wanted.test(label) || a.closest('[class*="reference" i], [id*="reference" i], [class*="ref-list" i], [class*="biblio" i], [id*="biblio" i], .similar-articles, .citedby-articles'))) continue;
    const url = a.href.replace(/#.*$/, '');
    if (url === location.href.replace(/#.*$/, '') || seen.has(url)) continue;
    seen.add(url);
    links.push({ label, url });
    if (links.length === 12) break;
  }
  for (const e of embeddedReaders()) if (!seen.has(e) && links.length < 14) { seen.add(e); links.push({ label: 'embedded in the page', url: e }); }
  return links;
}

/** Addresses of the large frames and readers of the page: their text is not in the page's. Runs in
 *  the page. */
function embeddedReaders() {
  return [...document.querySelectorAll('iframe, embed, object')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.height >= 300 && r.width >= innerWidth * 0.4 && getComputedStyle(e).visibility !== 'hidden';
  }).map((e) => e.src || e.data || '').filter((u) => /^(https?|blob):/.test(u));
}

/** The tab's text, read once the page is no longer a robot check. */
async function snapshot(t) {
  const expression = `(() => {
    ${embeddedReaders}
    const pick = [...document.querySelectorAll('article, main, [role="main"]')]
      .map((e) => e.innerText || '').sort((a, b) => b.length - a.length)[0] || '';
    const body = document.body ? document.body.innerText : '';
    return JSON.stringify({ title: document.title, ready: document.readyState, type: document.contentType,
      text: pick.length > 800 ? pick : body, links: (${fullTextLinks})(), embedded: embeddedReaders().length > 0,
      failed: location.protocol === 'chrome-error:',
      status: performance.getEntriesByType('navigation')[0]?.responseStatus || 0 });
  })()`;
  const r = await cdp(t.webSocketDebuggerUrl, 'Runtime.evaluate', { expression, returnByValue: true });
  return JSON.parse(r.result.value);
}

/** A PDF shown in Chrome's viewer: fetch it from inside the page (the browser's own connection
 *  and cookies, past any robot check) and convert it. */
async function pdfFromTab(t) {
  const expression = `fetch(location.href, { credentials: 'include' }).then((r) => r.arrayBuffer()).then((b) => {
    let s = ''; const u = new Uint8Array(b);
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  })`;
  const r = await cdp(t.webSocketDebuggerUrl, 'Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  const file = path.join('/tmp', `fc-${crypto.randomUUID()}.pdf`);
  fs.writeFileSync(file, Buffer.from(r.result.value, 'base64'));
  try {
    return execFileSync('pdftotext', ['-layout', file, '-'], { maxBuffer: 64 * 1024 * 1024 }).toString();
  } finally {
    fs.rmSync(file, { force: true });
  }
}

function save(url, text) {
  fs.mkdirSync(PAGES, { recursive: true });
  let host = 'page';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* keep "page" */ }
  const name = `${host}-${crypto.createHash('sha1').update(url).digest('hex').slice(0, 10)}.txt`;
  fs.writeFileSync(path.join(PAGES, name), `${url}\n\n${text}`);
  return name;
}

/** One line per attempt in work/pages/log.jsonl, failures included. A log that cannot be written
 *  must not fail the read. */
function log(entry) {
  try {
    fs.mkdirSync(PAGES, { recursive: true });
    fs.appendFileSync(path.join(PAGES, 'log.jsonl'), `${JSON.stringify({ time: new Date().toISOString(), ...entry })}\n`);
  } catch (e) { console.error(`log: ${e.message}`); }
}

/** Run an attempt and log how it ended. */
async function logged(action, body, run) {
  const asked = { action, url: body.url ?? null, ...(body.tab ? { tab: body.tab } : {}), ...(body.offset ? { offset: body.offset } : {}) };
  try {
    const out = await run();
    log(action === 'open' ? { ...asked, outcome: 'opened' } : {
      ...asked, outcome: out.blocked ? 'blocked' : out.unreachable ? 'unreachable' : out.http_status ? 'http_error' : 'read',
      ...(out.http_status ? { http_status: out.http_status } : {}), final_url: out.url, title: out.title, length: out.length, file: out.file,
      content: out.outcome, tab: out.tab, tab_open: out.tab_open,
      ...(out.full_text_links ? { full_text_links: out.full_text_links.map((l) => l.url) } : {}),
    });
    return out;
  } catch (e) {
    log({ ...asked, outcome: 'error', error: e.message.split('\n')[0] });
    throw e;
  }
}

/** Wait for the tab's page, then its snapshot: {t, s, blocked}. With no time to wait, the page is
 *  read as it is. */
async function settle(id, waitSeconds) {
  const deadline = Date.now() + waitSeconds * 1000;
  let emptyReads = 0;
  if (waitSeconds) await sleep(1500); // let the navigation start
  for (;;) {
    const t = await tabById(id);
    const early = Date.now() < deadline;
    // while the title says "robot check" (or the page is still loading), only look at titles
    const loading = t.url === 'about:blank' || !t.title || t.title === t.url;
    if (early && (loading || CHALLENGE_TITLE.test(t.title))) { await sleep(2000); continue; }
    const challenged = (x) => CHALLENGE.test(`${x.title}\n${x.text.slice(0, 3000)}`) || CHALLENGE_TITLE.test(x.title);
    let s = await snapshot(t);
    if (early && (challenged(s) || s.ready !== 'complete')) { await sleep(3000); continue; }
    if (waitSeconds && !challenged(s)) { // late content, or a check that comes after the page
      await sleep(2000);
      s = await snapshot(await tabById(id));
      if (early && challenged(s)) continue;
      const empty = s.type !== 'application/pdf' && !s.failed && s.status < 400 && s.text.trim().length < EMPTY;
      if (early && empty && emptyReads++ < 3) continue;
    }
    return { t: await tabById(id), s, blocked: challenged(s) };
  }
}

function part(page, offset, limit) {
  const { text, ...rest } = page;
  return {
    ...rest, length: text.length, offset, text: text.slice(offset, offset + limit),
    ...(offset + limit < text.length ? { next_offset: offset + limit } : {}),
  };
}

async function read({ url, tab, wait_seconds: waitSeconds = 180, offset = 0, limit = 20000 }) {
  // the next part of the page read last
  if (offset && last && (url ? [last.asked, last.page.url].includes(url) : tab == null || tab === last.page.tab)) return part(last.page, offset, limit);

  const opened = url ? await open(url) : { pdf: tab == null ? pending : null };
  pending = null;
  let id = opened.id ?? null;
  let page;
  if (opened.pdf) {
    page = { url: opened.pdf.url, title: '(PDF)', text: opened.pdf.text, pdf: true };
  } else {
    id ??= (tab == null ? await shownTab() : await tabByNumber(tab)).id;
    try {
      const { t, s, blocked } = await settle(id, url ? waitSeconds : 0);
      page = { ...s, url: t.url, blocked };
      if (!blocked && s.type === 'application/pdf') Object.assign(page, { title: '(PDF)', text: await pdfFromTab(t), pdf: true });
    } catch (e) {
      // a link that Chrome saves as a file closes its tab: fetch the file, with the browser's cookies
      if (!url || (await tabs()).some((t) => t.id === id)) throw e;
      const text = await pdfText(url);
      if (text == null) throw e;
      numbers.delete(id);
      notes.delete(id);
      id = null;
      page = { url, title: '(PDF)', text, pdf: true };
    }
  }
  const text = page.text.replace(/\n{3,}/g, '\n\n').trim();
  const { blocked = false, failed = false, status = 0, links = [] } = page;
  const verdict = judge({ ...page, text });
  const file = blocked || failed ? null : save(url || page.url, text);
  const number = id == null ? null : numberOf(id);
  let tabOpen = id != null;
  if (id != null) {
    if (verdict.close) tabOpen = !(await closeTab(id));
    if (tabOpen) notes.set(id, { ...notes.get(id), outcome: verdict.outcome, reason: verdict.reason });
  }
  last = {
    asked: url,
    page: {
      url: page.url, title: page.title, blocked,
      ...(blocked ? { hint: 'the page still looks like a robot check: ask the user to pass it in this tab, then read the tab again (tab)' } : {}),
      ...(failed ? { unreachable: true } : {}),
      ...(status >= 400 ? { http_status: status } : {}),
      outcome: verdict.outcome, reason: verdict.reason,
      tab: number, tab_open: tabOpen, open_tabs: (await listTabs()).length,
      file: file ? `work/pages/${file}` : null,
      ...(!blocked && links.length ? { full_text_links: links } : {}),
      text,
    },
  };
  return part(last.page, offset, limit);
}

async function close(numbersToClose) {
  if (!Array.isArray(numbersToClose) || !numbersToClose.length) throw Object.assign(new Error('tabs is required'), { status: 400 });
  const targets = [];
  for (const n of numbersToClose) targets.push(await tabByNumber(n)); // all of them exist, or none is closed
  const closed = [];
  for (const [i, t] of targets.entries()) if (await closeTab(t.id)) closed.push(numbersToClose[i]);
  return { closed, tabs: await listTabs() };
}

const routes = {
  'GET /health': async () => ({ ok: true }),
  'GET /tabs': async () => ({ tabs: await listTabs() }),
  'POST /close': (b) => close(b.tabs),
  'POST /open': async (b) => {
    if (!b.url) throw Object.assign(new Error('url is required'), { status: 400 });
    return logged('open', b, async () => {
      const { pdf, id } = await open(b.url);
      return { opened: b.url, pdf: Boolean(pdf), tab: id ? numberOf(id) : null };
    });
  },
  'POST /read': (b) => logged('read', b, () => read(b)),
};

http.createServer(async (req, res) => {
  const route = routes[`${req.method} ${req.url}`];
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  if (!route) return send(404, { error: 'not found' });
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    send(200, await route(raw ? JSON.parse(raw) : {}));
  } catch (e) {
    send(e.status || 500, { error: e.message.split('\n')[0] });
  }
}).listen(PORT, '0.0.0.0', () => console.log(`flashcards-browser on port ${PORT}`));
