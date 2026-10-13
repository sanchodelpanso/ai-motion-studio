import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeBoard } from './generate.ts';
import { addVersions, detachedSets, dropVersion, keepVersion, playVersion, readVersion, removeSet, renameVersion, sceneIds, scenesOf, setAt, spanOf, stretchTitle, versionPrompt } from './versions.ts';
import { checkStoryboard, durationOf, type StoryboardDoc, type StoryScene } from './types.ts';

// A plan in the planner's form: scene i has `words[i]` words, two chapters.
const planned = (words: number[]) => ({
  title: 'Versions', entities: [{ id: 'thing', name: 'Thing', means: 'what it is about' }],
  chapters: [{ id: 'open', name: 'Open', title: 'The question' }, { id: 'main', name: 'Main', title: 'The answer' }],
  categories: { step: { label: 'Step', color: '#8E9AA6' } },
  scenes: words.map((n, i) => ({
    id: `s${i + 1}`, title: `Scene ${i + 1}`, short: `S${i + 1}`, category: 'step', chapter: i < 2 ? 'open' : 'main',
    purpose: 'Take one step.', assumes: [], establishes: [`Step ${i + 1}.`], link: 'On to the next.',
    narration: [`${Array.from({ length: n }, () => 'word').join(' ')}.`], beats: [{ says: 0, shows: 'It happens', attend: 'thing' }], type: [], sfx: [], keep: [],
  })),
});
const board = () => normalizeBoard(planned([24, 24, 48, 24]), 'zz-versions').doc!;
// Scenes as a version written for the opening would have them, already cleaned up.
const written = (doc: StoryboardDoc, ids: string[], words: number): StoryScene[] => normalizeBoard(planned(ids.map(() => words)), 'zz-written').doc!.scenes
  .map((s, k) => ({ ...s, id: ids[k], chapter: doc.scenes[0].chapter }));
const continuous = (doc: StoryboardDoc) => doc.scenes.every((s, i) => s.start === (i ? doc.scenes[i - 1].end : 0)) && doc.duration === doc.scenes.at(-1)!.end;

test('versions of a stretch wait beside it, and the stretch as planned plays first', () => {
  const doc = board();
  assert.equal(stretchTitle(doc, 0, 1), 'Opening · The question');
  assert.equal(stretchTitle(doc, 2, 3), 'Close · The answer');
  assert.equal(stretchTitle(doc, 1, 2), 'Scenes 02–03');
  const added = addVersions(doc, 0, 1, [{ label: 'One ancestor', note: 'A mystery the climax answers.', author: 'versions', scenes: written(doc, ['hook', 's3'], 36) }], { now: 1 });
  const next = added.doc!, set = added.set!;
  assert.deepEqual(next.scenes, doc.scenes, 'nothing in the board changes until a version plays');
  assert.deepEqual(set.versions.map(v => [v.label, v.author]), [['As planned', 'plan'], ['One ancestor', 'versions']]);
  assert.equal(set.active, set.versions[0].id);
  assert.equal(set.title, 'Opening · The question');
  // "s3" is a scene of the board already: the version's own gets an id of its own.
  assert.deepEqual(set.versions[1].scenes.map(s => s.id), ['hook', 's3-2']);
  assert.equal(new Set([...sceneIds(next)]).size, 6);
  assert.deepEqual(spanOf(next, set), { from: 0, to: 1 });
  assert.equal(setAt(next, 's2')?.set.id, set.id);
  assert.equal(setAt(next, 's3'), null);
  assert.deepEqual(checkStoryboard(next).errors, []);

  // A second batch joins the same set; a stretch that only overlaps it is refused.
  const more = addVersions(next, 0, 1, [{ label: 'Nvidia day', author: 'versions', scenes: written(doc, ['crash'], 40) }], { now: 2 });
  assert.equal(more.doc!.versions!.length, 1);
  assert.deepEqual(more.set!.versions.map(v => v.label), ['As planned', 'One ancestor', 'Nvidia day']);
  assert.match(addVersions(next, 1, 2, [{ label: 'X', author: 'versions', scenes: written(doc, ['x'], 10) }], { now: 3 }).error!, /overlap the versions of "Opening · The question"/);
});

