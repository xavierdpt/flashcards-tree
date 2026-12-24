% title: The tune with chromatic approach notes, 4/4, C major. Version A: an eighth note a semitone below leads into the next tune note. Version B: a grace note a semitone below comes just before each tune note.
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
    \fixed c'' { \time 4/4 \t e4. fis8 \t g4. gis8 | \t a4. e8 \t f4. cis8 | \t d4. ais,8 \t b,2 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    { \grace s8 \tuneChords }
    \fixed c'' { \time 4/4 \acciaccatura dis8 \t e2 \acciaccatura fis8 \t g2 | \acciaccatura gis8 \t a2 \acciaccatura e8 \t f2 | \acciaccatura cis8 \t d2 \acciaccatura ais,8 \t b,2 | \acciaccatura b,8 \t c1 \bar "|." }
    { \grace s8 \tuneBass }
  \layout { indent = 7\mm }
}
