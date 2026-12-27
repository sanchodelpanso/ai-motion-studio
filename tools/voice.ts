import { createHash } from 'node:crypto';
import { CLONED_VOICE, DEFAULT_ELEVEN, DEFAULT_VOICES, PREVIEW_TEXT, QWEN_VOICES, SILERO_VOICES, VOICE_MODELS, XTTS_VOICES, deliveryOf, elevenKey, engineOf, isClonedVoice, isUkVoice, modelOf, previewTextOf, sameVoice, type VoiceEngine, type VoiceIdentity } from '../src/voice/engines.ts';
import { convertKey, takeInUse, type ConvertTo } from '../src/voice/recording.ts';
import { cloneReference } from './voice-clone.ts';
import { convertTakes } from './voice-convert.ts';
import { elevenCacheKey, elevenProblems, nextTake, pruneTakes, speakEleven } from './voice-eleven.ts';
import { decodeWav, encodeWav, mixClips } from './wav.ts';
import { cleanNoise, measureNoise, NOISE_VERSION } from './voice-noise.ts';
import { RAW_FOLDER } from '../src/voice/noise.ts';
import { readStoryboard } from './storyboard-store.ts';
import { placeTake, readRecordings } from './voice-record.ts';
import { pythonJob } from './voice-python.ts';
import { speakStudio, studioProblems, studioVoiceIds } from './voice-voicestudio.ts';
// Speaks a voice-over script with Kokoro-82M, Qwen3-TTS on MLX, Silero TTS, XTTS-v2, the VoiceStudio app or ElevenLabs,
// or places the narrator's own recordings (the `mic` engine).
import { existsSync, readdirSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { GeneratedRead, SpokenClip, VoiceDone, VoiceJob, VoiceManifest, VoicePreview } from '../src/voice/api.ts';
import { speakable, type VoiceClip, type VoiceScript } from '../src/voice/script.ts';
import { directionOf, seedOf } from '../src/voice/emotion.ts';
import { RENDERS_DIR, ROOT } from './paths.ts';
import { besideData, packaged } from './local-runtime.ts';
import { hold } from './busy.ts';
import { dubFolder } from '../src/storyboard/dub.ts';

export type { SpokenClip, VoiceManifest };

/** Beside the checkout (where scripts/setup-voice.sh puts it), or in the desktop app's data folder. */
export const voiceDir = () => path.resolve(process.env.VOICE_TTS_DIR || besideData('voice-tts'));
export const voicePython = () => process.env.VOICE_TTS_PYTHON
  || (process.platform === 'win32' ? path.join(voiceDir(), '.venv', 'Scripts', 'python.exe') : path.join(voiceDir(), '.venv', 'bin', 'python'));
export const VOICE_MODEL = VOICE_MODELS.kokoro;
/**
 * Kokoro runs on MLX on Apple Silicon, and on PyTorch (on the CPU) everywhere else: Windows, Intel Macs, Linux.
 * VOICE_TTS_BACKEND picks one by hand (with VOICE_TTS_DIR naming its environment) to try the other on a Mac.
 */
export const voiceBackend = (): 'mlx' | 'torch' => {
  const set = process.env.VOICE_TTS_BACKEND;
  if (set === 'mlx' || set === 'torch') return set;
  return process.platform === 'darwin' && process.arch === 'arm64' ? 'mlx' : 'torch';
};
/** Kokoro's own weights and voices, which the PyTorch backend reads; the MLX one reads mlx-community's copy. */
export const TORCH_KOKORO = { repo: 'hexgrad/Kokoro-82M', rev: 'f3ff3571791e39611d31c381e3a41a3af07b4987' };
const kokoroRepo = () => voiceBackend() === 'torch' ? TORCH_KOKORO.repo : VOICE_MODEL;
export const DEFAULT_VOICE = 'af_heart';
const RUNNER = path.join(ROOT, 'tools', 'voice', 'kokoro.py');
/** XTTS-v2 pins its own torch and transformers, so it has an environment of its own beside the MLX one. */
export const xttsPython = () => process.env.VOICE_TTS_XTTS_PYTHON || path.join(voiceDir(), 'xtts-venv', 'bin', 'python');
const XTTS_RUNNER = path.join(ROOT, 'tools', 'voice', 'xtts.py');
/** The languages XTTS-v2 speaks, by its codes; another one is picked from each clip's text. */
const XTTS_LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'tr', 'ru', 'nl', 'cs', 'ar', 'zh-cn', 'ja', 'hu', 'ko', 'hi'];
const xttsLanguage = (code?: string) => { const c = code?.toLowerCase() === 'zh' ? 'zh-cn' : code?.toLowerCase(); return c && XTTS_LANGUAGES.includes(c) ? c : undefined; };
/** coqui-tts keeps XTTS-v2 in the Hugging Face cache; older releases kept it in their own folder. */
const XTTS_REPO = 'tts-hub/XTTS-v2', XTTS_LEGACY = path.join(os.homedir(), 'Library', 'Application Support', 'tts', 'tts_models--multilingual--multi-dataset--xtts_v2');
/**
 * The voice's own Hugging Face cache, read offline: the weights the desktop app ships (VOICE_TTS_HF_HOME), or those the
 * setup page downloaded beside the voice environment (tools/setup.ts). Else the cache setup-voice.sh fills.
 */
