import { test, expect } from '@playwright/test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mixProgram } from '../tools/mixdown.ts';
import { encodeWav } from '../tools/wav.ts';
import { DEFAULT_DUCK } from '../src/storyboard/types.ts';
import type { Program } from '../src/editor/program.ts';

// What is heard while editing is what the video carries (docs/editor-implementation-plan.md, ED-09): the page's
// player renders a cut offline, the export's mixdown mixes it in Node, and the two match window by window.
const tone = (rate: number, seconds: number, amp: number, freq: number) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => amp * Math.sin(2 * Math.PI * freq * i / rate));
const R = 48000, WINDOW = 0.01;

test('the page plays a cut as the export mixes it: fades, cuts, levels, a looping score and the ducking', async ({ page }) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'parity-'));
  writeFileSync(path.join(dir, 'clip.wav'), encodeWav({ rate: 24000, samples: tone(24000, 1.2, 0.5, 220) }));
  writeFileSync(path.join(dir, 'bed.wav'), encodeWav({ rate: 48000, samples: tone(48000, 0.5, 0.3, 330) }));
  writeFileSync(path.join(dir, 'hit.wav'), encodeWav({ rate: 48000, samples: tone(48000, 0.3, 0.4, 550) }));
  const program = {
    duration: 4, scenes: [], clips: [], edited: true, versions: { voice: 1, sound: 1 },
    // A clip cut in two (a pause shortened), each side with its 5 ms fades, and a fade out at its end.
    voice: [
      { clip: 'a', file: 'clip.wav', start: 0.6, srcIn: 0, srcOut: 0.5, gain: -2, fadeIn: 0.05, fadeOut: 0.005 },
      { clip: 'a', file: 'clip.wav', start: 1.1, srcIn: 0.7, srcOut: 1.2, gain: -2, fadeIn: 0.005, fadeOut: 0.2 },
    ],
    music: [{ cue: 'bed', file: 'bed.wav', start: 0, end: 3.6, srcIn: 0, loop: true, gain: 0, fadeIn: 0.4, fadeOut: 0.5, duck: true }],
    effects: [{ id: 'hit', file: 'hit.wav', start: 2.5, srcIn: 0, gain: -3 }],
    buses: { voice: 0, music: -4, effects: -2, master: -1 }, levelsBefore: { voice: 0, music: 0, effects: 0, master: 0 }, duck: DEFAULT_DUCK,
  } as unknown as Program;
  const node = await mixProgram(program, { voice: dir, sound: dir });

  for (const [route, file] of [['**/api/voice/parity/clip.wav*', 'clip.wav'], ['**/api/sound/parity/bed.wav*', 'bed.wav'], ['**/api/sound/parity/hit.wav*', 'hit.wav']]) {
    await page.route(route, r => r.fulfill({ body: readFileSync(path.join(dir, file)), contentType: 'audio/wav' }));
  }
  await page.goto('/storyboard.html');
  const web = await page.evaluate(async ({ program, R, WINDOW }) => {
    const { ProgramPlayer } = await import('/src/editor/ProgramPlayer.ts' as string);
    const ctx = new OfflineAudioContext(2, Math.ceil(R * (program.duration + 0.1)), R);
    const player = new ProgramPlayer(() => ctx);
    player.load('parity', program);
    await player.ready();
    player.scheduleAll();
    const buffer = await ctx.startRendering(), left = buffer.getChannelData(0), skip = Math.round(0.03 * R), n = Math.round(WINDOW * R);
    // RMS in windows of the timeline (the player starts 30 ms into its buffer).
    return Array.from({ length: Math.floor(program.duration / WINDOW) }, (_, w) => { let s = 0; for (let i = 0; i < n; i++) s += left[skip + w * n + i] ** 2; return Math.sqrt(s / n); });
  }, { program, R, WINDOW });

  const n = Math.round(WINDOW * R), dbOf = (x: number) => 20 * Math.log10(Math.max(x, 1e-6));
  const nodeRms = web.map((_, w) => { let s = 0; for (let i = 0; i < n; i++) s += node.left[w * n + i] ** 2; return Math.sqrt(s / n); });
  // Windows where there is sound: within half a decibel of each other (they agree to hundredths), but for a few.
  const heard = web.map((v, w) => [v, nodeRms[w]]).filter(([a, b]) => Math.max(a, b) > 0.01);
  const off = heard.filter(([a, b]) => Math.abs(dbOf(a) - dbOf(b)) > 0.5);
  expect(heard.length).toBeGreaterThan(300);
  expect(off.length / heard.length).toBeLessThan(0.02);
  // And silent where the other is: nothing plays in one that the other leaves out.
  const loneSound = web.filter((v, w) => (v > 0.02) !== (nodeRms[w] > 0.02));
  expect(loneSound.length).toBeLessThan(4);
});
