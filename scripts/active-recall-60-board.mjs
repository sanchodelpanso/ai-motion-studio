// "Active Recall" as a 60-second agency sample (the creator's cut, 2026-12-19): board active-recall-60.
// The cut, as the creator wrote it:
//   0:00–0:03  a tight cold open: the test's empty line with a blinking cursor (no voice)
//   0:03–0:13  the counterintuitive stat, as two clean cards (14 reads → 4/10 against 3 reads → 6/10)
//   0:13–0:28  the illusion of recognition (highlighter, confidence 3 → 5, the question card)
//   0:28–0:53  the way back (the memory pathway), without the bottom progress bar
//   0:53–1:00  the agency's end card: logo, one line, URL
// The narration is the long board's own (active-recall), scenes 3, 4 and 5 word for word, so their recorded clips are
// reused: this script copies them into renders/voice/active-recall-60/ and the API rebuilds the track from them.
// The stat (scene 1) is said anew (SAY): the creator, 2026-12-19, "you give information to the viewer and no clues why,
// what, when": the cut now says whose study, when, what was read and what the other group did besides reading.
//     node scripts/active-recall-60-board.mjs [--dry]
//     then POST /api/voice/generate {"board":"active-recall-60","only":["fourteen-vs-three__p0101"]}, and run this again
//     (the end card takes what is left of the 60 s once the new line's length is known)
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
const FROM = 'active-recall', ID = 'active-recall-60';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const KEEP = ['fourteen-vs-three', 're-reading-feels', 'what-a-test-asks', 'pulling-builds'];
const OPEN = 3, LENGTH = 60;                       // the cold open's seconds; the whole cut's
// lines said anew for the cut, in place of the long board's; short enough to leave the end card ~6 s (the year and the
// researchers are on screen, not said) (Roediger & Karpicke 2006, experiment 2: SSSS read 14.2
// times on average, STTT 3.4 times and then recalled in three 10-minute sessions; a week later 40% against 61%)
const SAY = { 'fourteen-vs-three': [{ id: 'p0101', say: 'In one study, students read a text about sea otters. One group read it 14 times. The other read it 3 times, then tested themselves. A week later, they remembered more.' }] };
const HOLD = {};
const mine = await (await fetch(`${API}/api/storyboards/${ID}`)).json().catch(() => null);

