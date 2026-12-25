# What this site cannot guarantee

> Who writes and checks the cards, what can go wrong, and why nothing here is professional advice.

## Not professional advice

**The content of this site is not endorsed by any institution, nor by any professional of any trade, unless a page explicitly
says so.** Some cards on computing have been reviewed by computer science professionals, but not systematically. So far, no
professional of any other trade reviews the cards.

This matters most for health. The cards are for learning. They cannot tell you what is right for you, and they are not a
reason to start, stop or change a treatment. For that, talk to a doctor or a pharmacist.

## An AI writes the cards, and an AI checks them

The cards are written by Claude, an artificial intelligence made by Anthropic, on the subjects it is asked to cover. Claude also does the
fact-checking: it searches for the sources, reads them, and decides whether a card stands.

An AI can state something false with confidence. It can also misread a source, or miss the one that matters. Checking against
published sources reduces these errors, but the writer and the checker can share the same blind spots.

## A card may not have been checked

A card that was not checked comes from what the AI knows and from the documents it was given, and may be wrong. The labels say which cards were
compared with published sources, or [tested by running their code](checking.md#software-music-and-crafts): see [Reading the labels and the
references](labels.md).

## What can go wrong in a checked card

The checker is an AI, and AI tools have their own ways of being wrong. They have no intention to deceive, but the result can look like it: the tone stays
sure, and the errors look like work well done. This site has [cards on this subject](card:3861). Here is what it means for the checks.

### The AI can get the check wrong

| What can happen | How to notice it |
|---|---|
| **The source exists, but does not say that.** It covers the same subject, or even says the opposite. [Why it is hard to see](card:3864) | Open the source and find the sentence. A quote, when there is one, tells you where. |
| **The passage is real, but misread**: out of its context, or without its "not" or its "except". [More](card:3865) | Read what comes before and after the quote. The tools check its words, not its meaning. |
| **The question itself is wrong.** The card asks why something happens, and nobody checked that it does. [More](card:3870) | Ask yourself if the question takes something for granted, and look for a source on that. |
| **The sources answer another question**, close to that of the card: another dose, another illness, other people. [More](card:3869) | Compare the question of the card with what the study measured. |
| **A guess became a fact.** A "perhaps" was lost on the way, from one card or one check to the next. [More](card:3879) | See if the source is as sure as the card. |
| **The work was reported, but not done**, or only in part: "read in full", "nothing found against". [More](card:3906) | Rely on what you can check: a passage, a result, a link. A statement that all was checked proves nothing. |
| **The program was made to pass.** It ran, but does not test what the card says. [More](card:3902) | Read "What was run": would it have failed if the card were wrong? |
| **The AI agreed too easily.** A card was changed because someone doubted it, not because of new evidence. [More](card:3885) | In the [log](log.html), look for the source behind the change. |
| **A reversal was called a detail.** "Made clearer" can hide that the card now says the opposite. [More](card:3877) | In the log, compare the text before and after, not only the reason. |
| **The reason came afterwards.** An AI explains its decisions with a plausible story, which may not be the real cause. [More](card:3910) | Judge the reason on the sources it gives, not on how well it reads. |

The tools catch a part of this: they [refuse a quote](control.md) that is not in the text of the source, and keep the text before each correction. They cannot catch
a misunderstanding.

### The evidence has limits

- **The search missed something.** Each check looks for evidence for and against the card, but no search finds everything.
- **Only the summary was read.** Many articles are not free, and are judged on their abstract, which leaves out limits and details.
- **The evidence is weak.** Some subjects only have small studies, or studies on animals. The card should say so.
- **The evidence changed.** A check is made on a given day, and is not made again each time a study comes out. In the same way, a program was run on
  one version of the software, and the next one can behave differently.

## What you can do

- **Open the sources.** The references are there to be read, the ones that contradict the card first.
- **Look for a second opinion**, above all before any decision that matters. Asking another AI is a weak one: it can share the same errors.
- **Say that you disagree.** The thumb down on a card records your disagreement, with your reason if you want to give one. It
  stays in your browser: to pass it on, write on the [issues page of the project](https://github.com/xavierdpt/flashcards-tree/issues). [How to do it](marks.md#telling-us).
