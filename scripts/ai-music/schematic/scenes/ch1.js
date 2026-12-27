// Chapter 1 · the opening, as one continuous shot over one dark board ("the lullaby's world", D) that a camera travels:
// S01 our-song (close on the prompt card while nine words type; the camera pulls back to the waterfall as the machine
// works, and the song arrives full-bleed), S02 the-promise (enters as a 'match': the camera pulls back out of the
// waterfall, which turns out to be "song A" in a blind test on cream paper; 97 owns the frame; on "So" the camera goes
// back into song A, the prompt returns, and the promise plays out full-bleed: 9,000 guesses, the hidden fingerprint).
import {
  C, g, clamp, lerp, win, E, vis, fmt, alpha, at, text, measure, label, tag, line, rr, person, camera,
  ridge, ridgeRow, scope, spectro, specAt, glow, SCR, INKD, INKD2,
} from '../kit.js';
import { PROMPT, SONG, CHORUS1, CUE1, promptCard, fan, chipTone, rnd } from './common.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const hexMix = (a, b, p) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(p)).toString(16).padStart(2, '0')).join(''); };

const CAN_TELL = new Set([23, 58, 86]);
const ORDER = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => rnd(a + 7) - rnd(b + 7));
const RANK = new Map(ORDER.map((v, k) => [v, k]));
// The blind test's whole crowd: 9,000 figures, 200 × 45, under the two songs. Its middle 20 × 5 are the hundred of the
// "97 out of 100": the view closes in on them until they stand where the hundred stand (HX, HY, 62 × 104 apart).
const HX = 262, HY = 520, CRW = { cols: 200, rows: 45, w: 7.4, h: 7.4 * 104 / 62, top: 474, c0: 90, r0: 20 }, CRK = 62 / CRW.w, RINGS = 48;
const CRO = [960 + (CRW.c0 + .5 - CRW.cols / 2) * CRW.w, CRW.top + (CRW.r0 + .67) * CRW.h], CRF = [(HX - CRK * CRO[0]) / (1 - CRK), (HY - CRK * CRO[1]) / (1 - CRK)];
/** Where the hundred's first figure stands at zoom k (1 = the whole crowd … CRK = the hundred). */
const crowdAt = k => [CRF[0] + (CRO[0] - CRF[0]) * k, CRF[1] + (CRO[1] - CRF[1]) * k];
/** The other 8,900 as rings from the middle outwards (one path a ring, around the hundred's first figure, at zoom 1). */
let RING = null;
function crowdRings() {
  if (RING) return RING;
  RING = Array.from({ length: RINGS }, () => new Path2D());
  const z = 56 / CRK;
  for (let r = 0; r < CRW.rows; r++) for (let c = 0; c < CRW.cols; c++) {
    if (c >= CRW.c0 && c < CRW.c0 + 20 && r >= CRW.r0 && r < CRW.r0 + 5) continue;
    const u = Math.hypot((c + .5) / CRW.cols - .5, (r + .5) / CRW.rows - .5) / Math.SQRT1_2 + .05 * (rnd(r * 211 + c) - .5);
    const q = RING[clamp(Math.floor(u * RINGS), 0, RINGS - 1)], x = (c - CRW.c0) * CRW.w, y = (r - CRW.r0) * CRW.h;
    q.moveTo(x + z * .3, y - z * .55); q.arc(x, y - z * .55, z * .3, 0, Math.PI * 2);
    q.moveTo(x - z * .5, y + z * .42); q.quadraticCurveTo(x - z * .5, y - z * .14, x, y - z * .14); q.quadraticCurveTo(x + z * .5, y - z * .14, x + z * .5, y + z * .42); q.closePath();
  }
  return RING;
}
const ROWS = 28, FR = 14, FC = 26;                 // waterfall rows; the token field (rows × columns)
// the first "a" said is "into a box", so the prompt's two are the 2nd and 3rd
const W9 = [['a', 2], ['nineties', 1], ['grunge', 1], ['lullaby', 1], ['about', 1], ['a', 3], ['robot', 1], ['falling', 1], ['asleep', 1]];

