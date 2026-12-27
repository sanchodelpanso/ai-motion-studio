// Sound effects for scenes 3–17 of how-zip-works, from a small kit: each kit sound is generated once (Stable Audio Small
// SFX, local), trimmed and levelled, then the same file is placed on every cue that uses it, so a tile tap is the same
// tap all through the video. Four cues reuse sounds of the opening (flood, boom, suck-back, shut).
// usage: node scripts/zip/sfx.mjs [--cues scene…] [--kit [name…]] [--place [scene…]] [--resync]
// --cues writes cue times from CUES (and OPENING) for the scenes named only (the app moves cues when lines are re-voiced: never
// overwrite those wholesale); --place puts kit sounds on the board's cues, by index, at the board's times; --resync
// re-places every other effect (the opening's) on its own cue, so its time follows the cue.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
const API = 'http://127.0.0.1:5845', B = 'how-zip-works', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const FX = path.join(ROOT, 'renders/sound', B, 'effects'), KIT = path.join(ROOT, 'renders/sound', B, 'kit');
const call = async (m, p, body, raw) => { const r = await fetch(API + p, { method: m, headers: { 'content-type': raw ? 'audio/wav' : 'application/json', origin: API }, ...(body && { body: raw ? body : JSON.stringify(body) }), signal: AbortSignal.timeout(600000) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t); };
// name: [prompt, longest seconds, peak dB] · '@file' = a sound of the opening, used as it is
const SOUNDS = {
  tap: ['One small paper card tapped down on a wooden table, a single soft dry tap', .5, -9],
  taps: ['A quick even run of small paper tiles laid down on a table one after another, soft dry taps', 2.4, -10],
  slide: ['A sheet of stiff paper sliding across a table, one short soft swish', 1.0, -11],
  tape: ['A strip of masking tape pressed down onto paper and rubbed once, close and dry', 1.2, -10],
  pencil: ['A pencil writing a few quick strokes on paper, close and dry', 1.2, -11],
  marker: ['A felt highlighter pen drawn once across paper, a soft squeaky stroke', 1.2, -11],
  snip: ['Scissors cutting through paper, one clean crisp snip', .6, -9],
  lightsOn: ['A light switch clicked on and a soft fluorescent lamp flickering on', 1.5, -11],
  lightsOff: ['A heavy light switch clicked off, then a low soft power-down hum fading out', 2.0, -11],
  roll: ['A roll of paper tape unrolling fast across a table, a soft papery whirr', 1.8, -11],
  ticks: ['A fast run of tiny soft mechanical counter ticks, light and even', 1.8, -15],
  blip: ['One soft warm short confirmation blip, a gentle rounded tone', .5, -12],
  whoosh: ['One soft short airy whoosh', 1.0, -12],
  machine: ['A small paper-feed machine whirring and feeding paper, soft steady mechanical hum', 3.5, -15],
  wrong: ['One soft low dull buzz, a gentle short error tone', .7, -12],
  burst: ['A small glass tube cracking and bursting with a soft pop and a short tinkle', 1.5, -8],
  pop: ['One small soft round pop, like a bubble', .35, -10],
  pings: ['A quick run of many tiny soft glassy pings cascading, light and airy', 2.2, -15],
  pinch: ['Small metal tweezers closing with one tiny click', .4, -11],
  clicks: ['Three soft wooden clicks, evenly spaced', 1.5, -11],
  drop: ['Two cardboard boxes set down on a table one after the other, two soft low thuds', 1.5, -9],
  fill: ['A glass tube filling up with liquid, the pitch rising as it fills', 2.2, -13],
  stamp: ['A rubber stamp pressed down hard on paper, one firm thud', .8, -8],
  crumple: ['A small piece of paper crumpled quickly and tossed away', 1.2, -12],
  flip: ['A stiff paper card flipped over on a table, one quick flap', .5, -10],
  flood: '@the-file-1.wav', boom: '@the-file-2.wav', suck: '@the-promise-0.wav', shut: '@the-promise-6.wav',
};
// scene: [[seconds, what happens, kit sound], …] · timed to the @mat takes (2026-12-09); the @zip timings are kept below
const CUES = {
  'one-line': [[0.3, 'eighteen tiles are laid', 'taps'], [1.5, 'the brace counts 18 bytes', 'slide'], [1.6, 'the space slip lands', 'tap'], [2.9, 'the first to_be lifts, orange', 'flip'], [3.9, 'the second to_be lifts, orange', 'flip']],
  'the-note': [[0.1, 'the count moves onto its card', 'slide'], [1.7, 'the second to_be flies off', 'whoosh'], [3.1, 'the note lands in its place', 'tap'], [3.8, 'the callout slip rises', 'slide'], [4.7, 'the ribbon runs back thirteen', 'pings'], [5.9, 'five, under the first to_be', 'tap'], [8.8, '= 2 bytes', 'tap'], [11.3, 'the count runs down to 15', 'ticks'], [11.75, '−3 BYTES stamped', 'stamp']],
  'reading-it-back': [[0.8, 'the reader walks the row', 'taps'], [1.7, 'the reader hits the note', 'blip'], [2.3, 'the reader jumps back', 'whoosh'], [3.4, 'five letters are copied', 'taps'], [5.2, 'a tick over every letter', 'ticks'], [8.5, 'LOSSLESS stamped', 'stamp']],
  'hamlet': [[0.3, 'the line rises away', 'slide'], [2.4, 'the line leaves', 'whoosh'], [2.9, 'the tape unrolls', 'roll'], [4.3, 'the HAMLET card, 190 KB', 'tap'], [8.8, 'repeats arc back', 'pings'], [11.0, 'the', 'blip'], [11.7, 'my lord', 'blip'], [12.9, 'a run of spaces', 'blip'], [17.6, 'the roll shrinks to 100 KB', 'ticks']],
  'letter-counts': [[1.0, 'e and z land', 'tap'], [3.4, 'e’s eight bits', 'taps'], [5.7, 'z’s eight bits', 'taps'], [8.2, 'a pile of e', 'taps'], [9.4, 'e ≈ 180 × z', 'slide'], [12.2, 'SAME PRICE? stamped', 'stamp']],
  'short-codes': [[0.15, 'the tree branches out', 'slide'], [0.8, 'the letters drop onto the leaves', 'taps'], [3.2, 'the short path to e lights', 'marker'], [3.5, '3 bits', 'tap'], [5.0, 'the long path to z lights', 'marker'], [5.3, '10 bits', 'tap'], [9.4, 'average per letter', 'slide'], [9.8, 'the bar runs down to 4.5', 'ticks']],
  'where-it-ends': [[0.3, 'the bits are laid', 'taps'], [4.3, 'x = 01', 'tap'], [5.1, 'y = 010', 'tap'], [5.9, '? stamped', 'stamp'], [7.0, 'it breaks and drops away', 'wrong'], [7.5, 'the key card comes in', 'slide'], [10.9, 'e is framed', 'blip'], [12.0, 'the rows are checked', 'clicks'], [14.9, 'the new strip comes in', 'slide'], [17.9, 't', 'pop'], [18.8, 'o', 'pop'], [19.5, 'space', 'pop'], [20.4, 'b', 'pop'], [21.2, 'e', 'pop'], [21.9, 'the letters slide together', 'slide'], [22.5, 'the tick', 'blip']],
  'deflate': [[0.2, 'two machines drop in', 'drop'], [1.2, 'the machine runs', 'machine'], [1.7, 'arcs flick back at LZ77', 'pings'], [6.3, 'the DEFLATE tag', 'tap'], [9.1, '1993', 'pencil'], [10.9, '190 KB', 'tap'], [12.1, '100 KB', 'tap'], [13.1, '70 KB', 'tap'], [14.2, 'Hamlet 2.7×', 'slide'], [16.1, '100 BILLION× stamped', 'stamp']],
  'zip-the-zip': [[0.5, 'the slip loops back to the start', 'whoosh'], [4.6, 'through the machines again', 'machine'], [7.2, '70.1 KB: bigger', 'wrong'], [11.4, '0 repeats', 'tap'], [12.6, 'four bars, all equal', 'slide'], [15.0, 'the machines leave', 'whoosh'], [15.9, 'Hamlet before and zipped', 'slide'], [18.2, 'a column framed', 'blip']],
  'counting': [[0.6, 'the pictures slide away', 'slide'], [3.2, 'eight cards dealt in a row', 'taps'], [6.2, 'the 8', 'tap'], [8.0, 'seven shorter places', 'slide'], [9.1, '4', 'tap'], [10.5, '2', 'tap'], [11.8, '1, empty', 'tap'], [13.0, 'the 7', 'tap'], [17.2, 'an arrow from each card into its place', 'ticks'], [18.1, '111 bends into the empty place', 'whoosh'], [18.9, 'two files in one place', 'wrong'], [20.9, '? stamped twice', 'stamp'], [22.3, 'the cross', 'marker'], [24.2, 'the row clears', 'whoosh'], [25.0, 'a zero', 'tap'], [26.6, 'another zero', 'tap'], [27.1, 'a row of zeros runs out', 'taps'], [28.3, 'ZIP BOMB stamped', 'stamp'], [28.35, 'the bomb', 'boom']],
  'zeros': [[0.3, 'the roll comes in', 'roll'], [3.5, 'the ruler: 4.3 GB of zeros', 'slide'], [8.1, 'one zero, written', 'flip'], [9.5, 'the note lands', 'tap'], [10.5, 'back one', 'whoosh'], [11.8, 'copy 258', 'slide'], [14.2, 'MAX stamped', 'stamp'], [16.3, 'the same note, again and again', 'taps'], [16.6, 'sixteen million', 'ticks'], [20.4, 'every note becomes 10', 'flip'], [21.0, 'the grid fills', 'taps'], [25.2, 'the tape leaves', 'whoosh'], [25.4, '4.3 GB → 4.2 MB', 'tap']],
  'layers': [[0.2, 'the grid gathers onto a card', 'slide'], [4.3, 'one code framed', 'blip'], [5.7, 'the same code, again', 'pings'], [9.0, 'the machine drops in', 'drop'], [10.0, 'the card is fed in', 'machine'], [12.3, '4 KB', 'tap'], [13.5, 'it all lifts away', 'whoosh'], [14.5, 'sixteen copies', 'taps'], [15.9, 'layer one', 'tap'], [17.6, 'layer two', 'tap'], [18.8, 'layer three', 'tap'], [19.4, 'layer four', 'tap'], [20.0, 'layer five', 'tap'], [24.3, '×16 between them', 'ticks'], [27.0, 'outside: 42 KB', 'tap'], [31.9, '× 4.3 GB each', 'slide'], [34.1, 'inside: 4.5 PB', 'boom'], [35.6, '42 KB', 'tap']],
  'the-scanner': [[0.1, 'the envelope lands', 'tap'], [3.2, 'it lifts away', 'whoosh'], [3.6, 'two scanners rise', 'slide'], [8.3, 'layer one opens', 'tap'], [8.85, 'layer two opens', 'tap'], [9.4, 'layer three opens', 'tap'], [10.2, 'memory fills', 'fill'], [12.4, 'the bar bursts', 'burst'], [12.5, 'OUT OF MEMORY stamped', 'stamp'], [16.4, 'one layer counted', 'tap'], [16.8, 'two layers counted', 'tap'], [17.1, 'three layers counted', 'tap'], [17.9, 'BLOCKED stamped', 'stamp']],
  'prediction': [[0.2, 'two cards land', 'taps'], [2.4, 'trick one framed', 'blip'], [3.7, 'trick two framed', 'blip'], [6.9, 'the cards leave', 'whoosh'], [7.3, 'the book lands', 'tap'], [9.7, 'the arrow: 1 GB → 110 MB', 'whoosh'], [10.5, 'the booklet lands', 'tap'], [12.2, 'HUTTER PRIZE stamped', 'stamp'], [13.4, 'they slide away', 'slide'], [14.1, 'a tape of zeros runs in', 'roll'], [16.6, 'the zeros pack into the envelope', 'suck'], [18.0, 'the envelope shuts', 'shut'], [18.8, '4.5 PB', 'boom'], [20.4, '42 KB', 'tap']],
};
// the opening's own effects, re-timed to the @mat pictures (cue count unchanged; --resync moves the sounds)
const OPENING = { 'the-file': [[2.3, 'tape peels off the envelope'], [3.0, 'the flood pours out, rising'], [5.5, 'the counter lands on 4.5 PB'], [7.5, 'the phones fill']] };
// the @zip staging's timings
const CUES_ZIP = {
  'one-line': [[0.15, 'the lights come on', 'lightsOn'], [0.5, 'eighteen tiles are laid', 'taps'], [1.3, 'the ruler slides in', 'slide'], [2.95, 'highlighter over the first to_be', 'marker'], [3.95, 'highlighter over the second to_be', 'marker']],
  'the-note': [[1.9, 'the tweezers pinch', 'pinch'], [2.3, 'the second to_be is carried off', 'slide'], [3.4, 'the slip is laid down', 'tap'], [4.5, 'the note is written', 'pencil'], [4.9, 'the count runs back thirteen', 'pings'], [6.7, 'tape, first strip', 'tape'], [7.6, 'tape, second strip', 'tape'], [11.3, 'the ruler drops three bytes', 'clicks']],
  'reading-it-back': [[0.5, 'letters come out one by one', 'taps'], [1.7, 'the reader hits the note', 'blip'], [2.25, 'the reader jumps back', 'whoosh'], [3.3, 'five letters are copied', 'taps'], [5.6, 'a tick over every letter', 'ticks'], [8.45, 'the lossless tag is taped on', 'tape']],
  'hamlet': [[0.4, 'the second to_be folds into the note', 'slide'], [2.9, 'the lights go off', 'lightsOff'], [3.3, 'the tape unrolls', 'roll'], [5.4, 'repeats found, arcs run back', 'pings'], [6.8, 'the counter types 190 KB', 'ticks'], [9.3, 'hundreds of arcs', 'pings'], [12.0, 'the', 'blip'], [12.9, 'my lord', 'blip'], [14.3, 'a run of spaces', 'blip'], [18.5, 'the plan gets its first tick', 'pencil'], [20.9, 'the counter runs down to 100 KB', 'ticks']],
  'letter-counts': [[0.05, 'the tape winds back', 'roll'], [1.0, 'the lights come on', 'lightsOn'], [1.3, 'letter tiles fall and stack', 'taps'], [3.5, 'the bit strips come in', 'slide'], [7.6, 'the tag for e', 'tap'], [8.7, 'the tag for z', 'tap'], [9.3, 'the line joins them, 180 times', 'whoosh']],
  'short-codes': [[3.7, 'scissors cut e', 'snip'], [4.5, 'scissors cut t', 'snip'], [5.2, 'scissors cut o', 'snip'], [5.75, 'scissors cut a', 'snip'], [7.1, 'the z strip is taped down', 'tape'], [9.7, 'highlighter under 8 → 4.5', 'marker']],
  'where-it-ends': [[0.9, 'the codes slide together', 'slide'], [4.4, 'two slips land', 'tap'], [7.4, 'two readings: it breaks', 'wrong'], [7.7, 'the codebook card comes in', 'slide'], [10.7, 'e rings', 'blip'], [12.0, 'the frame steps down the rows', 'clicks'], [15.0, 'the new strip comes in', 'slide'], [17.6, 't', 'pop'], [18.5, 'o', 'pop'], [19.2, 'space', 'pop'], [20.2, 'b', 'pop'], [21.1, 'e', 'pop'], [21.6, 'the letters slide together', 'slide']],
  'deflate': [[0.5, 'the lights go off', 'lightsOff'], [0.9, 'two stations drop in', 'drop'], [1.6, 'the machine runs', 'machine'], [1.8, 'arcs flick back at station one', 'pings'], [4.7, 'the plan gets its second tick', 'pencil'], [6.3, 'the Deflate tag is hung', 'tap'], [10.9, '190 KB', 'tap'], [12.1, '100 KB', 'tap'], [13.1, '70 KB', 'tap'], [14.2, 'Hamlet: 2.7 times', 'tap'], [16.1, 'the bomb: a hundred billion times', 'boom']],
  'zip-the-zip': [[0.3, 'the card swings out', 'whoosh'], [1.2, 'the copy runs through the machine', 'machine'], [4.0, 'it comes out bigger', 'wrong'], [4.8, 'the machine leaves', 'slide'], [6.1, 'the card opens onto its bits', 'whoosh'], [9.0, 'four bars, the same height', 'slide']],
  'counting': [[2.3, 'the lights come on', 'lightsOn'], [3.2, 'eight cards dealt in a row', 'taps'], [6.2, 'the 8', 'tap'], [7.95, 'seven empty places', 'slide'], [13.0, 'the 7', 'tap'], [17.15, 'an arrow from each card into its place', 'ticks'], [18.05, '111 bends into the empty file', 'whoosh'], [18.85, 'two files in one place', 'wrong'], [22.3, 'the cross is taped on', 'tape'], [24.95, 'a zero', 'tap'], [26.6, 'another zero', 'tap'], [28.27, 'the bomb', 'boom']],
  'zeros': [[0.3, 'zeros ripple out', 'taps'], [1.7, 'the roll runs', 'roll'], [3.9, 'the ruler: 4.3 GB', 'slide'], [7.6, 'the tweezers set one zero down', 'pinch'], [9.4, 'the note lands', 'tap'], [10.6, 'back one is written', 'pencil'], [11.8, 'copy 258 is written', 'pencil'], [16.2, 'the same note, again and again', 'taps'], [16.5, 'sixteen million counted', 'ticks'], [20.3, 'scissors cut the note to two bits', 'snip'], [21.9, 'the stack shrinks', 'whoosh'], [26.5, 'the ruler runs down to 4.2 MB', 'ticks']],
  'layers': [[0.5, 'the lights go off', 'lightsOff'], [2.9, 'the card opens', 'slide'], [9.1, 'two stations drop in', 'drop'], [10.0, 'the machine runs', 'machine'], [10.4, 'arcs at station one', 'pings'], [13.0, '4 KB', 'tap'], [14.7, 'sixteen copies fan out', 'taps'], [17.2, 'layer two', 'whoosh'], [19.0, 'layer three', 'whoosh'], [20.1, 'layer four', 'whoosh'], [21.0, 'layer five', 'whoosh'], [29.8, 'sixteen to the fifth', 'tap'], [33.2, 'the grid folds into the envelope', 'slide'], [34.1, 'the flood', 'flood'], [34.5, '4.5 PB', 'boom'], [35.9, 'the plan gets its last tick', 'pencil']],
  'the-scanner': [[4.3, 'the magnifier comes down', 'whoosh'], [6.4, 'two columns', 'slide'], [8.3, 'layer one opens', 'tap'], [9.4, 'layer two opens', 'tap'], [10.2, 'the memory tube fills', 'fill'], [10.6, 'layer three opens', 'tap'], [12.4, 'the tube bursts', 'burst'], [16.4, 'one layer counted', 'tap'], [16.9, 'two layers counted', 'tap'], [17.4, 'stop', 'stamp']],
  'prediction': [[0.5, 'two chips land', 'taps'], [2.6, 'chip one flips', 'flip'], [4.25, 'chip two flips', 'flip'], [5.05, 'the bars', 'slide'], [6.4, 'the bars shrink', 'whoosh'], [7.76, 'the prize card', 'tap'], [11.2, '1 GB down to 110 MB', 'ticks'], [14.7, 'a tape of zeros runs in', 'roll'], [16.7, 'each zero points to the one before', 'pings'], [18.45, 'the zeros pack into the envelope', 'suck'], [19.3, 'the envelope shuts', 'shut'], [20.35, '42 KB', 'tap']],
};
const args = process.argv.slice(2), has = (f) => args.includes(f);
const ff = (a) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const peak = (f) => { const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${f}" -af volumedetect -f null - 2>&1 | grep max_volume`]).toString(); return parseFloat(/max_volume: (-?[\d.]+)/.exec(r)[1]); };
const first = (name) => { for (const [scene, cues] of Object.entries(CUES)) { const i = cues.findIndex(c => c[2] === name); if (i >= 0) return [scene, i]; } };

const scenesNamed = args.filter(a => CUES[a] || OPENING[a]);
if (has('--cues')) for (const [scene, cues] of Object.entries({ ...CUES, ...OPENING })) {
  if (!scenesNamed.includes(scene)) continue;
  const doc = await call('GET', `/api/storyboards/${B}`);
  const r = await call('POST', `/api/storyboards/${B}/edit`, { revision: doc.review?.revision ?? 0, scene, edit: { sfx: cues.map(([t, text]) => [t, 'SFX: ' + text]) }, note: 'Sound effects for scenes 3–17' }).catch(e => { if (/Nothing changed/.test(e.message)) return null; throw e; });
  if (r) console.log(scene, cues.length, 'cues · rev', r.doc.review?.revision);
}
if (has('--kit')) {
  mkdirSync(KIT, { recursive: true });
  const named = args.filter(a => SOUNDS[a]);
  for (const [name, def] of Object.entries(SOUNDS)) {
    if (named.length && !named.includes(name)) continue; const out = path.join(KIT, name + '.wav');
    if (typeof def === 'string') { ff(['-i', path.join(FX, def.slice(1)), '-c', 'copy', out]); console.log(name, 'from the opening'); continue; }
    const [prompt, max, db] = def, [scene, cue] = first(name);
    await call('POST', '/api/sound/effect', { board: B, scene, cue, prompt, provider: 'local' });
    const raw = path.join(FX, `${scene}-${cue}.wav`), tmp = path.join(KIT, name + '.tmp.wav'), fade = Math.min(.35, max * .4);
    const pre = -3 - peak(raw); ff(['-i', raw, '-af', `volume=${pre.toFixed(1)}dB,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.01,atrim=0:${max},afade=t=out:st=${(max - fade).toFixed(2)}:d=${fade.toFixed(2)}`, tmp]);
    const gain = db - peak(tmp); ff(['-i', tmp, '-af', `volume=${gain.toFixed(1)}dB`, out]); execFileSync('rm', [tmp]);
    console.log(name.padEnd(9), `${scene}-${cue}`, 'gain', gain.toFixed(1), 'dB');
  }
}
if (has('--place')) for (const [scene, cues] of Object.entries(CUES)) {
  if (scenesNamed.length && !scenesNamed.includes(scene)) continue;
  const board = (await call('GET', `/api/storyboards/${B}`)).scenes.find(x => x.id === scene);
  if (board.sfx?.length !== cues.length) throw new Error(`${scene}: the board has ${board.sfx?.length} cues, CUES ${cues.length}`);
  for (let i = 0; i < cues.length; i++) {
    const name = cues[i][2], def = SOUNDS[name], f = path.join(KIT, name + '.wav'); if (!existsSync(f)) throw new Error('no kit sound ' + name);
    const q = new URLSearchParams({ board: B, kind: 'effect', scene, cue: String(i), name: name + '.wav', prompt: typeof def === 'string' ? 'kit: ' + name + ' (from the opening)' : 'kit: ' + name + ' · ' + def[0] });
    await call('POST', '/api/sound/upload?' + q, readFileSync(f), true);
  }
  console.log(scene, cues.length, 'placed');
}
if (has('--resync')) {
  const st = await call('GET', `/api/sound/status?board=${B}`);
  for (const e of st.manifest.effects.filter(e => !CUES[e.scene])) {
    const q = new URLSearchParams({ board: B, kind: 'effect', scene: e.scene, cue: String(e.cue), name: path.basename(e.file), prompt: e.prompt });
    await call('POST', '/api/sound/upload?' + q, readFileSync(path.join(ROOT, 'renders/sound', B, e.file)), true); console.log('resynced', e.id);
  }
}
