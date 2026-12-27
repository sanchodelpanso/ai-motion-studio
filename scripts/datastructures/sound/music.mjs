// The data-structures video's music: one bed per scene, made locally with Stable Audio 3 through the studio's sound
// route (POST /api/sound/music, section tracks: they join the board's library). Lengths follow the voiced scenes
// (capped at 95 s: a longer scene plays its bed twice, cross-faded). Which file is which: renders/sound-src/<board>/music.json.
//   node scripts/datastructures/sound/music.mjs [name…]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), BOARD = 'every-data-structure';
const API = process.env.API ?? 'http://127.0.0.1:5845', SRC = path.join(ROOT, 'renders/sound-src', BOARD), MAP = path.join(SRC, 'music.json');
const KIT = 'minimal modern electronic-classical, soft analog synth arpeggios, felt piano, marimba, warm sub bass, clean warm mix, sits under a narrator, no vocals';
export const TRACKS = {
  'the-box': `${KIT}. Curious ticking pulse, light plucked synth, C major, 110 BPM, playful intrigue`,
  'ten': `${KIT}. Sparse and clear, single felt piano notes, soft clock tick, C major, 90 BPM, lots of space`,
  'ten-thousand': `${KIT}. Busy shuffling groove, marimba ostinato, light percussion, D major, 108 BPM, a queue moving`,
  'find-a-name': `${KIT}. Investigative pulse, plucked bass, bright arpeggio, E minor, 112 BPM, searching momentum`,
  'in-order': `${KIT}. Orderly architectural arpeggios, steady pulse, G major, 104 BPM, precise and calm`,
  'as-you-type': `${KIT}. Quick light keyboard-like plucks, airy pads, A major, 116 BPM, nimble`,
  'who-follows-whom': `${KIT}. Networked interlocking marimba patterns, soft pulse, F major, 104 BPM, connected`,
  'the-busy-million': `${KIT}. Bustling city groove, muted plucks, light drums, D minor, 112 BPM, busy`,
  'the-wall': `${KIT}. Heavy slow low strings and deep pulse, sparse piano, A minor, 84 BPM, weight and distance`,
  'writes': `${KIT}. Driving steady writing rhythm, typewriter-like woodblock, marimba, E minor, 116 BPM, relentless`,
  'free': `${KIT}. Mysterious shimmering pads, plucked bells, subtle pulse, B minor, 96 BPM, clever and strange`,
  'how-many': `${KIT}. Playful counting pulse, pizzicato and coin-like bells, C major, 108 BPM, light and witty`,
  'back-to-ten': 'Warm resolving modern-classical, felt piano, soft strings, gentle pulse, C major, 92 BPM, satisfying and calm, ends resolved',
};
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
mkdirSync(SRC, { recursive: true });
const map = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TRACKS)) {
  if (map[name] && !process.argv.slice(2).length) { console.log(`${name}: kept ${map[name].file}`); continue; }
  const sc = doc.scenes.find(s => s.id === name), seconds = Math.min(95, Math.ceil(sc.end - sc.start + 3)), prompt = TRACKS[name], t0 = Date.now();
  const r = await fetch(`${API}/api/sound/music`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ board: BOARD, prompt, provider: 'local', seconds, section: true }), signal: AbortSignal.timeout(20 * 60_000) });
  const j = await r.json(); if (!r.ok) { console.log(`${name}: FAILED ${r.status} ${JSON.stringify(j).slice(0, 300)}`); continue; }
  const track = j.library.at(-1); map[name] = { file: track.file, seconds, prompt }; writeFileSync(MAP, JSON.stringify(map, null, 1));
  console.log(`${name}: ${track.file} ${seconds} s (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
