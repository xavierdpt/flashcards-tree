# implementation-plan.md: Flashcards Tree (adapted from knowledge-tree-base)

Each item has a code (F = finding, P = plan step, Q = question, D = deviation from the plan) and a status: `todo`, `doing`, `done`, `open` or `answered`.

## Findings
- F1 `done`: `xavierdpt/flashcards-tree` on GitHub is empty, and the local folder `flascards-tree` (note the missing "h") is empty and not a git repo.
- F2 `done`: knowledge-tree-base uses Node 18, Express, SQLite (better-sqlite3 11, FTS5), MCP over stdio, the `kt` CLI and a read-only React viewer, all sharing one op registry (`server/ops.js`). Rules live in `server/db.js`, plus a Markdown seed, a setup skill, and `data/*.db` is gitignored.
- F3 `done`: mathspages uses Zensical (mkdocs.yml format) with `pymdownx.arithmatex` and MathJax 4, deployed by a GitHub Actions Pages workflow.

## Plan
- P1 `done`: Clone the empty repo into the current folder; the user renames the folder later (Q9). Copy knowledge-tree-base into it, without the seed (Q12), and rename `kt` → `fc` (MCP server `flashcards-tree`, tools `fc_*`, env `FC_DB`, DB `data/flashcards.db`).
- P2 `done`: Schema: `nodes.kind` is `category` or `deck`. A deck is a leaf with 1–10 tags and no child nodes. A category has no tags and no cards, only a title and an optional short description. Keep the KT limits (5 children per node, links between nodes). Add a new table `cards(id, deck_id, position, question, short_answer, explanation)`, with Markdown and MathJax in all three fields (Q2, Q3, Q6).
- P3 `done`: Deck size (Q10): a hard limit of 15 cards per deck, enforced by a trigger and in code (`DECK_FULL`). The target is 10, and `check()` warns about decks with fewer than 5 or more than 10 cards so they can be rebalanced.
- P4 `done`: Card field limits (Q11), counting the TeX characters: question 300, short answer 300, explanation 2000. They are enforced by CHECK constraints and in code (`QUESTION_TOO_LARGE`, `ANSWER_TOO_LARGE`, `EXPLANATION_TOO_LARGE`) and live in `server/limits.js`.
- P5 `done`: Language (Q14): `nodes.lang` defaults to `en`. A node whose language L is not English requires every descendant to be in L, which is the same as saying a node's language equals its parent's unless the parent is English. Create, update, move, split and retire all enforce it (`INVALID_LANG`), and `check()` verifies it. New nodes inherit their parent's language when the parent is not English. Pages get `<html lang>`.
- P6 `done`: Ops: keep tree, search, link, split, retire and snapshot, with tag ops applying to decks only. Add `create_deck`, `add_card`, `update_card`, `move_cards` (between decks, for rebalancing), `delete_card` and `get_deck`. Extend FTS to cover the card fields.
- P7 `done`: Editing session: one file per deck (`<id>.md`; each card is `## Card n` with `### Question`, `### Short answer` and `### Explanation`), validated against the limits and written in a single transaction.
- P8 `done`: The DB is committed on main: un-ignore `data/flashcards.db`, keep snapshots and edit/ ignored, and add an `fc checkpoint` step (WAL → main file) before each commit. Optionally add an `fc dump` text export so git diffs stay readable.
- P9 `done`: Export (`fc export <dir>`, Q1): a Node generator using marked + the MathJax CDN, plain browsing (Q7), styled with the knowledge-tree-base palette and system font (Q13). One page per category (breadcrumb, description, children) and one per deck (each card shows its question, short answer and explanation, with the answer and explanation in a reveal block).
- P10 `done`: Publish (`fc publish`, plus an MCP tool): refuse to run if `data/flashcards.db` has uncommitted changes (Q8). Then checkpoint, `mktemp -d`, export, `git init`, a single orphan commit, `git push --force origin HEAD:gh-pages` (Q4), and delete the temp folder in a `finally`. Add `.nojekyll`.
- P11 `done`: Keep the read-only React viewer, which reads the database live and keeps its Refresh button (Q5). Adapt it to show categories, decks, cards and language, with size meters against the field limits. Add MathJax, and share the Markdown and maths rendering with the site generator (`shared/render.js`).
- P12 `done`: CLAUDE.md (Q12), adapted from KT:
  - the rules table (deck size, field limits, language, tags on decks only);
  - the mandatory add-content workflow: generate candidate keywords and tags, reuse existing tags (`fc_list_tags`), find matching decks (`fc_find_nodes_by_tags`, `fc_search_text`), read them, then extend a deck, create a new one, or split a full category first;
  - editing sessions for changing several decks at once;
  - rebalancing decks (moving cards between decks, then splitting or merging decks) with snapshots;
  - reporting every change with its full path.
  README, writing_style.md (how to write a question, a short answer and an explanation) and the MCP tool table are updated too.
