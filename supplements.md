# Proposal: vitamin and mineral supplements

Status: **proposal, nothing written to the database yet.** To review before it goes in.

Scope, as agreed: the most well-known facts on vitamin and mineral supplements, focused on the
**forms** a nutrient comes in and the **mechanisms** behind their differences (solubility,
transporters, regulation, action in the gut), plus important interactions, safety limits and drug
interactions. Probiotics and prebiotics are only mentioned where they relate to a nutrient. No
buying advice. Depth comparable to the B12 work is left for later.

Each deck lists its sources at the end, then notes. Every point flagged in the first draft has
been checked on the web: corrected where the sources say otherwise, removed where nothing
confirmed it. Points first written from textbook knowledge have been checked too.

## 1. Changes to the tree

`Nutrition` (id 210) already has 5 children (the five vitamin B12 decks), so it is full.

1. `fc_snapshot` label `before-supplements`.
2. `fc_split_node` on Nutrition (210) with one group **Vitamin B12** holding decks 212, 213, 215,
   216, 217. Nutrition goes from 5 children to 1.
3. Create under Nutrition the category **Vitamin and mineral supplements**, holding:

```
Flashcards > Nutrition
├── Vitamin B12                                   (new category, the 5 existing decks)
└── Vitamin and mineral supplements               (new category)
    ├── Supplement forms and absorption           (deck, 8 cards)
    ├── Interactions of supplements with nutrients and drugs  (deck, 9 cards)
    ├── Mineral supplements                       (category)
    │   ├── Magnesium supplements                 (deck, 9 cards)
    │   ├── Iron supplements                      (deck, 10 cards)
    │   ├── Calcium supplements                   (deck, 9 cards)
    │   └── Zinc supplements                      (deck, 8 cards)
    └── Vitamin supplements                       (category)
        ├── Vitamin D supplements                 (deck, 8 cards)
        ├── Folate supplements                    (deck, 9 cards)
        ├── Forms of vitamins B1, B3, B6 and C    (deck, 9 cards)
        └── Forms of vitamins A, E and K          (deck, 10 cards)
```

88 cards in 10 decks, and 3 new categories. The Biochemistry category (B12 biochemistry) is not touched.

Later, when other vitamins reach the B12 depth, `Vitamin B12` and new per-vitamin categories can
be grouped under a `Vitamins` category; not done now (it would be a level with a single child).

**Links** (with notes):

- Supplement forms and absorption → Absorbing vitamin B12 from food and supplements (213):
  "a worked case of absorption limits and saturable uptake for one vitamin".
- Vitamin supplements → Choosing a vitamin B12 form: the evidence (215): "how to judge claims
  that one form of a vitamin is better than another".
- Folate supplements → Vitamin B12 (new category): "folic acid can mask a B12 deficiency; the
  two vitamins share the methionine cycle".
- Interactions of supplements with nutrients and drugs → Causes of vitamin B12 deficiency (217):
  "drugs that lower B12 absorption, the same kind of interaction for another vitamin".

**Descriptions**

- Vitamin B12: "Vitamin B12 in the diet and as a supplement: absorption, forms, routes of
  administration and causes of deficiency."
- Vitamin and mineral supplements: "The forms in which vitamins and minerals are sold, why the
  form changes how much is absorbed or where it acts, and the interactions and safety limits that
  matter. General decks first, then one deck per nutrient."
- Mineral supplements: "One deck per mineral whose supplements come in several chemical forms."
- Vitamin supplements: "One deck per vitamin, or group of vitamins, whose supplements come in
  several forms. Vitamin B12 has its own category."
- Nutrition (restated at the split): "Nutrients in the diet and as supplements."

---

## 2. Deck: Supplement forms and absorption

- Tags: `nutrition`, `dietary-supplements`, `absorption`, `bioavailability`, `minerals`, `vitamins`
- Description: "General principles of how the chemical form and the formulation of a vitamin or
  mineral supplement change how much is absorbed, and where it acts. No prerequisites."

### Card 1

**Question:** A supplement label reads "Magnesium 300 mg (as magnesium oxide)". Is 300 mg the
weight of magnesium oxide or of magnesium?

**Short answer:** Of magnesium: labels give the elemental amount, the weight of the mineral itself.

**Explanation:** A mineral is sold as a compound (a salt, an oxide, a chelate) and the rest of the
molecule adds weight. Magnesium oxide is about 60% magnesium by weight ($\frac{24.3}{40.3}$), so
300 mg of magnesium needs about 500 mg of magnesium oxide. In the United States, the Supplement
Facts panel must declare the elemental amount. The share of the mineral in the compound differs a
lot between forms, which is why tablets of "light" forms (citrate, glycinate) are larger or more
numerous for the same dose.

### Card 2

**Question:** What does the bioavailability of a nutrient in a supplement mean?

**Short answer:** The fraction of the dose that is absorbed and becomes available for use or
storage in the body.

**Explanation:** Two supplements with the same elemental amount can deliver very different amounts
to the body. Bioavailability depends on the form (how well it dissolves, which transporter takes
it), on the meal it is taken with, on the dose (absorption is often saturable), and on the
person (their stores, their stomach acid, their gut).

### Card 3

**Question:** Why do minerals in insoluble forms, such as oxides, tend to be absorbed less well
than soluble salts?

**Short answer:** Minerals are absorbed as dissolved ions; an insoluble form must first be
dissolved, by stomach acid, and part of it never is.

**Explanation:** Intestinal transporters take up ions in solution. Water-soluble salts (citrates,
chlorides, sulfates) dissolve readily; oxides and carbonates dissolve only in acid, so their
absorption depends on the stomach, and falls when stomach acid is low (older age, acid-reducing
drugs) or when taken fasting. What is not dissolved and absorbed passes on through the gut.

### Card 4

**Question:** What is a mineral amino acid chelate, such as magnesium or iron bisglycinate?

**Short answer:** A mineral ion bound in a ring structure to amino acids; a bisglycinate has two
glycine molecules per mineral ion.

**Explanation:** The claimed advantages are that the chelate stays soluble in the intestine and
that the bound mineral is shielded from dietary inhibitors such as phytate, and some chelates are
better tolerated than salts. Some studies find better absorption for some chelates, others none;
the claim, made mostly by manufacturers, that chelates cross the gut wall intact through peptide
transporters has not been shown in human studies. Judge each chelate by its own data.

### Card 5

**Question:** Why can splitting a large dose of a supplement into smaller doses increase the
total amount absorbed?

**Short answer:** Absorption often goes through transporters that saturate: above a certain dose,
the fraction absorbed falls.

**Explanation:** Calcium is an example: absorption per dose is best at about 500 mg of elemental
calcium or less. Vitamin C is another: about 70 to 90% is absorbed at intakes of 30 to 180 mg a
day, but 50% or less above 1 g. Iron is a special case: a large dose also triggers a hormone,
hepcidin, that lowers absorption for about a day.

### Card 6

**Question:** Why should supplements of vitamins A, D, E and K be taken with a meal containing
fat?

**Short answer:** They are fat-soluble: they are absorbed together with dietary fat, dissolved in
the micelles that bile forms during fat digestion.

**Explanation:** Fat in the meal triggers the release of bile, whose micelles carry fat-soluble
vitamins to the intestinal wall. Some absorption still happens without fat (the NIH notes this for
vitamin D), but less. Water-soluble vitamins (B vitamins, vitamin C) do not need fat.

### Card 7

**Question:** Why does the fraction of a mineral absorbed often depend more on the person's
status than on the form taken?

**Short answer:** The body regulates absorption of several minerals to its needs: it absorbs more
when stores are low and less when they are full.

**Explanation:** Iron is the clearest case: the liver hormone hepcidin rises when iron stores are
full and blocks iron export from intestinal cells. Calcium absorption rises when intake is low,
through vitamin D's active form. So a comparison of forms only means something between people of
similar status, and a deficient person absorbs any reasonable form better than a replete one.

### Card 8

**Question:** Give an example of a mineral supplement form whose poor absorption is the purpose of
the product.

**Short answer:** Magnesium oxide or magnesium sulfate used as a laxative: the unabsorbed magnesium
draws water into the gut.

**Explanation:** Magnesium salts that stay in the gut lumen raise its osmotic pressure, so water
moves into the intestine and softens the stool. The same property that makes magnesium oxide a
poor source of magnesium makes it an effective osmotic laxative. Large doses of unabsorbed
vitamin C also cause osmotic diarrhoea, but there it is a side effect.

### Sources

- NIH ODS, Magnesium fact sheet (elemental labelling): https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/
- Calcium dose dependency, Heaney et al. 1988: https://pubmed.ncbi.nlm.nih.gov/3213620/
- Vitamin C absorption, Principles of Nutritional Assessment: https://med.libretexts.org/Bookshelves/Nutrition/Principles_of_Nutritional_Assessment_3e_(Gibson_et_al.)/17:_Vitamin_C_(Chapater_19)/17.03:_Absorption_and_metabolism_of_vitamin_C_(19.3)
- NIH ODS, Vitamin D fact sheet (fat and absorption): https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/
- Chelates, ConsumerLab summary: https://www.consumerlab.com/answers/are-supplements-with-amino-acid-chelated-minerals-better-than-those-with-other-forms-of-minerals/amino_acid_mineral_chelates/
- Magnesium oxide as laxative, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC7911806

Notes:
- Liposomes and slow-release formulations were removed from this deck, as agreed: they are
  taught in the vitamin C deck and the iron deck.

---

