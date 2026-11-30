// SUPERSEDED (2026-11-30) by v4/make-board.ts: running this puts version 3 back over the board. Do not.
// The English lesson's board, check-in-at-the-airport (showcases/english/lesson-plan.md): a lesson board as the aperture
// one is, its stage the airport's photos (airport.js: generated photos, every word and number drawn over them in code),
// lesson.json its ten steps. This lays out where the camera frames each step on its photo (VIEWS), the moves between
// them (the take: the camera gliding and the photos crossfading), and the steps' words, and copies the photos in.
// The third version (2026-11-26): the editorial look (Lesson.chrome "editorial", src/lesson/editorial.ts), after the
// creator's four reference pictures and blueprint: an ivory bar with the flight path, warm cards, a paper pass.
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
// (the agent and the scales were shot again for the editorial look, 2026-11-26: over the traveller's shoulder, warm light)
const V3 = path.join(ROOT, '.scratch', 'airport-v3');
// shift: the picture moved right by that many px, the strip it leaves on the left filled by its own edge mirrored (the
// scales' pole clears the repack panel; what is filled lies under the panel)
// shrink [k, x, y]: the picture drawn k times as large about (x, y) of the moved picture, the margin it leaves filled
// by a blurred copy of itself (the scales: its display and its whole carry-on both fit a 16:9 frame)
const PHOTOS: Record<string, { from: string; mirror?: boolean; shift?: number; shrink?: [number, number, number] }> = {
  hall: { from: path.join(PICKED, 'hall/gen_seed_8') }, desk: { from: path.join(PICKED, 'desk/gen_seed_4') }, scale: { from: path.join(V3, 'scale/gen_seed_11'), shift: 70, shrink: [.88, 720, 440] },
  agent: { from: path.join(V3, 'agent/gen_seed_505') }, board: { from: path.join(PICKED, 'board/gen_seed_5') }, gate: { from: path.join(PICKED, 'gate/gen_seed_9'), mirror: true },
};
const PY = path.join(process.env.HOME!, '.local', 'vtracer', '.venv', 'bin', 'python');
await mkdir(path.join(ASSETS, 'photos'), { recursive: true });
for (const [id, p] of Object.entries(PHOTOS)) {
  const src = `${p.from}.png`, jpg = path.join(ASSETS, 'photos', `${id}.jpg`), depth = path.join(ASSETS, 'photos', `${id}-depth.png`);
  if (!existsSync(src)) throw new Error(`${src} is missing.`);
  // the photo (mirrored where its things sit better the other way round), then its depth from what is copied
  execFileSync(PY, ['-I', '-c', `import sys, json; from PIL import Image, ImageOps, ImageFilter, ImageDraw
im = Image.open(sys.argv[1]).convert('RGB'); im = ImageOps.mirror(im) if sys.argv[3] == '1' else im
n = int(sys.argv[4])
if n:
  out = Image.new('RGB', im.size); out.paste(im.crop((0, 0, im.width - n, im.height)), (n, 0)); out.paste(ImageOps.mirror(im.crop((0, 0, n, im.height))), (0, 0)); im = out
sh = json.loads(sys.argv[5])
if sh:
  k, px, py = sh; W, H = im.size
  bg = im.resize((round(W * 1.08), round(H * 1.08)), Image.LANCZOS).crop((round(W * .04), round(H * .04), round(W * .04) + W, round(H * .04) + H)).filter(ImageFilter.GaussianBlur(16))
  small = im.resize((round(W * k), round(H * k)), Image.LANCZOS)
  mask = Image.new('L', small.size, 0); ImageDraw.Draw(mask).rectangle((14, 14, small.width - 15, small.height - 15), fill=255); mask = mask.filter(ImageFilter.GaussianBlur(9))
  bg.paste(small, (round(px - px * k), round(py - py * k)), mask); im = bg
im.save(sys.argv[2], quality=90, optimize=True, progressive=True)`, src, jpg, p.mirror ? '1' : '0', String(p.shift ?? 0), JSON.stringify(p.shrink ?? null)]);
  execFileSync(PY, ['-I', path.join(ROOT, 'showcases', 'photography', 'depth-map.py'), jpg, depth]);
}
// the bag step's things, lifted off their ground
await mkdir(path.join(ASSETS, 'items'), { recursive: true });
for (const [id, from] of Object.entries({ shoes: 'shoes2/gen_seed_21', book: 'book/gen_seed_2', jacket: 'jacket/gen_seed_2' })) {
  const src = path.join(ITEMS, `${from}-cut.png`);
  // shown at 60 px as it flies: 256 px across is room for any screen
  if (existsSync(src)) execFileSync(PY, ['-I', '-c', 'import sys; from PIL import Image; im = Image.open(sys.argv[1]); im.thumbnail((256, 256)); im.save(sys.argv[2], optimize=True)', src, path.join(ASSETS, 'items', `${id}.png`)]);
}

