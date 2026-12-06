// Put the full-screen footage (scripts/buffett/footage.py cut) on the Buffett board: each sheet a clip asset <id>-p<n>
// in the Footage folder, 120 frames of 960 × 540 at 24 a second. Re-running replaces the files of the ones there.
//   node scripts/buffett/footage-upload.mjs [shot id…]
import { readFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), DIR = path.join(ROOT, 'renders/buffett/footage');
const B = `${process.env.API ?? 'http://127.0.0.1:5845'}/api/storyboards/why-berkshire-didnt-crash`, API = `${B}/assets`;
const post = async (what, body) => { const r = await fetch(`${API}/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(`${what}: ${j.error ?? r.status}`); return j; };
const index = JSON.parse(readFileSync(path.join(DIR, 'footage.json'), 'utf8')), only = process.argv.slice(2);
const SOURCE = { 'src-2017-died-tonight': 'Berkshire annual meeting, 6 May 2017 (YouTube RPtwVR60Uek)', 'src-2017-teaching': 'Berkshire annual meeting, 6 May 2017 (YouTube RPtwVR60Uek)', 'src-2010-dumbest': 'CNBC, Becky Quick, 18 October 2010 (YouTube 7KhGBQGWzeY)', 'src-2000-float-full': 'Berkshire annual meeting 2000 (YouTube RS7p7i7a2r8, YAPSS Archive; their logo and subtitles cropped out)', 'src-1985-omaha': 'Adam Smith\'s Money World, PBS, 1985 (YouTube UUn4zZsNumM)' };
let doc = await (await fetch(B)).json();
for (const [sid, shot] of Object.entries(index)) {
  if (only.length && !only.includes(sid)) continue;
  for (const [i, pg] of shot.pages.entries()) {
    let a = doc.assets.find(x => x.id === pg.asset);
    if (!a) {
      doc = await post('change', { add: { name: pg.asset, kind: 'screenshot', format: 'jpg', subject: pg.asset, scenes: [], query: pg.asset, folder: 'Footage',
        description: `Full-screen footage, sheet ${i + 1} of ${shot.pages.length} (${pg.frames} frames of 960 × 540, 24 a second, from ${(i * shot.per / 24).toFixed(2)} s of the shot): ${shot.about} Source: ${SOURCE[shot.source]}, crop ${shot.crop}. Cut by scripts/buffett/footage.py; played by bfFootage.` } }).then(j => j.doc ?? j);
      a = doc.assets.find(x => x.id === pg.asset);
      if (!a) throw new Error(`no asset ${pg.asset} after adding it`);
    }
    const r = await fetch(`${API}/file?asset=${a.id}&how=upload&clip=${pg.frames},${pg.cols},24`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: readFileSync(path.join(DIR, `${pg.asset}.jpg`)) });
    console.log(a.id, r.status, r.ok ? '' : (await r.text()).slice(0, 300));
  }
}
