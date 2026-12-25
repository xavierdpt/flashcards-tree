# SFT8: documentation of the site

> Prepare a documentation link for this website features and the process used to attempt to verify information, the
> documentation itself will be multiple pages.

**Status**: the guide is written: five pages on the content (writing, checking, how confidence grows, labels and references,
limits) and four on the features (reading and search, bookmarks and notes, your data, the game). The change log is built too (see the end).

**Focus**: the method, seen from what it does: what the AI looks at, how the cards are written, checked, checked again and against
each other, and corrected along the way.

**Rule for every page**: how the sources are fetched is private and is not documented. Say what is read and how it is
judged, not with which tool.

## What it is for

Two kinds of readers, with two questions:

- **"What can I do here?"**: the features. Many are not obvious: folders, flags, moving to another device, the filters.
- **"Can I trust this card?"**: how the cards are written, what is checked, how, and what the labels mean.

The second one matters more. About 7 % of the cards are fact-checked (414 of 6,041 on 2026-12-25), and 339 of these 414 had
to be corrected. A reader who sees no label on a card may believe that it was checked, when it only means that nobody looked. The
documentation should say this plainly.

## Proposed pages

A "User guide" page with a short summary of each page below, then the pages, each readable alone in 2 to 4 minutes.

### Using the site

1. **Finding and reading cards**: the tree, the decks, revealing the answer and the explanation, the arrow keys, images and 3D
   scenes, "See also", the search and its filters.
2. **Your bookmarks, notes and disagreements**: the star and its folders, the note, the flag, the thumb down and its reason,
   "Updated since I disagreed", the My cards page.
