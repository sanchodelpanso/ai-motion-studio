// The sorting video's sound on the cut: the music beds (music.mjs) and the synthesised effects stems (render.py) as
// music cues of the board's edit layer, laid on the voice's word times. Safe to run again after a re-voice: every cue
// is replaced by its id, and cues of ours no longer wanted are removed.
//   node --import tsx scripts/sorting/sound/cues.mjs [--dry]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { voiceWords } from '../../sff/kit.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), BOARD = 'every-sorting-algorithm-raced';
const API = process.env.API ?? 'http://127.0.0.1:5845', SOUND = path.join(ROOT, 'renders/sound', BOARD), SRC = path.join(ROOT, 'renders/sound-src', BOARD);
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), map = JSON.parse(readFileSync(path.join(SRC, 'music.json'), 'utf8'));
const S = Object.fromEntries(doc.scenes.map(s => [s.id, s]));
/** a word's time on the timeline: the nth time it is said in the scene (after `after`, a word said before it) */
const W = (scene, said, nth = 0, after) => {
  const ws = voiceWords(BOARD, S[scene]); let from = 0;
  if (after) from = ws.findIndex(w => w.said === after) + 1;
  const hits = ws.slice(from).filter(w => w.said === said); if (!hits[nth]) throw new Error(`"${said}" not said in ${scene}`);
  return +(S[scene].start + hits[nth].t).toFixed(3);
};
/** a file's loudness (integrated, LUFS), measured once */
const lufs = (file) => { if (map[file]?.lufs !== undefined) return map[file].lufs;
  const out = execFileSync('ffmpeg', ['-hide_banner', '-i', path.join(SOUND, map[file].file), '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] }).toString?.() ?? '';
  return out; };
for (const k of Object.keys(map)) if (map[k].lufs === undefined) {
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(SOUND, map[k].file)}" -af ebur128 -f null - 2>&1 | grep -E '^\\s+I:' | tail -1`]).toString();
  map[k].lufs = +r.trim().split(/\s+/)[1];
}
writeFileSync(path.join(SRC, 'music.json'), JSON.stringify(map, null, 1));

// the levels: music on its own at about −20.5 LUFS, ducked 4.5 dB under the voice (−15 LUFS) to about −25
const TARGET = { default: -20.5, 'm02-stage': -22.5, 'm08-split': -23, 'm13-floor': -22.5, 'm09-danger': -21.5, 'm10-swell': -20, 'm11-tim': -20, 'm13-launch': -19.5 };
const gain = (name) => +((TARGET[name] ?? TARGET.default) - map[name].lufs).toFixed(1);
const cues = [];
const music = (id, name, start, end, o = {}) => cues.push({ id, asset: map[name].file, start: +start.toFixed(3), end: +end.toFixed(3), gain: gain(name), duck: true, ...o });
const sc = (id) => [S[id].start, S[id].end], scene = (id) => ({ anchor: { from: { scene: id } } });

// 01: dry until "Yet"; the pulse stops for 0.3 s on "Go." and picks up where it would have been; it ends on the cut
const yet = W('the-race', 'yet') - 0.15, go = W('the-race', 'go');
music('mu-01a', 'm01-open', yet, go - 0.03, { fadeIn: 0.4, fadeOut: 0.04 });
music('mu-01b', 'm01-open', go + 0.3, S['the-race'].end, { srcIn: +(go + 0.3 - yet).toFixed(3), fadeIn: 0.02, fadeOut: 0.12 });
// 02: stripped back, a beat after "Two puzzles."
music('mu-02', 'm02-stage', S['the-stage'].start + 0.9, S['the-stage'].end, { fadeIn: 1.6 });
for (const [id, name, xf] of [['bubble-sort', 'm03-bubble', 1.5], ['selection-sort', 'm04-selection', 1.5], ['insertion-sort', 'm05-insertion', 1.5], ['the-rematch', 'm06-rematch', 1.0], ['shell-sort', 'm07-shell', 1.2]])
  music(`mu-${id}`, name, ...sc(id), { ...scene(id), crossfade: xf });
// 08: no drums under the split; the pulse comes in on "Now merge them back"
const now = W('merge-sort', 'now') - 0.25;
music('mu-08a', 'm08-split', S['merge-sort'].start, now, { crossfade: 1.2 });
music('mu-08b', 'm08-merge', now, S['merge-sort'].end, { crossfade: 0.8 });
// 09: the drone under the bad pivot, relief on "the middle number"
const danger = W('quick-sort', 'its', 0, 'questions') - 0.35, middle = W('quick-sort', 'middle');
music('mu-09a', 'm09-quick', S['quick-sort'].start, danger, { crossfade: 1.2 });
music('mu-09b', 'm09-danger', danger, middle, { crossfade: 0.6 });
music('mu-09c', 'm09-quick', middle, S['quick-sort'].end, { srcIn: 10, crossfade: 1.0 });
// 10: the drums drop on "Every classic textbook sort", a swell, and half a second of silence before "Timsort"
const every = W('heap-sort', 'every', 0, 'function') - 0.3, tim = W('the-mystery-lane', 'timsortwritten');
music('mu-10a', 'm10-heap', S['heap-sort'].start, every, { crossfade: 1.2 });
music('mu-10b', 'm10-swell', every, tim - 0.5, { crossfade: 1.0, fadeOut: 0.06 });
// 11: the groove drops in on "Timsort"
music('mu-11', 'm11-tim', tim - 0.02, S['the-mystery-lane'].end, { fadeIn: 0.02 });
// 12 → 13: a breath before "So can anyone invent…"
const so = W('the-floor', 'so');
music('mu-12', 'm12-curves', S['the-curves'].start, so - 0.5, { crossfade: 1.5, fadeOut: 0.08 });
// 13: solo piano for the proof, a pizzicato sprint for the loopholes, a driving beat from "We just used halving"
const only = W('the-floor', 'only') - 0.2, we = W('the-floor', 'we', 0, 'universe') - 0.1;
music('mu-13a', 'm13-floor', so - 0.05, only, { fadeIn: 1.2 });
music('mu-13b', 'm13-sprint', only, we, { crossfade: 0.4 });
music('mu-13c', 'm13-launch', we, S['the-floor'].end, { crossfade: 0.3, fadeOut: 0.35 });
// the effects, a stem per scene, never ducked
for (const s of doc.scenes) cues.push({ id: `sfx-${s.id}`, asset: `music/sfx-${s.id}.wav`, start: s.start, end: s.end, ...scene(s.id), gain: 3, duck: false });

// every file a cue plays is in the board's library
const manPath = path.join(SOUND, 'manifest.json'), man = JSON.parse(readFileSync(manPath, 'utf8')), lib = new Set((man.library ?? []).map(t => t.file));
for (const s of doc.scenes) { const f = `music/sfx-${s.id}.wav`; if (!lib.has(f)) man.library.push({ file: f, prompt: `Sound effects of ${s.id}, synthesised from the take (scripts/sorting/sound)`, model: 'synthesised', built: Date.now(), uploaded: true }); }
for (const [name, m] of Object.entries(map)) { const t = man.library.find(x => x.file === m.file); if (t && !t.prompt.startsWith(name)) t.prompt = `${name}: ${t.prompt}`; }
writeFileSync(manPath, `${JSON.stringify({ ...man, built: Date.now() }, null, 2)}\n`);

for (const c of cues) console.log(`${c.id.padEnd(22)} ${c.start.toFixed(2).padStart(7)}–${c.end.toFixed(2).padEnd(7)} ${String(c.gain).padStart(5)} dB ${c.asset}${c.srcIn ? ` from ${c.srcIn}` : ''}`);
if (process.argv.includes('--dry')) process.exit(0);
const old = (doc.edit?.music ?? []).filter(c => /^(mu|sfx)-/.test(c.id) && !cues.some(x => x.id === c.id)).map(c => ({ op: 'musicRemove', id: c.id }));
const ops = [{ op: 'bus', bus: 'music', db: 0 }, { op: 'duck', duck: { on: true, amount: -4.5 } }, ...old, ...cues.map(cue => ({ op: 'music', cue }))];
const r = await fetch(`${API}/api/edit/ops/${BOARD}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ ops }) });
const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 400)}`);
console.log(`saved: ${j.doc.edit.music.length} cues · music bus ${j.doc.edit.buses?.music} dB · duck ${JSON.stringify(j.doc.edit.duck)}`);
