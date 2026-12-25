// Flashcards tree storage layer (SQLite).
//
// Every rule of the tree is enforced here, so the REST API, the MCP server and the CLI cannot
// diverge. The code checks each rule first, with a precise error code and message; SQL triggers
// are safety nets that hold even for writes that bypass this class.
//   - a single root, which is a category; every other node has exactly one parent
//   - two kinds of nodes: categories (organise the tree, no tags, no cards) and decks
//     (leaves: no child nodes, 1-10 tags, up to MAX_CARDS cards)
//   - at most MAX_CHILDREN children per category: split it first
//   - card fields and descriptions have length limits
//   - language: a node whose language is not DEFAULT_LANG imposes its language on its whole
//     subtree (equivalently: a node has its parent's language unless the parent is DEFAULT_LANG)
//   - links only to nodes that are not ancestors of the source (nor itself)
//
// The database is versioned in git, so it uses the rollback journal (journal_mode = DELETE):
// after each transaction data/flashcards.db is complete on its own, ready to be committed.
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SUBJECTS } from '../shared/evidence.js';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_LANG, MAX_ANSWER, MAX_CARDS, MAX_CHILDREN, MAX_DESCRIPTION, MAX_EXPLANATION, MAX_QUESTION, MAX_QUESTION_TEXT,
  MAX_TAGS, MIN_CARDS_WARN, MIN_TAGS, TARGET_CARDS,
  MAX_FACT_CHECK_SUMMARY, MAX_ADVICE_TEXT, MAX_CARD_QUOTES, MAX_CHECK_ENVIRONMENT, MAX_CHECK_OUTPUT, MAX_CHECK_PROGRAM, MAX_LOG_REASON, MAX_LOG_SIZE, MAX_JUSTIFICATION, MAX_QUOTE, MAX_LOCATOR, MAX_SOURCE_FIELD, MAX_SOURCE_NOTE, MAX_SOURCE_TITLE,
  MAX_FACT_ASSESSMENT, MAX_FACT_SOURCE, MAX_FACT_TEXT,
} from './limits.js';
import { sceneFile, sceneIds, sceneProblems, sceneTitle } from '../shared/scene.js';
import { searchText } from '../shared/render.js';
import { contentVersion, generatorFiles, imageIds, imageKey, imageKeys, imageTitle, parseImageKey, SLOTS, svgProblems } from '../shared/svg-image.js';

export {
  DEFAULT_LANG, MAX_ANSWER, MAX_CARDS, MAX_CHILDREN, MAX_DESCRIPTION, MAX_EXPLANATION, MAX_QUESTION, MAX_QUESTION_TEXT,
  MAX_TAGS, MIN_CARDS_WARN, MIN_TAGS, TARGET_CARDS,
  MAX_FACT_CHECK_SUMMARY, MAX_JUSTIFICATION, MAX_LOCATOR, MAX_SOURCE_FIELD, MAX_SOURCE_NOTE, MAX_SOURCE_TITLE,
  MAX_FACT_ASSESSMENT, MAX_FACT_SOURCE, MAX_FACT_TEXT,
};

// Bibliographic references (references.md)
export const SOURCE_KINDS = ['article', 'review', 'meta-analysis', 'guideline', 'book', 'web', 'other'];
// How much of a source was read: in full; only its abstract, the full text not looked for on the
// publisher's page yet; only its abstract, the publisher's page being behind a paywall; not recorded.
export const SOURCE_ACCESS = ['full_text', 'abstract_untried', 'abstract_paywalled', 'unknown'];
// Who publishes a source (its venue), and the subject of a journal: they group the references page.
export const VENUE_TYPES = ['journal', 'institution', 'reference', 'other'];
export const VENUE_CATEGORIES = [
  'general-medicine', 'nutrition', 'endocrinology', 'gastroenterology', 'immunology', 'neurology',
  'other-specialties', 'pharmacology', 'biology', 'multidisciplinary',
];
export const STANCES = ['supports', 'nuances', 'contradicts'];
export const VERDICTS = ['confirmed', 'corrected'];
const SUPPORTING = "('supports', 'nuances')";

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_DB_PATH = process.env.FC_DB || path.join(ROOT_DIR, 'data', 'flashcards.db');

export class FcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const CARD_FIELDS = {
  question: { max: MAX_QUESTION, code: 'QUESTION_TOO_LARGE', label: 'question', required: true },
  question_text: { max: MAX_QUESTION_TEXT, code: 'QUESTION_TEXT_TOO_LARGE', label: 'question text', required: false },
  short_answer: { max: MAX_ANSWER, code: 'ANSWER_TOO_LARGE', label: 'short answer', required: true },
  explanation: { max: MAX_EXPLANATION, code: 'EXPLANATION_TOO_LARGE', label: 'explanation', required: false },
};

// Tables, indexes and full-text indexes: created once.
/** The columns of `sources` added to older databases by _migrateSourceAccess. */
// What the document studies: null until someone looked, else a list of SUBJECTS, as text in their order.
const SUBJECT_LISTS = ['none', 'synthesis', ...[1, 2, 3, 4, 5, 6, 7].map((bits) => SUBJECTS.slice(0, 3).filter((_, i) => bits & (1 << i)).join(','))];
const SUBJECTS_COLUMN = `subjects TEXT CHECK (subjects IN (${SUBJECT_LISTS.map((l) => `'${l}'`).join(', ')}))`;
const subjectList = (text) => (text ? text.split(',') : null);

const ACCESS_COLUMNS = [
  `access TEXT NOT NULL DEFAULT 'unknown' CHECK (access IN (${SOURCE_ACCESS.map((a) => `'${a}'`).join(', ')}))`,
  'access_checked TEXT', // YYYY-MM-DD: the day the access was last checked
];

