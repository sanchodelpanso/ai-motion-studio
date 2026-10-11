import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOT_SYSTEM, referenceCaptions, shotBrief } from './prompt.ts';
import { draw } from './sketches/arrays.ts';
import { draw as drawMotion } from './sketches/arrays-motion.ts';
import { boardVoiceScript, narrationClipId, narrationScript, narrationText, parseNarrationText, voiceSource } from './narration.ts';
import { formatClips, parseVoiceScript } from '../voice/script.ts';
import { carryProduction, checkStoryboard, mergeStoryboard, isPause, narrationParts, parseGaps, sceneAt, shotName, wordCount, type StoryboardDoc } from './types.ts';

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

test('the renderer gaps are read from the "Missing:" list of an answer', () => {
  assert.deepEqual(parseGaps('Built the shelf.\n\nMissing: none'), { summary: 'Built the shelf.', gaps: [] });
  assert.deepEqual(parseGaps('Done.\n**Missing:**\n- depth of field: soft background\n* bloom: the cyan pulse glows\n'), {
    summary: 'Done.', gaps: ['depth of field: soft background', 'bloom: the cyan pulse glows'],
  });
  assert.deepEqual(parseGaps('No list at all.'), { summary: 'No list at all.', gaps: [] });
});

test('patches change the look and one shot, and an import keeps both', () => {
  const patched = mergeStoryboard(arrays, { look: { notes: 'matte clay' }, shots: { 'bookshelf': { refs: ['refs/wood.png'], gaps: ['bloom'] } } });
  assert.equal(patched.look!.notes, 'matte clay');
  assert.deepEqual(patched.look!.refs, []);
  assert.deepEqual(patched.scenes[1].shot, { refs: ['refs/wood.png'], gaps: ['bloom'] });
  assert.equal(patched.scenes[0].shot, undefined);
  assert.equal(arrays.scenes[1].shot, undefined, 'the original is untouched');

  const recut = { ...arrays, scenes: arrays.scenes.filter(s => s.id !== 'cold-open') };
  const carried = carryProduction(recut, patched);
  assert.equal(carried.look!.notes, 'matte clay');
  assert.deepEqual(carried.scenes[0].shot?.refs, ['refs/wood.png']);
  assert.equal(carried.scenes.length, 19);
});

test('the brief carries the beat, its timing, its neighbours and the direction', () => {
  const doc = mergeStoryboard(arrays, { look: { notes: 'Matte clay on near black.' } });
  const brief = shotBrief({ doc, index: 2, direction: 'Slower cyan jump.', fresh: false, built: n => n === 'arrays-02-bookshelf', references: { blocking: [0.1, 0.5], look: ['refs/look.png'], shot: [] } });
  assert.match(brief, /Shot 03 of 20: Direct access/);
  assert.match(brief, /Scene to write: "arrays-03-direct-access"\. Duration: 22 seconds\./);
  assert.match(brief, /has not been built yet/);
  assert.match(brief, /- 0\.0–\d+\.\d s “Say you want the item in slot 4\./);
  assert.match(brief, /“go straight to it”/);
  assert.match(brief, /Focus point: 64% across, 42% down/);
  assert.match(brief, /Matte clay on near black\./);
  assert.match(brief, /#52D4E4 Cyan: access/);
  assert.match(brief, /Values stay 12, 5, 9, 3, 7, 1/);
  assert.match(brief, /built as scene "arrays-02-bookshelf": read_scene it/);
  assert.match(brief, /2 blocking frames from the 2D animatic, at 2\.2 s, 11\.0 s; 1 look reference shared/);
  assert.match(brief, /so the scene can also show them: as an "image".*"refs\/look\.png"/);
  assert.match(brief, /Slower cyan jump\./);

  const revise = shotBrief({ doc, index: 2, direction: '', fresh: false, built: () => true, references: { blocking: [], look: [], shot: [] } });
  assert.match(revise, /exists as scene "arrays-03-direct-access"\. Read it first and revise it/);
  assert.match(revise, /None were attached/);
  assert.match(shotBrief({ doc, index: 2, direction: '', fresh: true, built: () => true, references: { blocking: [], look: [], shot: [] } }), /build it again from scratch/);
  assert.match(SHOT_SYSTEM, /Missing:/);
});

test('reference captions follow the order the pictures are numbered in', () => {
  const captions = referenceCaptions(arrays, 0, { blocking: [0.1, 0.9], look: ['refs/look.png'], shot: ['refs/a.png', 'refs/b.png'] });
  assert.deepEqual(captions.map(c => c.role), ['blocking', 'blocking', 'look', 'shot', 'shot']);
  assert.match(captions[1].caption, /at 14\.4 s of 16 s/);
  assert.match(captions[3].caption, /Style reference 1 of 2, for this shot: "refs\/a\.png", which the scene can also show/);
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
  const continuing = { direction: 'Twice denser grid.', error: "You've hit your session limit", steps: ['read_scene', 'patch_scene · 148 changes · unfinished'] };
  const brief = shotBrief({ doc: arrays, index: 0, direction: '', fresh: false, built: () => true, references: { blocking: [], look: [], shot: [] }, continuing });
  assert.match(brief, /### Picking up a run that stopped/);
  assert.match(brief, /stopped before it finished \(You've hit your session limit\)\. It was asked: “Twice denser grid\.”/);
  assert.match(brief, /- patch_scene · 148 changes · unfinished/);
  assert.match(brief, /may be half-done/);
  assert.match(brief, /### Direction for this run\nFinish what the stopped run was asked\./);
  assert.match(shotBrief({ doc: arrays, index: 0, direction: '', fresh: false, built: () => true, references: { blocking: [], look: [], shot: [] }, continuing: { ...continuing, steps: [] } }), /Its steps were not recorded\./);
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
