# Card images (SVG)

A card can have **one illustration**: an SVG image shown **under its explanation**, in the viewer
and on the published site. Most cards have none. Some don't need one, and each image is made by
hand, one card at a time. This document says which cards get one, how an image is made, and the
rules it follows.

A card can also have an image **under its question** and one **under its short answer**, when
that part of the card is a picture rather than text: sheet music, a chord diagram, a shape to
name. Those are content, not illustrations, and follow their own workflow: see "Question and
answer images" below. Everything else in this document (tools, size, checks, life of an image)
applies to all three **slots**.

An illustration can also be an interactive **3D scene** instead of an SVG, when the idea needs
several sides of an object or a movement in space: see `three_scenes.md`.

**A separate task.** Images are made only when the user asks for illustrations, never while
creating content. New cards and decks are always created without images. Writing, deepening,
rebalancing or editing decks never makes an image, even for a card that obviously needs one. New
cards simply join the pool that `fc_image_candidates` draws from.

## Where things are

| path | what | committed |
|---|---|---|
| `svg/<card id>.svg` | the illustration of card `<card id>`, under its explanation: with the two below, the only images the viewer and the site read | yes |
| `svg/<card id>-q.svg`, `svg/<card id>-a.svg` | the image under the question, under the short answer | yes |
| `svg-tools/node/generators/<key>.mjs` | the generator of an image made with Node.js; `<key>` is the image's file name without `.svg` (`12`, `12-q`, `12-a`) | yes |
| `svg-tools/python/generators/<key>.py` | ... made with Python | yes |
| `svg-tools/shell/generators/<key>.sh` | ... made by combining tools (bash) | yes |
| `svg-tools/lilypond/generators/<key>.ly` | ... music notation engraved with LilyPond (see `svg-tools/lilypond/README.md`) | yes |
| `svg-tools/lilypond/` | `lib/card.ily` (shared page settings, `\pianoExample`), `render.mjs` (LilyPond SVG → card image) | yes |
| `svg-tools/node/` | **one** Node project for all Node generators: `package.json`, `lib/` helpers | yes |
| `svg-tools/python/` | **one** Python environment for all Python generators: `requirements.txt`, `lib/` | yes |
| `docker/Dockerfile` | the project's image, where every generator runs, with the tools and packages installed | yes |
| `svg-tools/build.mjs` | runs a generator, checks the SVG, writes `svg/<id>.svg` | yes |
| `svg-tools/preview.mjs` | renders `svg/<id>.svg` to `work/svg-preview/<id>.png` so you can look at it | yes |
| database table `card_no_image` | cards judged not to need an image, with a short reason | (in the database) |

**Card ids are stable.** A card keeps its id when it moves to another deck or is edited, and the
id of a deleted card is never given to a new one. So `svg/<id>.svg` names its card for good, and
nothing needs to be renamed when the tree is restructured.

Every image has its **generator**, exactly one per image, kept in the repository. An image is
never edited by hand: change the generator and build again.

## Workflow: illustrating cards, one draw at a time

1. **Draw**: `fc_image_candidates` (default 15 cards). It returns random cards that have no image
   and are not marked "no image", each with its question, short answer, explanation, deck path
   and language, plus counts over the tree (`stats`). When the user names a part of the tree
   ("illustrate the knitting decks"), pass `root_ids` with the ids of those categories or decks:
   the draw then comes only from their subtrees, and `stats.scope` counts them.
2. **Judge each card** (see "Which cards get an image"). Mark **every card that doesn't need an
   image** in one call: `fc_mark_no_image` with `ids[]` and a short shared `reason`. Use one call
   per reason if the reasons differ. The cards that would benefit from an image stay unmarked and
   come back in later draws.
3. **Pick one card**: the one, among the draw, that **needs an illustration the most**. That is
   the card whose idea is hardest to get from text alone and easiest to see in a picture. Make
   **only that one** image in this draw.
4. **Choose the tools** (see "Choosing the tools") and write the generator
   `svg-tools/<ecosystem>/generators/<id>.<ext>`. It prints the SVG document on stdout.
