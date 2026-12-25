# Finding the full texts we missed

Working document: where we are in looking for the full texts of the stored sources that have none.
Update the counts and the lists as sources are settled; retire this file (archive branch) when the
lists are empty. How to read and record a source is in `references.md`.

**The goal**: the availability of a full text was often missed when the sources were first read. Find
the texts that exist and add them to the pool of full texts. The pool is analysed later, one text at a time.

## Status on 2026-12-24

- **Pool**: 887 full texts, 1 analysed (source 286), 1 dismissed (521), 885 to go (`fc_fulltext_candidates`).
- **Sources marked as read in full**: all of them have a text in the pool.
- **Sources with no text**: 238, of which 125 are PubMed links (sorted below) and 113 are other links
  (not sorted yet).

## Sorting the 186 PubMed sources with no text

186 at the start; 70 found since (459, 286, 107, 89, 153, 183, 189, 195, 199, 201, 202, 244, 259, 261, 267, 25, 61, 66, 72, 103, 121, 122, 163, 164, 178, 180, 186, 190, 219, 245, 24, 27, 28, 30, 31, 36, 40, 45, 54, 55, 56, 97, 98, 225, 239, 343, 355, 358, 448, 491, 499, 509, 519, 811, 812, 17, 23, 59, 74, 80, 263, 135, 155, 77, 140, 149, 168, 175, 179 and 224), 9 added (309, which had a wrong text, and 941, 945, 947, 950, 954, 962, 973 and 975, new sources), 125 left.

| group | left | what to do |
|---|---|---|
| **A.** the PubMed page has a `PMCID` or a free label of its own | 0 | **done** |
| **B.** the PubMed page shows no sign | 35 | open the DOI page, then search for another copy |
| **C.** no saved PubMed page | 0 | **done** |
| **E.** to get by hand | 4 | an account is needed, reading is limited, or the site does not open: listed in **`articles_to_get.md`** with the reason to get them; the user decides |
| **D.** already marked `abstract_paywalled` | 86 | skip for now; perhaps search for a copy on an author's site later |

Groups A and C are finished. **Next: group B**, one source at a time, following the routine of `references.md`
(PubMed, the publisher, OpenAlex, Semantic Scholar, then a web search).

**A (0)**: finished on 2026-12-24. Of its 32 sources, 28 were found; 4 are in group E.

**B (35)**:
234, 236, 238, 252, 254, 256, 260,
262, 265, 269, 301, 362, 371, 374, 377, 380, 381, 385, 456, 520, 552, 579, 623, 627,
640, 945; **last, not before the sites are back**: 29 and 274 (Nature), 167, 257, 363, 515, 637 and 973
(Springer), 954 (repository of Trinity College Dublin): these sites were down on 2026-12-24. Don't try them on that
day again.

**C (0)**: finished on 2026-12-24.

**D (86)**: 7, 32, 33, 42, 46, 47, 65, 67, 79, 105, 118, 119, 124, 162, 187, 194, 198, 206, 217, 220, 230, 233, 253, 293, 295, 308, 309, 326, 334, 335, 342, 347, 352, 354, 361, 367, 369, 376, 378, 383, 399, 403, 408, 426, 436, 439, 447, 450, 453, 454, 460, 473, 477, 521,
522, 575, 620, 631, 643, 644, 664, 689, 698, 708, 733, 736, 757, 767, 789, 825, 831, 837, 839, 852,
858, 859, 862, 884, 888, 898, 915, 941, 947, 950, 962, 975

**E (4)**: 222, 223, 235, 577

## What the signs are worth

Measured on the sources already settled, from their saved PubMed pages:

| the PubMed page shows | we have the text | known paywalled |
|---|---|---|
| a `PMCID` | 21 | 0 |
| a "Free article" label | 20 | 1 (522, a false label, see below) |
| nothing | 34 | 53 |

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
- **Group B, on 2026-12-24**: 35 sources settled, 16 full texts found (46%), 19 paywalled.
- **A paywall rules out the publisher, not the article**: search the web for the title and authors
  before giving up. Authors' own sites hold copies (`simonwessely.com`: 459, 286 and 448).
