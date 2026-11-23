// VoiceStudio (github.com/debpalash/VoiceStudio), running on this computer: its OpenAI-compatible speech API speaks
// each sentence with one of its engines (VoxCPM2, OmniVoice, …) in one of its saved voice profiles, cloned voices
// among them. The app must be open; nothing is installed here. VOICESTUDIO_URL points elsewhere (default
// http://127.0.0.1:3900); VOICESTUDIO_API_KEY is sent when the backend asks for one off loopback (its docs/api-auth.md).
import http from 'node:http';
import https from 'node:https';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR } from './paths.ts';
import { decodeWav, encodeWav, trimEdges, type Pcm } from './wav.ts';
import { stretchPcm } from './audio-stretch.ts';
import { fail } from './http.ts';
import { newSeed } from '../src/voice/emotion.ts';

export const studioUrl = () => (process.env.VOICESTUDIO_URL || 'http://127.0.0.1:3900').replace(/\/+$/, '');

export interface StudioVoice { id: string; name: string; language?: string }
export interface StudioCatalog { voices: StudioVoice[]; models: string[] }
interface Answer { status: number; type: string; body: Buffer }

/**
 * One request. node:http rather than fetch: a long sentence on a cold engine can take minutes before the first byte,
 * past fetch's five-minute header timeout. Swappable for tests.
 */
let transport = (method: 'GET' | 'POST', pathname: string, json?: object, signal?: AbortSignal) => new Promise<Answer>((resolve, reject) => {
  const url = new URL(`${studioUrl()}${pathname}`), body = json && Buffer.from(JSON.stringify(json));
  const key = process.env.VOICESTUDIO_API_KEY;
  const req = (url.protocol === 'https:' ? https : http).request(url, {
    method, signal,
    headers: { ...(body && { 'Content-Type': 'application/json', 'Content-Length': body.length }), ...(key && { Authorization: `Bearer ${key}` }) },
  }, res => {
    const chunks: Buffer[] = [];
    res.on('data', (c: Buffer) => chunks.push(c));
    res.on('end', () => resolve({ status: res.statusCode ?? 0, type: String(res.headers['content-type'] ?? ''), body: Buffer.concat(chunks) }));
    res.on('error', reject);
  });
  // Asking what it has is quick or VoiceStudio is not there; speaking takes as long as it takes.
  if (method === 'GET') req.setTimeout(3000, () => req.destroy(new Error('VoiceStudio did not answer.')));
  req.on('error', reject);
  req.end(body);
});
export function setStudioTransport(next: typeof transport) { transport = next; }

const notRunning = () => `VoiceStudio is not running at ${studioUrl()}. Open the VoiceStudio app (or set VOICESTUDIO_URL).`;

async function ask(method: 'GET' | 'POST', pathname: string, json?: object, signal?: AbortSignal): Promise<Answer> {
  try { return await transport(method, pathname, json, signal); } catch (e) {
    if (signal?.aborted || (e as Error).name === 'AbortError') throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    throw fail(503, notRunning());
  }
}

/** The message of an OpenAI-shaped error ({ error: { message } }) or a FastAPI one ({ detail }), or the text cut short. */
export function studioDetail(answer: Answer): string {
  const text = answer.body.toString('utf8');
  try {
    const j = JSON.parse(text) as { error?: { message?: string }; detail?: unknown };
    const message = j.error?.message ?? (typeof j.detail === 'string' ? j.detail : j.detail && typeof j.detail === 'object' && 'message' in j.detail ? String((j.detail as { message: unknown }).message) : undefined);
    if (message) return message;
  } catch { /* not JSON */ }
  return text.slice(0, 400) || `status ${answer.status}`;
}

// ---- whether it is running, and its voices: read synchronously by voiceProblems and the status, so kept fresh here ----

let known: { at: number; catalog: StudioCatalog | null; problem?: string } | null = null;
let checking: Promise<StudioCatalog | null> | null = null;