// ---- the camera: where each step looks at its photo ----
// The photos lie on one plane facing +z, 1 px = 1 mm, the stage's middle at y SY. A framing is the photo point at the
// middle of the picture and a zoom (how much of the photo's height it shows: H / zoom). Clamped so the picture never
// shows past the photo's edge (with room for the sway). The editorial frame: the photo fills the 960 × 472 under the bar.
const W = 1536, H = 832, SY = 3000, FOV = 30, VW = 960, VH = 472, ROOM = 22;
const ORDER = ['hall', 'desk', 'hall', 'desk', 'agent', 'scale', 'agent', 'board', 'gate'];
const r1 = (n: number) => Math.round(n * 10) / 10;
function frame(at: [number, number], zoom: number): number[] {
  const hh = H / zoom / 2, hw = hh * VW / VH;
  if (hw + ROOM > W / 2) throw new Error(`zoom ${zoom} shows past the photo's sides: at least ${r1((VW / VH) * H / (W - 2 * ROOM))}.`);
  let [cx, cy] = at;
  cx = Math.max(hw + ROOM, Math.min(W - hw - ROOM, cx)); cy = Math.max(hh + ROOM, Math.min(H - hh - ROOM, cy));
  return [r1(cx - W / 2), r1(SY + H / 2 - cy), 0, 0, 0, r1(hh / Math.tan(FOV / 2 * Math.PI / 180)), FOV];
}
interface StepView { id: string; show: number; at: [number, number]; zoom: number; move: number }
// each subject placed for its step's cards: Amy right of the cards on the left, the scales' pole right of the panel, the
// board's columns left of the announcement's card, the jet between the pass and the recap
const VIEWS: StepView[] = [
  { id: 'intro', show: 0, at: [1000, 430], zoom: 1.2, move: 1.6 },
  { id: 'desk', show: 1, at: [700, 470], zoom: 1.18, move: 1.6 },
  { id: 'listen', show: 2, at: [600, 440], zoom: 1.45, move: 1.6 },
  { id: 'polite', show: 3, at: [840, 430], zoom: 1.22, move: 1.6 },
  { id: 'seat', show: 4, at: [680, 340], zoom: 1.25, move: 1.6 },
  { id: 'bag', show: 5, at: [700, 420], zoom: 1.18, move: 1.6 },
  { id: 'security', show: 6, at: [690, 330], zoom: 1.32, move: 1.6 },
  { id: 'ask', show: 6, at: [700, 340], zoom: 1.3, move: 1.2 },
  { id: 'update', show: 7, at: [820, 390], zoom: 1.22, move: 1.6 },
  { id: 'done', show: 8, at: [900, 430], zoom: 1.3, move: 1.6 },
];
const START = frame([1000, 430], 1.18);

// ---- the take: one span over every step, the camera gliding between framings, photos crossfading as it goes ----
const ease = (id: string, target: string, channel: string, value: unknown, at: number, length: number) =>
  ({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, 'eio']], start: { at: r1(at * 100) / 100 }, length: Math.round(length * 1000) / 1000, by: 'hand' });
