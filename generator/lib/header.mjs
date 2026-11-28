// The banner: northern lights and shooting stars over a Finnish spruce
// forest and a lake. Brightness and height of the aurora follow the
// planetary Kp index, so a geomagnetic storm in real life makes the banner
// stormier too. The number of shooting stars follows the IMO meteor shower
// calendar, and during a shower most of them fly out from one radiant, like
// they do in the real sky. There is no sky and no water fill: GitHub's own
// background is the night, and every edge fades to transparent, so the
// picture melts into the page.
import { svgDoc, rng, noise1d, n } from './svg.mjs';
import { text } from './type.mjs';
import { sky } from './showers.mjs';

const W = 1200;
const H = 420;
const HORIZON = 324;
const LAKE = 340;
// One loop of shooting stars, in seconds.
const CYCLE = 20;
// Meteors stay out of the name and role so the text is always readable.
const TEXT_BOX = { x0: 40, y0: 112, x1: 700, y1: 272 };
// Where shower meteors appear to come from.
const RADIANT = [960, 66];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const palettes = {
  dark: {
    sky: ['#010409', '#03101d', '#062236', '#0a3046'],
    glow: '#2dd4bf',
    glowAlpha: 0.22,
    stars: true,
    ray: [
      ['#e0feff', 0.95], ['#86f7e4', 0.9], ['#2fd8ec', 0.72], ['#2f8af5', 0.36], ['#1d5fd6', 0.14], ['#1d5fd6', 0],
    ],
    edge: ['#d8feff', 0.55],
    bloom: 0.55,
    shade: '#010409',
    shadeAlpha: [0.7, 0.3],
    back: '#04131f',
    water: ['#04182a', '#010810'],
    reflect: 0.34,
    front: '#01060b',
    frontReflect: ['#010509', 0.75],
    ripple: '#a5f3fc',
    name: '#f4fcff',
    role: '#b8dcec',
    // Meteor trails from tail to head. Most burn white, some green, a few gold.
    trails: {
      ice: [['#7fb8ff', 0], ['#b4dcff', 0.3], ['#e9f7ff', 0.85], ['#ffffff', 1]],
      green: [['#3ee0b0', 0], ['#94f5d4', 0.3], ['#eafff7', 0.85], ['#ffffff', 1]],
      gold: [['#f0a23a', 0], ['#ffd27a', 0.3], ['#fff4dc', 0.85], ['#ffffff', 1]],
    },
    head: '#ffffff',
    halo: '#d8f6ff',
  },
  light: {
    sky: ['#ffffff', '#f3fbfe', '#e6f6fb', '#d7f0f7'],
    glow: '#22d3ee',
    glowAlpha: 0.18,
    stars: false,
    ray: [
      ['#0e7490', 0.62], ['#0891b2', 0.55], ['#06b6d4', 0.42], ['#38bdf8', 0.22], ['#60a5fa', 0.08], ['#60a5fa', 0],
    ],
    edge: ['#0e7490', 0.18],
    bloom: 0.25,
    shade: '#ffffff',
    shadeAlpha: [0.75, 0.35],
    back: '#b9dde8',
    water: ['#e3f4f9', '#f7fcfe'],
    reflect: 0.26,
    front: '#0f2b3a',
    frontReflect: ['#0f2b3a', 0.13],
    ripple: '#0e7490',
    name: '#0b2233',
    role: '#3c6073',
    trails: {
      ice: [['#38bdf8', 0], ['#0891b2', 0.3], ['#155e75', 0.85], ['#0b2233', 1]],
      green: [['#2dd4bf', 0], ['#0d9488', 0.3], ['#115e59', 0.85], ['#0b2233', 1]],
      gold: [['#f59e0b', 0], ['#d97706', 0.3], ['#92400e', 0.85], ['#0b2233', 1]],
    },
    head: '#0b2233',
    halo: '#0e7490',
  },
};

function curtain({ x0, x1, step, base, height, seed, opacity }) {
  const flick = noise1d(seed);
  const fine = rng(seed * 3 + 1);
  const groups = [[], [], []];
  let edge = '';
  let i = 0;
  for (let x = x0; x <= x1; x += step, i++) {
    const by = base(x);
    const h = height(x) * (0.7 + 0.6 * flick(x / 8)) * (0.86 + 0.28 * fine());
    if (h < 2) continue;
    const o = opacity[0] + (opacity[1] - opacity[0]) * flick(x / 21 + 40);
    const op = n(o, 2).toString().replace(/^0\./, '.');
    groups[i % 3].push(`<rect x="${Math.round(x)}" y="${Math.round(by - h)}" width="${step + 1}" height="${Math.round(h)}" opacity="${op}"/>`);
    if (i % 2 === 0) edge += `${edge ? 'L' : 'M'}${Math.round(x)} ${n(by - 1)}`;
  }
  const rays = groups.map((g, j) => `<g class="fl f${j}">${g.join('')}</g>`).join('');
  return { rays, edge };
}

