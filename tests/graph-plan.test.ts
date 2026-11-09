// A plan written as the draft of a motion graph (docs/motion-graph-plan.md, MG-20 and MG-21): the narration with tags
// read and written back, a model's plan made a storyboard, a scene edited by its script, its draft played as
// placeholders, the checks a take passes with no model, a revision read in the graph form, and what the agents are told.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGraphBoard, parseScript, scriptOf, scriptKept, graphPlanningSystem, graphBoardPrompt, graphSceneForPrompt } from '../src/storyboard/graph-plan.ts';
import { applySceneEdit } from '../src/storyboard/edit.ts';
import { readRegeneration, regeneratePrompt } from '../src/storyboard/regenerate.ts';
import { draftSequence, estimatedTime } from '../src/mg/draft.ts';
import { draftKept, lint } from '../src/mg/lint.ts';
import { evaluate } from '../src/mg/evaluate.ts';
import { KIT_DEFS } from '../src/mg/kit.ts';
import { solveTiming } from '../src/mg/time.ts';
import { validate } from '../src/mg/validate.ts';
import { sequencePrompt, videoChannels, ON_SCREEN_RULES } from '../src/mg/sequence-prompt.ts';
import { componentPrompt, FIDELITY_RULES } from '../src/mg/component-prompt.ts';
import { contentHash } from '../src/storyboard/content-hash.ts';
import { checkStoryboard, isPause, type DraftNode, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { Sequence } from '../src/mg/types.ts';

const nodes: DraftNode[] = [
  { id: 'lb', type: 'balancer', about: 'the balancer' },
  { id: 's1', type: 'server', about: 'server 1' }, { id: 's2', type: 'server', about: 'server 2' },
  { id: 'r1', type: 'request', about: 'request 1' },
  { id: 'f1', type: 'flow', about: 'request 1 on its way', params: { from: 'lb', to: 's1' } },
  { id: 'rule', type: 'text', about: 'the rule', params: { text: 'Round robin' } },
];
const SCRIPT = '[in lb s1 s2] The balancer hands each [in r1] new request to the next server in line. [pause 2: in f1; f1.run] Every server gets the [s1.load] [s2.load=2] same share. [in rule]';

test('the narration with tags is read into parts and clips, and written back word for word', () => {
  const p = parseScript(SCRIPT, nodes);
  assert.deepEqual(p.errors, []);
  assert.deepEqual(p.narration.map(n => isPause(n) ? `[${n.seconds}]` : n.say), ['The balancer hands each new request to the next server in line.', '[2]', 'Every server gets the same share.']);
  const [first, pause, last] = p.narration;
  assert.deepEqual(p.clips.filter(c => c.part === first.id).map(c => `${c.verb} ${c.target} @${c.word}`), ['enter lb @0', 'enter s1 @0', 'enter s2 @0', 'enter r1 @4']);
  assert.deepEqual(p.clips.filter(c => c.part === pause.id).map(c => `${c.verb} ${c.target}${c.channel ? `.${c.channel}` : ''}`), ['enter f1', 'drive f1.run']);
  assert.deepEqual(p.clips.filter(c => c.part === last.id).map(c => [c.target, c.channel ?? '', c.to ?? 1, c.word, !!c.end]), [['s1', 'load', 1, 4, false], ['s2', 'load', 2, 4, false], ['rule', '', 1, 5, true]]);
  const back = scriptOf({ narration: p.narration, draft: { nodes, clips: p.clips } });
  assert.equal(back, SCRIPT);
  const again = parseScript(back, nodes, p.narration);
  assert.deepEqual(again.narration, p.narration, 'the same words keep their ids');
});

test('a reworded sentence keeps its id, and a tag that names no node or channel is refused', () => {
  const p = parseScript(SCRIPT, nodes);
  const reworded = parseScript(SCRIPT.replace('hands each', 'passes every'), nodes, p.narration);
  assert.equal(reworded.narration[0].id, p.narration[0].id);
  assert.equal(reworded.narration[2].id, p.narration[2].id);
  const bad = parseScript('[in ghost] Hello there. [f1.lit] [rule.glow] [what is this] Done. [in lb]', nodes);
  assert.equal(bad.errors.length, 4);
  assert.match(bad.errors.join('\n'), /"ghost", which is not a node/);
  assert.match(bad.errors.join('\n'), /a flow has only the channel run/);
  assert.match(bad.errors.join('\n'), /a text has no channel but its entrance/);
  assert.match(bad.errors.join('\n'), /is not a tag/);
  assert.match(parseScript('[pause 2]', nodes).errors[0], /no spoken sentence/);
  assert.match(parseScript('Hello. [pause 1] [in lb] [pause 1] Bye.', nodes).errors[0], /no word follows/);
});

const plan = (medium?: '2d' | 'mixed' | '3d') => normalizeGraphBoard({
  title: 'ZZ Round robin',
  chapters: [{ id: 'spread', name: 'Spread', title: 'Spreading the load' }],
  types: { balancer: 'the load balancer', server: 'one server', request: 'one call from a client' },
  scenes: [
    { id: 'turns', title: 'Taking turns', chapter: 'spread', nodes, narration: SCRIPT },
    { id: 'turns', title: 'A world of servers', chapter: 'nowhere', dim: '3d', nodes: [{ id: 's1', type: 'server', about: 'server 1, seen in the hall' }], narration: 'A real hall holds [s1.lit] thousands of them.' },
  ],
}, 'zz-round-robin', { medium });

test('a model\'s plan becomes a storyboard: types as entities, chapters as categories, scenes timed by their words', () => {
  const { doc, errors } = plan('mixed');
  assert.deepEqual(errors, []);
  assert.ok(doc);
  assert.equal(doc.plan, 'graph');
  assert.deepEqual(doc.entities!.map(e => e.id), ['balancer', 'server', 'request']);
  assert.deepEqual(Object.keys(doc.categories), ['spread']);
  assert.deepEqual(doc.scenes.map(s => [s.id, s.chapter, s.draft?.dim ?? '2d']), [['turns', 'spread', '2d'], ['turns-2', 'spread', '3d']]);
  assert.equal(doc.scenes[1].start, doc.scenes[0].end);
  assert.deepEqual(doc.scenes[0].onScreen, ['Round robin']);
  assert.deepEqual(checkStoryboard(doc).errors, []);
  // the medium decides the worlds: all flat, or all 3D, whatever the planner marked
  assert.equal(plan('2d').doc!.scenes[1].draft!.dim, undefined);
  assert.equal(plan('3d').doc!.scenes[0].draft!.dim, '3d');
  // a node of a type the video never named, and a flow that points nowhere
  const wrong = normalizeGraphBoard({ title: 'x', chapters: [], types: { a: 'A' }, scenes: [{ title: 'S', nodes: [{ id: 'b', type: 'ghost', about: 'x' }, { id: 'f', type: 'flow', about: 'y', params: { from: 'b' } }], narration: 'Hi there.' }] }, 'zz-x');
  assert.match(wrong.errors.join('\n'), /"ghost", which is not in "types"/);
  assert.match(wrong.errors.join('\n'), /flow "f" needs params.to/);
  assert.match(normalizeGraphBoard({ title: 'x', scenes: [{ title: 'S', nodes, narration: 'Hi.' }] }, 'zz-x').errors[0], /"types" is missing/);
});

test('a scene is edited by its script and its nodes: the draft follows, and the length follows the words before the voice', () => {
  const doc = plan('2d').doc!;
  const longer = applySceneEdit(doc, 'turns', { script: `${SCRIPT} And then the next round starts all over again from the first server.` });
  assert.deepEqual(longer.errors, []);
  const s = longer.doc!.scenes[0];
  assert.ok(s.end - s.start > doc.scenes[0].end - doc.scenes[0].start, 'more words, a longer scene');
  assert.equal(longer.doc!.scenes[1].start, s.end, 'the scenes after it move');
  assert.equal(s.narration[0].id, doc.scenes[0].narration[0].id);
  const fewer = applySceneEdit(doc, 'turns', { nodes: nodes.filter(n => n.id !== 'rule') });
  assert.match(fewer.errors.join(' '), /\[in rule\] names "rule"/);
  const kept = applySceneEdit(doc, 'turns', { nodes: nodes.map(n => n.id === 'r1' ? { ...n, about: 'request 1, numbered' } : n) });
  assert.deepEqual(kept.errors, []);
  assert.equal(kept.doc!.scenes[0].draft!.nodes.find(n => n.id === 'r1')!.about, 'request 1, numbered');
  assert.notEqual(contentHash(kept.doc!.scenes[0]), contentHash(doc.scenes[0]), 'a draft edit changes what the scene is drawn from');
});

test('a draft plays at once: placeholders laid out by rule, clips on their words, a valid sequence the engine draws', () => {
  const doc = plan('2d').doc!, scene = doc.scenes[0];
  const seq = draftSequence(scene, { entities: doc.entities });
  assert.deepEqual(validate(seq, KIT_DEFS).filter(p => p.level === 'error'), []);
  assert.deepEqual(Object.keys(seq.components!).sort(), ['balancer', 'request', 'server']);
  assert.deepEqual(Object.keys(seq.components!.server.channels).sort(), ['in', 'load']);
  const timing = solveTiming(seq);
  const r1 = seq.clips.find(c => c.target === 'r1')!, at = timing.solved.get(r1.id)![0];
  assert.ok(Math.abs(at - estimatedTime(scene, { part: scene.narration[0].id, word: 4 })) < 0.01);
  // before its entrance a node is not drawn; a node with no entrance is there from the first frame
  const start = evaluate(seq, 0, { timing, defs: KIT_DEFS });
  assert.equal(start.layers.find(l => l.id === 'r1')!.ch.in, 0);
  const end = evaluate(seq, seq.length - 0.01, { timing, defs: KIT_DEFS });
  assert.equal(end.layers.find(l => l.id === 'r1')!.ch.in, 1);
  // the things are inside the frame, the words along the bottom
  for (const l of end.layers.filter(l => l.type !== 'flow' && l.type !== 'camera')) {
    assert.ok(l.at.x + l.box[0] >= 0 && l.at.x + l.box[0] + l.box[2] <= 1600 && l.at.y + l.box[1] >= 0 && l.at.y + l.box[1] + l.box[3] <= 900, `${l.id} in the frame`);
  }
  assert.ok(end.layers.find(l => l.id === 'rule')!.at.y > 700);
  // the voice's times win where it is aligned
  const voiced = draftSequence(scene, { timeOf: c => c.target === 'r1' ? 3.21 : null });
  assert.equal((voiced.clips.find(c => c.target === 'r1')!.start as { at: number }).at, 3.21);
});

const box = (id: string, x: number, y: number, w = 300, h = 160, type = 'card', params: Record<string, string | number> = {}) =>
  ({ id, type, about: id, at: { x, y }, box: [-w / 2, -h / 2, w, h] as [number, number, number, number], params });
const card = { about: 'a card', size: [300, 160] as [number, number], channels: { in: { kind: 'progress' as const, default: 1, about: 'in' } } };
const take = (instances: Sequence['instances'], clips: Sequence['clips'] = []): Sequence => ({ scene: 's', length: 12, instances: [{ id: 'camera', type: 'camera', about: 'c', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } }, ...instances], clips, components: { card } });