export const voiceHfHome = () => process.env.VOICE_TTS_HF_HOME || (existsSync(path.join(voiceDir(), 'hf', 'hub')) ? path.join(voiceDir(), 'hf') : undefined);
const hub = () => {
  const home = voiceHfHome() || process.env.HF_HOME;
  return home ? path.join(home, 'hub') : path.join(os.homedir(), '.cache', 'huggingface', 'hub');
};

/** A storyboard's voice-over: renders/voice/<board>/, with the track named after the board. */
export const boardVoiceDir = (board: string) => path.join(RENDERS_DIR, 'voice', board);
/** A dub's audio, inside its board's voice-over folder (src/storyboard/dub.ts). */
export const dubVoiceDir = (board: string, dub: string) => path.join(boardVoiceDir(board), dubFolder(dub));

const snapshots = (model = kokoroRepo()) => {
  const dir = path.join(hub(), `models--${model.replace('/', '--')}`, 'snapshots');
  try { return readdirSync(dir).filter(s => !s.startsWith('.')).map(s => path.join(dir, s)); } catch { return []; }
};

/** Voice names in the downloaded pack: af_* American female, am_* American male, bf_/bm_* British. */
export function listVoices(): string[] {
  const names = new Set<string>();
  for (const s of snapshots()) {
    // mlx-community's pack holds .safetensors, Kokoro's own (the PyTorch backend's) .pt.
    try { readdirSync(path.join(s, 'voices')).forEach(f => /\.(safetensors|pt)$/.test(f) && names.add(f.replace(/\.(safetensors|pt)$/, ''))); } catch { /* not downloaded */ }
  }
  return [...names].sort();
}

/** The voices that speak English; the others need phonemizers the setup does not install. */
export const englishVoices = () => listVoices().filter(v => /^[ab][fm]_/.test(v));

/** What stops a voice: why, the command that fixes it in a checkout, and the setup page's item that installs it. */
export interface VoiceProblem { message: string; fix?: string; install?: 'kokoro' }

export function voiceProblems(engine: VoiceEngine = 'kokoro'): VoiceProblem[] {
  // ElevenLabs runs in the cloud: it needs its key, not a Mac or a Python environment.
  if (engine === 'elevenlabs') return elevenProblems();
  // The narrator's own voice needs a microphone, nothing installed.
  if (engine === 'mic') return [];
  // VoiceStudio is an app of its own, on any platform: it only has to be open.
  if (engine === 'voicestudio') return studioProblems();
  // The desktop app ships one local engine (VOICE_TTS_ENGINES); the others need more memory than it is built for.
  const shipped = process.env.VOICE_TTS_ENGINES?.split(',');
  if (shipped && !shipped.includes(engine)) return [{ message: `This build of the app speaks with ${shipped.map(e => e[0].toUpperCase() + e.slice(1)).join(', ')} only.` }];
  const setup = engine === 'qwen' ? 'npm run voice:setup:qwen' : engine === 'silero' ? 'npm run voice:setup:silero' : engine === 'xtts' ? 'npm run voice:setup:xtts' : 'npm run voice:setup';
  if (engine === 'kokoro') {
    // Installed from the setup page on any computer (tools/setup.ts); a checkout on Apple Silicon can also run setup-voice.sh.
    const fix = !packaged() && voiceBackend() === 'mlx' ? setup : undefined;
    if (!existsSync(voicePython())) return [{ message: 'Kokoro, the local voice, is not installed yet.', fix, install: 'kokoro' }];
    if (!listVoices().length) return [{ message: 'The Kokoro weights and voices are not downloaded.', fix, install: 'kokoro' }];
    return [];
  }
  if (process.platform !== 'darwin' || process.arch !== 'arm64') return [{ message: 'This voice needs a Mac with Apple Silicon. Kokoro speaks on any computer.' }];
  if (engine === 'xtts') {
    if (!existsSync(xttsPython())) return [{ message: `The XTTS-v2 environment is not installed at ${path.dirname(path.dirname(xttsPython()))}.`, fix: setup }];
    const downloaded = [...snapshots(XTTS_REPO), XTTS_LEGACY].some(dir => existsSync(path.join(dir, 'model.pth')));
    return downloaded ? [] : [{ message: 'XTTS-v2 has not been downloaded yet.', fix: setup }];
  }
  if (!existsSync(voicePython())) return [{ message: `The voice environment is not installed at ${voiceDir()}. Set VOICE_TTS_DIR if it is somewhere else.`, fix: setup }];
  if (engine === 'qwen') {
    const complete = snapshots(VOICE_MODELS.qwen).some(s => existsSync(path.join(s, 'config.json')) && existsSync(path.join(s, 'speech_tokenizer', 'config.json')) && readdirSync(s).some(f => f.endsWith('.safetensors') && existsSync(path.join(s, f))));
    return complete ? [] : [{ message: 'Qwen3-TTS has not been downloaded yet.', fix: setup }];
  }
  if (engine === 'silero') {
    return [];
  }
  return [];
}

