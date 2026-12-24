% title: The tune with sixths, 4/4, C major. Version A: the tune in half notes with a parallel line a sixth below. Version B: sixths with quarter-note passing tones.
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
    \fixed c'' { \time 4/4 <g, \t e>2 <b, \t g> | <c \t a> <a, \t f> | <f, \t d> <d, \t b,> | <e, \t c>1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \fixed c'' { \time 4/4 <g, \t e>4 <a, f> <b, \t g>2 | <c \t a>4 <b, g> <a, \t f> <g, e> | <f, \t d> <e, c> <d, \t b,>2 | <e, \t c>1 \bar "|." }
    \tuneBass
  \layout { indent = 7\mm }
}
