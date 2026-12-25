# Bibliographic references and fact-checking

Some cards state facts that rest on studies: health effects, doses, mechanisms, prevalences,
history, measured quantities. Such a card is **fact-checked**: its facts are compared with
published evidence, the sources found are **cited** on the card, and the card is confirmed,
corrected or deleted according to what they say. This document says which cards are checked,
how the evidence is searched and judged, and how sources and citations are recorded.

**A separate task.** Fact-checking is done only when the user asks for it, never while creating
content. New cards and decks are created without references, and join the pool that
`fc_source_candidates` draws from; the ones that need checking are only **marked** "to be
fact-checked" (see "Marking cards to be fact-checked"). It is also the one task where you **search the web** without
asking first: the rule of CLAUDE.md against web searches does not apply to fact-checking.

## Where things are

| table | what |
|---|---|
| `sources` | each bibliographic source, stored **once**: url, doi, title, venue (journal or site name), year, authors, kind, note |
| `venues` | the **type** of each venue (`journal`, `institution`, `reference`, `other`) and the subject **category** of the journals: they group `references.html` (see "Venues") |
| `card_sources` | a **citation**: card, source, **stance** (`supports`, `nuances`, `contradicts`), **justification**, optional locator (page, table, figure) |
| `card_quotes` | a **quote** of a citation: the start and the end of a passage of the source, in its own words (see "Quotes") |
| `card_no_source` | cards judged not to need fact-checking, with a short reason |
| `card_to_check` | cards judged to need fact-checking and not checked yet, with a short reason: the site labels them "To be fact-checked" |
| `fulltexts` | each full text collected: its source, and whether it was analysed (see "Analysing the collected full texts") |
| `check_log` | the **log** of the fact-checking, written by the database only (see "The log") |
| `card_fact_check` | a card's **verdict** (`confirmed`, `corrected`), the summary of the searches run, the date, and the card's text at that time |

A source cited by several cards is one row of `sources`: `fc_get_source` with `include_cards: true` lists every card that
cites it, with the stance and justification of each citation. Card ids never change, so
citations and verdicts follow their card through moves, deepening, rebalancing and editing
sessions. Deleting a card deletes its citations and its verdict; the source stays, and `fc_check`
reports it once no card cites it.

## Workflow: fact-checking cards, one draw at a time

1. **Draw**: `fc_source_candidates` (default 15 cards). It returns random cards that are neither
   fact-checked nor marked "no source", with their text, deck path and language, any citations
   already recorded, and counts over the tree (`stats`). When the user names a part of the tree
   ("fact-check the nutrition decks"), pass `root_ids` with the ids of those categories or decks:
   the draw then comes only from their subtrees, and `stats.scope` counts them.
2. **Judge each card** (see "Which cards need fact-checking"). Mark **every card that needs no
   fact-checking** in one call: `fc_mark_no_source` with `ids[]` and a short shared `reason`
   (one call per reason). Mark the others with `fc_mark_to_check`: those not checked in this draw
   keep their label on the site. To draw only cards already marked, pass `to_check: true`.
3. **Pick at most 5 cards** among those that need checking: the ones whose claims are the most
   specific, surprising or disputed come first. The others come back in later draws.
4. **Search, for and against**, each card (see "Searching both sides"), Chinese and Japanese
   resources included (see "Searching Chinese and Japanese resources").
5. **Read the sources** you will cite (see "Reading a source"), then record them:
   `fc_find_sources` first (the source may already be stored), else `fc_add_source`; then
   `fc_cite` on the card, with the stance and the justification, and `fc_quote` for the passages to look for (see "Quotes"). Cite the contradicting sources
   too, not only the supporting ones.
6. **Decide** (see "Verdicts"): confirm, correct or delete the card. Correct it with
   `fc_update_card`, or an editing session for several cards (CLAUDE.md), following
   `writing_style.md`. Then `fc_record_fact_check` with the verdict, the summary, the reason, which is published (see "The log"), and the
   warnings (`advice`, see "Warnings"). Fill in what its result lists as `missing` (see "What a complete check records").
7. `fc_check`: no problem, and no warning about the cards of this draw.
8. **Report**: for each checked card, its id, question and deck path, the verdict, what changed,
   the sources cited (with stance); the cards deleted and why; the cards marked "no source" with
   their reason; the sources added.

Repeat with a new draw when the user asks for more. If a draw has no card to check, mark them
and say so.

### What a complete check records

Some of this data was added after most cards were checked, so the older checks lack it. **Fill it in as part of fact-checking**, not as a
separate campaign unless the user asks:

| what | on | tool | details |
|---|---|---|---|
| the verdict, the summary, and a **reason** for the log | the card | `fc_record_fact_check` | "Verdicts", "The log" |
| the **warnings** | the card | `advice` of `fc_record_fact_check` (required), or `fc_set_advice` | "Warnings" |
| the **stance** and its justification, with what the claim rests on when the source is a summary | each citation | `fc_cite` | "Stances and justifications" |
| the **quotes**, up to 3 per card | the citations that matter most | `fc_quote` | "Quotes" |
| **what the document studies** | each source | `subjects` of `fc_add_source`, or `fc_set_subjects` | "What a source studies" |
| **how much was read** | each source | `access` of `fc_add_source` or `fc_update_source` | "Reading a source" |
| the **assessment** of each verbatim fact | the facts of the card | `fc_assess_fact` | "Marking cards to be fact-checked" |
| the **run** of its code, for a card on software | the card | `fc_record_software_check` | `software_checks.md` |

- **For the cards of this draw**, nothing of it is optional when it applies: `fc_record_fact_check` returns `missing` until the warnings, a quote and the
  subjects of every source are there. When no quote can be given (a source read only in a language of images, a scan), say so in the report.
- **When a source is opened again**, for any card, fill in its `subjects` and the quotes of the citations read, even if the card was checked before.
- **When a checked card is checked again**, complete it. `fc_fact_check_gaps` counts the cards that lack something and draws some of them.

## Which cards need fact-checking

A card **needs checking** when its truth depends on evidence someone measured or recorded:

- effects and risks (a nutrient lowers blood pressure, a drug causes an interaction);
- numbers (doses, intakes, prevalences, half-lives, thresholds, dates, amounts);
- mechanisms stated as established ("works by ...", "is absorbed through ...");
- historical or attributive facts (who discovered what, when);
- recommendations from health or standards bodies.

A card **needs no checking** (`fc_mark_no_source`) when it holds by construction or by
convention:

- definitions, vocabulary, notation, naming;
- mathematics, logic, results proved in the deck itself;
- the specification or documented behaviour of a language, standard or tool, when it is the
  reference itself (a Common Lisp function, a file format);
- music theory, grammar and other conventions;
- how-to cards whose answer is a method, not a claim about the world.

Typical reasons: "definition", "mathematics", "language specification", "convention",
"procedure". When a card mixes a convention and a measured claim, it needs checking.

