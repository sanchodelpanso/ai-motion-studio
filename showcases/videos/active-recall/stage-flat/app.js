// Video D, "Active Recall: Study Less, Remember More": the FLAT stage, the whole video (S01–S05 here, S06–S18 in full.js), 2026-12-19.
// The creator's direction: the look of UI8's Sapiens scenes (flat people with soft gradients, white cards with soft
// shadows, pale rounds behind things, plants), with our own people: generated on this Mac, traced to SVG (people/),
// faces drawn here so they blink. The story, the cues and the layout are pilot v3's (../stage/app.js, plan
// ../pilot-plan-v3.md): at each word, the thing it names is on screen as itself.
// One canvas; window.__stage.seek(t) draws the whole frame for t from nothing. Events are keyed to words in
// ../stage/timeline.json (one timeline for both stages).
//
// The world is one strip with one floor (y = GY). Left to right: the two study groups (S01), the session table (S02),
// the reading page that becomes the test (S03–S05) with the page in memory to its right.

import {
  C, COND, clamp, lerp, win, E, spring, rrPts, pathOf, bez, line, shape, smudge,
  chip, caps, big, sprite, put, card, tone, loadImage,
} from './kit.js';
import { bind, keys2, build2, camera2, rounds2, draw2, overlay2 } from './full.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
const GY = 800;

// ── time: words ──
let TL; const K = {};
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
function word(scene, w, nth) {
  const s = TL.scenes.find(x => x.id === scene); if (!s) throw new Error(`timeline: no scene "${scene}"`);
  let n = 0; for (const it of s.words) if (bare(it[0]) === bare(w) && ++n === nth) return it;
  throw new Error(`timeline: "${w}" #${nth} is not said in ${scene}`);
}
const T = (scene, w, nth = 1) => word(scene, w, nth)[1];
const TE = (scene, w, nth = 1) => word(scene, w, nth)[2];
const Sc = scene => TL.scenes.find(x => x.id === scene);
function keys() {
  const a = 'fourteen-vs-three', b = 'what-they-did', c = 're-reading-feels', d = 'what-a-test-asks', e = 'pulling-builds';
  Object.assign(K, {
    students: T(a, 'Students'), text: T(a, 'text'), n14: T(a, '14'), times14: TE(a, 'times'), less: T(a, 'less'), week: T(a, 'week'), later: TE(a, 'later'),
    n3: T(a, '3'), times3: TE(a, 'times', 2), and: T(a, 'and'), n14b: T(a, '14', 2), sure: T(a, 'sure'), theyd: T(a, "they'd"),
    s2: Sc(b).start, group: T(b, 'group'), first: T(b, 'first'), writing: T(b, 'writing'),
    everything: T(b, 'everything'), rememberedB: T(b, 'remembered'), sight: T(b, 'sight'), thats: T(b, "That's"), recallEnd: TE(b, 'recall'),
    inN: T(b, 'In', 2), works: T(b, 'works'), proof: T(b, 'proof'), real: T(b, 'real'), yourself: T(b, 'yourself'), veryB: T(b, 'very'), video: TE(b, 'video'),
    s3: Sc(c).start, rr: T(c, 'Re-reading'), every: T(c, 'every'), last: TE(c, 'last'), look: T(c, 'look'), familiar: T(c, 'familiar'), yellow: T(c, 'yellow'),
    recognition: T(c, 'recognition'), answer: T(c, 'answer'), right: T(c, 'right'),
    front: T(d, 'front'), question: T(d, 'question'), empty: T(d, 'empty'), wayD: T(d, 'way'), memory: T(d, 'memory'),
    rereadD: T(d, 're-reading'), neverD: T(d, 'never'), practises: T(d, 'practises'), practisesEnd: TE(d, 'practises'),
    s5: Sc(e).start, recallE: T(e, 'Recall'), pull: T(e, 'pull'), memE: T(e, 'memory'), wayE: T(e, 'way'), stronger: T(e, 'stronger'),
    find: T(e, 'find'), timeE: T(e, 'time', 2), struggle: T(e, 'struggle'), isnt: T(e, "isn't"), failing: TE(e, 'failing'),
    very: T(e, 'very'), doing: T(e, 'doing'), work: T(e, 'work'),
    end5: Sc(e).end, end: TL.duration,
  });
  // the lesson's four parts, for the progress bar: [label, where the part starts in the whole video, the word naming it]
  const at = id => TL.scenes.find(x => x.id === id).start;
  K.total = TL.duration;
  K.marks = [['WHY', at('re-reading-feels'), K.works], ['PROOF', at('the-study'), K.proof], ['EXAMPLE', at('close-the-book'), K.real], ['YOUR TURN', at('your-turn'), K.yourself]];
  K.tries = [
    { a: K.recallE + .15, b: K.memE + .1, back: .7 },     // try 1: from "Recall" to "memory"
    { a: K.wayE - .05, b: K.stronger + .1, back: .5 },    // try 2: lands on "stronger"
    { a: K.find - .15, b: K.timeE + .1, back: .35 },      // try 3: lands on the second "time"
  ];
}

const pop = (t, a, d = .45) => spring(win(t, a, d));
const vis = (t, a, b, f = .35) => win(t, a, f) * (1 - win(t, b, f));
const blink = (t, ph) => ((t + ph) % 4.3) < .13;
const OK = C.teal, NO = '#E2566B';                       // a right answer, a wrong one

// ── layout ──
// The people: traced SVGs in their own pixels; face = where the code draws eyes, brows, nose and mouth (same pixels).
const PEOPLE = {
  A: { src: 'people/studentA.svg', w: 357, h: 976, eyes: [[157.5, 70.8], [186.5, 70.8]], brows: [[148, 163, 58], [180, 194.5, 58]], nose: [172.7, 82], mouth: [165, 179, 93.5] },
  B: { src: 'people/studentB.svg', w: 359, h: 993, eyes: [[158.8, 87.5], [186.3, 86.8]], brows: [[151, 165, 78], [181, 195, 77.5]], nose: [173.7, 95.5], mouth: [168.8, 180, 105.5] },
};
const PSC = .48;                                        // people's scale: source px → world px
const ST = [
  { cx: 480, col: C.blueDeep, ink: C.cream, soft: C.round, name: 'GROUP A', reads: 14, ticks: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0], sure: 5, who: 'A' },
  { cx: 1440, col: C.orange, ink: C.gr, soft: C.roundWarm, name: 'GROUP B', reads: 3, ticks: [1, 1, 0, 1, 1, 0, 1, 0, 1, 0], sure: 4, who: 'B' },
];
const CAL = { x: 960, y: 150 };
const STAT = { x: [600, 1320], y: 157, w: 680, h: 680 };  // S01: the two groups' cards, by centre x and top y
const COLX = [2480, 2780, 3080, 3380];                 // S02: the four sessions
const ROWA = { y: 205, h: 110 }, ROWB = { y: 360, h: 320 };
const PG = { x: 3720, y: 160 };                         // S03: the page; S04: the test sheet in its place
const MEM = { x: 4600, y: 160 };                        // S04: the page in memory
const LINE0 = [PG.x + 70, PG.y + 250], LINE1 = [PG.x + 470, PG.y + 250]; // the test's empty line
const P0 = [LINE1[0] + 12, LINE1[1]];                   // where the way back starts
const RD = { x: PG.x + 620, y: 170 };                   // S03: the reader's column: his bubble, his face, the stamp
/** Pale rounds behind things, only while their scene is on: [x, y, r, colour, alpha]. */
function rounds(t) {
  const grow = lerp(.82, 1, E.out(win(t, 0, .9))), b = E.io(win(t, K.front - .05, 1.2));
  return [
    [540, 480, 400 * grow, C.round, 1 - win(t, K.s2 + .5, .8)], [1380, 480, 400 * grow, C.roundWarm, 1 - win(t, K.s2 + .5, .8)],
    [2930, 440, 560, C.round, vis(t, K.s2 - 1, K.inN + .3, .6)],
    [lerp(4240, 3985, b), 470, lerp(520, 430, b), C.round, win(t, K.video - .2, .8)],   // the page and its reader, then the test
    [4860, 470, 390, C.roundWarm, win(t, K.memory - .3, .7)],                        // memory: warm, as recall is
  ];
}

