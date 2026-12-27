// Video D, the flat stage: S06–S18, the rest of the lesson after the pilot (app.js draws S01–S05), 2026-12-19.
// Plan: ../full-plan.md (with the plan review's fixes). Rules: at each word the thing it names is on screen as itself;
// a number comes with who, what, when and what each group did; red only for the check in the example.
// The world goes on below and right of S05: the paper, the study's table and its results (S06–S10), the review (S11),
// the heart chapter (S12–S15), your turn (S16–S18). app.js binds its drawing context and helpers here.

import { C, COND, clamp, lerp, win, E, spring, rrPts, pathOf, partOf, line, shape, chip, caps, big, sprite, put, card, tone, rnd } from './kit.js';

let g, K, T, TE, Sc, SP, ST, pop, vis, tick, cross, ellipse, writeText, pencilAt, tallies, progress, rise, NO, OK, WRITTEN;
export function bind(x) { ({ g, K, T, TE, Sc, SP, ST, pop, vis, tick, cross, ellipse, writeText, pencilAt, tallies, progress, rise, NO, OK, WRITTEN } = x); }

const RED = '#D9434F';                                    // the check's pen: only in the example, as the narration says "in red"

// ── time: words ──
export function keys2() {
  const s6 = 'the-study', s7 = 'five-minutes-later', s8 = 'a-week-later', s9 = 'less-reading', s10 = 'same-time', s11 = 'rated-by-the-field',
    s12 = 'close-the-book', s13 = 'blank-page', s14 = 'gaps-become-questions', s15 = 'come-back', s16 = 'your-turn', s17 = 'check-it', s18 = 'tonight';
  Object.assign(K, {
    s6: Sc(s6).start, study6: T(s6, 'study'), roediger: T(s6, 'Roediger'), karpicke: T(s6, 'Karpicke'), short6: T(s6, 'short'), passage: T(s6, 'passage'),
    oneG: T(s6, 'One'), four: T(s6, 'four'), fiveMin: T(s6, 'five-minute'), reading6: T(s6, 'reading'), other6: T(s6, 'other'), read6: T(s6, 'read'),
    first6: T(s6, 'first'), three6: T(s6, 'three'), tenMin: T(s6, 'ten-minute'), writing6: T(s6, 'writing'), without6: T(s6, 'without'),
    s7: Sc(s7).start, tested: T(s7, 'Tested'), five7: T(s7, 'five'), readers7: T(s7, 'readers'), ahead: T(s7, 'ahead'), n83: T(s7, '83'), ideas: T(s7, 'ideas'),
    n71: T(s7, '71'), work7: T(s7, 'work'), test7: T(s7, 'test'), away: TE(s7, 'away'),
    s8: Sc(s8).start, week8: T(s8, 'week'), n40: T(s8, '40'), half8: T(s8, 'half'), recall8: T(s8, 'recall'), n61: T(s8, '61'), seventh: T(s8, 'seventh'),
    s9: Sc(s9).start, n3s9: T(s9, '3'), n14s9: T(s9, '14'), kept: T(s9, 'kept'), half9: T(s9, 'half'), yet: T(s9, 'yet'), rated: T(s9, 'rated'), more9: T(s9, 'more'),
    s10: Sc(s10).start, ten10: T(s10, 'ten'), five10: T(s10, 'five'), extra: T(s10, 'extra'), time10: TE(s10, 'time'), wasnt: T(s10, "wasn't"),
    first10: T(s10, 'first'), everyone: T(s10, 'everyone'), seven: T(s10, 'seven'), another: T(s10, 'another'), sevenB: TE(s10, 'seven', 2),
    reread10: T(s10, 're-reading'), writing10: T(s10, 'writing'), week10: T(s10, 'week'), n56: T(s10, '56'), n42: T(s10, '42'),
    s11: Sc(s11).start, review: T(s11, 'review'), dunlosky: T(s11, 'Dunlosky'), rated11: T(s11, 'rated'), practice: T(s11, 'practice'),
    spaced: T(s11, 'spaced'), top: T(s11, 'top'), reread11: T(s11, 're-reading'), highlighting: T(s11, 'highlighting'), bottom: TE(s11, 'bottom'),
    s12: Sc(s12).start, three12: T(s12, 'three'), real12: T(s12, 'real'), heart: T(s12, 'heart'), read12: T(s12, 'read'), close: T(s12, 'close'),
    s13: Sc(s13).start, first13: T(s13, 'first'), blank13: T(s13, 'blank'), three13: T(s13, 'three'), draw: T(s13, 'draw'), peeking: T(s13, 'peeking'),
    open: T(s13, 'open'), different: T(s13, 'different'), add: T(s13, 'add'), didnt: T(s13, "didn't"),
    s14: Sc(s14).start, second: T(s14, 'second'), redMark: T(s14, 'red'), question14: T(s14, 'question'), folded: T(s14, 'folded'),
    pull14: T(s14, 'pull'), instead: T(s14, 'instead'), where: T(s14, 'Where'), lungs: T(s14, 'lungs'),
    s15: Sc(s15).start, third: T(s15, 'third'), come: T(s15, 'come'), tomorrow: T(s15, 'tomorrow'), three15: T(s15, 'three'), week15: T(s15, 'week'),
    miss: T(s15, 'miss'), less15: T(s15, 'less'), rather: T(s15, 'rather'), flashcard: T(s15, 'flashcard'), anki: T(s15, 'Anki'), keep15: T(s15, 'keep', 2), end15: TE(s15, 'you', 2),
    s16: Sc(s16).start, turn16: T(s16, 'turn'), video16: T(s16, 'video'), pause: T(s16, 'Pause'), blank16: T(s16, 'blank'), two16: T(s16, 'two'),
    why16: T(s16, 'why'), groups16: T(s16, 'groups'), numbers16: T(s16, 'numbers'), three16: T(s16, 'three'), notesEnd: TE(s16, 'notes'),
    s17: Sc(s17).start, check17: T(s17, 'check'), writing17: T(s17, 'Writing'), done17: T(s17, 'done'), gaps17: T(s17, 'gaps'), questions17: T(s17, 'questions'),
    s18: Sc(s18).start, tonight: T(s18, 'Tonight'), page18: T(s18, 'page'), face18: T(s18, 'face'), write18: T(s18, 'write'), check18: T(s18, 'check'),
    gaps18: T(s18, 'gaps'), tomorrow18: T(s18, 'tomorrow'), study18: T(s18, 'study'), more18: TE(s18, 'more'),
  });
}

// ── layout ──
const MIN = 34;                                           // px per minute on the study's tables
const TX = 5560, BX0 = TX + 270;                          // S06: the face column; where minute 0 is
const ROW = [{ y: 1400, h: 170 }, { y: 1600, h: 170 }];   // group A's row, group B's
const AX_Y = 1815;                                        // the minutes ruler
const BLOCKS = [                                          // [row, first minute, minutes, what, reads]
  [0, 0, 5, 'read', 4], [0, 5, 5, 'read', 3], [0, 10, 5, 'read', 4], [0, 15, 5, 'read', 3],
  [1, 0, 5, 'read', 3], [1, 5, 10, 'recall', 0], [1, 15, 10, 'recall', 1], [1, 25, 10, 'recall', 2],
];
const PAPER = { x: 5560, y: 250 };                        // S06: the paper's top-left
const RB = { fx: 7690, col: [7900, 8640], w: 660, row: [1370, 1660], h: 250 };   // S07–S08: the results
const CD = { x: [8060, 8780], y: 2420, w: 680 };          // S09: the two cards, by centre x
const E1 = { y: 2470, row: [2560, 2760], h: 150, rx: BX0 + 640, bw: 520 };      // S10: the first experiment
const RV = { x: 5440, y: 3430, sx: 6190, row: [3530, 3770, 4010] };           // S11: the review and its shelves
const HT = { y: 5110, spine: 6290 };                      // S12–S15: the heart chapter
const YT = { y: 6190 };                                   // S16–S17: your turn
const FN = { y: 7340 };                                   // S18: tonight

// the camera's moves after S05 (app.js's camera calls this with its mv)
export function camera2(t, mv) {
  mv(K.s6 - .25, 1.6, { x: 5960, y: 560, z: 1.0 });                     // the paper, alone
  mv(K.passage - .45, 1.0, { x: 6175 });                                 // room for the passage beside it
  mv(K.oneG - .45, 1.3, { x: 6060, y: 1590, z: 1.22 });                  // down to the table: group A's row first
  mv(K.other6 - .3, 1.6, { x: 6295, y: 1595, z: 1.12 });                 // the whole table
  mv(K.tested - .55, 1.4, { x: 8110, y: 1600, z: 1.0 });                 // right, to the results: five minutes after
  mv(K.week8 - .4, 1.2, { x: 8420 });                                    // and a week after
  mv(K.s9 - .1, 1.3, { x: 8420, y: 2760 });                              // down, to the two cards
  mv(K.s10 - .05, 1.4, { x: 6295, y: 1595, z: 1.12 });                  // back to the table: "ten minutes against five"
  mv(K.wasnt + .55, 1.4, { x: 6290, y: 2700, z: 1.0 });                 // down, to the first experiment
  mv(K.s11 - .15, 1.4, { x: 6290, y: 3890 });                            // the review
  mv(K.s12 - .15, 1.4, { x: 6290, y: HT.y - 40 });                       // the heart chapter
  mv(K.s14 - .05, 1.3, { x: 6830 });                                     // room for the notes card
  mv(K.pull14 - .7, 1.4, { x: 7040, y: HT.y - 60, z: 1.2 });             // in on the question you pull from memory
  mv(K.s15 - .05, 1.3, { x: 6900, y: HT.y - 40, z: 1.0 });               // out to the dates
  mv(K.s16 + .2, 1.4, { x: 6290, y: YT.y });                             // your turn
  mv(K.questions17 - .6, 1.4, { y: YT.y - 40, z: .94 });                    // room above the pages for the question
  mv(K.s18 - .15, 1.4, { x: 6290, y: FN.y, z: 1.0 });                            // tonight
}

// pale rounds behind each place, as in the rest of the video
export function rounds2(t) {
  return [
    [6200, 560, 520, C.round, vis(t, K.s6 - .6, K.oneG + .8, .8)],
    [6290, 1600, 640, C.round, vis(t, K.s6 + 5, K.wasnt + 1.2, .8) ],
    [8420, 1640, 600, C.roundWarm, vis(t, K.tested - .8, K.s9 + 1, .8)],
    [8420, 2760, 600, C.round, vis(t, K.s9 - .6, K.s10 + 1, .8)],
    [6290, 2700, 620, C.roundWarm, vis(t, K.wasnt + .3, K.s11 + 1, .8)],
    [6600, 3880, 640, C.round, vis(t, K.s11 - .5, K.s12 + 1, .8)],
    [6290, HT.y, 640, C.roundWarm, vis(t, K.s12 - .5, K.s14 + 1, .8)],
    [7200, HT.y, 640, C.round, vis(t, K.s14 - .3, K.s16 + 1, .8)],
    [6290, YT.y, 640, C.round, vis(t, K.s16 - .3, K.s18 + 1, .8)],
    [6290, FN.y, 640, C.roundWarm, win(t, K.s18 - .3, .8)],
  ];
}

