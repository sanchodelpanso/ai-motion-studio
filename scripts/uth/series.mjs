// Under the Hood (docs/under-the-hood/series-plan.md): what every board of the series shares, and how an episode's source
// becomes its board and its sheet. The look is not picked yet (the creator, 2026-12-01), so nothing here names a material
// or a style; the colours are only placeholders for the four roles, for the app's labels until a look gives them their own.
//
//     node scripts/uth/ep<N>-<name>.mjs --dry      timings only
//     node scripts/uth/ep<N>-<name>.mjs            writes the board (storyboards/uth-<N>-<name>.json), read back through the API
//     node scripts/uth/ep<N>-<name>.mjs --sheet    writes the narration-and-pictures tables into docs/under-the-hood/ep<N>/plan.md
//
// A board the creator has touched in the app (its narration edited, voiced, commented on, a look tried) is theirs: it is
// left alone. What was last written is kept in scripts/uth/written/, to tell.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
/** The narrator's overall pace on the porcelain board was 156 words a minute, gaps in; with the builder's gaps this comes out at that. */
const WPM = 165;
/** The channel's narrator. */
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };

export const ROLES = {
  go: { color: '#2F8F83', label: 'Go: a live request, a valid answer, a lock that is held' },
  stop: { color: '#D9614C', label: 'Stop: a fault, a refusal, a race' },
  passing: { color: '#D8A531', label: 'Passing: kept in memory, a moment old, not final' },
  final: { color: '#22252B', label: 'Final: written down, stays' },
};
export const LEGEND = Object.values(ROLES).map(({ color, label }) => ({ color, label: `${label} (placeholder colour, the look is not picked)` }));

/** The storm everyone shares, second by second: no episode may contradict it. */
export const CLOCK = [
  ['17:58:00', 'It starts to rain. Twelve times the usual load reaches 8 copies of the ride code'],
  ['17:59:00', '96 copies are running'],
  ['17:59:30.000', 'Rider 7103 (square) taps'],
  ['17:59:30.012', 'Rider 4821 (round) taps; each is answered 202 in 28 ms'],
  ['17:59:31.4', 'Rider 4821 is told: car 714, 3 minutes. Rider 7103 is given car 809'],
  ['18:00:00', 'The new evening prices come on for the first time, and every new fare in the city is €0.00'],
  ['18:02:00', 'v2.4.1 goes to 5 of the 96 copies; pulled back at 18:02:20'],
  ['18:02:30', 'Car 714 arrives, ride 9042 begins; car 809 a minute later'],
  ['18:04:00', 'Zone A burns, with the rider aboard'],
  ['18:04:10', 'Rider 3360 (triangle) taps at another corner; accepted in 28 ms'],
  ['18:04:40', 'That phone has waited 30 s and gives up: no cars right now'],
  ['18:05:08', 'Writes are back, 68 seconds later'],
  ['18:05:12', 'Ride 9107 is taken off the line and given car 551; it reaches an empty corner at 18:09:12, and the fee falls due at 18:11:12'],
  ['18:07:15', 'v2.4.2 goes to 5 copies, then half, then all'],
  ['18:08:00', 'v2.4.2 runs everywhere; the rain stops'],
  ['18:24', 'Ride 9042 ends'],
];

/** The rules on every board's brief. */
export const SERIES_NOTES = [
  'SERIES RULES (docs/under-the-hood/series-plan.md): stands alone; no "Part N", no episode number, no minutes in the title, and the narration never mentions another episode. The title\'s picture is on screen in the first five seconds. The real event is the same bug as the twist. The twist comes last.',
  'THE LOOK IS NOT PICKED (the creator, 2026-12-01). These pictures say what is on screen and what happens to it, never a material, a palette or a style. Do not stage from this board before a look is chosen.',
  'STREET AND MACHINE: the street is above, the machine below it, under the same block. A failure is always seen on the street as well. The two are one thing the camera travels through, never two panels side by side; one subject a frame.',
  'READS WITH THE SOUND OFF: values and states on screen, one event at a time. Words on screen never repeat the voice: names, numbers and real code only. No chapter labels, no wordmark, no counter that stays on when its value is not being used.',
  'NO HANDS, NO WALKING FIGURES: a tap is the button sinking on the screen itself; riders are markers that stand still. No hard cuts: the camera travels.',
  'REAL LOGOS for every tool and company named, on tags that come on their word and leave. A logo swap is shown only for true substitutes.',
  'NO APP NAME: the phones show a car and a button. Hosts are api.rides.example and 198.51.100.42 (reserved for documentation). Riders 4821 (round), 7103 (square) and 3360 (triangle), cars 714, 809 and 551, rides 9042 and 9107.',
];
/** Who the series is for; what is new to them is each episode's own list (newTo). */
export const AUDIENCE = {
  profile: 'tech-viewers', name: 'Tech viewers',
  knows: ['What a web request and a database are', 'Programming basics in at least one language', 'Everyday computing: files, apps, the web'],
  notes: 'Self-taught developers, CS students and junior engineers who have seen the forty-logo roadmaps and want to see how the pieces behave together.',
};
export const CORNER = { id: 'corner', name: 'The corner', means: 'the street above the machine; every failure is also seen here' };
export const BLOCK = { id: 'block', name: 'The block', means: 'the piece of street that lifts like a hood to show the machine under it; it opens and closes every episode', states: ['closed', 'lifted'] };

