// The scene 2D v1 contract: the validator, occupancy replay and draft compiler that stand between model output and the
// renderer. Kept as tests (an exception to the project's no-tests rule) because a regression here lets bad documents
// through silently.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { compileV1 } from '../src/scene2d/compile-v1.ts';
import { draftStaging } from '../src/scene2d/draft.ts';
import { bubbleSortPassOne as fixture } from '../src/scene2d/fixtures/bubble-sort-pass-one.ts';
import { replayOccupancy } from '../src/scene2d/occupancy.ts';
import { planHash } from '../src/scene2d/plan-hash.ts';
import type { Change, ObjectDefV1, PlanSnapshot, SceneDocV1, Semantic, StagedCommand } from '../src/scene2d/schema-v1.ts';
import { validateSceneV1 } from '../src/scene2d/validate-v1.ts';

const LIB = path.join(import.meta.dirname, '..', 'library', 'objects-v1');
const defs = readdirSync(LIB).map(f => JSON.parse(readFileSync(path.join(LIB, f), 'utf8')) as ObjectDefV1);
const profile = { id: 'test/flat-balanced', projection: 'flat', density: 'balanced', typeScale: 1, motion: 'draw' } as const;

/** A whole document from a semantic layer, staged by the draft compiler. */
function drafted(semantic: Semantic, duration: number) {
  const snapshot: PlanSnapshot = { title: 't', brief: 't', duration, beats: semantic.beats.map(b => [b.at, b.says]), words: [] };
  const { staging, notes } = draftStaging(semantic, profile, defs, duration);
  const doc: SceneDocV1 = { version: 1, id: 't', title: 't', duration, plan: { source: 'corpus', ref: 't', hash: planHash(snapshot), snapshot }, semantic, staging };
  return { doc, notes, problems: validateSceneV1(doc, defs) };
}
const items = (...ids: string[]) => ids.map((id, i) => ({ id, value: i + 1 }));
const realizing = (doc: SceneDocV1, ref: string) => doc.staging.timeline.filter(c => (c.realizes as string[] | undefined)?.includes(ref));

test('the fixture validates and its occupancy ends in pass order', () => {
  assert.deepEqual(validateSceneV1(fixture, defs), []);
  assert.deepEqual(replayOccupancy(fixture).final.list, ['v2', 'v5', 'v3', 'v7', 'v1', 'v6', 'v4', 'v8']);
});

test('Bubble Sort drafts to a valid document that realizes every change', () => {
  const { doc, problems } = drafted(fixture.semantic, 7);
  assert.deepEqual(problems, []);
  for (const b of fixture.semantic.beats) b.changes.forEach((_, i) => assert.ok(realizing(doc, `${b.id}.${i}`).length > 0, `${b.id}.${i}`));
});

test('stack versus queue drafts valid: containment, compares claimed by its holder, remove then shift', () => {
  const semantic: Semantic = {
    entities: [
      { id: 'stack', is: 'sequence@1', params: { items: items('a', 'b', 'c') } },
      { id: 'queue', is: 'sequence@1', params: { items: items('x', 'y', 'z') } },
      { id: 'board', is: 'container@1' },
    ],
    relations: [
      { id: 'r1', kind: 'contains', from: 'board', to: 'stack' }, { id: 'r2', kind: 'contains', from: 'board', to: 'queue' },
      { id: 'r3', kind: 'compares', from: 'stack', to: 'queue' },
    ],
    beats: [
      { id: 'b0', at: 0, says: '', changes: [{ op: 'introduce', what: ['board', 'stack', 'queue'], order: 'by-structure' }] },
      { id: 'b1', at: 2, says: '', changes: [{ op: 'remove', what: ['queue.item[x]'] }, { op: 'shift', what: ['queue.slot[1]', 'queue.slot[2]'], by: -1 }] },
      { id: 'b2', at: 4, says: '', changes: [{ op: 'quiet', except: ['queue'] }] },
    ],
  };
  const { doc, notes, problems } = drafted(semantic, 6);
  assert.deepEqual(problems, []);
  assert.deepEqual(notes, []);
  assert.ok(doc.staging.nodes.some(function holds(n): boolean { return (n.kind !== 'link' && (n.shows ?? []).includes('r3')) || (n.children ?? []).some(holds); }));
});

