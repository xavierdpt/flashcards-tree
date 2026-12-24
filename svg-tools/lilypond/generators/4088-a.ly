% title: The tune with neighbour tones, 4/4, C major. Version A: each note of the tune moves to the scale note above and back. Version B: each note moves to the scale note below and back.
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
    \fixed c'' { \time 4/4 \t e8 f e4 \t g8 a g4 | \t a8 b a4 \t f8 g f4 | \t d8 e d4 \t b,8 c b,4 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \fixed c'' { \time 4/4 \t e8 d e4 \t g8 f g4 | \t a8 g a4 \t f8 e f4 | \t d8 c d4 \t b,8 a, b,4 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
