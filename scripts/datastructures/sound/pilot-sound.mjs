// The pilot's sound (board every-data-structure-pilot): quiet mechanical foley as the scenes' sound cues, and a bed in
// three parts that leaves room: tension under the request and the tower, warm from the pull-back to the bet, nothing
// under the silence before the flip, then a brighter bed for the fix; nothing under the last line.
//   node scripts/datastructures/sound/pilot-sound.mjs [cues] [effects] [music] [mix]     (no word: all four, in order)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { voiceWords } from '../../sff/kit.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), BOARD = 'every-data-structure-pilot';
const API = process.env.API ?? 'http://127.0.0.1:5845', FILE = path.join(ROOT, 'storyboards', `${BOARD}.json`);
const SRC = path.join(ROOT, 'renders/sound-src', BOARD), MAP = path.join(SRC, 'music.json'), SOUND = path.join(ROOT, 'renders/sound', BOARD);
const read = () => JSON.parse(readFileSync(FILE, 'utf8'));
const post = async (p, body, ms = 20 * 60_000) => { const r = await fetch(API + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${p}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`); return j; };
// a spoken word's time in its scene (the n-th time it is said, from 1)
const at = (doc, scene, word, n = 1, plus = 0) => { const hit = voiceWords(BOARD, doc.scenes.find(s => s.id === scene)).filter(w => w.said.toLowerCase().replace(/[^a-z0-9']/g, '') === word)[n - 1]; if (!hit) throw new Error(`${scene}: "${word}" #${n} not said`); return +(hit.t + plus).toFixed(2); };
const TICK = 'one soft dry mechanical tick, like a single typewriter key, close and quiet', THUD = 'one soft muted thud, a small wooden block set down on a table';
const CUES = (d) => ({
  'the-flood': [
    [at(d, 'the-flood', 'numbered', 1, -0.1), 'a word is filed', TICK], [at(d, 'the-flood', 'scatter', 1, -0.15), 'a word is filed', TICK],
    [at(d, 'the-flood', 'all', 1, 0.3), 'a chosen word lands on slot 7', THUD],
    [at(d, 'the-flood', 'froze', 1), 'the processor climbs', 'a low electrical hum slowly rising in pitch and loudness, a machine straining'],
    [at(d, 'the-flood', 'that', 1), 'the tower races up', 'a rising electrical whine climbing to a peak and cutting off abruptly, tense'],
    [at(d, 'the-flood', 'every', 1, -0.2), 'the frame pulls all the way back', 'a soft airy whoosh falling away, gentle'],
    [at(d, 'the-flood', 'ten', 2, -0.2), 'the dial is cranked', 'a heavy mechanical dial ratchet turning with quick clicks, then stopping'],
  ],
  ten: [
    [at(d, 'ten', 'is', 1, 0.2), 'a name is typed', 'three soft mechanical keyboard key presses, close and quiet'],
    [at(d, 'ten', 'taken', 1, 1.5), 'taken', 'one soft rubber stamp thunk on paper'],
  ],
  'the-line': [
    [at(d, 'the-line', 'ten', 1, -0.1), 'the dial clicks to ten thousand', 'one heavy mechanical gear click, a large dial locking into place'],
    [at(d, 'the-line', 'nine', 1, 0.3), 'the wall shifts', 'a fast cascade of hundreds of tiny domino clicks rippling past, dry and close'],
    [at(d, 'the-line', 'clearing', 1), 'ripple after ripple', 'a long fast cascade of thousands of tiny clicks rippling in waves, dry'],
    [at(d, 'the-line', 'just', 3, -0.05), 'the sign lands', 'one soft wooden tap, a small sign set down'],
    [at(d, 'the-line', 'zero', 1, -0.2), 'back wraps to slot zero', 'one clean muted soft bell chime, a single warm note'],
  ],
});
const KIT = 'sparse minimal instrumental, felt piano and soft Rhodes with a plucked synth, lots of space, clean warm mix, sits quietly under a narrator, no vocals, no drums';
const BEDS = {
  tension: [`${KIT}. A soft low clock-like ticking pulse and single low piano notes, uneasy and curious, D minor, 84 BPM`, (d) => [0, at(d, 'the-flood', 'spot', 1, 0.5)], { fadeIn: 0.6, fadeOut: 0.5 }, -23],
  warm: [`${KIT}. Warm and curious, gentle Rhodes chords and light plucked melody, F major, 92 BPM, quietly playful`, (d) => [at(d, 'the-flood', 'every', 1, -0.2), start(d, 'the-line') + at(d, 'the-line', 'so', 2, 0.3)], { fadeIn: 1.2, fadeOut: 1.6 }, -22],
  click: [`${KIT}. Brighter and resolved, a clear rising plucked arpeggio with warm chords, the feeling of an idea clicking into place, F major, 96 BPM`, (d) => [start(d, 'the-line') + at(d, 'the-line', 'just', 3, 0.1), start(d, 'the-line') + at(d, 'the-line', 'queue', 1, 0.8)], { fadeIn: 0.25, fadeOut: 2.2 }, -20.5],
};
const start = (d, id) => d.scenes.find(s => s.id === id).start;
const steps = process.argv.slice(2).length ? process.argv.slice(2) : ['cues', 'effects', 'music', 'mix'];
if (steps.includes('cues')) {
  const doc = read(), C = CUES(doc);
  for (const s of doc.scenes) s.sfx = (C[s.id] ?? []).map(([t, text]) => [t, text]);
  const tmp = `${FILE}.${process.pid}.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, FILE);
  const r = await fetch(`${API}/api/storyboards/${BOARD}`); if (!r.ok) throw new Error(`the board does not pass the app's check: ${(await r.text()).slice(0, 300)}`);
  console.log(`cues: ${doc.scenes.map(s => `${s.id} ${s.sfx.length}`).join(' · ')}`);
}
if (steps.includes('effects')) {
  const doc = read(), C = CUES(doc);
  for (const s of doc.scenes) for (const [i, c] of (C[s.id] ?? []).entries()) { const t0 = Date.now(); await post('/api/sound/effect', { board: BOARD, scene: s.id, cue: i, prompt: c[2], provider: 'local' }); console.log(`effect ${s.id}-${i} (${c[1]}) ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
}
mkdirSync(SRC, { recursive: true });
const map = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
if (steps.includes('music')) {
  const doc = read();
  for (const [name, [prompt, span]] of Object.entries(BEDS)) { if (map[name]) { console.log(`${name}: kept ${map[name].file}`); continue; }
    const [a, b] = span(doc), seconds = Math.ceil(b - a + 4), t0 = Date.now(), j = await post('/api/sound/music', { board: BOARD, prompt, provider: 'local', seconds, section: true });
    map[name] = { file: j.library.at(-1).file, seconds }; writeFileSync(MAP, JSON.stringify(map, null, 1)); console.log(`${name}: ${map[name].file} ${seconds} s (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
}
if (steps.includes('mix')) {
  const doc = read(), cues = [];
  for (const [name, [, span, fades, target]] of Object.entries(BEDS)) { const m = map[name]; if (!m) { console.log(`no bed ${name}`); continue; }
    if (m.lufs === undefined) { const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(SOUND, m.file)}" -af ebur128 -f null - 2>&1 | grep -E '^\\s+I:' | tail -1`]).toString(); m.lufs = +r.trim().split(/\s+/)[1]; }
    const [a, b] = span(doc); cues.push({ id: `mu-${name}`, asset: m.file, start: +a.toFixed(3), end: +b.toFixed(3), gain: +(target - m.lufs).toFixed(1), duck: true, ...fades }); }
  writeFileSync(MAP, JSON.stringify(map, null, 1));
  const old = (doc.edit?.music ?? []).filter(c => !cues.some(x => x.id === c.id)).map(c => ({ op: 'musicRemove', id: c.id }));
  const j = await post('/api/edit/ops/' + BOARD, { ops: [{ op: 'bus', bus: 'music', db: 0 }, { op: 'bus', bus: 'effects', db: -7 }, { op: 'duck', duck: { on: true, amount: -4.5 } }, ...old, ...cues.map(cue => ({ op: 'music', cue }))] });
  console.log(`mix: ${j.doc.edit.music.map(c => `${c.id} ${c.start.toFixed(1)}–${c.end.toFixed(1)} ${c.gain} dB`).join(' · ')}`);
}
