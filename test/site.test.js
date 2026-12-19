import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { publishSite } from '../server/publish.js';
import { renderMarkdown } from '../shared/render.js';

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };

function sample(fc) {
  const root = fc.createNode({ kind: 'category', title: 'My flashcards', description: 'All of them.' }).id;
  const maths = fc.createNode({ parentId: root, kind: 'category', title: 'Maths' }).id;
  const deck = fc.createNode({
    parentId: maths, kind: 'deck', title: 'Integrals', tags: ['calculus'],
    cards: [{ question: 'What is $\\int_0^1 x\\,dx$?', short_answer: '$\\frac12$', explanation: '$$\\left[\\frac{x^2}{2}\\right]_0^1$$' }],
  }).id;
  const fr = fc.createNode({ parentId: root, kind: 'category', title: 'Français', lang: 'fr' }).id;
  const frDeck = fc.createNode({ parentId: fr, kind: 'deck', title: 'Conjugaison', tags: ['verbes'],
    cards: [{ question: 'Passé simple de « être », 1re personne ?', short_answer: 'je fus' }] }).id;
  fc.addLink(deck, frDeck, 'unrelated, for the test');
  return { root, maths, deck, fr, frDeck };
}

test('render: maths is protected from Markdown and marked for MathJax', () => {
  assert.equal(renderMarkdown('$a_1 * b_1$ and $c_2 * d$'),
    '<p><span class="math">\\(a_1 * b_1\\)</span> and <span class="math">\\(c_2 * d\\)</span></p>\n');
  assert.match(renderMarkdown('$$\n\\int_0^1 x<1\n$$'), /<span class="math display">\\\[\\int_0\^1 x&lt;1\\\]<\/span>/);
  assert.equal(renderMarkdown('costs $5 and $10, or \\$3'), '<p>costs $5 and $10, or $3</p>\n');
  assert.equal(renderMarkdown('`$x$`'), '<p><code>$x$</code></p>\n');
  assert.match(renderMarkdown('```\n$y$\n```'), /<pre><code>\$y\$/);
});

test('export: one page per node, relative links, languages, MathJax only where needed', () => {
  const fc = new FlashcardsTree(':memory:');
  const ids = sample(fc);
  const dir = path.join(tmp('fc-export-'), 'site');
  const r = exportSite(fc, dir, { now: new Date('2026-01-02T00:00:00Z') });
  assert.deepEqual({ pages: r.pages, decks: r.decks, cards: r.cards }, { pages: 5, decks: 2, cards: 2 });
  const files = fs.readdirSync(dir).sort();
  assert.deepEqual(files, ['.nojekyll', `${ids.maths}-maths.html`, `${ids.deck}-integrals.html`, `${ids.fr}-francais.html`,
    `${ids.frDeck}-conjugaison.html`, 'assets', 'index.html'].sort());
  const deckPage = fs.readFileSync(path.join(dir, `${ids.deck}-integrals.html`), 'utf8');
  assert.match(deckPage, /<html lang="en">/);
  assert.match(deckPage, /<a href="index.html">My flashcards<\/a> › <a href="\d+-maths.html">Maths<\/a>/);
  assert.match(deckPage, /<span class="math">\\\(\\int_0\^1 x\\,dx\\\)<\/span>/);
  assert.match(deckPage, /<button type="button" class="reveal" data-reveal="answer">Show answer<\/button>/);
  assert.match(deckPage, /data-reveal="explanation">Show explanation<\/button>/);
  assert.match(deckPage, /data-next>Next →<\/button>/);
  assert.match(deckPage, /<script defer src="assets\/deck.js"><\/script>/);
  assert.match(deckPage, /mathjax-config.js/);
  assert.match(deckPage, new RegExp(`href="${ids.frDeck}-conjugaison.html">Conjugaison</a>`)); // see also
  const frPage = fs.readFileSync(path.join(dir, `${ids.frDeck}-conjugaison.html`), 'utf8');
  assert.match(frPage, /<html lang="fr">/);
  assert.match(frPage, /data-reveal="answer">Voir la réponse<\/button>/);
  assert.doesNotMatch(frPage, /data-reveal="explanation"/); // this card has no explanation
  assert.match(frPage, /data-prev>← Précédente<\/button>/);
  assert.doesNotMatch(frPage, /mathjax/);
  assert.match(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /Generated on 2026-01-02/);
  assert.ok(fs.existsSync(path.join(dir, 'assets', 'style.css')));
  assert.ok(fs.existsSync(path.join(dir, 'assets', 'deck.js')));
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /deck.js/);
  assert.match(fs.readFileSync(path.join(dir, 'assets', 'mathjax-config.js'), 'utf8'), /processHtmlClass/);
  assert.equal(code(() => exportSite(fc, dir)), 'EXPORT_DIR_NOT_EMPTY');
  assert.equal(code(() => exportSite(new FlashcardsTree(':memory:'), path.join(dir, 'x'))), 'EMPTY_TREE');
});

test('publish: refuses uncommitted data, force-pushes a single orphan commit, removes the temporary folder', () => {
  const base = tmp('fc-publish-');
  const remote = path.join(base, 'remote.git');
  const repo = path.join(base, 'repo');
  git(base, 'init', '-q', '--bare', remote);
  fs.mkdirSync(repo);
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  git(repo, 'remote', 'add', 'origin', remote);
  const dbFile = path.join(repo, 'data', 'flashcards.db');
  const fc = new FlashcardsTree(dbFile);
  sample(fc);

  assert.equal(code(() => publishSite(fc)), 'DB_NOT_COMMITTED');
  git(repo, 'add', 'data/flashcards.db');
  git(repo, 'commit', '-q', '-m', 'db');

  const before = new Set(fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('flashcards-site-')));
  const dry = publishSite(fc, { dryRun: true });
  assert.equal(dry.published, false);
  assert.equal(code(() => git(remote, 'rev-parse', 'gh-pages')).startsWith('Command failed'), true);

  const r = publishSite(fc);
  assert.equal(r.published, true);
  assert.equal(r.source_commit, git(repo, 'rev-parse', 'HEAD'));
  assert.equal(git(remote, 'rev-list', '--count', 'gh-pages'), '1');
  assert.match(git(remote, 'ls-tree', '--name-only', 'gh-pages'), /index\.html/);
  assert.match(git(remote, 'log', '-1', '--format=%s', 'gh-pages'), /^Publish flashcards from [0-9a-f]{12}$/);

  // changes not committed: refused
  fc.addCards(fc.findByTags(['calculus'])[0].id, [{ question: 'q', short_answer: 'a' }]);
  assert.equal(code(() => publishSite(fc)), 'DB_UNCOMMITTED');
  git(repo, 'commit', '-q', '-am', 'more');
  publishSite(fc);
  assert.equal(git(remote, 'rev-list', '--count', 'gh-pages'), '1'); // still one orphan commit
  const after = fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('flashcards-site-') && !before.has(f));
  assert.deepEqual(after, []);
  assert.equal(code(() => publishSite(fc, { remote: 'nope' })), 'GIT_FAILED');
  fc.close();
  fs.rmSync(base, { recursive: true, force: true });
});
