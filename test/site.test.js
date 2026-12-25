import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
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

test('export: one page per node, deck cards in JSON only, relative links, languages, MathJax only where needed', () => {
  const fc = new FlashcardsTree(':memory:');
  const ids = sample(fc);
  const dir = path.join(tmp('fc-export-'), 'site');
  const r = exportSite(fc, dir, { now: new Date('2026-01-02T00:00:00Z') });
  assert.deepEqual({ pages: r.pages, decks: r.decks, cards: r.cards }, { pages: 22, decks: 2, cards: 2 });
  const files = fs.readdirSync(dir).sort();
  assert.deepEqual(files, ['.nojekyll', `${ids.maths}-maths.html`, `${ids.deck}-integrals.html`, `${ids.fr}-francais.html`,
    `${ids.frDeck}-conjugaison.html`, 'assets', 'data', 'game.html', 'guide.html', 'log.html', ...['checking', 'confidence', 'control', 'data', 'game', 'labels', 'limits', 'marks', 'reading', 'writing'].map((g) => `guide-${g}.html`), 'index.html', 'my-cards.html', 'search.html', 'stats.html', 'storage.html'].sort());
  const deckPage = fs.readFileSync(path.join(dir, `${ids.deck}-integrals.html`), 'utf8');
  assert.match(deckPage, /<html lang="en">/);
  assert.match(deckPage, /<a href="index.html">My flashcards<\/a> › <a href="\d+-maths.html">Maths<\/a>/);
  assert.match(deckPage, /<a class="game-link" href="game.html">Game<\/a>/);
  assert.doesNotMatch(deckPage, /int_0/); // the cards are only in the JSON
  assert.match(deckPage, new RegExp(`<ol class="cards" data-src="data/decks/${ids.deck}.json"></ol>`));
  assert.match(deckPage, /<noscript>/);
  assert.match(deckPage, /data-next>Next →<\/button>/);
  for (const f of ['labels.js', 'card-view.js', 'deck.js']) assert.match(deckPage, new RegExp(`<script defer src="assets/${f}"></script>`));
  assert.match(deckPage, /mathjax-config.js/); // its cards have maths
  assert.match(deckPage, new RegExp(`href="${ids.frDeck}-conjugaison.html">Conjugaison</a>`)); // see also

  const deck = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'decks', `${ids.deck}.json`), 'utf8'));
  assert.deepEqual({ id: deck.id, title: deck.title, lang: deck.lang, math: deck.math, n: deck.cards.length },
    { id: ids.deck, title: 'Integrals', lang: 'en', math: true, n: 1 });
  assert.match(deck.cards[0].question, /<span class="math">\\\(\\int_0\^1 x\\,dx\\\)<\/span>/);
  assert.equal(deck.cards[0].answer, renderMarkdown('$\\frac12$'));
  assert.match(deck.cards[0].explanation, /math display/);
  assert.equal(deck.cards[0].image, null);

  const frPage = fs.readFileSync(path.join(dir, `${ids.frDeck}-conjugaison.html`), 'utf8');
  assert.match(frPage, /<html lang="fr">/);
  assert.match(frPage, /data-prev>← Précédente<\/button>/);
  assert.match(frPage, /href="game.html">Jeu<\/a>/);
  assert.doesNotMatch(frPage, /<script[^>]*mathjax/);
  const frDeck = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'decks', `${ids.frDeck}.json`), 'utf8'));
  assert.deepEqual([frDeck.lang, frDeck.math, frDeck.cards[0].explanation], ['fr', false, '']);

  const tree = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'tree.json'), 'utf8'));
  assert.equal(tree.root, ids.root);
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  assert.equal(byId.size, 5);
  assert.deepEqual(byId.get(ids.root).children, [ids.maths, ids.fr]);
  assert.deepEqual(byId.get(ids.deck), { id: ids.deck, title: 'Integrals', kind: 'deck', lang: 'en', parent: ids.maths, cards: 1, page: `${ids.deck}-integrals.html` });
  assert.equal(byId.get(ids.fr).lang, 'fr');
  assert.doesNotMatch(JSON.stringify(tree), /int_0/);

  const game = fs.readFileSync(path.join(dir, 'game.html'), 'utf8');
  assert.match(game, /<div id="game"/);
  for (const f of ['labels.js', 'card-view.js', 'game-logic.js', 'game.js']) assert.match(game, new RegExp(`assets/${f}`));
  assert.match(game, /mathjax-config.js/);

  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data', 'cards.json'), 'utf8')),
    { [ids.deck]: [deck.cards[0].id], [ids.frDeck]: [frDeck.cards[0].id] });
  const mine = fs.readFileSync(path.join(dir, 'my-cards.html'), 'utf8');
  for (const f of ['labels.js', 'store.js', 'card-view.js', 'sync.js', 'my-cards.js']) assert.ok(mine.includes(`src="assets/${f}"`) && fs.existsSync(path.join(dir, 'assets', f)), f);
  assert.match(frPage, /href="my-cards.html">Mes cartes<\/a>/);
  for (const f of ['my-cards.html', 'search.html', 'stats.html', 'storage.html']) assert.match(fs.readFileSync(path.join(dir, f), 'utf8'), /<html lang="en">/, f);

  const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(index, /<footer class="muted"><a href="guide.html">User guide<\/a> · <a href="stats.html">Statistics for nerds<\/a><\/footer>/);
  assert.doesNotMatch(frPage, /stats\.html/); // on the main page only
  const stats = fs.readFileSync(path.join(dir, 'stats.html'), 'utf8');
  assert.match(stats, /generated, on 2026-01-02\./);
  const stat = (name) => new RegExp(`<dt>${name}</dt><dd>(.*?)</dd>`).exec(stats)?.[1];
  assert.deepEqual(['Decks', 'Cards', 'Pages', 'Decks by language', 'Sources', 'Images'].map(stat), ['2', '2', String(r.pages - 1), 'en (1), fr (1)', undefined, undefined]);
  const size = fs.readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f)).filter((f) => fs.statSync(f).isFile() && !f.endsWith('stats.html'))
    .reduce((n, f) => n + fs.statSync(f).size, 0);
  assert.equal(stat('Total size'), `${(size / 1000).toLocaleString('en', { maximumFractionDigits: 1 })} kB`);
  assert.doesNotMatch(index, /deck.js/);
  for (const f of ['style.css', 'card-view.js', 'deck.js', 'search.js', 'game-logic.js', 'game.js', 'labels.js', 'mathjax-config.js']) {
    assert.ok(fs.existsSync(path.join(dir, 'assets', f)), f);
  }
  assert.match(fs.readFileSync(path.join(dir, 'assets', 'mathjax-config.js'), 'utf8'), /processHtmlClass/);
  assert.match(fs.readFileSync(path.join(dir, 'assets', 'labels.js'), 'utf8'), /"showAnswer": "Voir la réponse"/);
  assert.equal(code(() => exportSite(fc, dir)), 'EXPORT_DIR_NOT_EMPTY');
  assert.equal(code(() => exportSite(new FlashcardsTree(':memory:'), path.join(dir, 'x'))), 'EMPTY_TREE');
});