// ── the dark board (D): the waterfall fills the frame at the HOME camera; the prompt card lies off to its left ──
const RX = 180, RW = 1560, RY = 945, RH = 1000;     // the waterfall: front row's left end, width, baseline; height
const SCY = 996;                                  // the scope line under it
const CARD = { x: -500, y: 215, s: 1.25 };         // the prompt card (475 × 700 on the board)
const NODE = [322, 680];                           // where the prompt's wires enter the waterfall
const HOME = [960, 540, 1], CLOSE = [40, 545, 1.2], WIDE = [610, 600, .82], PUSH = 1.06;
// ── the paper (P): the blind test. Song A's box IS the dark board, seen small: board point d sits at BAC + (d − centre)·M
const BA = { x: 250, y: 60, w: 680, h: 290 }, BB = { x: 990, y: 60, w: 680, h: 290 }, M = BA.h / 1080;
const BAC = [BA.x + BA.w / 2, BA.y + BA.h / 2];
const REST = [960 - (BAC[0] - 960) / M, 540 - (BAC[1] - 540) / M, M];   // the board camera at which the paper sits 1:1
const BOXD = { x: 960 - BA.w / M / 2, y: 0, w: BA.w / M, h: 1080 };     // song A's box, in board units
// the whole song's spectrogram (the fingerprint beat) and the camera that closes in on the red lines
const GX = 150, GY = 170, GW = 1640, GH = 760, FN = 9, FY0 = GY + 44, FDY = 34;
const FINGER = [GX + GW - 590, FY0 + 250, 1.36];

/** Between two cameras [cx, cy, zoom]: zoom travels geometrically and the centre follows it, so a dolly runs straight. */
function mixCam(A, B, p) {
  if (p <= 0) return A; if (p >= 1) return B;
  const z = A[2] * Math.pow(B[2] / A[2], p), w = Math.abs(A[2] - B[2]) < 1e-6 ? p : (1 / A[2] - 1 / z) / (1 / A[2] - 1 / B[2]);
  return [lerp(A[0], B[0], w), lerp(A[1], B[1], w), z];
}
/** Where the song is at video time t: it plays for 4.5 s from the cue, then keeps drifting on slowly (never a still). */
const songAt = t => CHORUS1 + clamp(t - CUE1, 0, 4.5) + Math.max(0, t - CUE1 - 4.5) * .4;

/** Our lullaby on the board: the waterfall and the wave under it. lwK keeps lines the same weight on screen at any zoom. */
function lullaby(song, o = {}) {
  const { gain = 1, lwK = 1, spread = 0, front = SCR.HOT, back = SCR.LINE, wave = 1, rowAlpha = null } = o;
  ridge(RX, RY, RW, RH, { at: song, rows: ROWS, gain: gain * 1.05, spread, lw: 2.6 * lwK, front, back, rowAlpha });
  if (wave > 0) alpha(wave, () => glow(back, 10, () => scope(RX, SCY, RW, 64, { at: song, span: .08, color: back, lw: 2.5 * lwK, gain })));
}
/** The prompt card where it lies on the board; returns the card's own geometry (in card units) for the wires. */
function promptOnBoard(dx, o) {
  let P; at(CARD.x + dx, CARD.y, CARD.s, () => { P = promptCard(0, 0, 380, o); });
  return { right: CARD.x + dx + P.right * CARD.s, lineY: i => CARD.y + P.lineY(i) * CARD.s, top: CARD.y };
}
/** The readout top right while (and just after) the song plays. */
function readout(t, a) {
  const playing = t >= CUE1 && t < CUE1 + 4.5;
  alpha(a, () => text(`${playing ? '▶' : '❚❚'} ${mmss(clamp(t - CUE1, 0, 4.5))}`, 1850, 96, { size: 34, fam: 'mono', weight: 700, color: playing ? SCR.HOT : SCR.TXT, align: 'right' }));
}

