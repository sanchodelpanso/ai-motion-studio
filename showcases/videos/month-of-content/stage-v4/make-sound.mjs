// Sound effects for the v4 stage: every event the stage reports (window.__stage.events(), kinds tick, snap, whoosh, …)
// becomes a sound cue on its scene (scene.sfx, through the board's scene-edit route), and each cue gets the palette
// file of its kind (sfx/<kind>.wav, made once with the local Stable Audio 3 SFX model, cut to one hit and levelled).
//
//     node showcases/videos/month-of-content/stage-v4/make-sound.mjs [--dry]
//
// Run it again after re-importing the board (scripts/month-of-content-board.mjs): an import does not carry sfx.
// The music is the board's own track (POST /api/sound/music), made separately.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BOARD = 'month-of-content', API = 'http://127.0.0.1:5845';
const STAGE = path.dirname(new URL(import.meta.url).pathname), DRY = process.argv.includes('--dry');
const PROMPTS = {
  tick: 'a soft short user-interface tick', snap: 'a small paper card snapping into a slot', whoosh: 'a soft short air whoosh of a sliding panel',
  chime: 'a bright two-note success chime', click: 'a single mouse click on a button', pop: 'a soft bubbly pop of a notification landing',
  send: 'a quick upward swoosh of a message being sent', strike: 'a felt marker striking through words', type: 'a short burst of quiet laptop typing',
  lock: 'a small padlock clicking shut',
};

// 1. the stage's events, from the page itself
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = path.join(STAGE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(STAGE) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream' }); createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const CHROME = process.env.CHROME_PATH ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => window.__stage && window.__stage.duration > 0);
const events = await page.evaluate(async () => { await (window.__stage.ready ?? Promise.resolve()); return window.__stage.events(); });
await browser.close(); server.close();

// 2. events → cues, per scene, on the board's own scene times
const api = async (p, init) => { const r = await fetch(API + p, init); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${p}: ${j.error ?? r.status}`); return j; };
const doc = await api(`/api/storyboards/${BOARD}`);
const cues = new Map(doc.scenes.map(s => [s.id, []]));
for (const e of events) {
  const s = doc.scenes.find(x => e.t >= x.start && e.t < x.end);
  if (!s || !PROMPTS[e.kind]) continue;
  cues.get(s.id).push({ cue: [Math.round((e.t - s.start) * 100) / 100, `${e.kind}: ${e.label}`.slice(0, 300)], kind: e.kind });
}
for (const [id, list] of cues) if (list.length > 40) throw new Error(`${id}: ${list.length} cues (40 at most)`);
console.log([...cues].map(([id, l]) => `${id} ${l.length}`).join(' · '));
if (DRY) process.exit(0);

for (const s of doc.scenes) {
  const want = cues.get(s.id).map(c => c.cue);
  if (JSON.stringify(s.sfx ?? []) === JSON.stringify(want)) continue;
  const now = await api(`/api/storyboards/${BOARD}`);
  await api(`/api/storyboards/${BOARD}/edit`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ revision: now.review?.revision ?? 0, scene: s.id, edit: { sfx: want }, author: 'creator', note: 'Sound cues from the v4 stage\'s events.' }) });
}

// 3. each cue's file: the palette sound of its kind
const manifest = (await api(`/api/sound/status?board=${BOARD}`)).manifest;
let n = 0;
for (const [scene, list] of cues) for (const [i, c] of list.entries()) {
  const have = manifest?.effects.find(e => e.id === `${scene}-${i}`);
  if (have && have.text === c.cue[1] && have.prompt === PROMPTS[c.kind]) continue;
  const q = new URLSearchParams({ board: BOARD, kind: 'effect', name: `${c.kind}.wav`, type: 'audio/wav', scene, cue: String(i), prompt: PROMPTS[c.kind] });
  await api(`/api/sound/upload?${q}`, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: readFileSync(path.join(STAGE, 'sfx', `${c.kind}.wav`)) });
  n++;
}
console.log(`${events.length} events, ${n} effect files sent`);