function spruce(cx, baseY, h, w, rand) {
  const tiers = 4 + Math.floor(rand() * 3);
  const top = baseY - h;
  const body = h * 0.9;
  const left = [];
  const right = [];
  for (let t = 1; t <= tiers; t++) {
    const y = top + body * (t / tiers);
    const hw = (w / 2) * Math.pow(t / tiers, 0.8) * (0.82 + rand() * 0.36);
    const yIn = y - (body / tiers) * 0.5;
    const hwIn = hw * 0.42;
    left.push([cx - hwIn, yIn], [cx - hw, y]);
    right.push([cx + hwIn, yIn], [cx + hw, y]);
  }
  const tw = Math.max(1, w * 0.07);
  const pts = [
    [cx, top - h * 0.04],
    ...left,
    [cx - tw, baseY - h * 0.1],
    [cx - tw, baseY + 3],
    [cx + tw, baseY + 3],
    [cx + tw, baseY - h * 0.1],
    ...right.reverse(),
  ];
  return 'M' + pts.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L') + 'Z';
}

// Far away trees are just a jagged skyline.
function skyline({ seed, baseY, x0, x1, gap, height }) {
  const rand = rng(seed);
  let d = `M${x0} ${baseY + 4}`;
  for (let x = x0; x < x1; x += gap[0] + rand() * (gap[1] - gap[0])) {
    const h = height(x) * (0.7 + rand() * 0.6);
    const w = h * 0.32;
    d += `L${Math.round(x - w / 2)} ${baseY}L${Math.round(x)} ${Math.round(baseY - h)}L${Math.round(x + w / 2)} ${baseY}`;
  }
  return `${d}L${x1} ${baseY + 4}Z`;
}

function forest({ seed, baseY, x0, x1, gap, height, width }) {
  const rand = rng(seed);
  let d = '';
  for (let x = x0; x < x1; x += gap[0] + rand() * (gap[1] - gap[0])) {
    const h = height(x) * (0.75 + rand() * 0.5);
    d += spruce(x, baseY + rand() * 3, h, h * width * (0.85 + rand() * 0.3), rand);
  }
  return d;
}

// Gradient stops for an eased fade in, a solid middle and an eased fade out.
function fadeStops(a, b, c, d) {
  const ramp = (from, to, rising) =>
    [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const e = t * t * (3 - 2 * t);
        const v = rising ? e : 1 - e;
        const g = Math.round(v * 255).toString(16).padStart(2, '0');
        return `<stop offset="${n(from + (to - from) * t, 4)}" stop-color="#${g}${g}${g}"/>`;
      })
      .join('');
  return ramp(a, b, true) + ramp(c, d, false);
}

// Does the segment from a to b pass through the box?
function crosses(ax, ay, bx, by, box) {
  for (let i = 0; i <= 24; i++) {
    const x = ax + ((bx - ax) * i) / 24;
    const y = ay + ((by - ay) * i) / 24;
    if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) return true;
  }
  return false;
}