/** The voice profiles saved in VoiceStudio and its speech engines, asked again when `fresh` or older than a few seconds. */
export async function studioCatalog(fresh = false): Promise<StudioCatalog | null> {
  if (!fresh && known && Date.now() - known.at < 4000) return known.catalog;
  checking ??= (async () => {
    try {
      const [voices, models] = await Promise.all([ask('GET', '/v1/audio/voices'), ask('GET', '/v1/models')]);
      if (voices.status === 401 || voices.status === 403) throw new Error(`VoiceStudio refused the request: ${studioDetail(voices)} Set VOICESTUDIO_API_KEY.`);
      if (voices.status !== 200 || models.status !== 200) throw new Error(`VoiceStudio answered ${voices.status !== 200 ? voices.status : models.status}: ${studioDetail(voices.status !== 200 ? voices : models)}`);
      const v = JSON.parse(voices.body.toString('utf8')) as { voices: { id: string; name?: string; type?: string; language?: string }[] };
      const m = JSON.parse(models.body.toString('utf8')) as { data: { id: string; voicestudio?: { kind?: string; alias_for_active_engine?: boolean } }[] };
      const catalog: StudioCatalog = {
        // Profiles only: the OpenAI names (alloy, ash, …) all mean the engine's default voice, which `default` already is.
        voices: v.voices.filter(x => x.type === 'profile').map(x => ({ id: x.id, name: x.name || x.id, ...(x.language && { language: x.language }) })),
        // The engines themselves, not tts-1 and the other aliases for whichever one is active in the app.
        models: m.data.filter(x => x.voicestudio?.kind === 'tts' && !x.voicestudio.alias_for_active_engine).map(x => x.id),
      };
      known = { at: Date.now(), catalog };
    } catch (e) {
      known = { at: Date.now(), catalog: null, problem: (e as { status?: number }).status === 503 ? notRunning() : (e as Error).message };
    } finally { checking = null; }
    return known!.catalog;
  })();
  return checking;
}

/** What stands in the way, from the last check (a new one starts when it is old). Unknown yet counts as ready: speaking says why if not. */
export function studioProblems(): { message: string; fix?: string }[] {
  if (!known || Date.now() - known.at > 4000) void studioCatalog();
  return known && !known.catalog ? [{ message: known.problem ?? notRunning(), fix: 'Open the VoiceStudio app' }] : [];
}
export const studioVoiceIds = () => known?.catalog ? ['default', ...known.catalog.voices.map(v => v.id)] : [];
export const resetStudio = () => { known = null; checking = null; };

// ---- speaking ----

export interface StudioClip { id: string; text: string; speed: number; out: string; /** Seconds it has in the edit; spoken again faster up to `fit` when it overruns. */ slot?: number;
  /** A written direction for the delivery ("gentle, warm"), sent as `instruct`: VoxCPM2 takes it as a spoken-style prefix. */ instruct?: string;
  /** The take: the same words, direction and seed are the same audio. Drawn when left out, and reported with the clip. */ seed?: number;
  /** A recording of the sentence (a WAV file): converted to the voice with its delivery kept, not spoken from the words. */ source?: string }
export interface StudioRun { model: string; voice: string; language?: string; fit?: number; clips: StudioClip[]; signal?: AbortSignal; onClip?(e: { id: string; seconds: number; speed: number; /** Spoken: the take it was. */ seed?: number; /** Converted from a recording. */ performed?: true }): void }

/** The engine's range is 0.25–4; past what a narration needs, so it is held to the range the other engines have. */
const clampSpeed = (s: number) => Math.min(2, Math.max(0.5, s));

/**
 * Engines that take the `speed` and do nothing with it: VoxCPM2 speaks every line at its own pace (a line's length
 * varies ±10% from one take to the next, whatever the speed asked). They are asked for speed 1, and the clip is
 * stretched afterwards with its pitch kept, so the speed set on a board means the same for every engine.
 */
const IGNORES_SPEED = new Set(['voxcpm2']);