test('malformed JSON returns problems and never throws', () => {
  assert.deepEqual(validateSceneV1(null, defs), ['The document is not a JSON object.']);
  const broken = structuredClone(fixture) as unknown as { staging: { timeline: Record<string, unknown>[] } };
  const swap = broken.staging.timeline.find(c => c.verb === 'swap')!;
  delete swap.with;
  broken.staging.timeline.push({ at: 1, verb: 'teleport', target: 'bars', realizes: ['b0.0'] });
  broken.staging.timeline.push({ at: 1, verb: 'highlight', target: 'bars', realizes: [] });
  const problems = validateSceneV1(broken, defs);
  assert.ok(problems.some(x => x.includes('with must be a string')), problems.join('\n'));
  assert.ok(problems.some(x => x.includes('unknown verb "teleport"')));
  assert.ok(problems.some(x => x.includes('realizes must be a non-empty array')));
});

test('invalid indexed targets are problems on every verb', () => {
  const doc = structuredClone(fixture) as SceneDocV1;
  const push = (c: StagedCommand) => doc.staging.timeline.push(c);
  push({ at: 1, verb: 'highlight', target: 'bars.slot[999]', realizes: ['b1.0'] });
  push({ at: 1, verb: 'focus', target: 'bars.item[zz]', realizes: ['b1.0'] });
  push({ at: 1, verb: 'appear', target: 'title.slot[0]', realizes: ['b1.0'] });
  push({ at: 1, verb: 'move', target: 'bars', to: 'panel.nowhere', realizes: ['b1.0'] });
  const problems = validateSceneV1(doc, defs);
  assert.ok(problems.some(x => x.includes('"999" is not one')), problems.join('\n'));
  assert.ok(problems.some(x => x.includes('no item "zz"')));
  assert.ok(problems.some(x => x.includes('it has no parts')));
  assert.ok(problems.some(x => x.includes('no anchor "nowhere"')));
});

test('a transform result starts hidden and comes on after its source goes', () => {
  const semantic: Semantic = {
    entities: [{ id: 'raw', is: 'container@1' }, { id: 'cooked', is: 'container@1' }],
    relations: [{ id: 'r1', kind: 'becomes', from: 'raw', to: 'cooked' }],
    beats: [{ id: 'b0', at: 1, says: '', changes: [{ op: 'transform', from: 'raw', to: 'cooked' }] }],
  };
  const { doc, problems } = drafted(semantic, 3);
  assert.deepEqual(problems, []);
  const cooked = doc.staging.nodes.flatMap(function all(n): typeof doc.staging.nodes { return [n, ...(n.children ?? []).flatMap(all)]; }).find(n => n.id === 'cooked')!;
  assert.equal(cooked.shown, false);
  const [vanish, appear] = realizing(doc, 'b0.0');
  assert.equal(vanish.verb, 'vanish'); assert.equal(appear.verb, 'appear'); assert.ok(appear.at >= vanish.at);
});

test('a link comes on once, when its later end does', () => {
  const semantic: Semantic = {
    entities: [{ id: 'a', is: 'container@1' }, { id: 'b', is: 'container@1' }],
    relations: [{ id: 'r1', kind: 'connects', from: 'a', to: 'b' }],
    beats: [
      { id: 'b0', at: 0, says: '', changes: [{ op: 'introduce', what: ['a'] }] },
      { id: 'b1', at: 2, says: '', changes: [{ op: 'introduce', what: ['b'] }] },
    ],
  };
  const { doc, problems } = drafted(semantic, 4);
  assert.deepEqual(problems, []);
  const linkOn = doc.staging.timeline.filter(c => c.target === 'link-r1');
  assert.equal(linkOn.length, 1);
  assert.ok(linkOn[0].at >= 2, `link appears at ${linkOn[0].at}`);
});

test('a crowded beat stays inside its window and says so', () => {
  const many: Change[] = Array.from({ length: 6 }, (_, i) => ({ op: 'state', what: `s.slot[${i % 3}]`, to: i % 2 ? 'compared' : 'idle' }));
  const semantic: Semantic = {
    entities: [{ id: 's', is: 'sequence@1', params: { items: items('a', 'b', 'c') } }],
    relations: [],
    beats: [{ id: 'b0', at: 0, says: '', changes: many }, { id: 'b1', at: 0.3, says: '', changes: [{ op: 'state', what: 's.slot[0]', to: 'compared' }] }],
  };
  const { doc, notes, problems } = drafted(semantic, 2);
  assert.deepEqual(problems, []);
  for (const c of doc.staging.timeline) if ((c.realizes as string[]).some(r => r.startsWith('b0.'))) assert.ok(c.at < 0.3, `b0 command at ${c.at}`);
  assert.ok(notes.some(n => n.includes('crowded')));
});