/** What hearing the recordings in another voice needs: ElevenLabs' key, or OpenVoice's environment and the engine lending its voice. */
export function convertProblems(to: ConvertTo): { message: string; fix?: string }[] {
  if (to.engine === 'elevenlabs') return elevenProblems();
  if (!existsSync(xttsPython())) return [{ message: 'Hearing your recordings in a local voice runs OpenVoice in the XTTS-v2 environment, which is not installed.', fix: 'npm run voice:setup:xtts' }];
  return voiceProblems(to.engine);
}

/** Sentences for a local voice to read, so OpenVoice hears what it sounds like. */
const REFERENCE = {
  en: ['Every photo on your phone is made of tiny dots of colour, and each dot is just a number.',
    'So how does a machine learn to see a cat? Nobody told it what a whisker is.',
    'It looked at millions of pictures, guessed, got it wrong, and tried again, a little less wrong each time.'],
  uk: ['Кожне фото у вашому телефоні складається з крихітних кольорових точок, і кожна точка це просто число.',
    'То як машина вчиться бачити кота? Ніхто не пояснював їй, що таке вуса.',
    'Вона переглянула мільйони зображень, вгадувала, помилялася і пробувала знову, щоразу трохи точніше.'],
};
/** A local voice reading a few sentences, for OpenVoice to take the voice from: spoken once for each voice and kept. */
export async function voiceReference(to: ConvertTo, signal?: AbortSignal): Promise<string[]> {
  const texts = to.engine === 'silero' && isUkVoice(to.voice) ? REFERENCE.uk : REFERENCE.en;
  const out = path.join(RENDERS_DIR, 'voice-references', createHash('sha256').update(JSON.stringify([1, to.engine, to.voice, texts])).digest('hex').slice(0, 24));
  const files = (m: VoiceManifest) => m.clips.map(c => path.join(out, c.file));
  const kept = await readVoiceManifest(out);
  if (kept && kept.clips.length === texts.length) return files(kept);
  return files(await runVoice({ engine: to.engine, voice: to.voice, speed: 1, out, name: 'reference', signal,
    script: { title: 'Voice reference', format: 'narration', clips: texts.map((text, i) => ({ id: `r${i}`, title: 'Voice reference', start: i * 15, text })) } }));
}

export interface VoiceRun {
  engine?: VoiceEngine;
  /** The microphone: the voice the recordings are heard in, their reading kept; none for the narrator's own. */
  convert?: ConvertTo;
  /** XTTS in the narrator's cloned voice: the folder whose takes it is taken from first; `out` by default. */
  cloneFrom?: string;
  instructions?: string;
  /** ElevenLabs: the model and how the voice is set (ED-16). */
  model?: string;
  eleven?: VoiceIdentity['eleven'];
  /** ElevenLabs: the most characters the run may spend. */
  budget?: number;
  /** ElevenLabs: clips to speak again as a new take, keeping the earlier ones. */
  newTake?: string[];
  /** VoiceStudio: sentences performed by the creator, clip id → their recording (a WAV in the board's performed/ folder) and the take of the voice's reading it is laid on. */
  performed?: Record<string, { file: string; seed?: number }>;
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
  /** Take the noise heard in a clip's pauses out of it as soon as it is spoken, keeping it as it came in raw/. */
  clean?: boolean;
  /** XTTS: the language spoken, as a code like "de" (a dub's); left out, Russian for Cyrillic text and English otherwise. */
  language?: string;
  /** Measure first, then lay out the storyboard and return its final clip starts. */
  timing?: (clips: SpokenClip[]) => Promise<{ script: VoiceScript; commit(): Promise<void> }>;
  signal?: AbortSignal;
  onClip?(clip: SpokenClip): void;
}

