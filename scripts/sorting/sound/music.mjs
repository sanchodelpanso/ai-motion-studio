// The sorting video's music: one bed per chapter (or per mood inside one), made locally with Stable Audio 3 through
// the studio's sound route (POST /api/sound/music, section tracks: they join the board's library and never loop under
// the whole video on their own). Which file is which: renders/sound-src/<board>/music.json.
//   node scripts/sorting/sound/music.mjs [name…]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), BOARD = 'every-sorting-algorithm-raced';
const API = process.env.API ?? 'http://127.0.0.1:5845', MAP = path.join(ROOT, 'renders/sound-src', BOARD, 'music.json');
const KIT = 'minimal modern-classical, felt piano, pizzicato strings, marimba, soft acoustic percussion, warm upright bass, clean warm mix, sits under a narrator';
export const TRACKS = {
  'm01-open': [40, `${KIT}. Curious light percussive pulse, crisp pizzicato strings at 120 BPM, staccato felt piano, soft shaker, C major, playful tension building`],
  'm02-stage': [42, `${KIT}. Sparse and curious, felt piano ostinato, soft warm upright bass, no drums, C major, 90 BPM, intimate, lots of space`],
  'm03-bubble': [40, `${KIT}. Brisk bouncy groove, brushed snare, pizzicato strings, marimba, upright bass, C major, 110 BPM, playful`],
  'm04-selection': [38, `${KIT}. Steady rigid metronomic pulse, muted marimba, simple repetitive mechanical pattern, light woodblock, A minor, 100 BPM, plodding and deadpan`],
  'm05-insertion': [38, `${KIT}. Smooth and warm, legato cello and soft pad, light felt piano, gentle brushed percussion, F major, 92 BPM, sleek`],
  'm06-rematch': [50, `${KIT}. Upbeat triumphant rhythmic groove, crisp pizzicato strings at 120 BPM, felt piano, marimba, light drums, C major, momentum`],
  'm07-shell': [47, `${KIT}. Driving investigative arpeggio, marimba ostinato, pulsing bass, light electronic percussion, D major, 112 BPM, a chase, curious momentum`],
  'm08-split': [17, `${KIT}. Sparse ambient pad, soft single felt piano notes, no drums, D major, slow, suspended`],
  'm08-merge': [46, `${KIT}. Clean architectural pulse, tight rhythm, plucked arpeggios, marimba, upright bass, D major, 112 BPM, precise and orderly`],
  'm09-quick': [36, `${KIT}. Punchy syncopated percussion, pizzicato strings, marimba, upright bass, E minor, 116 BPM, sharp and agile`],
  'm09-danger': [26, `${KIT}. Tense low dissonant drone, low strings, subtle ticking pulse, E minor, dark suspense`],
  'm10-heap': [42, `${KIT}. Heavy grounded groove, deep warm bass, woody low marimba, soft kick drum, A minor, 100 BPM`],
  'm10-swell': [16, 'Swelling atmospheric chord, warm string pad crescendo, no drums, anticipation, A minor, cinematic, rising'],
  'm11-tim': [70, `${KIT}. Confident modern warm groove, bright piano chords, crisp drums, warm bass, C major, 118 BPM, satisfying payoff`],
  'm12-curves': [38, 'Expansive cinematic modern-classical, soaring strings and warm pads, felt piano, slow build, wide and airy, C major, awe'],
  'm13-floor': [46, 'Solo felt piano, sparse and weighty, soft heartbeat pulse in the low end, A minor, slow 70 BPM, contemplative, no drums'],
  'm13-sprint': [24, `${KIT}. Fast playful pizzicato sprint, light percussion, C major, 132 BPM, mischievous and quick`],
  'm13-launch': [30, `${KIT}. Energetic driving beat, pizzicato strings, felt piano, marimba, drums, C major, 120 BPM, building forward momentum, never resolving`],
};
const map = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TRACKS)) {
  if (map[name] && !process.argv.slice(2).length) { console.log(`${name}: kept ${map[name].file}`); continue; }
  const [seconds, prompt] = TRACKS[name], t0 = Date.now();
  const r = await fetch(`${API}/api/sound/music`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ board: BOARD, prompt, provider: 'local', seconds, section: true }), signal: AbortSignal.timeout(15 * 60_000) });
  const j = await r.json(); if (!r.ok) { console.log(`${name}: FAILED ${r.status} ${JSON.stringify(j).slice(0, 300)}`); continue; }
  const track = j.library.at(-1); map[name] = { file: track.file, seconds, prompt }; writeFileSync(MAP, JSON.stringify(map, null, 1));
  console.log(`${name}: ${track.file} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
