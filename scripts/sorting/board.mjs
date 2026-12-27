// Video 1 of the quarter plan, "Every Sorting Algorithm, Raced on the Same Data" (docs/sorting/plan.md): the first
// video in the pencil design system (docs/channel-design-system-plan.md). Phase 2 builds scene 1 only, the pilot.
//
//     node scripts/sorting/board.mjs --dry   timings only
//     node scripts/sorting/board.mjs         writes storyboards/<ID>.json, read back through the API. A board that is
//                                            voiced is left alone unless --force.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
const ID = 'every-sorting-algorithm-raced';
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };
const CHAPTERS = [['open', 'The race', '#E06A3E']];
// the creator's accepted logo files (Every Programming Language v2), copied as this board's own
const LOGOS = { from: 'every-programming-language-explained-v2', ids: ['google-chrome-logo', 'python-logo', 'android-logo'] };

const scenes = [];
const S = (id, title, chapter, say, see, o = {}) => scenes.push({
  id, title, short: title, chapter, say, see,
  camera: o.camera ?? ['Wide three-quarter on the eight lanes, then close on the lane the voice is on', 'From the front, above the lanes', 'The camera travels between the lanes; never a cut', 'Travel'],
  purpose: o.purpose ?? title, establishes: o.establishes ?? [], link: o.link ?? '', onScreen: o.onScreen ?? [], composition: o.composition ?? 'One subject, central and large; nothing at an edge.', keep: o.keep ?? [],
});

S('the-race', 'The race', 'open', [
  'Eight sorting algorithms get the same thirty-two shuffled numbers. Go.',
  { pause: 'The race runs: every lane sorting, counters climbing', seconds: 2 },
  'The first one home isn\'t in most textbooks. It\'s the sort running inside Chrome, Python and Android.',
  'Bubble sort needs more than four times as many comparisons.',
  'But deal them numbers that are almost in order, and the finishing order flips. Bubble sort comes second.',
], [
  [0, 'Eight lanes of 32 columns drop in, the same shuffled skyline in each; name chips on the left, counter cards on the right.'],
  [0, 'Every lane starts sorting: orange pairs move along the rows, the counters run.', 'Go'],
  [2, 'The front lane, ?, snaps into a staircase first: 1st, at 114 comparisons.', 'home'],
  [2, 'The real Chrome, Python and Android logos rise above the ? chip.', 'Chrome'],
  [3, 'Bubble sort\'s counter climbs to 496, looped in orange.', 'Bubble'],
  [4, 'Every lane is dealt an almost-sorted row and races again: insertion 1st, bubble 2nd.', 'deal'],
], { purpose: 'The title\'s claim in five seconds: every sort, the same data, a race. A winner nobody expects, and the promise that the order changes with the data.',
  establishes: ['the stage: eight lanes, one row of values each, one comparison a tick', 'the mystery lane ? is the sort in Chrome, Python and Android'] });

const built = buildScenes(scenes, { wpm: 170 });
const old = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${LOGOS.from}.json`), 'utf8'));
const assets = old.assets.filter(a => LOGOS.ids.includes(a.id)).map(a => ({ ...a, scenes: [], file: { ...a.file, src: a.file.src.replace(`scenes/assets/${LOGOS.from}/`, `scenes/assets/${ID}/`) } }));
const doc = {
  version: 1, id: ID, title: 'Every Sorting Algorithm, Raced on the Same Data',
  kicker: 'Every X, simulated · video 1 of the quarter',
  lede: 'Eight sorting algorithms race on the same row of numbers, one comparison a tick. The winner is a sort most textbooks skip, the one inside Chrome, Python and Android; and on data that is almost in order, the finishing order flips.',
  source: 'Scene 1 written 2026-12-11 as phase 2\'s pilot (docs/sorting/plan.md, docs/channel-design-system-plan.md). Source: scripts/sorting/board.mjs; simulation scripts/sorting/sim/sorts.js.',
  duration: built.duration, legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built.scenes, entities: [],
  production: { heroShots: [], continuity: [
    'One stage all video: eight lanes, the same row of values in each, one comparison a tick (scripts/sorting/sim/sorts.js).',
    'Pencil design system, lane C: orange only on what the voice is on (the pair being compared, the winner, a loop).',
    'Numbers on screen are the simulation\'s own counts; no caption repeats the narrator.',
  ] },
  brief: { topic: 'Every sorting algorithm raced on the same data, one comparison a tick, and why the winner changes with the data.', hook: { mode: 'supplied', text: scenes[0].say.filter(x => typeof x === 'string').join(' ') }, minutes: 10, notes: ['Pilot: scene 1 only (phase 2 of docs/channel-design-system-plan.md); the rest of the script is phase 4.'] },
  voice: VOICE, assets,
};

for (const s of built.scenes) console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(1).padStart(5)} s  ${s.chapter.padEnd(6)} ${s.id}`);
console.log(`\n${built.scenes.length} scenes · ${built.words} words · ${mm(built.duration)}`);
if (!process.argv.includes('--dry')) {
  const file = path.join(ROOT, 'storyboards', `${ID}.json`);
  if (existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).scenes.some(s => s.voiceTiming) && !process.argv.includes('--force')) { console.log(`${ID} is voiced: left alone.`); process.exit(0); }
  const dst = path.join(ROOT, 'scenes/assets', ID); mkdirSync(dst, { recursive: true });
  for (const a of old.assets.filter(a => LOGOS.ids.includes(a.id))) { const to = path.join(ROOT, a.file.src.replace(`scenes/assets/${LOGOS.from}/`, `scenes/assets/${ID}/`)); if (!existsSync(to)) execFileSync('cp', ['-c', path.join(ROOT, a.file.src), to]); }
  const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${ID}`), body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${ID} does not pass the app's check: ${body.error ?? res.status}`);
  console.log(`Written ${ID}: ${(body.doc ?? body).scenes.length} scenes, ${mm((body.doc ?? body).duration)}.`);
}
