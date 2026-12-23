# References page: group the sources by publisher

Status: **done on 2026-12-23**, archived. Tick the steps below as they are done. When
all are, move the lasting rules to `references.md` and `README.md`, and archive this file.

## Why

`references.html` on the published site is one flat list, sorted by venue then title: 509 sources on
2026-12-23. Grouping by website would not help, since 373 of them link to PubMed or PMC. The useful
grouping is **who publishes the source**: the `venue` field.

That field has 258 distinct values, 185 of them with a single source, and nothing says whether a
venue is a journal or an agency. The `kind` of a source doesn't either: a guideline can come from
NICE or from a journal such as *Thyroid*.

## Target page

Four sections, in this order:

| type | section | examples |
|---|---|---|
| `journal` | Journals | Journal of Clinical Endocrinology & Metabolism, Nutrients, Cochrane Database of Systematic Reviews |
| `institution` | Health agencies and institutions | NIH Office of Dietary Supplements, CDC, NICE, Institute of Medicine, FDA |
| `reference` | Reference works | MSD Manual, StatPearls, Linus Pauling Institute, GeneReviews, OpenStax |
| `other` | Other | Wikipedia, press releases, company filings, patient associations, preprints |

The **Journals** section, by far the largest, is divided again by **subject category**. The other
three are short enough without it.

| category | examples |
|---|---|
| General medicine | New England Journal of Medicine, JAMA, BMJ, The Lancet, Cochrane Database of Systematic Reviews |
| Nutrition | American Journal of Clinical Nutrition, Nutrients, British Journal of Nutrition |
| Endocrinology and metabolism | Journal of Clinical Endocrinology & Metabolism, Thyroid, Clinical Endocrinology |
| Gastroenterology | Gut, Gastroenterology, BMC Gastroenterology |
| Immunology and infection | Frontiers in Immunology, Clinical Infectious Diseases, Journal of Infection |
| Neurology, psychiatry and psychology | Psychosomatic Medicine, Psychological Medicine, Sleep |
| Other medical specialties | Blood, Kidney International, Critical Care, World Journal of Surgery |
| Pharmacology and toxicology | Drug Safety, British Journal of Clinical Pharmacology |
| Biology and biochemistry | Journal of Biological Chemistry, Nature Genetics, Poultry Science |
| Multidisciplinary science | Nature, Science, PLOS ONE, Scientific Reports |

- A journal has **one** category, the main field of the journal, not of the article cited. When two
  fit, take the more specific: *The Lancet Haematology* is in Other medical specialties, *Brain,
  Behavior, and Immunity* in Immunology and infection.
- The list grows with the tree: a category is added when sources on a new subject (computer
  graphics, textiles, ...) need one, and split when it gets too long. Empty ones are not shown.

- **Top of the page**: links to the four sections and the journal categories with their counts, and a filter box on title,
  authors and venue.
- **In a section or category**: one collapsed row per venue with its number of sources, in alphabetical order
  (ignoring a leading "The").
- **In a venue**: its sources, newest first, each with a badge for its `kind`, and the cards citing
  it as now.
- **Links from the cards** (`references.html#source-<id>`) keep working: the row holding the source
  unfolds.
- Without JavaScript, the page stays readable: rows are `<details>`; only the filter is lost.

## Data

- New table `venues`: `name` (unique, matches `sources.venue`), `type` (one of the four above) and
  `category` (journals only, one of the list above).
  Each venue is classified once; a new source from a known venue needs nothing more.
- `sources.venue` stays a text field, so adding a source works as before. A venue with no type is
  shown under **Other**, a journal with no category at the end of **Journals**, and `fc_check` gives
  a warning naming them.

## Steps

### 1. Clean up the venue names (done)

18 sources changed, from 258 venue names to 248. Snapshot: `before-venue-cleanup`.

- [x] Merge the variants:

| kept | replaced |
|---|---|
| PLOS ONE | PLoS One |
| Proceedings of the National Academy of Sciences | PNAS |
| StatPearls (NCBI Bookshelf) | StatPearls |
| American Journal of Medicine | The American Journal of Medicine |
| American Journal of Physiology - Gastrointestinal and Liver Physiology | the same name with a long dash |
| Animals; Bioengineering | the same names with "(Basel)" |
| Institute of Medicine (National Academies Press) | Institute of Medicine, National Academies Press; National Academies Press (source 353, an Institute of Medicine committee report) |
| US Food and Drug Administration | FDA Consumer Updates; US Food and Drug Administration (MedWatch alert, ...) |

- [x] Move what is not a name to the source's `note`: Federal Register volumes and pages, "USDA ARS
      record", "via IPCS INCHEM", the MedWatch and Consumer Updates mentions
- [x] Read the full list again for other variants

Kept on purpose: "Medicine (Baltimore)" and "Integrative Medicine (Encinitas)", ambiguous without
the city; "(preprint)" and "(press release)", which tell the reader what the source is; the MSD and
Merck Manuals, separate sites; "US Department of Health and Human Services / FDA", a joint release.

### 2. Store the venue types and categories (done)

- [x] `venues` table in `server/db.js`, created on existing databases when they are opened. A venue
      that no source has any more is forgotten.
- [x] Operations in `server/ops.js`: `list_venues` and `set_venues`
- [x] `fc_check` warning for a venue without a type, or a journal without a category
- [x] Tests in `test/sources.test.js`
- [x] Classify all 248 venues: 212 journals (421 sources), 15 institutions (53), 12 reference works
      (24), 9 other (11)

Category keys, in `VENUE_CATEGORIES` (`server/db.js`): `general-medicine`, `nutrition`,
`endocrinology`, `gastroenterology`, `immunology`, `neurology`, `other-specialties`, `pharmacology`,
`biology`, `multidisciplinary`.

Doubtful choices, to change with `set_venues` if the user prefers:

| venue | chosen | could be |
|---|---|---|
| EFSA Journal | institution (it publishes the agency's opinions) | journal, nutrition |
| Psychoneuroendocrinology | neurology | endocrinology |
| Obesity Surgery; Surgery for Obesity and Related Diseases | other specialties | endocrinology |
| Vitamins and Hormones | endocrinology | nutrition |
| Microbiome | biology | immunology |
| DailyMed, electronic medicines compendium | reference works | institution, other |

### 3. Rebuild the page (done)

- [x] Fill the missing years from the pages saved in `work/pages`: 11 of 17. Still without a year
      (shown last in their group): sources 43, 69, 109, 182, 412, 480
- [x] Sections, journal categories, venue rows and kind badges in `server/export.js`
      (`sourcesByVenue`); the authors are now shown too, since the filter looks in them
- [x] Filter box, and unfolding the row of a linked source: `server/site/references.js`
- [x] Section names, categories and kinds in English and French in `shared/labels.js`
- [x] Styles in `server/site/style.css`: the name of an open venue stays at the top while scrolling
- [x] Tests in `test/sources.test.js`
- [x] Exported site checked in Chrome: folding, filter, a link to a source, a 375 px screen, no
      JavaScript

The local viewer (`client/`) still shows its flat list.

### 4. Document and publish

- [x] `references.md`: the `venues` table, the new operations, how to name a venue (full name, no
      volume or pages, reuse the existing spelling)
- [x] `CLAUDE.md`: the new tools in the tool table, `fc_list_venues` among the read tools (and allowed
      in `.claude/settings.json`); `README.md` if it describes the page
- [x] Commit and publish, when the user asks

## Later, if useful

- A "most cited" order for the venues or the sources.
