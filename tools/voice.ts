// Speaks a voice-over script with Kokoro-82M (Apache-2.0) on Apple Silicon through mlx-audio: one WAV per clip,
// plus the whole track with every clip placed at its start time. `npm run voice:setup` installs it next to this project.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { SpokenClip, VoiceDone, VoiceJob, VoiceManifest } from '../src/voice/api.ts';
import { speakable, type VoiceClip, type VoiceScript } from '../src/voice/script.ts';
import { RENDERS_DIR, ROOT } from './scene-store.ts';
import { hold } from './busy.ts';

export type { SpokenClip, VoiceManifest };

export const voiceDir = () => path.resolve(process.env.VOICE_TTS_DIR || path.join(ROOT, '..', 'voice-tts'));
export const voicePython = () => process.env.VOICE_TTS_PYTHON || path.join(voiceDir(), '.venv', 'bin', 'python');
export const VOICE_MODEL = 'mlx-community/Kokoro-82M-bf16';
export const DEFAULT_VOICE = 'af_heart';
const RUNNER = path.join(ROOT, 'tools', 'voice', 'kokoro.py');
const HUB = path.join(process.env.HF_HOME ? path.join(process.env.HF_HOME, 'hub') : path.join(os.homedir(), '.cache', 'huggingface', 'hub'));

/** A storyboard's voice-over: renders/voice/<board>/, with the track named after the board. */
export const boardVoiceDir = (board: string) => path.join(RENDERS_DIR, 'voice', board);

const snapshots = () => {
  const dir = path.join(HUB, `models--${VOICE_MODEL.replace('/', '--')}`, 'snapshots');
  try { return readdirSync(dir).filter(s => !s.startsWith('.')).map(s => path.join(dir, s)); } catch { return []; }
};

/** Voice names in the downloaded pack: af_* American female, am_* American male, bf_/bm_* British. */
export function listVoices(): string[] {
  const names = new Set<string>();
  for (const s of snapshots()) {
    try { readdirSync(path.join(s, 'voices')).forEach(f => f.endsWith('.safetensors') && names.add(f.replace(/\.safetensors$/, ''))); } catch { /* not downloaded */ }
  }
  return [...names].sort();
}

/** The voices that speak English; the others need phonemizers the setup does not install. */
export const englishVoices = () => listVoices().filter(v => /^[ab][fm]_/.test(v));

export function voiceProblems(): { message: string; fix?: string }[] {
  const setup = 'npm run voice:setup';
  if (process.platform !== 'darwin' || process.arch !== 'arm64') return [{ message: 'Kokoro on MLX needs a Mac with Apple Silicon.' }];
  if (!existsSync(voicePython())) return [{ message: `The Kokoro environment is not installed at ${voiceDir()}. Set VOICE_TTS_DIR if it is somewhere else.`, fix: setup }];
  if (!listVoices().length) return [{ message: 'The Kokoro weights and voices are not downloaded.', fix: setup }];
  return [];
}

export interface VoiceRun {
  script: VoiceScript;
  /** The clips to speak; all of them by default. */
  clips?: VoiceClip[];
  /** Folder for clip-XX.wav, the full track and manifest.json. */
  out: string;
  /** File name of the full track inside `out`. */
  name: string;
  voice?: string;
  speed?: number;
  /** Speak a clip that overruns its slot once more, faster, up to this speed. */
  fit?: number;
  /** Write out numbers of four digits or more before speaking (see speakable). */
  numbers?: boolean;
  signal?: AbortSignal;
  onClip?(clip: SpokenClip): void;
}

const clipFile = (id: string) => `clip-${id}.wav`;

export async function readVoiceManifest(out: string): Promise<VoiceManifest | null> {
  const manifest: VoiceManifest | null = await readFile(path.join(out, 'manifest.json'), 'utf8').then(JSON.parse, () => null);
  if (!manifest) return null;
  // A clip whose file has gone was never spoken, as far as anyone listening can tell.
  return { ...manifest, clips: manifest.clips.filter(c => existsSync(path.join(out, c.file))), ...(manifest.track && !existsSync(path.join(out, manifest.track)) && { track: undefined }) };
}

