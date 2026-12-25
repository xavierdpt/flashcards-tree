# Restructuring: everything about a nutrient in one place

Status: **part 1 applied on 2026-12-21; parts 2 and 3 not started.** Start each deck only when the user
asks for it. Ids created in part 1: "Vitamin B12 in the diet and deficiency" 236, "Vitamin B12
supplements" 237, "Forms and doses of vitamin B12 supplements" 238, "Fat-soluble vitamins" 239,
"Vitamins B6, B9 and B12" 240. Three parts:

**Update of 2026-12-25**: outside this plan, iron, magnesium and vitamin D became categories, each with a deck on the
nutrient (diet and biochemistry together) beside its supplements deck: Iron 736 (decks 745 and 225), Magnesium 739 (746 and
224), Vitamin D 740 (747, 229, and the receptor in 748). Selenium (737) and iodine (738) were added, without a
supplements deck. Iron, zinc, selenium and iodine are now under "Trace elements" (735). Cards 1576, 1573, 1603 and 1604 moved from
the supplements decks to the decks on the nutrients. The trees below don't show this. In part 3, vitamin D, magnesium and
iron only need a deck on their biochemistry if one becomes useful; folate, calcium and zinc are unchanged.

- **Part 1** reshapes the tree with the existing cards only: no card is written, reworded or deleted.
- **Part 2** gives every vitamin at least one deck of its own. It needs new cards.
- **Part 3** grows the nutrients, one at a time, to the full model below. It needs new cards.

This replaces the separate `Biochemistry` branch, set up by an earlier plan
(`biochemistry_restructuring.md`, on the `archive` branch).

## The model

The tree is organised **by nutrient**. A vitamin or mineral with enough content is a category:

```
Vitamin or mineral X
├── X in the diet        sources, needs, what it does for the body, deficiency
├── X supplements        forms and their chemistry, doses, safety, evidence, medical use
└── X biochemistry       structure, enzymes, transport, regulation
```

Each of the three is a deck, or a category when one deck is not enough (as for vitamin B12).

### Where a card goes

Sort a card by what it is **about**, not by how much chemistry it contains:

> **Would the question still make sense if supplements didn't exist?**
> No → supplements. Yes → biochemistry if the answer is a molecular mechanism, otherwise diet.

- **The biochemistry of a supplement goes under supplements**, even when it is advanced: the
  reduction of folic acid by DHFR, the stereoisomers of synthetic vitamin E, ferrous and ferric
  salts. The biochemistry deck explains how the nutrient itself works; the supplements deck applies
  that to products. Link the two.
- This replaces the earlier criterion (advanced chemistry always goes to biochemistry), which could
  not place a card that is both advanced chemistry and about a supplement.
- **A card about several nutrients** stays in the general decks (221, 222): 1551, 1556 and 1559 are
  in this case.
- When a card is in doubt, the user decides.

### When a nutrient gets several decks

- A nutrient with little content has **a single deck**, named after it, covering everything.
- It becomes a category when two of its three themes have at least 5 cards each. No deck is created
  for a theme without content.

## Pace: one deck at a time

In parts 2 and 3, the unit of work is **one deck**: a new deck, or an existing deck that receives new
cards. The next deck starts only when the references of the current one are checked and the user asks
for it. For each deck:

1. **Write** its new cards following `writing_style.md`, after searching the tree for duplicates
   (general facts are already in 221 and 222). A card whose content is uncertain is not written, and
   is reported to the user.
2. **Update the tree**: create the deck with its new cards, or add them to the existing deck; move in
   the existing cards that belong there; order the deck from basic to advanced; update titles,
   descriptions, tags and links.
3. **Check the references** of its cards, following `references.md`: draws limited to the deck
   (`fc_source_candidates` with `root_ids`), at most 5 cards checked per draw, evidence searched both
   for and against, then each card confirmed, corrected or deleted. Repeat until no card of the deck is
   left unchecked, apart from those marked "no source" and those without a citable source, which are
   reported to the user.
4. **`fc_check`**: no problem, and no warning on the deck. A deck that lost cards to the
   check may get replacements, checked the same way.
