// One registry of operations shared by the MCP server, the CLI and the REST API.
// Each op: { description, input (zod raw shape), run(fc, args), write?: true, local?: true }
// Write ops (write: true) and local file-system ops (local: true) are exposed to MCP and the
// CLI only; the HTTP API (web UI) is read-only.
import { z } from 'zod';
import {
  FcError, MAX_ANSWER, MAX_CARDS, MAX_CHILDREN, MAX_DESCRIPTION, MAX_EXPLANATION, MAX_QUESTION, MAX_QUESTION_TEXT, MAX_TAGS,
  MIN_TAGS, TARGET_CARDS, DEFAULT_LANG, MAX_FACT_CHECK_SUMMARY, MAX_JUSTIFICATION, MAX_LOCATOR,
  MAX_FACT_ASSESSMENT, MAX_FACT_SOURCE, MAX_FACT_TEXT, MAX_SOURCE_FIELD, MAX_SOURCE_NOTE, MAX_SOURCE_TITLE, SOURCE_ACCESS, SOURCE_KINDS, STANCES, VENUE_CATEGORIES, VENUE_TYPES, VERDICTS,
} from './db.js';
import { dumpedIds, editClose, editDump, editStart, editStatus } from './edit-session.js';
import { closeTabs, listTabs, openPage, readPage } from './browser.js';
import { exportSite } from './export.js';
import {
  addFulltext, collectFulltexts, findFulltexts, FULLTEXT_OUTCOMES, FULLTEXT_STATUSES, fulltextCandidates, recordFulltext, resetFulltexts,
} from './fulltexts.js';
import { MAX_CARD_QUOTES, MAX_CHECK_ENVIRONMENT, MAX_CHECK_OUTPUT, MAX_CHECK_PROGRAM, MAX_FULLTEXT_NOTE, MAX_LOG_REASON, MAX_QUOTE, QUOTE_ORIGINS } from './limits.js';
import { setQuotes } from './quotes.js';
import { SUBJECTS } from '../shared/evidence.js';
import { LOG_KINDS, readLog } from './check-log.js';

const id = z.number().int().positive();
const tags = z.array(z.string()).min(MIN_TAGS).max(MAX_TAGS);
const lang = z.string().describe(`language code, e.g. "${DEFAULT_LANG}", "fr"`);
const ACCESS_HELP = 'how much was read: full_text; abstract_untried (abstract only, the publisher\'s page not tried, or a free copy ' +
  'still to try); abstract_paywalled (abstract only, the publisher\'s page and PDF tried and paywalled, no free copy found); unknown';
const questionText = z.string().optional().describe(`plain-text version of the question for the site's search, at most ${MAX_QUESTION_TEXT} ` +
  'characters: only when the one made from the question would be poor; "" goes back to the automatic one');
const card = z.object({
  question: z.string().describe(`at most ${MAX_QUESTION} characters, Markdown + $maths$`),
  short_answer: z.string().describe(`at most ${MAX_ANSWER} characters, Markdown + $maths$`),
  explanation: z.string().default('').describe(`at most ${MAX_EXPLANATION} characters, Markdown + $maths$ / $$display$$`),
  question_text: questionText,
  to_check: z.string().max(300).optional().describe('only when the card needs fact-checking (references.md, "Marking cards to be ' +
    'fact-checked"): in a few words, what needs checking; the site then labels the card "To be fact-checked"'),
  facts: z.array(z.string()).optional().describe('codes of the verbatim facts the card relates to (stored with add_facts), e.g. ["F4-001"]'),
});

function refuseIfDumped(fc, ids, what) {
  const dumped = new Set(dumpedIds(fc));
  const hit = ids.filter((i) => dumped.has(i));
  if (hit.length) {
    throw new FcError('EDIT_SESSION_OPEN',
      `node(s) ${hit.join(', ')} are dumped in the open editing session: close it (edit_close) before ${what}`);
  }
}

const deckOfCards = (fc, ids) => [...new Set(ids.map((c) => fc._card(c).deck_id))];

const subjectsField = z.array(z.enum(SUBJECTS)).min(1).nullable().describe('what the document studies (references.md, "What a source studies"): ' +
  'any of humans, animals, lab for the study it reports; or alone: "none" (looked at: it studies none of them), "synthesis" (it runs no ' +
  'study of its own: review, meta-analysis, guideline, reference page); null: not looked at yet');

/** The reason of a change that the log of the fact-checking records. */
const logReason = (when) => z.string().max(MAX_LOG_REASON).optional()
  .describe(`required (REASON_REQUIRED) ${when}: why, in one or two sentences for a reader; published in the log`);