test('the checks with no model see a node off the frame, words over words, words wider than their box, and the voice over a still frame', () => {
  const seq = take([box('a', 1550, 450), box('t1', 800, 820, 400, 60, 'text', { text: 'A long title that will not fit at all', size: 56 }), box('t2', 820, 830, 400, 60, 'text', { text: 'Another', size: 56 })],
    [{ id: 'c1', target: 'a', verb: 'enter', start: { at: 1 }, length: .5, by: 'model' }, { id: 'c2', target: 't2', verb: 'enter', start: { at: 8 }, length: .5, by: 'model' }]);
  const timing = solveTiming(seq), found = lint(seq, { timing, defs: KIT_DEFS, duration: 12, speech: [0.5, 11.5] });
  const said = found.map(p => `${p.where}: ${p.message}`).join('\n');
  assert.match(said, /node a: runs off the frame/);
  assert.match(said, /node t1: its words .* wider than its box/);
  assert.match(said, /nodes t1, t2: their words overlap/);
  assert.match(said, /nothing changes from 1.5 s to 8 s while the voice speaks/);
  assert.ok(found.every(p => p.level === 'warning'));
  // a scene that carries on from the one before opens where it ended
  const carried = lint(take([box('a', 400, 450)]), { timing: solveTiming(take([box('a', 400, 450)])), defs: KIT_DEFS, duration: 12, before: { view: [900, 450, 1], nodes: [{ id: 'a', type: 'card', x: 800, y: 450 }] } });
  assert.match(carried.map(p => p.message).join('\n'), /the scene before ends with the camera at \[900, 450, 1\]/);
  assert.match(carried.map(p => p.message).join('\n'), /ends with it at \(800, 450\)/);
  // a clean one passes
  const clean = take([box('a', 800, 400)], [{ id: 'c1', target: 'a', verb: 'enter', start: { at: 1 }, length: .5, by: 'model' }]);
  assert.deepEqual(lint(clean, { timing: solveTiming(clean), defs: KIT_DEFS, duration: 4, speech: [0.5, 3.5] }), []);
});

