# Flashcards Tree

A tree of flashcard decks, stored in SQLite. **Leaves are decks** of about 10 flashcards on one
theme (question, short answer, explanation, with Markdown and maths); the other nodes are
categories that organise the decks. You add and reorganise content by talking to Claude, which
works on the tree through MCP tools. A local web viewer shows the result, and the tree is
published as a static site on GitHub Pages.

**Knowledge is fractal.** The tree starts broad at the root, and any topic can be broken down into
narrower subtopics, each with its own questions and answers, as far as you want to go. Depth is not
fixed: a deck on "Integration" can later become a category holding a deck of overview cards plus
decks on integration by parts, substitution, improper integrals, and so on, and each of those can be
broken down again. Limits on deck size (about 10 cards) and on category width (5 children) are
there to push growth downward: when a topic outgrows its deck, it gets its own level.

The tree also grows upward: when new content is broader than an existing subtree, and the subtree
is one case of it, the subtree gets a new parent that holds it next to the other cases. A topic that fits in two places gets one
natural path in the tree and links to the related nodes elsewhere.

You decide what content goes in. Claude decides how the tree is restructured to hold it (deepening
a deck, adding a parent, splitting a full category, rebalancing decks) with the MCP tools, takes a
snapshot first, and reports every node it created or moved.

