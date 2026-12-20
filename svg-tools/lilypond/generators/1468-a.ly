% title: Polka rhythm in 2/4, C major: left-hand bass notes on the beats (C G, G D, G D, C G), right-hand staccato chords on the off-beats (C, G7, G7, C).
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 2/4 r8 <c e g>-. r <c e g>-. | r8 <b f' g>-. r <b f' g>-. | r8 <b f' g>-. r <b f' g>-. | r8 <c e g>-. r <c e g>-. \bar "|." }
    \relative c { \time 2/4 c8 r g r | g8 r d' r | g,8 r d' r | c8 r g r \bar "|." }
  \layout { }
}