## 3. Deck: Interactions of supplements with nutrients and drugs

- Tags: `nutrition`, `dietary-supplements`, `drug-interactions`, `absorption`, `minerals`, `vitamins`
- Description: "The best-known interactions of vitamin and mineral supplements with each other,
  with food and with drugs, and why they happen. Assumes the general principles of absorption."

### Card 1

**Question:** Why does vitamin C increase the absorption of non-heme iron?

**Short answer:** It reduces ferric iron (Fe³⁺) to ferrous iron (Fe²⁺), the form the intestinal
transporter takes up, and keeps iron soluble.

**Explanation:** Non-heme iron, from plants and most supplements, enters intestinal cells through
the transporter DMT1, which carries Fe²⁺. Ferric iron is insoluble at the pH of the intestine;
ascorbic acid reduces it and binds it in a soluble complex. This is why vitamin C taken with a
plant-based meal or an iron supplement improves iron uptake. It has little effect on heme iron,
which is absorbed by another route.

### Card 2

**Question:** Why are iron and calcium supplements best taken at different times?

**Short answer:** Calcium lowers iron absorption when both are taken together.

**Explanation:** In single-meal studies by Hallberg and colleagues (1991), 165 mg of calcium, as
milk, cheese or calcium chloride, cut iron absorption by 50 to 60%, and the effect grew with the
dose up to 300 mg. Unlike tea or phytate, calcium also reduced heme iron absorption, which suggests
it acts on the transfer of iron through the intestinal cell. Over many meals the effect is smaller,
but taking the two supplements at different meals avoids it.

### Card 3

**Question:** Which common drinks and food components inhibit non-heme iron absorption?

**Short answer:** Tea and coffee (polyphenols) and phytate (in whole grains and legumes).

**Explanation:** In a 1983 study, a cup of coffee with a meal cut iron absorption by 39%, a cup of
tea by 64%; other studies found black tea inhibiting by up to 79 to 94%. Phytate binds iron and
zinc in insoluble complexes. Heme iron is hardly affected by these inhibitors, and enhancers such
as vitamin C or meat in the same meal largely offset them. Iron supplements are therefore best
taken apart from tea and coffee.

### Card 4

**Question:** How does long-term high-dose zinc cause copper deficiency?

**Short answer:** Zinc induces metallothionein in intestinal cells; this protein binds copper more
tightly than zinc and traps it in the cells, which are shed with it.

**Explanation:** Copper bound to metallothionein never reaches the blood and is lost when the
intestinal cells are shed into the gut. Intakes of 50 mg of zinc a day or more for weeks can
interfere with copper status; long-term intake above the adult upper limit (40 mg/day) can cause
deficiency, with anaemia, low white cell counts and nerve damage. The same mechanism is used on
purpose: zinc treats Wilson's disease, a copper overload disorder.

### Card 5

**Question:** Why should tetracycline and fluoroquinolone antibiotics not be taken at the same time
as calcium, iron, magnesium or zinc?

**Short answer:** These antibiotics bind polyvalent metal ions into insoluble complexes, so both
the drug and the mineral are poorly absorbed.

**Explanation:** The drop in antibiotic levels can reach 50 to 90% for some combinations, enough
to make the treatment fail. Antacids containing aluminium or magnesium, and dairy products, have
the same effect. NHS Scotland advises taking the antibiotic at least 2 hours before or after these
products; leaflets for individual drugs sometimes give longer intervals.

### Card 6

**Question:** Why should levothyroxine (thyroid hormone) be taken several hours apart from iron or
calcium supplements?

**Short answer:** Iron and calcium bind levothyroxine in the gut and reduce its absorption.

**Explanation:** In a 2000 study (Singh et al.), patients on stable levothyroxine who added
1,200 mg of calcium as carbonate saw their TSH rise, then fall back when the calcium was stopped;
a later study measured a 20 to 25% drop in absorption with several calcium salts. Ferrous sulfate
has a similar effect. Because the dose is adjusted precisely to blood tests, any change in
absorption shifts thyroid status. Advice ranges from 2 to 4 hours apart.

### Card 7

**Question:** Why must oral bisphosphonates (such as alendronate) be taken on an empty stomach,
away from mineral supplements?

**Short answer:** Their absorption is already very low, and calcium, iron or magnesium in the gut
bind them and reduce it further.

**Explanation:** Alendronate, used for osteoporosis, is taken on waking with a full glass of
plain water (not mineral water, milk or coffee), at least 30 minutes before food, drinks, other
drugs or calcium supplements. People taking bisphosphonates are often also told to take calcium,
which must then be taken at another time of day.

### Card 8

**Question:** How does long-term suppression of stomach acid, for instance by proton pump
inhibitors (PPIs), affect the absorption of calcium carbonate and of non-heme iron?

**Short answer:** It reduces both: calcium carbonate needs acid to dissolve, and acid helps keep
non-heme iron soluble and in the absorbable ferrous form.

**Explanation:** This is why calcium citrate, which dissolves without acid, is often suggested
for people on PPIs, although no study has compared the two forms directly in PPI users. Taking
calcium carbonate with a meal also helps, since people with no stomach acid absorbed it normally
with breakfast. Long-term acid suppression also lowers vitamin B12 absorption from food, and PPIs
can lower blood magnesium.

### Card 9

**Question:** Why can extra vitamin C be harmful for a person with hereditary haemochromatosis?

**Short answer:** Vitamin C increases iron absorption, and haemochromatosis already causes iron
overload.

**Explanation:** In haemochromatosis, hepcidin is too low and the gut absorbs too much iron.
Vitamin C, by keeping iron in the absorbable ferrous form, adds to the overload. The MSD Manual
notes that intakes above 2 g a day may promote iron overload in people with haemochromatosis or
thalassaemia.

### Sources

- Iron absorption review (enhancers and inhibitors): https://pubmed.ncbi.nlm.nih.gov/11029010/
- Calcium and iron absorption, Hallberg et al.: https://pubmed.ncbi.nlm.nih.gov/1600930/
- Coffee and iron, Morck et al. 1983: https://pubmed.ncbi.nlm.nih.gov/6402915/
- Polyphenol beverages and iron, Hurrell et al. 1999: https://pubmed.ncbi.nlm.nih.gov/10999016/
- Zinc and copper, Linus Pauling Institute: https://lpi.oregonstate.edu/mic/minerals/zinc
- Tetracyclines and fluoroquinolones, NHS Scotland: https://rightdecisions.scot.nhs.uk/media/2bee2jgi/tetracycline-and-fluoroquinolone-nteractions-reducing-antibiotic-treatment-failure-20230426.pdf
- Hallberg et al. 1991, calcium and heme and non-heme iron: https://research.chalmers.se/en/publication/173580
- Zinc acetate for Wilson's disease (EMA, Wilzin): https://www.ema.europa.eu/en/medicines/human/EPAR/wilzin
- Singh et al. 2000, calcium carbonate and levothyroxine: https://pubmed.ncbi.nlm.nih.gov/10838651/
- Levothyroxine interactions review: https://www.pharmacytimes.com/view/drugs-affecting-levothyroxine-absorption
- Alendronate, Mayo Clinic: https://www.mayoclinic.org/drugs-supplements/alendronate-oral-route/proper-use/DRG-20061571 ; Royal Osteoporosis Society, https://theros.org.uk/information-and-support/osteoporosis/treatment/alendronate/
- Calcium citrate vs carbonate in PPI users, AAFP letters: https://www.aafp.org/pubs/afp/issues/2009/0115/p83.html
- Vitamin C toxicity, MSD Manual: https://www.msdmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/vitamin-c-toxicity

Notes:
- Checked: calcium inhibits heme iron too (Hallberg 1991, 1993); the levothyroxine figures (Singh
  2000; 20 to 25% in a later study); the alendronate instructions; zinc acetate for Wilson's disease
  (approved by the FDA and the EMA, works through metallothionein).
- Card 8 was refocused on stomach acid; the PPI and magnesium warning stays in the magnesium deck
  only.

---

## 4. Deck: Magnesium supplements

- Tags: `nutrition`, `dietary-supplements`, `magnesium`, `minerals`, `bioavailability`, `laxatives`
- Description: "The forms of magnesium in supplements and laxatives, how they differ in absorption
  and action, and the safety limit. Assumes the general principles of absorption."

### Card 1

**Question:** Which forms of magnesium are reported to be absorbed better than magnesium oxide and
magnesium sulfate?

**Short answer:** The aspartate, citrate, lactate and chloride forms.

**Explanation:** This is the summary given by the NIH Office of Dietary Supplements, which notes
that it rests on small studies. These forms are soluble in water; magnesium oxide is not. In a
2003 randomised trial, magnesium citrate and an amino acid chelate raised magnesium levels more
than magnesium oxide, which did no better than placebo.

### Card 2

**Question:** Magnesium oxide is about 60% magnesium by weight, far more than magnesium citrate.
Does that make it a better source of magnesium?

**Short answer:** No: much more magnesium per tablet, but a smaller fraction of it is absorbed.

**Explanation:** The elemental content says how much magnesium the tablet holds, not how much the
body takes up. Magnesium oxide is cheap and compact, which explains its wide use, but it is
insoluble in water and dissolves only partly in stomach acid. What stays undissolved passes
through the gut, where it acts as a laxative.

### Card 3

**Question:** How does magnesium oxide work as a laxative?

**Short answer:** The magnesium that is not absorbed keeps water in the intestine by osmosis,
which softens the stool and speeds transit.

