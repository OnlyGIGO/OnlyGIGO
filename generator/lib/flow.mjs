// "AI, classic ML or plain code?" as a flow chart. Four requests take turns
// at the top and the path each one takes lights up step by step.
import { svgDoc, n, roundedRect } from './svg.mjs';
import { label, wrapUi } from './type.mjs';
import { windowKeyframes } from './card.mjs';
import { themes } from './theme.mjs';

const W = 900;
const SPINE = 220;
const QX = 40;
const QW = 360;
const OX = 480;
const OW = 380;
const PHASE = 4.6;

const requests = [
  'Check that a Finnish business ID is valid',
  'Predict how many orders we get next month',
  'Turn emailed orders into order lines',
  'Make the app smarter',
];

const questions = [
  'Can the rules be written down?',
  'Structured data and a clear target?',
  'Messy text, images or open-ended output?',
];

const outcomes = [
  ['Plain code', 'Validation, pricing rules, parsers, SQL. Fast, testable and free to run.'],
  ['Classic ML', 'Forecasts, scoring and anomaly detection on data I can measure against.'],
  ['An LLM behind guardrails', 'Messy text into structured data, search by meaning. Always behind schemas, evals and validation.'],
];

const fallback = 'Nobody can say what it should do yet. Back to the person who asked.';

