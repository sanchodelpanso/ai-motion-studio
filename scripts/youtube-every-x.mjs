// Screens "Every X Explained" topics: for each, the hits (by views, last 24 months) and the recent uploads (by date, last 120 days),
// with channel size. Uses the app's YouTube sign-in (read-only; 200 quota units a topic). Raw results are cached per topic.
// node scripts/youtube-every-x.mjs          → fetch what is missing, then print the table
// node scripts/youtube-every-x.mjs --show 3 → the videos behind topic 3
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';

const TOPICS = [
  ['Display types', 'every display type explained', /display|screen|monitor|panel|oled|lcd/i],
  ['Data structures', 'every data structure explained', /data structure/i],
  ['Sorting algorithms', 'every sorting algorithm explained', /sort/i],
  ['Databases', 'every type of database explained', /database|sql/i],
  ['Memory and storage', 'every type of computer memory explained', /memory|storage|\bram\b|ssd|hard drive/i],
  ['File formats', 'every file format explained', /file format|file type|image format|jpe?g|png/i],
  ['Compression', 'every compression algorithm explained', /compress|\bzip\b/i],
  ['Neural networks', 'every neural network explained', /neural net|deep learning/i],
  ['Machine learning algorithms', 'every machine learning algorithm explained', /machine learning|\bml\b/i],
  ['Network protocols', 'every network protocol explained', /protocol|tcp|networking/i],
  ['Cyber attacks', 'every cyber attack explained', /attack|hack|malware|virus/i],
  ['Encryption', 'every encryption algorithm explained', /encrypt|cryptograph|cipher|hash/i],
  ['Ports and cables', 'every computer port explained', /\bports?\b|cable|connector|usb|hdmi/i],
  ['Wireless', 'every wireless technology explained', /wireless|wi-?fi|bluetooth|\b5g\b|nfc/i],
  ['Operating systems', 'every operating system explained', /operating system|\bos\b/i],
  ['Logic gates', 'every logic gate explained', /logic gate/i],
  ['Phone sensors', 'every sensor in your phone explained', /sensor/i],
  ['Batteries', 'every type of battery explained', /batter/i],
  ['Graphics settings', 'every graphics setting explained', /graphics|anti.?aliasing|ray tracing|shader/i],
  ['Programming paradigms', 'every programming paradigm explained', /paradigm|object.oriented|functional programming/i],
  ['Probability distributions', 'every probability distribution explained', /distribution|statistic|probabilit/i],
  ['Internet connections', 'every type of internet connection explained', /internet|fiber|fibre|broadband|\bdsl\b/i],
  ['Video codecs', 'every video codec explained', /codec|h\.?26\d|\bav1\b|video format/i],
  ['Types of computer', 'every type of computer explained', /types? of computer|supercomputer|mainframe|every computer/i],
  ['Linux distros', 'every linux distro explained', /distro|linux/i],
  ['Game engines', 'every game engine explained', /game engine|unreal|unity/i],
];
const DIR = 'renders/youtube-research/every-x';
mkdirSync(DIR, { recursive: true });
const FORMAT = /\bevery\b|\ball\b|types? of|\b\d{1,3}\+?\s/i;
const DAY = 86400e3;

