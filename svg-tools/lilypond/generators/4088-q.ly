% title: The plain tune, 4 measures of 4/4 in C major: melody E G, A F, D B, C in half notes over the held bass notes C, F, G, C.
\version "2.24.0"
\include "card.ily"
\include "improvisation.ily"
\score {
  \improvised "" \tuneChords \plainMelody \tuneBass
  \layout { }
}
