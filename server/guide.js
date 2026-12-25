// The user guide: guide.html and one page per file of docs/, linked at the bottom of every page.
//   - A page is a Markdown file: "# Title", then "> summary" (shown in the list of the guide), then its
//     sections. GUIDE_SECTIONS gives their order.
//   - {{name}} is a number of the site, computed at each export (guideNumbers).
//   - A link to another page of the guide is written to its file (limits.md#section), so that it also
//     works on GitHub; one to a card is written card:<id> (plain text once the card is gone). A page, a section or a number that does not exist stops the export.
// The guide is in English only (SFT8.md, Q2).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FcError } from './db.js';
import { renderMarkdown } from '../shared/render.js';

const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs');
export const GUIDE_SECTIONS = {
  'Trusting the content': ['writing', 'checking', 'confidence', 'control', 'labels', 'limits'],
  'Using the site': ['reading', 'marks', 'data', 'game'],
};
export const GUIDE_PAGES = Object.values(GUIDE_SECTIONS).flat();
/** The category whose pages say that they are not medical advice: "Health and personal care". */
export const MEDICAL_ROOT = 355;
const GUIDE = { title: 'User guide', intro: 'How to use this site, and how far to trust it.' };

const htmlName = (slug) => `guide-${slug}.html`;
const idOf = (html) => html.replace(/<[^>]*>|&[#\w]+;/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The numbers a page can use. `cards`: every card of the site; `sources`: those cited. */
export function guideNumbers({ cards, sources, isChecked, needsCheck }) {
  const num = (n) => n.toLocaleString('en');
  const percent = (n, of) => `${of ? ((100 * n) / of).toLocaleString('en', { maximumFractionDigits: 0 }) : 0} %`;
  const count = (list, test) => list.filter(test).length;
  const checked = count(cards, isChecked);
  const full = count(sources, (s) => s.access === 'full_text');
  const facts = [...new Map(cards.flatMap((c) => c.facts ?? []).map((f) => [f.id, f])).values()];
  return {
    cards: num(cards.length), checked: num(checked), checked_percent: percent(checked, cards.length), to_check: num(count(cards, needsCheck)),
    sources: num(sources.length), shared_sources: num(count(sources, (s) => s.cards.length > 1)), full_text: num(full), full_text_percent: percent(full, sources.length),
    facts: num(facts.length), facts_assessed: num(count(facts, (f) => f.assessment)),
  };
}

/** The pages of the guide: [{file, title, body}], the list first. */
export function guidePages(numbers, esc, { dir = DOCS, sections = GUIDE_SECTIONS, cardHref = () => null } = {}) {
  const bad = (slug, what) => { throw new FcError('INVALID_GUIDE', `docs/${slug}.md: ${what}`); };
  const pages = Object.values(sections).flat().map((slug) => {
    const src = fs.readFileSync(path.join(dir, `${slug}.md`), 'utf8');
    const m = /^# (.+)\n\n((?:> .*\n)+)\n/.exec(src);
    if (!m) bad(slug, 'it must begin with "# Title", then "> summary"');
    const text = src.slice(m[0].length).replace(/\{\{(\w+)\}\}/g, (_, name) => numbers[name] ?? bad(slug, `there is no number {{${name}}}`));
    const ids = new Set();
    const body = renderMarkdown(text).replace(/<(h[2-4])>(.*?)<\/\1>/g, (_, tag, inner) => {
      ids.add(idOf(inner));
      return `<${tag} id="${idOf(inner)}">${inner}</${tag}>`;
    });
    return { slug, title: m[1].trim(), summary: m[2].replace(/^> /gm, '').replace(/\n/g, ' ').trim(), body, ids };
  });
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const linked = (p) => p.body.replace(/href="([\w-]+)\.md(?:#([\w-]+))?"/g, (_, slug, id) => {
    const to = bySlug.get(slug) ?? bad(p.slug, `there is no page ${slug}.md`);
    if (id && !to.ids.has(id)) bad(p.slug, `${slug}.md has no section #${id}`);
    return `href="${htmlName(slug)}${id ? `#${id}` : ''}"`;
  }).replace(/<a href="card:(\d+)">(.*?)<\/a>/g, (_, id, text) => {
    const to = cardHref(Number(id));
    return to ? `<a href="${to}">${text}</a>` : text;
  });
  const list = (slugs) => slugs.map((s) => bySlug.get(s)).map((p) => `<li><a href="${htmlName(p.slug)}">${esc(p.title)}</a><br><span class="muted">${esc(p.summary)}</span></li>`).join('\n');
  return [
    { file: 'guide.html', title: GUIDE.title, body: `<h1>${esc(GUIDE.title)}</h1>\n<p class="muted">${esc(GUIDE.intro)}</p>\n${Object.entries(sections)
      .map(([name, slugs]) => `<h2>${esc(name)}</h2>\n<ul class="guide-list">${list(slugs)}</ul>`).join('\n')}` },
    ...pages.map((p) => ({
      file: htmlName(p.slug), title: p.title,
      body: `<nav class="breadcrumb"><a href="guide.html">${esc(GUIDE.title)}</a></nav>\n<h1>${esc(p.title)}</h1>\n<article class="guide">${linked(p)}</article>`,
    })),
  ];
}
