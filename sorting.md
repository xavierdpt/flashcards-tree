# Finding the full texts we missed

Working document: where we are in looking for the full texts of the stored sources that have none.
Update the counts and the lists as sources are settled; retire this file (archive branch) when the
lists are empty. How to read and record a source is in `references.md`.

**The goal**: the availability of a full text was often missed when the sources were first read. Find
the texts that exist and add them to the pool of full texts. The pool is analysed later, one text at a time.

## Status on 2026-12-24

- **Pool**: 844 full texts, 1 analysed (source 286), 1 dismissed (521), 842 to go (`fc_fulltext_candidates`).
- **Sources marked as read in full**: all of them have a text in the pool.
- **Sources with no text**: 248, of which 136 are PubMed links (sorted below) and 112 are other links
  (not sorted yet).

## Sorting the 186 PubMed sources with no text

186 at the start; 55 found since (459, 286, 107, 89, 153, 183, 189, 195, 199, 201, 202, 244, 259, 261, 267, 25, 61, 66, 72, 103, 121, 122, 163, 164, 178, 180, 186, 190, 219, 245, 24, 27, 28, 30, 31, 36, 40, 45, 54, 55, 56, 97, 98, 225, 239, 343, 355, 358, 448, 491, 499, 509, 519, 811 and 812), 5 added (309, which had a wrong text, and 941, 945, 947 and 950, new sources), 136 left.

| group | left | what to do |
|---|---|---|
| **A.** the PubMed page has a `PMCID` or a free label of its own | 0 | **done** |
| **B.** the PubMed page shows no sign | 67 | open the DOI page, then search for another copy |
| **C.** no saved PubMed page | 0 | **done** |
| **E.** to get by hand | 4 | an account is needed, reading is limited, or the site does not open: listed in **`articles_to_get.md`** with the reason to get them; the user decides |
| **D.** already marked `abstract_paywalled` | 65 | skip for now; perhaps search for a copy on an author's site later |

Groups A and C are finished. **Next: group B**, one source at a time in the same way.

**A (0)**: finished on 2026-12-24. Of its 32 sources, 28 were found; 4 are in group E.

**B (67)**: 7, 17, 23, 29 (try first: Nature was down), 33, 59, 65, 74, 77, 79, 80, 105, 118, 119, 124, 135, 140, 149, 155, 162, 167,
168, 175, 179, 187, 194, 198, 217, 220, 224, 230, 233, 234, 236, 238, 252, 253, 254, 256, 257, 260,
262, 263, 265, 269, 274, 301, 362, 363 (Springer was down), 371, 374, 377, 380, 381, 385, 456, 515, 520, 552, 579, 623, 627, 637 (Springer was down),
640, 945, 947, 950

**C (0)**: finished on 2026-12-24.

**D (65)**: 32, 42, 46, 47, 67, 206, 293, 295, 308, 309, 326, 334, 335, 342, 347, 352, 354, 361, 367, 369, 376, 378, 383, 399, 403, 408, 426, 436, 439, 447, 450, 453, 454, 460, 473, 477, 521,
522, 575, 620, 631, 643, 644, 664, 689, 698, 708, 733, 736, 757, 767, 789, 825, 831, 837, 839, 852,
858, 859, 862, 884, 888, 898, 915, 941

**E (4)**: 222, 223, 235, 577

## What the signs are worth

Measured on the sources already settled, from their saved PubMed pages:

| the PubMed page shows | we have the text | known paywalled |
|---|---|---|
| a `PMCID` | 21 | 0 |
| a "Free article" label | 20 | 1 (522, a false label, see below) |
| nothing | 25 | 45 |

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
  before giving up. Authors' own sites hold copies (`simonwessely.com`: 459, 286 and 448).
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
| 309 | D | wrong text removed; paywalled at the publisher (page and PDF), nothing found by a web search |
| 286 | B | found on the same site: text 783, analysed; cards 3730 and 3731 corrected, citation on 4065 completed |

## The other sources with no text (112, not sorted)

Not PubMed links: PubMed Central, `doi.org`, agencies and other web pages. By `access`: 90 `unknown`,
20 `abstract_paywalled`, 2 `abstract_untried` (629, 665). Those with a PubMed Central link should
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
  shows to be wrong or incomplete (`CLAUDE.md`, "Top priority").
- Before the analysis starts, decide what it involves and write it in `references.md`. What was done for
  286: read it whole, check every card that cites it, and put back claims removed only because the
  abstract did not mention them.
