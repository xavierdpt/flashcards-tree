// Static site generator: one HTML page per node, from the database, into a folder.
//   index.html                the root category
//   <id>-<slug>.html          every other node (flat, so that every link is relative)
//   game.html                 the game mode (several players, random decks; server/site/game.js)
//   references.html           every cited source (references.md), by type of publisher, subject and
//                             publisher, with the cards citing it, their stance and justification;
//                             linked from the header and from the cards
//   search.html               the card search, with its filters; linked from the header, and from every
//                             other category and deck page for its subtree (?in=<id>)
//   my-cards.html             what the reader keeps in the browser: bookmark folders, cards disagreed
//                             with, notes and flags, and their export to JSON; linked from the header
//   storage.html              what takes room in the browser's storage, and removing it (assets/storage.js);
//                             linked from my-cards.html and from the messages of a full storage
//   stats.html                the number of everything and the size of things (server/stats.js); linked
//                             at the bottom of the main page
//   guide.html, guide-<page>.html  the user guide (docs/, server/guide.js); linked at the bottom of
//                             every page and from the labels of the cards
//   log.html                  the last entries of the fact-checking log (server/check-log.js), from
//                             data/check-log.json; linked from the main page, the guide and the cards
//   data/tree.json            the outline of the tree: every node, with its card count, no cards
//   data/cards.json           the card ids of every deck, for the game (the cards to leave out)
//   data/search.json          the search index: the outline and the question of every card, loaded by
//                             the first search
//   data/decks/<id>.json      the cards of a deck, rendered to HTML: the only copy of the cards
//                             on the site, loaded on demand by deck pages and the game
//   assets/style.css          the knowledge-tree-base palette (server/site/style.css)
//   assets/mathjax-config.js  shared/mathjax-config.js, for MathJax from its CDN
//   assets/labels.js          shared/labels.js, the interface words by language
//   assets/store.js           what is kept in localStorage, without the DOM (tested in test/store.test.js)
//   assets/my-cards.js        my-cards.html
//   assets/sync.js            its export to a file and import, to move everything to another device
//                             (tested in test/sync.test.js)
//   assets/card-view.js       builds a card (question, reveals, answer, explanation) from its JSON
//   assets/deck.js            deck pages: loads the deck's JSON, one card at a time
//   assets/search.js          the card search (search.html)
//   assets/references.js      references.html: the filter, and unfolding the source linked to
//   assets/game-logic.js      the rules of the game, without the DOM (tested in test/game.test.js)
//   assets/game.js            the game's screens
//   .nojekyll                 GitHub Pages serves the files as they are
//   svg/<card id>[-q|-a].svg  card images (svg/ of the project, see svg_images.md), shown
//                             with <img> under the explanation; ?v=<content hash> busts caches
//   scenes/<card id>.js       3D scenes (three_scenes.md), run by assets/scene-view.js with
//                             assets/three.js, both loaded only when a scene is on screen
// Plain browsing: categories list their children. A deck page shows one card at a time with
// Previous / Next (also the arrow keys; Next on the last card goes back to the first): first
// the question, one click reveals the short answer, another the explanation. The cards are
// fetched from data/decks/<id>.json, so the site needs JavaScript and an HTTP server (not file://)
// to show them.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FcError, VENUE_CATEGORIES, VENUE_TYPES } from './db.js';
import { hasMath, renderMarkdown } from '../shared/render.js';
import { LABELS, labels } from '../shared/labels.js';
import { MATHJAX_URL, mathjaxConfig } from '../shared/mathjax-config.js';
import { imageKey, SLOTS } from '../shared/svg-image.js';
import { threeBundle } from '../shared/scene.js';
import { EVIDENCE } from '../shared/evidence.js';
import { statsBody, statsText } from './stats.js';
import { logText, publishedLog } from './check-log.js';
import { guidePages, MEDICAL_ROOT } from './guide.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function slugify(title) {
  return String(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'node';
}

export function pageName(node, rootId) {
  return node.id === rootId ? 'index.html' : `${node.id}-${slugify(node.title)}.html`;
}

/** A source as cited, casually: venue, linked title, year. */
export function citeHtml(src) {
  const title = `<a href="${esc(src.url)}" rel="noopener">${esc(src.title)}</a>`;
  return [src.venue ? esc(src.venue) : '', title, src.year ?? ''].filter((x) => x !== '').join(', ');
}

