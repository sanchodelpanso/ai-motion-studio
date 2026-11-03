import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { resetStudio, setStudioTransport, studioCatalog } from '../tools/voice-voicestudio.ts';
import { encodeWav, decodeWav } from '../tools/wav.ts';
import { DEFAULT_VOICES, VOICE_MODELS, modelOf, sameVoice, validVoice } from '../src/voice/engines.ts';
import { checkStoryboard, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { VoiceScript } from '../src/voice/script.ts';

const { runVoice, voiceProblems } = await import('../tools/voice.ts');

const RATE = 48000;
/** 0.5 s of silence, a tone as long as the words at this speed (0.1 s a word at speed 1), 0.5 s of silence: what the engine sends back. */
function spoken(text: string, speed: number) {
  const pad = RATE / 2, tone = Math.round(RATE * text.split(/\s+/).length * 0.1 / speed), samples = new Float32Array(pad * 2 + tone);
  for (let i = 0; i < tone; i++) samples[pad + i] = Math.sin(i / RATE * 2 * Math.PI * 220) * 0.4;
  return encodeWav({ rate: RATE, samples });
}
const CATALOG = {
  voices: { voices: [
    { voice_id: 'alloy', id: 'alloy', name: 'Alloy', type: 'openai_alias' },
    { voice_id: '26df0f64', id: '26df0f64', name: '3b1b v2', type: 'profile', language: 'English' },
  ] },
  models: { data: [
    { id: 'tts-1', voicestudio: { kind: 'tts', alias_for_active_engine: true } },
    { id: 'voxcpm2', voicestudio: { kind: 'tts', alias_for_active_engine: false } },
    { id: 'mlx-audio', voicestudio: { kind: 'tts', alias_for_active_engine: false } },
    { id: 'mlx-whisper', voicestudio: { kind: 'stt', alias_for_active_engine: false } },
  ] },
};
type Call = { method: string; path: string; body?: Record<string, unknown> };
function mockStudio(running = true) {
  const calls: Call[] = [];
  resetStudio();
  setStudioTransport(async (method, pathname, json) => {
    if (!running) throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3900'), { code: 'ECONNREFUSED' });
    calls.push({ method, path: pathname, body: json as Record<string, unknown> });
    const ok = (body: object) => ({ status: 200, type: 'application/json', body: Buffer.from(JSON.stringify(body)) });
    if (pathname === '/v1/audio/voices') return ok(CATALOG.voices);
    if (pathname === '/v1/models') return ok(CATALOG.models);
    const b = json as { input: string; speed: number; voice: string };
    if (b.voice === 'gone') return { status: 404, type: 'application/json', body: Buffer.from(JSON.stringify({ error: { message: 'No voice profile "gone".' } })) };
    return { status: 200, type: 'audio/wav', body: spoken(b.input, b.speed) };
  });
  return calls;
}
const script = (texts: string[], slot?: number): VoiceScript => ({ title: 'Test', format: 'narration',
  clips: texts.map((text, i) => ({ id: `s${i}`, title: 'Scene', start: i * 10, text, ...(slot !== undefined && { slot }) })) });
const speeches = (calls: Call[]) => calls.filter(c => c.path === '/v1/audio/speech');

test('the catalog lists saved profiles and the engines, not the OpenAI aliases or the speech-to-text models', async () => {
  mockStudio();
  assert.deepEqual(await studioCatalog(true), { voices: [{ id: '26df0f64', name: '3b1b v2', language: 'English' }], models: ['voxcpm2', 'mlx-audio'] });
  assert.deepEqual(voiceProblems('voicestudio'), []);
});

test('a VoiceStudio voice-over is spoken a sentence at a time in the saved profile, trimmed, and kept until its words or voice change', async () => {
  const calls = mockStudio();
  await studioCatalog(true);
  const out = await mkdtemp(path.join(os.tmpdir(), 'studio-voice-'));
  const run = { engine: 'voicestudio' as const, voice: '26df0f64', speed: 1.1, script: script(['On January 27th the market snapped.', 'Nvidia lost about 590 billion dollars.']), out, name: 'board' };
  const manifest = await runVoice(run);
  const asked = speeches(calls);
  assert.equal(asked.length, 2);
  assert.deepEqual(asked[0].body, { model: 'voxcpm2', voice: '26df0f64', input: 'On January 27th the market snapped.', speed: 1.1, response_format: 'wav' });
  assert.ok(manifest.clips.every(c => c.engine === 'voicestudio' && c.model === 'voxcpm2' && c.voice === '26df0f64'));
  // The half-second of silence either side is cut down to the short edges every engine keeps.
  const clip = decodeWav(await readFile(path.join(out, manifest.clips[0].file)));
  assert.equal(clip.rate, RATE);
  assert.ok(Math.abs(manifest.clips[0].seconds - (6 * 0.1 / 1.1 + 0.12)) < 0.01, `${manifest.clips[0].seconds}`);
  assert.ok(decodeWav(await readFile(path.join(out, 'board.wav'))).samples.length > 0);

  // Another of its engines makes every clip stale (what the Voice tab speaks again), and is the one the clips record.
  assert.ok(manifest.clips.every(c => !sameVoice(c, { ...run, model: 'mlx-audio' }) && sameVoice(c, run)));
  const again = await runVoice({ ...run, model: 'mlx-audio' });
  assert.equal(speeches(calls).length, 4);
  assert.ok(speeches(calls).slice(2).every(c => c.body!.model === 'mlx-audio'));
  assert.ok(again.clips.every(c => c.model === 'mlx-audio'));
});

test('a sentence that overruns its slot is spoken once more as much faster as it needs, up to fit', async () => {
  const calls = mockStudio();
  await studioCatalog(true);
  const out = await mkdtemp(path.join(os.tmpdir(), 'studio-fit-'));
  // Ten words: 1 s of speech and its edges at speed 1, in a 0.8 s slot.
  const manifest = await runVoice({ engine: 'voicestudio', voice: 'default', speed: 1, fit: 1.2, script: script(['one two three four five six seven eight nine ten'], 0.8), out, name: 'fit' });
  const asked = speeches(calls).map(c => c.body!.speed as number);
  assert.equal(asked.length, 2);
  assert.equal(asked[0], 1);
  assert.equal(asked[1], 1.2);
  assert.equal(manifest.clips[0].speed, 1.2);
});

test('a profile VoiceStudio does not have, or VoiceStudio closed, is said plainly', async () => {
  mockStudio();
  await studioCatalog(true);
  const out = await mkdtemp(path.join(os.tmpdir(), 'studio-missing-'));
  await assert.rejects(runVoice({ engine: 'voicestudio', voice: 'deadbeef', speed: 1, script: script(['Hello there.']), out, name: 'x' }), /No voice "deadbeef"/);

  mockStudio(false);
  assert.equal(await studioCatalog(true), null);
  assert.match(voiceProblems('voicestudio')[0].message, /VoiceStudio is not running at http:\/\/127\.0\.0\.1:3900/);
  await assert.rejects(runVoice({ engine: 'voicestudio', voice: 'default', speed: 1, script: script(['Hello there.']), out, name: 'x' }), /VoiceStudio is not running/);
});

test('VoiceStudio voices validate as profile ids, keep their own model, and never take an ElevenLabs one', () => {
  assert.equal(DEFAULT_VOICES.voicestudio, 'default');
  assert.ok(validVoice('voicestudio', '26df0f64') && validVoice('voicestudio', 'default'));
  assert.ok(!validVoice('voicestudio', '../etc') && !validVoice('voicestudio', ''));
  assert.equal(modelOf({ engine: 'voicestudio' }), VOICE_MODELS.voicestudio);
  assert.equal(modelOf({ engine: 'voicestudio', model: 'mlx-audio' }), 'mlx-audio');
  // A board that was on ElevenLabs keeps its model setting; VoiceStudio does not speak with it, nor ElevenLabs with VoiceStudio's.
  assert.equal(modelOf({ engine: 'voicestudio', model: 'eleven_flash_v2_5' }), VOICE_MODELS.voicestudio);
  assert.equal(modelOf({ engine: 'elevenlabs', model: 'voxcpm2' }), VOICE_MODELS.elevenlabs);
  assert.ok(!sameVoice({ engine: 'voicestudio', voice: '26df0f64', model: 'voxcpm2' }, { engine: 'voicestudio', voice: '26df0f64', model: 'mlx-audio' }));
  assert.ok(sameVoice({ engine: 'voicestudio', voice: '26df0f64', model: 'voxcpm2' }, { engine: 'voicestudio', voice: '26df0f64' }));
});

test('a storyboard voiced by VoiceStudio passes the storyboard check', async () => {
  const doc = JSON.parse(await readFile(new URL('../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
  assert.deepEqual(checkStoryboard({ ...doc, voice: { script: '', engine: 'voicestudio', voice: '26df0f64', model: 'mlx-audio', speed: 1.1 } }).errors, []);
  assert.ok(checkStoryboard({ ...doc, voice: { script: '', engine: 'voicestudio', voice: '../x', speed: 1 } }).errors.length);
});
