// Scenes 4–14 of the restaged video, added to the pilot's board after its three voiced scenes (which are left exactly
// as they are: voice, sound cues, music, takes). Written from docs/data-structures/script-v4-rest.md; run again after
// the script changes (an unvoiced scene is replaced, a voiced one is left alone unless --force).
//     node scripts/datastructures/rest-board.mjs [--dry] [--force]
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845', ID = 'every-data-structure-pilot';
const CHAPTERS = [['million', 'A million'], ['country', 'A hundred million'], ['billion', 'A billion'], ['ten-billion', 'Ten billion'], ['close', 'Back to ten']];
export const REST = [['find-a-name', 'Find a name', 'million'], ['in-order', 'In order', 'million'], ['the-timer', 'The timer', 'million'],
  ['as-you-type', 'As you type', 'country'], ['who-follows-whom', 'Who follows whom', 'country'], ['the-busy-million', 'The busy million', 'country'],
  ['the-wall', 'The wall', 'billion'], ['writes', 'Writes', 'billion'], ['free', 'Free', 'ten-billion'], ['how-many', 'How many', 'ten-billion'], ['back-to-ten', 'Back to ten', 'close']];
const md = readFileSync(path.join(ROOT, 'docs/data-structures/script-v4-rest.md'), 'utf8');
const rows = [...md.matchAll(/^\| (\d{4}) \| (.*?) \| (.*) \|$/gm)].map(m => { const p = /^\(pause ([\d.]+)\)$/.exec(m[2]), see = m[3].replaceAll('`', ''); return { n: m[1], say: p ? { pause: see, seconds: +p[1] } : m[2], see }; });
const mk = (id, title, chapter, mine) => ({ id, title, short: title, chapter, say: mine.map(r => r.say), see: mine.map((r, j) => [j, r.see]),
  camera: ['Flat, front-on: the phone on the left, the machine filling the frame', 'From the front', 'Pulls back to hold every item; never a cut inside a scene', 'Dissolve'],
  purpose: title, establishes: [], link: '', onScreen: [], composition: 'The machine fills the frame; the phone keeps its place on the left.', keep: [] });
const filler = [1, 2, 3].map(i => mk(`x${i}`, 'x', 'million', [{ say: 'x', see: 'x' }]));
const scenes = REST.map(([id, title, chapter], i) => { const mine = rows.filter(r => +r.n.slice(0, 2) === i + 4); if (!mine.length) throw new Error(`no lines for scene ${i + 4}`); return mk(id, title, chapter, mine); });
const built = buildScenes([...filler, ...scenes], { wpm: 165 }), mineB = built.scenes.slice(3), t0 = mineB[0].start;
const file = path.join(ROOT, 'storyboards', `${ID}.json`), doc = JSON.parse(readFileSync(file, 'utf8'));
const keep = doc.scenes.filter(s => !REST.some(r => r[0] === s.id)), base = keep.at(-1).end, force = process.argv.includes('--force');
const out = mineB.map(s => { const old = doc.scenes.find(o => o.id === s.id); return old?.voiceTiming && !force ? null : { ...s, start: 0, end: s.end - s.start }; });
let t = base; const added = [];
mineB.forEach((s, i) => { const o = out[i] ?? doc.scenes.find(x => x.id === s.id), len = o.end - o.start; added.push({ ...o, start: +t.toFixed(3), end: +(t + len).toFixed(3) }); t += len; });
doc.scenes = [...keep, ...added]; doc.duration = +t.toFixed(3);
for (const [id, name] of CHAPTERS) { if (!doc.chapters.some(c => c.id === id)) doc.chapters.push({ id, name, title: name }); doc.categories[id] ??= { label: name, color: '#E06A3E' }; }
doc.title = 'Every Data Structure · one app, breaking'; doc.brief.minutes = 12;
for (const s of added) console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(1).padStart(5)} s  ${s.chapter.padEnd(12)} ${s.id}`);
console.log(`\n${added.length} scenes added · ${built.words - 3} words · the board runs ${mm(doc.duration)}`);
if (!process.argv.includes('--dry')) {
  const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${ID}`), body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${ID} does not pass the app's check: ${body.error ?? res.status}`);
  console.log(`Written ${ID}: ${(body.doc ?? body).scenes.length} scenes, ${mm((body.doc ?? body).duration)}.`);
}