**Explanation:** In the stomach, part of the oxide reacts with acid to form soluble salts
(sources describe magnesium chloride, then bicarbonate and carbonate further down). The magnesium
ions not absorbed raise the osmotic pressure of the intestinal contents, and water moves into the
lumen. Magnesium sulfate (Epsom salt), magnesium hydroxide and magnesium citrate in large doses are
used as laxatives in the same way.

### Card 4

**Question:** Why is magnesium hydroxide (milk of magnesia) both an antacid and a laxative?

**Short answer:** As a base it neutralises stomach acid; the magnesium that is then not absorbed
acts as an osmotic laxative.

**Explanation:** The hydroxide reacts with hydrochloric acid in the stomach ($\mathrm{Mg(OH)_2 +
2\,HCl \to MgCl_2 + 2\,H_2O}$), which relieves heartburn. At higher doses, the magnesium left in
the gut draws water in. Which effect dominates depends on the dose.

### Card 5

**Question:** What is usually the first sign that a person takes too much magnesium from
supplements?

**Short answer:** Diarrhoea, often with nausea and abdominal cramps.

**Explanation:** Absorption of magnesium is limited, so a large dose leaves unabsorbed magnesium in
the gut, which acts as an osmotic laxative. The adult upper limit for supplemental magnesium was
set on this effect. In people with healthy kidneys, diarrhoea comes long before dangerous blood
levels.

### Card 6

**Question:** What is the adult upper limit for magnesium in the United States, and what does it
count?

**Short answer:** 350 mg a day, counting only magnesium from supplements and medicines, not from
food.

**Explanation:** Magnesium from food does not cause the osmotic diarrhoea that the limit protects
against. This is why, for adults, the upper limit can be lower than the recommended intake
(310 to 420 mg a day): the recommendation counts all sources, the limit only supplements. Magnesium
laxatives used under medical advice exceed it on purpose.

### Card 7

**Question:** Who is at risk of dangerously high blood magnesium from magnesium supplements or
laxatives?

**Short answer:** People with poor kidney function, because the kidneys are the route that removes
excess magnesium.

**Explanation:** Hypermagnesaemia occurs mainly in acute or chronic kidney disease. In a Japanese
study of 193 people taking magnesium oxide daily for constipation, the only factor significantly
linked to hypermagnesaemia was advanced chronic kidney disease (grade 4). As levels rise, muscle
weakness, low blood pressure and loss of tendon reflexes appear; at very high levels, breathing
depression and cardiac arrest.

### Card 8

**Question:** What is magnesium glycinate, and what is claimed for it compared with magnesium
oxide?

**Short answer:** Magnesium chelated with glycine; it is claimed to be better absorbed and to have
less laxative effect.

**Explanation:** As a chelate, it stays soluble and does not rely on stomach acid. Direct human
comparisons of magnesium glycinate itself are few: the trials usually cited tested a generic
"amino acid chelate". The lower laxative effect is plausible (less unabsorbed magnesium) but rests
mainly on manufacturers' claims.

### Card 9

**Question:** Which commonly prescribed drugs can cause low blood magnesium when taken for more
than a year?

**Short answer:** Proton pump inhibitors (PPIs), such as omeprazole.

**Explanation:** The FDA issued a warning in 2011: prolonged use of prescription PPIs, in most
cases more than a year, may cause hypomagnesaemia, probably by reducing intestinal absorption. In
about a quarter of the cases reviewed, magnesium supplements alone did not correct it and the PPI
had to be stopped. The FDA advised checking magnesium in patients also taking diuretics or digoxin.
Observational studies since then give mixed estimates of the risk.

### Sources

- NIH ODS Magnesium fact sheet: https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/
- Walker et al. 2003, citrate vs chelate vs oxide: https://pubmed.ncbi.nlm.nih.gov/14596323/
- Magnesium oxide laxative mechanism, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC7911806
- Hypermagnesaemia with daily magnesium oxide: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6667383/
- Hypermagnesaemia, StatPearls: https://www.ncbi.nlm.nih.gov/books/NBK549811/
- Hypermagnesaemia, MSD Manual: https://www.msdmanuals.com/professional/endocrine-and-metabolic-disorders/electrolyte-disorders/hypermagnesemia
- FDA PPI communication: https://www.fda.gov/Drugs/DrugSafety/ucm245011.htm ; summary, https://www.drugs.com/fda/proton-pump-inhibitor-ppis-safety-communication-low-magnesium-levels-can-associated-long-term-12913.html

Notes:
- The card on magnesium and antibiotics was removed: the same fact is in the interactions deck,
  which covers all the minerals concerned.
- Checked: the symptoms of hypermagnesaemia (MSD Manual); the FDA's quarter of cases needing the
  PPI stopped, and its advice for patients on diuretics or digoxin.

---

## 5. Deck: Iron supplements

- Tags: `nutrition`, `dietary-supplements`, `iron`, `minerals`, `bioavailability`, `gut-microbiota`
- Description: "The forms of iron in supplements, why they differ in absorption and tolerance,
  how the body limits iron uptake, and what unabsorbed iron does in the gut. Assumes the general
  principles of absorption."

### Card 1

**Question:** Why are oral iron supplements usually ferrous (Fe²⁺) salts rather than ferric
(Fe³⁺) compounds?

**Short answer:** The intestinal iron transporter DMT1 carries ferrous iron; ferric iron must
first be reduced, and it is poorly soluble at intestinal pH.

**Explanation:** On the surface of duodenal cells, a reductase (duodenal cytochrome b) converts
Fe³⁺ to Fe²⁺, which DMT1 then takes in. Ferric salts precipitate as the pH rises from stomach to
intestine. Ferrous sulfate, fumarate and gluconate are the standard forms in trials and
guidelines. Some newer ferric compounds (such as ferric maltol) are designed to work around this.

### Card 2

**Question:** What is the approximate elemental iron content of ferrous sulfate, ferrous fumarate
and ferrous gluconate?

**Short answer:** About 20%, 33% and 12% respectively.

**Explanation:** These figures are for the usual hydrated forms (ferrous sulfate heptahydrate,
$\frac{55.8}{278} \approx 20\%$; dried ferrous sulfate is about 30%). A 200 mg ferrous sulfate
tablet therefore gives about 65 mg of iron at most, and a 300 mg ferrous gluconate tablet about
35 mg. Doses in guidelines and studies are given as elemental iron.

### Card 3

**Question:** How does heme iron differ from non-heme iron in absorption?

**Short answer:** Heme iron is absorbed intact by a separate route, more efficiently (about 25%
versus 17% or less), and is hardly affected by the rest of the meal.

**Explanation:** Heme iron, from meat and fish, is taken up as the whole heme molecule; the iron is
released inside the intestinal cell. Non-heme iron, from plants and most supplements, goes through
DMT1, and its absorption depends heavily on enhancers (vitamin C, meat) and inhibitors (tea,
coffee, phytate, calcium). Heme iron polypeptide supplements exist but are much less common than
ferrous salts.

### Card 4

**Question:** Why can taking an iron supplement every other day give better absorption per dose
than taking it every day?

**Short answer:** A dose of about 60 mg or more raises hepcidin for about 24 hours, which lowers
absorption of a dose taken the next day.

**Explanation:** Hepcidin, a liver hormone, blocks ferroportin, the channel that exports iron from
intestinal cells into the blood. In studies by Stoffel and colleagues with iron isotopes, women
with iron deficiency absorbed about 22% of the dose on alternate days versus about 16% on
consecutive days (2017), and 40 to 50% more in anaemic women (2020). These were small trials;
long-term clinical outcomes are still being studied.

### Card 5

**Question:** What is ferrous bisglycinate, and how does it compare with ferrous sulfate?

**Short answer:** Iron chelated with two glycine molecules; in pregnant women it raised
haemoglobin somewhat more and caused fewer digestive side effects, but evidence elsewhere is
limited.

**Explanation:** As a chelate, it is less exposed to inhibitors such as phytate. A 2023
meta-analysis of randomised trials (Fischer et al.) found, in pregnant women, higher haemoglobin
after 4 to 20 weeks and about a third of the rate of gastrointestinal side effects compared with
other iron supplements. In children it found no difference. The authors call for trials in other
groups. Much of the publicity around the study came from a supplier of the chelate.

### Card 6

**Question:** Iron oxide appears on the ingredient lists of many tablets. Is it a source of iron?

**Short answer:** No: iron oxides are virtually not absorbed; they are colourants (E172) in tablet
coatings.

**Explanation:** The WHO and FAO expert committee on food additives (JECFA) describes iron oxides
and ferric hydroxide as virtually non-absorbable sources of iron, which is also why their margin of
safety as colourants is wide. Iron oxide in a supplement colours the coating or the capsule; the
iron that counts is the one named in the Supplement Facts panel.

### Card 7

**Question:** Why do iron supplements often cause gastrointestinal side effects such as nausea and
constipation?

**Short answer:** Most of the iron is not absorbed; unabsorbed iron irritates the gut lining and
changes the gut flora.

**Explanation:** Even a good salt is absorbed at a few to around 20% of the dose, so most of it
passes through the gut. Higher doses give more side effects without much more absorption (because
of saturation and hepcidin). This is one argument for lower or alternate-day doses, and for taking
iron with food when it is not tolerated fasting, at the price of lower absorption.

### Card 8

**Question:** How can unabsorbed iron from supplements affect the gut microbiota, and how did
prebiotics change this in trials in infants?

