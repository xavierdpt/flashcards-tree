// D3 without a browser: a jsdom document holding the <svg>, for charts, function plots, trees,
// graphs, ... (svg_images.md).
//
//   import { d3Svg } from '../lib/d3.mjs';
//   const { d3, svg, toString } = d3Svg({ height: 240, title: 'Graph of sin x' });
//   svg.append('path')...;
//   process.stdout.write(toString());
import * as d3 from 'd3';
import { JSDOM } from 'jsdom';
import { FONT, WIDTH, palette } from './svg.mjs';

export { d3 };

export function d3Svg({ width = WIDTH, height, title, desc, background = palette.white, fontSize = 14 }) {
  if (!title) throw new Error('d3Svg: a title (alternative text) is required');
  if (!height) throw new Error('d3Svg: height is required');
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const svg = d3.select(document.body).append('svg')
    .attr('xmlns', 'http://www.w3.org/2000/svg')
    .attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height)
    .attr('font-family', FONT).attr('font-size', fontSize).attr('fill', palette.text);
  svg.append('title').text(title);
  if (desc) svg.append('desc').text(desc);
  if (background !== 'none') svg.append('rect').attr('width', '100%').attr('height', '100%').attr('fill', background);
  return { d3, svg, document, toString: () => `${svg.node().outerHTML}\n` };
}
