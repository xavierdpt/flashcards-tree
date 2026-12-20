% title: Stride piano in 4/4, C major: the left hand alternates low bass octaves on beats 1 and 3 (C then G, or G then D under G7) with a middle-register chord on beats 2 and 4, under a simple right-hand melody.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c'' { \time 4/4 c4 e g e | a4 g e2 | f4 d b g | c1 \bar "|." }
    \relative c {
      \time 4/4
      <c c,>4 <e g c> <g, g,> <e' g c> | <c c,>4 <e g c> <g, g,> <e' g c> |
      <g, g,>4 <f' g b> <d d,> <f g b> | <c c,>4 <e g c> <g, g,> <e' g c> \bar "|."
    }
  \layout { }
}
