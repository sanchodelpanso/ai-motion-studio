// The stage's sound, built from timeline.json so it follows the voice: run again after any voice change.
//     node scripts/ai-music/schematic/make-sound.mjs
// Writes into renders/sound/<board>/music/:
//   schematic-foley.mp3    one track as long as the video: quiet taps, blips, clicks, a shimmer and a soft whoosh under
//                          each camera move, each placed on the word its picture lands on
//   demo-rough.mp3, demo-full.mp3, demo-denoise.mp3   the three audio demos, cut from the real lullaby
//   learn-clips.mp3        the real recordings how-it-learns plays
//   bed-level.wav          the creator's bed at one level and as a loop (made once, see "the underscore")
// and sets the board's music cues (edit.music): the lullaby excerpts, the demos, the effects track, the underscore bed and
// the end music, and the level of every voice clip (edit.clips[id].gain, see "the levels of the mix"). Registers every
// file in the sound library (an unlisted file is silent) and writes the cue times into scenes/common.js. All music and
// all levels live here: a cue or a clip level changed only in the app is overwritten by the next run.
//
// ── RULES FOR KEYING EFFECTS (read before adding or changing a cue) ─────────────────────────────────────────────────
// 1. One level per kind of sound, for the whole video: the LV table. A cue never passes an amplitude. Where a level
//    goes it takes a step: FAINT (−6 dB), SOFT (−3 dB), FULL (the kind's own level, the default) or STRONG (+3 dB).
//    A number there throws. To make every tap in the video louder, change LV.tap and nothing else.
// 2. One kind of sound per kind of event, so the same thing sounds the same in every chapter:
//      key      a keystroke while something is typed
//      tap      a small thing written or placed: a number, a tick, a label
//      click    a thing snapping into place: a card, a chip, a bracket, a lock opening; a big number landing (STRONG)
//      blip     something lighting up or answering: a result or a match (high), a miss (low, 220–260 Hz)
//      thud     something heavy or final: a padlock, a wrong answer, a ruling
//      ripple   many small things in a run: a count, rows, a field filling (pitch rising = growing, falling = shrinking)
//      pip      one grain of a ripple, for a run placed by hand in a loop
//      whoosh   the camera moving, or a wipe: it starts with the move and lasts as long
//      shimmer  the watermark (the fingerprint, the spikes, the signing) and, SOFT, a finished thing glowing
// 3. Scene starts are keyed by rule, not by hand. A scene the camera PANS to gets its whoosh from the loop after the
//    chapter blocks. A scene entered on 'match' or 'cross' (fn.enter in scenes/chN.js, read here into ENTER) gets
//    none: its first picture is the last one's, standing still. If such a scene opens with a camera move of its own,
//    key that move in the scene's block (whoosh(scene(id).start + …, length)). Never key a whoosh on a panned start.
// 4. A sound sits on the word its picture lands on: const d = timesOf(sceneId); d(word, nth, offset). Read the
//    scene's code for the moment (its T(word) and the offsets around it) before placing one. A word that is not in
//    the narration prints '(no "x" …: sound skipped)': re-key it. No sound on nothing, no big move without one.
// 5. The run prints what is keyed per scene and warns ("!") about: more than 6 FULL or STRONG taps, clicks, blips and
//    thuds inside one second (make it a ripple, pips, or SOFT), two whooshes overlapping by more than 0.4 s (one
//    move, one whoosh), two STRONG sounds less than 0.25 s apart. Leave no warning standing.
//    `node scripts/ai-music/schematic/make-sound.mjs --check` prints all of that and writes nothing: use it while keying.
//    `… --check <scene id>` also lists that scene's sounds in order, each with the word said as it starts.
// 6. Each chapter keys its sounds in its own block ("// ── chapter N"), and only there. Music cues, the bed and the
//    levels of the mix live below the blocks. Anything that is itself music or a recording needs the bed out of the
//    way: give its span to solo(from, to) in the chapter's block.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const BOARD = 'ai-music-explained-sim', OUT = path.join(ROOT, 'renders/sound', BOARD, 'music');
const SONG = 'music/mxw3lullaby2.mp3', CHORUS1 = 58.55, CHORUS2 = 125.55;
const TL = JSON.parse(readFileSync(path.join(HERE, 'timeline.json'), 'utf8'));
const SR = 44100, N = Math.ceil((TL.duration + 1) * SR), buf = new Float32Array(N);
const r3 = v => Math.round(v * 1000) / 1000;

const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const scene = id => TL.scenes.find(s => s.id === id);
function word(id, w, n = 1, end = false) {
  const S = scene(id); let k = 0;
  for (const it of S.words) if ((bare(it[0]) === bare(w) || it[0].split(/[—–-]/).some(p => bare(p) === bare(w))) && ++k === n) return it[end ? 2 : 1];
  console.warn(`  (no "${w}" #${n} in ${id}: sound skipped)`); return null;
}
/** The silence after a word, when it is longer than `min` seconds: [start, end]. */
function gapAfter(id, w, n = 1, min = 1) {
  const S = scene(id); let k = 0;
  for (let i = 0; i < S.words.length; i++) {
    const it = S.words[i];
    if (bare(it[0]) === bare(w) && ++k === n) { const b = S.words[i + 1]?.[1] ?? S.end; return b - it[2] >= min ? [it[2], b] : null; }
  }
  return null;
}
/** A scene's word times with an offset: const d = timesOf('the-codec'); d('lock', 1, -.15). Null when it is not said. */
const timesOf = id => (x, n = 1, k = 0) => { const t = word(id, x, n); return t == null ? null : t + k; };

// When the two lullaby excerpts start (music cues below; scenes/common.js gets them as CUE1 and CUE2).
const p1 = gapAfter('our-song', 'this', 1, 2), p2 = (() => { const S = scene('back-to-sound'); return [S.words.at(-1)[2], S.end]; })();
if (!p1) throw new Error('our-song: no pause of 2 s after "this" for the lullaby excerpt');
const CUE1 = r3(p1[0] + .12), CUE2 = r3(p2[0] + .15);
// chapter 2's two excerpts, each in a pause of its own (too-far-back draws its playheads from the same times)
const HOOK_LEN = 2.4, gNote = gapAfter('too-far-back', 'second', 1, 1.2), gHook = [1, 2, 3, 4, 5].map(n => gapAfter('too-far-back', 'it', n, 1.5)).find(Boolean);
const NOTE_AT = gNote && r3(gNote[0] + .35), HOOK_AT = gHook && r3(gHook[0] + .2);

