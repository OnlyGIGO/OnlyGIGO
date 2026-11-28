// Live cards: the last twelve months of contributions drawn as northern
// lights (one ray per day), and the languages WakaTime has seen me write.
import { svgDoc, n } from './svg.mjs';
import { label, measureUi } from './type.mjs';
import { themes } from './theme.mjs';

const fmt = (v) => Number(v).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const rays = {
  dark: [['#e0feff', 0.95], ['#7df3e1', 0.85], ['#22d3ee', 0.6], ['#2f8af5', 0.25], ['#1d5fd6', 0]],
  light: [['#0e7490', 0.95], ['#0891b2', 0.85], ['#06b6d4', 0.55], ['#38bdf8', 0.22], ['#60a5fa', 0]],
};

function edgeFade(id, W, H, a = 0.025, b = 0.975) {
  return `<linearGradient id="${id}G" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="#000"/><stop offset="${a}" stop-color="#fff"/><stop offset="${b}" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}G)"/></mask>`;
}

export function contributions({ days, lastYear, current, longest, allTime, since }, mode = 'dark') {
  const t = themes[mode];
  const W = 900;
  const H = 262;
  const top = 46;
  const baseY = 200;
  const maxH = baseY - top - 8;
  const N = days.length;
  const step = W / N;
  const max = Math.max(1, ...days.map((d) => d.count));

  const groups = [[], [], []];
  days.forEach((d, i) => {
    if (!d.count) return;
    const h = 7 + (maxH - 7) * Math.sqrt(d.count / max);
    groups[i % 3].push(`<rect x="${n(i * step, 1)}" y="${n(baseY - h, 1)}" width="${n(Math.max(1.6, step - 0.5), 2)}" height="${n(h, 1)}"/>`);
  });
  const rayGroup = groups.map((g, j) => `<g class="fl f${j}">${g.join('')}</g>`).join('');

  let months = '';
  let lastX = -100;
  days.forEach((d, i) => {
    if (!d.date.endsWith('-01')) return;
    const x = i * step;
    if (x - lastX < 50 || x > W - 30) return;
    months += label(MONTHS[Number(d.date.slice(5, 7)) - 1], { x, y: H - 6, size: 12.5, fill: t.faint });
    lastX = x;
  });

  const r = rays[mode];
  const stop = ([c, a], o) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
  const defs = `
<linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">${stop(r[0], 0)}${stop(r[1], 0.06)}${stop(r[2], 0.3)}${stop(r[3], 0.65)}${stop(r[4], 1)}</linearGradient>
<linearGradient id="fadeDown" x1="0" y1="${baseY}" x2="0" y2="${baseY + 44}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="refl" maskUnits="userSpaceOnUse" x="0" y="${baseY}" width="${W}" height="44"><rect y="${baseY}" width="${W}" height="44" fill="url(#fadeDown)"/></mask>
${edgeFade('edges', W, H)}
<filter id="bloom" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="soft" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="0.6 0.4"/></filter>
<g id="rays" fill="url(#ray)">${rayGroup}</g>`;

  const css = `.fl{animation:fl 3s ease-in-out infinite}.f1{animation-duration:3.8s;animation-delay:-1.4s}.f2{animation-duration:2.4s;animation-delay:-.8s}
@keyframes fl{0%,100%{opacity:1}50%{opacity:.7}}`;

  const left = `${fmt(lastYear)} contributions in the last 12 months`;
  const right = `Current streak ${current} ${current === 1 ? 'day' : 'days'}, longest ${longest}`;
  const body = `${label(left, { x: 0, y: 20, size: 15.5, fill: t.text })}
${label(right, { x: W, y: 20, size: 14, fill: t.dim, anchor: 'end' })}
<g mask="url(#edges)">
${mode === 'dark' ? `<use href="#rays" filter="url(#bloom)" opacity=".55"/>` : ''}
<use href="#rays" filter="url(#soft)"/>
<path d="M0 ${baseY + 0.5}H${W}" stroke="${t.border}"/>
<g mask="url(#refl)"><g transform="translate(0 ${baseY * 2 + 1}) scale(1 -1)" opacity="${mode === 'dark' ? 0.3 : 0.18}"><use href="#rays"/></g></g>
</g>
${months}`;

  return svgDoc({
    w: W,
    h: H,
    title: left,
    desc: `${left}. Each day is one ray of light, taller on busier days. ${right}. ${fmt(allTime)} contributions since ${since}.`,
    defs,
    css,
    body,
  });
}

