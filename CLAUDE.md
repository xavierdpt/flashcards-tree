# Flashcards Tree

A tree of flashcard decks stored in SQLite (`data/flashcards.db`, committed to git). **Leaves are
decks** of about 10 flashcards on one theme; **categories** (all the other nodes) organise the
decks. Each card has a **question**, a **short answer** and an optional **explanation**, all in
Markdown with maths (`$...$`, `$$...$$`). You (Claude) add and reorganise content through the
`flashcards-tree` MCP tools, or the `fc` command line, following the rules and workflows below.
The web viewer is read-only, and the published site (GitHub Pages) is generated from the database.
How the project is built and run is in `README.md`; you don't need it to work on the tree.
**Everything runs in Docker**: the host has no `node_modules`, so never run `node` or `npm` directly.
Use `bin/node <script>`, `bin/run <command>` (e.g. `bin/run npm test`) and `bin/fc <operation>`. The
container sees only the project folder: files it reads or writes must be in it (`work/`).
Put temporary work content of any kind (checked-out sources, downloaded files, text extracted
from PDFs, ...) in `work/` at the root of the project: it is git-ignored, so nothing in it is
committed.

**Knowledge is fractal.** The tree starts broad at the root, and any topic can be broken down into
narrower subtopics, each with its own cards, with no fixed depth. A deck is the current finest level
of a topic, not a final one: when its theme needs more cards than one deck holds, or a card hides a
topic of its own, the deck is **deepened** into a category with narrower decks beneath it (see
"Deepening a deck"). Each level stays at one level of detail: overview cards above, detailed cards
below. The size limits (about 10 cards per deck, 15 at most; 5 children per category) exist to push growth downward
instead of letting decks and categories grow wide. The tree also grows **upward**: content broader
than an existing subtree, of which the subtree is one case, gets a new parent above it (see "Generalizing a subtree"). The user decides what content goes in; **you decide how the
tree is shaped** to hold it (see "Shaping the tree").

## Rules of the tree

All rules are enforced by the database, so the tools cannot bypass them. **Never write to the
database with raw SQL**: go through the MCP tools or `fc`.

| rule | limit | error code when violated |
|---|---|---|
| Each node has **exactly one parent**; there is a single root, which is a **category** | — | `ROOT_EXISTS`, `INVALID_KIND` |
| A node is a **category** or a **deck**, for good | — | `INVALID_KIND` |
| A **deck is a leaf**: it holds cards and no child nodes | — | `DECK_IS_LEAF` |
| A **category** holds child nodes only: no cards, no tags | — | `NOT_A_DECK`, `INVALID_TAGS` |
| A category has **at most 5 child nodes** | 5 | `PARENT_FULL` |
| A deck has **between 1 and 10 tags** (normalized to lowercase kebab-case, accents removed) | 1–10 | `INVALID_TAGS` |
| A deck has **at most 15 cards**; the **target is 10** | 15 | `DECK_FULL` |
| Card **question at most 300 characters**, **short answer at most 300**, **explanation at most 2000** (TeX included); question and short answer not empty | 300 / 300 / 2000 | `QUESTION_TOO_LARGE`, `ANSWER_TOO_LARGE`, `EXPLANATION_TOO_LARGE`, `INVALID_CARD` |
| A card's handwritten **question text at most 600 characters** (optional, see "Question text") | 600 | `QUESTION_TEXT_TOO_LARGE` |
| A node's **description is at most 2000 characters** | 2000 | `DESCRIPTION_TOO_LARGE` |
| **Language**: English (`en`) by default. A node in another language L makes its **whole subtree** be in L: a node has its parent's language unless the parent is in English | — | `INVALID_LANG` |
| A node can **link to any node that is not one of its ancestors** (nor itself) | — | `INVALID_LINK` |
| A split must **reduce** the number of children of the split category | — | `INVALID_SPLIT` |
| Only empty nodes can be deleted (no children, no cards); the root cannot be moved | — | `HAS_CHILDREN`, `HAS_CARDS`, `INVALID_MOVE` |
| A node is retired only once it has no cards, into a node outside its own subtree with room for its children | 5 | `HAS_CARDS`, `INVALID_RETIRE`, `PARENT_FULL` |

On an empty tree, the first node created (`fc_create_node`, `kind: "category"`, without
`parent_id`) becomes the root.

**Deck size.** Aim for about **10 cards per deck**; **5 to 15 is fine**. A card that belongs to a
deck's theme goes in that deck as long as it has room: don't move cards or split a deck only to get
back to 10. Rebalance when a deck is full (15), has fewer than 5 cards, or covers two themes.
`fc_check` returns a **warning** for every deck below 5 or above 10 cards, and for every empty
category: between 11 and 15 cards, it is only a reminder, and needs no action.

