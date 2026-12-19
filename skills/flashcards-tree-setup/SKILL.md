---
name: flashcards-tree-setup
description: Install the Flashcards Tree project (tree of flashcard decks in SQLite, with MCP tools, a CLI, a read-only web viewer and a GitHub Pages export) from GitHub. Clones the repository, installs dependencies, checks the database, runs the tests and builds the viewer. Use when the user asks to install, set up, clone or get started with the flashcards tree / flashcards-tree.
---

# Flashcards Tree: install and initial setup

Repository: `https://github.com/xavierdpt/flashcards-tree`

Follow the steps in order. Stop and report on the first failure, with the command's output; do not
work around a failure by editing project files.

## 1. Check the prerequisites

```sh
git --version
node --version   # must be >= 18.18
npm --version
```

If Node.js is missing or older than 18.18, stop and tell the user: the project needs Node 18.18 or
later (it pins `better-sqlite3@11` and `vite@5` to stay compatible with Node 18).

## 2. Clone

- Target folder: the one the user named, otherwise `./flashcards-tree` under the current directory.
- If the folder already exists:
  - it is a clone of this repository (`git -C <folder> remote get-url origin` points to
    `flashcards-tree`) → don't clone again, reuse it and continue at step 3;
  - otherwise → stop and ask the user for another folder. Never delete or overwrite it.

```sh
git clone https://github.com/xavierdpt/flashcards-tree <folder>
cd <folder>
```

Run every following command from `<folder>`.

## 3. Install the dependencies

```sh
npm install
```

`better-sqlite3` is a native module: it downloads a prebuilt binary, or compiles one (needs
Python 3, `make` and a C++ compiler). If the install fails on it, report the error and the missing
build tools to the user.

## 4. Verify

```sh
npm run check     # must return "problems": [] (warnings are fine)
npm test          # quick: rules, editing sessions, site export and publishing, on temporary data
```

The database `data/flashcards.db` is versioned in the repository: a fresh clone has the flashcards
published so far. If the file is not there yet, `npm run check` creates an empty one; the first
category Claude creates becomes the root. Never delete the database to start over.

## 5. Readable diffs of the database (optional, recommended)

```sh
git config diff.fcdump.textconv "node bin/fc-dump.js"
```

This makes `git diff` show the cards that changed instead of "binary files differ". It only
changes the local git config of the clone.

## 6. Build the viewer

```sh
npm run build
```

Don't start the server unless the user asks. To start it, run `npm start` in the background:
the read-only viewer is then on `http://127.0.0.1:3001` (`HOST` and `PORT` change it).

## 7. Report and hand over

Tell the user, briefly:

- where the project was cloned;
- the result of `npm run check` (and `npm test`);
- how to open the viewer: `npm start`, then `http://127.0.0.1:3001` (or `npm run dev` for hot
  reload on `:5173`), with its Refresh button to see changes made from Claude;
- **to use the tree, start Claude Code inside the cloned folder** (`cd <folder> && claude`) and
  approve the `flashcards-tree` MCP server when asked: it is declared in the project's `.mcp.json`,
  so it is only available in sessions started there. `CLAUDE.md` in that folder then gives Claude
  the rules and workflows of the tree, and `writing_style.md` how to write cards;
- things to ask there: "Show me the tree.", "Add a deck of flashcards on ...", "Rebalance the decks
  under ...", "Publish the flashcards.";
- publishing needs GitHub Pages set once in the repository settings: **Pages → Source: Deploy from
  a branch → `gh-pages`, `/ (root)`**;
- without the MCP server, `node bin/fc.js help` gives the same operations on the command line;
- `data/flashcards.db` is committed on main: commit it after changes, then publish.