## Marking cards to be fact-checked

The mark records, **when a card is created**, that it needs checking and has not been checked yet:
give the card a `to_check` (in a few words, what needs checking) in `fc_create_node` or
`fc_add_cards`. For cards that already exist (created in an editing session, or forgotten), use
`fc_mark_to_check` (`ids[]`, short `reason`). The site then shows "To be fact-checked" above its question, and the deck page counts
such cards. Decide **card by card, from what the card says**, not deck by deck. Don't go through
the existing cards to mark them unless the user asks:

- **mark** most cards on soft sciences (psychology, economics, marketing, sociology, ...) and on
  serious topics (health, nutrition, law, safety, finance, ...), unless what they say is common
  sense or a plain definition;
- **don't mark** cards on software, mathematics and the like, unless you are not sure of what the
  card says. (A card you believe wrong is not written at all; tell the user which cards you were
  unsure of.)
- for other subjects, use the criteria of "Which cards need fact-checking".

**Cards written from verbatim facts** are always marked: they say what the fact says, without correction, and the reason
of the mark holds the doubts noted when writing. Correcting them is the work of the fact-check, not of the writing.

**The verbatim facts of a card are never touched by a fact-check** (`facts` in the results; see "Verbatim facts" in `CLAUDE.md`): correct
the question, the short answer and the explanation as the evidence requires, and leave the facts, even wrong, with their source. A card
that carries facts is corrected rather than deleted. **Record what you found about each fact in its assessment** (`fc_assess_fact`, by the
`id` of the fact): whether the evidence supports, nuances or contradicts it, and why, in a few sentences. Do it when the card gets its
verdict, for every fact of the card; an assessment covers the fact on all the cards that carry it. It is the only field of a fact that can
be written, and is left empty until then. As for the card itself: if it has to go, its facts are first attached to another card.

A card left without any mark is *unreviewed*, and shows no label: it gives no signal. The checked cards have
their own label ("Fact-checked"), so that they can't be confused. A card has at most one of the "to be fact-checked" mark, the "no source"
mark and a verdict: `fc_mark_no_source` and `fc_record_fact_check` remove the first,
`fc_mark_to_check` removes the second, and `fc_reset_fact_check` puts the first back.

## Searching both sides

Web searches tend to return what the query presumes: a query phrased after the card finds the
sources that agree with it even when others disagree. For **every** card, run both:

- **supporting** queries, phrased after the card's claim ("magnesium oxide osmotic laxative
  mechanism");
- **contradicting** queries, phrased against it: the negation ("vitamin C does not prevent
  colds"), the absence of effect ("no effect", "not associated"), the doubts ("controversy",
  "myth", "overestimated", "retracted"), and the systematic summaries ("meta-analysis",
  "systematic review", "Cochrane").

Prefer, in this order: guidelines of recognised bodies, systematic reviews and meta-analyses,
large trials or cohorts, single studies, textbooks and reference works, then reputable reference
sites. A single small study, a press article or a commercial page does not settle a claim alone;
cite it only with a stronger source, or as `nuances` when it is all there is.

Run the searches with `WebSearch`, and read pages with `WebFetch` (or the `web-fetch` agent).
Keep the queries you ran: they go in the fact-check summary.

Many sources refuse automated reads (NIH, PubMed and PubMed Central answer with a 403, a robot
check or a cookie gate). Read those with **`fc_read_page`** instead: it opens the page in a
visible browser window on the user's screen and returns its text (see "Reading a source in the
browser").

### Searching Chinese and Japanese resources

**Consider Chinese and Japanese resources for every card**, for and against, besides the searches in
English (and in French for the French cards): they hold studies and guidelines that English queries
don't return. Skip them only when they cannot bear on the claim (e.g. what a NICE guideline says).

1. **Find the local terms first**, with a search on the vocabulary: a literal translation misses the
   papers filed under another diagnosis. ME/CFS is 慢性疲劳综合征 in Chinese, but patients are also
   labelled 神经衰弱 (neurasthenia) or 亚健康 ("sub-health"); in Japanese it is 慢性疲労症候群 or
   筋痛性脳脊髄炎.
2. **Search with these terms**, on the web and in the resources below.
3. **Read and cite as usual** (see "Reading a source"): give the title in the original language with an
   English translation, and the language in the `note`. Write the justification in the card's language.

| resource | language | what |
|---|---|---|
| Chinese General Practice, 中国全科医学 (`www.chinagp.net`) | Chinese | journal of general medicine: abstracts in Chinese and English, PDFs |
| Guidelines of the Chinese Medical Association, 中华医学会 (copies at `medi-guide.meditool.cn`) | Chinese | national guidelines, as PDFs |
| CNKI, Wanfang | Chinese | the main indexes of Chinese journals; not tried yet |
| J-STAGE (`www.jstage.jst.go.jp`) | Japanese | full texts of Japanese journals, mostly free |
| CiNii Research (`cir.nii.ac.jp`) | Japanese | index of Japanese articles, marks those that are in Ichushi |
| MHLW research reports (`mhlw-grants.niph.go.jp`) | Japanese | reports of studies funded by the health ministry |

Name in the fact-check summary the local terms searched, and the resources that could not be
(Ichushi needs a login). When nothing relevant comes back, say so there too.

## Reading a source

Cite only what you have read: at least the abstract, and the part that states the fact when it
is accessible. Never cite from a search result snippet.

**A source is read for a card, not once and for all.** `access: full_text` means that the passages
behind the facts already cited were read, not the rest. Before citing a stored source on another
card, open it again and look for the parts that bear on *this* card: they are usually different
ones, and the existing justifications don't mention them.