const OTTER_LINES = ['Sea otters live in the cold coastal', 'waters of the North Pacific, and', 'unlike seals they carry almost no', 'blubber. Instead they keep warm with', 'the densest fur of any animal,', 'up to a million hairs in a square', 'inch, which hold a layer of air', 'against the skin. An otter grooms', 'for hours a day to keep it dry.'];
let PT = 23;                                            // the page's text size, fitted to its width in build()
// what is left of the page in memory: [words, the page line they come from, where they float, size]
const LOOSE = [
  ['the densest fur', 4, [MEM.x + 46, MEM.y + 268], 44],
  ['blubber', 3, [MEM.x + 96, MEM.y + 140], 34],
  ['North Pacific', 1, [MEM.x + 210, MEM.y + 76], 32],
  ['cold coastal', 0, [MEM.x + 270, MEM.y + 186], 32],
  ['a million hairs', 5, [MEM.x + 80, MEM.y + 392], 32],
  ['layer of air', 6, [MEM.x + 250, MEM.y + 476], 32],
  ['grooms', 7, [MEM.x + 120, MEM.y + 560], 32],
];
const WRITTEN = [['cold water', 'no blubber', 'thick fur'], ['thick fur', 'air in fur', 'grooms'], ['densest fur', 'million hairs', 'keeps it dry']];

