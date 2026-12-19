// Static site generator: one HTML page per node, from the database, into a folder.
//   index.html                the root category
//   <id>-<slug>.html          every other node (flat, so that every link is relative)
//   assets/style.css          the knowledge-tree-base palette (server/site/style.css)
//   assets/mathjax-config.js  shared/mathjax-config.js, for MathJax from its CDN
//   .nojekyll                 GitHub Pages serves the files as they are
//   assets/deck.js            one card at a time on deck pages (server/site/deck.js)
//   svg/<card id>.svg         card illustrations (svg/ of the project, see svg_images.md), shown
//                             with <img> under the explanation; ?v=<content hash> busts caches
// Plain browsing: categories list their children. A deck page shows one card at a time with
// Previous / Next (also the arrow keys; Next on the last card goes back to the first): first
// the question, one click reveals the short answer, another the explanation. Without
// JavaScript, every card is shown in full.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FcError } from './db.js';
import { hasMath, renderMarkdown } from '../shared/render.js';
import { labels } from '../shared/labels.js';
import { MATHJAX_URL, mathjaxConfig } from '../shared/mathjax-config.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function slugify(title) {
  return String(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'node';
}

export function pageName(node, rootId) {
  return node.id === rootId ? 'index.html' : `${node.id}-${slugify(node.title)}.html`;
}

function page({ lang, title, siteTitle, body, math, deck }) {
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title === siteTitle ? title : `${title} · ${siteTitle}`)}</title>
<link rel="stylesheet" href="assets/style.css">
${deck ? '<script>document.documentElement.classList.add(\'js\')</script>\n<script defer src="assets/deck.js"></script>\n' : ''}${math ? `<script src="assets/mathjax-config.js"></script>\n<script defer src="${MATHJAX_URL}"></script>\n` : ''}</head>
<body>
<header><a class="site" href="index.html">${esc(siteTitle)}</a></header>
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
      if (node.cards.length) {
        parts.push(`<div class="deck-nav" hidden>
<button type="button" class="nav prev" data-prev>← ${esc(L.previous)}</button>
<span class="position" data-position aria-live="polite"></span>
<button type="button" class="nav next" data-next>${esc(L.next)} →</button>
</div>`);
      }
      parts.push(`<ol class="cards">${node.cards.map((c) => {
        texts.push(c.question, c.short_answer, c.explanation);
        const image = fc.readImage(c.id);
        if (image) {
          fs.mkdirSync(path.join(target, 'svg'), { recursive: true });
          fs.writeFileSync(path.join(target, 'svg', `${c.id}.svg`), image.svg);
          imageTotal += 1;
        }
        const img = image ? `<img class="card-image" src="svg/${c.id}.svg?v=${image.version}" alt="${esc(image.title)}">` : '';
        return `<li class="card" id="card-${c.id}">
<div class="question">${renderMarkdown(c.question)}</div>
<button type="button" class="reveal" data-reveal="answer">${esc(L.showAnswer)}</button>
<div class="answer">${renderMarkdown(c.short_answer)}</div>
${c.explanation || img ? `<button type="button" class="reveal" data-reveal="explanation">${esc(L.showExplanation)}</button>
<div class="explanation"><h3>${esc(L.explanation)}</h3>${renderMarkdown(c.explanation)}${img}</div>\n` : ''}</li>`;
      }).join('\n')}</ol>`);
    }

    const links = node.links_out.filter((l) => nodes.has(l.id));
    if (links.length) {
      parts.push(`<section class="see-also"><h2>${esc(L.seeAlso)}</h2><ul>${links.map((l) =>
        `<li><a href="${href(l.id)}">${esc(l.title)}</a>${l.note ? ` <span class="muted">— ${esc(l.note)}</span>` : ''}</li>`).join('')}</ul></section>`);
    }
    parts.push(`<footer class="muted">${esc(L.generated)} ${date}</footer>`);

    fs.writeFileSync(path.join(target, href(node.id)), page({
      lang: node.lang, title: node.title, siteTitle: root.title, body: parts.join('\n'), math: texts.some(hasMath), deck: node.kind === 'deck' && node.cards.length > 0,
    }));
  }

  for (const f of ['style.css', 'deck.js']) fs.copyFileSync(path.join(HERE, 'site', f), path.join(target, 'assets', f));
  fs.writeFileSync(path.join(target, 'assets', 'mathjax-config.js'), `window.MathJax = ${JSON.stringify(mathjaxConfig, null, 2)};\n`);
  fs.writeFileSync(path.join(target, '.nojekyll'), '');
  return { dir: target, pages: nodes.size, decks: [...nodes.values()].filter((n) => n.kind === 'deck').length, cards: cardTotal, images: imageTotal };
}
