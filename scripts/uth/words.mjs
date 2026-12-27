// The words of a scene on its take's clock:  node scripts/uth/words.mjs <scene id…>
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { voiceWords, BOARD } from './stage.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
for (const id of process.argv.slice(2)) { const s = doc.scenes.find(x => x.id === id), V = voiceWords(ROOT, [s]); console.log(`${id} (${(s.end - s.start).toFixed(2)} s)\n` + V[id].map(w => `${w.t.toFixed(2)} ${w.said}`).join('  ')); }