/** The columns of `facts` added to older databases by _migrateFactAssessment. */
const ASSESSMENT_COLUMNS = [
  "assessment TEXT NOT NULL DEFAULT ''", // what fact-checking found about the fact; '' until then
  'assessed_at TEXT',
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS nodes (
  id          INTEGER PRIMARY KEY,
  parent_id   INTEGER REFERENCES nodes(id) ON DELETE RESTRICT,
  kind        TEXT NOT NULL CHECK (kind IN ('category', 'deck')),
  title       TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  lang        TEXT NOT NULL DEFAULT '${DEFAULT_LANG}',
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX IF NOT EXISTS nodes_parent ON nodes(parent_id);
-- only one node may have no parent
CREATE UNIQUE INDEX IF NOT EXISTS nodes_single_root ON nodes((parent_id IS NULL)) WHERE parent_id IS NULL;

CREATE TABLE IF NOT EXISTS node_tags (
  node_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  tag     TEXT NOT NULL,
  PRIMARY KEY (node_id, tag)
);
CREATE INDEX IF NOT EXISTS node_tags_tag ON node_tags(tag);

CREATE TABLE IF NOT EXISTS links (
  from_id    INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  to_id      INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  note       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (from_id, to_id),
  CHECK (from_id <> to_id)
);
CREATE INDEX IF NOT EXISTS links_to ON links(to_id);

-- AUTOINCREMENT: the id of a deleted card is never given to a new card, so a card's id names its
-- illustration (svg/<id>.svg) for good.
CREATE TABLE IF NOT EXISTS cards (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id      INTEGER NOT NULL REFERENCES nodes(id) ON DELETE RESTRICT,
  position     INTEGER NOT NULL DEFAULT 0,
  question     TEXT NOT NULL CHECK (length(trim(question)) > 0),
  short_answer TEXT NOT NULL CHECK (length(trim(short_answer)) > 0),
  explanation  TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now')),
  -- the question as plain text, for the search of the site: made from the question
  -- (searchText in shared/render.js), or written by hand when question_text_custom is 1
  question_text        TEXT NOT NULL DEFAULT '',
  question_text_custom INTEGER NOT NULL DEFAULT 0,
  -- raised by 1 by each change to the text, the citations (triggers cards_version_*) or the media
  -- (syncMedia) of the card: the site tells the readers which cards changed since they disagreed
  version              INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS cards_deck ON cards(deck_id, position);

-- Cards judged not to need an illustration (svg_images.md): left out of image_candidates.
CREATE TABLE IF NOT EXISTS card_no_image (
  card_id    INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The images and scenes of the cards as they were when last counted in cards.version (syncMedia).
CREATE TABLE IF NOT EXISTS card_media (
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  slot    TEXT NOT NULL CHECK (slot IN ('question', 'answer', 'explanation', 'scene')),
  hash    TEXT NOT NULL,
  PRIMARY KEY (card_id, slot)
);

-- Bibliographic references (references.md). A source is stored once and cited by any number of
-- cards; each citation says whether the source supports, nuances or contradicts the card, and why.
CREATE TABLE IF NOT EXISTS sources (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  url        TEXT NOT NULL CHECK (url LIKE 'http://%' OR url LIKE 'https://%'),
  doi        TEXT,
  title      TEXT NOT NULL CHECK (length(trim(title)) > 0),
  venue      TEXT NOT NULL DEFAULT '',
  year       INTEGER CHECK (year IS NULL OR year BETWEEN 1000 AND 2200),
  authors    TEXT NOT NULL DEFAULT '',
  kind       TEXT NOT NULL DEFAULT 'other'
             CHECK (kind IN ('article', 'review', 'meta-analysis', 'guideline', 'book', 'web', 'other')),
  note       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  ${ACCESS_COLUMNS.join(',\n  ')},
  ${SUBJECTS_COLUMN}
);
CREATE UNIQUE INDEX IF NOT EXISTS sources_url ON sources(url);
CREATE UNIQUE INDEX IF NOT EXISTS sources_doi ON sources(doi) WHERE doi IS NOT NULL;

-- The type of each venue (sources.venue), and the subject category of the journals. The categories
-- are checked in the code only, so that adding one needs no change to the table.
CREATE TABLE IF NOT EXISTS venues (
  name     TEXT PRIMARY KEY CHECK (length(trim(name)) > 0),
  type     TEXT NOT NULL CHECK (type IN ('journal', 'institution', 'reference', 'other')),
  category TEXT NOT NULL DEFAULT '' CHECK (category = '' OR type = 'journal')
);

CREATE TABLE IF NOT EXISTS card_sources (
  card_id       INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  source_id     INTEGER NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
  stance        TEXT NOT NULL CHECK (stance IN ('supports', 'nuances', 'contradicts')),
  justification TEXT NOT NULL CHECK (length(trim(justification)) > 0),
  locator       TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (card_id, source_id)
);
CREATE INDEX IF NOT EXISTS card_sources_source ON card_sources(source_id);

-- The quotes of a citation (server/quotes.js): the start of a passage of the source and, when it is
-- not empty, its end, in the words of the source. origin: the text the passage is in.
CREATE TABLE IF NOT EXISTS card_quotes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id    INTEGER NOT NULL,
  source_id  INTEGER NOT NULL,
  start_text TEXT NOT NULL CHECK (length(trim(start_text)) > 0),
  end_text   TEXT NOT NULL DEFAULT '',
  length     INTEGER NOT NULL CHECK (length > 0), -- of the whole passage, in characters
  origin     TEXT NOT NULL CHECK (origin IN ('abstract', 'full_text')),
  locator    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (card_id, source_id) REFERENCES card_sources(card_id, source_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS card_quotes_citation ON card_quotes(card_id, source_id);

-- The collected full texts, analysed one by one (server/fulltexts.js). Only what identifies a text is
-- here: the text itself is in work/fulltexts/<id>.txt, out of git. outcome: null until analysed.
CREATE TABLE IF NOT EXISTS fulltexts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id   INTEGER UNIQUE REFERENCES sources(id) ON DELETE SET NULL,
  url         TEXT UNIQUE,
  title       TEXT NOT NULL CHECK (length(trim(title)) > 0),
  length      INTEGER NOT NULL,
  hash        TEXT NOT NULL UNIQUE,
  outcome     TEXT CHECK (outcome IN ('analyzed', 'dismissed')),
  note        TEXT NOT NULL DEFAULT '',
  added_at    TEXT NOT NULL DEFAULT (datetime('now')),
  analyzed_at TEXT
);

-- Cards judged not to need fact-checking: left out of source_candidates.
CREATE TABLE IF NOT EXISTS card_no_source (
  card_id    INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cards judged to need fact-checking and not checked yet: labelled "to be fact-checked" on the
-- site. A card has at most one of: this mark, a "no source" mark, a verdict.
CREATE TABLE IF NOT EXISTS card_to_check (
  card_id    INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The verdict of a card's fact check; card_hash is the card's text when it was checked, so that
-- check() can tell a card edited since.
CREATE TABLE IF NOT EXISTS card_fact_check (
  card_id    INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  verdict    TEXT NOT NULL CHECK (verdict IN ('confirmed', 'corrected')),
  summary    TEXT NOT NULL CHECK (length(trim(summary)) > 0),
  card_hash  TEXT NOT NULL,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Verbatim facts (CLAUDE.md, "Verbatim facts"): what a source states, word for word, whatever the
-- fact-checking of the cards says. A fact is written once and never changed nor deleted (triggers
-- facts_fixed_*): only its assessment, filled during fact-checking, can be written. It is on any number of cards, and never leaves its last card (card_facts_last).
CREATE TABLE IF NOT EXISTS facts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  code       TEXT NOT NULL UNIQUE CHECK (length(trim(code)) > 0),
  text       TEXT NOT NULL CHECK (length(trim(text)) > 0),
  source_id  INTEGER NOT NULL CHECK (source_id > 0), -- its name is not in the database, which is public: factSourceNames()
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ${ASSESSMENT_COLUMNS.join(',\n  ')}
);
CREATE TABLE IF NOT EXISTS card_facts (
  card_id    INTEGER NOT NULL REFERENCES cards(id) ON DELETE RESTRICT,
  fact_id    INTEGER NOT NULL REFERENCES facts(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (card_id, fact_id)
);
CREATE INDEX IF NOT EXISTS card_facts_fact ON card_facts(fact_id);

-- The log of the fact-checking (server/check-log.js), written by the log_* triggers only: what
-- happened to a card whose facts are checked, with the values before and after as JSON. Entries are never
-- changed, and only the oldest are deleted, by the database, when the table passes MAX_LOG_SIZE bytes. Those with
-- the origin "reconstructed", deduced from the git history, can be deleted.
-- card_id is not a foreign key: the entries of a deleted card stay.
CREATE TABLE IF NOT EXISTS check_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  at        TEXT NOT NULL DEFAULT (datetime('now')),
  kind      TEXT NOT NULL CHECK (kind IN ('confirmed', 'corrected', 'changed', 'evidence', 'reset', 'deleted', 'assessed', 'tested')),
  origin    TEXT NOT NULL DEFAULT 'logged' CHECK (origin IN ('logged', 'reconstructed')),
  card_id   INTEGER,
  source_id INTEGER,
  fact_id   INTEGER,
  reason    TEXT NOT NULL DEFAULT '',
  before    TEXT,
  after     TEXT,
  summary   TEXT NOT NULL DEFAULT '',
  sources   TEXT,
  size      INTEGER GENERATED ALWAYS AS (100 + length(CAST(reason || summary || coalesce(before, '') || coalesce(after, '') || coalesce(sources, '') AS BLOB))) STORED
);
CREATE INDEX IF NOT EXISTS check_log_card ON check_log(card_id);
CREATE INDEX IF NOT EXISTS check_log_size ON check_log(id, size);
-- The advice a card could be taken for, and is not: each kind has a warning, shown on its cards, as JSON
-- {language: text}. "none" on a card: someone looked, and it needs no warning; no row: nobody looked yet.
CREATE TABLE IF NOT EXISTS advice_kinds (
  code  TEXT PRIMARY KEY CHECK (code <> 'none'),
  texts TEXT NOT NULL CHECK (json_valid(texts))
);
CREATE TABLE IF NOT EXISTS card_advice (
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL,
  PRIMARY KEY (card_id, kind)
);
-- The automatic check of a card on software: the code that was run, on what, and what it gave
-- (software_checks.md). card_hash: the text of the card at that time, as in card_fact_check.
CREATE TABLE IF NOT EXISTS card_software_check (
  card_id     INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  verdict     TEXT NOT NULL CHECK (verdict IN ('confirmed', 'corrected')),
  environment TEXT NOT NULL CHECK (length(trim(environment)) > 0 AND length(environment) <= ${MAX_CHECK_ENVIRONMENT}),
  program     TEXT NOT NULL CHECK (length(trim(program)) > 0 AND length(program) <= ${MAX_CHECK_PROGRAM}),
  output      TEXT NOT NULL CHECK (length(trim(output)) > 0 AND length(output) <= ${MAX_CHECK_OUTPUT}),
  card_hash   TEXT NOT NULL,
  checked_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
-- The text a card had before its check under way: the "before" of the verdict to come.
CREATE TABLE IF NOT EXISTS card_text_before (
  card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  text    TEXT NOT NULL
);
-- The reason of the change under way; set only inside a transaction, never committed (_withReason).
CREATE TABLE IF NOT EXISTS fc_reason (reason TEXT NOT NULL);

-- Set only inside a bulk transaction (split, retire, editing session), never committed: lets
-- nodes and cards pass through a full parent or deck; the counts are checked again at the end.
CREATE TABLE IF NOT EXISTS fc_bulk (flag INTEGER PRIMARY KEY);

CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(title, description, content='nodes', content_rowid='id');
CREATE TRIGGER IF NOT EXISTS nodes_fts_ai AFTER INSERT ON nodes BEGIN
  INSERT INTO nodes_fts(rowid, title, description) VALUES (NEW.id, NEW.title, NEW.description);
END;
CREATE TRIGGER IF NOT EXISTS nodes_fts_ad AFTER DELETE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, title, description) VALUES ('delete', OLD.id, OLD.title, OLD.description);
END;
CREATE TRIGGER IF NOT EXISTS nodes_fts_au AFTER UPDATE OF title, description ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, title, description) VALUES ('delete', OLD.id, OLD.title, OLD.description);
  INSERT INTO nodes_fts(rowid, title, description) VALUES (NEW.id, NEW.title, NEW.description);
END;

CREATE VIRTUAL TABLE IF NOT EXISTS cards_fts USING fts5(question, short_answer, explanation, content='cards', content_rowid='id');
CREATE TRIGGER IF NOT EXISTS cards_fts_ai AFTER INSERT ON cards BEGIN
  INSERT INTO cards_fts(rowid, question, short_answer, explanation) VALUES (NEW.id, NEW.question, NEW.short_answer, NEW.explanation);
END;
CREATE TRIGGER IF NOT EXISTS cards_fts_ad AFTER DELETE ON cards BEGIN
  INSERT INTO cards_fts(cards_fts, rowid, question, short_answer, explanation) VALUES ('delete', OLD.id, OLD.question, OLD.short_answer, OLD.explanation);
END;
CREATE TRIGGER IF NOT EXISTS cards_fts_au AFTER UPDATE OF question, short_answer, explanation ON cards BEGIN
  INSERT INTO cards_fts(cards_fts, rowid, question, short_answer, explanation) VALUES ('delete', OLD.id, OLD.question, OLD.short_answer, OLD.explanation);
  INSERT INTO cards_fts(rowid, question, short_answer, explanation) VALUES (NEW.id, NEW.question, NEW.short_answer, NEW.explanation);
END;
`;

// Rule triggers: they embed the limits, so they are dropped and re-created at every open. A
// change in server/limits.js then applies to an existing database; `check` reports any content
// that breaks a lowered limit.
const CHECKED = (id) => `EXISTS (SELECT 1 FROM card_fact_check WHERE card_id = ${id})`;
const TESTED = (id) => `EXISTS (SELECT 1 FROM card_software_check WHERE card_id = ${id})`;
const IN_CHECKING = (id) => `(${CHECKED(id)} OR ${TESTED(id)} OR EXISTS (SELECT 1 FROM card_sources WHERE card_id = ${id})
      OR EXISTS (SELECT 1 FROM card_to_check WHERE card_id = ${id}))`;
const TEXT_CHANGED = 'NEW.question <> OLD.question OR NEW.short_answer <> OLD.short_answer OR NEW.explanation <> OLD.explanation';
const TEXT_JSON = (c) => `json_object('question', ${c}.question, 'short_answer', ${c}.short_answer, 'explanation', ${c}.explanation)`;
const SOURCES_JSON = (id) => `(SELECT json_group_array(json_object('id', source_id, 'stance', stance)) FROM card_sources WHERE card_id = ${id})`;
const REASON = "coalesce((SELECT reason FROM fc_reason), '')";
const NEEDS_REASON = `SELECT RAISE(ABORT, 'REASON_REQUIRED: this change concerns the fact-checking of a card and is logged: give its reason')
      WHERE NOT EXISTS (SELECT 1 FROM fc_reason)`;
const LOG_VERDICT = `INSERT INTO check_log(kind, card_id, reason, before, after, summary, sources)
      SELECT NEW.verdict, NEW.card_id, ${REASON}, (SELECT text FROM card_text_before WHERE card_id = NEW.card_id), ${TEXT_JSON('c')},
        NEW.summary, ${SOURCES_JSON('NEW.card_id')} FROM cards c WHERE c.id = NEW.card_id;
      DELETE FROM card_text_before WHERE card_id = NEW.card_id;`;
// the text before is that of the last run; a fact check under way keeps its own
const LOG_TESTED = `INSERT INTO check_log(kind, card_id, reason, before, after, summary)
      SELECT 'tested', NEW.card_id, ${REASON}, CASE NEW.verdict WHEN 'corrected' THEN (SELECT text FROM card_text_before WHERE card_id = NEW.card_id) END,
        ${TEXT_JSON('c')}, NEW.environment || char(10) || NEW.program || char(10) || NEW.output FROM cards c WHERE c.id = NEW.card_id;
      DELETE FROM card_text_before WHERE card_id = NEW.card_id AND NOT ${CHECKED('NEW.card_id')}
        AND NOT EXISTS (SELECT 1 FROM card_sources WHERE card_id = NEW.card_id) AND NOT EXISTS (SELECT 1 FROM card_to_check WHERE card_id = NEW.card_id);`;
const EVIDENCE = (c) => `json_object('stance', ${c}.stance, 'justification', ${c}.justification)`;

/** The kinds of advice a new database starts with; the others are added with define_advice. */
const FIRST_ADVICE = {
  medical: { en: 'This is not medical advice. Talk to a doctor or a pharmacist before any decision about your health.',
    fr: 'Ceci n’est pas un avis médical. Parlez-en à un médecin ou à un pharmacien avant toute décision sur votre santé.' },
  legal: { en: 'This is not legal advice. The law depends on the country and changes: ask a lawyer about your own case.',
    fr: 'Ceci n’est pas un avis juridique. Le droit dépend du pays et change : consultez un avocat pour votre situation.' },
  financial: { en: 'This is not financial advice. Ask a qualified adviser before committing your money.',
    fr: 'Ceci n’est pas un conseil financier. Consultez un conseiller qualifié avant d’engager votre argent.' },
  safety: { en: 'These are not safety instructions. Follow those of the manufacturer, and the rules that apply where you are.',
    fr: 'Ce ne sont pas des consignes de sécurité. Suivez celles du fabricant et les règles en vigueur là où vous êtes.' },
};

const RULE_TRIGGERS = {
  card_advice_kind: `BEFORE INSERT ON card_advice WHEN NEW.kind <> 'none' AND NOT EXISTS (SELECT 1 FROM advice_kinds WHERE code = NEW.kind)
    BEGIN SELECT RAISE(ABORT, 'INVALID_ADVICE: there is no such kind of advice: define it first (define_advice)'); END`,
  card_advice_alone: `BEFORE INSERT ON card_advice WHEN EXISTS
    (SELECT 1 FROM card_advice WHERE card_id = NEW.card_id AND (kind = 'none' OR NEW.kind = 'none') AND kind <> NEW.kind)
    BEGIN SELECT RAISE(ABORT, 'INVALID_ADVICE: "none" stands alone'); END`,
  // the log of the fact-checking: nothing it covers can be done without leaving an entry
  log_text_reason: `BEFORE UPDATE OF question, short_answer, explanation ON cards WHEN (${TEXT_CHANGED}) AND (${CHECKED('OLD.id')} OR ${TESTED('OLD.id')})
    BEGIN ${NEEDS_REASON}; END`,
  log_text_before: `AFTER UPDATE OF question, short_answer, explanation ON cards WHEN (${TEXT_CHANGED}) AND ${IN_CHECKING('OLD.id')}
    BEGIN INSERT OR IGNORE INTO card_text_before(card_id, text) VALUES (OLD.id, ${TEXT_JSON('OLD')}); END`,
  log_text: `AFTER UPDATE OF question, short_answer, explanation ON cards WHEN (${TEXT_CHANGED}) AND (${CHECKED('OLD.id')} OR ${TESTED('OLD.id')})
    BEGIN INSERT INTO check_log(kind, card_id, reason, before, after) VALUES ('changed', OLD.id, ${REASON}, ${TEXT_JSON('OLD')}, ${TEXT_JSON('NEW')}); END`,
  log_verdict_reason_ins: `BEFORE INSERT ON card_fact_check BEGIN ${NEEDS_REASON}; END`,
  log_verdict_reason_upd: `BEFORE UPDATE ON card_fact_check BEGIN ${NEEDS_REASON}; END`,
  log_verdict_ins: `AFTER INSERT ON card_fact_check BEGIN ${LOG_VERDICT} END`,
  log_verdict_upd: `AFTER UPDATE ON card_fact_check BEGIN ${LOG_VERDICT} END`,
  log_tested_reason_ins: `BEFORE INSERT ON card_software_check BEGIN ${NEEDS_REASON}; END`,
  log_tested_reason_upd: `BEFORE UPDATE ON card_software_check BEGIN ${NEEDS_REASON}; END`,
  log_tested_ins: `AFTER INSERT ON card_software_check BEGIN ${LOG_TESTED} END`,
  log_tested_upd: `AFTER UPDATE ON card_software_check BEGIN ${LOG_TESTED} END`,
  log_untested: `BEFORE DELETE ON card_software_check WHEN EXISTS (SELECT 1 FROM cards WHERE id = OLD.card_id)
    BEGIN ${NEEDS_REASON}; INSERT INTO check_log(kind, card_id, reason) VALUES ('reset', OLD.card_id, ${REASON}); END`,
  log_reset: `BEFORE DELETE ON card_fact_check WHEN EXISTS (SELECT 1 FROM cards WHERE id = OLD.card_id)
    BEGIN ${NEEDS_REASON}; INSERT INTO check_log(kind, card_id, reason) VALUES ('reset', OLD.card_id, ${REASON}); END`,
  log_delete: `BEFORE DELETE ON cards WHEN ${IN_CHECKING('OLD.id')}
    BEGIN ${NEEDS_REASON}; INSERT INTO check_log(kind, card_id, reason, before, sources)
      VALUES ('deleted', OLD.id, ${REASON}, ${TEXT_JSON('OLD')}, ${SOURCES_JSON('OLD.id')}); END`,
  log_cite: `AFTER INSERT ON card_sources WHEN ${CHECKED('NEW.card_id')}
    BEGIN INSERT INTO check_log(kind, card_id, source_id, reason, after) VALUES ('evidence', NEW.card_id, NEW.source_id, ${REASON}, ${EVIDENCE('NEW')}); END`,
  log_recite: `AFTER UPDATE OF stance, justification ON card_sources
    WHEN ${CHECKED('NEW.card_id')} AND (NEW.stance <> OLD.stance OR NEW.justification <> OLD.justification)
    BEGIN INSERT INTO check_log(kind, card_id, source_id, reason, before, after)
      VALUES ('evidence', NEW.card_id, NEW.source_id, ${REASON}, ${EVIDENCE('OLD')}, ${EVIDENCE('NEW')}); END`,
  log_uncite: `BEFORE DELETE ON card_sources WHEN ${CHECKED('OLD.card_id')} AND EXISTS (SELECT 1 FROM cards WHERE id = OLD.card_id)
    BEGIN ${NEEDS_REASON}; INSERT INTO check_log(kind, card_id, source_id, reason, before)
      VALUES ('evidence', OLD.card_id, OLD.source_id, ${REASON}, ${EVIDENCE('OLD')}); END`,
  log_assess: `AFTER UPDATE OF assessment ON facts WHEN NEW.assessment <> OLD.assessment
    BEGIN INSERT INTO check_log(kind, card_id, fact_id, before, after)
      VALUES ('assessed', (SELECT min(card_id) FROM card_facts WHERE fact_id = NEW.id), NEW.id,
        json_object('assessment', OLD.assessment), json_object('assessment', NEW.assessment)); END`,
  check_log_fixed_upd: `BEFORE UPDATE ON check_log
    BEGIN SELECT RAISE(ABORT, 'LOG_FIXED: the log of the fact-checking is never changed'); END`,
  check_log_fixed_del: `BEFORE DELETE ON check_log WHEN OLD.origin = 'logged'
    AND (SELECT sum(size) FROM check_log WHERE id >= OLD.id) <= ${MAX_LOG_SIZE}
    BEGIN SELECT RAISE(ABORT, 'LOG_FIXED: the log of the fact-checking is only trimmed when it is over its size'); END`,
  check_log_trim: `AFTER INSERT ON check_log WHEN (SELECT sum(size) FROM check_log) > ${MAX_LOG_SIZE}
    BEGIN DELETE FROM check_log WHERE id IN
      (SELECT id FROM (SELECT id, sum(size) OVER (ORDER BY id DESC) AS total FROM check_log) WHERE total > ${MAX_LOG_SIZE}); END`,
  nodes_max_children_ins: `BEFORE INSERT ON nodes WHEN NEW.parent_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM fc_bulk)
    AND (SELECT count(*) FROM nodes WHERE parent_id = NEW.parent_id) >= ${MAX_CHILDREN}
    BEGIN SELECT RAISE(ABORT, 'PARENT_FULL: parent already has ${MAX_CHILDREN} children: split it first'); END`,
  nodes_max_children_upd: `BEFORE UPDATE OF parent_id ON nodes WHEN NEW.parent_id IS NOT NULL
    AND NEW.parent_id IS NOT OLD.parent_id AND NOT EXISTS (SELECT 1 FROM fc_bulk)
    AND (SELECT count(*) FROM nodes WHERE parent_id = NEW.parent_id) >= ${MAX_CHILDREN}
    BEGIN SELECT RAISE(ABORT, 'PARENT_FULL: parent already has ${MAX_CHILDREN} children: split it first'); END`,
  nodes_parent_kind_ins: `BEFORE INSERT ON nodes WHEN NEW.parent_id IS NOT NULL
    AND (SELECT kind FROM nodes WHERE id = NEW.parent_id) <> 'category'
    BEGIN SELECT RAISE(ABORT, 'DECK_IS_LEAF: a deck cannot have child nodes'); END`,
  nodes_parent_kind_upd: `BEFORE UPDATE OF parent_id ON nodes WHEN NEW.parent_id IS NOT NULL
    AND (SELECT kind FROM nodes WHERE id = NEW.parent_id) <> 'category'
    BEGIN SELECT RAISE(ABORT, 'DECK_IS_LEAF: a deck cannot have child nodes'); END`,
  nodes_root_kind: `BEFORE INSERT ON nodes WHEN NEW.parent_id IS NULL AND NEW.kind <> 'category'
    BEGIN SELECT RAISE(ABORT, 'INVALID_KIND: the root must be a category'); END`,
  nodes_kind_fixed: `BEFORE UPDATE OF kind ON nodes WHEN NEW.kind <> OLD.kind
    BEGIN SELECT RAISE(ABORT, 'INVALID_KIND: the kind of a node cannot change'); END`,
  nodes_description_ins: `BEFORE INSERT ON nodes WHEN length(NEW.description) > ${MAX_DESCRIPTION}
    BEGIN SELECT RAISE(ABORT, 'DESCRIPTION_TOO_LARGE: description over ${MAX_DESCRIPTION} characters'); END`,
  nodes_description_upd: `BEFORE UPDATE OF description ON nodes WHEN length(NEW.description) > ${MAX_DESCRIPTION}
    BEGIN SELECT RAISE(ABORT, 'DESCRIPTION_TOO_LARGE: description over ${MAX_DESCRIPTION} characters'); END`,
  nodes_lang_ins: `BEFORE INSERT ON nodes WHEN NEW.parent_id IS NOT NULL
    AND (SELECT lang FROM nodes WHERE id = NEW.parent_id) NOT IN ('${DEFAULT_LANG}', NEW.lang)
    BEGIN SELECT RAISE(ABORT, 'INVALID_LANG: a node must have the language of its parent unless the parent is in ${DEFAULT_LANG}'); END`,
  nodes_lang_upd: `BEFORE UPDATE OF parent_id, lang ON nodes WHEN
    (NEW.parent_id IS NOT NULL AND (SELECT lang FROM nodes WHERE id = NEW.parent_id) NOT IN ('${DEFAULT_LANG}', NEW.lang))
    OR (NEW.lang <> '${DEFAULT_LANG}' AND EXISTS (SELECT 1 FROM nodes WHERE parent_id = NEW.id AND lang <> NEW.lang))
    BEGIN SELECT RAISE(ABORT, 'INVALID_LANG: a node not in ${DEFAULT_LANG} imposes its language on its whole subtree'); END`,
  node_tags_max: `BEFORE INSERT ON node_tags
    WHEN (SELECT count(*) FROM node_tags WHERE node_id = NEW.node_id) >= ${MAX_TAGS}
    BEGIN SELECT RAISE(ABORT, 'INVALID_TAGS: a deck cannot have more than ${MAX_TAGS} tags'); END`,
  node_tags_deck_only: `BEFORE INSERT ON node_tags
    WHEN (SELECT kind FROM nodes WHERE id = NEW.node_id) <> 'deck'
    BEGIN SELECT RAISE(ABORT, 'INVALID_TAGS: only decks have tags'); END`,
  cards_max_ins: `BEFORE INSERT ON cards WHEN NOT EXISTS (SELECT 1 FROM fc_bulk)
    AND (SELECT count(*) FROM cards WHERE deck_id = NEW.deck_id) >= ${MAX_CARDS}
    BEGIN SELECT RAISE(ABORT, 'DECK_FULL: a deck has at most ${MAX_CARDS} cards'); END`,
  cards_max_upd: `BEFORE UPDATE OF deck_id ON cards WHEN NEW.deck_id <> OLD.deck_id
    AND NOT EXISTS (SELECT 1 FROM fc_bulk)
    AND (SELECT count(*) FROM cards WHERE deck_id = NEW.deck_id) >= ${MAX_CARDS}
    BEGIN SELECT RAISE(ABORT, 'DECK_FULL: a deck has at most ${MAX_CARDS} cards'); END`,
  cards_deck_kind_ins: `BEFORE INSERT ON cards WHEN (SELECT kind FROM nodes WHERE id = NEW.deck_id) IS NOT 'deck'
    BEGIN SELECT RAISE(ABORT, 'NOT_A_DECK: cards belong to decks only'); END`,
  cards_deck_kind_upd: `BEFORE UPDATE OF deck_id ON cards WHEN (SELECT kind FROM nodes WHERE id = NEW.deck_id) IS NOT 'deck'
    BEGIN SELECT RAISE(ABORT, 'NOT_A_DECK: cards belong to decks only'); END`,
  cards_length_ins: `BEFORE INSERT ON cards WHEN length(NEW.question) > ${MAX_QUESTION}
    OR length(NEW.short_answer) > ${MAX_ANSWER} OR length(NEW.explanation) > ${MAX_EXPLANATION}
    BEGIN SELECT RAISE(ABORT, 'CARD_TOO_LARGE: a card field is over its limit'); END`,
  sources_length_ins: `BEFORE INSERT ON sources WHEN length(NEW.title) > ${MAX_SOURCE_TITLE}
    OR length(NEW.venue) > ${MAX_SOURCE_FIELD} OR length(NEW.authors) > ${MAX_SOURCE_FIELD} OR length(NEW.note) > ${MAX_SOURCE_NOTE}
    BEGIN SELECT RAISE(ABORT, 'SOURCE_TOO_LARGE: a source field is over its limit'); END`,
  sources_length_upd: `BEFORE UPDATE ON sources WHEN length(NEW.title) > ${MAX_SOURCE_TITLE}
    OR length(NEW.venue) > ${MAX_SOURCE_FIELD} OR length(NEW.authors) > ${MAX_SOURCE_FIELD} OR length(NEW.note) > ${MAX_SOURCE_NOTE}
    BEGIN SELECT RAISE(ABORT, 'SOURCE_TOO_LARGE: a source field is over its limit'); END`,
  cards_version_text: `AFTER UPDATE OF question, short_answer, explanation ON cards
    WHEN NEW.question <> OLD.question OR NEW.short_answer <> OLD.short_answer OR NEW.explanation <> OLD.explanation
    BEGIN UPDATE cards SET version = version + 1 WHERE id = NEW.id; END`,
  cards_version_cite: `AFTER INSERT ON card_sources
    BEGIN UPDATE cards SET version = version + 1 WHERE id = NEW.card_id; END`,
  cards_version_uncite: `AFTER DELETE ON card_sources
    BEGIN UPDATE cards SET version = version + 1 WHERE id = OLD.card_id; END`,
  cards_version_recite: `AFTER UPDATE OF stance, justification, locator ON card_sources
    WHEN NEW.stance <> OLD.stance OR NEW.justification <> OLD.justification OR NEW.locator <> OLD.locator
    BEGIN UPDATE cards SET version = version + 1 WHERE id = NEW.card_id; END`,
  card_quotes_limits: `BEFORE INSERT ON card_quotes WHEN length(NEW.start_text) + length(NEW.end_text) > ${MAX_QUOTE}
    OR length(NEW.locator) > ${MAX_LOCATOR}
    BEGIN SELECT RAISE(ABORT, 'QUOTE_TOO_LARGE: the start and the end of a quote have at most ${MAX_QUOTE} characters together'); END`,
  card_quotes_max: `BEFORE INSERT ON card_quotes
    WHEN (SELECT count(*) FROM card_quotes WHERE card_id = NEW.card_id) >= ${MAX_CARD_QUOTES}
    BEGIN SELECT RAISE(ABORT, 'TOO_MANY_QUOTES: a card has at most ${MAX_CARD_QUOTES} quotes'); END`,
  card_quotes_fixed: `BEFORE UPDATE ON card_quotes
    BEGIN SELECT RAISE(ABORT, 'INVALID_QUOTE: a quote is replaced, not changed'); END`,
  cards_version_quote: `AFTER INSERT ON card_quotes
    BEGIN UPDATE cards SET version = version + 1 WHERE id = NEW.card_id; END`,
  cards_version_unquote: `AFTER DELETE ON card_quotes
    BEGIN UPDATE cards SET version = version + 1 WHERE id = OLD.card_id; END`,
  facts_length: `BEFORE INSERT ON facts WHEN length(NEW.text) > ${MAX_FACT_TEXT}
    BEGIN SELECT RAISE(ABORT, 'FACT_TOO_LARGE: a fact is over its limit'); END`,
  facts_assessment_length: `BEFORE UPDATE OF assessment ON facts WHEN length(NEW.assessment) > ${MAX_FACT_ASSESSMENT}
    BEGIN SELECT RAISE(ABORT, 'ASSESSMENT_TOO_LARGE: an assessment has at most ${MAX_FACT_ASSESSMENT} characters'); END`,
  cards_version_assess: `AFTER UPDATE OF assessment ON facts WHEN NEW.assessment <> OLD.assessment
    BEGIN UPDATE cards SET version = version + 1 WHERE id IN (SELECT card_id FROM card_facts WHERE fact_id = NEW.id); END`,
  facts_fixed_upd: `BEFORE UPDATE OF id, code, text, source_id, created_at ON facts
    BEGIN SELECT RAISE(ABORT, 'FACT_FIXED: a verbatim fact is never changed'); END`,
  facts_fixed_del: `BEFORE DELETE ON facts
    BEGIN SELECT RAISE(ABORT, 'FACT_FIXED: a verbatim fact is never deleted'); END`,
  card_facts_fixed: `BEFORE UPDATE ON card_facts
    BEGIN SELECT RAISE(ABORT, 'FACT_FIXED: attach the fact to another card instead'); END`,
  card_facts_last: `BEFORE DELETE ON card_facts
    WHEN (SELECT count(*) FROM card_facts WHERE fact_id = OLD.fact_id) = 1
    BEGIN SELECT RAISE(ABORT, 'FACT_LAST_CARD: a verbatim fact stays on at least one card: attach it to another card first'); END`,
  cards_with_facts: `BEFORE DELETE ON cards WHEN EXISTS (SELECT 1 FROM card_facts WHERE card_id = OLD.id)
    BEGIN SELECT RAISE(ABORT, 'CARD_HAS_FACTS: the card carries verbatim facts: attach them to another card, then detach them'); END`,
  cards_version_fact: `AFTER INSERT ON card_facts
    BEGIN UPDATE cards SET version = version + 1 WHERE id = NEW.card_id; END`,
  cards_version_unfact: `AFTER DELETE ON card_facts
    BEGIN UPDATE cards SET version = version + 1 WHERE id = OLD.card_id; END`,
  card_sources_length_ins: `BEFORE INSERT ON card_sources WHEN length(NEW.justification) > ${MAX_JUSTIFICATION}
    OR length(NEW.locator) > ${MAX_LOCATOR}
    BEGIN SELECT RAISE(ABORT, 'JUSTIFICATION_TOO_LARGE: the justification or the locator is over its limit'); END`,
  card_sources_length_upd: `BEFORE UPDATE ON card_sources WHEN length(NEW.justification) > ${MAX_JUSTIFICATION}
    OR length(NEW.locator) > ${MAX_LOCATOR}
    BEGIN SELECT RAISE(ABORT, 'JUSTIFICATION_TOO_LARGE: the justification or the locator is over its limit'); END`,
  card_sources_not_no_source: `BEFORE INSERT ON card_sources WHEN EXISTS (SELECT 1 FROM card_no_source WHERE card_id = NEW.card_id)
    BEGIN SELECT RAISE(ABORT, 'NO_SOURCE_MARKED: the card is marked as needing no source: unmark it first'); END`,
  card_no_source_not_cited: `BEFORE INSERT ON card_no_source WHEN EXISTS (SELECT 1 FROM card_sources WHERE card_id = NEW.card_id)
    OR EXISTS (SELECT 1 FROM card_fact_check WHERE card_id = NEW.card_id)
    BEGIN SELECT RAISE(ABORT, 'HAS_SOURCES: the card has citations or a fact check'); END`,
  card_fact_check_needs_source_ins: `BEFORE INSERT ON card_fact_check
    WHEN NOT EXISTS (SELECT 1 FROM card_sources WHERE card_id = NEW.card_id AND stance IN ${SUPPORTING})
    BEGIN SELECT RAISE(ABORT, 'SOURCE_REQUIRED: a fact-checked card needs at least one supporting or nuancing source'); END`,
  card_fact_check_needs_source_upd: `BEFORE UPDATE ON card_fact_check
    WHEN NOT EXISTS (SELECT 1 FROM card_sources WHERE card_id = NEW.card_id AND stance IN ${SUPPORTING})
    BEGIN SELECT RAISE(ABORT, 'SOURCE_REQUIRED: a fact-checked card needs at least one supporting or nuancing source'); END`,
  card_fact_check_limit: `BEFORE INSERT ON card_fact_check WHEN length(NEW.summary) > ${MAX_FACT_CHECK_SUMMARY}
    BEGIN SELECT RAISE(ABORT, 'SUMMARY_TOO_LARGE: fact-check summary over ${MAX_FACT_CHECK_SUMMARY} characters'); END`,
  card_fact_check_limit_upd: `BEFORE UPDATE ON card_fact_check WHEN length(NEW.summary) > ${MAX_FACT_CHECK_SUMMARY}
    BEGIN SELECT RAISE(ABORT, 'SUMMARY_TOO_LARGE: fact-check summary over ${MAX_FACT_CHECK_SUMMARY} characters'); END`,
  cards_length_upd: `BEFORE UPDATE OF question, short_answer, explanation ON cards WHEN length(NEW.question) > ${MAX_QUESTION}
    OR length(NEW.short_answer) > ${MAX_ANSWER} OR length(NEW.explanation) > ${MAX_EXPLANATION}
    BEGIN SELECT RAISE(ABORT, 'CARD_TOO_LARGE: a card field is over its limit'); END`,
};

/** Tags are lowercase kebab-case: "Linear Algebra" -> "linear-algebra". */
export function normalizeTag(tag) {
  return String(tag)
    .trim()
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // "dérivée" -> "derivee"
    .replace(/[\s_/]+/g, '-')
    .replace(/[^a-z0-9.+#-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function normalizeTags(tags) {
  if (!Array.isArray(tags)) throw new FcError('INVALID_TAGS', 'tags must be an array of strings');
  return [...new Set(tags.map(normalizeTag).filter(Boolean))];
}

/** Language codes are lowercase BCP 47 tags: "en", "fr", "pt-br". */
export function normalizeLang(lang) {
  const l = String(lang).trim().toLowerCase().replace(/_/g, '-');
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(l)) {
    throw new FcError('INVALID_LANG', `"${lang}" is not a language code (use e.g. "en", "fr")`);
  }
  return l;
}

function checkDescription(text, what = 'description') {
  if (typeof text !== 'string') throw new FcError('INVALID_INPUT', `${what} must be a string`);
  if (text.length > MAX_DESCRIPTION) {
    throw new FcError('DESCRIPTION_TOO_LARGE',
      `${what} is ${text.length} characters, the maximum is ${MAX_DESCRIPTION}: keep it short, ` +
      'the knowledge itself belongs in cards');
  }
  return text;
}

/** Problems of one card's fields ([] = fine). `partial`: only the fields present are checked. */
export function cardFieldProblems(card, { partial = false } = {}) {
  const problems = [];
  for (const [field, spec] of Object.entries(CARD_FIELDS)) {
    const v = card[field];
    if (v === undefined) {
      if (spec.required && !partial) problems.push({ code: 'INVALID_CARD', message: `the ${spec.label} is missing` });
      continue;
    }
    if (typeof v !== 'string') { problems.push({ code: 'INVALID_CARD', message: `the ${spec.label} must be a string` }); continue; }
    if (spec.required && !v.trim()) problems.push({ code: 'INVALID_CARD', message: `the ${spec.label} is empty` });
    if (v.length > spec.max) {
      problems.push({ code: spec.code,
        message: `the ${spec.label} is ${v.length} characters, the maximum is ${spec.max}` });
    }
  }
  return problems;
}

function checkCard(card, { partial = false, what = 'card' } = {}) {
  const p = cardFieldProblems(card, { partial });
  if (p.length) throw new FcError(p[0].code, `${what}: ${p.map((x) => x.message).join('; ')}`);
}

/** Card fields are stored trimmed, as the editing session writes them. */
function trimCard(card) {
  const out = { ...card };
  for (const f of Object.keys(CARD_FIELDS)) if (typeof out[f] === 'string') out[f] = out[f].trim();
  return out;
}

/** SQLite trigger messages start with an error code ("DECK_FULL: ..."): turn them into FcError. */
function wrapSqlite(e) {
  const m = /^([A-Z_]+): (.*)$/s.exec(e?.message ?? '');
  if (e?.code?.startsWith?.('SQLITE_CONSTRAINT') && m) return new FcError(m[1], m[2]);
  return e;
}

// ---------- bibliographic references: field checks ----------

/** "https://doi.org/10.1000/XYZ", "doi:10.1000/xyz" -> "10.1000/xyz" (DOIs are case-insensitive). */
export function normalizeDoi(doi) {
  const d = String(doi).trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').toLowerCase();
  if (!/^10\.\d{4,9}\/\S+$/.test(d)) throw new FcError('INVALID_SOURCE', `"${doi}" is not a DOI (expected 10.xxxx/...)`);
  return d;
}

const SOURCE_TEXT = {
  title: { max: MAX_SOURCE_TITLE, required: true },
  venue: { max: MAX_SOURCE_FIELD },
  authors: { max: MAX_SOURCE_FIELD },
  note: { max: MAX_SOURCE_NOTE },
};

/** Normalized source fields; `partial`: only the fields present (an update). */
/** The local day, YYYY-MM-DD. */
function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function sourceFields(input, { partial = false } = {}) {
  const out = {};
  for (const [f, spec] of Object.entries(SOURCE_TEXT)) {
    if (input[f] === undefined) {
      if (spec.required && !partial) throw new FcError('INVALID_SOURCE', `the ${f} is missing`);
      continue;
    }
    const v = String(input[f]).trim();
    if (spec.required && !v) throw new FcError('INVALID_SOURCE', `the ${f} is empty`);
    if (v.length > spec.max) throw new FcError('SOURCE_TOO_LARGE', `the ${f} is ${v.length} characters, the maximum is ${spec.max}`);
    out[f] = v;
  }
  if (input.doi !== undefined) out.doi = input.doi === null || input.doi === '' ? null : normalizeDoi(input.doi);
  if (input.url !== undefined) {
    const u = String(input.url).trim();
    if (!/^https?:\/\/\S+$/.test(u)) throw new FcError('INVALID_SOURCE', `"${input.url}" is not an http(s) URL`);
    out.url = u;
  }
  if (!partial && out.url === undefined) {
    if (!out.doi) throw new FcError('INVALID_SOURCE', 'a source needs a url (or a doi, which gives https://doi.org/<doi>)');
    out.url = `https://doi.org/${out.doi}`;
  }
  if (input.year !== undefined) {
    if (input.year !== null && !(Number.isInteger(input.year) && input.year >= 1000 && input.year <= 2200)) {
      throw new FcError('INVALID_SOURCE', `year ${input.year} is not a year`);
    }
    out.year = input.year;
  }
  if (input.kind !== undefined) {
    if (!SOURCE_KINDS.includes(input.kind)) throw new FcError('INVALID_SOURCE', `kind must be one of ${SOURCE_KINDS.join(', ')}`);
    out.kind = input.kind;
  }
  if (input.access !== undefined) {
    if (!SOURCE_ACCESS.includes(input.access)) throw new FcError('INVALID_SOURCE', `access must be one of ${SOURCE_ACCESS.join(', ')}`);
    out.access = input.access;
    out.access_checked = input.access === 'unknown' ? null : today(); // unless given, below
  }
  if (input.access_checked !== undefined) {
    const d = input.access_checked;
    if (d !== null && !isDate(d)) throw new FcError('INVALID_SOURCE', `access_checked "${d}" is not a date (YYYY-MM-DD)`);
    out.access_checked = d;
  }
  if (input.subjects !== undefined) {
    const list = input.subjects && SUBJECTS.filter((s) => input.subjects.includes(s)).join(',');
    if (list !== null && (!SUBJECT_LISTS.includes(list) || new Set(input.subjects).size !== list.split(',').length)) {
      throw new FcError('INVALID_SOURCE', 'subjects must be null (not looked at), or a list of humans, animals and lab, or ["none"] or ["synthesis"] alone');
    }
    out.subjects = list;
  }
  return out;
}

/** The card's text, as recorded with its fact check: an edit since then changes it. */
export function cardHash(c) {
  return crypto.createHash('sha256').update(JSON.stringify([c.question, c.short_answer, c.explanation])).digest('hex').slice(0, 16);
}

export class FlashcardsTree {
  constructor(dbPath = DEFAULT_DB_PATH, { editDir, snapshotDir, imageDir, toolsDir, sceneDir, fulltextDir, factSourcesFile } = {}) {
    if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.dbPath = dbPath;
    this.snapshotDir = snapshotDir ?? process.env.FC_SNAPSHOT_DIR
      ?? (dbPath === ':memory:' ? null : path.join(path.dirname(path.resolve(dbPath)), 'snapshots'));
    this.editDir = editDir ?? process.env.FC_EDIT_DIR
      ?? (dbPath === ':memory:' ? null : path.join(path.dirname(path.resolve(dbPath)), 'edit'));
    this.db = new Database(dbPath);
    this.db.pragma('busy_timeout = 5000'); // the MCP server, the viewer and the CLI share the file
    if (dbPath !== ':memory:') this.db.pragma('journal_mode = DELETE');
    this.db.pragma('foreign_keys = ON');
    // card images (svg_images.md): by default only the project database has them
    const projectDb = path.resolve(dbPath) === path.join(ROOT_DIR, 'data', 'flashcards.db');
    this.imageDir = imageDir !== undefined ? imageDir
      : (process.env.FC_SVG_DIR ?? (projectDb ? path.join(ROOT_DIR, 'svg') : null));
    this.toolsDir = toolsDir !== undefined ? toolsDir
      : (process.env.FC_SVG_TOOLS_DIR ?? (projectDb ? path.join(ROOT_DIR, 'svg-tools') : null));
    this.sceneDir = sceneDir !== undefined ? sceneDir
      : (process.env.FC_SCENE_DIR ?? (projectDb ? path.join(ROOT_DIR, 'scenes') : null));
    this.fulltextDir = fulltextDir !== undefined ? fulltextDir
      : (process.env.FC_FULLTEXT_DIR ?? (projectDb ? path.join(ROOT_DIR, 'work', 'fulltexts') : null));
    this.factSourcesFile = factSourcesFile !== undefined ? factSourcesFile
      : (process.env.FC_FACT_SOURCES ?? (projectDb ? path.join(ROOT_DIR, 'sttm', 'fact_sources.json') : null));
    this._migrateCardsAutoincrement();
    const countedMedia = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'card_media'").get();
    const hadAdvice = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'advice_kinds'").get();
    this.db.exec(SCHEMA);
    if (!hadAdvice) {
      const add = this.db.prepare('INSERT INTO advice_kinds(code, texts) VALUES (?, ?)');
      this.db.transaction(() => { for (const [k, t] of Object.entries(FIRST_ADVICE)) add.run(k, JSON.stringify(t)); })();
    }
    this._migrateCardVersion();
    if (!countedMedia) this._storeMedia(); // the files already there belong to the present versions
    this._migrateQuestionText();
    this._migrateSourceAccess();
    this._migrateFactAssessment();
    this._migrateSourceSubjects();
    this._migrateLogKinds();
    // Re-create only the triggers whose SQL changed (a new limit): opening the database must not
    // write to it, or every open would leave the versioned file modified.
    const stored = this.db.prepare("SELECT sql FROM sqlite_schema WHERE type = 'trigger' AND name = ?").pluck();
    const stale = Object.entries(RULE_TRIGGERS)
      .filter(([name, body]) => stored.get(name) !== `CREATE TRIGGER ${name} ${body}`);
    if (stale.length) {
      this.tx(() => {
        for (const [name, body] of stale) this.db.exec(`DROP TRIGGER IF EXISTS ${name}; CREATE TRIGGER ${name} ${body};`);
      });
    }
  }

  /**
   * One-time migration of databases created before card ids used AUTOINCREMENT: rebuilds the cards
   * table with the same rows and ids. Runs before SCHEMA, which then re-creates the triggers that
   * were dropped with the old table (the full-text index keeps the same rowids).
   */
  _migrateCardsAutoincrement() {
    const sql = this.db.prepare("SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = 'cards'").pluck().get();
    if (!sql || /AUTOINCREMENT/i.test(sql)) return;
    const create = /CREATE TABLE IF NOT EXISTS cards \([\s\S]*?\n\);/.exec(SCHEMA)[0]
      .replace('IF NOT EXISTS cards', 'cards_autoincrement');
    const cols = 'id, deck_id, position, question, short_answer, explanation, created_at, updated_at';
    this.tx(() => {
      // triggers of other tables that name cards would make the renaming fail; they are re-created below
      for (const name of Object.keys(RULE_TRIGGERS)) this.db.exec(`DROP TRIGGER IF EXISTS ${name}`);
      this.db.exec(`${create}
        INSERT INTO cards_autoincrement(${cols}) SELECT ${cols} FROM cards;
        DROP TABLE cards;
        ALTER TABLE cards_autoincrement RENAME TO cards;
        CREATE INDEX IF NOT EXISTS cards_deck ON cards(deck_id, position);`);
    });
  }

  /** Databases created before cards had a question_text: adds it, and fills it where it is empty. */
  _migrateQuestionText() {
    const hasColumn = () => this.db.pragma('table_info(cards)').some((c) => c.name === 'question_text');
    if (hasColumn() && !this.db.prepare("SELECT 1 FROM cards WHERE question_text = '' LIMIT 1").get()) return;
    this.tx(() => {
      if (!hasColumn()) {
        this.db.exec(`ALTER TABLE cards ADD COLUMN question_text TEXT NOT NULL DEFAULT '';
          ALTER TABLE cards ADD COLUMN question_text_custom INTEGER NOT NULL DEFAULT 0;`);
      }
      for (const id of this.db.prepare("SELECT id FROM cards WHERE question_text = ''").pluck().all()) this.setQuestionText(id, '');
    });
  }

  /** Databases created before cards had a version: every card starts at 1. */
  _migrateCardVersion() {
    if (this.db.pragma('table_info(cards)').some((c) => c.name === 'version')) return;
    this.db.exec('ALTER TABLE cards ADD COLUMN version INTEGER NOT NULL DEFAULT 1');
  }

  /** Databases created before sources had an access: adds it ("unknown") and the day it was checked. */
  _migrateSourceAccess() {
    const has = () => this.db.pragma('table_info(sources)').some((c) => c.name === 'access');
    if (has()) return;
    this.tx(() => {
      for (const c of ACCESS_COLUMNS) this.db.exec(`ALTER TABLE sources ADD COLUMN ${c}`);
    });
  }

  /** Databases created before sources had subjects: adds them, not looked at yet. */
  _migrateSourceSubjects() {
    if (this.db.pragma('table_info(sources)').some((c) => c.name === 'subjects')) return;
    this.db.exec(`ALTER TABLE sources ADD COLUMN ${SUBJECTS_COLUMN}`);
  }

  /** Databases whose log has no kind "tested": the table is made again with the same entries. */
  _migrateLogKinds() {
    const sql = this.db.prepare("SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = 'check_log'").pluck().get();
    if (sql.includes("'tested'")) return;
    const create = /CREATE TABLE IF NOT EXISTS check_log \([\s\S]*?\n\);/.exec(SCHEMA)[0].replace('IF NOT EXISTS check_log', 'check_log_new');
    const cols = 'id, at, kind, origin, card_id, source_id, fact_id, reason, before, after, summary, sources';
    this.tx(() => {
      for (const name of Object.keys(RULE_TRIGGERS)) this.db.exec(`DROP TRIGGER IF EXISTS ${name}`); // created again below
      this.db.exec(`${create}
        INSERT INTO check_log_new(${cols}) SELECT ${cols} FROM check_log;
        DROP TABLE check_log;
        ALTER TABLE check_log_new RENAME TO check_log;
        CREATE INDEX check_log_card ON check_log(card_id);
        CREATE INDEX check_log_size ON check_log(id, size);`);
    });
  }

  /** Databases created before facts had an assessment: adds it, empty. */
  _migrateFactAssessment() {
    if (this.db.pragma('table_info(facts)').some((c) => c.name === 'assessment')) return;
    this.tx(() => {
      for (const c of ASSESSMENT_COLUMNS) this.db.exec(`ALTER TABLE facts ADD COLUMN ${c}`);
    });
  }

  /**
   * Store the plain-text version of a card's question, after any write of the question. `text`: a
   * handwritten version, '' for the automatic one, undefined to keep a handwritten version if the
   * card has one and otherwise make the automatic one again.
   */
  setQuestionText(id, text) {
    const card = this.db.prepare('SELECT question, question_text_custom AS custom FROM cards WHERE id = ?').get(id);
    if (text === undefined && card.custom) return;
    const automatic = searchText(card.question) || card.question;
    const custom = text && text !== automatic ? 1 : 0;
    this.db.prepare('UPDATE cards SET question_text = ?, question_text_custom = ? WHERE id = ?')
      .run(custom ? text : automatic, custom, id);
  }

  close() { this.db.close(); }

  /** The deck that holds a card, or null if there is no such card. */
  deckOfCard(cardId) {
    return this.db.prepare('SELECT deck_id FROM cards WHERE id = ?').get(cardId)?.deck_id ?? null;
  }

  // ---------- illustrations (svg_images.md) ----------

  /** Card ids that have an image in `slot`; a 3D scene (three_scenes.md) is an explanation's illustration too. */
  imageIds(slot = 'explanation') {
    const ids = imageIds(this.imageDir, slot);
    if (slot === 'explanation') for (const id of sceneIds(this.sceneDir)) ids.add(id);
    return ids;
  }

  /** The 3D scene of a card, {file, source, title, version}, or null. */
  readScene(cardId) {
    const file = this.sceneDir ? sceneFile(this.sceneDir, cardId) : null;
    if (!file || !fs.existsSync(file)) return null;
    const source = fs.readFileSync(file, 'utf8');
    return { file, source, title: sceneTitle(source), version: contentVersion(source) };
  }

  imageFile(cardId, slot = 'explanation') {
    return this.imageDir ? path.join(this.imageDir, `${imageKey(cardId, slot)}.svg`) : null;
  }

  /** The image of a card in `slot`, {file, svg, title, version}, or null. */
  readImage(cardId, slot = 'explanation') {
    const file = this.imageFile(cardId, slot);
    if (!file || !fs.existsSync(file)) return null;
    const svg = fs.readFileSync(file, 'utf8');
    return { file, svg, title: imageTitle(svg), version: contentVersion(svg) };
  }

  _noImage() {
    return new Map(this.db.prepare('SELECT card_id, reason FROM card_no_image').all().map((r) => [r.card_id, r.reason]));
  }

  /** Image counts over the whole tree, or over the cards of the decks `deckIds`. */
  imageStats(images = this.imageIds(), deckIds = null) {
    const ids = deckIds
      ? this.db.prepare('SELECT id FROM cards WHERE deck_id IN (SELECT value FROM json_each(?))').pluck().all(JSON.stringify(deckIds))
      : this.db.prepare('SELECT id FROM cards').pluck().all();
    const verdicts = this._noImage();
    const withImage = ids.filter((i) => images.has(i)).length;
    const noImage = ids.filter((i) => verdicts.has(i)).length;
    return { cards: ids.length, with_image: withImage, no_image: noImage, unreviewed: ids.length - withImage - noImage };
  }

  /**
   * `count` random cards with no image and no "no image" verdict, with their text and deck path.
   * `rootIds`: draw only from the subtrees rooted at these nodes; `stats` then adds `scope`, the
   * counts over those subtrees.
   */
  imageCandidates(count = 15, { rootIds = null } = {}) {
    const decks = rootIds?.length ? this._decksUnder(rootIds) : null;
    const images = this.imageIds();
    const rows = this.db.prepare(`
      SELECT c.id, c.deck_id, n.lang, c.question, c.short_answer, c.explanation
      FROM cards c JOIN nodes n ON n.id = c.deck_id
      WHERE c.id NOT IN (SELECT card_id FROM card_no_image) AND c.id NOT IN (SELECT value FROM json_each(?))
        ${decks ? 'AND c.deck_id IN (SELECT value FROM json_each(?))' : ''}
      ORDER BY random() LIMIT ?`).all(JSON.stringify([...images]), ...(decks ? [JSON.stringify(decks)] : []), count);
    return {
      stats: {
        ...this.imageStats(images),
        ...(decks ? { scope: { root_ids: rootIds, ...this.imageStats(images, decks) } } : {}),
      },
      cards: rows.map((r) => ({ ...r, deck: this.path(r.deck_id).map((p) => p.title).join(' > ') })),
    };
  }

  /** Record that cards need no illustration (they leave the candidates). */
  markNoImage(ids, reason = '') {
    return this.tx(() => {
      if (new Set(ids).size !== ids.length) throw new FcError('INVALID_INPUT', 'a card is listed twice');
      ids.forEach((i) => this._card(i));
      const images = this.imageIds();
      const withImage = ids.filter((i) => images.has(i));
      if (withImage.length) {
        throw new FcError('IMAGE_EXISTS', `card(s) ${withImage.join(', ')} have an image (svg/<id>.svg) or a 3D scene (scenes/<id>.js): ` +
          'remove the image and its generator first');
      }
      const up = this.db.prepare(`INSERT INTO card_no_image(card_id, reason) VALUES (?, ?)
        ON CONFLICT(card_id) DO UPDATE SET reason = excluded.reason, created_at = datetime('now')`);
      for (const i of ids) up.run(i, String(reason).trim());
      return { marked: ids, reason: String(reason).trim(), stats: this.imageStats(images) };
    });
  }

  /** Remove "no image" verdicts: the cards become candidates again. */
  unmarkNoImage(ids) {
    return this.tx(() => {
      const del = this.db.prepare('DELETE FROM card_no_image WHERE card_id = ?');
      const unmarked = ids.filter((i) => del.run(i).changes > 0);
      return { unmarked, not_marked: ids.filter((i) => !unmarked.includes(i)), stats: this.imageStats() };
    });
  }

  // The images and scenes are files, written outside the database: their changes are counted in the
  // version of the card by syncMedia(), once an image or a scene is finished.

  /** The media files of the existing cards: "<card id> <slot>" -> hash. */
  _mediaFiles() {
    const exists = this.db.prepare('SELECT 1 FROM cards WHERE id = ?').pluck();
    const hash = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
    const files = new Map();
    for (const key of imageKeys(this.imageDir)) {
      const { id, slot } = parseImageKey(key);
      if (exists.get(id)) files.set(`${id} ${slot}`, hash(this.readImage(id, slot).svg));
    }
    for (const id of sceneIds(this.sceneDir)) if (exists.get(id)) files.set(`${id} scene`, hash(this.readScene(id).source));
    return files;
  }

  /** Cards whose images or scene were added, changed or removed since they were last counted. */
  mediaChanges() {
    const files = this._mediaFiles();
    const stored = new Map(this.db.prepare('SELECT card_id, slot, hash FROM card_media').all()
      .filter((r) => (r.slot === 'scene' ? this.sceneDir : this.imageDir)) // no folder: nothing to compare with
      .map((r) => [`${r.card_id} ${r.slot}`, r.hash]));
    const changed = [...new Set([...files.keys(), ...stored.keys()])].filter((k) => files.get(k) !== stored.get(k));
    return [...new Set(changed.map((k) => Number(k.split(' ')[0])))].sort((a, b) => a - b);
  }

  /** Remember the present media files of the cards `ids` (default: every card with a file). */
  _storeMedia(ids = null) {
    this.tx(() => {
      const del = this.db.prepare(`DELETE FROM card_media WHERE card_id = ? AND ((slot = 'scene' AND ?) OR (slot <> 'scene' AND ?))`);
      for (const id of ids ?? []) del.run(id, this.sceneDir ? 1 : 0, this.imageDir ? 1 : 0);
      const ins = this.db.prepare('INSERT INTO card_media(card_id, slot, hash) VALUES (?, ?, ?)');
      for (const [key, hash] of this._mediaFiles()) {
        const [id, slot] = key.split(' ');
        if (!ids || ids.includes(Number(id))) ins.run(Number(id), slot, hash);
      }
    });
  }

  /** Raise by 1 the version of the cards whose images or scene changed since the last call. */
  syncMedia() {
    return this.tx(() => {
      const ids = this.mediaChanges();
      const up = this.db.prepare('UPDATE cards SET version = version + 1 WHERE id = ? RETURNING id, version');
      const cards = ids.map((id) => up.get(id));
      this._storeMedia(ids);
      return { cards };
    });
  }

  /** Image files (`svg/<key>.svg`, any slot) and scenes (`scenes/<id>.js`) of the cards among `ids` that no longer exist. */
  orphanedImages(ids) {
    const keys = imageKeys(this.imageDir);
    const scenes = sceneIds(this.sceneDir);
    const exists = this.db.prepare('SELECT 1 FROM cards WHERE id = ?').pluck();
    return ids.filter((i) => !exists.get(i)).flatMap((i) => [
      ...Object.keys(SLOTS).map((slot) => imageKey(i, slot)).filter((k) => keys.has(k)).map((k) => `svg/${k}.svg`),
      ...(scenes.has(i) ? [`scenes/${i}.js`] : []),
    ]);
  }

  /** Image problems (rules broken) and warnings (files to tidy), for check(). */
  imageCheck() {
    const problems = [];
    const warnings = [];
    const keys = imageKeys(this.imageDir);
    const exists = this.db.prepare('SELECT 1 FROM cards WHERE id = ?').pluck();
    const noImage = this._noImage();
    const generators = generatorFiles(this.toolsDir);
    const byKey = (a, b) => parseImageKey(a).id - parseImageKey(b).id || a.localeCompare(b);
    for (const key of [...keys].sort(byKey)) {
      const { id, slot } = parseImageKey(key);
      const svg = fs.readFileSync(this.imageFile(id, slot), 'utf8');
      for (const p of svgProblems(svg, slot)) problems.push(`image svg/${key}.svg: ${p}`);
      if (!exists.get(id)) warnings.push(`image svg/${key}.svg belongs to no card (card deleted): delete it and its generator`);
      if (slot === 'explanation' && noImage.has(id)) {
        problems.push(`card ${id} has an image but is marked "no image": unmark it (unmark_no_image) or delete the image`);
      }
      if (this.toolsDir && !generators.has(key)) warnings.push(`image svg/${key}.svg has no generator in svg-tools/*/generators/`);
    }
    for (const [key, files] of [...generators].sort(([a], [b]) => byKey(a, b))) {
      if (files.length > 1) problems.push(`image ${key} has several generators: ${files.map((f) => path.relative(this.toolsDir, f)).join(', ')}`);
      if (this.imageDir && !keys.has(key)) warnings.push(`generator for image ${key} has no image: run node svg-tools/build.mjs ${key}`);
    }
    for (const id of [...sceneIds(this.sceneDir)].sort((a, b) => a - b)) {
      for (const p of sceneProblems(this.readScene(id).source)) problems.push(`scene scenes/${id}.js: ${p}`);
      if (!exists.get(id)) warnings.push(`scene scenes/${id}.js belongs to no card (card deleted): delete it`);
      if (keys.has(imageKey(id))) problems.push(`card ${id} has both an image (svg/${id}.svg) and a 3D scene (scenes/${id}.js): keep one`);
      if (noImage.has(id)) problems.push(`card ${id} has a 3D scene but is marked "no image": unmark it (unmark_no_image) or delete the scene`);
    }
    for (const id of this.mediaChanges()) {
      problems.push(`card ${id}: its images or 3D scene changed and its version was not raised: run sync_media once they are finished`);
    }
    return { problems, warnings };
  }

  // ---------- bibliographic references and fact-checking (references.md) ----------

  _source(id) {
    const row = this.db.prepare('SELECT * FROM sources WHERE id = ?').get(id);
    if (!row) throw new FcError('NOT_FOUND', `source ${id} does not exist`);
    return row;
  }

  /** Quotes by citation, "card id/source id": [{start, end, length, origin, locator}]; of all the cards, or of these. */
  _quotes(cardIds = null) {
    const map = new Map();
    for (const { card_id: c, source_id: s, ...q } of this.db.prepare(`
      SELECT card_id, source_id, start_text AS start, end_text AS "end", length, origin, locator FROM card_quotes
      ${cardIds ? 'WHERE card_id IN (SELECT value FROM json_each(?))' : ''} ORDER BY id`)
      .all(...(cardIds ? [JSON.stringify(cardIds)] : []))) {
      const key = `${c}/${s}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(q);
    }
    return map;
  }

  /** Citations by card id: [{source_id, stance, justification, locator, quotes?, url, venue, title, year}]. */
  _citations(cardIds = null) {
    const rows = this.db.prepare(`
      SELECT cs.card_id, cs.source_id, cs.stance, cs.justification, cs.locator, s.url, s.venue, s.title, s.year, s.subjects
      FROM card_sources cs JOIN sources s ON s.id = cs.source_id
      ${cardIds ? 'WHERE cs.card_id IN (SELECT value FROM json_each(?))' : ''}
      ORDER BY cs.card_id, CASE cs.stance WHEN 'supports' THEN 0 WHEN 'nuances' THEN 1 ELSE 2 END, s.year DESC, s.id`)
      .all(...(cardIds ? [JSON.stringify(cardIds)] : []));
    const map = new Map();
    const quotes = this._quotes(cardIds);
    for (const { card_id: cid, ...r } of rows) {
      if (!map.has(cid)) map.set(cid, []);
      const q = quotes.get(`${cid}/${r.source_id}`);
      map.get(cid).push({ ...r, subjects: subjectList(r.subjects), ...(q ? { quotes: q } : {}) });
    }
    return map;
  }

  _factChecks() {
    return new Map(this.db.prepare('SELECT * FROM card_fact_check').all().map((r) => [r.card_id, r]));
  }

  _noSource() {
    return new Map(this.db.prepare('SELECT card_id, reason FROM card_no_source').all().map((r) => [r.card_id, r.reason]));
  }

  _toCheck() {
    return new Map(this.db.prepare('SELECT card_id, reason FROM card_to_check').all().map((r) => [r.card_id, r.reason]));
  }

  // ---------- verbatim facts (CLAUDE.md, "Verbatim facts") ----------

  /**
   * The names of the sources of facts, Map(id -> name). The database is public, so it holds only
   * their numbers: the names are in a file of the private submodule (sttm/fact_sources.json), and
   * unknown without it.
   */
  factSourceNames() {
    if (!this.factSourcesFile || !fs.existsSync(this.factSourcesFile)) return new Map();
    return new Map(Object.entries(JSON.parse(fs.readFileSync(this.factSourcesFile, 'utf8'))).map(([id, name]) => [Number(id), name]));
  }

  /** The number of a source of facts, given by its number or its name; a new name gets the next number, in the file. */
  factSourceId(source, { create = false } = {}) {
    const names = this.factSourceNames();
    const used = this.db.prepare('SELECT DISTINCT source_id FROM facts').pluck().all();
    const name = String(source).trim();
    if (/^\d+$/.test(name)) {
      if (names.has(Number(name)) || used.includes(Number(name))) return Number(name);
      throw new FcError('NOT_FOUND', `there is no source of facts no. ${name}: give its name`);
    }
    if (!name) throw new FcError('INVALID_FACT', 'the source of the facts is empty');
    if (name.length > MAX_FACT_SOURCE) throw new FcError('FACT_TOO_LARGE', `the name of the source is over ${MAX_FACT_SOURCE} characters`);
    for (const [id, n] of names) if (n === name) return id;
    if (!create) throw new FcError('NOT_FOUND', 'no source of facts has this name');
    if (!this.factSourcesFile || !fs.existsSync(path.dirname(this.factSourcesFile))) {
      throw new FcError('NO_FACT_SOURCES', 'the names of the sources are kept in the private submodule sttm/, which is not checked out');
    }
    const id = Math.max(0, ...names.keys(), ...used) + 1;
    names.set(id, name);
    fs.writeFileSync(this.factSourcesFile, `${JSON.stringify(Object.fromEntries(names), null, 2)}\n`);
    return id;
  }

  /** The facts of cards, Map(card id -> [{id, code, text, source_id, source?, assessment?}]), by code. */
  _factsOf(cardIds) {
    const out = new Map();
    const names = this.factSourceNames();
    for (const { card_id: c, assessment, ...f } of this.db.prepare(`SELECT cf.card_id, f.id, f.code, f.text, f.source_id, f.assessment
      FROM card_facts cf JOIN facts f ON f.id = cf.fact_id
      WHERE cf.card_id IN (SELECT value FROM json_each(?)) ORDER BY f.code`).all(JSON.stringify(cardIds))) {
      if (!out.has(c)) out.set(c, []);
      out.get(c).push({ ...f, ...(names.has(f.source_id) ? { source: names.get(f.source_id) } : {}), ...(assessment ? { assessment } : {}) });
    }
    return out;
  }

  _factId(code) {
    const id = this.db.prepare('SELECT id FROM facts WHERE code = ?').pluck().get(String(code).trim());
    if (!id) throw new FcError('NOT_FOUND', `fact ${code} does not exist: add it first (add_facts)`);
    return id;
  }

  /**
   * Store facts of one source (its name or its number), [{code, text, cards?}], and attach them to cards. A code already
   * stored with the same text and source is only attached; with another text, it is refused.
   */
  addFacts(source, facts) {
    return this.tx(() => {
      const src = this.factSourceId(source, { create: true });
      const added = [];
      const known = [];
      for (const f of facts) {
        const code = String(f.code).trim();
        const text = String(f.text).trim();
        if (!code || !text) throw new FcError('INVALID_FACT', 'a fact needs a code and a text');
        if (text.length > MAX_FACT_TEXT) throw new FcError('FACT_TOO_LARGE', `fact ${code} is ${text.length} characters, the maximum is ${MAX_FACT_TEXT}`);
        const old = this.db.prepare('SELECT text, source_id FROM facts WHERE code = ?').get(code);
        if (old && (old.text !== text || old.source_id !== src)) {
          throw new FcError('FACT_FIXED', `fact ${code} is already stored as "${old.text}" (source no. ${old.source_id}): a verbatim fact is never changed`);
        }
        if (old) known.push(code);
        else {
          this.db.prepare('INSERT INTO facts(code, text, source_id) VALUES (?, ?, ?)').run(code, text, src);
          added.push(code);
        }
        for (const c of f.cards ?? []) this._attachFacts(c, [code]);
      }
      return { source_id: src, added, known };
    });
  }

  _attachFacts(cardId, codes) {
    this._card(cardId);
    const ins = this.db.prepare('INSERT OR IGNORE INTO card_facts(card_id, fact_id) VALUES (?, ?)');
    for (const c of codes) ins.run(cardId, this._factId(c));
  }

  attachFacts(cardId, codes) {
    return this.tx(() => {
      this._attachFacts(cardId, codes);
      return { card_id: cardId, facts: this._factsOf([cardId]).get(cardId) ?? [] };
    });
  }

  /** Take facts off a card; refused for a fact that is on no other card. */
  detachFacts(cardId, codes) {
    return this.tx(() => {
      this._card(cardId);
      const del = this.db.prepare('DELETE FROM card_facts WHERE card_id = ? AND fact_id = ?');
      for (const c of codes) {
        if (!del.run(cardId, this._factId(c)).changes) throw new FcError('NOT_FOUND', `fact ${c} is not on card ${cardId}`);
      }
      return { card_id: cardId, facts: this._factsOf([cardId]).get(cardId) ?? [] };
    });
  }

  /**
   * Write what fact-checking found about a fact; '' clears it. The only write on a stored fact: its
   * code, text and source are not touched (nor could they be: trigger facts_fixed_upd).
   */
  assessFact(factId, assessment) {
    return this.tx(() => {
      const a = String(assessment).trim();
      if (a.length > MAX_FACT_ASSESSMENT) {
        throw new FcError('ASSESSMENT_TOO_LARGE', `the assessment is ${a.length} characters, the maximum is ${MAX_FACT_ASSESSMENT}`);
      }
      const { changes } = this.db.prepare(`UPDATE facts SET assessment = ?, assessed_at = CASE WHEN ? = '' THEN NULL ELSE datetime('now') END
        WHERE id = ?`).run(a, a, factId);
      if (!changes) throw new FcError('NOT_FOUND', `fact ${factId} does not exist`);
      return this.db.prepare('SELECT id, code, text, source_id, assessment, assessed_at FROM facts WHERE id = ?').get(factId);
    });
  }

  /** Facts whose code or text contain `query`, with the cards they are on. `unattached`: only those on no card; `unassessed`: only those with no assessment. */
  findFacts(query = '', { unattached = false, unassessed = false, limit = 50 } = {}) {
    const names = this.factSourceNames();
    const like = `%${String(query).trim().replace(/[\\%_]/g, '\\$&')}%`;
    const rows = this.db.prepare(`SELECT id, code, text, source_id, assessment, assessed_at FROM facts f
      WHERE (code LIKE @like ESCAPE '\\' OR text LIKE @like ESCAPE '\\')
        ${unattached ? 'AND NOT EXISTS (SELECT 1 FROM card_facts WHERE fact_id = f.id)' : ''}
        ${unassessed ? "AND assessment = ''" : ''}
      ORDER BY code LIMIT @limit`).all({ like, limit });
    const cards = this.db.prepare(`SELECT c.id AS card_id, c.deck_id, n.title AS deck FROM card_facts cf
      JOIN cards c ON c.id = cf.card_id JOIN nodes n ON n.id = c.deck_id WHERE cf.fact_id = ? ORDER BY c.id`);
    return {
      total: this.db.prepare('SELECT count(*) FROM facts').pluck().get(),
      unattached: this.db.prepare('SELECT count(*) FROM facts WHERE id NOT IN (SELECT fact_id FROM card_facts)').pluck().get(),
      assessed: this.db.prepare("SELECT count(*) FROM facts WHERE assessment <> ''").pluck().get(),
      facts: rows.map((f) => ({ ...f, ...(names.has(f.source_id) ? { source: names.get(f.source_id) } : {}), cards: cards.all(f.id) })),
    };
  }

  /** Deck ids of the subtrees rooted at `rootIds` (a deck counts as its own subtree). */
  _decksUnder(rootIds) {
    const decks = new Set();
    for (const r of rootIds) {
      const row = this._row(r);
      for (const id of row.kind === 'deck' ? [r] : this.descendantIds(r)) {
        if (this._row(id).kind === 'deck') decks.add(id);
      }
    }
    return [...decks];
  }

  /** Fact-checking counts over the whole tree, or over the cards of the decks `deckIds`. */
  sourceStats(deckIds = null) {
    const scope = deckIds ? 'card_id IN (SELECT id FROM cards WHERE deck_id IN (SELECT value FROM json_each(?)))' : '1';
    const args = deckIds ? [JSON.stringify(deckIds)] : [];
    const one = (sql) => this.db.prepare(sql).pluck().get(...args);
    const cards = one(`SELECT count(*) FROM cards WHERE ${scope.replace('card_id', 'id')}`);
    const checked = one(`SELECT count(*) FROM card_fact_check WHERE ${scope}`);
    const noSource = one(`SELECT count(*) FROM card_no_source WHERE ${scope}`);
    const inProgress = one(`SELECT count(DISTINCT card_id) FROM card_sources
      WHERE card_id NOT IN (SELECT card_id FROM card_fact_check) AND ${scope}`);
    // a marked card that already has citations counts as in progress
    const toCheck = one(`SELECT count(*) FROM card_to_check
      WHERE card_id NOT IN (SELECT card_id FROM card_sources) AND ${scope}`);
    return {
      cards, checked, no_source: noSource, in_progress: inProgress, to_check: toCheck,
      unreviewed: cards - checked - noSource - inProgress - toCheck,
      ...(deckIds ? {} : {
        sources: one('SELECT count(*) FROM sources'),
        citations: one('SELECT count(*) FROM card_sources'),
      }),
    };
  }

  /**
   * `count` random cards neither fact-checked nor marked "no source", with their text and deck path.
   * `rootIds`: draw only from the subtrees rooted at these nodes; `stats` then adds `scope`, the
   * counts over those subtrees. `toCheck`: draw only cards marked "to be fact-checked".
   */
  sourceCandidates(count = 15, { rootIds = null, toCheck = false } = {}) {
    const decks = rootIds?.length ? this._decksUnder(rootIds) : null;
    const rows = this.db.prepare(`
      SELECT c.id, c.deck_id, n.lang, c.question, c.short_answer, c.explanation
      FROM cards c JOIN nodes n ON n.id = c.deck_id
      WHERE c.id NOT IN (SELECT card_id FROM card_no_source) AND c.id NOT IN (SELECT card_id FROM card_fact_check)
        ${toCheck ? 'AND c.id IN (SELECT card_id FROM card_to_check)' : ''}
        ${decks ? 'AND c.deck_id IN (SELECT value FROM json_each(?))' : ''}
      ORDER BY random() LIMIT ?`).all(...(decks ? [JSON.stringify(decks)] : []), count);
    const cites = this._citations(rows.map((r) => r.id));
    const marks = this._toCheck();
    const facts = this._factsOf(rows.map((r) => r.id));
    return {
      stats: { ...this.sourceStats(), ...(decks ? { scope: { root_ids: rootIds, ...this.sourceStats(decks) } } : {}) },
      cards: rows.map((r) => ({
        ...r,
        deck: this.path(r.deck_id).map((p) => p.title).join(' > '),
        ...(marks.has(r.id) ? { to_check: marks.get(r.id) || true } : {}),
        ...(cites.has(r.id) ? { citations: cites.get(r.id) } : {}),
        ...(facts.has(r.id) ? { facts: facts.get(r.id) } : {}),
      })),
    };
  }

  /** Mark cards "to be fact-checked" (labelled on the site); replaces a "no source" mark. */
  markToCheck(ids, reason = '') {
    return this.tx(() => {
      if (new Set(ids).size !== ids.length) throw new FcError('INVALID_INPUT', 'a card is listed twice');
      ids.forEach((i) => this._card(i));
      const checked = ids.filter((i) => this.db.prepare('SELECT 1 FROM card_fact_check WHERE card_id = ?').get(i));
      if (checked.length) {
        throw new FcError('ALREADY_CHECKED', `card(s) ${checked.join(', ')} are fact-checked: ` +
          'reset their fact check instead (reset_fact_check), which marks them');
      }
      const r = String(reason).trim();
      this._setToCheck(ids, r);
      return { marked: ids, reason: r, stats: this.sourceStats() };
    });
  }

  _setToCheck(ids, reason) {
    const del = this.db.prepare('DELETE FROM card_no_source WHERE card_id = ?');
    const up = this.db.prepare(`INSERT INTO card_to_check(card_id, reason) VALUES (?, ?)
      ON CONFLICT(card_id) DO UPDATE SET reason = excluded.reason, created_at = datetime('now')`);
    for (const i of ids) { del.run(i); up.run(i, reason); }
  }

  /** Remove "to be fact-checked" marks: the cards are unreviewed again. */
  unmarkToCheck(ids) {
    return this.tx(() => {
      const del = this.db.prepare('DELETE FROM card_to_check WHERE card_id = ?');
      const unmarked = ids.filter((i) => del.run(i).changes > 0);
      return { unmarked, not_marked: ids.filter((i) => !unmarked.includes(i)), stats: this.sourceStats() };
    });
  }

  /** Record that cards need no fact-checking (they leave the candidates); replaces a "to be fact-checked" mark. */
  markNoSource(ids, reason = '') {
    return this.tx(() => {
      if (new Set(ids).size !== ids.length) throw new FcError('INVALID_INPUT', 'a card is listed twice');
      ids.forEach((i) => this._card(i));
      const cited = ids.filter((i) => this.db.prepare(`SELECT 1 FROM card_sources WHERE card_id = ?
        UNION SELECT 1 FROM card_fact_check WHERE card_id = ?`).get(i, i));
      if (cited.length) {
        throw new FcError('HAS_SOURCES', `card(s) ${cited.join(', ')} have citations or a fact check: ` +
          'uncite them and reset their fact check first');
      }
      const up = this.db.prepare(`INSERT INTO card_no_source(card_id, reason) VALUES (?, ?)
        ON CONFLICT(card_id) DO UPDATE SET reason = excluded.reason, created_at = datetime('now')`);
      const del = this.db.prepare('DELETE FROM card_to_check WHERE card_id = ?');
      for (const i of ids) { del.run(i); up.run(i, String(reason).trim()); }
      return { marked: ids, reason: String(reason).trim(), stats: this.sourceStats() };
    });
  }

  /** Remove "no source" verdicts: the cards become candidates again. */
  unmarkNoSource(ids) {
    return this.tx(() => {
      const del = this.db.prepare('DELETE FROM card_no_source WHERE card_id = ?');
      const unmarked = ids.filter((i) => del.run(i).changes > 0);
      return { unmarked, not_marked: ids.filter((i) => !unmarked.includes(i)), stats: this.sourceStats() };
    });
  }

  /** The source already stored with this url or doi, or null. */
  _sameSource({ url, doi }, exceptId = null) {
    return this.db.prepare('SELECT * FROM sources WHERE (url = ? OR (doi IS NOT NULL AND doi = ?)) AND id IS NOT ?')
      .get(url ?? null, doi ?? null, exceptId) ?? null;
  }

  addSource(input) {
    return this.tx(() => {
      const f = sourceFields(input);
      const same = this._sameSource(f);
      if (same) {
        throw new FcError('SOURCE_EXISTS', `source ${same.id} ("${same.title}") has the same url or doi: cite it instead`);
      }
      const cols = Object.keys(f);
      const id = Number(this.db.prepare(`INSERT INTO sources(${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
        .run(...cols.map((c) => f[c])).lastInsertRowid);
      return this._sourceOut(this._source(id));
    });
  }

  updateSource(id, input) {
    return this.tx(() => {
      this._source(id);
      const f = sourceFields(input, { partial: true });
      const cols = Object.keys(f);
      if (!cols.length) return this._sourceOut(this._source(id));
      const same = this._sameSource({ url: f.url, doi: f.doi }, id);
      if (same) throw new FcError('SOURCE_EXISTS', `source ${same.id} ("${same.title}") has the same url or doi`);
      this.db.prepare(`UPDATE sources SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`)
        .run(...cols.map((c) => f[c]), id);
      this._pruneVenues();
      return this._sourceOut(this._source(id));
    });
  }

  /** What several sources study, at once: [{ids[], subjects}]. */
  setSubjects(entries) {
    return this.tx(() => {
      const set = [];
      for (const { ids, subjects } of entries) {
        const { subjects: s } = sourceFields({ subjects }, { partial: true });
        for (const id of ids) {
          this._source(id);
          if (set.includes(id)) throw new FcError('INVALID_INPUT', `source ${id} is listed twice`);
          this.db.prepare("UPDATE sources SET subjects = ?, updated_at = datetime('now') WHERE id = ?").run(s, id);
          set.push(id);
        }
      }
      return { set: set.length, left: this.db.prepare('SELECT count(*) FROM sources WHERE subjects IS NULL').pluck().get() };
    });
  }

  _sourceOut(row) {
    const counts = this.db.prepare(`SELECT stance, count(*) n FROM card_sources WHERE source_id = ? GROUP BY stance`).all(row.id);
    return { ...row, subjects: subjectList(row.subjects), cited_by: Object.fromEntries(counts.map((c) => [c.stance, c.n])) };
  }

  /**
   * Sources whose title, venue, authors, url or doi contain `query` (all sources without one).
   * `includeCards`: each source lists the cards citing it (the references view of the viewer and
   * the site). `access`: only the sources with one of these accesses.
   * `rootIds`: only the sources cited by a card of the subtrees rooted at these nodes.
   */
  findSources(query = '', limit = 50, { includeCards = false, access = null, rootIds = null, noSubjects = false } = {}) {
    const accesses = access && JSON.stringify([access].flat());
    const decks = rootIds && JSON.stringify(this._decksUnder(rootIds));
    const q = `%${String(query).trim().toLowerCase()}%`;
    const rows = this.db.prepare(`
      SELECT s.*, (SELECT count(*) FROM card_sources WHERE source_id = s.id) AS citations FROM sources s
      WHERE ${noSubjects ? 's.subjects IS NULL AND ' : ''}(lower(s.title) LIKE ? OR lower(s.venue) LIKE ? OR lower(s.authors) LIKE ? OR lower(s.url) LIKE ?
        OR lower(coalesce(s.doi, '')) LIKE ?) AND (? IS NULL OR s.access IN (SELECT value FROM json_each(?)))
        AND (? IS NULL OR s.id IN (SELECT cs.source_id FROM card_sources cs JOIN cards c ON c.id = cs.card_id
          WHERE c.deck_id IN (SELECT value FROM json_each(?))))
      ORDER BY lower(s.venue), lower(s.title) LIMIT ?`).all(q, q, q, q, q, accesses, accesses, decks, decks, limit)
      .map((r) => ({ ...r, subjects: subjectList(r.subjects) }));
    if (!includeCards) return rows;
    const cites = this.db.prepare(`
      SELECT c.id AS card_id, c.deck_id, c.question, cs.stance, cs.justification, cs.locator
      FROM card_sources cs JOIN cards c ON c.id = cs.card_id WHERE cs.source_id = ?
      ORDER BY CASE cs.stance WHEN 'supports' THEN 0 WHEN 'nuances' THEN 1 ELSE 2 END, c.deck_id, c.position`);
    const paths = new Map();
    const deckPath = (d) => {
      if (!paths.has(d)) paths.set(d, this.path(d).map((p) => p.title).join(' > '));
      return paths.get(d);
    };
    const quotes = this._quotes();
    return rows.map((r) => ({ ...r, cards: cites.all(r.id).map((c) => {
      const q = quotes.get(`${c.card_id}/${r.id}`);
      return { ...c, ...(q ? { quotes: q } : {}), deck: deckPath(c.deck_id) };
    }) }));
  }

  /** One source and, with `includeCards`, every card that cites it, with the stance and the justification. */
  getSource(id, { includeCards = true } = {}) {
    const src = this._source(id);
    if (!includeCards) return this._sourceOut(src);
    const cards = this.db.prepare(`
      SELECT c.id AS card_id, c.deck_id, c.question, c.short_answer, cs.stance, cs.justification, cs.locator
      FROM card_sources cs JOIN cards c ON c.id = cs.card_id WHERE cs.source_id = ? ORDER BY c.deck_id, c.position`).all(id);
    const quotes = this._quotes(cards.map((c) => c.card_id));
    return {
      ...this._sourceOut(src),
      cards: cards.map((c) => ({ ...c, ...(quotes.has(`${c.card_id}/${id}`) ? { quotes: quotes.get(`${c.card_id}/${id}`) } : {}), deck: this.path(c.deck_id).map((p) => p.title).join(' > ') })),
    };
  }

  /** Delete a source that no card cites. */
  deleteSource(id) {
    return this.tx(() => {
      this._source(id);
      const n = this.db.prepare('SELECT count(*) FROM card_sources WHERE source_id = ?').pluck().get(id);
      if (n) throw new FcError('SOURCE_CITED', `source ${id} is cited by ${n} card(s): uncite it first`);
      this.db.prepare('DELETE FROM sources WHERE id = ?').run(id);
      this._pruneVenues();
      return { deleted: id };
    });
  }

  /** Forget the type of the venues that no source has any more (renamed, or last source deleted). */
  _pruneVenues() {
    this.db.prepare('DELETE FROM venues WHERE name NOT IN (SELECT venue FROM sources)').run();
  }

  /**
   * The venues of the sources: [{name, type, category, sources}], type and category null when not
   * set. `unclassified`: only those without a type, and the journals without a category.
   */
  listVenues({ type, unclassified = false } = {}) {
    return this.db.prepare(`
      SELECT s.venue AS name, v.type, nullif(v.category, '') AS category, count(*) AS sources
      FROM sources s LEFT JOIN venues v ON v.name = s.venue WHERE s.venue <> ''
      GROUP BY s.venue ORDER BY lower(s.venue)`).all()
      .filter((v) => (!type || v.type === type)
        && (!unclassified || !v.type || (v.type === 'journal' && !v.category)));
  }

  /** Set the type of venues, and the subject category when they are journals. */
  setVenues(names, type, category = '') {
    return this.tx(() => {
      if (!VENUE_TYPES.includes(type)) throw new FcError('INVALID_VENUE', `type must be one of ${VENUE_TYPES.join(', ')}`);
      if (category && type !== 'journal') throw new FcError('INVALID_VENUE', 'only journals have a category');
      if (category && !VENUE_CATEGORIES.includes(category)) {
        throw new FcError('INVALID_VENUE', `category must be one of ${VENUE_CATEGORIES.join(', ')}`);
      }
      const known = this.db.prepare("SELECT 1 FROM sources WHERE venue = ? AND venue <> ''");
      const unknown = names.filter((n) => !known.get(n));
      if (unknown.length) throw new FcError('NOT_FOUND', `no source has the venue ${unknown.map((n) => `"${n}"`).join(', ')}`);
      const up = this.db.prepare(`INSERT INTO venues(name, type, category) VALUES (?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET type = excluded.type, category = excluded.category`);
      for (const n of names) up.run(n, type, category);
      return { set: names, type, category: category || null, unclassified: this.listVenues({ unclassified: true }).length };
    });
  }

  /** Would the card keep a supporting or nuancing source without the citation of `sourceId`? */
  _keepsSupport(cardId, sourceId) {
    return !!this.db.prepare(`SELECT 1 FROM card_sources WHERE card_id = ? AND source_id <> ? AND stance IN ${SUPPORTING}`)
      .get(cardId, sourceId);
  }

  _assertSupportKept(cardId, sourceId) {
    const checked = this.db.prepare('SELECT 1 FROM card_fact_check WHERE card_id = ?').get(cardId);
    if (checked && !this._keepsSupport(cardId, sourceId)) {
      throw new FcError('SOURCE_REQUIRED', `card ${cardId} is fact-checked and this is its last supporting or nuancing ` +
        'source: cite another one first, or reset its fact check (reset_fact_check)');
    }
  }

  /** Cite a source on a card, or replace the stance and justification of an existing citation. */
  cite({ cardId, sourceId, stance, justification, locator = '' }) {
    return this.tx(() => {
      this._card(cardId);
      this._source(sourceId);
      if (!STANCES.includes(stance)) throw new FcError('INVALID_STANCE', `stance must be one of ${STANCES.join(', ')}`);
      const j = String(justification ?? '').trim();
      const l = String(locator ?? '').trim();
      if (!j) throw new FcError('INVALID_CITATION', 'a citation needs a justification: what the source shows about the card');
      if (j.length > MAX_JUSTIFICATION) {
        throw new FcError('JUSTIFICATION_TOO_LARGE', `the justification is ${j.length} characters, the maximum is ${MAX_JUSTIFICATION}`);
      }
      if (l.length > MAX_LOCATOR) throw new FcError('JUSTIFICATION_TOO_LARGE', `the locator is ${l.length} characters, the maximum is ${MAX_LOCATOR}`);
      if (this.db.prepare('SELECT 1 FROM card_no_source WHERE card_id = ?').get(cardId)) {
        throw new FcError('NO_SOURCE_MARKED', `card ${cardId} is marked as needing no source: unmark it first (unmark_no_source)`);
      }
      if (stance === 'contradicts') this._assertSupportKept(cardId, sourceId);
      this.db.prepare(`INSERT INTO card_sources(card_id, source_id, stance, justification, locator) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(card_id, source_id) DO UPDATE SET stance = excluded.stance, justification = excluded.justification,
        locator = excluded.locator`).run(cardId, sourceId, stance, j, l);
      return { card_id: cardId, citations: this._citations([cardId]).get(cardId) ?? [] };
    });
  }

  uncite(cardId, sourceId, { reason } = {}) {
    return this._withReason(reason, () => {
      this._card(cardId);
      if (!this.db.prepare('SELECT 1 FROM card_sources WHERE card_id = ? AND source_id = ?').get(cardId, sourceId)) {
        throw new FcError('NOT_FOUND', `card ${cardId} does not cite source ${sourceId}`);
      }
      this._assertSupportKept(cardId, sourceId);
      this.db.prepare('DELETE FROM card_sources WHERE card_id = ? AND source_id = ?').run(cardId, sourceId);
      return { card_id: cardId, citations: this._citations([cardId]).get(cardId) ?? [] };
    });
  }

  /** Record (or replace) the verdict of a card's fact check, with the card's current text. */
  recordFactCheck({ cardId, verdict, summary, reason, advice }) {
    return this._withReason(reason, () => {
      const card = this._card(cardId);
      if (!VERDICTS.includes(verdict)) throw new FcError('INVALID_VERDICT', `verdict must be one of ${VERDICTS.join(', ')}`);
      const s = String(summary ?? '').trim();
      if (!s) throw new FcError('INVALID_FACT_CHECK', 'the summary is empty: say which supporting and contradicting searches were run');
      if (s.length > MAX_FACT_CHECK_SUMMARY) {
        throw new FcError('SUMMARY_TOO_LARGE', `the summary is ${s.length} characters, the maximum is ${MAX_FACT_CHECK_SUMMARY}`);
      }
      const cites = this._citations([cardId]).get(cardId) ?? [];
      if (!cites.some((c) => c.stance !== 'contradicts')) {
        throw new FcError('SOURCE_REQUIRED', `card ${cardId} has no supporting or nuancing source: ` +
          'cite one (cite), or correct the card, or delete it');
      }
      this.db.prepare(`INSERT INTO card_fact_check(card_id, verdict, summary, card_hash) VALUES (?, ?, ?, ?)
        ON CONFLICT(card_id) DO UPDATE SET verdict = excluded.verdict, summary = excluded.summary,
        card_hash = excluded.card_hash, checked_at = datetime('now')`).run(cardId, verdict, s, cardHash(card));
      this.db.prepare('DELETE FROM card_to_check WHERE card_id = ?').run(cardId);
      const { card_hash: _, ...fc } = this.db.prepare('SELECT * FROM card_fact_check WHERE card_id = ?').get(cardId);
      if (advice !== undefined) this.setAdvice([cardId], advice);
      const missing = this._missing([cardId]).get(cardId);
      return { ...fc, citations: cites, ...(missing.length ? { missing } : {}), stats: this.sourceStats() };
    });
  }

  /** Drop fact-check verdicts (citations stay): the cards are marked "to be fact-checked" again. */
  resetFactCheck(ids, { reason } = {}) {
    return this._withReason(reason, () => {
      const del = this.db.prepare('DELETE FROM card_fact_check WHERE card_id = ?');
      const reset = ids.filter((i) => del.run(i).changes > 0);
      this._setToCheck(reset, String(reason).trim());
      return { reset, not_checked: ids.filter((i) => !reset.includes(i)), stats: this.sourceStats() };
    });
  }

  /**
   * Record that the code of a card was run (software_checks.md). `fix`: the fields of the card that the run
   * showed to be wrong, corrected in the same transaction, which makes the verdict "corrected".
   */
  recordSoftwareCheck({ cardId, environment, program, output, reason, fix = {} }) {
    const f = { environment: [environment, MAX_CHECK_ENVIRONMENT], program: [program, MAX_CHECK_PROGRAM], output: [output, MAX_CHECK_OUTPUT] };
    const v = Object.fromEntries(Object.entries(f).map(([k, [text, max]]) => {
      const t = String(text ?? '').replace(/^\n+|\s+$/g, '');
      if (!t.trim()) throw new FcError('INVALID_SOFTWARE_CHECK', `the ${k} is empty: a check needs what was run, on what, and what it gave`);
      if (t.length > max) throw new FcError('SOFTWARE_CHECK_TOO_LARGE', `the ${k} is ${t.length} characters, the maximum is ${max}`);
      return [k, t];
    }));
    return this._withReason(reason, () => {
      const before = this._card(cardId);
      const text = (c) => JSON.stringify([c.question, c.short_answer, c.explanation]);
      const fields = Object.fromEntries(Object.entries(fix).filter(([, x]) => x !== undefined));
      if (Object.keys(fields).length) this.updateCard(cardId, fields);
      const card = this._card(cardId);
      const corrected = text(card) !== text(before);
      if (corrected) {
        this.db.prepare('INSERT OR IGNORE INTO card_text_before(card_id, text) VALUES (?, ?)')
          .run(cardId, JSON.stringify({ question: before.question, short_answer: before.short_answer, explanation: before.explanation }));
      }
      this.db.prepare(`INSERT INTO card_software_check(card_id, verdict, environment, program, output, card_hash) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(card_id) DO UPDATE SET verdict = excluded.verdict, environment = excluded.environment, program = excluded.program,
        output = excluded.output, card_hash = excluded.card_hash, checked_at = datetime('now')`)
        .run(cardId, corrected ? 'corrected' : 'confirmed', v.environment, v.program, v.output, cardHash(card));
      return { card_id: cardId, version: card.version, software_check: this._softwareChecks([cardId]).get(cardId) };
    });
  }

  /** Forget the automatic checks of cards. */
  resetSoftwareCheck(ids, { reason } = {}) {
    return this._withReason(reason, () => {
      const del = this.db.prepare('DELETE FROM card_software_check WHERE card_id = ?');
      const reset = ids.filter((i) => del.run(i).changes > 0);
      return { reset, not_checked: ids.filter((i) => !reset.includes(i)) };
    });
  }

  /** Automatic checks by card id: {verdict, environment, program, output, checked_at, stale?}; stale: the card changed since. */
  _softwareChecks(cardIds = null) {
    return new Map(this.db.prepare(`SELECT s.*, c.question, c.short_answer, c.explanation FROM card_software_check s JOIN cards c ON c.id = s.card_id
      ${cardIds ? 'WHERE s.card_id IN (SELECT value FROM json_each(?))' : ''}`).all(...(cardIds ? [JSON.stringify(cardIds)] : []))
      .map(({ card_id: id, card_hash: h, question, short_answer: a, explanation, ...r }) =>
        [id, { ...r, ...(h !== cardHash({ question, short_answer: a, explanation }) ? { stale: true } : {}) }]));
  }

  /** `count` random cards of the subtrees rooted at `rootIds` whose code was not run, or not since they changed. */
  softwareCandidates(rootIds, count = 10) {
    const done = [...this._softwareChecks()].filter(([, s]) => !s.stale).map(([id]) => id);
    const args = [JSON.stringify(this._decksUnder(rootIds)), JSON.stringify(done)];
    const where = 'c.deck_id IN (SELECT value FROM json_each(?)) AND c.id NOT IN (SELECT value FROM json_each(?))';
    return {
      left: this.db.prepare(`SELECT count(*) FROM cards c WHERE ${where}`).pluck().get(...args),
      cards: this.db.prepare(`SELECT c.id, c.deck_id, c.question, c.short_answer, c.explanation FROM cards c WHERE ${where} ORDER BY random() LIMIT ?`)
        .all(...args, count).map((r) => ({ ...r, deck: this.path(r.deck_id).map((p) => p.title).join(' > ') })),
    };
  }

  // ---------- warnings: the advice a card is not (references.md, "Warnings") ----------

  /** The kinds: [{code, texts: {en, ...}, cards}]. */
  listAdvice() {
    return this.db.prepare(`SELECT code, texts, (SELECT count(*) FROM card_advice WHERE kind = code) AS cards FROM advice_kinds ORDER BY code`).all()
      .map((r) => ({ ...r, texts: JSON.parse(r.texts) }));
  }

  /** Add a kind, or change its texts. */
  defineAdvice(code, texts) {
    if (!/^[a-z][a-z0-9-]{1,29}$/.test(code) || code === 'none') throw new FcError('INVALID_ADVICE', 'the code is lowercase kebab-case, and not "none"');
    const clean = Object.fromEntries(Object.entries(texts).map(([l, t]) => [normalizeLang(l), String(t).trim()]));
    if (!clean[DEFAULT_LANG]) throw new FcError('INVALID_ADVICE', `the text in "${DEFAULT_LANG}" is missing: the other languages fall back on it`);
    for (const [l, t] of Object.entries(clean)) {
      if (!t || t.length > MAX_ADVICE_TEXT) throw new FcError('INVALID_ADVICE', `the text in "${l}" has ${t.length} characters: from 1 to ${MAX_ADVICE_TEXT}`);
    }
    this.db.prepare('INSERT INTO advice_kinds(code, texts) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET texts = excluded.texts').run(code, JSON.stringify(clean));
    return this.listAdvice().find((k) => k.code === code);
  }

  /** Set the warnings of cards: a list of kinds, [] when someone looked and none is needed, null for nobody looked. */
  setAdvice(ids, kinds) {
    return this.tx(() => {
      const add = this.db.prepare('INSERT INTO card_advice(card_id, kind) VALUES (?, ?)');
      for (const id of ids) {
        this._card(id);
        this.db.prepare('DELETE FROM card_advice WHERE card_id = ?').run(id);
        if (kinds) for (const k of kinds.length ? new Set(kinds) : ['none']) add.run(id, k);
      }
      return { set: ids, advice: kinds };
    });
  }

  /** Warnings by card id: a list of kinds, empty for "none needed"; no entry when nobody looked. */
  _advice() {
    const map = new Map();
    for (const { card_id: id, kind } of this.db.prepare('SELECT card_id, kind FROM card_advice ORDER BY card_id, kind').all()) {
      if (!map.has(id)) map.set(id, []);
      if (kind !== 'none') map.get(id).push(kind);
    }
    return map;
  }

  /** What a fact-checked card still lacks: "advice", "quotes", "subjects of source <id>". */
  _missing(cardIds = null) {
    const advice = this._advice(), cites = this._citations(cardIds);
    return new Map([...cites].map(([id, list]) => [id, [
      ...(advice.has(id) ? [] : ['advice']), ...(list.some((c) => c.quotes) ? [] : ['quotes']),
      ...list.filter((c) => !c.subjects).map((c) => `subjects of source ${c.source_id}`),
    ]]));
  }

  /** Fact-checked cards that lack some of the data recorded with a check: counts, and `count` of them at random. */
  factCheckGaps({ rootIds = null, count = 5 } = {}) {
    const decks = rootIds && new Set(this._decksUnder(rootIds));
    const rows = this.db.prepare(`SELECT c.id, c.deck_id, c.question FROM card_fact_check f JOIN cards c ON c.id = f.card_id ORDER BY random()`).all()
      .filter((r) => !decks || decks.has(r.deck_id));
    const missing = this._missing();
    const lacks = (r, what) => missing.get(r.id)?.some((m) => m.startsWith(what));
    const incomplete = rows.filter((r) => missing.get(r.id)?.length);
    return {
      fact_checked: rows.length, incomplete: incomplete.length,
      without: { advice: rows.filter((r) => lacks(r, 'advice')).length, quotes: rows.filter((r) => lacks(r, 'quotes')).length, subjects: rows.filter((r) => lacks(r, 'subjects')).length },
      cards: incomplete.slice(0, count).map((r) => ({ ...r, deck: this.path(r.deck_id).map((p) => p.title).join(' > '), missing: missing.get(r.id) })),
    };
  }

  /** Fact-checking problems (rules broken) and warnings (work to finish), for check(). */
  sourceCheck() {
    const problems = [];
    const warnings = [];
    const all = (sql) => this.db.prepare(sql).all();
    for (const r of all(`SELECT card_id FROM card_sources GROUP BY card_id
      HAVING sum(stance IN ${SUPPORTING}) = 0`)) {
      problems.push(`card ${r.card_id} is cited only by contradicting sources: correct the card or delete it`);
    }
    for (const r of all(`SELECT f.card_id FROM card_fact_check f WHERE NOT EXISTS
      (SELECT 1 FROM card_sources cs WHERE cs.card_id = f.card_id AND cs.stance IN ${SUPPORTING})`)) {
      problems.push(`card ${r.card_id} is fact-checked but has no supporting or nuancing source`);
    }
    for (const r of all(`SELECT card_id FROM card_no_source WHERE card_id IN (SELECT card_id FROM card_sources)
      OR card_id IN (SELECT card_id FROM card_fact_check)`)) {
      problems.push(`card ${r.card_id} is marked "no source" but has citations or a fact check`);
    }
    for (const r of all(`SELECT card_id FROM card_to_check WHERE card_id IN (SELECT card_id FROM card_no_source)
      OR card_id IN (SELECT card_id FROM card_fact_check)`)) {
      problems.push(`card ${r.card_id} is marked "to be fact-checked" but has a "no source" mark or a fact check`);
    }
    for (const r of all(`SELECT f.card_id, f.card_hash, c.question, c.short_answer, c.explanation
      FROM card_fact_check f JOIN cards c ON c.id = f.card_id`)) {
      if (cardHash(r) !== r.card_hash) {
        warnings.push(`card ${r.card_id} changed since its fact check: check it again (record_fact_check) or reset it (reset_fact_check)`);
      }
    }
    for (const [id, s] of this._softwareChecks()) {
      if (s.stale) warnings.push(`card ${id} changed since its automatic software check: run it again (record_software_check) or reset it (reset_software_check)`);
    }
    for (const r of all(`SELECT DISTINCT card_id FROM card_sources WHERE card_id NOT IN (SELECT card_id FROM card_fact_check)`)) {
      warnings.push(`card ${r.card_id} has citations but no fact-check verdict: finish it (record_fact_check)`);
    }
    for (const r of all('SELECT id, title FROM sources WHERE id NOT IN (SELECT source_id FROM card_sources)')) {
      warnings.push(`source ${r.id} ("${r.title}") is cited by no card: cite it or delete it (delete_source)`);
    }
    for (const v of this.listVenues({ unclassified: true })) {
      warnings.push(`venue "${v.name}" has no ${v.type ? 'category' : 'type'}: set it (set_venues)`);
    }
    return { problems, warnings };
  }

  tx(fn) {
    try {
      return this.db.transaction(fn)();
    } catch (e) {
      throw wrapSqlite(e);
    }
  }

  /** Run fn in a transaction with the reason of its changes, for the log. Without one, what must be logged is refused (REASON_REQUIRED). */
  _withReason(reason, fn) {
    return this.tx(() => {
      const r = String(reason ?? '').trim();
      if (r.length > MAX_LOG_REASON) throw new FcError('REASON_TOO_LARGE', `the reason is ${r.length} characters, the maximum is ${MAX_LOG_REASON}`);
      if (r) this.db.prepare('INSERT INTO fc_reason(reason) VALUES (?)').run(r);
      const result = fn();
      if (r) this.db.prepare('DELETE FROM fc_reason').run();
      return result;
    });
  }

  /** Run fn in a transaction; with dryRun, return its result and roll everything back. */
  _txMaybeDry(fn, dryRun) {
    if (!dryRun) return this.tx(fn);
    const rollback = new Error('dry run');
    let result;
    try {
      this.tx(() => { result = fn(); throw rollback; });
    } catch (e) {
      if (e !== rollback) throw e;
    }
    return { dry_run: true, ...result };
  }

  _bulk(fn) {
    this.db.prepare('INSERT OR IGNORE INTO fc_bulk(flag) VALUES (1)').run();
    try {
      return fn();
    } finally {
      this.db.prepare('DELETE FROM fc_bulk').run();
    }
  }

  // ---------- reads ----------

  _row(id) {
    const row = this.db.prepare('SELECT * FROM nodes WHERE id = ?').get(id);
    if (!row) throw new FcError('NOT_FOUND', `node ${id} does not exist`);
    return row;
  }

  _deck(id) {
    const row = this._row(id);
    if (row.kind !== 'deck') throw new FcError('NOT_A_DECK', `node ${id} ("${row.title}") is a category, not a deck`);
    return row;
  }

  _card(id) {
    const row = this.db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
    if (!row) throw new FcError('NOT_FOUND', `card ${id} does not exist`);
    return row;
  }

  tagsOf(id) {
    return this.db.prepare('SELECT tag FROM node_tags WHERE node_id = ? ORDER BY tag').pluck().all(id);
  }

  childCount(id) {
    return this.db.prepare('SELECT count(*) FROM nodes WHERE parent_id = ?').pluck().get(id);
  }

  cardCount(id) {
    return this.db.prepare('SELECT count(*) FROM cards WHERE deck_id = ?').pluck().get(id);
  }

  cardsOf(deckId) {
    return this.db.prepare(
      'SELECT id, position, question, question_text, question_text_custom, short_answer, explanation, version FROM cards WHERE deck_id = ? ORDER BY position, id')
      .all(deckId);
  }

  /** Ancestor ids, nearest first (parent, grand-parent, ..., root). */
  ancestorIds(id) {
    return this.db.prepare(`
      WITH RECURSIVE up(id, parent_id, depth) AS (
        SELECT id, parent_id, 0 FROM nodes WHERE id = ?
        UNION ALL
        SELECT n.id, n.parent_id, up.depth + 1 FROM nodes n JOIN up ON n.id = up.parent_id
      )
      SELECT id FROM up WHERE depth > 0 ORDER BY depth`).pluck().all(id);
  }

  /** Root-to-node breadcrumb: [{id, title}, ...]. */
  path(id) {
    const ids = [id, ...this.ancestorIds(id)].reverse();
    const get = this.db.prepare('SELECT id, title FROM nodes WHERE id = ?');
    return ids.map((i) => get.get(i));
  }

  /** Descendant ids, parents before their children. */
  descendantIds(id) {
    return this.db.prepare(`
      WITH RECURSIVE down(id, depth) AS (
        SELECT id, 1 FROM nodes WHERE parent_id = ?
        UNION ALL
        SELECT n.id, down.depth + 1 FROM nodes n JOIN down ON n.parent_id = down.id
      )
      SELECT id FROM down ORDER BY depth, id`).pluck().all(id);
  }

  root() {
    return this.db.prepare('SELECT id, title, lang FROM nodes WHERE parent_id IS NULL').get() || null;
  }

  summary(id) {
    const row = this._row(id);
    return {
      id: row.id,
      title: row.title,
      kind: row.kind,
      lang: row.lang,
      parent_id: row.parent_id,
      tags: this.tagsOf(id),
      ...(row.kind === 'deck' ? { card_count: this.cardCount(id) } : { child_count: this.childCount(id) }),
      path: this.path(id).map((p) => p.title).join(' > '),
    };
  }

  getNode(id, { includeContent = true } = {}) {
    const row = this._row(id);
    const deck = row.kind === 'deck';
    const children = this.db.prepare(
      'SELECT id, title, kind, lang FROM nodes WHERE parent_id = ? ORDER BY position, id').all(id)
      .map((c) => ({
        ...c,
        ...(c.kind === 'deck'
          ? { tags: this.tagsOf(c.id), card_count: this.cardCount(c.id) }
          : { child_count: this.childCount(c.id) }),
      }));
    const linksOut = this.db.prepare(`
      SELECT l.to_id AS id, n.title, l.note FROM links l JOIN nodes n ON n.id = l.to_id
      WHERE l.from_id = ? ORDER BY n.title`).all(id);
    const linksIn = this.db.prepare(`
      SELECT l.from_id AS id, n.title, l.note FROM links l JOIN nodes n ON n.id = l.from_id
      WHERE l.to_id = ? ORDER BY n.title`).all(id);
    const node = {
      id: row.id,
      title: row.title,
      kind: row.kind,
      lang: row.lang,
      parent_id: row.parent_id,
      path: this.path(id),
      tags: this.tagsOf(id),
      ...(includeContent ? { description: row.description } : {}),
      description_length: row.description.length,
      max_description: MAX_DESCRIPTION,
    };
    if (deck) {
      const keys = imageKeys(this.imageDir);
      const scenes = sceneIds(this.sceneDir);
      const noImage = this._noImage();
      const cardIds = this.cardsOf(id).map((c) => c.id);
      const cites = this._citations(cardIds);
      const facts = this._factsOf(cardIds);
      const checks = this._factChecks();
      const tested = this._softwareChecks();
      const advice = this._advice();
      const noSource = this._noSource();
      const toCheck = this._toCheck();
      const cards = this.cardsOf(id).map(({ question_text: text, question_text_custom: custom, ...c }) => ({
        ...c,
        ...(custom ? { question_text: text } : {}), // the automatic version says nothing more
        ...(keys.has(imageKey(c.id, 'question')) ? { question_image: `svg/${imageKey(c.id, 'question')}.svg` } : {}),
        ...(keys.has(imageKey(c.id, 'answer')) ? { answer_image: `svg/${imageKey(c.id, 'answer')}.svg` } : {}),
        ...(keys.has(imageKey(c.id)) ? { image: `svg/${c.id}.svg` } : {}),
        ...(scenes.has(c.id) ? { scene: `scenes/${c.id}.js`, scene_title: this.readScene(c.id).title } : {}),
        ...(noImage.has(c.id) ? { no_image: noImage.get(c.id) || true } : {}),
        ...(facts.has(c.id) ? { facts: facts.get(c.id) } : {}),
        ...(cites.has(c.id) ? { citations: cites.get(c.id) } : {}),
        ...(advice.has(c.id) ? { advice: advice.get(c.id) } : {}),
        ...(tested.has(c.id) ? { software_check: tested.get(c.id) } : {}),
        ...(checks.has(c.id) ? { fact_check: {
          verdict: checks.get(c.id).verdict, checked_at: checks.get(c.id).checked_at,
          ...(checks.get(c.id).card_hash !== cardHash(c) ? { stale: true } : {}),
        } } : {}),
        ...(noSource.has(c.id) ? { no_source: noSource.get(c.id) || true } : {}),
        ...(toCheck.has(c.id) ? { to_check: toCheck.get(c.id) || true } : {}),
      }));
      Object.assign(node, {
        card_count: cards.length,
        target_cards: TARGET_CARDS,
        max_cards: MAX_CARDS,
        free_card_slots: MAX_CARDS - cards.length,
        cards: includeContent ? cards
          : cards.map((c) => ({
            id: c.id, position: c.position, question: c.question,
            ...(c.question_image ? { question_image: c.question_image } : {}),
            ...(c.answer_image ? { answer_image: c.answer_image } : {}),
            ...(c.image ? { image: c.image } : {}),
            ...(c.scene ? { scene: c.scene } : {}),
          })),
      });
    } else {
      Object.assign(node, { children, free_child_slots: MAX_CHILDREN - children.length });
    }
    return {
      ...node,
      links_out: linksOut,
      links_in: linksIn,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  /** Nested tree (titles, kinds, languages, tags, counts) from rootId (default: the root). */
  getTree(rootId = null, depth = Infinity) {
    const start = rootId ?? this.root()?.id;
    if (start == null) return null;
    const kids = this.db.prepare('SELECT id FROM nodes WHERE parent_id = ? ORDER BY position, id').pluck();
    const build = (id, d) => {
      const row = this._row(id);
      if (row.kind === 'deck') {
        return { id, title: row.title, kind: 'deck', lang: row.lang, tags: this.tagsOf(id), card_count: this.cardCount(id) };
      }
      const childIds = kids.all(id);
      return {
        id,
        title: row.title,
        kind: 'category',
        lang: row.lang,
        child_count: childIds.length,
        ...(d < depth ? { children: childIds.map((c) => build(c, d + 1)) } : {}),
      };
    };
    return build(start, 0);
  }

  /** All tags with their usage count, most used first. */
  listTags(prefix = '') {
    return this.db.prepare(`
      SELECT tag, count(*) AS count FROM node_tags
      WHERE tag LIKE ? ESCAPE '\\' GROUP BY tag ORDER BY count DESC, tag`)
      .all(normalizeTag(prefix).replace(/[%_\\]/g, '\\$&') + '%');
  }

  /**
   * Decks sharing tags with the candidates, best match first.
   * partial: also match a candidate as a substring of a stored tag (and vice versa).
   */
  findByTags(tags, { minMatch = 1, partial = false, limit = 20 } = {}) {
    const cands = normalizeTags(tags);
    if (!cands.length) throw new FcError('INVALID_TAGS', 'give at least one tag');
    const allTags = this.db.prepare('SELECT DISTINCT tag FROM node_tags').pluck().all();
    const hits = new Map(); // stored tag -> candidates it answers to
    for (const t of allTags) {
      for (const c of cands) {
        if (t === c || (partial && (t.includes(c) || c.includes(t)))) {
          if (!hits.has(t)) hits.set(t, new Set());
          hits.get(t).add(c);
        }
      }
    }
    if (!hits.size) return [];
    const stored = [...hits.keys()];
    const rows = this.db.prepare(`
      SELECT node_id, group_concat(tag, '\u0001') AS tags FROM node_tags
      WHERE tag IN (${stored.map(() => '?').join(',')}) GROUP BY node_id`).all(...stored);
    return rows
      .map((r) => {
        const matchedTags = r.tags.split('\u0001');
        const matchedCands = new Set(matchedTags.flatMap((t) => [...hits.get(t)]));
        const exact = matchedTags.filter((t) => cands.includes(t)).length;
        return { node_id: r.node_id, matched_tags: matchedTags.sort(), score: matchedCands.size, exact };
      })
      .filter((r) => r.score >= minMatch)
      .sort((a, b) => b.score - a.score || b.exact - a.exact || a.node_id - b.node_id)
      .slice(0, limit)
      .map((r) => ({ ...this.summary(r.node_id), score: r.score, matched_tags: r.matched_tags }));
  }

  /** Full-text search over node titles and descriptions, and over every card field. */
  searchText(query, limit = 20) {
    const q = String(query).trim();
    if (!q) throw new FcError('INVALID_QUERY', 'empty query');
    // quote each word so user input is never parsed as FTS syntax
    const fts = q.split(/\s+/).map((w) => `"${w.replace(/"/g, '""')}"`).join(' ');
    const nodes = this.db.prepare(`
      SELECT rowid AS id, rank, snippet(nodes_fts, -1, '[', ']', '…', 12) AS snippet
      FROM nodes_fts WHERE nodes_fts MATCH ? ORDER BY rank LIMIT ?`).all(fts, limit)
      .map((r) => ({ rank: r.rank, hit: { ...this.summary(r.id), snippet: r.snippet } }));
    const cards = this.db.prepare(`
      SELECT f.rowid AS card_id, f.rank, c.deck_id, c.position, snippet(cards_fts, -1, '[', ']', '…', 12) AS snippet
      FROM cards_fts f JOIN cards c ON c.id = f.rowid WHERE cards_fts MATCH ? ORDER BY f.rank LIMIT ?`).all(fts, limit)
      .map((r) => ({ rank: r.rank, hit: { ...this.summary(r.deck_id), card_id: r.card_id, card_position: r.position, snippet: r.snippet } }));
    return [...nodes, ...cards].sort((a, b) => a.rank - b.rank).slice(0, limit).map((r) => r.hit);
  }

  // ---------- writes: nodes ----------

  _setTags(id, tags) {
    const norm = normalizeTags(tags);
    if (norm.length < MIN_TAGS || norm.length > MAX_TAGS) {
      throw new FcError('INVALID_TAGS',
        `a deck must have between ${MIN_TAGS} and ${MAX_TAGS} distinct tags (got ${norm.length})`);
    }
    this.db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(id);
    const ins = this.db.prepare('INSERT INTO node_tags(node_id, tag) VALUES (?, ?)');
    for (const t of norm) ins.run(id, t);
    return norm;
  }

  _assertCanLink(fromId, toId) {
    this._row(fromId);
    this._row(toId);
    if (fromId === toId) throw new FcError('INVALID_LINK', 'a node cannot link to itself');
    if (this.ancestorIds(fromId).includes(toId)) {
      throw new FcError('INVALID_LINK',
        `node ${toId} is an ancestor of node ${fromId}: links may only target non-ancestor nodes`);
    }
  }

  _assertCanHoldChildren(parentId, extra = 1) {
    const parent = this._row(parentId);
    if (parent.kind !== 'category') {
      throw new FcError('DECK_IS_LEAF', `node ${parentId} ("${parent.title}") is a deck: decks cannot have child nodes`);
    }
    const n = this.childCount(parentId);
    if (n + extra > MAX_CHILDREN) {
      throw new FcError('PARENT_FULL',
        `node ${parentId} already has ${n}/${MAX_CHILDREN} children: split it first ` +
        '(fc_split_node) to restructure it, then add the node under the right group');
    }
    return parent;
  }

  /** The language a node under `parent` must have, or may default to. */
  _langUnder(parent, lang) {
    const want = lang == null ? null : normalizeLang(lang);
    if (!parent) return want ?? DEFAULT_LANG;
    if (parent.lang !== DEFAULT_LANG) {
      if (want && want !== parent.lang) {
        throw new FcError('INVALID_LANG',
          `node ${parent.id} ("${parent.title}") is in "${parent.lang}", so everything under it must be ` +
          `in "${parent.lang}" (got "${want}")`);
      }
      return parent.lang;
    }
    return want ?? DEFAULT_LANG;
  }

  _nextPosition(parentId) {
    return this.db.prepare('SELECT coalesce(max(position), -1) + 1 FROM nodes WHERE parent_id IS ?')
      .pluck().get(parentId);
  }

  /**
   * Create a category or a deck. parentId null creates the root (a category, only when the
   * tree is empty). Decks need tags and may come with their first cards.
   */
  createNode({ parentId = null, kind, title, description = '', tags, lang, links = [], cards = [] }) {
    return this.tx(() => {
      if (kind !== 'category' && kind !== 'deck') {
        throw new FcError('INVALID_KIND', 'kind must be "category" or "deck"');
      }
      let parent = null;
      if (parentId == null) {
        if (this.root()) throw new FcError('ROOT_EXISTS', 'the tree already has a root: give a parent_id');
        if (kind !== 'category') throw new FcError('INVALID_KIND', 'the root must be a category');
      } else {
        parent = this._assertCanHoldChildren(parentId);
      }
      if (kind === 'category' && tags?.length) {
        throw new FcError('INVALID_TAGS', 'categories have no tags: only decks do');
      }
      if (kind === 'category' && cards?.length) {
        throw new FcError('NOT_A_DECK', 'categories hold no cards: create a deck');
      }
      if (kind === 'deck' && !tags) throw new FcError('INVALID_TAGS', `a deck needs ${MIN_TAGS}-${MAX_TAGS} tags`);
      checkDescription(description);
      const nodeLang = this._langUnder(parent, lang);
      const { lastInsertRowid } = this.db.prepare(
        'INSERT INTO nodes(parent_id, kind, title, description, lang, position) VALUES (?, ?, ?, ?, ?, ?)')
        .run(parentId, kind, String(title).trim(), description, nodeLang, this._nextPosition(parentId));
      const id = Number(lastInsertRowid);
      if (kind === 'deck') {
        this._setTags(id, tags);
        if (cards.length) this.addCards(id, cards);
      }
      for (const l of links) {
        const { to, note = '' } = typeof l === 'object' ? l : { to: l };
        this.addLink(id, to, note);
      }
      return this.getNode(id);
    });
  }

  /**
   * Change the title, description, tags (decks only) and/or language of a node. A language
   * other than DEFAULT_LANG is applied to the whole subtree; DEFAULT_LANG changes the node only.
   */
  updateNode(id, { title, description, tags, lang }) {
    return this.tx(() => {
      const row = this._row(id);
      if (title !== undefined) {
        this.db.prepare("UPDATE nodes SET title = ?, updated_at = datetime('now') WHERE id = ?")
          .run(String(title).trim(), id);
      }
      if (description !== undefined) {
        checkDescription(description);
        this.db.prepare("UPDATE nodes SET description = ?, updated_at = datetime('now') WHERE id = ?")
          .run(description, id);
      }
      if (tags !== undefined) {
        if (row.kind !== 'deck') throw new FcError('INVALID_TAGS', 'categories have no tags: only decks do');
        this._setTags(id, tags);
      }
      if (lang !== undefined) this._setLang(row, lang);
      return this.getNode(id);
    });
  }

  _setLang(row, lang) {
    const l = normalizeLang(lang);
    const parent = row.parent_id == null ? null : this._row(row.parent_id);
    this._langUnder(parent, l);
    const set = this.db.prepare("UPDATE nodes SET lang = ?, updated_at = datetime('now') WHERE id = ? AND lang <> ?");
    if (l !== DEFAULT_LANG) {
      // deepest first, so that every node meets the rule at each step
      for (const d of this.descendantIds(row.id).reverse()) set.run(l, d, l);
    }
    set.run(l, row.id, l);
  }

  /** Re-parent a node (its whole subtree moves with it). */
  moveNode(id, newParentId) {
    return this.tx(() => {
      const row = this._row(id);
      this._row(newParentId);
      if (row.parent_id == null) throw new FcError('INVALID_MOVE', 'the root cannot be moved');
      if (row.parent_id === newParentId) return this.getNode(id);
      if (id === newParentId || this.descendantIds(id).includes(newParentId)) {
        throw new FcError('INVALID_MOVE', 'a node cannot be moved under itself or its own descendant');
      }
      const parent = this._assertCanHoldChildren(newParentId);
      if (parent.lang !== DEFAULT_LANG && row.lang !== parent.lang) {
        throw new FcError('INVALID_LANG',
          `node ${newParentId} is in "${parent.lang}" and node ${id} is in "${row.lang}": change the ` +
          `language of node ${id} first (fc_update_node with lang) or choose another parent`);
      }
      this.db.prepare("UPDATE nodes SET parent_id = ?, position = ?, updated_at = datetime('now') WHERE id = ?")
        .run(newParentId, this._nextPosition(newParentId), id);
      this._assertLinksValid();
      return this.getNode(id);
    });
  }

  /**
   * Split a category: create intermediate categories under it and move some of its current
   * children into them, so that it has room again.
   * groups: [{ title, description?, lang?, children: [childId, ...] }]
   * parentUpdate: optional { title?, description? } to restate the node itself.
   */
  splitNode(id, groups, parentUpdate = null) {
    return this.tx(() => {
      const row = this._row(id);
      if (row.kind !== 'category') throw new FcError('INVALID_SPLIT', `node ${id} is a deck: only categories are split`);
      if (!Array.isArray(groups) || !groups.length) throw new FcError('INVALID_SPLIT', 'give at least one group');
      const current = new Map(this.db.prepare('SELECT id, lang FROM nodes WHERE parent_id = ?').all(id).map((r) => [r.id, r]));
      const seen = new Set();
      for (const g of groups) {
        checkDescription(g.description ?? '', `description of group "${g.title}"`);
        g.lang = this._langUnder(row, g.lang);
        if (!Array.isArray(g.children) || !g.children.length) {
          throw new FcError('INVALID_SPLIT', `group "${g.title}" must take at least one existing child`);
        }
        if (g.children.length > MAX_CHILDREN) {
          throw new FcError('INVALID_SPLIT', `group "${g.title}" would have more than ${MAX_CHILDREN} children`);
        }
        for (const c of g.children) {
          if (!current.has(c)) throw new FcError('INVALID_SPLIT', `node ${c} is not a child of node ${id}`);
          if (seen.has(c)) throw new FcError('INVALID_SPLIT', `node ${c} is listed in two groups`);
          if (g.lang !== DEFAULT_LANG && current.get(c).lang !== g.lang) {
            throw new FcError('INVALID_LANG', `group "${g.title}" is in "${g.lang}" but node ${c} is in "${current.get(c).lang}"`);
          }
          seen.add(c);
        }
      }
      const finalCount = current.size - seen.size + groups.length;
      if (finalCount >= current.size) {
        throw new FcError('INVALID_SPLIT',
          `the split must reduce the number of children of node ${id} (${current.size} -> ${finalCount}): ` +
          'put several children in at least one group');
      }
      const created = this._bulk(() => {
        const move = this.db.prepare('UPDATE nodes SET parent_id = ?, position = ? WHERE id = ?');
        return groups.map((g) => {
          const { lastInsertRowid } = this.db.prepare(
            "INSERT INTO nodes(parent_id, kind, title, description, lang, position) VALUES (?, 'category', ?, ?, ?, ?)")
            .run(id, String(g.title).trim(), g.description ?? '', g.lang, this._nextPosition(id));
          const gid = Number(lastInsertRowid);
          g.children.forEach((c, i) => move.run(gid, i, c));
          return gid;
        });
      });
      if (this.childCount(id) > MAX_CHILDREN) {
        throw new FcError('INVALID_SPLIT', `split left node ${id} with more than ${MAX_CHILDREN} children`);
      }
      if (parentUpdate) this.updateNode(id, parentUpdate);
      this._assertLinksValid();
      return { node: this.getNode(id), groups: created.map((g) => this.getNode(g, { includeContent: false })) };
    });
  }

  addLink(fromId, toId, note = '') {
    return this.tx(() => {
      this._assertCanLink(fromId, toId);
      this.db.prepare('INSERT OR IGNORE INTO links(from_id, to_id, note) VALUES (?, ?, ?)').run(fromId, toId, note);
      return { from_id: fromId, to_id: toId, note };
    });
  }

  removeLink(fromId, toId) {
    const { changes } = this.db.prepare('DELETE FROM links WHERE from_id = ? AND to_id = ?').run(fromId, toId);
    if (!changes) throw new FcError('NOT_FOUND', `no link ${fromId} -> ${toId}`);
    return { removed: true };
  }

  /** Delete an empty category or an empty deck (its links go with it). */
  deleteNode(id) {
    return this.tx(() => {
      const row = this._row(id);
      if (this.childCount(id)) throw new FcError('HAS_CHILDREN', `node ${id} has children: move or delete them first`);
      if (this.cardCount(id)) {
        throw new FcError('HAS_CARDS', `deck ${id} still has ${this.cardCount(id)} cards: move them to another ` +
          'deck (fc_move_cards) or delete them (fc_delete_cards) first');
      }
      if (row.parent_id == null && this.db.prepare('SELECT count(*) FROM nodes').pluck().get() > 1) {
        throw new FcError('INVALID_DELETE', 'the root cannot be deleted');
      }
      this.db.prepare('DELETE FROM nodes WHERE id = ?').run(id);
      return { deleted: id };
    });
  }

  /**
   * Retire a node once what it held has been moved elsewhere by hand (cards moved with
   * move_cards, a description merged in an editing session). Structure and links only: the
   * children of `fromId` move under `intoId`, its links are re-pointed to `intoId`, then
   * `fromId` is deleted. A deck must be empty of cards first. Links that would become self-links
   * or ancestor links, or that `intoId` already has, are dropped and reported.
   */
  retireNode(fromId, intoId, { dryRun = false } = {}) {
    return this._txMaybeDry(() => {
      const from = this._row(fromId);
      const into = this._row(intoId);
      if (from.parent_id == null) throw new FcError('INVALID_RETIRE', 'the root cannot be retired');
      if (fromId === intoId) throw new FcError('INVALID_RETIRE', 'a node cannot be retired into itself');
      if (this.cardCount(fromId)) {
        throw new FcError('HAS_CARDS', `deck ${fromId} still has ${this.cardCount(fromId)} cards: ` +
          `move them first (fc_move_cards, e.g. into deck ${intoId})`);
      }
      if (this.descendantIds(fromId).includes(intoId)) {
        throw new FcError('INVALID_RETIRE',
          `node ${intoId} is a descendant of node ${fromId}: move it out first, or retire into another node`);
      }
      const children = this.db.prepare('SELECT id, lang FROM nodes WHERE parent_id = ? ORDER BY position, id').all(fromId);
      if (children.length && into.kind !== 'category') {
        throw new FcError('INVALID_RETIRE', `node ${fromId} has children and node ${intoId} is a deck`);
      }
      const wrongLang = children.filter((c) => into.lang !== DEFAULT_LANG && c.lang !== into.lang);
      if (wrongLang.length) {
        throw new FcError('INVALID_LANG', `node ${intoId} is in "${into.lang}" but child node(s) ` +
          `${wrongLang.map((c) => c.id).join(', ')} are not`);
      }
      const finalCount = this.childCount(intoId) - (from.parent_id === intoId ? 1 : 0) + children.length;
      if (finalCount > MAX_CHILDREN) {
        throw new FcError('PARENT_FULL',
          `node ${intoId} would have ${finalCount} children (max ${MAX_CHILDREN}): make room first`);
      }
      const linksOut = this.db.prepare('SELECT to_id, note FROM links WHERE from_id = ?').all(fromId);
      const linksIn = this.db.prepare('SELECT from_id, note FROM links WHERE to_id = ?').all(fromId);

      this._bulk(() => {
        const move = this.db.prepare("UPDATE nodes SET parent_id = ?, position = ?, updated_at = datetime('now') WHERE id = ?");
        for (const c of children) move.run(intoId, this._nextPosition(intoId), c.id);
        this.db.prepare('DELETE FROM links WHERE from_id = ? OR to_id = ?').run(fromId, fromId);
        this.db.prepare('DELETE FROM nodes WHERE id = ?').run(fromId);
      });
      if (this.childCount(intoId) > MAX_CHILDREN) {
        throw new FcError('PARENT_FULL', `node ${intoId} would have more than ${MAX_CHILDREN} children`);
      }

      // links of the moved subtrees that now target one of their new ancestors are dropped
      const dropped = [];
      const noteOf = this.db.prepare('SELECT note FROM links WHERE from_id = ? AND to_id = ?');
      for (const b of this.invalidLinks()) {
        dropped.push({ was: { ...b, note: noteOf.get(b.from_id, b.to_id).note },
          reason: `node ${b.to_id} became an ancestor of node ${b.from_id}` });
        this.db.prepare('DELETE FROM links WHERE from_id = ? AND to_id = ?').run(b.from_id, b.to_id);
      }

      // re-point the links, now that the tree has its final shape
      const intoAncestors = new Set(this.ancestorIds(intoId));
      const exists = this.db.prepare('SELECT note FROM links WHERE from_id = ? AND to_id = ?');
      const ins = this.db.prepare('INSERT INTO links(from_id, to_id, note) VALUES (?, ?, ?)');
      const moved = { out: [], in: [] };
      for (const l of linksOut) {
        const link = { from_id: intoId, to_id: l.to_id, note: l.note };
        let reason = null;
        if (l.to_id === intoId) reason = 'would link the node to itself';
        else if (intoAncestors.has(l.to_id)) reason = `node ${l.to_id} is an ancestor of node ${intoId}`;
        else if (exists.get(intoId, l.to_id)) reason = `node ${intoId} already links to node ${l.to_id}`;
        if (reason) { dropped.push({ was: { from_id: fromId, to_id: l.to_id, note: l.note }, reason }); continue; }
        ins.run(link.from_id, link.to_id, link.note);
        moved.out.push(link);
      }
      for (const l of linksIn) {
        const link = { from_id: l.from_id, to_id: intoId, note: l.note };
        let reason = null;
        if (l.from_id === intoId) reason = 'would link the node to itself';
        else if (this.ancestorIds(l.from_id).includes(intoId)) reason = `node ${intoId} is an ancestor of node ${l.from_id}`;
        else if (exists.get(l.from_id, intoId)) reason = `node ${l.from_id} already links to node ${intoId}`;
        if (reason) { dropped.push({ was: { from_id: l.from_id, to_id: fromId, note: l.note }, reason }); continue; }
        ins.run(link.from_id, link.to_id, link.note);
        moved.in.push(link);
      }
      this._assertLinksValid();
      return {
        retired: fromId,
        into: intoId,
        children_moved: children.map((c) => c.id),
        links_moved_out: moved.out,
        links_moved_in: moved.in,
        links_dropped: dropped,
      };
    }, dryRun);
  }

  /**
   * Copy (or move) links of `fromId` to `toId`, keeping their notes.
   * direction 'out': fromId -> X becomes toId -> X; 'in': X -> fromId becomes X -> toId.
   * ids: limit to these X (default: all). move: also remove the original links that were copied
   * (or that toId already had). Invalid ones are skipped and reported, and the originals kept.
   */
  copyLinks(fromId, toId, { direction = 'out', ids = null, move = false, dryRun = false } = {}) {
    return this._txMaybeDry(() => {
      this._row(fromId);
      this._row(toId);
      if (fromId === toId) throw new FcError('INVALID_LINK', 'from and to are the same node');
      const out = direction === 'out';
      let links = out
        ? this.db.prepare('SELECT to_id AS other, note FROM links WHERE from_id = ?').all(fromId)
        : this.db.prepare('SELECT from_id AS other, note FROM links WHERE to_id = ?').all(fromId);
      if (ids) {
        const known = new Set(links.map((l) => l.other));
        const missing = ids.filter((i) => !known.has(i));
        if (missing.length) {
          throw new FcError('NOT_FOUND', `node ${fromId} has no ${direction} link with node(s) ${missing.join(', ')}`);
        }
        links = links.filter((l) => ids.includes(l.other));
      }
      const exists = this.db.prepare('SELECT 1 FROM links WHERE from_id = ? AND to_id = ?');
      const ins = this.db.prepare('INSERT INTO links(from_id, to_id, note) VALUES (?, ?, ?)');
      const del = this.db.prepare('DELETE FROM links WHERE from_id = ? AND to_id = ?');
      const copied = [];
      const skipped = [];
      for (const l of links) {
        const [f, t] = out ? [toId, l.other] : [l.other, toId];
        const original = out ? [fromId, l.other] : [l.other, fromId];
        let reason = null;
        if (f === t) reason = 'would link a node to itself';
        else if (this.ancestorIds(f).includes(t)) reason = `node ${t} is an ancestor of node ${f}`;
        if (reason) { skipped.push({ from_id: f, to_id: t, reason }); continue; }
        if (exists.get(f, t)) skipped.push({ from_id: f, to_id: t, reason: 'already exists' });
        else { ins.run(f, t, l.note); copied.push({ from_id: f, to_id: t, note: l.note }); }
        if (move) del.run(...original);
      }
      return { copied, skipped, moved: move };
    }, dryRun);
  }

  // ---------- writes: cards ----------

  _nextCardPosition(deckId) {
    return this.db.prepare('SELECT coalesce(max(position), -1) + 1 FROM cards WHERE deck_id = ?').pluck().get(deckId);
  }

  _assertDeckRoom(deckId, extra) {
    const n = this.cardCount(deckId);
    if (n + extra > MAX_CARDS) {
      throw new FcError('DECK_FULL',
        `deck ${deckId} has ${n} cards and would get ${n + extra} (max ${MAX_CARDS}, target ${TARGET_CARDS}): ` +
        'create another deck, or move cards out first (fc_move_cards)');
    }
  }

  _renumber(deckId) {
    const set = this.db.prepare('UPDATE cards SET position = ? WHERE id = ?');
    this.db.prepare('SELECT id FROM cards WHERE deck_id = ? ORDER BY position, id').pluck().all(deckId)
      .forEach((cid, i) => set.run(i, cid));
  }

  /** Append cards to a deck: [{question, short_answer, explanation?, to_check?, facts?}] (to_check: why the card needs fact-checking; facts: codes of verbatim facts). */
  addCards(deckId, cards) {
    return this.tx(() => {
      this._deck(deckId);
      if (!Array.isArray(cards) || !cards.length) throw new FcError('INVALID_CARD', 'give at least one card');
      cards = cards.map(trimCard);
      cards.forEach((c, i) => checkCard(c, { what: `card ${i + 1}` }));
      this._assertDeckRoom(deckId, cards.length);
      const ins = this.db.prepare(
        'INSERT INTO cards(deck_id, position, question, short_answer, explanation) VALUES (?, ?, ?, ?, ?)');
      let pos = this._nextCardPosition(deckId);
      const ids = cards.map((c) => Number(ins.run(deckId, pos++, c.question, c.short_answer, c.explanation ?? '').lastInsertRowid));
      ids.forEach((id, i) => this.setQuestionText(id, cards[i].question_text));
      ids.forEach((id, i) => {
        const reason = String(cards[i].to_check ?? '').trim();
        if (reason) this._setToCheck([id], reason);
        if (cards[i].facts?.length) this._attachFacts(id, cards[i].facts);
      });
      return { deck_id: deckId, added: ids, card_count: this.cardCount(deckId) };
    });
  }

  updateCard(id, fields, { reason } = {}) {
    return this._withReason(reason, () => {
      this._card(id);
      fields = trimCard(fields);
      checkCard(fields, { partial: true, what: `card ${id}` });
      const set = Object.keys(CARD_FIELDS).filter((f) => fields[f] !== undefined && f !== 'question_text');
      if (set.length) { // one UPDATE: the version is raised once
        this.db.prepare(`UPDATE cards SET ${set.map((f) => `${f} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`)
          .run(...set.map((f) => fields[f]), id);
      }
      if (fields.question !== undefined || fields.question_text !== undefined) this.setQuestionText(id, fields.question_text);
      const { deck_id: deckId, ...card } = this.db.prepare(
        'SELECT id, deck_id, position, question, question_text, short_answer, explanation, version FROM cards WHERE id = ?').get(id);
      return { deck_id: deckId, card: { ...card } };
    });
  }

  deleteCards(ids, { reason } = {}) {
    return this._withReason(reason, () => {
      const cards = ids.map((i) => this._card(i));
      const decks = new Set(cards.map((c) => c.deck_id));
      const del = this.db.prepare('DELETE FROM cards WHERE id = ?');
      for (const c of cards) del.run(c.id);
      for (const d of decks) this._renumber(d);
      const orphaned = this.orphanedImages(ids);
      return { deleted: ids, ...(orphaned.length ? { orphaned_images: orphaned } : {}) };
    });
  }

  /** Move cards (from any decks) to the end of deck `toId`, in the order given. */
  moveCards(ids, toId, { dryRun = false } = {}) {
    return this._txMaybeDry(() => {
      this._deck(toId);
      if (new Set(ids).size !== ids.length) throw new FcError('INVALID_INPUT', 'a card is listed twice');
      const cards = ids.map((i) => this._card(i));
      const incoming = cards.filter((c) => c.deck_id !== toId).length;
      this._assertDeckRoom(toId, incoming);
      const set = this.db.prepare("UPDATE cards SET deck_id = ?, position = ?, updated_at = datetime('now') WHERE id = ?");
      let pos = this._nextCardPosition(toId);
      for (const c of cards) set.run(toId, pos++, c.id);
      const from = [...new Set(cards.map((c) => c.deck_id))];
      for (const d of new Set([...from, toId])) this._renumber(d);
      const counts = Object.fromEntries([...new Set([...from, toId])].map((d) => [d, this.cardCount(d)]));
      return { moved: ids, to: toId, card_counts: counts };
    }, dryRun);
  }

  /** Reorder the cards of a deck: ids must list every card of the deck once. */
  orderCards(deckId, ids) {
    return this.tx(() => {
      this._deck(deckId);
      const current = this.db.prepare('SELECT id FROM cards WHERE deck_id = ?').pluck().all(deckId);
      const given = new Set(ids);
      if (given.size !== ids.length || given.size !== current.length || current.some((c) => !given.has(c))) {
        throw new FcError('INVALID_INPUT', `ids must list every card of deck ${deckId} exactly once: ${current.join(', ')}`);
      }
      const set = this.db.prepare('UPDATE cards SET position = ? WHERE id = ?');
      ids.forEach((c, i) => set.run(i, c));
      return { deck_id: deckId, order: ids };
    });
  }

  // ---------- snapshots ----------

  /** Write a consistent copy of the database to <snapshotDir>/<label>.db (SQLite backup API). */
  async snapshot(label) {
    if (!this.snapshotDir) throw new FcError('SNAPSHOT_NO_DIR', 'no snapshot folder (in-memory database?)');
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(label)) {
      throw new FcError('INVALID_LABEL', 'label: letters, digits, ".", "_" and "-" only (max 80)');
    }
    fs.mkdirSync(this.snapshotDir, { recursive: true });
    const file = path.join(this.snapshotDir, `${label}.db`);
    if (fs.existsSync(file)) throw new FcError('SNAPSHOT_EXISTS', `${file} already exists: choose another label`);
    await this.db.backup(file);
    const count = (t) => this.db.prepare(`SELECT count(*) FROM ${t}`).pluck().get();
    return { file, nodes: count('nodes'), cards: count('cards'), links: count('links'), created_at: new Date().toISOString() };
  }

  listSnapshots() {
    if (!this.snapshotDir || !fs.existsSync(this.snapshotDir)) return [];
    return fs.readdirSync(this.snapshotDir).filter((f) => f.endsWith('.db')).sort().map((f) => {
      const st = fs.statSync(path.join(this.snapshotDir, f));
      return { label: f.replace(/\.db$/, ''), file: path.join(this.snapshotDir, f), size: st.size, modified_at: st.mtime.toISOString() };
    });
  }

  // ---------- invariants ----------

  _assertLinksValid() {
    const bad = this.invalidLinks();
    if (bad.length) {
      const b = bad[0];
      throw new FcError('INVALID_LINK',
        `operation would make node ${b.to_id} an ancestor of node ${b.from_id}, which links to it ` +
        '(links must target non-ancestor nodes): remove the link first');
    }
  }

  invalidLinks() {
    return this.db.prepare(`
      WITH RECURSIVE anc(node, ancestor) AS (
        SELECT id, parent_id FROM nodes WHERE parent_id IS NOT NULL
        UNION
        SELECT anc.node, n.parent_id FROM anc JOIN nodes n ON n.id = anc.ancestor WHERE n.parent_id IS NOT NULL
      )
      SELECT l.from_id, l.to_id FROM links l JOIN anc ON anc.node = l.from_id AND anc.ancestor = l.to_id`).all();
  }

  /**
   * Full check, for `fc check`. problems: broken rules (must be empty). warnings: decks to
   * rebalance (fewer than MIN_CARDS_WARN or more than TARGET_CARDS cards) and empty categories.
   */
  check() {
    const problems = [];
    const warnings = [];
    const all = (sql) => this.db.prepare(sql).all();
    const roots = this.db.prepare('SELECT id, kind FROM nodes WHERE parent_id IS NULL').all();
    const total = this.db.prepare('SELECT count(*) FROM nodes').pluck().get();
    if (total && roots.length !== 1) problems.push(`expected exactly one root, found ${roots.length}`);
    for (const r of roots) if (r.kind !== 'category') problems.push(`the root ${r.id} is not a category`);
    for (const r of all(`SELECT parent_id, count(*) n FROM nodes WHERE parent_id IS NOT NULL GROUP BY parent_id HAVING n > ${MAX_CHILDREN}`)) {
      problems.push(`node ${r.parent_id} has ${r.n} children (max ${MAX_CHILDREN})`);
    }
    for (const r of all("SELECT DISTINCT p.id FROM nodes c JOIN nodes p ON p.id = c.parent_id WHERE p.kind = 'deck'")) {
      problems.push(`deck ${r.id} has child nodes`);
    }
    for (const r of all(`
      SELECT n.id, n.kind, count(t.tag) c FROM nodes n LEFT JOIN node_tags t ON t.node_id = n.id GROUP BY n.id
      HAVING (n.kind = 'deck' AND (c < ${MIN_TAGS} OR c > ${MAX_TAGS})) OR (n.kind = 'category' AND c > 0)`)) {
      problems.push(r.kind === 'deck' ? `deck ${r.id} has ${r.c} tags (must be ${MIN_TAGS}-${MAX_TAGS})`
        : `category ${r.id} has ${r.c} tags (categories have none)`);
    }
    for (const r of all(`SELECT id FROM nodes WHERE length(description) > ${MAX_DESCRIPTION}`)) {
      problems.push(`node ${r.id}: description over ${MAX_DESCRIPTION} characters`);
    }
    for (const r of all("SELECT DISTINCT c.deck_id FROM cards c JOIN nodes n ON n.id = c.deck_id WHERE n.kind <> 'deck'")) {
      problems.push(`category ${r.deck_id} holds cards`);
    }
    for (const r of all(`SELECT id, length(question) q, length(short_answer) a, length(explanation) e FROM cards
      WHERE length(question) > ${MAX_QUESTION} OR length(short_answer) > ${MAX_ANSWER} OR length(explanation) > ${MAX_EXPLANATION}`)) {
      problems.push(`card ${r.id}: a field is over its limit (question ${r.q}/${MAX_QUESTION}, ` +
        `short answer ${r.a}/${MAX_ANSWER}, explanation ${r.e}/${MAX_EXPLANATION})`);
    }
    for (const r of all('SELECT id, question, question_text FROM cards WHERE question_text_custom = 0')) {
      if (r.question_text !== (searchText(r.question) || r.question)) {
        problems.push(`card ${r.id}: its automatic question_text does not match its question: update_card with question_text "" makes it again`);
      }
    }
    for (const r of all(`
      SELECT n.id, n.title, count(c.id) k FROM nodes n LEFT JOIN cards c ON c.deck_id = n.id
      WHERE n.kind = 'deck' GROUP BY n.id`)) {
      if (r.k > MAX_CARDS) problems.push(`deck ${r.id} has ${r.k} cards (max ${MAX_CARDS})`);
      else if (r.k < MIN_CARDS_WARN || r.k > TARGET_CARDS) {
        warnings.push(`deck ${r.id} ("${r.title}") has ${r.k} cards: rebalance it towards ${TARGET_CARDS}`);
      }
    }
    for (const r of all("SELECT n.id, n.title FROM nodes n WHERE n.kind = 'category' AND NOT EXISTS (SELECT 1 FROM nodes c WHERE c.parent_id = n.id)")) {
      warnings.push(`category ${r.id} ("${r.title}") is empty`);
    }
    for (const r of this.invalidLangs()) {
      problems.push(`node ${r.id} is in "${r.lang}" under node ${r.parent_id}, which is in "${r.parent_lang}"`);
    }
    if (roots.length === 1) {
      const reachable = 1 + this.descendantIds(roots[0].id).length;
      if (reachable !== total) problems.push(`${total - reachable} node(s) not reachable from the root (cycle?)`);
    }
    for (const l of this.invalidLinks()) problems.push(`link ${l.from_id} -> ${l.to_id} targets an ancestor`);
    const img = this.imageCheck();
    problems.push(...img.problems);
    warnings.push(...img.warnings);
    const src = this.sourceCheck();
    problems.push(...src.problems);
    warnings.push(...src.warnings);
    return { problems, warnings };
  }

  invalidLangs() {
    return this.db.prepare(`
      SELECT c.id, c.lang, p.id AS parent_id, p.lang AS parent_lang FROM nodes c JOIN nodes p ON p.id = c.parent_id
      WHERE p.lang <> ? AND c.lang <> p.lang`).all(DEFAULT_LANG);
  }
}
