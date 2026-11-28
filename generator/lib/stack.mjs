// The skills grid. Brand icons come from Simple Icons (CC0), drawn in one
// colour so the page does not turn into a rainbow of logos.
import * as si from 'simple-icons';
import { svgDoc, n } from './svg.mjs';
import { label } from './type.mjs';
import { themes } from './theme.mjs';

// Line glyphs for the few things Simple Icons does not carry, on the same 24x24 grid.
const glyphs = {
  api: 'M8 6 3 12l5 6M16 6l5 6-5 6M13.5 4l-3 16',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  cloud: 'M7 18h10.5a4.5 4.5 0 0 0 .6-9 6 6 0 0 0-11.5 1.6A3.8 3.8 0 0 0 7 18Z',
  shield: 'M12 3 4.5 6v5.5c0 4.6 3.1 8.3 7.5 9.5 4.4-1.2 7.5-4.9 7.5-9.5V6L12 3Z',
  scan: 'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 12h10',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  check: 'M4 12.5 9.5 18 20 6',
  templ: 'M9 7 4 12l5 5M15 7l5 5-5 5',
  syringe: 'M19 2l3 3M20.5 3.5 16.5 7.5M13.7 4.7l5.6 5.6M14.7 5.7 18.3 9.3 10.3 17.3 6.7 13.7ZM8.5 15.5 3 21',
  folderSearch: 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5V11M3 6.5v11A1.5 1.5 0 0 0 4.5 19H10M19 19l3 3M20 16.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
};

const groups = [
  ['AI and machine learning', [
    ['Claude API', 'siAnthropic'], ['OpenAI API', 'api'], ['Claude Code', 'siClaude'], ['PyTorch', 'siPytorch'],
    ['TensorFlow', 'siTensorflow'], ['Keras', 'siKeras'], ['scikit-learn', 'siScikitlearn'], ['pandas', 'siPandas'], ['NumPy', 'siNumpy'],
  ]],
  ['Languages', [
    ['Go', 'siGo'], ['TypeScript', 'siTypescript'], ['JavaScript', 'siJavascript'], ['Python', 'siPython'],
    ['Java', 'siOpenjdk'], ['SQL', 'db'], ['PHP', 'siPhp'], ['Bash', 'siGnubash'],
  ]],
  ['Frontend', [
    ['React', 'siReact'], ['React Router', 'siReactrouter'], ['Next.js', 'siNextdotjs'], ['Vue', 'siVuedotjs'], ['Tailwind CSS', 'siTailwindcss'],
    ['Vite', 'siVite'], ['React Native', 'siReact'], ['Expo', 'siExpo'], ['HTML and CSS', 'siHtml5'],
  ]],
  ['Backend', [
    ['Node.js', 'siNodedotjs'], ['Express', 'siExpress'], ['Django', 'siDjango'], ['Medusa', 'siMedusa'], ['WooCommerce', 'siWoocommerce'],
    ['WordPress', 'siWordpress'], ['Drizzle', 'siDrizzle'], ['Zod', 'siZod'], ['templ', 'templ'],
  ]],
  ['Data', [
    ['PostgreSQL', 'siPostgresql'], ['Redis', 'siRedis'], ['OpenSearch', 'siOpensearch'], ['MySQL', 'siMysql'],
    ['MariaDB', 'siMariadb'], ['MongoDB', 'siMongodb'], ['SQLite', 'siSqlite'], ['Power BI', 'chart'],
  ]],
  ['Infrastructure', [
    ['Docker', 'siDocker'], ['Kubernetes', 'siKubernetes'], ['Helm', 'siHelm'], ['Terraform', 'siTerraform'], ['Nginx', 'siNginx'],
    ['GitHub Actions', 'siGithubactions'], ['Jenkins', 'siJenkins'], ['AWS', 'cloud'], ['Linux', 'siLinux'],
  ]],
  ['Security', [
    ['Burp Suite', 'siBurpsuite'], ['sqlmap', 'syringe'], ['Metasploit', 'siMetasploit'],
    ['Nmap', 'scan'], ['Wireshark', 'siWireshark'], ['Hashcat', 'siHashcat'],
    ['Gobuster', 'folderSearch'], ['Nikto', 'shield'], ['Kali Linux', 'siKalilinux'],
    ['OWASP Top 10', 'siOwasp'], ['Hack The Box', 'siHackthebox'],
  ]],
  ['Testing and tooling', [
    ['Jest', 'siJest'], ['Pytest', 'siPytest'], ['JUnit 5', 'siJunit5'], ['golangci-lint', 'check'],
    ['ESLint', 'siEslint'], ['Git', 'siGit'], ['pnpm', 'siPnpm'], ['Turborepo', 'siTurborepo'],
  ]],
];

