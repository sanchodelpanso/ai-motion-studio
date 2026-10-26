import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_VOICES, QWEN_VOICES, RU_PREVIEW_TEXT, VOICE_MODELS, deliveryOf, previewTextOf, sameVoice, validVoice } from './engines.ts';
import { voicePreviewKey } from '../../tools/voice.ts';
import { checkStoryboard, type StoryboardDoc } from '../storyboard/types.ts';
import { applyMeasuredVoice, voiceTrackMatches } from '../storyboard/voice-timing.ts';
import { narrationScript } from '../storyboard/narration.ts';
import { speakable } from './script.ts';

const original = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;

test('legacy Kokoro recordings remain usable, but engine, model and delivery changes invalidate recordings', () => {
  assert.ok(sameVoice({ voice: 'af_heart' }, { voice: 'af_heart' }));
  const settings = { engine: 'qwen' as const, voice: 'Ryan', instructions: 'Sound curious.' };
  const clip = { ...settings, model: VOICE_MODELS.qwen };
  assert.ok(sameVoice(clip, { ...settings, instructions: ' Sound curious. ' }));
  assert.ok(!sameVoice(clip, { ...settings, instructions: 'Sound calm.' }));
  assert.ok(!sameVoice(clip, { ...settings, voice: 'Aiden' }));
  assert.ok(!sameVoice({ ...clip, model: 'another-model' }, settings));
  assert.ok(!sameVoice({ voice: 'Ryan' }, settings));
  assert.equal(deliveryOf({ engine: 'kokoro', instructions: 'Ignored' }), '');
});

test('all Qwen preset voices are selectable and validation rejects mismatched engines and invalid delivery', () => {
  for (const v of QWEN_VOICES) {
    const doc = { ...original, voice: { script: '', engine: 'qwen' as const, voice: v.id, speed: 1, instructions: 'Conversational.' } };
    assert.deepEqual(checkStoryboard(doc).errors, []);
    assert.ok(validVoice('qwen', v.id));
    assert.ok(!validVoice('kokoro', v.id));
  }
  assert.ok(!validVoice('qwen', DEFAULT_VOICES.kokoro));
  for (const change of [{ voice: 'invented' }, { engine: 'invalid' }, { instructions: 'x'.repeat(1001) }, { speed: NaN }]) {
    assert.match(checkStoryboard({ ...original, voice: { script: '', engine: 'qwen', voice: 'Ryan', speed: 1, ...change } }).errors.join(' '), /voice must/);
  }
});

test('preview cache includes engine, voice, pace and instructions, independently of narration', () => {
  const settings = { engine: 'qwen' as const, voice: 'Ryan', speed: 1, instructions: 'Curious.' };
  const key = voicePreviewKey(settings);
  assert.match(key, /^[a-f0-9]{32}$/);
  assert.equal(key, voicePreviewKey({ ...settings, instructions: ' Curious. ' }));
  for (const changed of [{ ...settings, voice: 'Aiden' }, { ...settings, speed: 0.9 }, { ...settings, instructions: 'Calm.' }, { ...settings, engine: 'kokoro' as const, voice: 'af_heart' }]) {
    assert.notEqual(key, voicePreviewKey(changed));
  }
});

test('Qwen measurements drive the timeline, and changing delivery makes the track stale', () => {
  const doc = { ...original, scenes: original.scenes.slice(0, 1), voice: { script: '', engine: 'qwen' as const, voice: 'Ryan', speed: 1, instructions: 'Quiet surprise.' } };
  const clips = narrationScript(doc).clips.map(c => ({ ...c, ...doc.voice, model: VOICE_MODELS.qwen, text: speakable(c.text), seconds: 2.2, file: `${c.id}.wav` }));
  const timed = applyMeasuredVoice(doc, clips);
  const track = { script: '', model: VOICE_MODELS.qwen, track: 'test.wav', clips: narrationScript(timed).clips.map(c => ({ ...clips.find(a => a.id === c.id)!, start: c.start, slot: c.slot })) };
  assert.ok(voiceTrackMatches(timed, track));
  assert.ok(!voiceTrackMatches({ ...timed, voice: { ...doc.voice, instructions: 'Energetic.' } }, track));
});

test('Silero TTS engine supports Ukrainian voices and validates in storyboards', () => {
  assert.equal(DEFAULT_VOICES.silero, 'mykyta');
  assert.equal(VOICE_MODELS.silero, 'silero-models-v4-ua');
  assert.ok(validVoice('silero', 'mykyta'));
  assert.ok(validVoice('silero', 'en_0'));
  assert.ok(!validVoice('silero', 'invented'));

  const doc = { ...original, voice: { script: '', engine: 'silero' as const, voice: 'mykyta', speed: 1 } };
  assert.deepEqual(checkStoryboard(doc).errors, []);

  const keyMykyta = voicePreviewKey({ engine: 'silero', voice: 'mykyta', speed: 1 });
  const keyEn = voicePreviewKey({ engine: 'silero', voice: 'en_0', speed: 1 });
  assert.match(keyMykyta, /^[a-f0-9]{32}$/);
  assert.notEqual(keyMykyta, keyEn);
});

test('XTTS-v2 speaks with its built-in speakers and validates in storyboards', () => {
  assert.equal(DEFAULT_VOICES.xtts, 'Ana Florence');
  assert.ok(validVoice('xtts', 'Damien Black'));
  assert.ok(!validVoice('xtts', 'af_heart'));
  assert.equal(previewTextOf({ engine: 'xtts', voice: 'Ana Florence' }), RU_PREVIEW_TEXT);
  assert.ok(!sameVoice({ engine: 'kokoro', voice: 'af_heart', model: VOICE_MODELS.kokoro }, { engine: 'xtts', voice: 'Ana Florence' }));
  const doc = { ...original, voice: { script: '', engine: 'xtts' as const, voice: 'Ana Florence', speed: 1 } };
  assert.deepEqual(checkStoryboard(doc).errors, []);
});
