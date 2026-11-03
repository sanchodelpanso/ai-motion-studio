// Writing a new storyboard from a prompt, with a scripted model: what it is asked, how a reply with broken
// timing or references becomes a storyboard the page can play, and the job's repair turn and save. The job plans
// as a motion graph (MG-20: src/storyboard/graph-plan.ts); the prose planner's normalizer is kept for old boards.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatRequest } from '../src/agents/ollama.ts';
import { STORYBOARD_SYSTEM, WORDS_PER_SECOND, boardPrompt, extractJson, freeBoardId, normalizeBoard } from '../src/storyboard/generate.ts';
import { checkStoryboard } from '../src/storyboard/types.ts';
import { boardJobStatus, startBoardJob } from '../tools/storyboard-job.ts';
import { STORYBOARDS_DIR, readStoryboard } from '../tools/storyboard-store.ts';

const TITLE = 'ZZ Hash tables in one step';
const ID = 'zz-hash-tables-in-one-step';
after(() => Promise.all([path.join(STORYBOARDS_DIR, `${ID}.json`), path.join(STORYBOARDS_DIR, 'revisions', `${ID}.json`)].map(f => rm(f, { force: true }))));

/** What a model writes: mostly right, with the mistakes models make. */
const reply = {
  title: TITLE,
  kicker: 'Episode 2 · 3D motion design',
  lede: 'A coat check explains hashing.',
  legend: [{ color: '#9FB48E', label: 'Sage: found' }, { color: 'cyan', label: 'not a hex colour' }],
  categories: { hook: { label: 'Hook', color: '#C49A86' } },
  chapters: [{ id: 'the-problem', name: 'Problem', title: 'Finding things fast' }],
  production: { heroShots: [{ title: 'Cold open', text: 'Coats → tickets → hooks' }], continuity: ['Everything lands with weight.'] },
  scenes: [
    {
      id: 'cold-open', title: 'A thousand coats', short: 'Coats', seconds: 6, category: 'hook', chapter: 'the-problem', hero: true,
      camera: { shot: 'Wide, 35 mm', angle: 'Eye level', move: 'Slow push in', transition: 'Fade up' },
      // 30 words: too much to speak in the 6 s asked for.
      narration: [{ id: 'm12345', say: 'A coat check holds a thousand coats. You hand over yours and get a ticket. Later you hand back the ticket, and your coat comes back in seconds. How?' }],
      visuals: ['0.0s Rows of coats', '3.0s A ticket flips'],
      motion: ['Coats sway on their hooks.'],
      onScreen: ['HOW?'],
      composition: 'Coats fill the frame.',
      focus: [0.5, 0.4],
      beats: [[0, 'Rows of coats'], [3, 'A ticket flips'], [99, 'Past the end']],
      sfx: [{ t: 0.5, text: 'murmur' }],
      type: [[12, 'HOW?']],
    },
    {
      // A repeated id, a category and chapter that were never declared, and no camera.
      id: 'cold-open', title: 'The ticket is a number', category: 'mechanism', chapter: 'unknown',
      narration: [{ id: 'm12346', say: 'The ticket is just a number.' }, { id: 'p12345', pause: 'the hook lights up', weight: 3 }, { id: 'm12347', say: 'It says which hook.' }],
      visuals: [], motion: [], onScreen: [], composition: '', focus: [0.5, 0.5],
      beats: [[0, 'Ticket number glows'], [4, 'Hook 42 lights up']],
    },
  ],
};

