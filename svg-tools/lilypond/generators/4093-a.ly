% title: The tune with a broken-chord left hand, 4/4, C major. Version A: left hand in quarter notes, root, fifth, tenth, fifth. Version B: the same in eighth notes.
\version "2.24.0"
\include "card.ily"
\include "improvisation.ily"
\paper {
  line-width = 130\mm paper-width = 134\mm
  score-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 4) (stretchability . 0))
}
\score {
  \improvised "A"
    \tuneChords
    \tuneMelody
    \fixed c { c4 g e' g | f, c a c | g, d b d | c g e'2 }
  \layout { indent = 7\mm }
}
\score {
  \improvised "B"
    \tuneChords
    \tuneMelody
    \fixed c { c8 g e' g c g e' g | f, c a c f, c a c | g, d b d g, d b d | c g e'2. }
  \layout { indent = 7\mm }
}
