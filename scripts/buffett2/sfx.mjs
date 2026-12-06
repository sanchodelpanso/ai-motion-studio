// The recut's sound effects (docs/buffett2/plan.md, "Sound"), from the takes scripts/buffett2/sound-gen.mjs made: each
// cut from its take where the sound is clean, put on a cue of its scene where the picture does the thing (a riser into
// "never", a sub drop as the $178B tank lands, a bass thump and a paper tear on the cut to 1 December 2026, a paper snap
// as bills land, storm wind under the hurricanes, the tank's bottom bursting, a stamp per DECLINED and on REFUSED, looms
// clattering, the trading floor's roar and tickers cut dead on Omaha, room tone under him),
// and levelled by its loudest moment. The cue's time is where the sound's hit lands, from the board's word times, so
// after a re-voice run this again. His clips' cues ("His voice: …") are left as they are.
//   node --import tsx scripts/buffett2/sfx.mjs           prints the effects
//   node --import tsx scripts/buffett2/sfx.mjs --write   cuts them, puts the cues on the scenes and the sounds in the board
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { updateStoryboard } from '../../tools/storyboard-store.ts';
import { board, measure, ops, API, BOARD, GEN } from './sound-kit.mjs';
import { ending } from './ending.mjs';

const MARK = 'SFX: ', BUS = -2.5, CUT = path.join(GEN, 'cut');
const B = await board(), T = (s, w, n = 0) => B.kit(s).T(w, n), P = (s, p) => B.pause(s, p) - B.scene(s).start;
const clipStart = (s) => B.clips[s][0] - B.scene(s).start, clipEnd = (s) => B.clips[s][1] - B.scene(s).start;

// [scene, label, when the hit lands (scene time), take, where the hit is in the take, cut from, length, loudest moment
// (LUFS, momentary) before the bus, fade in, fade out]
const FX = [];
const fx = (scene, label, at, take, hit, from, len, target, fin = .005, fout = .05) => {
  // a sound that would start before its scene starts later in its take
  let t0 = at - (hit - from); if (t0 < 0) { from -= t0; len += t0; t0 = 0; }
  FX.push({ scene, label, at: +t0.toFixed(3), take, from: +from.toFixed(3), len: +len.toFixed(3), target, fin, fout });
};
// each take holds a few snaps; these are the cleanest, by where they peak
const snaps = [['snap-171', .31], ['snap-172', 2.35], ['snap-173', 2.92]];
let si = 0; const snap = (scene, at) => { const [take, h] = snaps[si++ % 3]; fx(scene, 'paper snap', at, take, h, h - .05, .45, -21, .005, .15); };

// the cold open: a riser stopping dead on "never"; the ticker wall rushing in, dead on black; the sub drop with the tank
fx('myth', 'riser into "never"', T('myth', 'never'), 'riser-132', 3.12, .3, 2.84, -17, .3, .02);
fx('myth', 'tickers rushing in', T('myth', 'just'), 'ticker-111', .16, .16, T('myth', 'he') - T('myth', 'just'), -25, .05, .03);
fx('prediction', 'sub drop: the $178B tank', T('prediction', 'legal') + .1, 'drop-142', .02, 0, 3.4, -14, .005, 1.4);
// the cut to 1 December 2026: a bass thump and a paper tear
// (the thump takes echo every 0.25 s: cut to the first hit)
fx('the-day-after', 'bass thump', 0, 'thump-152', .11, .09, .34, -13, .005, .12);
fx('the-day-after', 'paper tear', .04, 'tear-162', .32, .28, 1.2, -18, .01, .25);
// Act 1: bills landing
const nf = T('national-indemnity', 'hand') - .1;
[.35, .95, 1.55].forEach(d => snap('national-indemnity', nf + d));
snap('float', T('float', 'float')); snap('float', T('float', 'premiums'));
snap('paid-to-hold', T('paid-to-hold', 'collect')); snap('paid-to-hold', T('paid-to-hold', 'borrowing') - .1);
// Act 2: storm wind under the hurricanes (into "most lose"); the tank's bottom bursting; the stamps; the sub drop on $178B
const g0 = T('loaded-gun', 'printer') + 3.35, windLen   // (with the hurricane's cut: takes/08-loaded-gun.mjs g0)
   = B.scene('most-lose').end - (B.scene('loaded-gun').start + g0);