// ── the sprites, drawn once ──
const SP = {}, IM = {};
let FUR_W = 290, FUR_PAGE = 170;
/** Grey text bars, as on a small card. */
function bars(s, x, y, w, n, gap, h, col = C.putty, seed = 1) {
  for (let i = 0; i < n; i++) { const lw = (i % 4 === 3 ? .55 : .78 + ((i * 37 + seed * 11) % 17) / 100) * w; s.fillStyle = col; s.beginPath(); s.roundRect(x, y + i * gap, lw, h, h / 2); s.fill(); }
}
/** A face's still parts (brows, nose, mouth, cheeks) in the person's own pixels. */
function faceStill(s, P) {
  s.save(); s.lineCap = 'round';
  s.strokeStyle = '#26293F'; s.lineWidth = 3;
  for (const [x0, x1, y] of P.brows) { s.beginPath(); s.moveTo(x0, y + 1.5); s.quadraticCurveTo((x0 + x1) / 2, y - 2.5, x1, y + 1); s.stroke(); }
  s.strokeStyle = '#E58C6E'; s.lineWidth = 2.4; s.beginPath(); s.moveTo(P.nose[0] - 2, P.nose[1] - 6); s.quadraticCurveTo(P.nose[0] + 3, P.nose[1], P.nose[0] - 2, P.nose[1] + 2); s.stroke();
  const [m0, m1, my] = P.mouth; s.strokeStyle = '#B9504A'; s.lineWidth = 2.6; s.beginPath(); s.moveTo(m0, my); s.quadraticCurveTo((m0 + m1) / 2, my + 5.5, m1, my); s.stroke();
  s.fillStyle = 'rgba(240,120,110,.28)';
  for (const [ex, ey] of P.eyes) { const dx = ex < P.nose[0] ? -9 : 9; s.beginPath(); s.ellipse(ex + dx, ey + 15, 7, 4, 0, 0, 7); s.fill(); }
  s.restore();
}
function build() {
  // the page on each group's desk, and the small pages of S02: white cards, the title, text as grey bars
  const page = (key, w, h, front, seed, title = 15) => sprite(key, w, h, s => {
    if (!front) { card(s, 0, 0, w, h, w * .08, C.putty, { shadow: false }); s.fillStyle = tone(C.putty, -.06); s.beginPath(); s.roundRect(w * .2, h * .2, w * .6, h * .6, w * .06); s.fill(); return; }
    card(s, 0, 0, w, h, w * .08);
    s.font = COND(title, 800); s.fillStyle = C.gr; s.fillText('SEA OTTERS', w * .1, h * .15);
    bars(s, w * .1, h * .24, w * .8, 7, h * .09, Math.max(2.5, h * .028), C.putty, seed);
    s.fillStyle = C.blueSoft; s.beginPath(); s.roundRect(w * .1, h * .87, w * .36, h * .06, h * .02); s.fill();
  });
  SP.page = ST.map((st, i) => page(`page${i}`, 200, 260, true, 11 + i * 30, 24));
  SP.mini = page('mini', 64, 84, true, 61, 9); SP.miniBack = page('miniBack', 64, 84, false, 62);
  // the students: our traced people, standing, a soft shadow at their feet; the eyes are drawn each frame
  SP.student = ['A', 'B'].map(k => {
    const P = PEOPLE[k], w = P.w * PSC, h = P.h * PSC;
    return sprite(`stu${k}`, w, h, s => { smudge(s, w / 2, h - 4, w * 1.1); s.drawImage(IM[k], 0, 0, w, h); s.save(); s.scale(PSC, PSC); faceStill(s, P); s.restore(); }, { k: 3 });
  });
  // each student's head in a round, for the group labels of S02
  SP.avatar = ['A', 'B'].map((k, i) => sprite(`ava${k}`, 88, 88, s => {
    const P = PEOPLE[k], c = [172, k === 'A' ? 72 : 82], win_ = 176, sc = 88 / win_;
    s.save(); s.beginPath(); s.arc(44, 44, 44, 0, 7); s.fillStyle = k === 'A' ? C.blueSoft : C.orangeSoft; s.fill(); s.clip();
    s.translate(44 - c[0] * sc, 44 - c[1] * sc); s.drawImage(IM[k], 0, 0, P.w * sc, P.h * sc); s.scale(sc, sc); faceStill(s, P);
    s.fillStyle = '#26293F'; for (const [ex, ey] of P.eyes) { s.beginPath(); s.ellipse(ex, ey, 4.4, 5.4, 0, 0, 7); s.fill(); }
    s.restore(); s.strokeStyle = C.cream; s.lineWidth = 4; s.beginPath(); s.arc(44, 44, 44, 0, 7); s.stroke();
  }, { k: 3 }));
  SP.plant = sprite('plant', 529 * .33, 911 * .33, (s, w, h) => { smudge(s, w / 2, h - 3, w * .7); s.drawImage(IM.plant, 0, 0, w, h); }, { k: 2 });
  // a desk like a designer's: a wood top, a white front panel (the tallies go on it), thin wood legs
  SP.desk = ST.map((st, i) => sprite(`desk${i}`, 380, 200, s => {
    smudge(s, 190, 198, 420);
    for (const x of [30, 334]) shape(s, [[x, 40], [x + 16, 40], [x + 13, 200], [x + 3, 200]], C.woodDeep, { k: .05 });
    card(s, 14, 22, 352, 92, 10, C.cream, { shadow: false });
    s.fillStyle = st.col; s.beginPath(); s.roundRect(14, 104, 352, 10, [0, 0, 10, 10]); s.fill();
    shape(s, rrPts(0, 0, 380, 26, 8), C.wood, { k: .12 });
  }));
  // the week's test: white, a TEST tag, ten numbered answer bars
  SP.test = ST.map((st, i) => sprite(`testS${i}`, 200, 260, s => {
    card(s, 0, 0, 200, 260, 16);
    chip(s, 'TEST', 14, 30, { size: 15 });
    for (let k = 0; k < 10; k++) {
      const x = 22 + (k >= 5) * 92, y = 82 + (k % 5) * 34;
      s.font = COND(14, 700); s.fillStyle = C.grey; s.fillText(`${k + 1}`, x - 8, y + 5);
      s.fillStyle = C.putty; s.beginPath(); s.roundRect(x + 10, y - 3, 46, 7, 3.5); s.fill();
    }
  }));
  SP.sure = sprite('sure', 280, 150, s => {
    card(s, 0, 0, 280, 150, 20);
    s.font = COND(22, 700); s.fillStyle = C.gr; s.fillText('Will you remember it?', 22, 44);
    s.font = COND(24, 700); s.textAlign = 'center';
    for (let i = 0; i < 7; i++) { s.fillStyle = C.paper; s.beginPath(); s.arc(34 + i * 35.3, 104, 15, 0, 7); s.fill(); s.fillStyle = C.ink2; s.fillText(String(i + 1), 34 + i * 35.3, 112); }
  });
  SP.cal = sprite('cal', 200, 220, s => {
    card(s, 0, 16, 200, 204, 20);
    s.fillStyle = C.gr; s.beginPath(); s.roundRect(0, 16, 200, 48, [20, 20, 0, 0]); s.fill();
    for (const dx of [-50, 50]) { s.fillStyle = tone(C.gr, .25); s.beginPath(); s.roundRect(100 + dx - 6, 0, 12, 32, 6); s.fill(); }
    s.font = COND(20, 800); s.fillStyle = C.cream; s.textAlign = 'center'; s.letterSpacing = '4px'; s.fillText('MAY', 102, 48);
  });
  SP.calPage = sprite('calPage', 186, 150, s => { s.fillStyle = C.cream; s.beginPath(); s.roundRect(0, 0, 186, 150, 12); s.fill(); }, { pad: 8 });
  SP.pencil = sprite('pencil', 220, 30, s => {
    s.fillStyle = C.wood; pathOf(s, [[0, 15], [34, 3], [34, 27]]); s.fill();
    s.fillStyle = C.gr; pathOf(s, [[0, 15], [12, 10.5], [12, 19.5]]); s.fill();
    shape(s, rrPts(34, 3, 156, 24, 3), C.orange, { k: .14 });
    s.fillStyle = tone(C.orange, .3); s.fillRect(34, 8, 156, 5);
    s.fillStyle = '#B8BED0'; s.fillRect(188, 3, 12, 24);
    shape(s, rrPts(198, 3, 22, 24, 8), C.pink, { k: .1 });
  }, { pad: 10 });
  // S01: a card per group: the face and the group on top; "14 reads → 4/10" is drawn each frame
  SP.stat = ST.map((st, i) => sprite(`stat${i}`, STAT.w, STAT.h, s => {
    card(s, 0, 0, STAT.w, STAT.h, 34);
    s.fillStyle = st.soft === C.round ? C.blueSoft : C.orangeSoft; s.beginPath(); s.roundRect(0, 0, STAT.w, 150, [34, 34, 0, 0]); s.fill();
  }));
  SP.miniPage = sprite('miniPage', 83, 102, s => {   // the sea otter page, as an icon in each card's corner
    card(s, 0, 0, 83, 102, 8);
    s.fillStyle = C.gr; s.fillRect(10, 13, 42, 7);
    s.fillStyle = '#C9CEDD'; for (let i = 0; i < 6; i++) s.fillRect(10, 31 + i * 10.5, i % 3 === 2 ? 44 : 63, 4.5);
  }, { pad: 12 });
  SP.boxA = sprite('boxA', 260, ROWA.h, s => card(s, 0, 0, 260, ROWA.h, 18, C.blueSoft, { shadow: false }));
  SP.boxB = sprite('boxB', 260, ROWB.h, s => card(s, 0, 0, 260, ROWB.h, 20));
  // the reading page: the words fitted to the page
  g.font = COND(24, 600); const longest = Math.max(...OTTER_LINES.map(l => g.measureText(l).width)); PT = Math.min(24, Math.floor(24 * 448 / longest));
  SP.bigPage = sprite('bigPage', 520, 640, s => {
    card(s, 0, 0, 520, 640, 26);
    big(s, 'SEA OTTERS', 34, 80, 40);
    s.font = COND(PT, 600); s.fillStyle = '#454B69';
    OTTER_LINES.forEach((l, i) => s.fillText(l, 34, 150 + i * 50));
  });
  SP.pageText = sprite('pageText', 520, 640, s => {   // the page's words alone, as it fades into memory
    big(s, 'SEA OTTERS', 34, 80, 40, C.grey);
    s.font = COND(PT, 600); s.fillStyle = C.grey; OTTER_LINES.forEach((l, i) => s.fillText(l, 34, 150 + i * 50));
  });
  SP.highlighter = sprite('highlighter', 200, 46, s => {
    s.fillStyle = C.yellowDeep; pathOf(s, [[0, 23], [26, 10], [26, 36]]); s.fill();
    shape(s, rrPts(24, 4, 120, 38, 9), C.yellow, { k: .14 });
    shape(s, rrPts(140, 2, 60, 42, 12), C.gr, { k: .2 });
  }, { pad: 10 });
  SP.yellow = OTTER_LINES.map((l, i) => { g.font = COND(PT, 600); const w = g.measureText(l).width + 16; return sprite(`yel${i}`, w, 34, s => { s.fillStyle = C.yellow; s.beginPath(); s.roundRect(0, 0, w, 34, 8); s.fill(); }, { pad: 4 }); });
  SP.card = sprite('card', 476, 150, s => {
    card(s, 0, 0, 476, 150, 22);
    s.fillStyle = C.orange; s.beginPath(); s.roundRect(0, 0, 10, 150, [22, 0, 0, 22]); s.fill();
    chip(s, 'Q', 26, 34, { star: true, size: 18 });
    big(s, 'How do sea otters', 26, 96, 34); big(s, 'keep warm?', 26, 134, 34);
  });
  SP.testBig = sprite('testBig', 520, 640, s => {
    card(s, 0, 0, 520, 640, 26);
    chip(s, 'TEST', 30, 44, { size: 22 });
    for (let q = 0; q < 2; q++) {
      big(s, `${q + 2}.`, 30, 420 + q * 110, 28, C.grey);
      s.fillStyle = C.putty; s.beginPath(); s.roundRect(72, 398 + q * 110, 330, 14, 7); s.fill();
      s.fillStyle = C.line; s.fillRect(72, 456 + q * 110, 370, 2.5);
    }
  });
  // where each loose word starts, on the page's own line
  g.font = COND(PT, 600);
  for (const L of LOOSE) { const ln = OTTER_LINES[L[1]], i = ln.indexOf(L[0]); L.from = [34 + g.measureText(ln.slice(0, i)).width, 150 + L[1] * 50]; }
  FUR_PAGE = g.measureText('the densest fur').width;
  g.font = COND(LOOSE[0][3], 800); FUR_W = g.measureText(LOOSE[0][0]).width;
  build2();
}

