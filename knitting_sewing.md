# More content for knitting and sewing: proposals

Status: **finished: all five batches applied on 2026-12-22.** Ids of the decks created: S6 436, S7 437, S14 439, S15 440, K3 442, K4 443, K6 444,
K14 446, V1 449, V3 450. Ids of the categories created: "Sewing materials and tools" 433, "Stitches and
seams" 434, "Garment construction" 435, "Mending and alterations" 438, "Knitting techniques" 441,
"Knitting projects" 445, "Vocabulaire de la couture" 447, "Vocabulaire du tricot" 448.
Batch 2: S5 451, S10 453, S11 454, S12 455, K2 457, K5 458, K11 459, K12 460, V2 461, V4 462; categories
"Sewing patterns and fitting" 452, "Knitting materials and tools" 456.
Batch 3: S1 463, S2 464, S3 465, S4 466, S8 467, S9 468, S13 469, K1 470, K7 472, K8 473, K9 474,
K10 475, K13 476; category "Knitted fabrics" 471.
Batch 4: ST1 477, ST2 479, ST3 481, KT1 482, KT2 484; categories "Machine sewing" 478, "Making garments"
480, "Textures, cables and lace" 483.
Batch 5: SP1 486, SP2 487, SP3 488, SP4 489, SP5 490, KP1 492, KP2 493, KP3 494; categories "Professional
sewing" 485, "Professional knitting" 491.

## What the tree had before batch 1

| category | decks (10 cards each) | free slots |
|---|---|---|
| Sewing (id 7) | tools and notions (11), fabrics, fibers and grain (12), hand stitches (13), sewing machine basics (14), seams and seam finishes (15) | 0 |
| Knitting (id 8) | tools and yarn (16), basic techniques (17), stitch patterns (18), reading patterns (19) | 1 |

These nine decks cover the first steps. What is missing:

- **Sewing** stops at the seam: nothing on closures, hems, darts, sleeves or pockets, on
  using a paper pattern, on fitting, or on repairing clothes.
- **Knitting** names each technique once: one cast-on, two decreases, one card on cables, one on
  colorwork, none on lace. Nothing on correcting mistakes, finishing, or how a garment is built.

## Proposed tree

Decks to write are marked **new**, those written **done**; the others existed before. Each new deck has about 10
cards. In total: 46 new decks, about 460 cards: 23 for sewing, 19 for knitting and 4 of French vocabulary.
Among them, 8 are professional and 5 are theory. The codes (S1, K1, SP1, ST1, V1...) are only for discussing the proposals: they are
not part of the titles.

**Professional content is kept apart.** It goes only in a subtree or a deck with "professional" in its
title: here, the subtrees "Professional sewing" and "Professional knitting". The decks under them don't
repeat the word. All the other decks stay at the level of someone who makes and repairs their own
clothes.

**Theory is kept apart too**, in decks or subtrees with "theory" in their title. There are few theory
decks, so each one sits next to the practical decks it explains, rather than in a separate subtree.

### Where practice stops and theory starts

Sort a card by what its **question** asks:

> **Would the answer change what you do, choose or fix in a project?**
> Yes → practice. No, it explains how the material, the structure or the machine works → theory.

| subject | practice | theory |
|---|---|---|
| bias | Why are strips cut on the bias used to bind curved edges? | What happens to the angle between warp and weft when a fabric is pulled on the bias? |
| darts | How do you press a bust dart? | Why can't a flat piece of fabric cover a bust without darts, seams or easing? |
| wool | Which yarns must not be machine-washed? | What in the structure of a wool fiber makes it felt? |
| lockstitch | Bobbin thread shows on top: what do you adjust? | How does the hook pass the upper thread around the bobbin? |

- **"Why" is not a sign of theory.** A reason that fits in one step and justifies a gesture stays with
  the gesture, usually in the card's explanation. It becomes theory when it needs concepts of its own
  (fiber structure, curvature, loop geometry).
- **A calculation made for a project is practice** (K11, S13). Where its formula comes from is theory.
- **Professional comes first**: a card that only matters in the trade goes in the professional subtrees,
  even when it is theoretical. If theory builds up there, it gets its own theory deck inside them.
- **Basic vocabulary is practice**: naming or recognizing a tool, a stitch or a fabric (what the bias is,
  which two threads form a lockstitch) is needed to follow instructions.
- With these rules, the existing cards stay where they are.

### The tree

