% title: The tune with several techniques combined, 4/4, C major. Version A: embellished melody over single bass notes. Version B: melody in sixths over a broken-chord left hand in eighth notes.
\version "2.24.0"
\include "card.ily"
\include "improvisation.ily"
\paper {
  line-width = 130\mm paper-width = 134\mm
  score-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 4) (stretchability . 0))
}
\score {
  \improvised "A"
    \chordmode { c1 | f | d2:m7 g:7 | c1 }
    \fixed c'' { \time 4/4 \t e4 f8 fis \t g4. gis8 | \t a4 g \t f e | \t d8 e d c \t b,4. \t c8~ | \t c1 \bar "|." }
    \fixed c { c1 | f, | d2 g, | c1 }
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \chordmode { c1 | f | d2:m7 g:7 | c1 }
    \fixed c'' { \time 4/4 <g, \t e>2 <b, \t g> | <c \t a> <a, \t f> | <f, \t d> <d, \t b,> | <e, \t c>1 \bar "|." }
    \fixed c { c8 g e' g c g e' g | f, c a c f, c a c | d a c' a g, d f d | c g c'2. }
  \layout { indent = 7\mm }
}
