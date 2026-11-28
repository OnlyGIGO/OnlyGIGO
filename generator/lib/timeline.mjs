// Career as `git log --graph`. Public milestones run on main, the private
// and company work runs alongside it, redacted.
import { svgDoc } from './svg.mjs';
import { UI_MONO } from './type.mjs';

const code = {
  dark: { bg: '#161b22', border: '#30363d', text: '#e6edf3', faint: '#7d8590', graph: '#22d3ee', redact: '#3b4652' },
  light: { bg: '#f6f8fa', border: '#d0d7de', text: '#1f2328', faint: '#6e7781', graph: '#0891b2', redact: '#c3ccd5' },
};

const R = (len) => '█'.repeat(len);

// [graph, hash, year, message, refs] for public lines,
// [graph, hashLen, msgLen, refs] for redacted private ones.
const lines = [
  ['* ', '6f3a91c 2026', 'Join Hairmail as a frontend and UI/UX developer', '(HEAD -> main)'],
  ['| * ', 7, 31, '(private)'],
  ['| * ', 7, 19],
  ['| * ', 7, 26],
  ['* | ', '2b8e4d0 2025', 'Serve as CTO at EquilAI, an AI consulting company'],
  ['| * ', 7, 22],
  ['| * ', 7, 34],
  ['* | ', '9c41f7e 2025', 'Earn the Cisco Ethical Hacker certificate'],
  ['| * ', 7, 28],
  ['| * ', 7, 15],
  ['* | ', '4e7b1a2 2022', 'Start software engineering at Metropolia UAS'],
  ['| * ', 7, 24],
  ['|/  ', null, null],
  ['* ', '0f0c0de 2015', 'Create this GitHub account, still in school'],
];

export function timeline(mode = 'dark') {
  const c = code[mode];
  const W = 900;
  const top = 46;
  const step = 27;
  const H = top + lines.length * step + 18;
  const pre = `font-family="${UI_MONO}" font-size="15" xml:space="preserve" style="white-space:pre"`;

  let body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.bg}" stroke="${c.border}"/>`;
  body += `<text x="24" y="32" ${pre} fill="${c.faint}">$ git log --graph --all --date=format:%Y --format="%h %ad %s %d"</text>`;
  lines.forEach(([graph, a, b, refs], i) => {
    const y = top + 14 + i * step;
    let spans = `<tspan fill="${c.graph}">${graph}</tspan>`;
    if (typeof a === 'string') {
      spans += `<tspan fill="${c.faint}">${a} </tspan><tspan fill="${c.text}">${b}</tspan>`;
      if (refs) spans += `<tspan fill="${c.faint}"> ${refs.replace('->', '-&gt;')}</tspan>`;
    } else if (typeof a === 'number') {
      spans += `<tspan fill="${c.redact}">${R(a)} ${R(4)} ${R(b)}</tspan>`;
      if (refs) spans += `<tspan fill="${c.faint}"> ${refs}</tspan>`;
    }
    body += `<text x="24" y="${y}" ${pre}>${spans}</text>`;
  });

  return svgDoc({
    w: W,
    h: H,
    title: 'Career as git log',
    desc:
      'Joined Hairmail as a frontend and UI/UX developer in 2026. CTO at EquilAI, an AI consulting company, 2025 to 2026. ' +
      'Cisco Ethical Hacker certificate in 2025. Started software engineering at Metropolia University of Applied Sciences in 2022. ' +
      'GitHub account since 2015. A parallel branch of redacted commits stands for private and company work.',
    body,
  });
}
