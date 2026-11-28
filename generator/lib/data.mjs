// Everything the live cards need: GitHub contributions, WakaTime totals,
// the planetary Kp index and the latest blog posts.
const GQL = 'https://api.github.com/graphql';

async function gql(query, variables, token) {
  const res = await fetch(GQL, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'onlygigo-profile' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data;
}

const CAL = 'contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}';

export async function fetchGitHub(login, token) {
  const first = await gql(
    `query($login:String!){user(login:$login){createdAt
      repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100){totalCount nodes{stargazerCount}}
      contributionsCollection{contributionYears ${CAL}}}}`,
    { login },
    token,
  );
  const user = first.user;
  const years = user.contributionsCollection.contributionYears;
  const aliases = years
    .map((y) => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){${CAL}}`)
    .join(' ');
  const all = await gql(`query($login:String!){user(login:$login){${aliases}}}`, { login }, token);

  const byDate = new Map();
  let allTime = 0;
  for (const y of years) {
    const c = all.user[`y${y}`].contributionCalendar;
    allTime += c.totalContributions;
    for (const w of c.weeks) for (const d of w.contributionDays) byDate.set(d.date, d.contributionCount);
  }
  const lastYear = user.contributionsCollection.contributionCalendar;
  const days = lastYear.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));

  return {
    since: Math.min(...years),
    allTime,
    lastYear: lastYear.totalContributions,
    days,
    history: [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, count]) => ({ date, count })),
    publicRepos: user.repositories.totalCount,
    stars: user.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0),
  };
}

export function streaks(history, today = new Date().toISOString().slice(0, 10)) {
  const days = history.filter((d) => d.date <= today);
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today still counts as "in progress" if nothing has landed yet.
  let i = days.length - 1;
  if (i >= 0 && days[i].date === today && days[i].count === 0) i--;
  let current = 0;
  while (i >= 0 && days[i].count > 0) {
    current++;
    i--;
  }
  return { current, longest };
}

export async function fetchWakaTime(user) {
  const res = await fetch(`https://wakatime.com/api/v1/users/${user}/stats/all_time`, {
    headers: { 'User-Agent': 'onlygigo-profile' },
  });
  if (!res.ok) throw new Error(`WakaTime ${res.status}`);
  const d = (await res.json()).data;
  if (!d || !Array.isArray(d.languages) || d.languages.length === 0) throw new Error('WakaTime has no language data yet');
  return {
    hours: Math.round((d.total_seconds || 0) / 3600),
    range: d.human_readable_range || '',
    languages: d.languages.map((l) => ({ name: l.name, percent: l.percent })),
  };
}

export async function fetchKp() {
  try {
    const res = await fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json');
    const rows = await res.json();
    const recent = rows.slice(-180).map((r) => Number(r.estimated_kp ?? r.kp_index)).filter(Number.isFinite);
    if (recent.length) return recent.reduce((a, b) => a + b, 0) / recent.length;
  } catch {
    /* fall through to the 3-hour product */
  }
  try {
    const res = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');
    const rows = await res.json();
    const last = rows.at(-1);
    const v = Number(Array.isArray(last) ? last[1] : last.Kp);
    if (Number.isFinite(v)) return v;
  } catch {
    /* no data, the banner falls back to a calm sky */
  }
  return null;
}

export async function fetchPosts(feedUrl, { skip = /^leetcode/i, limit = 3 } = {}) {
  const res = await fetch(feedUrl, { headers: { 'User-Agent': 'onlygigo-profile' } });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const xml = await res.text();
  const origin = new URL(feedUrl).origin;
  const decode = (s) =>
    s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>|<item>([\s\S]*?)<\/item>/g)].map((m) => m[1] || m[2]);
  return entries
    .map((e) => {
      const title = decode((e.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || '');
      let link = (e.match(/<link[^>]*href="([^"]+)"/) || e.match(/<link>([^<]+)<\/link>/) || [])[1] || '';
      if (link.startsWith('/')) link = origin + link;
      const date = ((e.match(/<published>([^<]+)<\/published>/) || e.match(/<pubDate>([^<]+)<\/pubDate>/) || e.match(/<updated>([^<]+)<\/updated>/) || [])[1] || '');
      return { title, link, date: date ? new Date(date) : null };
    })
    .filter((p) => p.title && p.link && !skip.test(p.title))
    .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0))
    .slice(0, limit);
}
