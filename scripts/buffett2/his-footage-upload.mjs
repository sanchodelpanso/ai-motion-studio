// Put his clips' longer sheets (scripts/buffett2/his-footage.py) on the recut's board, replacing the files of its sheets
// (a sheet the board lacks is added to its Footage folder). As scripts/buffett/footage-upload.mjs does for the first video.
//   node scripts/buffett2/his-footage-upload.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..'), DIR = path.join(ROOT, 'renders/buffett2/footage');
const B = `${process.env.API ?? 'http://127.0.0.1:5845'}/api/storyboards/buffett-legal-loophole`, API = `${B}/assets`;
const post = async (what, body) => { const r = await fetch(`${API}/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(`${what}: ${j.error ?? r.status}`); return j; };
const index = JSON.parse(readFileSync(path.join(DIR, 'footage.json'), 'utf8'));
let doc = await (await fetch(B)).json();
for (const [sid, shot] of Object.entries(index)) for (const [i, pg] of shot.pages.entries()) {
  let a = doc.assets.find(x => x.id === pg.asset);
  if (!a) {
    const like = doc.assets.find(x => x.id === `${sid}-p0`);
    doc = await post('change', { add: { name: pg.asset, kind: 'screenshot', format: 'jpg', subject: pg.asset, scenes: [], query: pg.asset, folder: 'Footage',
      description: `Full-screen footage, sheet ${i + 1} of ${shot.pages.length} (${pg.frames} frames of 960 × 540, 24 a second, from ${(i * shot.per / 24).toFixed(2)} s of the shot): ${shot.about} Cut by scripts/buffett2/his-footage.py.${like?.credit ? '' : ''}` } });
    a = doc.assets.find(x => x.id === pg.asset); if (!a) throw new Error(`no asset ${pg.asset} after adding it`);
  }
  const r = await fetch(`${API}/file?asset=${a.id}&how=upload&clip=${pg.frames},${pg.cols},24`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: readFileSync(path.join(DIR, `${pg.asset}.jpg`)) });
  console.log(a.id, r.status, r.ok ? '' : (await r.text()).slice(0, 300));
}