test('a graph plan is revised in its own form: scenes kept by id, a changed one read from its script', () => {
  const doc: StoryboardDoc = { ...plan('2d').doc!, review: { revision: 0, findings: [] } };
  const request = { prompt: 'Round robin', minutes: 1, approach: { name: 'Paper 2D', medium: '2d' as const } };
  const prompt = regeneratePrompt(request, doc, [], 'Make the second scene about a data centre.');
  assert.match(prompt, /in your own form; scene ids are kept/);
  assert.match(prompt, /"narration":"\[in lb s1 s2\] The balancer/);
  const changed = { ...graphSceneForPrompt(doc.scenes[1]), narration: 'A data centre holds [s1.lit] thousands of servers in rows.' };
  const read = readRegeneration({ applied: [], scenes: [{ id: 'turns' }, changed] }, doc, 0, undefined, '2d');
  assert.deepEqual(read.errors, []);
  assert.equal(read.plan!.scenes[0].draft!.clips.length, doc.scenes[0].draft!.clips.length, 'a kept scene is the same');
  assert.match(read.plan!.scenes[1].narration.map(n => 'say' in n ? n.say : '').join(' '), /data centre/);
  assert.ok(read.changes.some(c => c.scene === 'turns-2'));
});

test('the planner is told the tags, the procedure and the approach; the agents the draft, the rules and the family', () => {
  const system = graphPlanningSystem({ cards: [], skill: 'Plan well.' }, { name: 'Paper 2D', body: 'Flat on paper.' });
  assert.match(system, /\[pause 2\] is a silence/);
  assert.match(system, /THE PLANNING PROCEDURE\nPlan well\./);
  assert.match(system, /THE APPROACH: Paper 2D[\s\S]*Flat on paper\./);
  assert.match(graphBoardPrompt({ prompt: 'x', minutes: 2, brief: { topic: 'Round robin', minutes: 2, notes: ['Use three servers.'] } }), /THE CREATOR'S NOTES[\s\S]*- Use three servers\./);
  // reference pictures are numbered after the slides' and their sizes go into "types"
  const refs = graphBoardPrompt({ prompt: 'x', minutes: 2, slidePictures: { count: 2, key: 'pictures 1–2: slide 1' }, refPictures: { first: 3, notes: ['the living room, 4 m wide', ''] } });
  assert.match(refs, /THE REFERENCE PICTURES: picture 3 \(the living room, 4 m wide\); picture 4 are the creator's references/);
  assert.match(refs, /Sizes in "types" are the one exception/);
  assert.doesNotMatch(graphBoardPrompt({ prompt: 'x', minutes: 2 }), /REFERENCE PICTURES/);

  const doc = plan('2d').doc!, scene = doc.scenes[0];
  const words = scene.narration.map(n => isPause(n) ? { id: n.id, start: 0, end: 1, pause: 'Hold', words: [] } : { id: n.id, start: 0, end: 1, say: n.say, words: n.say.split(' ').map((text, i) => ({ i, text, t: null })) });
  const brief = sequencePrompt({ doc, scene, parts: words, look: { name: 'Paper', style: '' }, components: {}, approach: { name: 'Paper 2D', body: 'Flat on paper.' } });
  assert.match(brief, /# The draft: the plan's backbone/);
  assert.match(brief, /- enter r1 · part \w+ word 4 "new"/);
  assert.match(brief, /- server: one server/);
  assert.match(brief, /# The approach: Paper 2D/);
  assert.ok(brief.includes(ON_SCREEN_RULES));
  assert.doesNotMatch(brief, /Must keep:/);

  const code = componentPrompt({ type: 'server', def: { type: 'server', about: 'one server', size: [300, 160], channels: {} }, uses: [], look: { name: 'Paper', style: '' },
    siblings: [{ type: 'balancer', about: 'the balancer', code: 'function draw(c) {}' }], refs: ['rack photo'] });
  assert.match(code, /drawn as one family/);
  assert.match(code, /The code of balancer/);
  assert.match(code, /# Reference pictures\nThe pictures attached show the real thing \(rack photo\)/);
  assert.ok(code.includes(FIDELITY_RULES));
});

test('a take completed from a draft keeps its nodes and its changes, or is told what it dropped', () => {
  const scene = plan('2d').doc!.scenes[0], seq = draftSequence(scene);
  assert.deepEqual(draftKept(seq, scene.draft!), [], 'the draft played as itself keeps all of it');
  const dropped = { ...seq, instances: seq.instances.filter(n => n.id !== 'rule').map(n => n.id === 'r1' ? { ...n, type: 'token' } : n), clips: seq.clips.filter(c => !(c.target === 's2' && c.verb === 'drive')) };
  const said = draftKept(dropped, scene.draft!).map(p => p.message).join('\n');
  assert.match(said, /the draft has "rule"/);
  assert.match(said, /makes "r1" a request; the take makes it a token/);
  assert.match(said, /drives its "load" on its word, and no clip of the take does/);
});

test('a kind of thing\'s contract takes every channel the whole video drives on it, from its first scene', () => {
  const doc = plan('2d').doc!;
  assert.deepEqual(videoChannels(doc, 'server').sort(), ['lit', 'load']);
  assert.deepEqual(videoChannels(doc, 'request'), []);
  const words = doc.scenes[0].narration.map(n => isPause(n) ? { id: n.id, start: 0, end: 1, pause: 'Hold', words: [] } : { id: n.id, start: 0, end: 1, say: n.say, words: n.say.split(' ').map((text, i) => ({ i, text, t: null })) });
  assert.match(sequencePrompt({ doc, scene: doc.scenes[0], parts: words, look: { name: 'Paper', style: '' }, components: {} }), /- server: one server · channels across the video: (load, lit|lit, load)/);
});

test('a script the creator wrote goes to the planner word for word, and a plan whose words are not its is refused', () => {
  const script = 'The balancer hands each new request to the next server in line. [pause 2] Every server gets the same share.';
  const prompt = graphBoardPrompt({ prompt: 'x', minutes: 2, brief: { topic: 'Round robin', minutes: 2, script } });
  assert.match(prompt, /THE SCRIPT \(the creator's narration, word for word\)\nThe balancer hands each new request/);
  assert.match(prompt, /LENGTH: the script's\. Its 18 words run about 0:10/);
  assert.doesNotMatch(prompt, /sent back to be cut/);

  // The same words with tags between them, split as the planner likes: kept.
  const kept = [{ narration: parseScript(SCRIPT, nodes).narration }];
  assert.deepEqual(scriptKept(script, kept), []);
  // Reworded: refused, with what went missing and what was added.
  const changed = [{ narration: parseScript('[in lb] The balancer sends every request to a server. Each one gets an equal share, and none sits idle.', nodes).narration }];
  const problems = scriptKept(script, changed);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /not the script: 13 of its 18 words are missing \("hands", "new request to the next server in line/);
  assert.match(problems[0], /13 words were added \("sends every request to a server"/);
  // A plan normalized with the script refuses the reworded one the same way.
  const raw = { title: 'Balancing', chapters: [{ id: 'c', name: 'C', title: 'C' }], types: { balancer: 'the balancer', server: 'a server' },
    scenes: [{ id: 's', title: 'S', chapter: 'c', nodes: [{ id: 'lb', type: 'balancer', about: 'it' }], narration: '[in lb] The balancer sends every request to a server. Each one gets an equal share, and none sits idle.' }] };
  assert.match(normalizeGraphBoard(raw, 'b', { medium: '2d', script }).errors.join(' '), /not the script/);
  assert.ok(normalizeGraphBoard(raw, 'b', { medium: '2d' }).doc);
});