const narrated = doc => doc.scenes.flatMap(s => s.narration.map(n => [s.id, n.id, n.say ?? `(pause ${n.seconds})`]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** The board as the store keeps it, unless the creator has touched it; read back through the API, which checks it. */
async function write(doc) {
  const file = path.join(ROOT, 'storyboards', `${doc.id}.json`), kept = path.join(HERE, 'written', `${doc.id}.json`);
  let next = doc, was = null;
  if (existsSync(file)) {
    was = readFileSync(file, 'utf8');
    const cur = JSON.parse(was), last = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : [];
    const touched = cur.scenes.some(s => s.voiceTiming) ? 'voiced' : cur.sequence?.notes?.length ? 'commented on' : cur.looks2d?.length || cur.stills ? 'a look tried' : cur.review ? 'reviewed' : !same(narrated(cur), last) ? 'its narration edited in the app' : '';
    if (touched && !process.argv.includes('--force')) { console.log(`\n${doc.id} is left alone: ${touched}.`); return; }
    next = { ...doc, ...(cur.voice && { voice: cur.voice }), ...(cur.youtube && { youtube: cur.youtube }), ...(cur.assets && { assets: cur.assets }), ...(cur.assetFolders && { assetFolders: cur.assetFolders }) };
  }
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${doc.id}`), body = await res.json().catch(() => ({}));
  if (!res.ok) { if (was) writeFileSync(file, was); throw new Error(`${doc.id} does not pass the app's check${was ? ' (the board is as it was)' : ''}: ${body.error ?? res.status}`); }
  mkdirSync(path.dirname(kept), { recursive: true }); writeFileSync(kept, `${JSON.stringify(narrated(doc), null, 1)}\n`);
  console.log(`\nWritten ${doc.id}: ${body.scenes.length} scenes, ${mm(body.duration)}.`);
}

const tick = s => s.replace(/\|/g, '\\|');
function sheet(doc, n, words) {
  const out = [];
  doc.scenes.forEach((s, i) => {
    out.push(`### ${i + 1} · ${s.id} · ${mm(s.start)}–${mm(s.end)}`, '', `${s.purpose}`, '', '| Line | Words | Picture |', '|---|---|---|');
    for (const p of s.narration) {
      const seen = s.beats.filter(b => b[2].part === p.id).map(b => b[1].replace(/^On "([^"]+)": /, (_, w) => `*${w}:* `)).join(' ');
      out.push(`| ${p.id} | ${tick(p.say ?? `pause ${p.seconds} s`)} | ${tick(seen)} |`);
    }
    out.push('', `On screen: ${s.onScreen.map(x => `\`${x}\``).join(' · ') || 'nothing written'}.`, '');
  });
  const file = path.join(ROOT, `docs/under-the-hood/ep${n}/plan.md`), t = readFileSync(file, 'utf8');
  const a = /<!-- sheet: written by [^>]*-->/.exec(t), b = '<!-- /sheet -->';
  if (!a || !t.includes(b)) throw new Error(`${file} has no sheet markers`);
  writeFileSync(file, `${t.slice(0, a.index + a[0].length)}\n\n${out.join('\n')}\n${t.slice(t.indexOf(b))}`);
  console.log(`sheet of ep ${n} written: ${doc.scenes.length} scenes, ${words} words, ${mm(doc.duration)}`);
}

/**
 * An episode's source as its board: chapters [[id, name, colour]], scenes as scripts/hand-board.mjs takes them (say, see).
 * Runs what the command line asks for (see the top).
 */
export async function episode({ n, id, title, kicker, lede, chapters, scenes, entities, production, newTo = [], brief }) {
  const { scenes: built, words, duration } = buildScenes(scenes, { wpm: WPM }), source = path.basename(process.argv[1] ?? '');
  const doc = {
    version: 1, id, title, kicker: `Full plan · about ${Math.round(duration / 30) / 2} min · ${kicker}`, lede,
    source: `Full plan written by hand on 2026-12-01 from docs/under-the-hood/series-plan.md. The sheet is docs/under-the-hood/ep${n}/plan.md; the source of this board is scripts/uth/${source}. Scene times are estimates at the narrator's pace (156 words a minute over all). Nothing voiced, drawn or rendered; the look is not picked.`,
    duration, legend: LEGEND,
    categories: Object.fromEntries(chapters.map(([cid, name, color]) => [cid, { label: name, color }])),
    chapters: chapters.map(([cid, name]) => ({ id: cid, name, title: name })),
    scenes: built, entities, production,
    brief: { ...brief, audience: { ...AUDIENCE, newTo }, language: 'English', notes: [`THE FULL SHEET is docs/under-the-hood/ep${n}/plan.md (2026-12-01). This board carries the same scenes.`, ...(brief.notes ?? []), ...SERIES_NOTES] },
    voice: VOICE,
  };
  for (const s of built) { const seen = new Set(s.beats.map(b => b[2].part)); for (const p of s.narration) if (!seen.has(p.id)) throw new Error(`${s.id}: ${p.id} has no picture`); }
  if (process.argv.includes('--sheet')) return sheet(doc, n, words);
  let chapter = '';
  for (const s of built) {
    if (s.chapter !== chapter) { chapter = s.chapter; console.log(`\n${mm(s.start)}  ${chapters.find(c => c[0] === chapter)[1].toUpperCase()}`); }
    console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(0).padStart(3)} s  ${s.id}`);
  }
  console.log(`\n${built.length} scenes · ${words} words · ${mm(duration)}`);
  if (!process.argv.includes('--dry')) await write(doc);
}