const clipFile = (id: string) => `clip-${id}.wav`;
/** Word timings beside a clip, when its engine gives them (ElevenLabs). */
export const alignFile = (id: string) => `clip-${id}.align.json`;

/** A voice engine's read of a line, kept when a recording is placed over its clip. */
const generatedFile = (id: string) => `clip-${id}.generated.wav`;
/**
 * The read a line's recording replaces, so the studio can still play it against the takes: copied aside the first
 * time a take is placed over it, and carried on by every placing after.
 */
async function keepGenerated(out: string, old?: SpokenClip): Promise<GeneratedRead | undefined> {
  if (!old) return undefined;
  if (old.engine === 'mic') return old.generated && existsSync(path.join(out, old.generated.file)) ? old.generated : undefined;
  await copyFile(path.join(out, old.file), path.join(out, generatedFile(old.id)));
  return { engine: old.engine, model: old.model, voice: old.voice, speed: old.speed, seconds: old.seconds, text: old.text, file: generatedFile(old.id) };
}

export async function readVoiceManifest(out: string): Promise<VoiceManifest | null> {
  const manifest: VoiceManifest | null = await readFile(path.join(out, 'manifest.json'), 'utf8').then(JSON.parse, () => null);
  if (!manifest) return null;
  // A clip whose file has gone was never spoken, as far as anyone listening can tell.
  return { ...manifest, clips: manifest.clips.filter(c => existsSync(path.join(out, c.file))), ...(manifest.track && !existsSync(path.join(out, manifest.track)) && { track: undefined }) };
}

