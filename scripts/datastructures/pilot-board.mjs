// The pilot of the restaged opening ("One app, breaking"): a board of its own, written from
// docs/data-structures/script-v4-pilot.md (one scene a chapter, one narration part a line). The v2 board is left alone.
//     node scripts/datastructures/pilot-board.mjs [--dry] [--force]
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
export const ID = 'every-data-structure-pilot';
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };
const CHAPTERS = [['open', 'The flood'], ['small', 'Ten to ten thousand']];
export const SCENES = [['the-flood', 'The flood', 'open'], ['ten', 'Ten', 'small'], ['the-line', 'Ten thousand: the line', 'small']];
const md = readFileSync(path.join(ROOT, 'docs/data-structures/script-v4-pilot.md'), 'utf8');
const rows = [...md.matchAll(/^\| (\d{4}) \| (.*?) \| (.*) \|$/gm)].map(m => { const p = /^\(pause ([\d.]+)\)$/.exec(m[2]), see = m[3].replaceAll('`', ''); return { n: m[1], say: p ? { pause: see, seconds: +p[1] } : m[2], see }; });
const scenes = SCENES.map(([id, title, chapter], i) => {
  const mine = rows.filter(r => +r.n.slice(0, 2) === i + 1);
  if (!mine.length) throw new Error(`no lines for chapter ${i + 1}`);
  return { id, title, short: title, chapter, say: mine.map(r => r.say), see: mine.map((r, j) => [j, r.see]),
    camera: ['Flat, front-on: the phone on the left, the machine filling the frame', 'From the front', 'Pulls back to hold every item; never a cut inside a scene', 'Dissolve'],
    purpose: title, establishes: [], link: '', onScreen: [], composition: 'The event fills the centre; the phone, the dial and the counters keep their places at the edges.', keep: [] };
});
const built = buildScenes(scenes, { wpm: 170 });
const doc = {
  version: 1, id: ID, title: 'Every Data Structure · pilot: one app, breaking',
  kicker: 'Every X, simulated',
  lede: 'The restaged opening: a real attack on a hash table, then one app grown from ten users to ten thousand, where its waiting line breaks.',
  source: 'Script v4 pilot, 2026-12-12 (docs/data-structures/script-v4-pilot.md). Source: scripts/datastructures/pilot-board.mjs.',
  duration: built.duration, legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label]) => [id, { label, color: '#E06A3E' }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built.scenes, entities: [],
  production: { heroShots: [], continuity: [
    'Each chapter starts on a feature of the app on the phone, failing at this size; then the machine behind it fills the frame, every item drawn.',
    'Pencil design system, lane C: orange is the active thing.',
    'No caption repeats the narrator; numbers, labels and term names stay.',
  ] },
  brief: { topic: 'Every data structure, on one app growing from ten users to ten billion: each one shown breaking.', hook: { mode: 'supplied', text: scenes[0].say[0] }, minutes: 2, notes: ['Pilot of the restaging the creator picked on 2026-12-12 ("One app, breaking"): the first 100 seconds only.'] },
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
