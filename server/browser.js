// Visible browser for reading sources when a plain fetch is blocked (references.md). The browser is
// a container of its own (browser/), started and stopped on the host by bin/browser, because the
// app's container has no access to Docker. It is driven here over HTTP by the ops open_page,
// read_page, list_tabs and close_tabs, through the Docker network the two containers share. It stays open between calls, so
// that the user can pass a robot check in the window and the next read sees the real page.
import { FcError } from './db.js';

const BASE = process.env.FC_BROWSER_URL || 'http://fc-browser:39217';

async function call(route, body, timeoutMs, method = 'POST') {
  try {
    const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(3000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch {
    throw new FcError('BROWSER_NOT_RUNNING', 'the browser is not running: start it on the host with bin/browser start, then retry');
  }
  let r;
  try {
    r = await fetch(`${BASE}${route}`, {
      method, ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new FcError('BROWSER_ERROR', `the browser did not answer: ${e.message}`);
  }
  const out = await r.json();
  if (!r.ok) throw new FcError('BROWSER_ERROR', out.error || `HTTP ${r.status}`);
  return out;
}

/** Open a url in a new tab and return at once (the user then passes any check). */
export const openPage = (url) => call('/open', { url }, 90 * 1000);

/** Read a page: open `url` in a new tab and wait out a robot check, or, without url, read the tab
 *  given, or the one shown now. The tab is closed only when the outcome is certain. */
export const readPage = ({ url, tab, waitSeconds = 180, offset = 0, limit = 20000 }) =>
  call('/read', { url, tab, wait_seconds: waitSeconds, offset, limit }, (waitSeconds + 120) * 1000);

/** The tabs left open, with what the last read of each found. */
export const listTabs = () => call('/tabs', null, 30 * 1000, 'GET');

/** Close tabs by number. */
export const closeTabs = (tabs) => call('/close', { tabs }, 60 * 1000);
