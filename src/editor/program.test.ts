import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fromDb, resolveProgram, toDb } from './program.ts';
import { applyMeasuredVoice } from '../storyboard/voice-timing.ts';
import { narrationScript } from '../storyboard/narration.ts';
import { checkStoryboard, editErrors, type StoryboardDoc, type StoryEdit } from '../storyboard/types.ts';
import { upgradeStoryboard } from '../storyboard/upgrade.ts';
import { speakable } from '../voice/script.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';
import type { SoundManifest } from '../sound/api.ts';

const dir = new URL('../../storyboards/', import.meta.url);
const boards = async () => Promise.all((await readdir(dir)).filter(f => f.endsWith('.json')).map(async f =>
  checkStoryboard(upgradeStoryboard(JSON.parse(await readFile(new URL(f, dir), 'utf8')))).doc!));

// Two scenes of three sentences, spoken and laid out from measured audio, as a narrated board is after Voice-over.
const base = JSON.parse(await readFile(new URL('what-actually-happens-when-you-buy-a-sto.json', dir), 'utf8')) as StoryboardDoc;
function voiced(): { doc: StoryboardDoc; manifest: VoiceManifest } {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'first', start: 0, end: 12, beats: [], type: [], sfx: [[1, 'Click']], narration: [
    { id: 'm1', say: 'The order arrives.' }, { id: 'm2', pause: 'Watch it move', seconds: 1.2 }, { id: 'm3', say: 'The shares move.' }, { id: 'm4', say: 'Done.' },
  ] } as StoryboardDoc['scenes'][number];
  const doc = { ...base, id: 'program-test', edit: undefined, voice: { script: '', source: 'narration', voice: 'af_heart', speed: 1 }, scenes: [scene, { ...scene, id: 'second', start: 12, end: 24 }], duration: 24, looks2d: [], look2d: undefined } as StoryboardDoc;
  const audio = (d: StoryboardDoc): SpokenClip[] => narrationScript(d).clips.map(c => ({ ...c, seconds: 1.5, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav` }));
  const laid = applyMeasuredVoice(doc, audio(doc));
  const clips = narrationScript(laid).clips.map(c => ({ ...audio(laid).find(a => a.id === c.id)!, start: c.start, slot: c.slot }));
  return { doc: laid, manifest: { script: laid.title, model: 'kokoro', track: 'program-test.wav', built: 7, clips } };
}
const sound: SoundManifest = { built: 9, musicVolume: 0.22, effectsVolume: 0.75, music: { file: 'music/bed.mp3', prompt: 'calm', model: 'm', built: 9 }, effects: [] };

test('every stored storyboard resolves, unedited, to the cut it played before the Editor', async () => {
  for (const doc of await boards()) {
    const p = resolveProgram(doc);
    assert.equal(p.edited, false, doc.id);
    assert.equal(p.duck.on, false, doc.id);
    assert.equal(p.duration, doc.duration, doc.id);
    assert.deepEqual(p.voice, [], doc.id);
    assert.deepEqual(p.music, [], doc.id);
    // Scenes follow one another with no gap, each on an identity clock.
    p.scenes.forEach((s, i) => {
      const scene = doc.scenes[i], length = scene.end - scene.start;
      assert.equal(s.start, scene.start, doc.id);
      assert.equal(s.end, scene.end, doc.id);
      assert.deepEqual(s.clock, [[0, 0], [length, length]], doc.id);
    });
    assert.ok(Math.abs(fromDb(p.buses.music) - 0.22) < 1e-12 && Math.abs(fromDb(p.buses.effects) - 0.75) < 1e-12, doc.id);
    assert.equal(p.buses.voice, 0);
    assert.equal(p.buses.master, 0);
  }
});

test('the voice plays clip by clip where the track had them, and only where it still matches the cut', () => {
  const { doc, manifest } = voiced(), p = resolveProgram(doc, { voice: manifest });
  assert.equal(p.voice.length, 6);
  assert.deepEqual(p.voice.map(v => v.start), manifest.clips.map(c => c.start));
  assert.ok(p.voice.every(v => v.srcIn === 0 && v.srcOut === 1.5 && v.gain === 0 && v.fadeIn === 0 && v.fadeOut === 0));
  assert.equal(p.versions.voice, 7);
  // A sentence reworded since it was spoken drops out with the rest of its scene (laid out for the old words); the
  // other scenes still play.
  const reworded = { ...doc, scenes: doc.scenes.map((s, i) => i ? s : { ...s, narration: s.narration.map((n, k) => k ? n : { ...n, say: 'Something else.' }) }) };
  assert.deepEqual(resolveProgram(reworded, { voice: manifest }).voice.map(v => v.clip), ['second__m1', 'second__m3', 'second__m4']);
});

test('unedited music loops from the start under the whole video at the manifest\'s level', () => {
  const { doc } = voiced(), p = resolveProgram(doc, { sound: { ...sound, musicVolume: 0.4, effectsVolume: 1.2 } });
  assert.deepEqual(p.music, [{ cue: 'music', file: 'music/bed.mp3', start: 0, end: doc.duration, srcIn: 0, loop: true, gain: 0, fadeIn: 0, fadeOut: 0, duck: true }]);
  assert.ok(Math.abs(p.buses.music - toDb(0.4)) < 1e-12 && Math.abs(p.buses.effects - toDb(1.2)) < 1e-12);
  // Markers change nothing that plays: a cut with only markers is still unedited, with no ducking.
  const marked = resolveProgram({ ...doc, edit: { version: 1, markers: [{ id: 'm', t: 3 }] } }, { sound });
  assert.equal(marked.edited, false);
  assert.equal(marked.duck.on, false);
});

test('edits move, trim, fade and level clips, set buses and turn ducking on', () => {
  const { doc, manifest } = voiced(), id = manifest.clips[1].id;
  const edit: StoryEdit = { version: 1, buses: { voice: -2, music: -18 }, clips: { [id]: { gain: -3, offset: 0.25, trimIn: 0.1, trimOut: 0.2, fadeIn: 0.05, fadeOut: 0.1 } }, effects: { 'first-0': { mute: true } } };
  assert.deepEqual(editErrors(edit), []);
  const p = resolveProgram({ ...doc, edit }, { voice: manifest, sound: { ...sound, effects: [{ id: 'first-0', scene: 'first', cue: 0, at: doc.scenes[0].start + 1, text: 'Click', prompt: 'click', file: 'fx/click.mp3', model: 'm', built: 1 }] } });
  const piece = p.voice.find(v => v.clip === id)!;
  // A laid-out board plays a trimmed clip from where the clip starts: the layout (layoutCut) moves up what follows.
  assert.deepEqual({ ...piece, start: +piece.start.toFixed(3) }, { clip: id, file: `clip-${id}.wav`, start: +(manifest.clips[1].start + 0.25).toFixed(3), srcIn: 0.1, srcOut: 1.3, gain: -3, fadeIn: 0.05, fadeOut: 0.1 });
  assert.equal(p.buses.voice, -2);
  assert.equal(p.buses.music, -18);
  assert.ok(Math.abs(fromDb(p.buses.effects) - 0.75) < 1e-12);
  assert.deepEqual(p.effects, []);
  assert.equal(p.edited, true);
  assert.deepEqual(p.duck, { on: true, amount: -11, attack: 0.15, lookahead: 0.05, release: 0.35 });
});

test('music cues replace the looping track and stop at the end of the video', () => {
  const { doc } = voiced(), music = [{ id: 'a', asset: 'music/a.mp3', start: 0, end: 10, fadeOut: 2 }, { id: 'b', asset: 'music/b.mp3', start: 9, end: 999, crossfade: 1, duck: false }];
  const p = resolveProgram({ ...doc, edit: { version: 1, music } }, { sound });
  // b crosses with a: it comes in half a second early, fading in, as a runs half a second on, fading out.
  assert.deepEqual(p.music.map(m => [m.cue, m.start, m.end, m.loop, m.duck, m.fadeIn, m.fadeOut]), [['a', 0, 10.5, false, true, 0, 2], ['b', 8.5, doc.duration, false, false, 1, 0]]);
});

test('a cue anchored to a section lies where the section is now; one of a track no longer in the library is left out', () => {
  const { doc } = voiced(), library = [{ file: 'music/a.mp3', prompt: '', model: '', built: 1 }];
  const music = [{ id: 'a', asset: 'music/a.mp3', start: 1, end: 2, anchor: { from: { scene: 'second' } } }, { id: 'b', asset: 'music/b.mp3', start: 0, end: 4 },
    { id: 'c', asset: 'music/a.mp3', start: 0, end: 3, anchor: { from: { chapter: doc.scenes[0].chapter } } }, { id: 'd', asset: 'music/a.mp3', start: 3, end: 5, anchor: { from: { scene: 'gone' } } }];
  const p = resolveProgram({ ...doc, edit: { version: 1, music } }, { sound: { ...sound, library } });
  const second = doc.scenes[1];
  assert.deepEqual(p.music.map(m => [m.cue, m.start, m.end]), [['c', 0, doc.duration], ['d', 3, 5], ['a', second.start, second.end]].sort((x, y) => (x[1] as number) - (y[1] as number)));
});

test('edit layers are checked when a storyboard is read', () => {
  assert.deepEqual(editErrors({ version: 1 }), []);
  assert.ok(editErrors({ version: 2 }).length);
  assert.ok(editErrors({ version: 1, buses: { voice: 40 } }).length);
  assert.ok(editErrors({ version: 1, buses: { drums: 0 } }).length);
  assert.ok(editErrors({ version: 1, duck: { on: true, amount: 5, attack: 0.1, lookahead: 0, release: 0.3 } }).length);
  assert.ok(editErrors({ version: 1, clips: { x: { gaps: { 'phrase:1@0.5': { keep: -1 } } } } }).length);
  assert.ok(editErrors({ version: 1, scenes: { x: { fill: 'squash' } } }).length);
  assert.ok(editErrors({ version: 1, music: [{ id: 'a', asset: 'x', start: 5, end: 2 }] }).length);
  assert.ok(editErrors({ version: 1, music: [{ id: 'a', asset: 'x', start: 0, end: 2 }, { id: 'a', asset: 'y', start: 2, end: 4 }] }).length);
  const { doc } = voiced();
  assert.deepEqual(checkStoryboard({ ...doc, edit: { version: 1, scenes: { first: { duration: 6, fill: 'hold' } } } }).errors, []);
  assert.ok(checkStoryboard({ ...doc, edit: { version: 1, scenes: { first: { duration: -1 } } } }).errors.some(e => e.startsWith('edit.scenes')));
});
