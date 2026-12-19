// Building blocks for card illustrations written by hand or with string templates
// (svg_images.md). A generator prints the finished document to stdout:
//
//   import { svgDocument, text, palette } from '../lib/svg.mjs';
//   process.stdout.write(svgDocument({ height: 200, title: 'A unit circle', body: '...' }));

/** The site palette (server/site/style.css) plus a few distinct colours for series. */
export const palette = {
  primary: '#1e88e5',
  primaryDark: '#1565c0',
  primaryLight: '#d2e7fa',
  text: '#162142',
  grey: '#585a5e',
  greyLight: '#a8acb2',
  bg: '#ebf0f7',
  white: '#ffffff',
  // series: blue, orange, green, red, purple, teal (distinguishable, also in greyscale order)
  series: ['#1e88e5', '#f57c00', '#2e7d32', '#c62828', '#6a1b9a', '#00897b'],
};

/** System font stack: <img> SVGs cannot load web fonts. */
export const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Canvas width. On a phone the image is shown 260-330 CSS px wide (the card's content width), so
 * one unit is about one pixel: text below 13 units gets hard to read.
 */
export const WIDTH = 320;
export const MIN_FONT_SIZE = 13;

export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** Attributes object -> ' a="1" b="x"' (undefined and null are skipped, camelCase -> kebab-case). */
export function attrs(o = {}) {
  return Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${esc(typeof v === 'number' ? fmt(v) : v)}"`).join('');
}

/**
 * The whole document: viewBox 0 0 width height, a <title> first (the alternative text, required),
 * an optional <desc>, the system font, and a background (white by default; 'none' for none).
 */
export function svgDocument({ width = WIDTH, height, title, desc, body, background = palette.white, fontSize = 14 }) {
  if (!title) throw new Error('svgDocument: a title (alternative text) is required');
  if (!height) throw new Error('svgDocument: height is required');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(width)} ${fmt(height)}" width="${fmt(width)}" height="${fmt(height)}"` +
    ` font-family="${esc(FONT)}" font-size="${fontSize}" fill="${palette.text}">\n` +
    `<title>${esc(title)}</title>\n${desc ? `<desc>${esc(desc)}</desc>\n` : ''}` +
    `${background !== 'none' ? `<rect width="100%" height="100%" fill="${background}"/>\n` : ''}${body}\n</svg>\n`;
}

/** A text element; anchor: start | middle | end. */
export function text(x, y, str, { size, anchor, weight, fill, italic, ...rest } = {}) {
  return `<text${attrs({ x, y, fontSize: size, textAnchor: anchor, fontWeight: weight, fill, fontStyle: italic ? 'italic' : undefined, ...rest })}>${esc(str)}</text>`;
}

export function line(x1, y1, x2, y2, { stroke = palette.text, width = 1.5, ...rest } = {}) {
  return `<line${attrs({ x1, y1, x2, y2, stroke, strokeWidth: width, ...rest })}/>`;
}

/** An arrow head marker for marker-end="url(#<id>)" (orient "auto": "auto-start-reverse" is not rendered everywhere). */
export function arrowMarker(id = 'arrow', color = palette.text, size = 8) {
  return `<marker id="${esc(id)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${size}" markerHeight="${size}" orient="auto">` +
    `<path d="M0 0L10 5L0 10z" fill="${color}"/></marker>`;
}