// How each scene is entered, read from the scene code: fn.enter in scenes/chN.js ('match', 'cross', or a pan when a
// scene sets none or a direction). Only a pan is a camera move between scenes, so only a pan gets the scene whoosh.
const ENTER = (() => {
  const out = {};
  for (let n = 1; n <= 8; n++) {
    const f = path.join(HERE, 'scenes', `ch${n}.js`); if (!existsSync(f)) continue;
    const src = readFileSync(f, 'utf8'), exp = /export default \{([^}]*)\}/.exec(src)?.[1] ?? '';
    for (const [, q, u, fn] of exp.matchAll(/(?:['"]([\w-]+)['"]|(\w+))\s*:\s*(\w+)/g)) out[q ?? u] = new RegExp(`\\b${fn}\\.enter\\s*=\\s*['"](\\w+)['"]`).exec(src)?.[1] ?? 'right';
  }
  for (const S of TL.scenes) if (!out[S.id]) console.warn(`  (scene ${S.id} is not in a scenes/chN.js export: its entry is taken as a pan)`);
  return out;
})();
const panned = id => !['match', 'cross'].includes(ENTER[id] ?? 'right');
/** Spans the bed leaves for, beyond the ones the music cues below know (rule 6). */
const FOLEY_GAIN = 4;   // dB, the effects track's cue on the music bus
const SOLO = [], solo = (from, to) => { if (from != null && to != null) SOLO.push([from, to]); };

// ── the levels: one per kind of sound, for every chapter (rule 1) ──
// Amplitudes in the effects track (which the mix plays at FOLEY_GAIN on the music bus). The run prints what each comes
// to in the mix. Change a kind's level here; a cue only ever says FAINT, SOFT, FULL or STRONG.
const LV = { key: .12, tap: .10, click: .14, blip: .085, thud: .22, ripple: .03, pip: .03, whoosh: .055, shimmer: .03 };
const FAINT = { step: .5, name: 'FAINT' }, SOFT = { step: .7, name: 'SOFT' }, FULL = { step: 1, name: 'FULL' }, STRONG = { step: 1.4, name: 'STRONG' };
const EV = [];   // every sound placed: { kind, t, k, len }
function lv(kind, t, k, len) {
  if (![FAINT, SOFT, FULL, STRONG].includes(k)) throw new Error(`${kind} at ${t.toFixed(2)} s: its level is ${JSON.stringify(k)}. Levels are FAINT, SOFT, FULL or STRONG (rule 1 at the top of make-sound.mjs); the kind's own level is LV.${kind}.`);
  if (!(len > 0)) throw new Error(`${kind} at ${t.toFixed(2)} s: its length is ${JSON.stringify(len)} (a number of seconds comes before the level).`);
  EV.push({ kind, t, k, len }); return LV[kind] * k.step;
}

// ── a tiny synth ──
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

// ── the cues, chapter by chapter (rules 2 to 6) ──

// ── chapter 1 · our-song, the-promise ───────────────────────────────────────────────────────────────────────────────
// our-song: a keystroke for every few letters of the nine words as they type, a long soft whoosh as the camera
// travels along the wires to the waterfall and a rising ripple while "generating" fills, up to the song itself
{
  const d = timesOf('our-song');
  for (const [w, n] of [['a', 2], ['nineties', 1], ['grunge', 1], ['lullaby', 1], ['about', 1], ['a', 3], ['robot', 1], ['falling', 1], ['asleep', 1]]) {
    const t = d(w, n); if (t != null) for (let i = 0; i < Math.min(5, 1 + Math.ceil(w.length / 2)); i++) key(t + i * .055 + .01 * rnd());
  }
  const tWait = d('about', 2);
  if (tWait != null) { whoosh(tWait - .2, CUE1 - .1 - (tWait - .2), SOFT); ripple(tWait, 24, CUE1 - .3 - tWait, 500, 1400, SOFT); }
}
// the-promise (a match: it starts inside the playing song): the pull back out of the waterfall onto the paper, the
// crowd of 9,000 gathering and the camera in on a hundred of them, the paper parting for the 97 and the number landing, 97 of them turning to "?", the two
// boxes named, the camera back into song A, the 3-minute measure, the push into the waterfall, 9,000 landing and the
// slots guessed back faster and faster, the spectrogram's wipe, the fingerprint (the watermark's shimmer, which
// chapter 8 brings back) and the pull out to the whole song
{
  const d = timesOf('the-promise'), S = scene('the-promise');
  whoosh(S.start + .05, 1.5);
  ripple(d('right', 1, .28), 30, 1.2, 600, 1100, SOFT); click(d('of', 1, -.01), SOFT);   // the crowd gathers, 9,000 of them
  whoosh(d('thousand', 1, .14), .68, SOFT);                                 // in on a hundred
  whoosh(d('97', 1, -.42), .5, SOFT); click(d('97', 1, -.05), STRONG);
  ripple(d("couldn't", 1, .42), 26, .55, 620, 1250);
  click(d('AI-made', 1, 0), SOFT); click(d('human', 1, 0), SOFT);
  whoosh(d('So', 1, -.2), 1.5);
  tap(d('three-minute', 1, -.05));
  whoosh(d('comes', 1, -.3), 1.3);
  click(d('nine', 3, -.05), STRONG);
  { const t0 = d('nine', 3, .05), t1 = d('hidden', 1, -.3); if (t0 != null && t1 != null) ripple(t0, 36, t1 - t0, 700, 1500); }
  whoosh(d('hidden', 1, -.2), 1.1, SOFT);
  shimmer(d('fingerprint', 1, -.15), 2.4); blip(d('fingerprint', 1, .05), 1760, SOFT, .3);
  whoosh(d("Let's", 1, -.15), 1.8, SOFT);
}

// ── chapter 2 · a-song-is-a-wave, too-far-back ──────────────────────────────────────────────────────────────────────
// a-song-is-a-wave (a cross-dissolve): ticks as the cards go grey and the tracks light, a soft whoosh under the wipe,
// the fold and each zoom (eardrum, one second, a thousandth, the numbers, the whole song), rattles under the counts
{
  const w = (x, n = 1) => word('a-song-is-a-wave', x, n), d = timesOf('a-song-is-a-wave');
  tap(d('musical', 1, .2)); tap(d('lyrics', 1, .2));
  whoosh(d('our', 1, -.25), 1.4);                                           // the wipe onto the three tracks
  blip(d('lullaby—guitar', 1, .35), 660, SOFT, .12); blip(d('drums', 1, -.1), 740, SOFT, .12); blip(d('voice—is', 1, -.1), 830, SOFT, .12);
  whoosh(d('one', 1, -.2), .95);                                            // the fold into one wave
  whoosh(d('exact', 1, -.3), 1.6);                                          // into the eardrum
  whoosh(d('record', 1, -.15), 1.5);                                        // out to one second
  tap(d('forty-four', 1, 0)); tap(d('second', 1, -.25));
  whoosh(d('fast', 1, -.15), 2.4);                                          // into a thousandth of a second
  ripple(d('44', 1, -.35), 44, 1.15, 1100, 1100);                           // the 44 counted
  whoosh(d('Each', 1, -.25), 1.1);                                          // in to the numbers
  click(d('number', 1, -.15)); tap(d('pushed', 1, -.3));                    // +0.67 lit, and dropped into the ribbon
  click(d('pulled', 1, -.1)); tap(d('pulled', 1, .6));                      // −0.33
  ripple(d('pulled', 1, .75), 14, .5, 900, 1400);                           // the rest drop in
  whoosh(d('Line', 1, .3), 3.4);                                            // out to the whole song
  ripple(d('three', 1, .3), 30, 2.9, 600, 1500, SOFT); click(w('million')); // the count rolls to 7,938,000
  shimmer(d('ribbon', 1, -.15), 1.4, SOFT);
}
// too-far-back (a match): a tick for every number written, whooshes under the zooms (writing, the window, one note,
// a minute, the whole song), the window's four hops, a rattle as it hops back 551 times, a thud for the wrong tune, a
// rising ripple while the window stretches, the brackets' clack and a falling ripple while they squeeze
{
  const d = timesOf('too-far-back');
  whoosh(d('writes', 1, -.15), 1.9);                                        // in to the writing
  tap(d('Each', 1, .05), STRONG); tap(d('one', 2, -.05), STRONG);           // the first two numbers, slowly
  for (let k = 0; k < 10; k++) tap(d('and', 1, .05 + k * .15), SOFT);       // then ten quickly
  blip(d('close', 1, -.15), 990, SOFT, .18);                                // 1 back ✓
  whoosh(d('But', 1, .05), 1.5);                                            // out to the window
  click(d('short', 1, 0), SOFT); tap(d('few', 1, -.05), SOFT);
  whoosh(d('Zoom', 1, -.1), 1.5);                                           // out to one note
  tap(d('half', 1, -.05), SOFT); tap(d('twenty-two', 1, -.05), SOFT);
  { const t0 = d('window', 2, -.05), t1 = d('note', 2, .1); if (t0 != null && t1 != null) for (let k = 0; k < 4; k++) tap(t0 + (k + .4545) / 3.59 * (t1 - t0)); }
  whoosh(d('Next', 1, -.15), 1.7);                                          // out to a minute of song
  click(d('chorus', 1, -.1), SOFT);
  tap(d('minute', 1, .5), SOFT); tap(d('two', 1, -.05), SOFT);
  { const t0 = d('500', 1, -1.8); if (t0 != null) for (let i = 1; i <= 30; i++) pip(t0 + 2.3 * Math.pow(i / 30, 1 / 1.8), 700 + 500 * (i / 30)); } // 551 windows
  whoosh(d('different', 1, -.6), .95, SOFT);                                // the real chorus laid over
  thud(d('tune', 1, -.12));                                                 // ≠ chorus
  ripple(d('stretching', 1, -.1), 40, 4.2, 500, 1600);                      // the window stretched back
  whoosh(d('second', 2, .05), .6, SOFT);                                    // and falling back
  whoosh(d('So', 1, -.1), 1.7);                                             // out to the whole song
  tap(d('So', 1, 2.1)); tap(d('need', 1, -.1));                             // the 3:00 bar, the count
  click(d('thing', 1, .1), STRONG);                                         // the brackets
  ripple(d('stays', 2, .25), 30, 3.3, 1500, 600);                           // squeezing, the count running down
  blip(d('numbers', 5, .14), 990, FULL, .25);                               // ?
  whoosh(scene('too-far-back').end - 1.05, 1.0);                            // onto the codec's picture
}

// ── chapter 3 · the-codec, one-slice, leftovers, how-it-learns, a-book-of-sound (all matches) ───────────────────────
// the-codec: a whoosh as the camera pulls back from the squeeze onto the codec's box, the shutter and its
// padlock, a click as each recipe card drops, the unlock, whooshes under the push into the box, the zoom into 1 ms and
// back, a ripple as 44 numbers respace to 32, fifty ticks as the dividers fall, a blip for the slice taken
{
  const d = timesOf('the-codec');
  whoosh(scene('the-codec').start + .15, 1.6);                              // pull back: the box around the squeeze
  click(d('MP3', 1, -.1)); tap(d('itself', 1, -.25));
  whoosh(d('Suno', 1, .7), 1.6, SOFT); thud(d('lock', 1, -.15));            // the shutter, the padlock
  for (const x of ['Jukebox', 'L-M', 'Music-Gen']) click(d(x, 1, -.4));     // the three cards
  click(d('open', 1, -.05), STRONG); whoosh(d('open', 1, .1), .8, FAINT);   // unlocked, the shutter lifts
  whoosh(d('pop', 1, -.15), 1.2); whoosh(d('pop', 1, .95), .5, FAINT);      // up to the open box, our lullaby slides in …
  whoosh(d('pop', 1, 1.67), .72, SOFT); thud(d('pop', 1, 2.37), SOFT); whoosh(d('pop', 1, 2.42), 1.12);   // … lands, and down into one second of it
  tap(d('forty-four', 1, -.15));
  whoosh(d('hundred', 1, .1), 1.25);                                        // into 1 ms
  ripple(d('thirty-two', 1, .1), 12, .9, 1100, 1100); tap(d('thirty-two', 1, -.05)); click(d('numbers', 1, .06), SOFT); // 44 respaced to 32
  whoosh(d('numbers', 1, .6), 1.0);                                         // back out to the second
  { const t0 = d('chops', 1, .1), t1 = d('50', 1, .3); if (t0 != null && t1 != null) for (let k = 0; k <= 50; k += 2) tap(t0 + k / 50 * (t1 - t0), FAINT); }
  blip(d('slices', 1, .05), 880, FULL, .18);                                // the slice taken
}
// one-slice: the push into the slice, the four gates' falling blips, the summary, the table, a low buzz for each miss,
// a ripple as the race runs along the rows, a bright blip for the closest, then the token's pop, drop and landing
{
  const d = timesOf('one-slice');
  whoosh(scene('one-slice').start + .1, 1.6);                               // into the slice
  tap(d('fiftieth', 1, -.1)); tap(d('640', 1, -.1));
  whoosh(d('first', 1, -.35), 1.5, SOFT);                                   // out to the chain
  { const t0 = d('squeezes', 1, -.25), t1 = d('summary—a', 1, .25); if (t0 != null && t1 != null) [.33, .45, .57, .68].forEach((u, k) => blip(t0 + u * (t1 - t0), [880, 740, 620, 520][k], FULL, .12)); }
  click(d('summary—a', 1, -.2));
  whoosh(d('summary—a', 1, .7), 1.4, SOFT); whoosh(d('Then', 1, -.15), 1.2, SOFT); // onto the summary, onto the table
  whoosh(d('along', 1, -.05), 2.0);                                         // the summary flies in, the table opens into shapes
  for (let k = 0; k < 5; k++) tap(d('ready-made', 1, .36 + k * .615), SOFT); // it is held against one shape after another
  whoosh(d('shapes', 1, -.4), 1.4, SOFT);                                   // close on one
  blip(d('measures', 1, .1), 220, FULL, .28); blip(d('measures', 1, 1.05), 260, FULL, .22); // 312, 904
  { const t0 = d('Most', 1, .55), t1 = d('almost', 1, -.05); if (t0 != null && t1 != null) ripple(t0, 30, t1 - t0, 300, 600); }
  blip(d('almost', 1, -.05), 990, FULL, .25);                               // closest
  whoosh(d('So', 1, -.15), 1.5);                                            // out to the whole chain
  tap(d('640', 2, -.05)); tap(d('where', 1, -.15), SOFT);
  click(d('number', 1, -.1), STRONG); whoosh(d('number', 1, .55), 1.6, FAINT); click(d('nine', 1, .1), STRONG); // pop, drop, land
  blip(d('single', 1, -.1), 880, FULL, .16);
}
// leftovers: the scan that subtracts, the push into table 2 and its lock onto 832, a rising blip as each table adds its
// shape, the four wheels spinning and the count rolling to 17 trillion
{
  const d = timesOf('leftovers');
  whoosh(scene('leftovers').start, 1.2, SOFT);
  ripple(d('subtracts', 1, -.1), 20, 2.4, 1200, 700); tap(d('leftover', 1, -.15));
  whoosh(d('second', 1, -.44), 1.15); tap(d('whose', 1, -.08), SOFT); tap(d('shapes', 1, .08), SOFT); click(d('smaller', 1, -.03), STRONG);
  click(d('adds', 1, -.2), SOFT); whoosh(d('adds', 1, .02), 1.0, SOFT);
  blip(d('adds', 1, 1.0), 740, FULL, .2); blip(d('third', 1, .75), 830, FULL, .2); blip(d('fourth', 1, .55), 930, FULL, .2);
  tap(d('broad', 1, -.15)); for (let k = 0; k < 3; k++) tap(d('corrections', 1, -.1 + k * .2), SOFT);
  click(d('Four', 2, -.3));                                                 // the chips line up as a lock
  { const t0 = d('stacked', 1, -.2), t1 = d('trillion', 1, .3); if (t0 != null && t1 != null) ripple(t0, 40, t1 - t0, 600, 1500); }
  click(d('17', 1, .2), STRONG);
}
// how-it-learns: the dive into one shape, a pencil scratching and a thud as it is crossed out, the loop's whooshes, the
// copy, the pulse back, a blip for the nudge, a rising ripple under millions of clips, the decoder lit
{
  const d = timesOf('how-it-learns');
  whoosh(scene('how-it-learns').start + .02, 1.35);
  { const t0 = d('draws', 1, .1), t1 = d('hand', 1, 0); if (t0 != null && t1 != null) ripple(t0, 24, t1 - t0, 2000, 2600, SOFT); }
  thud(d('hand', 1, .1)); whoosh(d('At', 1, -.05), 1.5, SOFT); whoosh(d('takes', 1, -.3), 1.3, SOFT);
  tap(d('clip', 1, -.1)); blip(d('rebuilds', 1, -.05), 520, FULL, .15); thud(d('mess', 1, -.3), SOFT);
  { const t0 = d('So', 1, .1), t1 = d('nudges', 1, .3); if (t0 != null && t1 != null) ripple(t0, 12, t1 - t0, 1300, 500); }
  whoosh(d('each', 1, -.35), 1.4); blip(d('moves', 1, -.05), 660, FULL, .2); ripple(d('moves', 1, .1), 12, .95, 600, 1000, SOFT);
  tap(d('shift', 1, -1.46), SOFT); tap(d('shift', 1, -.81), SOFT); ripple(d('shift', 1, -.1), 16, .7, 700, 1000, SOFT);   // the encoder, the decoder, their bars
  whoosh(d('One', 1, -.35), 1.2, SOFT);
  tap(d('nudge', 1, -.1));
  ripple(d('Millions', 1, -.1), 60, 4.6, 500, 1500, SOFT);
  whoosh(d('Keep', 1, -.2), 1.6, SOFT); click(d('decoder', 3, -.15), STRONG); tap(d('mind', 1, -.1));
  whoosh(d('hidden', 1, -.25), .6, FAINT); shimmer(d('fingerprint', 1, -.1), 1.2);   // a song slides out of it, signed
}
// a-book-of-sound: the dive out of the decoder into one second, fifty stamps of four tokens, the 200, the pull out to
// the whole song, the count running down to 36,000, the book filling
{
  const d = timesOf('a-book-of-sound');
  whoosh(scene('a-book-of-sound').start + .02, 1.5);
  { const t0 = d('Fifty', 1, -.1), t1 = d('200', 1, -.4); if (t0 != null && t1 != null) ripple(t0, 50, t1 - t0, 900, 1400); }
  tap(d('thirty-two', 1, -.05)); click(d('200', 1, -.1), STRONG); blip(d('hundred', 1, -.1), 990, FULL, .2);
  whoosh(d('And', 2, -.2), 2.2);                                            // out to the whole song
  tap(d('stays', 1, -.15));
  click(d('list', 1, .08), SOFT);                                           // the brackets close on the numbers
  { const t0 = d('list', 1, .34), t1 = d('thirty-six', 1, .3); if (t0 != null && t1 != null) ripple(t0, 40, t1 - t0, 1500, 600); }
  blip(d('thirty-six', 1, .25), 990, FULL, .25);
  whoosh(d('Roughly', 1, -.2), 1.4, SOFT); ripple(d('Roughly', 1, .3), 30, 1.6, 900, 1300, SOFT);
  blip(d('alphabet', 1, -.4), 880, FULL, .16);
}

// ── chapter 4 · like-chatgpt, pick-and-repeat, close-enough (all matches) ───────────────────────────────────────────
// like-chatgpt: the dive into the book's yellow mark, ChatGPT's words typed and turned into numbers, the model and its
// wires, the table of odds unfolding, the one rigid answer struck out, the dive into the tiles, the bars standing up,
// the recordings feeding the model, five towers rising and the rest sinking
{
  const d = timesOf('like-chatgpt'), s0 = scene('like-chatgpt').start;
  whoosh(s0 + .42, 2.0); ripple(s0 + .2, 40, 1.25, 1500, 500, SOFT);        // into the mark, the book unwritten
  ripple(d('music', 1, -.05), 16, .8, 700, 1200, SOFT);                      // the shapes get their numbers
  for (let i = 0; i < 5; i++) key(d('machine', 1, .14 + i * .28));           // "The robot drifts off to"
  click(d('ChatGPT', 1, -.1)); key(d('writes', 1, .1), STRONG);             // its card, its next word
  ripple(d('sentence', 1, .1), 6, .7, 900, 1200); whoosh(d('sentence', 1, .86), .75, FAINT); // six words turn into six numbers and leave
  click(d('transformer', 1, .12)); ripple(d('reads', 1, -.05), 19, 1.5, 500, 1000, SOFT); // the model, a wire from every token
  whoosh(d('calculates', 1, -.5), .95); ripple(d('calculates', 1, .3), 24, .8, 600, 1200, FAINT); // the table opens
  tap(d('next')); thud(d('rigid', 1, -.25));                                // one answer, struck out
  whoosh(d('but', 1, -.5), 1.15); ripple(d('score', 1, -.5), 24, .8, 500, 1100, SOFT); // into the tiles, a score on each
  click(d('thousand', 1, -.2), STRONG);                                     // 2,048
  whoosh(d('shapes', 1, -.5), 1.0); ripple(d('shapes', 1, .6), 40, .8, 400, 1000, FAINT); tap(d('first', 1, -.05)); // out, the bars stand up
  whoosh(d('It', 2, -.15), 1.2); ripple(d('learned', 1, .5), 44, 1.8, 500, 1100, FAINT);   // the recordings run in
  whoosh(d('few', 1, -.75), 1.15); for (let i = 0; i < 5; i++) blip(d('few', 1, .1 + i * .22), 990 - i * 90, i ? SOFT : FULL, .16); // five towers
  ripple(d('rest', 1, -.1), 30, .95, 900, 300, SOFT);                       // the rest sink
}
// pick-and-repeat: the loop's six taps and a thud for its belt, the marker hopping and staying, the pick landing; eight
// guesses one by one, the push into what each corrects and three padlocks; then ten steps, a click each, a rising blip
// as the voice goes down the four rows, a ripple for one second and a longer one for three minutes
{
  const d = timesOf('pick-and-repeat');
  whoosh(scene('pick-and-repeat').start + .05, 1.0, SOFT);
  for (const k of [.12, .68, 1.12, 1.5, 1.84, 2.16]) tap(d('tallest', 1, k)); thud(d('stuck', 1, -.1));
  { let k = -.05; for (const s of [.3, .16, .1, .26, .12, .2]) { pip(d('picks', 1, k), 760); k += s; } blip(d('picks', 1, k), 880, FULL, .16); } // it hops, it stays
  whoosh(d('drops', 1, -.05), .7, FAINT); click(d('place', 1, .1), STRONG);
  blip(d('asks'), 620, SOFT, .16); ripple(d('asks', 1, .35), 24, .7, 400, 1000, SOFT); // asked again, new odds
  whoosh(d('Now', 1, .1), 1.2); for (let q = 1; q < 4; q++) tap(d('Now', 1, 1.75 + q * .1), SOFT); // four tables
  click(d('four', 2, .12)); click(d('separate', 1, .16)); click(d('guesses', 1, .16));
  for (let i = 0; i < 4; i++) click(d('after', 1, -.28 + i * .3), SOFT);
  whoosh(d('Each', 1, -.2), .95); for (let q = 0; q < 4; q++) tap(d('corrects', 1, -.2 + q * .28));   // what each leaves
  for (let q = 0; q < 3; q++) thud(d('has', 1, -.25 + q * .17), q ? SOFT : FULL);                     // three padlocks
  whoosh(d('With', 1, -.1), .85, SOFT); tap(d('With', 1, .5));
  for (const k of [.05, .7, 1.35]) click(d('stagger', 1, k), SOFT); click(d('Music-Gen', 1, -.1));
  click(d('once', 1, .06), STRONG);                                         // all four at once
  for (let q = 0; q < 3; q++) tap(d('trailing', 1, .05 + q * .35), SOFT); click(d('trailing', 1, .1), SOFT); tap(d('step', 1, -.1));
  whoosh(d('behind', 1, -.2), 1.2); click(d('step', 1, .35), SOFT); click(d('In', 3, .72), STRONG);   // close: one step lands
  [3, 4, 5, 6].forEach((n, i) => blip(d('table', n, .1), 660 + i * 90, FULL, .2)); tap(d('new', 1, -.4));
  click(d('oldest', 1, -.05)); ripple(d('Each', 3, -.05), 6, .5, 700, 900);  // the slice complete, the three it reads (once—each is the 2nd)
  whoosh(d('place', 2, .1), .85, SOFT); for (const k of [.1, .72, 1.34]) click(d('every', 1, k));
  whoosh(d('That', 2, -.1), 1.25);
  { const a = d('full', 1, .33), b = d('50', 1, -.05); if (a != null && b != null) ripple(a, 50, b - a, 800, 1400, SOFT); } click(d('50', 1, -.1), STRONG);
  whoosh(d('our', 1, -.15), 1.5);
  { const a = d('our', 1, .2), b = d('nine', 1, -.05); if (a != null && b != null) ripple(a, 70, b - a, 600, 1500, SOFT); } blip(d('nine'), 990, FULL, .25);
  tap(d('thousand', 1, .15));                                               // 36,000 struck out
}
// close-enough: the count runs back, the model and its wires from the whole song, the chorus and its minute; the sound
// stretched to raw numbers and a thud, and back; a blip as it is spotted, the long push in; five equal numbers light up
// one after another, the odds jump, the chorus lands chip by chip
{
  const d = timesOf('close-enough');
  whoosh(scene('close-enough').start + .1, 1.0, SOFT); click(d('50', 1, -.1));
  click(d('whole', 1, -.3)); ripple(d('whole', 1, -.05), 27, 1.2, 500, 1000, SOFT); ripple(d('every', 1, -.1), 12, .8, 900, 900, FAINT);
  click(d('chorus', 1, -.05)); tap(d('minute', 1, -.2));
  ripple(d("It's", 1, -.1), 60, .8, 600, 1800, SOFT); thud(d('two', 1, -.15)); tap(d('away', 1, -.05)); // the row turns into raw numbers, 2,646,000, struck
  whoosh(d("It's", 2, -.1), .7, FAINT); blip(d('three', 1, -.1), 990, FULL, .25); // 3,000 steps
  blip(d('spot', 1, -.15), 880, FULL, .2); whoosh(d('bring', 1, -.1), 1.35);
  ripple(d('back', 2, .4), 9, .8, 500, 900, SOFT); tap(d('back', 2, .6));   // "back." (back—close is the 1st)
  tap(d('writing', 1, -.3)); [0, 1, 2, 3, 5].forEach((k, i) => blip(d('matches', 1, .1 + k * .2), 660 + i * 80, FULL, .14)); tap(d('led', 1, -.3), SOFT);
  click(d('chorus', 2, -.1)); blip(d('followed', 1, -.4), 740, SOFT, .2);
  click(d('jump', 1, -.1), STRONG); for (let i = 1; i < 4; i++) blip(d('jump', 1, .1 + i * .12), 990 - i * 90, SOFT, .12);
  for (const k of [0, 1, 2]) click(d('odds', 1, .28 + k * .52));             // the chorus comes back, chip by chip
}

// ── chapter 5 · words-to-numbers, cross-attention, the-voice ────────────────────────────────────────────────────────
{
  // words-to-numbers: the link that stops half way (a low miss), two words marked, the tape emptying, the card opening
  // into nine words, the language model, the lists filling, in to grunge's list, its bars landing on two more lists, the
  // three shrinking onto the map, two short distances, the travel back and the long one
  { const d = timesOf('words-to-numbers');
    tap(d('Nothing', 1, -.05), SOFT); blip(d('Nothing', 1, .55), 240, FULL, .2);
    tap(d('grunge', 1, -.05), SOFT); tap(d('lullaby', 1, -.05), SOFT);
    ripple(d('So', 2, .02), 26, 1.1, 1300, 500);
    whoosh(d('nine', 1, -.32), 1.0, SOFT);
    click(d('words', 1, .5), SOFT); tap(d('language', 1, 0));
    ripple(d('turns', 1, .1), 40, 2.4, 600, 1250);
    tap(d('numbers', 1, -.05));
    whoosh(d('Those', 1, -.3), 1.05); ripple(d('Those', 1, .25), 6, 2.0, 800, 1000, SOFT);
    tap(d('mean', 1, .15)); tap(d('mean', 1, .55));
    ripple(d('get', 1, .35), 12, .95, 850, 1300); blip(d('list', 2, .1), 1180, SOFT, .2);
    whoosh(d('grunge', 2, -.25), 1.0, SOFT); tap(d('beside', 1, .05)); tap(d('distorted', 1, -.05));
    whoosh(d('distorted', 1, .75), 1.5); click(d('long', 1, 1.35)); }
  // cross-attention: the map folds back into the board, the tape races up to its step, 9,000, nine rays, nine shares;
  // into the model, the nine lists stacking, back out with the mix, the odds tilting, chapter 3's own token landing; the
  // race to the guitar passage and to the melody, the song alone, the pull back to the whole song, 36,000
  { const d = timesOf('cross-attention');
    whoosh(scene('cross-attention').start + .12, 1.1);
    ripple(d('every', 1, -.05), 36, 2.6, 550, 1300, SOFT); click(d('nine', 1, -.05), STRONG);
    ripple(d('glances', 1, -.1), 9, .55, 800, 1250); blip(d('decides', 1, .1), 990, SOFT, .2);
    ripple(d('Each', 1, -.05), 9, .65, 700, 1050);
    { const tk = d('token', 1, .03), a = d('decides', 1, .5), b = d('It', 1, -.3); if (tk != null && a != null && b != null) for (let t = tk; t > a; t -= .7524) if (t < b) tap(t, FAINT); }
    whoosh(d('It', 1, -.3), .95);
    for (let i = 0; i < 9; i++) pip(d('It', 1, 1.1 + i * .16), 620 + i * 60);
    whoosh(d('and', 2, 0), .93, SOFT); click(d('and', 2, .93));
    ripple(d('tilts', 1, -.1), 12, .7, 650, 1050); click(d('token', 1, .03), STRONG);
    ripple(d('When', 1, -.31), 30, 1.35, 700, 1300, SOFT); tap(d('distorted', 1, .58), SOFT); blip(d('leans', 1, -.3), 660, FULL, .22);
    ripple(d('When', 2, -.5), 22, .84, 700, 1300, SOFT); blip(d('lullaby', 1, 0), 880, FULL, .22);
    whoosh(d('Researchers', 1, .3), 3.2, SOFT); click(d('cross-attention', 1, -.05));
    ripple(d('thirty-six', 1, -1.7), 34, 1.65, 700, 1400, SOFT); click(d('thirty-six', 1, 0), STRONG); }
  // the-voice: the ribbon opens into the spectrogram, every sung line lights, into one of them, its slices drop into
  // chips; left to Bark, three words typed in, three bursts out; back, the same words opening out over the sung line; the
  // lyric row rises, its ray moves word by word and stays on the held note while the slices count up
  { const d = timesOf('the-voice');
    whoosh(scene('the-voice').start + .1, 1.15, SOFT);
    ripple(d('singer', 1, -.1), 18, 1.2, 650, 1150);
    whoosh(d('where', 1, -.15), 1.4);
    ripple(d('Turns', 1, .1), 44, 2.3, 1250, 750, SOFT); for (const k of [.56, 1.1, 1.66]) tap(d('Turns', 1, k));
    whoosh(d("Suno's", 1, -.25), 1.15); click(d('Bark', 1, -.05));
    [['typed', 1, 5], ['lyrics', 1, 4], ['go', 1, 3]].forEach(([w, n, k]) => { for (let i = 0; i < k; i++) key(d(w, n, -.05 + i * .32 / k)); });
    for (const [w, f] of [['tokens', 700], ['human', 800], ['saying', 900]]) ripple(d(w, 1, 0), 14, .55, f, f + 250);
    whoosh(d('singing', 1, -.15), 1.2); for (let i = 0; i < 3; i++) tap(d('singing', 1, 1.05 + i * .22), SOFT);
    whoosh(d('steered', 1, -.1), .9, SOFT); ripple(d('steered', 1, .6), 9, .5, 800, 1250, SOFT);
    // the lyrics the app writes from the nine words: down to them, lights up into the app twice, three words typed, "Power"
    // lighting its slices, back up. Times are the drawing's own (ch5.js), from the scene's end of "steered"
    { const t = d('steered', 1, 0); if (t != null) { const at = x => t + (x - 508.85);
      whoosh(at(510.08), .95, SOFT); ripple(at(510.98), 9, .78, 700, 1100, SOFT); ripple(at(511.57), 9, .78, 760, 1200, FAINT);
      for (const [w, k] of [[511.34, 5], [511.74, 4], [512.14, 3]]) for (let i = 0; i < k; i++) key(at(w + i * .3 / k));
      blip(at(512.97), 990, FULL, .2); whoosh(at(513.49), 1.0, SOFT); } }
    blip(d('style', 1, 0), 660, SOFT, .2);
    blip(d('lyrics', 3, .08), 880, FULL, .2); blip(d('held', 1, 0), 1180, FULL, .3);
    ripple(d('held', 1, .1), 30, 1.8, 900, 1200, SOFT); }
}

// ── chapter 6 · never-heard, all-the-music, the-labels ──────────────────────────────────────────────────────────────
// never-heard: a tap per search word as it lands, a blip for the cards that match, a low blip for the red 0, a thud as
// the search is struck out; the camera down to one guess, a ripple as the bars stand up and as each word pulls its own;
// the pick's number clicks into the column, a rising run while the columns race, the row up under the wall, the scan
{
  const d = timesOf('never-heard');
  tap(d('how', 1, .1)); tap(d('how', 1, .3)); tap(d('grunge', 1, -.06)); tap(d('lullaby', 1, -.06)); tap(d('about', 1, -.05)); tap(d('about', 1, .11)); tap(d('robot', 1, -.06)); tap(d('robot', 1, .1)); tap(d('robot', 1, .27)); // the nine words
  blip(d('grunge', 1, .1), 740, FULL, .16); blip(d('lullaby', 1, .1), 880, FULL, .16);     // the cards that match
  blip(d('no', 1, -.02), 220, FULL, .3);                                    // none is both: 0
  thud(d("isn't", 1, -.05));                                                // the search struck out
  whoosh(d('copy—it', 1, -.1), 1.3);                                        // down to one guess
  ripple(d('learned', 1, .15), 14, .7, 500, 900); ripple(d('each', 1, -.15), 9, .9, 700, 1100, SOFT); // the bars stand up; each word's lines
  blip(d('lullaby', 2, -.02), 740, FULL, .2); ripple(d('lullaby', 2, .05), 12, .8, 600, 1100);
  blip(d('grunge', 2, -.02), 620, FULL, .2); ripple(d('grunge', 2, .05), 12, .8, 500, 1000);
  blip(d('both', 1, -.05), 880, FULL, .2); ripple(d('every', 1, -.35), 18, 1.3, 600, 1300); // both at once: the shared bars
  { const a = d('landing', 1, -.05), b = d('Every', 2, -.15);               // one guess: the bar picked, the number down into its column
    if (a != null && b != null) { const at = u => a + u * (b - a); blip(at(.02), 990, FULL, .25); click(at(.7), STRONG); for (const u of [.77, .84, .91]) tap(at(u), SOFT); } }
  { const a = d('Every', 2, .05), b = d('their', 1, -.2); if (a != null && b != null) ripple(a, 34, b - a, 600, 1600); } // faster and faster
  whoosh(d('their', 1, -.12), 1.3);                                         // the row up under the wall
  { const a = d('no', 2, -.15); if (a != null) { whoosh(a, 1.25, SOFT); for (const x of [.15, .38, .61, .85]) tap(a + 1.25 * x); } } // the scan: no card has that order
}
// all-the-music: into one recording and open it, its tokens falling in, the cover, a low blip for the miss, the real
// token out, the pulse back to the words, the hair of a nudge; the cover running on, the long pull-back over billions of
// guesses; then down onto the filing and the marker over its two passages
{
  const d = timesOf('all-the-music'), marker = (t, len) => { if (t != null) ripple(t, Math.max(4, Math.round(len * 14)), len, 2000, 2500, SOFT); };
  whoosh(d('those', 1, .1), 1.35);                                          // into one lullaby
  blip(d('real', 1, -.1), 740, FULL, .16); for (let k = 0; k < 3; k++) tap(d('description', 1, -.1 + k * .16));
  whoosh(d('turn', 1, -.28), .95); ripple(d('tokens', 1, -.1), 12, .8, 700, 1200); // the card opens; its columns
  whoosh(d('hide', 1, -.15), .5, SOFT); tap(d('next', 1, -.1));             // the cover, the "?"
  ripple(d('odds', 1, -.25), 14, .7, 520, 560);                             // almost flat
  blip(d('misses', 1, -.05), 240, FULL, .28); tap(d('misses', 1, .45));     // the wrong pick, dropped in place
  whoosh(d('real', 2, -.1), .6, FAINT); click(d('comes', 1, -.1)); thud(d('comes', 1, .27), SOFT); // the real one out; what its bar lacks
  { const a = d('model', 1, .1), b = d('words', 1, -.05); if (a != null && b != null) ripple(a, 14, b - a, 1300, 500); }  // the correction runs back
  blip(d('words', 1, -.05), 620, FULL, .16); click(d('shape', 1, -.1), SOFT); blip(d('better', 1, -.1), 990, SOFT, .3); // the words, the loupe, a hair up
  { const a = d('repeats', 1, -.05), b = d('every', 2, -.25); if (a != null && b != null) for (let k = 0; k < 8; k++) tap(a + (b - a) * k / 8, SOFT); } // column after column
  whoosh(d('every', 2, -.25), 3.0);                                         // out of the card, over every recording
  { const a = d('every', 2, .1), b = d('recording—billions', 1, .8); if (a != null && b != null) ripple(a, 26, b - a, 600, 1500, SOFT); }
  click(d('recording—billions', 1, .87), STRONG);                           // 1,000,000,000
  whoosh(d('In', 1, -.42), 1.15);                                           // down onto the filing
  tap(d('twenty-four', 1, -.05)); click(d('Suno', 1, -.05));
  whoosh(d('its', 3, -.55), 1.25, SOFT); marker(d('tens', 1, -.05), 1.65);
  whoosh(d('recordings—essentially', 1, .59), 1.15, SOFT);
  { const a = d('recordings—essentially', 1, 1.04), b = word('all-the-music', 'quality', 1, true); if (a != null && b != null) { marker(a, b - .75 - a); marker(b - .7, .55); } }
  { const a = d('on', 2, -.05), b = word('all-the-music', 'internet', 1, true); if (a != null && b != null) marker(a, b - a - .05); }
}
// the-labels: the filing shrinks to a sheet, each label clicks in and takes its discs, the lawsuit's lines, the rivals;
// the map splits, Warner settles and slides over, the versions drop in and v6 lands; BMG and Believe join; the old
// versions go out one by one; the two red lines that stay
{
  const d = timesOf('the-labels');
  whoosh(scene('the-labels').start + .12, 1.35);
  for (const [w, k] of [['catalog—Universal', .8], ['Sony', 0], ['Warner—sued', 0]]) { click(d(w, 1, k - .06)); ripple(d(w, 1, k - .1), 14, .8, 1000, 620, SOFT); } // the card, its stack
  thud(d('Warner—sued', 1, 1.06), STRONG);                                  // sued
  click(d('Warner—sued', 1, .66)); click(d('Oodio', 1, -.5)); ripple(d('Oodio', 1, -.08), 6, .5, 420, 360); tap(d('June', 1, -.02));
  whoosh(d('map', 1, -.75), 1.45);                                          // the map splits
  whoosh(d('settled', 1, -.2), 1.15, SOFT); click(d('settled'), STRONG);
  for (let k = 0; k < 4; k++) tap(d('September', 1, .1 + k * .1)); tap(d('September', 1, .75)); // the versions, the date
  click(d('version', 1, -.02), STRONG); tap(d('licensed', 1, -.05));        // v6
  blip(d('Warner', 3, -.1), 740, FULL, .18); for (const w of ['B-M-G', 'Believe—and']) { click(d(w, 1, -.06)); ripple(d(w, 1, .12), 8, .6, 700, 1000, SOFT); }
  { const a = d('retired', 1, -.08); if (a != null) for (let k = 0; k < 4; k++) blip(a + .09 + k * .175, 520 - 70 * k, SOFT, .12); } click(d('retired', 1, -.02), SOFT); // one by one
  thud(d('Universal', 2, -.05));                                            // still in court
}

// ── chapter 7 · back-to-sound, the-other-way ────────────────────────────────────────────────────────────────────────
// back-to-sound (a pan): the count running up to 9,000 and the last column snapping shut, the pull out to the silent
// diagram, 36,000, the column lifted; four rising blips as the shapes come out, four as they add up, the summary, its
// drop into the mouth and the six stems; the first layer's slow stamp and the quicker ones, 8, 400; one long whoosh
// down the funnel with a click for each number; the marks, row by row; out to the speaker, where the song takes over
{
  const d = timesOf('back-to-sound'), S = scene('back-to-sound');
  { const t1 = d('nine'); if (t1 != null) ripple(S.start + .5, 20, t1 - S.start - .6, 700, 1100, SOFT); }
  click(d('nine')); click(d('locked'), STRONG);
  whoosh(d('still', 1, -.1), 1.4); click(d('thirty-six', 1, -.05), STRONG);
  blip(d('hand', 1, -.1), 880, FULL, .16);                                  // the column lifted out
  whoosh(d('decoder', 1, -.3), 1.55); blip(d('decoder', 1, -.05), 660, SOFT, .16);
  tap(d('First', 1, .1)); tap(d('column'), SOFT);
  for (let q = 0; q < 4; q++) blip(d('pulls', 1, -.05 + q * .16), [620, 700, 790, 880][q], SOFT, .14);   // each token's tile
  for (let q = 0; q < 3; q++) blip(d('up', 1, q * .4), [620, 740, 880][q], SOFT, .16);     // shape on shape, the sum growing
  click(d('summary', 1, -.02));
  whoosh(d('fifty', 1, -.95), 1.0); click(d('fifty', 1, -.08), STRONG);
  for (let j = 1; j < 6; j++) tap(d('fifty', 1, -.1 + j * .2), SOFT);       // five more stems
  whoosh(d('Then', 1, -.1), 1.25);                                          // down to the first layer
  for (let i = 0; i < 6; i++) pip(d('takes', 1, i * .2), 780 + i * 50);     // each of those points
  whoosh(d('stamps', 1, -.1), 1.2, FAINT); click(d('pattern', 1, -.3));     // the slow stamp, down
  tap(d('place', 1, -.05), SOFT);
  click(d('eight', 1, -.08), STRONG); for (let j = 0; j < 8; j++) pip(d('eight', 1, -.05 + j * .085), 800 + j * 60);
  tap(d('every', 1, .18)); tap(d('old', 1, .4)); for (const k of [.28, .5, .72]) tap(d('so', 2, k), SOFT);   // the other stamps
  click(d('four', 3, -.08), STRONG);
  whoosh(d('next', 1, -.15), 3.9);                                          // back up the funnel, row after row
  ripple(d('next', 1, .45), 24, 2.4, 500, 800, SOFT); ripple(d('four', 4, -.2), 28, 2.3, 700, 1050, SOFT); ripple(d('two', 1, -.1), 32, 2.5, 900, 1400, SOFT);
  for (const [w, n] of [['five', 1], ['four', 4], ['four', 5]]) tap(d(w, n, -.08));
  click(d('two', 1, -.08)); click(d('eight', 2, -.08)); click(d('thirty-two', 1, -.08), STRONG);
  for (let r = 0; r < 4; r++) blip(d('every', 2, -.05 + r * .52), [520, 620, 740, 880][r], SOFT, .2);    // the marks, row by row
  blip(d('evenly', 1, -.05), 990, FULL, .25); for (let k = 0; k < 5; k++) pip(d('evenly', 1, -.05 + k * .11), 1100);   // all together; five equal steps
  whoosh(d('Now', 1, -.3), 1.4); blip(d('move', 1, -.25), 440, FULL, .2);   // out to the speaker, and it is on
}
// the-other-way (a match: it starts on the playing diagram, with its own camera move): the book's writing order, the
// Gemini card, a thud as the link breaks; into the block, its names, the static, a rising blip for each cleaning pass
// (the last two are left to the demo); into one column, the summary; out to the one decoder and down its rows
{
  const d = timesOf('the-other-way');
  whoosh(scene('the-other-way').start + .12, 1.6); tap(d('confession', 1, -.4), SOFT);
  ripple(d('writes', 1, -.1), 36, 2.4, 700, 1200, SOFT); click(d('one', 2, -.1));
  thud(d("doesn't", 1, -.05)); tap(d("doesn't", 1, .51), SOFT);          // the link breaks; the song and its Gemini card light
  whoosh(d('rival', 1, -.2), 1.5); click(d('diffusion', 1, -.05)); click(d('Lyria', 1, -.1)); blip(d('inside', 1, -.1), 740, SOFT, .16);
  ripple(d('full', 1, -.35), 22, .7, 1500, 1500); tap(d('three-minute', 1, -.1)); tap(d('static', 1, 0), SOFT);
  [['cleans', -.02], ['out', -.05], ['once', -.05], ['image', -.1]].forEach(([w, k], i) => blip(d(w, 1, k), [520, 600, 690, 790][i], FULL, .2));
  whoosh(d('comes', 1, -.45), 1.35); blip(d('comes', 1, -.03), 880, SOFT, .16);
  click(d('summaries', 1, -.02)); ripple(d('summaries', 1, .5), 16, .75, 800, 1200, SOFT);
  tap(d('codec', 1, -.05), SOFT);
  whoosh(d('So', 1, -.45), 1.5); { const t0 = d('once', 2, -.5), t1 = d('decoder', 1, -.3); if (t0 != null && t1 != null) ripple(t0, 30, t1 - t0, 600, 1000, SOFT); }
  for (let j = 0; j < 6; j++) tap(d('ready', 1, .05 + j * .2), SOFT);       // its summaries, landing as stems
  whoosh(d('decoder', 1, -.45), 1.35); ripple(d('decoder', 1, .42), 40, 2.2, 600, 1500, SOFT);
  blip(d('decoder', 1, 2.68), 990, SOFT, .25);                              // the last row whole
}

// ── chapter 8 · the-mark, the-check, the-close ──────────────────────────────────────────────────────────────────────
{
  { const d = timesOf('the-mark'), s0 = scene('the-mark').start;   // a match: its opening dive is its own camera move
    whoosh(s0 + .2, .9); whoosh(d('step', 1, .1), 1.0, SOFT);     // into the stretch, and on into its slots
    ripple(d('whole', 1, -.1), 7, .7, 500, 900, SOFT); tap(d('game', 1, 0), SOFT);   // seven numbers fan out, ×4
    ripple(d('fills', 1, -.1), 7, .5, 760, 520, SOFT);             // seven numbers drop to every fourth slot
    { const a = d('new', 1, .34), b = d('step', 2, -.06); for (let k = 0; k < 7; k++) click(a + (b - a) * k / 6, SOFT); }   // the stamp, seven even landings
    whoosh(d('So', 1, -.02), .6, SOFT);                            // the curve it should be
    for (let k = 0; k < 7; k++) pip(d('leaves', 1, .44 + k * .035), 620 + k * 40); blip(d('at', 2, .04), 740, SOFT, .16);   // the excess lifts off and joins up
    ripple(d('steady'), 18, 1.0, 520, 520, FAINT);   // the same bump at a steady rate
    whoosh(d('note', 1, -.51), .65); blip(d('note', 1, .62), 880, STRONG); blip(d('note', 1, .98), 880, SOFT); blip(d('note', 1, 1.32), 880, SOFT);   // the plate, the ripple folding into the first spike, then its next two
    whoosh(d('in', 2, -.15), 1.05); tap(d('twenty-five')); tap(d('Deezer'));
    [392, 494, 587, 740].forEach((f, q) => blip(d('every', 1, .12 + q * .62), f));   // each layer lights and sends its set
    { const a = d('evenly'), b = d('like', 1, -.1); ripple(a, 11, b - a, 940, 940, SOFT); }   // the caliper, the same gap every step
    shimmer(d('comb', 1, -.4), 1.6);
    ripple(d("They're", 1, .15), 22, 1.5, 900, 240, SOFT); }       // ×200 down to ×1
  { const d = timesOf('the-check'), s0 = scene('the-check').start;
    whoosh(s0 + .1, 1.0);
    { const a = d('average', 1, .25), b = d('slope', 1, -.55); ripple(a, 40, b - a, 300, 840, SOFT); }   // the song piles up
    shimmer(d('comb', 1, -.15), 1.8); click(d('stands'));
    whoosh(d('recorded', 1, -.12), 1.0); tap(d('never')); ripple(d('decoder', 1, -.3), 24, 1.4, 300, 640, FAINT);
    whoosh(d('simple', 1, -.3), .6, SOFT); for (let k = 0; k < 12; k++) pip(d('simple', 1, .32 + k * .042), 900); blip(d('simple', 1, .82), 880);   // the mask: red in every slit …
    whoosh(d('only', 1, -.16), .55, SOFT); for (let k = 0; k < 12; k++) pip(d('only', 1, .42 + k * .042), 420); blip(d('only', 1, .92), 240);   // … and, down on the recorded song, in none
    whoosh(d('catches', 1, -.12), .95); { const a = d('catches', 1, .95), b = d('99', 1, .2); ripple(a, 30, b - a, 700, 1300, SOFT); }
    click(d('99'), STRONG); tap(d('99', 1, 1.4), SOFT); tap(d('99', 1, 2.3), SOFT); click(d('Suno')); click(d('Oodio'));
    whoosh(d('platforms', 1, -.2), 1.1, SOFT); whoosh(d('June', 1, -.4), .95); tap(d('twenty-five')); tap(d('Velvet'));
    { const a = d('climbed', 1, -.15), b = d('million', 1, .3); ripple(a, 26, b - a, 320, 980, SOFT); } tap(d('Spotify'));
    { const a = d('We', 1, -.05), b = word('the-check', 'AI', 2, true); for (let k = 0; k < 12; k++) key(a + (b - a) * k / 12, SOFT); }   // the bio types itself
    thud(d('admitted')); tap(d('came')); click(d('Suno', 2));
    whoosh(d('busiest', 1, .3), .8); ripple(d('half', 1, -.75), 14, .7, 300, 720, SOFT); click(d('half'), STRONG); click(d('Deezer')); tap(d('made'));
    ripple(d('tags', 1, -.1), 9, .6, 720, 720);
    whoosh(d('Velvet', 2, -.08), 1.05); shimmer(d('included', 1, -.08), 1.1); thud(d('AI-generated'), STRONG); }
  { const d = timesOf('the-close'), s0 = scene('the-close').start;
    whoosh(s0 + .04, 1.0); click(d('97', 1, -.05), STRONG); ripple(d('97', 1, .12), 40, .65, 640, 300, SOFT); tap(d('97', 1, .44), SOFT);   // the opening's hundred, each to a "?"
    blip(d('us', 1, .13), 440, FULL, .2); tap(d("can't", 1, .28), SOFT);
    whoosh(d('technology', 1, -.1), .6, SOFT); ripple(d('technology', 1, .42), 20, .76, 700, 1300, SOFT); click(d('getting', 1, .02), STRONG); tap(d('sharper', 1, .13), SOFT);   // the detector's hundred: 99 caught
    whoosh(d('Yet', 1, -.1), 1.0); { const a = d('Yet', 1, 1.0), b = d('recipe', 1, -.1); ripple(a, 28, b - a, 420, 760, FAINT); }   // tokens written, the song filling
    click(d('nine')); click(d('nine', 2)); click(d('thirty-six')); ripple(d('thirty-six', 1, .1), 20, .9, 620, 980, SOFT);
    blip(d('decoder')); whoosh(d('decoder', 1, -.2), .5, SOFT); shimmer(d('quietly', 1, -.05), 1.5); tap(d('signing')); ripple(d('signing', 1, -.02), 14, .86, 900, 1200, SOFT); }  // its spikes come out, turn upright, and the song is signed
}

// ── scene starts (rule 3): a whoosh under every pan between scenes, none where a scene enters on a match or a
// cross-dissolve. The pan lasts 0.95 s from the scene's start (PAN in app.js).
for (const S of TL.scenes.slice(1)) if (panned(S.id)) whoosh(S.start - .08, 1.05);

// ── the check (rule 5): what is keyed, scene by scene, and what breaks the rules ──
{
  const KINDS = Object.keys(LV), hits = new Set(['tap', 'click', 'blip', 'thud']), sceneOf = t => TL.scenes.findLast(S => t >= S.start - .3) ?? TL.scenes[0];
  console.log(`effects keyed (${EV.length}), per scene: ${KINDS.join(' ')} · the longest stretch with no sound`);
  for (const S of TL.scenes) {
    const ev = EV.filter(e => sceneOf(e.t) === S).sort((a, b) => a.t - b.t);
    let quiet = 0, from = S.start, edge = S.start;
    for (const e of [...ev, { t: S.end, len: 0 }]) { if (e.t - edge > quiet) { quiet = e.t - edge; from = edge; } edge = Math.max(edge, e.t + e.len); }
    console.log(`  ${S.id.padEnd(18)} ${(ENTER[S.id] ?? 'right').padEnd(6)} ${KINDS.map(k => String(ev.filter(e => e.kind === k).length || '·').padStart(k.length)).join(' ')} · ${quiet.toFixed(1).padStart(4)} s from ${from.toFixed(1)}`);
  }
  const warn = [], at = e => `${e.t.toFixed(2)} s (${sceneOf(e.t).id})`;
  const H = EV.filter(e => hits.has(e.kind) && e.k.step >= 1).sort((a, b) => a.t - b.t);
  for (let i = 0, skip = -1; i < H.length; i++) { if (H[i].t < skip) continue; const n = H.filter(e => e.t >= H[i].t && e.t < H[i].t + 1).length; if (n > 6) { warn.push(`${n} taps, clicks, blips or thuds at FULL or STRONG in the second from ${at(H[i])}: make it a ripple, pips, or SOFT`); skip = H[i].t + 1; } }
  const Wh = EV.filter(e => e.kind === 'whoosh').sort((a, b) => a.t - b.t);
  for (let i = 0; i < Wh.length; i++) for (let j = i + 1; j < Wh.length && Wh[j].t < Wh[i].t + Wh[i].len; j++) { const o = Math.min(Wh[i].t + Wh[i].len, Wh[j].t + Wh[j].len) - Wh[j].t; if (o > .4) warn.push(`two whooshes overlap for ${o.toFixed(1)} s at ${at(Wh[j])}: one move, one whoosh`); }
  const St = EV.filter(e => e.k === STRONG).sort((a, b) => a.t - b.t);
  for (let i = 1; i < St.length; i++) if (St[i].t - St[i - 1].t < .25) warn.push(`two STRONG sounds ${(St[i].t - St[i - 1].t).toFixed(2)} s apart at ${at(St[i])}`);
  // --check <scene id>: that scene's sounds in order, each with the word being said as it starts
  const Sx = process.argv.includes('--check') && TL.scenes.find(S => S.id === process.argv[process.argv.indexOf('--check') + 1]);
  if (Sx) for (const e of EV.filter(e => sceneOf(e.t) === Sx).sort((a, b) => a.t - b.t)) {
    const on = Sx.words.find(w => e.t >= w[1] && e.t <= w[2]), next = Sx.words.find(w => w[1] > e.t), prev = Sx.words.findLast(w => w[2] < e.t);
    console.log(`    ${e.t.toFixed(2).padStart(7)}  ${e.kind.padEnd(7)} ${e.k.name.padEnd(6)} ${e.len.toFixed(2)} s  ${on ? `on "${on[0]}"` : `${prev ? `${(e.t - prev[2]).toFixed(2)} s after "${prev[0]}"` : 'before the first word'}${next ? `, ${(next[1] - e.t).toFixed(2)} s before "${next[0]}"` : ''}`}`);
  }
  for (const w of warn) console.warn('  ! ' + w);
  // what each kind's level comes to: its peak in the effects track, alone
  const n0 = EV.length, peakOf = f => { DEST = new Float32Array(SR * 3); f(); let p = 0; for (const v of DEST) p = Math.max(p, Math.abs(v)); DEST = buf; return (20 * Math.log10(p)).toFixed(0); };
  const one = { key: () => key(.1), tap: () => tap(.1), click: () => click(.1), blip: () => blip(.1), thud: () => thud(.1), ripple: () => ripple(.1, 20, 1), pip: () => pip(.1), whoosh: () => whoosh(.1, 1.5), shimmer: () => shimmer(.1) };
  console.log(`levels (peak of one sound at FULL, dB in the effects track; the mix plays the track ${FOLEY_GAIN >= 0 ? '+' : ''}${FOLEY_GAIN} dB on the music bus): ${KINDS.map(k => `${k} ${peakOf(one[k])}`).join(', ')}`);
  EV.length = n0;
}
if (process.argv.includes('--check')) process.exit(0);   // keys and warnings only: nothing is written

// ── write the foley track ──
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(buf[i]));
const pcm = Buffer.alloc(N * 2); for (let i = 0; i < N; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(buf[i] * 32767))), i * 2);
const raw = path.join(OUT, 'schematic-foley.raw'); writeFileSync(raw, pcm);
const ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
ff(['-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', raw, '-b:a', '160k', path.join(OUT, 'schematic-foley.mp3')]);
execFileSync('rm', [raw]);

