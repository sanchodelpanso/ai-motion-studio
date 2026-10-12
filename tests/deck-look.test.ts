// A look read from a presentation: a few of the deck's pictures become the look's own, a run writes its words and
// parts from them, and a run that fails takes the look back so a second try makes it again. And any look's showcase
// proposed from a presentation: its applications are the deck's, and the version keeps the deck to propose from again.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';

const DRAFT = 'storyboards/sources/_drafts/0123456789abcdef';
let data: string, job: typeof import('../tools/look-library-job.ts'), store: typeof import('../tools/look-library-store.ts'), pictures: typeof import('../tools/slide-pictures.ts');
/** Nine slide pictures, each its own bytes, as a deck attached and not yet planned from keeps them. */
const sources = Array.from({ length: 9 }, (_, i) => `${DRAFT}/picture-0${i + 1}.jpg`);

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'deck-look-'));
  process.env.CS_MOTION_DATA = data;
  await mkdir(path.join(data, DRAFT), { recursive: true });
  for (const [i, src] of sources.entries()) await writeFile(path.join(data, src), Buffer.from([0xff, 0xd8, 0xff, 0xe0, i]));
  await writeFile(path.join(data, DRAFT, 'picture-10.gif'), Buffer.from('GIF89a'));
  job = await import('../tools/look-library-job.ts');
  store = await import('../tools/look-library-store.ts');
  pictures = await import('../tools/slide-pictures.ts');
});
after(() => rm(data, { recursive: true, force: true }));

const reply = (content: string): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 });
const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 10)); assert.ok(what(), 'waited too long'); };
const app = (k: number) => ({ title: `Moment ${k}`, perspective: 'flat front-on 2D', domain: 'whatever the model wrote', brief: `Idea ${k} of the deck, shown happening.`, d: 5, beats: [[0, 'it appears'], [2, 'it changes']] });
const LOOK = { name: 'Lavender Clinic Cards', topic: 'Insulin and the liver', notes: 'Flat vector cards on a white ground, navy titles, violet accents.', spec: { family: 'flat', signatures: ['rounded white cards'], avoid: ['photographs'] } };
const WRITTEN = JSON.stringify({ ...LOOK, applications: [1, 2, 3, 4, 5, 6, 7].map(app) });

test('a few of the deck\'s pictures are kept as style references, spread over the deck, each once', async () => {
  const refs = await pictures.deckLookRefs([...sources, `${DRAFT}/picture-10.gif`, 'storyboards/sources/../../etc/passwd', `${DRAFT}/gone.jpg`], 6);
  assert.equal(refs.length, 6);
  assert.ok(refs.every(r => /^refs\/deck-[a-f0-9]{16}\.jpg$/.test(r) && existsSync(path.join(data, 'scenes', r))));
  const first = await pictures.deckLookRefs([sources[0]], 6), last = await pictures.deckLookRefs([sources[8]], 6);
  assert.equal(refs[0], first[0], 'the deck\'s first picture is among them');
  assert.equal(refs[5], last[0], 'and its last');
  assert.deepEqual(await pictures.deckLookRefs(sources, 6), refs, 'read again, the same files');
  assert.equal((await readdir(path.join(data, 'scenes', 'refs'))).length, 6, 'no second copies');
  assert.deepEqual(await pictures.deckLookRefs([`${DRAFT}/picture-10.gif`], 6), [], 'a picture no model is shown is left out');
});

test('the run writes the look\'s name, words and parts from its pictures, and five applications from the deck\'s content', async () => {
  const refs = await pictures.deckLookRefs(sources, 6), text = '## Slide 1: Insulin\n- It tells the liver to store sugar';
  const look = (await job.createDeckLook({ filename: 'deck.pptx', text, slides: 9, pictures: sources }))!;
  assert.equal(look.name, 'Look of deck');
  assert.deepEqual(look.versions[0].refs, refs, 'six of the deck\'s pictures are its own');
  assert.deepEqual(look.versions[0].deck, { filename: 'deck.pptx', text, slides: 9, pictures: refs }, 'and it keeps the deck from the start, to propose from with nothing attached again');
  let asked: ChatRequest | undefined;
  const client: ChatClient = { chat: async req => { asked = req; return reply(WRITTEN); } };
  const started = job.startDeckLook({ engine: 'ollama', model: 'fake', look, client });
  assert.equal(started.kind, 'deck');
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);
  assert.equal(asked?.messages[1].images?.length, 6, 'the model is shown the look\'s pictures');
  assert.match(asked?.messages[1].content ?? '', /## Its content[\s\S]*It tells the liver to store sugar/, 'and the deck\'s words');
  const written = await store.readLibraryLook(look.id), v = written.versions[0];
  assert.equal(written.name, 'Lavender Clinic Cards');
  assert.equal(v.notes, 'From the presentation "deck".\n\nFlat vector cards on a white ground, navy titles, violet accents.');
  assert.equal(v.spec?.family, 'flat');
  assert.deepEqual(v.refs, refs);
  assert.deepEqual(v.applications.map(a => a.title), [1, 2, 3, 4, 5].map(k => `Moment ${k}`), 'five, however many it planned');
  assert.ok(v.applications.every(a => a.domain === 'Insulin and the liver'), 'each from the deck\'s topic');
  assert.deepEqual(v.deck, { filename: 'deck.pptx', text, slides: 9, pictures: refs, topic: 'Insulin and the liver' }, 'the deck it keeps gets its topic');

  // Proposed from again, its pictures are the look's own: sent once, and read for the deck's content too.
  const again: ChatClient = { chat: async req => { asked = req; return reply(WRITTEN); } };
  job.startPropose({ engine: 'ollama', model: 'fake', look: written, version: 'v1', deck: v.deck, client: again });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(asked?.messages[1].images?.length, 6);
  assert.match(asked?.messages[1].content ?? '', /The look's own pictures are pictures from this presentation too/);
});

test('a reply with no applications is sent back once; without them again, the look is kept and its showcase left to propose', async () => {
  const look = (await job.createDeckLook({ filename: 'deck three.pptx', text: '', pictures: sources }))!;
  let calls = 0;
  const client: ChatClient = { chat: async () => { calls++; return reply(JSON.stringify(LOOK)); } };
  job.startDeckLook({ engine: 'ollama', model: 'fake', look, client });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(calls, 2);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);
  const v = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(v.spec?.family, 'flat');
  assert.deepEqual(v.applications, []);
});