// ── small pieces drawn every frame ──
/** A standing student, bottom centre at (x, y), with eyes that blink. */
function student(t, i, x, y, a = 1) {
  if (a <= 0) return;
  const P = PEOPLE[ST[i].who], sp = SP.student[i];
  put(g, sp, x, y, { a });
  g.save(); g.globalAlpha *= a; g.fillStyle = '#26293F';
  for (const [ex, ey] of P.eyes) {
    const ux = x - sp.w / 2 + ex * PSC, uy = y - sp.h + ey * PSC;
    if (blink(t, i * 1.7)) g.fillRect(ux - 2.4, uy - .3, 4.8, 1.3);
    else { g.beginPath(); g.ellipse(ux, uy, 2.1, 2.6, 0, 0, 7); g.fill(); }
  }
  g.restore();
}
/** Something coming up into place: it rises the last stretch and fades in. */
const rise = (y, k, d = 110) => y + d * (1 - k);
function tallies(x, y, n, col, { h = 44, gap = 13 } = {}) {
  for (let i = 0; i < n; i++) {
    const gate = Math.floor(i / 5), k = i % 5, gx = x + gate * (4 * gap + 26);
    if (k < 4) line(g, [[gx + k * gap, y - h], [gx + k * gap, y]], { lw: 5, col });
    else line(g, [[gx - 8, y - h * .22], [gx + 3 * gap + 8, y - h * .8]], { lw: 5, col });
  }
}
function tick(x, y, s, col = OK, upto = 1) { line(g, [[x - 7 * s, y - 2 * s], [x - 1 * s, y + 5 * s], [x + 11 * s, y - 11 * s]], { lw: 3.6 * Math.max(.7, s), col, upto }); }
function cross(x, y, s, col = NO, upto = 1) {
  line(g, [[x - 6 * s, y - 6 * s], [x + 6 * s, y + 6 * s]], { lw: 3.2 * Math.max(.7, s), col, upto: upto * 2 });
  if (upto > .5) line(g, [[x + 6 * s, y - 6 * s], [x - 6 * s, y + 6 * s]], { lw: 3.2 * Math.max(.7, s), col, upto: upto * 2 - 1 });
}
function ellipse(cx, cy, rx, ry, n = 40, a0 = -1.9) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI * 2.04; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
/** The "Will you remember it?" card, its top-left at (x, y), scale s; the ring on n (1–7) drawn up to k; a bubble's tail down to its student. */
function sureCard(x, y, s, n, k, { a = 1, col = C.orange, tail = false } = {}) {
  if (a <= 0 || s <= 0) return;
  g.save(); g.globalAlpha *= a;
  put(g, SP.sure, x, y, { ax: 0, ay: 0, sx: s, sy: s });
  if (tail) { g.fillStyle = C.cream; g.beginPath(); g.moveTo(x + 118 * s, y + 148 * s); g.lineTo(x + 140 * s, y + 172 * s); g.lineTo(x + 160 * s, y + 148 * s); g.fill(); }
  if (k > 0) {
    const cx = x + (34 + (n - 1) * 35.3) * s, cy = y + 104 * s;
    if (k >= 1) { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 17 * s, 0, 7); g.fill(); g.font = COND(24 * s, 800); g.fillStyle = col === C.orange ? C.gr : C.cream; g.textAlign = 'center'; g.fillText(String(n), cx, cy + 8 * s); }
    line(g, ellipse(cx, cy, 22 * s, 22 * s), { lw: 3.6 * s, col, upto: k });
  }
  g.restore();
}
/** Words a pencil writes: revealed left to right, k in [0, 1]; returns the pencil's tip. */
function writeText(text, x, y, size, k, { col = C.gr, w = 600, rot = -.02 } = {}) {
  if (k <= 0) return null;
  g.save(); g.font = COND(size, w); const tw = g.measureText(text).width;
  g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.rect(-4, -size * 1.1, (tw + 8) * clamp(k), size * 1.5); g.clip();
  g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
  return [x + tw * clamp(k), y - size * .3];
}
function pencilAt(tip, a = 1) { if (!tip || a <= 0) return; put(g, SP.pencil, tip[0], tip[1], { ax: 0, ay: .5, r: -.8, a }); }

// ── the camera: one strip, no cuts ──
function camera(t) {
  const c = { x: 960, y: 490, z: 1.0 };
  const mv = (t0, dur, to) => { const p = E.io(win(t, t0, dur)); if (p > 0) for (const k in to) c[k] = lerp(c[k], to[k], p); };
  mv(0, K.s2, { z: 1.025 });
  mv(K.s2 + .15, 1.7, { x: 2830, y: 480, z: 1.15 });
  mv(K.inN + .25, 1.3, { x: 3150, y: -420, z: 1.0 });                    // up onto clean ground for the progress bar
  mv(K.video - .5, 1.8, { x: 4235, y: 455, z: 1.24 });
  mv(K.front + .05, 1.4, { x: 4420, y: 480, z: 1.08 });
  mv(K.s5, K.s6 - K.s5, { y: 470, z: 1.12 });
  camera2(t, mv);
  c.x += Math.sin(t * .23) * 5; c.y += Math.sin(t * .31 + 1) * 3;
  return c;
}

