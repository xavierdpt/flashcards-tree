---
name: flashcards-tree-setup
description: Install the Flashcards Tree project (tree of flashcard decks in SQLite, with MCP tools, a CLI, a read-only web viewer and a GitHub Pages export) from GitHub. Clones the repository, builds its Docker image, checks the database, runs the tests and builds the viewer. Use when the user asks to install, set up, clone or get started with the flashcards tree / flashcards-tree.
---

# Flashcards Tree: install and initial setup

Repository: `https://github.com/xavierdpt/flashcards-tree`

Follow the steps in order. Stop and report on the first failure, with the command's output; do not
work around a failure by editing project files.

## 1. Check the prerequisites

```sh
git --version
docker version   # client and server: the daemon must be running and usable without sudo
```

If Docker is missing or refuses the user, stop and tell them: the project runs in Docker. Node.js
is not needed on the host.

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

## 3. Build the Docker image

```sh
bin/node --version
```

The first command builds the image `flashcards-tree`, with every package in it: a few minutes and
about 2 GB. Later commands reuse it. If the build fails, report the error.

## 4. Verify

```sh
bin/fc check       # must return "problems": [] (warnings are fine)
bin/run npm test   # quick: rules, editing sessions, site export and publishing, on temporary data
```

The database `data/flashcards.db` is versioned in the repository: a fresh clone has the flashcards
published so far. If the file is not there yet, `bin/fc check` creates an empty one; the first
category Claude creates becomes the root. Never delete the database to start over.

## 5. Readable diffs of the database (optional, recommended)

```sh
git config diff.fcdump.textconv bin/fc-dump
```

This makes `git diff` show the cards that changed instead of "binary files differ". It only
changes the local git config of the clone.

## 6. Build the viewer

```sh
bin/run npm run build
```

Don't start the server unless the user asks. To start it, run `bin/serve` in the background:
the read-only viewer is then on `http://127.0.0.1:3001` (`PORT` changes it).

## 7. Report and hand over

Tell the user, briefly:

- where the project was cloned;
- the result of `bin/fc check` (and the tests);
- how to open the viewer: `bin/serve`, then `http://127.0.0.1:3001` (or `bin/dev` for hot
  reload on `:5173`), with its Refresh button to see changes made from Claude;
- **to use the tree, start Claude Code inside the cloned folder** (`cd <folder> && claude`) and
  approve the `flashcards-tree` MCP server when asked: it is declared in the project's `.mcp.json`,
  so it is only available in sessions started there. `CLAUDE.md` in that folder then gives Claude
  the rules and workflows of the tree, and `writing_style.md` how to write cards;
- things to ask there: "Show me the tree.", "Add a deck of flashcards on ...", "Rebalance the decks
  under ...", "Publish the flashcards.";
- publishing needs GitHub Pages set once in the repository settings: **Pages → Source: Deploy from
  a branch → `gh-pages`, `/ (root)`**;
- without the MCP server, `bin/fc help` gives the same operations on the command line;
- `data/flashcards.db` is committed on main: commit it after changes, then publish.