5. **Report** every change with its path, and the verdict of each card.

`references.md` makes fact-checking a separate task, done on request. This plan is that request for
the cards it adds: checking is part of finishing each deck. The cards are still written from knowledge
first, and checked afterwards. Images stay a separate task.

Part 1 adds no card, so it is done in one go.

## Part 1: reshape with the existing cards (done)

### Tree after part 1

```
Flashcards
└── Nutrition (210)
    ├── Supplement forms and absorption (221)                                8
    ├── Interactions of supplements with nutrients and drugs (222)           9
    ├── Vitamins (228)
    │   ├── Fat-soluble vitamins                              (new category)
    │   │   ├── Vitamin D supplements (229)                                  8
    │   │   └── Forms of vitamins A, E and K (232)                          10
    │   ├── Forms of vitamins B1, B3, B6 and C (231)                         9
    │   └── Vitamins B6, B9 and B12                           (new category)
    │       ├── Folate supplements (230)                                     9
    │       └── Vitamin B12 (219)
    │           ├── Vitamin B12 in the diet and deficiency    (new category)
    │           │   ├── Vitamin B12 in the diet (212)                       10
    │           │   └── Causes of vitamin B12 deficiency (217)              10
    │           ├── Vitamin B12 supplements                   (new category)
    │           │   ├── Forms and doses of vitamin B12 supplements (new deck)  5
    │           │   ├── Choosing a vitamin B12 form: the evidence (215)     10
    │           │   └── Routes of administration of vitamin B12 (216)       10
    │           └── Biochemistry of vitamin B12 (233)         (from Biochemistry)
    │               ├── Cobalamin: structure, forms and processing in cells (214)   7
    │               ├── Absorbing vitamin B12 (213, renamed)                 8
    │               └── Inherited disorders of vitamin B12 absorption and metabolism (218)  10
    └── Minerals (223)
        ├── Magnesium supplements (224)                                      9
        ├── Iron supplements (225)                                          10
        ├── Calcium supplements (226)                                        9
        └── Zinc supplements (227)                                           8
```

Deleted once empty: `Biochemistry` (211), "Vitamin chemistry and metabolism" (234) and "Mineral
chemistry and absorption" (235). A Biochemistry branch can come back for subjects that belong to no
single nutrient, such as enzymes or general metabolism.

### Cards to move

Back to the decks they came from:

| from | cards | to | cards afterwards |
|---|---|---|---|
| 235 | 1551 | 221 Supplement forms and absorption | 7 → 8 |
| 235 | 1556, 1559 | 222 Interactions of supplements | 7 → 9 |
| 235 | 1574, 1577 | 225 Iron supplements | 8 → 10 |
| 235 | 1588 | 226 Calcium supplements | 8 → 9 |
| 235 | 1598 | 227 Zinc supplements | 7 → 8 |
| 234 | 1603 | 229 Vitamin D supplements | 7 → 8 |
| 234 | 1609, 1611, 1612, 1617 | 230 Folate supplements | 5 → 9 |
| 234 | 1619 | 231 Forms of vitamins B1, B3, B6 and C | 8 → 9 |
| 234 | 1631, 1632 | 232 Forms of vitamins A, E and K | 8 → 10 |

1588 (vitamin D and calcium transport) and 1603 (activation of vitamin D) are biochemistry by the
test above. They wait in the supplements decks until calcium and vitamin D have a biochemistry deck.

From the B12 biochemistry decks to "Forms and doses of vitamin B12 supplements":

| card | subject | from |
|---|---|---|
| 1504 | where the cyanocobalamin of supplements comes from | 214 |
| 1507 | stability of the forms | 214 |
| 1506 | methylcobalamin supplements are not used directly as a coenzyme | 214 |
| 1496 | share of a large oral dose absorbed by passive diffusion | 213 |
| 1497 | why 1000 µg a day works without intrinsic factor | 213 |

### Steps of part 1

1. `fc_snapshot` with the label `before-nutrient-restructuring`.
2. Move the 15 cards back with `fc_move_cards` (`dry_run` first), then restore the order of the nine
   decks with `fc_order_cards`: it was simply the order of the card ids.