- **More routes, tried on three paywalled sources on 2026-12-24** (253, 263, 79): Semantic Scholar, Europe PMC,
  the Wayback Machine, ResearchGate and the authors' pages. They gave one text (263), through Semantic Scholar and the
  Wayback Machine; the searches for authors' pages gave nothing. Three sources are too few for a rate. Semantic
  Scholar is now part of the routine for every source; the others are kept for the sources we really need. CORE was not tried (too many requests). Use the Wayback Machine for
  documents that their owner offered for free, not for the pages of a publisher behind a paywall.
- **"Update in" is worth reading** for itself: it can show that a review was replaced or withdrawn (522).
- Use the browser (`fc_read_page`), not direct downloads.
- **An account needed, or a limited number of articles**: don't stop to ask the user. Look for another copy,
  then note the article in `articles_to_get.md` with a precise reason to get it, and go on.

## Tried one by one

| source | group | result |
|---|---|---|
| 65 | B → D | paywalled at ScienceDirect and `ajcn.nutrition.org`; Semantic Scholar says that it is free there, wrongly; nothing found by an extended search, which gave later studies that find a smaller effect, two new sources, 957 (Abioye 2021, meta-analysis, text 857) and 958 (Gaitán 2011, text 858), both in open archive: **card 1557 rested too much on this study** and is corrected, short answer included; card 1576 completed |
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
| 24 | C | `PMCID` on the PubMed page, full text on PubMed Central: text 812; card 1577 holds, citation corrected and completed |
| 27 | C | no sign on PubMed, paywalled at ScienceDirect, "closed" in OpenAlex; a scan on SciSpace, found by an "extended" web search (two "standard" ones missed it): text 813; card 1558 corrected (meat does not cancel the inhibition; timing of coffee added) |
| 28 | C | no free label on PubMed, yet a free PDF at Cambridge (found by a web search on the title): text 814; card 1558 completed (herbal teas, cocoa, milk; the 79 to 94% is one study with bread), citation corrected |
| 29 | C → B | not settled: no sign on PubMed; `nature.com` was down (503) on 2026-12-24, try `https://www.nature.com/articles/1601309.pdf` again; an author's copy on ResearchGate, which had temporarily restricted our access. Citation on card 1558 reworded from the abstract |
| 30 | C | "Free article" on PubMed; at `nejm.org` the PDF is a scan without text, `/doi/full/` has the article: text 815; card 1629 holds, citation completed |
| 31 | C | "Free article" on PubMed, full text at `nejm.org` (`/doi/full/`): text 816; card 1629 corrected (beta-carotene and vitamin A not separable; no excess seen in former smokers) |
| 32 | C → D | paywalled at Oxford, Wiley and Ovid, no other copy found by an extended search; PubMed cuts the abstract off, the publishers give it whole: citation on card 1587 completed from it |
| 36 | C | "Free article" on PubMed; the journal's page embeds the PDF, read at its `/article/download/` address: text 817; card 1624 corrected. Settled with it: 35 (PubMed Central) and a new source, 938 (Thomas 2013, a letter with no abstract on PubMed, free at JAMA) |
| 40 | C | `PMCID` on the PubMed page, full text on PubMed Central: text 820; card 1524 holds, citation completed |
| 42 | C → D | paywalled at Oxford and Wiley, nothing in OpenAlex; a ResearchGate record, not tried. The USDA page of the article (`ars.usda.gov`) has a longer summary by the authors: citation on card 1529 completed from it |
| 45 | C | *Blood*: "Free article" on PubMed, free on ScienceDirect (its only link): text 821; card 1521 holds, citation completed (a single person was injected) |
| 46 | C → D | no sign on PubMed; paywalled at the publisher (ACS, page and PDF), "closed" in OpenAlex, no copy nor thesis of the first author found by two extended searches: citation on card 1537 reworded from the abstract (bacterial enzyme; the reactive oxidant is a hypothesis) |
| 47 | C → D | no sign on PubMed; paywalled at `jamanetwork.com` (1993: the PDF and full-text addresses lead back to the abstract), "closed" in OpenAlex, nothing found by an extended search: citation on card 1537 completed from the abstract (one new case, four from the literature) |
| 54 | C | no sign on PubMed; paywalled at Oxford and Ovid, "closed" in OpenAlex; PDF uploaded by an author on ResearchGate, found by an extended search, opened without trouble: text 822; **card 1533 was wrong** (odds ratios of 3 and 6.7 read as "3 and 7 times as likely"; the rates are 24, 48 and 65%) and is corrected, citation changed from nuances to supports |
| 55 | C | no sign and no link on PubMed, no DOI, "closed" in OpenAlex, only abstracts on two Danish portals; yet marked FREE in the publisher's table of contents (Ovid, formerly `journals.lww.com`), full text at the viewer address (`references.md`): text 823; card 1492 corrected (losing part of the ileum reduces absorption, does not always stop it), its citation changed from supports to nuances; card 1533 holds, citation completed |
| 56 | C | no sign on PubMed; `link.springer.com` was down (503); OpenAlex gives the publisher's PDF in the Groningen repository (`pure.rug.nl`): text 824; card 1621 holds, citation completed (8 cases probable, 82 possible; doses per tablet) |
| 67 | C → D | no sign on PubMed; paywalled at `science.org` (page and PDF), "closed" in OpenAlex, nothing found by two extended searches. The first author's review of the same year describes the experiment in full, in open archive on ScienceDirect: added as source 939, text 825; card 1607 corrected (the plateau was measured on skin samples in the laboratory) |
| 97 | C | "Free article" on PubMed; the DOI leads to a 404 at Oxford, PubMed's Elsevier link to the open archive of ScienceDirect: text 826. Its figures hold, but card 1592 cited only the negative trial of oligofructose: corrected, with two new sources, 940 (van den Heuvel 1999, open archive, text 827) and 941 (Martin 2010, paywalled at `tandfonline.com`) |
| 98 | C | no sign on PubMed; OpenAlex gives a free PDF at Cambridge, under another DOI than PubMed's: text 828; the citation on card 1592 described one trial of 59 girls, there were two (30 and 29): corrected, and the result of the mix added to the card |
| 206 | C → D | no sign on PubMed; paywalled at `amjmed.com` (page and PDF) and ScienceDirect, "closed" in OpenAlex, nothing found by two extended searches: card 1527 corrected from the abstract (the delay of 5 years comes from 24 patients, not 333), citation completed |
| 225 | C | "Free article" on PubMed; open access on ScienceDirect, through the DOI, but the page has only the abstract and the text is in its PDF: text 829; card 1483 holds, citation completed with the figures |
| 239 | C | no sign on PubMed, yet open access at Cambridge, through the DOI: text 830; card 1509 corrected (the coenzymes were measured in two rats per group, and rose in the liver and kidneys only), citation completed |
| 293 | C → D | no sign on PubMed; paywalled at `journals.sagepub.com` (page and PDF), "closed" in OpenAlex, nothing found by an extended search: card 3695 corrected from the abstract (averages calculated for three of the four people), citation completed |
| 308 | C → D | no sign on PubMed; paywalled at Wiley (the "full text" and PDF addresses lead back to the abstract), "closed" in OpenAlex, nothing found by an extended search. The search gave the same test with the opposite result (Hudson and Cleare 1999, paywalled too): added as source 942, and card 3725 completed |
| 335 | C → D | no sign on PubMed; paywalled at Oxford (the PDF that Europe PMC lists as free leads back to the abstract) and Ovid, "closed" in OpenAlex, only the abstract on ResearchGate ("Request full-text") and at Manchester: card 3744 holds, citation completed from the abstract |
| 343 | C | no sign on PubMed; paywalled at ScienceDirect, "closed" in OpenAlex; PDF uploaded by the first author on ResearchGate, found through Wikidata: text 831; **the short answer of card 3661 was too categorical** (an increase in appetite is not established) and is corrected, with a new source, 943 (Berthon 2015, paywalled at Wiley) |
| 347 | C → D | no sign on PubMed; paywalled at Oxford, "closed" in OpenAlex, nothing found by an extended search nor through Wikidata: card 3661 holds, citation completed from the abstract and from text 248, which discusses the article |
| 355 | C | no sign on PubMed; paywalled at Oxford, "closed" in OpenAlex; a copy of the PDF on the site of a medical network (`redlara.com`), found by an extended search: text 832; card 3676 corrected (two thirds of the women, not half, had been treated before; TSH predicts better than the antibodies) |
| 358 | C | no sign on PubMed; paywalled at `journals.sagepub.com`, "closed" in OpenAlex; PDF on the site of the authors' centre (`celiacdiseasecenter.columbia.edu`), found by an extended search: text 833; card 3679 corrected (coeliac disease is about 1.6 times more frequent according to it, not "several times") |
| 363 | C → B | not settled: no sign on PubMed, "closed" in OpenAlex, nothing found by two extended searches; `link.springer.com` was down (503) on 2026-12-24, try again. Citation on card 3680 corrected from the abstract (the 57% of women were among all undiagnosed dysfunctions, and are nearly their share of the sample) |
| 376 | C → D | no sign on PubMed; paywalled at Oxford, "closed" in OpenAlex, only the abstract at Amsterdam UMC, nothing found by two extended searches: citation on card 3684 completed from the abstract, and the card completed with source 849 (text 119: the effect of IL-6 on the deiodinases in human cells) |
| 378 | C → D | no sign on PubMed; paywalled at Oxford (the PDF that Europe PMC lists as free leads back to the abstract), "closed" in OpenAlex, only the record at KU Leuven, nothing found by an extended search: card 3684 completed from the abstract (the patients fed late recovered faster), in agreement with texts 251 and 238, by the same team |
| 383 | C → D | no sign on PubMed; paywalled at Oxford, "closed" in OpenAlex, nothing found by an extended search: card 3685 corrected (the patients had been ill for several weeks; first days and prolonged illness distinguished, from text 238, source 917) |
| 399 | C → D | no sign on PubMed; paywalled at `journals.sagepub.com` (page and PDF), "closed" in OpenAlex, nothing found by an extended search; a detailed summary by the American Thyroid Association read. Citation on card 3696 corrected (10 volunteers per drug, not 30), and the card completed with a trial of the opposite result, source 944 (Seng Yue 2015, open access, text 834) |
| 403 | C → D | no sign on PubMed; paywalled at Oxford (page and PDF); the Zenodo copy given by OpenAlex is another article; nothing found by an extended search; a detailed summary by the American Thyroid Association read. Card 3697 completed and its citation corrected (the +49% concerns 14 people, not 35), with a new source, 945 (Zubarik 2015, in group B: ResearchGate to try) |
| 408 | C → D | no sign on PubMed; paywalled at `journals.sagepub.com` (page and PDF), "closed" in OpenAlex, "Request full-text" on ResearchGate, nothing found by an extended search; a detailed summary by the American Thyroid Association read: card 3561 holds, citation completed (only espresso was tested) |
| 439 | C → D | no sign on PubMed; paywalled at Oxford (the PDF that Europe PMC lists as free leads back to the abstract), "closed" in OpenAlex, nothing found by two extended searches nor through Wikidata: citation on card 3721 completed, and the card completed with a more recent meta-analysis that agrees, source 946 (Ku 2021, free at Oxford, text 835) |
| 448 | C | no sign on PubMed; paywalled at Ovid, "closed" in OpenAlex; PDF on Simon Wessely's site, found by an extended search: text 836; card 3726 holds, completed with ACTH and with a second study without change in cortisol, source 947 (Crofford 2004, in group B: Deep Blue to try) |
| 454 | C → D | no sign on PubMed; paywalled at Ovid, "closed" in OpenAlex, only the abstract at the Max Planck Society, nothing found by an extended search. **Card 3727 presented as established a finding on which studies disagree** (3 for, 2 against): corrected, short answer included, with three new sources: 948 (Van Den Eede 2008, paywalled at Cambridge), 949 (Lynn 2018, PubMed Central, text 837) and 950 (Papadopoulos 2009, in group B) |
| 491 | C | "Free article" on PubMed, no DOI; PubMed's link leads to the journal's page (`painphysicianjournal.com`), which has the PDF: text 838; card 3752 corrected (the kidney injury can come within days, not only with regular use at high doses) |
| 499 | C | "Free article" on PubMed, whose links include the White Rose repository (`eprints.whiterose.ac.uk`); OpenAlex says "closed", yet lists the address of the PDF there: accepted manuscript, text 839; card 3760 holds, completed (the restriction of FODMAPs is temporary), citation completed (against the usual diet, only the overall symptoms improve significantly) |
| 509 | C | no sign on PubMed; paywalled at `tandfonline.com` (page and PDF), "closed" in OpenAlex; PDF uploaded by a co-author on ResearchGate, found by an extended search, opened without trouble: text 840; card 3716 holds, citation completed (weakness remaining after a year of treatment; the review does not study post-exertional malaise) |
| 519 | C | no sign on PubMed, "closed" in OpenAlex, paywalled at Oxford; PDF uploaded by a co-author on ResearchGate, found by an extended search: a scan without text, fetched from the open tab, read as images and converted by character recognition: text 841; card 3667 completed (the production was calculated, and the result disagrees with earlier reports), citation changed from contradicts to nuances |
| 637 | C → B | not settled: no sign on PubMed, but OpenAlex says that the publisher's PDF is free; the journal (*J Clin Sleep Med*) moved from `jcsm.aasm.org` (404) to `link.springer.com`, down (503) on 2026-12-24, try again; nothing found by two extended searches. Card 3803 holds, citation completed from the abstract (fatigue of the moment, U-shaped link) |
| 811 | C | no sign on PubMed, "closed" in OpenAlex, page and PDF locked at Wiley; the complete online article is free in the "Supporting Information" of the same page (`references.md`): text 842; card 4047 corrected (only mRNA was measured; one of the genes said to be unchanged rose by 37%, p = 0.06), citation changed from supports to nuances, with a new source that measured the uncoupling itself, 951 (Lebon 2001, PubMed Central, text 843) |
| 812 | C | "Free article" on PubMed, "closed" in OpenAlex; Wiley's reader (`/doi/epdf/`) is free to read, downloading disabled, and loads each page only when it is scrolled into view: its 8 pages read that way, text 844; card 4047 holds (the 4 to 8% of genes is indeed for three systems together), citation completed |
| 950 | B → D | no sign on PubMed; paywalled at ScienceDirect, whose page gives extracts of each section; OpenAlex lists a free PDF at the University of Lincoln, but its record, now on figshare, says "permanent embargo"; nothing found by an extended search. Card 3727 holds, citation completed from the extracts and changed from contradicts to nuances |
| 253 | B → D | the PDF address given by OpenAlex (Annual Reviews) leads back to the abstract, "Get Access"; nothing in Semantic Scholar nor Europe PMC, nor by extended searches, authors' pages included: card 1516 holds, citation completed |
| 263 | B | paywalled at `jandonline.org`, only a record at Andrews University; the PDF found in Vienna is another version (May 2015). Semantic Scholar gives the address of the PDF that the Academy offered on its own site (`eatrightpro.org`, now a 404), kept by the Wayback Machine, cut short but with the whole body: text 852; card 1482 holds, citation completed. This position expired at the end of 2021: card 1482 completed with that of 2025, source 953 (free on `andeal.org`, text 851) |
| 79 | B → D | paywalled at `tandfonline.com`; figshare has only the supplement; "Request full-text" on ResearchGate, nothing on the authors' pages. A letter and the authors' reply (free) give its limits: citation on card 1536 completed, and the card completed with a meta-analysis of 2025 that finds no difference, source 562 (already stored) |
| 947 | B → D | no sign on PubMed; paywalled at ScienceDirect, whose page gives extracts, "closed" in OpenAlex, "Request full-text" on ResearchGate, not in Deep Blue, nothing found by an extended search: card 3726 holds, citation completed |
| 17 | B | no sign of its own on PubMed; free PDF at `gut.bmj.com`, listed by OpenAlex: text 845. **Card 1581 was wrong, after the abstract** (more genes of pathogens with iron than without: the results do not show it) and is corrected, with the earlier trial that does show more pathogens, source 952 (Jaeggi 2015, free there too, text 846) |
| 23 | B | the accepted manuscript is free on ScienceDirect, at the address with `/am/` that OpenAlex gives: text 847; card 1577 completed (more iron per dose, but less per day), card 1580 completed (no change in the markers of damage to the gut), its citation changed from supports to nuances |
| 59 | B | full text on the publisher's page (JAMA), listed by OpenAlex: text 848; card 1608 completed (women at high risk of fracture; the result on fractures is at the limit of significance; the explanation the authors suspect) |
| 74 | B | free PDF at Cambridge, listed by OpenAlex: text 849; card 1635 completed (six people per dose, paid for by a maker of MK-7), citation corrected (the effect on the proteins starts at 90 µg, not 10) |
| 80 | B | full text on the publisher's page (JAMA), listed by OpenAlex: text 850; card 1614 completed (the recommendation does not cover people at very high risk) |
| 135 | B | open archive on ScienceDirect, through the DOI; the page has only the abstract, the text is in its PDF: text 853; card 1611 completed (unmetabolised folic acid in 0 of 34 people after 200 µg, 6 of 11 after 300, 8 of 12 after 400) |
| 155 | B | open archive on ScienceDirect, through the DOI: text 854; card 1613 completed (the study only observed the role of riboflavin, in 33 TT carriers), with the trial that shows it, a new source, 954 (McNulty 2006, paywalled at `ahajournals.org`; free copy listed at Trinity College Dublin, whose server did not answer: in group B, to try again) |
| 7 | B → D | paywalled at `nejm.org` (page and PDF), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search, which gave a review that discusses it, a new source, 955 (Bronner and Pansu 1999, open archive, text 855): there was milk in the meal of the study, which weakens its result; card 1585 completed, and the citations on 1550, 1563, 1585 and 1586 |
| 33 | B → D | paywalled at Oxford and Wiley (page and PDF), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search, which gave a review by the same author, a new source, 956 (Heaney 2001, open archive, text 856): card 1552 completed with its estimate of the gain from splitting a dose; card 1587 holds, citations completed |
| 77 | B | full text on the publisher's page (JAMA Network), through the DOI: text 859; card 1599 completed (what the conclusion rests on, the recovery of the patients, the interest declared by the first author) |
| 105 | B → D | paywalled at `acpjournals.org` (`/doi/full/` and `/doi/pdf/`), "closed" in OpenAlex and Semantic Scholar, its CiteSeerX record is dead, nothing found by an extended search, which gave two new sources: 959 (Curhan 2004, younger women, free at JAMA, text 860) and 960 (an editorial of 2011, open archive, text 861): card 1590 completed (no clear link with supplements in younger women), citation completed |
| 118 | B → D | sold for $45 on the journal's site (`jsomonline.org`), "closed" in OpenAlex, nothing in Semantic Scholar nor by an extended search; PubMed's similar articles gave a free meta-analysis on the same question, a new source, 961 (Zhang 2017, PubMed Central, text 862): card 1628 completed (size of the link between retinol and hip fractures, no increase in all fractures, fragile result), citation completed |
| 119 | B → D | paywalled at `jamanetwork.com` (page and PDF, 1994), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search, which gave a cohort on the same question, a new source, 962 (Gray 1994, paywalled at `acpjournals.org`): card 1620 completed (flushing figures, from text 802, which describes the trial; liver toxicity in 2 to 5% of people in ordinary use, against 52% in the trial), citation completed |
| 124 | B → D | paywalled at `degruyterbrill.com` (page and PDF), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search, which gave a free review by the same authors that describes the study, a new source, 963 (Herrmann and Obeid 2009, text 863): card 1493 completed (modest gain over total B12, misleading in kidney disease), citations completed |
| 140 | B | no sign on PubMed; paywalled at Wiley (page and PDF), "closed" in OpenAlex and Semantic Scholar; PDF uploaded by an author on ResearchGate, found by an extended search, opened without trouble: text 864; card 1618 corrected (the studies on the brain, in mice, disagree; size of the gain; safety not established), with two new sources, the EFSA opinions of 2026 (964, text 865) and 2008 (965, text 866), both open access |
| 149 | B | no sign on PubMed, "closed" in OpenAlex and Semantic Scholar, abstract page at Wiley; PDF on the site of a learned society that gave the article a prize (`ssiem.org`), found by an extended search: text 867; card 1544 completed (frequency of the signs, good outcome of early treatment, complications without regular injections), card 1543 holds, citations completed |
| 162 | B → D | paywalled at `jandonline.org` (page and PDF), "closed" in OpenAlex and Semantic Scholar, "Request full-text" on ResearchGate; an extended search gave only a copy from Sci-Hub, not used, and led to two open access trials, new sources: 966 (Cavalier 2016, text 868) and 967 (Raimundo 2011, text 869): **the short answer of card 1605 rested on one trial** (no effect of the meal on blood levels), trials disagree: corrected; card 1553 completed |
| 168 | B | no sign on PubMed, "closed" in OpenAlex and Semantic Scholar, yet the PDF opens at Wiley (`/doi/pdfdirect/`, `references.md`); read from France, not known whether it is free elsewhere: text 870; card 1526 completed (origin and exception of the 500-dalton rule; a human trial of iontophoresis without results posted, a new source, 968, text 871) |
| 175 | B | no sign on PubMed; open archive on ScienceDirect, through the DOI, listed by OpenAlex: text 872; card 1595 completed (fibre itself hardly matters; leavening, fermentation and germination reduce phytate), citation completed |
| 179 | B | no sign on PubMed; open archive on ScienceDirect, through the DOI, listed by OpenAlex: text 873; card 1556 completed (figures for a single meal and for a whole diet, small study), citation completed |
| 187 | B → D | paywalled at ScienceDirect, whose page gives extracts of each section; "closed" in OpenAlex, nothing in Semantic Scholar, Europe PMC nor HAL, nor by an extended search. The step it describes was checked against the study that established it, source 89 (text 785), already stored: **card 1491 corrected**, short answer included (the pH alone does not move B12; shown in the laboratory); card 1492 holds |
| 194 | B → D | paywalled at Wiley (page and PDF), "closed" in OpenAlex and Semantic Scholar, "Request full-text" on ResearchGate, nothing found by an extended search, which gave two free articles on the same question, new sources: 969 (van Loon 2018, text 874) and 970 (Hannibal 2016, text 875): card 1502 corrected (methylmalonic acid rises with a slight loss of kidney function, not only with kidney failure) |
| 198 | B → D | sold as a PDF at Ovid, "closed" in OpenAlex and Semantic Scholar, not in HAL, nothing found by an extended search. Its claims were checked by a search on the subject: **card 1491 corrected** ("very rare" deficiency replaced by the figures of studies that disagree; the mechanism was also tested in three patients), with four new sources: 971 (Allen 1978, free at `jci.org`, text 876), 972 (Greer 2018, PubMed Central, text 877), 973 (Glasbrenner 1991) and 974 (Girish 2022), both at Springer, to try when the site is back |
| 217 | B → D | sold on the journal's site (`soard.org`), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search (the DARE entry of the NCBI Bookshelf only repeats the abstract), which gave three new sources: 975 (Kwon 2022, its update, paywalled at Wiley), 976 (Saarinen 2025, PubMed Central, text 878) and 977 (Kornerup 2019, open access, text 879): card 1532 corrected (the difference between the operations is seen in short trials, not at 10 years) |
| 220 | B → D | paywalled at Wiley (page and PDF), "closed" in OpenAlex, whose CiteSeerX record is dead, nothing in Semantic Scholar nor by an extended search; a maker's white paper describes the trial. Two new sources: 978 (Brilli 2018, free, text 880) and 979 (the white paper, text 881): card 1572 corrected (no clear advantage in healthy people, who ran the studies, stool counts), card 1551 holds, citations completed |
| 224 | B | paywalled at Oxford, "closed" in OpenAlex and Semantic Scholar; PDF on the site of an ingredient distributor (`caldic.com`), found by an extended search: text 882. **The short answer of card 1483 was wrong, after the abstract** (feeding hardly changes B12 in muscle, says the full text; B12 in milk varies widely, say later studies) and is corrected, with three new sources: 980 (Ortigues-Marty 2005, text 883), 981 (Duplessis 2019, text 884) and 982 (Duplessis 2024, text 885), all free |
| 230 | B → D | paywalled at Oxford (DOI added, not on PubMed), "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search. Two new sources on the same question, on PubMed Central: 983 (Berry 2019, text 886) and 984 (EFSA 2023, text 887): card 1615 completed (what the evidence of harm is, the judgement of EFSA), card 1485 holds, citations completed |
| 233 | B → D | paywalled at `tandfonline.com`, "closed" in OpenAlex and Semantic Scholar, nothing found by an extended search; its design is given by a review already held in full, source 201 (text 791), now cited: **card 1566 corrected**, short answer included (whether citrate or oxide gives more magnesium in the end is not settled), card 1550 holds |
| 309 | D | wrong text removed; paywalled at the publisher (page and PDF), nothing found by a web search |
| 286 | B | found on the same site: text 783, analysed; cards 3730 and 3731 corrected, citation on 4065 completed |

