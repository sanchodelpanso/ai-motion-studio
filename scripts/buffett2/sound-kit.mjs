// What scripts/buffett2/music-cues.mjs and sfx.mjs share: the board, where its words fall on the whole video's clock,
// his clips' spans, loudness measures, and getting a generated file into the board's sound.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { take } from '../sff3d/kit.mjs';
import { pauseAt, LEAD } from './kit2.mjs';

export const API = 'http://127.0.0.1:5845', BOARD = 'buffett-legal-loophole';
export const ROOT = path.resolve(import.meta.dirname, '..', '..'), SOUND = path.join(ROOT, 'renders', 'sound', BOARD), GEN = path.join(SOUND, 'gen');
const H = { origin: API };

export async function board() {
  const body = await (await fetch(`${API}/api/storyboards/${BOARD}`)).json(), doc = body.doc ?? body;
  const sound = (await (await fetch(`${API}/api/sound/status?board=${BOARD}`, { headers: H })).json()).manifest;
  const scene = (id) => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })();
  const X = {}, kit = (id) => (X[id] ??= take(BOARD, id, 'collage'));
  /** the whole video's time of a word, a pause's start, a time inside a scene */
  const at = (id, word, nth = 0) => +(scene(id).start + kit(id).T(word, nth)).toFixed(3);
  const pause = (id, part) => +(scene(id).start + pauseAt(kit(id), part)).toFixed(3);
  const t = (id, s) => +(scene(id).start + s).toFixed(3);
  // his clips: where each plays (the effect on the cue of its pause, LEAD in) and for how long
  const clips = {};
  for (const s of doc.scenes) (s.sfx ?? []).forEach((c, k) => {
    if (!c[1].startsWith('His voice: ')) return;
    const id = `${s.id}-${k}`, e = sound.effects.find(x => x.id === id); if (!e) return;
    const c0 = s.start + c[0] + (doc.edit?.effects?.[id]?.offset ?? LEAD);
    clips[s.id] = [+c0.toFixed(3), +(c0 + duration(path.join(SOUND, e.file))).toFixed(3)];
  });
  return { doc, sound, scene, kit, at, pause, t, clips, L: (id) => kit(id).L };
}

export const duration = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());

/** integrated loudness, loudness range, true peak; the momentary loudness every 0.1 s (padded, so a hit shorter than its
 * 0.4 s window still has one) */
export function measure(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-v', 'verbose', '-i', file, '-af', 'apad=pad_dur=0.5,ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const num = (re) => Number([...r.stderr.matchAll(re)].at(-1)?.[1]);
  const M = [...r.stderr.matchAll(/t:\s*([\d.]+)\s+TARGET:\S+ LUFS\s+M:\s*(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS\n/g), lra: num(/LRA:\s+([\d.]+) LU\n/g), peak: num(/Peak:\s+(-?[\d.]+) dBFS/g), mMax: Math.max(...M.map(m => m[1])), M };
}

/** the level (dBFS) of every 10 ms of a file, mono */
export function envelope(file, win = .01) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], { maxBuffer: 1 << 30 });
  const n = Math.round(48000 * win), out = [];
  for (let i = 0; i + 2 * n <= raw.length; i += 2 * n) { let s = 0; for (let j = 0; j < n; j++) { const v = raw.readInt16LE(i + 2 * j) / 32768; s += v * v; } out.push(10 * Math.log10(s / n + 1e-12)); }
  return out;
}
/** where a hit starts (first 10 ms within 18 dB of its loudest) and where it is loudest, in seconds */
export function hitTimes(file) {
  const e = envelope(file), top = Math.max(...e), k = e.indexOf(top), on = e.findIndex(v => v > top - 18);
  return { onset: on * .01, peakAt: k * .01, top };
}

/** a file's longest stretch quieter than −45 dB (a dropout in a bed) */
export function longestSilence(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'silencedetect=noise=-45dB:d=0.3', '-f', 'null', '-'], { encoding: 'utf8' });
  return Math.max(0, ...[...r.stderr.matchAll(/silence_duration:\s*([\d.]+)/g)].map(m => Number(m[1])));
}

/** a library track for a generated file, made once: its file in the board's sound */
export async function libraryTrack(sound, name) {
  const prompt = `buffett2 ${name}`, have = sound.library?.find(t => t.prompt === prompt);
  if (have) return have.file;
  const r = await fetch(`${API}/api/sound/upload?board=${BOARD}&kind=music&name=${encodeURIComponent(name + '.wav')}&prompt=${encodeURIComponent(prompt)}`, { method: 'POST', headers: { ...H, 'content-type': 'audio/wav' }, body: readFileSync(path.join(GEN, `${name}.wav`)) });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${await r.text()}`);
  return (await r.json()).library.find(t => t.prompt === prompt).file;
}

export async function ops(list) {
  const r = await fetch(`${API}/api/edit/ops/${BOARD}`, { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ ops: list }) });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}
