% title: The tune with richer harmony, 4/4, C major. Version A: Dm7 and G7 replace G in measure 3, with two-note left-hand chords. Version B: C7 is also added in the second half of measure 1.
\version "2.24.0"
\include "card.ily"
\include "improvisation.ily"
\paper {
  line-width = 130\mm paper-width = 134\mm
  score-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 4) (stretchability . 0))
}
\score {
  \improvised "A"
    \chordmode { c1 | f | d2:m7 g:7 | c1 }
    \tuneMelody
    \fixed c { <c e>1 | <f a> | <d c'>2 <g, f> | <c e>1 }
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \chordmode { c2 c:7 | f1 | d2:m7 g:7 | c1 }
    \tuneMelody
    \fixed c { <c e>2 <c bes> | <f a>1 | <d c'>2 <g, f> | <c e>1 }
  \layout { indent = 7\mm }
}
