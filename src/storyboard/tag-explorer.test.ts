import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeTags, tagsWithinLimit } from './tag-explorer.ts';

test('normalizeTags cleans, deduplicates and bounds model output', () => {
  assert.deepEqual(normalizeTags({ tags: ['  how stocks work ', '1. bid ask spread', 'HOW STOCKS WORK', '', 'x', 'z'.repeat(71)] }), [
    'how stocks work', 'bid ask spread',
  ]);
});

test('tagsWithinLimit preserves rank while filling the character budget', () => {
  assert.deepEqual(tagsWithinLimit(['alpha', 'long phrase', 'beta'], 18), ['alpha', 'long phrase']);
  assert.equal(tagsWithinLimit(['a'.repeat(490), 'short'], 500).join(', ').length, 497);
});