// ── the three audio demos ──
const song = path.join(ROOT, 'renders/sound', BOARD, SONG);
const g3 = gapAfter('the-other-way', 'generator');
const at0 = 61.2;   // a sung moment of the first chorus
// Chapter 3's two: our lullaby through MusicGen's own codec (facebook/encodec_32khz run on song 58.5–66.5 s;
// renders/sound/ai-music/encodec: chorus-1 = decoded from table 1 only, chorus-4 = from all four). The same passage
// from song 60.0 s both times: 3.5 s of table 1 alone in the pause after "…first-table tokens alone." (demo-rough),
// then 5 s in the pause after "Now hear all four." that start on table 1 and cross to all four at 2 s (demo-full).
// The four-table render is 2.9 dB louder than table 1's: it is turned down to match, so only the sound changes.
const ENCD = path.join(ROOT, 'renders/sound/ai-music/encodec'), ENC0 = 58.5, PASS = 60.0, D1 = 3.5, D2 = 5, SW2 = 2;
const enc = n => path.join(ENCD, `chorus-${n}.wav`), po = PASS - ENC0;
const g1 = gapAfter('leftovers', 'alone'), G2 = gapAfter('leftovers', 'four', 3);
ff(['-ss', String(po), '-t', String(D1), '-i', enc(1), '-af', `afade=t=in:d=0.03,afade=t=out:st=${D1 - .12}:d=0.12`, path.join(OUT, 'demo-rough.mp3')]);
ff(['-i', enc(1), '-i', enc(4), '-filter_complex', `[0:a]atrim=${po}:${po + SW2 + .25},asetpts=PTS-STARTPTS[a];[1:a]atrim=${po + SW2}:${po + D2},asetpts=PTS-STARTPTS,volume=0.72[b];[a][b]acrossfade=d=0.25,afade=t=in:d=0.03,afade=t=out:st=${D2 - .15}:d=0.15`, path.join(OUT, 'demo-full.mp3')]);
// ... and the pictures chapter 3 draws from them, into encodec.js next to spectrum.json: the real spectrograms of the
// two renders over that passage (64 mel bands 40 Hz–12 kHz, 60 frames a second, 0..255 on the original's loudness
// scale); the slice the chapter follows (its 640 real values at 32 kHz, song 60.5 s); the 1 ms sliver the-codec zooms
// into (its real 44 values at 44.1 kHz and 32 at 32 kHz, song 60.194 s: a crest).
{
  const SRE = 32000, NF = 1024, RATE = 60, BANDS = 64, SLICE_AT = 60.5, SLIVER_AT = 60.1938;
  // (seeking on the output: seeking the input pads the resampler with silence)
  const pcmOf = (file, ar, ss = null, dur = null) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...(ss != null ? ['-ss', String(ss)] : []), ...(dur ? ['-t', String(dur)] : []), '-ac', '1', '-ar', String(ar), '-f', 'f32le', '-'], { maxBuffer: 64 << 20 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const hann = Float32Array.from({ length: NF }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (NF - 1)));
  const rev = new Uint32Array(NF); for (let i = 0; i < NF; i++) { let r = 0; for (let b = 0; b < 10; b++) r |= ((i >> b) & 1) << (9 - b); rev[i] = r; }
  const fft = (re, im) => {
    for (let i = 0; i < NF; i++) if (rev[i] > i) { const j = rev[i]; [re[i], re[j]] = [re[j], re[i]]; }
    for (let s = 2; s <= NF; s <<= 1) { const h = s >> 1; for (let i = 0; i < NF; i += s) for (let k = 0; k < h; k++) { const a = -2 * Math.PI * k / s, c = Math.cos(a), sn = Math.sin(a), p = i + k, q = p + h; const tr = re[q] * c - im[q] * sn, ti = re[q] * sn + im[q] * c; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; } }
  };
  const mel = hz => 2595 * Math.log10(1 + hz / 700), inv = m => 700 * (10 ** (m / 2595) - 1);
  const edges = Array.from({ length: BANDS + 2 }, (_, i) => inv(mel(40) + (mel(12000) - mel(40)) * i / (BANDS + 1)) / (SRE / NF));
  const specOf = f => {
    const frames = D2 * RATE, out = new Float32Array(frames * BANDS), re = new Float32Array(NF), im = new Float32Array(NF);
    for (let fr = 0; fr < frames; fr++) {
      const o = Math.round((po + fr / RATE) * SRE - NF / 2); for (let i = 0; i < NF; i++) { re[i] = (f[o + i] ?? 0) * hann[i]; im[i] = 0; }
      fft(re, im);
      for (let b = 0; b < BANDS; b++) { const lo = edges[b], mid = edges[b + 1], hi = edges[b + 2]; let sum = 0; for (let k = Math.floor(lo); k <= Math.ceil(hi) && k < NF / 2; k++) { const w = k < mid ? (k - lo) / (mid - lo) : (hi - k) / (hi - mid); if (w > 0) sum += w * (re[k] * re[k] + im[k] * im[k]); } out[fr * BANDS + b] = 10 * Math.log10(sum + 1e-9); }
    }
    return out;
  };
  const so = specOf(pcmOf(path.join(ENCD, 'chorus-orig.wav'), SRE)), top = Float32Array.from(so).sort()[Math.floor(so.length * .998)], floor = top - 60;
  const bytes = f => Buffer.from(Uint8Array.from(specOf(pcmOf(f, SRE)), v => Math.max(0, Math.min(255, Math.round((v - floor) / (top - floor) * 255))))).toString('base64');
  const peak = (...a) => Math.max(...a.flatMap(x => Array.from(x, Math.abs)));
  const i8 = (a, pk) => Buffer.from(Int8Array.from(a, v => Math.round(Math.max(-1, Math.min(1, v / pk)) * 127)).buffer).toString('base64');
  const sl = pcmOf(song, SRE, SLICE_AT, .05).slice(0, 640), s44 = pcmOf(song, 44100, SLIVER_AT, .01).slice(0, 44), s32 = pcmOf(song, SRE, SLIVER_AT, .01).slice(0, 32), pk = peak(s44, s32);
  const data = { passage: { from: PASS, len: D2, rate: RATE, bands: BANDS, one: bytes(enc(1)), four: bytes(enc(4)) }, slice: { at: SLICE_AT, v: i8(sl, peak(sl)) }, sliver: { at: SLIVER_AT, s44: i8(s44, pk), s32: i8(s32, pk) } };
  writeFileSync(path.join(HERE, 'encodec.js'), `// Chapter 3's real audio pictures, written by make-sound.mjs (do not edit): spectrograms of our lullaby through\n// MusicGen's codec from one table and from four (frame-major, low band first), the slice's 640 values, the 1 ms sliver.\nexport default ${JSON.stringify(data)};\n`);
}
// diffusion: static that clears into a second of the melody
const DD = 2.0;
ff(['-ss', String(at0), '-t', String(DD), '-i', song, '-f', 'lavfi', '-t', String(DD), '-i', 'anoisesrc=color=white:amplitude=0.5:seed=3',
  '-filter_complex', `[0:a]volume='min(1,max(0,(t-0.35)/1.0))':eval=frame[a];[1:a]volume='0.55*max(0,1-t/1.25)':eval=frame[n];[a][n]amix=inputs=2:normalize=0,afade=t=in:d=0.04,afade=t=out:st=${DD - .15}:d=0.15`, path.join(OUT, 'demo-denoise.mp3')]);