/** For sorting venues: "The Lancet" goes with the L. */
const venueKey = (name) => name.replace(/^the /i, '');

/**
 * The sources of references.html: sections by type of venue, the journals divided by subject, then
 * one folded row per venue holding its sources, newest first (those without a year last).
 * `sourceHtml` writes one source. A venue without a type is under "other".
 */
function sourcesByVenue(sources, venues, L, sourceHtml) {
  const info = new Map(venues.map((v) => [v.name, v]));
  const groups = new Map(); // "type/category" -> venue -> sources
  for (const src of sources) {
    const v = info.get(src.venue);
    const type = v?.type ?? 'other';
    const key = `${type}/${type === 'journal' ? v.category ?? '' : ''}`;
    if (!groups.has(key)) groups.set(key, new Map());
    const g = groups.get(key);
    if (!g.has(src.venue)) g.set(src.venue, []);
    g.get(src.venue).push(src);
  }
  const count = (gs) => gs.reduce((n, g) => n + [...g.values()].reduce((m, list) => m + list.length, 0), 0);
  const rows = (g) => [...g.entries()]
    .sort(([a], [b]) => (a === '') - (b === '') || venueKey(a).localeCompare(venueKey(b), 'en'))
    .map(([name, list]) => `<details class="venue"><summary><span class="venue-name">${esc(name || L.noVenue)}</span> ` +
      `<span class="count">${list.length}</span></summary>\n<ul class="sources">${[...list]
        .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title, 'en')).map(sourceHtml).join('\n')}</ul></details>`).join('\n');
  const toc = [];
  const sections = [];
  const link = (id, title, n) => `<a href="#${id}">${esc(title)}</a> <span class="count">${n}</span>`;
  for (const type of VENUE_TYPES) {
    const cats = (type === 'journal' ? [...VENUE_CATEGORIES, ''] : ['']).filter((c) => groups.has(`${type}/${c}`));
    if (!cats.length) continue;
    const of = (c) => groups.get(`${type}/${c}`);
    const title = L.venueTypes[type];
    const catId = (c) => `subject-${c || 'other'}`;
    toc.push(`<li>${link(`type-${type}`, title, count(cats.map(of)))}${type === 'journal'
      ? `<ul>${cats.map((c) => `<li>${link(catId(c), L.venueCategories[c], count([of(c)]))}</li>`).join('')}</ul>` : ''}</li>`);
    sections.push(`<section class="venue-type" id="type-${type}"><h2>${esc(title)}</h2>\n${type === 'journal'
      ? cats.map((c) => `<section class="venue-subject" id="${catId(c)}"><h3>${esc(L.venueCategories[c])}</h3>\n${rows(of(c))}</section>`).join('\n')
      : rows(of(''))}</section>`);
  }
  return `<nav class="sources-toc"><ul>${toc.join('')}</ul></nav>
<form class="sources-filter" role="search"><input type="search" aria-label="${esc(L.filterSources)}" placeholder="${esc(L.filterSources)}">
${evidenceMenus(L)}
<span class="muted" role="status"></span></form>
${sections.join('\n')}`;
}

/** Whether the site labels a card "to be fact-checked": marked so, or edited since its fact check. */
const needsCheck = (card) => Boolean(card.to_check || card.fact_check?.stale);

/** Whether a card is fact-checked (a verdict needs at least one reference) and unchanged since. */
const isChecked = (card) => Boolean(card.fact_check && !needsCheck(card));

/** Whether the code of a card was run, and the card is unchanged since. */
const isTested = (card) => Boolean(card.software_check && !card.software_check.stale);

/** The labels of the cards: labels().states. A card without one gives no signal: nobody reviewed it yet. */
const STATES = ['checked', 'to_check', 'no_check'];