// ── S01 · our-song ──────────────────────────────────────────────────────────────────────────────────────────────
// Close on the prompt card: nine words type, their wires run off to the right where the flat rows wait. "Wait about a
// minute": the camera travels along the wires to the waterfall while the bar fills. "…hands you this": the song
// arrives across the whole frame and plays (music cue, song 58.55 s) while the camera pushes in.
function theDemo(s) {
  const { t, lt, T, TE } = s;
  const tNine = T('nine'), tw = W9.map(([w, n]) => T(w, n)), te = W9.map(([w, n]) => TE(w, n)), tWait = T('about', 2);   // "About a minute later" (the board's S01 wording since 12-20)
  const typed = tw.map((a, i) => win(t, a - .05, Math.max(.12, te[i] - a))), caret = typed.findIndex(v => v < 1);
  const busy = t > tWait - .1, gIn = E.out(win(t, CUE1 - .15, .6));
  const pull = E.io(win(t, tWait - .2, CUE1 - .1 - (tWait - .2)));
  const cam = mixCam([CLOSE[0], CLOSE[1], lerp(1.08, CLOSE[2], .5 - .5 * Math.cos(Math.PI * win(t, 0, tWait)))], [960, 540, lerp(1, PUSH, clamp((t - CUE1) / (s.end - CUE1)))], pull);
  // the way in: an empty dark field; the flat rows draw on from the far one to the near one while the card rises
  const card = win(t, .12, 1.15), cardA = .5 - .5 * Math.cos(Math.PI * clamp(card * 1.5)), cardY = 70 * Math.pow(1 - card, 3);
  const rowIn = r => .5 - .5 * Math.cos(Math.PI * win(t, .1 + (ROWS - 1 - r) / (ROWS - 1) * .9, .7));
  camera(...cam, () => {
    // the prompt's wires, running to the waterfall; they go quiet once the song is there
    const P = promptOnBoard(9999, { typed, caret: -1, t }); P.right -= 9999;   // measured off the frame: the card itself is drawn over the wires
    alpha(1 - E.io(win(t, CUE1 + .2, 2.4)), () => {
      PROMPT.forEach((_, i) => { if (typed[i] > 0) fan(P.right, [P.lineY(i)], NODE[0], NODE[1], typed[i] * 1.5, { color: busy ? SCR.LINE : SCR.DIM, lw: 2.6 }); });
    });
    lullaby(songAt(t), { gain: gIn, wave: gIn, rowAlpha: t < 1.9 ? rowIn : null });
    alpha(cardA, () => { g.save(); g.translate(0, cardY); promptOnBoard(0, { typed, nums: win(t, tNine - .1, .6), caret, t }); g.restore(); });
    // before the song: a light climbs the flat rows; while the machine works ("wait about a minute") it runs faster
    if (gIn < 1) {
      const speed = busy ? 1.6 : .35, u = (lt * speed) % 1, R = ridgeRow(RX, RY, RW, RH, Math.floor((1 - u) * (ROWS - 1)), ROWS, .58, 0);
      alpha((1 - gIn) * win(t, 1.3, .8), () => glow(SCR.HOT, 18, () => line(R.x0, R.yy, R.x0 + R.ww, R.yy, { color: SCR.HOT, lw: 3 })));
    }
    // the wait: a bar over the rows fills from "Wait" to the song
    const wait = vis(t, tWait - .1, .3, CUE1 - .25, .3);
    if (wait > 0) alpha(wait, () => {
      const bw = 620, bx = 960 - bw / 2 + 110, by = 250, p = clamp((t - tWait) / Math.max(.2, CUE1 - .25 - tWait));
      text('generating', bx - 24, by + 22, { size: 34, fam: 'mono', weight: 600, color: SCR.TXT, align: 'right' });
      rr(bx, by, bw, 22, 11); g.fillStyle = SCR.GRID; g.fill();
      glow(SCR.HOT, 14, () => { rr(bx, by, Math.max(22, bw * p), 22, 11); g.fillStyle = SCR.HOT; g.fill(); });
    });
  });
  const hud = win(t, CUE1 - .1, .35);
  readout(t, hud);
}
theDemo.dark = true;