async function speakOne(run: StudioRun, text: string, speed: number, seed: number, instruct?: string): Promise<Pcm> {
  const want = clampSpeed(speed), stretch = IGNORES_SPEED.has(run.model) && Math.abs(want - 1) > 0.004;
  const answer = await ask('POST', '/v1/audio/speech', {
    model: run.model, voice: run.voice, input: text, speed: stretch ? 1 : want, response_format: 'wav', seed,
    ...(run.language && { language: run.language }), ...(instruct && { instruct }),
  }, run.signal);
  if (answer.status !== 200) throw fail(answer.status === 404 || answer.status === 409 ? 400 : answer.status >= 500 ? 502 : answer.status, `VoiceStudio could not speak "${text.slice(0, 60)}${text.length > 60 ? '…' : ''}" (${answer.status}): ${studioDetail(answer)}`);
  const pcm = trimEdges(decodeWav(answer.body));
  return stretch ? stretchPcm(pcm, want) : pcm;
}


/** One multipart form to VoiceStudio: text fields and one file. Converting a recording can take as long as speaking. */
function postForm(pathname: string, fields: Record<string, string>, file: { name: string; field: string; data: Buffer }, signal?: AbortSignal): Promise<Answer> {
  const boundary = `----studio${Math.random().toString(16).slice(2)}`, parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field}"; filename="${file.name}"\r\nContent-Type: audio/wav\r\n\r\n`), file.data, Buffer.from(`\r\n--${boundary}--\r\n`));
  const body = Buffer.concat(parts), url = new URL(`${studioUrl()}${pathname}`), key = process.env.VOICESTUDIO_API_KEY;
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).request(url, { method: 'POST', signal,
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': body.length, ...(key && { Authorization: `Bearer ${key}` }) } }, res => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, type: String(res.headers['content-type'] ?? ''), body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(body);
  });
}

/**
 * A recording of the sentence heard in the voice: VoiceStudio's /convert with `keep_delivery`, which converts the audio
 * itself (CosyVoice 3), so the speaker's timing, pauses and intonation stay and only the voice changes. Never re-speaks.
 */
export async function convertRecording(voice: string, recording: Buffer, signal?: AbortSignal): Promise<Pcm> {
  // Kept by what was recorded and the voice, so hearing it first and then using it converts once.
  const cache = path.join(RENDERS_DIR, 'voice-previews', 'performed', `${createHash('sha256').update(recording).update(voice).digest('hex').slice(0, 32)}.wav`);
  if (existsSync(cache)) return decodeWav(await readFile(cache));
  let answer: Answer;
  try { answer = await postForm('/convert', { profile_id: voice, keep_delivery: 'true', match_duration: 'false' }, { field: 'audio', name: 'recording.wav', data: recording }, signal); }
  catch (e) {
    if (signal?.aborted || (e as Error).name === 'AbortError') throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    throw fail(503, notRunning());
  }
  if (answer.status !== 200) throw fail(answer.status >= 500 ? 502 : 400, `VoiceStudio could not change the voice of the recording (${answer.status}): ${studioDetail(answer)}`);
  const made = JSON.parse(answer.body.toString('utf8')) as { audio_url?: string };
  if (!made.audio_url) throw fail(502, 'VoiceStudio answered without audio.');
  const audio = await ask('GET', made.audio_url, undefined, signal);
  if (audio.status !== 200) throw fail(502, `VoiceStudio made the audio but could not give it back (${audio.status}).`);
  const pcm = trimEdges(decodeWav(audio.body));
  await mkdir(path.dirname(cache), { recursive: true });
  await writeFile(cache, encodeWav(pcm));
  return pcm;
}
const convertOne = async (run: StudioRun, source: string) => convertRecording(run.voice, await readFile(source), run.signal);

/** Speaks every clip into its `out`, one at a time (VoiceStudio runs one engine on the GPU), each trimmed of its silent edges. */
export async function speakStudio(run: StudioRun): Promise<void> {
  if (run.clips.some(c => c.text.length > 4096)) throw fail(400, 'VoiceStudio speaks up to 4096 characters at a time; split the longer sentence.');
  for (const c of run.clips) {
    if (run.signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    if (c.source) {
      const pcm = await convertOne(run, c.source);
      await writeFile(c.out, encodeWav(pcm));
      run.onClip?.({ id: c.id, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), speed: 1, performed: true });
      continue;
    }
    const seed = c.seed ?? newSeed();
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
