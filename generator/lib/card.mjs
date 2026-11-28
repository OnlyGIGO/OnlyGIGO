// Animation helper shared by the charts.
import { n } from './svg.mjs';

// CSS keyframes from a list of [onSeconds, offSeconds] windows in a loop.
export function windowKeyframes(name, windows, cycle, fade = 0.25) {
  const pct = (s) => n((Math.max(0, Math.min(cycle, s)) / cycle) * 100, 3);
  const stops = [[0, 0]];
  for (const [a, b] of windows) {
    stops.push([pct(a), 0], [pct(a + fade), 1], [pct(b - fade), 1], [pct(b), 0]);
  }
  stops.push([100, 0]);
  const map = new Map();
  for (const [p, v] of stops) map.set(p, v);
  const body = [...map.entries()].sort((a, b) => a[0] - b[0]).map(([p, v]) => `${p}%{opacity:${v}}`).join('');
  return `@keyframes ${name}{${body}}`;
}