**Short answer:** It feeds iron-dependent pathogens in the colon; adding galacto-oligosaccharides
(a prebiotic) reduced this effect and increased iron absorption.

**Explanation:** Many enteropathogens need iron to grow, while beneficial bifidobacteria need
little. In a 2017 trial in Kenyan infants (Paganini et al.), iron micronutrient powders increased
pathogens and gut inflammation; adding 7.5 g of galacto-oligosaccharides (GOS) mitigated most of
these effects. A later trial found that GOS/FOS added to iron-fortified cereal also raised iron
absorption. These trials are small and in infants exposed to many infections; not every study finds
adverse effects of iron on the gut.

### Card 9

**Question:** What warning do iron-containing supplements carry in the United States, and why?

**Short answer:** That accidental overdose of iron is a leading cause of fatal poisoning in
children under 6.

**Explanation:** The FDA required this label warning in 1997 for solid oral products. Between 1986
and the mid-1990s, poison centres received more than 110,000 reports of young children swallowing
iron tablets, and more than 35 died. Iron is toxic in overdose because the body has no way to
excrete excess iron: it damages the gut, the liver and the circulation.

### Card 10

**Question:** Why do modified-release (slow-release) iron tablets cause fewer side effects but work
less well?

**Short answer:** They release much of the iron past the duodenum, where iron is mainly absorbed,
so less iron irritates the stomach and less is absorbed.

**Explanation:** The British National Formulary, as cited in reviews, says modified-release iron
has no therapeutic advantage and should not be used; NHS formularies repeat this. A laboratory study
of UK products found that modified-release tablets dissolved slowly and gave uniformly low iron
uptake compared with conventional tablets.

### Sources

- Iron content of oral preparations (J Nutr 2023 table): https://pmc.ncbi.nlm.nih.gov/articles/PMC10797550/table/tbl3
- Heme and non-heme absorption, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC10939879/
- Stoffel 2017, Lancet Haematol (alternate day): https://rdm.ox.ac.uk/publications/1803725
- Stoffel 2020, Haematologica: https://pubmed.ncbi.nlm.nih.gov/31413088/
- Moretti 2015, hepcidin and dosing: https://pubmed.ncbi.nlm.nih.gov/26289639/
- Fischer et al. 2023, ferrous bisglycinate meta-analysis: https://pmc.ncbi.nlm.nih.gov/articles/PMC10331582
- Dcytb and DMT1, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC4425144
- Iron oxides, JECFA: https://inchem.org/documents/jecfa/jecmono/v06je23.htm
- Paganini et al. 2017, Gut: https://gut.bmj.com/content/66/11/1956.full
- Mikulic et al., GOS/FOS and iron absorption: https://pmc.ncbi.nlm.nih.gov/articles/PMC10884607/
- FDA iron warning label guidance: https://www.fda.gov/regulatory-information/search-fda-guidance-documents/small-entity-compliance-guide-label-warning-statements-iron-containing-supplements-and-drugs
- FDA 1997 rule: https://www.govinfo.gov/content/pkg/FR-1997-01-15/html/97-947.htm
- Modified-release iron: Stoffel et al. review citing the BNF, https://pmc.ncbi.nlm.nih.gov/articles/PMC5701707/ ; Caco-2 study of UK products, https://pmc.ncbi.nlm.nih.gov/articles/PMC3867244 ; NHS Scotland formulary, https://rightdecisions.scot.nhs.uk/nhsl-medicines-guidance/joint-adult-formulary/chapter-9-nutrition-and-blood/anaemias-and-some-other-blood-disorders/iron-deficiency-anaemias

Notes:
- Card 5 now rests on the primary meta-analysis (Fischer 2023); the 18 mg vs 60 mg trial, found
  only in a commercial guide, was dropped.
- The BNF text itself could not be read; card 10 rests on two sources quoting it and on a lab study.
- Checked: duodenal cytochrome b reduces Fe³⁺ for DMT1 (card 1); iron balance is controlled at
  uptake, not by excretion (card 9).

---

## 6. Deck: Calcium supplements

- Tags: `nutrition`, `dietary-supplements`, `calcium`, `minerals`, `bioavailability`, `prebiotics`
- Description: "Calcium carbonate and calcium citrate, how stomach acid, dose and vitamin D change
  their absorption, and the safety limits. Assumes the general principles of absorption."

### Card 1

**Question:** What fraction of calcium carbonate and of calcium citrate is elemental calcium?

**Short answer:** About 40% for calcium carbonate and about 21% for calcium citrate.

**Explanation:** Carbonate: $\frac{40.1}{100.1} \approx 40\%$. Calcium citrate is usually the
tetrahydrate, 21% calcium; the anhydrous form is about 24%, which is why sources give both
figures. So the same dose of calcium needs roughly twice as much citrate, in bigger or more
tablets.

### Card 2

**Question:** Why should calcium carbonate be taken with a meal?

**Short answer:** It dissolves only in acid, and eating stimulates stomach acid.

**Explanation:** In a 1985 study (Recker), people without stomach acid (achlorhydria) absorbed
only about 4% of calcium carbonate taken fasting, against 45% for calcium citrate; taken with a
breakfast, carbonate was absorbed normally. In people with normal acid, the two forms did not
differ significantly when fasting.

### Card 3

**Question:** Which form of calcium supplement does not depend on stomach acid, and so can be taken
with or without food?

**Short answer:** Calcium citrate.

**Explanation:** Calcium citrate is soluble without acid, so it is the form usually suggested for
people with low stomach acid, including older adults and people taking acid-reducing drugs. No
study has compared the two forms directly in people taking PPIs, and citrate costs more per mg of
calcium.

### Card 4

**Question:** What is the largest dose of elemental calcium usually recommended at one time, and
why?

**Short answer:** About 500 mg; above that, the fraction absorbed falls.

**Explanation:** Active calcium transport in the intestine saturates. A 1988 study comparing
carbonate and citrate found 500 mg to be the best single dose for either salt. A daily total above
500 mg is best split into two or more doses.

### Card 5

**Question:** How does vitamin D increase calcium absorption?

**Short answer:** Its active form, calcitriol, increases the proteins of active calcium transport
in the intestinal cells.

**Explanation:** Calcitriol (1,25-dihydroxyvitamin D) acts on the vitamin D receptor in intestinal
cells and increases the calcium channel at the surface (TRPV6), the calcium-binding protein inside
the cell (calbindin) and the pump that exports calcium into the blood. This active route through
the cells matters most when calcium intake is low; with adequate intake, more calcium passes
passively between the cells. Knockout studies in mice suggest other channels can stand in for
TRPV6, so the model is still being refined.

### Card 6

**Question:** What are the US upper limits for calcium in adults?

**Short answer:** 2,500 mg a day from 19 to 50 years, 2,000 mg a day from 51 years, counting food
and supplements.

**Explanation:** Unlike magnesium, the calcium limit counts all sources. Most people reach their
recommended intake (1,000 to 1,200 mg) partly from food, so supplements are meant to fill the gap,
not to provide the whole amount.

### Card 7

**Question:** What did the Women's Health Initiative trial find about calcium plus vitamin D
supplements and kidney stones?

**Short answer:** A 17% higher risk of kidney stones in the supplement group.

**Explanation:** About 36,000 postmenopausal women took 1,000 mg of calcium (as carbonate) with
400 IU of vitamin D3 a day, or a placebo, for about 7 years: 449 women reported stones in the
supplement group against 381 on placebo (hazard ratio 1.17). Calcium from food, by contrast, was
linked with fewer stones in the Nurses' Health Study (1997), probably because calcium eaten with a
meal binds oxalate in the gut; supplements, often taken between meals, do not.

### Card 8

**Question:** Why does calcium carbonate commonly cause belching and bloating?

**Short answer:** It reacts with stomach acid and releases carbon dioxide gas.

**Explanation:**

$$\mathrm{CaCO_3 + 2\,HCl \to CaCl_2 + H_2O + CO_2}$$

The same reaction makes calcium carbonate an antacid. Calcium carbonate is also the form most
often linked with constipation and other digestive complaints; switching to calcium citrate, whose
side effects are usually milder, is a common remedy. In a review of randomised trials, digestive
side effects were reported by 14.1% of people on calcium against 10.0% on placebo.

### Card 9

**Question:** How did inulin-type fructans (a prebiotic) affect calcium absorption in a one-year
trial in adolescents?

**Short answer:** They increased calcium absorption and bone mineral density compared with
placebo.

**Explanation:** In Abrams et al. 2005, pubertal adolescents taking 8 g a day of a mix of short-
and long-chain inulin-type fructans absorbed more calcium (about 8.5 percentage points more at 8
weeks, 5.9 at one year) and gained more bone mineral. The proposed mechanism is fermentation of the
fibre in the colon, which lowers pH and makes calcium more soluble there. Results in other studies
are mixed, and oligofructose alone had no significant effect in an earlier trial.

### Sources