test('playing a version swaps it into its place and lays the video end to end; playing back restores what was edited', () => {
  const doc = board();
  const { doc: withSet, set } = addVersions(doc, 0, 1, [{ label: 'One ancestor', author: 'versions', scenes: written(doc, ['hook'], 60) }], { now: 1 });
  const b = set!.versions[1];
  const played = playVersion(withSet!, set!.id, b.id).doc!;
  assert.deepEqual(played.scenes.map(s => s.id), ['hook', 's3', 's4']);
  assert.ok(continuous(played));
  assert.equal(played.duration, durationOf(b.scenes[0]) + durationOf(doc.scenes[2]) + durationOf(doc.scenes[3]));
  assert.equal(played.versions![0].active, b.id);
  // While it was not playing, the planned stretch waits as it was.
  assert.deepEqual(scenesOf(played, played.versions![0], played.versions![0].versions[0]).map(s => s.id), ['s1', 's2']);
  assert.deepEqual(scenesOf(played, played.versions![0], played.versions![0].versions[1]).map(s => s.id), ['hook']);

  // An edit made to the version playing goes back with it, and comes back when it plays again.
  const edited: StoryboardDoc = { ...played, scenes: played.scenes.map(s => s.id === 'hook' ? { ...s, title: 'Edited hook' } : s) };
  const back = playVersion(edited, set!.id, set!.versions[0].id).doc!;
  assert.deepEqual(back.scenes.map(s => s.id), ['s1', 's2', 's3', 's4']);
  assert.deepEqual(back.scenes.map(s => durationOf(s)), doc.scenes.map(s => durationOf(s)));
  assert.ok(continuous(back));
  const again = playVersion(back, set!.id, b.id).doc!;
  assert.equal(again.scenes[0].title, 'Edited hook');
});

test('keeping a version ends its set; dropping one that waits leaves the rest; a stretch the plan moved on from is detached', () => {
  const doc = board();
  const { doc: withSet, set } = addVersions(doc, 2, 3, [
    { label: 'Router first', author: 'versions', scenes: written(doc, ['router'], 30) },
    { label: 'Case first', author: 'versions', scenes: written(doc, ['case', 'router-2'], 20) },
  ], { now: 1 });
  const [planned, router, kase] = set!.versions;
  assert.match(dropVersion(withSet!, set!.id, planned.id).error!, /is playing/);
  const dropped = dropVersion(withSet!, set!.id, router.id).doc!;
  assert.deepEqual(dropped.versions![0].versions.map(v => v.label), ['As planned', 'Case first']);
  // Dropping down to the one playing removes the set and leaves the board as it plays.
  assert.equal(dropVersion(dropped, set!.id, kase.id).doc!.versions, undefined);

  const kept = keepVersion(withSet!, set!.id, kase.id).doc!;
  assert.deepEqual(kept.scenes.map(s => s.id), ['s1', 's2', 'case', 'router-2']);
  assert.equal(kept.versions, undefined);
  assert.ok(continuous(kept));

  assert.equal(renameVersion(withSet!, set!.id, router.id, '  Router up front ').doc!.versions![0].versions[1].label, 'Router up front');
  // A scene of the playing version removed from the plan: the set can no longer swap, and says so.
  const moved: StoryboardDoc = { ...withSet!, scenes: withSet!.scenes.filter(s => s.id !== 's4') };
  assert.deepEqual(detachedSets(moved).map(s => s.id), [set!.id]);
  assert.match(playVersion(moved, set!.id, router.id).error!, /plan has changed around the versions/);
  assert.equal(removeSet(moved, set!.id).versions, undefined);
});

test('a version a model writes is cleaned up to stand in for the stretch, with ids no other scene has', () => {
  const doc = board();
  const raw = { label: 'One ancestor', approach: 'Open on the shared ancestor.', scenes: planned([30, 20]).scenes.map((s, i) => ({ ...s, id: i ? 's2' : 'hook', chapter: 'nowhere' })) };
  const read = readVersion(raw, doc, 0, sceneIds(doc));
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.version!.scenes.map(s => [s.id, s.chapter, s.start]), [['hook', 'open', 0], ['s2-2', 'open', read.version!.scenes[0].end]]);
  assert.equal(read.version!.note, 'Open on the shared ancestor.');
  assert.match(readVersion({ scenes: [] }, doc, 0, sceneIds(doc)).errors.join(' '), /"label" names the version[\s\S]*at least one scene/);
  const prompt = versionPrompt({ prompt: 'Versions', minutes: 1 }, doc, 0, 1, { direction: 'Open on a mystery.', others: [{ label: 'Nvidia day', note: 'A real event.' }] });
  assert.match(prompt, /→ 01 "s1"[\s\S]*→ 02 "s2"[\s\S]*  03 "s3"/);
  assert.match(prompt, /ITS OTHER VERSIONS SO FAR[^\n]*\n- Nvidia day: A real event\./);
  assert.match(prompt, /It starts from what comes before it: nothing, since it opens the video\. It hands over to what comes after it, as that is now: the scene after starts "word/);
  assert.match(prompt, /unless the direction changes it: "Step 1\."; "Step 2\."/);
});
