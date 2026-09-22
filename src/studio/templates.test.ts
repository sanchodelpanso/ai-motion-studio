import assert from 'node:assert/strict';
import test from 'node:test';
import { compile, validateScene } from '../engine';
import { captionsVtt, narrationNotes } from './exporter';
import { createTemplate, type TemplateKind } from './templates';

const kinds: TemplateKind[] = ['blank', 'array-insertion', 'stack-push', 'linked-list-insert'];

test('every starter template compiles with stable, unique step IDs', () => {
  for (const kind of kinds) {
    const doc = createTemplate(kind, `Test ${kind}`, { values: ['A', 'B', 'C'], index: 1, newValue: 'X' });
    const result = validateScene(doc);
    assert.equal(result.ok, true, `${kind}: ${result.errors.map(error => error.message).join(', ')}`);
    assert.doesNotThrow(() => compile(doc));
    const ids = doc.timeline.map(step => step.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(id => /^step-\d+$/.test(String(id))));
  }
});

test('array insertion preserves the requested example and shifts from the end', () => {
  const doc = createTemplate('array-insertion', 'Insert X', { values: ['A', 'B', 'C'], index: 1, newValue: 'X' });
  assert.equal(doc.meta?.template && (doc.meta.template as { params: { newValue: string } }).params.newValue, 'X');
  assert.equal(doc.objects.find(object => object.id === 'inserted')?.text, 'X');
  const shift = doc.timeline.find(step => step.do === 'by');
  assert.deepEqual(shift?.target, ['value1', 'value2']);
  assert.equal(shift?.staggerFrom, 'end');
});

test('caption and narration exports use resolved timeline timing', () => {
  const doc = createTemplate('array-insertion', 'Export test', { values: ['A', 'B'], index: 1, newValue: 'X' });
  const compiled = compile(doc);
  const vtt = captionsVtt(compiled);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:00\.000 -->/);
  assert.match(vtt, /Insert X at index 1\./);
  const notes = narrationNotes(doc, compiled);
  assert.match(notes, /^# Export test/);
  assert.match(notes, /Move the last value first\./);
});
