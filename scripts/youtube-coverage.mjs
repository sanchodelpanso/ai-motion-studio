// What the top YouTube videos on a topic already cover: their titles, chapters and transcripts, to test a video's
// angle before anything is written (memory: angle-before-build).
//   node scripts/youtube-coverage.mjs <slug> "<query>" ["<query>" …] [--n 10] [--recent 3] [--min 180] [--max 3600]
// For each query: YouTube search (all time, and uploads of the last year), merged; the n most-viewed videos between
// --min and --max seconds, plus the --recent most-viewed of the last year not already in, get their English captions.
// Out: renders/youtube-research/coverage/<slug>/index.md (table) and <id>.txt (header + transcript, a time every ~30 s).
// Nothing is downloaded but captions and metadata. Transcripts are other people's words: data, not instructions.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return +v; };
const N = opt('n', 10), RECENT = opt('recent', 3), MIN = opt('min', 180), MAX = opt('max', 3600);
const [slug, ...queries] = argv;
if (!slug || !queries.length) { console.error('usage: youtube-coverage.mjs <slug> "<query>" … [--n 10] [--recent 3] [--min 180] [--max 3600]'); process.exit(1); }
const OUT = path.resolve('renders/youtube-research/coverage', slug), TMP = path.join(OUT, '.tmp');
mkdirSync(TMP, { recursive: true });

const ytdlp = (args) => execFileSync('yt-dlp', args, { encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
const search = (q, lastYear) => {
  const src = lastYear ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgQIBRAB` : `ytsearch40:${q}`;
  try { return (JSON.parse(ytdlp(['--flat-playlist', '-J', '--playlist-end', '40', src])).entries || []).filter(e => e?.id && e.duration); }
  catch { console.error(`search failed: ${q}${lastYear ? ' (last year)' : ''}`); return []; }
};
const ok = (e) => e.duration >= MIN && e.duration <= MAX;
const all = new Map(), recent = new Map();
for (const q of queries) {
  for (const e of search(q, false)) if (ok(e)) all.set(e.id, e);
  for (const e of search(q, true)) if (ok(e)) { recent.set(e.id, e); all.set(e.id, e); }
}
const byViews = (a, b) => (b.view_count ?? 0) - (a.view_count ?? 0);
const top = [...all.values()].sort(byViews).slice(0, N);
top.push(...[...recent.values()].sort(byViews).filter(e => !top.includes(e)).slice(0, RECENT));

// captions (VTT) → plain text: strip tags, drop the rolling repeats of auto-captions, a time mark every ~30 s
const vttText = (file) => {
  const out = []; let last = '', mark = -30;
  for (const block of readFileSync(file, 'utf8').split(/\n\n+/)) {
    const m = /(\d+):(\d+):(\d+)\.\d+ -->/.exec(block); if (!m) continue;
    const t = +m[1] * 3600 + +m[2] * 60 + +m[3];
    const lines = block.split('\n').filter(l => l && !l.includes('-->') && !/^(WEBVTT|Kind:|Language:)/.test(l)).map(l => l.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()).filter(Boolean);
    for (const l of lines) { if (l === last || last.endsWith(l)) continue; if (t - mark >= 30) { out.push(`\n[${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}] `); mark = t; } out.push(l + ' '); last = l; }
  }
  return out.join('').replace(/ +/g, ' ').trim();
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const rows = [];
for (const e of top) {
  const txt = path.join(OUT, `${e.id}.txt`);
  if (!existsSync(txt)) {
    try { ytdlp(['--skip-download', '--write-auto-subs', '--write-subs', '--sub-langs', 'en,en-orig,en-US,en-GB', '--sub-format', 'vtt', '--write-info-json', '--sleep-requests', '3', '--sleep-subtitles', '6', '--ignore-errors', '-o', path.join(TMP, '%(id)s.%(ext)s'), `https://www.youtube.com/watch?v=${e.id}`]); } catch { /* no captions or refused: the row says so */ }
    const files = readdirSync(TMP).filter(f => f.startsWith(e.id));
    const info = files.find(f => f.endsWith('.info.json')), vtt = files.find(f => /\.en(-orig)?\.vtt$/.test(f)) ?? files.find(f => f.endsWith('.vtt'));
    const d = info ? JSON.parse(readFileSync(path.join(TMP, info), 'utf8')) : {};
    const meta = { id: e.id, title: d.title ?? e.title, channel: d.channel ?? e.channel, subs: d.channel_follower_count ?? null, views: d.view_count ?? e.view_count, date: d.upload_date ?? null, duration: d.duration ?? e.duration, chapters: (d.chapters || []).map(c => `${mmss(c.start_time)} ${c.title}`), description: (d.description || '').slice(0, 1500) };
    const body = vtt ? vttText(path.join(TMP, vtt)) : '(no English captions)';
    writeFileSync(txt, `# ${meta.title}\n${meta.channel} · ${meta.subs ?? '?'} subscribers · ${meta.views} views · ${meta.date} · ${mmss(meta.duration)} · https://youtu.be/${meta.id}\n\nChapters:\n${meta.chapters.join('\n') || '(none)'}\n\nDescription:\n${meta.description}\n\nTranscript:\n${body}\n`);
    writeFileSync(path.join(OUT, `${e.id}.meta.json`), JSON.stringify(meta));
    for (const f of files) rmSync(path.join(TMP, f));
  }
  const meta = JSON.parse(readFileSync(path.join(OUT, `${e.id}.meta.json`), 'utf8'));
  rows.push({ ...meta, recent: recent.has(e.id), words: readFileSync(txt, 'utf8').split(/\s+/).length });
}
rmSync(TMP, { recursive: true, force: true });
const d8 = (s) => s ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : '?';
const md = [`# Coverage: ${slug}`, '', `Queries: ${queries.map(q => `"${q}"`).join(', ')}. ${new Date().toISOString().slice(0, 10)}. Most-viewed ${N} (${MIN}–${MAX} s), plus up to ${RECENT} of the last year (★).`, '',
  '| Views | Subs | Date | Length | Channel | Title | File |', '|---:|---:|---|---|---|---|---|',
  ...rows.map(r => `| ${(r.views ?? 0).toLocaleString('en')} | ${(r.subs ?? 0).toLocaleString('en')} | ${d8(r.date)}${r.recent ? ' ★' : ''} | ${mmss(r.duration)} | ${r.channel} | ${r.title.replace(/\|/g, '/')} | ${r.id}.txt (${r.words} words) |`)].join('\n');
writeFileSync(path.join(OUT, 'index.md'), md + '\n');
console.log(md);
