// The quiet effects of an HTML-stage video: one level per kind of sound, a tiny synth, the checks and the writing.
// Taken from scripts/ai-music/schematic/make-sound.mjs (its rules 1, 2, 4 and 5 hold here too). A video's own
// make-sound.mjs keys the sounds:  const F = foley({ board, timeline }); F.tap(F.at('scene', 'word', n, offset)); … F.write();
//   key a keystroke · tap a small thing written · click a thing snapping into place · blip something lighting up or
//   answering (high = right, 220–260 Hz = a miss) · thud something heavy, wrong or removed · ripple many small things in
//   a run · pip one grain of a ripple · whoosh the camera moving · shimmer a finished thing glowing
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const FAINT = { step: .5, name: 'FAINT' }, SOFT = { step: .7, name: 'SOFT' }, FULL = { step: 1, name: 'FULL' }, STRONG = { step: 1.4, name: 'STRONG' };

export function foley({ board: BOARD, timeline: TL, gain: FOLEY_GAIN = 4 }) {
const SR = 44100, N = Math.ceil((TL.duration + 1) * SR), buf = new Float32Array(N), r3 = v => Math.round(v * 1000) / 1000;
const bare = w => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
const scene = id => TL.scenes.find(s => s.id === id);
/** When the n-th `w` of a scene is said (n < 0: from the end), plus k seconds. Not said: null and a line in the log. */
const at = (id, w, n = 1, k = 0) => { const hit = scene(id).words.filter(it => bare(it[0]) === bare(w)), it = n < 0 ? hit.at(n) : hit[n - 1]; if (!it) { console.warn(`  (no "${w}" #${n} in ${id}: sound skipped)`); return null; } return it[1] + k; };
const LV = { key: .12, tap: .10, click: .14, blip: .085, thud: .22, ripple: .03, pip: .03, whoosh: .055, shimmer: .03 };
const EV = [];   // every sound placed: { kind, t, k, len }
function lv(kind, t, k, len) {
  if (![FAINT, SOFT, FULL, STRONG].includes(k)) throw new Error(`${kind} at ${t.toFixed(2)} s: its level is ${JSON.stringify(k)}. Levels are FAINT, SOFT, FULL or STRONG (scripts/lib/foley.mjs); the kind's own level is LV.${kind}.`);
  if (!(len > 0)) throw new Error(`${kind} at ${t.toFixed(2)} s: its length is ${JSON.stringify(len)} (a number of seconds comes before the level).`);
  EV.push({ kind, t, k, len }); return LV[kind] * k.step;
}
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
let DEST = buf;   // where the synth writes: the effects track, or a scratch buffer while a level is measured
const add = (t, len, f) => { const i0 = Math.round(t * SR), n = Math.round(len * SR); for (let i = 0; i < n; i++) { const j = i0 + i; if (j >= 0 && j < DEST.length) DEST[j] += f(i / SR, i / n); } };
const _tap = (t, a) => { const f = 1900 + 900 * rnd(); let lp = 0; add(t, .03, x => { lp += .35 * ((rnd() * 2 - 1) - lp); return a * Math.exp(-x * 190) * (.7 * lp * 3 + .5 * Math.sin(2 * Math.PI * f * x)); }); add(t, .05, x => a * .5 * Math.exp(-x * 80) * Math.sin(2 * Math.PI * 140 * x)); };
const _blip = (t, f, a, d) => add(t, d, x => a * Math.min(1, x / .004) * Math.exp(-x * 34) * (Math.sin(2 * Math.PI * f * x) + .25 * Math.sin(4 * Math.PI * f * x)));
const _click = (t, a) => { add(t, .04, x => a * Math.exp(-x * 120) * (Math.sin(2 * Math.PI * 1400 * x) + .5 * Math.sin(2 * Math.PI * 2800 * x))); add(t, .07, x => a * .8 * Math.exp(-x * 60) * Math.sin(2 * Math.PI * 110 * x)); };
const _thud = (t, a) => { let lp = 0; add(t, .26, x => { lp += .06 * ((rnd() * 2 - 1) - lp); return a * Math.exp(-x * 17) * (Math.sin(2 * Math.PI * (72 - 60 * x) * x) + 2.2 * lp * Math.exp(-x * 40)); }); };
const _shimmer = (t, d, a) => { const fs = [5200, 6500, 7800, 9100]; add(t, d, (x, u) => a * Math.sin(Math.PI * u) ** 1.5 * (.6 + .4 * Math.sin(2 * Math.PI * 9 * x)) * fs.reduce((s, f, k) => s + Math.sin(2 * Math.PI * f * x + k) / (k + 1), 0)); };
const _whoosh = (t, d, a) => { let lp = 0, lp2 = 0; add(t, d, (x, u) => { const c = .02 + .1 * Math.sin(Math.PI * u) ** 2; lp += c * ((rnd() * 2 - 1) - lp); lp2 += c * (lp - lp2); return a * 5 * Math.sin(Math.PI * u) ** 2 * lp2; }); };
// The sounds a cue may use. t = when (null: the word is not said, nothing plays); the last argument is the level step.
const key = (t, k = FULL) => { if (t != null) _tap(t, lv('key', t, k, .05)); };
const tap = (t, k = FULL) => { if (t != null) _tap(t, lv('tap', t, k, .05)); };
const click = (t, k = FULL) => { if (t != null) _click(t, lv('click', t, k, .07)); };
const thud = (t, k = FULL) => { if (t != null) _thud(t, lv('thud', t, k, .26)); };
const blip = (t, f = 880, k = FULL, d = .09) => { if (t != null) _blip(t, f, lv('blip', t, k, d), d); };
const pip = (t, f = 1000, k = FULL) => { if (t != null) _blip(t, f, lv('pip', t, k, .06), .06); };
const ripple = (t, n, span, f0 = 700, f1 = 1300, k = FULL) => { if (t == null) return; const a = lv('ripple', t, k, span); for (let i = 0; i < n; i++) _blip(t + span * (i / n) + .012 * rnd(), f0 + (f1 - f0) * (i / n) + 60 * rnd(), a, .06); };
const whoosh = (t, d = 1.0, k = FULL) => { if (t != null) _whoosh(t, d, lv('whoosh', t, k, d)); };
const shimmer = (t, d = 1.6, k = FULL) => { if (t != null) _shimmer(t, d, lv('shimmer', t, k, d)); };
const VOICE_CLIP = -17.5, VOICE_PEAK = -1.2, VOICE_WAS = -18.5, r1 = v => Math.round(v * 10) / 10;   // LUFS a clip, its true-peak ceiling, where the effects' levels were set
const voiceLevels = () => {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const cf = path.join(ROOT, 'renders/sound', BOARD, 'voice-levels.json'), old = existsSync(cf) ? JSON.parse(readFileSync(cf, 'utf8')) : {}, seen = {}, clips = [];
  for (const c of man.clips) {
    const f = path.join(dir, c.file); if (!existsSync(f)) continue;
    const s = statSync(f), key = `${s.size}:${Math.round(s.mtimeMs)}`, num = m => m ? +m[1] : null;
    if (old[c.file]?.key !== key) {
      const sum = (spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr ?? '').split('Summary').pop();
      old[c.file] = { key, lufs: num(/I:\s+(-?[\d.]+) LUFS/.exec(sum)), peak: num(/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)) };
    }
    seen[c.file] = old[c.file]; clips.push({ id: c.id, ...old[c.file] });
  }
  writeFileSync(cf, JSON.stringify(seen));
  const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1], known = clips.filter(c => c.lufs != null && c.lufs > -35 && c.peak != null);
  for (const c of known) c.gain = r1(Math.min(VOICE_CLIP - c.lufs, VOICE_PEAK - c.peak));
  const usual = known.length ? mid(known.map(c => c.gain)) : 0, after = known.map(c => c.lufs + c.gain), was = known.map(c => c.lufs);
  const gains = Object.fromEntries(clips.map(c => [c.id, c.gain ?? usual])), trim = known.length ? r1(mid(after) - VOICE_WAS) : 0;
  if (known.length) console.log(`voice: ${clips.length} clips, ${r1(Math.min(...was))} … ${r1(Math.max(...was))} LUFS as spoken (middle ${r1(mid(was))}) → ${r1(Math.min(...after))} … ${r1(Math.max(...after))} (middle ${r1(mid(after))}) with gains ${r1(Math.min(...known.map(c => c.gain)))} … +${r1(Math.max(...known.map(c => c.gain)))} dB; ${known.filter(c => c.lufs + c.gain < VOICE_CLIP - .25).length} held lower by their peaks; music cues ${trim >= 0 ? '+' : ''}${trim} dB`);
  return { gains, trim };
};
function check(only) {
  const KINDS = Object.keys(LV), hits = new Set(['tap', 'click', 'blip', 'thud']), sceneOf = t => TL.scenes.findLast(S => t >= S.start - .3) ?? TL.scenes[0], warn = [], name = e => `${e.t.toFixed(2)} s (${sceneOf(e.t).id})`;
  console.log(`effects keyed (${EV.length}), per scene: ${KINDS.join(' ')} · the longest stretch with no sound`);
  for (const S of TL.scenes) { const ev = EV.filter(e => sceneOf(e.t) === S).sort((a, b) => a.t - b.t); let quiet = 0, from = S.start, edge = S.start; for (const e of [...ev, { t: S.end, len: 0 }]) { if (e.t - edge > quiet) { quiet = e.t - edge; from = edge; } edge = Math.max(edge, e.t + e.len); }
    console.log(`  ${S.id.padEnd(22)} ${KINDS.map(k => String(ev.filter(e => e.kind === k).length || '·').padStart(k.length)).join(' ')} · ${quiet.toFixed(1).padStart(4)} s from ${from.toFixed(1)}`); }
  const H = EV.filter(e => hits.has(e.kind) && e.k.step >= 1).sort((a, b) => a.t - b.t); for (let i = 0, skip = -1; i < H.length; i++) { if (H[i].t < skip) continue; const n = H.filter(e => e.t >= H[i].t && e.t < H[i].t + 1).length; if (n > 6) { warn.push(`${n} taps, clicks, blips or thuds in the second from ${name(H[i])}: make it a ripple, pips, or SOFT`); skip = H[i].t + 1; } }
  const W = EV.filter(e => e.kind === 'whoosh').sort((a, b) => a.t - b.t); for (let i = 1; i < W.length; i++) { const o = W[i - 1].t + W[i - 1].len - W[i].t; if (o > .4) warn.push(`two whooshes overlap for ${o.toFixed(1)} s at ${name(W[i])}`); }
  const St = EV.filter(e => e.k === STRONG).sort((a, b) => a.t - b.t); for (let i = 1; i < St.length; i++) if (St[i].t - St[i - 1].t < .25) warn.push(`two STRONG sounds ${(St[i].t - St[i - 1].t).toFixed(2)} s apart at ${name(St[i])}`);
  const Sx = TL.scenes.find(S => S.id === only); if (Sx) for (const e of EV.filter(e => sceneOf(e.t) === Sx).sort((a, b) => a.t - b.t)) { const on = Sx.words.find(w => e.t >= w[1] - .2 && e.t <= w[2]); console.log(`    ${e.t.toFixed(2).padStart(7)}  ${e.kind.padEnd(7)} ${e.k.name.padEnd(6)} ${on ? `on "${on[0]}"` : ''}`); }
  for (const w of warn) console.warn('  ! ' + w);
  return warn.length;
}
/** Writes the effects track, sets it and every voice clip's level on the board, and lists the file in the sound library. */
function write({ music = [], label = 'Effects track (taps, blips, whooshes)' } = {}) {
  const OUT = path.join(ROOT, 'renders/sound', BOARD, 'music'); mkdirSync(OUT, { recursive: true });
  let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const pcm = Buffer.alloc(N * 2); for (let i = 0; i < N; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(buf[i] * 32767))), i * 2);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', '-', '-b:a', '160k', path.join(OUT, 'stage-foley.mp3')], { input: pcm });
  const { gains, trim } = voiceLevels(), cues = [{ id: 'foley', asset: 'music/stage-foley.mp3', start: 0, end: r3(TL.duration), srcIn: 0, fadeIn: 0, fadeOut: 0, duck: false, gain: r1(FOLEY_GAIN + trim) }, ...music];
  const mp = path.join(ROOT, 'renders/sound', BOARD, 'manifest.json'), now = Date.now(), man = existsSync(mp) ? JSON.parse(readFileSync(mp, 'utf8')) : { musicVolume: .22, effectsVolume: .75, effects: [], music: null }; man.library = [...(man.library ?? []).filter(x => x.file !== 'music/stage-foley.mp3'), { file: 'music/stage-foley.mp3', prompt: label, model: 'make-sound.mjs', built: now }]; man.built = now; writeFileSync(mp, JSON.stringify(man, null, 1));
  const bp = path.join(ROOT, 'storyboards', `${BOARD}.json`), b = JSON.parse(readFileSync(bp, 'utf8')); b.edit = { ...(b.edit ?? { version: 1 }), music: cues, clips: { ...(b.edit?.clips ?? {}), ...Object.fromEntries(Object.entries(gains).map(([id, gain]) => [id, { ...(b.edit?.clips?.[id] ?? {}), gain }])) } }; writeFileSync(bp, JSON.stringify(b, null, 1));
  console.log(`foley peak ${peak.toFixed(2)} · cues: ${cues.map(c => c.id).join(', ')}`);
}
return { TL, scene, at, key, tap, click, thud, blip, pip, ripple, whoosh, shimmer, rnd, check, write };
}