// ── S01: two groups, the same text: a clean card each, "14 reads → 4/10" against "3 reads → 6/10", and how sure
//    each group was. Whose study is on screen from the first frame (the creator, 2026-12-19: no number without context) ──
function stat(t) {
  if (t > K.s2 + 3) return;
  const W = STAT.w;
  chip(g, 'ROEDIGER & KARPICKE · 2006', 960, STAT.y - 62, { size: 28, align: 'center', bg: C.gr });
  ST.forEach((st, i) => {
    const k = E.out(win(t, -.3 + i * .1, .5));
    const x0 = STAT.x[i] - W / 2, y0 = rise(STAT.y, k, 60), cx = STAT.x[i], ink = i ? C.rust : C.blueDeep;
    const pulse = i ? 0 : .018 * Math.sin(Math.PI * win(t, K.n14b - .05, .6));
    g.save(); g.globalAlpha = k;
    g.translate(cx, y0 + STAT.h / 2); g.scale(1 + pulse, 1 + pulse); g.translate(-cx, -(y0 + STAT.h / 2));
    put(g, SP.stat[i], x0, y0, { ax: 0, ay: 0 });
    const fs = 1.15 * (1 + .12 * Math.sin(Math.PI * win(t, K.students - .05 + i * .12, .45)));   // "Students": the faces
    put(g, SP.avatar[i], x0 + 100, y0 + 75, { ax: .5, ay: .5, sx: fs, sy: fs });
    chip(g, st.name, x0 + 186, y0 + 75, { size: 32, bg: st.col, fg: st.ink });
    // the text they read, in the corner; on "sure" it makes room for the bubble
    const ps = (1 + .15 * Math.sin(Math.PI * win(t, K.text - .05, .5))) * (1 - E.in(win(t, K.sure - .35, .25)));
    if (ps > 0) put(g, SP.miniPage, x0 + W - 80, y0 + 75, { ax: .5, ay: .5, sx: ps, sy: ps });
    // "14 reads", "3 reads": the number counts up on "14" and on "3 times", laid out at its final width
    const nMax = i ? 3 : 14, c0 = i ? K.n3 : K.n14, c1 = i ? K.times3 : K.times14;
    const n = t < c0 - .05 ? 0 : Math.min(nMax, 1 + Math.floor((nMax - 1) * win(t, c0 - .05, c1 - c0 + .05)));
    if (n > 0) {
      g.font = COND(150); const wN = g.measureText(String(nMax)).width;
      g.font = COND(60, 700); const wR = g.measureText(' reads').width;
      const nx = cx - (wN + wR) / 2 + wN, ra = win(t, c0 - .05, .3);
      big(g, String(n), nx, y0 + 330, 150, ink, 'right');
      g.save(); g.globalAlpha *= ra; g.font = COND(60, 700); g.fillStyle = C.ink2; g.textAlign = 'left'; g.fillText(' reads', nx, y0 + 330); g.restore();
    }
    // → a week later → the score: A on "a week later", B after "3 times"
    const t0 = i ? K.times3 + .2 : K.week - .1;
    const ar = E.out(win(t, t0, .35));
    if (ar > 0) {
      const ya = y0 + 372, yb = y0 + 372 + 62 * ar;
      line(g, [[cx, ya], [cx, yb]], { lw: 6, col: C.grey });
      if (ar > .6) { const h = win(ar, .6, .4); line(g, [[cx - 16 * h, yb - 16 * h], [cx, yb], [cx + 16 * h, yb - 16 * h]], { lw: 6, col: C.grey }); }
      g.save(); g.globalAlpha *= ar; caps(g, 'A WEEK LATER', cx + 34, y0 + 418, 24, C.ink2, 'left'); g.restore();
    }
    const sq = pop(t, i ? t0 + .3 : K.later - .05, .45);
    if (sq > 0) { g.save(); g.translate(cx, y0 + 615); g.scale(sq, sq); big(g, `${st.ticks.reduce((a, b) => a + b, 0)}/10`, 0, 0, 180, ink, 'center'); g.restore(); }
    // "more sure they'd remember it": each card's own answer to the study's question, A's 5 above B's 4
    sureCard(x0 + W - 296, y0 + 6, .98 * pop(t, K.sure - .2 + i * .25, .5), st.sure, win(t, K.theyd + i * .2, .4), { col: st.col });
    g.restore();
  });
}

// ── S02: what the three-times group did, session by session ──
function sessions(t) {
  if (t < K.s2 - .5 || t > K.video + 2) return;
  const rows = E.out(win(t, K.group - .2, .6)) * (1 - win(t, K.inN + .5, .6));
  if (rows <= 0) return;
  g.save(); g.globalAlpha = rows;
  COLX.forEach((x, i) => caps(g, `SESSION ${i + 1}`, x, ROWA.y - 24, 22, C.ink2));
  chip(g, 'GROUP A', COLX[0] - 150, ROWA.y + ROWA.h / 2, { size: 22, align: 'right', bg: ST[0].col, fg: ST[0].ink });
  chip(g, 'GROUP B', COLX[0] - 150, ROWB.y + 70, { size: 22, align: 'right', bg: ST[1].col, fg: ST[1].ink });
  put(g, SP.avatar[0], COLX[0] - 340, ROWA.y + ROWA.h / 2, { ax: .5, ay: .5 });
  put(g, SP.avatar[1], COLX[0] - 340, ROWB.y + 70, { ax: .5, ay: .5 });
  // A: reading in all four sessions, its fourteen readings spread 4·4·3·3
  const aIn = win(t, K.group + .25, .8);
  COLX.forEach((x, i) => {
    put(g, SP.boxA, x, ROWA.y, { ax: .5, ay: 0 });
    const k = clamp(aIn * 4 - i); if (k <= 0) return;
    put(g, SP.mini, x - 74, ROWA.y + 96, { a: k, sx: .9, sy: .9 });
    g.save(); g.globalAlpha *= k; tallies(x - 24, ROWA.y + 78, [4, 4, 3, 3][i], ST[0].col, { h: 40, gap: 12 }); g.restore();
  });
  // B: one reading session, then three of writing from memory
  const WT = [K.writing, K.everything, K.rememberedB, K.sight];
  COLX.forEach((x, i) => {
    if (i === 0) { put(g, SP.boxB, x, ROWB.y, { ax: .5, ay: 0 }); return; }
    const k = win(t, WT[i - 1] - .3, .3);
    g.save(); g.strokeStyle = C.line; g.globalAlpha *= 1 - k; g.setLineDash([12, 10]); g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.roundRect(x - 130, ROWB.y, 260, ROWB.h, 20); g.stroke(); g.restore();
    if (k > 0) put(g, SP.boxB, x, ROWB.y, { ax: .5, ay: 0, a: k });
  });
  // session 1: the page, read three times; on "out of sight" it turns face down
  const b1 = win(t, K.first - .15, .4);
  if (b1 > 0) {
    const flip = win(t, K.sight - .1, .45), sx = Math.abs(Math.cos(Math.PI * flip));
    put(g, flip < .5 ? SP.mini : SP.miniBack, COLX[0], ROWB.y + 200, { a: b1, sx: 1.9 * Math.max(.04, sx), sy: 1.9 });
    g.save(); g.globalAlpha *= b1; tallies(COLX[0] - 34, ROWB.y + 286, Math.min(3, Math.floor(win(t, K.first, .6) * 3) + 1), ST[1].col, { h: 40 }); g.restore();
  }
  // sessions 2–4: the pencil writes what they remembered
  let tip = null;
  WRITTEN.forEach((ws, j) => {
    const t0 = WT[j] - .1, dur = clamp((WT[j + 1] - t0) * .95, .6, 1.1), x = COLX[j + 1] - 108;
    ws.forEach((w, m) => { const tp = writeText(w, x, ROWB.y + 90 + m * 86, 31, win(t, t0 + m * dur / 3, dur / 3), { rot: m % 2 ? .015 : -.02 }); if (tp && t < t0 + dur + .05) tip = tp; });
  });
  pencilAt(tip);
  // "That's active recall": the three writing sessions, named
  const xm = (COLX[1] + COLX[3]) / 2, x0 = COLX[1] - 130, x1 = COLX[3] + 130, yb = ROWB.y + ROWB.h;
  const br = win(t, K.thats - .1, .5);
  if (br > 0) line(g, [[x0, yb + 8], [x0, yb + 24], [xm - 14, yb + 24], [xm, yb + 36], [xm + 14, yb + 24], [x1, yb + 24], [x1, yb + 8]], { lw: 5, col: C.orange, upto: br });
  const tk = win(t, K.thats - .1, .9);
  if (tk > 0) { g.font = COND(70); const tw = g.measureText('ACTIVE RECALL').width; writeText('ACTIVE RECALL', xm - tw / 2, GY - 20, 70, tk, { w: 800, rot: 0 }); }
  g.restore();
}

