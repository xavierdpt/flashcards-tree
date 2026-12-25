# Writing style of the flashcards tree

How cards, decks and categories are written. Follow these rules for every card and node you
create or edit. When a lesson from a review is worth keeping, it becomes a rule here, with at most
a one-line example.

## A card

A card tests **one fact, one step or one idea**. The reader reads the question, answers in their
head, then reveals the short answer to check themselves, and reads the explanation when they got
it wrong or want to know why.

### The question (at most 300 characters)

- Asks for **one thing**, with a single correct answer that the short answer states. "What are the
  properties of the exponential?" is not a card; "What is the derivative of $e^{3x}$?" is.
- Stands **on its own**: no "as above", "the previous card", "this deck". Name the object, give the
  hypotheses that the answer depends on ("For $x > 0$, ...").
- Is a real question or an instruction ("State ...", "Compute ..."), not a fill-in-the-blank
  sentence copied from a textbook.
- Does not give the answer away in its wording.

### The short answer (at most 300 characters)

- Is what the reader checks their answer against: **the answer itself**, as short as it can be
  while complete. A formula, a value, a name, or one sentence. No preamble ("The answer is").
- Has the same form as what the question asks: a number for "how many", a formula for "compute",
  a statement for "state".
- Maths is welcome: `$\frac{\pi}{4}$`, `$\sin x - x\cos x + C$`.

### The explanation (optional, at most 2000 characters)

- Says **why** the short answer is right: the derivation, the reasoning, the rule it comes from.
  A computation is shown step by step, with display maths for the main lines.
- Adds what helps the answer stick: the common mistake, a check (differentiate the result, a
  special case), the link to another fact.
- Is prose and maths, not a list of keywords. A few paragraphs at most; when it grows past about
  half the limit, the card probably tests more than one thing: split it.
- Is left empty when the answer needs no justification (a definition, a date).

### Before and after

Before: question "Integration by parts", short answer "Formula and examples", explanation with
three worked integrals.

After: three cards. "State the integration by parts formula for definite integrals on $[a, b]$."
→ "$\int_a^b u v' \, dx = [uv]_a^b - \int_a^b u' v \, dx$", explanation: where it comes from (the
product rule) and how to choose $u$. Then one card per worked integral, each asking to compute it.

## A deck

- A deck covers **one theme**, narrow enough that its cards belong together and that 10 cards
  cover it reasonably: "Derivatives of trigonometric functions", not "Calculus".
- **About 10 cards** (see the rules in `CLAUDE.md`). Fewer than 5 or more than 15 is a sign that
  the theme is too narrow or too broad.
- Cards go **from basic to advanced**: definitions and direct facts first, then applications and
  combinations.
- No two cards test the same fact. Asking the same fact in both directions (definition → name,
  name → definition) is fine when both directions are worth learning; say so in the explanation.
- The **title** names the theme plainly, in the deck's language: "Limits of rational functions".
  No "Deck:", no numbering, no maths in titles (titles are plain text in the menus and tabs).
- The **description** (optional, at most 2000 characters) gives the scope and the prerequisites in
  one to three sentences ("Assumes the derivatives of $\sin$ and $\cos$."). It does not repeat
  the cards.
- **Tags** (1 to 10): the subject, the topic, the techniques; reuse existing tags
  (`fc_list_tags`). Lowercase kebab-case ASCII even for French decks (`derivees`,
  `conjugaison`).

## A category

- A category groups decks or categories on one subject, at one level of detail: "Mathematics" >
  "Analysis" > "Integration".
- Its **title** is the name of the subject, short, plain text.
- Its **description** is optional: one or two sentences on what the category covers and how its
  children divide it, when the titles alone don't say it.

## Language

- English unless the node is in another language (see "Language" in `CLAUDE.md`). Everything in a
  French subtree is in French: titles, descriptions, every card field.
- Plain, direct sentences; present tense. One spelling (British or American) throughout a deck.
- French uses French typography: « guillemets », a non-breaking space before `:`, `;`, `?`, `!`.

## Maths

- Inline maths between single dollars `$...$`, display maths between double dollars `$$...$$`,
  with a blank line before and after a display block. A literal dollar sign is `\$`.
- Macros available everywhere: `\N`, `\Z`, `\Q`, `\R`, `\C`, `\abs{x}`, `\norm{x}`. Numbered
  environments (`\begin{equation}`, `\begin{align}`) work inside `$$...$$`, but numbering rarely
  helps on a card.
- Write the maths a reader would write: `$\frac{1}{2}$`, not `1/2`, in formulas; `$\sin^2 x$`, not
  `$(\sin(x))^2$`.
- Check every formula: a card with a wrong sign teaches the wrong sign.

## Sources and certainty

- A fact that is not standard textbook knowledge (a convention that varies, a recent result, a
  figure) says where it comes from in the explanation.
- **A fact known only from animals says so in the explanation**, in bold, next to the fact, naming the
  animal when it is known: "**In rats**, ...", "**This was shown in mice**: ...". Say it too when the
  evidence is mostly from animals, and add what is known in humans, or that it has not been shown
  in them. The same goes for facts known only from cells in the laboratory. Never let a mechanism
  seen in mice read as a fact about people.
- If you are not sure a card is right, don't write it: tell the user. **Exception**: verbatim facts (see `CLAUDE.md`)
  are written as they are, with a `to_check`, and fact-checked later. The doubts go in the
  `to_check`, not in the card.
