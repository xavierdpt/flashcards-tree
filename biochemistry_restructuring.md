# Restructuring: nutrition and biochemistry

Status: **applied on 2026-12-21.** Of the cards in doubt, 1598 moved to "Mineral chemistry and
absorption" (7 cards, leaving 7 in zinc, 227) and the other seven stayed, as proposed. New ids: category 233,
vitamin deck 234, mineral deck 235. The rest of this file is the plan as written before that.

## The problem

- `Biochemistry` (211) holds only two decks, both on vitamin B12. It looks like a B12 annex.
- `Nutrition` (210) holds cards on transporters, enzymes, receptors and stereochemistry, which are
  biochemistry. They are scattered in decks about supplements.

Emptying Biochemistry into Nutrition would fix the first point and worsen the second. The plan does
the opposite: Biochemistry becomes a real branch covering several vitamins and minerals.

## Where a card goes

**A card goes to Biochemistry when answering its question requires advanced chemistry knowledge**:
enzymes and the reactions they catalyse, transport proteins, receptors, regulatory hormones, redox
states, stereochemistry, molecular structure. This holds even when the question sounds practical.

Everything else stays in Nutrition: what to take, how much, when, effects on people, trials, safety
limits, and explanations that need only basic chemistry (dissolving, acid and base, osmosis).

When a card is in doubt, the user decides.

Two B12 decks are placed as a whole, by decision of the user: absorption (213) and inherited
disorders (218) both go under Biochemistry.

## Target tree

```
Flashcards
├── Nutrition (210)
│   ├── Vitamin B12 (219)
│   │   ├── Vitamin B12 in the diet (212)                               10
│   │   ├── Causes of vitamin B12 deficiency (217)                      10
│   │   ├── Choosing a vitamin B12 form: the evidence (215)             10
│   │   └── Routes of administration of vitamin B12 (216)               10
│   └── Vitamin and mineral supplements (220)          same decks, fewer cards
└── Biochemistry (211)
    ├── Biochemistry of vitamin B12                    (new category)
    │   ├── Cobalamin: structure, forms and processing in cells (214)   10
    │   ├── Absorbing vitamin B12 from food and supplements (213)       10  moved from 219
    │   └── Inherited disorders of B12 absorption and metabolism (218)  10
    ├── Vitamin chemistry and metabolism               (new deck)        8
    └── Mineral chemistry and absorption               (new deck)        6
```

Biochemistry keeps 2 free slots, for instance for fatty acid metabolism (see `fatty_acids.md`).

## Cards to move

**To "Mineral chemistry and absorption"** (6 cards)

| card | subject | from |
|---|---|---|
| 1551 | structure of an amino acid chelate | 221 |
| 1556 | vitamin C reduces ferric to ferrous iron | 222 |
| 1559 | zinc induces metallothionein, which traps copper | 222 |
| 1574 | the transporter DMT1 carries ferrous iron | 225 |
| 1577 | hepcidin and alternate-day dosing | 225 |
| 1588 | calcitriol and active calcium transport | 226 |

**To "Vitamin chemistry and metabolism"** (8 cards)

| card | subject | from |
|---|---|---|
| 1603 | the two hydroxylations that activate vitamin D | 229 |
| 1609 | structure of folic acid and of food folates | 230 |
| 1611 | reduction of folic acid by DHFR | 230 |
| 1612 | methylfolate needs neither DHFR nor MTHFR | 230 |
| 1617 | folinic acid bypasses DHFR | 230 |
| 1619 | nicotinic acid, GPR109A and flushing | 231 |
| 1631 | stereoisomers of vitamin E | 232 |
| 1632 | activity of the vitamin E stereoisomers | 232 |

## Cards in doubt

They stay where they are until the user decides. The counts in this plan assume that none moves.

| card | subject | deck | proposal | reason |
|---|---|---|---|---|
| 1598 | zinc acetate binds zinc weakly and frees more ions | 227 | move | the answer rests on the stability of metal complexes |
| 1613 | MTHFR variant and the choice of methylfolate | 230 | stay | half enzyme, half clinical outcome; moving it leaves 4 cards in 230 (warning) |
| 1576 | heme and non-heme iron absorption | 225 | stay | "a separate route" and percentages, no mechanism asked |
| 1560 | antibiotics bind metal ions | 222 | stay | a drug interaction; forming an insoluble complex is fairly basic |
| 1604 | which blood test measures vitamin D | 229 | stay | names two metabolites, but the question is about testing |
| 1484 | vitamin B12 is a coenzyme | 212 | stay | overview card of its deck; the detail is already in 214 |
| 1512 | why "the active form" is a wrong claim for methylcobalamin | 215 | stay | needs the chemistry of 214, but is the core of the evidence deck |
| 1537 | nitrous oxide oxidises the cobalt of B12 | 217 | stay | advanced chemistry, but one of the causes of deficiency |

The three B12 decks under Biochemistry already have 10 cards each: moving 1484, 1512 or 1537 there
puts a deck above 10 (warning).

## Deck sizes afterwards

| deck | before | after |
|---|---|---|
| Supplement forms and absorption (221) | 8 | 7 |
| Interactions of supplements with nutrients and drugs (222) | 9 | 7 |
| Iron supplements (225) | 10 | 8 |
| Calcium supplements (226) | 9 | 8 |
| Vitamin D supplements (229) | 8 | 7 |
| Folate supplements (230) | 9 | 5 |
| Forms of vitamins B1, B3, B6 and C (231) | 9 | 8 |
| Forms of vitamins A, E and K (232) | 10 | 8 |

Magnesium (224) and zinc (227) don't change. Every deck stays between 5 and 10 cards, so `fc_check`
gives no warning. Decks below the target of 10 are accepted: no new card is written to fill them.

## Steps

1. `fc_snapshot` with the label `before-biochemistry-restructuring`.
2. Create the category "Biochemistry of vitamin B12" under 211; move 214, 213 and 218 into it.
3. Create the two new decks under 211, with their tags and descriptions, reusing existing tags
   (`biochemistry`, `absorption`, `vitamins`, `minerals`, `iron`, ...).
4. Move the cards with `fc_move_cards` (`dry_run` first), then order them in the new decks. Card ids
   don't change. Check on one card that its citations and fact-check verdict followed it.
5. Reread the cards left behind: if one relied on a moved card, note it and fix the wording.
6. Update the descriptions of 210, 211, 219 and of every deck that lost cards (225 announces "how the
   body limits iron uptake", 229 "how vitamin D is activated", 230 "metabolism"), and the tags of 213
   (add `biochemistry`) and of any deck whose tags no longer fit.
7. Links: existing ones follow the nodes. Add links, with a note, between each new deck and the
   supplement decks its cards came from, and between 219 and "Biochemistry of vitamin B12".
8. `fc_check`: no problem, and no warning on the decks touched. Report every change with its path.

When this is done, this file is retired to the `archive` branch.

## Decisions

1. B12 absorption (213) and inherited disorders (218) go under Biochemistry.
2. The criterion is whether the answer requires advanced chemistry knowledge; in doubt, ask.
3. Smaller decks are fine; no new cards.

The proposals under "Cards in doubt" were accepted.
