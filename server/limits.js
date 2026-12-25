// Limits of the tree, shared by the server (server/db.js) and the web UI (client/src/api.js).
// No imports here: Vite bundles this file into the UI.
export const MAX_CHILDREN = 5;       // child nodes per category
export const MIN_TAGS = 1;           // tags per deck (categories have none)
export const MAX_TAGS = 10;
export const MAX_DESCRIPTION = 2000; // description of a category or a deck
export const MAX_CARDS = 15;         // hard limit of cards per deck
export const TARGET_CARDS = 10;      // recommended deck size
export const MIN_CARDS_WARN = 5;     // check() warns below MIN_CARDS_WARN or above TARGET_CARDS
export const MAX_QUESTION = 300;     // characters, TeX included
export const MAX_QUESTION_TEXT = 600; // handwritten plain-text version of the question, for search
export const MAX_ANSWER = 300;
export const MAX_EXPLANATION = 2000;
export const DEFAULT_LANG = 'en';
// bibliographic references (references.md)
export const MAX_SOURCE_TITLE = 500;      // title of the document, article or book
export const MAX_SOURCE_FIELD = 300;      // venue (journal or site name), authors
export const MAX_SOURCE_NOTE = 1000;      // free note on a source
export const MAX_JUSTIFICATION = 1000;    // why a source supports, nuances or contradicts a card
export const MAX_LOCATOR = 200;           // page, table, figure, section
export const MAX_ADVICE_TEXT = 300;         // the warning of a kind of advice, in one language
// automatic software checks (software_checks.md)
export const MAX_CHECK_ENVIRONMENT = 200;  // what it was run on: "SBCL 2.5.2, Linux"
export const MAX_CHECK_PROGRAM = 4000;     // the code or the commands run
export const MAX_CHECK_OUTPUT = 2000;      // what they gave
export const MAX_LOG_REASON = 500;        // why a change that is logged was made
export const MAX_LOG_SIZE = 50_000_000;   // bytes of the fact-checking log: past it, the oldest entries go
export const PUBLISHED_LOG = 1000;        // entries of the fact-checking log on the site
export const MAX_QUOTE = 255;             // start and end of a quote, together
export const MAX_CARD_QUOTES = 3;         // quotes on a card, all its sources together
export const QUOTE_ORIGINS = ['abstract', 'full_text'];
export const MAX_FACT_CHECK_SUMMARY = 2000; // how a card was checked (queries on both sides)
// verbatim facts (CLAUDE.md, "Verbatim facts")
export const MAX_FACT_TEXT = 1000;
export const MAX_FACT_ASSESSMENT = 2000;  // what fact-checking found about a fact
export const MAX_FACT_SOURCE = 200;       // the name of the document a fact comes from
export const MAX_FULLTEXT_NOTE = 2000;     // what the analysis of a full text found