test('occupancy: shifts, bounds, sequences, ties, unknown items', () => {
  const doc = (list: { id: string; value: number }[], changes: Change[], capacity?: number) => ({
    ...fixture, semantic: { entities: [{ id: 'list', is: 'barlist@1', params: { items: list, ...(capacity && { capacity }) } }, { id: 'other', is: 'barlist@1', params: { items: [{ id: 'q', value: 9 }] } }], relations: [], beats: [{ id: 'b', at: 0, says: '', changes }] },
  }) as SceneDocV1;
  const abc = [{ id: 'a', value: 1 }, { id: 'b', value: 2 }, { id: 'c', value: 3 }];
  const run = (d: SceneDocV1) => replayOccupancy(d);
  assert.match(run(doc(abc, [{ op: 'shift', what: ['list.slot[0]', 'list.slot[1]'], by: 1 }])).problems[0], /held by c/);
  assert.deepEqual(run(doc(abc, [{ op: 'shift', what: ['list.slot[1]', 'list.slot[2]'], by: 1 }], 4)).final.list, ['a', null, 'b', 'c']);
  assert.match(run(doc(abc, [{ op: 'shift', what: ['list.slot[2]'], by: 1 }])).problems[0], /leaves/);
  assert.match(run(doc(abc, [{ op: 'shift', what: ['list.slot[0]', 'list.slot[2]'], by: 1 }], 5)).problems[0], /contiguous/);
  assert.match(run(doc(abc, [{ op: 'swap', a: 'list.slot[0]', b: 'list.slot[7]' }])).problems[0], /outside/);
  assert.match(run(doc(abc, [{ op: 'swap', a: 'list.slot[0]', b: 'other.slot[0]' }])).problems[0], /across sequences/);
  assert.deepEqual(run(doc(abc, [{ op: 'compare', a: 'list.slot[0]', b: 'other.slot[0]', result: 'less' }])).problems, []);
  assert.deepEqual(run(doc([{ id: 'p', value: 2 }, { id: 'q', value: 2 }, { id: 'r', value: 1 }], [{ op: 'swap', a: 'list.slot[0]', b: 'list.slot[2]' }, { op: 'state', what: 'list.item[q]', to: 'sorted' }])).problems, []);
  assert.match(run(doc(abc, [{ op: 'state', what: 'list.item[zz]', to: 'sorted' }])).problems[0], /no item "zz"/);
  assert.deepEqual(run(doc(abc, [{ op: 'remove', what: ['list.item[a]'] }, { op: 'shift', what: ['list.slot[1]', 'list.slot[2]'], by: -1 }])).final.list, ['b', 'c', null]);
});

test('a command must actually show the change it claims to realize', () => {
  const doc = structuredClone(fixture) as SceneDocV1;
  const i = doc.staging.timeline.findIndex(c => c.verb === 'swap' && (c.realizes as string[]).includes('b1.1'));
  doc.staging.timeline[i] = { at: 1.4, verb: 'camera', target: 'camera', zoom: 1.4, realizes: ['b1.1'] };
  const problems = validateSceneV1(doc, defs);
  assert.ok(problems.some(x => x.includes('a camera cannot show a swap')), problems.join('\n'));
  assert.ok(problems.some(x => x.includes('b1.1 (swap) is realized by no command')));
  const wrongPair = structuredClone(fixture) as SceneDocV1;
  const swap = wrongPair.staging.timeline.find(c => c.verb === 'swap' && (c.realizes as string[]).includes('b1.1'))! as Extract<StagedCommand, { verb: 'swap' }>;
  swap.with = 'bars.slot[5]';
  assert.ok(validateSceneV1(wrongPair, defs).some(x => x.includes('not list.slot[0] ↔ list.slot[1]')));
});

