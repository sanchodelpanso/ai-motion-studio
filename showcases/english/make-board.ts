// The English lesson's board, check-in-at-the-airport (showcases/english/lesson-plan.md): a lesson board as the aperture
// one is, its stage the airport's photos (airport.js: generated photos, every word and number drawn over them in code),
// lesson.json its ten steps. This lays out where the camera frames each step on its photo (STEPS), the moves between
// them (the take: the camera gliding and the photos crossfading), and the steps' words, and copies the photos in.
// Made once; --again lays it out afresh while it is being built. After that, the board's own files are edited.
//   node --import tsx showcases/english/make-board.ts [--again]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LessonFile } from '../../src/lesson/build.ts';
import type { Line } from '../../src/lesson/types.ts';
import type { MotionDoc } from '../../src/mg/types.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { projectDir, writeMotion } from '../../tools/motion/store.ts';
import { storyboardPath, updateStoryboard } from '../../tools/storyboard-store.ts';

const ID = 'check-in-at-the-airport', TAKE = 'airport@lesson';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const ASSETS = path.join(ROOT, 'scenes', 'assets', ID), PICKED = path.join(ROOT, '.scratch', 'airport-photos'), ITEMS = path.join(ROOT, '.scratch', 'airport-items');
const again = process.argv.includes('--again');
if (!again && (existsSync(storyboardPath(ID)) || existsSync(projectDir(ID)))) throw new Error(`${ID} is made already (--again to lay it out afresh).`);

// ---- the photos: the candidates picked, copied in as JPEG with their depth maps ----
const PHOTOS: Record<string, { from: string; mirror?: boolean }> = {
  hall: { from: 'hall/gen_seed_8' }, desk: { from: 'desk/gen_seed_4' }, scale: { from: 'scale/gen_seed_19', mirror: true },
  agent: { from: 'agent/gen_seed_37' }, board: { from: 'board/gen_seed_5' }, gate: { from: 'gate/gen_seed_9', mirror: true },
};
const PY = path.join(process.env.HOME!, '.local', 'vtracer', '.venv', 'bin', 'python');
await mkdir(path.join(ASSETS, 'photos'), { recursive: true });
for (const [id, p] of Object.entries(PHOTOS)) {
  const src = path.join(PICKED, `${p.from}.png`), jpg = path.join(ASSETS, 'photos', `${id}.jpg`), depth = path.join(ASSETS, 'photos', `${id}-depth.png`);
  if (!existsSync(src)) throw new Error(`${src} is missing.`);
  // the photo (mirrored where its things sit better the other way round), then its depth from what is copied
  execFileSync(PY, ['-I', '-c', `import sys; from PIL import Image, ImageOps; im = Image.open(sys.argv[1]).convert('RGB'); im = ImageOps.mirror(im) if sys.argv[3] == '1' else im; im.save(sys.argv[2], quality=90, optimize=True, progressive=True)`, src, jpg, p.mirror ? '1' : '0']);
  execFileSync(PY, ['-I', path.join(ROOT, 'showcases', 'photography', 'depth-map.py'), jpg, depth]);
}
// the bag step's things, lifted off their ground
await mkdir(path.join(ASSETS, 'items'), { recursive: true });
for (const [id, from] of Object.entries({ shoes: 'shoes2/gen_seed_21', book: 'book/gen_seed_2', jacket: 'jacket/gen_seed_2', plane: 'plane2/gen_seed_23' })) {
  const src = path.join(ITEMS, `${from}-cut.png`);
  // shown at 42 px in the panel: 256 px across is room for any screen
  if (existsSync(src)) execFileSync(PY, ['-I', '-c', 'import sys; from PIL import Image; im = Image.open(sys.argv[1]); im.thumbnail((256, 256)); im.save(sys.argv[2], optimize=True)', src, path.join(ASSETS, 'items', `${id}.png`)]);
}

