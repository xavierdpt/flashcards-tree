% title: The tune with arpeggios, 4/4, C major. Version A: eighth notes of each chord under the tune notes on beats 1 and 3. Version B: each tune note is a quarter note followed by two chord notes in eighths.
\version "2.24.0"
\include "card.ily"
\include "improvisation.ily"
\paper {
  line-width = 130\mm paper-width = 134\mm
  score-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 4) (stretchability . 0))
}
\score {
  \improvised "A"
    \tuneChords
    \fixed c'' { \time 4/4 \t e8 c g, c \t g e c e | \t a f c f \t f c a, c | \t d b, g, b, \t b, g, d, g, | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \fixed c'' { \time 4/4 \t e4 g,8 c \t g4 c8 e | \t a4 f8 c \t f4 a,8 c | \t d4 g,8 b, \t b,4 d,8 g, | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
