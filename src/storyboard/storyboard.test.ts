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
import type { SpecialistReview } from './specialists.ts';
import { carryProduction, checkStoryboard, mergeStoryboard, isPause, narrationParts, notesFollowScenes, sceneAt, scenesPointedTo, shotName, wordCount, type StoryboardDoc, type StoryScene } from './types.ts';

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

test('the closing specialist rewrites only the last scene, and the last join is its, not the connections specialist\'s', async () => {
  const { readSpecialistReply, specialistPrompt } = await import('./specialists.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const doc = upgradeStoryboard(arrays) as StoryboardDoc;
  const [last, before, middle] = [doc.scenes.at(-1)!, doc.scenes.at(-2)!, doc.scenes.at(-3)!];
  const added = (s: StoryboardDoc['scenes'][number]) => ({ narration: [...s.narration, 'So any item is one calculation away.'] });
  const closing = readSpecialistReply('closing', {
    rating: 'weak', summary: 'It stops on a teaser.', checks: [{ check: 'Answers the opening\'s question', ok: false, note: 'It never comes back to it.' }],
    proposals: [
      { approach: 'back to the question', problem: 'It never answers the opening.', evidence: [], why: 'The viewer leaves with the answer.', edits: { [last.id]: added(last) } },
      { problem: 'It rewrites the scene before.', edits: { [before.id]: added(before) } },
    ],
  }, doc);
  assert.equal(closing.review.rating, 'weak');
  assert.deepEqual(closing.review.proposals.map(p => [p.scenes, p.approach]), [[[last.id], 'back to the question']]);
  assert.deepEqual(Object.keys(closing.review.proposals[0].before), [last.id]);
  assert.match(closing.errors.join(' '), new RegExp(`edits more than the last scene "${last.id}"`));

  const connections = readSpecialistReply('connections', {
    summary: 'Two rough cuts.',
    joins: [{ from: middle.id, to: before.id, rating: 'weak', note: 'A jump.' }, { from: before.id, to: last.id, rating: 'broken', note: 'Another.' }],
    proposals: [
      { join: [middle.id, before.id], problem: 'A jump.', edits: { [before.id]: added(before) } },
      { join: [before.id, last.id], problem: 'Another jump.', edits: { [last.id]: added(last) } },
    ],
  }, doc);
  assert.deepEqual(connections.review.proposals.map(p => p.join), [[middle.id, before.id]]);
  assert.match(connections.errors.join(' '), /last join, which belongs to the closing specialist/);

  const request = { prompt: doc.title, minutes: 8 };
  assert.match(specialistPrompt('closing', request, doc), new RegExp(`The last scene is "${last.id}" .*; it follows "${before.id}"`));
  assert.match(specialistPrompt('connections', request, doc), new RegExp(`and the last \\("${before.id}" → "${last.id}"\\)`));
});

test('one chapter reviewed alone: the rest read in outline, notes and joins only of it, the opening and closing only where it holds their scene', async () => {
  const { chapterScope, readSpecialistReply, specialistPrompt, specialistsFor } = await import('./specialists.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const doc = upgradeStoryboard(arrays) as StoryboardDoc;
  assert.ok(doc.chapters.length >= 3);
  const chapter = doc.chapters[1].id, scope = chapterScope(doc, chapter)!;
  const before = doc.scenes[scope.from - 1], after = doc.scenes[scope.to + 1], inside = doc.scenes[scope.from];
  assert.deepEqual(scope.scenes, doc.scenes.filter(s => s.chapter === chapter).map(s => s.id));
  assert.deepEqual([scope.joins[0], scope.joins.at(-1)], [[before.id, inside.id], [doc.scenes[scope.to].id, after.id]]);
  assert.equal(chapterScope(doc, 'nope'), null);
  assert.ok(!specialistsFor(doc, chapter).includes('opening') && !specialistsFor(doc, chapter).includes('closing'));
  assert.ok(specialistsFor(doc, doc.chapters[0].id).includes('opening') && specialistsFor(doc, doc.chapters.at(-1)!.id).includes('closing'));

  const prompt = specialistPrompt('narration', { prompt: doc.title, minutes: 8 }, doc, undefined, false, chapter);
  assert.match(prompt, new RegExp(`ONE CHAPTER\\nThis review is of chapter "${doc.chapters[1].title}" alone`));
  for (const s of [before, inside, after]) assert.match(prompt, new RegExp(`## \\d{2} "${s.id}"`));
  const far = doc.scenes.find((_, i) => i < scope.from - 1 || i > scope.to + 1)!;
  assert.doesNotMatch(prompt, new RegExp(`## \\d{2} "${far.id}"`));
  assert.match(prompt, new RegExp(`- \\d{2} "${far.id}": `));

  const note = (scenes: string[]) => ({ kind: 'referent', severity: 'should', scenes, problem: 'A listener has to guess what "it" is.', evidence: [], fix: 'Name it.' });
  const notes = readSpecialistReply('narration', { summary: 'Clear.', checks: [{ check: 'Say which thing', ok: true, note: '' }], notes: [note([inside.id]), note([after.id]), note([])] }, doc, chapter);
  assert.deepEqual(notes.review.notes!.map(n => n.scenes), [[inside.id]]);
  assert.match(notes.errors.join(' '), new RegExp(`Note 2 is about "${after.id}": this review is of chapter`));
  assert.match(notes.errors.join(' '), /Note 3 is about the whole plan/);

  const far2 = doc.scenes.findIndex((_, i) => i > scope.to + 2 && i < doc.scenes.length - 1);
  const joins = readSpecialistReply('connections', {
    summary: 'One rough cut.',
    joins: [...scope.joins.map(([from, to]) => ({ from, to, rating: 'smooth', note: '' })), ...(far2 > 0 ? [{ from: doc.scenes[far2 - 1].id, to: doc.scenes[far2].id, rating: 'weak', note: '' }] : [])],
    proposals: far2 > 0 ? [{ join: [doc.scenes[far2 - 1].id, doc.scenes[far2].id], problem: 'A jump.', edits: { [doc.scenes[far2].id]: { narration: [...doc.scenes[far2].narration, 'And so on.'] } } }] : [],
  }, doc, chapter);
  assert.deepEqual(joins.review.joins!.map(j => [j.from, j.to]), scope.joins);
  if (far2 > 0) assert.match(joins.errors.join(' '), /outside chapter/);
});

test('the narration and visuals specialists write notes of their own craft, and every note writer\'s accepted notes are applied together', async () => {
  const { readSpecialistReply, readyNotes, specialistPrompt } = await import('./specialists.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const doc = upgradeStoryboard(arrays) as StoryboardDoc;
  const [early, later] = [doc.scenes[1].id, doc.scenes[3].id];
  const note = (kind: string, scenes: string[]) => ({ kind, severity: 'should', scenes, problem: 'A listener has to guess what "it" is.', evidence: ['It reads it.'], fix: 'The program reads the third item.' });
  const narration = readSpecialistReply('narration', {
    summary: 'Mostly clear.', checks: [{ check: 'Say which thing', ok: false, note: 'Two loose "it"s.' }],
    notes: [note('referent', [later, early]), note('sync', [later]), note('voice', [])],
  }, doc);
  assert.deepEqual(narration.review.notes!.map(n => [n.id, n.kind, n.scenes]), [['n1', 'referent', [early, later]], ['n3', 'voice', []]]);
  assert.match(narration.errors.join(' '), /Note 2: "kind" is one of relation, cause/);
  assert.equal(narration.review.verdict, undefined);
  const visuals = readSpecialistReply('visuals', { summary: 'The eye wanders.', checks: [{ check: 'One place to look', ok: false, note: '' }], notes: [note('sync', [later])] }, doc);
  assert.deepEqual(visuals.errors, []);
  // The educator hands the voice to the narration specialist and what can be shown to the visuals specialist.
  const educator = readSpecialistReply('educator', { verdict: 'revise', summary: 'Close.', checks: [{ check: 'Facts and numbers', ok: true, note: '' }], notes: [note('voice', [])] }, doc);
  assert.match(educator.errors.join(' '), /"kind" is one of factual, misconception/);

  const guidance = { prompt: 3, hash: 'abcdefabcdef', cards: [], engine: 'claude', model: 'opus', at: 0 };
  const review = (id: string, kind: 'educator' | 'narration' | 'visuals', accepted: boolean) => ({
    id, kind, board: doc.id, revision: 0, at: 0, summary: '', proposals: [], guidance,
    notes: [{ id: 'n1', kind: kind === 'educator' ? 'scope' as const : kind === 'narration' ? 'term' as const : 'sync' as const, severity: 'should' as const, scenes: [], problem: 'p', evidence: [], fix: 'f', ...(accepted && { accepted: { at: 1 } }) }],
  });
  // Newest first: the newest visuals review has nothing accepted, so the one before it is applied.
  const reviews = [review('v2', 'visuals', false), review('v1', 'visuals', true), review('e1', 'educator', true), review('n1', 'narration', true)];
  assert.deepEqual(readyNotes(reviews).map(r => r.review.id), ['e1', 'n1', 'v1']);

  const briefed: StoryboardDoc = { ...doc, brief: { topic: doc.title, audience: { name: 'Tech viewers', knows: [], newTo: [] }, minutes: 8, check: { question: 'Why is item 3 as fast as item 900,000?' } } };
  const request = { prompt: doc.title, minutes: 8 };
  assert.doesNotMatch(specialistPrompt('narration', request, briefed), /CHECK QUESTION|THE COLOUR LEGEND|TIMING/);
  assert.match(specialistPrompt('visuals', request, briefed), /THE COLOUR LEGEND[\s\S]*REVIEW THE PICTURE AGAINST THE WORDS/);
  assert.doesNotMatch(specialistPrompt('visuals', request, briefed), /CHECK QUESTION/);
  assert.match(specialistPrompt('educator', request, briefed), /CHECK QUESTION[\s\S]*TIMING[\s\S]*"kind": "factual" \| "misconception" \| "objective" \| "scope" \| "audience" \| "structure" \| "pacing" \| "continuity"/);
});

test('notes from two note writers about the same problem are labelled as one, and an unvoiced plan gets no dead-air notes', async () => {
  const { alsoRaised, specialistPrompt } = await import('./specialists.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const doc = upgradeStoryboard(arrays) as StoryboardDoc;
  const guidance = { prompt: 4, hash: 'abcdefabcdef', cards: [], engine: 'claude', model: 'opus', at: 0 };
  const note = (id: string, kind: 'factual' | 'claim' | 'sync', scenes: string[], problem: string, fix: string, evidence: string[]) => ({ id, kind, severity: 'should' as const, scenes, problem, evidence, fix });
  const review = (id: string, kind: 'educator' | 'narration' | 'visuals', notes: ReturnType<typeof note>[]) => ({ id, kind, board: doc.id, revision: 0, at: 0, summary: '', proposals: [], guidance, notes });
  const reviews = [
    review('e', 'educator', [note('n1', 'factual', ['root'], 'A viewer would conclude that a root server knows only about .com, when it knows every top-level domain.', 'Say it knows which servers handle each top-level domain, like .com.', ['It only knows which servers handle .com.'])]),
    review('n', 'narration', [note('n1', 'claim', ['root'], 'A listener takes away that the root server knows about .com and nothing else, when it knows every top-level domain.', 'It only knows which servers handle each top-level domain, like .com.', ['It only knows which servers handle .com.'])]),
    review('v', 'visuals', [note('n1', 'sync', ['root'], 'The question waits at the root with nothing shown arriving.', 'Show the question arriving as the sentence starts.', ['Does a root server know the address?'])]),
  ];
  const also = alsoRaised(reviews);
  assert.deepEqual(also.get('e/n1'), [{ kind: 'narration', severity: 'should' }]);
  assert.deepEqual(also.get('n/n1'), [{ kind: 'educator', severity: 'should' }]);
  assert.equal(also.get('v/n1'), undefined);
  const request = { prompt: doc.title, minutes: 8 };
  assert.match(specialistPrompt('educator', request, doc), /Write no pacing note about the time after the voice/);
  assert.doesNotMatch(specialistPrompt('educator', request, doc, { speed: 1, measured: { [doc.scenes[0].id]: 12 } }), /Write no pacing note/);
  assert.match(specialistPrompt('visuals', request, { ...doc, scenes: doc.scenes.map(s => ({ ...s, keep: ['both values stay in view'] })) }), /Keep \(what any picture of the scene must keep true\):\n {2}- both values stay in view/);
});

test('what the newest review of each specialist suggests is counted by scene, a proposal for the cuts either side included', async () => {
  const { joinAbout, noteAbout, proposalAbout, suggestionsByScene } = await import('./specialists.ts');
  const guidance = { prompt: 4, hash: 'abcdefabcdef', cards: [], engine: 'claude', model: 'opus', at: 0 };
  const note = (id: string, scenes: string[], decided?: object) => ({ id, kind: 'claim' as const, severity: 'should' as const, scenes, problem: id, evidence: [], fix: id, ...decided });
  const proposal = (id: string, scenes: string[], more?: object) => ({ id, scenes, problem: id, evidence: [], why: '', edits: {}, before: {}, ...more });
  const base = { board: 'b', revision: 0, at: 0, summary: '', guidance };
  const join = { from: 'b', to: 'c', rating: 'weak' as const, note: '' };
  const reviews: SpecialistReview[] = [
    { ...base, id: 'n2', kind: 'narration', proposals: [], notes: [note('x', ['a']), note('y', ['a', 'b'], { rejected: 1 }), note('z', [])] },
    // An older review of the same specialist is not counted.
    { ...base, id: 'n1', kind: 'narration', proposals: [], notes: [note('old', ['c'])] },
    { ...base, id: 'c1', kind: 'connections', joins: [join], proposals: [proposal('p', ['b'], { join: ['b', 'c'], kept: { at: 1, revision: 2 } }), proposal('q', ['d'])] },
  ];
  const counts = suggestionsByScene({ scenes: [] } as unknown as StoryboardDoc, reviews);
  assert.deepEqual(counts.get('a'), { all: 2, open: 1 });
  assert.deepEqual(counts.get('b'), { all: 2, open: 0 }, 'a proposal editing the scene and the cut out of it counts once');
  assert.deepEqual(counts.get('c'), { all: 1, open: 0 }, 'the cut into it');
  assert.deepEqual(counts.get('d'), { all: 1, open: 1 });
  assert.equal(counts.size, 4, 'a note on the plan as a whole is about no scene');
  assert.ok(proposalAbout(reviews[2].proposals[0], 'c') && joinAbout(join, 'c') && !joinAbout(join, 'a'));
  assert.ok(noteAbout(reviews[0].notes![1], 'b') && !noteAbout(reviews[0].notes![0], 'b'));
});

// A plan small enough to count by hand: `words` spoken words a scene, in the planner's own form.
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
  const { readSpecialistReply, specialistPrompt } = await import('./specialists.ts');
  const { readRegeneration, regeneratePrompt } = await import('./regenerate.ts');
  const { planProblems } = await import('./edit.ts');
  const plan = normalizeBoard(sized(72), 'zz-sized').doc!, last = plan.scenes[2];
  const kept = last.narration.map(n => ({ id: n.id, say: 'say' in n ? n.say : '' }));
  const closing = (doc: StoryboardDoc, narration: unknown[]) => readSpecialistReply('closing', {
    rating: 'weak', summary: 'It stops.', checks: [{ check: 'Answers the opening\'s question', ok: false, note: '' }],
    proposals: [{ approach: 'answer it', problem: 'It never answers.', evidence: [], why: 'The viewer leaves with it.', edits: { s3: { narration } } }],
  }, doc);
  const more = [...kept, 'So that is the whole answer to the question we opened with.'];

  // 93 s against a minute first asked for: a fix that adds a sentence is kept like any other.
  const over: StoryboardDoc = { ...plan, brief: briefFor(1) };
  assert.deepEqual(closing(over, more).errors, []);
  assert.equal(closing(over, more).review.proposals.length, 1);

  // The first plan is planned to the length and sent back when far off it; every later pass reads it as where the plan started.
  const request = { prompt: 'Sized', minutes: 1, brief: briefFor(1) };
  assert.match(boardPrompt(request), /LENGTH: 1 minute \(60 seconds\) in total[\s\S]*is sent back to be cut/);
  assert.match(boardPrompt(request, 'revise'), /LENGTH: the brief first asked for 1 minute \(60 seconds\)\. That was the first plan's target, not a limit/);
  assert.doesNotMatch(boardPrompt(request, 'revise'), /sent back/);
  assert.match(specialistPrompt('closing', request, over), /## 03 "s3": Scene 3 \(≈ 31 s, 72 words\)[\s\S]*LENGTH\nThe brief first asked for 1:00; the plan runs 1:33 as it is timed, with 216 words of narration\. That was the first plan's target, not a limit: the length is the creator's call\. A rewrite or a bridge takes the time its words need/);
  for (const kind of ['closing', 'connections', 'educator', 'narration', 'story'] as const) {
    assert.doesNotMatch(specialistPrompt(kind, request, over), /may not make it longer|may add at most|"scope" note of severity "must"|sent back to be cut|which is too long/, kind);
  }
  assert.match(specialistPrompt('educator', request, over), /Never write a note to cut for length alone/);
  assert.match(specialistPrompt('educator', request, over), /Retimed to this voice, the whole video runs about 1:15; the brief first asked for 1:00, and the length is the creator's call since/);
  assert.match(specialistPrompt('story', request, over), /Retimed to this voice[\s\S]*WATCH THE WHOLE VIDEO AS ITS VIEWER/);
  assert.doesNotMatch(specialistPrompt('closing', { prompt: 'Sized', minutes: 2 }, plan), /\nLENGTH\n/);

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

test('a reviewer\'s fix keeps the cues it does not give on the parts they land with', async () => {
  const { normalizeBoard } = await import('./generate.ts');
  const { readSpecialistReply } = await import('./specialists.ts');
  const plan = normalizeBoard(sized(20), 'zz-sized').doc!, last = plan.scenes[2], first = last.narration[0];
  const fix = (edit: Record<string, unknown>) => readSpecialistReply('closing', {
    rating: 'weak', summary: 'It stops.', checks: [{ check: 'Answers the opening\'s question', ok: false, note: '' }],
    proposals: [{ approach: 'answer it', problem: 'It never answers.', evidence: [], why: 'The viewer leaves with it.', edits: { s3: edit } }],
  }, plan).review.proposals[0].edits.s3;
  // A new closing sentence and the one beat that lands with it: the beat already on the first sentence stays.
  const added = fix({ narration: [{ id: first.id, say: 'say' in first ? first.say : '' }, 'So that is the whole answer.'], beats: [{ says: 1, shows: 'The answer lands' }] });
  assert.deepEqual(added.beats!.map(c => [c[1], c[2]?.part === first.id]), [['It happens', true], ['The answer lands', false]]);
  // A beat given for a part replaces the one there; a part dropped takes its beats with it.
  assert.deepEqual(fix({ beats: [{ says: first.id, shows: 'It happens, slower' }] }).beats!.map(c => c[1]), ['It happens, slower']);
  assert.deepEqual(fix({ narration: ['A sentence in its place.'], beats: [{ says: 0, shows: 'Something new' }] }).beats!.map(c => c[1]), ['Something new']);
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
