// Filling in a brief from a presentation alone: the description can be left to the deck, which the model then
// describes the video from, its slides' pictures going along with its words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestErrors, userPrompt } from '../tools/brief-suggest.ts';

const current = { knows: [], newTo: [], about: [], objective: [], facts: [] };
const presentation = { filename: 'Clinic deck.pptx', slideCount: 9, slides: [], summaryText: '## Slide 1: Slide 1\nSpeaker Notes: Insulin resistance links PCOS and fatty liver.' };

test('a brief with no description can be filled in from an attached presentation, and only then', () => {
  assert.deepEqual(suggestErrors({ topic: '', minutes: 3, current, presentation }), []);
  assert.match(suggestErrors({ topic: '', minutes: 3, current }).join(' '), /or attach a presentation/);
  assert.match(suggestErrors({ topic: '', minutes: 3, current, presentation: { filename: 'x' } }).join(' '), /The presentation is the one attached/);
  assert.deepEqual(suggestErrors({ topic: 'How insulin resistance links PCOS and the liver', minutes: 3, current }), [], 'a description is enough on its own, as before');
});

test('with no description, the model is asked to describe the video from the deck, reading its pictures', () => {
  const run = { minutes: 3, current, engine: 'claude' as const, model: 'sonnet' };
  const asked = userPrompt({ ...run, topic: '', presentation }, [], { count: 2, key: 'picture 1: slide 1; picture 2: slide 4' });
  assert.match(asked, /WHAT THE VIDEO EXPLAINS: not described yet\. .*Add "topic" to the JSON/);
  assert.match(asked, /Insulin resistance links PCOS and fatty liver/);
  assert.match(asked, /the 2 pictures attached are its slides' pictures \(picture 1: slide 1; picture 2: slide 4\)/);
  const described = userPrompt({ ...run, topic: 'How insulin resistance links PCOS and the liver', presentation }, []);
  assert.match(described, /WHAT THE VIDEO EXPLAINS: How insulin resistance/);
  assert.doesNotMatch(described, /Add "topic"/, 'a description the creator wrote is theirs');
});
