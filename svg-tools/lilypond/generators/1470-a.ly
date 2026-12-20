% title: Alberti bass in 4/4, C major: left-hand eighth notes C G E G under a C chord, then B G F G under G7, below a right-hand melody in half notes.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 4/4 e2 c | d2 b \bar "|." }
    \relative c { \time 4/4 c8 g' e g c, g' e g | b,8 g' f g b, g' f g \bar "|." }
  \layout { }
}