// ── the recordings the codec learns from (how-it-learns) ──
// Five real recordings (Apple's royalty-free loops; 3 s excerpts kept in renders/sound/ai-music/clips). The guitar as it
// is, then as the mess the first copy is, then four more while the count runs, then the guitar again, clean. The picture
// switches at the same moments (clipAt in scenes/ch3.js), drawn from clips.js.
const LOOPS = '/Library/Audio/Apple Loops/Apple', CLIPDIR = path.join(ROOT, 'renders/sound/ai-music/clips');
const CLIPS = [['guitar', '07 Chillwave/Chill Chords Acoustic Guitar', 0], ['drums', 'Apple Loops for GarageBand/Latin Danza Drumset 01', 0], ['piano', '04 Modern RnB/Breathless Piano', 0], ['violin', 'Apple Loops for GarageBand/Orchestra Strings 27', 0], ['bass', 'Apple Loops for GarageBand/Upright Funk Bass 04', 0]];
let learn = null;
{
  execFileSync('mkdir', ['-p', CLIPDIR]);
  const LEN = 3, pcm = CLIPS.map(([kind, file, ss]) => {
    const wav = path.join(CLIPDIR, `${kind}.wav`); if (!existsSync(wav)) ff(['-ss', String(ss), '-t', String(LEN), '-i', path.join(LOOPS, `${file}.caf`), '-ac', '1', '-ar', String(SR), wav]);
    const b = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }), v = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    let on = v.findIndex(x => Math.abs(x) > .02); if (on < 0) on = 0; const w = v.slice(on); let s = 0; for (const x of w) s += x * x; const k = .11 / Math.sqrt(s / w.length); return w.map(x => Math.tanh(x * k));
  });
  const i8 = a => { let pk = 1e-6; for (const x of a) pk = Math.max(pk, Math.abs(x)); return Buffer.from(Int8Array.from(a, v => Math.round(v / pk * 127)).buffer).toString('base64'); };
  const pics = pcm.map((v, k) => {
    // 257 points of the wave over 45–120 ms (low-passed; about 15 swings each), and the loudness of 1.6 s in 26 bars
    const o = Math.round(.06 * SR), lp = Float32Array.from(v); for (let q = 0; q < 2; q++) for (let i = 1; i < lp.length; i++) lp[i] = lp[i - 1] + .12 * (lp[i] - lp[i - 1]);
    const wave = Array.from({ length: 257 }, (_, j) => lp[o + Math.round(j / 256 * ({ piano: .045, violin: .07 }[CLIPS[k][0]] ?? .12) * SR)] ?? 0), n = Math.round(1.6 * SR / 26);
    const env = Array.from({ length: 26 }, (_, j) => { let s = 0; for (let i = j * n; i < (j + 1) * n; i++) s += (v[i] ?? 0) ** 2; return Math.sqrt(s / n); });
    return { kind: CLIPS[k][0], wave: i8(wave), env: i8(env) };
  });
  writeFileSync(path.join(HERE, 'clips.js'), `// The five recordings how-it-learns shows, written by make-sound.mjs (do not edit).\nexport default ${JSON.stringify(pics)};\n`);
  const h = (w, n = 1) => word('how-it-learns', w, n), c0 = h('clip') - .1, m0 = h('first') - .05, mm = h('Millions'), c2 = h('copy', 2), step = (c2 - .3 - mm) / 4, cEnd = h('Keep') + .2;
  const L = Math.ceil((cEnd - c0) * SR), out = new Float32Array(L);
  const put = (v, at, len, f = x => x) => { const i0 = Math.round((at - c0) * SR), n = Math.min(v.length, Math.round(len * SR)); for (let i = 0; i < n; i++) if (i0 + i >= 0 && i0 + i < L) out[i0 + i] += f(v[i], i) * Math.min(1, i / 400, (n - i) / (.25 * SR)); };
  put(pcm[0], c0, 2.6);
  let hold = 0; put(pcm[0], m0, 2.0, (x, i) => { if (i % 14 === 0) hold = Math.round(x * 5) / 5; return .45 * hold + .16 * (rnd() * 2 - 1) * (.35 + Math.min(1, Math.abs(x) * 6)); });
  for (let k = 1; k < 5; k++) put(pcm[k], mm + (k - 1) * step, step + .12);
  put(pcm[0], mm + 4 * step, 2.8);
  const pcmB = Buffer.alloc(L * 2); for (let i = 0; i < L; i++) pcmB.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(out[i] * 32767))), i * 2);
  const rw = path.join(OUT, 'learn.raw'); writeFileSync(rw, pcmB); ff(['-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', rw, '-b:a', '192k', path.join(OUT, 'learn-clips.mp3')]); execFileSync('rm', [rw]);
  learn = { at: c0, len: L / SR, spans: [[c0 - .4, c0 + 2.6], [m0 - .4, m0 + 2], [mm - .4, cEnd]] };
}