**Language.** New nodes under a non-English node inherit its language. A French topic gets a
French category (`lang: "fr"`) and everything under it is French: titles, descriptions and cards.
`fc_update_node` with `lang` set to a language other than English changes the **whole subtree**;
setting `en` changes the node only. Tags are always lowercase ASCII, whatever the language.

## Stick to what is asked for

Write exactly what the user asks for, nothing more. When asked for cards on a theme, write cards
on that theme: no extra decks, categories or follow-ups that were not requested. If the request
is unclear (scope, level, language), ask instead of filling the gap.

This is about content. The shape of the tree is yours to decide (next section): restructuring the
tree to hold the requested content is part of the work, not an extra.

Work from your own knowledge and from what the user provides. Do not search the web, and do not
write or run programs to check or extend the content, unless the user explicitly asks for it, or
confirms it when you propose it. (Generating card images, fact-checking and testing cards on software are the exceptions: see
`svg_images.md`, `references.md` and `software_checks.md`.) When you are not sure a card is correct, say so to the user
instead of writing it.

**Keep content general, not tool-specific.** Much of the content comes from studying one
project (e.g. XRTailor, sources in `work/`, its map `xrtailor-crafts.md` now on the `archive`
branch), but the tree
teaches the general craft. Write what is common practice across tools, pipelines and papers;
a choice that one tool or pipeline makes (its workflow order, its naming conventions, its
parameter ranges, its region-selection modes) is presented as one example among others ("for
instance", "in XRTailor"), never as how things are done. When tools differ, the general deck
states the common ground and the differences go deeper in the tree, in decks on the particular
tools or approaches.

## Shaping the tree

The user asks for content; you decide where it goes and how the tree changes to hold it, with the
MCP tools, without asking first. Take a snapshot (`fc_snapshot`) before any restructuring beyond
adding nodes, and report every node you created, moved, split or retired (see "Reporting what you
changed"). The moves:

| situation | move | section |
|---|---|---|
| content more detailed than a deck (a subtopic of its theme) | deepen the deck into a category | "Deepening a deck" |
| content broader than a node, which the node is one case of | add a parent above it | "Generalizing a subtree" |
| a category with 5 children needs another | group its children | "Splitting a full category" |
| a full deck (15 cards), a deck that covers sibling themes, or two small decks on close themes | move cards, split or merge decks | "Rebalancing decks" |
| a category that no longer earns its level | hoist its children into its parent | "Splitting a full category" (last line) |

**A topic that fits in two places** gets one natural path in the tree, under the parent a reader
would look in first, and **links** (with a `note`) from and to the related nodes on the other
paths. Never duplicate cards to put a topic in two places.

Restructure when the content calls for it, not ahead of it: no empty categories waiting for future
content, no level with a single child unless more is coming in the same piece of work.

## Writing cards

How cards, descriptions, titles and tags are written is defined in `writing_style.md`. Follow it
for every card and node you create or edit.

**Question text.** Every card stores a plain-text version of its question (`question_text`), which the
search of the site looks in. It is made automatically from the question, formulas included, and
follows its changes. That is not always possible: when the automatic text would be poor (a heavy
formula that people would name in words, a question that relies on its image), write
`question_text` by hand, in the language of the card, with the words a reader would type. A
handwritten text is never overwritten: when you change the question, update it too; setting it to
`""` goes back to the automatic one. `fc_get_node` shows it only when it is handwritten.

**Versions.** Every card has a `version`, raised automatically by each change to its text or its citations:
the site shows readers which cards changed since they disagreed with them. Images and 3D scenes are
files, so their changes are counted by **`fc_sync_media`**: run it once an image or a scene is finished,
changed or deleted, and in any case before a commit (`fc_check` reports a problem and the site is not
exported until then).

## Verbatim facts

A card can carry **verbatim facts**: what a source states, word for word, with their source.
They are **written in stone**: fact-checking can correct, nuance or contradict the card, and the facts stay on it exactly as they
were. The local viewer shows them under the explanation, with the name of their source. **The published site never names the
source**: it shows "Undisclosed source no. 1".
- **The names of the sources are only in `sttm/fact_sources.json`** (private submodule): this repository is public, so the database holds only
  the number of a source (`source_id`). Never write a name in a file outside `sttm/`, nor in a commit message. Never name one in an assessment, a card or a description either.

- **Each fact has an `assessment`**, empty until it is fact-checked: what the evidence says about the fact. It is filled **only during
  fact-checking**, with `fc_assess_fact`, which takes the id of the fact and the assessment, and can't change anything else. Never
  fill it while writing cards: the doubts of that stage go in the `to_check`.
- **A verbatim fact is not a `to_check`**, and a card can have both. The `to_check` belongs to one card: a temporary note, written with
  the card, on what needs checking in it. The verbatim fact is the permanent record of what the source states, and its `assessment`
  is the result of the checking.
- A fact is stored once (`fc_add_facts`: a permanent code such as `F4-001`, its text, its source), then attached to every card
  that relates to it (`fc_attach_facts`, or `facts: ["F4-001"]` when creating a card). The database refuses any change or deletion of
  a fact (`FACT_FIXED`): check its text before storing it.
- **A fact always stays on at least one card.** Its last card can't lose it (`FACT_LAST_CARD`), and a card that carries facts can't be
  deleted (`CARD_HAS_FACTS`): attach them to another card, then detach them.
- When you edit, split or merge cards, the facts follow the cards that still relate to them.
- Only what the source states is a verbatim fact: not a correction, nor something from general knowledge.
- **To check them** (every fact of a list is in the tree, with exactly its text, on a card):
  `bin/facts check <source> <list.md>`. `bin/facts report <source> work/facts.md` writes every fact with the cards that carry it.

**Automatic software checks.** A card on software is checked by running its code, whenever it is feasible: in the container, never on the host.
Test the cards on software that you write, and record each run with `fc_record_software_check`; the site then labels the card "Auto software
check" and shows what was run. Existing cards are tested when the user asks. Never record a run that did not happen. The rules are in
**`software_checks.md`**: read it before testing a card.

**The log of the fact-checking.** The database logs by itself every verdict, and every change that touches a card in fact-checking
(`references.md`, "The log"); the site publishes the last 1,000 entries. Changing the text of a card that was fact-checked or tested, removing one of its
citations, resetting its check, or deleting a card that is checked, cited or marked needs a `reason` (`REASON_REQUIRED` otherwise), in
`fc_update_card`, `fc_delete_cards`, `fc_edit_close`, `fc_uncite` and `fc_reset_fact_check`. It is published: write it for a reader.

## Card illustrations

A card can have one SVG image, shown under its explanation: `svg/<card id>.svg`, built from a
generator kept in `svg-tools/` (card ids never change and are never reused). Cards are illustrated
one at a time: draw candidates with `fc_image_candidates`, mark those that need no image with
`fc_mark_no_image`, then make the image of the card that needs it most. Which cards, the
workflow, the tools, the size and animation rules: **`svg_images.md`**. Read it before making or
changing an image.

Illustrating cards is a **separate task** from writing content, done only when the user asks for
it. Cards and decks are always created **without images**: adding, deepening, rebalancing or
editing content never makes an image, and new cards simply join the pool that
`fc_image_candidates` draws from.

**Question and answer images are the exception**: a card can also have one image under its
question (`svg/<id>-q.svg`) and one under its short answer (`svg/<id>-a.svg`), when that part
*is* a picture, e.g. "Play a polka rhythm on the piano" answered with sheet music. Those images
are content: they are made together with the card, as part of writing it, and only for cards
whose question or answer needs one. See "Question and answer images" in `svg_images.md`.

**3D scenes**: when an idea needs several sides of an object or a movement in space, the
illustration can be a three.js scene, `scenes/<card id>.js`, in place of the SVG. The format, the
player and the workflow: **`three_scenes.md`**. Read it before making or changing a scene.

## Bibliographic references and fact-checking

Cards whose facts rest on studies are fact-checked against published evidence: their sources are
stored once (table `sources`) and cited on each card with a stance (`supports`, `nuances`,
`contradicts`) and a justification. Cards are checked a draw at a time, at most 5 per draw: draw
candidates with `fc_source_candidates`, mark those that need no checking with
`fc_mark_no_source`, search **both** supporting and contradicting evidence for the others, cite
what you read, then confirm, correct or delete each card. The workflow, the search rules, the
verdicts and the tools: **`references.md`**. Read it before fact-checking.

A complete check also records the **warnings** of the card ("this is not medical advice"), **quotes**, and what each source **studies**: see "What a
complete check records" in `references.md`. Older checks lack them, and are completed when their cards or sources come up again.

Fact-checking is a **separate task**, done only when the user asks for it. Cards are always
created without references.

**Marking cards "to be fact-checked"** is part of creating them: for each new card, decide from
its content whether it needs fact-checking, and if so give it a `to_check` (in a few words, what
needs checking) in `fc_create_node` or `fc_add_cards`; for cards created in an editing session, call
`fc_mark_to_check` with their ids after closing it. The site labels these cards until they are
checked. Most cards on soft sciences and on serious topics (health, law, ...) are marked, unless
they state common sense; cards on software are not, unless you are unsure of them. The criteria are
in `references.md`, "Marking cards to be fact-checked". Existing cards are not reviewed for this
unless the user asks.

**Analysing the collected full texts** is another task done only when the user asks: the full texts
read so far are drawn one by one with `fc_fulltext_candidates`, analysed, and recorded with
`fc_record_fulltext`; `fc_collect_fulltexts` adds those collected since. See "Analysing the collected
full texts" in `references.md`.

**Find and collect the missing full texts.** Many stored sources were read only as
abstracts although a full text exists. We are sorting them, fetching the texts that can be found and
adding them to the pool of full texts. The status, the lists of sources left, what the signs of a full
text are worth and the loose ends are in **`sorting.md`**: read it before continuing, and update it
after each source settled. Continue this only when the user asks for it.
**Next in `sorting.md`: group B** (A and C are finished), one source at a time.
**During this task, don't analyse the texts: that comes later.** One exception: when a source goes from
abstract only to full text, look in the text for the passages behind the cards that cite it, and if
they show that a card or a citation needs fixing (a wrong or missing limit, a claim removed only
because the abstract did not mention it), fix it at once (`references.md`, "Checking sources again
for a full text"). The text stays in the pool, to be analysed later. **Articles that need an account, or
that a site limits**, are not asked for one by one: they are noted in `articles_to_get.md`, with the
reason to get them, for the user to fetch when they want. Remove this paragraph when `sorting.md` is
retired.

**Next priority, after the full texts: fact-check "Human body"** (id 510, under "Health and personal care"). Its decks were
written from memory in December 2026, and most of their cards are still marked "to be
fact-checked". When the user asks to continue this fact-checking, draw from it with
`fc_source_candidates` (`root_ids: [510]`, `to_check: true`), whose `stats` give the current count.
**Continuing also means checking again the sources read only as abstracts, or with no record of
how they were read**, unless we know that the full text was tried and is not available:
`fc_find_sources` (`root_ids: [510]`, `access: ["abstract_untried", "unknown"]`) lists them.
Each round starts with some of them; see "Checking sources again for a full
text" in `references.md`.
Check first the cards that quote a named study, trial or guideline: the first rounds found results
credited to studies that do not report them. Remove this paragraph once no card and no such source is
left.

## Reporting what you changed

After any change to the tree, list **every node you created, edited, moved, split or retired**,
each with its **full path** from the root and its id, and for decks the number of cards added,
changed, moved or deleted, so that the user can find them in the viewer by unfolding the tree.
Write the titles from the root separated by ` > `, e.g. `Flashcards > Mathematics > Calculus >
Integrals of trigonometric functions (id 12): 10 cards added`. `fc_get_node` gives the path as a
list of `{id, title}`; `fc_find_nodes_by_tags` and `fc_search_text` give it already joined with
` > `. For a retired node, give the path of the node it was retired into; for a move, the new path.

## Adding flashcards: the mandatory workflow

1. **Generate keywords and candidate tags.** For the new content, produce 3–10 lowercase
   kebab-case tags (the subject, the sub-topic, the technique, e.g. `calculus`, `integrals`,
   `integration-by-parts`), and a few keywords for text search (words that would appear in the
   questions). Call `fc_list_tags` first and **reuse existing tags** wherever they fit, so that the
   decks can be found again.
2. **Find existing decks** with `fc_find_nodes_by_tags` (try `partial: true` too), and
   `fc_search_text` with the keywords (it searches every card field, and card hits name their
   deck). Look at the outline with `fc_get_tree` (`depth: 2` or so) to see where the theme would
   sit.
3. **Read the decks found** with `fc_get_node` (their cards included). Then decide, card by card:
   - the card is already there (same question, or same fact asked another way) → drop it, or
     improve the existing card;
   - the theme of an existing deck → add the cards to that deck (`fc_add_cards`) while it stays at
     or below 15 cards; past that, see "Rebalancing decks" (sibling themes) or "Deepening a deck"
     (subtopics of the deck's theme);
   - a new theme → create a new deck (`fc_create_node`, `kind: "deck"`, with its tags and its
     cards in the same call) under the most specific relevant category, creating that category if
     the tree has none for the subject;
   - a subtopic of an existing deck's theme (more detail on something the deck covers) → it belongs
     one level below that deck: deepen the deck first (see "Deepening a deck"), then create the new
     deck under the category it becomes.
4. **Decide which new cards need fact-checking**, card by card, and give those a `to_check` when
   you create them (see "Bibliographic references and fact-checking").
5. **Respect the limits before writing**:
   - a card field over its limit → shorten it; an explanation that needs more than 2000 characters
     is usually two cards, or a fact to split into simpler questions;
   - the target category has 5 children (`free_child_slots` is 0 in `fc_get_node`) → **split it
     first** (see "Splitting a full category"), then create the deck under the right group;
   - more than 15 cards for one theme → two decks on narrower themes, each near 10 cards; when
     those narrower themes are parts of the theme rather than neighbours of it, deepen instead
     (an overview deck plus detailed decks, under a category named after the theme).
6. **Link** the new deck to related, non-ancestor nodes found in step 2 (`links` on create, or
   `fc_add_link`), with a short `note` saying why (e.g. a deck that uses a result taught in another
   deck).
7. Run `fc_check` at the end; `problems` must be empty, and `warnings` should list no deck you
   touched, except for 11 to 15 cards.

## Editing several cards or decks: the editing session

To change existing cards, especially several at once or across decks, don't call `fc_update_card`
card by card: use an editing session and edit the files with the file tools.

1. `fc_edit_start`: opens a session and clears the edit folder (`data/edit/`). It is refused
   (`EDIT_SESSION_OPEN`) if the open session has uncommitted edits, unless you pass
   `discard: true`.
2. `fc_edit_dump` with `ids[]`: writes each node to `<edit folder>/<id>.md` and returns the file
   paths. A category file is its description. A deck file is its description, then one section per
   card:

   ```markdown
   Optional description of the deck.

   ## Card 12

   ### Question

   What is $\int_0^1 x\,dx$?

   ### Short answer

   $\frac12$

   ### Explanation

   The antiderivative of $x$ is $\frac{x^2}{2}$, so ...
   ```

   A file already modified is never overwritten.
3. Read the files, then make targeted edits with the Edit tool. In the files you can:
   - change any text, and the description;
   - **reorder** the card sections;
   - **move a card to another deck** by moving its whole `## Card <id>` section to that deck's
     file (both decks must be dumped);
   - **write the question text by hand** (see "Question text") in a `### Question text` section
     between the question and the short answer; removing the section goes back to the automatic text;
   - **add a card** with a `## Card new` section (all three `###` headings, explanation may be
     empty);
   - **delete a card** by removing its section; this needs `allow_delete: true` at close.
   Keep the `## Card <id>` lines and the three required `###` headings as they are. Don't create or delete
   `.md` files in the folder.
4. `fc_edit_status` (optional): which files are modified, their card counts and their problems
   (format, limits).
5. `fc_edit_close`: validates **every** file (format, limits, at most 15 cards per deck, no card
   twice, no card from a deck that was not dumped, cards missing only with `allow_delete: true`,
   no node changed in the database since it was dumped, no stray files), writes everything in
   **one transaction**, and clears the folder. On any problem, nothing is written (`EDIT_INVALID`
   lists every problem) and the session stays open: fix the files and close again.
   `discard: true` drops all edits instead.

Titles, tags and languages don't go through the session: change them with `fc_update_node`. While
a node is dumped, the tools that would change its content (`fc_add_cards`, `fc_update_card`,
`fc_move_cards`, `fc_retire_node`, ...) refuse with `EDIT_SESSION_OPEN`: close the session first.
All session state lives in the folder, so the MCP tools and `fc` share the same session.

## Rebalancing decks

Decks grow as content is added. To rebalance (a full deck, two small decks on close themes, a deck
whose cards cover two themes):

1. **`fc_snapshot`** with a label before you start: a consistent copy of the database in
   `data/snapshots/<label>.db`. Never back up with `cp` while a tool may be writing.
2. Decide the new themes, each with about 10 cards, from the cards themselves (`fc_get_node`).
3. Create the new decks you need (`fc_create_node`, with tags, no cards).
4. Move the cards: **`fc_move_cards`** `ids[], to` (with `dry_run: true` first if unsure), or an
   editing session where you move the `## Card <id>` sections between the deck files, which also
   lets you reword the cards and fix the descriptions in the same transaction.
5. **Merging deck A into deck B**: move all of A's cards into B, then **`fc_retire_node`**
   `id: A, into: B` (with `dry_run: true` first): it re-points A's links to B and deletes A. Read
   `links_dropped` and re-create the useful links elsewhere. Don't use `fc_delete_node` on a node
   that has links: deleting drops its links silently.
6. Update the decks' titles and tags (`fc_update_node`) to match their new themes.
7. `fc_check` after each step; finish with no warning on the decks you touched, except for 11 to 15 cards.

If the new themes are subtopics of the deck's theme rather than siblings of it, don't split
sideways: deepen the deck (next section).

## Deepening a deck

A deck is the finest level of its topic only until the topic needs more. Deepening turns deck D
(theme T, under category P) into a category on T, holding an overview deck and narrower decks on
parts of T. A node can never change kind, so the category is a new node that takes D's place:

1. **`fc_snapshot`** with a label.
2. `fc_get_node` on D and on P. Decide the subtopics of T from D's cards and the new content: an
   **overview deck** keeps the cards that stay at T's level (definitions, the main facts, how the
   subtopics fit together), and each subtopic gets a deck of about 10 cards. Every card ends up in
   exactly one deck, at the level of detail it belongs to.
3. P needs a free slot while D and the new category coexist: if `free_child_slots` is 0, split P
   first (see "Splitting a full category"); D then sits under one of the groups, which becomes P.
4. Create the category C under P (`fc_create_node`, `kind: "category"`, title T, a description
   saying how its decks divide T), then the overview deck and the subtopic decks under C, with
   their tags and their new cards. Don't link them to D: D's links move to C in step 6, and a link
   from a node to its own ancestor is refused.
5. Move D's cards into the new decks (`fc_move_cards`, or an editing session to reword them at the
   same time). D ends with no cards.
6. **`fc_retire_node`** `id: D, into: C` (`dry_run: true` first): D's links move to C, and D is
   deleted, which frees its slot in P. Read `links_dropped`, and re-create on the right deck under C
   the links that were about one subtopic rather than T as a whole.
7. `fc_check`: no problem, and no warning on C or its decks, except for 11 to 15 cards.

The same steps apply again to any deck under C: there is no limit to the depth.

## Generalizing a subtree

When new content is broader than an existing node N (deck or category, under category P), and N is
one case of it, the new content gets a parent G above N, which holds N next to the other cases of
G.

1. **`fc_snapshot`** with a label.
2. `fc_get_node` on P. Decide G's title (the broader subject) and which of P's children belong
   under G: N, and any sibling that is also a case of G.
3. Create G and put those children under it:
   - **several children of P** belong under G → `fc_split_node` on P with one group G holding them
     (the split reduces P's children, so it works even when P is full);
   - **N alone** → `fc_create_node` G under P (if P is full, split P first, see "Splitting a full
     category"), then `fc_move_node` N under G. N's subtree, cards and links move with it.
4. Add the new content under G: an overview deck on G itself if there are cards at G's level, and
   decks or categories for the other cases.
5. Link the new nodes to related nodes in N's subtree (e.g. a deck that covers, for another
   case of G, what a deck under N covers for N), and update the descriptions of G and P to say how they now divide their subjects.
6. `fc_check`: no problem, and no warning on G or the nodes under it.

**Restoring a snapshot** is manual, because no other process may have the database open: stop the
web server and every Claude session using the MCP server, then
`cp data/snapshots/<label>.db data/flashcards.db && rm -f data/flashcards.db-journal`.
Only on the user's explicit request.

## Splitting a full category

When a category already has 5 children, restructure it **before** adding the new node:

1. `fc_get_node` on the category and read its children.
2. Group the children by theme. Each group becomes a new intermediate category with its own title
   and optional description, e.g. 5 children → 2 groups of 3 + 2.
3. Call `fc_split_node` with the groups (and, if useful, a restated `parent` description).
   The category must end with fewer children than before; ideally leave room for the new node.
4. Create the new node under the category or under the group it belongs to.

To dissolve a category (hoist its children into its parent), retire it into its parent with
`fc_retire_node`.

## Committing and publishing

The database `data/flashcards.db` is **committed on the main branch**. It runs in rollback-journal
mode, so the file is complete after every write: no checkpoint step is needed before a commit.
The card images (`svg/`), their generators (`svg-tools/`) and the 3D scenes (`scenes/`)
are committed with it. Commit only when the user asks. **When the user says "commit", it means all three steps**: commit
on main, push main to `origin`, then republish the site with `bin/publish` (below). The commit
includes **every pending change** in the working tree, not only the database: modified files and
new untracked files (anything not git-ignored). Don't leave changes out and don't ask which files
to include: just commit them all.

The private submodule `sttm/` has its own commits: when it has changes, commit and push inside `sttm/` first, then commit the main project, which
records its new commit. What concerns that work (names, plans, progress) is written in `sttm/` only, never in this repository, which is public.

**Publishing** (`bin/publish`, run on the host, only when the user asks, which includes every "commit") generates the site and pushes it to the
`gh-pages` branch:

1. it refuses (`DB_NOT_COMMITTED`, `DB_UNCOMMITTED`, `SVG_UNCOMMITTED`, `SCENES_UNCOMMITTED`)
   unless `data/flashcards.db`, `svg/` and `scenes/` are committed with no pending change, so that the site always matches a commit of main;
2. it exports the site into a new temporary folder;
3. it makes that folder a git repository with a single orphan commit
   (`Publish flashcards from <main commit>`);
4. it force-pushes that commit to the `gh-pages` branch of `origin` (the branch never has more
   than one commit);
5. it deletes the temporary folder, whether the push worked or not.

`bin/publish --dry-run` does steps 1–3 and 5 without pushing. To look at the site locally without
publishing, `fc_export_site` with a new folder (in `work/`, e.g. `work/site`: the
container cannot write outside the project), serve it over HTTP
(`python3 -m http.server` in the folder: the deck pages and the game load their cards from JSON
files, which browsers refuse from `file://`), then open `index.html`. The site also has a game
mode (`game.html`, the **Game** button in the header); how it works is in `README.md`.

**User guide**: the pages of `docs/` explain the site to its readers. When a feature, a label or the fact-checking process
changes, update the page that describes it in the same piece of work. The guide explains and gives no computed numbers: those go in the
statistics (`server/stats.js`).

**Retiring a document** (a plan, a progress tracker, a source map, or any other file of the
project that is no longer used) means archiving it, not deleting it: it moves to the
**`archive` branch**, an orphan branch that holds only retired documents and shares no history
with main, and is removed from main. Don't look into
the archive unless the user is looking for old material (`git show archive:<file>`,
`git ls-tree archive`). To add a file: check out `archive` in a temporary worktree
(`git worktree add <scratch dir> archive`), copy the file in, commit, remove the worktree, then
`git rm` the file on main; push `archive` together with main at the next commit.

## MCP tools (server `flashcards-tree`)

Every tool returns JSON text; on error it returns `isError` with `CODE: message`. Ids are
integers. The read tools (`fc_list_tags`, `fc_find_nodes_by_tags`, `fc_search_text`,
`fc_get_node`, `fc_get_tree`, `fc_check`, `fc_list_snapshots`, `fc_edit_status`, `fc_source_candidates`,
`fc_find_sources`, `fc_get_source`, `fc_list_venues`, `fc_find_facts`) run without a
permission prompt; the others ask.

| tool | input | returns / effect |
|---|---|---|
| `fc_list_tags` | `prefix?` | `[{tag, count}]`, most used first: the tag vocabulary of the decks |
| `fc_find_nodes_by_tags` | `tags[]`, `min_match`=1, `partial`=false, `limit`=20 | deck summaries `{id, title, kind, lang, path, tags, card_count, score, matched_tags}`, best first |
| `fc_search_text` | `query`, `limit`=20 | full-text hits on titles, descriptions and card fields, with `snippet`; card hits add `card_id`, `card_position` |
| `fc_get_node` | `id`, `include_content`=true | `{id, title, kind, lang, parent_id, path[], tags, description, description_length, links_out[], links_in[]}`; a category adds `children[]`, `free_child_slots`; a deck adds `cards[{id, version, position, question, question_text?, short_answer, explanation, image?, scene?, no_image?, no_source?, to_check?, facts?}]`, `card_count`, `target_cards`, `max_cards`, `free_card_slots` |
| `fc_get_tree` | `root_id?`, `depth?` | nested outline `{id, title, kind, lang, child_count \| tags + card_count, children}` |
| `fc_create_node` | `parent_id` (omit only for the root), `kind` (`category` \| `deck`), `title`, `description`, `tags[]` (decks), `lang?`, `cards[{question, short_answer, explanation, question_text?, to_check?, facts?}]` (decks), `links[{to, note?}]` | the new node |
| `fc_update_node` | `id`, `title?`, `description?`, `tags?` (decks; replaces the set), `lang?` | the updated node |
| `fc_split_node` | `id`, `groups[{title, description, lang?, children[ids]}]`, `parent?{title?, description?}` | `{node, groups}` |
| `fc_move_node` | `id`, `new_parent_id` | the moved node (subtree follows) |
| `fc_add_link` / `fc_remove_link` | `from_id`, `to_id`, `note`="" | the link / `{removed: true}` |
| `fc_delete_node` | `id` (no children, no cards) | `{deleted: id}` (its links are deleted too) |
| `fc_add_cards` | `deck_id`, `cards[{question, short_answer, explanation, question_text?, to_check?, facts?}]` | `{deck_id, added[ids], card_count}`, appended at the end |
| `fc_update_card` | `id`, `question?`, `question_text?`, `short_answer?`, `explanation?`, `reason?` | `{deck_id, card}` |
| `fc_delete_cards` | `ids[]`, `reason?` | `{deleted[], orphaned_images?[]}` (image files to delete, see `svg_images.md`) |
| `fc_move_cards` | `ids[]`, `to`, `dry_run`=false | `{moved[], to, card_counts{deck: count}}`: appended to `to` in the order given |
| `fc_order_cards` | `deck_id`, `ids[]` (every card of the deck once) | `{deck_id, order[]}` |
| `fc_image_candidates` | `count`=15, `root_ids?[]` | `{stats{cards, with_image, no_image, unreviewed, scope?}, cards[{id, deck_id, deck, lang, question, short_answer, explanation}]}`: random cards with no image or 3D scene and no "no image" verdict, from the whole tree or the subtrees given (`stats.scope` counts them) |
| `fc_mark_no_image` | `ids[]`, `reason`="" | `{marked[], reason, stats}`; refused (`IMAGE_EXISTS`) for a card with an image |
| `fc_unmark_no_image` | `ids[]` | `{unmarked[], not_marked[], stats}` |
| `fc_sync_media` | — | `{cards[{id, version}]}`: raises the version of the cards whose images or 3D scene changed since the last call |
| `fc_add_facts` | `source` (name or number), `facts[{code, text, cards?[ids]}]` | `{source_id, added[], known[]}`: stores verbatim facts and attaches them; refused if a code is stored with another text |
| `fc_attach_facts` / `fc_detach_facts` | `card_id`, `codes[]` | `{card_id, facts[]}`; a fact can't leave its last card |
| `fc_assess_fact` | `fact_id` (`facts[].id`, not the code), `assessment` | the fact; only during fact-checking; writes the assessment only (`""` clears it) |
| `fc_find_facts` | `query`="", `unattached`=false, `unassessed`=false, `limit`=50 | `{total, unattached, assessed, facts[{id, code, text, source_id, source?, assessment, assessed_at, cards[]}]}` |
| `fc_source_candidates`, `fc_mark_no_source`, `fc_unmark_no_source`, `fc_mark_to_check`, `fc_unmark_to_check`, `fc_find_sources`, `fc_add_source`, `fc_update_source`, `fc_set_subjects`, `fc_get_source`, `fc_delete_source`, `fc_list_venues`, `fc_set_venues`, `fc_cite`, `fc_quote`, `fc_uncite`, `fc_record_fact_check`, `fc_reset_fact_check`, `fc_list_advice`, `fc_define_advice`, `fc_set_advice`, `fc_fact_check_gaps`, `fc_check_log`, `fc_software_candidates`, `fc_record_software_check`, `fc_reset_software_check`, `fc_read_page`, `fc_open_page`, `fc_list_tabs`, `fc_close_tabs`, `fc_fulltext_candidates`, `fc_find_fulltexts`, `fc_collect_fulltexts`, `fc_add_fulltext`, `fc_record_fulltext`, `fc_reset_fulltexts` | see `references.md` and `software_checks.md` | sources, citations and fact-check verdicts; reading sources in a visible browser; analysing the collected full texts |
| `fc_retire_node` | `id`, `into`, `dry_run`=false | `{retired, into, children_moved[], links_moved_out[], links_moved_in[], links_dropped[{was, reason}]}` |
| `fc_copy_links` | `from`, `to`, `direction`="out" \| "in", `ids?[]`, `move`=false, `dry_run`=false | `{copied[], skipped[{from_id, to_id, reason}], moved}` |
| `fc_snapshot` | `label` | `{file, nodes, cards, links, created_at}`: copy in `data/snapshots/<label>.db`; never overwrites |
| `fc_list_snapshots` | — | `[{label, file, size, modified_at}]` |
| `fc_edit_start` | `discard`=false | `{dir, started}` |
| `fc_edit_dump` | `ids[]` | `[{id, title, kind, file, card_count?}]` |
| `fc_edit_status` | — | `{dir, started_at, nodes[{id, title, kind, file, modified, card_count, problems[]}], unknown_files}` |
| `fc_edit_close` | `discard`=false, `allow_delete`=false, `reason?` | `{closed, updated[], cards_created[], cards_moved[{id, from, to}], cards_deleted[], unchanged[], orphaned_images?[]}` |
| `fc_check` | — | `{problems: [], warnings: []}` |
| `fc_export_site` | `dir` (new or empty) | `{dir, pages, decks, cards}` |

## Command line: `bin/fc`

When the MCP server is not connected, `bin/fc` runs the same operations, against the same
database, without the `fc_` prefix. Output is JSON on stdout; errors go to stderr as
`CODE: message` with exit status 1 (`check` also exits 1 when it finds problems, not for
warnings).

- `bin/fc help` lists the operations; `bin/fc help <operation>` shows its options.
- Options are the tool input fields (`--min_match` or `--min-match`).
- Arrays take comma-separated values: `--tags calculus,integrals`; or a JSON array.
- Numbers and booleans are parsed; a bare flag is `true`: `--partial`.
- Object fields and complex input: `--json '{...}'`, `--json @file.json`, or a value of `-` to read
  stdin.

Examples:

```sh
bin/fc get_tree --depth 2
bin/fc find_nodes_by_tags --tags calculus,integrals --partial
bin/fc search_text --query "integration by parts"
bin/fc create_node --json @work/deck.json   # {"parent_id":3,"kind":"deck","title":..,"tags":[..],"cards":[..]}
bin/fc move_cards --ids 41,42,43 --to 17 --dry_run
bin/fc check
```