/** S02: the lesson ahead, on clean ground above the sessions; the camera goes up to it and leaves it there. */
function lessonBar(t) {
  const a = win(t, K.inN + .2, .4) * (1 - win(t, K.video + .3, .6));
  if (a > 0) progress(t, { y: -310, x0: 2390, x1: 3910, size: 58, a, draw: E.io(win(t, K.inN + .2, 1.3)), pics: true, pulse: K.veryB - .05 });
}
// ── the progress bar: the lesson's four parts on this video's own length ──
function progress(t, { y, x0, x1, size, a, draw = 1, active = null, tickWhy = 0, ticks = null, pics = false, pulse = 0 }) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const X = s => lerp(x0, x1, s / K.total), lw = size > 40 ? 14 : 10;
  line(g, [[x0, y], [lerp(x0, x1, draw), y]], { lw, col: C.putty });
  line(g, [[x0, y], [lerp(x0, x1, Math.min(draw, clamp(t / K.total))), y]], { lw, col: tone(C.orange, .35) });
  let on = active; if (on === null) { on = -1; K.marks.forEach((mk, i) => { if (t >= mk[2] - .05) on = i; }); }
  K.marks.forEach(([lab, at, said], i) => {
    const q = active === null ? pop(t, said - .05, .45) : 1; if (q <= 0) return;
    const x = X(at), col = i === on ? C.rust : C.gr;
    g.save(); g.fillStyle = i === on ? C.orange : C.cream; g.strokeStyle = i === on ? C.orange : C.line; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y, lw * .9 * q, 0, 7); g.fill(); g.stroke(); g.restore();
    g.save(); g.translate(x, y - 34); g.scale(q, q); big(g, lab, 0, 0, size, col, 'center'); g.restore();
    if (pics) thumb(i, x, y - 112, q * 1.15 * (pics === true ? 1 : pics));
  });
  (ticks || [tickWhy]).forEach((v, i) => { if (v > 0) { g.font = COND(size); const x = X(K.marks[i][1]) + g.measureText(K.marks[i][0]).width / 2 + 24; tick(x, y - 34 - size * .4, size / 22, OK, v); } });
  // you are here; on "this very video" it pulses
  const pv = pulse ? win(t, pulse, 1.1) : 0;
  if (pv > 0 && pv < 1) for (const d of [0, .35]) { const k = clamp((pv - d) / .65); if (k > 0 && k < 1) { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = C.orange; g.lineWidth = 4; g.beginPath(); g.arc(X(t), y, 14 + 40 * E.out(k), 0, 7); g.stroke(); g.restore(); } }
  g.save(); g.shadowColor = 'rgba(46,50,82,.2)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
  g.fillStyle = C.cream; g.beginPath(); g.arc(X(t), y, 15 + 5 * Math.sin(Math.PI * pv), 0, 7); g.fill(); g.restore();
  g.fillStyle = pv > 0 ? C.orange : C.gr; g.beginPath(); g.arc(X(t), y, 9 + 4 * Math.sin(Math.PI * pv), 0, 7); g.fill();
  g.restore();
}

/** S02's bar: a small picture of each part of the lesson above its label. */
function thumb(i, x, yb, q) {
  g.save(); g.translate(x, yb); g.scale(q, q);
  if (i === 0) {          // why it works: the way back, from the empty line to the answer in memory
    line(g, [[-96, -40], [-44, -40]], { lw: 4, col: C.gr });
    line(g, bez([-40, -40], [-14, -96], [10, 16], [40, -50], 24), { lw: 6, col: C.orange });
    g.save(); g.strokeStyle = C.grey; g.lineWidth = 3; g.setLineDash([9, 8]); g.lineCap = 'round'; g.beginPath(); g.roundRect(46, -112, 58, 112, 12); g.stroke(); g.restore();
    line(g, [[56, -54], [94, -54]], { lw: 7, col: C.gr });
  } else if (i === 1) {   // the proof: the two groups' tests, scored
    put(g, SP.test[0], -50, 0, { ax: .5, ay: 1, sx: .4, sy: .4 }); put(g, SP.test[1], 50, 0, { ax: .5, ay: 1, sx: .4, sy: .4 });
    chip(g, '4/10', -50, -124, { size: 18, align: 'center', bg: ST[0].col, fg: ST[0].ink }); chip(g, '6/10', 50, -124, { size: 18, align: 'center', bg: ST[1].col, fg: ST[1].ink });
  } else if (i === 2) {   // the example: the sea otter page
    put(g, SP.mini, 0, 0, { ax: .5, ay: 1, sx: 1.5, sy: 1.5 });
  } else {                // your turn: a test and a pencil
    put(g, SP.test[1], -16, 0, { ax: .5, ay: 1, sx: .44, sy: .44 });
    put(g, SP.pencil, 18, -58, { ax: 0, ay: .5, r: -.8, sx: .55, sy: .55 });
  }
  g.restore();
}

