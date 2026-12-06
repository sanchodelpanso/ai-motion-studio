// The recut's music (docs/buffett2/plan.md, "Sound"): a bed per act, made by scripts/buffett2/sound-gen.mjs, cut on the
// words. The cold open's tense pulse dies dead on "never" and comes back with the $178B tank; it stops dead before his
// 2017 clip and starts again on the cut to 1 December 2026. Act 1's driving groove (dipped under his 2000 clip) cuts out
// on "Wait"; Act 2 is a dark cello drone until the groove slams back in on "$178 billion"; it runs through the mill and
// stops dead before his 2010 clip. The drone again under the black hole; a bright beat from Munger; the groove again
// when the pipe lights up, dead on the cut to Omaha (the trading floor's noise is an effect, sfx.mjs). The heartbeat
// build under "painfully slow"; a grounded pulse for Act 5; warm piano from "autopilot", low under his teaching clip;
// one piano chord on "Wednesday"; the warm piano back, soft, under the end (in memory, then like and subscribe:
// ending.mjs), fading out into the black.
// Times come from the board's word times, so after a re-voice run this again.
//   node scripts/buffett2/music-cues.mjs           prints the cues
//   node scripts/buffett2/music-cues.mjs --write   puts them, the music bus and the duck in the board's cut
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { board, libraryTrack, ops, GEN, BOARD } from './sound-kit.mjs';
import { ending } from './ending.mjs';

// the take of each bed (picked by evenness and no dropouts), where it is used, its loudness target before the bus
const BEDS = {
  open: { take: 'open-11', lufs: -20 }, loophole: { take: 'loophole-22', lufs: -20 }, catch: { take: 'catch-31', lufs: -21 },
  pivot: { take: 'pivot-41', lufs: -20 }, slow: { take: 'slow-51', lufs: -20.5 }, printer: { take: 'printer-62', lufs: -20.5 },
  end: { take: 'end-72', lufs: -20 }, chord: { take: 'chord-81', lufs: -22 },
};
const MUSIC_BUS = -4, DUCK = -5, DEAD = .06;

const B = await board(), { at, pause, t, clips } = B;
const E = ending(B.at('autopilot', 'wednesday') - B.t('autopilot', 0), B.L('autopilot')), black = B.t('autopilot', E.black1);

/** the loudness of a stretch of a file */
function segLufs(file, a, b) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(a), '-t', String(Math.max(.5, b - a)), '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  return Number([...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS\n/g)].at(-1)?.[1]);
}

// [id, bed, start, end, srcIn (at start, before any crossfade), options]
const plan = [];
const cue = (id, bed, start, end, srcIn, o = {}) => plan.push({ id, bed, start: +start.toFixed(3), end: +end.toFixed(3), srcIn, ...o });

