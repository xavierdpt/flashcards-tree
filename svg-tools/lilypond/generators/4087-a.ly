% title: The tune with passing tones, 4/4, C major. Version A: quarter-note passing tones between the notes of the tune. Version B: dotted rhythm with eighth-note passing tones.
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
    \fixed c'' { \time 4/4 \t e4 f \t g2 | \t a4 g \t f2 | \t d4 c \t b,2 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \fixed c'' { \time 4/4 \t e4. f8 \t g2 | \t a4. g8 \t f4. e8 | \t d4. c8 \t b,2 | \t c1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