/** Speak the clips, then rebuild the full track from every clip WAV in `out`, including ones from earlier runs. */
export async function runVoice(run: VoiceRun): Promise<VoiceManifest> {
  const voice = run.voice ?? DEFAULT_VOICE, speed = run.speed ?? 1;
  const voices = listVoices();
  if (voices.length && !voices.includes(voice)) throw new Error(`No voice "${voice}". Choose one of: ${voices.join(', ')}.`);
  await mkdir(run.out, { recursive: true });
  const previous = await readVoiceManifest(run.out);
  const clips = run.clips ?? run.script.clips;
  const known = new Map((previous?.clips ?? []).map(c => [c.id, c]));

  // Every clip of the script that will have audio once this run is done, in script order, placed at today's start times.
  const spoken = new Set([...clips.map(c => c.id), ...known.keys()]);
  const parts = run.script.clips.filter(c => spoken.has(c.id));
  // Without a runtime the track ends where the last clip does; kokoro.py lengthens it to fit.
  const seconds = run.script.runtime ?? Math.max(...parts.map(c => c.start + (c.slot ?? 0)));
  const track = `${run.name}.wav`;
  const say = (c: VoiceClip) => speakable(c.text, { numbers: run.numbers ?? true });

  const job = {
    model: VOICE_MODEL, voice, speed, lang: voice[0], fit: run.fit,
    clips: clips.map(c => ({ id: c.id, text: say(c), slot: c.slot, out: path.join(run.out, clipFile(c.id)) })),
    mix: { out: path.join(run.out, track), seconds, parts: parts.map(c => ({ path: path.join(run.out, clipFile(c.id)), start: c.start })) },
  };

  const byId = new Map(run.script.clips.map(c => [c.id, c]));
  await speak(job, run.signal, event => {
    if (event.event !== 'clip') return;
    const c = byId.get(event.id)!;
    const done: SpokenClip = { id: c.id, title: c.title, start: c.start, slot: c.slot, seconds: event.seconds, speed: event.speed, voice, text: say(c), file: clipFile(c.id) };
    known.set(c.id, done);
    run.onClip?.(done);
  });

  const manifest: VoiceManifest = {
    script: run.script.title, model: VOICE_MODEL, track, built: Date.now(),
    // Timing comes from the script as it is now, so an edited start time shows up without speaking the clip again.
    clips: parts.map(c => ({ ...known.get(c.id)!, title: c.title, start: c.start, slot: c.slot })),
  };
  await writeFile(path.join(run.out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

type VoiceEvent = { event: 'ready' } | { event: 'clip'; id: string; seconds: number; speed: number } | { event: 'mix'; seconds: number };

function speak(job: object, signal: AbortSignal | undefined, onEvent: (e: VoiceEvent) => void) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(voicePython(), [RUNNER], { env: { ...process.env, PYTHONUNBUFFERED: '1', TOKENIZERS_PARALLELISM: 'false' }, stdio: ['pipe', 'pipe', 'pipe'] });
    const tail: string[] = [];
    let settled = false, buffer = '';
    const finish = (fn: () => void) => { if (!settled) { settled = true; process.off('exit', kill); signal?.removeEventListener('abort', onAbort); fn(); } };
    // The model holds memory; never leave it running behind a stopped server.
    const kill = () => { child.kill('SIGTERM'); setTimeout(() => child.kill('SIGKILL'), 5000).unref(); };
    const onAbort = () => { kill(); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });
    process.once('exit', kill);

    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.startsWith('{')) { try { onEvent(JSON.parse(line)); continue; } catch { /* not ours */ } }
        if (line.trim()) tail.push(line.trim());
      }
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      for (const line of chunk.split(/[\r\n]/)) if (line.trim() && !/%\||Warning|warnings\.warn/.test(line)) { tail.push(line.trim()); if (tail.length > 30) tail.shift(); }
    });
    child.stdin.on('error', () => undefined);
    child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
      ? new Error(`Python was not found at ${voicePython()}. Run npm run voice:setup.`) : err)));
    child.on('close', code => finish(() => code === 0 ? resolve() : reject(new Error(`Kokoro stopped (exit ${code}): ${explain(tail)}`))));
    child.stdin.end(JSON.stringify(job));
  });
}

function explain(tail: string[]) {
  const text = tail.join('\n');
  if (/espeak-ng-data\/phontab/.test(text)) return 'espeak-ng could not find its data. Its path must be under 160 characters; set VOICE_TTS_DIR to a shorter folder and run npm run voice:setup.';
  if (/misaki/i.test(text) && /ImportError|No module/.test(text)) return 'the misaki phonemizer is missing. Run npm run voice:setup.';
  return tail.slice(-3).join(' · ').slice(0, 600) || 'no output';
}

// ---- one voice-over at a time in the dev server, so it survives page reloads ----

let job: (VoiceJob & { controller: AbortController }) | null = null;
let last: VoiceDone | null = null;
const publicJob = ({ controller: _, ...rest }: VoiceJob & { controller: AbortController }): VoiceJob => ({ ...rest, done: [...rest.done] });

export function startVoiceJob(board: string, run: Omit<VoiceRun, 'out' | 'name' | 'signal' | 'onClip'>, onDone?: () => void): VoiceJob {
  if (job) throw Object.assign(new Error(`The voice-over for "${job.board}" is being spoken. Wait for it or stop it.`), { status: 409 });
  const current = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board, started: Date.now(), total: (run.clips ?? run.script.clips).length, done: [] as SpokenClip[], controller: new AbortController() };
  job = current;
  hold(runVoice({ ...run, out: boardVoiceDir(board), name: board, signal: current.controller.signal, onClip: c => current.done.push(c) })
    .then(() => { last = { id: current.id, board, finished: Date.now() }; },
      e => { last = { id: current.id, board, finished: Date.now(), error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message }; })
    .finally(() => { if (job === current) job = null; onDone?.(); }));
  return publicJob(current);
}

export function cancelVoiceJob() {
  if (!job) return false;
  job.controller.abort();
  return true;
}

export const voiceJobStatus = () => ({ job: job && publicJob(job), last });