// ── small pieces ──
function arrowLine(pts, { lw = 4, col = C.gr, upto = 1, head = 13 } = {}) {
  if (upto <= 0) return;
  line(g, pts, { lw, col, upto });
  if (upto >= .97) {
    const n = pts.length, [x1, y1] = pts[n - 1], [x0, y0] = pts[n - 2], a = Math.atan2(y1 - y0, x1 - x0);
    line(g, [[x1 - head * Math.cos(a - .55), y1 - head * Math.sin(a - .55)], [x1, y1], [x1 - head * Math.cos(a + .55), y1 - head * Math.sin(a + .55)]], { lw, col });
  }
}
const tipOf = (pts, k) => { const p = partOf(pts, clamp(k)); return p[p.length - 1]; };
/** Handwriting, as a wavy line in words, written left to right up to k; returns the pen's tip. */
function scribble(x, y, w, k, seed = 1, col = C.gr, lw = 3) {
  if (k <= 0) return null;
  const r = rnd(seed); const segs = []; let px = 0;
  while (px < w - 24) { const L = Math.min(w - px, 38 + r() * 80); segs.push([px, L]); px += L + 15; }
  let left = segs.reduce((a, s) => a + s[1], 0) * clamp(k), tip = null;
  for (const [s0, L] of segs) {
    if (left <= 0) break;
    const run = Math.min(L, left), n = Math.max(2, Math.ceil(run / 3)), pts = [];
    for (let i = 0; i <= n; i++) { const xx = x + s0 + run * i / n; pts.push([xx, y + Math.sin(xx * .62 + seed) * 5.5 * (.65 + .35 * Math.sin(xx * .11 + seed))]); }
    line(g, pts, { lw, col }); tip = pts[pts.length - 1]; left -= L;
  }
  return tip;
}
/** A page with a line through it: "without checking", "instead of reading it again". */
function noPage(x, y, s, k) {
  if (k <= 0) return;
  g.save(); g.globalAlpha *= Math.min(1, k * 2.5);
  put(g, SP.mini, x, y, { ax: .5, ay: .5, sx: s, sy: s });
  line(g, [[x - 44 * s, y + 52 * s], [x + 44 * s, y - 52 * s]], { lw: 7 * s, col: C.gr, upto: clamp(k * 1.6 - .5) });
  g.restore();
}
/** A small calendar whose day turns from d0 to d1 as k goes 0 → 1 (a week going by). */
function miniCal(x, y, s, k, d0 = 1, d1 = 8) {
  const d = Math.round(lerp(d0, d1, clamp(k))), flip = (lerp(d0, d1, clamp(k)) % 1);
  g.save(); g.translate(x, y); g.scale(s, s);
  card(g, -40, -42, 80, 84, 12);
  g.fillStyle = C.gr; g.beginPath(); g.roundRect(-40, -42, 80, 24, [12, 12, 0, 0]); g.fill();
  g.save(); g.translate(0, 18); g.scale(1, k > 0 && k < 1 ? Math.max(.15, Math.abs(Math.cos(Math.PI * flip))) : 1); big(g, String(d), 0, 14, 38, C.gr, 'center'); g.restore();
  g.restore();
}
/** The two groups' faces and names, as in S01. */
function who(i, x, y, s = 1, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a;
  put(g, SP.avatar[i], x, y, { ax: .5, ay: .5, sx: s, sy: s });
  chip(g, ST[i].name, x + 58 * s, y, { size: 24 * s, bg: ST[i].col, fg: ST[i].ink });
  g.restore();
}
const inkOf = i => (i ? C.rust : C.blueDeep);

// ── sprites ──
export function build2() {
  const fitFont = (s, text, w, size, weight) => { let z = size; s.font = COND(z, weight); while (s.measureText(text).width > w && z > 8) s.font = COND(--z, weight); return z; };
  SP.paper = sprite('paper', 800, 580, s => {
    card(s, 0, 0, 800, 580, 26);
    s.save(); s.font = COND(19, 700); s.letterSpacing = '3px'; s.fillStyle = C.grey; s.fillText('PSYCHOLOGICAL SCIENCE · 2006', 52, 70); s.restore();
    big(s, 'Test-Enhanced Learning', 52, 150, 58);
    fitFont(s, 'Taking Memory Tests Improves Long-Term Retention', 696, 29, 600); s.fillStyle = C.ink2; s.fillText('Taking Memory Tests Improves Long-Term Retention', 52, 200);
    s.fillStyle = C.line; s.fillRect(52, 236, 696, 2);
    for (let i = 0; i < 6; i++) { s.fillStyle = C.putty; s.beginPath(); s.roundRect(52, 362 + i * 30, i === 5 ? 380 : 696, 11, 5.5); s.fill(); }
  });
  SP.block = {};
  for (const m of [5, 7, 10]) for (const k of ['read', 'recall', 'empty']) SP.block[`${m}${k}`] = sprite(`blk${m}${k}`, m * MIN - 8, 170, (s, w, h) => {
    if (k === 'read') card(s, 0, 0, w, h, 18, C.blueSoft, { shadow: false });
    else { card(s, 0, 0, w, h, 18); if (k === 'recall') { s.fillStyle = C.orange; s.beginPath(); s.roundRect(0, 0, 8, h, [18, 0, 0, 18]); s.fill(); } }
  });
  SP.cell = sprite('cell', RB.w, RB.h, (s, w, h) => card(s, 0, 0, w, h, 24));
  SP.sureWk = sprite('sureWk', 310, 150, s => {
    card(s, 0, 0, 310, 150, 20);
    s.font = COND(22, 700); s.fillStyle = C.gr; s.fillText('Remember it in a week?', 22, 44);
    s.font = COND(22, 700); s.textAlign = 'center';
    for (let i = 0; i < 7; i++) { s.fillStyle = C.paper; s.beginPath(); s.arc(36 + i * 39.6, 104, 15, 0, 7); s.fill(); s.fillStyle = C.ink2; s.fillText(String(i + 1), 36 + i * 39.6, 112); }
  });
  SP.review = sprite('review', 600, 800, s => {
    card(s, 0, 0, 600, 800, 26);
    s.save(); s.font = COND(17, 700); s.letterSpacing = '2.6px'; s.fillStyle = C.grey;
    s.fillText('PSYCHOLOGICAL SCIENCE IN THE', 48, 66); s.fillText('PUBLIC INTEREST · 2013', 48, 92); s.restore();
    ['Improving Students’', 'Learning With Effective', 'Learning Techniques'].forEach((l, i) => big(s, l, 48, 172 + i * 54, 44));
    s.fillStyle = C.line; s.fillRect(48, 410, 504, 2);
    for (let i = 0; i < 7; i++) { s.fillStyle = C.putty; s.beginPath(); s.roundRect(48, 580 + i * 28, i === 6 ? 300 : 504, 10, 5); s.fill(); }
  });
  const METHODS = [['PRACTICE', 'TESTING', 0], ['SPACED', 'PRACTICE', 0],
    ['ELABORATIVE', 'INTERROGATION', 1], ['SELF-', 'EXPLANATION', 1], ['INTERLEAVED', 'PRACTICE', 1],
    ['RE-READING', '', 2], ['HIGHLIGHTING', '', 2], ['SUMMARIZING', '', 2], ['KEYWORD', 'MNEMONICS', 2], ['IMAGERY', 'FOR TEXT', 2]];
  SP.methods = METHODS.map(([a, b, r], i) => {
    const lit = i === 0 || i === 1 ? [C.orange, C.gr] : i === 5 ? [C.blueDeep, C.cream] : i === 6 ? [C.yellow, C.gr] : null;
    const draw = (bg, fg) => (s, w, h) => {
      card(s, 0, 0, w, h, 16, bg);
      s.save(); s.letterSpacing = '1.6px'; s.fillStyle = fg; s.textAlign = 'center';
      const z = Math.min(fitFont(s, a, w - 24, 18, 800), b ? fitFont(s, b, w - 24, 18, 800) : 18); s.font = COND(z, 800);
      if (b) { s.fillText(a, w / 2, h / 2 - 4); s.fillText(b, w / 2, h / 2 + z + 1); } else s.fillText(a, w / 2, h / 2 + z * .36);
      s.restore();
    };
    return { r, white: sprite(`meth${i}`, 180, 92, draw(C.cream, C.gr)), lit: lit && sprite(`methL${i}`, 180, 92, draw(lit[0], lit[1])) };
  });
  // the textbook: two pages, the cover; the heart drawn into the right page
  SP.pageL = sprite('bookL', 520, 640, s => {
    card(s, 0, 0, 520, 640, 18, C.cream, { shadow: false });
    s.save(); s.font = COND(18, 700); s.letterSpacing = '3px'; s.fillStyle = C.grey; s.fillText('CHAPTER 4', 52, 84); s.restore();
    big(s, 'The Heart', 52, 150, 58);
    for (let i = 0; i < 12; i++) { s.fillStyle = C.putty; s.beginPath(); s.roundRect(52, 210 + i * 32, i % 4 === 3 ? 260 : 416, 11, 5.5); s.fill(); }
  });
  SP.pageR = sprite('bookR', 520, 640, s => {
    card(s, 0, 0, 520, 640, 18, C.cream, { shadow: false });
    s.save(); s.translate(260, 330); s.scale(.92, .92); heartBook(s); s.restore();
  });
  SP.cover = sprite('cover', 520, 640, s => {
    shape(s, rrPts(0, 0, 520, 640, 18), C.blueDeep, { k: .12 });
    s.fillStyle = tone(C.blueDeep, -.15); s.fillRect(0, 0, 26, 640);
    s.save(); s.font = COND(20, 700); s.letterSpacing = '4px'; s.fillStyle = tone(C.blueDeep, .6); s.fillText('BIOLOGY', 70, 110); s.restore();
    big(s, 'The Human', 70, 200, 54, C.cream); big(s, 'Body', 70, 258, 54, C.cream);
    s.fillStyle = C.pink; s.beginPath(); s.arc(380, 480, 70, 0, 7); s.fill();
  });
  SP.bookBack = sprite('bookBack', 1064, 664, s => shape(s, rrPts(0, 0, 1064, 664, 26), '#5874B6', { k: .1, shadow: true }));
  SP.blank = sprite('blank', 640, 640, s => card(s, 0, 0, 640, 640, 22));
  SP.redPen = sprite('redPen', 220, 30, s => {
    s.fillStyle = C.gr; pathOf(s, [[0, 15], [22, 7], [22, 23]]); s.fill();
    shape(s, rrPts(20, 3, 170, 24, 6), RED, { k: .14 }); s.fillStyle = tone(RED, .3); s.fillRect(20, 8, 170, 5);
    shape(s, rrPts(186, 2, 34, 26, 8), C.gr, { k: .1 });
  }, { pad: 10 });
  // S14: the notes card; the answers on a flap that folds under
  SP.notesQ = sprite('notesQ', 470, 300, s => {
    card(s, 0, 0, 470, 300, 22, C.cream, { shadow: false });
    s.fillStyle = C.line; s.fillRect(30, 150, 410, 2);
  });
  SP.notesA = sprite('notesA', 250, 300, s => {
    s.fillStyle = C.roundWarm; s.beginPath(); s.roundRect(0, 0, 250, 300, [0, 22, 22, 0]); s.fill();
    s.fillStyle = C.line; s.fillRect(20, 150, 210, 2);
    big(s, 'To the lungs', 22, 92, 30); big(s, 'Right atrium', 22, 240, 30);
  });
  SP.notesBack = sprite('notesBack', 720, 300, s => card(s, 0, 0, 720, 300, 22));
  SP.date = sprite('date', 300, 330, s => {
    card(s, 0, 0, 300, 330, 22);
    s.fillStyle = C.gr; s.beginPath(); s.roundRect(0, 0, 300, 64, [22, 22, 0, 0]); s.fill();
  });
  SP.anki = sprite('anki', 820, 470, s => {
    card(s, 0, 0, 820, 470, 22);
    s.fillStyle = C.putty; s.beginPath(); s.roundRect(0, 0, 820, 56, [22, 22, 0, 0]); s.fill();
    for (const [i, c] of ['#FF5F57', '#FEBC2E', '#28C840'].entries()) { s.fillStyle = c; s.beginPath(); s.arc(30 + i * 24, 28, 7, 0, 7); s.fill(); }
    s.font = COND(22, 700); s.fillStyle = C.gr; s.textAlign = 'center'; s.fillText('Anki', 410, 36); s.textAlign = 'left';
    s.font = COND(30, 700); s.fillStyle = C.gr; s.textAlign = 'center';
    s.fillText('Where does the blood go after', 410, 128); s.fillText('the right ventricle?', 410, 168);
  });
  SP.pause = sprite('pause', 150, 150, s => {
    s.save(); s.shadowColor = 'rgba(46,50,82,.2)'; s.shadowBlur = 26; s.shadowOffsetY = 8;
    s.fillStyle = C.gr; s.beginPath(); s.arc(75, 75, 75, 0, 7); s.fill(); s.restore();
    s.fillStyle = C.cream; s.beginPath(); s.roundRect(50, 44, 17, 62, 6); s.roundRect(83, 44, 17, 62, 6); s.fill();
  });
  SP.sheet = sprite('sheet16', 600, 760, s => card(s, 0, 0, 600, 760, 24));
  SP.notes18 = sprite('notes18', 480, 620, s => {
    card(s, 0, 0, 480, 620, 22);
    s.save(); s.font = COND(18, 700); s.letterSpacing = '3px'; s.fillStyle = C.grey; s.fillText('MY NOTES', 40, 64); s.restore();
  });
  SP.notes18back = sprite('notes18back', 480, 620, s => { card(s, 0, 0, 480, 620, 22, C.putty); s.fillStyle = tone(C.putty, -.05); s.beginPath(); s.roundRect(60, 60, 360, 500, 18); s.fill(); });
  SP.sheet18 = sprite('sheet18', 480, 620, s => card(s, 0, 0, 480, 620, 22));
  SP.qcard = sprite('qcard', 300, 96, s => {
    card(s, 0, 0, 300, 96, 18); s.fillStyle = C.orange; s.beginPath(); s.roundRect(0, 0, 9, 96, [18, 0, 0, 18]); s.fill();
    chip(s, 'Q', 26, 48, { size: 18, star: true });
  });
}

