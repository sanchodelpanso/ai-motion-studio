// The airport lesson's board, version 4 (showcases/english/lesson-plan.md "Version 4"): the illustrated terminal
// (airport.js: four layered scenes, Amy's drawn states) under the editorial chrome (src/lesson/editorial.ts). This
// lays out the camera's framing of each step, the moves between them (the take), and the ten steps' words, and copies
// the stage part in. Supersedes ../make-board.ts (version 3). The pictures are made by gen.sh and prep.py.
//   node --import tsx showcases/english/v4/make-board.ts
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LessonFile } from '../../../src/lesson/build.ts';
import type { Line } from '../../../src/lesson/types.ts';
import type { MotionDoc } from '../../../src/mg/types.ts';
import type { StoryboardDoc } from '../../../src/storyboard/types.ts';
import { projectDir, writeMotion } from '../../../tools/motion/store.ts';
import { updateStoryboard } from '../../../tools/storyboard-store.ts';

const ID = 'check-in-at-the-airport', TAKE = 'airport@lesson';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..', '..');
const ASSETS = path.join(ROOT, 'scenes', 'assets', ID);

// ---- the camera: the home view (airport.js places everything from it), and each step's framing near it ----
const SY = 3000, D0 = 1511.5, FOV = 30;
/** Moved x, y px from home (the picture's px), `near` times as close, turned `yaw`°. */
const view = (x = 0, y = 0, near = 1, yaw = 0) => [x, SY - y, 0, yaw, 0, Math.round(D0 / near * 10) / 10, FOV];
interface StepView { id: string; orbit: number[]; queue: number; board: number; move: number }
const VIEWS: StepView[] = [
  { id: 'intro', orbit: view(-14, 0, .985), queue: 1, board: 0, move: 1.6 },
  { id: 'desk', orbit: view(0, 0, 1), queue: 0, board: 0, move: 1.6 },
  { id: 'listen', orbit: view(0, 4, 1.005), queue: 0, board: 0, move: 1.4 },
  { id: 'polite', orbit: view(34, 4, 1.045, 4), queue: 0, board: 1, move: 1.4 },
  { id: 'seat', orbit: view(24, -16, 1.075), queue: 0, board: 1, move: 1.4 },
  { id: 'bag', orbit: view(0, 0, 1), queue: 0, board: 1, move: 1.4 },
  { id: 'security', orbit: view(12, -8, 1.035), queue: 0, board: 1, move: 1.4 },
  { id: 'ask', orbit: view(18, -4, 1.055), queue: 0, board: 1, move: 1.4 },
  { id: 'update', orbit: view(0, 0, 1), queue: 0, board: 2, move: 1.4 },
  { id: 'done', orbit: view(0, 0, 1), queue: 0, board: 2, move: 1.4 },
];
const START = view(-60, 0, .97);
const r2 = (n: number) => Math.round(n * 100) / 100;
const ease = (id: string, target: string, channel: string, value: unknown, at: number, length: number, how = 'eio') =>
  ({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, how]], start: { at: r2(at) }, length: Math.round(length * 1000) / 1000, by: 'hand' });
const clips: unknown[] = [];
let t = 0, shown = 0, queue = 1, board = 0;
VIEWS.forEach((v, i) => {
  clips.push(ease(`cam-${v.id}`, 'camera', 'orbit', v.orbit, t, v.move));
  if (i !== shown) { clips.push(ease(`show-${v.id}`, 'stage', 'show', i, t + v.move * .12, v.move * .5, 'linear')); shown = i; }
  if (v.queue !== queue) { clips.push(ease(`queue-${v.id}`, 'stage', 'queue', v.queue, t, v.move * .7)); queue = v.queue; }
  if (v.board !== board) { clips.push(ease(`board-${v.id}`, 'stage', 'board', v.board, t + (v.id === 'polite' ? v.move * .5 : 0), .1)); board = v.board; }
  t += v.move;
});
const length = Math.round(t * 1000) / 1000;
const move = (id: string) => VIEWS.find(v => v.id === id)!.move;