// ── S03–S05: the page, the test in its place, the page in memory ──
function yellowUpto(t) { return 8.6 * Math.pow(win(t, K.every - .1, K.yellow + .3 - K.every), .85); }
function readingPage(t, x, y, a = 1, withYellow = 1) {
  if (a <= 0) return;
  put(g, SP.bigPage, x, y, { ax: 0, ay: 0, a });
  const L = yellowUpto(t);
  if (withYellow > 0 && L > 0) {
    g.save(); g.globalAlpha *= a * withYellow * .9; g.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 9; i++) {
      const k = clamp(L - i); if (k <= 0) break;
      const s = SP.yellow[i]; g.save(); g.beginPath(); g.rect(x + 26, y + 124 + i * 50, (s.w + 8) * k, 40); g.clip();
      put(g, s, x + 26, y + 126 + i * 50, { ax: 0, ay: 0 }); g.restore();
    }
    g.restore();
  }
}
function desk(t) {
  if (t < K.s3 - 1.5) return;
  const away = win(t, K.front - .05, 1.0);                  // the page leaves for memory as the test comes
  const up = E.out(win(t, K.s3 - .6, .7));
  if (away < 1) {
    const k = E.io(away), px = lerp(PG.x, MEM.x, k), py = rise(PG.y, up) - 70 * Math.sin(Math.PI * k), fade = clamp((away - .62) / .38);
    readingPage(t, px, py, up * (1 - fade), 1 - fade);
    if (fade > 0) put(g, SP.pageText, px, py, { ax: 0, ay: 0, a: .5 * fade });
  }
  const fa = (1 - win(t, K.front - 1.45, .5)) * up;
  if (fa > 0) {
    g.save(); g.globalAlpha = fa;
    chip(g, 'GROUP A', PG.x, PG.y - 40, { size: 22, bg: ST[0].col, fg: ST[0].ink });
    // the highlighter: one sweep per line, faster and faster
    const L = yellowUpto(t), hl = win(t, K.every - .3, .3) * (1 - win(t, K.yellow + .4, .4));
    if (hl > 0) { const i = Math.min(8, Math.floor(L)), k = L - i, s = SP.yellow[i]; put(g, SP.highlighter, PG.x + 26 + s.w * clamp(k), PG.y + 150 + i * 50 - 8, { ax: 0, ay: .5, r: -1.05, a: hl }); }
    // the pass counter: fourteen readings, each quicker than the last
    const pa = win(t, K.every - .25, .3);
    if (pa > 0) {
      const pn = 1 + Math.floor(13 * Math.pow(win(t, K.every - .1, K.familiar - K.every), 1.3)), sec = Math.round(130 - 100 * (pn - 1) / 13);
      g.save(); g.globalAlpha *= pa; chip(g, `PASS ${pn} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, PG.x + 520, PG.y - 42, { size: 27, align: 'right', bg: ST[0].col, fg: ST[0].ink }); g.restore();
    }
    // the reader, from S01, and his bubble from the study: how sure he feels, climbing as the words look familiar
    const steps = [K.look - .05, K.familiar + .05], n = 3 + steps.filter(x => t >= x).length, sc = pop(t, K.rr - .1, .5);
    sureCard(RD.x, RD.y, 1.5 * sc, n, n === 3 ? 1 : win(t, steps[n - 4], .3), { col: ST[0].col, tail: true });
    if (sc > 0) put(g, SP.avatar[0], RD.x + 210, RD.y + 330, { ax: .5, ay: .5, sx: 1.3 * sc, sy: 1.3 * sc });   // the reader: his face under his bubble
    const sa = pop(t, K.recognition - .25, .4);
    if (sa > 0) {
      g.save(); g.translate(RD.x + 210, RD.y + 470); g.rotate(-.05); g.scale(1 + 1.2 * (1 - sa), 1 + 1.2 * (1 - sa)); g.globalAlpha *= Math.min(1, sa * 1.4);
      g.fillStyle = C.gr; g.beginPath(); g.roundRect(-172, -36, 344, 72, 36); g.fill();
      g.font = COND(32, 800); g.fillStyle = C.cream; g.textAlign = 'center'; g.letterSpacing = '4px'; g.fillText('RECOGNITION', 2, 11); g.restore();
    }
    // the question, sitting right above its answer
    const qin = E.out(win(t, K.answer - .35, .5)), qout = E.in(win(t, K.front - 1.5, .35)), qa = qin * (1 - qout);
    if (qa > 0) {
      put(g, SP.card, PG.x + 12, PG.y + 172 - 60 * (1 - qin) - 70 * qout, { ax: 0, ay: 0, a: qa });
      line(g, ellipse(PG.x + 34 + FUR_PAGE / 2, PG.y + 150 + 4 * 50 - PT * .36, FUR_PAGE / 2 + 16, 25), { lw: 4.5, col: C.blueDeep, upto: win(t, K.answer + .15, .5) });
      tick(PG.x + 440, PG.y + 236, 2.4, OK, win(t, K.right - .05, .35));
    }
    g.restore();
  }
  if (away > .5) memory(t, away);
  testSheet(t);
}
/** Where a loose word is at t: on its page line in the faded page, drifting to its place in memory on "memory". */
function loosePos(t, i) {
  const k = E.io(clamp(win(t, K.memory - .15, 1.0) * 1.4 - i * .06));
  const L = LOOSE[i];
  return { p: [lerp(MEM.x + L.from[0], L[2][0], k), lerp(MEM.y + L.from[1], L[2][1], k)], k };
}
function memory(t, away) {
  const ga = clamp((away - .5) / .5), loose = win(t, K.memory - .15, 1.0);
  if (away >= 1 && loose < 1) put(g, SP.pageText, MEM.x, MEM.y, { ax: 0, ay: 0, a: .62 * (1 - win(t, K.memory - .15, .35)) });
  const oa = win(t, K.wayD - .3, .6);
  if (oa > 0) {
    g.save(); g.globalAlpha = oa; g.strokeStyle = '#B9C0D3'; g.lineWidth = 3; g.setLineDash([14, 11]); g.lineCap = 'round';
    g.beginPath(); g.roundRect(MEM.x, MEM.y, 520, 640, 26); g.stroke(); g.restore();
    g.save(); g.globalAlpha = oa; caps(g, 'IN MEMORY', MEM.x + 260, MEM.y - 28, 24, C.ink2); g.restore();
  }
  if (loose <= 0) return;
  LOOSE.forEach(([w, , , size], i) => {
    const { p, k } = loosePos(t, i), fur = i === 0;
    const hit = i === 1 ? win(t, K.pull + .05, .35) : 0;
    const lift = fur ? Math.max(...K.tries.map(tr => vis(t, tr.b - .02, tr.b + tr.back - .05, .06))) : 0;   // away while its copy travels
    g.save(); g.globalAlpha = Math.min(ga, k * 3) * (fur ? lerp(.5, 1, k) * (1 - .94 * lift) : .9);
    g.font = COND(lerp(PT, size, k), fur ? 800 : 600); g.fillStyle = fur ? C.gr : '#454B69'; g.fillText(w, p[0], p[1]);
    g.restore();
    if (hit > 0) { g.font = COND(size, 600); const tw = g.measureText(w).width; line(g, [[p[0] - 4, p[1] - size * .32], [p[0] + tw + 4, p[1] - size * .3]], { lw: 3.5, col: C.gr, upto: hit }); }
  });
}
function testSheet(t) {
  const up = E.out(win(t, K.front + .45, .8));
  if (up <= 0) return;
  const y = rise(PG.y, up);
  g.save(); g.globalAlpha = up;
  put(g, SP.testBig, PG.x, y, { ax: 0, ay: 0 });
  // the question, then the empty line it gives you
  const q = win(t, K.question - .2, .55);
  writeText('1. How do sea otters', PG.x + 30, y + 124, 38, clamp(q * 2), { w: 800, rot: 0 });
  writeText('keep warm?', PG.x + 70, y + 172, 38, clamp(q * 2 - 1), { w: 800, rot: 0 });
  const el = win(t, K.empty - .1, .4);
  if (el > 0) line(g, [[LINE0[0], y + 250], [lerp(LINE0[0], LINE1[0], el), y + 250]], { lw: 3.5, col: C.gr });
  // the answer each recall writes on it; a blinking caret while it is empty
  const ans = answerOnLine(t);
  if (el >= 1 && ans <= 0 && Math.floor(t * 1.8) % 2 === 0) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(LINE0[0] + 6, y + 206, 5, 38, 2.5); g.fill(); }
  if (ans > 0) { g.save(); g.globalAlpha *= ans; g.font = COND(40, 800); g.fillStyle = C.gr; g.fillText('the densest fur', LINE0[0] + 6, y + 238); g.restore(); }
  g.restore();
  // re-reading: the highlighted page comes back over the test, answer and all, and goes again
  const rr = E.out(win(t, K.rereadD - .1, .5)) * (1 - E.in(win(t, K.neverD - .05, .5)));
  if (rr > 0) readingPage(t, PG.x - 10, rise(PG.y + 14, rr, 900), 1, 1);   // slides over the test, opaque
}

// ── S04–S05: the way back ──
function routePts(t, wob = 0) {
  const f = loosePos(t, 0).p, a = P0, b = [f[0] - 14, f[1] - 14], d = b[0] - a[0];
  return bez(a, [a[0] + d * .33, a[1] - d * .17], [a[0] + d * .66, b[1] + d * .17], b, 70).map(([x, y], i, P) => {
    const s = i / (P.length - 1);
    return [x, y + wob * (Math.sin(s * 23 + 1.3) * 13 + Math.sin(s * 61) * 5) * Math.sin(Math.PI * s)];
  });
}
/** Try 1's way there: along the route, out to "blubber" and back, then on to the fur. */
function try1Pts(t) {
  const r = routePts(t, 1), j = Math.round(r.length * .62), at = r[j];
  const bl = loosePos(t, 1).p, end = [bl[0] - 8, bl[1] - 12];
  const out = bez(at, [at[0] + 30, at[1] - 60], [end[0] - 70, end[1] + 30], end, 22);
  return [...r.slice(0, j), ...out, ...out.slice().reverse(), ...r.slice(j)];
}
function answerOnLine(t) {
  let v = 0;
  K.tries.forEach((tr, i) => {
    const next = K.tries[i + 1], gone = next ? win(t, next.a - .45, .3) : 0;
    v = Math.max(v, win(t, tr.b + tr.back - .05, .15) * (1 - gone));
  });
  return v;
}
function wayBack(t) {
  if (t < K.wayD - .3) return;
  const TR = K.tries, r0 = routePts(t, 0);
  // the dashed gap with its question mark, until the first recall walks it
  const gap = win(t, K.wayD - .1, .5) * (1 - win(t, TR[0].b - .2, .5));
  if (gap > 0) {
    g.save(); g.globalAlpha = gap; g.strokeStyle = C.grey; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([2, 14]);
    pathOf(g, r0, false); g.stroke(); g.restore();
    const m = r0[Math.floor(r0.length / 2)], ps = 1 + .3 * Math.sin(Math.PI * win(t, K.practises - .05, .6));
    g.save(); g.globalAlpha = gap * (1 - win(t, TR[0].a - .3, .4)); g.translate(m[0], m[1]); g.scale(ps, ps); g.translate(-m[0], -m[1]);
    g.save(); g.shadowColor = 'rgba(46,50,82,.16)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = C.cream; g.beginPath(); g.arc(m[0], m[1], 32, 0, 7); g.fill(); g.restore();
    big(g, '?', m[0], m[1] + 15, 42, C.orange, 'center');
    chip(g, 'WAY BACK', m[0], m[1] - 78, { size: 24, star: true, align: 'center' });
    g.restore();
  }
  if (t < TR[0].a) return;
  // try 1: grey, wobbling, a dead end at "blubber"; faint once the route is known, back on "struggle"
  const p1 = try1Pts(t), u1 = win(t, TR[0].a, TR[0].b - TR[0].a);
  line(g, p1, { lw: 4, col: C.grey, alpha: .95 * (1 - .7 * win(t, TR[1].a, .5)), upto: u1 });
  const again = win(t, K.struggle - .15, 1.1), gone = 1 - win(t, K.isnt - .1, .5);
  if (again > 0 && gone > 0) line(g, p1, { lw: 5, col: C.gr, alpha: .8 * gone, upto: again });
  if (again > 0 && again < 1) pencilAt(p1[Math.floor(again * (p1.length - 1))], gone);
  // tries 2 and 3: the same route, smooth, in orange, stronger each time; "doing the work" thickens it
  const u2 = win(t, TR[1].a, TR[1].b - TR[1].a), u3 = win(t, TR[2].a, TR[2].b - TR[2].a);
  if (u2 > 0) line(g, r0, { lw: 6, col: tone(C.orange, .35), upto: u2 });
  if (u3 > 0) line(g, r0, { lw: lerp(10, 16, E.io(win(t, K.doing - .05, .6))), col: C.orange, upto: u3 });
  // the pencil on the try being drawn
  TR.forEach((tr, i) => {
    const u = win(t, tr.a - .2, tr.b - tr.a + .2); if (u <= 0 || t > tr.b + .3) return;
    const P = i === 0 ? p1 : r0, k = Math.min(P.length - 1, Math.floor(win(t, tr.a, tr.b - tr.a) * (P.length - 1)));
    pencilAt(P[k], Math.min(win(t, tr.a - .2, .2), 1 - win(t, tr.b + .05, .25)));
  });
  // the answer, pulled back along the route onto the empty line
  TR.forEach(tr => {
    const k = win(t, tr.b, tr.back); if (k <= 0 || k >= 1) return;
    const f = loosePos(t, 0).p, path = [[f[0], f[1] - 14], ...r0.slice().reverse(), [LINE0[0] + 6, LINE0[1] - 26]], p = path[Math.floor(E.io(k) * (path.length - 1))];
    g.save(); g.font = COND(lerp(44, 40, k), 800); g.fillStyle = C.rust; g.fillText('the densest fur', p[0], p[1] + 14); g.restore();
  });
  // a ring on the answer in memory each time a try reaches it
  TR.forEach((tr, i) => {
    const r = vis(t, tr.b - .1, tr.b + tr.back + .2, .2); if (r <= 0) return;
    const f = loosePos(t, 0).p;
    g.save(); g.globalAlpha = r; line(g, ellipse(f[0] + FUR_W / 2, f[1] - 15, FUR_W / 2 + 22, 38), { lw: 4, col: C.orange }); g.restore();
  });
}

// ── screen layer: how long each try took; the progress bar ──
function overlay(t) {
  const TR = K.tries;
  // how long each try took, in a row that stays: 9 s, 4 s, 1 s; on "struggle" only the first is lit
  const tg = 1 - win(t, K.s6 + .1, .5); if (tg > 0) TR.forEach((tr, i) => {
    const q = pop(t, tr.b - .05, .4); if (q <= 0) return;
    g.globalAlpha = tg;
    const pu = i === 2 ? .14 * Math.sin(Math.PI * win(t, K.doing - .05, .7)) : 0;   // try 3 on "doing the work"
    g.save(); g.translate(960 + (i - 1) * 310, 84); g.scale(q * (1 + pu), q * (1 + pu));
    chip(g, `TRY ${i + 1} · ${[9, 4, 1][i]} s`, 0, 0, { size: 30, align: 'center', bg: i === 0 ? C.grey : C.orange, fg: i === 0 ? C.cream : C.gr });
    g.restore(); g.globalAlpha = 1;
  });
}

// ── the frame ──
function seek(t) {
  t = Math.max(0, Math.min(t, K.end));
  const cam = camera(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.paper; g.fillRect(0, 0, 1920, 1080);
  g.setTransform(cam.z, 0, 0, cam.z, 960 - cam.x * cam.z, 540 - cam.y * cam.z);
  for (const [x, y, r, col, a] of [...rounds(t), ...rounds2(t)]) {
    if (a <= 0 || r <= 0 || x + r < cam.x - 1000 / cam.z || x - r > cam.x + 1000 / cam.z) continue;
    g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
  }
  if (t < K.s6) { stat(t); sessions(t); lessonBar(t); }
  if (t < K.s6 + 2.5) { desk(t); wayBack(t); }
  draw2(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  overlay(t); overlay2(t);
}

async function load() {
  const r = await fetch('../stage/timeline.json', { cache: 'no-store' }); if (!r.ok) throw new Error(`timeline.json: ${r.status}`);
  TL = await r.json(); keys(); keys2();
  await Promise.all([COND(40), COND(40, 600), COND(40, 700)].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  [IM.A, IM.B, IM.plant] = await Promise.all([loadImage(PEOPLE.A.src), loadImage(PEOPLE.B.src), loadImage('people/plant.svg')]);
  build();
  seek(0);
}
bind({ g, K, T, TE, Sc, SP, ST, pop, vis, tick, cross, ellipse, writeText, pencilAt, tallies, progress, rise, NO, OK, WRITTEN });
const ready = load();
window.__stage = { get duration() { return K.end ?? 0; }, ready, seek: t => seek(Math.max(0, t)), events: () => [] };
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) seek(Number(q.get('t')));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % K.end); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#B9482B;background:#fff">${String(e.stack || e).replace(/</g, '&lt;')}</pre>`; console.error(e); });