```
Sewing (7)
├── Sewing materials and tools
│   ├── Sewing tools and notions (11)
│   ├── Fabrics, fibers and grain (12)
│   ├── S1  Common fabrics and their uses                     done (463)
│   ├── S2  Threads, needles and interfacing                  done (464)
│   └── ST1 Theory of woven fabrics                           done (477)
├── Stitches and seams
│   ├── Hand stitches (13)
│   ├── Machine sewing
│   │   ├── Sewing machine basics (14)
│   │   ├── S3  Sewing machine problems and their causes      done (465)
│   │   └── ST2 Theory of machine stitching                   done (479)
│   ├── Seams and seam finishes (15)
│   └── S4  Sewing knit fabrics                               done (466)
├── Making garments
│   ├── Garment construction
│   │   ├── S5  Darts, pleats and gathers                     done (451)
│   │   ├── S6  Hems, facings and bindings                    done (436)
│   │   ├── S7  Zippers, buttons and other closures           done (437)
│   │   ├── S8  Sleeves and collars                           done (467)
│   │   └── S9  Pockets and waistbands                        done (468)
│   ├── Sewing patterns and fitting
│   │   ├── S10 Reading a sewing pattern                      done (453)
│   │   ├── S11 Laying out and cutting fabric                 done (454)
│   │   ├── S12 Measurements, ease and fitting                done (455)
│   │   └── S13 Basics of drafting patterns                   done (469)
│   └── ST3 Theory of garment shaping                         done (481)
├── Mending and alterations
│   ├── S14 Mending clothes                                   done (439)
│   └── S15 Altering clothes                                  done (440)
└── Professional sewing
    ├── SP1 Tailored jackets                                  done (486)
    ├── SP2 Couture techniques                                done (487)
    ├── SP3 Pattern grading and marker making                 done (488)
    ├── SP4 Industrial machines, stitches and seams           done (489)
    └── SP5 Garment production and quality control            done (490)

Knitting (8)
├── Knitting materials and tools
│   ├── Knitting tools and yarn (16)
│   ├── K1  Yarn fibers                                       done (470)
│   ├── K2  Yarn weights, labels and substitution             done (457)
│   └── KT1 Theory of fibers and yarns                        done (482)
├── Knitting techniques
│   ├── Basic knitting techniques (17)
│   ├── K3  Cast-ons and bind-offs                            done (442)
│   ├── K4  Increases, decreases and short rows               done (443)
│   ├── K5  Knitting in the round                             done (458)
│   └── K6  Finding and fixing knitting mistakes              done (444)
├── Knitted fabrics
│   ├── Knitting stitch patterns (18)
│   ├── Textures, cables and lace
│   │   ├── K7  Ribs and knit-purl textures                   done (472)
│   │   ├── K8  Cables                                        done (473)
│   │   └── K9  Lace knitting                                 done (474)
│   ├── K10 Colorwork                                         done (475)
│   └── KT2 Theory of knitted fabrics                         done (484)
├── Knitting projects
│   ├── Reading knitting patterns (19)
│   ├── K11 Gauge and sizing calculations                     done (459)
│   ├── K12 Sweater construction                              done (460)
│   ├── K13 Socks                                             done (476)
│   └── K14 Blocking, seaming and finishing                   done (446)
└── Professional knitting
    ├── KP1 Writing and grading knitting patterns             done (492)
    ├── KP2 Industrial knitting machines                      done (493)
    └── KP3 Industrial knitted fabrics                        done (494)

Vocabulaire des travaux d’aiguille (10)
├── Vocabulaire de la couture
│   ├── Vocabulaire de base de la couture (23, renamed)
│   ├── V1  Vocabulaire du montage des vêtements              done (449)
│   └── V2  Vocabulaire des patrons et de la coupe            done (461)
├── Vocabulaire du tricot
│   ├── Vocabulaire de base du tricot (24, renamed)
│   ├── V3  Vocabulaire des techniques de tricot              done (450)
│   └── V4  Vocabulaire des modèles de tricot                 done (462)
└── Vocabulaire des autres travaux textiles (25)
```

Sewing is full, so its first new deck requires grouping its five decks (materials: 11, 12;
stitches: 13, 14, 15). Every other category is created only when its first decks are written.
"Making garments" is created with ST3: it groups "Garment construction" and "Sewing patterns and
fitting", which also frees the slot that "Professional sewing" needs. In the same way, "Machine sewing"
and "Textures, cables and lace" are created when ST2 and KT2 would otherwise not fit.

