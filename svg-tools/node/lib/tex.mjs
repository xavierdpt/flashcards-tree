// Maths in card illustrations: TeX typeset by MathJax 4 (the version the site uses) into SVG
// paths, so the image needs no font and looks like the maths of the cards. The macros of the
// site (\R, \abs{}, ...) are available.
//
//   import { tex } from '../lib/tex.mjs';
//   const f = await tex('\\int_0^1 x^2\\,dx', { size: 16 });
//   f.width, f.height, f.ascent              // in user units, for layout
//   f.place(x, baselineY, { anchor: 'middle' })  // an <svg> element to put in the body
import { mathjaxConfig } from '../../../shared/mathjax-config.js';

let ready;
async function mathjax() {
  if (!ready) {
    ready = (async () => {
      const MathJax = (await import('@mathjax/src')).default;
      await MathJax.init({
        loader: { load: ['input/tex', 'output/svg'] },
        tex: { tags: 'none', macros: mathjaxConfig.tex.macros },
        // fontCache 'none': every glyph is an inline path, so formulas never clash on ids;
        // no inline line breaks: one formula is one <svg>
        output: { fontCache: 'none', linebreaks: { inline: false } },
      });
      return MathJax;
    })();
  }
  return ready;
}

/**
 * Typeset `src`. size: font size in user units (1 em). color: fill of the glyphs.
 * Returns { width, height, ascent, descent, place(x, y, {anchor}) }: y is the baseline.
 */
export async function tex(src, { size = 16, display = false, color } = {}) {
  const MathJax = await mathjax();
  const node = await MathJax.tex2svgPromise(src, { display });
  const html = MathJax.startup.adaptor.outerHTML(node);
  if (/data-mjx-error|merror/.test(html)) {
    const msg = /data-mjx-error="([^"]*)"/.exec(html)?.[1] ?? 'TeX error';
    throw new Error(`tex(${JSON.stringify(src)}): ${msg}`);
  }
  if ((html.match(/<svg\b/g) ?? []).length !== 1) throw new Error(`tex(${JSON.stringify(src)}): MathJax returned several pieces`);
  const svg = /<svg[\s\S]*<\/svg>/.exec(html)[0];
  const [vx, vy, vw, vh] = /viewBox="([^"]+)"/.exec(svg)[1].split(/\s+/).map(Number);
  // the viewBox is in thousandths of an em, with the baseline at y = 0
  const k = size / 1000;
  const width = vw * k;
  const height = vh * k;
  const ascent = -vy * k;
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
    .replace(/\sdata-(?:mml-node|c|latex|latex-item|semantic-[a-z-]+)="[^"]*"/g, '')
    .replace(/currentColor/g, color ?? 'currentColor');
  const place = (x, y, { anchor = 'start' } = {}) => {
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    const r = (n) => Math.round(n * 100) / 100;
    return `<svg x="${r(left)}" y="${r(y - ascent)}" width="${r(width)}" height="${r(height)}" viewBox="${vx} ${vy} ${vw} ${vh}" overflow="visible"${color ? ` color="${color}"` : ''}>${inner}</svg>`;
  };
  return { width, height, ascent, descent: height - ascent, place };
}