3. Remove the two links between 219 and 233: a node cannot link to its own ancestor. Move 233 under
   219, which then has 5 children.
4. `fc_split_node` on 219 with two groups: "Vitamin B12 in the diet and deficiency" (212, 217) and
   "Vitamin B12 supplements" (215, 216). 219 then has 3 children.
5. Create "Forms and doses of vitamin B12 supplements" under "Vitamin B12 supplements", with its tags,
   and move the five cards in.
6. `fc_split_node` on 228 with two groups: "Fat-soluble vitamins" (229, 232) and "Vitamins B6, B9 and
   B12" (219, 230). 231 stays directly under 228, which then has 3 children.
7. Delete 234 and 235, then 211 (`fc_delete_node`). This drops the 18 links between those two decks
   and the supplement decks, which have no use once the cards are back.
8. Rename 213 to "Absorbing vitamin B12". Update the descriptions:
   - 210 and 219 no longer send the reader to Biochemistry; 219 says how its three parts divide the
     subject;
   - 225, 226, 227, 229 and 230 get back the text they had before their cards left, from the snapshot
     `before-biochemistry-restructuring`;
   - 213, 214, 228 and 233 match what they now hold.
9. Links: link the new B12 deck with 213 and 214 (the mechanisms behind it) and with 215 and 216.
   Correct the notes of existing links that mention what has moved, such as 216 → 213 ("the passive
   absorption behind high oral doses").
10. Update `fatty_acids.md`: the chemistry and metabolism of fatty acids go under `Fatty acids`, not
    under `Biochemistry` (section "Where it would go" and question 2).
11. `fc_check`: no problem, no warning. Compare with the snapshot: same card texts, citations,
    fact-check verdicts and image marks; of the old links, only the 20 above are missing and only the
    notes corrected in step 9 differ. Report every change with its path.

## Part 2: at least one deck per vitamin

There are 13 vitamins. B12, folate (B9) and D have a deck or category of their own, seven share the
decks 231 and 232, and three have no card at all (B2, B5, B7).

### Tree after part 2

```
Vitamins (228)
├── Fat-soluble vitamins
│   ├── Vitamin A                             (232, renamed)
│   ├── Vitamin D supplements (229)
│   ├── Vitamin E                             (new deck)
│   └── Vitamin K                             (new deck)
├── Vitamin C                                 (231, renamed)
├── B vitamins of energy metabolism           (new category)
│   ├── Vitamin B1 (thiamine)                 (new deck)
│   ├── Vitamin B2 (riboflavin)               (new deck)
│   ├── Vitamin B3 (niacin)                   (new deck)
│   ├── Vitamin B5 (pantothenic acid)         (new deck)
│   └── Vitamin B7 (biotin)                   (new deck)
└── Vitamins B6, B9 and B12
    ├── Vitamin B6                            (new deck)
    ├── Folate supplements (230)
    └── Vitamin B12 (219)
```

- A category holds at most 5 children, hence the groups. B6, B9 and B12 go together because all three
  are needed to process homocysteine. The five others are grouped for their role as coenzymes in
  energy metabolism. "Vitamins" keeps one free slot.
- 229 and 230 keep their titles: they are the supplements decks of vitamin D and folate, whose other
  decks come in part 3.

### New cards per vitamin

| vitamin | existing cards | count | new cards to reach 10 |
|---|---|---|---|
| A | 1627, 1628, 1629, 1630 | 4 | 6 |
| C | 1623, 1624, 1625, 1626 | 4 | 6 |
| E | 1631, 1632, 1633 | 3 | 7 |
| K | 1634, 1635, 1636 | 3 | 7 |
| B1 | 1618 | 1 | 9 |
| B2 | none | 0 | 10 |
| B3 | 1619, 1620 | 2 | 8 |
| B5 | none | 0 | 10 |
| B6 | 1621, 1622 | 2 | 8 |
| B7 | none | 0 | 10 |

Total: **81 new cards** for full decks of 10. The minimum without a size warning (5 cards per deck)
is 31. Vitamins D, B9 and B12 need none in this part.

The existing cards are nearly all about supplements, so the new ones cover the two other themes: diet
(role in the body, foods, needs, deficiency such as scurvy, beriberi, pellagra or night blindness) and
the main biochemistry (coenzyme form, key enzymes). When a vitamin has little to say, its deck stays
below 10 rather than being padded.

### Order of work

`fc_snapshot` with the label `before-one-deck-per-vitamin` first. Then one row at a time, as described
in "Pace"; the user can change the order. The shared decks are emptied one vitamin at a time, and
renamed when a single vitamin is left.

| step | deck | existing cards moved in | effect on the shared decks |
|---|---|---|---|
| 1 | Vitamin E, new, under "Fat-soluble vitamins" | 1631, 1632, 1633 | 232: 10 → 7 |
| 2 | Vitamin K, new, same category | 1634, 1635, 1636 | 232: 7 → 4 |
| 3 | Vitamin A: 232 renamed, new cards added | none | 232 becomes Vitamin A |
| 4 | Vitamin B6, new, under "Vitamins B6, B9 and B12" | 1621, 1622 | 231: 9 → 7 |
| 5 | Vitamin B1, new, under "B vitamins of energy metabolism", created just before | 1618 | 231: 7 → 6 |
| 6 | Vitamin B3, new, same category | 1619, 1620 | 231: 6 → 4 |
| 7 | Vitamin C: 231 renamed, new cards added | none | 231 becomes Vitamin C |
| 8 | Vitamin B2, new, under "B vitamins of energy metabolism" | none | none |
| 9 | Vitamin B5, new, same category | none | none |
| 10 | Vitamin B7, new, same category | none | none |

After steps 2 and 6, the shared deck has 4 cards, so `fc_check` gives a size warning until the next
step fills it. This is expected.

Links to add on the way: between B6, B9 and B12 (homocysteine), and from 222 to vitamin K (warfarin).

## Part 3: growing a nutrient to the full model

On request, one nutrient at a time, and within it one deck at a time (see "Pace"). Those with a supplements deck are the natural first ones, since
only the diet and biochemistry decks are missing: about 20 new cards each for full decks.

| nutrient | supplements deck | existing cards for the other decks |
|---|---|---|
| Vitamin D | 229 | biochemistry: 1603; diet: 1604 (status test) |
| Folate | 230 | none |
| Magnesium | 224 | diet: 1573 (drugs that lower magnesium) |
| Iron | 225 | biochemistry: 1576 (heme and non-heme iron) |
| Calcium | 226 | biochemistry: 1588; diet: 1592 (prebiotic fibre and absorption) |
| Zinc | 227 | diet: 1595 (phytate) |

The vitamins given a single deck in part 2 follow the same path when they have enough content.

Steps, for a nutrient X whose deck is D in the group G:

1. `fc_snapshot`.
2. Create the category X. If G is full (the energy metabolism group has 5 children), create it under a
   category with a free slot, such as "Vitamins", move D into it, which frees a slot in G, then move X
   into G. Otherwise create it directly in G.
3. D becomes the supplements deck of X. Create the diet deck, then the biochemistry deck, each as a
   separate unit of work with its references checked, and move in the existing cards that belong there.
4. Link the biochemistry deck and the supplements deck, both ways.
5. `fc_check`, then report every change with its path.

## To confirm before starting

1. **Number of new cards in part 2.** Proposed: about 10 per deck (up to 81), fewer when a vitamin has
   little to say.
2. **Cards in doubt** (they only matter in part 3, once a nutrient has several decks):
   - 1576, heme and non-heme iron: biochemistry (proposed) or diet;
   - 1613, MTHFR variant and methylfolate: supplements (proposed) or biochemistry;
   - 1623, fraction of vitamin C absorbed as the dose rises: supplements (proposed) or biochemistry;
   - 1630, beta-carotene and skin colour: diet (proposed) or supplements;
   - 1635, how long MK-7 stays in the blood: biochemistry (proposed) or supplements.

When parts 1 and 2 are done, this file is retired to the `archive` branch, unless part 3 is under way.
