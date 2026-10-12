import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, utimes } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { elevenCost, pruneTakes, resetElevenFormat, setElevenTransport, speakEleven, type ElevenRun } from '../tools/voice-eleven.ts';
import { decodeWav } from '../tools/wav.ts';
import { alignmentWords, shiftAlignment } from '../src/voice/alignment.ts';
import { DEFAULT_ELEVEN, VOICE_MODELS, sameVoice } from '../src/voice/engines.ts';

process.env.ELEVENLABS_API_KEY = 'test-key';
// The Kokoro voices downloaded too, as on a Mac set up for drafting: an ElevenLabs voice is not looked for among them.
process.env.HF_HOME = mkdtempSync(path.join(os.tmpdir(), 'eleven-hf-'));
const kokoro = path.join(process.env.HF_HOME, 'hub', `models--${VOICE_MODELS.kokoro.replace('/', '--')}`, 'snapshots', 'test', 'voices');
mkdirSync(kokoro, { recursive: true });
writeFileSync(path.join(kokoro, 'af_heart.safetensors'), '');
const { listVoices, runVoice, voiceProblems } = await import('../tools/voice.ts');

/** 0.3 s of silence, then a 440 Hz tone for the word, then 0.3 s of silence, as 16-bit PCM. */
function speech(rate: number, seconds = 0.6) {
  const pad = Math.round(rate * 0.3), tone = Math.round(rate * seconds), out = Buffer.alloc((pad * 2 + tone) * 2);
  for (let i = 0; i < tone; i++) out.writeInt16LE(Math.round(Math.sin(i / rate * 2 * Math.PI * 440) * 12000), (pad + i) * 2);
  return out;
}
function reply(text: string, rate: number) {
  const chars = [...text], step = 0.6 / chars.length;
  return { audio_base64: speech(rate).toString('base64'), alignment: { characters: chars, character_start_times_seconds: chars.map((_, i) => +(0.3 + i * step).toFixed(3)), character_end_times_seconds: chars.map((_, i) => +(0.3 + (i + 1) * step).toFixed(3)) } };
}
type Call = { url: string; body: Record<string, unknown>; key: string | null };
function mockApi(handle?: (call: Call, n: number) => Response | undefined) {
  const calls: Call[] = [];
  setElevenTransport(async (url, init) => {
    const call = { url, body: init.body ? JSON.parse(String(init.body)) : {}, key: new Headers(init.headers).get('xi-api-key') };
    calls.push(call);
    const custom = handle?.(call, calls.length);
    if (custom) return custom;
    const rate = url.includes('pcm_24000') ? 24000 : 44100;
    return Response.json(reply(String(call.body.text), rate));
  }, async () => undefined);
  resetElevenFormat();
  return calls;
}
const tmp = () => mkdtemp(path.join(os.tmpdir(), 'eleven-'));
const run = (out: string, clips: ElevenRun['clips'], extra: Partial<ElevenRun> = {}): ElevenRun => ({ voice: 'JBFqnCBsd6RMkjVDRZzb', model: 'eleven_multilingual_v2', settings: DEFAULT_ELEVEN, clips, out, cache: path.join(out, 'cache'), ...extra });