// ── S06: the study: the paper, then the table on a minutes scale ──
function paper(t) {
  if (t < K.s6 - 1 || t > K.oneG + 2.5) return;
  const k = E.out(win(t, K.s6 + .1, .7)); if (k <= 0) return;
  const x = PAPER.x, y = rise(PAPER.y, k, 60);
  g.save(); g.globalAlpha = k;
  put(g, SP.paper, x, y, { ax: 0, ay: 0 });
  // the authors, each lit as it is said
  const names = [['Henry L. Roediger III', K.roediger], ['Jeffrey D. Karpicke', K.karpicke]];
  g.font = COND(32, 700); let nx = x + 52;
  names.forEach(([n, at], i) => {
    const w = g.measureText(n).width, h = win(t, at - .2, .45);
    if (h > 0) { g.fillStyle = C.orangeSoft; g.beginPath(); g.roundRect(nx - 10, y + 278, (w + 20) * E.out(h), 50, 14); g.fill(); }
    g.fillStyle = h > 0 ? C.gr : C.ink2; g.fillText(n, nx, y + 314);
    nx += w + (i === 0 ? 34 : 0);
    if (i === 0) { g.fillStyle = C.grey; g.fillText('·', nx - 22, y + 314); }
  });
  g.restore();
  // "a short passage about sea otters": the text both groups learned, 275 words
  const p = pop(t, K.passage - .15, .55);
  if (p > 0) {
    put(g, SP.bigPage, x + 880, y + 20, { ax: 0, ay: 0, sx: .66 * p, sy: .66 * p });
    const c = pop(t, K.short6 + .35, .4); if (c > 0) { g.save(); g.translate(x + 880 + 520 * .66 / 2, y + 20 + 640 * .66); g.scale(c, c); chip(g, '275 WORDS', 0, 0, { size: 22, align: 'center' }); g.restore(); }
  }
}
const bx = (m) => BX0 + m * MIN;
function blockTimes(i) {
  const [row, , , kind] = BLOCKS[i], j = row ? i - 4 : i;
  if (row === 0) return { at: K.four + j * .26, fill: K.reading6 - .25 + j * .22 };
  if (kind === 'read') return { at: K.first6 - .12, fill: K.first6 + .35 };
  return { at: K.three6 + (j - 1) * .24, fill: K.writing6 - .55 + (j - 1) * .6 };
}
/** S06–S07, S10: the four sessions of each group, as blocks as long as they were. */
function table(t) {
  if (t < K.oneG - 2 || t > K.s11 + 1) return;
  if (t > K.tested + 1.6 && t < K.s10 - 1.6) return;     // off camera while the results and the cards play
  // the experiment's name, and the faces
  const ex = pop(t, K.oneG + .1, .45);
  if (ex > 0) { g.save(); g.globalAlpha = ex; chip(g, 'EXPERIMENT 2 OF 2', TX, ROW[0].y - 62, { size: 24 }); g.restore(); }
  [K.oneG, K.other6].forEach((at, i) => {
    const q = pop(t, at - .05, .45); if (q <= 0) return;
    const cy = ROW[i].y + ROW[i].h / 2;
    g.save(); g.translate(TX + 46, cy); g.scale(q, q); put(g, SP.avatar[i], 0, -22, { ax: .5, ay: .5, sx: .92, sy: .92 }); g.restore();
    g.save(); g.globalAlpha = Math.min(1, q); chip(g, ST[i].name, TX + 46, cy + 50, { size: 20, align: 'center', bg: ST[i].col, fg: ST[i].ink }); g.restore();
  });
  // the minutes ruler: to 20 on "five-minute", on to 35 on "ten-minute"
  const r1 = E.io(win(t, K.fiveMin, .8)), r2 = E.io(win(t, K.tenMin, .8));
  if (r1 > 0) {
    const end = lerp(0, 20, r1) + 15 * r2;
    line(g, [[bx(0), AX_Y], [bx(end), AX_Y]], { lw: 3, col: C.line });
    for (let m = 0; m <= end + .01; m += 5) {
      line(g, [[bx(m), AX_Y - 8], [bx(m), AX_Y + 8]], { lw: 3, col: C.line });
      caps(g, m === 35 ? '35 MIN' : String(m), bx(m) + (m === 35 ? 26 : 0), AX_Y + 38, 18, C.grey, 'center');
    }
  }
  // S10: "ten minutes against five": each group's session lengths pulse on their words
  const p10 = Math.sin(Math.PI * win(t, K.ten10 - .1, .7)), p5 = Math.sin(Math.PI * win(t, K.five10 - .1, .7));
  BLOCKS.forEach(([row, m0, mins, kind, reads], i) => {
    const bt = blockTimes(i), q = pop(t, bt.at, .45); if (q <= 0) return;
    const x = bx(m0) + 4, y = ROW[row].y, w = mins * MIN - 8, h = ROW[row].h;
    const pu = 1 + .06 * (mins === 10 ? p10 : p5 * (kind === 'read' ? 1 : 0));
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(q * pu, q * pu); g.translate(-(x + w / 2), -(y + h / 2));
    put(g, SP.block[`${mins}${kind}`], x, y, { ax: 0, ay: 0 });
    const hl = mins === 10 ? p10 : p5;
    caps(g, `${mins} MIN`, x + 18, y + 34, 18 + 4 * hl, hl > .05 ? (mins === 10 ? C.rust : C.blueDeep) : C.ink2, 'left');
    if (kind === 'read') {
      put(g, SP.mini, x + 18, y + 56, { ax: 0, ay: 0, sx: .9, sy: .9 });
      const n = Math.min(reads, Math.floor(win(t, bt.fill, .45) * (reads + .99)));
      if (n > 0) tallies(x + 92, y + 136, n, row ? C.rust : C.blueDeep, { h: 50, gap: 12 });
    } else {
      // writing what they remember, the text out of sight
      const wr = WRITTEN[reads]; let tip = null;
      wr.forEach((wd, k) => { const tp = writeText(wd, x + 26, y + 86 + k * 34, 24, win(t, bt.fill + k * .3, .3), { w: 700, rot: 0 }); if (tp) tip = tp; });
      const writing = t > bt.fill && t < bt.fill + .9;
      if (writing) pencilAt(tip);
      noPage(x + w - 52, y + 56, .62, win(t, K.without6 - .25 + (reads) * .12, .45));
    }
    g.restore();
  });
  // S10: "was it just the extra time?": B's row past the end of A's
  const xa = vis(t, K.extra - .25, K.wasnt + .45, .35);
  if (xa > 0) {
    g.save(); g.globalAlpha = xa;
    g.strokeStyle = C.rust; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(bx(20), ROW[0].y - 24); g.lineTo(bx(20), AX_Y - 14); g.stroke(); g.setLineDash([]);
    const br = E.io(win(t, K.extra - .2, .6)), by = ROW[0].y + 150;      // A stops at 20; B goes on to 35
    if (br > 0) { line(g, [[bx(20), by], [bx(20 + 15 * br), by]], { lw: 5, col: C.rust }); if (br > .95) line(g, [[bx(35), by - 12], [bx(35), by + 12]], { lw: 5, col: C.rust }); }
    const q = pop(t, K.extra - .1, .45);
    g.save(); g.translate(bx(27.5), ROW[0].y + 92); g.scale(q, q); chip(g, '+15 MIN', 0, 0, { size: 30, align: 'center', bg: C.orange, fg: C.gr }); g.restore();
    const qm = pop(t, K.time10 - .1, .45); if (qm > 0) { g.save(); g.translate(bx(27.5) + 150, ROW[0].y + 108); g.scale(qm, qm); big(g, '?', 0, 0, 96, C.rust, 'center'); g.restore(); }
    g.restore();
  }
}