test('the parser checks every union: ops, profile, node kinds, and never throws', () => {
  const bad = structuredClone(fixture) as unknown as { semantic: { beats: { changes: Record<string, unknown>[] }[] }; staging: { profile: unknown; nodes: Record<string, unknown>[] } };
  bad.semantic.beats[0].changes.push({ op: 'teleport', what: 'list' });
  bad.semantic.beats[0].changes.push({ op: 'remove' });
  bad.semantic.beats[0].changes.push({ op: 'move', what: 'list', into: 'panel', to: 'panel' });
  bad.staging.profile = {};
  bad.staging.nodes.push({ kind: 'sprite', id: 'x' });
  const problems = validateSceneV1(bad, defs);
  for (const want of ['unknown op "teleport"', '(remove): what must be', 'exactly one of into, onto, to', 'staging.profile.id must be', 'staging.profile.projection must be', '.kind must be one of'])
    assert.ok(problems.some(x => x.includes(want)), `${want}\n${problems.join('\n')}`);
});

test('compiling: the fixture gives two position tracks per swap, each item starting in its own slot', () => {
  const { scene, notes } = compileV1(fixture, defs);
  assert.deepEqual(notes, []);
  const tracks = scene.timeline.filter(([, verb]) => verb === 'param');
  assert.equal(tracks.length, 12);
  const bars = scene.nodes.flatMap(function all(n): typeof scene.nodes { return [n, ...(n.children ?? []).flatMap(all)]; }).find(n => n.id === 'bars')!;
  assert.equal((bars as { params?: Record<string, unknown> }).params?.['slotOf:v8'], 2);
});

test('compiling: a removed item is never moved by a later swap', () => {
  const semantic: Semantic = {
    entities: [{ id: 'list', is: 'sequence@1', params: { items: items('a', 'b', 'c') } }],
    relations: [],
    beats: [
      { id: 'b0', at: 0, says: '', changes: [{ op: 'remove', what: ['list.item[a]'] }] },
      { id: 'b1', at: 1, says: '', changes: [{ op: 'swap', a: 'list.slot[0]', b: 'list.slot[1]' }] },
    ],
  };
  const { doc, problems } = drafted(semantic, 2);
  assert.deepEqual(problems, []);
  const { scene } = compileV1(doc, defs);
  const moved = scene.timeline.filter(([, verb, , a]) => verb === 'param').map(([, , , a]) => (a as { param: string }).param);
  assert.ok(!moved.includes('slotOf:a'), moved.join(', '));
  assert.ok(moved.includes('slotOf:b'));
});

test('one version of each object per scene', () => {
  const v2 = { ...defs.find(d => d.id === 'container')!, version: 2 };
  const semantic: Semantic = {
    entities: [{ id: 'one', is: 'container@1' }, { id: 'two', is: 'container@2' }],
    relations: [],
    beats: [{ id: 'b0', at: 0, says: '', changes: [{ op: 'introduce', what: ['one', 'two'] }] }],
  };
  const both = [...defs, v2];
  const snapshot: PlanSnapshot = { title: 't', brief: 't', duration: 2, beats: [[0, '']], words: [] };
  const { staging } = draftStaging(semantic, profile, both, 2);
  const doc: SceneDocV1 = { version: 1, id: 't', title: 't', duration: 2, plan: { source: 'corpus', ref: 't', hash: planHash(snapshot), snapshot }, semantic, staging };
  assert.ok(validateSceneV1(doc, both).some(x => x.includes('container is used at versions 1 and 2')));
  const compiled = compileV1(doc, both);
  assert.equal(compiled.scene.nodes.length, 0);
  assert.ok(compiled.notes[0].includes('not compiled'));
});

// ── Archetypes and token skins ──────────────────────────────────────────────────────────────────────────────

import { archetypeZoo } from '../src/scene2d/fixtures/archetype-zoo.ts';
import { compileLook, prepare, skinFor } from '../src/scene2d/runtime.ts';
import { expand } from '../src/scene2d/expand.ts';
import { resolveDef } from '../src/scene2d/validate-v1.ts';
import { ARCHETYPES } from '../src/scene2d/schema-v1.ts';
import type { Look2D } from '../src/scene2d/types.ts';

const LOOKS = path.join(import.meta.dirname, '..', 'library', 'scene2d');
const raw = (dir: string) => Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.js')).map(f => [f.slice(0, -3), readFileSync(path.join(dir, f), 'utf8')]));
const lookNamed = (id: string): Look2D => ({ ...JSON.parse(readFileSync(path.join(LOOKS, 'looks', id, 'look.json'), 'utf8')), skins: raw(path.join(LOOKS, 'looks', id)) });
const tokens = raw(path.join(LOOKS, 'token-skins'));
const shared = { kit: tokens._kit, skins: Object.fromEntries(Object.entries(tokens).filter(([k]) => k !== '_kit')) };

