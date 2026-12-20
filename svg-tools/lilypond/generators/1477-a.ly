% title: Boogie-woogie left hand in 4/4, swing: eighth notes C E G A B-flat A G E under a C7 chord, then F A C D E-flat D C A under F7; the right hand holds the chords.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c' { \time 4/4 \tempo "Swing" <e g bes>1 | <f a es'>1 \bar "|." }
    \relative c { \time 4/4 c8 e g a bes a g e | f,8 a c d es d c a \bar "|." }
  \layout { }
}
