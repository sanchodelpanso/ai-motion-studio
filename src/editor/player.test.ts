import test from 'node:test';
import assert from 'node:assert/strict';
import { ProgramPlayer } from './ProgramPlayer.ts';
import { DEFAULT_DUCK } from '../storyboard/types.ts';
import type { Program } from './program.ts';

// A Web Audio context that only records what is asked of it, on a clock the test moves.
const started: { file: string; when: number; offset: number; duration?: number }[] = [];
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = () => ({ gain: param(), connect<T>(next: T) { return next; }, disconnect() {} });
class FakeContext {
  static current: FakeContext;
  currentTime = 0; state = 'running'; destination = node();
  constructor() { FakeContext.current = this; }
  createGain() { return node(); }
  createBufferSource() {
    return { buffer: null as { file: string } | null, loop: false, playbackRate: { value: 1 }, onended: null, connect<T>(next: T) { return next; }, disconnect() {}, stop() {},
      start(this: { buffer: { file: string } }, when: number, offset: number, duration?: number) { started.push({ file: this.buffer.file, when, offset, duration }); } };
  }
  decodeAudioData(data: ArrayBuffer) { return Promise.resolve({ duration: 1, file: new TextDecoder().decode(data) }); }
  resume() { return Promise.resolve(); }
  close() { return Promise.resolve(); }
}
Object.assign(globalThis, { AudioContext: FakeContext });
globalThis.fetch = (async (url: string) => ({ ok: true, arrayBuffer: async () => new TextEncoder().encode(String(url).split('/').pop()!.split('?')[0]).buffer })) as unknown as typeof fetch;

const program = {
  duration: 10, scenes: [], music: [], effects: [], edited: false, versions: {},
  voice: [{ clip: 'a', file: 'a.wav', start: 1, srcIn: 0, srcOut: 1, gain: 0, fadeIn: 0, fadeOut: 0 }, { clip: 'b', file: 'b.wav', start: 3, srcIn: 0, srcOut: 1, gain: 0, fadeIn: 0, fadeOut: 0 }],
  buses: { voice: 0, music: 0, effects: 0, master: 0 }, levelsBefore: { voice: 0, music: 0, effects: 0, master: 0 }, duck: DEFAULT_DUCK,
} as unknown as Program;

test('the player looks only a moment ahead, follows the audio clock, and starts again where the playhead is moved', async () => {
  const player = new ProgramPlayer();
  player.load('b', program);
  await new Promise(r => setTimeout(r, 10));
  const ctx = FakeContext.current;
  player.sync(0, true, 1);
  assert.equal(started.length, 0, 'nothing sounds in the first moment');
  // Frame after frame at the same moment: the stretch looked at does not grow, so b (at 3 s) is not started early.
  ctx.currentTime = 0.93;
  for (let i = 0; i < 200; i++) player.sync(0.9, true, 1);
  assert.deepEqual(started.map(s => s.file), ['a.wav']);
  assert.ok(Math.abs(started[0].when - 1.03) < 1e-9, 'a starts when the timeline reaches 1 s');
  // The picture follows the sound's clock.
  ctx.currentTime = 2.03;
  assert.ok(Math.abs(player.clock()! - 2) < 1e-9);
  // A seek: what plays stops, and the sound starts again from the new place, b in the middle of its file.
  player.jump();
  assert.equal(player.clock(), null);
  player.sync(3.5, true, 1);
  const b = started.at(-1)!;
  assert.deepEqual([b.file, b.offset, b.duration], ['b.wav', 0.5, 0.5]);
  assert.ok(Math.abs(b.when - 2.06) < 1e-9, 'a moment after the seek, for the sound to be ready');
  // An audio clock that stands still (a lost output) is not followed.
  const realNow = performance.now;
  try {
    let wall = 0;
    performance.now = () => wall;
    ctx.currentTime = 2.5;
    assert.ok(Math.abs(player.clock()! - 3.94) < 1e-9, 'moving: followed');
    wall = 1000;
    assert.equal(player.clock(), null);
  } finally { performance.now = realNow; }
  player.sync(4, false, 1);
  assert.equal(player.clock(), null, 'paused');
  player.dispose();
});

test('only the files around the playhead are decoded, nearest first, and those far behind are let go', async () => {
  const fetched: string[] = [], realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string) => { fetched.push(String(url).split('/').pop()!.split('?')[0]); return realFetch(url); }) as typeof fetch;
  try {
    const clip = (name: string, start: number) => ({ clip: name, file: `${name}.wav`, start, srcIn: 0, srcOut: 1, gain: 0, fadeIn: 0, fadeOut: 0 });
    const long = { ...program, duration: 1300, voice: [clip('far', 1200), clip('near', 2), clip('soon', 60), clip('later', 600)] } as unknown as Program;
    const player = new ProgramPlayer();
    player.load('b', long, 0);
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(fetched, ['near.wav', 'soon.wav'], 'what plays in the next minute and a half, nearest first');
    const ctx = FakeContext.current;
    // Moved far on: the files there are decoded, and it plays from them at once.
    player.sync(1200.5, true, 1);
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(fetched, ['near.wav', 'soon.wav', 'far.wav']);
    ctx.currentTime += 0.2;
    started.length = 0;
    player.sync(1200.6, true, 1);
    assert.deepEqual(started.map(s => s.file), ['far.wav']);
    // Back at the start, near is decoded again: it was let go.
    player.sync(0, false, 1);
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(fetched.slice(3), ['near.wav', 'soon.wav']);
    player.dispose();
  } finally { globalThis.fetch = realFetch; }
});