test('a run that fails takes the look back, and says why', async () => {
  const look = (await job.createDeckLook({ filename: 'deck two.pptx', text: 'words', pictures: sources }))!;
  const client: ChatClient = { chat: async () => reply('I cannot see any pictures.') };
  job.startDeckLook({ engine: 'ollama', model: 'fake', look, client });
  await until(() => !job.lookJobStatus(look.id).job);
  const last = job.lookJobStatus(look.id).last;
  assert.equal(last?.ok, false);
  assert.match(last?.error ?? '', /could not be used/);
  await assert.rejects(store.readLibraryLook(look.id), 'the look is gone from the library');
});

test('a showcase proposed from a presentation: five of its moments, its pictures read as content, the deck kept with the version', async () => {
  for (const k of [1, 2]) await writeFile(path.join(data, 'scenes', 'refs', `ink-${k}.jpg`), Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x40 + k]));
  const look = await store.createLibraryLook('Plain Ink', 'Navy ink on white paper.', ['refs/ink-1.jpg', 'refs/ink-2.jpg']);
  let asked: ChatRequest | undefined;
  const client: ChatClient = { chat: async req => { asked = req; return reply(WRITTEN); } };
  const deck = { filename: 'Clinic deck.pptx', text: '## Slide 4: Bile\n- Rapid weight loss thickens it', slides: 9, pictures: sources };
  job.startPropose({ engine: 'ollama', model: 'fake', look, version: 'v1', deck, client });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);
  assert.match(asked?.messages[0].content ?? '', /a moment of the presentation below/);
  const prompt = asked?.messages[1].content ?? '';
  assert.match(prompt, /The first 2 pictures attached are the look/);
  assert.match(prompt, /## The presentation "Clinic deck.pptx"[\s\S]*Rapid weight loss thickens it/);
  assert.match(prompt, /The last 6 pictures attached are pictures from its slides/);
  assert.doesNotMatch(prompt, /## Already in the library/, 'not steered to other subjects');
  assert.equal(asked?.messages[1].images?.length, 8, 'the look\'s two pictures, then six of the deck\'s');
  const v = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(v.applications.length, 5);
  assert.ok(v.applications.every(a => a.domain === 'Insulin and the liver'));
  const copies = await pictures.deckLookRefs(sources, 6);
  assert.deepEqual(v.deck, { filename: 'Clinic deck.pptx', text: deck.text, slides: 9, pictures: copies, topic: 'Insulin and the liver' }, 'its words, and copies of its pictures that outlive the deck\'s drafts');

  // Again from the deck the version kept, keeping two: five more, under the topic it already has.
  const keep = v.applications.slice(0, 2).map(a => a.id);
  const again: ChatClient = { chat: async req => { asked = req; return reply(JSON.stringify({ ...LOOK, topic: 'Something else', applications: [8, 9, 10, 11, 12, 13].map(app) })); } };
  job.startPropose({ engine: 'ollama', model: 'fake', look: await store.readLibraryLook(look.id), version: 'v1', keep, deck: v.deck, client: again });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.match(asked?.messages[1].content ?? '', /Its topic is "Insulin and the liver"/);
  assert.equal(asked?.messages[1].images?.length, 8, 'a kept deck sends its pictures again');
  assert.match(asked?.messages[1].content ?? '', /The last 6 pictures attached are pictures from its slides/);
  const next = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(next.applications.length, 7);
  assert.deepEqual(next.applications.slice(0, 2).map(a => a.id), keep);
  assert.ok(next.applications.every(a => a.domain === 'Insulin and the liver'));

  // A new version made from it keeps the deck too.
  assert.deepEqual(store.branchVersion(await store.readLibraryLook(look.id), next).version.deck, next.deck);
});

test('a request\'s deck names only the deck\'s own pictures or copies a version kept, and needs words or pictures', async () => {
  const { normalizeDeck } = await import('../src/looks/library.ts');
  assert.equal(normalizeDeck({ filename: 'x', text: '  ', pictures: ['../../package.json', 'scenes/x.png', '/etc/passwd', 'refs/../../x.jpg', 'storyboards/sources/../../x.jpg'] }), null);
  assert.equal(normalizeDeck(undefined), null);
  assert.deepEqual(normalizeDeck({ filename: 'Deck "one"\n.pptx', text: 'words', slides: 9, topic: ' Bile ', pictures: [sources[0], sources[0], 'refs/deck-0123456789abcdef.jpg', 7] }),
    { filename: 'Deck  one  .pptx', text: 'words', pictures: [sources[0], 'refs/deck-0123456789abcdef.jpg'], topic: 'Bile', slides: 9 });
});

test('a deck none of whose pictures can be read makes no look', async () => {
  assert.equal(await job.createDeckLook({ filename: 'gone.pptx', text: 'words', pictures: [`${DRAFT}/gone.jpg`] }), null);
});
