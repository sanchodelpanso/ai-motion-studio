// The production voice: ElevenLabs text to speech with character timings (docs/editor-implementation-plan.md, ED-16).
// One request per sentence, the neighbouring sentences sent along so the intonation joins up. Every sentence spoken
// is kept in a content-addressed cache, so the same words, voice, settings and take never cost characters twice.
// The API key stays in this process (Settings, or ELEVENLABS_API_KEY; tools/api-keys.ts), as for music and effects in tools/sound.ts.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ELEVEN_SPEED, elevenKey, type ElevenSettings } from '../src/voice/engines.ts';
import { STS_MODEL } from '../src/voice/recording.ts';
import { shiftAlignment, type CharacterAlignment } from '../src/voice/alignment.ts';
import type { ElevenQuota, ElevenVoice } from '../src/voice/api.ts';
import { apiKey } from './api-keys.ts';
import { decodeWav, encodeWav, fromPcm16, trimEdges } from './wav.ts';
import { fail } from './http.ts';

const API = 'https://api.elevenlabs.io';
export const elevenProblems = () => apiKey('elevenlabs') ? [] : [{ message: 'Add your ElevenLabs API key in Settings (⚙) to voice with ElevenLabs.' }];

// Swappable for tests: the network, and the wait between retries.
let http: (url: string, init: RequestInit) => Promise<Response> = (url, init) => fetch(url, init);
let pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
export function setElevenTransport(transport: typeof http, wait?: typeof pause) { http = transport; if (wait) pause = wait; }

/** One API call. A 429 or a server error is tried again, up to four times, waiting longer each time. */
async function call(pathname: string, init: RequestInit = {}, signal?: AbortSignal): Promise<Response> {
  const key = apiKey('elevenlabs');
  if (!key) throw fail(503, elevenProblems()[0].message);
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    let response: Response | null = null;
    try {
      response = await http(`${API}${pathname}`, { ...init, signal, headers: { 'xi-api-key': key, ...(typeof init.body === 'string' && { 'Content-Type': 'application/json' }), ...init.headers } });
    } catch (e) {
      if ((e as Error).name === 'AbortError' || attempt >= 4) throw e;
    }
    if (response && response.status !== 429 && response.status < 500) return response;
    if (attempt >= 4) return response!;
    const after = Number(response?.headers.get('retry-after'));
    await pause(Number.isFinite(after) && after > 0 ? after * 1000 : 1000 * 2 ** attempt);
  }
}

/** ": <message>" from an ElevenLabs error body ({ detail: { message } } or { detail: "…" }), or the raw text cut short. */
export async function elevenDetail(response: Response): Promise<string> {
  const text = await response.text().catch(() => '');
  if (!text) return '.';
  try {
    const { detail } = JSON.parse(text) as { detail?: string | { message?: string } };
    const message = typeof detail === 'string' ? detail : detail?.message;
    if (message) return `: ${message}${response.status === 401 || /api.key/i.test(message) ? ' Check the key in Settings (⚙).' : ''}`;
  } catch { /* not JSON */ }
  return `: ${text.slice(0, 400)}`;
}

async function failure(response: Response, what: string): Promise<never> {
  throw fail(response.status, `ElevenLabs ${what} failed (${response.status})${await elevenDetail(response)}`);
}

let voicesCache: { at: number; voices: ElevenVoice[] } | null = null;
/** A new key may be a different account: its voices are listed afresh. */
export const forgetElevenVoices = () => { voicesCache = null; };
/** The account's voices, newest list at most ten minutes old. */
export async function elevenVoices(): Promise<ElevenVoice[]> {
  if (voicesCache && Date.now() - voicesCache.at < 600_000) return voicesCache.voices;
  const response = await call('/v2/voices?page_size=100');
  if (!response.ok) await failure(response, 'voice list');
  const body = await response.json() as { voices?: { voice_id: string; name: string; category?: string; labels?: Record<string, string>; preview_url?: string }[] };
  const voices = (body.voices ?? []).map(v => ({ id: v.voice_id, name: v.name, category: v.category ?? 'other', labels: v.labels ?? {}, ...(v.preview_url && { previewUrl: v.preview_url }) }));
  voicesCache = { at: Date.now(), voices };
  return voices;
}