// ── the levels of the mix ──
// The voice sets the level of the whole video. Every clip gets its own gain (the board's edit.clips[id].gain) that
// brings it to VOICE_CLIP LUFS, so sentences spoken on different days sit at one level. A clip is never raised past
// VOICE_PEAK (its true peak): the app plays the mix with no limiter, and a louder peak would clip there; with the bed
// on top the mix then stays at −1 dBTP. A clip alone reads 3 dB lower than in the mix (one channel against two), so
// −17.5 a clip is about −14.8 LUFS for the video (the clips their peaks hold lower pull it down a little). Closer to
// −14 needs a limiter on the voice, which the mixer does not have: do not chase it with VOICE_CLIP.
// Every music cue then moves with the voice by MIX_TRIM, so the bed, the demos and the effects keep the distance to
// the voice that their gains below were set at (when the middle clip sat at VOICE_WAS). Loudness is measured once per
// file (renders/sound/<board>/voice-levels.json remembers it).
const VOICE_CLIP = -17.5, VOICE_PEAK = -1.2, VOICE_WAS = -18.5, r1 = v => Math.round(v * 10) / 10;
const VOICE = (() => {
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
})();
const MIX_TRIM = VOICE.trim;

// ── the board's music cues ──
const cue = (id, asset, start, end, o = {}) => ({ id, asset, start: r3(start), end: r3(end), srcIn: 0, fadeIn: .05, fadeOut: .3, duck: false, ...o, gain: r1((o.gain ?? 0) + MIX_TRIM) });
const music = [
  cue('s01-chorus', SONG, CUE1, scene('our-song').end, { srcIn: CHORUS1, gain: 8, fadeIn: .08, fadeOut: .5 }),
  cue('s19-chorus', SONG, CUE2, scene('back-to-sound').end, { srcIn: CHORUS2, gain: 8, fadeIn: .08, fadeOut: .45 }),
  cue('foley', 'music/schematic-foley.mp3', 0, TL.duration, { gain: FOLEY_GAIN, fadeIn: 0, fadeOut: 0 }),
];
// chapter 2: one half-second note alone in the pause after "half a second", and the chorus alone in the pause after
// "…we first hear it." Both used to play under the words, where nobody could hear them (the creator's comment 13): an
// excerpt plays only in a pause of its own, at the excerpts' level, with the bed out and 0.3 s of quiet before it.
if (NOTE_AT != null) { music.push(cue('ch2-note', SONG, NOTE_AT, NOTE_AT + .5, { srcIn: 124.124, gain: 9, fadeIn: .02, fadeOut: .08 })); solo(NOTE_AT - .5, NOTE_AT + .9); }
if (HOOK_AT != null) { music.push(cue('ch2-chorus-hook', SONG, HOOK_AT, HOOK_AT + HOOK_LEN, { srcIn: CHORUS1, gain: 8, fadeIn: .08, fadeOut: .5 })); solo(HOOK_AT - .7, HOOK_AT + HOOK_LEN - .3); }
// chapter 5: the lullaby heard alone in two pauses, each starting 0.12 s after the last word before the pause (the
// scenes draw from the same moment). cross-attention's pause after "…wheel." plays song 142.90–145.90, a passage 4 dB
// quieter than the choruses with peaks as high, so it gets 2 dB more than they do and sits 2 LU under them;
// the-voice's closing pause plays song 136.60–140.00 at the choruses' level.
{ const pauseAfter = (id, w, min) => { for (let n = 1; n < 9; n++) { const g = gapAfter(id, w, n, min); if (g) return g; } return null; };
  const V = scene('the-voice'), a = pauseAfter('cross-attention', 'wheel', 2), b = [V.words.at(-1)[2], V.end];
  const play = (id, [from, until], len, srcIn, gain) => { const t = from + .12, e = Math.min(t + len, until);
    if (e < t + len - .05) console.warn(`  (${id}: the pause is ${(until - from).toFixed(2)} s, the excerpt needs ${(len + .12).toFixed(2)}: it is cut short)`);
    music.push(cue(id, SONG, t, e, { srcIn, gain, fadeIn: .08, fadeOut: .45 })); solo(t - .7, e - .3); };
  if (a) play('s14-song', a, 3.0, 142.9, 10); else console.warn('  (cross-attention: no pause after "wheel": its song excerpt is not placed)');
  play('s15-song', b, 3.4, 136.6, 8); }
