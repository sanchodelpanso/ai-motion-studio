// The data-structures video's music on the cut: each scene's bed under it (twice, cross-faded, when the scene is longer
// than the bed), levelled by loudness and ducked under the voice. Safe to run again after a re-voice.
//   node --import tsx scripts/datastructures/sound/cues.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), BOARD = 'every-data-structure';
const API = process.env.API ?? 'http://127.0.0.1:5845', SOUND = path.join(ROOT, 'renders/sound', BOARD), SRC = path.join(ROOT, 'renders/sound-src', BOARD);
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), map = JSON.parse(readFileSync(path.join(SRC, 'music.json'), 'utf8'));
for (const k of Object.keys(map)) if (map[k].lufs === undefined) {
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(SOUND, map[k].file)}" -af ebur128 -f null - 2>&1 | grep -E '^\\s+I:' | tail -1`]).toString();
  map[k].lufs = +r.trim().split(/\s+/)[1];
}
writeFileSync(path.join(SRC, 'music.json'), JSON.stringify(map, null, 1));
const TARGET = { default: -21, ten: -23, 'the-wall': -22, 'back-to-ten': -21.5 };
const cues = [];
for (const s of doc.scenes) {
  const m = map[s.id]; if (!m) { console.log(`no bed for ${s.id}`); continue; }
  const gain = +((TARGET[s.id] ?? TARGET.default) - m.lufs).toFixed(1), base = { asset: m.file, gain, duck: true, anchor: { from: { scene: s.id } } };
  const len = s.end - s.start, first = s.id === 'the-box';
  if (len <= m.seconds - 0.5) cues.push({ id: `mu-${s.id}`, ...base, start: +s.start.toFixed(3), end: +s.end.toFixed(3), ...(first ? { fadeIn: 0.6 } : { crossfade: 1.2 }), ...(s.id === 'back-to-ten' ? { fadeOut: 2.5 } : {}) });
  else { const mid = s.start + m.seconds - 4;
    cues.push({ id: `mu-${s.id}`, ...base, start: +s.start.toFixed(3), end: +mid.toFixed(3), crossfade: 1.2 });
    cues.push({ id: `mu-${s.id}-b`, ...base, start: +mid.toFixed(3), end: +s.end.toFixed(3), srcIn: 12, crossfade: 3 }); }
}
const old = (doc.edit?.music ?? []).filter(c => /^mu-/.test(c.id) && !cues.some(x => x.id === c.id)).map(c => ({ op: 'musicRemove', id: c.id }));
const ops = [{ op: 'bus', bus: 'music', db: 0 }, { op: 'duck', duck: { on: true, amount: -4.5 } }, ...old, ...cues.map(cue => ({ op: 'music', cue }))];
const r = await fetch(`${API}/api/edit/ops/${BOARD}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ ops }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 400));
console.log(`saved: ${j.doc.edit.music.length} cues`);
