%% Shared by the cards of the deck "Improvising on a simple melody and bass": the plain tune, and the
%% layout of an answer (two versions, A and B, one system each). Include it after card.ily.
\version "2.24.0"

%% \t note: a note of the plain tune, with a blue head.
t = #(define-music-function (note) (ly:music?)
   #{ \tweak color #(rgb-color 0.1176 0.5333 0.898) #note #})

%% The tune in the text colour for the questions, in blue for the answers.
plainMelody = \fixed c'' { \time 4/4 e2 g | a f | d b, | c1 \bar "|." }
tuneMelody = \fixed c'' { \time 4/4 \t e2 \t g | \t a \t f | \t d \t b, | \t c1 \bar "|." }
tuneBass = \fixed c { c1 | f, | g, | c }
tuneChords = \chordmode { c1 | f | g | c }

%% \improvised label chords upper lower: one system with chord names and a label on its left.
improvised =
#(define-music-function (label chords upper lower) (string? ly:music? ly:music? ly:music?)
   #{
     <<
       \new ChordNames { #chords }
       \new PianoStaff \with { instrumentName = \markup \bold \fontsize #2 #label } <<
         \new Staff = "upper" { \clef treble #upper }
         \new Staff = "lower" { \clef bass #lower }
       >>
     >>
   #})