fx('loaded-gun', 'storm wind', g0, 'wind-91', 0, 0, Math.min(windLen, 29.5), -29, 1.5, 2.5);
fx('loaded-gun', 'the bottom bursts', T('loaded-gun', 'bottom') - .1, 'burst-182', .3, .2, 3, -16, .01, .9);
const stamp = (scene, at, label) => fx(scene, label, at, 'stamp-211', 2.61, 2.55, .8, -18, .005, .3);
stamp('tank-after-tank', T('tank-after-tank', 'walked') + .12, 'stamp: DECLINED');
stamp('tank-after-tank', T('tank-after-tank', 'away') + .27, 'stamp: DECLINED');
stamp('tank-after-tank', T('tank-after-tank', 'losing') + .12, 'stamp: DECLINED');
fx('tank-after-tank', 'sub drop: $178 billion', T('tank-after-tank', 'hundred') - .05, 'drop-141', .02, 0, 3, -14, .005, 1.2);
// Act 3: REFUSED; CLOSED 1985; the pipe lighting up (the looms are the film's own sound, below)
stamp('spite', T('spite', 'pure') + .3, 'stamp: REFUSED');   // (REFUSED lands on "pure" now, still close on the letter)
// (no CLOSED 1985 stamp now, so no steel door)
fx('the-circuit', 'thump: the pipe lights up', T('the-circuit', 'aim') - .05, 'thump-151', .12, .09, .34, -16, .005, .12);
// Act 4: the trading floor and its tickers, cut dead on Omaha; room tone under him; Wall Street again in "slow"
// the floor's roar leads its picture by a few words
const ff0 = T('in-public', 'year') - .2, oc = clipStart('in-public') - .3, pre = ff0 - .45;
fx('in-public', 'trading floor', pre, 'floor-101', 0, 0, oc - pre, -19, .6, .02);
fx('in-public', 'tickers', ff0, 'ticker-111', .16, .16, Math.min(oc - ff0, 5.5), -23, .1, .02);
fx('in-public', 'room tone', oc, 'room-121', 0, 0, Math.min(15.4, clipEnd('in-public') + .4 - oc), -43, .02, .4);
// (no ticker wall in slow now: it was up 1.2 s)
// Act 5: the fall of 5 May 2025
fx('the-panic', 'sub drop: −5.1%', T('the-panic', 'dropped'), 'drop-142', .02, 0, 2.6, -17, .005, 1);
// the end: the like, subscribe and bell buttons each click as they flip on, a soft paper snap (ending.mjs)
{ const AS = B.scene('autopilot'), E = ending(T('autopilot', 'wednesday'), AS.end - AS.start);
  ['like', 'subscribe', 'the bell'].forEach((n, i) => { const [take, h] = snaps[i]; fx('autopilot', `click: ${n}`, E.taps[i] + E.flip, take, h, h - .03, .3, -27, .005, .12); }); }

