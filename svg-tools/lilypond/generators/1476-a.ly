% title: Habanera rhythm in 2/4, C major: left hand dotted eighth, sixteenth, eighth, eighth on C G E G, then G D B D; right-hand chords C and G7 held for each measure.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 2/4 <c e g>2 | <b f' g>2 | <b f' g>2 | <c e g>2 \bar "|." }
    \relative c { \time 2/4 c8. g'16 e8 g | g,8. d'16 b8 d | g,8. d'16 b8 d | c8. g'16 e8 g \bar "|." }
  \layout { }
}
