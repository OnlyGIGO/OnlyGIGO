// Text is drawn as outlines so every card looks the same on every machine.
// SVGs shown through <img> cannot load web fonts, so this is the only way
// to get Mona Sans everywhere.
import fs from 'node:fs';
import opentype from 'opentype.js';

const FONT_DIR = new URL('../fonts/', import.meta.url);
const cache = new Map();
const kernCache = new Map();

// Pair kerning flattened from GPOS by tools/kern.py (opentype.js cannot read
// the extension lookups Mona Sans keeps most of its kerning in).
function kerning(name) {
  if (!kernCache.has(name)) {
    const file = new URL(`${name}.kern.json`, FONT_DIR);
    kernCache.set(name, fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);
  }
  return kernCache.get(name);
}

export function loadFont(name) {
  if (!cache.has(name)) {
    const buf = fs.readFileSync(new URL(`${name}.woff`, FONT_DIR));
    cache.set(name, opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  }
  return cache.get(name);
}

function layout(str, fontName, size, tracking) {
  const font = loadFont(fontName);
  // Plain cmap lookup. opentype.js chokes on some of Mona Sans' contextual
  // substitution tables, and Latin text does not need them.
  const chars = Array.from(str);
  const glyphs = chars.map((ch) => font.charToGlyph(ch));
  const kern = kerning(fontName);
  const scale = size / font.unitsPerEm;
  const xs = [];
  let x = 0;
  for (let i = 0; i < glyphs.length; i++) {
    xs.push(x);
    x += glyphs[i].advanceWidth * scale;
    if (i < glyphs.length - 1) {
      const k = kern ? kern[chars[i] + chars[i + 1]] || 0 : font.getKerningValue(glyphs[i], glyphs[i + 1]);
      x += k * scale + tracking;
    }
  }
  return { font, glyphs, xs, width: x };
}

export function measure(str, { font = 'sans-400', size = 16, tracking = 0 } = {}) {
  return layout(String(str), font, size, tracking).width;
}

const fmtWith = (digits) => {
  const p = 10 ** digits;
  return (v) => {
    const r = Math.round(v * p) / p;
    return Object.is(r, -0) ? '0' : String(r);
  };
};

// Returns path data for a string, positioned with its baseline at y.
export function textPath(str, { x = 0, y = 0, font = 'sans-400', size = 16, tracking = 0, anchor = 'start', precision } = {}) {
  const { glyphs, xs, width } = layout(String(str), font, size, tracking);
  // A tenth of a pixel is plenty for body text and keeps the files small.
  const fmt = fmtWith(precision ?? (size >= 40 ? 2 : 1));
  const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let d = '';
  for (let i = 0; i < glyphs.length; i++) {
    const p = glyphs[i].getPath(x0 + xs[i], y, size);
    for (const c of p.commands) {
      if (c.type === 'M' || c.type === 'L') d += `${c.type}${fmt(c.x)} ${fmt(c.y)}`;
      else if (c.type === 'Q') d += `Q${fmt(c.x1)} ${fmt(c.y1)} ${fmt(c.x)} ${fmt(c.y)}`;
      else if (c.type === 'C') d += `C${fmt(c.x1)} ${fmt(c.y1)} ${fmt(c.x2)} ${fmt(c.y2)} ${fmt(c.x)} ${fmt(c.y)}`;
      else if (c.type === 'Z') d += 'Z';
    }
  }
  return { d, width, x0 };
}

// Convenience: a filled <path> element for a string.
export function text(str, opts = {}) {
  const { fill = 'currentColor', opacity, cls, attrs = '' } = opts;
  const { d, width, x0 } = textPath(str, opts);
  const o = opacity !== undefined ? ` opacity="${opacity}"` : '';
  const c = cls ? ` class="${cls}"` : '';
  return { svg: `<path d="${d}" fill="${fill}"${o}${c}${attrs ? ' ' + attrs : ''}/>`, width, x0 };
}

// Body text as real <text>, set in GitHub's own UI font stack so diagrams
// read like the rest of the page. Widths are estimated from Mona Sans with
// some slack, since the actual font depends on the visitor's system.
export const UI_FONT = '-apple-system,BlinkMacSystemFont,&quot;Segoe UI&quot;,&quot;Noto Sans&quot;,Helvetica,Arial,sans-serif';
export const UI_MONO = 'ui-monospace,SFMono-Regular,&quot;SF Mono&quot;,Menlo,Consolas,&quot;Liberation Mono&quot;,monospace';
const SLACK = 1.07;

const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function measureUi(str, { size = 14, weight = 400, mono = false } = {}) {
  if (mono) return String(str).length * size * 0.6;
  const font = weight >= 600 ? 'sans-600' : weight >= 500 ? 'sans-500' : 'sans-400';
  return measure(str, { font, size }) * SLACK;
}

export function label(str, { x = 0, y = 0, size = 14, weight = 400, fill = 'currentColor', anchor = 'start', mono = false, opacity, attrs = '' } = {}) {
  const a = anchor === 'start' ? '' : ` text-anchor="${anchor}"`;
  const w = weight === 400 ? '' : ` font-weight="${weight}"`;
  const o = opacity !== undefined ? ` opacity="${opacity}"` : '';
  return `<text x="${Math.round(x * 10) / 10}" y="${Math.round(y * 10) / 10}" font-family="${mono ? UI_MONO : UI_FONT}" font-size="${size}"${w} fill="${fill}"${a}${o}${attrs ? ' ' + attrs : ''}>${escText(str)}</text>`;
}

export function wrapUi(str, maxWidth, opts = {}) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && measureUi(next, opts) > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
