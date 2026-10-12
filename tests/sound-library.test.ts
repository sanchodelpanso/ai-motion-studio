import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

// The library writes into a data folder of its own.
const data = mkdtempSync(path.join(os.tmpdir(), 'sound-library-'));
process.env.CS_MOTION_DATA = data;
const { boardSoundDir, generateMusic, readSoundManifest, removeSound, uploadSound, useMusic } = await import('../tools/sound.ts');
const doc = { ...JSON.parse(await readFile(new URL('../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')), id: 'library-test' } as StoryboardDoc;

test('every track made or uploaded is kept in the library; the newest is the board’s track until another is picked', async () => {
  const a = await uploadSound(doc, 'music', Buffer.from('first'), 'audio/mpeg', 'calm.mp3', { prompt: 'calm' });
  const b = await uploadSound(doc, 'music', Buffer.from('second'), 'audio/mpeg', 'bright.mp3', { prompt: 'bright' });
  assert.equal(b.library!.length, 2);
  assert.equal(b.music!.prompt, 'bright');
  assert.ok(b.library!.every(t => /^music\/[a-z0-9]+\.mp3$/.test(t.file) && existsSync(path.join(boardSoundDir(doc.id), t.file))));
  assert.notEqual(a.music!.file, b.music!.file, 'a new track never overwrites an earlier one');
  // Picked for the whole video; removing it makes the newest one left the board's track.
  const first = b.library![0].file;
  assert.equal((await useMusic(doc.id, first)).music!.file, first);
  const left = await removeSound(doc.id, 'music', first);
  assert.deepEqual(left.library!.map(t => t.prompt), ['bright']);
  assert.equal(left.music!.prompt, 'bright');
  assert.equal(existsSync(path.join(boardSoundDir(doc.id), first)), false);
  await assert.rejects(useMusic(doc.id, first), /not in the library/);
});

test('a manifest from before the library holds its one track there', async () => {
  const dir = boardSoundDir('old-board');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ built: 1, musicVolume: 0.3, effectsVolume: 0.75, music: { file: 'music.mp3', prompt: 'p', model: 'm', built: 1 }, effects: [] }));
  const m = await readSoundManifest('old-board');
  assert.deepEqual(m!.library!.map(t => t.file), ['music.mp3']);
});

test('a track made for one section joins the library but never loops under the whole video', async () => {
  const board = { ...doc, id: 'section-test' } as StoryboardDoc, real = globalThis.fetch, key = process.env.ELEVENLABS_API_KEY;
  process.env.ELEVENLABS_API_KEY = 'test-key';
  globalThis.fetch = (async () => new Response(Buffer.from('mp3'))) as typeof fetch;
  try {
    const whole = await generateMusic(board, 'whole', 'elevenlabs');
    const section = await generateMusic(board, 'section', 'elevenlabs', 8, true);
    assert.deepEqual(section.library!.map(t => t.prompt), ['whole', 'section']);
    assert.equal(section.music!.file, whole.music!.file, 'the board’s track stays the whole video’s');
  } finally {
    globalThis.fetch = real;
    if (key === undefined) delete process.env.ELEVENLABS_API_KEY; else process.env.ELEVENLABS_API_KEY = key;
  }
});