export const stackGroups = groups;

// Simple Icons ship paths with three decimals. Two are plenty at 18 px and
// cut the file roughly in half.
function compactPath(d) {
  // Arc flags may be packed without separators ("a1 1 0 011 1"), so arcs
  // are read parameter by parameter.
  const num = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y;
  let i = 0;
  let out = '';
  let cmd = '';
  let idx = 0;
  let prevNum = false;
  while (i < d.length) {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
    if (i >= d.length) break;
    const ch = d[i];
    if (/[a-zA-Z]/.test(ch)) {
      cmd = ch;
      idx = 0;
      out += ch;
      prevNum = false;
      i++;
      continue;
    }
    const p = cmd === 'a' || cmd === 'A' ? idx % 7 : -1;
    let v;
    if (p === 3 || p === 4) {
      v = d[i];
      i++;
    } else {
      num.lastIndex = i;
      const m = num.exec(d);
      if (!m) throw new Error(`unreadable path data at ${i}`);
      i = num.lastIndex;
      v = String(Math.round(parseFloat(m[0]) * 100) / 100);
      if (v === '-0') v = '0';
      v = v.replace(/^(-?)0\./, '$1.');
    }
    if (prevNum && !v.startsWith('-')) out += ' ';
    out += v;
    prevNum = true;
    idx++;
  }
  return out;
}

function icon(key, x, y, size, color) {
  const s = n(size / 24, 4);
  if (glyphs[key]) {
    return `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="${glyphs[key]}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  }
  const ic = si[key];
  if (!ic) throw new Error(`missing icon ${key}`);
  return `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="${compactPath(ic.path)}" fill="${color}"/>`;
}

export function stack(mode = 'dark') {
  const t = themes[mode];
  const W = 900;
  const colW = 450;
  const cols = 3;
  const cellW = 146;
  const rowH = 32;
  const labelH = 34;
  const pairGap = 30;
  let y = 6;
  let body = '';
  for (let p = 0; p < groups.length; p += 2) {
    const pair = groups.slice(p, p + 2);
    const rows = Math.max(...pair.map(([, items]) => Math.ceil(items.length / cols)));
    pair.forEach(([name, items], side) => {
      const x0 = side * colW;
      body += label(name, { x: x0, y: y + 18, size: 15.5, weight: 600, fill: t.text });
      items.forEach(([itemName, key], i) => {
        const cx = x0 + (i % cols) * cellW;
        const cy = y + labelH + Math.floor(i / cols) * rowH;
        body += icon(key, cx, cy - 1, 18, t.icon);
        body += label(itemName, { x: cx + 27, y: cy + 14, size: 14.5, fill: t.dim });
      });
    });
    y += labelH + rows * rowH + pairGap;
  }
  const H = Math.round(y - pairGap + 8);
  const flat = groups.map(([g, items]) => `${g}: ${items.map((i) => i[0]).join(', ')}.`).join(' ');
  return svgDoc({ w: W, h: H, title: 'Skills', desc: flat, body });
}