// Pick where each meteor starts, which way it flies, how bright it is and
// when it falls.
function meteors({ count, shower, seed }) {
  const rand = rng(seed);
  const fromRadiant = shower ? Math.round(count * shower.share) : 0;
  const list = [];
  for (let tries = 0; list.length < count && tries < 20000; tries++) {
    const radiant = list.length < fromRadiant;
    let x;
    let y;
    let deg;
    let dist;
    if (radiant) {
      // Shower meteors fly straight out from the radiant. Near it they look
      // short, further away they draw longer streaks.
      deg = -15 + rand() * 210;
      const r0 = 24 + rand() * 280;
      x = RADIANT[0] + Math.cos((deg * Math.PI) / 180) * r0;
      y = RADIANT[1] + Math.sin((deg * Math.PI) / 180) * r0;
      dist = 50 + r0 * (0.4 + rand() * 0.5);
    } else {
      x = 70 + rand() * 1010;
      y = 44 + Math.pow(rand(), 1.3) * 170;
      deg = 18 + rand() * 144;
      dist = 110 + rand() * 230;
    }
    const a = (deg * Math.PI) / 180;
    const b = Math.pow(rand(), 1.9);
    const tail = Math.min(dist * 0.9, 80 + 150 * b + 0.25 * dist);
    const x1 = x + Math.cos(a) * dist;
    const y1 = y + Math.sin(a) * dist;
    const tx = x - Math.cos(a) * tail * 0.2;
    const ty = y - Math.sin(a) * tail * 0.2;
    // Keep clear of the edges, where the banner fades out.
    if (Math.min(x, x1, tx) < 70 || Math.max(x, x1, tx) > 1080) continue;
    if (Math.min(y, y1, ty) < 44 || Math.max(y, y1) > HORIZON - 44) continue;
    if (crosses(tx, ty, x1, y1, TEXT_BOX)) continue;
    const roll = rand();
    const tint = roll < 0.14 ? 'green' : roll < 0.2 ? 'gold' : 'ice';
    list.push({ x, y, deg, dist, b, tail, tint, radiant });
  }

  // Spread them over the loop so shower and stray meteors mix, with the
  // first one arriving soon after the page loads.
  const order = list.map((_, i) => i).sort(() => rand() - 0.5);
  const slot = (CYCLE - 1.2) / Math.max(1, list.length);
  order.forEach((idx, k) => {
    const m = list[idx];
    const speed = m.radiant ? shower.speed : 40;
    m.dur = (0.4 + 0.0017 * m.dist) * Math.sqrt(40 / speed);
    m.fade = 0.3 + 0.35 * m.b;
    const at = k === 0 ? 0.5 : 0.5 + k * slot + rand() * slot * 0.5;
    m.start = Math.min(CYCLE - m.dur - m.fade - 0.2, at);
  });
  return list;
}

// Each meteor is a tapered streak drawn along +x with its head at 0,0,
// placed with a static transform and flown by its own keyframes.
function shootingStars(P, list) {
  const still = new Set([...list].sort((a, b) => b.b - a.b).slice(0, 2));
  const pct = (s) => n((s / CYCLE) * 100, 2);
  let css = '';
  let svg = '';
  list.forEach((m, i) => {
    const w = 1.5 + 2.2 * m.b;
    const peak = n(0.75 + 0.25 * m.b, 2);
    const a = pct(m.start);
    const b = pct(m.start + m.dur * 0.16);
    const c = pct(m.start + m.dur);
    const e = pct(m.start + m.dur + m.fade);
    const D = Math.round(m.dist);
    css += `@keyframes m${i}{0%,${a}%{opacity:0;transform:translate(0px,0px) scale(.15,1)}${b}%{opacity:${peak}}${c}%{opacity:${n(peak * 0.85, 2)};transform:translate(${D}px,0px) scale(1,1)}${e}%,100%{opacity:0;transform:translate(${D + 5}px,0px) scale(1,1)}}`;
    // Without motion, the two brightest meteors stay on screen mid-flight.
    const rest = still.has(m) ? `opacity="${peak}" transform="translate(${Math.round(D * 0.7)} 0)"` : 'opacity="0"';
    const halo = m.b > 0.55 ? `<circle r="${n(4 + 7 * m.b, 1)}" fill="url(#halo)"/>` : '';
    svg += `<g transform="translate(${n(m.x)} ${n(m.y)}) rotate(${n(m.deg)})"><g class="m" style="animation-name:m${i}" ${rest}>` +
      `<path d="M${Math.round(-m.tail)} 0L0 ${n(-w / 2, 2)}L0 ${n(w / 2, 2)}Z" fill="url(#t-${m.tint})"/>${halo}` +
      `<circle r="${n(w / 2 + 0.25, 2)}" fill="${P.head}"/></g></g>`;
  });
  return { svg, css };
}

