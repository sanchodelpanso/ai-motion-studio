import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SoundAsset, SoundEffectAsset, SoundManifest } from '../src/sound/api.ts';
import type { SoundProvider } from '../src/sound/api.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { apiKey } from './api-keys.ts';
import { elevenDetail } from './voice-eleven.ts';
import { besideData, packaged, venvPython } from './local-runtime.ts';
import { RENDERS_DIR } from './paths.ts';

/**
 * Stable Audio 3's official runtimes: MLX on Apple Silicon (music by Medium), LiteRT on the CPU everywhere else, Windows
 * among them (music by Small Music: Medium on a CPU is too slow to wait for). STABLE_AUDIO_RUNTIME picks one by hand.
 */
export const SOUND_RUNTIME: 'mlx' | 'tflite' = process.env.STABLE_AUDIO_RUNTIME === 'mlx' || process.env.STABLE_AUDIO_RUNTIME === 'tflite'
  ? process.env.STABLE_AUDIO_RUNTIME : process.platform === 'darwin' && process.arch === 'arm64' ? 'mlx' : 'tflite';
export const MUSIC_MODEL = SOUND_RUNTIME === 'mlx' ? 'Stable Audio 3 Medium' : 'Stable Audio 3 Small Music';
export const EFFECTS_MODEL = 'Stable Audio 3 Small SFX';
const MUSIC = SOUND_RUNTIME === 'mlx' ? { dit: 'medium', decoder: 'same-l', max: 380 } : { dit: 'sm-music', decoder: 'same-s', max: 120 };
export const ELEVEN_MUSIC_MODEL = 'music_v2_5';
export const ELEVEN_EFFECTS_MODEL = 'eleven_text_to_sound_v2';
/** The official repository, beside the studio like the local voice (the desktop app's in its data folder). */
export const STABLE_AUDIO_HOME = besideData('stable-audio-3');
/**
 * The commit the setup page downloads (tools/setup.ts). Its runtimes fetch weights from the Hugging Face repo's main
 * branch, unpinned, so the code has to keep up: the DiTs were rebuilt as rung models on 2026-10-29, which code from
 * before then cannot load (IndexError in BakedDiT).
 */
export const STABLE_AUDIO_COMMIT = '790793b89ddceea612be9ce42ff6830d18f6fa57';
/** The runtime's folder; STABLE_AUDIO_DIR names one somewhere else. */
export const STABLE_AUDIO_DIR = process.env.STABLE_AUDIO_DIR
  ? path.resolve(process.env.STABLE_AUDIO_DIR)
  : path.join(STABLE_AUDIO_HOME, 'optimized', SOUND_RUNTIME);
/** Marks a copy the setup page downloaded (tools/setup.ts), with its commit; a git checkout made by hand has none. */
export const STABLE_AUDIO_MARK = () => path.join(STABLE_AUDIO_HOME, '.studio-commit');
/**
 * The runtimes fetch weights into the Hugging Face cache and link them into models/. A copy the setup page made keeps
 * that cache inside it, so all of it is in one folder; a checkout made by hand keeps the user's own cache.
 */
export const stableAudioEnv = (): NodeJS.ProcessEnv => existsSync(STABLE_AUDIO_MARK()) ? { HF_HOME: path.join(STABLE_AUDIO_HOME, 'hf') } : {};
/** The runtime's Python, which its installer makes. */
export const stableAudioPython = () => venvPython(path.join(STABLE_AUDIO_DIR, '.venv'));
export const soundProblems = () => existsSync(stableAudioPython()) ? []
  : [`Stable Audio 3 is not installed. Install it in Settings › This computer${!packaged() && SOUND_RUNTIME === 'mlx' ? ', or run npm run sound:setup' : ''}.`];
export const boardSoundDir = (board: string) => path.join(RENDERS_DIR, 'sound', board);
const manifestPath = (board: string) => path.join(boardSoundDir(board), 'manifest.json');
const defaults = (): SoundManifest => ({ built: Date.now(), musicVolume: 0.22, effectsVolume: 0.75, effects: [] });