test('bin/publish: refuses uncommitted data, force-pushes a single orphan commit, removes the temporary folder', () => {
  const base = tmp('fc-publish-');
  const remote = path.join(base, 'remote.git');
  const repo = path.join(base, 'repo');
  git(base, 'init', '-q', '--bare', remote);
  for (const d of ['bin', 'svg', 'scenes']) fs.mkdirSync(path.join(repo, d), { recursive: true });
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  git(repo, 'remote', 'add', 'origin', remote);
  const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin');
  fs.copyFileSync(path.join(bin, 'publish'), path.join(repo, 'bin', 'publish'));
  fs.writeFileSync(path.join(repo, 'bin', 'fc.js'), `import ${JSON.stringify(path.join(bin, 'fc.js'))};\n`);
  const dbFile = path.join(repo, 'data', 'flashcards.db');
  const env = { ...process.env, FC_NODE: process.execPath, FC_DB: dbFile, FC_SVG_DIR: path.join(repo, 'svg'), FC_SCENE_DIR: path.join(repo, 'scenes') };
  const publish = (...args) => {
    const r = spawnSync('bash', [path.join(repo, 'bin', 'publish'), ...args], { env, encoding: 'utf8' });
    return r.status === 0 ? 'ok' : r.stderr.trim().split('\n').pop();
  };
  const fc = new FlashcardsTree(dbFile);
  sample(fc);

  assert.match(publish(), /^DB_NOT_COMMITTED/);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'db');

  assert.equal(publish('--dry-run'), 'ok');
  assert.throws(() => git(remote, 'rev-parse', '--verify', 'gh-pages'));

  assert.equal(publish(), 'ok');
  assert.equal(git(remote, 'rev-list', '--count', 'gh-pages'), '1');
  assert.match(git(remote, 'ls-tree', '--name-only', 'gh-pages'), /index\.html/);
  assert.equal(git(remote, 'log', '-1', '--format=%s', 'gh-pages'), `Publish flashcards from ${git(repo, 'rev-parse', 'HEAD').slice(0, 12)}`);

  // changes not committed: refused
  fc.addCards(fc.findByTags(['calculus'])[0].id, [{ question: 'q', short_answer: 'a' }]);
  assert.match(publish(), /^DB_UNCOMMITTED/);
  git(repo, 'commit', '-q', '-am', 'more');
  for (const [dir, error] of [['svg', /^SVG_UNCOMMITTED/], ['scenes', /^SCENES_UNCOMMITTED/]]) {
    const file = path.join(repo, dir, 'note.txt');
    fs.writeFileSync(file, 'x');
    assert.match(publish(), error);
    fs.rmSync(file);
  }
  assert.equal(publish(), 'ok');
  assert.equal(git(remote, 'rev-list', '--count', 'gh-pages'), '1'); // still one orphan commit
  assert.match(publish('--remote', 'nope'), /^GIT_FAILED/);
  assert.match(publish('--branch', '-x'), /^INVALID_INPUT/);
  assert.deepEqual(fs.readdirSync(path.join(repo, 'work')), []);
  fc.close();
  fs.rmSync(base, { recursive: true, force: true });
});