- P13 `done`: Skill: `skills/flashcards-tree-setup/SKILL.md` adapted from knowledge-tree-setup, without the seed step.
- P14 `done`: Tests in `test/` cover the deck, card and language invariants, the field limits, export, and publish, including the refusal on uncommitted changes (against a local bare repo).
- P15 `done`: Enable GitHub Pages on the repo: source is the `gh-pages` branch at the root (manual in Settings, or with `gh api`).

## Questions
- Q1 `answered`: Node site generator (P9).
- Q2 `answered`: Up to 10 cards, 10 recommended, ±5 while restructuring (P3).
- Q3 `answered`: Keep the KT limits; only decks have tags; a deck's content is its cards (P2).
- Q4 `answered`: Force-push a single orphan commit each time (P10).
- Q5 `answered`: Keep the React viewer (P11).
- Q6 `answered`: Separate length limits for the question, the short answer and the explanation (P4).
- Q7 `answered`: Plain browsing for now.
- Q8 `answered`: Yes, publish refuses when there are uncommitted DB changes (P10).
- Q9 `answered`: The user renames the folder later.
- Q10 `answered`: Hard limit 15, target 10, warning below 5 or above 10 (P3).
- Q11 `answered`: Question 300, short answer 300, explanation 2000 (P4).
- Q12 `answered`: No seed; CLAUDE.md documents the MCP workflows (P12).
- Q13 `answered`: The knowledge-tree-base style (P9).
- Q14 `answered`: English by default; a non-English node forces its language on its whole subtree (P5).

## Deviations from the plan
- D1 `done` (P8): no `fc checkpoint` step. The database runs in rollback-journal mode (`journal_mode = DELETE`) instead of WAL, so `data/flashcards.db` is complete after every write and can be committed as it is. Snapshots still use the SQLite backup API.
- D2 `done` (P8): the optional text dump is `bin/fc-dump.js`, used as a git `textconv` diff driver (`.gitattributes` + `git config diff.fcdump.textconv "node bin/fc-dump.js"`), so `git diff` shows the cards that changed.
- D3 `done` (P4): limits are enforced in code and in SQL triggers rather than CHECK constraints. The triggers are re-created at every open, so a change in `server/limits.js` applies to an existing database without a migration.
- D4 `done` (P6): no separate `get_deck`: `fc_get_node` returns the cards of a deck. `delete_cards` takes a list of ids.
- D5 `done` (P7): the editing session can also move cards between decks (move a `## Card <id>` section to another dumped deck file), add cards (`## Card new`) and delete them (with `allow_delete: true`), all in one transaction.
- D6 `done` (P3): `fc_check` returns `{problems, warnings}`. Decks outside 5–10 cards and empty categories are warnings; `fc check` exits 1 only on problems.
- D7 `done`: the seed (`seed/`, `seed.md`, `scripts/seed.js`) is not carried over (Q12).
- D8 `done` (P8): opening the database must not write to it. Rule triggers are re-created only when their SQL changed; otherwise every open left the versioned file modified and `fc publish` refused (found on the first real publish, now covered by a test).
