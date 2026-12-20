% title: Tresillo rhythm in 4/4: dotted quarter, dotted quarter, quarter (3 + 3 + 2 eighths), right-hand chords C then G7, left-hand octaves on the same rhythm.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 4/4 <c e g>4. <c e g>4. <c e g>4 | <b f' g>4. <b f' g>4. <b f' g>4 \bar "|." }
    \relative c { \time 4/4 <c c,>4. <c c,>4. <c c,>4 | <g g'>4. <g g'>4. <g g'>4 \bar "|." }
  \layout { }
}
