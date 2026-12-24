# Finding the full texts we missed

Working document: where we are in looking for the full texts of the stored sources that have none.
Update the counts and the lists as sources are settled; retire this file (archive branch) when the
lists are empty. How to read and record a source is in `references.md`.

**The goal**: the availability of a full text was often missed when the sources were first read. Find
the texts that exist and add them to the pool of full texts. The pool is analysed later, one text at a time.

## Status on 2026-12-24

- **Pool**: 811 full texts, 1 analysed (source 286), 1 dismissed (521), 809 to go (`fc_fulltext_candidates`).
- **Sources marked as read in full**: all of them have a text in the pool.
- **Sources with no text**: 267, of which 157 are PubMed links (sorted below) and 110 are other links
  (not sorted yet).

## Sorting the 186 PubMed sources with no text

186 at the start; 30 found since (459, 286, 107, 89, 153, 183, 189, 195, 199, 201, 202, 244, 259, 261, 267, 25, 61, 66, 72, 103, 121, 122, 163, 164, 178, 180, 186, 190, 219 and 245), 1 added (309, which had a wrong text), 157 left.

| group | left | what to do |
|---|---|---|
| **A.** the PubMed page has a `PMCID` or a free label of its own | 0 | **done** |
| **B.** the PubMed page shows no sign | 61 | open the DOI page, then search for another copy |
| **C.** no saved PubMed page | 46 | read the PubMed page first, then move to A or B |
| **E.** to get by hand | 4 | an account is needed, reading is limited, or the site does not open: listed in **`articles_to_get.md`** with the reason to get them; the user decides |
| **D.** already marked `abstract_paywalled` | 46 | skip for now; perhaps search for a copy on an author's site later |

Group A is finished. **Next: group C, then group B**, one source at a time in the same way. A source of C whose
PubMed page shows a free text is fetched at once; one that shows no sign gets the same search as group B.

**A (0)**: finished on 2026-12-24. Of its 32 sources, 28 were found; 4 are in group E.

**B (61)**: 7, 17, 23, 33, 59, 65, 74, 77, 79, 80, 105, 118, 119, 124, 135, 140, 149, 155, 162, 167,
168, 175, 179, 187, 194, 198, 217, 220, 224, 230, 233, 234, 236, 238, 252, 253, 254, 256, 257, 260,
262, 263, 265, 269, 274, 301, 362, 371, 374, 377, 380, 381, 385, 456, 515, 520, 552, 579, 623, 627,
640

**C (46)**: 24, 27, 28, 29, 30, 31, 32, 36, 40, 42, 45, 46, 47, 54, 55, 56, 67, 97, 98, 206, 225, 239,
293, 308, 335, 343, 347, 355, 358, 363, 376, 378, 383, 399, 403, 408, 439, 448, 454, 491, 499, 509,
519, 637, 811, 812

**D (46)**: 295, 309, 326, 334, 342, 352, 354, 361, 367, 369, 426, 436, 447, 450, 453, 460, 473, 477, 521,
522, 575, 620, 631, 643, 644, 664, 689, 698, 708, 733, 736, 757, 767, 789, 825, 831, 837, 839, 852,
858, 859, 862, 884, 888, 898, 915

**E (4)**: 222, 223, 235, 577

## What the signs are worth

Measured on the sources already settled, from their saved PubMed pages:

| the PubMed page shows | we have the text | known paywalled |
|---|---|---|
| a `PMCID` | 21 | 0 |
| a "Free article" label | 15 | 1 (522, a false label, see below) |
| nothing | 13 | 29 |

- **A sign counts only when it belongs to the article itself**, in the header above the abstract. A
  "Free PMC article" under "Update in", "Comment in" and the like is about another article (false
  labels: 17 and 522).
- **No sign proves nothing**: about 3 in 10 had a full text anyway, mostly at publishers that PubMed
  does not flag (Annals of Internal Medicine, SAGE, JAMA, NEJM Evidence, Gastroenterology), and a few
  in repositories.
- **At the publisher**, a DOI that lands on a ScienceDirect `/abs/` address with "Purchase PDF" and
  "Article preview" means no free copy *there* (one example, 65); a free article lands on an
  address without `/abs/`, marked "Open archive" (two examples, 66 and 180, same journal).
- **PubMed can list two publishers' links: try both.** The same article of *Blood* (72) is paywalled on
  `ashpublications.org`, where the DOI leads, and free on ScienceDirect, through the Elsevier link. Same for
  the *Journal of Bone and Mineral Research* (163): paywalled at Oxford, free at Wiley, its former publisher.
- **A "partial" page can be the full text**: the tool says that a page "offers to buy the full text" as soon
  as it holds such a button (190, marked FREE). Look at the length and the sections before giving up.
- **A paywall rules out the publisher, not the article**: search the web for the title and authors
  before giving up. Authors' own sites hold copies (`simonwessely.com`: 459 and 286).
- **"Update in" is worth reading** for itself: it can show that a review was replaced or withdrawn (522).
- Use the browser (`fc_read_page`), not direct downloads.
- **An account needed, or a limited number of articles**: don't stop to ask the user. Look for another copy,
  then note the article in `articles_to_get.md` with a precise reason to get it, and go on.

## Tried one by one

