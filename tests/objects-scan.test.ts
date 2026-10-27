// The objects scan: a look's code parsed for the things it draws, without a model. Shared code is read once, copies of
// one thing land in one family, a name alone joins nothing, and callbacks are the drawing of the function they are in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kindOf } from '../src/storyboard/object-scan.ts';
import { sharedBlock } from '../src/storyboard/shared-code.ts';
import type { Look2D, StoryboardDoc } from '../src/storyboard/types.ts';
import { scanLook } from '../tools/objects/scan.ts';

const STYLE = `const P = { ink: '#222' };
function card(c, x, y, w, h, o = {}) { c.shadowColor = 'rgba(0,0,0,.2)'; c.shadowBlur = 12; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill(); c.shadowBlur = 0; o.draw?.(c, w, h); }
function ease(t) { return t * t; }`;
const PILL_A = `function pill(c, x, y, label) {
  c.fillStyle = '#EEE'; c.beginPath(); c.roundRect(x - 40, y - 12, 80, 24, 12); c.fill();
  c.font = '600 15px Inter'; c.fillStyle = P.ink; c.fillText(label, x, y);
}`;
// The same pill with other numbers, and no shadow either way: one shape.
const PILL_B = PILL_A.replace('pill(', 'tagPill(').replace('80, 24, 12', '96, 28, 999').replace('600 15px', '700 13px');
const CITY = `function tower(c, x, y) { c.fillStyle = '#AAB'; c.fillRect(x, y, 30, 90); }`;

const scene = (code: string) => ({ code, hash: 'h', at: 1 });
const look = {
  id: 'scanlook', name: 'Scan test', style: STYLE,
  shared: { city: { about: 'the city', code: CITY, at: 1 } },
  scenes: {
    one: scene(`${sharedBlock('city', { about: 'the city', code: CITY, at: 1 })}\n${PILL_A}\nfunction draw(c, s, d) {\n  tower(c, 10, 10);\n  pill(c, 100, 100, 'GPT');\n  card(c, 0, 0, 200, 100, { draw: (c, w, h) => { c.fillText('in the card', 0, 0); } });\n}`),
    two: scene(`${PILL_B}\nfunction draw(c, s, d) {\n  const items = [{ f: () => tagPill(c, 5, 5, 'x') }];\n  items.forEach(i => i.f());\n  c.fillRect(0, 0, ease(s), 4);\n}`),
    three: scene(`function draw(c, s, d) {\n  function f(n) { return n + 1; }\n  c.fillText(String(f(s)), 0, 0);\n}`),
  },
} as unknown as Look2D;
const doc = { id: 'scan-board', scenes: [{ id: 'one' }, { id: 'two' }, { id: 'three' }], looks2d: [look], look2d: 'scanlook' } as unknown as StoryboardDoc;

test('the scan reads shared code once, follows callbacks, and families the copies of one thing', () => {
  const scan = scanLook(doc, look), fn = (id: string) => scan.functions.find(f => f.id === id)!;
  assert.deepEqual(scan.errors, []);
  // The scene's copy of shared code is not read again: the tower is the shared module's, once.
  assert.deepEqual(scan.functions.filter(f => f.name === 'tower').map(f => f.id), ['shared:city#tower']);
  assert.deepEqual(fn('shared:city#tower').scenes, ['one']);
  // Lines are the scene's lines as kept, its copy counted.
  assert.equal(fn('scene:one#pill').lines[0], CITY.split('\n').length + 3);
  // What it paints and how: radius, font, shadow, carried up to its callers.
  assert.deepEqual(fn('scene:one#pill').radii, [12]);
  assert.deepEqual(fn('scene:one#pill').fonts, ['600 15px']);
  assert.equal(fn('style#card').shadow, true);
  assert.equal(fn('scene:one#pill').shadow, false);
  assert.equal(fn('style#ease').draws, false);
  // A card's draw option and a draw list's f are the drawing of the function they are in, not things.
  assert.ok(!scan.functions.some(f => f.name === 'f' && f.source === 'scene:two'));
  assert.ok(!scan.functions.some(f => f.id.endsWith('#draw>draw')));
  // A function handed on (in a list item's callback) is reached.
  assert.deepEqual(fn('scene:two#tagPill').scenes, ['two']);
  // The two pills are one family, by shape; their radii and fonts differ.
  const pills = scan.families.find(f => f.names.includes('pill'))!;
  assert.deepEqual(pills.names.sort(), ['pill', 'tagPill']);
  assert.equal(pills.kind, 'pill');
  assert.ok(pills.differs.some(d => d.startsWith('radii')) && pills.differs.some(d => d.startsWith('fonts')));
  // A scene's draw is the scene: never a variant. What it paints itself (the card's content in one) is left inline, for the last look.
  assert.ok(!scan.variants.some(v => v.names.includes('draw')));
  assert.deepEqual(scan.inline.map(i => [i.scene, i.paints]), [['one', 1], ['two', 1], ['three', 1]]);
  assert.deepEqual(scan.kinds.find(k => k.kind === 'pill')?.names.sort(), ['pill', 'tagPill']);
});