test('every archetype is defined, resolves, and has a token skin; every zoo page validates', () => {
  const lib = new Map(defs.map(d => [`${d.id}@${d.version}`, d]));
  for (const a of ARCHETYPES) {
    const problems: string[] = [];
    assert.ok(resolveDef(`${a}@1`, lib as never, problems), `${a}: ${problems.join(' ')}`);
    assert.ok(shared.skins[a], `no token skin for ${a}`);
  }
  for (const page of archetypeZoo) assert.deepEqual(validateSceneV1(page, defs), [], page.id);
});

test('skins fall back: the look\'s own, then token skins, then the default', () => {
  const { compiled } = compileLook(lookNamed('riso'), shared);
  const { scene, defs: compiledDefs } = compileV1(archetypeZoo[1], defs);
  const gizmo = { id: 'gizmo', version: 1, role: 'nothing draws it', params: {}, states: ['idle'], parts: {}, anchors: ['center'], size: [100, 60] as [number, number] };
  const p = prepare(scene, compiled, [...compiledDefs, { ...compiledDefs.find(d => d.id === 'node')!, id: 'barlist', chain: ['barlist@1', 'sequence@1'] }, gizmo]);
  assert.equal(skinFor(p, 'barlist')?.tier, 'look');
  assert.equal(skinFor(p, 'node')?.tier, 'token');
  assert.equal(skinFor(p, 'gizmo')?.tier, 'default');
});

test('a pop grows a node to its own scale', () => {
  const { scene } = compileV1(archetypeZoo[0], defs);
  const panel = expand(scene, lookNamed('riso')).tracks.find(t => t.target === 'panel' && t.prop === 'scale')!;
  assert.equal(panel.segments[0].to, 0.7);
});

// ── Token skins, drawn ──────────────────────────────────────────────────────────────────────────────────────

import { recordingCanvas } from './recording-canvas.ts';
import { frameAt, placeAt } from '../src/scene2d/runtime.ts';
import { checkScene } from '../src/scene2d/checks.ts';
import type { SkinInput } from '../src/scene2d/types.ts';

const LOOK_IDS = ['riso', 'blueprint'];

test('the zoo draws every archetype by its own token skin, in every look, with zero frame warnings', () => {
  const rec = recordingCanvas();
  for (const id of LOOK_IDS) {
    // Token-only: the look's own skins for archetypes left out, so each object (and the connector) falls to its token skin.
    const { compiled, errors } = compileLook(lookNamed(id), shared, { tokenOnly: true });
    assert.deepEqual(errors, []);
    const drawn = new Set<string>();
    for (const page of archetypeZoo) {
      const { scene, defs: compiledDefs, notes } = compileV1(page, defs);
      assert.deepEqual(notes, [], page.id);
      const p = prepare(scene, compiled, compiledDefs);
      for (const x of placeAt(p, page.duration - 0.1).placed.filter(x => x.tier)) {
        const def = compiledDefs.find(d => d.id === (x.node && 'object' in x.node ? x.node.object : ''));
        assert.equal(x.tier, 'token', `${id} ${page.id} ${x.id} is drawn by its ${x.tier} skin`);
        assert.equal(x.skin?.object, def?.id, `${id} ${page.id} ${x.id}: drawn by the ${x.skin?.object} token skin, not its own`);
        drawn.add(x.skin!.object);
      }
      // Every quarter second: each skin draws (something is painted) and nothing warns, in the frame or the plan checks.
      for (let t = 0; t <= page.duration; t += 0.25) {
        rec.reset();
        assert.deepEqual(frameAt(p, rec.ctx, t), [], `${id} ${page.id} at ${t} s`);
        assert.ok(rec.ops.length > 0);
      }
      assert.deepEqual(checkScene(p, { beats: page.plan.snapshot.beats, type: page.plan.snapshot.words, duration: page.duration }), [], `${id} ${page.id}`);
    }
    assert.deepEqual([...drawn].sort(), [...ARCHETYPES].sort(), `${id}: archetypes the zoo never draws by token skin`);
  }
});