| source | group | result |
|---|---|---|
| 65 | B | paywalled at the publisher; no search for another copy yet |
| 522 | D | false label; the review was withdrawn by Cochrane in 2015, noted on the source and on card 3783 |
| 459 | C | paywalled at the publisher, found on the author's site: text 782, to analyse later; card 3735 and the citations on 3734 and 3735 fixed from the full text |
| 107 | A | full text on PubMed Central: text 784; card 1561 holds as written |
| 89 | A | the PubMed Central page has only the abstract, the scan is in its PDF: text 785; card 1489 now says that the binding was measured in the laboratory |
| 153 | A | full text on PubMed Central: text 786; card 1636 now says that the studies on food are small and disagree |
| 183 | A | full text on PubMed Central: text 787; funded by Nestlé Health Science, which the abstract does not say; card 1625 completed |
| 189 | A | scan in the PDF of PubMed Central: text 788; card 1623 holds, citation completed |
| 195 | A | full text on PubMed Central: text 789; card 1531 now says where "the most frequent cause" comes from |
| 199 | A | full text on PubMed Central: text 790; card 1554 now mentions infection and inflammation |
| 201 | A | full text on PubMed Central: text 791; citation on card 1554 changed from supports to nuances, limit for magnesium added |
| 202 | A | full text on PubMed Central: text 792; card 1612 holds, citation completed |
| 244 | A | full text on PubMed Central: text 793; card 1563 holds, citation completed |
| 259 | A | full text on PubMed Central: text 794; card 1487 holds, citation completed |
| 261 | A | full text on PubMed Central: text 795; card 1482 now gives the number of vegans and the deficiencies that remained |
| 267 | A | full text on PubMed Central: text 796; cards 1506 and 1512 now say that the evidence comes from the laboratory |
| 25 | A | full text on the publisher's page (*Blood*), through the DOI, no paywall: text 797; cards 1577 and 1552 hold, citations completed |
| 61 | A | full text on the publisher's page (JCEM, Oxford), through the DOI, no robot check; a correction was published, look for them: text 798; card 1608 completed, citation on 1604 completed |
| 66 | A | full text on ScienceDirect (open archive), through the DOI: text 799; card 1557 holds, citation completed |
| 72 | A | paywalled at `ashpublications.org`, free on ScienceDirect (second link of PubMed): text 800; **card 1635 was wrong** (accumulation of MK-7) and is corrected, card 1636 completed |
| 103 | A | full text on `nejm.org` (page and PDF): text 801; card 1590 corrected (the tablets of the trial were taken with meals) |
| 121 | A | no DOI; PubMed's link leads to the journal's page (`ajmc.com`), which has a PDF: text 802; card 1620 holds, citation completed |
| 122 | A | full text on `nejm.org`: text 803; card 1620 holds, citation completed |
| 163 | A | paywalled at Oxford, free at Wiley (second link of PubMed): text 804; card 1605 corrected (one trial, of large monthly doses), citation on 1553 completed |
| 164 | A | the DOI gives the PDF: text 805; cards 1495 and 1482 hold, citations completed |
| 178 | A | the journal's page (`imrpress.com`) links to the PDF: text 806; card 1556 corrected (how vitamin C helps iron absorption is debated), citation changed from supports to nuances |
| 180 | A | full text on ScienceDirect (open archive), through the DOI: text 807; card 1610 corrected (its 80% compares with 59%, not 50%) |
| 186 | A | *Blood*: free on ScienceDirect (second link of PubMed): text 808; card 1492 now says that the uptake was shown in laboratory cells |
| 190 | A | *Annals of Internal Medicine*: the PDF address leads back to the abstract, `/doi/full/` holds the article: text 809; card 1623 holds, citation completed |
| 219 | A | *J Bone Miner Res*: free at Wiley: text 810; card 1591 corrected (no difference between calcium salts), citation changed from supports to nuances |
| 222, 223, 235 | A → E | at `jle.com`, a free account gives one article a day; no other copy found: in `articles_to_get.md` |
| 245 | A | full text on the publisher's page (`journals.physiology.org`), through the DOI: text 811; card 1563 corrected (the negative result in healthy people is weak) |
| 577 | A → E | paywalled at the publisher; the free copy is in the Zurich repository, which does not open; Leiden has only the record: in `articles_to_get.md`. Card 3641 completed from the abstract |
| 309 | D | wrong text removed; paywalled at the publisher (page and PDF), nothing found by a web search |
| 286 | B | found on the same site: text 783, analysed; cards 3730 and 3731 corrected, citation on 4065 completed |

## The other sources with no text (110, not sorted)

Not PubMed links: PubMed Central, `doi.org`, agencies and other web pages. By `access`: 91 `unknown`,
17 `abstract_paywalled`, 2 `abstract_untried` (629, 665). Those with a PubMed Central link should
be easy. List them with `fc_find_sources` and `access`.

## Loose ends

- **Texts attached to the wrong source: fixed.** All 641 texts attached to a source were checked on
  2026-12-24, by looking for the source's title near the top of the text or its address. Two were wrong:
  521 (was on source 309, now dismissed: an abstract page) and 428 (was on source 312, a Merck Manual
  page; back in the pool with no source). The import no longer looks for titles in the reference lists.
  A page saved under the right address can still hold another text: check the title when analysing.
- Texts 410 and 717 are the same thesis (Broersen, Leiden, 2019); 717 is the one attached to source 619.
- **Analysis comes later**, except for fixing at once the cards and citations that a newly found full text
  shows to be wrong or incomplete (`CLAUDE.md`, "Top priority").
- Before the analysis starts, decide what it involves and write it in `references.md`. What was done for
  286: read it whole, check every card that cites it, and put back claims removed only because the
  abstract did not mention them.