// ── S07–S08: the results, five minutes and a week after: each test as the 30 ideas of the passage ──
const LOST = (() => { const r = rnd(7), o = [...Array(25).keys()]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; })();
function grid(x, y, filled, lost, lostK, flash, col) {
  for (let i = 0; i < 30; i++) {
    const cx = x + (i % 6) * 35, cy = y + Math.floor(i / 6) * 35, on = i < filled;
    const gone = on && lost.includes(i) ? lostK : 0;
    g.fillStyle = C.putty; g.beginPath(); g.roundRect(cx, cy, 27, 27, 7); g.fill();
    if (on && gone < 1) { g.save(); g.globalAlpha = 1 - gone; g.fillStyle = col; g.beginPath(); g.roundRect(cx, cy, 27, 27, 7); g.fill(); g.restore(); }
    if (on && gone > 0) {
      g.save(); g.strokeStyle = col; g.globalAlpha = gone * (.55 + .45 * flash); g.lineWidth = 2.5 + 2 * flash; g.setLineDash([5, 4]); g.beginPath(); g.roundRect(cx + 1.5, cy + 1.5, 24, 24, 6); g.stroke(); g.restore();
    }
  }
}
function results(t) {
  if (t < K.tested - 2 || t > K.s9 + 2) return;
  // the two rows: the faces, and what each group did
  [K.tested - .1, K.tested + .05].forEach((at, i) => {
    const q = pop(t, at, .45); if (q <= 0) return;
    const cy = RB.row[i] + RB.h / 2;
    g.save(); g.translate(RB.fx, cy - 26); g.scale(q, q); put(g, SP.avatar[i], 0, 0, { ax: .5, ay: .5 }); g.restore();
    g.save(); g.globalAlpha = Math.min(1, q); chip(g, ST[i].name, RB.fx, cy + 46, { size: 20, align: 'center', bg: ST[i].col, fg: ST[i].ink });
    const role = i ? win(t, K.recall8 - .1, .4) : win(t, K.readers7 - .1, .4);
    if (role > 0) { g.globalAlpha = role; caps(g, i ? 'RECALL' : 'READERS', RB.fx, cy + 98, 18, inkOf(i)); }
    g.restore();
  });
  // the two tests: five minutes after the last session, a week after
  const heads = [[K.tested + .1, '5 MIN LATER'], [K.week8 - .15, '1 WEEK LATER']];
  heads.forEach(([at, label], c) => {
    const h = pop(t, at, .45); if (h <= 0) return;
    const pu = c === 0 ? 1 + .12 * Math.sin(Math.PI * win(t, K.test7 - .05, .8)) : 1;
    const x = RB.col[c] + RB.w / 2;
    g.save(); g.translate(x, RB.row[0] - 52); g.scale(h * pu, h * pu);
    g.font = COND(24, 700); g.letterSpacing = '3.8px'; const lw = g.measureText(label).width;
    chip(g, 'TEST', -lw / 2 - 52, 0, { size: 20, align: 'center' });
    caps(g, label, 22, 9, 24, C.gr, 'center');
    if (c === 1) miniCal(lw / 2 + 74, 0, .62, win(t, K.week8 - .1, .9));
    g.restore();
  });
  const sc = [[[K.five7 + .1, 25, K.n83, '83%', []], [K.five7 + .25, 21, K.n71, '71%', []]],
    [[K.week8 + .15, 25, K.n40, '40%', LOST.slice(0, 13)], [K.week8 + .3, 21, K.n61, '61%', LOST.filter(i => i < 21).slice(0, 3)]]];
  sc.forEach((colm, c) => colm.forEach(([at, filled, said, label, lost], i) => {
    const q = pop(t, at, .5); if (q <= 0) return;
    const x = RB.col[c], y = RB.row[i], col = ST[i].col;
    g.save(); g.translate(x + RB.w / 2, y + RB.h / 2); g.scale(q, q); g.translate(-(x + RB.w / 2), -(y + RB.h / 2));
    put(g, SP.cell, x, y, { ax: 0, ay: 0 });
    // five minutes after: the ideas fill on the number; a week after they start full and the lost ones go
    const n = c === 0 ? Math.round(filled * E.out(win(t, said - .45, .6))) : filled;
    const lostK = c === 1 ? E.io(win(t, said - .5, .6)) : 0;
    const flash = c === 1 ? Math.sin(Math.PI * win(t, (i ? K.seventh : K.half8) - .1, .8)) : 0;
    grid(x + 40, y + 34, n, lost, lostK, Math.max(0, flash), col);
    caps(g, '30 IDEAS', x + 40 + 102, y + 230, 17, C.grey);
    const s = pop(t, said - .05, .45);
    if (s > 0) { g.save(); g.translate(x + 470, y + 160); g.scale(s, s); big(g, label, 0, 0, 104, inkOf(i), 'center'); g.restore(); }
    g.restore();
  }));
  // who came out ahead, after five minutes and after a week
  [[K.ahead - .1, 0, 0], [K.n61 + .35, 1, 1]].forEach(([at, c, i]) => {
    const q = pop(t, at, .45); if (q <= 0) return;
    g.save(); g.translate(RB.col[c] + RB.w - 20, RB.row[i] + 2); g.scale(q, q); chip(g, 'AHEAD', 0, 0, { size: 20, align: 'right', bg: C.teal }); g.restore();
  });
  // "re-reading does work": a tick by the readers' 83
  const wk = win(t, K.work7 - .1, .4); if (wk > 0) tick(RB.col[0] + RB.w - 40, RB.row[0] + 186, 2.4, OK, wk);
}

// ── S09: less reading, more kept; and who felt surer ──
function cards9(t) {
  if (t < K.s9 - 1.5 || t > K.s10 + 1.6) return;
  ST.forEach((st, i) => {
    const k = E.out(win(t, K.s9 + .15 + i * .12, .55)); if (k <= 0) return;
    const W = CD.w, cx = CD.x[i], x0 = cx - W / 2, y0 = rise(CD.y, k, 60), ink = inkOf(i);
    g.save(); g.globalAlpha = k;
    put(g, SP.stat[i], x0, y0, { ax: 0, ay: 0 });
    put(g, SP.avatar[i], x0 + 100, y0 + 75, { ax: .5, ay: .5, sx: 1.15, sy: 1.15 });
    chip(g, ST[i].name, x0 + 186, y0 + 75, { size: 32, bg: st.col, fg: st.ink });
    // the reads: the recall group's 3 first, as said
    const rq = pop(t, i ? K.n3s9 - .1 : K.n14s9 - .1, .45), nMax = i ? 3 : 14;
    if (rq > 0) {
      g.font = COND(150); const wN = g.measureText(String(nMax)).width; g.font = COND(60, 700); const wR = g.measureText(' reads').width;
      const nx = cx - (wN + wR) / 2 + wN;
      g.save(); g.translate(cx, y0 + 290); g.scale(rq, rq); g.translate(-cx, -(y0 + 290));
      big(g, String(nMax), nx, y0 + 330, 150, ink, 'right');
      g.font = COND(60, 700); g.fillStyle = C.ink2; g.textAlign = 'left'; g.fillText(' reads', nx, y0 + 330);
      g.restore();
    }
    // a week later, what each kept
    const ar = E.out(win(t, K.kept - .15, .4));
    if (ar > 0) {
      const ya = y0 + 372, yb = ya + 62 * ar;
      line(g, [[cx, ya], [cx, yb]], { lw: 6, col: C.grey });
      if (ar > .6) { const h = win(ar, .6, .4); line(g, [[cx - 16 * h, yb - 16 * h], [cx, yb], [cx + 16 * h, yb - 16 * h]], { lw: 6, col: C.grey }); }
      caps(g, 'A WEEK LATER', cx + 34, y0 + 418, 24, C.ink2, 'left');
    }
    const sq = pop(t, K.kept + .15 + i * .12, .45);
    if (sq > 0) { g.save(); g.translate(cx, y0 + 600); g.scale(sq, sq); big(g, i ? '61%' : '40%', 0, 0, 170, ink, 'center'); g.restore(); }
    // "one and a half times as much"
    if (i === 1) { const x5 = pop(t, K.half9 - .3, .45); if (x5 > 0) { g.save(); g.translate(x0 + W - 96, y0 + 470); g.scale(x5, x5); g.rotate(-.06); chip(g, '×1.5', 0, 0, { size: 34, align: 'center', bg: C.orange, fg: C.gr }); g.restore(); } }
    // "and yet ... the readers who'd rated themselves more likely to remember it": 4.8 against 4.0 on 1–7
    const bq = pop(t, K.yet - .25 + i * .1, .45);
    if (bq > 0) {
      const bx0 = x0 + W - 300, by0 = y0 + 10, sc = .88 * bq;
      const pu = i === 0 ? 1 + .06 * Math.sin(Math.PI * win(t, K.more9 - .1, .7)) : 1;
      g.save(); g.translate(bx0 + 155, by0 + 75); g.scale(sc * pu, sc * pu); g.translate(-155, -75);
      put(g, SP.sureWk, 0, 0, { ax: 0, ay: 0 });
      const v = i ? 4.0 : 4.8, m = pop(t, K.rated - .1 + i * .3, .45);
      if (m > 0) {
        const mx = 36 + (v - 1) * 39.6;
        g.save(); g.translate(mx, 104); g.scale(m, m);
        g.fillStyle = st.col; g.beginPath(); g.roundRect(-30, -19, 60, 38, 19); g.fill();
        g.font = COND(22, 800); g.fillStyle = st.ink; g.textAlign = 'center'; g.fillText(v.toFixed(1), 0, 8);
        g.restore();
      }
      g.restore();
    }
    g.restore();
  });
}