if (g1) music.push(cue('demo-rough', 'music/demo-rough.mp3', g1[0] + .1, g1[0] + .1 + D1, { gain: 7, fadeOut: .1 }));
if (G2) music.push(cue('demo-full', 'music/demo-full.mp3', G2[0] + .1, G2[0] + .1 + D2, { gain: 7, fadeOut: .1 }));
if (g3) music.push(cue('demo-denoise', 'music/demo-denoise.mp3', g3[0] + .1, g3[0] + .1 + DD, { gain: 6, fadeOut: .1 }));
if (learn) music.push(cue('learn-clips', 'music/learn-clips.mp3', learn.at, learn.at + learn.len, { gain: 2.5, fadeIn: 0, fadeOut: .1 }));
// the underscore: the drumless grunge-lullaby bed (chosen by the creator 2026-12-20), about 21 dB under the voice, never
// ducked (no cue ducks: nothing pumps). It leaves for everything that is itself music: the two lullaby excerpts, the
// chorus hook of chapter 2, the three demos, the recordings the codec learns from and whatever a chapter gave solo().
// It always leaves and returns on a fade (BED_OUT, BED_IN), is out 0.7 s before an excerpt starts, and does not come
// back for a stretch shorter than BED_MIN: a few seconds of bed between two demos sounds like a mistake.
// The lullaby itself takes over under the close and rises for the end card.
const BED_SRC = 'music/mxwlwl0tt04.wav', BED = 'music/bed-level.wav', BED_LEN = 370, BED_XF = 3, BED_GAIN = -5.5, BED_IN = 1.2, BED_OUT = .9, BED_MIN = 6, st = id => scene(id).start;
// The bed as the mix plays it (bed-level.wav), made from the creator's file. That file is a whole song, not a loop: its
// last 85 s are 4 to 5 dB louder than the rest (under the voice that read as the bed swelling through chapter 4), and
// it ends on a 9 s fade into silence (a hole in the music at 6:11 to 6:20, then a hard restart). Here its level is
// ridden flat by a slow fader (each second against the 13 s around it, at most 6 dB down or 2 dB up) and its end is
// laid over its beginning (BED_XF s, equal power, taken before its fade-out starts at BED_LEN), so it goes round under
// the whole video at one level. Made again only when the creator's file or these numbers change.
{
  const src = path.join(ROOT, 'renders/sound', BOARD, BED_SRC), out = path.join(ROOT, 'renders/sound', BOARD, BED), side = out + '.json';
  const s = statSync(src), key = JSON.stringify([s.size, Math.round(s.mtimeMs), BED_LEN, BED_XF, 'v1']);
  if (!existsSync(out) || !existsSync(side) || readFileSync(side, 'utf8') !== key) {
    const R = 44100, raw = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-ac', '2', '-ar', String(R), '-f', 'f32le', '-'], { maxBuffer: 512 << 20 });
    const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), nL = BED_LEN, nX = BED_XF * R;
    if (x.length / 2 < (nL + BED_XF) * R) throw new Error(`${BED_SRC} is shorter than BED_LEN + BED_XF`);
    const pw = Array.from({ length: nL }, (_, b) => { let q = 0; for (let i = b * R * 2; i < (b + 1) * R * 2; i++) q += x[i] * x[i]; return q / (R * 2); });
    const avg = (a, b, w) => { let q = 0, n = 0; for (let k = Math.max(0, b - w); k <= Math.min(nL - 1, b + w); k++) { q += a[k]; n++; } return q / n; };
    const lvl = pw.map((_, b) => 10 * Math.log10(avg(pw, b, 6) + 1e-12)), ref = [...lvl].sort((p, q) => p - q)[nL >> 1];
    const g0 = lvl.map(l => Math.max(-6, Math.min(2, ref - l))), gdb = g0.map((_, b) => avg(g0, b, 3));
    const gainAt = i => { const p = Math.max(0, Math.min(nL - 1, i / R - .5)), k = Math.floor(p), f = p - k; return 10 ** ((gdb[k] + (gdb[Math.min(nL - 1, k + 1)] - gdb[k]) * f) / 20); };
    const y = new Float32Array(nL * R * 2), gEnd = gainAt(nL * R);
    for (let i = 0; i < nL * R; i++) {
      const g = gainAt(i); let l = x[i * 2] * g, r = x[i * 2 + 1] * g;
      if (i < nX) { const u = i / nX, a = Math.sin(u * Math.PI / 2), b = Math.cos(u * Math.PI / 2), j = nL * R + i; l = l * a + x[j * 2] * gEnd * b; r = r * a + x[j * 2 + 1] * gEnd * b; }
      y[i * 2] = l; y[i * 2 + 1] = r;
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(R), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', out], { input: Buffer.from(y.buffer) });
    writeFileSync(side, key);
    console.log(`bed-level.wav: the bed ridden ${Math.min(...gdb).toFixed(1)} … +${Math.max(...gdb).toFixed(1)} dB to one level, joined into a ${BED_LEN} s loop`);
  }
}
const endWord = scene('the-close').words.at(-1)[2];
const gaps = [[CUE1 - .7, scene('our-song').end - .3], [CUE2 - .7, scene('back-to-sound').end - .3], 
  g1 && [g1[0] - .1, g1[0] + D1 + .3], G2 && [G2[0] - .1, G2[0] + D2 + .3], g3 && [g3[0] - .1, g3[0] + DD + .3], ...(learn ? learn.spans : []), ...SOLO].filter(Boolean).sort((a, b) => a[0] - b[0]);
{ let from = 0, n = 0; const lapEnd = x => (Math.floor((x + BED_XF + 1e-6) / BED_LEN) + 1) * BED_LEN - BED_XF;
  const lay = (a, b) => {   // the loop carries on where it was, so a gap sounds like the bed dipping out
    // a stretch never starts or ends closer to the loop's join than its own fade: it moves onto the join instead
    if (lapEnd(a) - a < BED_IN + .1) a = lapEnd(a);
    if (b - (lapEnd(b - 1e-3) - BED_LEN) < BED_OUT + .1) b = lapEnd(b - 1e-3) - BED_LEN;
    if (b - a < BED_MIN) return;
    // the video starts BED_XF into the loop file (its first seconds hold the join), and a lap ends where the file does
    for (let x = a; x < b - .01;) { const lap = Math.floor((x + BED_XF + 1e-6) / BED_LEN), src = Math.max(0, x + BED_XF - lap * BED_LEN), e = Math.min(b, (lap + 1) * BED_LEN - BED_XF); music.push(cue(`bed-${++n}`, BED, x, e, { srcIn: r3(src), gain: BED_GAIN, fadeIn: x === a ? BED_IN : 0, fadeOut: e === b ? BED_OUT : 0 })); x = e; } };
  for (const [a, b] of gaps) { lay(from, a); from = Math.max(from, b); } lay(from, st('the-close') + 1.5); }
