// Put the recut's B-roll (scripts/buffett2/broll.py cut) on its board: each sheet a clip asset <id>-p<n> in the Footage
// folder, 120 frames of 960 × 540 at 24 a second. Re-running replaces the files of the ones there.
//   node scripts/buffett2/broll-upload.mjs [shot id…]
import { readFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), DIR = path.join(ROOT, 'renders/buffett/broll');
const B = `${process.env.API ?? 'http://127.0.0.1:5845'}/api/storyboards/buffett-legal-loophole`, API = `${B}/assets`;
const post = async (what, body) => { const r = await fetch(`${API}/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(`${what}: ${j.error ?? r.status}`); return j; };
const index = JSON.parse(readFileSync(path.join(DIR, 'broll.json'), 'utf8')), only = process.argv.slice(2);
let doc = await (await fetch(B)).json();
for (const [sid, shot] of Object.entries(index)) {
  if (only.length && !only.includes(sid)) continue;
  for (const [i, pg] of shot.pages.entries()) {
    let a = doc.assets.find(x => x.id === pg.asset);
    if (!a) {
      doc = await post('change', { add: { name: pg.asset, kind: 'screenshot', format: 'jpg', subject: pg.asset, scenes: [], query: pg.asset, folder: 'Footage',
        description: `B-roll, full screen, sheet ${i + 1} of ${shot.pages.length} (${pg.frames} frames of 960 × 540, 24 a second, from ${(i * shot.per / 24).toFixed(2)} s of the shot): ${shot.about} Source: ${shot.credit}; pieces ${JSON.stringify(shot.pieces)} s of the source. Cut by scripts/buffett2/broll.py; played by the reel part.` } }).then(j => j.doc ?? j);
      a = doc.assets.find(x => x.id === pg.asset);
      if (!a) throw new Error(`no asset ${pg.asset} after adding it`);
    }
    const r = await fetch(`${API}/file?asset=${a.id}&how=upload&clip=${pg.frames},${pg.cols},24`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: readFileSync(path.join(DIR, `${pg.asset}.jpg`)) });
    console.log(a.id, r.status, r.ok ? '' : (await r.text()).slice(0, 300));
  }
}