5. **Build**: `bin/node svg-tools/build.mjs <id>` (`<id>-q`, `<id>-a` for the other slots).
   The build refuses an SVG that breaks the rules below, and writes nothing then.
6. **Look at it**: `bin/node svg-tools/preview.mjs <id>`, then read `work/svg-preview/<id>.png` (the
   image at a phone's width). Check that it is correct, legible and uncluttered, and that it fits
   the card. Fix the generator and build again until it is right.
7. `fc_sync_media`, once the image is finished (not at each build): it raises the version of the card,
   so that the readers who disagreed with it see it changed. Then `fc_check`: no problem and no warning
   about images.
8. **Report**: the card (id, question, full path of its deck), what the image shows, the tools
   used, and the cards marked "no image" with their reason.

Repeat with a new draw when the user asks for more. If a draw has no card worth illustrating,
mark the ones that don't need an image and say so. Don't force an image.

Generating and previewing images means writing and running programs. For images this is part of
the work and needs no extra confirmation. The rule against checking or extending content with
programs (CLAUDE.md) still applies to the cards themselves.

## Question and answer images

Some cards ask for, or answer with, something that only a picture states: "Play a polka rhythm
on the piano" is answered by a few measures of sheet music; "Name this chord" may show the chord.
Then the image is **part of the card's content**:

- It is made **with the card**, in the same piece of work, by whoever writes the card. It is not
  drawn from `fc_image_candidates`, and the "separate task" rule of illustrations doesn't apply.
  Create the cards first (the image is named after the card id), then write a generator for each
  question or answer that needs one, build, preview, and report the images with the cards.
- The text still carries what text can say: the short answer names the pattern in words (metre,
  what each hand plays), and the image shows it. The question or answer image must agree with
  the text and the explanation exactly; check every note in the preview.
- **Only where the card needs it.** Most cards of most decks have no question or answer image.
- **Size**: question and answer images are shown before the reveal buttons, so they stay
  landscape: height/width between 0.15 and 1.0 (checked), and they are displayed at most 45% of
  the screen tall. Same 320-unit canvas and other rules as illustrations.
- A "no image" verdict (`fc_mark_no_image`) is about the explanation's illustration only: a card
  can have an answer image and be marked "no image".
- **Music notation**: LilyPond generators (`svg-tools/lilypond/`), one example per image, on a
  grand staff (`\pianoExample`) for piano, in a simple key (C major unless the pattern needs
  another), with as many measures as the pattern needs to be recognisable (usually 2 to 4; two or
  three systems are fine within the proportions above). When the default note size is too big
  for the content, a generator can make the notation smaller, since readers can zoom on the image
  (see `svg-tools/lilypond/README.md`).

## Which cards get an image

An image earns its place when it shows something the text can only describe:

- **shape and space**: geometry, vectors, meshes, a garment pattern, a cloth simulation set-up,
  a camera frustum;
- **graphs of functions**, curves, fields, distributions, a comparison of rates of growth;
- **structures**: trees, graphs, linked data, memory layouts, matrices, pipelines, architecture
  and data-flow diagrams, state machines;
- **algorithms**: the steps of a sort, a traversal, a collision test, an iteration converging,
  shown as a sequence or an animation;
- **domain notations**: circuits and schematics, molecules and reactions, timing diagrams, maps.

It does **not** earn its place for a definition, a date, a name, a list of facts, syntax that the
explanation already shows as code, or an analogy that is clearer in words. An image that only
repeats the text, or decorates it, is worse than none. Those cards get `fc_mark_no_image`.

## What an image shows

- **Exactly the card's content**: what the question, the answer and the explanation say,
  drawn. Add no facts the card doesn't state, and never contradict it. If drawing the idea
  needs a fact you are not sure of, ask the user instead.
- **One idea**: few elements, labelled directly (no legend when a label fits next to the thing),
  with the essential part in the accent colour and the rest in greys.
- **The card's language**: labels in the language of its deck (`lang` in the draw).
- **Maths as in the cards**: TeX typeset by MathJax (below), not imitated with text.
- **A title**: the first child of the root is a `<title>` describing the image in one sentence
  (it becomes the alternative text). Add a `<desc>` for a complex image.

## Size and layout rules (mobile first)

The image is shown with `<img>`, full width of the card's content: **about 260–330 CSS px wide
on a phone**, at most 540 px on a desktop, and never taller than 70% of the screen.

**Readers can enlarge every image**: a click (or Enter) opens it over the page, fitted to the
screen; a click on it zooms 2.5× around the point clicked, and the view scrolls; a click beside
it, the close button or Escape closes it (`server/site/card-view.js`, and `CardImage` in the
viewer). So an image may hold more detail than fits comfortably at card size, as long as its
main idea, its overall shape, is clear without zooming. The proportions below still apply: they
keep the card readable. Text stays at the sizes below; small details (dense notation, a large
graph) can be smaller.

- **Canvas**: `viewBox="0 0 320 H"`, the default of the helpers. One unit is then about one
  pixel on a phone. Keep the root's `width`/`height` equal to the viewBox (in px).
- **Proportions**: height/width between 0.2 and 1.5 (checked). Prefer landscape or square,
  roughly 320 × 160 to 320 × 320. A tall image pushes the text off the screen. To show a
  sequence, prefer 2–4 small steps side by side or stacked within the limit, or an animation.
- **Text**: at least **13 units** (14–16 for labels, 12 never). Use the system font stack, the
  default of the helpers: an `<img>` SVG cannot load web fonts. Keep 8+ units of margin at the
  edges.
- **Strokes**: 1.5–2.5 units for lines that matter, 1 for axes and guides.
- **Colours**: the site palette (`palette` in `svg-tools/node/lib/svg.mjs`, `PALETTE` in
  `svg-tools/python/lib/svgdoc.py`). Use a white background (the default), dark text, and blue
  for the main element. For series, use `palette.series`. Never rely on colour alone: add
  labels or dashes.
- **Self-contained** (checked): no `<script>`, no `<foreignObject>`, no event handlers, no
  external `href`/`src`/`url()`/`@import`. Use internal references (`url(#gradient)`,
  `href="#id"`) and embedded `data:image/...` only.

## Animation

**When it helps, an image can be animated.** It is the natural choice for **algorithms** and
processes: the steps of a sort, a pointer moving through a list, a traversal visiting nodes, a
bounding volume hierarchy refining, a value converging, a state machine changing state, a
transition between two forms.

- Use **SMIL** (`<animate>`, `<animateTransform>`, `<animateMotion>`, `<set>`) or **CSS**
  (`@keyframes` in a `<style>` element). Both play inside `<img>`. Scripts don't, and there is
  no interaction (no click or hover): the animation plays by itself.
- **Loop it** (`repeatCount="indefinite"`, `animation-iteration-count: infinite`), with a
  pause of 1–2 s at the end of each cycle. The animation starts when the page loads, often before
  the reader reveals the explanation, so a one-shot animation would be over before anyone sees it.
- **Pace for reading**: about 1–2 s per step. Keep a cycle under about 15 s, and make the
  current step obvious (highlight, step counter, or a caption that changes with `<set>`).
- **The still frame must make sense on its own**: the document without animation (the
  attributes' base values, the CSS outside `@keyframes`) is what `preview.mjs` renders, what
  some readers see, and what is shown with reduced motion. Make it a meaningful state, usually
  the final one or a summary of all the steps.
- **Respect reduced motion**: with CSS, wrap the animations in
  `@media (prefers-reduced-motion: no-preference) { ... }`. With SMIL, prefer CSS for anything
  large or fast.
- No flashing (nothing faster than 3 changes per second), no motion that doesn't carry meaning.
- `preview.mjs` shows only the still frame, so check the timing in the generator code. When
  the timing matters, say so in the report, so that the user can look at it in the viewer.

## Choosing the tools

Any tool is fine as long as the generator is kept and the output follows the rules. Start from
the simplest that draws the idea well:

| subject | first choice |
|---|---|
| diagrams, geometry, small structures, animations | plain SVG from a Node generator with `lib/svg.mjs` (`svgDocument`, `text`, `line`, `arrowMarker`) |
| maths in any image | `lib/tex.mjs`: `await tex('...', { size })`, then `.place(x, baseline, { anchor })` |
| function plots, charts, trees, graphs, scales and axes | D3 with `lib/d3.mjs` (`d3Svg`), in Node |
| scientific plots, numerical data | Python matplotlib (`format='svg'`, then `with_title`) |
| electrical circuits | Python schemdraw |
| molecules, reactions | Python RDKit |
| graph layouts | D3 force layout, or Python networkx |
| music notation (staves, rhythms, chords) | LilyPond, `svg-tools/lilypond/` (`lib/card.ily`, `\pianoExample`) |
| several tools in one image | a shell generator that chains them, or that runs one in Docker |

A library-made SVG (matplotlib, schemdraw, ...) must still follow the rules: set its size to the
320-unit canvas, use the system font, insert the `<title>` (`with_title` in `svgdoc.py`) and
remove anything external. Keep the maths consistent with the cards: typeset with `tex.mjs`, or
with the library's own TeX engine when the library draws it.

## The tooling projects

Every generator runs in the project's Docker image (`docker/Dockerfile`), which holds the tools and
their packages. `bin/run` rebuilds it by itself when one of the files below changes.

- **Node** (`svg-tools/node/`): one `package.json` for every Node generator, a workspace of the
  project's. MathJax (pinned to the version the site uses), D3, jsdom and resvg (for previews)
  are installed. To add a dependency:
  `bin/run npm install --package-lock-only --save-exact -w svg-tools/node <pkg>`. Commit both
  `package.json` files and `package-lock.json`.
- **Python** (`svg-tools/python/`): one environment for every Python generator. Add the package
  with an exact version to `requirements.txt`. Generators import the helpers with
  `sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "lib"))`.
- **Shell** (`svg-tools/shell/`): bash generators that combine tools and print the final SVG.
- **LilyPond** (`svg-tools/lilypond/`): `.ly` files engraved by `render.mjs` with the image's
  LilyPond (2.24). Shared settings and helpers in `lib/card.ily`, on the include path. Details in
  `svg-tools/lilypond/README.md`.

Generators run with their ecosystem folder as the working directory and get `CARD_ID`,
`IMAGE_SLOT` (`explanation`, `question` or `answer`) and `SVG_TOOLS` in their environment. A generator reads nothing from the database: what it draws is
written in its code, so the image doesn't change when the card is reworded. When a card is
edited, check that its image still matches it.

## Life of an image

- **Card moved** to another deck: nothing to do (stable id).
- **Card edited**: check its image still fits; change the generator and build again if needed.
- **Image changed or removed**: `fc_sync_media`. Until then `fc_check` reports a problem and the site is
  not exported (`MEDIA_NOT_SYNCED`).
- **Card deleted**: delete its images (`svg/<id>.svg`, `svg/<id>-q.svg`, `svg/<id>-a.svg`) and
  their generators (`fc_delete_cards` and `fc_edit_close` list them in `orphaned_images`;
  `fc_check` warns until they are gone).
- **A "no image" verdict to revisit**: `fc_unmark_no_image` puts the cards back in the draws.
  `fc_mark_no_image` is refused for a card that has an image.
- **Rebuild everything** (after changing a helper or a dependency):
  `bin/node svg-tools/build.mjs --all`, then look at the images that changed (`git status svg/`), and run
  `fc_sync_media`.
- `fc_get_node` shows `image: "svg/<id>.svg"` or `no_image: <reason>`, and `question_image`,
  `answer_image`, on the cards concerned.

`fc_check` checks every image against the rules above (problems), and warns about images
without a card or without a generator, and generators without an image.

## Publishing

Images are files committed on main next to the database. The site export copies
the images of `svg/` into the site and shows each one with `<img>` under its part of the card
(question, short answer or explanation), with a `?v=<hash>` that changes when the image changes. `bin/publish` refuses while `svg/` has
uncommitted changes. The usual "commit" (CLAUDE.md) includes the images and generators, like
every pending change.
