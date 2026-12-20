// Static site generator: one HTML page per node, from the database, into a folder.
//   index.html                the root category
//   <id>-<slug>.html          every other node (flat, so that every link is relative)
//   game.html                 the game mode (several players, random decks; server/site/game.js)
//   data/tree.json            the outline of the tree: every node, with its card count, no cards
//   data/decks/<id>.json      the cards of a deck, rendered to HTML: the only copy of the cards
//                             on the site, loaded on demand by deck pages and the game
//   assets/style.css          the knowledge-tree-base palette (server/site/style.css)
//   assets/mathjax-config.js  shared/mathjax-config.js, for MathJax from its CDN
//   assets/labels.js          shared/labels.js, the interface words by language
//   assets/card-view.js       builds a card (question, reveals, answer, explanation) from its JSON
//   assets/deck.js            deck pages: loads the deck's JSON, one card at a time
//   assets/game-logic.js      the rules of the game, without the DOM (tested in test/game.test.js)
//   assets/game.js            the game's screens
//   .nojekyll                 GitHub Pages serves the files as they are
//   svg/<card id>[-q|-a].svg  card images (svg/ of the project, see svg_images.md), shown
//                             with <img> under the explanation; ?v=<content hash> busts caches
// Plain browsing: categories list their children. A deck page shows one card at a time with
// Previous / Next (also the arrow keys; Next on the last card goes back to the first): first
// the question, one click reveals the short answer, another the explanation. The cards are
// fetched from data/decks/<id>.json, so the site needs JavaScript and an HTTP server (not file://)
// to show them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FcError } from './db.js';
import { hasMath, renderMarkdown } from '../shared/render.js';
import { LABELS, labels } from '../shared/labels.js';
import { MATHJAX_URL, mathjaxConfig } from '../shared/mathjax-config.js';
import { imageKey, SLOTS } from '../shared/svg-image.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function slugify(title) {
  return String(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'node';
}

export function pageName(node, rootId) {
  return node.id === rootId ? 'index.html' : `${node.id}-${slugify(node.title)}.html`;
}

