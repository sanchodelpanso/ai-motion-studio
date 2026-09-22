import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, validateScene, type SceneDoc } from '../engine/index.ts';
import { alignObjects, distributeObjects, duplicateObject, groupObjects, removeObject } from './doc.ts';

const scene = (): SceneDoc => ({
  version: 1, title: 'Hierarchy',
  objects: [
    { id: 'g', type: 'group', position: [10, 0, 0] },
    { id: 'a', type: 'block', parent: 'g', position: [0, 0, 0] },
    { id: 'b', type: 'block', parent: 'g', position: [2, 0, 0] },
    { id: 'link', type: 'arrow', from: 'a', to: 'b' },
  ],
  timeline: [{ do: 'to', target: 'link', props: { to: { id: 'b', offset: [0.5, 0, 0] } } }],
});

test('duplicating a group includes descendants and remaps its internal references', () => {
  const doc = scene();
  const copy = duplicateObject(doc, 'g')!;
  const children = doc.objects.filter(o => o.parent === copy);
  assert.equal(children.length, 2);
  assert.equal(doc.timeline.length, 1, 'external arrow animation is not duplicated with the group');
});

test('removing a transformed group preserves child world positions', () => {
  const doc = scene();
  removeObject(doc, 'g', compile(doc));
  assert.deepEqual(doc.objects.find(o => o.id === 'a')?.position, [10, 0, 0]);
  assert.deepEqual(doc.objects.find(o => o.id === 'b')?.position, [12, 0, 0]);
});

test('removing a referenced object repairs nested timeline anchors', () => {
  const doc = scene();
  removeObject(doc, 'b', compile(doc));
  assert.equal(validateScene(doc).ok, true);
  assert.deepEqual((doc.timeline[0].props as Record<string, unknown>).to, [12, 0, 0]);
});

test('group, align and distribute operate on world-space positions', () => {
  const doc: SceneDoc = { version: 1, title: 'Arrange', objects: [
    { id: 'a', type: 'block', position: [0, 1, 0] }, { id: 'b', type: 'block', position: [3, 2, 0] }, { id: 'c', type: 'block', position: [10, 4, 0] },
  ], timeline: [] };
  alignObjects(doc, compile(doc), ['a', 'b', 'c'], 1);
  assert.deepEqual(doc.objects.map(o => (o.position as number[])[1]), [2.333, 2.333, 2.333]);
  distributeObjects(doc, compile(doc), ['a', 'b', 'c'], 0);
  assert.deepEqual(doc.objects.map(o => (o.position as number[])[0]), [0, 5, 10]);
  const before = doc.objects.map(o => [...o.position as number[]]);
  const group = groupObjects(doc, compile(doc), ['a', 'b', 'c']);
  assert.ok(group);
  const compiled = compile(doc);
  const origin = compiled.base[group!].position as number[];
  assert.deepEqual(origin, [5, 2.333, 0]);
  assert.deepEqual(doc.objects.filter(o => o.parent === group).map(o => o.position), before.map(p => [p[0] - 5, 0, 0]));
});
