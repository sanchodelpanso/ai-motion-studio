import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { previewVoice, runVoice, readVoiceManifest, voicePreviewDir, voiceProblems } from '../tools/voice.ts';

test('voiceProblems returns no problems for silero when python environment exists', () => {
  const problems = voiceProblems('silero');
  assert.deepEqual(problems, []);
});

test('previewVoice generates and caches a 24kHz WAV sample with Silero mykyta', async () => {
  const preview = await previewVoice({ engine: 'silero', voice: 'mykyta', speed: 1 });
  assert.ok(preview.key);
  assert.match(preview.url, /^\/api\/voice\/preview\/[a-f0-9]{32}\.wav$/);
  assert.ok(preview.seconds > 1, `Expected preview seconds > 1, got ${preview.seconds}`);

  const wavPath = path.join(voicePreviewDir(preview.key), 'preview.wav');
  assert.ok(existsSync(wavPath), 'Expected preview.wav to exist on disk');
});

test('runVoice generates clips and mixes a full track WAV with Silero TTS', async () => {
  const tmpDir = path.join(process.cwd(), 'renders', 'voice-test-silero');
  try {
    const manifest = await runVoice({
      engine: 'silero',
      voice: 'mykyta',
      speed: 1,
      out: tmpDir,
      name: 'full-test',
      script: {
        title: 'Тест Silero TTS українською',
        format: 'narration',
        runtime: 6,
        clips: [
          { id: 'clip1', title: 'Перша репліка', start: 0, slot: 2.5, text: 'Привіт, це тестовий запис.' },
          { id: 'clip2', title: 'Друга репліка', start: 3, slot: 2.5, text: 'Все працює відмінно.' },
        ],
      },
    });

    assert.equal(manifest.clips.length, 2);
    assert.equal(manifest.track, 'full-test.wav');
    assert.ok(existsSync(path.join(tmpDir, 'clip-clip1.wav')));
    assert.ok(existsSync(path.join(tmpDir, 'clip-clip2.wav')));
    assert.ok(existsSync(path.join(tmpDir, 'full-test.wav')));

    const readBack = await readVoiceManifest(tmpDir);
    assert.ok(readBack);
    assert.equal(readBack?.clips.length, 2);
    assert.equal(readBack?.track, 'full-test.wav');
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
});
