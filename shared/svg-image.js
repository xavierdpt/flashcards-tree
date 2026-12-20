// Card images (svg_images.md): at most one SVG file per card and slot, shown with <img>:
//   svg/<card id>.svg     the explanation's illustration, shown under the explanation;
//   svg/<card id>-q.svg   the question's image, shown under the question;
//   svg/<card id>-a.svg   the answer's image, shown under the short answer.
// Card ids never change and are never reused (AUTOINCREMENT), so a file keeps its name when its
// card moves to another deck.
//
// This module holds the rules every image must follow, shared by svg-tools/build.mjs (which
// writes the files), FlashcardsTree.check() and the site export. Node-only (reads files).
import fs from 'node:fs';
import path from 'node:path';

/** Image slots of a card and the suffix of their file names (`<id><suffix>.svg`). */
export const SLOTS = { explanation: '', question: '-q', answer: '-a' };
const SUFFIX_SLOT = Object.fromEntries(Object.entries(SLOTS).map(([slot, sfx]) => [sfx, slot]));
/** An image key: `<card id>` (explanation), `<card id>-q` (question) or `<card id>-a` (answer). */
export const IMAGE_KEY_RE = /^([1-9]\d*)(-q|-a)?$/;
export const IMAGE_FILE_RE = /^([1-9]\d*)(-q|-a)?\.svg$/;
/** Ecosystem folders under svg-tools/ and the generator extension each one runs. */
export const GENERATOR_KINDS = { node: ['.mjs'], python: ['.py'], shell: ['.sh'], lilypond: ['.ly'] };

/** The key of a card's image in a slot: "12", "12-q", "12-a". */
export function imageKey(id, slot = 'explanation') {
  if (!(slot in SLOTS)) throw new Error(`unknown image slot "${slot}"`);
  return `${id}${SLOTS[slot]}`;
}

/** {id, slot} of an image key, or null. */
export function parseImageKey(key) {
  const m = IMAGE_KEY_RE.exec(String(key));
  return m ? { id: Number(m[1]), slot: SUFFIX_SLOT[m[2] ?? ''] } : null;
}

/** Keys of the images in `dir` (a Set of "12", "12-q", ...; empty if the folder does not exist). */
export function imageKeys(dir) {
  if (!dir || !fs.existsSync(dir)) return new Set();
  return new Set(fs.readdirSync(dir).map((f) => IMAGE_FILE_RE.exec(f)).filter(Boolean).map((m) => `${m[1]}${m[2] ?? ''}`));
}

/** Card ids that have an image in `slot` (default: the explanation) in `dir`. */
export function imageIds(dir, slot = 'explanation') {
  const ids = new Set();
  for (const k of imageKeys(dir)) {
    const p = parseImageKey(k);
    if (p.slot === slot) ids.add(p.id);
  }
  return ids;
}

/** Generator files under svg-tools: Map image key -> [absolute paths] (more than one is a problem). */
export function generatorFiles(toolsDir) {
  const out = new Map();
  if (!toolsDir) return out;
  for (const [kind, exts] of Object.entries(GENERATOR_KINDS)) {
    const dir = path.join(toolsDir, kind, 'generators');
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const ext = path.extname(f);
      const key = path.basename(f, ext);
      if (!IMAGE_KEY_RE.test(key) || !exts.includes(ext)) continue;
      const list = out.get(key) ?? [];
      list.push(path.join(dir, f));
      out.set(key, list);
    }
  }
  return out;
}

/**
 * Allowed height/width of an image, by slot. An explanation's illustration can be up to 1.5 times
 * as tall as wide; a question or answer image sits above the reveal buttons, so it stays landscape.
 */
export const RATIO_LIMITS = { explanation: [0.2, 1.5], question: [0.15, 1.0], answer: [0.15, 1.0] };

const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(tag)?.slice(2).find((v) => v !== undefined);

/** The opening <svg ...> tag of the document, or null. */
function rootTag(svg) {
  const body = svg.replace(/^\uFEFF?\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?/i, '');
  const m = /^<svg\b[^>]*>/i.exec(body);
  return m ? m[0] : null;
}

/** The text of the root's <title> (the image's alternative text), or ''. */
export function imageTitle(svg) {
  const m = /<svg\b[^>]*>\s*<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(svg);
  if (!m) return '';
  return m[1].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/** viewBox of the root as {x, y, width, height}, or null. */
export function imageViewBox(svg) {
  const tag = rootTag(svg);
  const vb = tag && attr(tag, 'viewBox');
  if (!vb) return null;
  const n = vb.trim().split(/[\s,]+/).map(Number);
  if (n.length !== 4 || n.some((x) => !Number.isFinite(x))) return null;
  return { x: n[0], y: n[1], width: n[2], height: n[3] };
}

/**
 * Problems of an SVG document ([] = fine). The image is shown with <img>, so scripts never run
 * and nothing outside the file loads: these rules keep it self-contained, scalable and accessible.
 */
export function svgProblems(svg, slot = 'explanation') {
  const problems = [];
  const tag = rootTag(svg);
  if (!tag) return ['the document does not start with an <svg> element'];
  if (attr(tag, 'xmlns') !== 'http://www.w3.org/2000/svg') problems.push('the root <svg> needs xmlns="http://www.w3.org/2000/svg"');
  const vb = imageViewBox(svg);
  if (!vb) problems.push('the root <svg> needs a viewBox="x y width height"');
  else if (vb.width <= 0 || vb.height <= 0) problems.push('the viewBox width and height must be positive');
  else {
    const ratio = vb.height / vb.width;
    const [min, max] = RATIO_LIMITS[slot] ?? RATIO_LIMITS.explanation;
    if (ratio > max) problems.push(`the image is too tall for a phone: height/width is ${ratio.toFixed(2)} (max ${max} for a ${slot} image)`);
    if (ratio < min) problems.push(`the image is too flat: height/width is ${ratio.toFixed(2)} (min ${min} for a ${slot} image)`);
  }
  for (const a of ['width', 'height']) {
    const v = attr(tag, a);
    if (v !== undefined && !/^\d+(\.\d+)?(px)?$/.test(v.trim())) problems.push(`the root ${a} must be a number of px (or absent), not "${v}"`);
  }
  if (!imageTitle(svg)) problems.push('the first child of the root must be a non-empty <title> (the alternative text)');
  if (/<script\b/i.test(svg)) problems.push('no <script>');
  if (/<foreignObject\b/i.test(svg)) problems.push('no <foreignObject> (typeset maths to paths: svg-tools/node/lib/tex.mjs)');
  if (/\son[a-z]+\s*=/i.test(svg)) problems.push('no event handler attributes (on...)');
  if (/(?:href|src)\s*=\s*["']\s*(?!#|data:image\/)[^"']/i.test(svg)) problems.push('no external references (href/src other than "#..." or data:image/)');
  if (/@import|url\(\s*["']?(?!#)/i.test(svg)) problems.push('no @import or url(...) other than url(#...)');
  return problems;
}

/** Short content hash, used to bust browser caches when an image changes. */
export function contentVersion(svg) {
  let h = 2166136261;
  for (let i = 0; i < svg.length; i++) h = Math.imul(h ^ svg.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}
