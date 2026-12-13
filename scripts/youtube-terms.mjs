// Demand for a title term on YouTube, without any sign-in: for each phrase, the uploads of the last year (4–30 min)
// from a YouTube search, their median views, how many passed 100k, and the six most viewed. A high median means the
// demand reaches average videos, not only one hit. Needs yt-dlp.
//   node scripts/youtube-terms.mjs "rag explained" "docker explained" …
// Search shows survivors and at most ~40 results: a sample. Channel size and upload date are not in a search result:
//   yt-dlp --skip-download --print "%(upload_date)s | %(view_count)s | subs %(channel_follower_count)s | %(channel)s | %(title)s" <url>
import { execFile } from 'node:child_process';
const T = process.argv.slice(2);
if (!T.length) { console.error('usage: youtube-terms.mjs "<phrase>" …'); process.exit(1); }
const run = (src) => new Promise(r => execFile('yt-dlp', ['--no-update', '--flat-playlist', '-J', '--playlist-end', '40', src], { maxBuffer: 256 << 20 }, (e, out) => { try { r((JSON.parse(out).entries || []).filter(x => x?.id && x.duration >= 240 && x.duration <= 1800)); } catch { r(null); } }));
const out = {}; let i = 0;
await Promise.all([0, 1, 2, 3].map(async () => { while (i < T.length) { const q = T[i++]; out[q] = { all: await run(`ytsearch40:${q}`), yr: await run(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgQIBRAB`) }; } }));
const k = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n ?? '?');
for (const q of T) {
  const { all, yr } = out[q]; if (!yr) { console.log(`\n## ${q} | search failed`); continue; }
  const v = yr.map(e => e.view_count ?? 0).sort((a, b) => b - a);
  console.log(`\n## ${q} | last year n=${yr.length} median ${k(v[Math.floor(v.length / 2)])} | over 100k: ${v.filter(x => x >= 1e5).length} | all-time top ${k(Math.max(0, ...(all || []).map(e => e.view_count ?? 0)))}`);
  for (const e of [...yr].sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0)).slice(0, 6)) console.log(`  ${k(e.view_count)} | ${Math.round(e.duration / 60)}m | ${e.channel} | ${e.title} | ${e.id}`);
}