**Look for a free full text** before settling for an abstract: the text of a page does not show its
links. On PubMed, a `PMCID` under the title means a free copy at
`https://pmc.ncbi.nlm.nih.gov/articles/<PMCID>/`; without one, try the publisher's page through the DOI.
**`fc_read_page` lists the links to a full text** it finds on the page in `full_text_links`, image
buttons included (PubMed's "Full text links"): follow them, "Free full text" first. No list does
not prove that there is no full text: some buttons are not links. **When an abstract looks cut off**, the page
usually has an expand button: open it with `fc_open_page`, ask the user to click it, then read the tab again.
The exception is an old PubMed abstract ending in "ABSTRACT TRUNCATED AT 250 WORDS", which seems to be cut in the
record itself: read it at the publisher. When a page has only the abstract and
a "PDF" or "Free access" mention, open the PDF itself: `<PMC article URL>pdf/`, or the publisher's
address with `/doi/pdf/` in place of `/doi/`.

**The routine, for each source without a full text**, stopping at the first text found. Do one source at a
time, with one request per index, not batches of sources: these servers are free and shared.

1. **PubMed**: a `PMCID`, a "Free article" label, the publishers' links.
2. **The publisher**, through the DOI: the page and its PDF.
3. **OpenAlex**: `https://api.openalex.org/works/doi:<doi>?select=title,open_access,locations`. Look at every
   address in `locations`, even when the status is "closed".
4. **Semantic Scholar**: `https://api.semanticscholar.org/graph/v1/paper/DOI:<doi>?fields=title,openAccessPdf,externalIds`.
   `openAccessPdf` can give a copy that OpenAlex does not know (one of 2016, on the site of the learned society
   that wrote it). When the address is dead and the document was offered for free by its owner, look for it in the
   Wayback Machine (`https://web.archive.org/web/<year>/<address>`).
5. **A web search** in `extended` mode, on the title and the authors: ResearchGate, repositories, personal sites.
6. **HAL**, the French open archive, when an author works in France:
   `https://api.archives-ouvertes.fr/search/?q=title_t:"<words of the title>"&fl=title_s,halId_s,fileMain_s,doiId_s`.
   A record without `fileMain_s` has no file.

**When no full text is found, check the claim another way** before settling for the abstract. The card matters more
than the source:

- **Look in the texts we already hold**: `grep -il '<key term>' work/fulltexts/*.txt`, and `fc_find_sources` on the
  subject. A stored source can settle the claim without being cited on the card. Example: a review of 2022 on B12 was
  paywalled, but the study of 1978 that established the step it describes was in the pool, cited on another card only;
  it showed that the short answer was inexact (card 1491).
- **Go back to the original study** that a review rests on: older articles are often free, and show whether the fact
  comes from people, animals or the laboratory. Do it even when the review was read: its abstract can say more than its
  text, and its text more than the study (card 1483).
- **Look for an account of the study elsewhere**: a review by the same authors, or one that describes it in detail, can
  give the figures that the abstract leaves out (sources 119 and 124). Say in the citation where the figures come from.
- **Look at PubMed's "Similar articles"** and at the results of the web search for a free study on the same question
  (sources 118 and 162).

OpenAlex and Semantic Scholar can be wrong: check that the address holds the article, not a record, a supplement or another
version. **For the sources we really need only**, go further: the article's page on ResearchGate, the pages of the
first and last authors, the repositories of their universities, Europe PMC. Don't look in the Wayback Machine for
the pages of a publisher behind a paywall. Write in the source's `note` which routes were tried.

**Sites where the full text is easy to miss.** Expect one there, and try the route before
settling for the abstract. Add a line when another site turns out to hide one:

| site | what the tool shows | where the full text is |
|---|---|---|
| PubMed (`pubmed.ncbi.nlm.nih.gov`) | the abstract, and the buttons of its "Full text links" section in `full_text_links` | a `PMCID` (button "Free full text at PubMed Central") → `https://pmc.ncbi.nlm.nih.gov/articles/pmid/<PMID>/`; "Free article" under the DOI → the publisher's page, through the DOI. The other buttons ("Elsevier", "Atypon", "Wiley", "Silverchair full text link") lead to the publisher and do not say whether the text is free: try them |
| PubMed Central, older articles (scans) | the abstract, then "Full text PDF" and page numbers | `https://pmc.ncbi.nlm.nih.gov/articles/<PMCID>/pdf/` |
| Journal of Clinical Investigation (`jci.org`) | nothing, or the abstract on PubMed Central | `https://www.jci.org/articles/view/<number>/version/1/pdf/render.pdf`, the number being the end of the DOI (`JCI113961` → `113961`) |
| JACC journals (`jacc.org`) | the abstract, "FREE ACCESS" and "VIEW PDF" | `https://www.jacc.org/doi/pdf/<doi>` |
| SAGE journals (`journals.sagepub.com`) | on PubMed, only the abstract, with no mention of a free copy | `https://journals.sagepub.com/doi/pdf/<doi>` for the free articles; otherwise it leads back to the abstract |
| SSRN (`papers.ssrn.com`), preprints | the abstract page; the "Delivery.cfm" links lead back to it | open the abstract page with `fc_open_page` and ask the user to click "Download This Paper", then read the page shown. It is a preprint: say so in the source's `note` |
| Zenodo, `pure.*` and `repub.*` university pages | a short page around an embedded reader | the PDF address in `full_text_links`. Check that the PDF is the article cited: a Zenodo record can hold another one under the same title |
| NEJM (`nejm.org`), older articles | on PubMed, only the abstract | `https://www.nejm.org/doi/pdf/<doi>`, free for many older articles; when that PDF is a scan without text (one of 1994), `https://www.nejm.org/doi/full/<doi>` has the text. Recent ones (2024) ask for an account whose free access is too limited: settle for the abstract, don't ask the user |
| Cochrane Library (`cochranelibrary.com`) | on PubMed, only the abstract; the indexes can say "closed" | `https://www.cochranelibrary.com/cdsr/doi/<doi>/full`: open for recent reviews (those of 2018 and 2024 tried were; also on PubMed Central). "Unlock the full review" means locked, the PDF included (a review of 2008) |
| Theses in university repositories (e.g. `scholarlypublications.universiteitleiden.nl`) | a summary page, with a list of documents | the PDF of each chapter, or of the whole thesis: a chapter is often a published article that is behind a paywall elsewhere. For Leiden, `full_text_links` misses them, and the `/access/item.../view` links lead back to the summary: the PDFs are at `/download/1887/<handle>/<n>?col=...`, addresses listed in the `citation_pdf_url` tags of the page's HTML |
| University repositories (e.g. `deepblue.lib.umich.edu`) | found by a web search on the title, not from PubMed | the PDF link of the repository |
| Circulation and other AHA journals (`ahajournals.org`) | the abstract and the references, even with `/doi/pdf/` | not found yet: open the page and ask the user |
| Thyroid (`liebertpub.com`, redirected to `journals.sagepub.com`) | the abstract and the references, even with `/doi/pdf/` | not found yet: ask the user; look also for a copy on PubMed Central |
| WHO questions and answers (`who.int/news-room/questions-and-answers`) | the questions only: the answers open one at a time | the guideline or fact sheet that the page rests on, as a PDF; otherwise ask the user to open the one section needed |
| JAMA and its specialty journals (`jamanetwork.com`), articles of 1998 to 2013 tried | on PubMed, only the abstract | through the DOI: the page of the article holds the full text. Not for older ones: an article of 1993 (*Archives of Surgery*) shows "Get Access", and its PDF link leads back to the abstract |
| American Journal of Psychiatry (`psychiatryonline.org`) | on PubMed, only the abstract | `https://psychiatryonline.org/doi/pdf/<doi>`: free for an article of 1997, "No access" for one of 1987 |
| Psychosomatics (now on ScienceDirect), Gastroenterology (`gastrojournal.org`) | on PubMed, only the abstract | through the DOI ("Complimentary access"); for Gastroenterology, `https://www.gastrojournal.org/article/<PII>/pdf` |
| Norwegian repositories (`nva.sikt.no`, where `bora.uib.no` leads) | a summary page around an embedded reader | the address "embedded in the page" of `full_text_links`: a PDF, whose link expires after 10 minutes |
| Oxford University Press (`academic.oup.com`: JCEM, European Journal of Endocrinology, Sleep, ...) | the abstract and "Get access", even when an index says that the PDF is free | the articles of 1997 to 2014 tried are behind a paywall; a guideline of 2025 is open, after a robot check that the user passes in the window |
| NEJM Evidence (`evidence.nejm.org`) | on PubMed, only the abstract | `https://evidence.nejm.org/doi/pdf/<doi>` |
| Wiley (`onlinelibrary.wiley.com`), older articles | the abstract, with "PDF" and "Download PDF" buttons | not free: `/doi/pdf/<doi>` redirects to `/doi/abs/<doi>`, the abstract again (an article of 1977 tried). That redirect is the sign of a paywall: settle for the abstract |
| Wiley, when `/doi/pdf/<doi>` gives an embedded reader with no text instead of the abstract (an article of *Experimental Dermatology*, 2000) | "Skip to Article Content" only; the indexes say "closed" | the PDF is open to us: `https://onlinelibrary.wiley.com/doi/pdfdirect/<doi>`. Its footer says "Cochrane France", which is how Wiley labels our connection, from France; open access PDFs carry it too, so it does not tell whether the article is free elsewhere. Being in France does not open everything: when `/doi/pdf/` leads back to the abstract, `/doi/pdfdirect/` does too (two articles tried, of 1998 and 2015) |
| FASEB Journal (`faseb.onlinelibrary.wiley.com`), "FJ Express Summary" articles | the abstract, page and PDF locked | the "Supporting Information" of the same page, free: the PDFs `fsb2...-sup-000<n>.pdf` of `full_text_links` hold the printed summary and the complete online article (one of 2001). Take the latest version: there can be an erratum |
| Wiley's reader (`/doi/epdf/<doi>`), articles marked "Free to Read" | page 1 only, with "Downloading and printing are disabled" | in the same tab: the reader loads each page when it is scrolled into view. Scroll through all of them (its header gives their number), reading each page as it is displayed (one of 2003, 8 pages) |
| Gut (`gut.bmj.com`), articles of 2015 and 2017 tried | on PubMed, only the abstract, with no mention of a free copy | `https://gut.bmj.com/content/gutjnl/<volume>/<issue>/<first page>.full.pdf` |
| ScienceDirect, accepted manuscripts (an article of *The Lancet Haematology*, 2017) | not known from PubMed; OpenAlex gives the address | `https://www.sciencedirect.com/science/article/am/pii/<PII>`: the authors' version, as a PDF |
| FlipHTML5 (`fliphtml5.com/<a>/<b>`), flipbooks of booklets | a page around an embedded reader, with no text | the page images: `https://online.fliphtml5.com/<a>/<b>/files/large/<n>.webp`, `n` from 1 (the number of pages is `pageCount` in `javascript/config.js`). Download them into `work/` and read them as images |
| Simon Wessely's site (`simonwessely.com`), articles of this author on chronic fatigue, whatever the journal | nothing on PubMed or at the publisher | `https://simonwessely.com/papers-chronic-fatigue-syndrome/` numbers the articles; the PDF is `https://www.simonwessely.com/Downloads/Publications/CFS/<number>.pdf` (59, 104, 169 and 192 tried). For other authors too, search the web for the title: a personal site can hold a paywalled article |
| Blood (`ashpublications.org`) | for some articles, the abstract and an offer to buy, although PubMed says "Free article" | the second publisher's link of PubMed (Elsevier, `linkinghub.elsevier.com`): the same article in open archive on ScienceDirect |
| Journal of Bone and Mineral Research (now at `academic.oup.com`) | the abstract and "Get access", although PubMed says "Free article" | its former publisher: `https://onlinelibrary.wiley.com/doi/<doi>`, second link of PubMed (an article of 2013). Not for all: one of 1988 is paywalled at both. PubMed cuts long abstracts of that time ("ABSTRACT TRUNCATED"): Wiley and Oxford show them whole |
| Annals of Internal Medicine (`acpjournals.org`) | the abstract and an offer to buy, even for an article marked FREE | `https://www.acpjournals.org/doi/pdf/<doi>` for some, `https://www.acpjournals.org/doi/full/<doi>` for others (one of 2004): try both |
| Magnesium Research and other John Libbey journals (`jle.com`) | PubMed's link gives a 404; the article's page has the abstract and "Article offert aux utilisateurs connectés" | through the DOI, or a web search for the title. The text needs a free account, which gives one article a day: note it in `articles_to_get.md` |
| University of Zurich repository, ZORA (`zora.uzh.ch`) | time-outs at the old addresses, `https://www.zora.uzh.ch/id/eprint/<n>` | it moved: the new address is `https://www.zora.uzh.ch/handle/20.500.14742/<another number>`, which OpenAlex gives (`https://api.openalex.org/works/doi:<doi>?select=locations`). It has never opened either (blank page): try once, then note the article in `articles_to_get.md` |
| EFSA Journal (`efsa.onlinelibrary.wiley.com`), opinions of 2008 and 2026 tried | the abstract page; `/doi/pdf/` gives an embedded reader with no text | `https://efsa.onlinelibrary.wiley.com/doi/pdfdirect/<doi>`: the PDF, open access |
| Ichushi-Web (`search.jamas.or.jp`), the Japanese medical index | an ID and password page | not open without a subscription. CiNii Research (`https://cir.nii.ac.jp/articles?q=...`) is free and marks the records that are also in Ichushi; J-STAGE (`https://www.jstage.jst.go.jp/result/global/-char/ja?globalSearchKey=...`) searches the full texts, mostly free as PDFs. The text of old scans is unreliable: read the tables as images |
| SciSpace (`scispace.com`), copies of articles paywalled elsewhere | nothing on PubMed or at the publisher | a direct PDF, `https://scispace.com/pdf/<title>-<code>.pdf`, found by a web search on the title in `extended` mode (an article of 1983). A scan: check the figures against the abstract |
| ResearchGate (`researchgate.net/publication/<n>`), copies uploaded by the authors | "Download full-text PDF" and the first page only | the PDF address in `full_text_links` (an article of 2015, paywalled everywhere else). Found by a web search on the title in `extended` mode; OpenAlex does not know these copies. When the search does not give the page, the Wikidata entry of the article can hold its number `<n>` (one of 2014). The site can restrict access for a time: try again another day |
| Lippincott / Wolters Kluwer journals (`journals.lww.com`, redirected to `ovid.com`), older articles | nothing on PubMed, sometimes not even a DOI or a link | the table of contents of the issue, `https://journals.lww.com/<journal>/toc/<year>/<month>000` (`eurojgh/toc/1995/05000`), marks the free articles FREE; the text is at `https://journals.lww.com/<journal>/pages/articleviewer.aspx?year=1995&issue=05000&article=00005&type=Fulltext`, `article` being the rank in the issue (an article of 1995). Check the title |
| American Journal of Clinical Nutrition (now at Elsevier) | sometimes a 404: some DOIs still lead to Oxford, its former publisher | PubMed's Elsevier link (`linkinghub.elsevier.com/retrieve/pii/...`), which leads to ScienceDirect: open archive for the articles of 1999 and 2005 tried, whether PubMed says "Free article" or not |
| *Clinical Thyroidology* (`thyroid.org/wp-content/uploads/...clinthy_v<volume><issue>_<pages>.pdf`), newsletter of the American Thyroid Association | not on PubMed: found by a web search on the title of an article on the thyroid | no full text, but a free two-page summary of the article, with its methods, figures and a critical comment, often more precise than the abstract (3 articles of 2008 and 2012). Name it in the `locator` and the `note`; the `access` stays that of an abstract |
| USDA Agricultural Research Service (`ars.usda.gov/research/publications`), articles with an author there | not on PubMed: found by a web search on the title | no full text, but an "Interpretive Summary" by the authors, which can give more than the abstract |
| emc (`medicines.org.uk`), NIH ODS, Endocrine Society patient pages | the titles of collapsed sections | ask the user to click "Expand All" or to open the sections |

The text of a scanned PDF comes from character recognition: check its figures against the abstract.
Read in it the passage behind each figure you cite (an abstract can hide that a result rests on
two small trials), and store the full text's URL as the source's `url`. Say in the report which sources were read
only as abstracts.

**When a full text seems to exist but does not come at once** (a "Free article" label, a repository
copy, a link that leads to a robot check, a login or a page without the text), don't pass over it
silently: tell the user which source it is, where the full text seems to be and what blocked it, and
ask for help in the browser window (`fc_open_page`) when a click could open it. If it is still not
read at the end, list it in the report as "full text available, not read", apart from the sources
that have only an abstract, and write it in the source's `note`.

A paywalled article whose abstract states
the fact can be cited; one whose abstract does not cannot.

**When a text needs an account, or a site limits how many can be read**, don't ask the user each time: look
for another copy, then note the article in **`articles_to_get.md`**, with its address and a precise reason to
get it (what it could change on which card), and go on.

**Record how much was read** in the source's `access`, each time you read it or look for its full
text (`fc_add_source`, `fc_update_source`); `access_checked` takes the day's date by itself:

| `access` | when |
|---|---|
| `full_text` | the full text, or the whole page, was read (at least the passages behind the facts cited) |
| `abstract_untried` | only the abstract was read, and the full text is still to look for: the publisher's page was not tried, or a free copy is listed but was not reached (say where in the `note`). An index that says "closed" is not a try: indexes are wrong both ways |
| `abstract_paywalled` | only the abstract was read, **and** the publisher's page and PDF were tried and are behind a paywall, with no other free copy found |
| `unknown` | not recorded (the default, and the sources stored before this field) |

The references page of the site labels the sources read only as abstracts.

### Checking sources again for a full text

**When the user asks to continue fact-checking**, the sources already cited whose full text may never
have been looked for are part of the work, along with the new cards: those with access
`abstract_untried` or `unknown`. Each round starts with them:

1. List them with `fc_find_sources`, `access: ["abstract_untried", "unknown"]`, `include_cards: true`
   and `root_ids`, the subtree being fact-checked. When we are doing one card at a time, keep `include_cards` at `false` (its default): the other cards citing a source are not needed. Use `include_cards: true` when a source has just moved from an abstract to a full text: every card citing it must then be checked again against the full text, so the citing cards are needed. Take up to 10, those whose `note` names a copy
   to try first, then the other `abstract_untried`, then the `unknown`.
2. For each, look at its `note` and at `work/pages/log.jsonl` for what was tried, then follow the routine
   (see "The routine, for each source without a full text").
3. **Full text reached**: read the passages behind each card citing the source, and check the card and
   the justification against them. Correct what does not hold (`fc_update_card`, `fc_cite`), record
   the verdict again if the card changed, put the full text's address in `url`, and set `full_text`.
4. **Paywall met** at the publisher, and no free copy: set `abstract_paywalled`. These are not tried
   again unless the user asks.
5. **Not settled** (an error, a robot check, a site that does not open): keep `abstract_untried`, write
   what was tried and the day in the `note`, and tell the user.

Then draw new cards as usual ("at most 5" counts these only). Report the sources checked again
apart from the new cards, with how many are left.

Record the source with the fields a reader needs to find it:

| field | what | shown on the card |
|---|---|---|
| `url` | link to the article, document or page (a `doi` alone gives `https://doi.org/<doi>`) | yes, as the link |
| `venue` | journal name, or site or publisher name | yes |
| `title` | title of the article, document or book | yes |
| `year` | year of publication | yes |
| `access`, `access_checked` | how much was read, and the day it was last checked (above) | no |
| `doi`, `authors`, `kind`, `note` | to find it again and judge its weight (`kind`: article, review, meta-analysis, guideline, book, web, other) | no |

The citation as shown is casual: *link, venue, title, year*, e.g. "Cochrane Database of
Systematic Reviews, *Vitamin C for preventing and treating the common cold*, 2013".

### What a source studies

`subjects` says what the **document itself** studies, so that readers can find the documents with human data. Record it in
`fc_add_source` or `fc_update_source`, or for several sources with `fc_set_subjects`, once you have looked (the abstract is
enough when it says it):

| value | when |
|---|---|
| `humans`, `animals`, `lab` (one or more) | the document reports a study of its own: on people (trials, cohorts, surveys, cases, human tissue taken for the study), on living animals, or on cells and in test tubes. Cells of human origin grown in a laboratory are `lab` |
| `["none"]`, shown as "other subject" | looked at, and it studies none of these: a law, a chemistry reference, a history, a study of software |
| `["synthesis"]` | it runs no study of its own and rests on those of others: review, meta-analysis, guideline, textbook, reference page, whatever they are about. What a claim rests on goes in the justification of each citation (see "Stances and justifications") |
| `null`, shown as "not classified yet" | **nobody looked yet** (the default). Never use it for a document that was looked at |

- Don't deduce it from the title or the `kind` alone: a "review" can report cases, and a title can leave out that the subjects are mice.
- `references.html` filters the documents on it, "with" or "without" each of humans, animals, lab and summaries, and says how many are not
  classified yet (`server/site/evidence.js`). The cards are not filtered on it.
- Every source added from now on gets its `subjects`. Those stored before have none: `fc_find_sources` with `no_subjects: true` lists them. Go
  through them only when the user asks.

### Venues

`references.html` groups the sources by who publishes them, so the `venue` must be written the same
way every time:

- **Look first** with `fc_list_venues` and reuse the existing spelling. Otherwise, the full name of
  the journal or publisher ("Proceedings of the National Academy of Sciences", not "PNAS"), without
  volume, pages or how it was read: those go in the source's `note`. A city stays only when the
  name is ambiguous without it ("Medicine (Baltimore)").
- **Classify a new venue** with `fc_set_venues`; `fc_check` warns about those that are not. A venue
  is forgotten once no source has it, so classify it again after renaming it.

| type | what |
|---|---|
| `journal` | journals and book series, with a category |
| `institution` | health agencies, public bodies, learned societies; also *EFSA Journal*, which publishes the agency's opinions |
| `reference` | manuals, textbooks, databases, collections of drug labels |
| `other` | press, companies, patient associations, preprints, Wikipedia |

The categories of journals are `general-medicine`, `nutrition`, `endocrinology`,
`gastroenterology`, `immunology`, `neurology` (with psychiatry and psychology),
`other-specialties`, `pharmacology`, `biology`, `multidisciplinary`. A journal has one: the main
field of the journal, not of the article, and the more specific when two fit (*The Lancet
Haematology* is in `other-specialties`). When sources on a new subject need another category, add
it to `VENUE_CATEGORIES` (`server/db.js`) and its names to `shared/labels.js`.

## Reading a source in the browser

`fc_read_page` and `fc_open_page` drive one Google Chrome window that runs in
Docker (`browser/`, image `flashcards-browser`, container `fc-browser`) and shows on the user's X
session (the X11 socket and the Xauthority file are mounted; on Wayland through XWayland). Start
it first, on the host: `bin/browser start` (the first time, it builds the image, which takes a few
minutes). The tools refuse with `BROWSER_NOT_RUNNING` until then. The window stays open between calls. Its profile is kept in `work/browser-profile-chrome/`, so cookies and robot checks
passed once are remembered.

Robot checks such as Cloudflare's score the whole browser, and an automated one fails them (the
check loops). So Chrome runs as a plain process, without automation flags, with the host's GPU
when there is one and its own sandbox (the container drops Docker's seccomp filter for that).
While a page loads, the tool only lists the tab titles; it connects to the page to read it only
once the check is gone. PDFs are downloaded directly when their URL ends in `.pdf`, or when Chrome saves
the link as a file instead of showing it, and otherwise
fetched from inside the page shown in Chrome's viewer, then converted to text.

**Every url opens in a new tab**, and the older tabs stay, so that the user can go back to one and
find a full text in it. After a read, the tool closes the tab only when the outcome is certain
(`outcome` and `reason` in the result, `tab_open` says whether the tab stayed):

| outcome | tab | when |
|---|---|---|
| `full_text` | closed | a PDF with its text, or a long page with the sections of an article (or any long article of PubMed Central) |
| `http_error`, `unreachable`, `empty` | closed | a 403, 404 or other error, an unknown site, a page without even an abstract |
| `partial` | **open** | anything else: an abstract, a scanned PDF, an embedded reader, a long page without the usual sections (reviews, books, fact sheets), a page that offers to buy the article |
| `blocked` | **open** | a robot check |

So `partial` means "not sure", not "no full text". `fc_list_tabs` lists the open tabs with their number;
`fc_read_page` with `tab` reads one again, after the user clicked something in it. When you have
read the full text of a `partial` page yourself, close its tab with `fc_close_tabs`; leave open those
where a full text may still be found, and name them in the report. **Close tabs one by one, never all
of them at once**: for each, either the full text was read, or the publisher's page and its PDF link were
tried and lead to a paywall. The user may also have opened some of them. The tool cannot tell whether
a full text is the *right* article: check its title. And it can be wrong about `full_text`: a page can be
long because of readers' comments, which are worth reading too.

- **Automatic**: `fc_read_page` with `url`. While the page looks like a robot check, it waits (up
  to `wait_seconds`, 180 by default) for the user to pass it in the window, then returns the text.
  Tell the user before the call that a check may need a click. If it comes back `blocked`, ask the
  user to pass the check, then call `fc_read_page` with its `tab`.
- **Manual**: `fc_open_page` with `url` returns at once; the user passes the check or navigates
  to the right page and says it is ready; `fc_read_page` without `url` reads the tab in front, even one
  that the user opened by clicking a link.

**Ask for manual help instead of working around a page.** When a page read gives incomplete or
unusable text, switch to manual mode at once and ask the user, rather than trying other routes
(print views, PDF URLs, archive copies, the `web-fetch` agent, other tools). Signs: a robot check
or cookie gate that does not clear; a page whose sections are collapsed (e.g. an "Expand All"
button, as on the NIH ODS fact sheets, whose collapsed text holds only section summaries); a page
much shorter than expected, or missing a passage you know should be there; a login or paywall.
Open the page with `fc_open_page`, tell the user what to do in the window (pass the check, click
"Expand All", go to the right section), wait for them to say it is ready, then `fc_read_page`
without `url`. Never conclude that a passage is absent from a source on the strength of text
that may be incomplete.

**The PDFs the user saves** in the browser window (a "Download" button, a copy they fetched
themselves past a robot check) land in the **container's download folder**, `/tmp/Downloads` in
`fc-browser`, which the tools do not read. When the user says that a file is "in the downloads",
or when a full text you asked for help with does not come back as a page, look there:
`docker exec fc-browser ls -lt /tmp/Downloads`, then
`docker cp fc-browser:/tmp/Downloads/. work/browser-downloads/` and read the file from
`work/browser-downloads/` (`pdftotext -layout`; for a scan without a text layer, `pdftoppm -png`
and read the pages as images). Check the title: the folder keeps older files, and the name a site
gives a PDF rarely says what it is. Say in the source's `note` that the full text came that way,
and set its `access` to `full_text`.

**Every attempt is logged** in `work/pages/log.jsonl`, one JSON object per line: the time, the action
(`open` or `read`), the url asked for, the outcome (`opened`, `read`, `blocked` by a robot check, `unreachable`, `http_error` with its status, `error`), and for a
read the final url, title, length, saved file, full-text links, what was found (`content`) and whether the
tab stayed open (`tab_open`). Look there for what was tried, e.g.
`grep '"blocked"' work/pages/log.jsonl`. Web searches, and pages read with `WebFetch`, are not in it.

The text of every page read is saved in `work/pages/` (git-ignored): `grep` it for the passages
you need rather than reading it whole. Long pages come in parts (`offset`, `next_offset`). PDFs
are fetched with the browser's cookies and converted to text. `bin/browser stop` closes
it when the work is done.

## Analysing the collected full texts

The full texts read so far are gone through **one by one**, each drawn at random among those not
analysed yet. This is a separate task, done when the user asks for it. The table `fulltexts` tracks
it; the texts are copyrighted, so they are not in the database nor in git: each is a file
`work/fulltexts/<id>.txt`, copied there when the text is added, and exists only on the machine that
collected it.

1. **Draw** one with `fc_fulltext_candidates`. It gives the `file` to read, the stored `source` when
   there is one, and how many are left.
2. **Read the whole file**, in parts when it is long, and check that it is the article its title says.
   When it is not the full text (an abstract, a scan without text), look for a better copy and put it
   in place with `fc_add_fulltext` and `replace: true`, or dismiss it.
3. **Analyse it** as the user asks.
4. **Record** it with `fc_record_fulltext`: `analyzed` with a `note` of what was found and changed, or
   `dismissed` with the reason (not a full text, another article than expected, off topic). It is not
   drawn again, unless `fc_reset_fulltexts` puts it back. `title` and `source_id` correct what was
   guessed when the text was added.

**Adding the full texts collected later**: at the end of a fact-checking round, call
`fc_collect_fulltexts`. It adds the new full texts among the pages saved by `fc_read_page` in
`work/pages/`, and leaves out abstracts and other copies of a text already there. Look at the
`doubtful` texts it returns (long, but perhaps a paywalled page with its references) and add the good
ones with `fc_add_fulltext`. Add the same way a text saved elsewhere in `work/` (a PDF converted with
`pdftotext -layout`), with its `url` and `source_id`. There is one full text per source.

## Stances and justifications

Each citation has a stance:

- `supports`: the source states what the card states;
- `nuances`: the source backs the card with limits (a population, a dose, a condition, weaker
  evidence than the card implies);
- `contradicts`: the source states the opposite, or finds no effect where the card states one.

The **justification** (at most 1000 characters, in the card's language) says what the source
shows and why that supports, nuances or contradicts the card: the design and size when they
matter ("meta-analysis of 29 trials, 11,306 participants"), the result, and the link to the
card's claim. The optional `locator` points to the place (page, table, figure, section).

**For a summary of studies** (review, meta-analysis, guideline, reference page), the justification also says **what this claim rests on in it**,
because one review can rest on patients for a claim and on mice for the next:

- the summary says it → say it too: "the review bases this on three trials in patients", "on experiments in rats only";
- it does not say → write that: "the review does not say whether this comes from humans or animals". Don't guess from its title or its subject. When the
  claim matters (a dose, an effect, a risk), go back to the original study it cites (see "Reading a source").

When the claim turns out to rest on animals or cells only, the card says so in bold (see "Verdicts").

## Quotes

A citation can have **quotes**: what to look for in the source, for a reader who has its text. A quote is
the first words of a passage (`start`) and, optionally, its last words (`end`); the site shows `[…]` between them,
and the **length of the whole passage** in characters, which the tool measures in the text. A quote can so point to a full
paragraph without giving its content.
Set them with `fc_quote` right after `fc_cite`, while the text is at hand:

- choose the passage that backs the stance: the sentence with the result, not the background. The start and the end
  together must be enough to find it, and to see that it is about the claim of the card. The end is the first match after the
  start (within 5,000 characters): check that the `length` returned is that of the passage meant;
- in the **words and the language of the source**, never corrected nor translated; no `[…]` in the text itself;
- at most 255 characters, start and end together, and **3 quotes per card**, all its sources together: keep them for the
  sources that matter most, the contradicting or nuancing one included;
- `origin` says whether the passage is in the `abstract` or in the `full_text` (a web page counts as a full text),
  and `locator` in which section, page or table.

The tool looks for the quote in the collected full text of the source, or in the `file` given (an abstract or a page saved
in `work/pages/`), and refuses it when it is not there word for word (`QUOTE_NOT_FOUND`). Only spaces, line breaks and
typographic variants (quotation marks, dashes, words cut at the end of a line) are ignored. `ambiguous` in the
result means that several passages match: lengthen the start. Setting quotes replaces those of the citation, and raises the
version of the card, so that the readers who disagreed with it can look closer. Citations made before quotes existed have
none: add them only when the user asks.

## Warnings

A card can be taken for **advice**: medical, legal, financial, on safety... Each kind has a warning, which the site shows under the answer of
its cards ("This is not medical advice. Talk to a doctor..."). Decide card by card, from what a reader could **do** with it, not from its deck:

- **give the kind** when someone could act on the card about their own case: a dose, a treatment, a symptom, a right, an investment, a dangerous
  product. A card can have several;
- **give none** (`[]`) when it only explains: how a hormone is made, what a law is called, a history. That is an answer too: it says that someone looked;
- `null` means that nobody looked yet.

The kinds are data, not code: `fc_list_advice` gives them, and `fc_define_advice` adds one when none suits, with its text in English and in French. Say in it
what the card is not, and whom to ask. Reuse the existing kinds first, and tell the user about a new one. The pages under "Health and personal care" also have
their own line, whatever their cards.

## Verdicts

Weigh the sources by their kind and quality, not by their number.

- **The evidence supports the card** → `confirmed`.
- **The evidence supports a narrower or different statement** (mixed results, a smaller effect,
  only some populations) → rewrite the card to state what the evidence shows, including its
  uncertainty, then `corrected`. Cite the `nuances` and `contradicts` sources that motivated the
  change.
- **The evidence comes only, or mostly, from animals or laboratory cells** → the explanation must say so in
  bold next to the fact (see "Sources and certainty" in `writing_style.md`), and the justification of
  the citation names the animal. Look for human evidence before settling for it. A card that lacks
  the label is `corrected`, not `confirmed`.
- **Only contradicting evidence** → the card is wrong: correct it so that the supporting
  sources back the new statement (`corrected`), or delete it (`fc_delete_cards`) when there is
  nothing true worth asking. A card cited only by contradicting sources is a **problem** for
  `fc_check`.
- **No citable source found** either way → don't record a verdict. Tell the user: the card may
  be reworded, deleted, or left unchecked for now.

The tools enforce the rule that a checked card is backed: `fc_record_fact_check` needs at least
one `supports` or `nuances` citation, and `fc_uncite` or `fc_cite` refuse to remove the last one
from a checked card (`SOURCE_REQUIRED`); `fc_reset_fact_check` first.

The **summary** of `fc_record_fact_check` (at most 2000 characters) lists the supporting and the
contradicting queries run, and in one or two sentences how the evidence was weighed.

## The log

Every event of the fact-checking leaves an entry in `check_log`, written by triggers of the database, whatever the tool: nothing
has to be called for it, and nothing can avoid it. The site publishes the last 1,000 (`log.html`). The table holds at most
50 MB: past that, the database removes the oldest entries. No logged entry can be changed or deleted otherwise.

| kind | when | reason |
|---|---|---|
| `confirmed`, `corrected` | `fc_record_fact_check`; with the text before the check (since the previous verdict) and after, and the sources | required |
| `changed` | the text of a card with a verdict or a software check changes, which makes its check out of date (`fc_update_card`, `fc_edit_close`) | required |
| `evidence` | a citation of a card with a verdict is added, removed, or gets another stance or justification | required to remove (`fc_uncite`) |
| `reset` | `fc_reset_fact_check` | required |
| `deleted` | a card with a verdict, a citation or a "to be fact-checked" mark is deleted | required |
| `assessed` | the assessment of a verbatim fact changes | none: the assessment says it |
| `tested` | `fc_record_software_check` (`software_checks.md`) | required |

- **Without a reason, the change is refused** (`REASON_REQUIRED`) and nothing is written. The other changes (writing, moving,
  reordering, images, new cards) are not logged.
- **The reason is published**: write it for a reader, in one or two sentences (500 characters at most), in the language of the card. Say what
  was wrong and what the card says now, or what confirms it: "The dose was 25 to 35 mg, not 25 to 30: the full text gives it." Not
  "updated after check", nor how the source was reached, nor an undisclosed source. The searches go in the `summary`, which the site does not show.
- **To correct a checked card**: `fc_update_card` with a reason, `fc_cite`, then `fc_record_fact_check` with the reason of the whole. The site
  shows them as one entry.
- `fc_check_log` reads the log (`card_id`, `kind`): look at the history of a card before checking it again.
- The entries with the origin `reconstructed` ("illustrative" on the site) were deduced from the git history on 2026-12-25, before the log
  existed: their reasons come from the summaries, and some changes are missing.

## Life of a fact check

- A card edited after its fact check gets a warning in `fc_check` ("changed since its fact
  check") and `stale: true` in `fc_get_node`: check it again and record the verdict again (which
  records the new text), or `fc_reset_fact_check` to put it back among the candidates, marked "to be
  fact-checked". Until then the site labels it "To be fact-checked".
- A card with citations but no verdict is in progress: `fc_check` warns until it is finished.
- A source no card cites: cite it or `fc_delete_source` it.
- A mark given by mistake: `fc_unmark_no_source`, `fc_unmark_to_check`.

## Tools

| tool | input | effect |
|---|---|---|
| `fc_source_candidates` | `count`=15, `root_ids?[]`, `to_check`=false | random cards neither checked nor marked "no source" (with `to_check`: only those marked "to be fact-checked"), from the whole tree or the subtrees given, with stats |
| `fc_mark_no_source` / `fc_unmark_no_source` | `ids[]`, `reason` | set / remove the "no source" mark |
| `fc_mark_to_check` / `fc_unmark_to_check` | `ids[]`, `reason` (mark only) | set / remove the "to be fact-checked" mark |
| `fc_find_sources` | `query`="", `limit`=50, `include_cards`=false, `access[]?`, `root_ids[]?`, `no_subjects`=false | stored sources matching title, venue, authors, url or doi; all without query; with the citing cards on request; only those with one of the `access` values given, or cited in the subtrees given |
| `fc_add_source` | `title`, `venue`, `year?`, `url?`, `doi?`, `authors`, `kind`, `note`, `access?`, `access_checked?`, `subjects?` | the new source; `SOURCE_EXISTS` names the stored one with the same url or doi |
| `fc_update_source` | `id`, fields | the updated source |
| `fc_set_subjects` | `sources[{ids[], subjects}]` | records what several sources study; returns how many are left to look at |
| `fc_list_venues` | `type?`, `unclassified`=false | the venues with their type, category and number of sources |
| `fc_set_venues` | `names[]`, `type`, `category?` (journals) | sets the type and category of venues |
| `fc_get_source` | `id`, `include_cards` (required) | the source and its number of citations per stance; with `include_cards: true`, every card citing it; with `false`, nothing of these cards |
| `fc_delete_source` | `id` | deletes a source no card cites |
| `fc_cite` | `card_id`, `source_id`, `stance`, `justification`, `locator?` | adds or replaces the citation |
| `fc_quote` | `card_id`, `source_id`, `quotes[{start, end?, origin, locator?}]`, `file?` | sets the quotes of the citation (`[]` removes them), checked word for word in the source |
| `fc_uncite` | `card_id`, `source_id`, `reason` (checked card) | removes the citation and its quotes |
| `fc_record_fact_check` | `card_id`, `verdict`, `summary`, `reason`, `advice[]` | records the verdict, the warnings and the card's text; the reason is published in the log; returns `missing` |
| `fc_list_advice` / `fc_define_advice` | — / `code`, `texts{en, fr, ...}` | the kinds of warnings / adds or changes one |
| `fc_set_advice` | `ids[]`, `advice[]` or null | sets the warnings of cards |
| `fc_fact_check_gaps` | `root_ids[]?`, `count`=5 | the fact-checked cards that lack warnings, quotes or the subjects of a source |
| `fc_check_log` | `card_id?`, `kind?`, `limit`=20 | the log, newest first, with the texts before and after |
| `fc_reset_fact_check` | `ids[]`, `reason` | drops verdicts (citations stay), and marks the cards "to be fact-checked" |
| `fc_read_page` | `url?`, `tab?`, `wait_seconds`=180, `offset`=0, `limit`=20000 | text of a page read in a new tab of the visible browser, its `full_text_links`, `outcome`, `tab` and `tab_open`; without url, the tab given or the one in front |
| `fc_open_page` | `url` | opens the page in a new tab and returns at once |
| `fc_list_tabs` | — | the open tabs: `tab`, `title`, `url`, `asked`, `outcome`, `reason` |
| `fc_close_tabs` | `tabs[]` | closes these tabs |
| `fc_fulltext_candidates` | `count`=1 | random full texts not analysed yet, with their file, their source and the counts (`missing: true`: the file is not on this machine) |
| `fc_find_fulltexts` | `query`="", `status?` (`to_analyze`, `analyzed`, `dismissed`), `limit`=50 | the full texts matching title, url, note or source |
| `fc_collect_fulltexts` | `dir`=work/pages, `dry_run`=false | adds the new full texts of a folder; returns `added`, `already_there`, `doubtful` |
| `fc_add_fulltext` | `file`, `url?`, `title?`, `source_id?`, `replace`=false | adds one text file; `FULLTEXT_EXISTS` names the one with the same source, address or content |
| `fc_record_fulltext` | `id`, `outcome` (`analyzed`, `dismissed`), `note`, `title?`, `source_id?` | records the analysis |
| `fc_reset_fulltexts` | `ids[]` | puts full texts back among those to analyse |

`fc_get_node` shows each card's `citations`, `fact_check`, `no_source` and `to_check`.

## Where references are shown

- **Viewer**: under each card's explanation, its references (stance, source, justification, quotes), and
  in the card's header line its state (confirmed, corrected, in progress, no source needed, to be fact-checked). The
  **References** button in the header lists every source with the cards citing it; a card's
  "source ↗" opens that list at its source.
- **Site**: the state of a card above its question, wherever it is shown (deck page, search results, game): "Fact-checked" with
  the date, "To be fact-checked" (marked so, under way, or edited since the check), "No check needed", and nothing for the others, whatever their
  subject; the count of each on
  the deck page; under the explanation, a folded "References" list; `references.html` (linked from the
  header once a card cites something) lists every cited source with its citing cards, each
  linking to the card on its deck page. It has a section per type of venue, the journals divided by
  category, then a folded row per venue with its sources, newest first, and a filter on title,
  authors, year and venue. The search has a "Fact-checked only" filter: the cards with a
  verdict and not edited since.
