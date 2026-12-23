// Visible browser for reading sources (references.md). Runs in the flashcards-browser container
// (browser/Dockerfile), started and driven by server/browser.js over HTTP:
//   GET  /health                    {ok: true, url}
//   POST /open  {url}               open the url in the window, return at once (manual mode:
//                                   the user passes any robot check, then says the page is ready)
//   POST /read  {url?, wait_seconds, offset, limit}
//                                   open the url (if given), wait until the page is no longer a
//                                   robot check (or wait_seconds pass), then return its text;
//                                   without url, read the page shown now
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
let lastPdf = null; // {url, text} when the last url opened was a PDF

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

async function tab() {
  const list = await tabs();
  if (list.length) return list[0];
  return (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
}

/** One DevTools command on a target, over a short-lived websocket. */
function cdp(wsUrl, method, params = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { ws.close(); reject(new Error(`${method}: timeout`)); }, 30000);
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

async function open(url) {
  lastPdf = null;
  if (looksLikePdf(url)) {
    const text = await pdfText(url);
    if (text != null) { lastPdf = { url, text }; return { pdf: true }; }
  }
  const t = await tab();
  await cdp(t.webSocketDebuggerUrl, 'Page.navigate', { url });
  await fetch(`${CDP}/json/activate/${t.id}`).catch(() => {});
  return { pdf: false };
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
  return links;
}

/** The tab's text, read once the page is no longer a robot check. */
async function snapshot(t) {
  const expression = `(() => {
    const pick = [...document.querySelectorAll('article, main, [role="main"]')]
      .map((e) => e.innerText || '').sort((a, b) => b.length - a.length)[0] || '';
    const body = document.body ? document.body.innerText : '';
    return JSON.stringify({ title: document.title, ready: document.readyState, type: document.contentType,
      text: pick.length > 800 ? pick : body, links: (${fullTextLinks})(),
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
  const asked = { action, url: body.url ?? null, ...(body.offset ? { offset: body.offset } : {}) };
  try {
    const out = await run();
    log(action === 'open' ? { ...asked, outcome: 'opened' } : {
      ...asked, outcome: out.blocked ? 'blocked' : out.unreachable ? 'unreachable' : out.http_status ? 'http_error' : 'read',
      ...(out.http_status ? { http_status: out.http_status } : {}), final_url: out.url, title: out.title, length: out.length, file: out.file,
      ...(out.full_text_links ? { full_text_links: out.full_text_links.map((l) => l.url) } : {}),
    });
    return out;
  } catch (e) {
    log({ ...asked, outcome: 'error', error: e.message.split('\n')[0] });
    throw e;
  }
}

async function read({ url, wait_seconds: waitSeconds = 180, offset = 0, limit = 20000 }) {
  let title;
  let text;
  let finalUrl = url;
  let blocked = false;
  let links = [];
  let failed = false;
  let status = 0;
  const opened = url ? await open(url) : { pdf: false };
  if (opened.pdf || (!url && lastPdf)) {
    ({ text } = lastPdf);
    finalUrl = lastPdf.url;
    title = '(PDF)';
  } else {
    const deadline = Date.now() + (url ? waitSeconds * 1000 : 0);
    if (url) await sleep(1500); // let the navigation start
    let s = null;
    for (;;) {
      const t = await tab();
      // while the title says "robot check" (or the page is still loading), only look at titles
      const loading = url && (t.url === 'about:blank' || !t.title || t.title === t.url);
      if ((loading || CHALLENGE_TITLE.test(t.title)) && Date.now() < deadline) { await sleep(2000); continue; }
      s = await snapshot(t);
      finalUrl = t.url;
      const challenge = CHALLENGE.test(`${s.title}\n${s.text.slice(0, 3000)}`);
      if ((challenge || s.ready !== 'complete') && Date.now() < deadline) { await sleep(3000); continue; }
      blocked = challenge;
      break;
    }
    if (!blocked && url) { await sleep(2000); s = await snapshot(await tab()); } // late content
    ({ title, text, links, failed, status } = s);
    if (!blocked && s.type === 'application/pdf') {
      text = await pdfFromTab(await tab());
      lastPdf = { url: finalUrl, text };
      title = '(PDF)';
    }
  }
  text = text.replace(/\n{3,}/g, '\n\n').trim();
  const file = blocked || failed ? null : save(url || finalUrl, text);
  return {
    url: finalUrl, title, blocked,
    ...(blocked ? { hint: 'the page still looks like a robot check: ask the user to pass it in the browser window, then read again without url' } : {}),
    ...(failed ? { unreachable: true } : {}),
    ...(status >= 400 ? { http_status: status } : {}),
    file: file ? `work/pages/${file}` : null,
    ...(!blocked && links.length ? { full_text_links: links } : {}),
    length: text.length, offset,
    text: text.slice(offset, offset + limit),
    ...(offset + limit < text.length ? { next_offset: offset + limit } : {}),
  };
}

const routes = {
  'GET /health': async () => ({ ok: true, url: chrome ? (await tab()).url : null }),
  'POST /open': async (b) => {
    if (!b.url) throw Object.assign(new Error('url is required'), { status: 400 });
    return logged('open', b, async () => ({ opened: b.url, ...(await open(b.url)) }));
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
