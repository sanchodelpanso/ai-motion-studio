// The words on the clock for a scene's staging plan: each sentence's start and end and every word's time, from the real voice.
//   node --import tsx scripts/sff1/clock.mjs <scene id>
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { BOARD, ROOT, voiceWords } from './kit.mjs';

const id = process.argv[2], doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), scene = doc.scenes.find(s => s.id === id);
const W = voiceWords(scene), lines = [`## Clock (real voice, scene seconds; scene ${scene.start.toFixed(2)}–${scene.end.toFixed(2)} s of the video, ${(scene.end - scene.start).toFixed(2)} s long)`, ''];
for (const n of scene.narration) {
  if (!('say' in n)) { lines.push(`- ${n.id} · pause ${n.seconds} s`); continue; }
  const ws = W.filter(w => w.part === n.id); if (!ws.length) { lines.push(`- ${n.id} · (no words)`); continue; }
  lines.push(`- ${n.id} · ${ws[0].t.toFixed(2)}–${ws.at(-1).e.toFixed(2)} s: ${ws.map(w => `${w.said}@${w.t.toFixed(2)}`).join(' ')}`);
}
console.log(lines.join('\n'));