/** Parameters to draw each archetype with: enough that its indexed parts exist. */
const SAMPLE: Record<string, Record<string, unknown>> = {
  container: { title: 'Box' },
  sequence: { items: [{ id: 'a', value: 1 }, { id: 'b', value: 2 }, { id: 'c', value: 3 }] },
  node: { label: 'Node', value: 'root' },
  connector: { label: 'link', points: [[0, 0], [320, 0]] },
  device: { label: 'CPU', zones: ['fetch', 'decode', 'ALU'] },
  document: { title: 'doc', lines: ['one', 'two', 'three'], kind: 'screen' },
  chart: { kind: 'bar', items: [{ id: 'l1', value: 1, label: 'L1' }, { id: 'ram', value: 9, label: 'RAM' }], grow: 1 },
  character: { label: 'Ana' },
  label: { text: 'Label' },
  layer: { label: 'Layer' },
  token: { label: 'pkt', kind: 'packet' },
  world: { label: 'World', kind: 'city' },
};

test('every declared state, of every archetype and of every part, draws differently in every look', () => {
  const lib = new Map(defs.map(d => [`${d.id}@${d.version}`, d]));
  const rec = recordingCanvas();
  for (const id of LOOK_IDS) {
    const { compiled } = compileLook(lookNamed(id), shared, { tokenOnly: true });
    for (const a of ARCHETYPES) {
      const def = resolveDef(`${a}@1`, lib as never, [])!.def, skin = compiled.tokenSkins.get(a)!;
      const params = { ...Object.fromEntries(Object.entries(def.params).map(([k, d]) => [k, (d as { default?: unknown }).default])), ...SAMPLE[a] };
      const still = (s = def.states[0], parts: SkinInput['parts'] = {}) => {
        rec.reset();
        rec.ctx.save(); skin.draw(rec.ctx, { params, state: { from: s, to: s, mix: 1 }, progress: 1, highlight: 0, parts }); rec.ctx.restore();
        return rec.ops.join('\n');
      };
      const seen = new Map<string, string>();
      const distinct = (what: string, picture: string) => {
        assert.ok(picture.length > 0, `${id} ${what} draws nothing`);
        assert.ok(!seen.has(picture), `${id} ${what} looks the same as ${seen.get(picture)}`);
        seen.set(picture, what);
      };
      for (const s of def.states) distinct(`${a} ${s}`, still(s));
      // A part's states, on its first index: an item part by its first item's id, a slot part by 0.
      for (const [name, part] of Object.entries(def.parts)) {
        if (!part.states || part.states.length < 2) continue;
        const ix = part.indexed, first = ix?.kind === 'item' ? (params[ix.from] as { id: string }[])[0].id : ix ? 0 : undefined;
        const key = first === undefined ? name : `${name}[${first}]`;
        const partSeen = new Map<string, string>();
        for (const s of part.states) {
          const picture = still(def.states[0], { [key]: { opacity: 1, highlight: 0, progress: 1, state: { from: s, to: s, mix: 1 } } });
          assert.ok(!partSeen.has(picture), `${id} ${a}.${key} ${s} looks the same as ${partSeen.get(picture)}`);
          partSeen.set(picture, s);
        }
      }
    }
  }
});