// ── S10: the same time: experiment 1, seven minutes and seven more ──
function exp1(t) {
  if (t < K.wasnt - 1 || t > K.s11 + 1.6) return;
  const ex = pop(t, K.wasnt + .95, .45);
  if (ex > 0) { g.save(); g.globalAlpha = ex; chip(g, 'EXPERIMENT 1 OF 2', TX, E1.y - 10, { size: 24 }); g.restore(); }
  const ax = E.io(win(t, K.wasnt + 1.1, .9)), ay = E1.row[1] + E1.h + 42;
  if (ax > 0) {
    line(g, [[bx(0), ay], [bx(14 * ax), ay]], { lw: 3, col: C.line });
    for (const m of [0, 7, 14]) if (m <= 14 * ax + .01) { line(g, [[bx(m), ay - 8], [bx(m), ay + 8]], { lw: 3, col: C.line }); caps(g, m === 14 ? '14 MIN' : String(m), bx(m), ay + 38, 18, C.grey, 'center'); }
  }
  const rows = [['RE-READ', K.reread10, C.blueDeep, C.cream], ['RECALL', K.writing10, C.orange, C.gr]];
  rows.forEach(([lab, at, bg, fg], r) => {
    const y = E1.row[r], h = E1.h, cy = y + h / 2;
    const lq = pop(t, at - .1, .45); if (lq > 0) { g.save(); g.translate(TX + 100, cy); g.scale(lq, lq); chip(g, lab, 0, 0, { size: 26, align: 'center', bg, fg }); g.restore(); }
    // seven minutes to read the passage, for everyone
    const q1 = pop(t, K.seven - .05 + r * .14, .45);
    if (q1 > 0) {
      const x = bx(0) + 4, w = 7 * MIN - 8;
      g.save(); g.translate(x + w / 2, cy); g.scale(q1, q1); g.translate(-(x + w / 2), -cy);
      put(g, SP.block['7read'], x, y, { ax: 0, ay: 0, sy: h / 170 });
      caps(g, '7 MIN', x + 18, y + 34, 18, C.ink2, 'left'); put(g, SP.mini, x + 140, y + 32, { ax: .5, ay: 0, sx: 1.05, sy: 1.05 });
      g.restore();
    }
    // then another seven: re-reading it, or writing it from memory
    const q2 = pop(t, K.another - .05 + r * .14, .45);
    if (q2 > 0) {
      const x = bx(7) + 4, w = 7 * MIN - 8, filled = win(t, at - .15, .4);
      g.save(); g.translate(x + w / 2, cy); g.scale(q2, q2); g.translate(-(x + w / 2), -cy);
      put(g, SP.block[r ? '7recall' : '7empty'], x, y, { ax: 0, ay: 0, sy: h / 170 });
      if (!r && filled > 0) put(g, SP.block['7read'], x, y, { ax: 0, ay: 0, sy: h / 170, a: filled });
      caps(g, '7 MIN', x + 18, y + 34, 18, C.ink2, 'left');
      if (!r) put(g, SP.mini, x + 140, y + 32, { ax: .5, ay: 0, sx: 1.05 * filled, sy: 1.05 * filled, a: filled });
      else {
        let tip = null; WRITTEN[0].forEach((wd, k) => { const tp = writeText(wd, x + 24, y + 70 + k * 30, 22, win(t, at + .05 + k * .3, .3), { w: 700, rot: 0 }); if (tp) tip = tp; });
        if (t > at && t < at + .95) pencilAt(tip);
      }
      g.restore();
    }
    // the rows end level: 14 minutes each
    const tq = pop(t, K.sevenB + .05, .45);
    if (tq > 0) { g.save(); g.globalAlpha = Math.min(1, tq); caps(g, '14 MIN', bx(14) + 22, cy + 9, 22, C.gr, 'left'); g.restore(); }
  });
  const eq = E.io(win(t, K.sevenB, .5));
  if (eq > 0) line(g, [[bx(14), E1.row[0] - 16], [bx(14), lerp(E1.row[0] - 16, E1.row[1] + E1.h + 16, eq)]], { lw: 4, col: C.gr, dash: [10, 9] });
  // a week later: what each kept
  const hq = pop(t, K.week10 - .15, .45);
  if (hq > 0) {
    g.save(); g.translate(E1.rx + E1.bw / 2, E1.y - 10); g.scale(hq, hq);
    caps(g, '1 WEEK LATER', -30, 9, 24, C.gr, 'center'); miniCal(150, 0, .62, win(t, K.week10 - .1, .9));
    g.restore();
  }
  [[K.n42, 42, 0], [K.n56, 56, 1]].forEach(([said, pct, r]) => {
    if (hq <= 0) return;
    const y = E1.row[r] + E1.h / 2 - 32, x = E1.rx;
    g.save(); g.globalAlpha = Math.min(1, hq);
    g.fillStyle = C.putty; g.beginPath(); g.roundRect(x, y, E1.bw, 64, 32); g.fill();
    const k = E.out(win(t, said - .35, .6));
    if (k > 0) { g.fillStyle = r ? C.orange : C.blueDeep; g.beginPath(); g.roundRect(x, y, Math.max(64, E1.bw * pct / 100 * k), 64, 32); g.fill(); }
    const s = pop(t, said - .05, .45);
    if (s > 0) { g.save(); g.translate(x + E1.bw * pct / 100 + 18, y + 54); g.scale(s, s); big(g, `${pct}%`, 0, 0, 60, inkOf(r), 'left'); g.restore(); }
    g.restore();
  });
  const aq = pop(t, K.n42 + .9, .45);
  if (aq > 0) { g.save(); g.translate(E1.rx + E1.bw * .56 + 150, E1.row[1] + 12); g.scale(aq, aq); chip(g, 'AHEAD', 0, 0, { size: 20, align: 'center', bg: C.teal }); g.restore(); }
}

// ── S11: rated by the field: Dunlosky et al. 2013 ──
function review(t) {
  if (t < K.s11 - 1.5 || t > K.s12 + 1.6) return;
  const k = E.out(win(t, K.review - .35, .6));
  if (k > 0) {
    const x = RV.x, y = rise(RV.y, k, 60);
    g.save(); g.globalAlpha = k;
    put(g, SP.review, x, y, { ax: 0, ay: 0 });
    const names = ['John Dunlosky, Katherine A. Rawson,', 'Elizabeth J. Marsh, Mitchell J. Nathan,', 'Daniel T. Willingham'];
    g.font = COND(23, 600);
    const h = win(t, K.dunlosky - .2, .45);
    if (h > 0) { const w = g.measureText('John Dunlosky').width; g.fillStyle = C.orangeSoft; g.beginPath(); g.roundRect(x + 40, y + 440, (w + 16) * E.out(h), 40, 12); g.fill(); }
    names.forEach((n, i) => { g.fillStyle = i === 0 && h > 0 ? C.gr : C.ink2; g.fillText(n, x + 48, y + 470 + i * 34); });
    g.restore();
  }
  // ten methods, on the review's three shelves
  const SHELF = ['HIGH UTILITY', 'MODERATE UTILITY', 'LOW UTILITY'];
  const sl = win(t, K.rated11 - .2, .4);
  if (sl > 0) SHELF.forEach((s, r) => { g.save(); g.globalAlpha = sl; caps(g, s, RV.sx, RV.row[r] - 18, 20, r === 0 ? C.rust : C.ink2, 'left'); line(g, [[RV.sx, RV.row[r] + 108], [RV.sx + 950, RV.row[r] + 108]], { lw: 4, col: C.line }); g.restore(); });
  const slot = [0, 0, 0];
  const lightAt = [K.practice - .05, K.spaced - .05, null, null, null, K.reread11 - .05, K.highlighting - .05];
  const anyLit = win(t, K.practice - .1, .4);
  SP.methods.forEach((m, i) => {
    const j = slot[m.r]++, x = RV.sx + j * 192, y = RV.row[m.r];
    const d = E.out(win(t, K.rated11 + .05 + i * .12, .45)); if (d <= 0) return;
    const L = lightAt[i] != null ? win(t, lightAt[i], .3) : 0;
    const pu = L > 0 && L < 1 ? 1 + .12 * Math.sin(Math.PI * L) : 1;
    const dim = m.lit ? 1 : 1 - .45 * anyLit;
    g.save(); g.globalAlpha = d * dim; g.translate(x + 90, y - 60 * (1 - d) + 46); g.scale(pu, pu);
    put(g, m.white, 0, 0, { ax: .5, ay: .5 });
    if (L > 0 && m.lit) put(g, m.lit, 0, 0, { ax: .5, ay: .5, a: L });
    g.restore();
  });
}

// ── S12–S15: the heart chapter ──
// the heart as a loop: body → right atrium → right ventricle → lungs → left atrium → left ventricle → body
const HB = { lungs: [-100, -276, 200, 66], ra: [-200, -164, 176, 104], rv: [-200, -12, 176, 104], la: [24, -164, 176, 104], lv: [24, -12, 176, 104], body: [-130, 206, 260, 66] };
const HA = {
  bodyRa: [[-130, 239], [-238, 239], [-238, -112], [-200, -112]],
  raRv: [[-112, -60], [-112, -12]],
  rvLungs: [[-24, 40], [0, 40], [0, -210]],
  lungsLa: [[100, -243], [238, -243], [238, -112], [200, -112]],
  laLv: [[112, -60], [112, -12]],
  lvBody: [[112, 92], [112, 206]],
};
const LAB = { lungs: ['LUNGS'], ra: ['RIGHT', 'ATRIUM'], rv: ['RIGHT', 'VENTRICLE'], la: ['LEFT', 'ATRIUM'], lv: ['LEFT', 'VENTRICLE'], body: ['BODY'] };
function boxLabel(s, key, lines, col, size = 21, k = 1) {
  const [x, y, w, h] = HB[key];
  s.save(); s.font = COND(size, 800); s.fillStyle = col; s.textAlign = 'center';
  if (k < 1) { s.beginPath(); s.rect(x, y, w * k, h); s.clip(); }
  lines.forEach((l, i) => s.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * (size + 4) + size * .36));
  s.restore();
}
function heartBook(s) {
  const fillOf = { lungs: C.putty, body: C.putty, ra: C.blueSoft, rv: C.blueSoft, la: '#FBE1E7', lv: '#FBE1E7' };
  const inkOf2 = { lungs: C.gr, body: C.gr, ra: C.blueDeep, rv: C.blueDeep, la: '#B7476A', lv: '#B7476A' };
  for (const k in HB) { const [x, y, w, h] = HB[k]; s.fillStyle = fillOf[k]; s.beginPath(); s.roundRect(x, y, w, h, 16); s.fill(); boxLabel(s, k, LAB[k], inkOf2[k]); }
  const gg = g; g = s; for (const a of Object.values(HA)) arrowLine(a, { lw: 4.5, col: C.gr }); g = gg;
}
/** The heart as you draw it from memory: right atrium and right ventricle swapped, the trip to the lungs left out. */
function heartDrawn(cx, cy, sc, k, t) {
  g.save(); g.translate(cx, cy); g.scale(sc, sc);
  const order = ['ra', 'rv', 'la', 'lv', 'body'];
  let tip = null;
  order.forEach((key, i) => {
    const kk = win(k, i * .08, .08); if (kk <= 0) return;
    const [x, y, w, h] = HB[key], pts = rrPts(x, y, w, h, 14);
    line(g, [...pts, pts[0]], { lw: 3.4, col: C.gr, upto: kk }); if (kk < 1) tip = tipOf([...pts, pts[0]], kk);
  });
  ['bodyRa', 'raRv', 'laLv', 'lvBody'].forEach((a, i) => { const kk = win(k, .42 + i * .06, .06); if (kk > 0) { arrowLine(HA[a], { lw: 3.4, col: C.gr, upto: kk }); if (kk < 1) tip = tipOf(HA[a], kk); } });
  const labs = [['ra', LAB.rv], ['rv', LAB.ra], ['la', LAB.la], ['lv', LAB.lv], ['body', LAB.body]];   // the first two swapped
  labs.forEach(([key, l], i) => { const kk = win(k, .68 + i * .064, .064); if (kk > 0) { boxLabel(g, key, l, C.gr, 21, kk); if (kk < 1) { const [x, y, w, h] = HB[key]; tip = [x + w * kk, y + h / 2]; } } });
  g.restore();
  return tip && [cx + tip[0] * sc, cy + tip[1] * sc];
}
/** What the check adds in red: the lungs, and the swapped pair circled. kl, ks in [0, 1]; flash pulses them. */
function heartRed(cx, cy, sc, kl, ks, flash) {
  g.save(); g.translate(cx, cy); g.scale(sc, sc);
  const lw = 4 + 2 * flash; let tip = null;
  if (kl > 0) {
    const [x, y, w, h] = HB.lungs, pts = rrPts(x, y, w, h, 14), a = win(kl, 0, .35);
    line(g, [...pts, pts[0]], { lw, col: RED, upto: a }); if (a < 1) tip = tipOf([...pts, pts[0]], a);
    const l = win(kl, .35, .25); if (l > 0) { boxLabel(g, 'lungs', LAB.lungs, RED, 22, l); if (l < 1) tip = [x + w * l, y + h / 2]; }
    const a1 = win(kl, .6, .2), a2 = win(kl, .8, .2);
    if (a1 > 0) { arrowLine(HA.rvLungs, { lw, col: RED, upto: a1 }); if (a1 < 1) tip = tipOf(HA.rvLungs, a1); }
    if (a2 > 0) { arrowLine(HA.lungsLa, { lw, col: RED, upto: a2 }); if (a2 < 1) tip = tipOf(HA.lungsLa, a2); }
  }
  if (ks > 0) {
    const e = ellipse(-112, -10, 150, 200, 48), a = win(ks, 0, .6);
    line(g, e, { lw, col: RED, upto: a }); if (a < 1) tip = tipOf(e, a);
    const sw = win(ks, .6, .4);
    if (sw > 0) {
      const p1 = [[-300, -90], [-326, -10], [-300, 70]]; arrowLine(p1, { lw, col: RED, upto: sw, head: 14 });
      if (sw > .98) arrowLine([...p1].reverse(), { lw, col: RED, upto: 1, head: 14 });
      if (sw < 1) tip = tipOf(p1, sw);
    }
  }
  g.restore();
  return tip && [cx + tip[0] * sc, cy + tip[1] * sc];
}
function redPenAt(tip, a = 1) { if (tip && a > 0) put(g, SP.redPen, tip[0], tip[1], { ax: 0, ay: .5, r: -.8, a }); }

