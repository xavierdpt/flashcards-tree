// Markdown + maths rendering, shared by the web viewer (client/) and the site generator
// (server/export.js), so that cards look the same in both.
//
// Maths is written $...$ (inline) and $$...$$ (display). It is taken out of the text before
// Markdown runs (so that "_", "*" and "\" inside formulas are left alone), then put back as
// <span class="math">\(...\)</span> or <span class="math display">\[...\]</span>, which MathJax
// typesets in the browser (configuration: shared/mathjax-config.js). Code spans and fenced code
// blocks are left as they are. "\$" is a literal dollar sign.
import { marked } from 'marked';

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PH = (i) => `MATHPH${i}XEND`;
const PH_RE = /MATHPH(\d+)XEND/g;

/** Replace the maths of `src` with placeholders. Returns { text, maths: [{tex, display}] }. */
export function extractMath(src) {
  const maths = [];
  let out = '';
  let i = 0;
  const n = src.length;
  const atLineStart = (k) => k === 0 || src[k - 1] === '\n';
  while (i < n) {
    const c = src[i];
    // fenced code block: copy through to the closing fence
    if (atLineStart(i) && (src.startsWith('```', i) || src.startsWith('~~~', i))) {
      const fence = /^(`{3,}|~{3,})/.exec(src.slice(i))[1];
      let end = src.indexOf(`\n${fence}`, i + fence.length);
      end = end < 0 ? n : src.indexOf('\n', end + 1 + fence.length);
      if (end < 0) end = n;
      out += src.slice(i, end);
      i = end;
      continue;
    }
    // code span: copy through to the matching backtick run
    if (c === '`') {
      const run = /^`+/.exec(src.slice(i))[0];
      const close = src.indexOf(run, i + run.length);
      if (close >= 0) {
        out += src.slice(i, close + run.length);
        i = close + run.length;
      } else {
        out += run;
        i += run.length;
      }
      continue;
    }
    if (c === '\\' && src[i + 1] === '$') {
      out += '\\$';
      i += 2;
      continue;
    }
    if (c === '$' && src[i + 1] === '$') {
      const close = src.indexOf('$$', i + 2);
      if (close >= 0) {
        maths.push({ tex: src.slice(i + 2, close).trim(), display: true });
        out += PH(maths.length - 1);
        i = close + 2;
        continue;
      }
    }
    if (c === '$' && src[i + 1] && !/\s/.test(src[i + 1])) {
      // closing $: same paragraph, not escaped, not preceded by a space, not followed by a digit
      let k = i + 1;
      let found = -1;
      while (k < n) {
        if (src[k] === '\n' && src[k + 1] === '\n') break;
        if (src[k] === '\\') { k += 2; continue; }
        if (src[k] === '$') {
          if (!/\s/.test(src[k - 1]) && !/\d/.test(src[k + 1] ?? '')) found = k;
          break;
        }
        k++;
      }
      if (found > 0) {
        maths.push({ tex: src.slice(i + 1, found), display: false });
        out += PH(maths.length - 1);
        i = found + 1;
        continue;
      }
    }
    out += c;
    i++;
  }
  return { text: out, maths };
}

export function mathHtml({ tex, display }) {
  return display
    ? `<span class="math display">\\[${escapeHtml(tex)}\\]</span>`
    : `<span class="math">\\(${escapeHtml(tex)}\\)</span>`;
}

/** Markdown (with maths) to HTML. Not sanitized: the viewer runs DOMPurify on the result. */
export function renderMarkdown(src, { inline = false } = {}) {
  const { text, maths } = extractMath(src || '');
  const html = inline ? marked.parseInline(text) : marked.parse(text);
  return html.replace(PH_RE, (_, k) => mathHtml(maths[Number(k)]));
}

/** True if the text has maths in it (the site loads MathJax only on pages that need it). */
export const hasMath = (src) => extractMath(src || '').maths.length > 0;

// TeX commands with a character of their own: searchable by it and by the name of the command.
const TEX_SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ',
  kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ',
  chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ',
  Psi: 'Ψ', Omega: 'Ω', nabla: '∇', partial: '∂', infty: '∞', int: '∫', sum: '∑', prod: '∏', sqrt: '√', in: '∈',
};
// ... searchable by the character(s) typed for it only
const TEX_OPERATORS = {
  le: '<=', leq: '<=', ge: '>=', geq: '>=', ne: '!=', neq: '!=', times: '×', cdot: '·', div: '÷', pm: '±',
  to: '→', mapsto: '→', rightarrow: '→', approx: '≈', ldots: '...', cdots: '...', dots: '...',
};
// ... that only change how the formula looks
const TEX_LAYOUT = new Set(['left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'text', 'textbf', 'mathrm', 'mathbf',
  'mathbb', 'mathcal', 'mathit', 'operatorname', 'hat', 'tilde', 'bar', 'vec', 'dot', 'ddot', 'overline', 'quad', 'qquad',
  'displaystyle', 'limits', 'boldsymbol']);

/** A formula as a string to search in: "\lambda \le x_{1}" → "λ lambda <= x_1 λ<=x_1". */
export function mathText(tex) {
  let s = tex;
  for (let before = ''; before !== s;) { // nested fractions take several passes
    before = s;
    s = s.replace(/\\[dt]?frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1/$2');
  }
  s = s.replace(/\\[dt]?frac\s*(\w)\s*(\w)/g, '$1/$2').replace(/\\([{}])/g, (_, c) => (c === '{' ? '\u0001' : '\u0002'));
  const write = (names) => s
    .replace(/\\([a-zA-Z]+)/g, (_, name) => {
      if (TEX_LAYOUT.has(name)) return ' ';
      if (TEX_SYMBOLS[name]) return names ? ` ${TEX_SYMBOLS[name]} ${name} ` : TEX_SYMBOLS[name];
      return ` ${TEX_OPERATORS[name] ?? name} `;
    })
    .replace(/(\d)\\,(?=\d)/g, '$1').replace(/\\./g, ' ').replace(/[{}&]/g, '')
    .replace(/\u0001/g, '{').replace(/\u0002/g, '}');
  const readable = write(true).replace(/\s+/g, ' ').trim();
  const compact = write(false).replace(/\s+/g, '');
  return readable === compact ? readable : `${readable} ${compact}`;
}

/** Markdown (with maths) as plain text to search in: no markup, formulas by mathText(). */
export function searchText(src) {
  const { text, maths } = extractMath(src || '');
  return marked.parse(text).replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(PH_RE, (_, k) => mathText(maths[Number(k)].tex)).replace(/\s+/g, ' ').trim();
}