// The close: the bed crosses into the lullaby itself, from the song's 4th second, half a second before the scene. The
// song's bare intro is 8 dB quieter than its band, so it plays 8 dB higher (at the bed's level, or the music would
// all but vanish for six seconds); the levels switch in the song's own pause before the band comes in (BAND_IN).
// The song then runs on unbroken into the end card, where it rises to about 2.5 LU under the voice (it was 5 under,
// while the two chorus excerpts play at the voice's level: the video ended on a drop).
{ const SONG_IN = 4, BAND_IN = 11.2, c0 = st('the-close') - .5, tBand = c0 + BAND_IN - .25 - SONG_IN, at = t => r3(SONG_IN + t - c0);
  if (tBand < endWord - 1) music.push(cue('close-intro', SONG, c0, tBand + .1, { srcIn: SONG_IN, gain: -6, fadeIn: 2.5, fadeOut: .1 }), cue('close-lullaby', SONG, tBand, endWord + .7, { srcIn: at(tBand), gain: -14, fadeIn: .05, fadeOut: .7 }));
  else music.push(cue('close-lullaby', SONG, c0, endWord + .7, { srcIn: SONG_IN, gain: -6, fadeIn: 2.5, fadeOut: .7 }));
  music.push(cue('end-lullaby', SONG, endWord, TL.duration, { srcIn: at(endWord), gain: 7.5, fadeIn: .7, fadeOut: 1.6 })); }