- Calcium carbonate and citrate content, AAFP: https://www.aafp.org/pubs/afp/issues/2000/1015/p1895.html
- Recker 1985, NEJM (achlorhydria): https://www.osti.gov/biblio/5012897
- Heaney et al. 1988, dose dependency: https://pubmed.ncbi.nlm.nih.gov/3213620/
- Heaney et al. 1999, carbonate with food: https://pubmed.ncbi.nlm.nih.gov/10367025/
- Calcium citrate in PPI users, AAFP letters: https://www.aafp.org/pubs/afp/issues/2009/0115/p83.html
- NIH ODS Calcium fact sheet (upper limits): https://ods.od.nih.gov/factsheets/Calcium-Consumer/
- Jackson et al. 2006, WHI: https://experts.arizona.edu/en/publications/calcium-plus-vitamin-d-supplementation-and-the-risk-of-fractures/ ; follow-up analysis, https://pubmed.ncbi.nlm.nih.gov/21525191/
- Intestinal calcium transport, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC4476875 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC3339283
- Calcium carbonate side effects, AAFP: https://www.aafp.org/pubs/afp/issues/2000/1015/p1895.html ; antacid chemistry, https://pmc.ncbi.nlm.nih.gov/articles/PMC8966100
- Curhan et al. 1997, dietary and supplemental calcium and stones: https://pubmed.ncbi.nlm.nih.gov/9092314/
- Abrams et al. 2005: https://pubmed.ncbi.nlm.nih.gov/16087995/ ; earlier trial, https://pubmed.ncbi.nlm.nih.gov/12088517/

Notes:
- Checked: Abrams 2005 (PubMed 16087995, Am J Clin Nutr 82:471); dietary calcium and fewer stones
  (Curhan 1997, which found supplements linked with more stones, RR 1.20; a later cohort of younger
  women found no link for supplements).
- Checked and corrected: card 5 (TRPV6, calbindin, PMCA1b; the claim that without vitamin D
  "only much less efficient passive absorption remains" was replaced: with adequate intake the
  paracellular route carries most calcium, and knockout studies challenge the classic model);
  card 8 (CO2 from the reaction with acid; "calcium slows bowel transit" was removed as an
  unconfirmed mechanism, and the card now asks about belching and bloating).

---

## 7. Deck: Zinc supplements

- Tags: `nutrition`, `dietary-supplements`, `zinc`, `minerals`, `bioavailability`, `copper`
- Description: "The forms of zinc in supplements and lozenges, what limits zinc absorption, and the
  risks of excess. Assumes the general principles of absorption."

### Card 1

**Question:** What is known about differences in absorption between zinc sulfate, zinc acetate and
zinc gluconate?

**Short answer:** No clear difference: the NIH says it is not clear whether one form is better.

**Explanation:** These are the common soluble forms in supplements. Zinc citrate and zinc
bisglycinate are also sold. The one form for which a lower absorption has been measured is zinc
oxide (next card).

### Card 2

**Question:** How did zinc oxide compare with zinc citrate and zinc gluconate in a 2014 absorption
study?

**Short answer:** About 50% of zinc oxide was absorbed, against about 61% for the citrate and the
gluconate.

**Explanation:** Wegmüller et al. gave 15 healthy adults 10 mg of zinc from each form, fasting,
and measured absorption with isotopes. Zinc oxide is insoluble in water, and three participants
absorbed little or none of it. The study was funded by a producer of zinc citrate: the data are
plausible, but the sample is small.

### Card 3

**Question:** Which component of plant foods most reduces zinc absorption?

**Short answer:** Phytate (phytic acid), found in whole grains, legumes and seeds.

**Explanation:** Phytate binds zinc in insoluble complexes that the human gut cannot break down.
This is why vegetarians are advised that they may need more zinc than meat-eaters. Taking a zinc
supplement away from phytate-rich meals improves its absorption.

### Card 4

**Question:** What is the adult upper limit for zinc in the United States, and what effect was it
based on?

**Short answer:** 40 mg a day from all sources, based on the reduction of copper status.

**Explanation:** The limit was set on a decrease in a copper-dependent enzyme (copper-zinc
superoxide dismutase in red blood cells). It does not apply to people taking higher doses under
medical supervision. Supplements of 50 mg or more taken for weeks can interfere with copper.

### Card 5

**Question:** What are the signs of copper deficiency caused by excess zinc?

**Short answer:** Anaemia, low white blood cell counts, and nerve damage that can be permanent.

**Explanation:** Zinc induces metallothionein in intestinal cells, which traps copper. Cases have
come from long-term high-dose zinc supplements, and from denture creams that contained zinc, used
in large amounts. Copper supplements correct the blood signs, but the damage to the spinal cord and
nerves (myeloneuropathy) improves only partly, or not at all, which is why early detection matters.

### Card 6

**Question:** Why are zinc lozenges for the common cold often made with zinc acetate rather than
zinc gluconate?

**Short answer:** Acetate binds zinc weakly, so the lozenge releases more free zinc ions in the
mouth and throat.

**Explanation:** The hypothesis is that free zinc ions act locally on the viruses or the throat
lining. In a 2017 meta-analysis (Hemilä), acetate lozenges shortened colds by 40% and gluconate
lozenges by 28%, a difference that was not significant. Some lozenges contain citric acid, which
binds zinc tightly. Later trials gave mixed results, and guidelines do not currently recommend zinc
lozenges.

### Card 7

**Question:** Why did the FDA warn in 2009 against certain zinc nasal gels and sprays for colds?

**Short answer:** They were linked to loss of the sense of smell (anosmia), sometimes permanent.

**Explanation:** The FDA had received more than 130 reports of anosmia linked to three Zicam
intranasal products and told consumers to stop using them. The warning did not concern zinc
tablets or lozenges taken by mouth. The manufacturer disputed the causal link.

### Card 8

**Question:** Why do zinc supplements often cause nausea, and how is it reduced?

**Short answer:** Zinc irritates the stomach, especially on an empty stomach; taking it with food
reduces nausea, at some cost in absorption.

**Explanation:** Absorption is best fasting and away from phytate, but tolerance is better with
food. A meal low in phytate (not mainly whole grains or legumes) is a compromise.

### Sources

- NIH ODS Zinc fact sheet: https://ods.od.nih.gov/factsheets/Zinc-Consumer/
- Wegmüller et al. 2014: https://pubmed.ncbi.nlm.nih.gov/24259556/
- Zinc and copper, Linus Pauling Institute: https://lpi.oregonstate.edu/mic/minerals/zinc
- Zinc upper limit, IOM (DRI): https://www.ncbi.nlm.nih.gov/books/NBK222317/
- Hemilä 2017, acetate vs gluconate lozenges: https://pmc.ncbi.nlm.nih.gov/articles/PMC5418896
- FDA 2009 Zicam warning (archived): https://webarchive.library.unt.edu/web/20090807210616/http://www.fda.gov/ForConsumers/ConsumerUpdates/ucm166931.htm
- Denture cream and copper deficiency: Nations et al. 2008, https://pubmed.ncbi.nlm.nih.gov/18525032/ ; British Dental Journal 2011, https://www.nature.com/articles/sj.bdj.2011.428
- Zinc side effects, Mayo Clinic: https://www.mayoclinic.org/drugs-supplements-zinc/art-20366112

Notes:
- Checked: denture cream cases and limited neurological recovery (case series only); nausea on an
  empty stomach (Mayo Clinic).
- 8 cards: short of the 10 target but within the tolerated range.

---

## 8. Deck: Vitamin D supplements

- Tags: `nutrition`, `dietary-supplements`, `vitamin-d`, `vitamins`, `fat-soluble-vitamins`
- Description: "Vitamin D2 and D3, how vitamin D is activated and measured, how to take it, and the
  safety limits. Assumes the general principles of absorption."

### Card 1

**Question:** What are the two forms of vitamin D in supplements, and where do they come from?

**Short answer:** Vitamin D2 (ergocalciferol), from UV-irradiated yeast or fungi, and vitamin D3
(cholecalciferol), the form the skin makes, usually from lanolin.

