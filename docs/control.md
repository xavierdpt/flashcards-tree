# How changes are controlled and logged

> The AI cannot edit the cards freely: it goes through tools that check each change, refuse some, and keep a log of the fact-checking.

## Tools instead of free editing

An AI that edits a file directly can change more than it was asked to: rewrite a sentence in passing, drop a source, or call a card
checked when it is not. To limit this, Claude does not edit the cards directly. It uses a set of tools made for this site, through a
standard called MCP (Model Context Protocol). Each tool does one thing, such as changing a card, citing a source or recording the result of a
check, and the rules are enforced by the database behind them.

For example:

- a card **cannot be called checked** without at least one source that supports or nuances it;
- the last source that supports a checked card **cannot be removed**;
- a quote is **refused** when its words are not found in the text of the source;
- a verbatim fact **can never be changed**, only assessed;
- the text of a checked card cannot be changed, nor its check cancelled, **without giving a reason**.

When the text of a checked card changes, its check no longer counts: the label "To be fact-checked" comes back until the new text is
checked.

## The log

The [fact-checking log](log.html) shows what the checks found and changed. It has an entry for:

| Entry | When |
|---|---|
| **Confirmed**, **Corrected** | A card was checked, with the sources and the reason |
| **Text changed** | A checked card was edited, and its new text is not checked yet |
| **Sources changed** | A source was added to a checked card, removed from it, or given another position |
| **To be checked again** | A check was cancelled |
| **Deleted** | A card that was being checked, or was checked, was deleted |
| **Verbatim fact assessed** | The evidence on a fact was summed up |

The entries are written by the database itself, at the moment of the change, with the text before and after. The AI gives the reason, but it
does not decide what is logged. Under the references of a card, "History of the checks" shows its own entries.

The changes can be displayed in three ways: the old and the new text one above the other, side by side, or together with the old words
struck through. Your choice is remembered.

The last 1,000 entries are published. The whole log has a limited size, and the oldest entries are removed when it is full.

The entries marked **illustrative** are older than the log. They were rebuilt from the history of the project to show what the log looks like,
and are less complete than the others.

## What this does not do

The tools control **how** a card is changed, not whether the change is right. The AI can still give a bad reason, or read a source wrongly, and the
log will record it faithfully. That is its use: a wrong decision leaves a trace that you can read, and
[tell us about](marks.md#telling-us).

These rules also limit mistakes more than they prevent a deliberate bypass: whoever holds the files of the project can always change them
by other means.