const clips: unknown[] = [];
let t = 0, shown = 0;
for (const v of VIEWS) {
  clips.push(ease(`cam-${v.id}`, 'camera', 'orbit', frame(v.at, v.zoom), t, v.move));
  if (v.show !== shown) { clips.push(ease(`show-${v.id}`, 'stage', 'show', v.show, t + v.move * .18, v.move * .6)); shown = v.show; }
  // the board at 10:05 (Lisbon going to its gate) from the gate update on; set while another photo shows
  if (v.id === 'update') clips.push(ease('board-late', 'stage', 'board', 2, t, .2));
  t += v.move;
}
const length = Math.round(t * 1000) / 1000;

const scene = (id: string, title: string, start: number, end: number) => ({
  id, title, short: title, start, end, category: 'step', chapter: 'lesson',
  camera: { shot: '', angle: '', move: 'The camera\'s move into the step', transition: '' }, narration: [{ id: 'p1', pause: 'The learner works on this step.' }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});

// ---- the words ----
const audio = JSON.parse(await readFile(path.join(ASSETS, 'audio', 'audio.json'), 'utf8')) as Record<string, Line>;
const GOOD = 'Yes, I packed it myself, and no liquids over 100 ml.';
const lesson: LessonFile = {
  take: TAKE,
  chrome: 'editorial',
  deadline: { label: 'Boarding', at: '10:10' },
  editorial: {
    route: ['LHR', 'LIS'],
    agent: 'Amy · Check-in agent',
    face: { asset: 'agent', x: 832, y: 250, r: 118 },
    pass: { title: 'LHR → LIS · BA502', seatWas: '14B (Middle)', seatNew: '14A (Window)', lock: 'Ask Amy to unlock', ask: 'Ask Amy', stamp: 'Cleared to board' },
  },
  assets: {
    ...Object.fromEntries(Object.keys(PHOTOS).flatMap(id => [[id, `photos/${id}.jpg`], [`${id}-depth`, `photos/${id}-depth.png`]])),
    'item-shoes': 'items/shoes.png', 'item-book': 'items/book.png', 'item-jacket': 'items/jacket.png',
  },
  audio,
  knobs: {
    shoes: { label: 'Trainers', stops: ['suitcase', 'carry-on'], drives: ['stage.shoes'], ms: 650 },
    book: { label: 'Hardback book', stops: ['suitcase', 'carry-on'], drives: ['stage.book'], ms: 650 },
    jacket: { label: 'Winter jacket', stops: ['suitcase', 'worn'], drives: ['stage.jacket'], ms: 650 },
  },
  pins: {
    passport: { on: 'stage', anchor: 'passport', text: 'passport', hit: ['passport'], offset: [-14, -78] },
    boardingPass: { on: 'stage', anchor: 'boardingPass', text: 'boarding pass', hit: ['boardingPass'], offset: [22, -118] },
    tag: { on: 'stage', anchor: 'tag', text: 'luggage tag', hit: ['tag'], offset: [16, 62] },
    suitcase: { on: 'stage', anchor: 'suitcase', text: 'suitcase', hit: ['suitcase'], offset: [60, -46] },
    carryOn: { on: 'stage', anchor: 'carryOn', text: 'carry-on', hit: ['carryOn'], offset: [-80, 46] },
  },
  moves: {
    // the picture's slow sway while a step rests: the depth of each photo moves against itself
    drift: { drives: ['stage.drift'], keys: [[0, 0], [16, 1]], loop: true },
    // the board: Lyon's gate flipping to 40 once the learner has caught the change (the reveal)
    lyon: { drives: ['stage.boardStep'], keys: [[0, 0], [1.3, 1]], hold: true },
  },
  steps: [
    {
      id: 'intro', title: 'Arrival & Briefing', move: VIEWS[0].move, layout: 'lab', enter: ['drift'], clock: '09:38',
      ed: {
        kind: 'brief', pill: 'Arrival', kicker: 'Flight BA502 · Heathrow T5 → Lisbon', title: 'Check in, and make your flight',
        body: 'Boarding for **Lisbon** starts at **10:10**. Listen and speak your way through check-in, **in English**.',
        goals: [
          { icon: 'pass', text: 'Check in', note: 'Passport and pass ready' },
          { icon: 'seat', text: 'A better seat', note: 'You\'re in 14B, a middle seat' },
          { icon: 'bag', text: 'No baggage fee', note: 'The limit is 23 kg' },
          { icon: 'clock', text: 'Catch boarding', note: 'Find your gate in time' },
        ],
        meta: 'English for Travel · A2–B1 · about 12 minutes', button: 'Start check-in',
      },
    },
    {
      id: 'desk', title: 'Counter Essentials', move: VIEWS[1].move, layout: 'lab', enter: ['drift'], clock: '09:39',
      goal: { kind: 'flow' },
      ed: {
        kind: 'spot', pill: 'Counter Essentials',
        items: [
          { pin: 'passport', ask: { audio: 'a-sp-passport', mark: ['Passport'] }, word: 'w-passport', ipa: '/ˈpɑːs.pɔːt/' },
          { pin: 'boardingPass', ask: { audio: 'a-sp-pass', mark: ['boarding pass?'] }, word: 'w-boardingpass', ipa: '/ˈbɔː.dɪŋ pɑːs/' },
          { pin: 'suitcase', ask: { audio: 'a-sp-suitcase', mark: ['suitcase?'] }, word: 'w-suitcase', ipa: '/ˈsuːt.keɪs/' },
          { pin: 'carryOn', ask: { audio: 'a-sp-carryon', mark: ['carry-on?'] }, word: 'w-carryon', ipa: '/ˈkær.i ɒn/', note: 'In the UK, also **hand luggage**.' },
          { pin: 'tag', ask: { audio: 'a-sp-tag', mark: ['luggage tag.'] }, word: 'w-tag', ipa: '/ˈlʌɡ.ɪdʒ tæɡ/' },
        ],
      },
      passed: 'All five found and said. You\'ll hear them at every check-in desk.',
    },
    {
      id: 'listen', title: 'Gate & Audio Check', move: VIEWS[2].move, layout: 'lab', enter: ['drift'], clock: '09:40',
      goal: { kind: 'flow' },
      ed: {
        kind: 'pa', pill: 'Gate & Audio Check', label: 'Terminal 5 · Announcement', audio: 'pa-03', hl: ['BA502', '10:40,', 'gate 14.'],
        questions: [
          { q: 'Which flight is it?', chips: ['BA502', 'BA520'], answer: 0, explain: '**Five‑oh‑two**: in flight numbers, 0 is said “oh”.', wrong: 'Listen again: five‑**oh**‑two, or five‑**twenty**?' },
          { q: 'When does it leave?', chips: ['10:14', '10:40'], answer: 1, explain: '**Ten FOR‑ty**: “‑ty” is short, and the stress comes first.', wrong: 'Listen to the end of the number: a long “‑teen”, or a short “‑ty”?' },
          { q: 'Which gate?', chips: ['Gate 14', 'Gate 40'], answer: 0, explain: '**Four‑TEEN**: a long “‑teen”, stressed at the end.', wrong: 'Listen again: four‑**TEEN**, or **FOR**‑ty?' },
        ],
      },
      passed: 'BA502 at 10:40, gate 14. Fourteen or forty? This is where travellers go wrong.',
    },
    {
      id: 'polite', title: 'Polite Requests', move: VIEWS[3].move, layout: 'lab', enter: ['drift'], clock: '09:41',
      goal: { kind: 'flow' },
      ed: {
        kind: 'build', title: 'Make it polite',
        sentences: [
          { from: 'Give me a window seat.', tiles: ['Could', 'I', 'possibly', 'have', 'a', 'window', 'seat?'], extra: ['give', 'me'], audio: 'y-window', note: '**Could I possibly…?** asks gently. “Give me…” sounds like an order.', use: 'at the desk, for a better seat' },
          { from: 'I want to put things in my carry-on.', tiles: ['Could', 'I', 'move', 'a', 'few', 'things', 'to', 'my', 'carry-on?'], extra: ['want'], audio: 'y-move', note: '**Could I…?** asks for permission. “I want…” just tells.', use: 'at the scales, if your bag is heavy' },
          { from: 'Tell me the boarding time.', tiles: ['Could', 'you', 'tell', 'me', 'what', 'time', 'boarding', 'starts?'], extra: ['does'], audio: 'y-boarding', note: 'After **Could you tell me…**, keep normal word order: “what time boarding **starts**”, no “does”.', use: 'before you head to the gate' },
        ],
        softer: 'Even softer: “**Would it be possible to** move a few things to my carry-on?”',
      },
      passed: 'Three polite requests, ready for Amy.',
    },
    {
      id: 'seat', title: 'At the Desk', move: VIEWS[4].move, layout: 'lab', enter: ['drift'], clock: '09:42',
      goal: { kind: 'flow' }, sets: { seat: '14A', seatNote: 'Window', 'said-window': 'Could I possibly have a window seat?' },
      ed: {
        kind: 'request', pass: 'propose',
        say: [{ audio: 'a-05-hello', mark: ['seat 14B', 'a middle seat.'] }],
        task: 'Make it polite · Request a window seat', phrase: 'y-window', phraseHl: ['Could I possibly'],
        reply: { audio: 'a-05-yes', hl: ['14A'] }, brisk: { audio: 'a-05-brisk', hl: ['14A'] },
        sets: { seat: '14A', seatNote: 'Window' },
      },
      passed: 'Window seat **14A** is yours.',
    },
    {
      id: 'bag', title: 'Bag on the Scales', move: VIEWS[5].move, layout: 'lab', enter: ['drift'], clock: '09:49',
      goal: { kind: 'total', start: 24.6, parts: { shoes: .9, book: .8, jacket: .7 }, atMost: 23, unit: 'kg', label: 'Suitcase' },
      sets: { fee: 'saved', 'said-move': 'Could I move a few things to my carry-on?' },
      ed: {
        kind: 'repack', title: 'Repack to save £60',
        say: [{ audio: 'a-06-over', warn: ['£60'] }],
        phrase: 'y-move', phraseHl: ['Could I move'],
        ok: { audio: 'a-06-goahead' }, under: { audio: 'a-06-under', hl: ['No fee!'] },
        weight: 24.6, limit: 23, fee: '£60', hang: 'hang', outline: 'carry',
        things: [
          { knob: 'shoes', label: 'Trainers', kg: .9, icon: 'shoe', action: 'Move to carry-on', img: 'item-shoes' },
          { knob: 'book', label: 'Hardback book', kg: .8, icon: 'book', action: 'Move to carry-on', img: 'item-book' },
          { knob: 'jacket', label: 'Winter jacket', kg: .7, icon: 'jacket', action: 'Wear it', tone: 'sand', done: 'Wearing it' },
          { label: 'Water bottle (500\u00a0ml)', kg: .6, icon: 'bottle', action: 'Move to carry-on', blocked: 'Blocked · >100 ml', say: { audio: 'a-06-liquid', warn: ['100 ml'] } },
        ],
      },
      passed: 'Within the limit: no fee. Your bag is on its way to Lisbon.',
    },
    {
      id: 'security', title: 'Security Question', move: VIEWS[6].move, layout: 'lab', enter: ['drift'], clock: '09:52',
      goal: {
        kind: 'choice', options: ['Yes, I packed myself.', GOOD, 'No, my friend packed it for me.'], answer: GOOD,
        explain: {
          'Yes, I packed myself.': 'Not quite: “I packed **myself**” puts you in the bag! Say “I packed **it** myself.”',
          [GOOD]: 'Both questions answered: short and clear.',
          'No, my friend packed it for me.': 'Good English, and always answer honestly. In this story you packed your own bag, so choose that answer.',
        },
      },
      retry: { other: '' },
      ed: {
        kind: 'reply', pass: 'corner',
        say: [{ audio: 'a-07-ask', warn: ['100 ml?'] }],
        task: 'Your answer · tap it, then say it',
        replies: [
          { text: 'Yes, I packed myself.', react: { audio: 'a-07-joke' }, better: 'Yes, I packed it myself.' },
          { text: GOOD, react: { audio: 'a-07-ok' } },
          { text: 'No, my friend packed it for me.', react: { audio: 'a-07-friend' } },
        ],
      },
      passed: 'Exactly right.',
    },
    {
      id: 'ask', title: 'Ask Amy', move: VIEWS[7].move, layout: 'lab', enter: ['drift'], clock: '09:55',
      goal: { kind: 'talk' }, sets: { boarding: '10:10', gate: '14', directions: 'Left past security', 'said-gate': 'Could you tell me how to get to Gate 14?' },
      talk: {
        who: 'Amy, check-in agent',
        persona: 'Amy, a friendly check-in agent at London Heathrow Terminal 5. She speaks warm, clear British English, and keeps it simple for a learner of English.',
        situation: 'The traveller has just checked in for flight BA502 to Lisbon: passport checked, window seat 14A, bag checked in. They may ask a few questions before they go.',
        facts: 'Flight BA502 to Lisbon leaves at 10:40 and is on time. Boarding starts at 10:10, at gate 14. To get to gate 14: go through security, then turn left; it is about a ten-minute walk. It is about 09:55 now, so time is short: tell the traveller to go through security now, and never say there is plenty of time. There is a café just after security, on the right, but only if they are quick. Liquids in hand luggage (the carry-on) must be 100 ml or less each, in one clear bag.',
        goals: [
          { id: 'boarding', text: 'Ask what time boarding starts', sets: { boarding: '10:10' }, model: 'Could you tell me what time boarding starts?' },
          { id: 'gate', text: 'Ask how to get to your gate', sets: { gate: '14', directions: 'Left past security' }, model: 'Could you tell me how to get to Gate 14?' },
          { id: 'coffee', text: 'Bonus: ask where to get a coffee', bonus: true, model: 'Is there somewhere I can get a coffee?' },
        ],
        opening: 'a-08-open',
        maxTurns: 12,
      },
      ed: {
        kind: 'ask', pass: 'corner',
        keywords: [
          { label: 'Way to gate', insert: 'Could you tell me how to get to ' },
          { label: 'Bonus: Coffee', insert: 'Is there somewhere I can get a ' },
          { label: 'Phrase hint', hint: 'Ask with **Could you tell me…?** Then keep normal word order: “…what time boarding **starts**?”, “…how to get to Gate 14?”' },
        ],
        fillers: ['Let me check', 'Good question', 'One moment', 'Let me see'],
        politeBadge: 'Polite phrasing · from Step 04',
      },
      passed: 'Boarding at 10:10, gate 14: left past security.',
    },
    {
      id: 'update', title: 'Gate Update', move: VIEWS[8].move, layout: 'lab', enter: ['drift'], clock: '10:05',
      goal: { kind: 'flow' },
      ed: {
        kind: 'pa', label: 'Terminal 5 · Gate update', audio: 'pa-09', hl: ['BA520', 'Lyon', 'gate 40.', '10:10', 'gate 14,', 'on the left'],
        questions: [
          { q: 'Is the gate change for your flight?', chips: ['Yes: Gate 40', 'No: still Gate 14'], answer: 1, explain: 'The change is for **BA520 to Lyon**. Yours is **BA502**: gate 14.', wrong: 'Listen again: which flight moves to gate 40?' },
          { q: '“Ten past ten” means…', chips: ['09:50', '10:10'], answer: 1, explain: '“Ten **past** ten” is 10:10. “Ten **to** ten” would be 9:50.', wrong: '“Past” means after the hour: ten minutes after ten.' },
          { q: 'After security, gate 14 is on the…', chips: ['Left', 'Right'], answer: 0, explain: 'Through security, then **left**, just as Amy said.', wrong: 'Listen to the very end: “on the… after security”.' },
        ],
      },
      onPass: ['lyon'],
      passed: 'Not your gate. Gate 14, on the left: off you go!',
    },
    {
      id: 'done', title: 'Ready to Board', move: VIEWS[9].move, layout: 'lab', enter: ['drift'], clock: '10:10',
      ed: {
        kind: 'recap', pass: 'hero', title: 'Your lesson recap',
        outcomes: [{ fact: 'seat', text: 'Window seat secured' }, { fact: 'fee', text: '£60 excess fee saved' }],
        phrases: [
          { facts: ['said-window'], text: 'Could I possibly have a window seat?' },
          { facts: ['said-move'], text: 'Could I move a few things to my carry-on?' },
          { facts: ['said-gate', 'said-boarding'], text: 'Could you tell me how to get to Gate 14?' },
        ],
        tip: { said: 'When boarding start?', better: 'When does boarding start?' },
        level: 'A2–B1 Travel English', again: 'Practise Again',
      },
      cta: { label: 'Next Lesson', id: 'next-lesson' },
      end: true,
    },
  ],
};

// ---- the board, its stage part, the take, lesson.json ----
let at = 0;
const scenes = lesson.steps.map(s => { const sc = scene(s.id, s.title!, Math.round(at * 1000) / 1000, Math.round((at + (s.move ?? 1.6)) * 1000) / 1000); at += s.move ?? 1.6; return sc; });
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Check-in at the Airport', kind: 'lesson', kicker: 'Interactive lesson · English for Travel',
  lede: 'The e-learning showcase for languages: check-in at the airport, learnt by doing it, in an editorial look (showcases/english/lesson-plan.md).',
  duration: length, legend: [], categories: { step: { label: 'Step', color: '#7E9AA0' } },
  chapters: [{ id: 'lesson', name: 'Lesson', title: 'Check-in at the Airport' }], scenes,
}) as unknown as StoryboardDoc);
await mkdir(path.join(projectDir(ID), 'parts', 'airport'), { recursive: true });
await copyFile(path.join(HERE, 'airport.js'), path.join(projectDir(ID), 'parts', 'airport', 'airport.js'));
const motion = {
  version: 1, look: { library: 'optical-daylight', version: 'v1', dim: '3d' },
  components: {
    airport: {
      about: 'The airport lesson\'s stage: its generated photos on a plane, crossfading, pushed out by their depth; the scale\'s display, the departure board, the passport, the boarding pass, the bag tag and Amy\'s badge drawn over them in code. Anchors: passport, boardingPass, tag, suitcase, carryOn, scale, board (the desk); display, hang, bag, carryTL, carryBR (the scales); agent, chin (Amy); plane (the hall); departures (the board); jet (the gate).',
      size: [W, H], params: {},
      channels: {
        show: { kind: 'number', default: 0, about: 'which photo, in the lesson\'s order (0 hall, 1 desk, 2 board, 3 desk, 4 agent, 5 scale, 6 agent, 7 board, 8 gate); between two, both crossfading' },
        shoes: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 in the carry-on (the scale reads 0.9 kg less)' },
        book: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 in the carry-on (0.8 kg)' },
        jacket: { kind: 'progress', default: 0, about: '0 in the suitcase → 1 worn (0.7 kg)' },
        board: { kind: 'number', default: 0, about: 'the departure board: 0 at 09:40 (Lisbon\'s gate not shown), 1 gate 14 shown, 2 at 10:05, 3 Lyon\'s gate changed to 40' },
        boardStep: { kind: 'progress', default: 0, about: 'added to board: the lesson\'s moves flipping a gate in' },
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
