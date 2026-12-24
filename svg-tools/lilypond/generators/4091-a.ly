% title: The tune with syncopation, 4/4, C major. Version A: the second note of each measure comes on the and of beat 2, tied over beat 3. Version B: every note after the first comes half a beat early, tied over the beat.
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
    \fixed c'' { \time 4/4 \t e4. \t g8~ \t g2 | \t a4. \t f8~ \t f2 | \t d4. \t b,8~ \t b,2 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \fixed c'' { \time 4/4 \t e4. \t g8~ \t g4. \t a8~ | \t a4. \t f8~ \t f4. \t d8~ | \t d4. \t b,8~ \t b,4. \t c8~ | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
