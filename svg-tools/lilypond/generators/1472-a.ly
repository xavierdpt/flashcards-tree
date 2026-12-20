% title: Ballad left-hand arpeggios in 4/4: eighth notes C G E G twice under a C chord, then A E C E twice under an A minor chord, the right hand holding the chords; pedal changed at each chord.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c' { \time 4/4 <e g c>1 | <e a c>1 \bar "|." }
    \fixed c { \time 4/4 c,8\sustainOn g, e g, c, g, e g, | a,8\sustainOff\sustainOn e c' e a, e c' e \bar "|." }
  \layout { }
}
