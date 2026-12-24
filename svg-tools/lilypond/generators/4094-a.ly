% title: The tune with a walking bass, 4/4, C major. Version A: left hand in quarter notes C B A G, F A C A, G B D B, C. Version B: left hand C B G G-flat, F A C A-flat, G B D D-flat, C.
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
    \tuneMelody
    \fixed c { c4 b, a, g, | f, a, c a, | g, b, d b, | c1 }
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \tuneMelody
    \fixed c { c4 b, g, ges, | f, a, c aes, | g, b, d des | c1 }
  \layout { indent = 7\mm }
}
