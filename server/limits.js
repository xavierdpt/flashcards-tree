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
export const MAX_ANSWER = 300;
export const MAX_EXPLANATION = 2000;
export const DEFAULT_LANG = 'en';