3. **Your data**: everything stays in the browser, and the site sends none of it anywhere (the pages do load from GitHub, and the maths
   from a public library server); moving to another device (the three file formats, an import
   replaces everything), the Storage page, what erases the data (clearing the browser's data, a private window), and the fact
   that the storage is shared with the other sites of the same address.
4. **The game**: the setup, the turns, the points, what disagreeing does during a game.

### Trusting the content

5. **How the cards are written**: who writes them and from what, what a card must say about its certainty (facts known only from
   animals are in bold), what the versions are.
6. **How the cards are checked**: which cards need it; searching for *and* against; which sources weigh more; reading the full text
   when possible; confirming, correcting or deleting. With one real card followed from start to end.
7. **Reading the labels and the references**: "To be fact-checked", no label at all, supports / nuances / contradicts, "abstract
   only", the quotes (`start […] end`, and the number of characters), the verbatim facts and their undisclosed sources.
8. **What this process cannot guarantee**: the limits, in one place. The share of cards checked, the sources read only as
   abstracts, a search that can miss studies, the errors an AI can make while writing *and* while checking, evidence that
   changes, no systematic review by professionals. **Not medical advice.**

### Behind the scenes (short)

9. **How the site is made**: the tree of decks, the open source code, the statistics page.

## How it would be built

- **Source**: one Markdown file per page in `docs/`, rendered at each export with the renderer the cards already use, into
  `guide.html` and `guide-<page>.html`. No new tool, and you can edit the text yourself.
- **Links**: "User guide" at the bottom of every page, and "What does this mean?" next to what needs explaining (the "To be fact-checked" label,
  the references, "Move to another device"), which opens the right section.
- **Numbers**: the counts in the text (cards checked, sources...) are filled in at each export from the statistics, so that they
  never go stale.
- **Screenshots**: none at first. They go stale at each change of the interface, and would need one per language. The real icons
  (star, pencil, flag, thumb down) can be shown in the text instead.
- **Keeping it true**: a test checks that every link and every number placeholder works, and a rule in `CLAUDE.md` says
  to update the page of a feature when the feature changes.
- **Style**: that of `writing_style.md`: short sentences, plain words, no jargon.

## Order of work

1. Build the mechanism with two pages: 7 (labels and references) and 8 (limits), the most useful to readers.
2. You read them, and we settle the tone.
3. The other pages.

SFT1, SFT3, SFT5 and SFT7 will change the search and add features: their documentation would be written with them.

## Questions

### Q1. Do we say that an AI writes and checks the cards?

I recommend yes, clearly, on pages 5, 6 and 8: Claude writes the cards from your requests and what you provide, and
Claude does the fact-checking, with you deciding what goes in. Readers judge the content better knowing this, and the public
repository already shows it. How would you describe your own part (choosing the topics, reading the cards, reviewing the checks)? I should
not guess it.

**Answer:** Yes. Some cards are reviewed by computer science professionals, but not systematically; no professional of any other trade reviews them.

### Q2. Which languages?

The interface exists in English and in French, but only 12 of the 597 decks are in French. I recommend English only at first, with
the files laid out so that a French version can be added. The alternative is both from the start: twice the text to
keep up to date.

**Answer:** English only.

### Q3. What do we say about the verbatim facts and their undisclosed sources?

A reader will wonder what "Undisclosed source no. 1" is, and why it is hidden. I recommend one honest paragraph: these are
statements kept word for word from a source we chose not to name, they are not endorsed, and the assessment says what the evidence shows
once it is done (none is done yet). Do you want to give a reason for not naming them? If so, which one?

**Answer:** Yes. The names can be requested, and are undisclosed because the quality of these facts is being assessed before deciding how to include them.

### Q4. How far does the "not medical advice" warning go?

I recommend a full paragraph on page 8, and one line at the bottom of the pages under "Health and personal care",
linking to it. Is the line on those pages fine for you, or only the documentation?

**Answer:** Yes to both. Say also that the content is not endorsed by any institution, nor by any professional of any trade, unless explicitly mentioned.

### Q5. Do we show the correction rate?

339 of the 414 checked cards were corrected (82 %). It is the best argument for not trusting an unchecked card blindly, but
the checked cards are not a random sample: the most specific, surprising or disputed ones were checked first. I recommend giving the number
with that explanation. The statistics page already shows both counts.

**Answer:** No rate. Instead, the swings and fixes will be logged by the MCP tools, and the last thousand entries published (see "The change log").

### Q6. Can readers report an error?

The thumb down stays in the reader's browser: you never see it. The documentation should say so, and could give a way to reach you,
for instance the issues of the GitHub repository, where the JSON export of My cards can be pasted. Do you want to receive such
reports? By which channel?

**Answer:** Yes: the disagreement feature is for that. Readers write on the issues page of the GitHub project.

### Q7. Which card for the worked example of page 6?

I suggest card 1497 (1000 µg of oral vitamin B12 without intrinsic factor): one source supports it, one nuances it, and both have
quotes. A card that was *corrected* would show more of the process, with its text before and after. I can propose two or three if you prefer that.

**Answer:** Card 1497 for now, then a more illustrative one, found during the next fact-checking.

### Q8. Name and place of the link?

I suggest "Help" in the header, between "References" and "Game". On a phone the header already takes two lines with four
buttons, and a fifth could make it three. The alternative is a link at the bottom of every page, more discreet, next to the
generation date.

**Answer:** Not in the header, which is already full: at the bottom of every page, in place of the generation date, left of the statistics. (The date is now on the statistics page.)

## The change log (proposal, from Q5)

**Built**, as the answers below say; how it works is in `references.md`, "The log". The seed has 586 entries: 475 corrections and 111
confirmations. The table is kept under 50 MB.

Today a card keeps a version number, but not what changed nor why: the text it had before is lost, except in git.

- **What is logged**: every change of a card made by fact-checking (corrected, confirmed, deleted), and every later fix of its text.
- **An entry**: the date, the card and its deck, the text before and after, the reason in one sentence, the sources behind it, and
  the size of the change:
  - `reworded`: the card says the same thing;
  - `fixed`: a detail was wrong (a number, a date, a name);
  - `nuanced`: the card claimed too much, and now gives its limits;
  - `reversed`: the evidence says the opposite of what the card said. This is a **swing**.
- **How**: the database records the texts before and after by itself, so that no change can be forgotten. The tools that change a card ask for
  the reason and the size.
- **Published**: a page with the last 1,000 entries, newest first, with a filter on the size, linked from the user guide and from
  the card ("History").
- **The past**: the git history of the database (155 versions from 2026-12-19 to 2026-12-25) was read to see what can be found again.
  It holds 353 changes of text, on 265 cards. Of the 339 cards marked as corrected, 243 have an earlier text; 74 of them changed
  more than once. The other 96 have none: they were probably corrected before the first commit that contains them. For 95 of the 339, the
  short answer itself changed. No card was ever deleted between two versions.

### L1. Is that what you mean by a swing?

Or is it a card that changes direction several times, as new evidence comes in? I recommend logging every change with its size: both can then
be found.

**Answer:** A swing is just a change: no scale of sizes.

### L2. Do we rebuild the past from git?

I recommend yes: the 353 changes found give a real history from the first day. The texts and dates are certain. The size and the reason
are not recorded, so I would have to read each change and its summary to deduce them, and the page would mark them as deduced
afterwards.

**Answer:** Yes, as an illustrative seed, marked as such, so that the entries of the new log can be told apart.

### L3. Are changes outside fact-checking logged?

I recommend yes for the text of the cards, and no for moves, reordering, images and new cards, which would fill the thousand
entries with noise.

**Answer:** Only the fact-checking, and the changes of text that can invalidate a check.