**Explanation:** D3 is made industrially by UV irradiation of 7-dehydrocholesterol extracted from
lanolin (sheep's wool grease); vegan D3 is extracted from lichen. D2 comes from ergosterol in
fungi. Both must be activated in the body.

### Card 2

**Question:** Which raises blood 25-hydroxyvitamin D more, vitamin D2 or D3, and when is the
difference largest?

**Short answer:** D3; the difference is clearest with large, infrequent (bolus) doses.

**Explanation:** A 2012 meta-analysis (Tripkovic et al.) found D3 more effective overall, with a
significant difference for bolus doses but not for daily doses. A later analysis of daily dosing
found D2 raised levels about 40% less than D3, though the difference was not significant in people
with a BMI above 25. One explanation is that D2 and its metabolites are cleared faster.

### Card 3

**Question:** Name the two steps that turn vitamin D into its active hormone, and where they
happen.

**Short answer:** Hydroxylation in the liver to 25-hydroxyvitamin D (calcidiol), then in the kidney
to 1,25-dihydroxyvitamin D (calcitriol).

**Explanation:** Vitamin D from the skin, food or supplements is biologically inert. The liver step
is loosely regulated, so calcidiol reflects supply. The kidney step is tightly regulated by
parathyroid hormone, calcium and phosphate, so calcitriol is kept in a narrow range.

### Card 4

**Question:** Which blood test measures vitamin D status, and why not the active hormone?

**Short answer:** Serum 25-hydroxyvitamin D; calcitriol lasts only hours in the blood and is held
steady by hormonal regulation until deficiency is severe.

**Explanation:** 25-hydroxyvitamin D has a half-life of about 2 to 3 weeks and reflects the
combined supply from skin, food and supplements. Calcitriol has a half-life of hours and its level
is kept in range by parathyroid hormone, calcium and phosphate: when 25-hydroxyvitamin D falls,
parathyroid hormone rises and stimulates the kidney enzyme that makes calcitriol. Guidelines
recommend measuring 25-hydroxyvitamin D; calcitriol is measured only in a few conditions, such as
severe kidney disease.

### Card 5

**Question:** Should vitamin D supplements be taken with food?

**Short answer:** Yes, preferably with a meal containing fat, which improves absorption; some is
absorbed even without fat.

**Explanation:** Vitamin D is fat-soluble and absorbed with the micelles formed during fat
digestion. The NIH notes that fat in the gut enhances vitamin D absorption, but that some vitamin D
is absorbed without it, and that neither ageing nor obesity alters absorption from the gut.

### Card 6

**Question:** What is the adult upper limit for vitamin D in the United States, in micrograms and
international units?

**Short answer:** 100 µg (4,000 IU) a day.

**Explanation:** 1 µg of vitamin D equals 40 IU. The limit counts all sources but sun exposure.
Doses above it are sometimes prescribed for a limited time to correct a deficiency, under medical
supervision.

### Card 7

**Question:** What is the main danger of vitamin D toxicity, and why can't sun exposure cause it?

**Short answer:** Hypercalcaemia (high blood calcium); in the skin, excess sunlight degrades the
vitamin D precursors instead of making more vitamin D.

**Explanation:** Too much vitamin D raises calcium absorption and release from bone; high calcium
causes nausea, confusion, kidney stones, kidney damage and heart rhythm problems. Toxicity comes
from supplements in very high doses. In the skin, prolonged UV exposure turns previtamin D3 into
inactive isomers (lumisterol, tachysterol) instead of vitamin D3, which caps production.

### Card 8

**Question:** What did a trial giving older women a single yearly dose of 500,000 IU of vitamin D3
find?

**Short answer:** More falls and more fractures than with placebo.

**Explanation:** In the Vital D trial (Sanders et al., JAMA 2010), 2,256 women aged 70 or more
received the dose each autumn or winter for 3 to 5 years. Falls were 15% more frequent and
fractures 26% more frequent in the vitamin D group. The cause is unknown; the authors suggested the
high peak, or the fall that follows it. Very large, infrequent doses are now avoided.

### Sources

- NIH ODS Vitamin D fact sheet: https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/
- Tripkovic et al. 2012: https://pmc.ncbi.nlm.nih.gov/articles/PMC3349454/
- Daily-dose D2 vs D3 analysis (Adv Nutr): https://pubmed.ncbi.nlm.nih.gov/37865222/
- Sanders et al. 2010: https://pubmed.ncbi.nlm.nih.gov/20460620/
- 1,25(OH)2D as a marker, half-lives: https://pmc.ncbi.nlm.nih.gov/articles/PMC5889008 ; PTH and CYP27B1, https://pmc.ncbi.nlm.nih.gov/articles/PMC5436758
- Vitamin D upper limit, IOM 2011: https://www.nationalacademies.org/read/13050/chapter/8
- 7-dehydrocholesterol, lanolin and lichen: https://en.wikipedia.org/wiki/7-Dehydrocholesterol
- Skin photochemistry and self-limitation (Holick 1981, via review): https://pmc.ncbi.nlm.nih.gov/articles/PMC3897598/

Notes:
- Checked: lanolin and lichen as D3 sources; the 100 µg (4,000 IU) limit (IOM 2011); calcitriol
  regulated by PTH, calcium and phosphate (NIH); previtamin D3 turning into lumisterol and
  tachysterol under prolonged sun, which prevents intoxication (Holick 1981).
- Checked and corrected, card 4: PTH stimulates the kidney enzyme (CYP27B1) when 25(OH)D falls;
  calcitriol has a half-life of hours and only falls in severe deficiency. My claim that it can
  "even rise" in deficiency was not confirmed and was removed.
- Magnesium as a cofactor of vitamin D activation was left out: not confirmed.
- Vitamin D with K2 for "directing calcium to bones" was left out: marketing claim with weak
  evidence.

---

## 9. Deck: Folate supplements

- Tags: `nutrition`, `dietary-supplements`, `folate`, `folic-acid`, `vitamins`, `vitamin-b12`
- Description: "Folic acid, food folates and methylfolate: how they differ in absorption and
  metabolism, and the safety concerns of high folic acid intake. Assumes the general principles of
  absorption."

### Card 1

**Question:** How does folic acid differ from the folates found in food?

**Short answer:** Folic acid is the synthetic, fully oxidised, single-glutamate form; food folates
are reduced forms, mostly with a chain of several glutamates.

**Explanation:** Folic acid is stable, which is why it is used in supplements and fortified foods.
Food folates are fragile (destroyed by heat and light), and their glutamate tail must be cut by an
intestinal enzyme before absorption. "Folate" is the general name for the whole family.

### Card 2

**Question:** How bioavailable is folic acid compared with food folate, and what unit accounts for
the difference?

**Short answer:** Folic acid: about 100% fasting and at least 85% with food; food folate: about
50%. Intake is counted in dietary folate equivalents (DFE).

**Explanation:** 1 µg DFE = 1 µg food folate = 0.6 µg folic acid with food = 0.5 µg folic acid
fasting. So:

$$\text{µg DFE} = \text{µg food folate} + 1.7 \times \text{µg folic acid}$$

The factor 1.7 is $\frac{1}{0.6}$, which corresponds to folic acid with food being 1.7 times as
available as food folate ($\frac{85\%}{50\%}$).

### Card 3

**Question:** What must happen to folic acid before the body can use it, and why does unmetabolised
folic acid appear in the blood?

**Short answer:** It must be reduced by dihydrofolate reductase (DHFR), which is slow in humans;
high doses overwhelm it and folic acid circulates unchanged.

**Explanation:** DHFR reduces folic acid to dihydrofolate, then tetrahydrofolate, which enters the
folate cycle. Human liver DHFR activity is low and variable, so doses of a few hundred micrograms
or more lead to unmetabolised folic acid in the blood. A US national survey (NHANES 2007-2008)
found it in nearly all serum samples, at higher levels in supplement users. Whether it has harmful
effects is not established.

### Card 4

**Question:** What is L-methylfolate (5-methyltetrahydrofolate), and why is it sold as a
supplement?

**Short answer:** The main form of folate in the blood; it needs neither DHFR nor MTHFR, so it is
used directly.

**Explanation:** Its advantages are that it does not produce unmetabolised folic acid and does
not depend on enzymes that some people have in less active variants. It is more expensive than
folic acid, and it has not been tested for the prevention of neural tube defects.

### Card 5

**Question:** What does the common MTHFR C677T variant change, and does it justify methylfolate
over folic acid?

**Short answer:** It lowers the activity of the enzyme that makes methylfolate; no study shows
better clinical outcomes with methylfolate in carriers.

**Explanation:** MTHFR (methylenetetrahydrofolate reductase) converts 5,10-methylene-THF to
5-methyl-THF. The variant enzyme is heat-sensitive; in people with two copies (TT), estimates of
the remaining activity range from about 35 to 60% depending on the assay. Heterozygotes are
generally considered of no clinical significance, and good riboflavin status offsets the effect in
TT carriers. The variant is common: claims that it makes folic acid dangerous are not supported.

### Card 6

**Question:** Which form of folate has been proven to prevent neural tube defects, and in what
amount?

**Short answer:** Folic acid, 400 to 800 µg a day, from at least a month before conception through
the first two to three months of pregnancy.

**Explanation:** This is the US Preventive Services Task Force recommendation (grade A, 2023) for
anyone who could become pregnant. The trials and the fortification programmes that cut neural tube
defects (spina bifida, anencephaly) used folic acid. Methylfolate raises blood folate too, but it
has not been tested in trials for this outcome.

### Card 7

**Question:** How can high doses of folic acid hide a vitamin B12 deficiency?

**Short answer:** Folic acid corrects the anaemia of B12 deficiency, but not the nerve damage,
which progresses unnoticed.

**Explanation:** Both vitamins are needed to make DNA in dividing blood cells; B12 deficiency traps
folate in the methyl form, so extra folic acid bypasses the block for blood cells. The nervous
system damage of B12 deficiency is not prevented, and it can become permanent. The anaemia was the
warning sign that led to diagnosis, so B12 status should be checked when high-dose folic acid is
taken. Whether folic acid also worsens the nerve damage, as reports from the 1940s suggested, is
still debated: the evidence is observational.

### Card 8

**Question:** What is the adult upper limit for folate in the United States, and what does it
count?

**Short answer:** 1,000 µg a day of folic acid from supplements and fortified foods; food folate is
not counted.

**Explanation:** The limit was set because of the masking of vitamin B12 deficiency, which was
observed with synthetic folic acid. Natural food folate has no upper limit. Doses above the limit
are prescribed in some cases (for instance after a pregnancy with a neural tube defect), under
medical supervision.

### Card 9

**Question:** What is folinic acid (leucovorin), and what is it used for in medicine?

**Short answer:** A reduced folate (5-formyl-tetrahydrofolate) that bypasses DHFR; it is used to
counter the toxicity of high-dose methotrexate.

**Explanation:** Methotrexate blocks DHFR, so folic acid cannot be activated, but folinic acid,
already reduced, can still feed the folate cycle. This "rescue" protects normal cells after
high-dose methotrexate. Folinic acid is also sold in supplements as calcium folinate.

### Sources

- NIH ODS Folate fact sheet: https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/
- Folic acid, DHFR and UMFA review: https://pmc.ncbi.nlm.nih.gov/articles/PMC9380836
- Methylfolate vs folic acid, Examine: https://examine.com/faq/what-is-l-methylfolate-and-can-it-be-taken-in-place-of-folic-acid/
- Leucovorin, StatPearls: https://www.ncbi.nlm.nih.gov/books/NBK545232/
- Folic acid and B12 deficiency: Dickinson 1995 (QJM), https://pubmed.ncbi.nlm.nih.gov/7796091/ ; review, https://pmc.ncbi.nlm.nih.gov/articles/PMC6889897
- Pfeiffer et al. 2015, unmetabolised folic acid in NHANES: https://pubmed.ncbi.nlm.nih.gov/25733468/
- MTHFR variants, GeneReviews/NCBI: https://www.ncbi.nlm.nih.gov/books/NBK66131/
- USPSTF 2023, folic acid for neural tube defects: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/folic-acid-for-the-prevention-of-neural-tube-defects-preventive-medication

Notes:
- Checked and corrected: card 3 (Pfeiffer 2015, "nearly all samples"); card 5 (the "55 to 70%"
  figure was not supported; replaced by the 35 to 60% range for TT, and the unverified claim about
  "all genotypes tested" was removed); card 6 (USPSTF 2023: 400 to 800 µg); card 4 (salt forms and
  stability claims removed, not confirmed).
- Checked: folinic acid bypasses DHFR and rescues normal cells after methotrexate (StatPearls);
  the masking mechanism (methylfolate trap, NIH). Added to card 7: the claim that folic acid
  worsens nerve damage is debated (QJM 1995 review, later reviews).

---

## 10. Deck: Forms of vitamins B1, B3, B6 and C

- Tags: `nutrition`, `dietary-supplements`, `vitamins`, `water-soluble-vitamins`, `thiamine`,
  `niacin`, `vitamin-b6`, `vitamin-c`
- Description: "Forms of thiamine, niacin, vitamin B6 and vitamin C in supplements, and how their
  forms change absorption, effects and safety. Assumes the general principles of absorption."

### Card 1

**Question:** What is benfotiamine, and how does its absorption compare with thiamine hydrochloride?

**Short answer:** A synthetic derivative of thiamine (vitamin B1), designed to be better absorbed;
it gives higher blood thiamine levels.

**Explanation:** Benfotiamine is an S-acyl derivative: intestinal enzymes remove its phosphate,
and the resulting S-benzoylthiamine, which is lipophilic, crosses the gut wall and is converted
back to thiamine in red blood cells and the liver. Plain thiamine salts rely on transporters that
saturate at high doses. In mice, benfotiamine raised thiamine in blood and liver but not
significantly in the brain.

### Card 2

**Question:** Why does nicotinic acid cause flushing, while nicotinamide does not?

**Short answer:** Nicotinic acid activates a receptor (GPR109A) on skin cells, which release
prostaglandins that dilate blood vessels; nicotinamide does not cause this response.

**Explanation:** Both are forms of niacin (vitamin B3) and both prevent pellagra. Only nicotinic
acid, at doses of hundreds of milligrams or more, lowers blood lipids, and with it comes the
flushing (warmth, redness, itching). Nicotinamide ("niacinamide") has neither the flushing nor the
lipid effect.

### Card 3

**Question:** What is the trade-off of sustained-release nicotinic acid compared with the
immediate-release form?

**Short answer:** Less flushing, but more liver toxicity.

**Explanation:** Releasing the nicotinic acid slowly keeps blood levels below those that trigger
flushing, but sends it through a metabolic route in the liver linked to toxicity. Liver injury
often appears after a switch from immediate-release to sustained-release niacin. Prescription
extended-release products are reported to have a lower risk than over-the-counter sustained-release
ones. Niacin is no longer recommended for cardiovascular protection.

### Card 4

**Question:** What is the main risk of excess vitamin B6 from supplements?

**Short answer:** Peripheral neuropathy: numbness, tingling and pain in the hands and feet.

**Explanation:** Case reports link neuropathy to intakes from 100 mg a day to several grams, and
reports from the Netherlands describe cases at 100 mg a day or less. Symptoms usually improve after
stopping, but not always completely. Upper limits apply to all forms of vitamin B6 (pyridoxine,
pyridoxal 5'-phosphate and the others), which the body interconverts.

### Card 5

**Question:** What upper limits for vitamin B6 have the United States and the European Union set
for adults?

**Short answer:** 100 mg a day in the US; 12 mg a day in the EU since 2023 (EFSA).

**Explanation:** The European Food Safety Authority lowered its limit from 25 to 12 mg a day in
2023, based on the neuropathy reports and a new reading of the data. The US limit dates from 1998.
Many B-complex supplements contain several times the EU limit.

### Card 6

**Question:** How does the fraction of vitamin C absorbed change as the dose rises?

**Short answer:** It falls: about 70 to 90% at 30 to 180 mg a day, 50% or less above 1 g.

**Explanation:** Vitamin C is absorbed by sodium-dependent transporters (SVCT1) that saturate.
The kidneys also excrete more as blood levels rise. So blood levels plateau, and very large oral
doses add little; only intravenous vitamin C reaches much higher levels.

### Card 7

**Question:** What is the adult upper limit for vitamin C, and what effect was it based on?

**Short answer:** 2,000 mg a day, based on osmotic diarrhoea and digestive upset.

**Explanation:** Vitamin C not absorbed in the small intestine stays in the gut, where it draws
water and is degraded, causing diarrhoea and upset. Separately, in a Swedish cohort (Thomas et
al., 2013), men taking 1 g vitamin C tablets had about twice the risk of kidney stones; vitamin C is
partly broken down to oxalate. The link was not found in women.

### Card 8

**Question:** What is "buffered" vitamin C, and is it better absorbed than ascorbic acid?

**Short answer:** A mineral salt of ascorbic acid, such as sodium or calcium ascorbate; it is less
acidic, but not better absorbed.

**Explanation:** Once dissolved, the ascorbate is the same molecule and uses the same transporters.
Buffered forms can be gentler on the stomach for some people. They also supply the mineral: 1 g of
sodium ascorbate contains about 116 mg of sodium ($\frac{23}{198}$).

### Card 9

**Question:** How does liposomal vitamin C compare with plain vitamin C in absorption studies?

**Short answer:** Studies report higher blood levels with liposomal vitamin C, but all were
industry-funded, and levels stay far below intravenous vitamin C.

**Explanation:** Liposomes enclose the vitamin in phospholipid vesicles, which may bypass the
saturable transporters. A scoping review found higher peak levels in nine of ten studies (1.2 to
5.4 times), all with industry funding or company-employed authors. A 2024 randomised crossover
trial found a 27% higher peak and 21% higher total exposure with a 500 mg dose.

### Sources

- Benfotiamine, Volvert et al. 2008: https://pmc.ncbi.nlm.nih.gov/articles/PMC2435522
- Niacin toxicity, MSD Manual: https://www.msdmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/niacin-toxicity
- Niacin, LiverTox: https://ncbi.nlm.nih.gov/books/NBK548176
- Niacin, StatPearls: https://www.ncbi.nlm.nih.gov/books/NBK559137/
- EFSA 2023 vitamin B6 upper limit: https://pmc.ncbi.nlm.nih.gov/articles/PMC10189633
- Vitamin C absorption: https://med.libretexts.org/Bookshelves/Nutrition/Principles_of_Nutritional_Assessment_3e_(Gibson_et_al.)/17:_Vitamin_C_(Chapater_19)/17.03:_Absorption_and_metabolism_of_vitamin_C_(19.3) ; Lykkesfeldt review, https://pubmed.ncbi.nlm.nih.gov/31601028/
- Vitamin C upper limit, IOM: https://nap.edu/read/11537/chapter/21
- Liposomal vitamin C: https://pmc.ncbi.nlm.nih.gov/articles/PMC12163105/ , https://pmc.ncbi.nlm.nih.gov/articles/PMC11519160/

- GPR109A and flushing: Benyó et al. 2005, https://www.jci.org/articles/view/23626 ; Maciejewski-Lenoir et al. 2006, https://pubmed.ncbi.nlm.nih.gov/17008871/
- Niacin forms, Linus Pauling Institute: https://lpi.oregonstate.edu/mic/vitamins/niacin
- Vitamin C and kidney stones in men: https://www.health.harvard.edu/blog/high-dose-vitamin-c-linked-to-kidney-stones-in-men-201302055854 ; US cohorts 2016, https://pubmed.ncbi.nlm.nih.gov/26463139/

Notes:
- Checked: GPR109A on Langerhans cells and keratinocytes (mouse knockout studies); vitamin C
  supplements and stones in men (Thomas 2013; 2016 US cohorts, HR 1.19 at 1 g a day or more, none in
  women). No source states that nicotinamide fails to bind GPR109A, so card 2 says only that it
  does not cause flushing. Card 4 was softened: the upper limits cover all forms of B6.
- The sodium content in card 8 is calculated from molar masses ($\frac{23}{198}$).

---

## 11. Deck: Forms of vitamins A, E and K

- Tags: `nutrition`, `dietary-supplements`, `vitamins`, `fat-soluble-vitamins`, `vitamin-a`,
  `vitamin-e`, `vitamin-k`, `drug-interactions`
- Description: "Preformed vitamin A and beta-carotene, natural and synthetic vitamin E, vitamins K1
  and K2: how the forms differ and the safety points of each. Assumes the general principles of
  absorption."

### Card 1

**Question:** What is the difference between preformed vitamin A and provitamin A in supplements?

**Short answer:** Preformed vitamin A is retinol or its esters (retinyl acetate, palmitate);
provitamin A is beta-carotene, which the body converts to vitamin A as needed.

**Explanation:** The conversion of beta-carotene to retinol in the intestine is regulated: less is
converted when vitamin A status is good. This is why beta-carotene cannot cause vitamin A toxicity,
whereas preformed vitamin A can.

### Card 2

**Question:** What is the adult upper limit for vitamin A in the United States, and which form does
it apply to?

**Short answer:** 3,000 µg a day of preformed vitamin A (retinol); there is no upper limit for
beta-carotene.

**Explanation:** Excess preformed vitamin A in pregnancy can cause birth defects (eyes, skull,
lungs, heart), so pregnant women should avoid high-dose preformed vitamin A supplements. Chronic
excess damages the liver, usually above about 25,000 IU (7,500 µg) a day for months, and
observational studies link high retinol intake with hip fractures.

### Card 3

**Question:** What did the ATBC and CARET trials find about beta-carotene supplements in smokers?

**Short answer:** More lung cancer in the beta-carotene groups.

**Explanation:** In ATBC, male smokers taking 20 mg of beta-carotene a day had 18% more lung
cancer and 8% higher overall mortality. CARET, with 30 mg beta-carotene plus retinyl palmitate in
smokers and asbestos workers, found 28% more lung cancers and was stopped 21 months early. Smokers and former
smokers should avoid high-dose beta-carotene supplements. Beta-carotene from food carries no such
risk.

### Card 4

**Question:** What harmless effect can high intakes of beta-carotene have on the skin?

**Short answer:** A yellow-orange colour of the skin (carotenodermia), which fades when intake
drops.

**Explanation:** Beta-carotene stored in the skin colours it, especially on the palms and soles.
Unlike jaundice, the whites of the eyes stay white. It is a sign of high intake, not of toxicity.

### Card 5

**Question:** How does natural vitamin E (d-alpha-tocopherol) differ chemically from synthetic
vitamin E (dl-alpha-tocopherol)?

**Short answer:** Natural is a single stereoisomer (RRR); synthetic is a mix of eight
stereoisomers in equal amounts.

**Explanation:** Alpha-tocopherol has three chiral centres (positions 2, 4' and 8'), hence eight
possible stereoisomers. Natural vitamin E is all RRR. Synthetic "all-rac" vitamin E contains the
eight in equal amounts. Labels use "d-" for natural and "dl-" for synthetic.

### Card 6

**Question:** Per milligram, how active is synthetic vitamin E compared with natural vitamin E, and
why?

**Short answer:** About half: only the four stereoisomers with the R configuration at position 2
count toward requirements.

**Explanation:** In the liver, the alpha-tocopherol transfer protein selects the 2R forms and
secretes them into the blood; the 2S forms bind it poorly and are not kept in the blood. Half of the
eight stereoisomers of synthetic vitamin E are 2R. In international units: 1 IU = 0.67 mg of natural vitamin E, or 0.45 mg of synthetic vitamin E.

### Card 7

**Question:** What is the adult upper limit for vitamin E in the United States, and what risk does
it guard against?

**Short answer:** 1,000 mg a day of supplemental alpha-tocopherol; the risk is bleeding.

**Explanation:** An oxidised form of vitamin E (tocopheryl quinone) interferes with vitamin K
metabolism, and vitamin E may also inhibit platelet aggregation. Bleeding is uncommon unless the
dose exceeds 1,000 mg a day or the person takes an anticoagulant such as warfarin. The limit applies
to supplements, natural or synthetic.

### Card 8

**Question:** What are the two main forms of vitamin K, and where does each come from?

**Short answer:** Vitamin K1 (phylloquinone), from green plants; vitamin K2 (menaquinones, MK-4 to
MK-13), from animal and fermented foods and from bacteria.

**Explanation:** MK-4 is made in animal tissues from K1: the intestine releases menadione from
K1, and tissues convert it to MK-4 (enzyme UBIAD1). Long-chain menaquinones such as
MK-7 come from bacterial fermentation (natto is the richest source). Gut bacteria also make
menaquinones, but how much the body absorbs from them is debated: there is no known mechanism for
absorbing vitamin K from the colon, and most of the requirement seems to come from the diet.

### Card 9

**Question:** How does vitamin K2 as MK-7 differ in the body from vitamin K1 and MK-4?

**Short answer:** MK-7 stays in the blood much longer (a half-life of about 3 days, versus hours),
so it accumulates with daily intake.

**Explanation:** K1 and MK-4 are cleared from plasma within about 8 to 24 hours; long-chain
menaquinones remain for up to 96 hours. In a 2007 study, daily MK-7 accumulated to 7 to 8 times the
levels reached after a single dose, which gives more stable levels but also stronger effects on
clotting at low doses.

### Card 10

**Question:** What should a person taking warfarin know about vitamin K supplements?

**Short answer:** Vitamin K counteracts warfarin: intake must stay constant, and even small doses
of MK-7 (about 50 µg a day) can disturb anticoagulation.

**Explanation:** Warfarin works by blocking vitamin K recycling, so a change in vitamin K intake
changes its effect. Experts advise a steady dietary intake meeting recommendations (90 to 120 µg a
day). MK-7 affects clotting at doses three to four times lower than K1, so K2 is not a "safer" form
for warfarin users.

### Sources

- NIH ODS Vitamin A fact sheet: https://ods.od.nih.gov/factsheets/VitaminA-Consumer/
- ATBC and CARET review: https://pubmed.ncbi.nlm.nih.gov/20155614/ ; CARET, Omenn et al. 1996, https://academic.oup.com/jnci/article/88/21/1550/928505
- Vitamin E, Linus Pauling Institute: https://lpi.oregonstate.edu/mic/vitamins/vitamin-E
- NIH ODS Vitamin E fact sheet: https://ods.od.nih.gov/factsheets/VitaminE-Consumer/
- Vitamin E toxicity, MSD Manual: https://www.msdmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/vitamin-e-toxicity
- Vitamin K, Linus Pauling Institute: https://lpi.oregonstate.edu/mic/vitamins/vitamin-K
- Schurgers et al. 2007, K1 vs MK-7: https://pubmed.ncbi.nlm.nih.gov/17158229/
- K1 vs K2 review 2021: https://pmc.ncbi.nlm.nih.gov/articles/PMC8701896
- Gut bacteria and vitamin K, Gut Microbes 2021: https://pmc.ncbi.nlm.nih.gov/articles/PMC7928036

- Vitamin A liver toxicity, LiverTox: https://www.ncbi.nlm.nih.gov/books/NBK548165/ ; vitamin A and hip fracture, Feskanich et al. 2002, https://pubmed.ncbi.nlm.nih.gov/11754708/
- CARET, Omenn et al. 1996 (NEJM, RR 1.28): https://escholarship.org/uc/item/8qk8w9zw
- Alpha-tocopherol transfer protein: Traber 1990, https://pmc.ncbi.nlm.nih.gov/articles/pmid/20108516 ; LPI, https://lpi.oregonstate.edu/publications/incorporation-deuterated-rrr-or-all-rac-alpha-tocopherol-plasma-and-tissues-alpha
- Vitamin E and bleeding, Medsafe 2022: https://www.medsafe.govt.nz/profs/PUArticles/June2022/Can-Vitamin-E-cause-bleeding.html
- MK-4 synthesis and UBIAD1: https://pmc.ncbi.nlm.nih.gov/articles/PMC3829156

Notes:
- Checked and corrected: CARET's 28% (NEJM, RR 1.28; a JNCI analysis gives 1.36), stopped 21
  months early; the transfer protein (the claim that 2S forms are "broken down" was replaced by
  what the sources say); liver and bone effects of vitamin A (bone: observational only); the
  vitamin E bleeding mechanism (Medsafe adds that clinical evidence is limited); MK-4 from K1 via
  menadione and UBIAD1.
- The NIH gives vitamin E limits in IU (1,500 natural, 1,100 synthetic) that do not follow from
  the 0.45 mg/IU factor, so the cards give the limit in mg only.

---

## 12. Things left out, on purpose

- Omega-3 and other fatty acids: prepared separately in `fatty_acids.md`.
- Other minerals with several forms: selenium (selenomethionine vs selenite), iodine, chromium,
  potassium. Not requested; candidates for later.
- Magnesium L-threonate and other "brain" forms, and "whole food" vitamins: mostly marketing claims
  with little human data.
- Probiotics and prebiotics as products: only mentioned where they act on a nutrient (iron, calcium,
  vitamin K).

## 13. Batches

10 new decks and 3 new categories, written in three batches. After each batch: `fc_check`, a report
of every node created or moved with its full path, then a pause for your review before the next.

**Batch 1: structure and general decks (2 decks)**

1. `fc_snapshot` label `before-supplements`.
2. Split Nutrition: new category Vitamin B12 holding the 5 B12 decks.
3. Create the category Vitamin and mineral supplements under Nutrition.
4. Create the decks Supplement forms and absorption (8 cards) and Interactions of supplements with
   nutrients and drugs (9 cards), with their links (to decks 213 and 217).

**Batch 2: mineral supplements (4 decks)**

1. Create the category Mineral supplements.
2. Create the decks Magnesium (9 cards), Iron (10), Calcium (9) and Zinc (8).

**Batch 3: vitamin supplements (4 decks)**

1. Create the category Vitamin supplements, with its link to deck 215.
2. Create the decks Vitamin D (8 cards), Folate (9, with its link to the Vitamin B12 category),
   Forms of vitamins B1, B3, B6 and C (9) and Forms of vitamins A, E and K (10).

Before each batch, every field is checked against the limits (300 / 300 / 2000 characters).