function page({ lang, title, siteTitle, body, math, scripts = [], refs = false }) {
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title === siteTitle ? title : `${title} · ${siteTitle}`)}</title>
<link rel="stylesheet" href="assets/style.css">
${scripts.length ? `<script>document.documentElement.classList.add('js')</script>\n${scripts.map((f) => `<script defer src="assets/${f}"></script>\n`).join('')}` : ''}${math ? `<script src="assets/mathjax-config.js"></script>\n<script defer src="${MATHJAX_URL}"></script>\n` : ''}</head>
<body>
<header><a class="site" href="index.html">${esc(siteTitle)}</a><nav class="header-links"><a class="page-link" href="search.html">${esc(labels(lang).search)}</a><a class="page-link" href="my-cards.html">${esc(labels(lang).myCards)}</a>${refs ? `<a class="page-link" href="references.html">${esc(labels(lang).references)}</a>` : ''}<a class="game-link" href="game.html">${esc(labels(lang).game)}</a></nav></header>
<main>
${body}
</main>
</body>
</html>
`;
}

/** The search index (data/search.json): the nodes, and every card in tree order with its question,
 * and its question_text when it is handwritten or the question has maths (otherwise the page gets the
 * same text from the HTML, and the index stays small), and what the filters need: image, scene, checked,
 * and the version when it is not 1. */
function searchIndex(fc, nodes, rootId, href) {
  const cards = [];
  const visit = (node) => {
    if (node.kind === 'category') for (const c of node.children) visit(nodes.get(c.id));
    else {
      const checked = new Set(node.cards.filter(isChecked).map((c) => c.id));
      const tested = new Set(node.cards.filter(isTested).map((c) => c.id));
      for (const c of fc.cardsOf(node.id)) {
        cards.push({
          id: c.id, deck: node.id, question: renderMarkdown(c.question).trim(),
          ...(c.question_text_custom || hasMath(c.question) ? { text: c.question_text } : {}),
          ...(Object.keys(SLOTS).some((slot) => fc.readImage(c.id, slot)) ? { image: true } : {}),
          ...(fc.readScene(c.id) ? { scene: true } : {}),
          ...(checked.has(c.id) ? { checked: true } : {}),
          ...(tested.has(c.id) ? { tested: true } : {}),
          ...(c.version > 1 ? { version: c.version } : {}),
        });
      }
    }
  };
  visit(nodes.get(rootId));
  return {
    nodes: [...nodes.values()].map((n) => ({ id: n.id, title: n.title, parent: n.parent_id ?? null, lang: n.lang, page: href(n.id) })),
    cards,
  };
}

/** The body of search.html; data-bytes is the size of the index, for the progress bar. */
/** The menus of references.html on what the documents study: see site/evidence.js. */
const evidenceMenus = (L) => `<div class="evidence-filters"><span>${esc(L.evidence)}</span> ${EVIDENCE.map((e) => `<label>${esc(L.evidenceNames[e])} ` +
  `<select data-evidence="${e}"><option value="">${esc(L.evidenceAny)}</option><option value="with">${esc(L.evidenceWith)}</option>` +
  `<option value="without">${esc(L.evidenceWithout)}</option></select></label>`).join(' ')} <label><input type="checkbox" data-unclassified> ${esc(L.onlyNotClassified)}</label></div>`;

/** What a document studies, as a label. */
const subjectsText = (subjects, L) => subjects.map((s) => L.subjects[s]).join(' + ');

function searchBody(root, L, index) {
  const filter = (name, text) => `<label><input type="checkbox" data-filter="${name}"> ${esc(text)}</label>`;
  return `<h1>${esc(L.search)}</h1>
