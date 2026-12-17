// The score and the effects of "Take Moscow away", landed on the voice's words.
//   node --import tsx scripts/sandbox/moscow1941/video/sound.mjs cues | effects [n…] | music | place | mix [file]
// cues: scene.sfx on the board · effects: each made locally (Stable Audio 3, or counted ticks in code), its hit put on the
// cue, levelled and uploaded · music: the bed · place: the bed on the timeline, silent while Moscow comes out · mix: a WAV.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { sceneKit, BOARD } from './takes.mjs';
const API = process.env.API ?? 'http://127.0.0.1:5845', ROOT = path.resolve(import.meta.dirname, '../../../..'), SND = path.join(ROOT, 'renders/sound', BOARD), RAW = path.join(ROOT, 'renders/sound-src', BOARD); mkdirSync(RAW, { recursive: true });
const H = { origin: API, 'content-type': 'application/json' }, SR = 48000;
const call = async (route, body, method = 'POST') => { const r = await fetch(`${API}${route}`, { method, headers: H, ...(body && { body: JSON.stringify(body) }) }), t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); };
const A = 'take-moscow-away', B = 'the-history-test', C = 'three-thousand-worlds', a = sceneKit(A).T, b = sceneKit(B).T, c = sceneKit(C).T;
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
/** soft UI ticks at the given times: a 6 ms click on a short wooden ring, each a little different */
const ticks = (at, f0 = 2300, ring = 60) => n => { const out = new Float32Array(Math.ceil(n * SR)); for (const t of at) { const f = f0 * (.86 + .3 * rnd()), g = .5 + .5 * rnd(), s0 = Math.floor(t * SR); for (let i = 0; i < SR * .07 && s0 + i < out.length; i++) { const x = i / SR; out[s0 + i] += g * (Math.sin(6.2832 * f * x) * Math.exp(-x * ring * 4) * .7 + (rnd() * 2 - 1) * Math.exp(-x * 900) * .5); } } return out; };
const wave = (n, len, pow = 1) => Array.from({ length: n }, (_, i) => Math.pow((i + rnd() * .8) / n, pow) * len);
const KNOCK = 'a single low muted warning knock on wood with a dull bass tone, short', CLACK = 'one wooden tile snapped up from a board, a sharp dry clack';
// [scene, second, what it is, prompt or ticks, seconds kept, peak dBFS, where the hit lies in the kept sound (s)]
const CUES = [
  [A, a('stalls') - .05, 'winter wind settles over Moscow', 'a quiet soft cold winter wind gust sweeping gently across open snow, delicate airy atmospheric hush, subtle', 2.6, -21, null],
  [A, a('army', 1) - .1, 'the tags on the army, the factory, the railway', ticks([0, a('factory') - a('army', 1), a('railway') - a('army', 1)], 1900, 55), 3.6, -19, 0],
  [A, a('railways'), 'the railways light up', 'distant steam train wheels clattering over rail joints, rhythmic clickety-clack, far away, soft', 2.9, -17, .1],
  [A, a('pull') - .1, 'Moscow breaks out of the board', 'a huge heavy steel latch releasing with one deep mechanical clunk, then a stone slab dragging upwards with a low rumble and a whoosh of air', 2.4, -7, .05],
  [A, a('trains', 1) - .2, 'the signals fall to stop', 'old railway semaphore signal levers dropping one after another, several short iron clanks', 2.0, -13, .05],
  [A, a('Northsouth') - .1, 'trains brake behind each other', 'a steam train braking hard, long metallic brake squeal slowing to a stop, distant', 2.2, -19, .3],
  [A, a('from', 1), 'the trains a day count down', ticks(wave(14, a('thirtysix') + .45 - a('from', 1), .7), 1300, 40), +(a('thirtysix') + .8 - a('from', 1)).toFixed(2), -21, 0],
  [A, a('tilts') - .15, 'two fronts run at Berlin', 'a deep cinematic riser, low strings and air swelling steadily for three seconds, then cut', 3.2, -12, null],
  [B, b('back') + .08, 'Moscow drops home', 'a massive stone block dropped into a steel socket, one very heavy deep thud with a metallic clunk, short dust tail', 1.8, -5, .02],
  [B, b('rewind') - .1, 'the war rewinds', 'a quick reverse whoosh like a tape spooling backwards, airy, short, soft', 1.6, -16, null],
  [B, b('play') - .05, 'the run starts', 'a heavy brass lever pulled down with a solid click, then clockwork gears engaging and whirring up to speed, mechanical, short', 1.8, -15, .02],
  [B, b('play') + .4, 'the 1941 regions fall one by one', ticks(wave(22, b('snow') + .2 - b('play') - .4, 1.3), 1100, 30), +(b('snow') + .6 - b('play') - .4).toFixed(2), -21, 0],
  [B, b('swing'), 'the swing to the Volga', ticks(wave(10, b('Volga') + .3 - b('swing')), 1000, 30), +(b('Volga') + .7 - b('swing')).toFixed(2), -21, 0],
  [B, b('Stalingrad') + .25, 'Stalingrad holds', 'a single solid heavy wooden block set down firmly on a table, warm low resonant thud, short', 1.0, -14, .02],
  [B, b('snaps') - .1, 'the front snaps', 'one deep sharp crack of thick ice splitting under strain with a low rumble after it, cinematic, short', 1.6, -13, .05],
  [B, b('west'), 'the regions flip back, westward', ticks(wave(28, b('Warsaw') + .3 - b('west'), .8), 1500, 40), +(b('Warsaw') + .7 - b('west')).toFixed(2), -21, 0],
  [B, b('Moscow', 3) - .05, 'Moscow never falls', 'a soft warm resonant harmonic swell like distant warm brass bowls, gentle, cinematic, delicate', 2.4, -18, null],
  [C, c('carry') - .1, 'the truck range slider moves', 'a chunky metal fader sliding on a mixing console, one firm notched click', .8, -14, .02],
  [C, c('take') - .3, 'the breaking point slider moves', 'a chunky metal fader sliding on a mixing console, one firm notched click, lower', .8, -14, .02],
  [C, c('breaks') - .05, 'the Soviet Union breaks', 'a deep low muffled boom like a distant collapse, short, dark, cinematic, subtle', 1.6, -14, .05],
  [C, c('roll', 1) - .05, 'all the sliders move', 'many small metal sliders ratcheting quickly along grooves together, mechanical clicking', 1.7, -15, .05],
  [C, c('run'), 'the map falls away into one card', 'a long smooth airy whoosh pulling back and away, deep, cinematic, no impact', 2.2, -14, .7],
  [C, c('three'), 'one card becomes three thousand', 'a deck of stiff cards riffled very fast, a long flutter that multiplies and spreads', 1.5, -15, .05],
  [C, c('collapses') - .2, 'the Soviet Union collapses', CLACK, .5, -14, .01],
  [C, c('Japan'), 'Japan invades', CLACK + ', slightly higher', .5, -14, .01],
  [C, c('Germany'), 'Germany falls too soon', CLACK + ', higher', .5, -14, .01],
  [C, c('out'), '1,321 cards fall', 'hundreds of wooden tiles tumbling off a table in a long cascading clatter, like dominoes falling, then settling', 2.8, -10, .1],
  [C, c('holds') - .4, 'the kept cards close ranks', 'a large stack of cards pushed together and squared on a table, soft sliding then a gentle tap', 1.6, -16, null],
  [C, c('Moscow') - .05, 'amber Moscow beacons ignite', 'a soft warm resonant harmonic shimmer swelling gently like distant warm brass bowls, subtle cinematic, delicate', 2.2, -19, null],
  [C, c('Now') - .05, 'one card lifts', 'a single heavy tile lifted slowly off a table with a soft low warm hum fading in', 2.0, -15, .1],
  [C, c('out', 1) - .05, 'Moscow lights go out', 'a soft deep heavy mechanical power switch clicking off followed by a quiet dark low resonant hum fading away, subtle cinematic', 1.9, -12, .05],
];
const read = f => { const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); };
const write = (f, x) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', f], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength) });
/** the first 10 ms within 16 dB of the loudest */
const onset = x => { const w = 480, e = []; for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += x[i + j] ** 2; e.push(s / w); } const top = Math.max(...e); return Math.max(0, e.findIndex(v => v > top * .025)) * .01; };
const [cmd, ...args] = process.argv.slice(2), board = async () => { const d = await (await fetch(`${API}/api/storyboards/${BOARD}`)).json(); return d.doc ?? d; };
if (cmd === 'cues') {
  const doc = await board(); for (const s of doc.scenes) s.sfx = CUES.filter(c => c[0] === s.id).map(c => [+(c[1] - (c[6] ?? 0)).toFixed(3), c[2]]);
  const r = await fetch(`${API}/api/storyboards/${BOARD}`, { method: 'PUT', headers: H, body: JSON.stringify(doc) }); console.log(r.status, (await r.text()).slice(0, 120)); console.log(doc.scenes.map(s => s.sfx.map(c => c[0]).join(' ')).join(' | '));
} else if (cmd === 'effects') {
  const n = {}; for (const [k, [scene, , text, how, keep, peak, hit]] of CUES.entries()) {
    const cue = n[scene] = (n[scene] ?? -1) + 1; if (args.length && !args.includes(String(k))) continue; const raw = path.join(RAW, `${scene}-${cue}.wav`); let x;
    if (typeof how === 'function') x = how(keep); else { if (!existsSync(raw) || args.length) { await call('/api/sound/effect', { board: BOARD, scene, cue, prompt: how, provider: 'local' }); writeFileSync(raw, readFileSync(path.join(SND, 'effects', `${scene}-${cue}.wav`))); } x = read(raw); const on = hit === null ? 0 : onset(x) - hit, pad = Math.max(0, -on), from = Math.max(0, on), y = new Float32Array(Math.ceil(keep * SR)); for (let i = 0; i < y.length; i++) y[i] = x[Math.floor((from - pad) * SR) + i] ?? 0; x = y; }
    let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); const g = 10 ** (peak / 20) / (top || 1), fo = Math.min(keep * .45, .7) * SR; for (let i = 0; i < x.length; i++) x[i] *= g * Math.min(1, i / 96) * Math.min(1, (x.length - i) / fo);
    const f = path.join(RAW, `${scene}-${cue}.out.wav`); write(f, x); const q = new URLSearchParams({ board: BOARD, kind: 'effect', scene, cue: String(cue), name: text, prompt: typeof how === 'string' ? how : 'ticks, counted in code' });
    const r = await fetch(`${API}/api/sound/upload?${q}`, { method: 'POST', headers: { origin: API, 'content-type': 'audio/wav' }, body: readFileSync(f) }); console.log(k, scene, cue, text, r.ok ? 'ok' : await r.text(), 'onset was', typeof how === 'string' ? onset(read(raw)).toFixed(2) : '-');
  }
} else if (cmd === 'music') {
  const d = await board(), j = await call('/api/sound/music', { board: BOARD, provider: 'local', seconds: Math.ceil(d.duration) + 6, section: true, prompt: args[0] ?? 'Restrained dark documentary underscore: a low steady mechanical synth pulse at 84 BPM like a machine ticking over, long sustained cellos and double basses, sparse deep felt piano notes, quiet tension, D minor, cinematic, no drums, no melody on top, no vocals, sits far under a narrator' });
  const t = j.library.at(-1); writeFileSync(path.join(RAW, 'music.json'), JSON.stringify(t)); console.log(t.file);
} else if (cmd === 'place') {
  const d = await board(), end = d.duration, asset = JSON.parse(readFileSync(path.join(RAW, 'music.json'), 'utf8')).file, out = a('pull') - .05, again = a('its') - .1;
  await call('/api/sound/settings', { board: BOARD, musicVolume: 1, effectsVolume: 1 });
  const old = (d.edit?.music ?? []).map(c => ({ op: 'musicRemove', id: c.id })), gain = Number(args[0] ?? -18);
  console.log(await call(`/api/edit/ops/${BOARD}`, { ops: [...old, { op: 'music', cue: { id: 'bed-a', asset, start: 0, end: out, gain, fadeIn: .4, fadeOut: .22, duck: true } }, { op: 'music', cue: { id: 'bed-b', asset, start: again, end, srcIn: again, gain, fadeIn: .9, fadeOut: 1.2, duck: true } }] }).then(r => JSON.stringify(r).slice(0, 200)));
}
if (cmd === 'mix') {
  const { currentProgram } = await import('../../../../tools/cut-program.ts'), { mixProgram } = await import('../../../../tools/mixdown.ts'), { program } = await currentProgram(BOARD), dirs = { voice: path.join(ROOT, 'renders/voice', BOARD), sound: SND };
  for (const [name, on] of [['mix', {}], ['voice', { music: false, effects: false }], ['music', { voice: false, effects: false }], ['effects', { voice: false, music: false }]]) { const m = await mixProgram(program, dirs, { on }), x = new Float32Array(m.left.length); for (let i = 0; i < x.length; i++) x[i] = (m.left[i] + m.right[i]) / 2; write(path.join(RAW, `${name}.wav`), x); }
  console.log(RAW);
}
