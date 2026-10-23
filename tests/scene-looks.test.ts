// A scene in a look of its own: the video plays it in that look (its code on that look's style), the rest in the
// video's look; and connecting a cut between two looks asks for a move from one into the other, with its transition.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chosenTransition, connectPrompt } from '../src/storyboard/animatic.ts';
import { drawnInLook, videoInLook } from '../src/storyboard/sketches/index.ts';
import { hasOwnLook, sceneLookOf, type Look2D, type StoryboardDoc } from '../src/storyboard/types.ts';

const base = JSON.parse(readFileSync(new URL('../storyboards/every-ai-model-explained.json', import.meta.url), 'utf8')) as StoryboardDoc;
const main = base.looks2d!.find(l => l.id === base.look2d)!;
// Another canvas look that has drawn a scene the video's look has drawn too.
const other = base.looks2d!.find(l => l.id !== main.id && !l.graph && l.style && Object.keys(l.scenes).some(id => main.scenes[id]))!;
const scene = Object.keys(other.scenes).find(id => main.scenes[id])!;
const doc: StoryboardDoc = { ...base, sceneLooks: { [scene]: other.id } };

test('a scene with a look of its own is that look\'s; any other is the video\'s', () => {
  assert.equal(sceneLookOf(doc, scene)?.id, other.id);
  assert.ok(hasOwnLook(doc, scene));
  const rest = doc.scenes.find(s => s.id !== scene)!.id;
  assert.equal(sceneLookOf(doc, rest)?.id, main.id);
  // Its own look being the video's, gone, or a scene graph: the video's look.
  assert.equal(sceneLookOf({ ...doc, sceneLooks: { [scene]: main.id } }, scene)?.id, main.id);
  assert.equal(sceneLookOf({ ...doc, sceneLooks: { [scene]: 'gonegone' } }, scene)?.id, main.id);
  const graph: Look2D = { ...other, graph: {} as Look2D['graph'] };
  assert.equal(sceneLookOf({ ...doc, looks2d: doc.looks2d!.map(l => l.id === other.id ? graph : l) }, scene)?.id, main.id);
});

test('before the video has a look, a scene tried in one plays in it, and the others have none', () => {
  const { look2d: _, ...none } = doc;
  assert.equal(sceneLookOf(none, scene)?.id, other.id);
  assert.ok(hasOwnLook(none, scene));
  const rest = doc.scenes.find(s => s.id !== scene)!.id;
  assert.equal(sceneLookOf(none, rest), undefined);
  assert.equal(sceneLookOf({ ...none, sceneLooks: { [scene]: 'gonegone' } }, scene), undefined);
});

test('the video plays it in its own look; the look\'s own card does not', () => {
  const video = videoInLook(doc)!;
  assert.equal(video.animatic!.scenes[scene], other.scenes[scene].code);
  assert.deepEqual(video.animatic!.styles, { [scene]: { look: other.id, style: other.style } });
  assert.equal(video.animatic!.style, main.style);
  const card = drawnInLook(doc, main);
  assert.equal(card.animatic!.scenes[scene], main.scenes[scene].code);
  assert.equal(card.animatic!.styles, undefined);
  // Not drawn in its own look yet: it plays as the video's look has it.
  const undrawn = { ...doc, looks2d: doc.looks2d!.map(l => l.id === other.id ? { ...l, scenes: {} } : l) };
  assert.equal(videoInLook(undrawn)!.animatic!.scenes[scene], main.scenes[scene].code);
});

test('a connect between two looks says so and chooses its transition', () => {
  const index = doc.scenes.findIndex(s => s.id === scene);
  const prompt = connectPrompt({ doc, index: Math.max(1, index), style: main.style, code: 'function draw(c, s, d) {}', before: 'function draw(c, s, d) {}',
    across: { name: 'Clay Mascots', notes: 'Soft clay figures.', closes: 'the token on the left' } });
  assert.match(prompt, /## The cut is between two looks/);
  assert.match(prompt, /plays in another of this video's looks, "Clay Mascots"/);
  assert.match(prompt, /It closes on: the token on the left/);
  assert.match(prompt, /its first line `\/\/ Transition: …`/);
  assert.doesNotMatch(connectPrompt({ doc, index: 1, style: main.style, code: '', before: '' }), /between two looks/);
  assert.equal(chosenTransition('// Transition: wipe\nfunction draw() {}'), 'wipe');
  assert.equal(chosenTransition('  // transition: Dissolve'), 'dissolve');
  assert.equal(chosenTransition('// Transition: morph'), undefined);
  assert.equal(chosenTransition('function draw() {}'), undefined);
});

test('a connect names the style helpers the scene must draw with, so its first reply passes the check', () => {
  const owed = connectPrompt({ doc, index: 1, style: main.style, code: '', before: '', owed: [{ name: 'App', helper: 'appWindow' }] });
  assert.match(owed, /## The style's helpers this scene draws with[\s\S]*- App: appWindow\(\)/);
  assert.doesNotMatch(connectPrompt({ doc, index: 1, style: main.style, code: '', before: '' }), /helpers this scene draws with/);
});