const NOT_CODE = new Set([
  'Markdown', 'Text', 'JSON', 'YAML', 'TOML', 'CSV', 'INI', 'XML', 'Git Config', 'GitIgnore file', 'Image (svg)', 'Image (png)',
  'Other', 'TSConfig', 'Batchfile', 'Nginx configuration file', 'Docker', 'Properties', 'Git', 'Ignore List', 'SVG', 'Log',
  'reStructuredText', 'Diff', 'Unknown', 'Binary', 'Smarty', 'Apache Config', 'Makefile', 'Protocol Buffer', 'Luau', 'Lua', 'D',
]);

const swatches = {
  dark: ['#0ea5e9', '#22d3ee', '#2dd4bf', '#a5f3fc', '#3b82f6', '#99f6e4', '#334155'],
  light: ['#0284c7', '#0891b2', '#0d9488', '#67e8f9', '#2563eb', '#5eead4', '#cbd5e1'],
};

export function sinceLabel(range) {
  const m = /since\s+([A-Za-z]{3})\w*\s+\d{1,2}\s+(\d{4})/.exec(range || '');
  if (!m) return range || '';
  const idx = MONTHS.indexOf(m[1].slice(0, 3));
  return idx >= 0 ? `since ${MONTHS_LONG[idx]} ${m[2]}` : range;
}

export function languages({ hours, range, languages: langs }, mode = 'dark') {
  const t = themes[mode];
  const W = 900;
  const code = langs.filter((l) => !NOT_CODE.has(l.name) && l.percent > 0);
  const total = code.reduce((s, l) => s + l.percent, 0) || 1;
  const top = code.slice(0, 6).map((l) => ({ name: l.name, share: (l.percent / total) * 100 }));
  const rest = 100 - top.reduce((s, l) => s + l.share, 0);
  if (rest > 0.05) top.push({ name: 'Other', share: rest });
  const colors = swatches[mode];

  const barY = 40;
  const barH = 10;
  const gap = 3;
  let x = 0;
  let segs = '';
  top.forEach((l, i) => {
    const w = (l.share / 100) * (W - gap * (top.length - 1));
    segs += `<rect x="${n(x, 1)}" y="${barY}" width="${n(Math.max(w, 1), 1)}" height="${barH}" fill="${colors[i === top.length - 1 && l.name === 'Other' ? 6 : i]}"/>`;
    x += w + gap;
  });

  let legend = '';
  let lx = 0;
  let ly = barY + barH + 34;
  top.forEach((l, i) => {
    const txt = `${l.name} ${l.share < 1 ? l.share.toFixed(1) : Math.round(l.share)}%`;
    const w = 18 + measureUi(txt, { size: 14 }) + 30;
    if (lx + w > W && lx > 0) {
      lx = 0;
      ly += 28;
    }
    const color = colors[i === top.length - 1 && l.name === 'Other' ? 6 : i];
    legend += `<rect x="${n(lx, 1)}" y="${ly - 10}" width="10" height="10" rx="2.5" fill="${color}"/>`;
    legend += label(txt, { x: lx + 18, y: ly, size: 14, fill: t.dim });
    lx += w;
  });
  const H = ly + 12;
  const head = `${fmt(hours)} hours of coding tracked by WakaTime ${sinceLabel(range)}`.trim();

  const defs = `<clipPath id="bar"><rect y="${barY}" width="${W}" height="${barH}" rx="${barH / 2}"/></clipPath>`;
  const body = `${label(head, { x: 0, y: 20, size: 15.5, fill: t.text })}
<g clip-path="url(#bar)">${segs}</g>
${legend}`;
  return svgDoc({
    w: W,
    h: H,
    title: head,
    desc: `Share of coding time by language: ${top.map((l) => `${l.name} ${l.share.toFixed(1)}%`).join(', ')}.`,
    defs,
    body,
  });
}
