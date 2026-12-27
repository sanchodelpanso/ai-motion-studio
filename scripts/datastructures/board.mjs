// "Every Data Structure, From 10 Items to 10 Billion": the board, written from the script's tables
// (docs/data-structures/script.md: one scene a chapter, one narration part a line, its "On screen" cell as the beat).
//     node scripts/datastructures/board.mjs --dry   timings only
//     node scripts/datastructures/board.mjs         writes storyboards/<ID>.json, read back through the API. A voiced
//                                                   board is left alone unless --force.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
export const ID = 'every-data-structure';
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };
const CHAPTERS = [['open', 'The box'], ['small', 'Ten to ten thousand'], ['million', 'A million'], ['country', 'A hundred million'], ['billion', 'A billion'], ['ten', 'Ten billion'], ['close', 'Back to ten']];
export const SCENES = [
  ['the-box', 'The box', 'open'], ['ten', 'Ten', 'small'], ['ten-thousand', 'Ten thousand', 'small'], ['find-a-name', 'A million: find a name', 'million'],
  ['in-order', 'A million: in order', 'million'], ['as-you-type', 'As you type', 'country'], ['who-follows-whom', 'Who follows whom', 'country'],
  ['the-busy-million', 'The busy million', 'country'], ['the-wall', 'The wall', 'billion'], ['writes', 'Writes', 'billion'], ['free', 'Free', 'ten'],
  ['how-many', 'How many', 'ten'], ['back-to-ten', 'Back to ten', 'close'],
];
const md = readFileSync(path.join(ROOT, 'docs/data-structures/script.md'), 'utf8');
const rows = [...md.matchAll(/^\| (\d{4}) \| (.*?) \| (.*?) \|$/gm)].map(m => ({ n: m[1], say: m[2], see: m[3].replaceAll('`', '') }));
const scenes = SCENES.map(([id, title, chapter], i) => {
  const mine = rows.filter(r => +r.n.slice(0, 2) === i + 1);
  if (!mine.length) throw new Error(`no lines for chapter ${i + 1}`);
  return { id, title, short: title, chapter, say: mine.map(r => r.say), see: mine.map((r, j) => [j, r.see]),
    camera: ['Flat, front-on: the picture above, the strip of cells below', 'From the front', 'Pans and zooms only; never a cut inside a scene', 'Travel'],
    purpose: title, establishes: [], link: '', onScreen: [], composition: 'The picture and the strip share the frame; the box, the dial and the meter keep their places.', keep: [] };
});
const built = buildScenes(scenes, { wpm: 170 });
const doc = {
  version: 1, id: ID, title: 'Every Data Structure, From 10 Items to 10 Billion',
  kicker: 'Every X, simulated',
  lede: 'Memory is one numbered line of cells. One dial climbs from ten usernames to ten billion, and every time the layout breaks, a new data structure is drawn on the same line.',
  source: 'Script v2, 2026-12-12 (docs/data-structures/script.md, facts.md). Source: scripts/datastructures/board.mjs.',
  duration: built.duration, legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label]) => [id, { label, color: '#E06A3E' }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built.scenes, entities: [],
  production: { heroShots: [], continuity: [
    'One stage all video: the textbook picture on top, the strip of numbered cells below, the sign-up box, the dial N, one meter with a line at 1 ms, the board of marks.',
    'Pencil design system, lane C: orange only on what breaks.',
    'No caption repeats the narrator; numbers, labels and term names stay.',
  ] },
  brief: { topic: 'Every data structure as a layout on one flat line of memory cells, from ten usernames to ten billion.', hook: { mode: 'supplied', text: scenes[0].say.join(' ') }, minutes: 14, notes: ['The creator\'s angle (2026-12-12): one flat line of bytes + a scale dial. Stills first, one a scene, for the creator\'s review.'] },
  voice: VOICE, assets: [],
};
for (const s of built.scenes) console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(1).padStart(5)} s  ${s.chapter.padEnd(8)} ${s.id}`);
console.log(`\n${built.scenes.length} scenes · ${built.words} words · ${mm(built.duration)}`);
if (!process.argv.includes('--dry')) {
  const file = path.join(ROOT, 'storyboards', `${ID}.json`);
  if (existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).scenes.some(s => s.voiceTiming) && !process.argv.includes('--force')) { console.log(`${ID} is voiced: left alone.`); process.exit(0); }
  const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${ID}`), body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${ID} does not pass the app's check: ${body.error ?? res.status}`);
  console.log(`Written ${ID}: ${(body.doc ?? body).scenes.length} scenes, ${mm((body.doc ?? body).duration)}.`);
}
