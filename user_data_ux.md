# Disagreement reasons and bookmark folders: plan

Status: implemented. Scope: the published site (GitHub Pages) only, i.e.
`server/export.js`, `server/site/` and `shared/labels.js`. The local viewer (`client/`), the database
and the MCP tools do not change.

The decisions taken are at the end.

## Where we start from

- `card-view.js` keeps two arrays of card ids: `fc-bookmarks` and `fc-disagreements`. When a write
  fails, the button stays as it was and the user is told nothing.
- `game.js` keeps `fc-game` and `fc-game-setup`. When a write fails, the game goes on, also silently.
- The game knows how many cards each deck has (`data/tree.json`), but not which ones, until it loads
  the deck.
- Cards have no title. The closest thing is the question.

## What the user will see

### Disagreeing with a reason

- Clicking the thumb marks the card at once, as today, and opens a small panel under the question: a text box
  (255 characters at most, with a counter), **Save** and **Close**. The reason is optional.
- Clicking the thumb of a card already marked opens the same panel with its reason, plus **Remove the
  disagreement**. Today a second click unmarks the card; with a reason attached, that would lose text
  by accident.
- Line breaks are turned into spaces.

### Bookmark folders

- The star bookmarks in the **current folder**, whose name is in the star's tooltip. It is full when the card
  is in the current folder, and empty otherwise, even if the card is in another folder.
- A small arrow beside the star opens a menu: the list of folders, to choose the current one, and
  **New folder…**. A new folder is empty and becomes the current one.
- A card can be in several folders. There are no subfolders.
- Existing bookmarks go to a first folder, "Bookmarks", which can be renamed like the others.
- On the search page, the "Bookmarked" filter looks in the current folder, and shows its name.

### A new page, "My cards"

`my-cards.html`, linked from the header, holds what the browser stores.

**Folders and their cards**

- The folders are listed with their number of cards. Clicking one shows its cards and makes it the current folder.
- Folders can be created, renamed and deleted (with a confirmation that gives the number of bookmarks
  lost). The last folder cannot be deleted.
- The cards of a folder are ordered by last addition, the latest first. Moving a card into a folder counts as adding it.
- Cards are selected with checkboxes, **Select all** and **Select none**.
- **Drag and drop** onto a folder moves the cards: dragging a selected card takes the whole selection,
  dragging another takes that card only.
- Moving card X from F1 to F2 always removes it from F1. If F2 already has X, it keeps a single copy.
- A **Move to…** list does the same as drag and drop, for touch screens and the keyboard. **Remove**
  takes the selected cards out of the folder.

**Disagreements**: the cards with their reasons, to edit or remove, and **Export to JSON**.

**Storage**: roughly how much the site uses, by kind.

### The game

**At setup**

- A checkbox, "Leave out the cards I disagree with", **ticked by default**. The choice is saved with the setup.
- The cards left out are not counted, and a deck with no card left is not drawn.
- The number of rounds that can be played is worked out from the questions that remain, and shown with
  their count: with 2 players, 9 questions give 4 rounds, even if 5 were asked for. The game is
  then started with that number of rounds. There is no special warning.

**During a question**

- The thumb opens the panel with the buttons **Disagree and draw another card** and **Cancel**. Nothing is
  recorded until the first is clicked, since it replaces the card. No points are given or lost, and the
  same player continues.
- The other card comes from the **same deck**, for the same points.
- If that was the last card of the deck, a **new deck is drawn** for the same player, who can play it or
  choose another one, as at the start of a turn.
- The card does not come back in this game, whether or not the checkbox is ticked.

**When no spare question is left**

A card can be replaced only if enough questions remain for the current player and those after them in
the round. Example: 2 players, one deck of 10 questions, 5 rounds, so 10 turns for 10 questions.

| the disagreement comes | what happens |
|---|---|
| in rounds 1 to 4 | the card is replaced; one question is left for round 5, so the game stops after round 4, by the existing rule |
| in round 5, from player 1 | the only card left is needed by player 2: no spare question |
| in round 5, from player 2 | there is no card and no deck left: no spare question |

Cancelling the round, as when decks are removed, would take back the points player 1 has just won, and
player 2 could cause it on purpose. Instead, the disagreement and its
reason are recorded, but the card stays in play, and the game master marks it correct or wrong as usual. The
button then reads **Record the disagreement**, and the panel says: "No spare question is left in this
round: your disagreement will be recorded, but this card stays in play."

## Export format

`flashcards-disagreements-2026-12-24.json`:

```json
[
  { "id": 283, "title": "What is the central finite difference approximation of ...", "reason": "The error order is wrong" },
  { "id": 412, "title": "...", "reason": "" }
]
```

- Every card disagreed with is exported, with or without a reason.
- `title` is the plain text of the question, with formulas left in TeX. It is not stored: it is read from
  `data/search.json` (680 kB, 166 kB compressed) when the page needs it.
- A card since deleted from the site is exported with `"title": null`, so its reason is not lost.
- The export writes nothing to local storage, so it works when storage is full.
- The export removes nothing. The file is sent somewhere, and the user hears about any fixes through another
  channel.

## What is stored

| key | content | example |
|---|---|---|
| `fc-reasons` (new) | card id → reason, empty when none is given | `{"283":"The error order is wrong","412":""}` |
| `fc-folders` (new) | current folder, then id, name and card ids of each folder, in the order they were added | `{"a":2,"f":[[1,"",[12,40]],[2,"Exam",[283]]]}` |
| `fc-reserve` (new) | the buffer, only while a text is being typed | spaces |
| `fc-game`, `fc-game-setup` | as today, plus the checkbox in the setup | |

