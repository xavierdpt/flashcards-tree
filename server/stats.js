// stats.html, linked at the bottom of the main page: the number of everything and the size of things.
// It is about the content only: what the reader keeps in the browser is on storage.html. Computed at each
// export, from the nodes exported and the files written, so it always matches the site; the page itself is
// not counted. Its words are here and not in shared/labels.js, which every page loads.
import fs from 'node:fs';
import path from 'node:path';
import { hasMath } from '../shared/render.js';
import { SLOTS } from '../shared/svg-image.js';

const WORDS_PER_MINUTE = 200;
const TOP = 5;

const TEXT = {
  en: {
    title: 'Statistics', link: 'Statistics for nerds', intro: 'The number of everything, and the size of things, when this site was generated, on {date}.',
    tree: 'The tree', nodes: 'Nodes', categories: 'Categories', decks: 'Decks', levels: 'Levels, the root included', depth: 'Average level of a deck', deepest: 'Deepest deck',
    links: 'Links between nodes', tags: 'Different tags', topTags: 'Most used tags', languages: 'Decks by language',
    cards: 'The cards', total: 'Cards', perDeck: 'Cards per deck, on average', range: 'Smallest and largest deck', words: 'Words', chars: 'Characters', reading: 'Time to read everything',
    perCard: 'Words per card, on average', maths: 'With maths', noExplanation: 'Without explanation', longest: 'Longest card', updated: 'Updated since they were written', edited: 'Most updated card', version: 'version',
    media: 'Images and 3D scenes', images: 'Images', slots: { question: 'under a question', answer: 'under an answer', explanation: 'under an explanation' }, animated: 'Animated images',
    imageSize: 'Size of the images', largestImage: 'Largest image', scenes: '3D scenes', sceneSize: 'Size of the 3D scenes',
    checking: 'Fact-checking', checked: 'Fact-checked cards', confirmed: 'Confirmed as written', corrected: 'Corrected', toCheck: 'To be fact-checked', tested: 'Auto software check', unchecked: 'Not reviewed yet (no label)', noSource: 'No check needed', advice: 'Cards by warning', noAdvice: 'none needed', adviceUnknown: 'not looked at yet', facts: 'Verbatim facts', assessed: 'assessed',
    citations: 'Citations', stances: { supports: 'support the card', nuances: 'nuance it', contradicts: 'contradict it' }, quotes: 'Quotes', sources: 'Sources', kinds: 'Sources by kind', fullText: 'Sources read in full text', subjects: 'Sources by what they study',
    years: 'Oldest and newest source', shared: 'Sources cited by several cards', topSource: 'Most cited source', topCard: 'Card with the most sources', venues: 'Publishers', topVenues: 'Publishers with the most sources',
    site: 'The site', pages: 'Pages', files: 'Files', size: 'Total size', byType: 'Size by type of file', index: 'Search index', largestDeck: 'Largest deck, as a file', database: 'Database it is made from',
    hours: 'h', minutes: 'min', cited: 'citations',
  },
  fr: {
    title: 'Statistiques', link: 'Statistiques pour les curieux', intro: 'Le nombre de chaque chose, et leur taille, au moment où ce site a été généré, le {date}.',
    tree: 'L’arbre', nodes: 'Nœuds', categories: 'Catégories', decks: 'Paquets', levels: 'Niveaux, racine comprise', depth: 'Niveau moyen d’un paquet', deepest: 'Paquet le plus profond',
    links: 'Liens entre nœuds', tags: 'Mots-clés différents', topTags: 'Mots-clés les plus utilisés', languages: 'Paquets par langue',
    cards: 'Les cartes', total: 'Cartes', perDeck: 'Cartes par paquet, en moyenne', range: 'Plus petit et plus grand paquet', words: 'Mots', chars: 'Caractères', reading: 'Temps pour tout lire',
    perCard: 'Mots par carte, en moyenne', maths: 'Avec des maths', noExplanation: 'Sans explication', longest: 'Carte la plus longue', updated: 'Modifiées depuis leur rédaction', edited: 'Carte la plus modifiée', version: 'version',
    media: 'Images et scènes 3D', images: 'Images', slots: { question: 'sous une question', answer: 'sous une réponse', explanation: 'sous une explication' }, animated: 'Images animées',
    imageSize: 'Taille des images', largestImage: 'Plus grande image', scenes: 'Scènes 3D', sceneSize: 'Taille des scènes 3D',
    checking: 'Vérification', checked: 'Cartes vérifiées', confirmed: 'Confirmées telles quelles', corrected: 'Corrigées', toCheck: 'À vérifier', tested: 'Vérification logicielle automatique', unchecked: 'Pas encore examinées (sans étiquette)', noSource: 'Sans besoin de vérification', advice: 'Cartes par avertissement', noAdvice: 'aucun nécessaire', adviceUnknown: 'pas encore examinées', facts: 'Faits tels quels', assessed: 'évalués',
    citations: 'Citations', stances: { supports: 'confirment la carte', nuances: 'la nuancent', contradicts: 'la contredisent' }, quotes: 'Extraits', sources: 'Sources', kinds: 'Sources par type', fullText: 'Sources lues en texte intégral', subjects: 'Sources par sujet d’étude',
    years: 'Source la plus ancienne et la plus récente', shared: 'Sources citées par plusieurs cartes', topSource: 'Source la plus citée', topCard: 'Carte avec le plus de sources', venues: 'Éditeurs', topVenues: 'Éditeurs avec le plus de sources',
    site: 'Le site', pages: 'Pages', files: 'Fichiers', size: 'Taille totale', byType: 'Taille par type de fichier', index: 'Index de recherche', largestDeck: 'Plus grand paquet, en fichier', database: 'Base de données d’origine',
    hours: 'h', minutes: 'min', cited: 'citations',
  },
};
export const statsText = (lang) => TEXT[lang] ?? TEXT[String(lang).split('-')[0]] ?? TEXT.en;

