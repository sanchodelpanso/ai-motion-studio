// VoxCPM2, the studio's one voice engine, run here: tools/voice/speak.py in tools/voice/.venv (made by
// npm run voice:setup), speaking in one of the voice profiles saved in tools/voice/profiles (profiles.json: id, name,
// clip, transcript, seed). The engine id stays 'voicestudio' because boards name it and their profile ids; the profiles
// were brought over from the VoiceStudio app, which is no longer needed.
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { RENDERS_DIR, ROOT } from './paths.ts';
import { PROSODY_VERSION, transferProsody } from './voice-prosody.ts';
import { decodeWav, encodeWav, trimEdges, type Pcm } from './wav.ts';
import { stretchPcm } from './audio-stretch.ts';
import { fail } from './http.ts';
import { newSeed } from '../src/voice/emotion.ts';

export const VOICE_HOME = path.join(ROOT, 'tools', 'voice');
export const PROFILES_DIR = path.join(VOICE_HOME, 'profiles');
export const enginePython = () => process.env.VOXCPM_PYTHON || path.join(VOICE_HOME, '.venv', process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python');
const RUNNER = path.join(VOICE_HOME, 'speak.py');

export interface StudioVoice { id: string; name: string; language?: string }
export interface StudioCatalog { voices: StudioVoice[]; models: string[] }
interface Profile extends StudioVoice { kind?: string; file: string; refText?: string; seed?: number }

let profiles: { mtime: number; list: Profile[] } | null = null;
function readProfiles(): Profile[] {
  const file = path.join(PROFILES_DIR, 'profiles.json');
  if (!existsSync(file)) return [];
  const mtime = statSync(file).mtimeMs;
  if (profiles?.mtime !== mtime) profiles = { mtime, list: (JSON.parse(readFileSync(file, 'utf8')) as { voices: Profile[] }).voices };
  return profiles.list;
}
const profileOf = (voice: string) => readProfiles().find(p => p.id === voice || p.name === voice);

/** The saved voice profiles and the one engine. Async and `fresh` kept for the callers written for the app's API. */
export async function studioCatalog(_fresh = false): Promise<StudioCatalog | null> {
  return studioProblems().length ? null : { voices: readProfiles().map(({ id, name, language }) => ({ id, name, ...(language && { language }) })), models: ['voxcpm2'] };
}
export function studioProblems(): { message: string; fix?: string }[] {
  if (!existsSync(enginePython())) return [{ message: 'The VoxCPM2 voice is not installed.', fix: 'npm run voice:setup' }];
  return [];
}
export const studioVoiceIds = () => studioProblems().length ? [] : ['default', ...readProfiles().map(p => p.id)];
export const resetStudio = () => { profiles = null; };

// ---- the engine: one process, kept up between lines so the model loads once; one line at a time ----

interface Engine { child: ChildProcessWithoutNullStreams; ready: Promise<void>; waiting: Map<string, (a: { seconds?: number; error?: string }) => void>; tail: string[] }
let engine: Engine | null = null, queue: Promise<unknown> = Promise.resolve(), idle: NodeJS.Timeout | undefined;

function startEngine(): Engine {
  const child = spawn(enginePython(), ['-I', RUNNER], { cwd: VOICE_HOME, env: { ...process.env, HF_HUB_OFFLINE: process.env.HF_HUB_OFFLINE ?? '1', PYTORCH_ENABLE_MPS_FALLBACK: '1' } });
  const e: Engine = { child, waiting: new Map(), tail: [], ready: undefined as unknown as Promise<void> };
  child.stderr.on('data', (d: Buffer) => { e.tail.push(...d.toString().split(/\r?\n|\r/).filter(Boolean)); e.tail.splice(0, Math.max(0, e.tail.length - 30)); });
  e.ready = new Promise((resolve, reject) => {
    createInterface({ input: child.stdout }).on('line', line => {
      let m: { event?: string; id?: string; seconds?: number; error?: string };
      try { m = JSON.parse(line); } catch { return; }
      if (m.event === 'ready') return resolve();
      if (m.id) { e.waiting.get(m.id)?.(m); e.waiting.delete(m.id); }
    });
    child.on('exit', code => {
      if (engine === e) engine = null;
      const why = `The VoxCPM2 voice stopped (code ${code}): ${e.tail.filter(l => !/it\/s]|s\/it]/.test(l)).slice(-4).join(' ')}`;
      reject(new Error(why));
      for (const done of e.waiting.values()) done({ error: why });
      e.waiting.clear();
    });
  });
  e.ready.catch(() => {});
  return e;
}

/** Ten idle minutes and the model's memory is handed back; the next line loads it again (about 20 s). */
const keepAlive = () => { clearTimeout(idle); idle = setTimeout(() => { engine?.child.kill(); engine = null; }, 10 * 60_000); idle.unref?.(); };

function engineSpeak(job: { text: string; out: string; ref?: string; ref_text?: string; instruct?: string; seed: number }, signal?: AbortSignal): Promise<void> {
  const turn = queue.then(async () => {
    if (signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    const problem = studioProblems()[0];
    if (problem) throw fail(503, `${problem.message} Run ${problem.fix}.`);
    engine ??= startEngine();
    const e = engine;
    await e.ready;
    const id = createHash('sha1').update(`${Date.now()}${Math.random()}`).digest('hex').slice(0, 12);
    const answer = await new Promise<{ seconds?: number; error?: string }>(resolve => {
      e.waiting.set(id, resolve);
      // Stopping mid-line: the line cannot be interrupted inside the model, so the process goes with it.
      signal?.addEventListener('abort', () => { e.child.kill(); resolve({ error: 'Stopped.' }); }, { once: true });
      e.child.stdin.write(JSON.stringify({ id, ...job }) + '\n');
    });
    keepAlive();
    if (signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    if (answer.error) throw fail(502, `VoxCPM2 could not speak "${job.text.slice(0, 60)}${job.text.length > 60 ? '…' : ''}": ${answer.error}`);
  });
  queue = turn.catch(() => {});
  return turn;
}

// ---- speaking ----

export interface StudioClip { id: string; text: string; speed: number; out: string; /** Seconds it has in the edit; spoken again faster up to `fit` when it overruns. */ slot?: number;
  /** A written direction for the delivery ("gentle, warm"), sent as `instruct`: VoxCPM2 takes it as a spoken-style prefix. */ instruct?: string;
  /** The take: the same words, direction and seed are the same audio. Drawn when left out, and reported with the clip. */ seed?: number;
  /** A recording of the sentence (a WAV file): its tone and stress are laid onto the voice's reading of the words. */ source?: string }
export interface StudioRun { model: string; voice: string; language?: string; fit?: number; clips: StudioClip[]; signal?: AbortSignal; onClip?(e: { id: string; seconds: number; speed: number; /** Spoken: the take it was. */ seed?: number; /** Spoken with a recording's tone and stress. */ performed?: true }): void }

/** The engine's range is 0.25–4; past what a narration needs, so it is held to the range the other engines have. */
const clampSpeed = (s: number) => Math.min(2, Math.max(0.5, s));

/**
 * VoxCPM2 has no speed: it speaks every line at its own pace (a line's length varies ±10% from one take to the next).
 * The clip is stretched afterwards with its pitch kept, so the speed set on a board means the same for every engine.
 */

async function speakOne(run: StudioRun, text: string, speed: number, seed: number, instruct?: string): Promise<Pcm> {
  const want = clampSpeed(speed), stretch = Math.abs(want - 1) > 0.004;
  const profile = run.voice === 'default' ? undefined : profileOf(run.voice);
  if (run.voice !== 'default' && !profile) throw fail(400, `No voice profile "${run.voice}" in tools/voice/profiles.`);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'voxcpm-')), out = path.join(dir, 'line.wav');
  try {
    await engineSpeak({ text, out, seed, ...(profile && { ref: path.join(PROFILES_DIR, profile.file), ref_text: profile.refText }), ...(instruct && { instruct }) }, run.signal);
    var body = await readFile(out);
  } finally { await rm(dir, { recursive: true, force: true }); }
  const pcm = trimEdges(decodeWav(body));
  return stretch ? stretchPcm(pcm, want) : pcm;
}


/**
 * A sentence performed: the voice speaks the words right (this take, this direction), and the recording's pitch and
 * loudness are laid onto that reading (tools/voice-prosody.ts), so what you stressed is stressed and what you mispronounced
 * is not. Kept by recording and reading, so hearing it first and then using it speaks and transfers once.
 */
export async function performRecording(run: Pick<StudioRun, 'model' | 'voice' | 'language' | 'signal'>, line: { text: string; speed: number; seed: number; instruct?: string }, recording: Buffer): Promise<Pcm> {
  const cache = path.join(RENDERS_DIR, 'voice-previews', 'performed', `${createHash('sha256').update(recording).update(JSON.stringify([PROSODY_VERSION, run.model, run.voice, line])).digest('hex').slice(0, 32)}.wav`);
  if (existsSync(cache)) return decodeWav(await readFile(cache));
  const spoken = await speakOne(run as StudioRun, line.text, line.speed, line.seed, line.instruct);
  const pcm = trimEdges(await transferProsody(spoken, recording, run.signal));
  await mkdir(path.dirname(cache), { recursive: true });
  await writeFile(cache, encodeWav(pcm));
  return pcm;
}

/** Speaks every clip into its `out`, one at a time (one engine on the GPU), each trimmed of its silent edges. */
export async function speakStudio(run: StudioRun): Promise<void> {
  if (run.clips.some(c => c.text.length > 4096)) throw fail(400, 'VoxCPM2 speaks up to 4096 characters at a time; split the longer sentence.');
  for (const c of run.clips) {
    if (run.signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    const seed = c.seed ?? newSeed();
    if (c.source) {
      const pcm = await performRecording(run, { text: c.text, speed: c.speed, seed, instruct: c.instruct }, await readFile(c.source));
      await writeFile(c.out, encodeWav(pcm));
      run.onClip?.({ id: c.id, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), speed: +c.speed.toFixed(3), seed, performed: true });
      continue;
    }
    let speed = c.speed, pcm = await speakOne(run, c.text, speed, seed, c.instruct);
    const seconds = () => pcm.samples.length / pcm.rate;
    // Too long for its slot: once more, as much faster as it needs, up to `fit` (as the local runners do).
    if (run.fit !== undefined && c.slot && seconds() > c.slot + 0.05 && speed < run.fit) {
      speed = Math.min(run.fit, speed * seconds() / c.slot);
      pcm = await speakOne(run, c.text, speed, seed, c.instruct);
    }
    await writeFile(c.out, encodeWav(pcm));
    run.onClip?.({ id: c.id, seconds: +seconds().toFixed(3), speed: +speed.toFixed(3), seed });
  }
}
