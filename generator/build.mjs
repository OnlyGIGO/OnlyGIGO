// Draws the SVGs for the profile README.
//
//   node build.mjs static              charts that only change when I edit them -> ../assets
//   node build.mjs live --out <dir>    banner, activity and languages from live data -> <dir>
//                       --readme <path> also refresh the blog post list in the README
//
// Live mode needs GITHUB_TOKEN. Each source fails on its own: if WakaTime is
// down, the old languages card simply stays in place. SKY_DATE=2026-12-14
// draws the shooting stars for another night.
import fs from 'node:fs';
import path from 'node:path';
import { MODES } from './lib/theme.mjs';
import { header } from './lib/header.mjs';
import { flow } from './lib/flow.mjs';
import { timeline } from './lib/timeline.mjs';
import { contributions, languages } from './lib/activity.mjs';
import { fetchGitHub, fetchWakaTime, fetchKp, fetchPosts, streaks } from './lib/data.mjs';

const LOGIN = process.env.PROFILE_LOGIN || 'OnlyGIGO';
const WAKATIME_USER = process.env.WAKATIME_USER || 'onlygigo';
const FEED = process.env.BLOG_FEED || 'https://onlygigo.github.io/feed.xml';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const here = path.dirname(new URL(import.meta.url).pathname);

function write(dir, name, svg) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), svg);
  console.log(`  ${name} ${(svg.length / 1024).toFixed(1)} kB`);
}

async function buildStatic() {
  // Simple Icons is only needed here, so it stays a dev dependency.
  const { stack } = await import('./lib/stack.mjs');
  const { projects, projectCard } = await import('./lib/projects.mjs');
  const dir = path.join(here, '..', 'assets');
  console.log('static ->', dir);
  for (const mode of MODES) {
    write(dir, `flow-${mode}.svg`, flow(mode));
    write(dir, `career-${mode}.svg`, timeline(mode));
    write(dir, `skills-${mode}.svg`, stack(mode));
    for (const p of projects) write(dir, `project-${p.slug}-${mode}.svg`, projectCard(p, mode));
  }
}

async function attempt(label, fn) {
  try {
    return await fn();
  } catch (err) {
    console.warn(`! ${label}: ${err.message}`);
    return null;
  }
}

async function buildLive() {
  const dir = path.resolve(opt('--out') || path.join(here, '..', 'out'));
  const mock = process.env.MOCK ? await import(path.resolve(process.env.MOCK)) : null;
  const token = process.env.GITHUB_TOKEN;
  console.log('live ->', dir);

  const kp = mock ? mock.kp : await attempt('kp index', fetchKp);
  const date = process.env.SKY_DATE ? new Date(`${process.env.SKY_DATE}T00:00:00Z`) : new Date();
  for (const mode of MODES) write(dir, `header-${mode}.svg`, header({ kp: kp ?? 2, date, mode }));

  const gh = mock ? mock.github : token ? await attempt('github', () => fetchGitHub(LOGIN, token)) : null;
  if (gh) {
    const today = gh.days.at(-1)?.date;
    const s = streaks(gh.history, today);
    for (const mode of MODES) {
      write(dir, `activity-${mode}.svg`, contributions({ ...gh, current: s.current, longest: s.longest }, mode));
    }
  } else if (!token && !mock) {
    console.warn('! github: GITHUB_TOKEN is not set, activity card skipped');
  }

  const waka = mock ? mock.waka : await attempt('wakatime', () => fetchWakaTime(WAKATIME_USER));
  if (waka) for (const mode of MODES) write(dir, `languages-${mode}.svg`, languages(waka, mode));

  const readme = opt('--readme');
  if (readme) {
    const posts = mock ? mock.posts : await attempt('blog feed', () => fetchPosts(FEED));
    if (posts && posts.length) updatePosts(readme, posts);
  }
}

function updatePosts(file, posts) {
  const start = '<!-- posts:start -->';
  const end = '<!-- posts:end -->';
  const src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf(start);
  const b = src.indexOf(end);
  if (a < 0 || b < a) return console.warn('! readme: post markers not found');
  // Plain lines, no bullets.
  const list = posts.map((p) => `[${p.title.replace(/[[\]]/g, '')}](${p.link})`).join('<br>\n');
  const next = `${src.slice(0, a + start.length)}\n${list}\n${src.slice(b)}`;
  if (next !== src) {
    fs.writeFileSync(file, next);
    console.log('  README posts updated');
  }
}

if (args.includes('static')) await buildStatic();
if (args.includes('live')) await buildLive();
if (!args.includes('static') && !args.includes('live')) {
  console.log('usage: node build.mjs static | live [--out dir] [--readme path]');
  process.exitCode = 1;
}