<p class="search-scope" hidden>${esc(L.searchWithin)} <a data-scope></a> · <a href="search.html" data-all>${esc(L.searchAll)}</a></p>
<noscript><p class="muted">${esc(L.needsJs)}</p></noscript>
<form class="search" role="search" data-root="${root.id}" data-src="data/search.json?v=${index.version}" data-bytes="${index.bytes}" data-mathjax="${MATHJAX_URL}">
<input type="search" aria-label="${esc(L.searchQuestions)}" placeholder="${esc(L.searchQuestions)}">
<button type="submit" class="btn primary">${esc(L.search)}</button>
<div class="search-filters">
${[filter('media', L.searchMedia), filter('checked', L.searchChecked), filter('tested', L.searchTested), filter('bookmarked', L.searchBookmarked), filter('disagreed', L.searchDisagreed), filter('updated', L.searchUpdated), filter('noted', L.searchNoted), filter('flagged', L.searchFlagged)].join('\n')}
</div>
</form>
<div class="search-loading" hidden><progress max="1" value="0" aria-label="${esc(L.searchLoading)}"></progress><span class="muted">${esc(L.searchLoading)} <span data-percent></span></span></div>
<p class="search-status muted" role="status"></p>
<div class="search-results"></div>`;
}

/** The bottom of every page: the user guide, and `more`. */
const footer = (L, more = '') => `<footer class="muted"><a href="guide.html">${esc(L.guide)}</a>${more}</footer>`;

/** The quotes of a citation, as card-view.js shows them; the words are those of the source, whatever the language of the page. */
function quotesHtml(quotes, L) {
  if (!quotes) return '';
  return `<div class="quotes">${quotes.map((q) => `<blockquote><q>${esc(q.start)}${q.end ? ` <span class="cut">[…]</span> ${esc(q.end)}` : ''}</q> ` +
    `<cite>${esc([L.quoteOrigins[q.origin], q.locator, q.end && `${q.length} ${L.characters}`].filter(Boolean).join(', '))}</cite></blockquote>`).join('')}</div>`;
}

/** Write the site into `dir` (created; must be empty if it exists). */
export function exportSite(fc, dir, { now = new Date() } = {}) {
  const root = fc.root();
  if (!root) throw new FcError('EMPTY_TREE', 'the tree is empty: nothing to export');
  const unsynced = fc.mediaChanges();
  if (unsynced.length) {
    throw new FcError('MEDIA_NOT_SYNCED', `the images or 3D scenes of card(s) ${unsynced.join(', ')} changed and their versions were ` +
      'not raised: run sync_media, and commit the database');
  }
  const target = path.resolve(dir);
  if (fs.existsSync(target) && fs.readdirSync(target).length) {
    throw new FcError('EXPORT_DIR_NOT_EMPTY', `${target} is not empty`);
  }
  fs.mkdirSync(path.join(target, 'assets'), { recursive: true });

  const ids = [root.id, ...fc.descendantIds(root.id)];
  const nodes = new Map(ids.map((id) => [id, fc.getNode(id)]));
  const href = (id) => pageName(nodes.get(id), root.id);
  const date = now.toISOString().slice(0, 10);
  const adviceTexts = new Map(fc.listAdvice().map((k) => [k.code, k.texts]));
  const adviceText = (kind, lang) => { const t = adviceTexts.get(kind); return t[lang] ?? t[lang.split('-')[0]] ?? t.en; };
  /** One of STATES, or null. */
  const stateOf = (card) => {
    if (isChecked(card)) return 'checked';
    if (needsCheck(card) || card.citations?.length) return 'to_check'; // cited without a verdict: under way
    return card.no_source ? 'no_check' : null;
  };
  let cardTotal = 0;
  let imageTotal = 0;
  let sceneTotal = 0;
  // bibliographic references (references.md): only the sources some card cites
  const sources = fc.findSources('', Number.MAX_SAFE_INTEGER, { includeCards: true }).filter((s) => s.cards.length);
  const refs = sources.length > 0;
  const refsOf = new Map();
  for (const src of sources) {
    for (const c of src.cards) {
      if (!nodes.has(c.deck_id)) continue;
      if (!refsOf.has(c.card_id)) refsOf.set(c.card_id, []);
      refsOf.get(c.card_id).push({
        source: src.id, stance: c.stance, cite: citeHtml(src), ...(src.subjects ? { subjects: src.subjects } : {}),
        justification: renderMarkdown(c.justification), locator: c.locator || '',
        ...(c.quotes ? { quotes: c.quotes } : {}),
      });
    }
  }
  // the log of the fact-checking, and the cards that have a history in it
  const deckOf = new Map([...nodes.values()].flatMap((n) => (n.cards ?? []).map((c) => [c.id, n.id])));
  const cardHref = (id) => (deckOf.has(id) ? `${href(deckOf.get(id))}#card-${id}` : null);
  const titles = new Map(sources.map((s) => [s.id, s.title]));
  const questionText = fc.db.prepare('SELECT question_text FROM cards WHERE id = ?').pluck();
  const log = publishedLog(fc, {
    href: cardHref, sourceTitle: (id) => titles.get(id),
    questionOf: (id) => questionText.get(id),
  });
  const logged = new Set(log.map((e) => e.card));
  const searchJson = JSON.stringify(searchIndex(fc, nodes, root.id, href));
  const search = { bytes: Buffer.byteLength(searchJson), version: createHash('sha256').update(searchJson).digest('hex').slice(0, 10) };
  fs.mkdirSync(path.join(target, 'data'), { recursive: true });
  fs.writeFileSync(path.join(target, 'data', 'search.json'), searchJson);
  const stanceOrder = { supports: 0, nuances: 1, contradicts: 2 };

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

    if (node.id !== root.id) {
      parts.push(`<p class="search-here"><a href="search.html?in=${node.id}">${esc(L.searchIn)} ${esc(node.title)}</a></p>`);
    }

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
        const states = STATES.map((s) => [s, node.cards.filter((c) => stateOf(c) === s).length]).filter(([, n]) => n);
        const tested = node.cards.filter(isTested).length;
        if (tested) states.unshift(['tested', tested]);
        if (states.length) parts.push(`<p class="state-counts">${states.map(([s, n]) => `<span><span class="state state-${s}">${esc(L.states[s])}</span> ${n}</span>`).join(' ')}</p>`);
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
        const scene = fc.readScene(c.id);
        if (scene) {
          fs.mkdirSync(path.join(target, 'scenes'), { recursive: true });
          fs.writeFileSync(path.join(target, 'scenes', `${c.id}.js`), scene.source);
          sceneTotal += 1;
        }
        return {
          id: c.id,
          version: c.version,
          question: renderMarkdown(c.question),
          answer: renderMarkdown(c.short_answer),
          explanation: c.explanation ? renderMarkdown(c.explanation) : '',
          question_image: images.question ?? null,
          answer_image: images.answer ?? null,
          image: images.explanation ?? null,
          ...(scene ? { scene: { src: `scenes/${c.id}.js?v=${scene.version}`, title: scene.title } } : {}),
          ...(stateOf(c) ? { state: stateOf(c) } : {}),
          ...(c.advice?.length ? { advice: c.advice.map((k) => adviceText(k, node.lang)) } : {}),
          ...(isTested(c) ? { tested: { date: c.software_check.checked_at.slice(0, 10), environment: c.software_check.environment, program: c.software_check.program, output: c.software_check.output } } : {}),
          ...(isChecked(c) ? { checked_on: c.fact_check.checked_at.slice(0, 10) } : {}),
          ...(logged.has(c.id) ? { history: true } : {}),
          ...(c.facts ? { facts: c.facts.map((f) => ({
            // the site is public: it gives the number of the source, never its name
            text: renderMarkdown(f.text), source_id: f.source_id, ...(f.assessment ? { assessment: renderMarkdown(f.assessment) } : {}),
          })) } : {}),
          ...(refsOf.has(c.id) ? {
            references: refsOf.get(c.id).sort((a, b) => stanceOrder[a.stance] - stanceOrder[b.stance]),
          } : {}),
        };
      });
      cardMath = node.cards.some((c) => [c.question, c.short_answer, c.explanation].some(hasMath))
        || node.cards.some((c) => (c.facts ?? []).some((f) => hasMath(f.text) || hasMath(f.assessment ?? '')))
        || cards.some((c) => (c.references ?? []).some((r) => hasMath(r.justification)));
      fs.mkdirSync(path.join(target, 'data', 'decks'), { recursive: true });
      fs.writeFileSync(path.join(target, 'data', 'decks', `${node.id}.json`),
        JSON.stringify({ id: node.id, title: node.title, lang: node.lang, math: cardMath, cards }));
    }

    const links = node.links_out.filter((l) => nodes.has(l.id));
    if (links.length) {
      parts.push(`<section class="see-also"><h2>${esc(L.seeAlso)}</h2><ul>${links.map((l) =>
        `<li><a href="${href(l.id)}">${esc(l.title)}</a>${l.note ? ` <span class="muted">— ${esc(l.note)}</span>` : ''}</li>`).join('')}</ul></section>`);
    }
    if (node.path.some((p) => p.id === MEDICAL_ROOT)) {
      parts.push(`<p class="not-advice">${esc(L.notAdvice)} <a href="guide-limits.html">${esc(L.learnMore)}</a></p>`);
    }
    parts.push(footer(L, node.id === root.id ? `${log.length ? ` · <a href="log.html">${esc(logText(node.lang).title)}</a>` : ''} · <a href="stats.html">${esc(statsText(node.lang).link)}</a>` : ''));

    fs.writeFileSync(path.join(target, href(node.id)), page({
      lang: node.lang, title: node.title, siteTitle: root.title, body: parts.join('\n'), math: cardMath || texts.some(hasMath),
      scripts: node.kind === 'deck' && node.cards.length ? ['labels.js', 'store.js', 'card-view.js', 'deck.js'] : [], refs,
    }));
  }

  if (refs) {
    const L = labels(root.lang);
    const cardsHtml = (src) => src.cards.filter((c) => nodes.has(c.deck_id)).map((c) => {
      const deck = nodes.get(c.deck_id);
      return `<li lang="${esc(deck.lang)}"><span class="stance stance-${c.stance}">${esc(labels(deck.lang)[c.stance])}</span> ` +
        `<div class="cited-question">${renderMarkdown(c.question)}</div>` +
        `<a class="deck-path" href="${href(c.deck_id)}#card-${c.card_id}">${esc(c.deck)}</a>` +
        `<div class="justification">${renderMarkdown(c.justification)}${c.locator ? `<span class="muted locator">${esc(c.locator)}</span>` : ''}</div>${quotesHtml(c.quotes, labels(deck.lang))}</li>`;
    }).join('\n');
    const body = [`<h1>${esc(L.references)}</h1>`, `<p class="muted">${esc(L.referencesIntro)}</p>`,
      sourcesByVenue(sources, fc.listVenues(), L, (src) =>
        `<li class="source" id="source-${src.id}" data-subjects="${(src.subjects ?? []).join(' ')}"><div class="cite">${citeHtml({ ...src, venue: '' })} ` +
        `<span class="kind kind-${src.kind}">${esc(L.sourceKinds[src.kind])}</span>` +
        ` <span class="kind subjects${src.subjects ? '' : ' unclassified'}">${esc(src.subjects ? subjectsText(src.subjects, L) : L.notClassified)}</span>` +
        `${L.sourceAccess[src.access] ? ` <span class="kind access">${esc(L.sourceAccess[src.access])}</span>` : ''}</div>` +
        `${src.authors ? `<div class="authors muted">${esc(src.authors)}</div>` : ''}` +
        `<div class="muted">${esc(L.citedBy)} ${src.cards.length} ${src.cards.length === 1 ? L.card : L.cards}</div>` +
        `<ul class="citations">${cardsHtml(src)}</ul></li>`),
      footer(L)].join('\n');
    fs.writeFileSync(path.join(target, 'references.html'), page({
      lang: root.lang, title: L.references, siteTitle: root.title, body, refs,
      scripts: ['labels.js', 'evidence.js', 'references.js'],
      math: sources.some((src) => src.cards.some((c) => hasMath(c.justification) || hasMath(c.question))),
    }));
  }

  {
    const L = labels(root.lang);
    fs.writeFileSync(path.join(target, 'search.html'), page({
      lang: root.lang, title: L.search, siteTitle: root.title, refs, scripts: ['labels.js', 'store.js', 'card-view.js', 'search.js'],
      body: `${searchBody(root, L, search)}\n${footer(L)}`,
    }));
    fs.writeFileSync(path.join(target, 'my-cards.html'), page({
      lang: root.lang, title: L.myCards, siteTitle: root.title, refs, math: true,
      scripts: ['labels.js', 'store.js', 'card-view.js', 'sync.js', 'my-cards.js'],
      body: `<h1>${esc(L.myCards)}</h1>\n<p class="muted">${esc(L.myCardsIntro)}</p>\n<noscript><p class="muted">${esc(L.needsJs)}</p></noscript>
<div id="my-cards" data-src="data/search.json?v=${search.version}"></div>\n${footer(L)}`,
    }));
    fs.writeFileSync(path.join(target, 'storage.html'), page({
      lang: root.lang, title: L.storagePage, siteTitle: root.title, refs, math: true,
      scripts: ['labels.js', 'store.js', 'card-view.js', 'sync.js', 'storage.js'],
      body: `<p><a href="my-cards.html">← ${esc(L.myCards)}</a></p>\n<h1>${esc(L.storagePage)}</h1>\n<p class="muted">${esc(L.storageIntro)}</p>\n<noscript><p class="muted">${esc(L.needsJs)}</p></noscript>
<div id="storage" class="my-cards" data-src="data/search.json?v=${search.version}"></div>\n${footer(L)}`,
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
  fs.writeFileSync(path.join(target, 'data', 'tree.json'), JSON.stringify(tree));
  fs.writeFileSync(path.join(target, 'data', 'cards.json'), JSON.stringify(Object.fromEntries(
    [...nodes.values()].filter((n) => n.kind === 'deck').map((n) => [n.id, n.cards.map((c) => c.id)]))));
  fs.writeFileSync(path.join(target, 'game.html'), page({
    lang: 'en', title: 'Game', siteTitle: root.title, math: true, refs,
    scripts: ['labels.js', 'store.js', 'card-view.js', 'game-logic.js', 'game.js'],
    body: `<h1>Game</h1>
<div id="game" class="game"><p class="muted">Loading the tree…</p></div>
<noscript><p class="muted">The game needs JavaScript.</p></noscript>`,
  }));

  for (const f of ['style.css', 'store.js', 'card-view.js', 'sync.js', 'my-cards.js', 'storage.js', 'check-log.js', 'deck.js', 'evidence.js', 'search.js', 'references.js', 'game-logic.js', 'game.js']) {
    fs.copyFileSync(path.join(HERE, 'site', f), path.join(target, 'assets', f));
  }
  if (sceneTotal) {
    fs.copyFileSync(path.join(HERE, '..', 'shared', 'scene-view.js'), path.join(target, 'assets', 'scene-view.js'));
    fs.writeFileSync(path.join(target, 'assets', 'three.js'), threeBundle());
  }
  fs.writeFileSync(path.join(target, 'assets', 'mathjax-config.js'), `window.MathJax = ${JSON.stringify(mathjaxConfig, null, 2)};\n`);
  fs.writeFileSync(path.join(target, 'assets', 'labels.js'), `window.FC_LABELS = ${JSON.stringify(LABELS, null, 2)};\n`);
  fs.writeFileSync(path.join(target, '.nojekyll'), '');
  { // the page is always there, since the guide links to it
    const L = labels(root.lang), T = logText(root.lang);
    const json = JSON.stringify({ labels: T, stances: { supports: L.supports, nuances: L.nuances, contradicts: L.contradicts }, entries: log });
    fs.writeFileSync(path.join(target, 'data', 'check-log.json'), json);
    const version = createHash('sha256').update(json).digest('hex').slice(0, 10);
    fs.writeFileSync(path.join(target, 'log.html'), page({
      lang: root.lang, title: T.title, siteTitle: root.title, refs, scripts: ['store.js', 'check-log.js'],
      body: `<h1>${esc(T.title)}</h1>\n<p class="muted">${esc(T.intro)}</p>\n${log.some((e) => e.reconstructed) ? `<p class="log-note">${esc(T.seeded)}</p>\n` : ''}` +
        `<p><a href="guide-control.html">${esc(L.guideMean)}</a></p>\n<noscript><p class="muted">${esc(L.needsJs)}</p></noscript>\n` +
        `<div id="check-log" data-src="data/check-log.json?v=${version}" data-error="${esc(T.error)}"></div>\n${footer(L)}`,
    }));
  }
  const guide = guidePages(esc, {
    cardHref,
  });
  for (const p of guide) {
    fs.writeFileSync(path.join(target, p.file), page({ lang: 'en', title: p.title, siteTitle: root.title, refs, body: `${p.body}\n${footer(labels('en'))}` }));
  }
  { // last: it measures the files written
    const L = labels(root.lang);
    fs.writeFileSync(path.join(target, 'stats.html'), page({
      lang: root.lang, title: statsText(root.lang).title, siteTitle: root.title, refs,
      body: `${statsBody(fc, { lang: root.lang, date, nodes, sources, href, dir: target, esc, isChecked, needsCheck, stateOf, isTested, sourceKinds: L.sourceKinds, subjects: L.subjects, notClassified: L.notClassified })}\n${footer(L)}`,
    }));
  }
  return { dir: target, pages: nodes.size + 6 + guide.length + (refs ? 1 : 0), sources: sources.length, decks: [...nodes.values()].filter((n) => n.kind === 'deck').length, cards: cardTotal, images: imageTotal, scenes: sceneTotal };
}