/** Characters used and allowed this billing period. */
export async function elevenQuota(): Promise<ElevenQuota> {
  const response = await call('/v1/user/subscription');
  if (!response.ok) await failure(response, 'subscription check');
  const body = await response.json() as { character_count: number; character_limit: number; next_character_count_reset_unix?: number };
  return { used: body.character_count, limit: body.character_limit, ...(body.next_character_count_reset_unix && { resets: body.next_character_count_reset_unix * 1000 }) };
}

export interface ElevenClip {
  id: string;
  /** What is spoken, numbers already written out. */
  text: string;
  speed: number;
  /** Which take of the sentence: a new take is the same words with a new seed. */
  take: number;
  /** The sentences around it in the same scene, for continuous intonation. */
  previous?: string;
  next?: string;
}
export interface ElevenRun {
  voice: string;
  model: string;
  settings: ElevenSettings;
  clips: ElevenClip[];
  /** Where clip-<id>.wav and clip-<id>.align.json are written. */
  out: string;
  /** The content-addressed cache of every sentence spoken for this board. */
  cache: string;
  /** The most characters this run may spend; it stops before asking for more. */
  budget?: number;
  signal?: AbortSignal;
  onClip?(clip: { id: string; seconds: number; cached: boolean; key: string }): void;
}

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
/**
 * The cache key: the words, the voice and how it is set, the speed and the take. The neighbouring sentences are
 * left out on purpose: rewording one sentence must not cost characters for the unchanged ones around it.
 */
export const elevenCacheKey = (run: Pick<ElevenRun, 'voice' | 'model' | 'settings'>, clip: ElevenClip) =>
  hash([1, clip.text, run.voice, run.model, elevenKey({ engine: 'elevenlabs', eleven: run.settings }), clip.speed, clip.take]).slice(0, 24);
const seedOf = (clip: ElevenClip) => parseInt(hash([clip.id, clip.text, clip.take]).slice(0, 8), 16) % 4_294_967_295;
const cached = (cache: string, id: string, key: string) => ({ wav: path.join(cache, `${id}.${key}.wav`), align: path.join(cache, `${id}.${key}.align.json`) });

/** The output format the account allows, found once: 44.1 kHz PCM needs a higher tier than 24 kHz. */
let format: 'pcm_44100' | 'pcm_24000' | 'mp3_44100_128' | null = null;
export const resetElevenFormat = () => { format = null; };
const tierProblem = (status: number, detail: string) => [400, 401, 403, 422].includes(status) && /output_format|tier|subscription|pcm/i.test(detail);

/** How many characters these clips would cost: the ones not in the cache. */
export function elevenCost(run: Pick<ElevenRun, 'voice' | 'model' | 'settings' | 'clips' | 'cache'>) {
  return run.clips.filter(c => !existsSync(cached(run.cache, c.id, elevenCacheKey(run, c)).wav)).reduce((n, c) => n + c.text.length, 0);
}

/** Speaks the clips into `out`, from the cache where it can. Returns the characters spent. */
export async function speakEleven(run: ElevenRun): Promise<{ spent: number }> {
  await mkdir(run.cache, { recursive: true });
  const cost = elevenCost(run);
  if (run.budget !== undefined && cost > run.budget) throw fail(402, `This run needs ${cost} ElevenLabs characters; it was allowed ${run.budget}. Confirm the larger run to go ahead.`);
  let spent = 0, next = 0;
  const one = async (clip: ElevenClip) => {
    const key = elevenCacheKey(run, clip), file = cached(run.cache, clip.id, key);
    const wav = path.join(run.out, `clip-${clip.id}.wav`), align = path.join(run.out, `clip-${clip.id}.align.json`);
    if (existsSync(file.wav)) {
      await copyFile(file.wav, wav);
      if (existsSync(file.align)) await copyFile(file.align, align);
      const pcm = decodeWav(await readFile(wav));
      run.onClip?.({ id: clip.id, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), cached: true, key });
      return;
    }
    if (run.budget !== undefined && spent + clip.text.length > run.budget) throw fail(402, `Stopped at the budget of ${run.budget} ElevenLabs characters.`);
    const { pcm, alignment } = await speakOne(run, clip);
    const trimmed = trimEdges(pcm), seconds = trimmed.samples.length / trimmed.rate;
    const timings = alignment && shiftAlignment(alignment, trimmed.offset, seconds);
    await writeFile(wav, encodeWav(trimmed));
    if (timings) await writeFile(align, `${JSON.stringify({ source: 'elevenlabs', ...timings })}\n`);
    await copyFile(wav, file.wav);
    if (timings) await copyFile(align, file.align);
    spent += clip.text.length;
    run.onClip?.({ id: clip.id, seconds: +seconds.toFixed(3), cached: false, key });
  };
  // Until the account's format is known, the first sentence asks alone; then two at a time, fast enough and inside
  // every tier's concurrency limit.
  if (format === null && run.clips.length) await one(run.clips[next++]);
  const worker = async () => { while (next < run.clips.length) await one(run.clips[next++]); };
  await Promise.all([worker(), worker()]);
  return { spent };
}

