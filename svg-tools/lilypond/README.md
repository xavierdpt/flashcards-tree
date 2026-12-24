LilyPond generators (svg_images.md): `generators/<key>.ly`, music notation engraved by
[LilyPond](https://lilypond.org) (2.24, in the project's Docker image). The key is the
card id with the slot suffix, usually `<card id>-a` for an answer image (`-q` for a question,
nothing for an explanation).

A generator is a plain LilyPond file:

```lilypond
% title: Waltz rhythm in 3/4: bass note on beat 1, chord on beats 2 and 3.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 3/4 r4 <c e g> <c e g> | ... }   % right hand, treble staff
    \relative c   { \time 3/4 c4 r r | ... }               % left hand, bass staff
  \layout { }
}
```

- The first `% title:` line is the image's alternative text (the `<title>`): describe the music
  in one sentence (metre, key, what each hand plays).
- `lib/card.ily` (on the include path) sets the page so that it fits the music exactly, the line
  width that fixes the note size, numbered time signatures, no bar numbers, and defines
  `\pianoExample upper lower` (a grand staff: treble and bass clefs). Add shared helpers there.
- One full-width system holds about 2 to 4 measures. Longer examples break into two or three
  systems; the build refuses an image outside the slot's proportions (height/width at most 1.0
  for a question or answer image, about three systems of grand staff).
- **Smaller notation** when the default is too big for the content: after the `\include`, widen
  the page, `\paper { line-width = 110\mm paper-width = 114\mm }` (paper width = line width +
  4mm). Everything is scaled down to the same 320-unit canvas, so more measures fit per line and
  per image. Readers can enlarge any image (a click opens it fitted to the screen, a second click
  zooms 2.5×), so small notation is fine as long as the shape of the pattern is still visible at
  card size: up to 180mm (a staff space of about 3 units on a phone). Check the preview
  (`--width 300`, and `--width 750` for the zoomed view) for crowding.
- **Coloured notes**: `\tweak color #(rgb-color r g b) note` (0 to 1) is kept by `render.mjs`. For the deck on
  improvising, `lib/improvisation.ily` holds the plain tune, `\t` (a note of the tune, in blue) and
  `\improvised label chords upper lower` (a grand staff with chord names and an A/B label).
- `render.mjs` runs LilyPond with the SVG backend and turns its page into a card image: the
  320-unit canvas, the `<title>`, the palette's text colour, no point-and-click links.
  `bin/node svg-tools/build.mjs <key>` runs it and checks the result; `bin/node svg-tools/preview.mjs
  <key>` renders it at a phone's width.
- Prefer `\relative` or `\fixed` input, and check the octaves in the preview: a wrong octave mark
  moves a whole passage.