test('a sentence comes back as a trimmed WAV with its character timings moved to match', async () => {
  const calls = mockApi(), out = await tmp();
  try {
    const { spent } = await speakEleven(run(out, [{ id: 's__m1', text: 'Hi there.', speed: 1.4, take: 0, previous: 'Before.', next: 'After.' }]));
    assert.equal(spent, 9);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/v1\/text-to-speech\/JBFqnCBsd6RMkjVDRZzb\/with-timestamps\?output_format=pcm_44100$/);
    assert.equal(calls[0].key, 'test-key');
    assert.deepEqual(calls[0].body.voice_settings, { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1.2 });
    assert.equal(calls[0].body.previous_text, 'Before.');
    assert.equal(calls[0].body.next_text, 'After.');
    assert.equal(calls[0].body.model_id, 'eleven_multilingual_v2');
    assert.equal(typeof calls[0].body.seed, 'number');
    const wav = decodeWav(await readFile(path.join(out, 'clip-s__m1.wav')));
    assert.equal(wav.rate, 44100);
    // 0.04 s kept before the speech and 0.08 s after it, as kokoro.py trims.
    assert.ok(Math.abs(wav.samples.length / wav.rate - 0.72) < 0.002);
    const align = JSON.parse(await readFile(path.join(out, 'clip-s__m1.align.json'), 'utf8'));
    assert.equal(align.source, 'elevenlabs');
    assert.ok(Math.abs(align.starts[0] - 0.04) < 0.002);
    assert.deepEqual(alignmentWords(align).map(w => w.text), ['Hi', 'there.']);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('a sentence already spoken comes from the cache and costs nothing', async () => {
  const calls = mockApi(), out = await tmp(), clip = { id: 'a__m1', text: 'Same words.', speed: 1, take: 0 };
  try {
    await speakEleven(run(out, [clip]));
    assert.equal(elevenCost(run(out, [clip])), 0);
    const again = await speakEleven(run(out, [{ ...clip, previous: 'A reworded neighbour.' }]));
    assert.equal(again.spent, 0);
    assert.equal(calls.length, 1);
    assert.equal(elevenCost(run(out, [{ ...clip, take: 1 }])), 11);
    assert.equal(elevenCost(run(out, [clip], { settings: { ...DEFAULT_ELEVEN, stability: 0.9 } })), 11);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('a run over its character budget stops before asking for anything', async () => {
  const calls = mockApi(), out = await tmp();
  try {
    await assert.rejects(speakEleven(run(out, [{ id: 'x', text: 'Twelve chars', speed: 1, take: 0 }], { budget: 11 })), (e: Error & { status?: number }) => e.status === 402 && /needs 12/.test(e.message));
    assert.equal(calls.length, 0);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('rate limits are waited out, and an account without 44.1 kHz PCM steps down to 24 kHz once', async () => {
  const out = await tmp();
  try {
    let calls = mockApi((_, n) => n === 1 ? new Response('slow down', { status: 429 }) : undefined);
    await speakEleven(run(out, [{ id: 'r', text: 'Retry.', speed: 1, take: 0 }]));
    assert.equal(calls.length, 2);
    calls = mockApi((c, n) => n === 1 ? new Response('{"detail":{"status":"output_format_not_allowed","message":"pcm_44100 needs the Pro tier"}}', { status: 403 }) : undefined);
    await speakEleven(run(out, [{ id: 't', text: 'Tier.', speed: 1, take: 0 }, { id: 'u', text: 'Later.', speed: 1, take: 0 }]));
    assert.match(calls[1].url, /pcm_24000/);
    assert.ok(calls.slice(1).every(c => c.url.includes('pcm_24000')), 'remembered for the rest of the run');
    assert.equal(decodeWav(await readFile(path.join(out, 'clip-t.wav'))).rate, 24000);
    calls = mockApi(() => new Response('{"detail":"invalid voice"}', { status: 404 }));
    await assert.rejects(speakEleven(run(out, [{ id: 'v', text: 'Nope.', speed: 1, take: 0 }])), /could not speak "Nope\." \(404\)/);
    assert.equal(calls.length, 1, 'a client error is not retried');
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('words come from characters, with punctuation kept and Cyrillic intact', () => {
  const text = 'Привіт,  світе! 3 × 4', chars = [...text];
  const words = alignmentWords({ characters: chars, starts: chars.map((_, i) => i / 10), ends: chars.map((_, i) => (i + 1) / 10) });
  assert.deepEqual(words.map(w => w.text), ['Привіт,', 'світе!', '3', '×', '4']);
  assert.deepEqual([words[1].start, words[1].end], [0.9, 1.5]);
  const shifted = shiftAlignment({ characters: ['a', 'b'], starts: [0.1, 0.5], ends: [0.5, 2] }, 0.2, 1);
  assert.deepEqual([shifted.starts, shifted.ends], [[0, 0.3], [0.3, 1]]);
});

test('a board voiced with ElevenLabs: clips, a track, takes, and only the last takes kept', async () => {
  const calls = mockApi(), out = await tmp();
  const script = { title: 'T', format: 'clips' as const, runtime: 6, clips: [
    { id: 'one__m1', title: 'One', start: 0, slot: 3, text: 'First sentence.' },
    { id: 'one__m2', title: 'One', start: 3, slot: 3, text: 'Second sentence.' },
  ] };
  const base = { engine: 'elevenlabs' as const, voice: 'JBFqnCBsd6RMkjVDRZzb', speed: 1, script, out, name: 'board', budget: 1000 };
  try {
    assert.deepEqual(voiceProblems('elevenlabs'), []);
    assert.deepEqual(listVoices(), ['af_heart']);
    const first = await runVoice(base);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].body.previous_text, 'First sentence.');
    assert.deepEqual(first.clips.map(c => [c.id, c.take, c.aligned, c.engine, c.model]), [['one__m1', 0, true, 'elevenlabs', 'eleven_multilingual_v2'], ['one__m2', 0, true, 'elevenlabs', 'eleven_multilingual_v2']]);
    assert.ok(sameVoice(first.clips[0], { engine: 'elevenlabs', voice: base.voice }));
    assert.ok(!sameVoice(first.clips[0], { engine: 'elevenlabs', voice: base.voice, eleven: { ...DEFAULT_ELEVEN, style: 0.4 } }));
    const track = decodeWav(await readFile(path.join(out, 'board.wav')));
    assert.ok(Math.abs(track.samples.length / track.rate - 6) < 0.01);
    assert.ok(existsSync(path.join(out, 'clip-one__m2.align.json')));
    // Unchanged: nothing to speak. A retake of one sentence: one request, take 1, take 0 still in the cache.
    await runVoice(base);
    assert.equal(calls.length, 2);
    const retake = await runVoice({ ...base, clips: [script.clips[1]], newTake: ['one__m2'] });
    assert.equal(calls.length, 3);
    assert.equal(retake.clips.find(c => c.id === 'one__m2')!.take, 1);
    assert.equal((await readdir(path.join(out, 'cache'))).filter(f => f.startsWith('one__m2.') && f.endsWith('.wav')).length, 2);
    for (let k = 0; k < 6; k++) await runVoice({ ...base, clips: [script.clips[1]], newTake: ['one__m2'] });
    const left = (await readdir(path.join(out, 'cache'))).filter(f => f.startsWith('one__m2.') && f.endsWith('.wav'));
    assert.equal(left.length, 5);
    await assert.rejects(runVoice({ ...base, clips: [script.clips[0]], newTake: ['one__m1'], budget: 3 }), /needs 15/);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('takes of a reworded sentence wait 30 days; the take playing is never removed', async () => {
  const dir = await tmp();
  try {
    const { writeFile } = await import('node:fs/promises');
    const old = Date.now() - 40 * 86_400_000;
    const take = async (id: string, key: string, at: number) => {
      await writeFile(path.join(dir, `${id}.${key.repeat(24)}.wav`), '');
      await utimes(path.join(dir, `${id}.${key.repeat(24)}.wav`), at / 1000, at / 1000);
    };
    // "live" plays take b; its older take a is one of its last five. "reworded" plays nothing any more: its old take
    // has waited out the grace period, its recent one has not.
    await take('live', 'a', old); await take('live', 'b', old);
    await take('reworded', 'c', old); await take('reworded', 'd', Date.now() - 86_400_000);
    await pruneTakes(dir, new Set([`live.${'b'.repeat(24)}`]));
    assert.deepEqual((await readdir(dir)).sort(), [`live.${'a'.repeat(24)}.wav`, `live.${'b'.repeat(24)}.wav`, `reworded.${'d'.repeat(24)}.wav`]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