const wordsOf = (s) => s.split(/\s+/).filter(Boolean).length;
const best = (list, value) => list.reduce((a, b) => (a === null || value(b) > value(a) ? b : a), null);
const sum = (list, value) => list.reduce((n, x) => n + value(x), 0);
/** How many of each: [[key, count], ...], most first. */
function tally(list, key) {
  const n = new Map();
  for (const x of list) n.set(key(x), (n.get(key(x)) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

/** Every file of the site: [{name, size}], paths from `dir`. */
function filesOf(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => {
    const file = path.join(f.parentPath, f.name);
    return { name: path.relative(dir, file).split(path.sep).join('/'), size: fs.statSync(file).size };
  });
}

/**
 * The body of the page. `nodes`: the nodes exported, by id (getNode); `sources`: those cited, with their
 * cards; `isChecked`, `needsCheck`, `stateOf`: the state of a card, as the site labels it; `sourceKinds`: their names.
 */
export function statsBody(fc, { lang, date, nodes, sources, href, dir, esc, isChecked, needsCheck, stateOf, isTested, sourceKinds, subjects, notClassified }) {
  const T = statsText(lang);
  const num = (n, digits = 0) => n.toLocaleString(lang, { maximumFractionDigits: digits });
  const size = (n) => (n < 1e6 ? `${num(n / 1000, 1)} kB` : `${num(n / 1e6, 1)} MB`);
  const share = (n, of) => `${num(n)}${of ? ` (${num((100 * n) / of, 1)} %)` : ''}`;
  const some = (list, show = (k) => k) => list.map(([k, n]) => `${esc(show(k))} (${num(n)})`).join(', ');
  const nodeLink = (n) => `<a href="${href(n.id)}" lang="${esc(n.lang)}">${esc(n.title)}</a>`;

  const all = [...nodes.values()];
  const decks = all.filter((n) => n.kind === 'deck');
  const texts = new Map(decks.flatMap((d) => fc.cardsOf(d.id).map((c) => [c.id, c.question_text])));
  const cards = decks.flatMap((d) => d.cards.map((c) => ({ ...c, deck: d, text: [c.question, c.short_answer, c.explanation].join('\n') })));
  const cardLink = (c) => {
    const t = texts.get(c.id) || c.question;
    return `<a href="${href(c.deck.id)}#card-${c.id}" lang="${esc(c.deck.lang)}">${esc(t.length > 100 ? `${t.slice(0, 99).trim()}…` : t)}</a>`;
  };
  const sections = [];
  /** Rows without a value are left out. */
  const section = (title, rows) => {
    const shown = rows.filter((r) => r && r[1] != null && r[1] !== '');
    if (shown.length) sections.push(`<h2>${esc(title)}</h2>\n<dl class="stats">${shown.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('\n')}</dl>`);
  };

  const deepest = best(decks, (d) => d.path.length);
  const tags = tally(decks.flatMap((d) => d.tags), (t) => t);
  section(T.tree, [
    [T.nodes, num(all.length)], [T.categories, num(all.length - decks.length)], [T.decks, num(decks.length)],
    [T.levels, num(Math.max(...all.map((n) => n.path.length)))],
    deepest && [T.depth, num(sum(decks, (d) => d.path.length) / decks.length, 1)],
    deepest && [T.deepest, `${nodeLink(deepest)} (${num(deepest.path.length)})`],
    [T.links, num(sum(all, (n) => n.links_out.filter((l) => nodes.has(l.id)).length))],
    [T.tags, num(tags.length)], [T.topTags, some(tags.slice(0, TOP))], [T.languages, some(tally(decks, (d) => d.lang))],
  ]);

  if (cards.length) {
    const words = sum(cards, (c) => wordsOf(c.text));
    const minutes = Math.round(words / WORDS_PER_MINUTE);
    const counts = decks.map((d) => d.cards.length);
    const longest = best(cards, (c) => c.text.length);
    const edited = best(cards, (c) => c.version);
    section(T.cards, [
      [T.total, num(cards.length)], [T.perDeck, num(cards.length / decks.length, 1)], [T.range, `${num(Math.min(...counts))} – ${num(Math.max(...counts))}`],
      [T.words, num(words)], [T.chars, num(sum(cards, (c) => c.text.length))], [T.perCard, num(words / cards.length, 1)],
      [T.reading, `${num(Math.floor(minutes / 60))} ${T.hours} ${minutes % 60} ${T.minutes} (${WORDS_PER_MINUTE} ${T.words.toLowerCase()} / ${T.minutes})`],
      [T.maths, share(cards.filter((c) => hasMath(c.text)).length, cards.length)],
      [T.noExplanation, share(cards.filter((c) => !c.explanation).length, cards.length)],
      [T.longest, `${cardLink(longest)} (${num(longest.text.length)})`],
      [T.updated, share(cards.filter((c) => c.version > 1).length, cards.length)],
      edited.version > 1 && [T.edited, `${cardLink(edited)} (${T.version} ${num(edited.version)})`],
    ]);
  }

  const images = cards.flatMap((c) => Object.keys(SLOTS).map((slot) => ({ card: c, slot, svg: fc.readImage(c.id, slot)?.svg })))
    .filter((x) => x.svg).map((x) => ({ ...x, size: Buffer.byteLength(x.svg) }));
  const scenes = cards.map((c) => fc.readScene(c.id)).filter(Boolean);
  const largest = best(images, (x) => x.size);
  section(T.media, [
    images.length && [T.images, `${num(images.length)}: ${some(tally(images, (x) => x.slot), (s) => T.slots[s] ?? s)}`],
    images.length && [T.animated, num(images.filter((x) => /<animate|@keyframes/.test(x.svg)).length)],
    images.length && [T.imageSize, size(sum(images, (x) => x.size))],
    largest && [T.largestImage, `${cardLink(largest.card)} (${size(largest.size)})`],
    scenes.length && [T.scenes, num(scenes.length)],
    scenes.length && [T.sceneSize, size(sum(scenes, (s) => Buffer.byteLength(s.source)))],
  ]);

  const checked = cards.filter(isChecked);
  const facts = new Map(cards.flatMap((c) => c.facts ?? []).map((f) => [f.id ?? f.code, f]));
  const cites = sources.flatMap((s) => s.cards.filter((c) => nodes.has(c.deck_id)));
  const cited = (s) => s.cards.length;
  const top = best(sources, cited);
  const richest = best(cards, (c) => c.citations?.length ?? 0);
  const years = sources.filter((s) => s.year).sort((a, b) => a.year - b.year);
  const venues = tally(sources.filter((s) => s.venue), (s) => s.venue);
  const sourceLink = (s) => `<a href="references.html#source-${s.id}">${esc(s.title)}</a>`;
  section(T.checking, [
    [T.checked, share(checked.length, cards.length)],
    checked.length && [T.confirmed, num(checked.filter((c) => c.fact_check.verdict === 'confirmed').length)],
    checked.length && [T.corrected, num(checked.filter((c) => c.fact_check.verdict === 'corrected').length)],
    [T.toCheck, share(cards.filter(needsCheck).length, cards.length)],
    [T.tested, share(cards.filter(isTested).length, cards.length)],
    [T.unchecked, share(cards.filter((c) => !stateOf(c) && !isTested(c)).length, cards.length)],
    [T.noSource, num(cards.filter((c) => c.no_source).length)],
    [T.advice, some(tally(cards.flatMap((c) => (c.advice ? (c.advice.length ? c.advice : [T.noAdvice]) : [T.adviceUnknown])), (k) => k))],
    facts.size && [T.facts, `${num(facts.size)} (${num([...facts.values()].filter((f) => f.assessment).length)} ${T.assessed})`],
    ...(sources.length ? [
      [T.citations, `${num(cites.length)}: ${some(tally(cites, (c) => c.stance), (s) => T.stances[s])}`],
      [T.quotes, num(sum(cites, (c) => c.quotes?.length ?? 0))],
      [T.sources, num(sources.length)], [T.kinds, some(tally(sources, (s) => s.kind), (k) => sourceKinds[k] ?? k)],
      [T.shared, share(sources.filter((s) => s.cards.length > 1).length, sources.length)],
      [T.subjects, some(tally(sources, (s) => (s.subjects ? s.subjects.map((x) => subjects[x]).join(' + ') : notClassified)))],
      [T.fullText, share(sources.filter((s) => s.access === 'full_text').length, sources.length)],
      years.length && [T.years, `${sourceLink(years[0])} (${years[0].year}); ${sourceLink(years.at(-1))} (${years.at(-1).year})`],
      [T.topSource, `${sourceLink(top)} (${num(cited(top))} ${T.cited})`],
      richest?.citations?.length && [T.topCard, `${cardLink(richest)} (${num(richest.citations.length)})`],
      [T.venues, num(venues.length)], [T.topVenues, some(venues.slice(0, TOP))],
    ] : []),
  ]);

  const files = filesOf(dir);
  const types = new Map();
  for (const f of files) {
    const t = path.extname(f.name).slice(1).toUpperCase();
    if (t) types.set(t, (types.get(t) ?? 0) + f.size);
  }
  const bigDeck = best(files.filter((f) => /^data\/decks\/\d+\.json$/.test(f.name)), (f) => f.size);
  const database = fc.dbPath !== ':memory:' && fs.existsSync(fc.dbPath) ? fs.statSync(fc.dbPath).size : 0;
  section(T.site, [
    [T.pages, num(files.filter((f) => f.name.endsWith('.html')).length)], [T.files, num(files.length)], [T.size, size(sum(files, (f) => f.size))],
    [T.byType, [...types].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${esc(t)} (${size(n)})`).join(', ')],
    [T.index, size(files.find((f) => f.name === 'data/search.json')?.size ?? 0)],
    bigDeck && [T.largestDeck, `${nodeLink(nodes.get(Number(path.basename(bigDeck.name, '.json'))))} (${size(bigDeck.size)})`],
    database && [T.database, size(database)],
  ]);
  return `<h1>${esc(T.title)}</h1>\n<p class="muted">${esc(T.intro.replace('{date}', date))}</p>\n${sections.join('\n')}`;
}