// the book: open (two pages), closing (the cover swings over), closed; sp = the spine's x, s = scale
function book(cx, cy, s, openK, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.scale(s, s); g.translate(-260 * (1 - clamp(openK)), 0);
  // openK: 1 open, 0 closed (the cover lies on the right page)
  if (openK > .5) put(g, SP.bookBack, 0, 0, { ax: .5, ay: .5, a: 1 });
  else { g.save(); g.shadowColor = 'rgba(46,50,82,.16)'; g.shadowBlur = 28; g.shadowOffsetY = 10; g.fillStyle = tone(C.blueDeep, -.05); g.beginPath(); g.roundRect(-6, -332, 538, 664, 22); g.fill(); g.restore(); }
  put(g, SP.pageR, 0, 0, { ax: 0, ay: .5 });
  const c = Math.cos(Math.PI * (1 - openK));                  // 1 open … -1 closed
  if (c > 0) put(g, SP.pageL, 0, 0, { ax: 1, ay: .5, sx: c });
  else put(g, SP.cover, 0, 0, { ax: 0, ay: .5, sx: -c });
  if (openK > .5) { g.fillStyle = 'rgba(46,50,82,.08)'; g.fillRect(-10, -320, 20, 640); }
  g.restore();
}
const SHEET = { x: 6660, s: 1 };                          // S13: the blank page, its centre x
const HD = { dx: 20, dy: 18, s: .92 };                    // the heart drawn on it: offset from the sheet's centre, scale
const hp = p => [SHEET.x + HD.dx + p[0] * HD.s, HT.y + HD.dy + p[1] * HD.s];
function heartChapter(t) {
  if (t < K.s12 - 1.5 || t > K.s16 + 1.6) return;
  const y = HT.y;
  // S12: the chapter, open; read once; closed. S13: aside, closed while you write, open to check. S14: away.
  const intro = E.out(win(t, K.real12 - .2, .6));
  const aside = E.io(win(t, K.s13 + .05, 1.0));
  const open1 = E.io(win(t, K.heart - .45, .8)), closeK = E.io(win(t, K.close - .05, .7)), openK2 = E.io(win(t, K.open - .05, .7));
  const openK = open1 - closeK + openK2;
  const leave = E.in(win(t, K.s14 + .1, .7));
  const bxC = lerp(6290, 5800, aside), bs = lerp(1, .7, aside) * (.94 + .06 * intro);
  if (intro > 0 && leave < 1) book(bxC, y + 20 + 40 * (1 - intro), bs, clamp(openK), intro * (1 - leave));
  // "read the chapter once": one tally by the book
  const once = win(t, K.read12 - .05, .4) * (1 - win(t, K.s13 - .2, .4));
  if (once > 0) { g.save(); g.globalAlpha = once; const rx = 6290 + 560 - 260 * (1 - clamp(openK)); caps(g, 'READ', rx, y - 230, 20, C.ink2, 'left'); tallies(rx + 12, y - 150, 1, C.blueDeep, { h: 54 }); g.restore(); }
  // S13: the blank page, three minutes, what you remember
  const sh = pop(t, K.blank13 - .1, .5) * (1 - E.in(win(t, K.s15 + .1, .6)));
  if (sh > 0) {
    const sx = SHEET.x, sy = y + 10;
    g.save(); g.translate(sx, sy); g.scale(sh, sh); g.translate(-sx, -sy);
    put(g, SP.blank, sx, sy, { ax: .5, ay: .5 });
    const dk = win(t, K.draw - .05, K.peeking + .1 - K.draw);
    const tip = heartDrawn(sx + HD.dx, sy + HD.dy - 10, HD.s, dk, t);
    if (dk > 0 && dk < 1) pencilAt(tip);
    // three minutes, running while you write
    const tm = pop(t, K.three13 - .1, .45) * (1 - win(t, K.open - .2, .4));
    if (tm > 0) {
      const left = 180 * (1 - win(t, K.three13 + .2, K.open - .5 - K.three13)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
      g.save(); g.translate(sx + 230, sy - 290); g.scale(tm, tm); chip(g, `${mm}:${String(ss).padStart(2, '0')}`, 0, 0, { size: 30, align: 'center' }); g.restore();
    }
    // the check, in red
    const kl = win(t, K.different - .05, 1.25), ks = win(t, K.add - .05, 1.0);
    const flash = Math.max(0, Math.sin(Math.PI * win(t, K.didnt - .15, .9)), Math.sin(Math.PI * win(t, K.redMark - .1, .8)));
    const rt = heartRed(sx + HD.dx, sy + HD.dy - 10, HD.s, kl, ks, flash);
    const penA = vis(t, K.different - .35, K.add + 1.1, .25);
    if (penA > 0) redPenAt(rt || [sx + 280, sy - 220], penA);
    g.restore();
  }
  notesCard(t);
  dates(t);
}

// S14: the notes card; S15: it comes back on the dates
const NC = { x: 7000, y: HT.y - 140 };
function flapK(t) { return 1 - E.io(win(t, K.folded - .1, .7)) + E.io(win(t, K.lungs - .35, .6)); }
function notesCard(t, at = null) {
  const q = pop(t, K.question14 - .6, .5); if (q <= 0) return;
  // in S15 it shrinks and travels to each date
  const d = [K.tomorrow, K.three15, K.week15].map(a => E.io(win(t, a - .55, .7)));
  const s15 = E.io(win(t, K.come - .2, .8));
  let x = NC.x, y = NC.y, s = 1;
  const above = i => [DATES[i] - 223, HT.y - 390];
  if (s15 > 0) { x = lerp(x, above(0)[0], s15); y = lerp(y, above(0)[1], s15); s = lerp(1, .62, s15); }
  for (const i of [1, 2]) if (d[i] > 0) { x = lerp(above(i - 1)[0], above(i)[0], d[i]); y = above(i)[1] - 50 * Math.sin(Math.PI * d[i]); }
  const anki = E.io(win(t, K.rather - .1, .8));
  g.save(); g.globalAlpha = q * (1 - anki * .8); g.translate(x, y); g.scale(s * Math.min(1, q), s * Math.min(1, q));
  put(g, SP.notesBack, 0, 0, { ax: 0, ay: 0 });
  put(g, SP.notesQ, 0, 0, { ax: 0, ay: 0 });
  // the two questions the red marks became
  const hl = vis(t, K.where - .1, K.s15 - .1, .3);
  if (hl > 0) { g.save(); g.globalAlpha *= hl; g.fillStyle = C.orangeSoft; g.beginPath(); g.roundRect(12, 12, 446, 128, 16); g.fill(); g.restore(); }
  const qs = [['Where does the blood go', 'after the right ventricle?'], ['Which right chamber does', 'the blood enter first?']];
  qs.forEach((l, i) => {
    const k = win(t, K.question14 + .1 + i * .35, .5); if (k <= 0) return;
    g.save(); g.globalAlpha *= k; chip(g, `Q${i + 1}`, 26, 48 + i * 150, { size: 17, star: true });
    g.font = COND(26, 700); g.fillStyle = C.gr; g.fillText(l[0], 112, 56 + i * 150); g.fillText(l[1], 112, 92 + i * 150); g.restore();
  });
  // the answers, on a flap that folds under
  const f = clamp(flapK(t));
  if (f > .02) {
    g.fillStyle = C.roundWarm; g.beginPath(); g.roundRect(470, 0, 250 * f, 300, [0, 22, 22, 0]); g.fill();
    const fa = clamp((f - .93) / .07); if (fa > 0) put(g, SP.notesA, 470, 0, { ax: 0, ay: 0, a: fa });
  }
  else { g.fillStyle = tone(C.roundWarm, -.04); g.beginPath(); g.roundRect(470, 0, 22, 300, [0, 12, 12, 0]); g.fill(); }
  if (f > .9) { const tk = win(t, K.lungs + .1, .4); if (tk > 0) tick(470 + 222, 72, 2.2, OK, tk); }
  g.restore();
  // "instead of reading it again"
  const np = vis(t, K.instead - .15, K.where, .3); if (np > 0) noPage(x + 600 * s, y + 150 * s, .95 * s, np);
  // the red marks fly from the page to the card
  const fl = win(t, K.question14 - .75, .7);
  if (fl > 0 && fl < 1) [hp([0, -243]), hp([-112, -10])].forEach((p, i) => {
    const e = E.io(clamp(fl * 1.2 - i * .2)), to = [x + 40, y + 50 + i * 150];
    const px = lerp(p[0], to[0], e), py = lerp(p[1], to[1], e) - 120 * Math.sin(Math.PI * e);
    g.fillStyle = RED; g.beginPath(); g.arc(px, py, 12, 0, 7); g.fill();
  });
}
// S15: tomorrow, in three days, in a week
const DATES = [6300, 6900, 7500];
function dates(t) {
  if (t < K.s15 - 1) return;
  const anki = E.io(win(t, K.rather - .1, .8));
  const labels = ['TOMORROW', 'IN 3 DAYS', 'IN A WEEK'], at = [K.tomorrow, K.three15, K.week15];
  DATES.forEach((x, i) => {
    const q = pop(t, at[i] - .15, .45), y = HT.y - 140;
    const slot = win(t, K.come - .1, .5) * (1 - win(t, at[i] - .15, .3)) * (1 - anki);
    if (slot > 0) { g.save(); g.globalAlpha = slot * .9; g.strokeStyle = C.line; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.roundRect(x - 150, y, 300, 330, 22); g.stroke(); g.setLineDash([]); caps(g, labels[i], x, y + 42, 22, C.grey, 'center'); g.restore(); }
    if (q <= 0) return;
    g.save(); g.globalAlpha = 1 - .7 * anki; g.translate(x, y + 165); g.scale(q, q); g.translate(-x, -(y + 165));
    put(g, SP.date, x - 150, y, { ax: 0, ay: 0 });
    caps(g, labels[i], x, y + 42, 22, C.cream, 'center');
    // how many you missed: 2, then 1, then none; and how long it took
    const mk = win(t, K.miss - .1 + i * .32, .35);
    if (mk > 0) {
      g.save(); g.globalAlpha *= mk;
      for (let j = 0; j < 2; j++) { const ok = j < i; (ok ? tick : cross)(x - 40 + j * 80, y + 250, 2.2, ok ? OK : NO); }
      caps(g, `MISSED ${2 - i}`, x, y + 304, 17, C.ink2, 'center');
      g.restore();
    }
    const tk = pop(t, K.less15 - .2 + i * .3, .4);
    if (tk > 0) { g.save(); g.translate(x, y + 150); g.scale(tk, tk); chip(g, `${[40, 20, 8][i]} s`, 0, 0, { size: 26, align: 'center', bg: i ? C.orange : C.grey, fg: i ? C.gr : C.cream }); g.restore(); }
    g.restore();
  });
  // "a flashcard app like Anki will keep them for you"
  const ap = pop(t, K.rather + .2, .55);
  if (ap > 0) {
    const x = 6900, y = HT.y - 10;
    g.save(); g.translate(x, y); g.scale(ap, ap); g.translate(-x, -y);
    put(g, SP.anki, x, y, { ax: .5, ay: .5 });
    const ans = win(t, K.flashcard - .1, .4);
    if (ans > 0) {
      g.save(); g.globalAlpha = ans; g.fillStyle = C.line; g.fillRect(x - 330, y - 30, 660, 2);
      big(g, 'To the lungs', x, y + 40, 36, C.gr, 'center'); g.restore();
      const btn = [['Again', '10m'], ['Hard', '1d'], ['Good', '3d'], ['Easy', '6d']];
      btn.forEach(([b, iv], i) => {
        const bq = pop(t, K.flashcard + .15 + i * .1, .4); if (bq <= 0) return;
        const bxx = x - 270 + i * 180, byy = y + 130, good = i === 2 ? win(t, K.keep15 - .15, .35) : 0;
        g.save(); g.translate(bxx, byy); g.scale(bq * (1 + .08 * Math.sin(Math.PI * good)), bq * (1 + .08 * Math.sin(Math.PI * good)));
        g.fillStyle = good > 0 ? mixC(C.putty, C.orange, good) : C.putty; g.beginPath(); g.roundRect(-78, -34, 156, 68, 16); g.fill();
        caps(g, iv, 0, -6, 16, C.ink2, 'center'); big(g, b, 0, 24, 24, C.gr, 'center');
        g.restore();
      });
    }
    const nm = Math.sin(Math.PI * win(t, K.anki - .1, .6));
    if (nm > 0) { g.save(); g.strokeStyle = C.orange; g.lineWidth = 4; g.globalAlpha = nm; g.beginPath(); g.roundRect(x - 50, y - 235 + 4, 100, 40, 14); g.stroke(); g.restore(); }
    g.restore();
  }
}
const mixC = (a, b, k) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };

// ── S16–S17: your turn: the prompts, the countdown, the answers ──
const PR = { x: 6290, y: YT.y - 380, rows: [YT.y - 200, YT.y + 20, YT.y + 240] };
function yourTurn(t) {
  if (t < K.s16 - 1 || t > K.s18 + 1.6) return;
  const slide = E.io(win(t, K.s17 - .1, .9));
  const sx = lerp(PR.x, 5960, slide);
  // "the topic is this video": this video, playing; on "Pause" it stops and shrinks into the pause button
  player(t, PR.x + 420, YT.y - 430);
  // the pause button, and after the voice, the countdown to the answers
  const pb = pop(t, K.pause + .4, .45) * (1 - win(t, K.s17 - .1, .4));
  if (pb > 0) {
    const px = PR.x + 420, py = YT.y - 430, pu = 1 + .07 * Math.sin(Math.PI * win(t, K.notesEnd + .2, .8)) + .05 * Math.sin(Math.PI * win(t, K.pause - .1, .6));
    g.save(); g.translate(px, py); g.scale(pb * pu, pb * pu); put(g, SP.pause, 0, 0, { ax: .5, ay: .5 }); g.restore();
    const cd = win(t, K.notesEnd + 1.5, K.s17 - K.notesEnd - 1.6);
    if (cd > 0 && cd < 1) {
      g.save(); g.globalAlpha = pb; line(g, ellipse(px, py, 92, 92, 64, -Math.PI / 2).slice(0, 1 + Math.round(64 * (1 - cd))), { lw: 7, col: C.orange }); g.restore();
      const n = Math.ceil(5 * (1 - cd));
      g.save(); g.globalAlpha = pb; caps(g, 'ANSWERS IN', px + 128, py - 6, 20, C.ink2, 'left'); big(g, String(n), px + 128, py + 48, 52, C.rust, 'left'); g.restore();
    }
  }
  // the sheet you write on
  const sh = pop(t, K.blank16 - .15, .55);
  if (sh > 0) {
    g.save(); g.translate(sx, YT.y); g.scale(sh, sh); g.translate(-sx, -YT.y);
    put(g, SP.sheet, sx, PR.y, { ax: .5, ay: 0 });
    const tm = pop(t, K.two16 - .1, .45);
    if (tm > 0) { g.save(); g.translate(sx - 210, PR.y + 56); g.scale(tm, tm); chip(g, '2:00', 0, 0, { size: 28, align: 'center' }); g.restore(); }
    const rowAt = [K.why16, K.groups16 - .25, K.three16];
    PR.rows.forEach((ry, i) => {
      const q = pop(t, rowAt[i] - .15, .45); if (q <= 0) return;
      const lx = sx - 250;
      g.save(); g.globalAlpha = Math.min(1, q);
      big(g, `${i + 1}`, lx, ry + 18, 44, C.grey, 'left');
      g.save(); g.translate(lx + 96, ry); g.scale(i ? 1.3 : 1.4, i ? 1.3 : 1.4); rowIcon(i, 0, 0, q); g.restore();
      g.fillStyle = C.line; g.fillRect(lx + 50, ry + 110, 450, 3);
      g.font = COND(24, 700); g.fillStyle = C.ink2; g.textAlign = 'left';
      [['Why re-reading', 'fools you'], ['The two groups', 'and their numbers'], ['The three steps', '']][i].forEach((l, k) => g.fillText(l, lx + 272, ry + 4 + k * 30));
      // S17: what you wrote from memory, and what the check finds
      const wr = win(t, K.writing17 - .1 + i * .35, .7);
      if (wr > 0) {
        if (i === 1) {
          const tp = scribble(lx + 60, ry + 88, 160, wr, 3 + i);
          for (const [bx_, n] of [[lx + 250, 0], [lx + 360, 1]]) if (wr > .5 + n * .2) { g.strokeStyle = C.grey; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.roundRect(bx_, ry + 62, 80, 44, 10); g.stroke(); g.setLineDash([]); big(g, '%', bx_ + 88, ry + 98, 30, C.grey, 'left'); }
          if (wr < 1) pencilAt(tp);
        } else { const tp = scribble(lx + 60, ry + 88, 400, wr, 3 + i); if (wr < 1) pencilAt(tp); }
      }
      const tk = win(t, K.done17 - .1 + (i === 2 ? .25 : 0), .4);
      if (tk > 0 && i !== 1) tick(lx + 484, ry + 58, 2.6, OK, tk);
      const gp = win(t, K.gaps17 - .1, .5);
      if (gp > 0 && i === 1) { line(g, ellipse(lx + 345, ry + 84, 150, 42, 44), { lw: 4.5, col: C.rust, upto: gp }); }
      g.restore();
    });
    g.restore();
  }
  // S17: the answers, row for row
  const ap = E.out(win(t, K.s17 + .1, .8));
  if (ap > 0) {
    const ax = lerp(7400, 6640, ap);
    g.save(); g.globalAlpha = Math.min(1, ap * 1.5);
    put(g, SP.sheet, ax, PR.y, { ax: .5, ay: 0 });
    chip(g, 'ANSWERS', ax - 250, PR.y + 56, { size: 22, bg: C.teal });
    PR.rows.forEach((ry, i) => {
      const q = pop(t, K.check17 + .25 + i * .32, .45); if (q <= 0) return;
      const lx = ax - 250;
      g.save(); g.globalAlpha *= Math.min(1, q);
      big(g, `${i + 1}`, lx, ry + 18, 44, C.grey, 'left');
      answerRow(i, lx + 56, ry);
      g.restore();
    });
    g.restore();
  }
  // the gap becomes a question for later
  const qf = win(t, K.questions17 - .5, 1.6);
  if (qf > 0) {
    const e = E.io(qf), from = [5960 + 95, PR.rows[1] + 84], to = [6290, YT.y - 452];
    const x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e) - 90 * Math.sin(Math.PI * e), s = lerp(.8, 1.15, e);
    g.save(); g.translate(x, y); g.scale(s, s);
    put(g, SP.qcard, 0, 0, { ax: .5, ay: .5 });
    g.font = COND(19, 700); g.fillStyle = C.gr; g.fillText('What did each group', -46, -5); g.fillText('keep a week later?', -46, 21);
    g.restore();
  }
}
function player(t, px, py) {
  const q = pop(t, K.turn16 - .3, .55), ex = E.io(win(t, K.pause + .15, .5)), fa = 1 - win(t, K.pause + .47, .18);
  if (q <= 0 || fa <= 0) return;
  const cx = lerp(6290, px, ex), cy = lerp(YT.y - 50, py, ex), s = q * lerp(1.25, .2, ex), W = 960, H = 540;
  const mmss = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  g.save(); g.globalAlpha *= fa; g.translate(cx, cy); g.scale(s, s);
  // the window
  g.save(); g.shadowColor = 'rgba(46,50,82,.22)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
  g.fillStyle = C.cream; g.beginPath(); g.roundRect(-W / 2 - 22, -H / 2 - 22, W + 44, H + 128, 28); g.fill(); g.restore();
  // the screen: this video's title, as it ends
  g.save(); g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, 14); g.clip();
  g.fillStyle = C.paper; g.fillRect(-W / 2, -H / 2, W, H);
  g.fillStyle = C.round; g.beginPath(); g.arc(0, 0, 210, 0, 7); g.fill();
  big(g, 'Active Recall', 0, 18, 72, C.gr, 'center');
  g.restore();
  // the controls: the playhead runs with the voice and stops on "Pause"
  const now = Math.min(t, K.pause), x0 = -W / 2 + 92, x1 = W / 2 - 200, y = H / 2 + 52, X = lerp(x0, x1, clamp(now / K.total));
  const paused = t >= K.pause;
  g.fillStyle = C.gr;
  if (paused) { g.beginPath(); g.moveTo(-W / 2 + 18, y - 21); g.lineTo(-W / 2 + 56, y); g.lineTo(-W / 2 + 18, y + 21); g.closePath(); g.fill(); }
  else { g.fillRect(-W / 2 + 18, y - 21, 13, 42); g.fillRect(-W / 2 + 42, y - 21, 13, 42); }
  line(g, [[x0, y], [x1, y]], { lw: 8, col: C.putty });
  line(g, [[x0, y], [X, y]], { lw: 8, col: C.orange });
  const pv = win(t, K.video16 - .05, 1.1);
  if (pv > 0 && pv < 1) for (const d of [0, .35]) { const k = clamp((pv - d) / .65); if (k > 0 && k < 1) { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = C.orange; g.lineWidth = 4; g.beginPath(); g.arc(X, y, 14 + 40 * E.out(k), 0, 7); g.stroke(); g.restore(); } }
  g.fillStyle = C.orange; g.beginPath(); g.arc(X, y, 13 + 4 * Math.sin(Math.PI * pv), 0, 7); g.fill();
  caps(g, `${mmss(now)} / ${mmss(K.total)}`, W / 2 + 2, y + 11, 30, C.ink2, 'right');
  g.restore();
}
function rowIcon(i, x, y, q) {
  if (i === 0) {           // why re-reading fools you: the familiar, highlighted page
    put(g, SP.mini, x + 30, y - 6, { ax: .5, ay: .5, sx: .9, sy: .9 });
    g.save(); g.globalAlpha *= .75; g.fillStyle = C.yellow; g.fillRect(x + 8, y - 16, 44, 7); g.fillRect(x + 8, y + 2, 36, 7); g.restore();
  } else if (i === 1) {    // the study's two groups and their numbers
    put(g, SP.avatar[0], x + 14, y, { ax: .5, ay: .5, sx: .62, sy: .62 }); put(g, SP.avatar[1], x + 70, y, { ax: .5, ay: .5, sx: .62, sy: .62 });
  } else {                 // the three steps
    [0, 1, 2].forEach(j => { g.fillStyle = j ? C.cream : C.orange; g.strokeStyle = C.line; g.lineWidth = 3; g.beginPath(); g.arc(x + 4 + j * 44, y, 17, 0, 7); g.fill(); g.stroke(); caps(g, String(j + 1), x + 4 + j * 44, y + 7, 17, C.gr, 'center'); });
  }
}
function answerRow(i, x, y) {
  if (i === 0) {
    g.save(); g.translate(x + 120, y); g.rotate(-.05); chip(g, 'RECOGNITION', 0, 0, { size: 26, align: 'center', bg: C.blueDeep }); g.restore();
    big(g, '≠ RECALL', x + 250, y + 12, 34, C.rust, 'left');
  } else if (i === 1) {
    [[0, '14 reads → 40%'], [1, '3 reads → 61%']].forEach(([j, s], k) => {
      put(g, SP.avatar[j], x + 22, y - 30 + k * 60, { ax: .5, ay: .5, sx: .5, sy: .5 });
      big(g, s, x + 60, y - 18 + k * 60, 30, inkOf(j), 'left');
    });
    caps(g, 'A WEEK LATER', x + 380, y + 82, 15, C.grey, 'center');
  } else {
    const steps = ['BLANK PAGE', 'Q&A NOTES', 'COME BACK'];
    steps.forEach((s, j) => { caps(g, s, x + 10, y - 30 + j * 38, 19, C.gr, 'left'); g.fillStyle = C.orange; g.beginPath(); g.arc(x - 6, y - 37 + j * 38, 6, 0, 7); g.fill(); });
  }
}

