// The user guide (server/guide.js): its pages, numbers and links.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { GUIDE_PAGES, guideNumbers, guidePages, MEDICAL_ROOT } from '../server/guide.js';

const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fc-guide-'));

test('guide: every file of docs/ is in the guide, and every link of the site to it or from it works', () => {
  assert.deepEqual(fs.readdirSync(new URL('../docs/', import.meta.url)).sort(), GUIDE_PAGES.map((p) => `${p}.md`).sort());
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'D', tags: ['t'], cards: [{ question: 'Q?', short_answer: 'A' }] }).id;
  const source = fc.addSource({ title: 'S', url: 'https://example.org/' }).id;
  fc.cite({ cardId: fc.cardsOf(deck)[0].id, sourceId: source, stance: 'supports', justification: 'j' }); // for references.html
  const dir = path.join(tmp(), 'site');
  exportSite(fc, dir);
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const targets = ['guide.html', ...GUIDE_PAGES.map((p) => `guide-${p}.html`)]
    .flatMap((f) => [...read(f).matchAll(/href="([^":]+)"/g)].map((m) => m[1]))
    .concat(['guide-data.html#moving-to-another-device', 'guide-data.html#making-room']) // from sync.js and storage.js
    .concat([...read('assets/card-view.js').matchAll(/explain\(\w+, '([\w-]+)'/g)].map((m) => `guide-labels.html#${m[1]}`));
  assert.ok(targets.some((t) => t.includes('#')));
  for (const t of targets) {
    const [file, id] = t.split('#');
    if (!file) continue; // a section of the same page: below
    assert.ok(fs.existsSync(path.join(dir, file)), t);
    if (id) assert.ok(read(file).includes(`id="${id}"`), t);
  }
  for (const p of GUIDE_PAGES) {
    const html = read(`guide-${p}.html`);
    assert.doesNotMatch(html, /\{\{|\.md"/);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `${p}#${id}`);
  }
});

test('guide: numbers are filled in; an unknown number, page or section, or a page without a summary, is refused', () => {
  const dir = tmp();
  const page = (name, text) => fs.writeFileSync(path.join(dir, `${name}.md`), `# ${name} & co\n\n> About\n> ${name}.\n\n${text}\n`);
  const make = () => guidePages({ cards: '1,200' }, (s) => s.replace(/&/g, '&amp;'), { cardHref: (id) => (id === 3 ? 'd.html#card-3' : null), dir, sections: { S: ['a', 'b'] } });
  page('a', '{{cards}} cards, [see](b.md#the-end)');
  page('b', '## The "end"?\n\n[one](card:3), [two](card:4)');
  const [list, a, b] = make();
  assert.match(list.body, /<a href="guide-a.html">a &amp; co<\/a><br><span class="muted">About a\.<\/span>/);
  assert.match(a.body, /1,200 cards, <a href="guide-b.html#the-end">see/);
  assert.match(b.body, /<h2 id="the-end">/);
  assert.match(b.body, /<a href="d.html#card-3">one<\/a>, two/);
  for (const text of ['{{nothing}}', '[x](c.md)', '[x](b.md#nowhere)']) {
    page('a', text);
    assert.equal(code(make), 'INVALID_GUIDE', text);
  }
  fs.writeFileSync(path.join(dir, 'a.md'), '# Title\n\nText\n');
  assert.equal(code(make), 'INVALID_GUIDE');
  const n = guideNumbers({ cards: [{ ok: 1 }, {}, {}], sources: [], isChecked: (c) => c.ok, needsCheck: () => false });
  assert.deepEqual([n.checked, n.checked_percent, n.full_text_percent], ['1', '33 %', '0 %']);
});

test('medical warning: on the pages of the health category only', () => {
  const fc = new FlashcardsTree(':memory:', { imageDir: null, toolsDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const category = (title, parentId) => fc.createNode({ parentId, kind: 'category', title }).id;
  const [health, other] = [category('Health', root), category('Other', root)];
  fc.db.pragma('foreign_keys = OFF');
  fc.db.prepare('UPDATE nodes SET id = ? WHERE id = ?').run(MEDICAL_ROOT, health);
  fc.db.pragma('foreign_keys = ON');
  const inside = category('Inside', MEDICAL_ROOT);
  const dir = path.join(tmp(), 'site');
  exportSite(fc, dir);
  const has = (f) => fs.readFileSync(path.join(dir, f), 'utf8').includes('class="not-advice"');
  assert.deepEqual([`${MEDICAL_ROOT}-health.html`, `${inside}-inside.html`, `${other}-other.html`, 'index.html'].map(has), [true, true, false, false]);
});
