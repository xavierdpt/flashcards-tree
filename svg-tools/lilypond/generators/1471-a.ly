% title: Pop/rock eighth-note accompaniment in 4/4: right-hand chords repeated in eighth notes (C, G as D G B, A minor, F), left-hand root octaves held as whole notes (C, G, A, F).
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c' {
      \time 4/4
      \repeat unfold 8 { <c e g>8 } | \repeat unfold 8 { <d g b>8 } | \break
      \repeat unfold 8 { <c e a>8 } | \repeat unfold 8 { <c f a>8 } \bar "|."
    }
    \fixed c { \time 4/4 <c, c>1 | <g, g>1 | <a, a>1 | <f, f>1 \bar "|." }
  \layout { }
}