// ── S02 · the-promise ────────────────────────────────────────────────────────────────────────────────────────────
// A · the blind test. The camera pulls back out of the playing waterfall: it is song A, in a box on paper beside song
// B, over the test's 9,000 listeners, who gather from the middle outwards while their number counts up. On "people" the
// view closes in on a hundred of them. "97": everything parts and the number owns the frame; then it settles beside the
// hundred, 97 of whom turn to "?"; the boxes are named AI and HUMAN.
// B · "So how does a machine conjure a three-minute track from nine words?": the camera goes back into song A until
// the board is the frame again, wide enough that the prompt card comes back in on the left. "It comes down to": in to
// the waterfall, which is cut into empty slots and guessed back one chip at a time ("9,000 tiny guesses"); then the
// whole song's spectrogram develops over it and the camera closes in on evenly spaced red lines ("a hidden
// fingerprint … no human ear can catch"), and pulls back to the whole song for the last line.
const paperOf = s => { const tSo = s.T('So'); return [E.io(win(s.lt, .05, 1.5)), E.io(win(s.t, tSo - .2, 1.5))]; };
function thePromise(s) {
  const { t, lt, T } = s;
  const tPeople = T('people'), t97 = T('97'), tOut = T('out'), tCouldnt = T("couldn't"), tAImade = T('AI-made'), tHuman = T('human');
  const tSo = T('So'), tThree = T('three-minute'), tNine2 = T('nine', 2), tComes = T('comes'), tNine3 = T('nine', 3);
  const tHidden = T('hidden'), tFinger = T('fingerprint'), tEar = T('ear'), tLets = T("Let's");

  // the camera over the board, the whole way through
  const [a, b] = paperOf(s);
  const c = E.io(win(t, tComes - .3, 1.3)), d = E.io(win(t, tFinger - .1, 2.6)), e = E.io(win(t, tLets - .15, 2.2));
  let cam = mixCam([960, 540, PUSH], REST, a);
  cam = mixCam(cam, WIDE, b); cam = mixCam(cam, HOME, c); cam = mixCam(cam, FINGER, d); cam = mixCam(cam, [960, 548, 1.02], e);
  const z = cam[2], lwK = Math.pow(z, -.6), paper = a * (1 - b);
  const scr = (x, y) => [(x - cam[0]) * z + 960, (y - cam[1]) * z + 540];

  // the 97: the paper's things part (boxes up, the crowd to both sides) and come back
  const part = E.io(win(t, t97 - .42, .45)) * (1 - E.out(win(t, tCouldnt + .1, .7)));
  const ai = win(t, tAImade, .3), hu = win(t, tHuman, .3), aiK = ai * (1 - win(t, tSo - .1, .6));
  const song = songAt(t);
  // the crowd: it gathers, then the view closes in on its middle hundred
  const gather = E.out(win(lt, 1.2, 1.2)) * .55 + win(lt, 1.2, 1.2) * .45, zoomP = win(t, tPeople - .25, .68), ck = Math.pow(CRK, E.io(zoomP)), [ox, oy] = crowdAt(ck), k1 = ck / CRK;
  const spread = E.io(win(t, tComes - .35, .9));
  const chop = E.io(win(t, tComes - .15, tNine3 + .05 - tComes)), cutX = lerp(RX - 30, RX + RW + 30, chop);
  const rev = E.io(win(t, tHidden - .2, 1.1)), wipeX = lerp(GX - 60, GX + GW + 60, rev);

  camera(...cam, () => {
    const A0 = g.globalAlpha;
    // ── the paper's own things, around song A's box ──
    if (paper > .004) {
      g.save(); g.translate(960, 540); g.scale(1 / M, 1 / M); g.translate(-BAC[0], -BAC[1]);
      // the 9,000: everyone but the hundred, who are drawn below; they are gone once the view has closed in
      const crowdA = 1 - win(zoomP, .4, .4), crowdC = hexMix('#7F9BD6', '#A9BCE0', E.io(zoomP));
      if (gather > 0 && crowdA > 0) alpha(crowdA, () => {
        g.save(); g.translate(ox, oy); g.scale(ck, ck); g.fillStyle = crowdC;
        crowdRings().forEach((q, i) => { const a_ = clamp(gather * (RINGS + 2) - i); if (a_ > 0) alpha(a_, () => g.fill(q)); });
        g.restore();
      });
      { const n9 = win(lt, 1.25, .25) * (1 - win(zoomP, .12, .26));
        if (n9 > 0) alpha(n9, () => {
          const w9 = measure('9,000', 104, 800, 'sans', -2), w2 = measure('people', 46, 700), x9 = 960 - (w9 + 22 + w2) / 2;
          text(fmt(Math.max(1, Math.round(9000 * gather / 10) * 10)), x9 + w9, 446, { size: 104, weight: 800, track: -2, align: 'right' });
          text('people', x9 + w9 + 22, 446, { size: 46, weight: 700, color: C.INK2 });
        }); }
      // song B: the same kind of box, another song
      g.save(); g.translate(0, -470 * part);
      rr(BB.x, BB.y, BB.w, BB.h, 14); g.fillStyle = SCR.BG; g.fill();
      g.save(); g.clip(); g.strokeStyle = SCR.GRID; g.lineWidth = 1; g.beginPath();
      for (let X = BB.x + BB.w / 2 % 32.2; X < BB.x + BB.w; X += 32.2) { g.moveTo(X, BB.y); g.lineTo(X, BB.y + BB.h); }
      for (let Y = BB.y + 32.2; Y < BB.y + BB.h; Y += 32.2) { g.moveTo(BB.x, Y); g.lineTo(BB.x + BB.w, Y); }
      g.stroke();
      const bx = BB.x + BB.w / 2 + (RX - 960) * M, sB = 21 + lt * .45;
      ridge(bx, BB.y + RY * M, RW * M, RH * M, { at: sB, rows: ROWS, gain: 1.05, lw: 2.6 * lwK * M });
      glow(SCR.LINE, 4, () => scope(bx, BB.y + SCY * M, RW * M, 64 * M, { at: sB, span: .08, color: SCR.LINE, lw: 2.5 * lwK * M }));
      g.restore();
      rr(BB.x, BB.y, BB.w, BB.h, 14); g.lineWidth = 3; g.strokeStyle = C.INK; g.stroke();
      at(BB.x + 18, BB.y + 32, 1 + .3 * (1 - E.out(win(t, tHuman, .5))) * (t >= tHuman ? 1 : 0), () => tag(hu > .5 ? 'HUMAN' : 'song B', 0, 0, { size: 28, align: 'left', fill: hu > .5 ? C.BLUE : '#31405F' }));
      alpha(vis(lt, 1.0, .4, tAImade - s.start - .2, .3), () => at(960, 205, 1 + .08 * Math.sin(lt * 4), () => text('?', 0, 28, { size: 80, weight: 800, color: C.BLUE, align: 'center' })));
      g.restore();
      // the 100 listeners (the left half and the right half part for the 97)
      const DX = 62, DY = 104, flip0 = tCouldnt + .42, flipD = .42;
      for (let i = 0; i < 100; i++) {
        const r = Math.floor(i / 20), col = i % 20, arr = clamp(gather * 12); if (arr <= 0) continue;
        const f = win(t, flip0 + RANK.get(i) / 100 * flipD, .15), can = CAN_TELL.has(i);
        const x = ox + col * DX * k1 + (col < 10 ? -1 : 1) * 1250 * part, y = oy + r * DY * k1;
        alpha(arr, () => person(x, y, 56 * k1 * (can ? 1 : 1 + .05 * f * Math.sin(lt * 3 + i)), { color: can ? (f > .5 ? '#C4C9D2' : crowdC) : f > .5 ? '#3F6FD6' : crowdC, q: can ? 0 : f }));
      }
      // 97: lands whole and owns the frame, then travels to its place beside the crowd
      if (t > t97 - .1) {
        const go = E.io(win(t, tCouldnt - .15, .75)), land = E.settle(win(t, t97 - .1, .55));
        const k = lerp(1.3, 1, land) * (1 + .035 * win(t, t97, tCouldnt - t97)) * Math.pow(190 / 520, go);
        const x = lerp(960, 1650, go), y = lerp(690, 740, go);
        alpha(win(t, t97 - .1, .18), () => at(x, y, k, () => text('97', 0, 0, { size: 520, weight: 800, track: -8, align: 'center' })));
        const uk = Math.pow(30 / 64, go);
        alpha(vis(t, tOut - .1, .35), () => at(x, y + lerp(118, 52, go) + 16 * (1 - E.settle(win(t, tOut - .1, .5))), uk, () => label('out of 100', 0, 0, { size: 64, align: 'center' })));
        alpha(vis(t, tCouldnt + .45, .4), () => label("can't tell", x, y + 98, { size: 28, color: '#3F6FD6', align: 'center' }));
      }
      g.restore();
    }

    // ── the board: song A's box while the paper is in sight, then the frame itself ──
    g.save(); g.translate(0, -470 * part / M);
    const boxA = E.io(win(lt, 0, .2)) * (1 - E.io(win(t, tSo + .75, .6)));
    if (boxA > 0) alpha(boxA, () => {
      rr(BOXD.x, BOXD.y, BOXD.w, BOXD.h, 14 / M); g.fillStyle = SCR.BG; g.fill();
      g.save(); g.clip(); g.globalAlpha *= paper; g.strokeStyle = SCR.GRID; g.lineWidth = 1 / z; g.beginPath();
      for (let X = 960 - 1200; X < BOXD.x + BOXD.w; X += 120) { g.moveTo(X, 0); g.lineTo(X, 1080); }
      for (let Y = 120; Y < 1080; Y += 120) { g.moveTo(BOXD.x, Y); g.lineTo(BOXD.x + BOXD.w, Y); }
      g.stroke(); g.restore();
      rr(BOXD.x, BOXD.y, BOXD.w, BOXD.h, 14 / M); g.lineWidth = 3 / z; g.strokeStyle = C.INK; g.stroke();
    });

    // everything that the spectrogram will develop over stays to the right of its wipe
    g.save(); if (rev > 0) { g.beginPath(); g.rect(wipeX, -400, 4000, 2000); g.clip(); }
    // the prompt card comes back in from the left as the camera reaches the board; its wires run to the waterfall
    if (b > 0 && rev < 1) {
      const inP = E.settle(win(t, tSo + .5, .85)), P = promptOnBoard(-1700 * (1 - inP), { typed: PROMPT.map(() => 1), nums: 1, caret: -1, t });
      const wires = win(t, tSo + 1.05, .9);
      if (wires > 0) PROMPT.forEach((_, i) => fan(P.right, [P.lineY(i)], NODE[0], NODE[1], wires * 1.5, { color: SCR.LINE, lw: 2.6 }));
      const hot9 = vis(t, tNine2 - .15, .3, tComes, .4);
    }

    // 1 · the song as a waterfall; cut away from the left as the machine starts over from nothing
    if (chop < 1) {
      g.save(); g.beginPath(); g.rect(cutX, -400, 4000, 2000); g.clip();
      lullaby(song, { lwK, spread: spread * .3, front: hexMix(SCR.HOT, '#FF5A48', aiK), back: hexMix(SCR.LINE, '#FF8A7C', aiK), wave: 1 - spread });
      g.restore();
    }
    // "three-minute": the song's length, measured under it
    const three = vis(t, tThree - .1, .35, tComes - .25, .3);
    if (three > 0) alpha(three, () => {
      const y = 1070, ext = E.out(win(t, tThree - .1, .7)), x0 = lerp(960, RX, ext), x1 = lerp(960, RX + RW, ext);
      line(x0, y, x1, y, { color: INKD2, lw: 2.5 }); line(x0, y - 12, x0, y + 12, { color: INKD2, lw: 2.5 }); line(x1, y - 12, x1, y + 12, { color: INKD2, lw: 2.5 });
      g.fillStyle = SCR.BG; g.fillRect(960 - 120, y - 22, 240, 44);
      text('3 minutes', 960, y + 12, { size: 34, fam: 'mono', weight: 700, color: '#FFFFFF', align: 'center' });
    });
    // 2 · the field of slots, guessed back one chip at a time, faster and faster
    if (chop > 0 && rev < 1) {
      const gp = Math.pow(win(t, tNine3 - .1, tHidden - .3 - (tNine3 - .1)), 1.25), N = FR * FC, filled = Math.floor(gp * N);
      for (let r = FR - 1; r >= 0; r--) {
        const R = ridgeRow(RX, RY, RW, RH, r * (ROWS - 1) / (FR - 1), ROWS, (.58), spread * .3), cw = R.ww / FC;
        for (let col = 0; col < FC; col++) {
          const x = R.x0 + col * cw; if (x + cw / 2 > cutX) continue;
          const idx = (FR - 1 - r) * FC + col, loud = specAt(song - r * 2 / 12, (col + .5) / FC * 60);
          const w = cw * .8, h = 40 * R.k, y = R.yy - h - 4 * R.k, on = idx < filled;
          rr(x + cw * .1, y, w, h, 6 * R.k);
          if (idx === filled && gp > 0 && gp < 1) { g.globalAlpha = A0; glow(SCR.HOT, 24, () => { g.fillStyle = SCR.HOT; g.fill(); }); continue; }
          g.globalAlpha = A0 * (on ? lerp(.45, 1, loud) : .42 + .1 * Math.sin(lt * 3 + idx * .7)) * lerp(1, .6, R.u);
          g.fillStyle = on ? (loud > .72 ? '#8FD0FF' : chipTone(r, col)) : SCR.DIM; g.fill();
        }
      }
      g.globalAlpha = A0;
      if (chop < 1) glow(SCR.HOT, 24, () => line(cutX, 60, cutX, 1020, { color: SCR.HOT, lw: 4 }));
      // 9,000 guesses: the number lands whole, large, over the field
      if (t > tNine3 - .1) {
        const k = lerp(1.25, 1, E.settle(win(t, tNine3 - .1, .55)));
        alpha(win(t, tNine3 - .1, .2), () => at(70, 300, k, () => {
          text('9,000', 0, 0, { size: 132, weight: 800, track: -3, color: '#FFFFFF' });
          text('GUESSES', 5, 58, { size: 42, weight: 700, track: 3, color: SCR.LINE });
        }));
      }
    }
    g.restore();
    // 3 · the whole song's spectrogram develops over the field, and in it the fingerprint: evenly spaced lines
    if (rev > 0) {
      g.save(); g.beginPath(); g.rect(GX, GY, clamp(wipeX - GX, 0, GW), GH); g.clip(); spectro(GX, GY, GW, GH, 0, SONG); g.restore();
      alpha(rev, () => {
        rr(GX, GY, GW, GH, 4); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke();
        text('time →', GX + GW, GY + GH + 40, { size: 26, fam: 'mono', weight: 500, color: SCR.TXT, align: 'right' });
        text('low', GX - 16, GY + GH - 4, { size: 26, fam: 'mono', weight: 500, color: SCR.TXT, align: 'right' });
        text('high', GX - 16, GY + 24, { size: 26, fam: 'mono', weight: 500, color: SCR.TXT, align: 'right' });
      });
      if (rev < 1) glow(SCR.HOT, 24, () => line(wipeX, 60, wipeX, 1020, { color: SCR.HOT, lw: 4 }));
      else { const sw = ((t - tHidden) * .16) % 1; alpha(.5, () => line(GX + sw * GW, GY, GX + sw * GW, GY + GH, { color: '#FFFFFF', lw: 2 })); }
      const rise = win(t, tFinger - .15, 1.6), quiet = lerp(1, .45, E.io(win(t, tEar - .1, .8))) * (1 + .14 * Math.sin(lt * 5));
      if (rise > 0) {
        alpha(quiet, () => glow(C.RED, 14, () => { for (let k = 0; k < FN; k++) line(GX, FY0 + k * FDY, GX + GW * E.out(clamp(rise * 1.5 - k * .06)), FY0 + k * FDY, { color: '#FF5A48', lw: 3.5 }); }));
        // a light runs each line once it is drawn: the mark is in every second
        if (rise >= 1) { const u = ((t - tFinger) * .22) % 1; alpha(.9, () => glow('#FFFFFF', 12, () => { for (let k = 0; k < FN; k++) { const x = GX + GW * ((u + k * .11) % 1); line(x - 26, FY0 + k * FDY, x + 26, FY0 + k * FDY, { color: '#FFD9D2', lw: 3.5 }); } })); }
        alpha(win(rise, .55, .3), () => {
          const x = GX + GW + 34; line(x, FY0, x, FY0 + (FN - 1) * FDY, { color: '#FF8A7C', lw: 3 });
          for (let k = 0; k < FN; k++) line(x - 12, FY0 + k * FDY, x + 12, FY0 + k * FDY, { color: '#FF8A7C', lw: 3 });
        });
        const ty = FY0 + (FN - 1) * FDY + 52, tx = GX + GW - 20;
        alpha(win(t, tFinger + .05, .3), () => at(tx, ty, lerp(1.25, 1, E.settle(win(t, tFinger + .05, .5))), () => tag('fingerprint', 0, 0, { size: 30, align: 'right', fill: C.RED })));
      }
    }
    g.restore();
  });

  // ── the song's name, pinned to the frame while the board is the frame and to song A's box while it is a box ──
  const [bxS, byS] = scr(BOXD.x, BOXD.y), zr = z / M;
  const hx = lerp(70, bxS + 18 * zr, paper), hy = lerp(80, byS + 32 * zr - 470 * part, paper), hs = lerp(30, 28, paper);
  const inBox = win(paper, .45, .12);
  alpha(inBox, () => at(hx, hy, 1 + .3 * (1 - E.out(win(t, tAImade, .5))) * (t >= tAImade ? 1 : 0), () => tag(ai > .5 ? 'AI' : 'song A', 0, 0, { size: hs, align: 'left', fill: ai > .5 ? C.RED : '#31405F' })));
  readout(t, 1 - win(lt, 0, .45));
}
thePromise.enter = 'match';
thePromise.dark = s => { const tSo = s.T('So'); return 1 - E.io(win(s.lt, .14, .26)) + E.io(win(s.t, tSo + .45, .7)); };

export default { 'our-song': theDemo, 'the-promise': thePromise };