/** Speak the clips, then rebuild the full track from every clip WAV in `out`, including ones from earlier runs. */
export async function runVoice(run: VoiceRun): Promise<VoiceManifest> {
  const engine = engineOf(run), model = modelOf(run), instructions = deliveryOf(run);
  const eleven = engine === 'elevenlabs' ? { ...DEFAULT_ELEVEN, ...run.eleven } : undefined;
  const voice = run.voice ?? DEFAULT_VOICES[engine], speed = run.speed ?? 1;
  if (new Set(run.script.clips.map(c => c.id)).size !== run.script.clips.length || run.script.clips.some(c => !/^[a-z0-9][a-z0-9_-]{0,150}$/i.test(c.id))) throw new Error('Voice clip IDs must be unique and use letters, numbers, underscores or hyphens.');
  // An ElevenLabs voice is one of the account's; the Kokoro pack has nothing to say about it.
  const voices: readonly string[] = engine === 'qwen' ? QWEN_VOICES.map(v => v.id) : engine === 'silero' ? SILERO_VOICES.map(v => v.id) : engine === 'xtts' ? [...XTTS_VOICES.map(v => v.id), CLONED_VOICE] : engine === 'voicestudio' ? studioVoiceIds() : engine === 'elevenlabs' || engine === 'mic' ? [] : listVoices();
  if (voices.length && !voices.includes(voice)) throw new Error(`No voice "${voice}". Choose one of: ${voices.join(', ')}.`);
  await mkdir(run.out, { recursive: true });
  const previous = await readVoiceManifest(run.out);
  const say = (c: VoiceClip) => speakable(c.text, { numbers: run.numbers ?? true });
  // VoiceStudio is also told how the sentence is directed: another direction is another reading of the same words.
  const direction = (c: VoiceClip) => engine === 'voicestudio' ? directionOf(c.text) : '';
  // A take named in the words is kept as it is; none named, any take of them will do.
  const takeOf = (c: VoiceClip) => engine === 'voicestudio' ? seedOf(c.text) : undefined;
  const reusable = (c: VoiceClip, old?: SpokenClip) => old && !run.newTake?.includes(c.id) && !run.performed?.[c.id] && old.text === say(c) && (old.emotion ?? '') === direction(c) && (takeOf(c) === undefined || old.seed === takeOf(c)) && sameVoice(old, { engine, voice, instructions, model, eleven })
    && (Math.abs(old.speed - speed * (c.speed ?? 1)) < 0.001 || (!run.timing && run.fit !== undefined && old.speed >= speed * (c.speed ?? 1) && old.speed <= run.fit));
  // A sentence performed by the creator: spoken again with their recording's tone and stress when the voice changes, while its
  // words and tags are the ones it was performed for (another take asked for is spoken from the words alone).
  const performedSource = (c: VoiceClip): { file: string; seed?: number } | undefined => {
    if (engine !== 'voicestudio') return undefined;
    if (run.performed?.[c.id]) return run.performed[c.id];
    const old = previous?.clips.find(x => x.id === c.id), file = old?.performed && path.join(run.out, 'performed', old.performed);
    return old && file && !run.newTake?.includes(c.id) && old.text === say(c) && (old.emotion ?? '') === direction(c) && (takeOf(c) === undefined || old.seed === takeOf(c)) && existsSync(file) ? { file, seed: old.seed } : undefined;
  };
  // A sentence not spoken in this run keeps its earlier audio while the words match, in whatever voice it was spoken:
  // a section voiced anew joins the rest of the track instead of leaving it silent.
  const asked = run.clips && new Set(run.clips.map(c => c.id));
  const known = new Map((previous?.clips ?? []).filter(c => {
    const current = run.script.clips.find(x => x.id === c.id);
    return current && (reusable(current, c) || !!asked && !asked.has(c.id) && c.text === say(current));
  }).map(c => [c.id, c]));
  const clips = run.clips ?? run.script.clips;
  const staging = await mkdtemp(path.join(run.out, '.voice-'));
  try {
    // The narrator's own voice: XTTS takes it from their recorded takes, this board's first.
    const clone = engine === 'xtts' && voice === CLONED_VOICE ? await cloneReference(run.cloneFrom ?? run.out) : undefined;
    const job = {
      ...(clone && { reference: clone.files, voice_dir: clone.dir }),
      model, engine, instructions, voice, speed,
      lang: engine === 'qwen' ? 'English' : engine === 'silero' ? (voice.startsWith('en_') ? 'English' : 'uk') : engine === 'xtts' ? xttsLanguage(run.language) : voice[0],
      fit: run.timing || engine === 'qwen' ? undefined : run.fit,
      clips: clips.map(c => ({ id: c.id, text: say(c), slot: c.slot, speed: c.speed, out: path.join(staging, clipFile(c.id)) })),
    };
    const byId = new Map(run.script.clips.map(c => [c.id, c]));
    if (engine === 'elevenlabs') {
      // Sentences of the same scene are each other's context; a new take of one gets the next seed.
      const all = run.script.clips, sceneOf = (id: string) => id.includes('__') ? id.split('__')[0] : '';
      const takes = new Map<string, number>(), cache = path.join(run.out, 'cache');
      const asked = await Promise.all(clips.map(async c => {
        const at = all.findIndex(x => x.id === c.id), near = (x?: VoiceClip) => x && sceneOf(x.id) === sceneOf(c.id) ? say(x) : undefined;
        const old = previous?.clips.find(x => x.id === c.id);
        const take = run.newTake?.includes(c.id) ? await nextTake(cache, { id: c.id, text: say(c), speed: speed * (c.speed ?? 1), voice, model, settings: eleven! }, old?.take ?? 0)
          : old && old.text === say(c) ? old.take ?? 0 : 0;
        takes.set(c.id, take);
        return { id: c.id, text: say(c), speed: speed * (c.speed ?? 1), take, previous: near(all[at - 1]), next: near(all[at + 1]) };
      }));
      await speakEleven({ voice, model, settings: eleven!, clips: asked, out: staging, cache: path.join(run.out, 'cache'), budget: run.budget, signal: run.signal, onClip: e => {
        const c = byId.get(e.id)!;
        const done: SpokenClip = { id: c.id, title: c.title, start: c.start, slot: c.slot, seconds: e.seconds, speed: speed * (c.speed ?? 1), voice, engine, model, text: say(c), file: clipFile(c.id),
          eleven, take: takes.get(c.id), spoken: takes.get(c.id), aligned: existsSync(path.join(staging, alignFile(c.id))) };
        known.set(c.id, done);
        run.onClip?.(done);
      } });
    } else if (engine === 'mic') {
      // Each line's take in use, as it is placed: the clips asked for are the lines recorded for their words. Heard
      // in another voice, every take is converted first; the narrator's other takes help say what their voice is.
      const recordings = await readRecordings(run.out), to = run.convert;
      const inUse = (list: VoiceClip[]) => list.flatMap(c => { const take = takeInUse(recordings.lines[c.id], c.text); return take ? [{ clip: c.id, take }] : []; });
      const converted = to && await convertTakes(run.out, to, inUse(clips), { reference: () => voiceReference(to, run.signal), python: xttsPython(), narrator: inUse(run.script.clips), budget: run.budget, signal: run.signal });
      for (const c of clips) {
        if (run.signal?.aborted) throw new Error('Stopped.');
        const placed = await placeTake(run.out, recordings, c.id, c.text, path.join(staging, clipFile(c.id)), converted?.get(c.id));
        const generated = await keepGenerated(run.out, previous?.clips.find(x => x.id === c.id));
        const done: SpokenClip = { id: c.id, title: c.title, start: c.start, slot: c.slot, seconds: placed.seconds, speed: speed * (c.speed ?? 1), voice, engine, model, text: say(c), file: clipFile(c.id),
          take: placed.take.take, recorded: placed.take.edited, ...(to && { converted: convertKey(to) }), ...(generated && { generated }) };
        known.set(c.id, done);
        run.onClip?.(done);
      }
    } else if (engine === 'voicestudio') {
      await speakStudio({ model, voice, language: run.language, fit: run.timing ? undefined : run.fit, signal: run.signal,
        clips: clips.map(c => ({ id: c.id, text: say(c), speed: speed * (c.speed ?? 1), slot: c.slot, instruct: direction(c) || undefined, seed: takeOf(c) ?? performedSource(c)?.seed, source: performedSource(c)?.file, out: path.join(staging, clipFile(c.id)) })),
        onClip: e => {
          const c = byId.get(e.id)!;
          const done: SpokenClip = { id: c.id, title: c.title, start: c.start, slot: c.slot, seconds: e.seconds, speed: e.speed, voice, engine, model, text: say(c), file: clipFile(c.id), ...(direction(c) && { emotion: direction(c) }),
            seed: e.seed, ...(e.performed && { performed: path.relative(path.join(run.out, 'performed'), performedSource(c)!.file) }) };
          known.set(c.id, done);
          run.onClip?.(done);
        } });
    } else await speak(job, run.signal, engine === 'xtts', event => {
      if (event.event !== 'clip') return;
      const c = byId.get(event.id)!;
      const done: SpokenClip = { id: c.id, title: c.title, start: c.start, slot: c.slot, seconds: event.seconds, speed: event.speed, voice, engine, model, instructions, text: say(c), file: clipFile(c.id) };
      known.set(c.id, done);
      run.onClip?.(done);
    });
    // The noise in their pauses taken out: as long as before, so nothing that follows hears of it.
    if (run.clean) for (const c of clips) {
      const done = known.get(c.id), file = path.join(staging, clipFile(c.id));
      if (!done || !existsSync(file)) continue;
      const pcm = decodeWav(await readFile(file)), before = measureNoise(pcm);
      if (before.verdict === 'clean') continue;
      const out = cleanNoise(pcm);
      await rename(file, path.join(staging, `raw-${clipFile(c.id)}`));
      await writeFile(file, encodeWav(out));
      known.set(c.id, { ...done, cleaned: { version: NOISE_VERSION, before: before.level, after: measureNoise(out).level } });
      if (run.signal?.aborted) throw new Error('Stopped.');
      await new Promise(resolve => setImmediate(resolve));
    }
    const timed = await run.timing?.([...known.values()]);
    const script = timed?.script ?? run.script;
    const parts = script.clips.filter(c => known.has(c.id));
    const generated = new Set(clips.map(c => c.id));
    const track = `${run.name}.wav`;
    const mix = {
      out: path.join(staging, track), seconds: script.runtime ?? Math.max(0, ...parts.map(c => c.start + known.get(c.id)!.seconds)),
      parts: parts.map(c => ({ path: path.join(generated.has(c.id) ? staging : run.out, clipFile(c.id)), start: c.start })),
    };
    // Summed here for every engine, so building the track needs no Python voice environment (ED-09, ED-16).
    const pcms = await Promise.all(mix.parts.map(async p => ({ pcm: decodeWav(await readFile(p.path)), start: p.start })));
    await writeFile(mix.out, encodeWav(mixClips(pcms, mix.seconds)));
    if (run.signal?.aborted) throw new Error('Stopped.');
    await timed?.commit();
    for (const c of clips) {
      await rename(path.join(staging, clipFile(c.id)), path.join(run.out, clipFile(c.id)));
      if (existsSync(path.join(staging, alignFile(c.id)))) await rename(path.join(staging, alignFile(c.id)), path.join(run.out, alignFile(c.id)));
      else await rm(path.join(run.out, alignFile(c.id)), { force: true });
      const raw = path.join(staging, `raw-${clipFile(c.id)}`), kept = path.join(run.out, RAW_FOLDER, clipFile(c.id));
      if (existsSync(raw)) { await mkdir(path.dirname(kept), { recursive: true }); await rename(raw, kept); } else await rm(kept, { force: true });
    }
    await rename(path.join(staging, track), path.join(run.out, track));
    const manifest: VoiceManifest = {
      script: script.title, model, track, built: Date.now(),
      clips: parts.map(c => ({ ...known.get(c.id)!, title: c.title, start: c.start, slot: c.slot })),
    };
    await writeFile(path.join(staging, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    await rename(path.join(staging, 'manifest.json'), path.join(run.out, 'manifest.json'));
    // Keep the last takes of each sentence, and always the ones playing now (ED-15 #9).
    if (engine === 'elevenlabs') await pruneTakes(path.join(run.out, 'cache'), new Set(manifest.clips.filter(c => c.engine === 'elevenlabs').map(c =>
      `${c.id}.${elevenCacheKey({ voice: c.voice, model: c.model ?? model, settings: { ...DEFAULT_ELEVEN, ...c.eleven } }, { id: c.id, text: c.text, speed: c.speed, take: c.take ?? 0 })}`)));
    return manifest;
  } finally { await rm(staging, { recursive: true, force: true }); }
}

type VoiceEvent = { event: 'ready' } | { event: 'clip'; id: string; seconds: number; speed: number };

function speak(job: object, signal: AbortSignal | undefined, xtts: boolean, onEvent: (e: VoiceEvent) => void) {
  if (xtts) return pythonJob(xttsPython(), XTTS_RUNNER, job, { signal, setup: 'npm run voice:setup:xtts', onEvent, explain });
  const hf = voiceHfHome();
  return pythonJob(voicePython(), RUNNER, { ...job, backend: voiceBackend() }, {
    signal, setup: packaged() ? 'the installer in Settings › This computer' : 'npm run voice:setup', onEvent, explain,
    ...(hf && { env: { HF_HOME: hf, HF_HUB_OFFLINE: '1' } }),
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

/** Where a voice job speaks into, when not the board's own voice-over: a preview's folder, or a dub's. */
export interface VoiceTarget { out: string; name: string; dub?: string }

/**
 * Starts speaking a board's voice-over in the background. `after` runs once it is spoken, as part of the job, so the
 * page sees the job end only when it is done too (the Editor lays its edits out on the new audio there).
 */
export function startVoiceJob(board: string, run: Omit<VoiceRun, 'out' | 'name' | 'signal' | 'onClip'>, onDone?: () => void, target?: VoiceTarget, after?: () => Promise<void>): VoiceJob {
  if (job) throw Object.assign(new Error(`The voice-over for "${job.board}" is being spoken. Wait for it or stop it.`), { status: 409 });
  const kind = target?.dub ? 'dub' as const : target ? 'preview' as const : 'narration' as const;
  const current = { kind, ...(target?.dub && { dub: target.dub }), id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board, started: Date.now(), total: (run.clips ?? run.script.clips).length, done: [] as SpokenClip[], controller: new AbortController() };
  job = current;
  // A board set to has every run's noise taken out (VoiceSettings.clean), whoever started the run; a preview is heard as it came.
  const clean = async () => kind !== 'preview' && (await readStoryboard(board).catch(() => null))?.voice?.clean === true;
  hold(clean().then(clean => runVoice({ clean, ...run, out: target?.out ?? boardVoiceDir(board), name: target?.name ?? board, signal: current.controller.signal, onClip: c => current.done.push(c) }))
    .then(async () => {
      // A local voice (Kokoro, XTTS, VoiceStudio) says no word times of its own: each clip is aligned to its words now,
      // so the scenes anchored to words land on them (ElevenLabs aligns its own). A clip that cannot be keeps estimates.
      if (kind === 'narration' && run.engine !== 'elevenlabs') {
        (current as VoiceJob).phase = 'Measuring where each word is spoken';
        await import('./voice-align.ts').then(m => m.alignClips(board)).catch(e => console.error(`[voice] ${board}: aligning: ${(e as Error).message}`));
      }
      // The voice is spoken whatever happens after it: a failure there is reported, not the run's. On a long board it
      // takes minutes (every synced scene after a clip that changed length is solved again), so it is said.
      if (after) (current as VoiceJob).phase = 'Laying the cut out on the new voice and syncing the scenes to it';
      await after?.().catch(e => console.error(`[voice] ${board}: ${(e as Error).message}`));
      last = { id: current.id, board, finished: Date.now() };
    },
      e => { last = { id: current.id, board, finished: Date.now(), error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message }; })
    .finally(() => { if (job === current) job = null; onDone?.(); }));
  return publicJob(current);
}

/**
 * Other work on a board's clips, in a voice run's place: one of them at a time, followed and stopped the same way. What
 * is done when it is stopped stays done.
 */
export function startVoiceWork(board: string, kind: 'noise', total: number, work: (ctx: { signal: AbortSignal; done(clip: SpokenClip): void; phase(text: string): void }) => Promise<void>, dub?: string): VoiceJob {
  if (job) throw Object.assign(new Error(`The voice-over for "${job.board}" is being spoken. Wait for it or stop it.`), { status: 409 });
  const current = { kind, ...(dub && { dub }), id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, board, started: Date.now(), total, done: [] as SpokenClip[], controller: new AbortController() };
  job = current;
  hold(work({ signal: current.controller.signal, done: c => { current.done.push(c); }, phase: text => { (current as VoiceJob).phase = text; } })
    .then(() => { last = { kind, id: current.id, board, finished: Date.now(), ...(current.controller.signal.aborted && { error: 'Stopped.' }) }; },
      e => { last = { kind, id: current.id, board, finished: Date.now(), error: (e as Error).message }; })
    .finally(() => { if (job === current) job = null; }));
  return publicJob(current);
}

export function cancelVoiceJob(onlyPreview = false) {
  if (!job || (onlyPreview && job.kind !== 'preview')) return false;
  job.controller.abort();
  return true;
}

export const voiceJobStatus = () => ({ job: job && publicJob(job), last });


export const voicePreviewDir = (key: string) => path.join(RENDERS_DIR, 'voice-previews', key);
/** `clone`: for the narrator's own voice, the folder of the takes it is taken from, which changes as more are recorded. */
export function voicePreviewKey(settings: VoiceIdentity & { speed: number }, clone?: string): string {
  const engine = engineOf(settings);
  return createHash('sha256').update(JSON.stringify([2, modelOf(settings), engine, settings.voice, settings.speed, deliveryOf(settings), previewTextOf(settings), ...(engine === 'elevenlabs' ? [elevenKey(settings)] : []), ...(clone ? [clone] : [])])).digest('hex').slice(0, 32);
}

/** A preview has its own cache and uses the same GPU lock as narration; it never touches a storyboard. */
/** `line`: a line of a board's narration instead of the preview sentence (heard in the cloned voice, its takes first). */
export async function previewVoice(settings: VoiceIdentity & { speed: number }, line?: { text: string; board: string }): Promise<VoicePreview> {
  const cloneFrom = line && boardVoiceDir(line.board);
  const clone = isClonedVoice(settings) ? await cloneReference(cloneFrom) : undefined;
  const sample = voicePreviewKey(settings, clone && path.basename(clone.dir)), text = line?.text ?? previewTextOf(settings);
  const key = line ? createHash('sha256').update(JSON.stringify([sample, text])).digest('hex').slice(0, 32) : sample, out = voicePreviewDir(key);
  const result = (manifest: VoiceManifest): VoicePreview => ({ key, url: `/api/voice/preview/${key}.wav`, seconds: manifest.clips[0].seconds });
  const cached = await readVoiceManifest(out);
  if (cached?.track && cached.clips.length) return result(cached);
  return new Promise((resolve, reject) => {
    startVoiceJob('voice-preview', {
      ...settings, cloneFrom,
      script: { title: 'Voice preview', format: 'narration', clips: [{ id: 'sample', title: 'Voice preview', start: 0, text }] },
    }, () => {
      const error = last?.error;
      if (error) { reject(new Error(error)); return; }
      readVoiceManifest(out).then(m => m?.track && m.clips.length ? resolve(result(m)) : reject(new Error('The preview did not produce audio.')), reject);
    }, { out, name: 'preview' });
  });
}