// ---- the camera: where each step looks at its photo ----
// The photos lie on one plane facing +z, 1 px = 1 mm, the stage's middle at y SY. A framing is the photo point at the
// middle of the picture and a zoom (how much of the photo's height it shows: H / zoom); a split step's subject is
// moved right of its reading panel. Clamped so the picture never shows past the photo's edge (with room for the sway).
// the immersive frame: the picture fills the 960 × 600 card; a split step's glass panel ends at 380
const W = 1536, H = 832, SY = 3000, FOV = 30, VW = 960, VH = 600, PANEL = 380, ROOM = 22;
const ORDER = ['hall', 'desk', 'hall', 'agent', 'scale', 'agent', 'board', 'gate'];
const r1 = (n: number) => Math.round(n * 10) / 10;
function frame(at: [number, number], zoom: number, split: boolean): number[] {
  const hh = H / zoom / 2, hw = hh * VW / VH, px = VH / (H / zoom);
  let [cx, cy] = at;
  if (split) cx -= ((PANEL + VW) / 2 - VW / 2) / px;
  cx = Math.max(hw + ROOM, Math.min(W - hw - ROOM, cx)); cy = Math.max(hh + ROOM, Math.min(H - hh - ROOM, cy));
  return [r1(cx - W / 2), r1(SY + H / 2 - cy), 0, 0, 0, r1(hh / Math.tan(FOV / 2 * Math.PI / 180)), FOV];
}
interface StepView { id: string; show: number; at: [number, number]; zoom: number; move: number }
const VIEWS: StepView[] = [
  { id: 'intro', show: 0, at: [1290, 470], zoom: 1.12, move: 1.6 },
  { id: 'words', show: 1, at: [768, 420], zoom: 1.06, move: 1.6 },
  { id: 'sounds', show: 1, at: [1100, 400], zoom: 1.25, move: 1.4 },
  { id: 'polite', show: 2, at: [700, 460], zoom: 1.2, move: 1.6 },
  { id: 'talk', show: 3, at: [870, 380], zoom: 1.06, move: 1.6 },
  { id: 'bag', show: 4, at: [880, 380], zoom: 1.15, move: 1.6 },
  { id: 'packed', show: 5, at: [960, 380], zoom: 1.12, move: 1.6 },
  { id: 'ask', show: 5, at: [820, 380], zoom: 1.06, move: 1.2 },
  { id: 'gate', show: 6, at: [748, 380], zoom: 1.1, move: 1.6 },
  { id: 'done', show: 7, at: [986, 470], zoom: 1.12, move: 1.6 },
];
const SPLIT = new Set(['intro', 'sounds', 'polite', 'bag', 'packed', 'done']);
const START = frame([1100, 430], 1.06, false);

// ---- the take: one span over every step, the camera gliding between framings, photos crossfading as it goes ----
const ease = (id: string, target: string, channel: string, value: unknown, at: number, length: number) =>
  ({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, 'eio']], start: { at: r1(at * 100) / 100 }, length: Math.round(length * 1000) / 1000, by: 'hand' });
const clips: unknown[] = [];
let t = 0, shown = 0;
for (const v of VIEWS) {
  clips.push(ease(`cam-${v.id}`, 'camera', 'orbit', frame(v.at, v.zoom, SPLIT.has(v.id)), t, v.move));
  if (v.show !== shown) { clips.push(ease(`show-${v.id}`, 'stage', 'show', v.show, t + v.move * .18, v.move * .6)); shown = v.show; }
  // the board says the gate is changing as the camera arrives at it, and the change is done after
  if (v.id === 'gate') clips.push(ease('gate-change', 'stage', 'gate', .5, t + v.move * .65, v.move * .3));
  if (v.id === 'done') clips.push(ease('gate-done', 'stage', 'gate', 1, t, .2));
  t += v.move;
}
const length = Math.round(t * 1000) / 1000;