## Sewing decks

**S1. Common fabrics and their uses.** Recognizing a fabric and choosing it for a project: plain,
twill and satin weaves; denim, poplin, muslin, flannel, jersey, fleece; fabric weight in g/m²;
drape against body.

**S2. Threads, needles and interfacing.** All-purpose, buttonhole and elastic thread; universal,
microtex, jeans, leather and twin needles; when to change a needle; fusible and sew-in, woven and
non-woven interfacing.

**S3. Sewing machine problems and their causes.** From a symptom to its cause: skipped stitches,
thread breaking, puckering, bobbin thread showing on top, needle breaking, fabric not feeding.
*The "loops underneath" card is already in deck 14.*

**S4. Sewing knit fabrics.** Direction of greatest stretch, stretch percentage, negative ease, stretch
stitches, twin-needle hems, stabilizing shoulder seams, avoiding wavy seams.
*The needle and zigzag cards are already in deck 14.*

**S5. Darts, pleats and gathers.** Making a flat fabric fit a volume: sewing and pressing a dart,
single-pointed and double-pointed darts, knife, box and inverted pleats, gathering with two rows of
long stitches, easing, tucks, princess seams.

**S6. Hems, facings and bindings.** Double-fold, blind, rolled and faced hems; letting a garment
hang before hemming; what a facing does; making and applying bias binding; mitering a corner.

**S7. Zippers, buttons and other closures.** Centered, lapped, invisible and fly zippers; size and
direction of buttonholes; placing buttons; hooks and eyes, snaps, elastic casings.

**S8. Sleeves and collars.** Set-in, raglan and kimono sleeves; the sleeve cap and its ease; matching
notches; flat, stand and rolled collars; the collar stand; the undercollar; cuffs and plackets.

**S9. Pockets and waistbands.** Patch, in-seam, slant and welt pockets; reinforcing the
corners; straight and contoured waistbands; elastic waists; belt loops.

**S10. Reading a sewing pattern.** Grainline arrow, "cut on fold", notches, dots, cutting lines for
several sizes, lengthen/shorten line; the envelope and its yardage table; choosing a size from body
measurements rather than ready-to-wear size.

**S11. Laying out and cutting fabric.** Straightening the grain, folding the fabric, aligning the
grainline with the selvage, one-way layouts, matching stripes and plaids, cutting slippery fabric,
marking.
*Grain, bias, nap and prewashing are already in deck 12.*

**S12. Measurements, ease and fitting.** Where to measure bust, waist and hip; wearing ease and design
ease; what drag lines point to; full and small bust adjustments; swayback; fitting with a
muslin.
*Ease is defined in the knitting deck 19: link the decks rather than repeat it.*

**S13. Basics of drafting patterns.** From block to pattern: moving a dart, slash and spread, adding
flare, adding seam allowances, truing seams, checking that two edges match; drafting a circle skirt.
*The definitions of sloper (149) and muslin (150) were moved from deck 22 to S13 and S12, and replaced
there by a card on weaving and one on quilting.*

**S14. Mending clothes.** Sewing on a button, closing an open seam, darning, patching from the inside
or the outside, visible mending and sashiko, repairing a fallen hem, stopping a tear.

**S15. Altering clothes.** Shortening trousers while keeping the original hem, taking in side seams,
tapering a leg, replacing a zipper, letting out a seam, what cannot easily be altered.

### Sewing theory

**ST1. Theory of woven fabrics.** Interlacing and floats; how plain, twill and satin differ in strength,
sheen and drape; thread count and cover; yarn crimp; shear on the bias; why fabrics shrink, crease and
fray.
*Recognizing and choosing fabrics is in S1. The elastic parameters are in "Fabric material parameters"
(79): link the two.*

**ST2. Theory of machine stitching.** How the needle's scarf and the loop let the hook catch the thread;
the role of the take-up lever; the balance of the two tensions; hook timing; the feed cycle; how
lockstitch, chainstitch and overlock differ in thread path, stretch and unravelling.
*Fixing a symptom is in S3.*

**ST3. Theory of garment shaping.** Developable and doubly curved surfaces; a dart as an angle removed
from a flat sheet; why a dart can be moved around its point; seams that absorb darts; ease and gathers
as extra length; why the sleeve cap has its shape; how the grain changes the drape.
*Sewing darts is in S5, moving them on a pattern in S13.*

