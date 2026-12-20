% title: Charleston rhythm in 4/4: a C7 chord in both hands on beat 1 (dotted quarter) and on the "and" of beat 2 (eighth), then a half rest, in each of two measures.
\version "2.24.0"
\include "card.ily"
\score {
  \pianoExample
    \relative c' { \time 4/4 <e g c>4. <e g c>8 r2 | <e g c>4. <e g c>8 r2 \bar "|." }
    \relative c { \time 4/4 <c bes'>4. <c bes'>8 r2 | <c bes'>4. <c bes'>8 r2 \bar "|." }
  \layout { }
}
