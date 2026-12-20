// Visible browser for reading sources when a plain fetch is blocked (references.md). The browser
// runs in Docker (browser/: Node 24, Google Chrome as a plain process, pdftotext), shows its
// window on the host's X server, and is driven over HTTP on 127.0.0.1 by the ops open_page /
// read_page / close_browser. One container (fc-browser), started on first use and kept between
// calls, so that the user can pass a robot check in the window and the next read sees the real
// page.
//   - the image flashcards-browser is built from browser/ when missing or when browser/ changed
//     (its files' hash is the image label fc.hash);
//   - its own network, with only the daemon's port published on 127.0.0.1 (Chrome's DevTools
//     port stays inside the container), and the host's hostname, which the X cookie is bound to;
//   - mounts: /tmp/.X11-unix and the Xauthority file (the window), /dev/dri when present (the
//     GPU: a browser without one looks automated), work/browser-profile-chrome (cookies, passed
//     checks), work/pages (the text of every page read);
//   - on a Wayland session, Chrome uses XWayland through DISPLAY.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FcError } from './db.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'browser');
const IMAGE = 'flashcards-browser';
const CONTAINER = 'fc-browser';
const PORT = Number(process.env.FC_BROWSER_PORT || 39217);
const BASE = `http://127.0.0.1:${PORT}`;

const docker = (args, opts = {}) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();

function sourceHash() {
  const h = crypto.createHash('sha256');
  for (const f of ['Dockerfile', 'package.json', 'package-lock.json', 'daemon.mjs']) h.update(f).update(fs.readFileSync(path.join(SRC, f)));
  return h.digest('hex').slice(0, 16);
}

function ensureImage() {
  const want = sourceHash();
  let have = null;
  try { have = docker(['image', 'inspect', '-f', '{{ index .Config.Labels "fc.hash" }}', IMAGE]); } catch { /* no image */ }
  if (have === want) return false;
  try {
    docker(['build', '--label', `fc.hash=${want}`, '-t', IMAGE, SRC], { timeout: 20 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    throw new FcError('BROWSER_UNAVAILABLE', `docker build of ${IMAGE} failed: ${String(e.stderr || e.message).slice(-1500)}`);
  }
  return true;
}

async function health() {
  try {
    const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(2000) });
    return r.ok ? r.json() : null;
  } catch { return null; }
}

function stopContainer() {
  try { docker(['rm', '-f', CONTAINER]); } catch { /* not running */ }
}

async function ensureRunning() {
  const rebuilt = ensureImage();
  if (!rebuilt && await health()) return;
  stopContainer();
  const display = process.env.DISPLAY;
  if (!display) throw new FcError('BROWSER_UNAVAILABLE', 'no DISPLAY: the browser window needs an X (or XWayland) session');
  const xauth = process.env.XAUTHORITY || path.join(os.homedir(), '.Xauthority');
  const profile = path.join(ROOT, 'work', 'browser-profile-chrome');
  const pages = path.join(ROOT, 'work', 'pages');
  fs.mkdirSync(profile, { recursive: true });
  fs.mkdirSync(pages, { recursive: true });
  // seccomp=unconfined: Chrome's own sandbox needs user namespaces, which Docker's default seccomp
  // profile blocks; running Chrome with --no-sandbox instead would weaken it and show a warning bar
  const args = ['run', '-d', '--rm', '--name', CONTAINER, '--hostname', os.hostname(), '--ipc', 'host', '--shm-size', '1g',
    '--security-opt', 'seccomp=unconfined',
    '-p', `127.0.0.1:${PORT}:${PORT}`,
    '--user', `${process.getuid()}:${process.getgid()}`,
    '-e', `DISPLAY=${display}`, '-e', `FC_BROWSER_PORT=${PORT}`,
    '-v', '/tmp/.X11-unix:/tmp/.X11-unix:ro',
    '-v', `${profile}:/profile`, '-v', `${pages}:/pages`];
  if (fs.existsSync(xauth)) args.push('-v', `${xauth}:/tmp/.Xauthority:ro`, '-e', 'XAUTHORITY=/tmp/.Xauthority');
  if (fs.existsSync('/dev/dri')) {
    args.push('--device', '/dev/dri');
    const gids = new Set(fs.readdirSync('/dev/dri').map((f) => fs.statSync(path.join('/dev/dri', f)).gid));
    for (const g of gids) if (g !== 0) args.push('--group-add', String(g));
  }
  if (process.env.FC_CHROME_NO_SANDBOX) args.push('-e', 'FC_CHROME_NO_SANDBOX=1');
  try {
    docker([...args, IMAGE]);
  } catch (e) {
    throw new FcError('BROWSER_UNAVAILABLE', `docker run failed: ${String(e.stderr || e.message).slice(-1500)}`);
  }
  for (let i = 0; i < 40; i++) {
    if (await health()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  let logs = '';
  try { logs = docker(['logs', '--tail', '30', CONTAINER]); } catch { /* gone */ }
  throw new FcError('BROWSER_UNAVAILABLE', `the browser container did not start: ${logs}`);
}

async function call(route, body, timeoutMs) {
  await ensureRunning();
  let r;
  try {
    r = await fetch(`${BASE}${route}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new FcError('BROWSER_ERROR', `the browser did not answer: ${e.message}`);
  }
  const out = await r.json();
  if (!r.ok) throw new FcError('BROWSER_ERROR', out.error || `HTTP ${r.status}`);
  return out;
}

/** Open a url in the browser window and return at once (the user then passes any check). */
export const openPage = (url) => call('/open', { url }, 90 * 1000);

/** Read a page: open `url` and wait out a robot check, or, without url, read the page shown now. */
export const readPage = ({ url, waitSeconds = 180, offset = 0, limit = 20000 }) =>
  call('/read', { url, wait_seconds: waitSeconds, offset, limit }, (waitSeconds + 120) * 1000);

export function closeBrowser() {
  stopContainer();
  return { closed: true };
}