export function flow(mode = 'dark') {
  const t = themes[mode];
  const cycle = PHASE * requests.length;
  const lit = t.accent;

  // Geometry.
  const req = { x: QX, y: 24, w: QW, h: 52 };
  const qs = questions.map((q, i) => ({ x: QX, y: 112 + i * 112, w: QW, h: 58, text: q }));
  const qc = qs.map((q) => q.y + q.h / 2);
  const fbLines = wrapUi(fallback, QW - 40, { size: 14.5 });
  const fb = { x: QX, y: qs[2].y + qs[2].h + 40, w: QW, h: 30 + fbLines.length * 20 };
  const os = outcomes.map(([title, desc], i) => {
    const lines = wrapUi(desc, OW - 44, { size: 14.5 });
    const h = 52 + lines.length * 20;
    return { x: OX, y: qc[i] - h / 2, w: OW, h, title, lines };
  });
  const H = fb.y + fb.h + 24;

  // The connectors, in the order a request can travel through them.
  const spine = [
    [[SPINE, req.y + req.h], [SPINE, qs[0].y]],
    [[SPINE, qs[0].y + qs[0].h], [SPINE, qs[1].y]],
    [[SPINE, qs[1].y + qs[1].h], [SPINE, qs[2].y]],
    [[SPINE, qs[2].y + qs[2].h], [SPINE, fb.y]],
  ];
  const yes = qc.map((y) => [[QX + QW, y], [OX, y]]);
  const seg = (pts) => `M${n(pts[0][0])} ${n(pts[0][1])}L${n(pts[1][0])} ${n(pts[1][1])}`;
  const arrowDown = (x, y) => `M${x - 5} ${y - 7}L${x} ${y - 1}L${x + 5} ${y - 7}`;
  const arrowRight = (x, y) => `M${x - 7} ${y - 5}L${x - 1} ${y}L${x - 7} ${y + 5}`;

  // Which elements light up for each request, in travel order.
  const routes = [
    ['req', 's0', 'q0', 'y0', 'o0'],
    ['req', 's0', 'q0', 's1', 'q1', 'y1', 'o1'],
    ['req', 's0', 'q0', 's1', 'q1', 's2', 'q2', 'y2', 'o2'],
    ['req', 's0', 'q0', 's1', 'q1', 's2', 'q2', 's3', 'fb'],
  ];
  const windows = {};
  routes.forEach((route, p) => {
    const start = p * PHASE;
    route.forEach((id, i) => {
      (windows[id] ||= []).push([start + 0.35 + i * 0.32, start + PHASE - 0.3]);
    });
  });
  let css = '';
  const anim = (id) => {
    css += windowKeyframes(`k${id}`, windows[id], cycle, 0.22);
    return `class="a" style="animation-name:k${id}"`;
  };
  const staticOn = new Set(routes[0]);
  const op = (id) => (staticOn.has(id) ? 1 : 0);

  let base = '';
  let glow = '';

  // Request box with the four requests taking turns.
  base += `<path d="${roundedRect(req.x, req.y, req.w, req.h, 12)}" fill="${t.panel}" stroke="${t.border}"/>`;
  glow += `<path d="${roundedRect(req.x, req.y, req.w, req.h, 12)}" stroke="${lit}" stroke-width="1.6" opacity="${op('req')}" ${anim('req')}/>`;
  requests.forEach((r, i) => {
    const words = label(`“${r}”`, { x: req.x + req.w / 2, y: req.y + req.h / 2 + 5.5, size: 15.5, weight: 500, fill: t.text, anchor: 'middle' });
    const w = [[i * PHASE + 0.05, (i + 1) * PHASE - 0.1]];
    css += windowKeyframes(`kr${i}`, w, cycle, 0.3);
    glow += `<g opacity="${i === 0 ? 1 : 0}" class="a" style="animation-name:kr${i}">${words}</g>`;
  });

  // Spine and "no" labels.
  spine.forEach((pts, i) => {
    base += `<path d="${seg(pts)}" stroke="${t.border}" stroke-width="1.5"/><path d="${arrowDown(SPINE, pts[1][1])}" stroke="${t.border}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    glow += `<g opacity="${op('s' + i)}" ${anim('s' + i)}><path d="${seg(pts)}" stroke="${lit}" stroke-width="2"/><path d="${arrowDown(SPINE, pts[1][1])}" stroke="${lit}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    if (i > 0) {
      const y = (pts[0][1] + pts[1][1]) / 2 + 4.5;
      base += label('no', { x: SPINE + 12, y, size: 13, fill: t.faint });
    }
  });

  // Questions.
  qs.forEach((q, i) => {
    base += `<path d="${roundedRect(q.x, q.y, q.w, q.h, 12)}" fill="${t.panel}" stroke="${t.border}"/>`;
    base += label(q.text, { x: q.x + 20, y: q.y + q.h / 2 + 5.5, size: 15.5, weight: 500, fill: t.text });
    glow += `<path d="${roundedRect(q.x, q.y, q.w, q.h, 12)}" stroke="${lit}" stroke-width="1.6" opacity="${op('q' + i)}" ${anim('q' + i)}/>`;
  });

  // "Yes" connectors and outcomes.
  yes.forEach((pts, i) => {
    base += `<path d="${seg(pts)}" stroke="${t.border}" stroke-width="1.5"/><path d="${arrowRight(OX, pts[0][1])}" stroke="${t.border}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    base += label('yes', { x: (QX + QW + OX) / 2, y: pts[0][1] - 9, size: 13, fill: t.faint, anchor: 'middle' });
    glow += `<g opacity="${op('y' + i)}" ${anim('y' + i)}><path d="${seg(pts)}" stroke="${lit}" stroke-width="2"/><path d="${arrowRight(OX, pts[0][1])}" stroke="${lit}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  });
  os.forEach((o, i) => {
    base += `<path d="${roundedRect(o.x, o.y, o.w, o.h, 14)}" fill="${t.panel}" stroke="${t.border}"/>`;
    base += label(o.title, { x: o.x + 22, y: o.y + 34, size: 17.5, weight: 600, fill: t.text });
    o.lines.forEach((l, j) => {
      base += label(l, { x: o.x + 22, y: o.y + 60 + j * 20, size: 14.5, fill: t.dim });
    });
    glow += `<g opacity="${op('o' + i)}" ${anim('o' + i)}><path d="${roundedRect(o.x, o.y, o.w, o.h, 14)}" fill="${lit}" fill-opacity="${mode === 'dark' ? 0.07 : 0.06}" stroke="${lit}" stroke-width="1.8"/></g>`;
  });

  // The honest fallback.
  base += `<path d="${roundedRect(fb.x, fb.y, fb.w, fb.h, 12)}" stroke="${t.border}" stroke-dasharray="6 5"/>`;
  fbLines.forEach((l, j) => {
    base += label(l, { x: fb.x + 20, y: fb.y + 26 + j * 20, size: 14.5, fill: t.dim });
  });
  glow += `<path d="${roundedRect(fb.x, fb.y, fb.w, fb.h, 12)}" stroke="${lit}" stroke-width="1.6" stroke-dasharray="6 5" opacity="${op('fb')}" ${anim('fb')}/>`;

  // Start mid-way through the first request so the chart is never blank when it appears.
  css = `.a{animation-duration:${cycle}s;animation-delay:-2.6s;animation-iteration-count:infinite;animation-timing-function:linear}` + css;

  return svgDoc({
    w: W,
    h: H,
    title: 'How I decide between plain code, classic machine learning and an LLM',
    desc:
      'Flow chart. Can the rules be written down? Then plain code. Otherwise, is there structured data and a clear target? Then classic ML. ' +
      'Otherwise, is it messy text, images or open-ended output? Then an LLM behind schemas, evals and validation. If none of these, the problem is not understood yet. ' +
      'Examples: checking a Finnish business ID goes to plain code, predicting next month’s orders to classic ML, turning emailed orders into order lines to an LLM, and “make the app smarter” back to the person who asked.',
    css,
    body: base + glow,
  });
}