let access = null;
async function token() {
  if (access) return access;
  const AUTH = `${os.homedir()}/Library/Application Support/Explanation Motion Studio/auth/youtube`;
  const c = JSON.parse(readFileSync(`${AUTH}/client.json`, 'utf8'));
  const t = JSON.parse(readFileSync(`${AUTH}/token.json`, 'utf8'));
  if (t.access && t.expires > Date.now()) return (access = t.access);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, refresh_token: t.refresh, grant_type: 'refresh_token' }) });
  const b = await r.json();
  if (!b.access_token) throw new Error(`refresh failed: ${b.error}`);
  return (access = b.access_token);
}
async function api(what, q) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${what}?${new URLSearchParams(q)}`, { headers: { authorization: `Bearer ${await token()}` } });
  const b = await r.json();
  if (!r.ok) throw new Error(`${what}: ${b.error?.message}`);
  return b;
}
const iso = d => { const m = (d ?? '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };

async function fetchTopic(i) {
  const [, q] = TOPICS[i];
  const found = new Map();
  for (const [order, days] of [['viewCount', 730], ['date', 120]]) {
    const s = await api('search', { part: 'snippet', q, type: 'video', order, publishedAfter: new Date(Date.now() - days * DAY).toISOString(), relevanceLanguage: 'en', maxResults: '50' });
    for (const it of s.items ?? []) { if (!found.has(it.id.videoId)) found.set(it.id.videoId, []); found.get(it.id.videoId).push(order); }
  }
  const ids = [...found.keys()], vids = [];
  for (let k = 0; k < ids.length; k += 50) {
    const v = await api('videos', { part: 'snippet,statistics,contentDetails', id: ids.slice(k, k + 50).join(',') });
    for (const x of v.items ?? []) vids.push({ id: x.id, from: found.get(x.id), title: x.snippet.title, channel: x.snippet.channelTitle, channelId: x.snippet.channelId, date: x.snippet.publishedAt.slice(0, 10), min: Math.round(iso(x.contentDetails.duration) / 60), views: +x.statistics.viewCount || 0, likes: +x.statistics.likeCount || 0 });
  }
  const chIds = [...new Set(vids.map(v => v.channelId))], ch = {};
  for (let k = 0; k < chIds.length; k += 50) {
    const r = await api('channels', { part: 'statistics', id: chIds.slice(k, k + 50).join(',') });
    for (const x of r.items ?? []) ch[x.id] = +x.statistics.subscriberCount || 0;
  }
  for (const v of vids) v.subs = ch[v.channelId] ?? 0;
  writeFileSync(`${DIR}/${i}.json`, JSON.stringify({ at: new Date().toISOString(), q, vids }, null, 1));
}

const k = n => n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : String(n);
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
function read(i) {
  const [, , rx] = TOPICS[i];
  const { vids } = JSON.parse(readFileSync(`${DIR}/${i}.json`, 'utf8'));
  const on = vids.filter(v => v.min >= 3 && rx.test(v.title)).sort((a, b) => b.views - a.views);
  const age = v => (Date.now() - Date.parse(v.date)) / DAY;
  return { on, fmt: on.filter(v => FORMAT.test(v.title)), recent: on.filter(v => age(v) <= 120 && age(v) >= 5), small: on.filter(v => v.subs < 50_000 && v.views >= 100_000) };
}
const line = v => [k(v.views).padStart(7), v.date.slice(0, 7), `${v.min}m`, `subs ${k(v.subs)}`, v.channel, '|', v.title].join('  ');

const show = process.argv.indexOf('--show');
if (show > 0) {
  const i = +process.argv[show + 1];
  const { on, recent } = read(i);
  console.log(`# ${TOPICS[i][0]} — on-topic by views`);
  for (const v of on.slice(0, 25)) console.log(line(v));
  console.log('# last 120 days, by date');
  for (const v of [...recent].sort((a, b) => b.date.localeCompare(a.date))) console.log(line(v));
} else {
  for (let i = 0; i < TOPICS.length; i++) if (!existsSync(`${DIR}/${i}.json`)) {
    try { await fetchTopic(i); } catch (e) { console.error(`stopped at topic ${i} (${TOPICS[i][0]}): ${e.message}`); break; }
  }
  for (let i = 0; i < TOPICS.length; i++) {
    if (!existsSync(`${DIR}/${i}.json`)) { console.log(`\n## ${i} ${TOPICS[i][0]}: not fetched`); continue; }
    const { on, fmt, recent, small } = read(i);
    const rs = recent.filter(v => v.subs < 10_000);
    console.log(`\n## ${i} ${TOPICS[i][0]} — on-topic ${on.length}; over 100k: ${on.filter(v => v.views >= 1e5).length}; small-channel hits: ${small.length}`);
    console.log(`   list-format: ${fmt.length}, best ${k(fmt[0]?.views ?? 0)}, median ${k(med(fmt.map(v => v.views)))}, newest hit over 100k ${fmt.filter(v => v.views >= 1e5).map(v => v.date).sort().pop() ?? '—'}`);
    console.log(`   last 120 days: ${recent.length} uploads, median ${k(med(recent.map(v => v.views)))}, best ${k(Math.max(0, ...recent.map(v => v.views)))}; from channels under 10k: ${rs.length}, median ${k(med(rs.map(v => v.views)))}, best ${k(Math.max(0, ...rs.map(v => v.views)))}`);
    for (const v of on.slice(0, 5)) console.log('   ' + line(v));
  }
}
