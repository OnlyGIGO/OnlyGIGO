// Two public projects, drawn like GitHub's own pinned repository cards.
import { svgDoc } from './svg.mjs';
import { label, wrapUi } from './type.mjs';

const gh = {
  dark: { border: '#30363d', title: '#e6edf3', text: '#9198a1', meta: '#7d8590' },
  light: { border: '#d0d7de', title: '#1f2328', text: '#59636e', meta: '#6e7781' },
};

export const projects = [
  {
    slug: 'geniegains',
    title: 'GenieGains',
    text: 'Gym tracker for iOS and Android, built with a small team. Routines, goals, progress tracking, themes and languages, backed by a Django REST API on PostgreSQL.',
    meta: 'React Native, Expo, Django, PostgreSQL',
    url: 'https://github.com/eemelimu/geniegains-mobile-ui',
  },
  {
    slug: 'neatipy',
    title: 'Neatipy',
    text: 'Pretty printer for Python objects, written for speed. It caches formatting in its own LRU cache and dispatches on types with match-case. Minimal dependencies.',
    meta: 'Python 3.10+, MIT license',
    url: 'https://github.com/OnlyGIGO/Neatipy',
  },
];

export function projectCard(p, mode = 'dark') {
  const c = gh[mode];
  const W = 440;
  const lines = wrapUi(p.text, W - 48, { size: 14.5 });
  const H = 112 + lines.length * 21;
  let body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" stroke="${c.border}"/>`;
  body += label(p.title, { x: 24, y: 42, size: 19, weight: 600, fill: c.title });
  lines.forEach((l, i) => {
    body += label(l, { x: 24, y: 78 + i * 21, size: 14.5, fill: c.text });
  });
  body += label(p.meta, { x: 24, y: H - 22, size: 13, fill: c.meta, mono: true });
  return svgDoc({ w: W, h: H, title: p.title, desc: `${p.text} ${p.meta}.`, body });
}