test('a specialization of a v2 ancestor is drawn by a v2 skin, never by the v1 one', () => {
  const seq2 = { ...defs.find(d => d.id === 'sequence')!, version: 2 };
  const ribbon = { id: 'ribbon', version: 1, extends: 'sequence@2', role: 'a sequence drawn as a ribbon', params: {}, states: seq2.states, parts: {}, anchors: seq2.anchors } as unknown as ObjectDefV1;
  const lib = [...defs, seq2, ribbon];
  assert.deepEqual(resolveDef('ribbon@1', new Map(lib.map(d => [`${d.id}@${d.version}`, d])) as never, [])?.chain, ['ribbon@1', 'sequence@2']);
  const semantic: Semantic = {
    entities: [{ id: 'r', is: 'ribbon@1', params: { items: [{ id: 'x', value: 1 }, { id: 'y', value: 2 }] } }],
    relations: [],
    beats: [{ id: 'b0', at: 0, says: '', changes: [{ op: 'introduce', what: ['r'] }] }],
  };
  const snapshot: PlanSnapshot = { title: 't', brief: 't', duration: 2, beats: [[0, '']], words: [] };
  const { staging } = draftStaging(semantic, profile, lib, 2);
  const doc: SceneDocV1 = { version: 1, id: 't', title: 't', duration: 2, plan: { source: 'corpus', ref: 't', hash: planHash(snapshot), snapshot }, semantic, staging };
  assert.deepEqual(validateSceneV1(doc, lib), []);
  const { scene, defs: compiledDefs } = compileV1(doc, lib);
  assert.deepEqual(compiledDefs.find(d => d.id === 'ribbon')?.chain, ['ribbon@1', 'sequence@2']);
  // The token sequence skin keeps sequence@1: the ribbon falls past it to the default.
  const { compiled } = compileLook(lookNamed('riso'), shared);
  assert.equal(skinFor(prepare(scene, compiled, compiledDefs), 'ribbon')?.tier, 'default');
  // A look skin for sequence@2 draws it, as its ancestor's.
  const v2 = `{ version: 2, measure() { return { layout: [-50, -20, 100, 40], ink: [-50, -20, 100, 40], anchors: { center: [0, 0] }, parts: {} }; }, draw(c) { c.fillRect(-50, -20, 100, 40); } }`;
  const withV2 = compileLook({ ...lookNamed('riso'), skins: { ...lookNamed('riso').skins, sequence: v2 } }, shared).compiled;
  const found = skinFor(prepare(scene, withV2, compiledDefs), 'ribbon');
  assert.equal(found?.tier, 'look-ancestor');
  assert.equal(found?.skin.version, 2);
});

// ── Layouts and the write, explode and follow verbs ─────────────────────────────────────────────────────────

import { layoutOffsets } from '../src/scene2d/layouts.ts';
import { layoutPages } from '../src/scene2d/fixtures/layouts.ts';
import { parseSceneV1 } from '../src/scene2d/parse-v1.ts';
import type { Scene2D } from '../src/scene2d/types.ts';

test('layouts put children where they say', () => {
  const sizes = (n: number, w = 100, h = 50) => Array.from({ length: n }, () => [w, h] as [number, number]);
  // Grid: three columns, a short last row starting at the left column, cells the largest child's size.
  assert.deepEqual(layoutOffsets({ type: 'grid', columns: 3, gap: 20 }, sizes(4)), [[-120, -35], [0, -35], [120, -35], [-120, 35]]);
  // Radial: the first at the top, evenly round.
  const ring = layoutOffsets({ type: 'radial', radius: 100 }, sizes(4)).map(([x, y]) => [Math.round(x) + 0, Math.round(y) + 0]); // -0 from rounding a tiny negative
  assert.deepEqual(ring, [[0, -100], [100, 0], [0, 100], [-100, 0]]);
  // Stack and exploded: centred runs.
  assert.deepEqual(layoutOffsets({ type: 'stack', offset: [10, 20] }, sizes(3)), [[-10, -20], [0, 0], [10, 20]]);
  assert.deepEqual(layoutOffsets({ type: 'exploded', axis: [0, 2], spread: 30 }, sizes(3), { spread: 100 }), [[0, -100], [0, 0], [0, 100]]);
  // Path: half a step in from each end, evenly by length round a corner.
  assert.deepEqual(layoutOffsets({ type: 'path', through: ['a.c', 'b.c', 'c.c'] }, sizes(4), { points: [[0, 0], [400, 0], [400, 400]] }), [[100, 0], [300, 0], [400, 100], [400, 300]]);
});

test('the layout pages validate, compile whole and draw with zero warnings in every look', () => {
  const rec = recordingCanvas();
  for (const page of layoutPages) {
    assert.deepEqual(validateSceneV1(page, defs), [], page.id);
    const { scene, defs: compiledDefs, notes } = compileV1(page, defs);
    assert.deepEqual(notes, [], page.id);
    for (const id of LOOK_IDS) {
      const p = prepare(scene, compileLook(lookNamed(id), shared).compiled, compiledDefs);
      for (let t = 0; t <= page.duration; t += 0.25) { rec.reset(); assert.deepEqual(frameAt(p, rec.ctx, t), [], `${id} ${page.id} at ${t} s`); }
      assert.deepEqual(checkScene(p, { beats: page.plan.snapshot.beats, type: page.plan.snapshot.words, duration: page.duration }), [], `${id} ${page.id}`);
    }
  }
});