export function header({ kp = 3, date = new Date(), mode = 'dark', name = 'Vilppu Tiilikainen', role = 'Software engineer in Helsinki, working at Hairmail' } = {}) {
  const P = palettes[mode];
  const k = Math.max(0, Math.min(9, Number(kp) || 0));
  const power = 0.6 + (k / 9) * 0.55;
  const reach = 0.8 + (k / 9) * 0.45;
  const rand = rng(1189);

  let stars = '';
  if (P.stars) {
    for (let i = 0; i < 190; i++) {
      const x = rand() * W;
      const y = Math.pow(rand(), 1.45) * (HORIZON - 34);
      const big = rand() < 0.07;
      const r = big ? 1.05 + rand() * 0.55 : 0.3 + rand() * 0.6;
      const o = big ? 0.9 : 0.2 + rand() * 0.55;
      const tw = rand() < 0.24;
      const anim = tw ? ` class="tw" style="animation-duration:${n(2.2 + rand() * 3.4)}s;animation-delay:-${n(rand() * 5)}s"` : '';
      stars += `<circle cx="${Math.round(x)}" cy="${Math.round(y)}" r="${n(r, 1)}" opacity="${n(o, 2).toString().replace(/^0\./, '.')}"${anim}/>`;
    }
  }

  const nA = noise1d(11);
  const nB = noise1d(23);
  const nC = noise1d(37);
  const far = curtain({
    x0: -60, x1: 1260, step: 4, seed: 5, opacity: [0.25, 0.7],
    base: (x) => 168 + 20 * Math.sin(x / 190 + 0.6) + 10 * Math.sin(x / 83 + 2.1),
    height: (x) => 92 * reach * (0.45 + 0.75 * nA(x / 150)) * (0.35 + 0.65 * smooth(-60, 500, x)),
  });
  const main = curtain({
    x0: 380, x1: 1260, step: 4, seed: 8, opacity: [0.45, 1],
    base: (x) => 258 - (x - 380) * 0.075 + 17 * Math.sin(x / 120 + 1.3) + 8 * Math.sin(x / 47),
    height: (x) => 172 * reach * (0.5 + 0.7 * nB(x / 130)) * smooth(380, 640, x),
  });
  const near = curtain({
    x0: 640, x1: 1260, step: 4, seed: 13, opacity: [0.5, 1],
    base: (x) => 300 - (x - 640) * 0.05 + 13 * Math.sin(x / 82 + 0.4),
    height: (x) => 205 * reach * (0.45 + 0.75 * nC(x / 110)) * smooth(640, 860, x),
  });

  const backTrees = skyline({
    seed: 3, baseY: HORIZON + 6, x0: -20, x1: 1230, gap: [3, 7],
    height: (x) => 14 + 18 * nA(x / 40 + 9),
  });
  const frontTrees = forest({
    seed: 4, baseY: LAKE, x0: -20, x1: 1230, gap: [4, 19], width: 0.34,
    height: (x) => {
      const edge = Math.max(smooth(260, 0, x), smooth(880, 1200, x));
      const cap = x < 700 ? 40 : 86;
      const cluster = nC(x / 70 + 5);
      return Math.min(cap, 10 + 62 * edge + 30 * cluster * cluster + 10 * nB(x / 23 + 3));
    },
  });

  let ripples = '';
  const rr = rng(77);
  for (let i = 0; i < 26; i++) {
    const y = LAKE + 8 + rr() * (H - LAKE - 14);
    const x = rr() * W;
    const len = 30 + rr() * 150;
    ripples += `<path d="M${Math.round(x)} ${Math.round(y)}h${Math.round(len)}" stroke-opacity="${n(0.05 + rr() * 0.12, 2)}"/>`;
  }

  // A new set of shooting stars every day, as many as the shower calendar says.
  const night = sky(date);
  const day = date.toISOString().slice(0, 10);
  const shooting = shootingStars(P, meteors({ count: night.count, shower: night.shower, seed: Number(day.replace(/-/g, '')) }));

  const nameT = text(name, { x: 74, y: 196, font: 'sans-600', size: 70, tracking: -1.2, fill: P.name });
  const roleT = text(role, { x: 77, y: 244, font: 'sans-400', size: 25, fill: P.role });

  const stop = ([c, a], o) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
  const trail = (id, s) =>
    `<linearGradient id="t-${id}">${stop(s[0], 0)}${stop(s[1], 0.42)}${stop(s[2], 0.86)}${stop(s[3], 1)}</linearGradient>`;
  const defs = `
${Object.entries(P.trails).map(([id, s]) => trail(id, s)).join('')}
<radialGradient id="halo">
  <stop offset="0" stop-color="${P.halo}" stop-opacity=".55"/><stop offset=".35" stop-color="${P.halo}" stop-opacity=".16"/><stop offset="1" stop-color="${P.halo}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
  ${stop(P.ray[0], 0)}${stop(P.ray[1], 0.05)}${stop(P.ray[2], 0.2)}${stop(P.ray[3], 0.48)}${stop(P.ray[4], 0.76)}${stop(P.ray[5], 1)}
</linearGradient>
<radialGradient id="horizonGlow" cx="0.78" cy="1" r="0.75">
  <stop offset="0" stop-color="${P.glow}" stop-opacity="${n(P.glowAlpha * power, 2)}"/>
  <stop offset="1" stop-color="${P.glow}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="fadeX" x1="0" y1="0" x2="1" y2="0">${fadeStops(0, 0.05, 0.86, 1)}</linearGradient>
<linearGradient id="fadeY" x1="0" y1="0" x2="0" y2="1">${fadeStops(0, 0.16, 0.74, 1)}</linearGradient>
<mask id="mx" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fadeX)"/></mask>
<mask id="my" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fadeY)"/></mask>
<clipPath id="lakeClip"><rect y="${LAKE}" width="${W}" height="${H - LAKE}"/></clipPath>
<filter id="soft" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="2.4 1.1"/></filter>
<filter id="bloom" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="edgeBlur" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="reflect" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="5 2"/></filter>
<g id="aurora">
  <g class="sway s1" opacity="${n(0.55 * power, 2)}"><g filter="url(#soft)" fill="url(#ray)">${far.rays}</g></g>
  <g class="sway s2" opacity="${n(Math.min(1, 0.92 * power), 2)}"><g filter="url(#soft)" fill="url(#ray)">${main.rays}</g>
    <path d="${main.edge}" stroke="${P.edge[0]}" stroke-width="1.6" stroke-opacity="${P.edge[1]}" filter="url(#edgeBlur)"/></g>
  <g class="sway s3" opacity="${n(Math.min(1, power), 2)}"><g filter="url(#soft)" fill="url(#ray)">${near.rays}</g>
    <path d="${near.edge}" stroke="${P.edge[0]}" stroke-width="1.8" stroke-opacity="${P.edge[1]}" filter="url(#edgeBlur)"/></g>
</g>
<path id="front" d="${frontTrees}"/>`;

  const css = `
.sway{transform-box:fill-box;transform-origin:50% 100%;animation:sway 18s ease-in-out infinite}
.s2{animation-duration:23s;animation-delay:-6s}
.s3{animation-duration:15s;animation-delay:-3s;animation-direction:alternate-reverse}
@keyframes sway{0%,100%{transform:translateX(0) skewX(0deg)}50%{transform:translateX(-22px) skewX(-3.5deg)}}
.fl{animation:fl 2.8s ease-in-out infinite}
.f1{animation-duration:3.7s;animation-delay:-1.3s}
.f2{animation-duration:2.1s;animation-delay:-.7s}
@keyframes fl{0%,100%{opacity:1}50%{opacity:.62}}
.tw{animation:tw 3s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.12}50%{opacity:.95}}
.rip{animation:rip 14s ease-in-out infinite alternate}
@keyframes rip{from{transform:translateX(0)}to{transform:translateX(-46px)}}
.m{animation-duration:${CYCLE}s;animation-timing-function:linear;animation-iteration-count:infinite}${shooting.css}`;

  const body = `<g mask="url(#my)"><g mask="url(#mx)">
<rect width="${W}" height="${LAKE}" fill="url(#horizonGlow)"/>
${stars ? `<g fill="#e6fbff">${stars}</g>` : ''}
<use href="#aurora" filter="url(#bloom)" opacity="${n(P.bloom * power, 2)}"/>
<use href="#aurora"/>
<g>${shooting.svg}</g>
<path d="${backTrees}" fill="${P.back}"/>
<g clip-path="url(#lakeClip)">
  <g transform="translate(0 ${LAKE * 2}) scale(1 -1)" opacity="${n(P.reflect * power, 2)}" filter="url(#reflect)"><use href="#aurora"/></g>
  <g transform="translate(0 ${LAKE * 2 + 2}) scale(1 -1)" opacity="${P.frontReflect[1]}"><use href="#front" fill="${P.frontReflect[0]}"/></g>
  <g class="rip" stroke="${P.ripple}" stroke-width="1">${ripples}</g>
</g>
<use href="#front" fill="${P.front}"/>
</g></g>
${nameT.svg}${roleT.svg}`;

  return svgDoc({
    w: W,
    h: H,
    title: `${name}. ${role}.`,
    desc:
      `Northern lights and shooting stars over a spruce forest and a lake in Finland. The aurora follows the live Kp index, currently ${k.toFixed(1)}. ` +
      `${night.count} shooting stars fall in each ${CYCLE}-second loop` +
      (night.shower ? `, most of them from the radiant of the ${night.shower.name}.` : ', and with no major shower active they come from all directions.'),
    defs,
    css,
    body,
  });
}