## The other sources with no text (113, not sorted)

Not PubMed links: PubMed Central, `doi.org`, agencies and other web pages. By `access`: 90 `unknown`,
20 `abstract_paywalled`, 3 `abstract_untried` (629, 665, 974; the last one at Springer). Those with a PubMed Central link should
be easy. List them with `fc_find_sources` and `access`.

## Loose ends

- **Texts attached to the wrong source: fixed.** All 641 texts attached to a source were checked on
  2026-12-24, by looking for the source's title near the top of the text or its address. Two were wrong:
  521 (was on source 309, now dismissed: an abstract page) and 428 (was on source 312, a Merck Manual
  page; back in the pool with no source). The import no longer looks for titles in the reference lists.
  A page saved under the right address can still hold another text: check the title when analysing.
- Texts 410 and 717 are the same thesis (Broersen, Leiden, 2019); 717 is the one attached to source 619.
- **Don't run `fc_collect_fulltexts` without `dry_run`**: on 2026-12-24 it would add paywalled pages (67, 948), the
  summaries of `thyroid.org` (399, 403, 408), and an article under the wrong source (312). Add each text found with
  `fc_add_fulltext`.
- **Analysis comes later**, except for fixing at once the cards and citations that a newly found full text
  shows to be wrong or incomplete (`CLAUDE.md`, "Bibliographic references and fact-checking").
- Before the analysis starts, decide what it involves and write it in `references.md`. What was done for
  286: read it whole, check every card that cites it, and put back claims removed only because the
  abstract did not mention them.
