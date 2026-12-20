%% Shared settings for card images engraved with LilyPond (svg_images.md, svg-tools/lilypond/README.md).
%% A generator starts with:  \include "card.ily"
%% The page is exactly as tall as the music (one-page-breaking) and as wide as a system plus small
%% margins; render.mjs scales it to the 320-unit canvas, so the line width below fixes the scale of
%% the notation: every image has the same note size by default. (LilyPond's -dcrop is not used: it
%% stacks the systems again and ignores the spacing between them.)
%%
%% Smaller notation, to fit more measures per line: after the \include, widen the page, keeping
%% paper-width = line-width + 4mm, and at most 180mm wide (a staff space of about 3 units; readers
%% zoom on the image to read the details):
%%   \paper { line-width = 110\mm paper-width = 114\mm }
\version "2.24.0"

#(set-global-staff-size 20)

\paper {
  page-breaking = #ly:one-page-breaking
  paper-width = 94\mm
  left-margin = 3\mm
  right-margin = 1\mm
  top-margin = 0\mm
  bottom-margin = 1\mm
  top-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 1) (stretchability . 0))
  last-bottom-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 1) (stretchability . 0))
  indent = 0
  short-indent = 0
  line-width = 90\mm
  ragged-right = ##f
  ragged-last = ##f
  tagline = ##f
  print-page-number = ##f
  %% room between systems, ledger lines included, without spreading them over a page
  system-system-spacing = #'((basic-distance . 0) (minimum-distance . 0) (padding . 2.5) (stretchability . 0))
}

\header { tagline = ##f }

\layout {
  \context {
    \Score
    %% bar numbers only clutter one- to four-bar examples
    \remove "Bar_number_engraver"
  }
  \context {
    \Staff
    %% 4/4 rather than the C sign, as the cards name the metre with numbers
    \override TimeSignature.style = #'numbered
  }
}

%% \pianoExample upper lower: a grand staff (treble above, bass below) with the two hands.
pianoExample =
#(define-music-function (upper lower) (ly:music? ly:music?)
   #{
     \new PianoStaff <<
       \new Staff = "upper" { \clef treble #upper }
       \new Staff = "lower" { \clef bass #lower }
     >>
   #})
