import test from 'node:test';
import assert from 'node:assert/strict';
import { narrationToCopy } from '../src/storyboard/narration.ts';
import type { StoryScene } from '../src/storyboard/types.ts';

const scene = (narration: StoryScene['narration']) => ({ narration }) as StoryScene;

test('narration is copied as written, each pause an SSML break of its seconds, each scene a paragraph', () => {
  const a = scene([{ id: 'a', say: 'Nvidia lost 590 billion dollars.' }, { id: 'b', pause: 'Beat', seconds: 1.25 }, { id: 'c', say: ' In one day. ' }]);
  const b = scene([{ id: 'd', say: 'Why?' }]);
  assert.equal(narrationToCopy([a, b]), 'Nvidia lost 590 billion dollars. <break time="1.3s" /> In one day.\n\nWhy?');
  // A scene with nothing to say adds no empty paragraph.
  assert.equal(narrationToCopy([a, scene([]), b]), narrationToCopy([a, b]));
});