export async function readSoundManifest(board: string): Promise<SoundManifest | null> {
  try {
    const value = JSON.parse(await readFile(manifestPath(board), 'utf8')) as SoundManifest;
    if (!value || !Array.isArray(value.effects)) return null;
    // A manifest from before the library holds its one track there.
    return { ...value, musicVolume: value.musicVolume ?? 0.22, effectsVolume: value.effectsVolume ?? 0.75, library: value.library ?? (value.music ? [value.music] : []) };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

async function save(board: string, manifest: SoundManifest) {
  const dir = boardSoundDir(board), file = manifestPath(board), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(dir, { recursive: true });
  await writeFile(tmp, `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(tmp, file);
  return manifest;
}

async function audioFile(board: string, relative: string, bytes: Buffer) {
  const file = path.join(boardSoundDir(board), relative), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, bytes);
  await rename(tmp, file);
}

function stableAudio(prompt: string, kind: 'music' | 'sfx', seconds: number, output: string): Promise<void> {
  const problems = soundProblems();
  if (problems.length) throw Object.assign(new Error(`${problems.join(' ')} Uploading audio works without the model.`), { status: 503 });
  const args = ['--prompt', prompt, '--dit', kind === 'music' ? MUSIC.dit : 'sm-sfx', '--decoder', kind === 'music' ? MUSIC.decoder : 'same-s', '--seconds', String(seconds), '--out', output];
  // MLX through its sa3 wrapper (bash); LiteRT through its script, as sa3.bat runs it on Windows.
  const [cmd, ...pre] = SOUND_RUNTIME === 'mlx' ? [path.join(STABLE_AUDIO_DIR, 'sa3')] : [stableAudioPython(), path.join(STABLE_AUDIO_DIR, 'scripts', 'sa3_tflite.py')];
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, [...pre, ...args], { cwd: STABLE_AUDIO_DIR, env: { ...process.env, PYTHONIOENCODING: 'utf-8', ...stableAudioEnv() }, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let error = '';
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => { error = (error + chunk).slice(-4000); });
    child.on('error', reject);
    child.on('close', code => code === 0 && existsSync(output) ? resolve() : reject(Object.assign(new Error(`Stable Audio 3 failed${code === null ? '' : ` (exit ${code})`}${error.trim() ? `: ${error.trim().split('\n').slice(-4).join(' · ')}` : '.'}`), { status: 500 })));
  });
}

async function eleven(pathname: string, body: unknown): Promise<Buffer> {
  const key = apiKey('elevenlabs');
  if (!key) throw Object.assign(new Error('Add your ElevenLabs API key in Settings (⚙) before using the ElevenLabs provider.'), { status: 503 });
  const response = await fetch(`https://api.elevenlabs.io${pathname}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': key }, body: JSON.stringify(body) });
  if (!response.ok) {
    throw Object.assign(new Error(`ElevenLabs generation failed (${response.status})${await elevenDetail(response)}`), { status: response.status });
  }
  return Buffer.from(await response.arrayBuffer());
}

/** A new track's file: each is kept in the board's library under a name of its own. */
const trackFile = (ext: string) => `music/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${ext}`;
/** The manifest with a new track in the library: the board's track too, unless it was made for one section. */
const withTrack = (old: SoundManifest, track: SoundAsset, section = false): SoundManifest => ({ ...old, built: track.built, ...(!section && { music: track }), library: [...(old.library ?? []), track] });

/**
 * A track for the whole video, or for `seconds` of one section (ED-10). A section's track only joins the library: it
 * never loops under the whole video.
 */
export async function generateMusic(doc: StoryboardDoc, prompt: string, provider: SoundProvider, seconds = doc.duration, section = false) {
  const dir = boardSoundDir(doc.id), relative = trackFile(provider === 'local' ? 'wav' : 'mp3'), file = path.join(dir, relative);
  await mkdir(path.dirname(file), { recursive: true });
  if (provider === 'local') {
    const tmp = `${file}.${process.pid}.tmp.wav`;
    await stableAudio(`${prompt}. Instrumental only, no speech or vocals. Make a seamless loop with a clean edit point.`, 'music', Math.max(10, Math.min(MUSIC.max, Math.ceil(seconds))), tmp);
    await rename(tmp, file);
  } else {
    if (seconds > 600) throw Object.assign(new Error('ElevenLabs Music can generate up to 10 minutes.'), { status: 400 });
    await audioFile(doc.id, relative, await eleven('/v1/music?output_format=mp3_44100_128', { prompt, music_length_ms: Math.max(3000, Math.round(seconds * 1000)), model_id: ELEVEN_MUSIC_MODEL, force_instrumental: true }));
  }
  const old = await readSoundManifest(doc.id) ?? defaults(), built = Date.now();
  return save(doc.id, withTrack(old, { file: relative, prompt, model: provider === 'local' ? MUSIC_MODEL : `ElevenLabs ${ELEVEN_MUSIC_MODEL}`, built }, section));
}

/** Makes a track of the library the board's track. */
export async function useMusic(board: string, file: string) {
  const old = await readSoundManifest(board) ?? defaults(), track = old.library?.find(t => t.file === file);
  if (!track) throw Object.assign(new Error('That track is not in the library.'), { status: 404 });
  return save(board, { ...old, built: Date.now(), music: track });
}

export async function generateEffect(doc: StoryboardDoc, sceneId: string, cueIndex: number, prompt: string, provider: SoundProvider) {
  const scene = doc.scenes.find(s => s.id === sceneId), cue = scene?.sfx?.[cueIndex];
  if (!scene || !cue) throw Object.assign(new Error('That sound cue is no longer in this storyboard.'), { status: 400 });
  const id = `${scene.id}-${cueIndex}`, file = `effects/${id}.${provider === 'local' ? 'wav' : 'mp3'}`, dir = path.join(boardSoundDir(doc.id), 'effects');
  await mkdir(dir, { recursive: true });
  if (provider === 'local') {
    const tmp = path.join(dir, `${id}.${process.pid}.wav`);
    await stableAudio(`${prompt}. Clean isolated one-shot sound effect, no music, no speech.`, 'sfx', 4, tmp);
    await rename(tmp, path.join(boardSoundDir(doc.id), file));
  } else {
    await audioFile(doc.id, file, await eleven('/v1/sound-generation?output_format=mp3_44100_128', { text: prompt, loop: false, model_id: ELEVEN_EFFECTS_MODEL }));
  }
  const old = await readSoundManifest(doc.id) ?? defaults(), built = Date.now();
  const previous = old.effects.find(e => e.id === id);
  if (previous && previous.file !== file) await rm(path.join(boardSoundDir(doc.id), previous.file), { force: true });
  const effect: SoundEffectAsset = { id, scene: scene.id, cue: cueIndex, at: scene.start + cue[0], text: cue[1], prompt, file, model: provider === 'local' ? EFFECTS_MODEL : `ElevenLabs ${ELEVEN_EFFECTS_MODEL}`, built };
  return save(doc.id, { ...old, built, effects: [...old.effects.filter(e => e.id !== id), effect].sort((a, b) => a.at - b.at) });
}

export async function saveSoundSettings(board: string, musicVolume: number, effectsVolume: number) {
  const old = await readSoundManifest(board) ?? defaults();
  return save(board, { ...old, built: Date.now(), musicVolume, effectsVolume });
}

export async function removeSound(board: string, kind: 'music' | 'effect', id?: string) {
  const old = await readSoundManifest(board) ?? defaults();
  if (kind === 'music') {
    // A track of the library, the board's track unless another is named; the board's track is then the newest left.
    const file = id ?? old.music?.file, library = (old.library ?? []).filter(t => t.file !== file);
    if (file && (old.library ?? []).some(t => t.file === file)) await rm(path.join(boardSoundDir(board), file), { force: true });
    const { music, ...rest } = old;
    const next = music && music.file !== file ? music : library.at(-1);
    return save(board, { ...rest, built: Date.now(), library, ...(next && { music: next }) });
  }
  const found = old.effects.find(e => e.id === id);
  if (found) await rm(path.join(boardSoundDir(board), found.file), { force: true });
  return save(board, { ...old, built: Date.now(), effects: old.effects.filter(e => e.id !== id) });
}

const EXTENSIONS: Record<string, string> = {
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mp4': 'm4a',
  'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/flac': 'flac', 'audio/x-flac': 'flac',
};

export async function uploadSound(doc: StoryboardDoc, kind: 'music' | 'effect', bytes: Buffer, mime: string, name: string, meta: { scene?: string; cue?: number; prompt?: string }) {
  if (!bytes.length || bytes.length > 100 * 1024 * 1024) throw Object.assign(new Error('Choose an audio file up to 100 MB.'), { status: 400 });
  const fromName = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.exec(name)?.[1].toLowerCase(), ext = EXTENSIONS[mime.split(';')[0]] ?? fromName;
  if (!ext) throw Object.assign(new Error('Choose an MP3, WAV, M4A, AAC, OGG or FLAC audio file.'), { status: 400 });
  const old = await readSoundManifest(doc.id) ?? defaults(), built = Date.now();
  if (kind === 'music') {
    const file = trackFile(ext);
    await audioFile(doc.id, file, bytes);
    return save(doc.id, withTrack(old, { file, prompt: meta.prompt ?? name, model: 'uploaded', built, uploaded: true }));
  }
  const scene = doc.scenes.find(s => s.id === meta.scene), cueIndex = meta.cue, cue = scene && Number.isInteger(cueIndex) ? scene.sfx?.[cueIndex!] : undefined;
  if (!scene || cueIndex === undefined || !cue) throw Object.assign(new Error('Choose a current sound cue for this file.'), { status: 400 });
  const id = `${scene.id}-${cueIndex}`, file = `effects/${id}.${ext}`, previous = old.effects.find(e => e.id === id);
  if (previous && previous.file !== file) await rm(path.join(boardSoundDir(doc.id), previous.file), { force: true });
  await audioFile(doc.id, file, bytes);
  const effect: SoundEffectAsset = { id, scene: scene.id, cue: cueIndex, at: scene.start + cue[0], text: cue[1], prompt: meta.prompt ?? name, file, model: 'uploaded', built, uploaded: true };
  return save(doc.id, { ...old, built, effects: [...old.effects.filter(e => e.id !== id), effect].sort((a, b) => a.at - b.at) });
}