export const ops = {
  list_tags: {
    description: 'List the tag vocabulary (deck tags) with usage counts, most used first. Check it ' +
      'before choosing candidate tags so new decks reuse existing tags.',
    input: { prefix: z.string().optional().describe('only tags starting with this') },
    run: (fc, a) => fc.listTags(a.prefix ?? ''),
  },

  find_nodes_by_tags: {
    description: 'Find decks sharing tags with a list of candidate tags, best match first. Returns ' +
      'summaries (id, title, kind, lang, path, tags, card_count, score); read the cards with get_node.',
    input: {
      tags: z.array(z.string()).min(1).describe('candidate tags'),
      min_match: z.number().int().min(1).default(1).describe('minimum number of candidates matched'),
      partial: z.boolean().default(false).describe('also match substrings (e.g. "integral" ~ "integrals")'),
      limit: z.number().int().min(1).max(100).default(20),
    },
    run: (fc, a) => fc.findByTags(a.tags, { minMatch: a.min_match ?? 1, partial: a.partial ?? false, limit: a.limit ?? 20 }),
  },

  search_text: {
    description: 'Full-text search over node titles and descriptions and over every card field ' +
      '(complements tag search). Card hits carry card_id and the summary of their deck.',
    input: { query: z.string().min(1), limit: z.number().int().min(1).max(100).default(20) },
    run: (fc, a) => fc.searchText(a.query, a.limit ?? 20),
  },

  get_node: {
    description: 'Read one node: kind, language, description, breadcrumb path, links; for a ' +
      'category its children and free child slots, for a deck its tags and cards (with their images, ' +
      'citations, fact-check verdict and "no image" / "no source" / "to be fact-checked" marks).',
    input: { id, include_content: z.boolean().default(true).describe('false: no description, card questions only') },
    run: (fc, a) => fc.getNode(a.id, { includeContent: a.include_content ?? true }),
  },

  get_tree: {
    description: 'Outline of the tree (titles, kinds, languages, tags, counts) from a node (default: the root).',
    input: { root_id: id.optional(), depth: z.number().int().min(0).max(50).optional() },
    run: (fc, a) => fc.getTree(a.root_id ?? null, a.depth ?? Infinity),
  },

  create_node: {
    write: true,
    description: `Create a category or a deck under parent_id. A category organises the tree (no tags, at ` +
      `most ${MAX_CHILDREN} children); a deck is a leaf with ${MIN_TAGS}-${MAX_TAGS} tags and up to ${MAX_CARDS} ` +
      `cards (target ${TARGET_CARDS}), which can be given here. Fails with PARENT_FULL if the parent ` +
      `already has ${MAX_CHILDREN} children: split the parent first. lang defaults to the parent's language ` +
      `when it is not "${DEFAULT_LANG}". Omit parent_id only to create the root (a category) of an empty tree.`,
    input: {
      parent_id: id.optional(),
      kind: z.enum(['category', 'deck']),
      title: z.string().min(1),
      description: z.string().default('').describe(`optional, at most ${MAX_DESCRIPTION} characters`),
      tags: tags.optional().describe('decks only, required for them'),
      lang: lang.optional(),
      cards: z.array(card).max(MAX_CARDS).default([]).describe('decks only: the first cards'),
      links: z.array(z.object({ to: id, note: z.string().optional() })).default([])
        .describe('links to related, non-ancestor nodes'),
    },
    run: (fc, a) => fc.createNode({
      parentId: a.parent_id ?? null, kind: a.kind, title: a.title, description: a.description ?? '',
      tags: a.tags, lang: a.lang, cards: a.cards ?? [], links: a.links ?? [],
    }),
  },

  update_node: {
    write: true,
    description: 'Change the title, description, tags (decks only; replaces the whole tag set) and/or ' +
      `language of a node. A language other than "${DEFAULT_LANG}" is applied to the whole subtree; ` +
      `"${DEFAULT_LANG}" changes the node only. Cards are changed with the card tools or an editing session.`,
    input: {
      id, title: z.string().min(1).optional(), description: z.string().optional(), tags: tags.optional(), lang: lang.optional(),
    },
    run: (fc, a) => {
      if (a.description !== undefined) refuseIfDumped(fc, [a.id], 'changing its description');
      return fc.updateNode(a.id, { title: a.title, description: a.description, tags: a.tags, lang: a.lang });
    },
  },

  split_node: {
    write: true,
    description: 'Restructure a category by grouping some of its children under new intermediate ' +
      `categories, so that it has free child slots again (max ${MAX_CHILDREN} children). Each group gets ` +
      'its own title and optional description. Optionally restate the category itself.',
    input: {
      id,
      groups: z.array(z.object({
        title: z.string().min(1),
        description: z.string().default(''),
        lang: lang.optional(),
        children: z.array(id).min(1).max(MAX_CHILDREN).describe('ids of current children to move in'),
      })).min(1),
      parent: z.object({ title: z.string().optional(), description: z.string().optional() })
        .optional().describe('optional new title/description for the split category'),
    },
    run: (fc, a) => fc.splitNode(a.id, a.groups, a.parent ?? null),
  },

  move_node: {
    write: true,
    description: 'Move a node (with its subtree) under another category that has a free slot.',
    input: { id, new_parent_id: id },
    run: (fc, a) => fc.moveNode(a.id, a.new_parent_id),
  },

  add_link: {
    write: true,
    description: 'Link a node to a related node that is not one of its ancestors.',
    input: { from_id: id, to_id: id, note: z.string().default('') },
    run: (fc, a) => fc.addLink(a.from_id, a.to_id, a.note ?? ''),
  },

  remove_link: {
    write: true,
    description: 'Remove a link.',
    input: { from_id: id, to_id: id },
    run: (fc, a) => fc.removeLink(a.from_id, a.to_id),
  },

  delete_node: {
    write: true,
    description: 'Delete an empty category or a deck without cards (and its links).',
    input: { id },
    run: (fc, a) => fc.deleteNode(a.id),
  },

  // ---- cards

  add_cards: {
    write: true,
    description: `Append cards to a deck (max ${MAX_CARDS} per deck, target ${TARGET_CARDS}). Each card: ` +
      `question (≤ ${MAX_QUESTION}), short_answer (≤ ${MAX_ANSWER}), explanation (≤ ${MAX_EXPLANATION}, optional), to_check (when it needs fact-checking: why).`,
    input: { deck_id: id, cards: z.array(card).min(1).max(MAX_CARDS) },
    run: (fc, a) => { refuseIfDumped(fc, [a.deck_id], 'adding cards'); return fc.addCards(a.deck_id, a.cards); },
  },

  update_card: {
    write: true,
    description: 'Change the question, its plain-text version, short answer and/or explanation of one card. A ' +
      'handwritten question_text is kept when the question changes: update it too. To change several ' +
      'cards, use an editing session.',
    input: { id, question: z.string().optional(), question_text: questionText, short_answer: z.string().optional(), explanation: z.string().optional(),
      reason: logReason('when the card is fact-checked, or its software was checked') },
    run: (fc, a) => {
      refuseIfDumped(fc, deckOfCards(fc, [a.id]), 'changing its cards');
      return fc.updateCard(a.id, { question: a.question, question_text: a.question_text, short_answer: a.short_answer, explanation: a.explanation },
        { reason: a.reason });
    },
  },

  delete_cards: {
    write: true,
    description: 'Delete cards. Refused (CARD_HAS_FACTS) for a card that carries verbatim facts: attach them to another ' +
      'card, then detach them from this one, first.',
    input: { ids: z.array(id).min(1), reason: logReason('when a card is fact-checked, cited or marked "to be fact-checked"') },
    run: (fc, a) => { refuseIfDumped(fc, deckOfCards(fc, a.ids), 'deleting its cards'); return fc.deleteCards(a.ids, { reason: a.reason }); },
  },

  move_cards: {
    write: true,
    description: 'Move cards (from any decks) to the end of deck `to`, in the order given; for ' +
      `rebalancing decks towards ${TARGET_CARDS} cards. Fails with DECK_FULL past ${MAX_CARDS}.`,
    input: { ids: z.array(id).min(1), to: id, dry_run: z.boolean().default(false) },
    run: (fc, a) => {
      refuseIfDumped(fc, [...deckOfCards(fc, a.ids), a.to], 'moving cards');
      return fc.moveCards(a.ids, a.to, { dryRun: a.dry_run ?? false });
    },
  },

  order_cards: {
    write: true,
    description: 'Reorder the cards of a deck: ids lists every card of the deck once, in the new order.',
    input: { deck_id: id, ids: z.array(id).min(1) },
    run: (fc, a) => { refuseIfDumped(fc, [a.deck_id], 'reordering its cards'); return fc.orderCards(a.deck_id, a.ids); },
  },

  // ---- illustrations (svg_images.md): images are files, svg/<card id>.svg, built by svg-tools/build.mjs

  image_candidates: {
    description: 'Draw random cards that have no image (svg/<id>.svg) or 3D scene (scenes/<id>.js) and are not marked "no image", ' +
      'with their question, short answer, explanation and deck path, plus image counts over the tree. ' +
      'Mark those that need no image with mark_no_image, then illustrate the one that needs it most. ' +
      'With root_ids, draws only from the subtrees under those nodes (stats.scope counts them).',
    input: {
      count: z.number().int().min(1).max(50).default(15),
      root_ids: z.array(id).optional().describe('draw only from the subtrees rooted at these nodes (categories or decks)'),
    },
    run: (fc, a) => fc.imageCandidates(a.count ?? 15, { rootIds: a.root_ids ?? null }),
  },

  mark_no_image: {
    write: true,
    description: 'Record that cards need no illustration, so that image_candidates no longer draws them. ' +
      'Refused for a card that has an image. Marking a card again replaces its reason.',
    input: {
      ids: z.array(id).min(1).describe('card ids'),
      reason: z.string().max(300).default('').describe('optional, short: why no image helps (shared by all ids)'),
    },
    run: (fc, a) => fc.markNoImage(a.ids, a.reason ?? ''),
  },

  unmark_no_image: {
    write: true,
    description: 'Remove "no image" verdicts: the cards become image candidates again.',
    input: { ids: z.array(id).min(1).describe('card ids') },
    run: (fc, a) => fc.unmarkNoImage(a.ids),
  },

  sync_media: {
    write: true,
    description: 'Raise by 1 the version of every card whose images (svg/) or 3D scene (scenes/) were added, changed or ' +
      'removed since the last call. Run it once an image or a scene is finished, and before a commit: check ' +
      'reports the cards left, and the site is not exported until then. Returns {cards: [{id, version}]}.',
    input: {},
    run: (fc) => fc.syncMedia(),
  },

  // ---- bibliographic references and fact-checking (references.md)

  // ---- verbatim facts (CLAUDE.md, "Verbatim facts")

  add_facts: {
    write: true,
    description: 'Store verbatim facts of one source (what the source states, word for word) and attach them to cards. A fact ' +
      'is never changed nor deleted afterwards, whatever fact-checking does to the cards: check the text first. A code already ' +
      'stored with the same text and source is only attached; with another text it is refused (FACT_FIXED).',
    input: {
      source: z.union([z.string().min(1), id]).describe('the document the facts come from: its name, or its number if it has one. ' +
        `A new name (at most ${MAX_FACT_SOURCE} characters) gets the next number. Names are kept in the private submodule only`),
      facts: z.array(z.object({
        code: z.string().min(1).max(40).describe('the permanent code of the fact, e.g. "F4-001"'),
        text: z.string().min(1).describe(`at most ${MAX_FACT_TEXT} characters`),
        cards: z.array(id).optional().describe('ids of the cards that relate to the fact'),
      })).min(1),
    },
    run: (fc, a) => fc.addFacts(a.source, a.facts),
  },

  attach_facts: {
    write: true,
    description: 'Attach stored verbatim facts to a card that relates to them. Allowed on a fact-checked card, even when the ' +
      'card nuances or contradicts the fact.',
    input: { card_id: id, codes: z.array(z.string().min(1)).min(1) },
    run: (fc, a) => fc.attachFacts(a.card_id, a.codes),
  },

  detach_facts: {
    write: true,
    description: 'Take verbatim facts off a card (attached by mistake, or moved to another card). Refused (FACT_LAST_CARD) for ' +
      'a fact that is on no other card.',
    input: { card_id: id, codes: z.array(z.string().min(1)).min(1) },
    run: (fc, a) => fc.detachFacts(a.card_id, a.codes),
  },

  assess_fact: {
    write: true,
    description: 'Write the assessment of a verbatim fact, by its id: what fact-checking found about it (references.md). Only during ' +
      'fact-checking. It is the only thing that can be written on a stored fact: its code, text and source are never touched. ' +
      'A new assessment replaces the previous one; "" clears it.',
    input: {
      fact_id: id.describe('the id of the fact (facts[].id in get_node, source_candidates and find_facts), not its code'),
      assessment: z.string().describe(`at most ${MAX_FACT_ASSESSMENT} characters, Markdown + $maths$`),
    },
    run: (fc, a) => fc.assessFact(a.fact_id, a.assessment),
  },

  find_facts: {
    description: 'Verbatim facts whose code or text contain a query (all without one), with the cards they are on, and ' +
      'the counts of all facts and of those on no card. unattached: only the facts on no card yet.',
    input: {
      query: z.string().default(''),
      unattached: z.boolean().default(false),
      unassessed: z.boolean().default(false).describe('only the facts with no assessment yet'),
      limit: z.number().int().min(1).max(1000).default(50),
    },
    run: (fc, a) => fc.findFacts(a.query ?? '', { unattached: a.unattached ?? false, unassessed: a.unassessed ?? false, limit: a.limit ?? 50 }),
  },

  source_candidates: {
    description: 'Draw random cards that are neither fact-checked nor marked "no source", with their ' +
      'question, short answer, explanation, deck path and any citations already recorded, plus counts over ' +
      'the tree. Mark those that need no fact-checking with mark_no_source, then fact-check at most 5. ' +
      'Mark those that need it and are not checked now with mark_to_check. ' +
      'With root_ids, draws only from the subtrees under those nodes (stats.scope counts them).',
    input: {
      count: z.number().int().min(1).max(50).default(15),
      root_ids: z.array(id).optional().describe('draw only from the subtrees rooted at these nodes (categories or decks)'),
      to_check: z.boolean().default(false).describe('draw only cards marked "to be fact-checked"'),
    },
    run: (fc, a) => fc.sourceCandidates(a.count ?? 15, { rootIds: a.root_ids ?? null, toCheck: a.to_check ?? false }),
  },

  mark_to_check: {
    write: true,
    description: 'Mark cards "to be fact-checked": the site labels them until a fact check is recorded. Decided card ' +
      'by card, from its content (references.md, "Which cards need fact-checking"). Replaces a "no source" mark; ' +
      'refused (ALREADY_CHECKED) for a fact-checked card. Marking a card again replaces its reason.',
    input: {
      ids: z.array(id).min(1).describe('card ids'),
      reason: z.string().max(300).default('').describe('optional, short: what needs checking (shared by all ids; not shown on the site)'),
    },
    run: (fc, a) => fc.markToCheck(a.ids, a.reason ?? ''),
  },

  unmark_to_check: {
    write: true,
    description: 'Remove "to be fact-checked" marks given by mistake: the cards are unreviewed again. (Recording a ' +
      'fact check or marking "no source" removes the mark by itself.)',
    input: { ids: z.array(id).min(1).describe('card ids') },
    run: (fc, a) => fc.unmarkToCheck(a.ids),
  },

  mark_no_source: {
    write: true,
    description: 'Record that cards need no fact-checking (definitions, maths, vocabulary...), so that ' +
      'source_candidates no longer draws them. Replaces a "to be fact-checked" mark. Refused for a card with citations or a fact check. ' +
      'Marking a card again replaces its reason.',
    input: {
      ids: z.array(id).min(1).describe('card ids'),
      reason: z.string().max(300).default('').describe('optional, short: why the card needs no source (shared by all ids)'),
    },
    run: (fc, a) => fc.markNoSource(a.ids, a.reason ?? ''),
  },

  unmark_no_source: {
    write: true,
    description: 'Remove "no source" verdicts: the cards become fact-checking candidates again.',
    input: { ids: z.array(id).min(1).describe('card ids') },
    run: (fc, a) => fc.unmarkNoSource(a.ids),
  },

  add_source: {
    write: true,
    description: 'Store a bibliographic source (study, review, guideline, book, web page) once, to cite it ' +
      'on any number of cards. Refused (SOURCE_EXISTS, with its id) when a source has the same url or doi: ' +
      'look with find_sources first. Without url, the doi gives https://doi.org/<doi>.',
    input: {
      title: z.string().max(MAX_SOURCE_TITLE).describe('title of the article, document or book'),
      venue: z.string().max(MAX_SOURCE_FIELD).default('').describe('journal name, or site / publisher name'),
      year: z.number().int().nullable().optional(),
      url: z.string().optional().describe('link to the source (http or https)'),
      doi: z.string().optional().describe('e.g. 10.1000/xyz'),
      authors: z.string().max(MAX_SOURCE_FIELD).default('').describe('e.g. "Smith J, Doe A, et al."'),
      kind: z.enum(SOURCE_KINDS).default('other'),
      note: z.string().max(MAX_SOURCE_NOTE).default(''),
      access: z.enum(SOURCE_ACCESS).optional().describe(`${ACCESS_HELP} (the default)`),
      access_checked: z.string().nullable().optional().describe('day the access was last checked, YYYY-MM-DD; today when only access is given'),
      subjects: subjectsField.optional(),
    },
    run: (fc, a) => fc.addSource(a),
  },

  update_source: {
    write: true,
    description: 'Change fields of a source (only the fields given; doi: null removes the doi).',
    input: {
      id,
      title: z.string().max(MAX_SOURCE_TITLE).optional(),
      venue: z.string().max(MAX_SOURCE_FIELD).optional(),
      year: z.number().int().nullable().optional(),
      url: z.string().optional(),
      doi: z.string().nullable().optional(),
      authors: z.string().max(MAX_SOURCE_FIELD).optional(),
      kind: z.enum(SOURCE_KINDS).optional(),
      note: z.string().max(MAX_SOURCE_NOTE).optional(),
      access: z.enum(SOURCE_ACCESS).optional().describe(ACCESS_HELP),
      access_checked: z.string().nullable().optional().describe('day the access was last checked, YYYY-MM-DD; today when only access is given'),
      subjects: subjectsField.optional(),
    },
    run: (fc, { id: sid, ...fields }) => fc.updateSource(sid, fields),
  },

  find_sources: {
    description: 'Find stored sources whose title, venue, authors, url or doi contain the query (case ' +
      'ignored); without query, list every source. Each comes with its number of citations, and with ' +
      'include_cards the cards citing it (stance, justification, deck path). access keeps only the sources with one of ' +
      'these accesses: ["abstract_untried", "unknown"] gives those to check again for a full text (references.md). root_ids ' +
      'keeps only the sources cited in these subtrees; no_subjects only those whose subjects were not looked at yet.',
    input: {
      query: z.string().default(''),
      limit: z.number().int().min(1).max(5000).default(50),
      include_cards: z.boolean().default(false),
      access: z.array(z.enum(SOURCE_ACCESS)).min(1).optional(),
      root_ids: z.array(id).min(1).optional(),
      no_subjects: z.boolean().default(false),
    },
    run: (fc, a) => fc.findSources(a.query ?? '', a.limit ?? 50, { includeCards: a.include_cards ?? false, access: a.access ?? null, rootIds: a.root_ids ?? null, noSubjects: a.no_subjects ?? false }),
  },

  set_subjects: {
    write: true,
    description: 'Record what several sources study, at once, after looking at each of them (at least its abstract). Returns how many ' +
      'sources are left to look at.',
    input: { sources: z.array(z.object({ ids: z.array(id).min(1), subjects: subjectsField })).min(1) },
    run: (fc, a) => fc.setSubjects(a.sources),
  },

  get_source: {
    description: 'Read one source, with its number of citations per stance. include_cards is required: true adds every ' +
      'card that cites it (question, short answer, stance, justification, deck path); false shows nothing of these ' +
      'cards, as when cards are fact-checked one by one without looking at the others.',
    input: {
      id,
      include_cards: z.boolean().describe('required, no default: true to list the citing cards, false to leave them out'),
    },
    run: (fc, a) => fc.getSource(a.id, { includeCards: a.include_cards }),
  },

  delete_source: {
    write: true,
    description: 'Delete a source that no card cites (uncite it first).',
    input: { id },
    run: (fc, a) => fc.deleteSource(a.id),
  },

  list_venues: {
    description: 'List the venues of the sources (journals, agencies, sites) with their type, the subject category of ' +
      'the journals, and their number of sources. Look here before naming the venue of a new source, to reuse the ' +
      'existing spelling.',
    input: {
      type: z.enum(VENUE_TYPES).optional(),
      unclassified: z.boolean().default(false).describe('only the venues without a type and the journals without a category'),
    },
    run: (fc, a) => fc.listVenues({ type: a.type, unclassified: a.unclassified ?? false }),
  },

  set_venues: {
    write: true,
    description: 'Set the type of one or several venues, and the subject category of journals (one per journal: its ' +
      'main field, the more specific when two fit). They group the references page of the site. Replaces what was ' +
      'set before. Names are those of the stored sources, exactly.',
    input: {
      names: z.array(z.string().min(1)).min(1),
      type: z.enum(VENUE_TYPES).describe('journal; institution (health agency, public body, learned society); reference ' +
        '(manual, textbook, database); other (press, company, association, preprint)'),
      category: z.enum(VENUE_CATEGORIES).optional().describe('journals only'),
    },
    run: (fc, a) => fc.setVenues(a.names, a.type, a.category ?? ''),
  },

  cite: {
    write: true,
    description: 'Cite a source on a card, or replace the stance and justification of an existing citation. ' +
      'stance: supports (the source backs the card), nuances (backs it with limits or conditions), ' +
      'contradicts (the source goes against the card). The justification says what the source shows and why ' +
      'it supports, nuances or contradicts the card. Refused for a card marked "no source", and when it ' +
      'would leave a fact-checked card without supporting or nuancing source.',
    input: {
      card_id: id,
      source_id: id,
      stance: z.enum(STANCES),
      justification: z.string().min(1).max(MAX_JUSTIFICATION),
      locator: z.string().max(MAX_LOCATOR).default('').describe('optional: page, table, figure, section'),
    },
    run: (fc, a) => fc.cite({ cardId: a.card_id, sourceId: a.source_id, stance: a.stance,
      justification: a.justification, locator: a.locator ?? '' }),
  },

  quote: {
    write: true,
    description: 'Set the quotes of a citation: where to look in the source, in its own words and language (references.md, "Quotes"). ' +
      'They replace those it had; an empty list removes them. A quote is the start of a passage, and optionally its end: the text ' +
      `between them is shown as […], with the length of the whole passage, measured and returned here. At most ${MAX_QUOTE} characters for both, and ${MAX_CARD_QUOTES} quotes per card, all its sources together. ` +
      'Refused (QUOTE_NOT_FOUND) when a quote is not word for word in the collected full text of the source, or in `file`. ' +
      'Returns `ambiguous` for the quotes that match several passages.',
    input: {
      card_id: id,
      source_id: id,
      quotes: z.array(z.object({
        start: z.string().min(1).describe('the first words of the passage'),
        end: z.string().default('').describe('optional: its last words'),
        origin: z.enum(QUOTE_ORIGINS).describe('the text the passage is in'),
        locator: z.string().max(MAX_LOCATOR).default('').describe('optional: section, page, table'),
      })).max(MAX_CARD_QUOTES),
      file: z.string().optional().describe('the saved text to check the quotes in (e.g. an abstract in work/pages/); default: the collected full text of the source'),
    },
    run: (fc, a) => setQuotes(fc, { cardId: a.card_id, sourceId: a.source_id, quotes: a.quotes, file: a.file }),
  },

  uncite: {
    write: true,
    description: 'Remove a citation from a card. Refused when it would leave a fact-checked card without ' +
      'supporting or nuancing source (reset_fact_check first).',
    input: { card_id: id, source_id: id, reason: logReason('when the card is fact-checked') },
    run: (fc, a) => fc.uncite(a.card_id, a.source_id, { reason: a.reason }),
  },

  record_fact_check: {
    write: true,
    description: 'Record the verdict of a card\'s fact check, once its sources are cited: confirmed (the card ' +
      'stands as written) or corrected (the card was rewritten to match the evidence). Needs at least one ' +
      'supporting or nuancing citation. The summary lists the searches run, for and against. Recording again ' +
      'replaces the verdict and records the card\'s current text. Returns `missing`: what a complete check still needs.',
    input: {
      card_id: id,
      verdict: z.enum(VERDICTS),
      summary: z.string().min(1).max(MAX_FACT_CHECK_SUMMARY),
      reason: z.string().min(1).max(MAX_LOG_REASON).describe('published in the log: in one or two sentences for a reader, what was wrong and what the card says now, or what confirms it'),
      advice: z.array(z.string()).describe('the kinds of advice a reader could take the card for (list_advice), whose warnings it then shows; [] when none is needed'),
    },
    run: (fc, a) => fc.recordFactCheck({ cardId: a.card_id, verdict: a.verdict, summary: a.summary, reason: a.reason, advice: a.advice }),
  },

  reset_fact_check: {
    write: true,
    description: 'Drop the fact-check verdicts of cards (their citations stay): they are marked "to be fact-checked" and become candidates again.',
    input: { ids: z.array(id).min(1).describe('card ids'), reason: z.string().min(1).max(MAX_LOG_REASON).describe('why the check no longer holds; published in the log') },
    run: (fc, a) => fc.resetFactCheck(a.ids, { reason: a.reason }),
  },

  list_advice: {
    description: 'The kinds of warnings a card can have ("this is not medical advice"...), with their texts by language and their number of cards (references.md, "Warnings").',
    input: {},
    run: (fc) => fc.listAdvice(),
  },

  define_advice: {
    write: true,
    description: 'Add a kind of warning, or change its texts. Look at list_advice first: reuse a kind that suits.',
    input: {
      code: z.string().describe('lowercase kebab-case, e.g. "medical"'),
      texts: z.record(z.string(), z.string()).describe('{language: text}, "en" required, at most 300 characters each: what the card is not, and whom to ask'),
    },
    run: (fc, a) => fc.defineAdvice(a.code, a.texts),
  },

  set_advice: {
    write: true,
    description: 'Set the warnings shown on cards: for each one, the kinds of advice a reader could take it for. [] when you looked and none is needed; ' +
      'null when nobody looked yet.',
    input: { ids: z.array(id).min(1), advice: z.array(z.string()).nullable() },
    run: (fc, a) => fc.setAdvice(a.ids, a.advice),
  },

  fact_check_gaps: {
    description: 'Fact-checked cards that lack some of the data recorded with a check: their warnings (advice), quotes, or what their sources study. Counts, and some of ' +
      'them at random with what each lacks. To be completed when a card is checked again (references.md, "What a complete check records").',
    input: { root_ids: z.array(id).min(1).optional(), count: z.number().int().min(1).max(50).default(5) },
    run: (fc, a) => fc.factCheckGaps({ rootIds: a.root_ids ?? null, count: a.count ?? 5 }),
  },

  software_candidates: {
    description: 'Draw random cards of the subtrees given whose code was not run yet, or not since they changed (software_checks.md), and count those left.',
    input: { root_ids: z.array(id).min(1), count: z.number().int().min(1).max(50).default(10) },
    run: (fc, a) => fc.softwareCandidates(a.root_ids, a.count ?? 10),
  },

  record_software_check: {
    write: true,
    description: 'Record that the code or the commands of a card were really run, in the container, and what they gave (software_checks.md). ' +
      'Never without having run them. The program and its output are published. When the run shows that the card is wrong, give the fields to correct: ' +
      'they are changed at the same time. The label goes when the card changes later.',
    input: {
      card_id: id,
      environment: z.string().min(1).max(MAX_CHECK_ENVIRONMENT).describe('what it was run on, with versions: "Node.js 26.15.1, Linux"'),
      program: z.string().min(1).max(MAX_CHECK_PROGRAM).describe('exactly what was run, complete enough to be run again'),
      output: z.string().min(1).max(MAX_CHECK_OUTPUT).describe('exactly what it gave; cut long outputs with "[...]"'),
      reason: z.string().min(1).max(MAX_LOG_REASON).describe('published in the log: in one or two sentences, which claim of the card was tested and what the run showed'),
      question: z.string().optional(), short_answer: z.string().optional(), explanation: z.string().optional(),
    },
    run: (fc, a) => {
      const fix = { question: a.question, short_answer: a.short_answer, explanation: a.explanation };
      if (Object.values(fix).some((x) => x !== undefined)) refuseIfDumped(fc, deckOfCards(fc, [a.card_id]), 'changing its cards');
      return fc.recordSoftwareCheck({ cardId: a.card_id, environment: a.environment, program: a.program, output: a.output, reason: a.reason, fix });
    },
  },

  reset_software_check: {
    write: true,
    description: 'Forget the automatic software checks of cards: their label goes.',
    input: { ids: z.array(id).min(1).describe('card ids'), reason: z.string().min(1).max(MAX_LOG_REASON).describe('why the check no longer holds; published in the log') },
    run: (fc, a) => fc.resetSoftwareCheck(a.ids, { reason: a.reason }),
  },

  check_log: {
    description: 'The log of the fact-checking, newest first (references.md, "The log"): verdicts, changes of the text or of the citations of ' +
      'checked cards, resets, deletions, assessments of facts; with the values before and after, and the reason. Written by the database only.',
    input: { card_id: id.optional(), kind: z.enum(LOG_KINDS).optional(), limit: z.number().int().min(1).max(200).default(20) },
    run: (fc, a) => readLog(fc, { cardId: a.card_id, kind: a.kind, limit: a.limit }),
  },

  // ---- reading sources in a visible browser (references.md, "Reading a source")

  read_page: {
    local: true,
    description: 'Read a web page or PDF in a visible browser window (started on the host with bin/browser start), for ' +
      'sources a plain fetch cannot read (robot checks, cookie gates, 403). With url: opens it in a new tab, waits up to ' +
      'wait_seconds while the page looks like a robot check (the user passes it in the window), then returns ' +
      'its text. Without url: reads the tab given, or the one shown now (after open_page, once the user says it is ready). ' +
      'outcome says what was found (full_text, partial, empty, http_error, unreachable, blocked). The tab is closed only ' +
      'for a full text, a hard error or an empty page (tab_open: false); otherwise it stays, for the user to look for a full text. ' +
      'full_text_links lists the links to a full text or PDF found on the page, image buttons included. ' +
      'The text is also saved in work/pages/; long texts come in parts (offset, next_offset).',
    input: {
      url: z.string().url().optional(),
      tab: z.number().int().min(1).optional().describe('read this open tab (its number), instead of a url'),
      wait_seconds: z.number().int().min(0).max(900).default(180),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1000).max(100000).default(20000),
    },
    run: (fc, a) => readPage({ url: a.url, tab: a.tab, waitSeconds: a.wait_seconds ?? 180, offset: a.offset ?? 0, limit: a.limit ?? 20000 }),
  },

  open_page: {
    local: true,
    description: 'Open a url in a new tab of the visible browser window and return at once (manual mode): the user ' +
      'passes any robot check or navigates, says the page is ready, then read_page without url (or with tab) reads it.',
    input: { url: z.string().url() },
    run: (fc, a) => openPage(a.url),
  },

  list_tabs: {
    description: 'The tabs open in the visible browser window: number, title, url, the url asked for, and what the last ' +
      'read found (outcome, reason).',
    input: {},
    run: () => listTabs(),
  },

  close_tabs: {
    local: true,
    description: 'Close tabs of the visible browser window, by number. Only those whose full text was read, or that ' +
      'are known to have none; a tab where a full text may still be found stays open for the user.',
    input: { tabs: z.array(z.number().int().min(1)).min(1).describe('tab numbers, from read_page or list_tabs') },
    run: (fc, a) => closeTabs(a.tabs),
  },

  // ---- analysing the collected full texts (references.md, "Analysing the collected full texts")

  fulltext_candidates: {
    description: 'Draw at random collected full texts that were not analysed yet (one by default), with their file to ' +
      'read, their stored source if any, and counts (stats). missing: true means that the file is not on this machine.',
    input: { count: z.number().int().min(1).max(50).default(1) },
    run: (fc, a) => fulltextCandidates(fc, a.count ?? 1),
  },

  find_fulltexts: {
    description: 'List the collected full texts whose title, url, note or source (title, authors, doi) contain the query ' +
      '(all without one), with their status and the note of their analysis.',
    input: {
      query: z.string().default(''),
      status: z.enum(FULLTEXT_STATUSES).optional(),
      limit: z.number().int().min(1).max(5000).default(50),
    },
    run: (fc, a) => findFulltexts(fc, { query: a.query ?? '', status: a.status ?? null, limit: a.limit ?? 50 }),
  },

  add_fulltext: {
    write: true,
    description: 'Add one full text to those to analyse, from a text file of the project folder (convert a PDF first with ' +
      'pdftotext -layout). The text is copied to work/fulltexts/<id>.txt. Its source is found by address, title or DOI ' +
      'unless source_id is given. Refused (FULLTEXT_EXISTS) when its source, address or content is already there.',
    input: {
      file: z.string().min(1).describe('text file, e.g. work/pages/<name>.txt'),
      url: z.string().url().optional().describe('where the text comes from; by default the first line of the file when it is a url'),
      title: z.string().max(MAX_SOURCE_TITLE).optional().describe('by default the title of its source, or a line of the text'),
      source_id: id.optional(),
      replace: z.boolean().default(false).describe('put this copy in place of the one already there, to be analysed again'),
    },
    run: (fc, a) => addFulltext(fc, { file: a.file, url: a.url, title: a.title, sourceId: a.source_id, replace: a.replace ?? false }),
  },

  collect_fulltexts: {
    write: true,
    description: 'Add every new full text of a folder of saved texts, by default work/pages/ (the pages of read_page): ' +
      'run it after collecting new ones. Abstracts and copies of a text already there are left out; long texts ' +
      'not certain to be full texts are listed in doubtful, to add with add_fulltext. Subfolders are not read.',
    input: {
      dir: z.string().min(1).optional().describe('folder of .txt files; by default work/pages'),
      dry_run: z.boolean().default(false),
    },
    run: (fc, a) => collectFulltexts(fc, { dir: a.dir, dryRun: a.dry_run ?? false }),
  },

  record_fulltext: {
    write: true,
    description: 'Record that a full text was analysed, or dismissed (not a full text, unreadable, not the article expected): ' +
      'it is not drawn again. Recording again replaces the outcome and the note. title and source_id correct those stored.',
    input: {
      id,
      outcome: z.enum(FULLTEXT_OUTCOMES),
      note: z.string().min(1).max(MAX_FULLTEXT_NOTE).describe('what the analysis found and changed, or why the text is dismissed'),
      title: z.string().max(MAX_SOURCE_TITLE).optional(),
      source_id: id.nullable().optional(),
    },
    run: (fc, a) => recordFulltext(fc, { id: a.id, outcome: a.outcome, note: a.note, title: a.title, sourceId: a.source_id }),
  },

  reset_fulltexts: {
    write: true,
    description: 'Put full texts back among those to analyse (their outcome and note are dropped).',
    input: { ids: z.array(id).min(1) },
    run: (fc, a) => resetFulltexts(fc, a.ids),
  },

  // ---- restructuring helpers: structure and links only

  retire_node: {
    write: true,
    description: 'Retire a node once what it held has moved elsewhere (cards moved with move_cards, ' +
      'description merged in an editing session): moves its children under `into`, re-points its ' +
      'outgoing and incoming links to `into`, then deletes it. A deck must have no cards left. Links that ' +
      'would become self-links or ancestor links, or that already exist, are dropped and listed in ' +
      'links_dropped. `into` may be its parent (to dissolve a category). Use dry_run first.',
    input: {
      id: id.describe('the node to retire'),
      into: id.describe('the node that took over what it held'),
      dry_run: z.boolean().default(false).describe('report what would happen, change nothing'),
    },
    run: (fc, a) => {
      refuseIfDumped(fc, [a.id], 'retiring it');
      return fc.retireNode(a.id, a.into, { dryRun: a.dry_run ?? false });
    },
  },

  copy_links: {
    write: true,
    description: 'Copy (or, with move: true, move) the links of node `from` to node `to`, keeping their ' +
      'notes. direction "out": from->X becomes to->X; "in": X->from becomes X->to. ids limits it to those ' +
      'X. Invalid or existing links are skipped and listed.',
    input: {
      from: id,
      to: id,
      direction: z.enum(['out', 'in']).default('out'),
      ids: z.array(id).optional().describe('only the links with these nodes (default: all)'),
      move: z.boolean().default(false).describe('also remove the original links that were copied'),
      dry_run: z.boolean().default(false).describe('report what would happen, change nothing'),
    },
    run: (fc, a) => fc.copyLinks(a.from, a.to, {
      direction: a.direction ?? 'out', ids: a.ids ?? null, move: a.move ?? false, dryRun: a.dry_run ?? false,
    }),
  },

  snapshot: {
    local: true,
    description: 'Save a consistent copy of the database to <snapshot folder>/<label>.db (data/snapshots/ ' +
      'next to the DB, or FC_SNAPSHOT_DIR): take one before each restructuring step. Restoring is manual ' +
      '(see CLAUDE.md).',
    input: { label: z.string().min(1).describe('file name: letters, digits, ".", "_", "-"') },
    run: (fc, a) => fc.snapshot(a.label),
  },

  list_snapshots: {
    local: true,
    description: 'List the snapshots in the snapshot folder.',
    input: {},
    run: (fc) => fc.listSnapshots(),
  },

  // ---- content-editing session (server/edit-session.js); file-system ops, so not served over HTTP

  edit_start: {
    write: true,
    description: 'Open a content-editing session: clears the edit folder. Refused with ' +
      'EDIT_SESSION_OPEN if the open session has uncommitted edits, unless discard is true.',
    input: { discard: z.boolean().default(false).describe('drop the uncommitted edits of an open session') },
    run: (fc, a) => editStart(fc, { discard: a.discard ?? false }),
  },

  edit_dump: {
    write: true,
    description: 'Write nodes to <edit folder>/<id>.md so they can be edited with file tools: a category ' +
      'as its description; a deck as its description then one "## Card <id>" section per card with ' +
      '"### Question", "### Short answer" and "### Explanation". Needs an open session; never overwrites ' +
      'a file already modified.',
    input: { ids: z.array(id).min(1).describe('node ids to dump') },
    run: (fc, a) => editDump(fc, a.ids),
  },

  edit_status: {
    local: true,
    description: 'State of the editing session: dumped files, which are modified, their card counts and ' +
      'problems (format, limits), and stray files.',
    input: {},
    run: (fc) => editStatus(fc),
  },

  edit_close: {
    write: true,
    description: 'Close the editing session: checks every file (format, limits, deck sizes, cards ' +
      'appearing twice or missing, nodes not changed in the database meanwhile, no stray files), writes ' +
      'the changes in one transaction (descriptions, card texts, order, cards moved between files, ' +
      '"## Card new" sections), then clears the folder. On any problem nothing is written ' +
      '(EDIT_INVALID) and the session stays open. Cards removed from every file are deleted only with ' +
      'allow_delete: true. With discard: true, just clears the folder.',
    input: {
      discard: z.boolean().default(false).describe('drop all edits instead of committing them'),
      allow_delete: z.boolean().default(false).describe('delete the cards that are in no file'),
      reason: logReason('when the text of a fact-checked card changes, or a card in fact-checking is deleted; it is logged for each of them'),
    },
    run: (fc, a) => editClose(fc, { discard: a.discard ?? false, allowDelete: a.allow_delete ?? false, reason: a.reason }),
  },

  check: {
    description: 'Verify every rule; returns {problems, warnings}. problems must be empty; warnings list ' +
      'decks to rebalance, empty categories, image files to tidy (svg/ and svg-tools/), and fact-checking ' +
      'to finish. Card images (svg_images.md) and citations (references.md) are checked too.',
    input: {},
    run: (fc) => fc.check(),
  },

  // ---- the static site (bin/publish publishes it)

  export_site: {
    local: true,
    description: 'Generate the static site (HTML, MathJax) from the database into an empty or new folder.',
    input: { dir: z.string().min(1).describe('target folder (must not exist, or be empty)') },
    run: (fc, a) => exportSite(fc, a.dir),
  },

};

/** Validate args against an op's schema, then run it. */
export async function runOp(fc, name, args = {}) {
  const op = ops[name];
  if (!op) throw new FcError('UNKNOWN_OP', `unknown operation "${name}"`);
  const parsed = z.object(op.input).strict().safeParse(args);
  if (!parsed.success) {
    throw new FcError('INVALID_INPUT', parsed.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '));
  }
  return op.run(fc, parsed.data);
}
