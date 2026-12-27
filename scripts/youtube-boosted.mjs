// Last-48h uploads YouTube is pushing: views vs channel size and the channel's own median. Uses the app's YouTube sign-in (read-only calls; ~100 quota units a phrase).
// node scripts/youtube-boosted.mjs [phrase …] → renders/youtube-research/boosted-<date>.json
// DAYS=7 widens the window (default 2); CAND=120 reads more channel baselines (default 60).
const DAYS = +process.env.DAYS || 2, CAND = +process.env.CAND || 60;
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
const AUTH = `${os.homedir()}/Library/Application Support/Explanation Motion Studio/auth/youtube`;
const c = JSON.parse(readFileSync(`${AUTH}/client.json`, 'utf8'));
const t = JSON.parse(readFileSync(`${AUTH}/token.json`, 'utf8'));
let access = t.access && t.expires > Date.now() ? t.access : null;
if (!access) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, refresh_token: t.refresh, grant_type: 'refresh_token' }) });
  const b = await r.json();
  if (!b.access_token) { console.error('refresh failed', b.error); process.exit(1); }
  access = b.access_token;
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

const PHRASES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'explained', 'how it works', 'every type explained', 'why does', 'how does', 'the real reason',
  'computer explained', 'cpu gpu explained', 'how computers work', 'programming explained', 'software engineering', 'internet how it works',
  'ai explained', 'how ai works', 'llm explained', 'nvidia', 'chips semiconductor', 'tech industry story',
  'finance explained', 'stock market explained', 'investing math', 'quant finance', 'statistics explained', 'probability explained', 'economics explained',
  'math explained', 'physics explained', 'science explained', 'engineering explained', 'history of technology', 'cybersecurity explained', 'video game technology',
];
const after = new Date(Date.now() - DAYS * 24 * 3600e3).toISOString();
const ids = new Map();
for (const q of PHRASES) {
  try {
    const s = await api('search', { part: 'snippet', q, type: 'video', order: 'viewCount', publishedAfter: after, relevanceLanguage: 'en', maxResults: '50' }, 100);
    for (const it of s.items ?? []) { const id = it.id.videoId; if (!ids.has(id)) ids.set(id, new Set()); ids.get(id).add(q); }
  } catch (e) { console.error(q, e.message); }
}
const vids = [];
const all = [...ids.keys()];
for (let i = 0; i < all.length; i += 50) {
  const v = await api('videos', { part: 'snippet,statistics,contentDetails', id: all.slice(i, i + 50).join(',') });
  for (const x of v.items ?? []) vids.push({ id: x.id, title: x.snippet.title, channel: x.snippet.channelTitle, channelId: x.snippet.channelId, published: x.snippet.publishedAt, lang: x.snippet.defaultAudioLanguage || x.snippet.defaultLanguage || '', live: x.snippet.liveBroadcastContent, sec: iso(x.contentDetails.duration), views: +x.statistics.viewCount || 0, likes: +x.statistics.likeCount || 0, comments: +x.statistics.commentCount || 0, phrases: [...ids.get(x.id)] });
}
const chIds = [...new Set(vids.map(v => v.channelId))];
const ch = {};
for (let i = 0; i < chIds.length; i += 50) {
  const r = await api('channels', { part: 'statistics,snippet,contentDetails', id: chIds.slice(i, i + 50).join(',') });
  for (const x of r.items ?? []) ch[x.id] = { subs: +x.statistics.subscriberCount || 0, videos: +x.statistics.videoCount || 0, created: x.snippet.publishedAt, uploads: x.contentDetails.relatedPlaylists.uploads, country: x.snippet.country || '' };
}
for (const v of vids) { Object.assign(v, { subs: ch[v.channelId]?.subs ?? 0, chVideos: ch[v.channelId]?.videos ?? 0, chCreated: ch[v.channelId]?.created, country: ch[v.channelId]?.country }); v.hours = (Date.now() - Date.parse(v.published)) / 3600e3; v.perSub = v.views / Math.max(v.subs, 100); }
// Long-form, not live, small/mid channel, and at least 3x its subscriber count or 50k views: then read the channel's baseline.
const cand = vids.filter(v => v.sec >= 180 && v.live === 'none' && v.subs <= 1_000_000 && (v.perSub >= 1 || v.views >= 50_000)).sort((a, b) => b.perSub - a.perSub).slice(0, CAND);
for (const v of cand) {
  try {
    const p = await api('playlistItems', { part: 'contentDetails', playlistId: ch[v.channelId].uploads, maxResults: '25' });
    const other = (p.items ?? []).map(i => i.contentDetails.videoId).filter(id => id !== v.id);
    const r = await api('videos', { part: 'statistics,contentDetails,snippet', id: other.join(',') });
    const long = (r.items ?? []).filter(x => iso(x.contentDetails.duration) >= 180 && Date.now() - Date.parse(x.snippet.publishedAt) > 7 * 86400e3).map(x => +x.statistics.viewCount || 0).sort((a, b) => a - b);
    v.median = long.length ? long[Math.floor(long.length / 2)] : null;
    v.baselineN = long.length;
    v.outlier = v.median ? v.views / v.median : null;
  } catch (e) { v.err = e.message; }
}
writeFileSync((mkdirSync('renders/youtube-research', { recursive: true }), `renders/youtube-research/boosted-${new Date().toISOString().slice(0, 10)}${DAYS === 2 ? '' : `-${DAYS}d`}.json`), JSON.stringify({ at: new Date().toISOString(), after, units, phrases: PHRASES, all: vids, cand }, null, 1));
console.log('units', units, 'videos', vids.length, 'candidates', cand.length);
for (const v of cand.sort((a, b) => (b.outlier ?? b.perSub) - (a.outlier ?? a.perSub)))
  console.log([v.views, `${v.hours.toFixed(0)}h`, `${Math.round(v.sec / 60)}m`, `subs ${v.subs}`, `x${v.outlier?.toFixed(1) ?? '?'} (n${v.baselineN ?? 0})`, v.lang, v.country, v.channel, '|', v.title, '|', v.id, '|', v.phrases.slice(0, 2).join(',')].join('  '));