### Professional sewing

**SP1. Tailored jackets.** Full canvas, half canvas and fused fronts; pad stitching the lapel and
collar; the roll line; taping the edges; shaping with the iron; the sleeve head and shoulder pad;
bagging the lining; baste fittings.
*Collars and set-in sleeves in general are in S8.*

**SP2. Couture techniques.** Draping on a dress form; thread tracing; underlining and interlining; hand-rolled
hems; hand-picked zippers; bound buttonholes; boning and inner waist stays; matching and appliquéing
lace.

**SP3. Pattern grading and marker making.** Grade rules and grade points; base size; even and uneven
grades; size charts and fit models; markers, marker efficiency, and single-size and mixed-size markers;
spreading and cutting in plies.
*Drafting a single size is in S13.*

**SP4. Industrial machines, stitches and seams.** Industrial and domestic machines; lockstitch, chainstitch,
overlock and coverstitch and where each is used; the stitch classes (301, 401, 504...) and seam classes
of the standards; stitches per inch; needle and thread choice; feed systems; seam slippage and pucker.
*Domestic machine problems are in S3.*

**SP5. Garment production and quality control.** The tech pack and bill of materials; proto, fit, size-set and
pre-production samples; measurement tolerances; the order of operations and bundles; standard minutes;
in-line and final inspection; acceptance sampling (AQL).

## Knitting decks

**K1. Yarn fibers.** Wool and its elasticity, superwash wool, merino, alpaca, mohair, cotton, linen,
silk, acrylic, nylon in sock yarn; what each does to warmth, drape and washing; felting.

**K2. Yarn weights, labels and substitution.** Order of the weights from lace to bulky, reading a
label, wraps per inch, metres per 100 g, computing how many balls to buy, what to compare when
replacing a yarn, holding two strands together.
*The definition of weight and DK against fingering are already in deck 16.*

**K3. Cast-ons and bind-offs.** Knitted, cable, provisional and tubular cast-ons; stretchy and
three-needle bind-offs; which edge suits which use; avoiding a tight edge.
*The long-tail cast-on and basic bind-off are already in deck 17.*

**K4. Increases, decreases and short rows.** M1L and M1R, kfb, lifted increases; centered double
decreases (s2kp) and sk2p; paired decreases; spreading shaping evenly; what short rows do, wrap and turn,
German short rows.

**K5. Knitting in the round.** Joining without twisting, marking the start of the round, double-pointed
needles, magic loop, two circulars, avoiding ladders, the jog in stripes, why gauge differs from flat
knitting, steeks.

**K6. Finding and fixing knitting mistakes.** Reading the fabric, picking up a dropped stitch with a
crochet hook, twisted stitches, accidental yarn overs, laddering down to an error, tinking and
frogging, lifelines.

**K7. Ribs and knit-purl textures.** 2x2 and twisted rib, moss stitch, basketweave, broken rib, slipped
stitch patterns, brioche; which fabrics lie flat, pull in or stretch, and why.

**K8. Cables.** Notation (C4F, C4B), crossing every few rows, working without a cable needle, why cables
pull the fabric in, why the background is usually purled, reading a cable chart, honeycomb and braid.
*How a cable is made and which way it leans are already in deck 18.*

**K9. Lace knitting.** Pairing yarn overs and decreases to keep the stitch count, reading a lace chart,
"no stitch" squares, lace knitting against knitted lace, lifelines, why lace must be
blocked, feather and fan.

**K10. Colorwork.** Fair Isle, catching long floats, color dominance, tension of floats, intarsia and
when to choose it, mosaic knitting, duplicate stitch, contrast between colors.
*The definition of stranded colorwork is already in deck 18.*

**K11. Gauge and sizing calculations.** Number of stitches for a width, effect of a gauge error on a
finished size, washing the swatch, swatching in the round, fitting a pattern repeat, rate of decrease
along a sleeve, choosing a size from ease.
*What a swatch is and correcting gauge are already in deck 16.*

**K12. Sweater construction.** Top-down and bottom-up; raglan, circular yoke, drop shoulder and set-in
sleeve; seamed against seamless; underarm stitches; neckline shaping; picking up a button
band.

**K13. Socks.** Parts of a sock, cuff-down and toe-up, heel flap and gusset, turning the heel, short-row
heel, Kitchener stitch at the toe, negative ease, reinforcing the heel.

