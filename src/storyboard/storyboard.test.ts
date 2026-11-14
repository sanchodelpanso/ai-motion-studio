import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blenderShotBrief, referenceCaptions, type BlenderShotBrief } from './prompt.ts';
import { draw } from './sketches/arrays.ts';
import { draw as drawMotion } from './sketches/arrays-motion.ts';
import { boardVoiceScript, narrationClipId, narrationScript, narrationText, parseNarrationText, voiceSource } from './narration.ts';
import { formatClips, parseVoiceScript } from '../voice/script.ts';
import { beatSpots, beatsWith, landingWords } from './edit.ts';
import { callsHelper, helperOf, spliceHelper, styleForScene, topFunctions } from './look-helpers.ts';
import { carryProduction, checkStoryboard, fpsOf, mergeStoryboard, noteFrames, noteLookFrames, isPause, narrationParts, notesFollowScenes, sceneAt, scenesPointedTo, shotName, wordCount, type StoryboardDoc, type StoryScene } from './types.ts';

// The plan alone: the file also records the shots built from it, which these tests must not depend on.
const stored = JSON.parse(readFileSync(new URL('../../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
const arrays: StoryboardDoc = { ...stored, look: { notes: '', refs: [] }, scenes: stored.scenes.map(({ shot: _, ...s }) => s) };

test('the imported arrays storyboard is valid and runs end to end without gaps', () => {
  const { doc, errors } = checkStoryboard(arrays);
  assert.deepEqual(errors, []);
  assert.equal(doc!.scenes.length, 20);
  assert.equal(doc!.chapters.length, 9);
  assert.equal(doc!.scenes[0].start, 0);
  assert.equal(doc!.scenes.at(-1)!.end, doc!.duration);
  doc!.scenes.slice(1).forEach((s, i) => assert.equal(s.start, doc!.scenes[i].end, `${s.id} starts where ${doc!.scenes[i].id} ends`));
  assert.equal(sceneAt(doc!, 10), 0);
  assert.equal(sceneAt(doc!, 234), doc!.scenes.findIndex(s => s.id === 'at-scale'));
  assert.ok(wordCount(doc!) > 900);
});

test('storyboard problems are named, not thrown', () => {
  assert.match(checkStoryboard(null).errors[0], /JSON object/);
  const twice = { ...arrays, scenes: [arrays.scenes[0], arrays.scenes[0]] };
  assert.match(checkStoryboard(twice).errors.join(' '), /used twice/);
  const lost = { ...arrays, scenes: [{ ...arrays.scenes[0], chapter: 'nope', category: 'nah' }] };
  assert.match(checkStoryboard(lost).errors.join(' '), /category "nah".*chapter "nope"/);
  const escape = { ...arrays, look: { notes: '', refs: ['../../etc/passwd.png'] } };
  assert.match(checkStoryboard(escape).errors.join(' '), /look must be/);
});

test('saved narration parts share the unmeasured scene by word count, pauses included', () => {
  const zoom = arrays.scenes.find(s => s.id === 'zoom-out')!;
  const parts = narrationParts(zoom);
  assert.equal(parts[0].a, 0);
  assert.equal(parts.at(-1)!.b, 1);
  parts.slice(1).forEach((p, i) => assert.equal(p.a, parts[i].b));
  const pause = parts.find(p => p.pause)!;
  assert.match(pause.text, /Pause 3 seconds/);
  assert.equal(pause.para, 1);
  const direct = narrationParts(arrays.scenes.find(s => s.id === 'direct-access')!);
  assert.match(direct[0].text, /^Say you want the item in slot 4\./);
  assert.deepEqual([...new Set(direct.map(p => p.para))], [0]);
});

test('a shot is its recorded scene file, or one named after the storyboard and scene', () => {
  assert.equal(shotName(arrays, 2), 'arrays-03-direct-access');
  const named = mergeStoryboard(arrays, { shots: { 'direct-access': { scene: 'my-shot' } } });
  assert.equal(shotName(named, 2), 'my-shot');
  const long = { ...arrays, id: 'x'.repeat(40), scenes: [{ ...arrays.scenes[0], id: 'y'.repeat(40) }] };
  assert.ok(shotName(long, 0).length <= 64);
});

test('patches change the look and one shot, and an import keeps both', () => {
  const patched = mergeStoryboard(arrays, { look: { notes: 'matte clay' }, shots: { 'bookshelf': { refs: ['refs/wood.png'] } } });
  assert.equal(patched.look!.notes, 'matte clay');
  assert.deepEqual(patched.look!.refs, []);
  assert.deepEqual(patched.scenes[1].shot, { refs: ['refs/wood.png'] });
  assert.equal(patched.scenes[0].shot, undefined);
  assert.equal(arrays.scenes[1].shot, undefined, 'the original is untouched');

  const recut = { ...arrays, scenes: arrays.scenes.filter(s => s.id !== 'cold-open') };
  const carried = carryProduction(recut, patched);
  assert.equal(carried.look!.notes, 'matte clay');
  assert.deepEqual(carried.scenes[0].shot?.refs, ['refs/wood.png']);
  assert.equal(carried.scenes.length, 19);
});

/** A Blender brief for a shot not built yet, its .blend at /x. */
const shotOf = (b: Pick<BlenderShotBrief, 'doc' | 'index' | 'direction'> & Partial<BlenderShotBrief>) => blenderShotBrief({
  fresh: false, built: () => false, references: { blocking: [], look: [], shot: [] }, exists: false, file: '/x/shot.blend', blendOf: () => null, scenesDir: '/x', ...b,
});

test('the brief carries the beat, its timing, its neighbours and the direction', () => {
  const doc = mergeStoryboard(arrays, { look: { notes: 'Matte clay on near black.' } });
  const brief = shotOf({ doc, index: 2, direction: 'Slower cyan jump.', references: { blocking: [0.1, 0.5], look: ['refs/look.png'], shot: [] }, blendOf: i => i === 1 ? '/x/bookshelf.blend' : null });
  assert.match(brief, /Shot 03 of 20: Direct access/);
  assert.match(brief, /has not been built yet/);
  assert.match(brief, /- 0\.0–\d+\.\d s \(frames 1–\d+\) “Say you want the item in slot 4\./);
  assert.match(brief, /“go straight to it”/);
  assert.match(brief, /Focus point: 64% across, 42% down/);
  assert.match(brief, /Matte clay on near black\./);
  assert.match(brief, /#52D4E4 Cyan: access/);
  assert.match(brief, /Values stay 12, 5, 9, 3, 7, 1/);
  assert.match(brief, /It is built in Blender \(\/x\/bookshelf\.blend\)/);
  assert.match(brief, /2 blocking frames from the 2D animatic, at 2\.2 s, 11\.0 s; 1 look reference shared/);
  assert.match(brief, /so the shot can also use them.*"\/x\/refs\/look\.png"/);
  assert.match(brief, /Slower cyan jump\./);
  assert.match(shotOf({ doc, index: 2, direction: '' }), /None were attached/);
});

test('reference captions follow the order the pictures are numbered in', () => {
  const captions = referenceCaptions(arrays, 0, { blocking: [0.1, 0.9], look: ['refs/look.png'], shot: ['refs/a.png', 'refs/b.png'] }, 'a picture file the shot can also use');
  assert.deepEqual(captions.map(c => c.role), ['blocking', 'blocking', 'look', 'shot', 'shot']);
  assert.match(captions[1].caption, /at 14\.4 s of 16 s/);
  assert.match(captions[3].caption, /Style reference 1 of 2, for this shot: "refs\/a\.png", a picture file the shot can also use/);
});

/** A 2D context that accepts every call, so the animatic can be run without a browser. */
function fakeContext() {
  const state: Record<string | symbol, unknown> = { globalAlpha: 1, canvas: { width: 1600, height: 900 } };
  return new Proxy(state, {
    get: (target, key) => key in target ? target[key]
      : key === 'measureText' ? () => ({ width: 120 })
      : typeof key === 'string' && key.startsWith('create') ? () => ({ addColorStop() { /* a gradient */ } })
      : () => undefined,
    set: (target, key, value) => { target[key] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

test('every scene of the arrays animatic draws at every moment', () => {
  for (const s of arrays.scenes) {
    for (const t of [0, 0.13, 0.5, 0.77, 1]) assert.equal(draw(fakeContext(), s.id, t, t * (s.end - s.start)), true, `${s.id} at ${t}`);
  }
  assert.equal(draw(fakeContext(), 'no-such-scene', 0.5, 1), false);
});

const motion = JSON.parse(readFileSync(new URL('../../storyboards/arrays-motion.json', import.meta.url), 'utf8')) as StoryboardDoc;

test('the arrays motion board is valid, and its animatic draws every scene at every moment', () => {
  assert.deepEqual(checkStoryboard(motion).errors, []);
  assert.equal(motion.sketch, 'arrays-motion');
  for (const s of motion.scenes) {
    for (const t of [0, 0.02, 0.13, 0.5, 0.77, 1]) assert.equal(drawMotion(fakeContext(), s.id, t, t * (s.end - s.start)), true, `${s.id} at ${t}`);
  }
  assert.equal(drawMotion(fakeContext(), 'no-such-scene', 0.5, 1), false);
});

test('the scenes narration uses unique clips for each spoken part, preserving pauses', () => {
  const script = narrationScript(arrays);
  assert.equal(script.format, 'narration');
  const spoken = arrays.scenes.flatMap(s => s.narration.filter(n => !isPause(n)).map(n => ({ scene: s, part: n })));
  assert.equal(script.clips.length, spoken.length);
  assert.equal(new Set(script.clips.map(c => c.id)).size, spoken.length);
  assert.deepEqual(script.clips.map(c => c.id), spoken.map(({ scene, part }) => narrationClipId(scene.id, part.id)));
  script.clips.forEach((c, i) => {
    const part = spoken[i].part;
    assert.equal(c.text, isPause(part) ? '' : part.say);
    assert.ok(c.start >= spoken[i].scene.start && c.start < spoken[i].scene.end);
    assert.ok(c.slot! > 0);
  });
  assert.ok(Math.abs(script.clips.at(-1)!.slot! - (480 - script.clips.at(-1)!.start)) < 0.001);
});

test('a board speaks its narration unless it has a script, and says which', () => {
  const bare = { ...arrays, voice: undefined };
  assert.equal(voiceSource(bare), 'narration');
  assert.equal(boardVoiceScript(bare).format, 'narration');
  const scripted = { ...arrays, voice: { script: '--- CLIP 01 · Cold open · starts at 00:00.0 ---\nHello.', voice: 'af_heart', speed: 1 } };
  assert.equal(voiceSource(scripted), 'script');
  assert.deepEqual(boardVoiceScript(scripted).clips.map(c => [c.id, c.slot]), [['01', 480]]);
  assert.equal(voiceSource({ ...scripted, voice: { ...scripted.voice, source: 'narration' as const } }), 'narration');
  assert.throws(() => boardVoiceScript({ ...scripted, voice: { ...scripted.voice, script: ' ', source: 'script' as const } }), /script first/);
  assert.throws(() => boardVoiceScript({ ...bare, scenes: bare.scenes.map(s => ({ ...s, narration: [] })) }), /no narration/);
  assert.match(checkStoryboard({ ...scripted, voice: { ...scripted.voice, source: 'both' } }).errors.join(' '), /voice must be/);
});

test('narration round-trips through its editable text, and through clip blocks', () => {
  const zoom = arrays.scenes.find(s => s.id === 'at-scale')!;
  const text = narrationText(zoom.narration);
  assert.match(text, /\n\n\[Pause 3 seconds for the hero shot\.\]\n\n/);
  assert.deepEqual(parseNarrationText(text, zoom.narration), zoom.narration);
  assert.deepEqual(parseNarrationText('One line\nwrapped.\n\n[Hold]\n\n\nTwo.').map(n => isPause(n) ? { pause: n.pause } : n.say), ['One line wrapped.', { pause: 'Hold' }, 'Two.']);
  const script = narrationScript(arrays), back = parseVoiceScript(formatClips(script));
  assert.deepEqual(back.clips.map(c => [c.id, c.title, c.start, c.text, c.slot]), script.clips.map(c => [c.id, c.title, c.start, c.text, c.slot]));
  assert.equal(back.runtime, 480);
});

test('a patch replaces one scene\'s narration and leaves the rest', () => {
  const next = mergeStoryboard(arrays, { narration: { 'cold-open': [{ id: 'p000001', say: 'New words.' }] } });
  assert.deepEqual(next.scenes[0].narration, [{ id: 'p000001', say: 'New words.' }]);
  assert.equal(next.scenes[1], arrays.scenes[1]);
  assert.equal(next.scenes[0].shot, undefined);
});

test('a continued run is told what the stopped one was asked, why it stopped and how far it got', () => {
  const continuing = { direction: 'Twice denser grid.', error: "You've hit your session limit", steps: ['blender_scene', 'blender_script · Lay out the grid · unfinished'] };
  const brief = shotOf({ doc: arrays, index: 0, direction: '', exists: true, built: () => true, continuing });
  assert.match(brief, /### Picking up a run that stopped/);
  assert.match(brief, /stopped before it finished \(You've hit your session limit\)\. It was asked: “Twice denser grid\.”/);
  assert.match(brief, /- blender_script · Lay out the grid · unfinished/);
  assert.match(brief, /may be half-done/);
  assert.match(brief, /### Direction for this run\nFinish what the stopped run was asked\./);
  assert.match(shotOf({ doc: arrays, index: 0, direction: '', exists: true, built: () => true, continuing: { ...continuing, steps: [] } }), /Its steps were not recorded\./);
});

test('a creator can request a whole-plan change without educator notes', async () => {
  const { regeneratePrompt, readRegeneration } = await import('./regenerate.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const upgraded = upgradeStoryboard(arrays) as StoryboardDoc;
  const current: StoryboardDoc = { ...upgraded, entities: [{ id: 'array', name: 'Array', means: 'An ordered collection' }], scenes: upgraded.scenes.map(s => ({ ...s, purpose: 'Explain this step.', establishes: ['Arrays keep items in order.'], link: 'Continue to the next step.', beats: [[0, 'Show the array.']] })) };
  const prompt = regeneratePrompt({ prompt: current.title, minutes: 5 }, current, [], 'Replace the example company with Apple (AAPL).');
  assert.match(prompt, /INSTRUCTIONS FROM THE CREATOR\nReplace the example company with Apple \(AAPL\)/);
  assert.match(prompt, /without review notes/);
  const result = readRegeneration({ title: 'An updated title', scenes: current.scenes.map(s => ({ id: s.id })), applied: [] }, current, 0);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.applied, []);
  assert.equal(result.plan?.title, 'An updated title');
  assert.deepEqual(result.plan?.scenes.map(s => s.narration), current.scenes.map(s => s.narration));
});

test('a chapter split moves its kept scenes by id alone, and a dropped scene goes; a chapter that is gone is refused', async () => {
  const { regeneratePrompt, readRegeneration } = await import('./regenerate.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const upgraded = upgradeStoryboard(arrays) as StoryboardDoc;
  const current: StoryboardDoc = { ...upgraded, entities: [{ id: 'array', name: 'Array', means: 'An ordered collection' }], scenes: upgraded.scenes.map(s => ({ ...s, purpose: 'Explain this step.', establishes: ['Arrays keep items in order.'], link: 'Continue to the next step.', beats: [[0, 'Show the array.']] })) };
  const prompt = regeneratePrompt({ prompt: current.title, minutes: 5 }, current, [], 'Split a chapter after its second scene.');
  assert.doesNotMatch(prompt, /THE REVIEW NOTES TO APPLY/);
  assert.match(prompt, /\{"id": "<scene id>", "chapter": "<chapter id>"\} for a scene you leave exactly as it is in another chapter/);

  const k = current.chapters.findIndex(c => current.scenes.filter(s => s.chapter === c.id).length >= 3), first = current.chapters[k];
  const ofFirst = current.scenes.filter(s => s.chapter === first.id);
  const moved = new Set(ofFirst.slice(2).map(s => s.id)), dropped = current.scenes.at(-1)!.id;
  const chapters = [...current.chapters.slice(0, k + 1), { id: 'second-half', name: 'Second half', title: 'The second half' }, ...current.chapters.slice(k + 1)];
  const result = readRegeneration({
    chapters, applied: [],
    scenes: current.scenes.filter(s => s.id !== dropped).map(s => (moved.has(s.id) ? { id: s.id, chapter: 'second-half' } : { id: s.id })),
  }, current, 0);
  assert.deepEqual(result.errors, []);
  const plan = result.plan!;
  assert.deepEqual(plan.chapters.map(c => c.id).slice(k, k + 2), [first.id, 'second-half']);
  assert.deepEqual(plan.scenes.filter(s => s.chapter === 'second-half').map(s => s.id), [...moved]);
  assert.equal(plan.scenes.some(s => s.id === dropped), false);
  // A moved scene is the scene as it was, in its new chapter.
  const was = current.scenes.find(s => moved.has(s.id))!, now = plan.scenes.find(s => s.id === was.id)!;
  assert.deepEqual({ ...now, chapter: was.chapter, start: was.start, end: was.end }, was);
  assert.ok(result.changes.some(c => c.scene === was.id && c.field === 'chapter'));

  // Chapters sent without the one a kept scene is in: the scene is not slipped into another.
  const lost = readRegeneration({ chapters: current.chapters.filter(c => c.id !== first.id), applied: [], scenes: current.scenes.map(s => ({ id: s.id })) }, current, 0);
  assert.match(lost.errors.join(' '), new RegExp(`Scene "${ofFirst[0].id}" is in chapter "${first.id}", which "chapters" does not have`));
});

test('a revision held to a chapter sends the rest in outline, and keeps every scene outside it as it is', async () => {
  const { regeneratePrompt, readRegeneration } = await import('./regenerate.ts');
  const { sceneForPrompt } = await import('./generate.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const upgraded = upgradeStoryboard(arrays) as StoryboardDoc;
  const current: StoryboardDoc = { ...upgraded, entities: [{ id: 'array', name: 'Array', means: 'An ordered collection' }], scenes: upgraded.scenes.map(s => ({ ...s, purpose: 'Explain this step.', establishes: ['Arrays keep items in order.'], link: 'Continue to the next step.', beats: [[0, 'Show the array.']] })) };
  const held = current.chapters.find(c => current.scenes.filter(s => s.chapter === c.id).length >= 2)!;
  const inside = current.scenes.filter(s => s.chapter === held.id), outside = current.scenes.filter(s => s.chapter !== held.id);
  const said = (s: StoryScene) => (s.narration.find(n => !isPause(n)) as { say: string }).say;

  const prompt = regeneratePrompt({ prompt: current.title, minutes: 5 }, current, [], 'Grow this chapter.', [held.id]);
  assert.match(prompt, new RegExp(`THE CHAPTERS TO REWRITE\nOnly chapter "${held.id}"`));
  assert.ok(prompt.includes(JSON.stringify(said(inside[0])).slice(1, -1)));
  assert.ok(!prompt.includes(JSON.stringify(said(outside[0])).slice(1, -1)), 'an outlined scene carries no narration');
  assert.ok(prompt.length < regeneratePrompt({ prompt: current.title, minutes: 5 }, current, [], 'Grow this chapter.').length);

  // A scene outside written out anyway, and its chapter renamed, are taken as they are; one inside changes.
  const grown = { ...sceneForPrompt(inside[0]), narration: [...sceneForPrompt(inside[0]).narration, 'And one more sentence about the array.'] };
  const result = readRegeneration({
    applied: [], chapters: current.chapters.map(c => c.id === held.id ? c : { ...c, title: 'Renamed' }),
    scenes: current.scenes.map(s => s.id === inside[0].id ? grown : s.id === outside[0].id ? { ...sceneForPrompt(s), title: 'Rewritten' } : { id: s.id }),
  }, current, 0, [held.id]);
  assert.deepEqual(result.errors, []);
  const plan = result.plan!;
  for (const s of outside) assert.deepEqual({ ...plan.scenes.find(x => x.id === s.id)!, start: s.start, end: s.end }, s);
  assert.deepEqual(plan.chapters.filter(c => c.id !== held.id), current.chapters.filter(c => c.id !== held.id));
  assert.match(said(plan.scenes.find(s => s.id === inside[0].id)!) + JSON.stringify(plan.scenes.find(s => s.id === inside[0].id)!.narration), /one more sentence/);

  // Left out or reordered, an outlined scene is sent back; so is a scene written into a chapter not being rewritten.
  const missing = readRegeneration({ applied: [], scenes: current.scenes.filter(s => s.id !== outside[0].id).map(s => ({ id: s.id })) }, current, 0, [held.id]);
  assert.match(missing.errors.join(' '), new RegExp(`"${outside[0].id}" is missing`));
  const swapped = [...current.scenes.map(s => ({ id: s.id }))];
  const [a, b] = [swapped.findIndex(s => s.id === outside[0].id), swapped.findIndex(s => s.id === outside[1].id)];
  [swapped[a], swapped[b]] = [swapped[b], swapped[a]];
  assert.match(readRegeneration({ applied: [], scenes: swapped }, current, 0, [held.id]).errors.join(' '), /stay in the order the plan has them/);
  const stray = { ...sceneForPrompt(inside[1]), id: 'stray', chapter: outside[0].chapter, narration: ['A sentence in the wrong chapter.'], beats: [{ says: 0, shows: 'A stray picture.' }], type: [], sfx: [] };
  assert.match(readRegeneration({ applied: [], scenes: [...current.scenes.map(s => ({ id: s.id })), stray] }, current, 0, [held.id]).errors.join(' '), /"stray" is written into chapter .*which is not being rewritten/);
});

const sized = (words: number, scenes = 3, say = 'word') => ({
  title: 'Sized', entities: [{ id: 'thing', name: 'Thing', means: 'what it is about' }],
  chapters: [{ id: 'main', name: 'Main', title: 'Main' }], categories: { step: { label: 'Step', color: '#8E9AA6' } },
  scenes: Array.from({ length: scenes }, (_, i) => ({
    id: `s${i + 1}`, title: `Scene ${i + 1}`, short: `S${i + 1}`, category: 'step', chapter: 'main',
    purpose: 'Take one step.', assumes: [], establishes: ['One thing more.'], link: 'On to the next.',
    narration: [`${Array.from({ length: words }, () => say).join(' ')}.`], beats: [{ says: 0, shows: 'It happens', attend: 'thing' }], type: [], sfx: [], keep: [],
  })),
});
const briefFor = (minutes: number, language?: string) => ({ topic: 'Sized', audience: { name: 'Viewers', knows: [], newTo: [] }, minutes, ...(language && { language }) });

test('the length asked for is a budget in the words of the brief\'s language, and a plan past it is sent back with where its time goes', async () => {
  const { boardPrompt, lengthRepair, normalizeBoard } = await import('./generate.ts');
  const { partSeconds } = await import('./types.ts');
  assert.match(boardPrompt({ prompt: 'x', minutes: 3 }), /LENGTH: 3 minutes \(180 seconds\) in total, which is about 397 words of narration over 9 to 14 scenes\. .*narration at 2\.4 words a second.*more than 15% over is sent back to be cut, and one more than 10% short is sent back to be filled/);
  // Ukrainian words are longer: fewer of them fit, and the estimate a plan is timed by says so too.
  assert.match(boardPrompt({ prompt: 'x', minutes: 3, brief: briefFor(3, 'Ukrainian') }), /about 331 words of narration.*narration at 2 words a second/);
  assert.equal(partSeconds({ id: 'p1', say: 'Печінка ще й синтезує білок.' }), 2.5);
  assert.equal(partSeconds({ id: 'p1', say: 'The liver also makes a protein.' }), 6 / 2.4);

  // Three scenes of 48 words at 2.4 a second, 0.9 s around each (what the voice adds once it is spoken): 63 s for a
  // minute asked is inside the 15% over and the 10% short allowed.
  const fits = normalizeBoard(sized(48), 'zz-sized').doc!;
  assert.equal(fits.duration, 63);
  assert.equal(lengthRepair(fits, 1), null);
  const long = normalizeBoard(sized(72), 'zz-sized').doc!;
  assert.equal(long.duration, 93);
  const repair = lengthRepair(long, 1)!;
  assert.match(repair, /runs 1:33 as it is timed, and the brief asks for 1:00: it is 33 seconds too long\. It has 216 words of narration in 3 scenes; .* room for about 130\./);
  assert.match(repair, /- "s2": 31 s · 72 words\n/);
  assert.match(repair, /covering less, not by clipping every sentence/);
  // A plan well short of its length is sent back too: a title that promises a minute over 27 s loses the viewer.
  const short = normalizeBoard(sized(20), 'zz-sized').doc!;
  assert.equal(short.duration, 27);
  const fill = lengthRepair(short, 1)!;
  assert.match(fill, /runs 0:27 as it is timed, and the brief asks for 1:00: it is 33 seconds short/);
  assert.match(fill, /Fill it to length with what the brief asks for, not with padding/);
  assert.doesNotMatch(fill, /covering less/);
});

test('the brief\'s length is the first plan\'s target: after it, no fix, revision or acceptance is held to it', async () => {
  const { boardPrompt, normalizeBoard } = await import('./generate.ts');
  const { readRegeneration, regeneratePrompt } = await import('./regenerate.ts');
  const { planProblems } = await import('./edit.ts');
  const plan = normalizeBoard(sized(72), 'zz-sized').doc!, last = plan.scenes[2];
  const kept = last.narration.map(n => ({ id: n.id, say: 'say' in n ? n.say : '' }));
  const more = [...kept, 'So that is the whole answer to the question we opened with.'];

  const over: StoryboardDoc = { ...plan, brief: briefFor(1) };

  // The first plan is planned to the length and sent back when far off it; every later pass reads it as where the plan started.
  const request = { prompt: 'Sized', minutes: 1, brief: briefFor(1) };
  assert.match(boardPrompt(request), /LENGTH: 1 minute \(60 seconds\) in total[\s\S]*is sent back to be cut/);
  assert.match(boardPrompt(request, 'revise'), /LENGTH: the brief first asked for 1 minute \(60 seconds\)\. That was the first plan's target, not a limit/);
  assert.doesNotMatch(boardPrompt(request, 'revise'), /sent back/);

  // A revision is never sent back for its length, nor asked to come back toward it.
  const revised = { scenes: [{ id: 's1' }, { id: 's2' }, { ...sized(72).scenes[2], narration: more }], applied: [] };
  const longer = readRegeneration(revised, over, 0);
  assert.deepEqual(longer.errors, []);
  assert.ok(longer.plan);
  assert.match(regeneratePrompt(request, over, []), /- Length: the brief first asked for 1:00; the plan runs 1:33 as it is timed, with 216 words of narration\. That was the first plan's target, not a limit/);
  assert.doesNotMatch(regeneratePrompt(request, over, []), /Keep it near|no longer than|comes closer to|sent back to be cut/);

  // Accepting the plan never waits on its length, long or short.
  assert.deepEqual(planProblems(over), []);
  assert.deepEqual(planProblems({ ...plan, brief: briefFor(2) }), []);
});

test('a beat dragged on the timeline lands with another part\'s start or end, between its neighbours, its eye kept', () => {
  const scene = {
    ...arrays.scenes[0],
    narration: [{ id: 'pa1', say: 'One two three four.' }, { id: 'pb2', say: 'Five six seven eight.' }, { id: 'pc3', say: 'Nine ten eleven twelve.' }],
    voiceTiming: undefined, start: 0, end: 12,
    beats: [[0, 'First', { part: 'pa1', attend: 'x' }], [4, 'Second', { part: 'pb2' }], [12, 'Third', { part: 'pc3', at: 'end', attend: 'y' }]],
  } as StoryboardDoc['scenes'][number];
  const spots = beatSpots(scene, 2);
  // Not where it lands now, and never before the beat before it.
  assert.ok(spots.every(s => s.at >= 4 && !(s.anchor.part === 'pc3' && s.anchor.at === 'end')));
  const toStart = spots.find(s => s.anchor.part === 'pc3' && s.anchor.at !== 'end')!;
  assert.equal(toStart.at, 8);
  const beats = beatsWith(scene, 2, toStart.anchor);
  assert.deepEqual(beats[2], [8, 'Third', { part: 'pc3', attend: 'y' }]);
  assert.deepEqual(beats.slice(0, 2), scene.beats!.slice(0, 2));
  assert.equal(landingWords(scene, toStart.anchor), 'with “Nine ten eleven twelve.”');
});

test('a note points to other scenes by number or by where they are, never to its own', () => {
  const doc = { ...arrays, scenes: arrays.scenes.slice(0, 8) };
  assert.deepEqual(scenesPointedTo(doc, 3, 'use machine from prev scene'), [2]);
  assert.deepEqual(scenesPointedTo(doc, 3, 'like SC 02 and scene 7, not SC 04'), [1, 6]);
  assert.deepEqual(scenesPointedTo(doc, 5, 'as two scenes before, then the next scene'), [3, 6]);
  assert.deepEqual(scenesPointedTo(doc, 0, 'the scene before'), []);
});

test('the look\'s helper for a thing is found by its name, and a rewrite of it is spliced in place of it alone', () => {
  const style = '// Depicts: Model card as a card\n// Depicts: Training cost as a bar\nconst P = { a: \'}\' };\nfunction modelCard(c, x, y) {\n  const s = `${"{"}`; // }\n  return s;\n}\nfunction trainingCost(c) { /* { */ }\nfunction letter(c) {}\n';
  assert.deepEqual(topFunctions(style).map(f => f.name), ['modelCard', 'trainingCost', 'letter']);
  assert.equal(helperOf(style, { id: 'model-card', name: 'Model card' }), 'modelCard');
  assert.equal(helperOf(style, { id: 'training-run', name: 'Training cost' }), 'trainingCost');
  assert.equal(helperOf(style, { id: 'router', name: 'The router' }), undefined);
  assert.equal(helperOf('function aiChip(c) {}\nfunction chipRow(c) {}\nfunction chip(c) {}', { id: 'chips', name: 'AI chips' }), 'aiChip');
  // A name holding the word as letters (appear, mapPlate) is passed over for the one holding it as a part.
  const look = [
    '// Depicts: Model as The engine: a near-black card with a grid of dots',
    '// Depicts: Weights as A solid sage rounded block with a dot grid, kept as a small stack',
    '// Depicts: Sources as small browser windows — webPage(), citeBadge()',
    'function appear(c, t) {}', 'function mapPlate(c, x, y, sc = 1) {}', 'function appWindow(c, x, y, sc = 1, o = {}) {}',
    'function engineCard(c, x, y, sc = 1, o = {}) {}', 'function weightsBlock(c, x, y, sc = 1) {}', 'function weightsStack(c, x, y, sc = 1) {}',
    'function expertGrid(c, x, y, sc = 1) {}', 'function webPage(c, x, y, sc = 1) {}', 'function citeBadge(c, x, y, n) {}',
    'function ownHardware(c, x, y, sc = 1) {}',
  ].join('\n');
  assert.equal(helperOf(look, { id: 'app', name: 'App' }), 'appWindow');
  assert.equal(helperOf(look, { id: 'model', name: 'Model' }), 'engineCard');
  assert.equal(helperOf(look, { id: 'weights', name: 'Weights' }), 'weightsBlock');
  assert.equal(helperOf(look, { id: 'sources', name: 'Sources' }), 'webPage');
  assert.equal(helperOf(look, { id: 'owned-machine', name: 'Your own hardware' }), 'ownHardware');
  assert.equal(helperOf(look, { id: 'router', name: 'The router' }), undefined);
  const next = spliceHelper(style, 'modelCard', 'Model card', '// Depicts: Model card as a tall card\nfunction modelCard(c, x, y) { modelCardEdge(c); }\nfunction modelCardEdge(c) {}');
  assert.deepEqual(next.errors, []);
  assert.ok(next.style!.startsWith('// Depicts: Model card as a tall card\n// Depicts: Training cost as a bar'));
  assert.deepEqual(topFunctions(next.style!).map(f => f.name), ['modelCard', 'modelCardEdge', 'trainingCost', 'letter']);
  assert.match(spliceHelper(style, 'modelCard', 'Model card', 'function modelCard() {}\nfunction letter() {}').errors[0], /redeclares letter\(\)/);
  assert.ok(callsHelper('x(); modelCard(c, 1, 2)', 'modelCard') && !callsHelper('function modelCard(c) {}', 'modelCard') && !callsHelper('o.modelCard(c)', 'modelCard'));
});

test('a scene revised for a note is shown in full only the helpers it reaches', () => {
  const pad = `  c.fillRect(0, 0, 1, 1); // ${'x'.repeat(420)}\n`;
  const style = [
    'const P = { ink: "#111" };',
    `// rr(c, x, y, w, h, r): a rounded rect\nfunction rr(c, x, y, w, h, r) {\n${pad}}`,
    `// card(c, x, y, o = {}): a card\nfunction card(c, x, y, o = {}) {\n  rr(c, x, y, 10, 10, 2);\n${pad}}`,
    `// chart(c, x, y, o): a bar chart; o.values\nfunction chart(c, x, y, o = { values: [] }) {\n${pad}}`,
    `// map(c, x, y): the world map\nfunction map(c, x, y) {\n${pad}}`,
    'function seg(s, a, b) { return 0; }',
  ].join('\n\n');
  const shown = styleForScene(style, 'function draw(c, s, d) { card(c, 0, 0, {}); }', 'Note 2: make the map closer to the real one');
  for (const kept of ['function card(c, x, y, o = {}) {\n  rr(', 'function rr(c, x, y, w, h, r) {\n  c.fillRect', 'function map(c, x, y) {\n  c.fillRect', 'function seg(s, a, b) { return 0; }', 'const P']) assert.ok(shown.includes(kept), kept);
  assert.ok(shown.includes('// chart(c, x, y, o): a bar chart; o.values\nfunction chart(c, x, y, o = { values: [] }) { /* body left out'));
  assert.ok(shown.length < style.length);
  assert.doesNotThrow(() => new Function(shown));
});

test('notes on the timeline stay on the scenes they were left on when the scenes move or are retimed', () => {
  const at = (ids: [string, number][]) => { let t = 0; return ids.map(([id, d]) => ({ id, start: t, end: (t += d) }) as StoryScene); };
  const before = {
    scenes: at([['a', 10], ['b', 10], ['c', 10]]),
    sequence: { notes: [
      { id: 'on-b', n: 1, start: 12, end: 14, text: 'Inside b.', at: 1 },
      { id: 'cut-c', n: 2, start: 19.5, end: 20.5, text: 'The cut into c.', at: 2 },
      { id: 'all-c', n: 3, start: 20, end: 30, text: 'All of c.', at: 3, done: { at: 4 } },
    ] },
  } as unknown as StoryboardDoc;
  const where = (doc: StoryboardDoc) => doc.sequence!.notes!.map(n => [n.id, n.start, n.end]);

  // a runs 15 s: what follows moves with it; c, twice as long, stretches its notes with it.
  const longer = notesFollowScenes(before, { ...before, scenes: at([['a', 15], ['b', 10], ['c', 20]]) });
  assert.deepEqual(where(longer), [['on-b', 17, 19], ['cut-c', 24.5, 26], ['all-c', 25, 45]]);
  // Reordered: each note goes where its scene went; a cut whose two scenes no longer meet keeps its length.
  const reordered = notesFollowScenes(before, { ...before, scenes: at([['c', 10], ['a', 10], ['b', 10]]) });
  assert.deepEqual(where(reordered), [['on-b', 22, 24], ['cut-c', 29.5, 30.5], ['all-c', 0, 10]]);
  // Nothing moved: the very same doc comes back.
  const same = { ...before, scenes: at([['a', 10], ['b', 10], ['c', 10]]) };
  assert.equal(notesFollowScenes(before, same), same);
  // A scene that is gone leaves its notes where they were; a note the change itself moves is kept as set.
  const gone = notesFollowScenes(before, { ...before, scenes: at([['a', 5], ['c', 10]]) });
  assert.deepEqual(where(gone)[0], ['on-b', 12, 14]);
  const set = { ...before, scenes: at([['a', 15], ['b', 10], ['c', 10]]), sequence: { notes: [{ ...before.sequence!.notes![0], start: 1, end: 2 }] } } as StoryboardDoc;
  assert.deepEqual(where(notesFollowScenes(before, set)), [['on-b', 1, 2]]);
});

test('a comment keeps every picture attached to it, the first as its image', async () => {
  const { noteImages } = await import('./types.ts');
  const added = mergeStoryboard(arrays, { notes: { add: [{ id: 'abcd1', start: 1, end: 2, text: 'see these', images: ['refs/a.png', 'refs/b.png'], at: 1 }] } });
  const note = added.sequence!.notes!.find(n => n.id === 'abcd1')!;
  assert.deepEqual(noteImages(note), ['refs/a.png', 'refs/b.png']);
  assert.equal(note.image, 'refs/a.png');
  const changed = mergeStoryboard(added, { notes: { change: { abcd1: { images: ['refs/c.png'] } } } }).sequence!.notes!.find(n => n.id === 'abcd1')!;
  assert.deepEqual(noteImages(changed), ['refs/c.png']);
  const cleared = mergeStoryboard(added, { notes: { change: { abcd1: { images: [] } } } }).sequence!.notes!.find(n => n.id === 'abcd1')!;
  assert.deepEqual(noteImages(cleared), []);
  // one picture the old way still reads as a list of one
  const single = mergeStoryboard(added, { notes: { change: { abcd1: { image: 'refs/d.png' } } } }).sequence!.notes!.find(n => n.id === 'abcd1')!;
  assert.deepEqual(noteImages(single), ['refs/d.png']);
});

test('a board is made at 24 frames a second unless it names 30 or 60, and a patch sets or clears its rate', () => {
  assert.equal(fpsOf(arrays), 24);
  const at30 = mergeStoryboard(arrays, { fps: 30 });
  assert.equal(at30.fps, 30);
  assert.equal(fpsOf(at30), 30);
  assert.equal('fps' in mergeStoryboard(at30, { fps: 24 }), false, '24 is kept as no rate at all');
  assert.equal('fps' in mergeStoryboard(at30, { fps: null }), false);
  assert.equal(mergeStoryboard(at30, { title: 'Renamed' }).fps, 30, 'a patch without one leaves it');
  assert.deepEqual(checkStoryboard(at30).errors, checkStoryboard(arrays).errors);
  assert.ok(checkStoryboard({ ...arrays, fps: 23 }).errors.some(e => /fps must be one of 24, 30, 60/.test(e)));
  assert.equal(fpsOf({ fps: 23 }), 24, 'a rate it cannot be is read as 24');
});

test('a comment on frames knows them exactly, and the agent looks at each of a short range, or 12 spread over a long one', () => {
  // frames 149–163 at 24 fps, saved from the first frame's start to the last one's end
  assert.deepEqual(noteFrames({ start: 149 / 24, end: 164 / 24 }, 24), { first: 149, last: 163 });
  assert.deepEqual(noteFrames({ start: 6.208, end: 6.25 }, 24), { first: 149, last: 149 }, 'one frame, times rounded to the ms');
  assert.deepEqual(noteFrames({ start: 2, end: 3 }, 24), { first: 48, last: 71 }, 'an older note of a second');
  assert.deepEqual(noteLookFrames({ first: 149, last: 149 }), [148, 149, 150], 'one frame and those either side');
  assert.deepEqual(noteLookFrames({ first: 0, last: 0 }), [0, 1]);
  assert.equal(noteLookFrames({ first: 149, last: 160 }).length, 12, 'every one of 12');
  const long = noteLookFrames({ first: 48, last: 71 });
  assert.equal(long.length, 12);
  assert.deepEqual([long[0], long.at(-1)], [48, 71], 'from the first to the last');
});
