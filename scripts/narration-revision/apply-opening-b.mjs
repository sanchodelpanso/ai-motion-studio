// Opening B of the creator's revised script on the board (scenes 1 and 2), through the edit route: one revision a scene.
//   node scripts/narration-revision/apply-opening-b.mjs [--dry] [--times <file>]
// Scene 1 is one sentence; scene 2 is the tick ("On the surface, a counter ticks from forty-one to forty-two."), the long sentence that
// names the languages, and the chip. Sentences go on the parts they replace (p0101; p0206, p0201, p0205); p0102, p0202, p0203 and p0204
// go. The scenes' visual notes follow the new words. A beats list is refused when any beat is over 300 characters, so scene 1's long
// opening note is shortened to fit. --times: {"p0201": seconds, …} the sentences' starts in scene 2, to date the notes (measured after
// the voice job; the defaults are from the take on the board now). Runs once, on the scenes as option A left them.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const API = process.env.API ?? 'http://127.0.0.1:5845', board = 'every-programming-language-explained-v3';
const call = async (p, body) => { const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 500)}`); return JSON.parse(t); };
const options = JSON.parse(await readFile(path.join(import.meta.dirname, 'options.json'), 'utf8'));
const sentences = n => options.B.filter(s => s.scene === n).map(s => s.text);
const [one] = sentences(1), [tick, long, chip] = sentences(2);
const dry = process.argv.includes('--dry');
const timesFile = process.argv.includes('--times') ? process.argv[process.argv.indexOf('--times') + 1] : null;
const T = { tick: 0, long: 4.02, swift: 10.38, c: 11.83, asm: 14.61, drives: 15.12, go: 17.1, chip: 20.58, ...(timesFile ? JSON.parse(await readFile(timesFile, 'utf8')) : {}) };

let doc = await call(`/api/storyboards/${board}`);
const scene = id => doc.scenes.find(s => s.id === id);
const ids = id => scene(id).narration.map(n => n.id).join(',');
if (ids('the-tap') !== 'p0101,p0102,p0103' || ids('seven-languages') !== 'p0206,p0201,p0202,p0203,p0204,p0205') throw new Error(`The scenes are not as option A left them: ${ids('the-tap')} / ${ids('seven-languages')}.`);

// ---- scene 1: the sentence, and the pause that holds on the like button
const tap = scene('the-tap');
const tapNarration = [{ id: 'p0101', say: one }, { ...tap.narration[2], pause: 'Held on the like button, the count still 41.' }];
const tapBeats = tap.beats.filter(b => b[2]?.part !== 'p0102').map(b => {
  if (b[0] === 0) return [0, 'Music only, no voice (1.5 s). The phone materialises on empty cream paper (wireframe draws in, glass fills) and wakes on another video, Ten Cats Who Learned To Use a Toaster. At 1.55 s, just after "Pause", the feed swipes up once to this video, its like row at 41. The camera starts a slow push.', ...b.slice(2)];
  if (b[2]?.part === 'p0101') return [b[0], 'On "Pause": The phone hovers just above the cream paper, lying flat, screen up, playing this video; the camera pushes slowly in toward the like row, arriving as the count ticks in the next scene: the thumb, the count 41 and a strip of the video thumbnail fill the frame.', ...b.slice(2)];
  return b;
});

// ---- scene 2
const sev = scene('seven-languages');
const byTime = n => sev.beats.find(b => b[1].startsWith(`On "${n}`));
const rewrite = (b, from, to, time, extra) => [time ?? b[0], b[1].replace(from, to), ...(extra ? [extra] : b.slice(2))];
const sevNarration = [{ id: 'p0206', say: tick }, { id: 'p0201', say: long }, { id: 'p0205', say: chip }];
const sevBeats = [
  [T.tick, 'On "forty-two.": The press shows on the screen itself, no finger: the thumb icon fills orange, a ripple rings out, the count ticks 41 → 42, and a small coral dot, the like, lights under the glass on the button and stays lit.', { part: 'p0206' }],
  rewrite(byTime('That'), 'On "That"', 'On "Underneath,"', T.long, { part: 'p0201' }),
  rewrite(byTime('Swift'), 'On "button" the dot', 'On "screen," the dot', T.swift),
  rewrite(byTime('C"'), 'On "C"', 'On "C"', T.c),
  rewrite(byTime('Assembly'), 'On "Assembly,"', 'On "assembly,"', T.asm),
  rewrite(byTime('drives'), 'On "drives": The camera pulls wide until the server stack is in frame; on "radio" three orange arcs fan out from the modem, aimed down toward the stack, each landing on the paper; on "sent" the teal line starts', 'On "driving": The camera pulls wide until the server stack is in frame; on "wireless" three orange arcs fan out from the modem, aimed down toward the stack, each landing on the paper; on "radio," the teal line starts', T.drives),
  rewrite(byTime('Go'), 'On "Go,"', 'On "Go,"', T.go),
  rewrite(byTime('And'), 'On "And"', 'On "Yet"', T.chip, { part: 'p0205' }),
];
for (const b of [...tapBeats, ...sevBeats]) if (b[1].length > 300) throw new Error(`A note is ${b[1].length} characters: ${b[1].slice(0, 60)}…`);

const edits = [
  { scene: 'the-tap', narration: tapNarration, beats: tapBeats, note: 'Opening B of the revised script: one sentence ("Pause for a second and think about what actually happens when you tap like on a video."); the tap moves to the next scene.' },
  { scene: 'seven-languages', narration: sevNarration, beats: sevBeats, note: 'Opening B of the revised script: the counter ticks, then one long sentence names the languages, then the chip.' },
];
for (const e of edits) {
  console.log(`\n== ${e.scene}`);
  for (const n of e.narration) console.log(`  ${n.id}  ${n.say ?? `[pause ${n.seconds}: ${n.pause}]`}`);
  for (const b of e.beats) console.log(`  note ${String(b[0]).padStart(6)}  ${b[1].slice(0, 90)}`);
}
if (dry) process.exit(0);
for (const e of edits) {
  const out = await call(`/api/storyboards/${board}/edit`, { revision: doc.review.revision, scene: e.scene, edit: { narration: e.narration, beats: e.beats }, note: e.note });
  doc = out.doc;
  console.log(`${e.scene}: revision ${doc.review.revision}${out.warnings?.length ? '  warning: ' + out.warnings[0].slice(0, 120) : ''}`);
}