// The app and the export play only files listed in the sound library: everything made here is registered in it, and
// `built` moves so an open app fetches the new files.
{ const mp = path.join(ROOT, 'renders/sound', BOARD, 'manifest.json'), man = JSON.parse(readFileSync(mp, 'utf8')), now = Date.now();
  const NAMES = { 'schematic-foley': 'Effects track (taps, blips, whooshes)', 'demo-rough': 'Demo: lullaby from table 1 only', 'demo-full': 'Demo: table 1, then all four', 'demo-denoise': 'Demo: static clearing into the lullaby', 'learn-clips': 'The recordings the codec learns from' };
  for (const [k, prompt] of Object.entries(NAMES)) { const file = `music/${k}.mp3`; if (!existsSync(path.join(ROOT, 'renders/sound', BOARD, file))) continue; man.library = man.library.filter(x => x.file !== file); man.library.push({ file, prompt, model: 'make-sound.mjs', built: now }); }
  man.library = man.library.filter(x => x.file !== BED); man.library.push({ file: BED, prompt: `The bed at one level, as a loop (made from ${BED_SRC})`, model: 'make-sound.mjs', built: now });
  man.built = now; writeFileSync(mp, JSON.stringify(man, null, 1));
  const missing = [...new Set(music.map(m => m.asset))].filter(f => !man.library.some(x => x.file === f)); if (missing.length) throw new Error('not in the sound library, would be silent: ' + missing.join(', ')); }

const bp = path.join(ROOT, 'storyboards', `${BOARD}.json`), board = JSON.parse(readFileSync(bp, 'utf8'));
// the music cues, and each voice clip's level (a clip's other edits in the app, its trims and pauses, are kept)
board.edit = { ...(board.edit ?? { version: 1 }), music, clips: { ...(board.edit?.clips ?? {}), ...Object.fromEntries(Object.entries(VOICE.gains).map(([id, gain]) => [id, { ...(board.edit?.clips?.[id] ?? {}), gain }])) } };
writeFileSync(bp, JSON.stringify(board, null, 1));
console.log(`foley peak ${peak.toFixed(2)} · ${music.length} cues: ${music.map(m => m.id).join(', ')}`);
// the cue times the scenes draw from (a demo whose pause is not in the narration keeps its old time, with a warning)
{ const cf = path.join(HERE, 'scenes/common.js'); let c = readFileSync(cf, 'utf8');
  const set = { CUE1, CUE2, DEMO_ROUGH: g1 && r3(g1[0] + .1), DEMO_FULL: G2 && r3(G2[0] + .1), DEMO_NOISE: g3 && r3(g3[0] + .1), NOTE_AT, HOOK_AT };
  for (const [k, v] of Object.entries(set)) { if (v == null) { console.warn(`  (no pause in the narration for ${k}: its demo is not placed, scenes/common.js keeps the old time)`); continue; } c = c.replace(new RegExp(`\\b${k} = [\\d.]+`), `${k} = ${v}`); }
  writeFileSync(cf, c);
  console.log('common.js: ' + Object.entries(set).map(([k, v]) => `${k} = ${v}`).join(', ')); }