**K14. Blocking, seaming and finishing.** Wet, steam and spray blocking; which fibers must not be
steamed; mattress stitch; Kitchener stitch; picking up stitches; weaving in ends; sewing on a sleeve.
*Kitchener stitch is taught here; K13 only says where it is used.*

### Knitting theory

**KT1. Theory of fibers and yarns.** Protein, cellulose and synthetic fibers; scales, crimp and
felting; moisture absorption; staple and filament; woollen and worsted spinning; S and Z twist; why plied
yarns are balanced; yarn count systems (tex, denier, metric count).
*Choosing a fiber is in K1. This deck also serves sewing: link it with deck 12.*

**KT2. Theory of knitted fabrics.** The geometry of a loop; courses and wales; why knits stretch, and
more in width than in height; why stockinette curls and ribs pull in; why knits ladder; why a single-ply
yarn can make the fabric slant; why stitches are wider than tall.
*Deck 18 has a short card on curling: this deck gives the mechanism. Industrial structures are in KP3.*

### Professional knitting

**KP1. Writing and grading knitting patterns.** Schematics; grading a garment over many sizes; keeping
stitch repeats across sizes; stating gauge, yardage and ease; style sheets; the roles of the technical
editor and of test knitters.
*Calculations for one garment are in K11.*

**KP2. Industrial knitting machines.** Latch needles; flat-bed and circular machines; machine gauge (needles
per inch) against stitch gauge; cut-and-sew, fully fashioned and seamless garments; linking; weft against
warp knitting.

**KP3. Industrial knitted fabrics.** Knit, tuck and miss stitches; single jersey, rib, interlock and purl
structures; piqué, fleece and jacquard; tricot and raschel; stitch length and fabric weight; spirality,
shrinkage and laddering.
*Hand-knitted textures are in K7.*

## French vocabulary decks

In French, with cards on the model of decks 23 and 24: from a notion, named in English, to the French
term. They cover the terms of the practical decks, not those of the professional and theory decks.

**V1. Vocabulaire du montage des vêtements.** *Ourlet, fronces, pli creux, parementure, doublure,
fermeture à glissière, boutonnière, tête de manche, poche passepoilée, surpiquer.*

**V2. Vocabulaire des patrons et de la coupe.** *Patron, cran, pliure du tissu, sens du poil, aisance,
emmanchure, empiècement, entoilage thermocollant, toile, cranter.*

**V3. Vocabulaire des techniques de tricot.** *Augmentation, diminution, rangs raccourcis, aiguilles
circulaires, aiguilles double pointe, anneau marqueur, maille glissée, relever les mailles, rentrer les
fils, blocage.*

**V4. Vocabulaire des modèles de tricot.** The usual abbreviations (*m., rg, end., env., ens.*), and
*jacquard, point ajouré, encolure, talon, pelote, grille*.

## Suggested order

The most useful decks first, for someone who already knows the current ones:

1. **Batch 1, the everyday gaps:** S7 closures, S6 hems, S14 mending, S15 altering; K6 fixing mistakes,
   K14 finishing, K3 cast-ons and bind-offs, K4 shaping; V1 and V3.
2. **Batch 2, making a garment:** S10, S11, S5, S12; K5, K11, K12, K2; V2 and V4.
3. **Batch 3, going further:** S1, S2, S3, S4, S8, S9, S13; K1, K7, K8, K9, K10, K13.
4. **Batch 4, theory:** ST1, ST2, ST3; KT1, KT2. Each explains practical decks written before it.
5. **Batch 5, professional:** SP1 to SP5; KP1 to KP3. It comes last because these decks build on the
   general ones (SP1 on S8, SP3 on S13, KP1 on K11).

## Left out of this proposal

- **Images.** Many of these techniques are movements that a picture shows better than words. By
  default the cards are written without illustrations, which can be made later.
- **Crochet, embroidery and the other textile crafts**, and the history of sewing and knitting.

## Decided

- **Level** (user's decision): professional content is welcome, in decks or subtrees with
  "professional" in their title. The other decks stay intermediate.
- **Theory** (user's decision): theoretical content is welcome, in decks or subtrees with "theory" in
  their title. The line between practice and theory is accepted (see "Where practice
  stops and theory starts").
- **French vocabulary** (user's decision): a bit more of it, proposed as V1 to V4.
- **Pace** (user's decision): one batch at a time. The next batch starts only when the user asks for it.
- **Decks** (user's decision): all of them, in the five batches above.
