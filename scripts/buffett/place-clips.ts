// Buffett's own voice on the soundtrack of "Why Berkshire Didn't Crash When Warren Buffett Died".
//
//   npx tsx scripts/buffett/place-clips.ts
//
// For each of his five clips: a sound cue on the clip's pause, anchored to the start of that pause (so it follows the
// scene when the voice re-times it), and the clip's sound as that cue's effect. The sound is the clip's WAV
// (renders/buffett/clips/<id>.wav, from clips.py) brought to the narration's loudness, with a limiter at -1.5 dB so the
// quiet sources lifted by up to 10 dB never clip (the app's player has no limiter of its own; the export's does);
// it is kept beside the WAV as <id>-level.wav. The effect's gain then only undoes the effects bus's 0.75 (-2.5 dB), and
// its offset starts it LEAD seconds into its pause, which the Editor's cut makes the clip plus 2 × LEAD long.
//
// Run it after the narration is voiced, and again after a re-voice that changes the narration's loudness. The API must
// be running (port 5845).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { updateStoryboard } from '../../tools/storyboard-store.ts';
import { anchoredTimes, type Cue } from '../../src/storyboard/types.ts';

// BOARD=buffett-legal-loophole for the recut (scripts/buffett2), which uses the same five clips
const BOARD = process.env.BOARD ?? 'why-berkshire-didnt-crash', API = 'http://127.0.0.1:5845';
const ROOT = path.resolve(import.meta.dirname, '..', '..'), CLIPS = path.join(ROOT, 'renders', 'buffett', 'clips');
const TRACK = path.join(ROOT, 'renders', 'voice', BOARD, `${BOARD}.wav`); // the whole narration track the voice job builds
// the asset id a pause names → the clip's WAV
const CLIP_OF: Record<string, string> = {
  'clip-if-i-died-tonight-2017': 'clip-2017-died-tonight',
  'clip-the-dumbest-stock-2010': 'clip-2010-dumbest-stock',
  'clip-the-float-2000': 'clip-2000-float',
  'clip-facts-not-stimulation-1985': 'clip-1985-omaha',
  'clip-i-really-like-teaching-2017': 'clip-2017-teaching',
};
const MARK = 'His voice: ';
const BUS = 0.75, CEILING_DB = -1.5;
// each pause is the clip and 0.9 s (a sceneGap in the Editor's cut): the clip starts 0.45 s in, so there is a breath either side
const LEAD = 0.45;

/** Integrated loudness (EBU R128, LUFS) and true peak (dBFS) of a sound file; ffmpeg reports both on stderr. */
function measure(file: string) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const i = [...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1), p = [...r.stderr.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].at(-1);
  if (!i || !p) throw new Error(`No loudness for ${file}.`);
  return { lufs: Number(i[1]), peak: Number(p[1]) };
}

const placed: { scene: string; cue: number; clip: string; asset: string }[] = [];
await updateStoryboard(BOARD, doc => {
  if (!doc) throw new Error(`No board ${BOARD}.`);
  const scenes = doc.scenes.map(s => {
    const pauses = s.narration.flatMap(n => {
      const asset = 'pause' in n && typeof n.pause === 'string' ? n.pause.match(/asset (clip-[a-z0-9-]+)/)?.[1] : undefined;
      return asset && CLIP_OF[asset] ? [{ part: n.id, asset }] : [];
    });
    if (!pauses.length) return s;
    // cues of an earlier run go; every other cue stays as it is
    const kept: Cue[] = (s.sfx ?? []).filter(c => !c[1].startsWith(MARK));
    const ours: Cue[] = pauses.map(p => [0, `${MARK}${p.asset}`, { part: p.part, at: 'start' }]);
    const sfx = anchoredTimes(s, [...kept, ...ours]);
    pauses.forEach(p => placed.push({ scene: s.id, cue: sfx.findIndex(c => c[1] === `${MARK}${p.asset}`), clip: CLIP_OF[p.asset], asset: p.asset }));
    return { ...s, sfx };
  });
  return { ...doc, scenes };
});

const narration = measure(TRACK).lufs, busGain = Math.round(-20 * Math.log10(BUS) * 10) / 10;
const ops: unknown[] = [];
for (const p of placed) {
  const wav = path.join(CLIPS, `${p.clip}.wav`), level = path.join(CLIPS, `${p.clip}-level.wav`);
  const gain = narration - measure(wav).lufs;
  const ff = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=${10 ** (CEILING_DB / 20)}:level=false:latency=true`, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', level], { encoding: 'utf8' });
  if (ff.status) throw new Error(`${p.clip}: ${ff.stderr}`);
  const url = `${API}/api/sound/upload?board=${BOARD}&kind=effect&scene=${p.scene}&cue=${p.cue}&name=${encodeURIComponent(p.asset)}&prompt=${encodeURIComponent(`Buffett's own voice, ${p.asset}`)}`;
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: readFileSync(level) });
  if (!r.ok) throw new Error(`${p.asset}: ${r.status} ${await r.text()}`);
  const id = `${p.scene}-${p.cue}`, after = measure(level);
  ops.push({ op: 'effect', id, set: { gain: busGain, offset: LEAD } });
  console.log(`${p.asset} → ${p.scene} cue ${p.cue} (effect ${id}): ${gain >= 0 ? '+' : ''}${gain.toFixed(1)} dB, now ${after.lufs} LUFS, peak ${after.peak} dBFS`);
}
const r = await fetch(`${API}/api/edit/ops/${BOARD}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ops }) });
if (!r.ok) throw new Error(`gains: ${r.status} ${await r.text()}`);
console.log(`narration ${narration} LUFS; each effect +${busGain} dB to undo the effects bus`);