Adapted from [knowledge-tree-base](https://github.com/xavierdpt/knowledge-tree-base).

## First steps

Requires Docker and git, on Linux. Node.js is not needed on the host.

```sh
bin/run npm run build   # the first command builds the Docker image: a few minutes
bin/serve               # the viewer on http://127.0.0.1:3001
```

Build the image before starting Claude Code, whose MCP server would otherwise wait for it.

Then start Claude Code in this folder and approve the `flashcards-tree` MCP server when asked.
Ask Claude things like:

- "Show me the tree."
- "Add a deck of flashcards on integration by parts."
- "Create a French category for French grammar, with a deck on the passé simple."
- "Rebalance the decks under Calculus."
- "Go deeper into integration by parts: break the deck down into subtopics."
- "Publish the flashcards."

`CLAUDE.md` holds the rules of the tree and the workflows Claude follows; `writing_style.md` says
how cards are written. The tree starts empty: the first category Claude creates becomes the root.

## Commands

```sh
bin/dev                     # viewer with hot reload on http://127.0.0.1:5173
bin/run npm run build       # build the viewer
bin/serve                   # API + built viewer on http://127.0.0.1:3001 (PORT to change)
bin/run npm test            # tests (in-memory or temporary databases and git repositories)
bin/fc check                # verify the rules on data/flashcards.db
bin/facts check <source> <list.md>   # are all the facts of a chapter in the tree, word for word, on a card?
bin/fc export_site --dir work/site   # generate the static site into a new folder
bin/publish                 # publish the site to the gh-pages branch (see below)
bin/browser start           # the browser for reading sources (references.md); bin/browser stop
bin/fc help                 # the command-line tool: the same operations as the MCP tools
```

## Docker

Everything runs on the latest Node.js in one image, `flashcards-tree` (`docker/Dockerfile`), with
the npm packages, LilyPond, Python and Chromium installed. `bin/run <command>` runs a command in
it, and `bin/node`, `bin/fc`, `bin/serve`, `bin/dev` and the MCP server go through it.

- **No `node_modules` on the host.** The packages are in the image, in `/node_modules`; the project
  is mounted at its own path, and Node finds them by looking in the parent folders up to `/`.
  Nothing is downloaded when a container starts.
- **Rebuilt when needed.** `bin/run` compares a hash of the Dockerfile and the package files with
  the image's label, and rebuilds the image when they differ. To change a package without npm on
  the host: `bin/run npm install --package-lock-only <pkg>`; the next command rebuilds the image.
- **Limited access.** The container sees only the project folder, and has neither Docker nor the
  git credentials. The two tasks that need them are scripts that run on the host: `bin/publish`
  (git push) and `bin/browser` (starts the reading browser, in a container of its own).

## Stack and layout

| part | tech | where |
|---|---|---|
| frontend (read-only viewer) | React 18, built with Vite 5, MathJax 4 (CDN) | `client/` (`index.html`, `src/App.jsx`, `src/styles.css`, `src/api.js`) |
| rendering shared by viewer and site | `marked`, with maths protected and marked for MathJax | `shared/render.js`, `shared/mathjax-config.js`, `shared/labels.js` |
| backend | Node.js 26 + Express 5 | `server/index.js` (HTTP), `server/ops.js` (operations) |
| database | SQLite via `better-sqlite3` 13 (FTS5 for full-text) | `server/db.js` (schema + rules), file `data/flashcards.db` |
| collected full texts | tracking in the database, texts on disk (git-ignored) | `server/fulltexts.js`, folder `work/fulltexts/` |
| editing sessions | files on disk | `server/edit-session.js`, `server/deck-file.js`, folder `data/edit/` |
| static site | generated HTML + JSON data + CSS + small scripts (deck pages, search, references, game) | `server/export.js`, `server/site/` (`style.css`, `card-view.js`, `deck.js`, `search.js`, `references.js`, `game-logic.js`, `game.js`) |
| publishing | git (temporary repository, force-push), on the host | `bin/publish` |
| runtime | Docker | `docker/Dockerfile`, `bin/run` |
| MCP server | `@modelcontextprotocol/sdk`, stdio | `mcp/server.js`, registered in `.mcp.json` as `flashcards-tree` |
| CLI | same operations as the MCP tools | `bin/fc` (`bin/fc.js`); `bin/fc-dump` for diffs |
| tests | `node --test` | `test/` |
| card images | SVG files, at most one per card for its question, its answer and its explanation, built by generators (Node: MathJax, D3; Python; shell; LilyPond for music) | `svg/<card id>[-q\|-a].svg`, `svg-tools/`, `shared/svg-image.js`; see `svg_images.md` |
| 3D scenes | three.js, bundled with esbuild and loaded only when a scene is shown | `scenes/<card id>.js`, `shared/scene.js`, `shared/scene-view.js`; see `three_scenes.md` |

Environment variables: `FC_DB` (database file), `FC_EDIT_DIR` (editing-session folder),
`FC_SNAPSHOT_DIR` (snapshot folder), `FC_SVG_DIR` and `FC_SVG_TOOLS_DIR` (card images and their
generators), `FC_SCENE_DIR` (3D scenes), `FC_FULLTEXT_DIR` (collected full texts), `PORT` (web server). Paths must be inside the project.

## The database is versioned

`data/flashcards.db` is committed on the main branch. It runs in rollback-journal mode
(`journal_mode = DELETE`), so the file is complete after every write and can be committed as it
is; `data/*.db-journal`, `data/edit/` and `data/snapshots/` are ignored.

### Readable diffs

`.gitattributes` marks `*.db` as binary with the `fcdump` diff driver. To see diffs of the
database as text (every node and card, in tree order), enable the driver in your local git config:

```sh
git config diff.fcdump.textconv bin/fc-dump
```

`git diff`, `git log -p` and `git show` then show the cards that changed.

## Publishing to GitHub Pages

The site is plain HTML (one page per node, relative links, MathJax from its CDN on the pages that
have maths), in the colours of the viewer. The cards are stored once on the site, in
`data/decks/<id>.json` (their HTML already rendered), and the outline of the tree in
`data/tree.json`. A deck page loads its deck's JSON and shows one card at a time: the question
first, then a click for the short answer and another for the explanation. Previous / Next (or
the left / right arrow keys) move between the cards at any point, and Next on the last card goes
back to the first. The address keeps the current card (`#card-<id>`). The cards need JavaScript,
and the site must be served over HTTP: opened from `file://`, the browser refuses to load the
JSON. To look at an export locally, run `python3 -m http.server` in its folder.

The **Search** button in the header opens `search.html` (`server/site/search.js`, tested in
`test/search.test.js`), a search over the questions of all the cards, with a filter for the cards
that have an image or a 3D scene, one for the fact-checked cards (those with a verdict, hence
references, and not edited since), one for those whose code was run (`software_checks.md`), one for the bookmarked cards, one for the cards the reader
disagrees with, one for those updated since, one for those with a note and one for those flagged; the filters add up. Every other category and deck page links to it for its own subtree
(`?in=<id>`). The address keeps the search, so reloading runs it again. The results are
the cards themselves, with their reveal buttons: each result loads its deck's JSON when it nears the
screen. The search looks in the plain-text version of each question, stored with the card (`cards.question_text`). It is
made from the question (`searchText` in `shared/render.js`: `lambda`, `λ` and `x=-2` find `$\lambda$`
and `$x = -2$`), or written by hand where that gives a poor text. The index of
all the cards, `data/search.json`, is downloaded only by the first search. A progress
bar follows the download, against the size of the index written in `search.html` (GitHub Pages compresses
the file, so its `Content-Length` cannot be used), and takes at least 3 seconds (`MIN_LOAD_MS`) so
that it does not flash by.

The star at the top right of a card **bookmarks** it in the current folder. The arrow beside it chooses
the current folder or makes a new one. A card can be in several folders, and the star, like the "Bookmarked"
filter of the search, only looks at the current one (a search without words gives every card, within
the filters checked).

The thumb down marks a card the reader **disagrees** with, and opens a panel for an optional reason (1000
characters at most, line breaks kept). The filter "Disagreed" lists these cards. Removing a disagreement that has a
reason opens a dialog: Save adds the reason to the note of the card (below the note already there; refused when both
exceed 1000 characters), Clear deletes the reason and leaves the note as it is, OK only asks the reader to
choose, and Escape cancels.

The pencil opens the **note** of the card (1000 characters at most), independent of any disagreement, and the **flag** is a
yes / no the reader can use for anything. The filters "With a note" and "Flagged" list these cards. Both work during a
game too, without replacing the card, and a note being typed is saved when the card goes.

Every card has a **version** (`cards.version`), which starts at 1 and is raised by each change to its text or
its citations (by triggers of the database) and to its images or 3D scene (by `fc_sync_media`, which compares
the files with the table `card_media`). A disagreement keeps the version the reader saw. When the card has
a later one, My cards, the panel of the card and the search filter "Updated since I disagreed" say so; the reader
then removes the disagreement or, with "I still disagree", keeps it for the new version.

The **My cards** button in the header opens `my-cards.html` (`server/site/my-cards.js`): the bookmark folders
(create, rename, delete, move cards from one to another by drag and drop or with a list), the cards
disagreed with (those updated since come first, and can be shown alone), those with a note and those flagged. They are
exported to a JSON file: with "Disagreements only", checked at first and made to be sent, `[{id, title, reason, version, current_version}]`, without notes nor
flags; otherwise the three lists, `[{id, title, disagreed, reason, version, current_version, note, flagged}]`, where the
title is the text of the question.

My cards also **moves everything to another device** (`server/site/sync.js`, tested in `test/sync.test.js`): bookmarks,
disagreements, notes, flags and game go in one file, shared (Web Share API) or downloaded, then imported on
the other device. An import replaces everything, after a warning; nothing is merged. The file is a `.zip` by default, or the same zip
named `.zip.txt`, or a `.txt` (its JSON), because some browsers, Chrome among them, refuse to share a zip; the choice is
remembered. The page tells when the last export was made, from which kind of device, and whether anything changed
since, with a note that this may be inaccurate (a download is recorded when it starts). This history travels with the
data (key `sync`).

The **user guide** (`guide.html`, linked at the bottom of every page) has one page per Markdown file of `docs/`, listed in
`GUIDE_SECTIONS` (`server/guide.js`, which also gives the format). The pages give no
number of the site: those are on `stats.html`. A link to a page or a section that does not exist stops the export. The labels of the cards link to its sections. The pages under
"Health and personal care" say that they are not medical advice (`MEDICAL_ROOT`).

`log.html` (`server/check-log.js`, `server/site/check-log.js`) shows the last 1,000 entries of the log of the fact-checking, with what
changed in the text (compared by words with [jsdiff](https://github.com/kpdecker/jsdiff) at the export), shown one above the other, side by side or
in the text, as the reader chooses. The entries are written by the `log_*` triggers of `server/db.js` in the table `check_log`, which is kept under 50 MB
(`MAX_LOG_SIZE`); the reason of a change reaches them through `fc_reason`, filled for the time of a transaction (`_withReason`).

`stats.html` (`server/stats.js`), linked at the bottom of the main page, gives the number of everything (nodes, cards, words,
images, citations, sources...) and the size of things. It is computed at each export.

`storage.html` (`server/site/storage.js`), linked from My cards and from the messages of a full storage, shows the room used:
by kind of data, by the other sites of the same address (their total only), and an estimate of what is left (browsers
do not tell their limit). Each kind can be removed, after a warning that offers to export first, and so can each of the 20 longest
notes and reasons.

All this stays in the browser, in `localStorage`, through `server/site/store.js` (tested in
`test/store.test.js`): keys `folders`, `reasons` (the reason, or `[version, reason]` after version 1), `notes`, `flags`, `game`, ..., all with the prefix `flashcards-tree:`, kept small, with ids that follow a card moved
to another deck. The keys used before there was this prefix (`fc-...`) are moved to the new ones when a page opens. The room a text
may need is reserved before it can be typed (key `reserve`), and a full or disabled storage is reported beside
the control used. The storage is shared by all the sites of the same `<user>.github.io`: an export takes only
the keys with the prefix, and an import clears only those. `KEY_REGISTRY`, in `store.js`, lists every key with its former names and the
shape of its value: a key that is not in it can't be written, an old key without the expected shape is not moved, and a file
with a value of another shape is refused. An import stores only the keys of the registry, after moving the former names in the file.

The **Game** button in the header opens `game.html`, a game for several players run by a game
master (`server/site/game.js`, rules in `server/site/game-logic.js`, tested in
`test/game.test.js`). At setup, the game master enters the players, the number of rounds and the
parts of the tree to draw decks from (a tree of tri-state checkboxes). On each turn, a deck is
drawn at random. The player plays it for 10 points, or picks another deck for 5 points, in a
picker limited to the game's decks and never a deck they already picked. The player then gets a
card that has not been asked in this game, and the game master marks the answer correct (10 or
5) or wrong (0). The game master can remove a deck from the game, and the player then gets
another draw at no cost. Cards the reader disagrees with are left out by default, and the number of rounds is cut
down to what the remaining questions allow. Disagreeing with a card during the game replaces it by another
one of the same deck (or draws another deck after its last card), unless every question left is needed to finish the
round: the card then stays in play. The game ends after the last round, or at the last complete round once
the questions run out. It is saved in the browser (`localStorage`), so reloading resumes it.

Publishing, with `bin/publish` (`--dry-run` to stop before the push):

1. refuses unless `data/flashcards.db`, `svg/` and `scenes/` are committed with no pending change;
2. exports the site into a new temporary folder;
3. commits it there as a single orphan commit;
4. force-pushes it to the `gh-pages` branch of `origin` (one commit, no history);
5. deletes the temporary folder.

Once, in the repository settings on GitHub: **Pages → Build and deployment → Source: Deploy from a
branch → `gh-pages`, `/ (root)`**. The site is then at `https://<user>.github.io/flashcards-tree/`.

## Web UI and HTTP API

- The UI is a **read-only viewer**: tree (decks show their card count, in orange outside 5–10),
  tag and text search (card hits jump to the card), the result of `check`, node descriptions,
  and every card with meters of its fields against their limits, rendered with MathJax as on the
  site. The address names what is shown, so it can be shared or bookmarked: `#card-<id>` (the same as
  on the site) or `#node-<id>`; "card <id>" above each question is the link to that card. A Refresh button picks up changes made from Claude sessions. Do not add editing features
  to the UI.
- UI colours are neutral, as CSS variables named by role in `client/src/styles.css` (the same
  palette in `server/site/style.css`): `--primary` `#1e88e5`, `--text` `#162142`, greys `#585a5e`,
  `#a8acb2`, background `#ebf0f7`, `--warning` `#ff6600`, `--danger` `#c94d48`. System font.
- HTTP: `GET /api/cards/<id>` gives the deck of a card (`{id, deck_id}`); `POST /api/ops/<operation>` with the operation input as the JSON body →
  `{result}` or `{error: {code, message}}` (404 for `NOT_FOUND`, 400 for rule violations).
  Only read operations are served: write operations (`write: true` in `server/ops.js`) and local
  operations (`local: true`) get 403 `READ_ONLY`. `GET /api/ops` lists the read operations.

## Changing the code

- New operation: add it to `ops` in `server/ops.js` (zod input + `run`, and `write: true` if it
  changes the database, `local: true` if it touches files); it then appears as an MCP tool and an
  `fc` command, and, if it is a read operation, an HTTP endpoint. Document it in the MCP tool table
  of `CLAUDE.md`. A new read tool can be added to the allow list in `.claude/settings.json`.
- Limits live in `server/limits.js`, shared by the server and the UI. The SQL triggers that embed
  them are re-created each time the database is opened, so a changed limit applies to an existing
  database; `check` reports content that breaks a lowered limit. Restart the web server and the MCP
  server afterwards.
- New rule: enforce it in `server/db.js` (in code, and in a trigger when possible), add a test in
  `test/tree.test.js`, extend `check()`, and document it in the rules table of `CLAUDE.md`.
- Card file format of editing sessions: `server/deck-file.js`, tested in `test/edit-session.test.js`.
- Site: `server/export.js` and `server/site/` (pages, data files, card view, deck pages, game);
  interface words per language in `shared/labels.js`. The game's rules are in
  `server/site/game-logic.js` (no DOM), tested in `test/game.test.js`.