function page({ lang, title, siteTitle, body, math, scripts = [] }) {
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title === siteTitle ? title : `${title} · ${siteTitle}`)}</title>
<link rel="stylesheet" href="assets/style.css">
${scripts.length ? `<script>document.documentElement.classList.add('js')</script>\n${scripts.map((f) => `<script defer src="assets/${f}"></script>\n`).join('')}` : ''}${math ? `<script src="assets/mathjax-config.js"></script>\n<script defer src="${MATHJAX_URL}"></script>\n` : ''}</head>
<body>
<header><a class="site" href="index.html">${esc(siteTitle)}</a><a class="game-link" href="game.html">${esc(labels(lang).game)}</a></header>
<main>
${body}
</main>
</body>
</html>
`;
}

/** Write the site into `dir` (created; must be empty if it exists). */
export function exportSite(fc, dir, { now = new Date() } = {}) {
  const root = fc.root();
  if (!root) throw new FcError('EMPTY_TREE', 'the tree is empty: nothing to export');
  const target = path.resolve(dir);
  if (fs.existsSync(target) && fs.readdirSync(target).length) {
    throw new FcError('EXPORT_DIR_NOT_EMPTY', `${target} is not empty`);
  }
  fs.mkdirSync(path.join(target, 'assets'), { recursive: true });

  const ids = [root.id, ...fc.descendantIds(root.id)];
  const nodes = new Map(ids.map((id) => [id, fc.getNode(id)]));
  const href = (id) => pageName(nodes.get(id), root.id);
  const date = now.toISOString().slice(0, 10);
  let cardTotal = 0;
  let imageTotal = 0;

  for (const node of nodes.values()) {
    const L = labels(node.lang);
    const texts = [node.description];
    let cardMath = false; // MathJax on a deck page whose cards have maths, loaded later from JSON
    const parts = [];
    if (node.path.length > 1) {
      parts.push(`<nav class="breadcrumb">${node.path.slice(0, -1)
        .map((p) => `<a href="${href(p.id)}">${esc(p.title)}</a>`).join(' › ')}</nav>`);
    }
    parts.push(`<h1>${esc(node.title)}</h1>`);
    if (node.kind === 'deck' && node.tags.length) {
      parts.push(`<div class="tags">${node.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`);
    }
    if (node.description) parts.push(`<div class="description">${renderMarkdown(node.description)}</div>`);

    if (node.kind === 'category') {
      if (!node.children.length) parts.push(`<p class="muted">${esc(L.emptyCategory)}</p>`);
      else {
        parts.push(`<ul class="children">${node.children.map((c) => {
          const meta = c.kind === 'deck'
            ? `${c.card_count} ${c.card_count === 1 ? labels(c.lang).card : labels(c.lang).cards}`
            : '';
          return `<li class="${c.kind}"><a href="${href(c.id)}" lang="${esc(c.lang)}">${esc(c.title)}</a>` +
            `${meta ? ` <span class="muted">${esc(meta)}</span>` : ''}</li>`;
        }).join('\n')}</ul>`);
      }
    } else {
      cardTotal += node.cards.length;
      if (!node.cards.length) parts.push(`<p class="muted">${esc(L.emptyDeck)}</p>`);
      else {
        parts.push(`<div class="deck-nav" hidden>
<button type="button" class="nav prev" data-prev>← ${esc(L.previous)}</button>
<span class="position" data-position aria-live="polite"></span>
<button type="button" class="nav next" data-next>${esc(L.next)} →</button>
</div>
<p class="muted deck-status" data-status hidden></p>
<noscript><p class="muted">${esc(L.needsJs)}</p></noscript>
<ol class="cards" data-src="data/decks/${node.id}.json"></ol>`);
      }
      const cards = node.cards.map((c) => {
        // one image per slot at most: svg/<id>-q.svg, svg/<id>-a.svg, svg/<id>.svg (svg_images.md)
        const images = {};
        for (const slot of Object.keys(SLOTS)) {
          const image = fc.readImage(c.id, slot);
          if (!image) continue;
          const name = `${imageKey(c.id, slot)}.svg`;
          fs.mkdirSync(path.join(target, 'svg'), { recursive: true });
          fs.writeFileSync(path.join(target, 'svg', name), image.svg);
          imageTotal += 1;
          images[slot] = { src: `svg/${name}?v=${image.version}`, alt: image.title };
        }
        return {
          id: c.id,
          question: renderMarkdown(c.question),
          answer: renderMarkdown(c.short_answer),
          explanation: c.explanation ? renderMarkdown(c.explanation) : '',
          question_image: images.question ?? null,
          answer_image: images.answer ?? null,
          image: images.explanation ?? null,
        };
      });
      cardMath = node.cards.some((c) => [c.question, c.short_answer, c.explanation].some(hasMath));
      fs.mkdirSync(path.join(target, 'data', 'decks'), { recursive: true });
      fs.writeFileSync(path.join(target, 'data', 'decks', `${node.id}.json`),
        JSON.stringify({ id: node.id, title: node.title, lang: node.lang, math: cardMath, cards }));
    }

    const links = node.links_out.filter((l) => nodes.has(l.id));
    if (links.length) {
      parts.push(`<section class="see-also"><h2>${esc(L.seeAlso)}</h2><ul>${links.map((l) =>
        `<li><a href="${href(l.id)}">${esc(l.title)}</a>${l.note ? ` <span class="muted">— ${esc(l.note)}</span>` : ''}</li>`).join('')}</ul></section>`);
    }
    parts.push(`<footer class="muted">${esc(L.generated)} ${date}</footer>`);

    fs.writeFileSync(path.join(target, href(node.id)), page({
      lang: node.lang, title: node.title, siteTitle: root.title, body: parts.join('\n'), math: cardMath || texts.some(hasMath),
      scripts: node.kind === 'deck' && node.cards.length ? ['labels.js', 'card-view.js', 'deck.js'] : [],
    }));
  }

  // the outline of the tree, for the game: every node, no cards
  const tree = {
    root: root.id,
    title: root.title,
    nodes: [...nodes.values()].map((n) => ({
      id: n.id, title: n.title, kind: n.kind, lang: n.lang, parent: n.parent_id ?? null,
      ...(n.kind === 'category' ? { children: n.children.map((c) => c.id) } : { cards: n.cards.length }),
      page: href(n.id),
    })),
  };
  fs.mkdirSync(path.join(target, 'data'), { recursive: true });
  fs.writeFileSync(path.join(target, 'data', 'tree.json'), JSON.stringify(tree));
  fs.writeFileSync(path.join(target, 'game.html'), page({
    lang: 'en', title: 'Game', siteTitle: root.title, math: true,
    scripts: ['labels.js', 'card-view.js', 'game-logic.js', 'game.js'],
    body: `<h1>Game</h1>
<div id="game" class="game"><p class="muted">Loading the tree…</p></div>
<noscript><p class="muted">The game needs JavaScript.</p></noscript>`,
  }));

  for (const f of ['style.css', 'card-view.js', 'deck.js', 'game-logic.js', 'game.js']) {
    fs.copyFileSync(path.join(HERE, 'site', f), path.join(target, 'assets', f));
  }
  fs.writeFileSync(path.join(target, 'assets', 'mathjax-config.js'), `window.MathJax = ${JSON.stringify(mathjaxConfig, null, 2)};\n`);
  fs.writeFileSync(path.join(target, 'assets', 'labels.js'), `window.FC_LABELS = ${JSON.stringify(LABELS, null, 2)};\n`);
  fs.writeFileSync(path.join(target, '.nojekyll'), '');
  return { dir: target, pages: nodes.size + 1, decks: [...nodes.values()].filter((n) => n.kind === 'deck').length, cards: cardTotal, images: imageTotal };
}
