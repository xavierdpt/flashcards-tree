# Card versions

Working document: the plan and the progress of adding a version to every card. Retire it (archive
branch) when every step is done; what stays true then goes in `README.md` and `CLAUDE.md`.

**Status on 2026-12-24**: implemented, tested, committed and published, the real database migrated. Left:
restart the running Claude sessions, then retire this document.

## Goal

- Every card has a version, an integer. All the existing cards are version 1; new cards start at 1.
- Any change to the content of a card (question, answer, explanation, references, media) raises it.
- On the published site, disagreeing with a card stores the version the reader saw.
- A reader easily finds the cards updated since they disagreed.

The reader's side is for the **published site** (GitHub Pages) only: the local web viewer
(`client/`) does not change.

## Decisions

1. **References**: a change to a card's own citations raises its version (source added or removed;
   stance, justification or locator changed). Correcting the source itself (title, year, URL, note,
   access), which many cards share, does not.
2. **Game**: a card updated since the disagreement stays out of the game. The reader accepts the new
   version by removing the disagreement.
3. **What changed is not shown**, only that the card changed, with both versions
   ("version 1 → 3"). Past versions are not stored.

## What raises the version

| change | raises it | made by |
|---|---|---|
| question, short answer or explanation, when the text really differs | yes | `fc_update_card`, `fc_edit_close` |
| citation added, removed, or its stance, justification or locator changed | yes | `fc_cite`, `fc_uncite` |
| image (any of the three slots) or 3D scene added, changed or removed | yes | `fc_sync_media` (new) |
| card moved to another deck, or reordered | no | `fc_move_cards`, `fc_order_cards`, `fc_edit_close` |
| `question_text` (only used by the search) | no | `fc_update_card`, `fc_edit_close` |
| fact-check verdict; "to be fact-checked", "no source" and "no image" marks | no | |
| the source itself | no (decision 1) | `fc_update_source` |
| deck title, description, tags | no | |

Each writing operation that changes a card raises its version by 1. A fact-check that cites three
sources and corrects the text therefore raises it by 4: the number says "changed since", not how
many revisions there were. Writing the same content again raises nothing.

## Design

### Database (`server/db.js`)

- `cards.version INTEGER NOT NULL DEFAULT 1`, in `SCHEMA`, plus a one-time migration
  `_migrateCardVersion()` modelled on `_migrateQuestionText()`. It runs before the triggers are created.
- The version is raised by **triggers** (in `RULE_TRIGGERS`), so that no tool can forget it:
  - on `cards`, after an update of `question`, `short_answer` or `explanation`, when one differs;
  - on `card_sources`, after an insert, a delete, or an update that changes `stance`,
    `justification` or `locator`.
- `updateCard()` runs one `UPDATE` per field today: make it a single one, so that a call that
  changes two fields raises the version once.
- `fc_get_node` and `fc_update_card` return the `version` of the cards.

### Media

Images and scenes are files (`svg/`, `scenes/`) written outside the database, so no trigger sees
them change.

- New table `card_media(card_id, slot, hash)`, `slot` being `question`, `answer`, `explanation` or
  `scene`: the files as they were when last counted. The migration fills it with the present files,
  without raising any version.
- New operation **`fc_sync_media`** (`bin/fc sync_media`): compares the files with the table, raises
  by 1 the version of each card with a difference, and updates the table. Returns the cards raised.
- It is **not** called by `svg-tools/build.mjs`: an image is often built many times before it is
  right, and each try would count. It is run once, when the image or the scene is finished.
- `fc_check` reports a **problem** when a file differs from the table, and the export refuses
  (`MEDIA_NOT_SYNCED`), so that a forgotten sync cannot be published. `bin/publish` needs no change:
  it already runs the export.
- Changes to the shared scene player (`shared/scene-view.js`) raise nothing.

### Export (`server/export.js`)

- `data/decks/<id>.json`: `version` on each card. It is in the same file as the content, so it is
  always the version of what the reader sees, even from a cached copy.
- `data/search.json`: `version` on each card, left out when it is 1 to keep the index small.

### Browser storage (`server/site/store.js`)

- The key stays `fc-reasons`, `{"<card id>": ...}`. A disagreement with version 1 is stored as before,
  the reason alone; with a later version, it is `[version, "<reason>"]`. Nothing has to be converted
  in the browsers of the readers, and nothing grows when the storage is full.
- **Disagreements already stored** therefore count as version 1. A card edited between that
  disagreement and the introduction of versions cannot be detected.
- `setReason(id, text, version, token)`: stores the version given; without one (the reason is
  edited), the stored version is kept. "I still disagree" gives the present version.
- `disagreements()` gives `{id: {version, reason}}`; `reasons()` is unchanged.

### Pages

A card is **updated since** when its version on the site is greater than the stored one.

- **My cards** (`my-cards.js`), the main place:
  - the updated cards come first in the disagreements, each labelled
    "Updated since you disagreed (version 1 → 3)";
  - a checkbox "Only the updated cards (n)";
  - on each updated card, a button "I still disagree", next to the present "Edit" and "Remove". The
    link to the card is already there to read its new content;
  - the JSON export becomes `[{id, title, reason, version, current_version}]`, with
    `current_version` null for a card that is no longer on the site.
- **Search** (`search.js`): a filter "Updated since I disagreed", beside "Disagreed".
- **Card** (`card-view.js`, deck pages, search and game): `render()` passes `card.version` to the
  disagreement panel. When the card was updated since, the panel says so and has the same "I still
  disagree" button.
- Labels in English and French (`shared/labels.js`).

## Steps

- [x] 0. Questions answered, this document updated.
- [x] 1. Database: column, migration, triggers, single `UPDATE`, `version` in the tool results.
- [x] 2. Media: `card_media`, `fc_sync_media`, `fc_check` problem, export refusal.
- [x] 3. Export: `version` in the deck files and the search index.
- [x] 4. Store: version kept with the reason.
- [x] 5. Pages: card panel, My cards, search filter, labels, styles.
- [x] 6. Documentation: `README.md` (storage, My cards, export format), `CLAUDE.md` (tool table, the
  rule), `svg_images.md` and `three_scenes.md` (run `fc_sync_media` when finished).
- [x] 7. `fc_snapshot`, then migrate the real database; check that every card is at version 1 and
  that `fc_check` has no problem.
- [x] 8. Look at the exported site in a browser, with disagreements stored by the present version of
  the site.
- [x] 9. Commit and publish.

MCP servers started before the change run the old code until their session restarts: they have no
`fc_sync_media`, but the triggers of the database count their text and citation changes. A snapshot
taken before the migration is in `data/snapshots/before-card-versions.db`.

## Tests

- `test/versions.test.js`: what raises the version and what does not (text, editing session,
  citations, media), the migration, the deck files.
- `test/images.test.js`, `test/scenes.test.js`: the `fc_check` problem and the refused export.
- `test/store.test.js`: the version stored, kept and replaced. `test/search.test.js`: the index.
- By hand, in a browser, on an export with a modified card: My cards, its filter and its export,
  the search filter, the panel on the deck page. Not tried by hand: the panel in the game.