// The footage's sound: every B-roll shot at the scene times its take plays it (the reel's `shot` and `st` keys). Three
// films carry natural sound and play their own track (scripts/buffett2/broll.py sound cuts it as the picture is cut):
// the freight train, the Coast Guard boat, the looms. The crash test, the 1948 mill, the bottling line, the newsreel
// storm and the Big Board's floor carry a narrator (the newsreel music too) that would talk over ours; the traffic,
// Francine and the chocolate line are silent. Those get the sound of what the picture shows: the mill the Queen Street
// looms, the rest made by sound-gen.mjs. His own clips under the narration stay quiet (his voice would talk over it).
// Levels: in the export's mix (effects are not ducked) a bed sits 8–10 dB under the voice over its stretch, a hit ~5.
const FOOT = path.join(path.dirname(GEN), 'footage'), TAKES = path.join(import.meta.dirname, 'takes');
const reelSrc = readFileSync(path.join(import.meta.dirname, 'parts', 'reel.js'), 'utf8');
const REEL = [null, ...[...reelSrc.slice(reelSrc.indexOf('const REEL = ['), reelSrc.indexOf('\n];')).matchAll(/^\s*\['([^']+)'/gm)].map(m => m[1])];
/** the reel's shots in a scene's take: { id, t0, t1 (scene seconds), st0 (seconds into the shot), rate } */
async function reelShots(file) {
  const { graph } = (await import(path.join(TAKES, file))).build('collage');
  const clip = (c) => graph.clips.find(x => x.target === 'reel' && x.channel === c), st = clip('st'), shot = clip('shot'), on = clip('k');
  if (!st) return [];
  const at = (keys, t) => keys.reduce((v, q) => q[0] <= t + 1e-9 ? q[1] : v, keys[0][1]), L = st.length, out = [];
  st.keys.forEach((q, j) => {
    if (q[2] !== 'linear') return;
    const p = st.keys[j - 1], mid = (p[0] + q[0]) / 2;
    if (at(on.keys, mid) < .5) return;
    out.push({ id: REEL[Math.round(at(shot.keys, mid))], t0: p[0] * L, t1: q[0] * L, st0: p[1], rate: (q[1] - p[1]) / ((q[0] - p[0]) * L) });
  });
  return out;
}
const film = (scene, label, s, target, src = s.id, from = s.st0, fin = .03, fout = .1) =>
  FX.push({ scene, label, at: +s.t0.toFixed(3), take: src, src: path.join(FOOT, `${src}.wav`), from: +from.toFixed(3), len: +(s.t1 - s.t0).toFixed(3), target, fin, fout });
// the shots that touch, of one film, as one run (a made sound runs through the film's own cuts)
const runs = (list) => list.reduce((r, s) => { const last = r.at(-1); if (last && last.id === s.id && Math.abs(last.t1 - s.t0) < .01) last.t1 = s.t1; else r.push({ ...s }); return r; }, []);
// the-circuit's footage cards (no full-screen reel there now): the bottling line and the train, under the voice while the
// camera is on each card
{ const c0 = T('the-circuit', 'coca-cola') - .15, b0 = T('the-circuit', 'bnsf') - .15;
  fx('the-circuit', 'the bottling line (its card)', c0, 'bottles-241', .2, .2, b0 - c0 + .4, -25, .1, .5);
  film('the-circuit', 'the freight train (its card)', { id: 'br-bnsf', t0: b0, t1: b0 + 2.4, st0: 1.5 }, -24, 'br-bnsf', 1.5, .1, .8); }
const IMPACT = 1.95; // seconds into br-crash where the car meets the barrier (takes 04, 05)
for (const file of readdirSync(TAKES).filter(f => /^\d+-.+\.mjs$/.test(f)).sort()) {
  const scene = file.replace(/^\d+-/, '').replace('.mjs', ''), shots = await reelShots(file);
  for (const s of shots) {
    if (s.id === 'br-bnsf') film(scene, 'the freight train (its own sound)', s, -19);
    if (s.id === 'br-harvey') film(scene, 'the rescue boat (its own sound)', s, -21);
    if (s.id === 'br-looms') film(scene, 'the looms (their own sound)', s, -21);
    // forward through the impact: the crash lands on it (run backwards after, its tail carries)
    if (s.id === 'br-crash' && s.rate > 0 && s.st0 <= IMPACT && s.st0 + (s.t1 - s.t0) * s.rate >= IMPACT - .02)
      fx(scene, 'the crash', s.t0 + (IMPACT - s.st0) / s.rate, 'crash-231', .63, 0, 3, -14, .005, .8);
  }
  for (const r of runs(shots)) {
    const len = r.t1 - r.t0;
    if (r.id === 'br-mill48') film(scene, 'looms under the 1948 mill', r, -20, 'br-looms', .5, .03, .3);
    if (r.id === 'br-traffic') fx(scene, 'traffic', r.t0, 'traffic-222', .3, .3, len + .25, -19, .15, .3);
    if (r.id === 'br-storm') fx(scene, 'the newsreel storm', r.t0, 'wind-91', 12, 12, len + .2, -18, .05, .4);
    if (r.id === 'br-choc') fx(scene, 'the wrapping line', r.t0, 'wrapper-251', .2, .2, len + .1, -19, .05, .25);
    if (r.id === 'br-coke') fx(scene, 'the bottling line', r.t0, 'bottles-241', .2, .2, len, -21, .03, .1);
    // in-public and slow lead the floor's roar ahead of its picture, by hand (above)
    if (r.id === 'br-floor' && !FX.some(f => f.scene === scene && f.take === 'floor-101')) fx(scene, 'the trading floor', r.t0, 'floor-101', 1, 1, len + .1, -21, .05, .15);
  }
}

mkdirSync(CUT, { recursive: true });
const write = process.argv.includes('--write');
// the cues, scene by scene: his clip cues first as they are, then these in order of time
const byScene = new Map();
for (const f of FX) byScene.set(f.scene, [...(byScene.get(f.scene) ?? []), f].sort((a, b) => a.at - b.at));
const placed = [];
for (const [scene, list] of byScene) {
  const keep = (B.scene(scene).sfx ?? []).filter(c => !c[1].startsWith(MARK));
  list.forEach((f, j) => { f.cue = keep.length + j; f.id = `${scene}-${f.cue}`; });
  placed.push(...list);
}
for (const f of placed) {
  f.file = path.join(CUT, `${f.id}.wav`);
  const af = `afade=t=in:d=${f.fin},afade=t=out:st=${Math.max(0, f.len - f.fout).toFixed(3)}:d=${f.fout}`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(f.from), '-t', String(f.len), '-i', f.src ?? path.join(GEN, `${f.take}.wav`), '-af', af, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', f.file]);
  const m = measure(f.file);
  // to the loudest moment's target, its peak kept at −1 dBFS after the effects bus
  f.gain = +Math.min(f.target - m.mMax, -1 - m.peak - BUS, 15).toFixed(1);
  console.log(f.id.padEnd(22), String(f.at).padStart(7), `${f.label.padEnd(26)} ${f.take} ${f.from}+${f.len}  Mmax ${m.mMax} → gain ${f.gain}`);
}
if (!write) process.exit(0);

await updateStoryboard(BOARD, doc => ({
  ...doc,
  scenes: doc.scenes.map(s => {
    const list = byScene.get(s.id), kept = (s.sfx ?? []).filter(c => !c[1].startsWith(MARK));
    if (!list && kept.length === (s.sfx ?? []).length) return s;
    return { ...s, sfx: [...kept, ...(list ?? []).map(f => [f.at, `${MARK}${f.label}`])] };
  }),
}));
// the sounds of cues this run no longer has go
const status = await (await fetch(`${API}/api/sound/status?board=${BOARD}`, { headers: { origin: API } })).json();
for (const e of status.manifest.effects) if (e.text?.startsWith(MARK) && !placed.some(f => f.id === e.id)) {
  await fetch(`${API}/api/sound/remove`, { method: 'POST', headers: { origin: API, 'content-type': 'application/json' }, body: JSON.stringify({ board: BOARD, kind: 'effect', id: e.id }) });
}
for (const f of placed) {
  const q = new URLSearchParams({ board: BOARD, kind: 'effect', scene: f.scene, cue: String(f.cue), name: `${f.id}.wav`, prompt: `${MARK}${f.label} (${f.take})` });
  const r = await fetch(`${API}/api/sound/upload?${q}`, { method: 'POST', headers: { origin: API, 'content-type': 'audio/wav' }, body: readFileSync(f.file) });
  if (!r.ok) throw new Error(`${f.id}: ${r.status} ${await r.text()}`);
}
await ops(placed.map(f => ({ op: 'effect', id: f.id, set: { gain: f.gain, offset: 0 } })));
console.log(`${placed.length} effects on ${byScene.size} scenes`);
