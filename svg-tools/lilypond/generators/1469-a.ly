% title: Waltz rhythm in 3/4, C major: left-hand bass note on beat 1 (C, G, G, D), right-hand chord on beats 2 and 3 (C, C, G7, G7).
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 3/4 r4 <c e g> <c e g> | r4 <c e g> <c e g> | r4 <b f' g> <b f' g> | r4 <b f' g> <b f' g> \bar "|." }
    \relative c { \time 3/4 c4 r r | g4 r r | g4 r r | d'4 r r \bar "|." }
  \layout { }
}
