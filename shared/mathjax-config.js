// MathJax configuration shared by the web viewer and the generated site. shared/render.js marks
// maths with the "math" class and the \( \) / \[ \] delimiters; nothing else is typeset.
export const MATHJAX_URL = 'https://cdn.jsdelivr.net/npm/mathjax@4.1.3/tex-chtml.js';

export const mathjaxConfig = {
  tex: {
    inlineMath: [['\\(', '\\)']],
    displayMath: [['\\[', '\\]']],
    processEscapes: true,
    processEnvironments: true,
    tags: 'ams',
    macros: {
      N: '\\mathbb{N}',
      Z: '\\mathbb{Z}',
      Q: '\\mathbb{Q}',
      R: '\\mathbb{R}',
      C: '\\mathbb{C}',
      abs: ['\\left\\lvert #1 \\right\\rvert', 1],
      norm: ['\\left\\lVert #1 \\right\\rVert', 1],
    },
  },
  options: {
    ignoreHtmlClass: '.*|',
    processHtmlClass: 'math',
  },
};