const src = await (await fetch(`${API}/api/storyboards/${FROM}`)).json();
const kept = KEEP.map(id => {
  const s = src.scenes.find(x => x.id === id); if (!s) throw new Error(`no scene ${id} on ${FROM}`);
  const { visualClocks, ...rest } = s;
  if (SAY[id]) {   // said anew: its timing is this board's once the new line is spoken, an estimate until then
    const { voiceTiming, ...bare } = rest, own = mine?.scenes?.find(x => x.id === id);
    const vt = own?.voiceTiming?.signature === JSON.stringify(SAY[id]) ? own.voiceTiming : null;
    return { ...bare, narration: SAY[id], ...(vt ? { voiceTiming: vt } : { held: 11 }) };
  }
  if (!HOLD[id]) return rest;
  // a held beat after the scene's words: the narration stays the long board's, a pause part is added
  const { voiceTiming, ...bare } = rest, n = id === KEEP[0] ? '01' : 'xx';
  return { ...bare, narration: [...bare.narration, { id: `p${n}${String(bare.narration.length + 1).padStart(2, '0')}`, pause: HOLD[id][1], seconds: HOLD[id][0] }], held: voiceTiming.parts.at(-1).end + HOLD[id][0] };   // a pause takes the place of the scene's tail
});
const len = s => s.held ?? s.voiceTiming?.duration ?? s.end - s.start;
const spoken = kept.reduce((a, s) => a + len(s), 0);
const close = Math.round((LENGTH - OPEN - spoken) * 1000) / 1000;
const silent = (id, title, short, chapter, pause, seconds, o) => ({
  id, title, short, chapter, category: chapter,
  camera: { shot: o.shot, angle: 'Front-on', move: o.move, transition: o.transition },
  narration: [{ id: `p${o.n}01`, pause, seconds }],
  visuals: [], beats: [], motion: [], onScreen: o.onScreen, composition: '', purpose: o.purpose,
  assumes: [], establishes: [], link: o.link ?? '', keep: [], thumb: .5,
});
const scenes = [
  silent('cold-open', 'The empty line', 'Cold open', 'hook', 'the test card: a question, an empty line, a blinking cursor', OPEN, {
    n: '00', shot: 'Close on the test card', move: 'Slow push', transition: 'Opens the video', onScreen: ['How do sea otters keep warm?'],
    purpose: 'A question and an empty line before a word is said: the thing the video is about.', link: 'The card pulls away to the stat.',
  }),
  ...kept,
  silent('end-card', 'The agency', 'End card', 'end', 'the agency end card holds', close, {
    n: '06', shot: 'Centred card', move: 'Slow drift', transition: 'Dissolve from the way back', onScreen: ['logo', 'Instructional video designed for retention', 'URL'],
    purpose: "Who made it and what they make: the agency's line and address.",
  }),
];
let t = 0;
for (const s of scenes) { const d = s.narration[0].pause !== undefined ? s.narration[0].seconds : len(s); s.start = Math.round(t * 1000) / 1000; t += d; s.end = Math.round(t * 1000) / 1000; delete s.held; }
const doc = {
  version: 1, id: ID, title: 'Active Recall in 60 Seconds', kicker: 'Agency sample · tutorial video',
  lede: 'A 60-second cut of "Active Recall: Study Less, Remember More": the stat, the illusion of recognition and the way back, then the end card.',
  source: `Cut from the board ${FROM} (scenes 3, 4, 5; scene 1 said anew with the study's context), 2026-12-19`, duration: Math.round(t * 1000) / 1000, legend: [],
  categories: { hook: src.categories.hook, why: src.categories.why, end: { label: 'End card', color: '#E0781C' } },
  chapters: [{ id: 'hook', name: 'Hook', title: 'Hook' }, { id: 'why', name: 'Why it works', title: 'Why it works' }, { id: 'end', name: 'End card', title: 'End card' }],
  scenes, voice: src.voice,
  stage: { scenes: scenes.map(s => s.id), takes: [{ id: 'flat60', label: 'Flat 60 s', src: '/showcases/videos/active-recall/stage-60/index.html' }] },
};
for (const s of scenes) console.log(`${s.start.toFixed(2).padStart(6)}–${s.end.toFixed(2).padStart(6)}  ${s.id}`);
console.log(`${doc.duration} s`);
if (process.argv.includes('--dry')) process.exit(0);

// the recorded clips, as they are
const vin = path.join(ROOT, 'renders/voice', FROM), vout = path.join(ROOT, 'renders/voice', ID);
mkdirSync(vout, { recursive: true });
const man = JSON.parse(readFileSync(path.join(vin, 'manifest.json'), 'utf8'));
const clips = man.clips.filter(c => KEEP.includes(c.id.split('__')[0]) && !SAY[c.id.split('__')[0]]);   // a line said anew keeps its own new clip
for (const c of clips) for (const f of [c.file, c.file.replace(/\.wav$/, '.align.json')]) if (existsSync(path.join(vin, f))) copyFileSync(path.join(vin, f), path.join(vout, f));
if (!existsSync(path.join(vout, 'manifest.json'))) writeFileSync(path.join(vout, 'manifest.json'), JSON.stringify({ ...man, track: `${ID}.wav`, clips }, null, 2));

const res = await fetch(`${API}/api/storyboards/${ID}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(doc) });
if (!res.ok) { console.error(`import failed (${res.status}): ${(await res.text()).slice(0, 600)}`); process.exit(1); }
console.log(`imported ${ID}: ${clips.length} clips copied`);