- No titles, dates or deck ids are stored. The empty name stands for "Bookmarks", shown in the language of the page.
- **Size.** Browsers usually allow about 5 million characters. The site has 4,086 cards: a bookmark takes about 5 characters, and a full reason about 265. A
  reason of 255 characters on *every* card would take about 1.1 million. The limit is therefore unlikely to be
  reached by this site alone, but it is **shared by every project published on the same
  `<user>.github.io`** address, so it still has to be handled.
- **Existing data.** The old arrays are read and merged into the new keys, then removed at the first
  successful write. New keys are used because a tab still running the old code would take the
  new format for an empty list and overwrite it.

## Storage limits

All access goes through one new file, `server/site/store.js`, without the DOM so that it can be tested.

**Reserving before typing**, for a reason and for a folder name (60 characters at most):

1. When the panel opens, write `fc-reserve` at the **worst-case** size. In JSON a quote or a backslash
   takes two characters, so a reason needs 2 × 255, plus its key and punctuation.
2. If that fails, the text box does not open, and a message says why. For a reason, the site still tries to
   mark the card without one, which takes about 10 characters.
3. On save, remove the buffer and write the real content straight after, in the same step.
4. If that write still fails (another tab may have taken the room), the old data is intact, the panel stays
   open with the text, and the message is shown.
5. Closing the panel or leaving the page removes the buffer. One left by a crash is under 600
   characters, and is removed or replaced the next time.

Renaming a folder and editing a reason work the same way, reserving only the extra room. Removing things always
stays possible.

**Messages**, in English and French, shown beside the control used:

| case | message |
|---|---|
| no room for a reason | "There is no room left in this browser's storage to write a reason. Export or remove some disagreements in My cards, then try again." |
| card marked, but no room for a reason | "The card is marked, but there is no room left to add a reason." |
| no room for a folder | "There is no room left in this browser's storage for a new folder. Remove some bookmarks or disagreements in My cards." |
| no room for a bookmark | "The bookmark could not be saved: this browser's storage is full." |
| storage turned off (private mode, settings) | "This browser does not let the site store data, so bookmarks and disagreements cannot be kept." |
| game not saved | "This game can no longer be saved: reloading the page will lose the latest turns." (once, above the game) |

If the disagreement cannot be saved during a game, the message is shown, the text stays, and the button
becomes **Go on without recording it**.

## Changes in the code

| file | change |
|---|---|
| `server/site/store.js` (new) | reading, writing, reserving, error kinds, old data, folder operations |
| `server/site/card-view.js` | reason panel, folder menu, messages; uses the store |
| `server/site/my-cards.js` (new) | the "My cards" page and the export |
| `server/site/game-logic.js` | excluded cards at the start; number of rounds possible; `replaceCard` to replace the current card |
| `server/site/game.js` | checkbox, disagreeing on the spot, warning when the game is not saved |
| `server/site/search.js` | the "Bookmarked" filter looks in the current folder and shows its name |
| `server/export.js` | the new page and scripts, the header link, and `data/cards.json` |
| `shared/labels.js`, `style.css` | words in both languages, styles |
| `README.md` | the description of the site |

- **`data/cards.json`** gives the card ids of each deck (22 kB, 10 kB compressed). The game loads it to count the
  cards to leave out. Storing the deck with each disagreement would avoid the file, but
  takes more local storage and becomes wrong when a card moves.
- **Excluded cards** are entered as already asked when the game starts. The counts, the draw and the end of
  the game then work unchanged, and games already saved stay valid.
- **Several tabs**: data is read again before each write, as today, and open pages follow changes made
  in other tabs.

## Order of work and tests

1. `store.js`, tested against a fake storage with a small limit: full, turned off, buffer released,
   failed save leaving the data intact, old data merged, quotes and emoji in reasons.
2. Reason panel, folder menu and messages on the cards; the search filter.
3. "My cards" and the export.
4. The game, with rule tests: excluded cards never drawn nor counted, the number of rounds, `replaceCard` with
   cards left, on the last card of a deck, and with no spare question (the 2 players, 10 questions, 5 rounds example).
5. Run everything in a real browser on a local export, with the storage filled up on purpose. Then
   update `README.md`.

## Decisions

1. The reason is optional.
2. A card can be in several folders. The star only looks at the current folder.
3. Reorganizing means moving cards between folders, by drag and drop, with multiple selection and select
   all / none. Cards are ordered by last addition, folders can be renamed, and there are no subfolders.
4. There is a new "My cards" page. The search looks in the current bookmark folder.
5. In a game, the other card comes from the same deck. After the last card of a deck, a new deck is
   drawn, and the player can choose another one.
6. Cards disagreed with are left out of games by default. They are discounted before the game starts, to work out the
   number of rounds, with nothing more.
7. The export includes every card disagreed with.
8. Nothing happens after an export.
9. The title in the export is the question's text.
10. When a player disagrees and no spare question is left to finish the round, the disagreement is
    recorded and the card stays in play. No round is cancelled and no points are taken back.

Three additions of mine, to strike out if unwanted: deleting a folder, the **Move to…** list beside drag
and drop, and the **Storage** line of "My cards".