// ── S18: tonight ──
function tonight(t) {
  if (t < K.s18 - 1.5) return;
  const y0 = FN.y - 300;
  const tq = pop(t, K.tonight - .15, .45);
  if (tq > 0) { g.save(); g.translate(5620, FN.y - 400); g.scale(tq, tq); moon(0, 0); chip(g, 'TONIGHT', 36, 0, { size: 28 }); g.restore(); }
  // your own notes: a page; face down; face up again to check
  const nq = pop(t, K.page18 - .15, .5);
  if (nq > 0) {
    const x = 5800, flipDown = E.io(win(t, K.face18 - .2, .6)), flipUp = E.io(win(t, K.check18 - .25, .6));
    const c = Math.cos(Math.PI * clamp(flipDown - flipUp));
    g.save(); g.translate(x, y0 + 310); g.scale(nq, nq); g.translate(-x, -(y0 + 310));
    if (c >= 0) {
      put(g, SP.notes18, x, y0, { ax: .5, ay: 0, sx: c });
      if (c > .3) { g.save(); g.translate(x, 0); g.scale(c, 1); g.translate(-x, 0); for (let i = 0; i < 9; i++) scribble(x - 200, y0 + 130 + i * 52, i % 4 === 3 ? 230 : 380, 1, 40 + i, C.ink2, 2.6); g.restore(); }
    } else put(g, SP.notes18back, x, y0, { ax: .5, ay: 0, sx: -c });
    g.restore();
  }
  // a blank sheet: what you remember; the check marks two gaps; they become questions for tomorrow
  const sq = pop(t, K.face18 + .2, .5);
  if (sq > 0) {
    const x = 6340;
    g.save(); g.translate(x, y0 + 310); g.scale(sq, sq); g.translate(-x, -(y0 + 310));
    put(g, SP.sheet18, x, y0, { ax: .5, ay: 0 });
    const lines = [[380, 1], [300, 2], [0, 3], [340, 4], [260, 5], [0, 6], [360, 7]];
    let tip = null;
    lines.forEach(([w, s], i) => { const k = win(t, K.write18 - .1 + i * .2, .22); if (k > 0 && w) { const tp = scribble(x - 200, y0 + 110 + i * 64, w, k, 60 + s, C.gr, 2.8); if (k < 1) tip = tp; } });
    if (tip) pencilAt(tip);
    [2, 5].forEach((row, j) => {
      const gk = win(t, K.check18 + .35 + j * .35, .4);
      if (gk > 0) line(g, ellipse(x - 20, y0 + 104 + row * 64, 200, 32, 44), { lw: 4.5, col: C.rust, upto: gk });
    });
    g.restore();
  }
  const dq = pop(t, K.gaps18 - .2, .45);
  if (dq > 0) {
    const x = 6960, y = y0 + 300;
    g.save(); g.translate(x, y); g.scale(dq, dq); g.translate(-x, -y);
    put(g, SP.date, x - 150, y - 160, { ax: 0, ay: 0 });
    caps(g, 'TOMORROW', x, y - 160 + 42, 22, C.cream, 'center');
    const hl = Math.sin(Math.PI * win(t, K.tomorrow18 - .1, .7));
    if (hl > 0) { g.save(); g.globalAlpha = hl; g.strokeStyle = C.orange; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 158, y - 168, 316, 346, 26); g.stroke(); g.restore(); }
    g.restore();
    [2, 5].forEach((row, j) => {
      const f = win(t, K.gaps18 + .2 + j * .3, .9); if (f <= 0) return;
      const e = E.io(f), from = [6340 - 20, y0 + 104 + row * 64], to = [x, y - 30 + j * 110];
      const px = lerp(from[0], to[0], e), py = lerp(from[1], to[1], e) - 60 * Math.sin(Math.PI * e), s = lerp(.45, .82, e);
      g.save(); g.translate(px, py); g.scale(s, s); put(g, SP.qcard, 0, 0, { ax: .5, ay: .5 }); scribble(-80, 2, 190, 1, 90 + j, C.gr, 3.2); g.restore();
    });
  }
}
function moon(x, y) {
  g.save(); g.fillStyle = C.yellowDeep; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x + 11, y - 8, 19, 0, 7); g.fill(); g.restore();
}

// ── the world after S05 ──
export function draw2(t) {
  if (t < K.s6 - 1) return;
  paper(t); table(t); results(t); cards9(t); exp1(t); review(t); heartChapter(t); yourTurn(t); tonight(t);
}

// ── screen layer: the three steps, the lesson bar at the end of each part, the title ──
const STEPS = ['BLANK PAGE', 'Q&A NOTES', 'COME BACK'];
function stepper(t) {
  const a = win(t, K.three12 - .1, .5) * (1 - win(t, K.s16 + .2, .5)); if (a <= 0) return;
  const at = [K.first13, K.second, K.third];
  g.save(); g.globalAlpha = a; g.font = COND(22, 700);
  const ws = STEPS.map(s => { g.letterSpacing = '3.5px'; return g.measureText(s).width + 92; }); g.letterSpacing = '0px';
  const gap = 56, total = ws.reduce((x, y) => x + y, 0) + gap * 2; let x = 960 - total / 2; const y = 74;
  STEPS.forEach((s, i) => {
    const q = pop(t, K.three12 + i * .18, .45), on = win(t, at[i] - .1, .35), done = i < 2 ? win(t, at[i + 1] - .1, .35) : win(t, K.s16 - .2, .3);
    const w = ws[i];
    if (i) line(g, [[x - gap + 8, y], [x - 8, y]], { lw: 4, col: C.line });
    g.save(); g.translate(x + w / 2, y); g.scale(q, q); g.translate(-(x + w / 2), -y);
    g.save(); g.shadowColor = 'rgba(46,50,82,.12)'; g.shadowBlur = 16; g.shadowOffsetY = 5;
    g.fillStyle = on > 0 && done < 1 ? mixC(C.cream, C.orange, on * (1 - done)) : done > 0 ? mixC(C.cream, C.orangeSoft, done) : C.cream;
    g.beginPath(); g.roundRect(x, y - 30, w, 60, 30); g.fill(); g.restore();
    g.fillStyle = on > 0 ? C.gr : C.putty; g.beginPath(); g.arc(x + 30, y, 21, 0, 7); g.fill();
    if (done > .5) tick(x + 30, y + 2, 1.4, C.cream, 1); else caps(g, String(i + 1), x + 30, y + 8, 21, on > 0 ? C.cream : C.ink2, 'center');
    g.globalAlpha *= on; caps(g, s, x + 62, y + 8, 22, C.gr, 'left');
    g.restore();
    x += w + gap;
  });
  g.restore();
}
export function overlay2(t) {
  if (t < K.s6 - 1) return;
  stepper(t);
  // the title, after the last word
  const ti = E.io(win(t, K.more18 + .25, .7));
  if (ti > 0) {
    g.save(); g.globalAlpha = ti; g.fillStyle = C.paper; g.fillRect(0, 0, 1920, 1080);
    const z = 1 + .03 * win(t, K.more18 + .25, 3.5);
    g.translate(960, 520); g.scale(z, z);
    g.fillStyle = C.round; g.beginPath(); g.arc(0, -10, 380, 0, 7); g.fill();
    const a = E.out(win(t, K.more18 + .45, .6)); g.globalAlpha = ti * a;
    big(g, 'Active Recall', 0, -10 + 20 * (1 - a), 120, C.gr, 'center');
    STEPS.forEach((s_, i) => {
      const q = pop(t, K.more18 + .9 + i * .2, .45); if (q <= 0) return;
      g.save(); g.translate((i - 1) * 300, 110); g.scale(q, q); chip(g, `${i + 1}  ${s_}`, 0, 0, { size: 26, align: 'center', bg: i ? C.cream : C.orange, fg: C.gr }); g.restore();
    });
    g.restore();
  }
}
