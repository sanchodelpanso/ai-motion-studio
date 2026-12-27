// timeline.json for the schematic stage: every spoken word of the Sim board with its time on the video's clock, and
// each scene's span, read from the board and its voice (renders/voice/<board>: clip start + the aligner's characters).
// The stage keys every event to these words (T(scene, word, nth)). Run again after any voice change.
//     node scripts/ai-music/schematic/make-timeline.mjs
// Also writes song.json: the Gemini take's peaks (the real shanty), which every waveform of the song is drawn from.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../..');
const BOARD = 'transformers-apart';
const VOICE = path.join(ROOT, 'renders/voice', BOARD);
const r3 = v => Math.round(v * 1000) / 1000;

const board = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
const man = JSON.parse(readFileSync(path.join(VOICE, 'manifest.json'), 'utf8'));
const byId = new Map(man.clips.map(c => [c.id, c]));

const scenes = board.scenes.map(s => {
  const words = [];
  for (const p of s.narration) {
    if (!p.say) continue;
    const clip = byId.get(`${s.id}__${p.id}`);
    if (!clip) throw new Error(`no clip for ${s.id}__${p.id}`);
    const al = JSON.parse(readFileSync(path.join(VOICE, clip.file.replace(/\.wav$/, '.align.json')), 'utf8'));
    const chars = al.characters.join('');
    for (const m of chars.matchAll(/\S+/g)) {
      const a = m.index, b = m.index + m[0].length - 1;
      words.push([m[0], r3(clip.start + al.starts[a]), r3(clip.start + al.ends[b])]);
    }
  }
  return { id: s.id, title: s.title, start: r3(s.start), end: r3(s.end), words };
});
const tl = { board: BOARD, duration: r3(board.duration), scenes };
writeFileSync(path.join(HERE, 'timeline.json'), JSON.stringify(tl) + '\n');
console.log(`timeline.json: ${scenes.length} scenes, ${tl.duration} s`);
for (const s of scenes) console.log(`  ${s.id.padEnd(18)} ${s.start.toFixed(2).padStart(7)} → ${s.end.toFixed(2).padStart(7)}  ${s.words.length} words`);