// ---- the words ----
const audio = JSON.parse(await readFile(path.join(ASSETS, 'audio', 'audio.json'), 'utf8')) as Record<string, Line>;
const GOOD = 'Yes, I packed it myself, and no liquids over 100 ml.', SLIP = 'Yes, I packed myself.', FRIEND = 'No, my friend packed it for me.';
const WINDOW = 'Could I possibly have a window seat?';
const art = ['desk', 'scale', 'concourse', 'gate'].map(n => [n, `art/${n}.jpg`] as const);
const sprites = ['scale-front', 'scale-near', 'counter', 'passenger', 'stanchion', 'passport', 'suitcase', 'traveller', 'item-shoes', 'item-book', 'item-jacket', 'item-bottle',
  ...['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain'].map(s => `amy-${s}`), ...['welcome', 'wave', 'listen', 'skeptic', 'explain'].map(s => `amy-${s}-blink`)].map(n => [n, `art/${n}.webp`] as const);

const lesson: LessonFile = {
  take: TAKE,
  chrome: 'editorial',
  free: true,
  ambience: { file: 'audio/terminal.m4a', volume: .3 },
  editorial: {
    route: ['LHR', 'LIS'],
    agent: 'Amy · Check-in agent',
    states: ['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain'],
    // the learner's speech checked by an engine on their own device only (no voice leaves it)
    speech: 'device',
    end: { title: 'Demo completed', text: 'You checked in for Lisbon, in English. You can open any step again from the menu, top left.' },
    pass: {
      title: 'LHR → LIS · BA502', flight: 'BA502', to: 'Lisbon', seatWas: '14B (Middle)', seatNew: '14A (Window)', stamp: 'Cleared to board',
      goals: [
        { text: 'Request a Window Seat', fact: 'seat', icon: 'window' },
        { text: 'Pass 23 kg Scale Check', fact: 'fee', icon: 'scales' },
        { text: 'Confirm Gate 14', fact: 'confirmed', icon: 'door' },
      ],
    },
  },
  assets: Object.fromEntries([...art, ...sprites]),
  audio: {},
  knobs: {
    shoes: { label: 'Trainers', stops: ['suitcase', 'carry-on'], drives: ['stage.shoes'], ms: 650, sound: 'none' },
    book: { label: 'Hardback book', stops: ['suitcase', 'carry-on'], drives: ['stage.book'], ms: 650, sound: 'none' },
    jacket: { label: 'Winter jacket', stops: ['suitcase', 'worn'], drives: ['stage.jacket'], ms: 650, sound: 'none' },
    bottle: { label: 'Water bottle (500 ml)', stops: ['suitcase', 'carry-on'], drives: ['stage.bottle'], ms: 650, sound: 'none' },
  },
  pins: {
    suitcase: { on: 'stage', anchor: 'suitcase', text: 'suitcase', hit: ['suitcase'], offset: [-20, -70] },
    tag: { on: 'stage', anchor: 'tag', text: 'luggage tag', hit: ['tag'], offset: [-10, -74] },
  },
  moves: { drift: { drives: ['stage.drift'], keys: [[0, 0], [16, 1]], loop: true } },
  steps: [
    {
      id: 'intro', title: 'Check-in Queue', move: move('intro'), layout: 'lab', enter: ['drift'],
      ed: { kind: 'queue', chip: 'BA502 · 10:10', amy: 'welcome', say: [{ audio: 'a-01-next', amy: 'wave' }], cta: { label: 'Step up to the counter' }, fine: 'Yellow means it’s your turn' },
    },
    {
      id: 'desk', title: 'Counter Essentials', move: move('desk'), layout: 'lab', enter: ['drift'], goal: { kind: 'flow' },
      ed: {
        kind: 'speak', cta: { label: 'Speak your response', kind: 'speak' }, said: 'said-fly',
        say: [{ audio: 'a-02-where' }],
        phrase: { audio: 'm-fly', rec: 'fly', stress: [{ word: 'Lisbon.', mark: 'LIS-bon' }, { word: 'passport.', mark: 'PASS-port', tone: 'navy' }], curve: [.05, .1, .55, .4, .95, .7, .1, .05, .3, .85, .5] },
        reply: { audio: 'a-02-thanks', amy: 'nod' },
        props: [{ pin: 'passport', word: 'w-passport' }, { pin: 'boardingPass', word: 'w-boardingpass' }, { pin: 'suitcase', word: 'w-suitcase' }, { pin: 'tag', word: 'w-tag' }],
      },
      passed: '',
    },
    {
      id: 'listen', title: 'Gate & Audio Check', move: move('listen'), layout: 'lab', enter: ['drift'], goal: { kind: 'flow' },
      ed: {
        kind: 'board', label: 'Terminal 5 announcement', audio: 'pa-03', cta: { label: 'Continue' },
        pairs: [
          { a: { label: 'BA502', say: 'five-oh-two', audio: 'n-502' }, b: { label: 'BA520', say: 'five-twenty', audio: 'n-520' } },
          { a: { label: '14', say: 'four-TEEN', audio: 'n-14' }, b: { label: '40', say: 'FOR-ty', audio: 'n-40' } },
        ],
        row: {
          q: 'Which flight did you hear? **Tap its row on the board.**', answer: 'BA502', tap: 'Tap the flight you heard', rows: ['BA458', 'BA502', 'BA834', 'BA520', 'BA552'],
          wrong: { BA520: 'That’s BA520: **five-twenty**. Listen again: five-**oh**-two.' },
          explain: '**Five-oh-two**: in flight numbers, 0 is said “oh”.',
        },
        questions: [{ q: 'And which gate?', chips: ['Gate 14', 'Gate 40'], answer: 0, explain: '**Four-TEEN**: a long “-teen”, stressed at the end.', wrong: 'Listen again: four-**TEEN**, or **FOR**-ty?' }],
      },
      passed: 'BA502 to Lisbon, gate 14.',
    },
    {
      id: 'polite', title: 'Polite Requests', move: move('polite'), layout: 'lab', enter: ['drift'], goal: { kind: 'flow' },
      ed: {
        kind: 'build', title: 'Make it polite', amy: 'listen', cta: { label: 'Continue' },
        blunt: { label: 'Try blunt version', audio: 'y-blunt', react: { audio: 'a-04-icy', amy: 'skeptic' }, note: 'She’ll help, but not warmly: “Give me…” sounds like an order.' },
        sentences: [
          { from: 'Give me a window seat.', tiles: ['Could', 'I', 'possibly', 'have', 'a', 'window', 'seat?'], extra: ['give', 'me'], audio: 'y-window', note: '**Could I possibly…?** asks gently. “Give me…” sounds like an order.', use: 'at the desk' },
          { from: 'I want to put things in my carry-on.', tiles: ['Could', 'I', 'move', 'a', 'few', 'things', 'to', 'my', 'carry-on?'], extra: ['want'], audio: 'y-move', note: '**Could I…?** asks for permission. “I want…” just tells.', use: 'at the scales' },
          { from: 'Tell me the boarding time.', tiles: ['Could', 'you', 'tell', 'me', 'what', 'time', 'boarding', 'starts?'], extra: ['does'], audio: 'y-boarding', bracket: [4, 7], rule: 'Inside **Could you tell me […]**, use statement order: “what time boarding **starts**”, no “does”.', use: 'before you leave the desk' },
        ],
        softer: 'Even softer: “**Would it be possible to** move a few things to my carry-on?”',
      },
      passed: 'Three polite requests, ready for Amy.',
    },
    {
      id: 'seat', title: 'At the Desk', move: move('seat'), layout: 'lab', enter: ['drift'], goal: { kind: 'flow' },
      sets: { seat: '14A', seatNote: 'Window', 'said-window': WINDOW },
      ed: {
        kind: 'request', amy: 'check', bubble: [560, 128, 502], cta: { label: 'Speak your request', kind: 'speak', then: 'Change seat' }, said: 'said-window',
        say: [{ audio: 'a-05-hello', amy: 'check', gloss: [{ words: 'at the moment.', text: 'right now (softens bad news)' }] }],
        phrase: { audio: 'm-window', rec: 'window', stress: [{ word: 'possibly', mark: 'POSS-ibly' }, { word: 'window', mark: 'WIN-dow', tone: 'navy' }], curve: [.02, .05, .12, .3, .28, .1, .4, .9, .7, .2] },
        reply: { audio: 'a-05-yes', hl: ['14A'], amy: 'check' }, brisk: { audio: 'a-05-brisk', hl: ['14A'], amy: 'skeptic' },
        sets: { seat: '14A', seatNote: 'Window' },
      },
      passed: 'Window seat **14A** is yours.',
    },
    {
      id: 'bag', title: 'Bag on the Scales', move: move('bag'), layout: 'lab', enter: ['drift'],
      goal: { kind: 'total', start: 24.6, parts: { shoes: .9, book: .8, jacket: .7, bottle: .6 }, atMost: 23, unit: 'kg', label: 'Suitcase' },
      sets: { fee: 'saved' },
      ed: {
        kind: 'repack', cta: { label: 'Continue' }, bubble: [524, 112, 290],
        say: [{ audio: 'a-06-over', warn: ['£60'], amy: 'explain' }],
        phrase: { audio: 'y-move', rec: 'move' }, reply: { audio: 'a-06-goahead' },
        under: { audio: 'a-06-under', hl: ['within the limit'], amy: 'explain' },
        weight: 24.6, limit: 23, fee: '£60',
        things: [
          { knob: 'shoes', label: 'Trainers', kg: .9 }, { knob: 'book', label: 'Hardback book', kg: .8 },
          { knob: 'jacket', label: 'Winter jacket', kg: .7, done: 'Jacket (worn)' },
          { knob: 'bottle', label: 'Water bottle', kg: .6, flag: '500 ml: over 100 ml limit', fact: { bottle: 'carry-on' }, say: { audio: 'a-06-liquid', warn: ['100 ml'], amy: 'skeptic' } },
        ],
        vocab: [{ text: 'over the limit', audio: 'v-over', when: 'over' }, { text: 'excess fee', audio: 'v-fee', when: 'over' }, { text: 'within the limit', audio: 'v-within', when: 'under' }],
      },
      passed: 'Within the limit: no excess fee.',
    },
    {
      id: 'security', title: 'Security Question', move: move('security'), layout: 'lab', enter: ['drift'],
      goal: { kind: 'choice', options: [SLIP, GOOD, FRIEND], answer: GOOD, explain: { [SLIP]: '', [GOOD]: '', [FRIEND]: '' } },
      retry: { other: '' },
      ed: {
        kind: 'reply', amy: 'listen', cta: { label: 'Continue' }, bubble: [534, 100, 528],
        say: [{ audio: 'a-07-ask', warn: ['100 ml?'], amy: 'skeptic' }],
        task: 'Choose the best answer, then say it',
        replies: [
          { text: SLIP, react: { audio: 'a-07-joke' }, better: 'Yes, I packed it myself.', why: '“I packed **myself**” means you were in the suitcase! Say “I packed **it** myself.”' },
          { text: GOOD, react: { audio: 'a-07-ok' }, why: 'Both questions answered: who packed, and no large liquids.' },
          { text: FRIEND, react: { audio: 'a-07-friend' }, why: 'An honest answer, so Amy has to ask more. In this story you packed the bag yourself: choose that answer.' },
        ],
        callback: { fact: 'bottle', is: 'carry-on', line: { audio: 'a-07-bottle', warn: ['500 ml bottle'] }, note: 'At the scales you moved the 500 ml bottle to your carry-on. Liquids over 100 ml can’t go through security.', sets: { bottle: 'taken' } },
      },
      passed: 'Both questions answered.',
    },
    {
      id: 'ask', title: 'Ask Amy', move: move('ask'), layout: 'lab', enter: ['drift'], goal: { kind: 'talk' },
      sets: { boarding: '10:10', gate: '14', directions: 'Left past security', 'said-gate': 'Could you tell me how to get to Gate 14?' },
      talk: {
        who: 'Amy, check-in agent',
        persona: 'Amy, a friendly check-in agent at London Heathrow Terminal 5. She speaks warm, clear British English, and keeps it simple for a learner of English.',
        situation: 'The traveller has just checked in for flight BA502 to Lisbon: passport checked, window seat 14A, bag checked in. They may ask a few questions before they go.',
        facts: 'Flight BA502 to Lisbon is on time. Boarding starts at 10:10, at gate 14. To get to gate 14: go through security, then turn left; it is about a ten-minute walk. It is about 09:50 now, so the traveller should go through security soon. There is a coffee bar just after security, on the right. Liquids in hand luggage (the carry-on) must be 100 ml or less each, in one clear bag.',
        goals: [
          { id: 'boarding', text: 'The boarding time', sets: { boarding: '10:10' }, model: 'Could you tell me what time boarding starts?', answer: 'Boarding starts at ten past ten, so you’ve got about twenty minutes.' },
          { id: 'gate', text: 'The way to your gate', sets: { gate: '14', directions: 'Left past security' }, model: 'Could you tell me how to get to Gate 14?', answer: 'Gate 14: go through security, and it’s on your left.' },
          { id: 'coffee', text: 'Bonus: a coffee', bonus: true, model: 'Is there somewhere I can get a coffee?', answer: 'Yes, there’s a coffee bar just after security, on the right.' },
        ],
        opening: 'a-08-open', maxTurns: 12,
      },
      ed: {
        kind: 'ask', cta: { label: 'Continue' }, bubble: [664, 104, 398],
        asks: [
          { id: 'boarding', keys: ['tell me', 'what time', 'boarding'], audio: 'y-boarding', answer: { audio: 'a-08-time', hl: ['10:10,'] } },
          { id: 'gate', keys: ['tell me', 'how to get', 'Gate 14'], audio: 'y-gate', answer: { audio: 'a-08-gate', hl: ['Gate 14:', 'on your left.'], amy: 'explain' }, pins: ['security', 'gate'] },
          { id: 'coffee', keys: ['somewhere', 'coffee'], audio: 'y-coffee', answer: { audio: 'a-08-coffee', hl: ['on the right.'], amy: 'explain' }, pins: ['security', 'coffee'] },
        ],
        map: { title: 'Terminal 5 concourse', places: [{ id: 'security', label: 'Security', at: [.387, .546] }, { id: 'gate', label: 'Gate 14', at: [.655, .25], note: 'on your left' }, { id: 'coffee', label: 'Coffee', at: [.655, .73], note: 'on the right' }] },
        fillers: ['Let me check', 'Good question', 'One moment', 'Let me see'],
      },
      passed: '',
    },
    {
      id: 'update', title: 'Final Boarding Call', move: move('update'), layout: 'lab', enter: ['drift'], goal: { kind: 'flow' }, sets: { confirmed: 'yes' },
      ed: {
        kind: 'call', label: 'Selective listening', audio: 'pa-09', cta: { label: 'Proceed to Gate 14' },
        key: ['flight BA502 to Lisbon:', '10:10', 'gate 14,', 'on the left'], dim: ['Flight BA520 to Lyon will now depart from gate 40.'],
        drill: { label: 'Time drill', text: '10:10 = ten past ten', audio: 'n-1010' },
        questions: [
          { q: 'Is the gate change for your flight?', chips: ['Yes: Gate 40', 'No: still Gate 14'], answer: 1, explain: 'The change is for **BA520 to Lyon**. Yours is **BA502**: gate 14.', wrong: 'Listen again: which flight moves to gate 40?' },
          { q: '“Ten past ten” means…', chips: ['09:50', '10:10'], answer: 1, explain: '“Ten **past** ten” is 10:10. “Ten **to** ten” would be 9:50.', wrong: '“Past” means after the hour: ten minutes after ten.' },
          { q: 'After security, gate 14 is on the…', chips: ['Left', 'Right'], answer: 0, explain: 'Through security, then **left**, just as Amy said.', wrong: 'Listen to the very end: “on the… after security”.' },
        ],
      },
      passed: '',
    },
    {
      id: 'done', title: 'Ready to Board', move: move('done'), layout: 'lab', enter: ['drift'], end: true,
      ed: {
        kind: 'recap', title: 'Spoken performance & retention recap', cta: { label: 'Download Boarding Pass', kind: 'act' },
        phrases: [
          { text: 'I’m flying to Lisbon. Here is my passport.', audio: 'm-fly', rec: 'fly', fact: 'said-fly' },
          { text: WINDOW, audio: 'm-window', rec: 'window', fact: 'said-window' },
          { text: 'Yes, I packed it myself.', audio: 'm-packed', rec: 'packed' },
        ],
        save: { label: 'Save 5 phrases to review', phrases: ['I’m flying to Lisbon. Here is my passport.', WINDOW, 'Could I move a few things to my carry-on?', 'Yes, I packed it myself.', 'Could you tell me what time boarding starts?'] },
        again: 'Practise again',
      },
      cta: { label: 'Done', id: 'next-lesson' },
    },
  ],
};
// the lines the steps use, and no others (an unused file would load with the lesson all the same)
const used = new Set(JSON.stringify(lesson.steps).match(/"(?:a|m|n|v|w|y|pa)-[a-z0-9-]+"/g)?.map(s => s.slice(1, -1)));
for (const id of [...used].sort()) if (audio[id]) lesson.audio![id] = audio[id];

