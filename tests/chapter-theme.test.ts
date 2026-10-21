import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connectPrompt, scenePrompt } from '../src/storyboard/animatic.ts';
import { carryProduction, checkStoryboard, mergeStoryboard, themeOf, themeProblem, type StoryboardDoc } from '../src/storyboard/types.ts';

const stored = JSON.parse(readFileSync(new URL('../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
const arrays: StoryboardDoc = { ...stored, look: { notes: 'Ink on paper, no colour.', refs: [] }, scenes: stored.scenes.map(({ shot: _, ...s }) => s) };
const theme = { brief: 'Claude is the orange mascot; Anthropic\'s cards and pills are orange.', colours: [{ hex: '#d97757', means: 'Claude and Anthropic' }] };

test('a chapter theme is set, kept valid, carried to a new cut and taken off', () => {
  const chapter = arrays.scenes[3].chapter, themed = mergeStoryboard(arrays, { themes: { [chapter]: theme } });
  assert.deepEqual(checkStoryboard(themed).errors, []);
  assert.equal(themed.themes?.[chapter].colours[0].hex, '#D97757');
  assert.equal(themeOf(themed, arrays.scenes[3].id)?.chapter.id, chapter);
  assert.equal(themeOf(themed, arrays.scenes.find(s => s.chapter !== chapter)!.id), undefined);
  assert.deepEqual(carryProduction(arrays, themed).themes, themed.themes);
  assert.equal(mergeStoryboard(themed, { themes: { [chapter]: null } }).themes, undefined);
});

test('a chapter theme with a bad colour or no brief is refused', () => {
  assert.match(themeProblem({ brief: '', colours: [] })!, /brief/);
  assert.match(themeProblem({ brief: 'Orange.', colours: [{ hex: 'orange', means: 'Claude' }] })!, /colours/);
  assert.equal(themeProblem(theme), null);
  assert.ok(checkStoryboard({ ...arrays, themes: { x: { brief: 'Orange.', colours: [{ hex: '#12', means: 'x' }] } } }).errors.length);
});

test('drawing, fixing and connecting a scene of a themed chapter are given its theme, and only there', () => {
  const index = 3, s = arrays.scenes[index], doc = mergeStoryboard(arrays, { themes: { [s.chapter]: theme } });
  const drawn = scenePrompt({ doc, index, style: 'const P = { ink: "#111" };', styled: true });
  assert.match(drawn, /## This chapter's theme/);
  assert.match(drawn, /#D97757: Claude and Anthropic/);
  assert.ok(drawn.indexOf('## This chapter\'s theme') > drawn.indexOf('## The look'), 'the theme comes after the look it wins over');
  const fixed = scenePrompt({ doc, index, style: 'const P = {};', styled: true, current: 'function draw(c, s, d) {}', direction: 'Make it orange.' });
  assert.match(fixed, /Claude is the orange mascot/);
  assert.doesNotMatch(scenePrompt({ doc, index, style: 'const P = {};' }), /chapter's theme/, 'the plain mock keeps the colour language only');
  const other = arrays.scenes.findIndex(x => x.chapter !== s.chapter && x !== arrays.scenes[0]);
  assert.doesNotMatch(scenePrompt({ doc, index: other, style: 'const P = {};', styled: true }), /chapter's theme/);
  assert.match(connectPrompt({ doc, index, style: '', code: '', before: '' }), /## This chapter's theme/);
  // Out of the themed chapter into one without a theme: the colours stay behind.
  const out = arrays.scenes.findIndex((x, i) => i > 0 && arrays.scenes[i - 1].chapter === s.chapter && x.chapter !== s.chapter);
  assert.match(connectPrompt({ doc, index: out, style: '', code: '', before: '' }), /The cut leaves a themed chapter[\s\S]*returns to the look's own palette/);
});