const scene = (id: string, title: string, start: number, end: number) => ({
  id, title, short: title, start, end, category: 'step', chapter: 'lesson',
  camera: { shot: '', angle: '', move: 'The camera\'s move into the step', transition: '' }, narration: [{ id: 'p1', pause: 'The learner works on this step.' }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});

// ---- the words ----
const audio = JSON.parse(await readFile(path.join(ASSETS, 'audio', 'audio.json'), 'utf8')) as Record<string, Line>;
const AGENT = 'Amy, check-in agent', YOU = 'You';
const lesson: LessonFile = {
  take: TAKE,
  chrome: 'immersive',
  deadline: { label: 'Boarding', at: '10:10' },
  theme: {
    canvas: '#E9EDF5', surface: '#FFFFFF', subtle: '#F3F5FA', border: '#DCE2EE', ink: '#16213E', ink2: '#505C78',
    teal: '#4A5BD4', 'teal-strong': '#3341B0', 'teal-soft': '#E9ECFC', blue: '#7C8CE0', amber: '#F2A33A', coral: '#E8604C', mint: '#2FA67A', 'mint-soft': '#E4F5EE',
  },
  assets: {
    ...Object.fromEntries(Object.keys(PHOTOS).flatMap(id => [[id, `photos/${id}.jpg`], [`${id}-depth`, `photos/${id}-depth.png`]])),
    'item-shoes': 'items/shoes.png', 'item-book': 'items/book.png', 'item-jacket': 'items/jacket.png', plane: 'items/plane.png',
  },
  audio,
  knobs: {
    shoes: { label: 'Trainers', stops: ['suitcase', 'carry-on'], drives: ['stage.shoes'], ms: 650 },
    book: { label: 'Book', stops: ['suitcase', 'carry-on'], drives: ['stage.book'], ms: 650 },
    jacket: { label: 'Jacket', stops: ['suitcase', 'carry-on'], drives: ['stage.jacket'], ms: 650 },
  },
  pins: {
    passport: { on: 'stage', anchor: 'passport', text: 'passport', tip: 'Your travel ID. “May I see your passport, please?”', hit: ['passport'], offset: [-30, -64] },
    boardingPass: { on: 'stage', anchor: 'boardingPass', text: 'boarding pass', tip: 'It lets you on the plane: your seat, your gate, the boarding time.', hit: ['boardingPass'], offset: [40, -104] },
    suitcase: { on: 'stage', anchor: 'suitcase', text: 'suitcase', tip: 'The big bag you check in. It travels in the hold.', hit: ['suitcase'], offset: [70, -70] },
    carryOn: { on: 'stage', anchor: 'carryOn', text: 'carry-on', tip: 'The small bag you take on the plane. In the UK it\'s usually called hand luggage.', hit: ['carryOn'], offset: [-70, -40] },
    scale: { on: 'stage', anchor: 'scale', text: 'scales', tip: 'They weigh your suitcase. The limit is often 23 kg.', hit: ['scale'], offset: [-70, 40] },
    board: { on: 'stage', anchor: 'board', text: 'departure board', tip: 'The screen that lists the flights: time, destination, gate and remarks.', hit: ['board'], offset: [-60, 52] },
    desk: { on: 'stage', anchor: 'desk', text: 'check-in desk', tip: 'Where you check in: show your passport, drop your bag, get your boarding pass.', hit: ['desk'], offset: [-40, -70] },
    limit: { on: 'stage', anchor: 'limit', text: 'Limit: 23 kg', tip: 'Many airlines allow 23 kg for a checked bag in economy. If your bag is heavier, you pay a fee.', hit: ['display'], offset: [40, 80] },
  },
  moves: {
    // the picture's slow sway while a step rests: the depth of each photo moves against itself
    drift: { drives: ['stage.drift'], keys: [[0, 0], [16, 1]], loop: true },
    // the Lisbon gate's letters flipping to B32
    flip: { drives: ['stage.flip'], keys: [[0, 0], [1.2, .5]], hold: true },
    // a jet climbing away past the gate's windows as the lesson ends
    takeoff: { drives: ['stage.takeoff'], keys: [[0, 0], [1.4, 0], [8.4, 1]], hold: true },
  },
  steps: [
    {
      id: 'intro', title: 'Your trip', move: VIEWS[0].move, layout: 'split', enter: ['drift'], clock: '09:35',
      card: { title: 'Check-in at the Airport', body: 'Your flight to **Lisbon** leaves **London Heathrow** at 10:40, and boarding starts at **10:10**. Learn the words, talk your way through check-in **in English**, and get to your gate in time.' },
      checklist: ['Find **6 things** at the check-in desk', 'Catch the **sounds** that trip people up', 'Talk to **Amy**, the check-in agent, then ask her your own questions', 'Catch a **gate change** in an announcement'],
    },
    {
      id: 'words', title: 'Vocabulary hunt', move: VIEWS[1].move, layout: 'lab', enter: ['drift'], clock: '09:37', points: 20,
      prompt: 'Find the passport.',
      pins: ['passport', 'boardingPass', 'suitcase', 'carryOn', 'scale', 'desk'],
      goal: { kind: 'find', items: [{ pin: 'passport', audio: 'w-passport' }, { pin: 'boardingPass', audio: 'w-boardingpass' }, { pin: 'suitcase', audio: 'w-suitcase' }, { pin: 'carryOn', audio: 'w-carryon' }, { pin: 'scale', audio: 'w-scale' }, { pin: 'desk', audio: 'w-desk' }] },
      passed: 'All six found! You\'ll hear these words at every check-in desk.',
    },
    {
      id: 'sounds', title: 'Sound check', move: VIEWS[2].move, layout: 'split', enter: ['drift'], clock: '09:40', points: 20,
      prompt: 'Six quick rounds: listen, then tap.',
      rounds: [
        { audio: 'w-departure', prompt: 'Which part of **departure** is strong?', chips: ['de', 'par', 'ture'], answer: 1, word: true, explain: 'de-**PAR**-ture: the middle is long and strong.' },
        { audio: 'w-luggage', prompt: 'Which part of **luggage** is strong?', chips: ['lug', 'gage'], answer: 0, word: true, explain: '**LUG**-idge: strong at the start; the end rhymes with “bridge”.' },
        { audio: 'w-aisle', prompt: 'Which part of **aisle** is silent?', chips: ['ai', 's', 'le'], answer: 1, word: true, explain: 'The **s** is silent: “aisle” sounds just like “I\'ll”.' },
        { audio: ['n-seat14', 'n-seat40'], prompt: 'Which seat did you hear?', chips: ['14C', '40C'], answer: [0, 1], explain: '**Fourteen** ends in a long “-teen”; **forty** ends in a short “-ty”.' },
        { audio: ['n-gate13', 'n-gate30'], prompt: 'Which gate did you hear?', chips: ['13', '30'], answer: [0, 1], explain: 'thir-**TEEN** ends long and strong; **THIR**-ty ends short.' },
        { audio: ['n-kg15', 'n-kg50'], prompt: 'How heavy is the bag?', chips: ['15 kg', '50 kg'], answer: [0, 1], explain: 'Listen to the end: fif**teen** is long, with an n; fif**ty** is short.' },
      ],
      goal: { kind: 'rounds' },
      passed: 'Sharp ears! Numbers like these are where travellers get lost.',
    },
    {
      id: 'polite', title: 'Make it polite', move: VIEWS[3].move, layout: 'split', enter: ['drift'], clock: '09:43', points: 20,
      prompt: 'Build the polite way to say it.',
      build: [
        { from: 'Give me an aisle seat.', tiles: ['Could', 'I', 'have', 'an', 'aisle', 'seat,', 'please?'], extra: ['give', 'me'], audio: 'y-seat', note: '“**Could I have…, please?**” asks; “**Give me…**” sounds like an order.' },
        { from: 'I want to check in.', tiles: ['I\'d', 'like', 'to', 'check', 'in,', 'please.'], extra: ['want'], audio: 'p-checkin', note: '**I\'d like** is softer than **I want**.' },
        { from: 'I want to take something out.', tiles: ['Can', 'I', 'take', 'something', 'out?'], extra: ['want', 'to'], audio: 'y-takeout', note: '**Can I…?** asks for permission; **I want to…** just tells.' },
      ],
      goal: { kind: 'build' },
      passed: 'Polite and clear. Amy will be glad to help.',
    },
    {
      id: 'talk', title: 'At the desk', move: VIEWS[4].move, layout: 'lab', enter: ['drift'], clock: '09:46', points: 20,
      prompt: 'Listen to Amy, then choose and say your lines.',
      speaker: { on: 'stage', anchor: 'agent', side: 'left', below: 'chin' },
      dialogue: [
        { audio: 'a-hello', who: AGENT, mood: 'warm' },
        { audio: 'y-hello', who: YOU, you: true, choose: [
          { label: 'Good morning. I\'m flying to Lisbon.', audio: 'y-hello', reply: 'a-passport', mood: 'warm', note: 'Friendly and complete: a greeting and a whole sentence.', points: 15 },
          { label: 'Lisbon.', audio: 'y-lisbon-short', reply: 'a-passport-cool', mood: 'neutral', note: 'Short answers are fine, but greet her back first: “Good morning. I\'m flying to Lisbon.”' },
        ] },
        { audio: 'a-passport', who: AGENT, mood: 'warm' },
        { audio: 'y-passport', who: YOU, you: true, choose: [
          { label: 'Here you are.', audio: 'y-passport', reply: 'a-seat', mood: 'warm', note: '**Here you are**: the polite way to hand something over.', points: 15 },
          { label: 'Take it.', audio: 'y-take', reply: 'a-seat-cool', mood: 'cool', note: '“Take it” sounds rude. Say “**Here you are.**”' },
        ] },
        { audio: 'a-seat', who: AGENT, mood: 'warm' },
        { audio: 'y-seat', who: YOU, you: true, choose: [
          { label: 'Aisle seat', audio: 'y-seat', reply: 'a-seat-ok', mood: 'warm', note: '**Could I have…, please?**: a polite request.', sets: { seat: '14C' }, points: 15 },
          { label: 'Window seat', audio: 'y-seat-window', reply: 'a-seat-window', mood: 'warm', note: '**Could I have…, please?**: a polite request.', sets: { seat: '14A' }, points: 15 },
        ] },
        { audio: 'a-seat-ok', who: AGENT, mood: 'warm' },
      ],
      goal: { kind: 'dialogue' },
      sets: { seat: '14C' },
      passed: 'Seat {seat}. Now your bag.',
    },
    {
      id: 'bag', title: 'Bag on the scales', move: VIEWS[5].move, layout: 'split', enter: ['drift'], clock: '09:49', points: 30,
      speaker: { on: 'stage', anchor: 'platform', side: 'on' },
      say: [{ audio: 'a-scale', who: AGENT }, { audio: 'a-over', who: AGENT, mood: 'neutral' }, { audio: 'y-takeout', who: YOU, you: true }],
      pins: ['limit'],
      prompt: 'Your suitcase is over the limit. Tap things to move them to your carry-on until it weighs 23 kg or less.',
      pack: { from: 'Suitcase', to: 'Carry-on', at: { on: 'stage', anchor: 'bag' }, fee: '£65', items: [{ knob: 'shoes', label: 'Trainers', img: 'item-shoes' }, { knob: 'book', label: 'Book', img: 'item-book' }, { knob: 'jacket', label: 'Jacket', img: 'item-jacket' }] },
      goal: { kind: 'total', start: 24.6, parts: { shoes: .9, book: .8, jacket: .7 }, atMost: 23, unit: 'kg', label: 'Suitcase' },
      passSay: [{ audio: 'a-under', who: AGENT, mood: 'warm' }],
      sets: { bag: '{total} kg' },
      passed: 'Nicely done! Amy tags your bag for Lisbon.',
    },
    {
      id: 'packed', title: 'Security question', move: VIEWS[6].move, layout: 'split', enter: ['drift'], clock: '09:52', points: 20,
      speaker: { on: 'stage', anchor: 'agent', side: 'left', below: 'chin' },
      say: [{ audio: 'a-packed', who: AGENT }],
      prompt: 'Amy asks: “Did you pack your bag yourself?” Choose your answer.',
      goal: {
        kind: 'choice', options: ['Yes, I packed it myself.', 'Yes, I did it.', 'Yes, I packed myself.'], answer: 'Yes, I packed it myself.',
        explain: {
          'Yes, I packed it myself.': 'Clear and complete. “Yes, I did” is fine too.',
          'Yes, I did it.': 'Close! Drop the “it”: the short answer is just “Yes, I did”.',
          'Yes, I packed myself.': 'Careful: that sounds as if you packed yourself into the bag! Say “I packed it myself.”',
        },
      },
      passSay: [{ audio: 'y-packed', who: YOU, you: true }, { audio: 'a-pass', who: AGENT, mood: 'warm', fx: 'print' }],
      sets: { boarding: '10:10' },
      passed: 'Exactly right.',
    },
    {
      id: 'ask', title: 'Ask Amy', move: VIEWS[7].move, layout: 'lab', enter: ['drift'], clock: '09:55', points: 30,
      prompt: 'Ask Amy, in your own words, when boarding starts and how to get to your gate.',
      speaker: { on: 'stage', anchor: 'agent', side: 'left', below: 'chin' },
      talk: {
        who: AGENT,
        persona: 'Amy, a friendly check-in agent for Bluebird Air at London Heathrow Terminal 5. She speaks warm, clear British English, and keeps it simple for a learner of English.',
        situation: 'The traveller has just checked in for Bluebird flight 2490 to Lisbon: passport checked, seat chosen, bag sent, boarding pass printed. They may ask a few questions before they go.',
        facts: 'Flight BB 2490 to Lisbon leaves at 10:40 and is on time. Boarding starts at 10:10 at gate B23. To get there: go through security on the left of the check-in hall, then follow the signs for the B gates and take the shuttle train: about ten minutes in all. Security is quiet this morning. There is time, but the traveller should go through security now. There are cafés and shops after security. Liquids in hand luggage must be 100 ml or less each, in one clear bag. It is about 09:55 now.',
        goals: [{ id: 'boarding', text: 'Ask when boarding starts' }, { id: 'gate', text: 'Ask how to get to your gate' }],
        opening: 'a-anything',
        suggestions: ['What time does…?', 'How do I get to…?', 'Is the flight on time?', 'Where can I get a coffee?'],
        maxTurns: 8,
      },
      goal: { kind: 'talk' },
      passed: 'Well asked! Boarding at 10:10, gate B23.',
    },
    {
      id: 'gate', title: 'Gate change!', move: VIEWS[8].move, layout: 'lab', enter: ['drift'], clock: '10:01', points: 30, confetti: true,
      speaker: { on: 'stage', anchor: 'strip', side: 'on' },
      say: [{ audio: 'an-gate', who: 'Announcement', hidden: true }],
      prompt: 'Listen to the announcement. Which gate do you go to now?',
      goal: {
        kind: 'choice', options: ['B23', 'B32', 'C32'], answer: 'B32',
        explain: {
          B23: 'That\'s the old gate: you hear “not gate B23”.',
          B32: 'Gate B thirty-two, said twice.',
          C32: 'Listen for the letter: it\'s B as in Bravo, not C.',
        },
      },
      onPass: ['flip'],
      sets: { gate: 'B32' },
      passed: 'Right!',
    },
    {
      id: 'done', title: 'Ready to board', move: VIEWS[9].move, layout: 'split', enter: ['drift', 'takeoff'], clock: '10:06', celebrate: true, confetti: true,
      card: { title: 'You made it, in English!', body: '**{score} points**, and your best run was **{best}** right in a row.' },
      checklist: ['Named **6 things** at the check-in desk', 'Heard stress, silent letters and **14 vs 40**', 'Made requests **polite**: “Could I have…?”', 'Talked to Amy, then asked her **your own questions**', 'Caught a **gate change** in an announcement'],
      ticket: {
        title: 'Boarding pass', from: ['LHR', 'London'], to: ['LIS', 'Lisbon'], stamp: 'Ready to board',
        fields: [{ label: 'Passenger', value: 'You' }, { label: 'Flight', value: 'BB 2490' }, { label: 'Seat', fact: 'seat' }, { label: 'Gate', fact: 'gate', was: 'B23' }, { label: 'Boarding', fact: 'boarding' }, { label: 'Bag', fact: 'bag' }],
      },
      cta: { label: 'Next lesson: At the hotel', id: 'next-lesson' },
      end: true,
    },
  ],
};

// ---- the board, its stage part, the take, lesson.json ----
let at = 0;
const scenes = lesson.steps.map(s => { const sc = scene(s.id, s.title!, Math.round(at * 1000) / 1000, Math.round((at + (s.move ?? 1.6)) * 1000) / 1000); at += s.move ?? 1.6; return sc; });
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Check-in at the Airport', kind: 'lesson', kicker: 'Interactive lesson · English for Travel',
  lede: 'The e-learning showcase for languages: check-in at the airport, learnt by doing it (showcases/english/lesson-plan.md).',
  duration: length, legend: [], categories: { step: { label: 'Step', color: '#4A5BD4' } },
  chapters: [{ id: 'lesson', name: 'Lesson', title: 'Check-in at the Airport' }], scenes,
}) as unknown as StoryboardDoc);
await mkdir(path.join(projectDir(ID), 'parts', 'airport'), { recursive: true });
await copyFile(path.join(HERE, 'airport.js'), path.join(projectDir(ID), 'parts', 'airport', 'airport.js'));
const motion = {
  version: 1, look: { library: 'optical-daylight', version: 'v1', dim: '3d' },
  components: {
    airport: {
      about: 'The airport lesson\'s stage: its generated photos on a plane, crossfading, pushed out by their depth; the scale\'s display and the departure board drawn over them in code. Anchors: passport, boardingPass, suitcase, carryOn, scale, board, agent (the desk); display, limit (the scale); plane (the hall); departures (the board); jet (the gate).',
      size: [W, H], params: {},
      channels: {
        show: { kind: 'number', default: 0, about: 'which photo, in the lesson\'s order (0 hall, 1 desk, 2 hall, 3 agent, 4 scale, 5 agent, 6 board, 7 gate); between two, both crossfading' },
        shoes: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 in the carry-on (the scale reads 0.9 kg less)' },
        book: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 in the carry-on (0.8 kg)' },
        jacket: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 in the carry-on (0.7 kg)' },
        gate: { kind: 'progress', default: 0, about: 'the board\'s Lisbon row: 0 on time at B23, .5 its gate changing, 1 at B32' },
        flip: { kind: 'progress', default: 0, about: 'added to gate: the lesson\'s move flipping it to B32' },
        drift: { kind: 'progress', default: 0, about: '0 → 1 a slow sway of the picture (a move of the lesson\'s own)' },
        takeoff: { kind: 'progress', default: 0, about: '0 → 1 a jet climbing across the gate\'s windows (a move of the lesson\'s own)' },
      },
      code: { file: 'parts/airport/airport.js' }, made: { by: 'hand', at: Date.now() },
    },
  },
  sequences: {
    [TAKE]: {
      scene: 'intro', span: lesson.steps.map(s => s.id), length, dim: '3d',
      instances: [
        { id: 'camera', type: 'camera', about: 'One camera over the photos: each step framed on its photo, gliding to the next.', at: { x: 0, y: 0, z: 0 }, params: { orbit: START } },
        { id: 'stage', type: 'airport', about: 'The airport\'s photos, one at a time.', at: { x: 0, y: SY, z: 0 }, params: {} },
      ],
      clips,
    },
  },
  play: Object.fromEntries(lesson.steps.map(s => [s.id, TAKE])),
} as unknown as MotionDoc;
await writeMotion(ID, motion);
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`${again ? 'laid out' : 'made'} ${ID}: ${lesson.steps.length} steps, ${length} s, photos ${ORDER.join(' → ')}`);