test('a name says what kind of thing it draws, from its last word that does', () => {
  assert.equal(kindOf('bananaCard'), 'card');
  assert.equal(kindOf('nvidiaChip3d'), 'chip');
  assert.equal(kindOf('thoughtPills'), 'pill');
  assert.equal(kindOf('ease'), '');
});

test('a small drawing helper is flagged: short, of no kind, painting a little and calling nothing that draws', () => {
  const scan = scanLook(doc, look), v = (name: string) => scan.variants.find(x => x.names.includes(name))!;
  // A tower is a kind of thing, however short; a pill paints more than a few times.
  assert.equal(v('tower').helper, undefined);
  assert.equal(v('ease').helper, true);
  assert.equal(v('pill').helper, undefined);
  assert.equal(v('card').helper, undefined);
});

test('marks are checked, and come to a merge plan: the standard, its copies, where each is and what calls it', async () => {
  const { checkMarks, mergePlan } = await import('../tools/objects/marks.ts');
  const { leftovers } = await import('../tools/objects/suggest.ts');
  const scan = scanLook(doc, look);
  assert.match(checkMarks({ groups: [{ id: 'g', name: 'pill', members: ['a'], keep: 'b', from: 'creator', at: 1 }], leave: [], inline: [] }).error!, /standard/);
  const { marks } = checkMarks({ groups: [
    { id: 'g', name: 'pill', members: ['scene:one#pill', 'scene:two#tagPill'], keep: 'scene:one#pill', from: 'creator', at: 1 },
    { id: 's', name: 'maybe', members: ['shared:city#tower'], from: 'model', status: 'suggested', at: 1 },
  ], leave: ['style#card'], inline: [] });
  assert.ok(marks);
  const plan = mergePlan(scan, marks!);
  // Only what the creator marked: a suggestion is not a plan.
  assert.deepEqual(plan.map(p => p.name), ['pill']);
  assert.equal(plan[0].keep!.id, 'scene:one#pill');
  assert.deepEqual(plan[0].copies.map(c => c.id), ['scene:two#tagPill']);
  assert.deepEqual(plan[0].keep!.callers, ['scene:one#draw']);
  // Where a group stands: merged into its object, decided, or open; a decision is merge or keep, nothing else.
  const { groupState } = await import('../src/storyboard/object-scan.ts');
  const decided = checkMarks({ groups: [{ id: 'g', name: 'pill', members: ['scene:one#pill'], from: 'creator', at: 1, decision: 'merge', note: 'keep the labels', why: 'radii differ' }], leave: [], inline: [] }).marks!;
  assert.equal(groupState(decided.groups[0]), 'merge');
  assert.equal(groupState({ ...decided.groups[0], merged: 2 }), 'merged');
  assert.equal(groupState({}), 'open');
  assert.match(checkMarks({ groups: [{ id: 'g', name: 'pill', members: ['a'], from: 'creator', at: 1, decision: 'later' }], leave: [], inline: [] }).error!, /merge or to keep/);
  assert.equal(mergePlan(scan, decided)[0].state, 'merge');
  // Marked and left-alone functions are not left over for a model.
  assert.ok(!leftovers(scan, marks!).some(v => v.functions.some(f => ['scene:one#pill', 'style#card'].includes(f))));
});
