# How the cards are written

> What the AI looks at when it writes a card, what a card has to say about its own certainty, and why writing comes before checking.

## What the AI looks at

A person chooses the subject. Claude, an AI, then writes the cards from:

- **what it knows**, from its training. This is where most of the content comes from;
- **the documents it is given**, when there are some: an article, a manual, the source code of a program, a list of facts;
- **the cards that already exist**, so as not to repeat or contradict them.

It does not search the web while writing. Searching for evidence is the next step, done separately, with
[its own method](checking.md). A new card is therefore a **starting point**, not a verified statement.

## From a subject to a deck

1. **Look at what is there.** The existing decks on the subject are found and read. A question that is already asked somewhere is
   dropped, or used to improve the existing card.
2. **Find the right place.** Each deck covers one theme with about ten cards. When a theme needs more, it is divided into narrower
   ones, so the tree goes from the general to the detailed.
3. **Write the cards.** One question, one short answer, then an explanation that says why.
4. **Decide what needs checking.** Each card is judged on what it says. One that rests on something measured or recorded gets the label
   "To be fact-checked", with a note of what to verify. A definition or a rule of grammar does not need it.

## What a card must say about its certainty

- A figure, a recent result or a convention that varies says where it comes from.
- **A fact known only from animals, or from cells in a laboratory, says so in bold.** A mechanism seen in mice must not
  read as a fact about people.
- When the AI is not sure that a card is right, it does not write it, and says so instead.

These are rules, not guarantees: an AI can be wrong without doubting. That is what the checks are for.

## Cards made from a list of facts

Some cards start from statements taken word for word from a source. Here the rule is different: the statement is kept exactly as it
is, even when it looks doubtful, and the card is always labelled "To be fact-checked". The checks can then correct the card, while
the original statement stays below it, so that you can compare the two. See [Verbatim facts](labels.md#verbatim-facts).
