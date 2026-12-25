# Automatic software checks

A card on software can be checked by **running its code**. This carries more weight than reading about it: the program itself answers. A card
checked this way has the label **"Auto software check"** on the site, with what was run, on what, and what it gave, so that a reader can do it
again.

It is separate from fact-checking (`references.md`), which compares a card with published sources. A card can have both.

## When

- **When writing cards on software**: test what they state whenever it is feasible, before or right after storing them. This is an exception to the rule
  of `CLAUDE.md` against running programs.
- **For the existing cards**: when the user asks. `fc_software_candidates` draws cards not checked yet from the subtrees given
  (`root_ids: [209]` is "Computing").

Feasible means: the tool is in the container, or the user agreed to add it; it needs no special equipment (a GPU), no account and no
network service; and it takes seconds, not hours. When it is not, leave the card without the label. Say in the report which cards could not be tested, and why.

## How

1. **Find what the card claims** that a program can show: the value of an expression, an error, the effect of a command, a default. A reason, a
   history or an opinion can't be run: a card that holds nothing else gets no check.
2. **Write a program that would fail if the card were wrong.** Test the limits the card gives, not only its example: a card that says "traps for these two
   cases" needs these two cases *and* a case that must not trap.
3. **Run it in the container**, never on the host: `bin/node`, or `bin/run <command>`, in a folder of its own under `work/`. Nothing destructive, nothing that
   leaves this folder, no network. Read a program taken from elsewhere before running it.
4. **Record it** with `fc_record_software_check`: the `environment` with its versions, the `program` and the `output` exactly as they were, and a `reason` for the
   log: which claim was tested and what the run showed. All of it is published: no path of the user's machine, no name.
5. **When the run contradicts the card**, first make sure that the program tests the right thing, then give the corrected fields in the same call. Both texts go to
   the log. When only a version differs, say so in the card.

**Never record a check that was not run**, nor an output that was guessed, shortened without "[...]" or tidied up. If the main claim of the card was not
tested, don't record a check: a label on a card whose essential claim was not run would mislead.

## Life of a check

- A change of the text of the card makes the label go; it needs a `reason`, and `fc_check` warns until the code is run again or the check is
  forgotten (`fc_reset_software_check`).
- Each check is an entry of the log (`references.md`, "The log"), with the kind `tested`.
- A check holds for the version it was run on. A card that says "since version X" needs a run on X, or must be left without the label.

| tool | input | effect |
|---|---|---|
| `fc_software_candidates` | `root_ids[]`, `count`=10 | random cards whose code was not run, or not since they changed, and how many are left |
| `fc_record_software_check` | `card_id`, `environment`, `program`, `output`, `reason`, `question?`, `short_answer?`, `explanation?` | records the run, and corrects the card when fields are given |
| `fc_reset_software_check` | `ids[]`, `reason` | forgets the checks |
