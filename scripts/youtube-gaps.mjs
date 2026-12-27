// Stale hits and weak remakes per topic, from the YouTube Data API (the app's sign-in; read-only; ~200 quota units a topic).
// When the sign-in is refused (it expires weekly) it falls back to yt-dlp with no sign-in: searches sorted by views,
// then date and channel size for the 10 most viewed of all time and the 8 most viewed of the last year only.
// For each topic: the most-viewed long videos of all time and of the last 12 months, with upload date and channel size.
// It answers: how old is the last hit, who made hits this year (and how small were they), and how many of this
// year's uploads went nowhere.
//   node scripts/youtube-gaps.mjs                      the built-in topic list
//   node scripts/youtube-gaps.mjs "query::regex" …     own topics; the regex (on the title) keeps the search on topic
// Out: renders/youtube-research/gaps-<date>.json and a table. Search returns at most 50 a call, sorted by views:
// it shows survivors, so "weak remakes" here means the tail of the top 50, not every upload (use youtube-terms.mjs for that).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { execFile } from 'node:child_process';
const AUTH = `${os.homedir()}/Library/Application Support/Explanation Motion Studio/auth/youtube`;
let access = null, c, t;
try { c = JSON.parse(readFileSync(`${AUTH}/client.json`, 'utf8')); t = JSON.parse(readFileSync(`${AUTH}/token.json`, 'utf8')); access = t.access && t.expires > Date.now() ? t.access : null; } catch {}
if (!access && t) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, refresh_token: t.refresh, grant_type: 'refresh_token' }) });
  const b = await r.json();
  if (!b.access_token) console.error(`YouTube sign-in refused (${b.error}): using yt-dlp instead. Re-connect YouTube in the app for the API.`);
  access = b.access_token ?? null;
}
let units = 0;
async function api(what, q, cost = 1) {
  units += cost;
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${what}?${new URLSearchParams(q)}`, { headers: { authorization: `Bearer ${access}` } });
  const b = await r.json();
  if (!r.ok) throw new Error(`${what}: ${b.error?.message}`);
  return b;
}
const iso = d => { const m = d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };

const TOPICS = [
  ['traffic jams', 'why traffic jams happen', 'traffic'],
  ['more lanes / Braess', 'more lanes more traffic induced demand', 'lane|braess|induced|highway|traffic'],
  ['traffic lights vs roundabouts', 'roundabouts vs traffic lights', 'roundabout|traffic light|intersection'],
  ['self-driving cars in traffic', 'self driving cars traffic simulation', 'self.driving|autonomous|robotaxi|waymo'],
  ['plane boarding', 'fastest way to board a plane', 'board'],
  ['queues and checkouts', 'which checkout line is fastest queue', 'line|queue|checkout|waiting'],
  ['elevators', 'how elevators decide which floor algorithm', 'elevator|lift'],
  ['parking', 'why you can never find parking', 'parking'],
  ['buses bunching', 'why buses come in threes bunching', 'bus'],
  ['crowd crush', 'crowd crush physics explained', 'crowd|crush|stampede'],
  ['dating apps', 'dating app algorithm math matches', 'dating|tinder|hinge|bumble|match'],
  ['matching / stable marriage', 'stable marriage problem matching algorithm', 'stable|marriage|matching|gale'],
  ['hiring and AI', 'ai job applications hiring broken', 'job|hiring|hire|resume|recruit'],
  ['luck vs skill', 'luck vs skill success simulation', 'luck|talent|success|meritocra'],
  ['college admissions', 'how college admissions actually work', 'admission|college|ivy'],
  ['dynamic pricing', 'dynamic pricing surge pricing explained', 'pric'],
  ['airline pricing / overbooking', 'why airlines overbook flight prices', 'airline|flight|fare|overbook'],
  ['concert tickets', 'why concert tickets are so expensive', 'ticket'],
  ['supply and demand sim', 'simulating supply and demand', 'supply|demand|market|econom'],
  ['wealth inequality sim', 'wealth inequality simulation rich get richer', 'wealth|rich|inequal|broke|econom|monopoly'],
  ['housing / rent', 'why housing is so expensive rent control', 'hous|rent'],
  ['game theory / trust', "prisoner's dilemma tit for tat game theory", 'dilemma|game theory|tit for tat|trust|cooperat'],
  ['tragedy of the commons', 'tragedy of the commons explained', 'commons|overfish|shared'],
  ['voting systems', 'voting systems explained ranked choice', 'vot|election|ranked'],
  ['gerrymandering', 'gerrymandering explained', 'gerrymander|district'],
  ['segregation model', 'schelling segregation model', 'segregat|schelling|polygon|neighbo'],
  ['epidemic sim', 'simulating an epidemic', 'epidemic|pandemic|virus|outbreak|disease'],
  ['evolution sim', 'simulating natural selection', 'evolution|natural selection|simulat'],
  ['echo chambers / feeds', 'social media algorithm echo chamber polarization simulation', 'algorithm|echo|polariz|feed'],
  ['small world / networks', 'six degrees of separation small world network', 'degrees|small world|network'],
  ['casino / house edge', 'why the casino always wins math', 'casino|house|gambl|roulette|lottery'],
  ['ponzi / MLM math', 'mlm pyramid scheme math', 'mlm|pyramid|ponzi'],
  ['bank runs', 'bank run explained', 'bank'],
  ['gig pay algorithms', 'uber driver pay algorithm', 'uber|lyft|gig|doordash|driver'],
];
// yt-dlp route.
const ytj = args => new Promise(r => execFile('yt-dlp', ['--no-update', '-J', ...args], { maxBuffer: 256 << 20 }, (e, o) => { try { r(JSON.parse(o)); } catch { r(null); } }));
const flat = async src => ((await ytj(['--flat-playlist', '--playlist-end', '50', src]))?.entries ?? []).filter(x => x?.id).map(x => ({ id: x.id, title: x.title || '', channel: x.channel || x.uploader || '', channelId: x.channel_id, sec: x.duration || 0, views: x.view_count || 0 }));
async function pool(xs, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]); })); }
async function viaYtdlp(q, rx) {
  const u = sp => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=${sp}`;
  const [byViews, rel, yr] = await Promise.all([flat(u('CAMSAhAB')), flat(`ytsearch40:${q}`), flat(u('EgQIBRAB'))]);
  const m = new Map();
  for (const v of [...byViews, ...rel]) if (!m.has(v.id)) m.set(v.id, v);
  for (const v of yr) m.set(v.id, { ...(m.get(v.id) ?? v), year: true });
  const keep = [...m.values()].filter(v => v.sec >= 180 && v.sec <= 3600 && rx.test(v.title) && !/[^\u0000-\u024f\u2000-\u2bff]/.test(v.title)).sort((a, b) => b.views - a.views);
  const need = [...new Set([...keep.slice(0, 10), ...keep.filter(v => v.year).slice(0, 8)])];
  await pool(need, 6, async v => {
    const d = await ytj(['--skip-download', `https://www.youtube.com/watch?v=${v.id}`]);
    if (!d) return;
    Object.assign(v, { published: `${d.upload_date.slice(0, 4)}-${d.upload_date.slice(4, 6)}-${d.upload_date.slice(6)}`, subs: d.channel_follower_count ?? 0, views: d.view_count ?? v.views, likes: d.like_count ?? 0 });
  });
  for (const v of keep) { v.subs ??= null; v.published ??= v.year ? '(this year)' : ''; v.months = /^\d/.test(v.published) ? (NOW - Date.parse(v.published)) / (YEAR / 12) : v.year ? 6 : 999; }
  return keep;
}
const own = process.argv.slice(2).filter(a => !a.startsWith('--')).map(a => { const [q, re] = a.split('::'); return [q, q, re || '.']; });
const topics = own.length ? own : TOPICS;
const NOW = Date.now(), YEAR = 365 * 86400e3;
const yearAgo = new Date(NOW - YEAR).toISOString();
const out = [];
for (const [name, q, re] of topics) {
  const rx = new RegExp(re, 'i');
  if (!access) {
    const keep = await viaYtdlp(q, rx);
    const recent = keep.filter(v => v.months <= 12);
    const newest = n => keep.filter(v => v.views >= n && v.months < 999).sort((a, b) => a.months - b.months)[0];
    out.push({ name, q, kept: keep.length, top: keep.slice(0, 5), last1m: newest(1e6), last100k: newest(1e5), recentHits: recent.filter(v => v.views >= 1e5), recentSmall: recent.filter(v => v.views >= 5e4 && v.subs !== null && v.subs < 5e4), recentN: recent.length, recentWeak: recent.filter(v => v.views < 1e4).length, recentTop: recent.slice(0, 6), all: keep });
    continue;
  }
  const ids = new Set();
  try {
    for (const extra of [{}, { publishedAfter: yearAgo }]) {
      const s = await api('search', { part: 'id', q, type: 'video', order: 'viewCount', relevanceLanguage: 'en', maxResults: '50', ...extra }, 100);
      for (const it of s.items ?? []) ids.add(it.id.videoId);
    }
  } catch (e) { console.error(name, e.message); if (/quota/i.test(e.message)) break; continue; }
  const vids = [];
  const all = [...ids];
  for (let i = 0; i < all.length; i += 50) {
    const v = await api('videos', { part: 'snippet,statistics,contentDetails', id: all.slice(i, i + 50).join(',') });
    for (const x of v.items ?? []) vids.push({ id: x.id, title: x.snippet.title, channel: x.snippet.channelTitle, channelId: x.snippet.channelId, published: x.snippet.publishedAt.slice(0, 10), sec: iso(x.contentDetails.duration), views: +x.statistics.viewCount || 0, likes: +x.statistics.likeCount || 0 });
  }
  const keep = vids.filter(v => v.sec >= 180 && v.sec <= 3600 && rx.test(v.title) && !/[^\u0000-ɏ -⯿]/.test(v.title));
  const chIds = [...new Set(keep.map(v => v.channelId))];
  const subs = {};
  for (let i = 0; i < chIds.length; i += 50) {
    const r = await api('channels', { part: 'statistics', id: chIds.slice(i, i + 50).join(',') });
    for (const x of r.items ?? []) subs[x.id] = +x.statistics.subscriberCount || 0;
  }
  for (const v of keep) { v.subs = subs[v.channelId] ?? 0; v.months = (NOW - Date.parse(v.published)) / (YEAR / 12); }
  keep.sort((a, b) => b.views - a.views);
  const recent = keep.filter(v => v.months <= 12);
  const newest = n => keep.filter(v => v.views >= n).sort((a, b) => a.months - b.months)[0];
  out.push({
    name, q, kept: keep.length,
    top: keep.slice(0, 5),
    last1m: newest(1e6), last100k: newest(1e5),
    recentHits: recent.filter(v => v.views >= 1e5),
    recentSmall: recent.filter(v => v.views >= 5e4 && v.subs < 5e4),
    recentN: recent.length,
    recentWeak: recent.filter(v => v.views < 1e4).length,
    recentTop: recent.slice(0, 6),
    all: keep,
  });
}
const date = new Date().toISOString().slice(0, 10);
mkdirSync('renders/youtube-research', { recursive: true });
writeFileSync(`renders/youtube-research/gaps-${date}.json`, JSON.stringify({ at: new Date().toISOString(), units, topics: out }, null, 1));
const k = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`);
const one = v => (v ? `${k(v.views)} ${v.published.slice(0, 7) || '?'} ${v.channel} (${v.subs == null ? '?' : k(v.subs)} subs) — ${v.title} [${v.id}]` : '—');
console.log('units', units);
for (const o of out) {
  console.log(`\n## ${o.name}  (kept ${o.kept})`);
  console.log(`  all-time: ${o.top.slice(0, 3).map(one).join('\n            ')}`);
  console.log(`  last 1M+ hit:   ${o.last1m ? `${o.last1m.months.toFixed(0)} mo ago · ${one(o.last1m)}` : '—'}`);
  console.log(`  last 100k+ hit: ${o.last100k ? `${o.last100k.months.toFixed(0)} mo ago · ${one(o.last100k)}` : '—'}`);
  console.log(`  last 12 mo: ${o.recentN} on topic in the top 50 · ${o.recentHits.length} over 100k · ${o.recentWeak} under 10k · small-channel (<50k subs) over 50k: ${o.recentSmall.length}`);
  for (const v of o.recentTop.slice(0, 4)) console.log(`      ${one(v)}`);
}