// the cold open: dead on "never"; back with the tank (and a sub drop, sfx.mjs); dead before the 2017 clip; back on 1 December
const never = at('myth', 'never'), tank = at('prediction', 'legal') + .1, pre = pause('prediction', 'p0203'), dec = t('the-day-after', 0), act1 = t('time-backwards', 0);
cue('m-open-1', 'open', 0, never, 0, { fadeIn: .3, fadeOut: DEAD });
cue('m-open-2', 'open', tank, pre, tank, { fadeOut: DEAD });
cue('m-open-3', 'open', dec, act1, dec, { fadeOut: .3 });
// Act 1: the groove kicks in; low under his 2000 clip; cut out on "Wait"
const [f0, f1] = clips.float, act2 = t('loaded-gun', 0);
cue('m-loop-1', 'loophole', act1, f0 - .6, 0, { fadeIn: .05 });
cue('m-loop-1d', 'loophole', f0 - .6, f1 + .3, f0 - .6 - act1, { dip: -10.5, crossfade: 1.2, duck: false });
cue('m-loop-1e', 'loophole', f1 + .3, act2, f1 + .3 - act1, { crossfade: 1.2, fadeOut: DEAD });
// Act 2: the drone until "$178 billion", where the groove slams back in (its louder second half); dead before the 2010 clip
const slam = at('tank-after-tank', 'hundred') - .05, mill = pause('spite', 'p1204');
cue('m-catch-1', 'catch', act2, slam, .5, { fadeIn: 1, fadeOut: .1 });
cue('m-loop-2', 'loophole', slam, mill, 66, { fadeOut: DEAD });
// the black hole: the drone, lower; Munger: the bright beat; the pipe lights up: the groove, dead on the cut to Omaha
const hole = t('black-hole', 0), munger = t('munger', 0), pipe = at('the-circuit', 'aim') - .05, omaha = clips['in-public'][0] - .3;
cue('m-catch-2', 'catch', hole, munger, 20, { gainAdd: -3, fadeIn: .2 });
cue('m-pivot', 'pivot', munger, pipe, .5, { crossfade: .4 });
cue('m-loop-3', 'loophole', pipe, omaha, 30, { crossfade: .3, fadeOut: DEAD });
// Act 4: after his 1985 clip, the heartbeat build; Act 5: the grounded pulse
const slow = t('slow', 0), panic = t('the-panic', 0), auto = pause('autopilot', 'p2102'), [a0, a1] = clips.autopilot;
cue('m-slow', 'slow', slow, panic, 0, { fadeIn: 1.2 });
cue('m-printer', 'printer', panic, auto, 1.5, { crossfade: 1.5 });
// "autopilot": warm piano enters, low under his teaching clip, up after it; the chord on "Wednesday", ringing until the
// dark sheet; then the piano again, soft, from where it would be, under in memory and like and subscribe, out into black
const chord = at('autopilot', 'wednesday') - .05, mem = t('autopilot', E.mem);
cue('m-end-1', 'end', auto, a1 + .3, 1, { gainAdd: -6, crossfade: 2, duck: false });
cue('m-end-2', 'end', a1 + .3, chord + .5, a1 + .3 - auto + 1, { crossfade: 1.2, fadeOut: 1.1 });
cue('m-chord', 'chord', chord, mem + .9, 0, { duck: false, fadeOut: 1.3 });
cue('m-end-3', 'end', mem - .2, black, mem - .2 - auto + 1, { gainAdd: -1.5, duck: false, fadeIn: 1.6, fadeOut: 2.4 });

// each bed's file in the board's library, and its gain: the stretch it plays brought to the bed's target
const files = {};
for (const [bed, b] of Object.entries(BEDS)) if (plan.some(p => p.bed === bed)) files[bed] = process.argv.includes('--write') ? await libraryTrack(B.sound, b.take) : b.take;
const cues = plan.map((p, i) => {
  const into = p.crossfade ?? 0, rs = p.start - into / 2, srcIn = +(p.srcIn - into / 2).toFixed(3);
  if (srcIn < 0) throw new Error(`${p.id}: srcIn below 0`);
  const wav = path.join(GEN, `${BEDS[p.bed].take}.wav`), level = segLufs(wav, srcIn, srcIn + (p.end - rs));
  const gain = +Math.min(BEDS[p.bed].lufs - level + (p.gainAdd ?? 0) + (p.dip ?? 0), 9).toFixed(2);
  return {
    id: p.id, asset: files[p.bed], start: p.start, end: Math.min(p.end, black), srcIn, gain,
    ...(into > 0 && { crossfade: into }), ...(p.duck === false && { duck: false }),
    ...(p.fadeIn && { fadeIn: p.fadeIn }), ...(p.fadeOut && { fadeOut: p.fadeOut }),
  };
});
for (const c of cues) console.log(c.id.padEnd(10), String(c.start).padStart(8), '→', String(c.end).padStart(8), ` src ${c.srcIn}`, ` gain ${c.gain}`, c.crossfade ? ` xf ${c.crossfade}` : '', c.fadeOut ? ` out ${c.fadeOut}` : '', c.duck === false ? ' no duck' : '');
if (!process.argv.includes('--write')) process.exit(0);
const stale = (B.doc.edit?.music ?? []).filter(c => !cues.some(n => n.id === c.id)).map(c => ({ op: 'musicRemove', id: c.id }));
await ops([...stale, { op: 'bus', bus: 'music', db: MUSIC_BUS }, { op: 'duck', duck: { amount: DUCK } }, ...cues.map(cue => ({ op: 'music', cue }))]);
console.log(`${cues.length} cues written to ${BOARD}`);
