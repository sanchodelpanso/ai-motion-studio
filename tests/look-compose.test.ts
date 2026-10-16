// Combining 2D looks by role: the composed style runs in the sandbox, each role is drawn by its own look, a look
// that lacks a role's helper falls back to the things look's own, and a prompt reads the things style, not every look's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { animaticSource, promptStyle } from '../src/storyboard/animatic.ts';
import { composeLook, compositionErrors, type Composition } from '../src/storyboard/look-compose.ts';
import type { Look2D } from '../src/storyboard/types.ts';
import { checkAnimaticCode } from '../tools/animatic-check.ts';

const palette = (bg: string, ink: string) => `const P = { bg: '${bg}', bg2: '#eeeeee', ink: '${ink}', ind: '#ffffff', muted: '#888888', dim: '#aaaaaa', shadow: '#000000', deep: '#111111', accent: '#ff0000', warn: '#ff8800' };`;
const look = (id: string, style: string, scenes: Look2D['scenes'] = {}): Look2D =>
  ({ id, name: id, notes: `${id} notes`, refs: [], style, scenes, at: 1, engine: 'test', model: 'test' });

// Each look says, through what it returns, which look drew it.
const things = look('thingsaa', `${palette('#ffffff', '#222222')}
const LOOK = { r: 4, font: 'serif' };
function background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }
function appear(s, t, d = .5) { return { a: 1, sc: 1, p: 1, by: 'things' }; }
function tag(c, text, x, y, o = {}) { return 'things'; }
// card(c, x, y): a card that tags itself.
function card(c, x, y) { c.fillStyle = P.ink; c.fillRect(x, y, 10, 10); return tag(c, 'x', x, y); }`,
{ one: { code: 'function draw(c, s, d) { card(c, 10, 10); appear(s, 0); }', hash: 'h', at: 1 } });
const ground = look('groundaa', `${palette('#0000ff', '#00ff00')}
const LOOK = { r: 20 };
function background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }
function overlay(c, s) { c.fillStyle = 'rgba(0,0,0,.01)'; c.fillRect(0, 0, 1, 1); }`);
// No appear of its own: motion falls back to the things look's.
const type = look('typeaaaa', `${palette('#333333', '#444444')}
const LOOK = { font: 'monospace', weight: 900 };
function tag(c, text, x, y, o = {}) { return 'type'; }`);

const roles: Composition = { ground: ground.id, things: things.id, type: type.id, motion: type.id };
const looks = [things, ground, type];

test('a composition needs every role and two different looks', () => {
  assert.deepEqual(compositionErrors(looks, roles), []);
  assert.match(compositionErrors(looks, { ...roles, type: undefined } as Partial<Composition>)[0], /type/);
  assert.match(compositionErrors(looks, { ground: things.id, things: things.id, type: things.id, motion: things.id })[0], /two different looks/);
  assert.match(compositionErrors([...looks, { ...look('graphaaa', ''), graph: {} as Look2D['graph'] }], { ...roles, ground: 'graphaaa' })[0], /scene graph/);
});

test('the composed style runs, with each role drawn by its look', () => {
  const made = composeLook(looks, roles);
  assert.deepEqual(checkAnimaticCode(made.style, null, 'cut', 6, [0, 1.7, 5]).errors, []);
  assert.deepEqual(checkAnimaticCode(made.style, made.scenes.one.code, 'cut', 4, [0, 2, 4]).errors, []);
  assert.deepEqual(made.composed?.roles, roles);
  assert.equal(made.name, 'thingsaa × groundaa × typeaaaa');

  const probe = 'function draw(c, s, d) {}\nglobalThis.__probe = { bg: P.bg, ink: P.ink, font: LOOK.font, r: LOOK.r, tag: tag(null, "x", 0, 0), card: card({ fillRect() {} }, 0, 0), appear: appear(1, 0).by };';
  const { source } = animaticSource(made.style, probe, 'cut');
  const g = { __probe: undefined as unknown };
  new Function('globalThis', source)(g);
  assert.deepEqual(g.__probe, {
    bg: '#0000ff', // the ground's paper
    ink: '#222222', // the things look's inks
    font: 'monospace', r: 4, // the type look's faces, the things look's corners
    tag: 'type', card: 'type', // labels by the type look, also from inside the things look's own helpers
    appear: 'things', // the motion look has no appear: the things look's own
  });
});

test('a prompt reads the things style and the handover, not every look\'s whole style', () => {
  const made = composeLook(looks, roles), shown = promptStyle(made.style);
  assert.ok(shown.length < made.style.length / 2);
  assert.match(shown, /function card\(c, x, y\)/);
  assert.match(shown, /__look0 = \(function \(\) \{ \/\* groundaa's own kit and style, folded here/);
  assert.doesNotMatch(shown, /rgba\(0,0,0,\.01\)/);
  assert.equal(promptStyle(things.style), things.style);
});