async function speakOne(run: ElevenRun, clip: ElevenClip): Promise<{ pcm: { rate: number; samples: Float32Array }; alignment: CharacterAlignment | null }> {
  const body = {
    text: clip.text, model_id: run.model, seed: seedOf(clip),
    voice_settings: { stability: run.settings.stability, similarity_boost: run.settings.similarity, style: run.settings.style, use_speaker_boost: run.settings.speakerBoost,
      speed: Math.min(ELEVEN_SPEED.max, Math.max(ELEVEN_SPEED.min, clip.speed)) },
    ...(clip.previous && { previous_text: clip.previous }), ...(clip.next && { next_text: clip.next }),
    ...(run.settings.language && { language_code: run.settings.language }),
  };
  for (;;) {
    const asked = format ?? 'pcm_44100';
    const response = await call(`/v1/text-to-speech/${encodeURIComponent(run.voice)}/with-timestamps?output_format=${asked}`, { method: 'POST', body: JSON.stringify(body) }, run.signal);
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      // The account cannot have this format: step down once and remember it.
      if (tierProblem(response.status, detail) && asked !== 'mp3_44100_128') { format = asked === 'pcm_44100' ? 'pcm_24000' : 'mp3_44100_128'; continue; }
      throw fail(response.status, `ElevenLabs could not speak "${clip.text.slice(0, 60)}" (${response.status})${detail ? `: ${detail.slice(0, 300)}` : '.'}`);
    }
    format = asked;
    const reply = await response.json() as { audio_base64: string; alignment?: Alignment | null; normalized_alignment?: Alignment | null };
    const bytes = Buffer.from(reply.audio_base64, 'base64');
    const pcm = asked === 'mp3_44100_128' ? { rate: 44100, samples: fromPcm16(await decodeMp3(bytes, 44100)) } : { rate: asked === 'pcm_44100' ? 44100 : 24000, samples: fromPcm16(bytes) };
    const a = reply.alignment ?? reply.normalized_alignment;
    return { pcm, alignment: a ? { characters: a.characters, starts: a.character_start_times_seconds, ends: a.character_end_times_seconds } : null };
  }
}
/**
 * Speech to speech (ElevenLabs' voice changer): a recording spoken again in one of the account's voices, its reading
 * kept. Billed by the minute of audio (stsCredits), so callers keep what comes back.
 */
export async function changeVoice(voice: string, settings: ElevenSettings, wav: Buffer, signal?: AbortSignal): Promise<{ rate: number; samples: Float32Array }> {
  for (const asked of ['pcm_24000', 'mp3_44100_128'] as const) {
    const form = new FormData();
    form.append('audio', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'take.wav');
    form.append('model_id', STS_MODEL);
    form.append('voice_settings', JSON.stringify({ stability: settings.stability, similarity_boost: settings.similarity, style: settings.style, use_speaker_boost: settings.speakerBoost }));
    form.append('seed', String(parseInt(createHash('sha256').update(wav).digest('hex').slice(0, 8), 16) % 4_294_967_295));
    const response = await call(`/v1/speech-to-speech/${encodeURIComponent(voice)}?output_format=${asked}`, { method: 'POST', body: form }, signal);
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if (tierProblem(response.status, detail) && asked === 'pcm_24000') continue;
      let message = detail.slice(0, 300);
      try { const d = (JSON.parse(detail) as { detail?: string | { message?: string } }).detail; message = (typeof d === 'string' ? d : d?.message) ?? message; } catch { /* not JSON */ }
      throw fail(response.status, `ElevenLabs could not change the voice of a take (${response.status})${message ? `: ${message}` : '.'}`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    return asked === 'pcm_24000' ? { rate: 24000, samples: fromPcm16(bytes) } : { rate: 44100, samples: fromPcm16(await decodeMp3(bytes, 44100)) };
  }
  throw fail(502, 'ElevenLabs gave no audio for the take.');
}

type Alignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };

