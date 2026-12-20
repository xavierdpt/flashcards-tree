// Visible browser for reading sources (references.md). Runs in the flashcards-browser container
// (browser/Dockerfile), started and driven by server/browser.js over HTTP on 127.0.0.1:
//   GET  /health                    {ok: true, url}
//   POST /open  {url}               open the url in the window, return at once (manual mode:
//                                   the user passes any robot check, then says the page is ready)
//   POST /read  {url?, wait_seconds, offset, limit}
//                                   open the url (if given), wait until the page is no longer a
//                                   robot check (or wait_seconds pass), then return its text;
//                                   without url, read the page shown now
// One Chromium window, with a persistent profile (/profile): cookies and passed checks are kept.
// The text of every page read is saved in /pages (work/pages/ on the host). PDFs are fetched with
// the browser's cookies and converted with pdftotext.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const PORT = Number(process.env.FC_BROWSER_PORT || 39217);
const PROFILE = process.env.FC_BROWSER_PROFILE || '/profile';
const PAGES = process.env.FC_BROWSER_PAGES || '/pages';

const CHALLENGE = /checking your browser|verify(ing)? (that )?you are (a )?human|are you a robot|captcha|cookies must be enabled|enable (javascript and )?cookies|just a moment|access denied|unusual traffic|request blocked|press (and hold|& hold)/i;

let context = null;
let lastPdf = null; // {url, text} when the last page opened was a PDF

async function browser() {
  if (context) return context;
  context = await chromium.launchPersistentContext(PROFILE, {
    headless: false,
    viewport: null,
    acceptDownloads: true,
    args: ['--no-first-run', '--no-default-browser-check', '--start-maximized'],
  });
  context.on('close', () => { context = null; });
  return context;
}

async function page() {
  const ctx = await browser();
  const pages = ctx.pages();
  return pages[pages.length - 1] ?? ctx.newPage();
}

async function pdfText(ctx, url) {
  const res = await ctx.request.get(url, { timeout: 60000 });
  const type = res.headers()['content-type'] || '';
  const body = await res.body();
  if (!type.includes('pdf') && body.subarray(0, 5).toString() !== '%PDF-') return null;
  const file = path.join('/tmp', `fc-${crypto.randomUUID()}.pdf`);
  fs.writeFileSync(file, body);
  try {
    return execFileSync('pdftotext', ['-layout', file, '-'], { maxBuffer: 64 * 1024 * 1024 }).toString();
  } finally {
    fs.rmSync(file, { force: true });
  }
}

/** Navigate to `url`; a PDF is read through the browser's request context instead. */
async function open(url) {
  const ctx = await browser();
  const p = await page();
  lastPdf = null;
  let status = null;
  try {
    const res = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    status = res?.status() ?? null;
    const type = res?.headers()['content-type'] || '';
    if (type.includes('pdf')) lastPdf = { url, text: await pdfText(ctx, url) };
  } catch (e) {
    // Chromium turns a PDF link into a download: "Download is starting"
    if (!/download/i.test(e.message)) throw e;
    lastPdf = { url, text: await pdfText(ctx, url) };
  }
  await p.bringToFront().catch(() => {});
  return { status };
}

async function snapshot(p) {
  return p.evaluate(() => {
    const pick = [...document.querySelectorAll('article, main, [role="main"]')]
      .map((e) => e.innerText || '').sort((a, b) => b.length - a.length)[0] || '';
    const body = document.body ? document.body.innerText : '';
    return { title: document.title, text: pick.length > 800 ? pick : body };
  });
}

const isChallenge = (s, status) => CHALLENGE.test(`${s.title}\n${s.text.slice(0, 3000)}`)
  || (status >= 400 && s.text.length < 1500);

function save(url, text) {
  fs.mkdirSync(PAGES, { recursive: true });
  let host = 'page';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* keep "page" */ }
  const name = `${host}-${crypto.createHash('sha1').update(url).digest('hex').slice(0, 10)}.txt`;
  fs.writeFileSync(path.join(PAGES, name), `${url}\n\n${text}`);
  return name;
}

async function read({ url, wait_seconds: waitSeconds = 180, offset = 0, limit = 20000 }) {
  let status = null;
  if (url) ({ status } = await open(url));
  const p = await page();
  let title;
  let text;
  let blocked = false;
  if (lastPdf && (!url || url === lastPdf.url) && lastPdf.text != null) {
    ({ text } = lastPdf);
    title = '(PDF)';
  } else {
    await p.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    const deadline = Date.now() + (url ? waitSeconds * 1000 : 0);
    let s = await snapshot(p);
    // a robot check: leave the window to the user until the real page shows, or time runs out
    while (isChallenge(s, status) && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      s = await snapshot(p).catch(() => s);
      status = null; // after the check, the page has moved on
    }
    await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    s = await snapshot(p).catch(() => s);
    blocked = isChallenge(s, status);
    ({ title, text } = s);
  }
  text = text.replace(/\n{3,}/g, '\n\n').trim();
  const finalUrl = p.url();
  const file = blocked ? null : save(url || finalUrl, text);
  return {
    url: finalUrl, title, blocked,
    ...(blocked ? { hint: 'the page still looks like a robot check: ask the user to pass it in the browser window, then read again without url' } : {}),
    file: file ? `work/pages/${file}` : null,
    length: text.length, offset,
    text: text.slice(offset, offset + limit),
    ...(offset + limit < text.length ? { next_offset: offset + limit } : {}),
  };
}

const routes = {
  'GET /health': async () => ({ ok: true, url: context ? (await page()).url() : null }),
  'POST /open': async (b) => {
    if (!b.url) throw Object.assign(new Error('url is required'), { status: 400 });
    const { status } = await open(b.url);
    return { opened: (await page()).url(), status };
  },
  'POST /read': (b) => read(b),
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
}).listen(PORT, '127.0.0.1', () => console.log(`flashcards-browser on 127.0.0.1:${PORT}`));
