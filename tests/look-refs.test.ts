// @references to the look library in prompts: found in text (never in an address), completed at the caret, and
// resolved into what each points to before a request reaches a model.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findRefs, refAtCaret, refText } from '../src/looks/refs.ts';
import type { LibraryLook } from '../src/looks/library.ts';
import { REFS_HEADING, expandLookRefs, expandText } from '../tools/look-refs.ts';

const library: LibraryLook[] = [{
  id: 'tech', name: 'Tech', at: 1, current: 'v2',
  versions: [
    { id: 'v2', at: 2, notes: 'Isometric line art on cream.', refs: [], applications: [
      { id: 'the-gate', title: 'The gate picks experts', perspective: 'isometric diorama', domain: 'AI', brief: 'A gate routes tokens to experts.', d: 5, beats: [[0, 'tokens arrive']] },
      { id: 'plain', title: 'Not drawn', perspective: 'top-down plan', domain: 'AI', brief: 'A plan only.', d: 4, beats: [] },
    ], sketch: { style: 'const P = {};\n// gate(c, x, y): the gate\nfunction gate(c, x, y) {}', scenes: { 'the-gate': 'function draw(c, s, d) { gate(c, 800, 450); }' }, at: 2, engine: 'claude', model: 'm' } },
    { id: 'v1', at: 1, notes: 'First try.', refs: [], applications: [] },
  ],
}];

test('references are found as written, each once, never inside an address or a word', () => {
  assert.deepEqual(findRefs('Like @tech/v2/the-gate, and @tech, again @tech/v2/the-gate. Mail me@tech.com, see a@tech.').map(r => r.raw), ['@tech/v2/the-gate', '@tech']);
  assert.deepEqual(findRefs('(@tech/v1)')[0], { raw: '@tech/v1', look: 'tech', version: 'v1' });
  assert.equal(refText('tech', 'v2', 'the-gate'), '@tech/v2/the-gate');
});

test('the reference at the caret is the one being typed', () => {
  assert.deepEqual(refAtCaret('draw it like @tech/v', 20), { start: 13, query: 'tech/v' });
  assert.deepEqual(refAtCaret('@', 1), { start: 0, query: '' });
  assert.equal(refAtCaret('mail me@tech', 12), null);
  assert.equal(refAtCaret('@tech done', 10), null);
});

test('an example resolves to its brief, its look and its drawing; a look to its showcase', () => {
  const text = expandText('Draw the router like @tech/v2/the-gate.', library);
  assert.ok(text.startsWith('Draw the router like @tech/v2/the-gate.'));
  assert.match(text, new RegExp(REFS_HEADING));
  assert.match(text, /A gate routes tokens to experts\./);
  assert.match(text, /function draw\(c, s, d\) \{ gate\(c, 800, 450\); \}/);
  assert.match(text, /gate\(c, x, y\): the gate/);

  const look = expandText('In the manner of @tech', library);
  assert.match(look, /the look "Tech", version v2 \(its current one\)/);
  assert.match(look, /- @tech\/v2\/plain: Not drawn/);
  assert.match(expandText('@tech/v2/plain', library), /not drawn yet/);
  assert.match(expandText('@tech/v9', library), /no version v9: its versions are v2, v1/);
});

test('text without references that resolve is left as it is, and an expanded message is not expanded again', () => {
  for (const t of ['nothing here', 'see @unknown-look', '@media (max-width: 600px)']) assert.equal(expandText(t, library), t);
  const once = expandText('@tech', library);
  assert.equal(expandText(once, library), once);
});

test('only user messages are expanded, and a request without references is passed through', async () => {
  const req = { model: 'm', messages: [{ role: 'system' as const, content: 'You draw.' }, { role: 'user' as const, content: 'plain' }] };
  assert.equal(await expandLookRefs(req), req);
});