// ---- the board, its stage part, the take, lesson.json ----
const scene = (id: string, title: string, start: number, end: number) => ({
  id, title, short: title, start, end, category: 'step', chapter: 'lesson',
  camera: { shot: '', angle: '', move: 'The camera\'s move into the step', transition: '' }, narration: [{ id: 'p1', pause: 'The learner works on this step.' }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});
let at = 0;
const scenes = lesson.steps.map(s => { const sc = scene(s.id, s.title!, Math.round(at * 1000) / 1000, Math.round((at + (s.move ?? 1.6)) * 1000) / 1000); at += s.move ?? 1.6; return sc; });
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Check-in at the Airport', kind: 'lesson', kicker: 'Interactive lesson · English for Travel',
  lede: 'The e-learning showcase for languages: check-in at the airport, learnt by doing it, in an illustrated editorial travel world (showcases/english/lesson-plan.md).',
  duration: length, legend: [], categories: { step: { label: 'Step', color: '#6E9B7B' } },
  chapters: [{ id: 'lesson', name: 'Lesson', title: 'Check-in at the Airport' }], scenes,
}) as unknown as StoryboardDoc);
await mkdir(path.join(projectDir(ID), 'parts', 'airport'), { recursive: true });
await copyFile(path.join(HERE, 'airport.js'), path.join(projectDir(ID), 'parts', 'airport', 'airport.js'));
await rm(path.join(projectDir(ID), 'takes', TAKE, 'clips'), { recursive: true, force: true });
const ch = (about: string, kind: 'number' | 'progress' = 'progress', d = 0) => ({ kind, default: d, about });
const motion = {
  version: 1, look: { library: 'optical-daylight', version: 'v1', dim: '3d' },
  components: {
    airport: {
      about: 'The airport lesson\'s stage, version 4: an illustrated terminal in layers (the desk, the scales, the concourse, the gate), Amy as a rig of drawn states, every word and number drawn in code. Anchors: suitcase, tag, monitor (the desk); display, hang, holdall, case, bottleSpot (the scales); board, gateSign, row-<flight> (the concourse); jet, door (the gate); amy, amyFace, amyMouth.',
      size: [1440, 810], params: {},
      channels: {
        show: ch('which step\'s scene, in the lesson\'s order (0 … 9); between two different ones, a dip through paper', 'number'),
        amy: ch('Amy\'s state: 0 welcome, 1 wave, 2 listen, 3 check, 4 skeptic, 5 nod, 6 explain', 'number'),
        queue: ch('1 the queue\'s things there (the post, the passenger ahead) → 0 gone', 'progress', 1),
        shoes: ch('0 in the suitcase → 1 in the carry-on (0.9 kg)'), book: ch('0 in the suitcase → 1 in the carry-on (0.8 kg)'),
        jacket: ch('0 in the suitcase → 1 worn (0.7 kg)'), bottle: ch('0 in the suitcase → 1 in the carry-on (0.6 kg)'),
        unit: ch('the display: 0 kilos, 1 pounds'), held: ch('the thing being dragged (1 shoes, 2 book, 3 jacket, 4 bottle; 0 none)', 'number'),
        board: ch('the departures board: 0 Lisbon\'s gate not shown, 1 shown, 2 at 10:05, 3 Lyon\'s gate changed to 40', 'number'),
        boardStep: ch('added to board: a gate flipping in'), lit: ch('1 the Lisbon row lit'),
        drift: ch('0 → 1 a slow sway while a step rests'),
      },
      code: { file: 'parts/airport/airport.js' }, made: { by: 'hand', at: Date.now() },
    },
  },
  sequences: {
    [TAKE]: {
      scene: 'intro', span: lesson.steps.map(s => s.id), length, dim: '3d',
      instances: [
        { id: 'camera', type: 'camera', about: 'One camera in front of the illustrated terminal: each step framed near the home view, gliding to the next.', at: { x: 0, y: 0, z: 0 }, params: { orbit: START } },
        { id: 'stage', type: 'airport', about: 'The terminal, one scene at a time.', at: { x: 0, y: SY, z: 0 }, params: {} },
      ],
      clips,
    },
  },
  play: Object.fromEntries(lesson.steps.map(s => [s.id, TAKE])),
} as unknown as MotionDoc;
await writeMotion(ID, motion);
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out ${ID}: ${lesson.steps.length} steps, ${length} s, ${Object.keys(lesson.audio!).length} lines`);