function decodeMp3(bytes: Buffer, rate: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-f', 's16le', '-ac', '1', '-ar', String(rate), 'pipe:1']);
    const out: Buffer[] = [];
    child.stdout.on('data', (b: Buffer) => out.push(b));
    child.on('error', () => reject(new Error('Decoding ElevenLabs MP3 needs ffmpeg. Install it with brew install ffmpeg.')));
    child.on('close', code => code === 0 ? resolve(Buffer.concat(out)) : reject(new Error('ffmpeg could not decode the ElevenLabs audio.')));
    child.stdin.end(bytes);
  });
}

/** A clip as its takes are kept: the words, the voice and how it is set, and the speed. */
export interface TakeOf { id: string; text: string; speed: number; voice: string; model: string; settings: ElevenSettings }
/** The most takes looked for of one sentence. */
const MAX_TAKES = 64;
export const takeKey = (clip: TakeOf, take: number) => elevenCacheKey(clip, { id: clip.id, text: clip.text, speed: clip.speed, take });
export const takeFiles = (cache: string, clip: TakeOf, take: number) => cached(cache, clip.id, takeKey(clip, take));

/** The takes of a sentence kept in the cache, oldest number first, each with its length and whether it is starred. */
export async function clipTakes(cache: string, clip: TakeOf): Promise<{ take: number; seconds: number; made: number; starred: boolean }[]> {
  const stars = await starredTakes(cache), out = [];
  for (let take = 0; take < MAX_TAKES; take++) {
    const file = takeFiles(cache, clip, take).wav;
    if (!existsSync(file)) continue;
    const pcm = decodeWav(await readFile(file));
    out.push({ take, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), made: (await stat(file)).mtimeMs, starred: stars.has(`${clip.id}.${takeKey(clip, take)}`) });
  }
  return out;
}

/** The number a new take of a sentence gets: one past every take kept, so it never lands on an earlier one. */
export async function nextTake(cache: string, clip: TakeOf, current = 0): Promise<number> {
  let last = current;
  for (let take = 0; take < MAX_TAKES; take++) if (existsSync(takeFiles(cache, clip, take).wav)) last = Math.max(last, take);
  return last + 1;
}

const starsFile = (cache: string) => path.join(cache, 'starred.json');
/** Takes starred to be kept for good, as "<clip id>.<key>". */
export async function starredTakes(cache: string): Promise<Set<string>> {
  try { return new Set(JSON.parse(await readFile(starsFile(cache), 'utf8')) as string[]); } catch { return new Set(); }
}
export async function starTake(cache: string, clip: TakeOf, take: number, starred: boolean) {
  const stars = await starredTakes(cache), key = `${clip.id}.${takeKey(clip, take)}`;
  if (starred) stars.add(key); else stars.delete(key);
  await mkdir(cache, { recursive: true });
  await writeFile(`${starsFile(cache)}.tmp`, JSON.stringify([...stars].sort()));
  await rename(`${starsFile(cache)}.tmp`, starsFile(cache));
}

/**
 * Keeps the cache to the last `keep` takes of each clip (ED-15 #9), newest first, never removing a take in
 * `protect` (the ones playing now) or a starred one. Takes of reworded sentences stay `graceDays` so an undo is free.
 */
export async function pruneTakes(cache: string, playing: Set<string>, { keep = 5, graceDays = 30, now = Date.now() } = {}) {
  if (!existsSync(cache)) return;
  const protect = new Set([...playing, ...await starredTakes(cache)]);
  const takes = new Map<string, { key: string; at: number }[]>();
  for (const name of await readdir(cache)) {
    const m = /^(.+)\.([a-f0-9]{24})\.wav$/.exec(name);
    if (!m) continue;
    const list = takes.get(m[1]) ?? [];
    list.push({ key: m[2], at: (await stat(path.join(cache, name))).mtimeMs });
    takes.set(m[1], list);
  }
  for (const [id, list] of takes) {
    list.sort((a, b) => b.at - a.at);
    const live = list.some(t => protect.has(`${id}.${t.key}`));
    for (const [i, t] of list.entries()) {
      // A clip with nothing playing from the cache was reworded or removed: its takes wait out the grace period.
      const expired = live ? i >= keep : now - t.at > graceDays * 86_400_000;
      if (!expired || protect.has(`${id}.${t.key}`)) continue;
      const file = cached(cache, id, t.key);
      await rm(file.wav, { force: true }); await rm(file.align, { force: true });
    }
  }
}