test('the path runs between its anchors and explode pulls the stack apart over time', () => {
  const { scene, defs: compiledDefs } = compileV1(layoutPages[1], defs);
  const p = prepare(scene, compileLook(lookNamed('riso'), shared).compiled, compiledDefs);
  const at = (t: number, id: string) => { const b = placeAt(p, t).placed.find(x => x.id === id)!.layout!; return [Math.round(b[0] + b[2] / 2), Math.round(b[1] + b[3] / 2)]; };
  const right = placeAt(p, 0).placed.find(x => x.id === 'client')!.anchors!.right, left = placeAt(p, 0).placed.find(x => x.id === 'server')!.anchors!.left;
  const step = (left[0] - right[0]) / 4;
  assert.deepEqual(at(6, 'pkt1'), [Math.round(right[0] + step / 2), Math.round(right[1])]);
  assert.deepEqual(at(6, 'pkt4'), [Math.round(left[0] - step / 2), Math.round(left[1])]);
  // Before the explode the layers lie 30 apart (scaled 0.85); after it, 120.
  assert.equal(at(2.9, 'metal')[1] - at(2.9, 'kernel')[1], Math.round(30 * 0.85));
  assert.equal(at(6, 'metal')[1] - at(6, 'kernel')[1], Math.round(120 * 0.85));
  assert.ok(at(3.6, 'metal')[1] - at(3.6, 'kernel')[1] > 30 && at(3.6, 'metal')[1] - at(3.6, 'kernel')[1] < 102);
});

test('write types text on from where the line starts; follow keeps the camera on its target, then lets go', () => {
  const scene: Scene2D = {
    id: 't', title: 't', duration: 6,
    nodes: [{ kind: 'text', id: 'words', at: [800, 200], text: 'abcdefghij', role: 'title', shown: false }, { kind: 'object', id: 'dot', object: 'token', at: [200, 600] }],
    timeline: [[0, 'write', 'words', { dur: 1 }], [0, 'move', 'dot', { to: [1400, 600], dur: 4, ease: 'linear' }], [1, 'follow', 'dot', { until: 3, dur: 0.5 }]],
  };
  const { defs: compiledDefs } = compileV1(layoutPages[1], defs);
  const p = prepare(scene, compileLook(lookNamed('riso'), shared).compiled, compiledDefs);
  const rec = recordingCanvas();
  frameAt(p, rec.ctx, 0.5);
  const typed = rec.ops.find(o => o.startsWith('fillText') && o.includes('"abcde"'));
  assert.ok(typed, 'half the words written at half the time');
  assert.equal(placeAt(p, 2).placed.find(x => x.id === 'words')!.written, undefined);
  const centre = (t: number) => { const { camera } = placeAt(p, t); return [Math.round(camera[4]), Math.round(camera[5])]; };
  // Following: the dot (x = 200 + 300 t, y = 600) is at the frame's centre, so the camera shifts the scene by
  // (800 − x, 450 − y); before the follow and after it lets go, the camera is its own.
  assert.deepEqual(centre(2.5), [800 - 950, 450 - 600]);
  assert.deepEqual(centre(0.5), [0, 0]);
  assert.deepEqual(centre(4), [0, 0]);
});

test('explode needs an exploded layout, a path never runs through what it lays out, and layout fields are checked', () => {
  const doc = structuredClone(layoutPages[1]);
  (doc.staging.timeline.find(c => c.verb === 'explode')! as { target: string }).target = 'stream';
  assert.ok(validateSceneV1(doc, defs).some(x => x.includes('explode pulls apart an exploded layout; stream has a path layout')));
  const own = structuredClone(layoutPages[1]);
  const stream = own.staging.nodes.find(n => n.id === 'stream')! as { layout: { type: 'path'; through: string[] } };
  stream.layout.through = ['client.right', 'pkt2.center'];
  assert.ok(validateSceneV1(own, defs).some(x => x.includes('its path runs through pkt2.center, which it lays out itself')));
  const bad = structuredClone(layoutPages[0]) as unknown as { staging: { nodes: { id: string; layout?: unknown }[] } };
  bad.staging.nodes.find(n => n.id === 'grid')!.layout = { type: 'grid', columns: 0, gap: 'wide' };
  const problems = parseSceneV1(bad).problems;
  assert.ok(problems.some(x => x.includes('a grid layout needs columns')) && problems.some(x => x.includes('a grid layout needs gap')), problems.join('\n'));
});