test('the writer is asked for the arc, the timing and the style, and its reply is found inside fences and chatter', () => {
  const prompt = boardPrompt({ prompt: 'How hash tables work', minutes: 3, look: 'Matte clay.' });
  assert.match(prompt, /about 3 minutes \(180 seconds\) in total, so about 367 words of narration over 9 to 14 scenes/);
  assert.match(prompt, /STYLE: 2D motion graphics/);
  assert.match(prompt, /ART DIRECTION from the user, which every scene follows:\nMatte clay\./);
  assert.match(boardPrompt({ prompt: 'x', minutes: 1 }), /After Effects/);
  assert.match(STORYBOARD_SYSTEM, /"beats": \[\[0,/);
  assert.deepEqual(extractJson('Here it is:\n```json\n{"a": 1}\n```\nEnjoy.'), { a: 1 });
  assert.deepEqual(extractJson('{"a": {"b": 2}}'), { a: { b: 2 } });
  assert.throws(() => extractJson('No JSON here.'), /no JSON object/);
});

test('a reply becomes a storyboard: timing rebuilt end to end, every scene long enough to speak, references resolved', () => {
  const { doc, errors } = normalizeBoard(reply, 'zz-x', 'Matte clay.');
  assert.deepEqual(errors, []);
  assert.ok(doc);
  const [a, b] = doc.scenes;
  // 30 words at 2.4 words a second is 12.5 s, plus room: the 6 s asked for is stretched.
  assert.ok(a.end - a.start >= 30 / WORDS_PER_SECOND, `the cold open runs ${a.end - a.start} s`);
  assert.equal(b.start, a.end, 'no gap between scenes');
  assert.equal(doc.duration, b.end);
  assert.equal(b.id, 'cold-open-2', 'a repeated id is made unique');
  assert.deepEqual(doc.categories.mechanism, { label: 'mechanism', color: doc.categories.mechanism.color }, 'an undeclared category is added');
  assert.equal(b.chapter, 'the-problem', 'an unknown chapter falls back to the last one declared');
  assert.equal(b.camera.transition, 'Cut');
  assert.deepEqual(a.beats!.map(([t]) => t), [0, 3, a.end - a.start - 0.5], 'a beat past the end is pulled inside the scene');
  assert.deepEqual(a.sfx, [[0.5, 'murmur']], 'cues written as objects are read too');
  assert.deepEqual(b.visuals, ['0.0s Ticket number glows', '4.0s Hook 42 lights up'], 'missing visuals come from the beats');
  assert.deepEqual(doc.legend, [{ color: '#9FB48E', label: 'Sage: found' }], 'a colour that is not hex is dropped');
  assert.deepEqual(doc.look, { notes: 'Matte clay.', refs: [] });
  assert.deepEqual(checkStoryboard(doc).errors, []);

  assert.match(normalizeBoard({ title: 'x', scenes: [] }, 'zz-x').errors[0], /no scenes/);
  assert.match(normalizeBoard({ title: 'x', scenes: [{ title: 'Silent', narration: [] }] }, 'zz-x').errors.join(' '), /has no narration/);
});

test('a new storyboard gets an id of its own from its title', () => {
  assert.equal(freeBoardId('Hash Tables: One Step!', new Set()), 'hash-tables-one-step');
  assert.equal(freeBoardId('Arrays', new Set(['arrays', 'arrays-2'])), 'arrays-3');
  assert.equal(freeBoardId('???', new Set()), 'storyboard');
});

/** What a model writes in the graph planner's form: a repeated id and an unknown chapter, as models write them. */
const graphReply = {
  title: TITLE,
  chapters: [{ id: 'the-problem', name: 'Problem', title: 'Finding things fast' }],
  types: { coat: 'one coat on its hook', ticket: 'the numbered ticket the coat check hands back' },
  scenes: [
    { id: 'cold-open', title: 'A thousand coats', short: 'Coats', chapter: 'the-problem',
      nodes: [{ id: 'coats', type: 'coat', about: 'rows of coats on hooks' }, { id: 't', type: 'ticket', about: 'ticket 42' }, { id: 'how', type: 'text', about: 'the question', params: { text: 'How?' } }],
      narration: '[in coats] A coat check holds a thousand coats. You hand over yours and [in t] get a ticket. [pause 1.5: in how] How does yours come back in seconds?' },
    { id: 'cold-open', title: 'The ticket is a number', chapter: 'unknown',
      nodes: [{ id: 't', type: 'ticket', about: 'ticket 42, its number lit' }],
      narration: 'The ticket is just a number. [pause 2: t.lit] It says which hook.' },
  ],
};

test('the job sends an unusable reply back once with what was wrong, then saves the storyboard and names it', async () => {
  const seen: ChatRequest[] = [];
  const replies = ['Sure! Here is a plan, in prose, with no JSON.', `\`\`\`json\n${JSON.stringify(graphReply)}\n\`\`\``];
  const client: ChatClient = {
    async chat(req) {
      seen.push(req);
      // (the plan is far short of the two minutes asked: it is sent back to be filled, then the closest is kept)
      const content = replies[Math.min(seen.length, replies.length) - 1];
      req.onToken?.(content, content);
      return { content, evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 };
    },
  };
  let saved = '';
  const job = startBoardJob({ prompt: 'How hash tables work, with a coat check', minutes: 2, engine: 'claude', model: 'sonnet', client, onSaved: n => { saved = n; } });
  assert.equal(job.attempt, 1);
  for (let i = 0; i < 100 && boardJobStatus().job; i++) await new Promise(r => setTimeout(r, 20));
  const done = boardJobStatus().last!;
  assert.equal(done.error, undefined);
  assert.equal(done.ok, true);
  assert.equal(done.name, ID);
  assert.equal(saved, ID);
  assert.equal(done.scenes, 2);
  assert.equal(done.cost, 0.03);
  assert.equal(seen.length, 3);
  // (the turns share one message list: the first repair is its fourth message, the second its sixth)
  assert.match(seen[2].messages[3].content, /could not be used:\n- The reply has no JSON object in it\./);
  assert.match(seen[2].messages[5].content, /seconds short/);
  const board = await readStoryboard(ID);
  assert.equal(board.title, TITLE);
  assert.equal(board.source, 'Planned as a motion graph');
  assert.equal(board.plan, 'graph');
  assert.equal(board.approach, 'paper-2d');
  assert.deepEqual(board.scenes.map(s => s.id), ['cold-open', 'cold-open-2'], 'a repeated id is made unique');
  assert.equal(board.scenes[1].chapter, 'the-problem', 'an unknown chapter falls back to the last one declared');
  assert.deepEqual(board.scenes[0].draft!.clips.map(c => `${c.verb} ${c.target}`), ['enter coats', 'enter t', 'enter how']);
  assert.deepEqual(board.entities!.map(e => e.id), ['coat', 'ticket']);
  // the planner is told the graph form, the approach and the planning procedure
  assert.match(seen[0].messages[0].content, /THE NARRATION AND ITS TAGS[\s\S]*THE PLANNING PROCEDURE[\s\S]*THE APPROACH: Paper 2D/);
  assert.match(seen[0].messages[1].content, /THE APPROACH: Paper 2D\. Every scene is 2D/);
});

// A plan in the graph planner's form, `words` spoken words a scene: three scenes of 48 run 63 s as a plan is timed.
const sized = (title: string, words: number) => ({
  title, types: { thing: 'what it is about' },
  chapters: [{ id: 'main', name: 'Main', title: 'Main' }],
  scenes: [1, 2, 3].map(i => ({
    id: `s${i}`, title: `Scene ${i}`, short: `S${i}`, chapter: 'main',
    nodes: [{ id: 'a', type: 'thing', about: 'the thing' }],
    narration: `[in a] ${Array.from({ length: words }, () => 'word').join(' ')}.`,
  })),
});
const LENGTH_IDS = ['zz-length-cut-to-fit', 'zz-length-never-fits', 'zz-length-closest'];
after(() => Promise.all(LENGTH_IDS.flatMap(id => [path.join(STORYBOARDS_DIR, `${id}.json`), path.join(STORYBOARDS_DIR, 'revisions', `${id}.json`)]).map(f => rm(f, { force: true }))));

test('the job sends a plan off the length asked for back to be cut or filled, and keeps the closest when none fits', async () => {
  const run = async (title: string, words: number[]) => {
    const seen: ChatRequest[] = [];
    const client: ChatClient = {
      async chat(req) {
        seen.push(req);
        return { content: JSON.stringify(sized(title, words[seen.length - 1])), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
      },
    };
    startBoardJob({ prompt: title, minutes: 1, engine: 'claude', model: 'sonnet', client });
    for (let i = 0; i < 100 && boardJobStatus().job; i++) await new Promise(r => setTimeout(r, 20));
    return { seen, done: boardJobStatus().last! };
  };
  // 93 s for the minute asked is sent back; 63 s is inside the 15% over and 10% short allowed, and saved.
  const cut = await run('ZZ Length cut to fit', [72, 48]);
  assert.equal(cut.done.error, undefined);
  assert.equal(cut.seen.length, 2);
  assert.match(cut.seen[1].messages.at(-1)!.content, /runs 1:33 as it is timed, and the brief asks for 1:00: it is 33 seconds too long/);
  assert.deepEqual([cut.done.name, cut.done.duration], [LENGTH_IDS[0], 63]);
  assert.equal((await readStoryboard(LENGTH_IDS[0])).duration, 63);

  // Never inside it: after the last try the plan written closest to the length is the one saved, not the last.
  const never = await run('ZZ Length never fits', [72, 60, 66]);
  assert.equal(never.done.error, undefined);
  assert.equal(never.seen.length, 3);
  assert.deepEqual([never.done.name, never.done.duration], [LENGTH_IDS[1], 78]);

  // Short counts too: 15 s is sent back to be filled, and of 15, 93 and 33 s the closest to a minute is kept,
  // not the shortest.
  const closest = await run('ZZ Length closest', [10, 72, 24]);
  // The turns share one message list: the reply to the first plan is its fourth message.
  assert.match(closest.seen[1].messages[3].content, /runs 0:15 as it is timed, and the brief asks for 1:00: it is 45 seconds short/);
  assert.deepEqual([closest.done.name, closest.done.duration], [LENGTH_IDS[2], 33]);
});

test('a Markdown document attaches as a source: a section per heading, the document whole for the planner', async () => {
  const { parseMarkdown, sourceHeading } = await import('../src/storyboard/markdown-source.ts');
  const md = '---\ntitle: x\n---\nIntro line.\n\n# Hash *tables*\nFind a value in one step.\n- Keys hash to [buckets](http://x)\n- Collisions chain\n\n```\n# not a heading\n```\n## Cost\n1. Lookups are O(1) on average\n';
  const p = parseMarkdown(md, 'hashing.md');
  assert.equal(p.kind, 'markdown');
  assert.deepEqual(p.slides.map(s => s.title), ['hashing', 'Hash tables', 'Cost']);
  assert.deepEqual(p.slides[1].bullets, ['Keys hash to buckets', 'Collisions chain']);
  assert.match(p.slides[1].text, /# not a heading/);
  assert.deepEqual(p.slides[2].bullets, ['Lookups are O(1) on average']);
  assert.doesNotMatch(p.summaryText, /title: x/);
  assert.match(p.summaryText, /Find a value in one step/);
  assert.equal(sourceHeading(p), 'ATTACHED MARKDOWN DOCUMENT ("hashing.md", 3 sections)');
  assert.match(sourceHeading({ ...p, kind: undefined }), /POWERPOINT/);
  assert.throws(() => parseMarkdown('  \n', 'empty.md'), /empty/);
});
