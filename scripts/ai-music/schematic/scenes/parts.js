// Shared parts of the schematic stage (AI Music Explained): the ONE owner of every drawing more than one chapter uses.
// Chapter files import from here, never from each other. Most of this was moved out of ch3.js (the reference look).
//
// LOOK RULES (the dark "film" of chapter 3)
//  1. Ground: the full-bleed dark field SCR.BG #111828 (fn.dark = true); panels on it are PANEL #0D1320, rounded 12–16.
//  2. Lines: data/curves SCR.LINE #5BA8FF with a soft glow (glow(SCR.LINE, 10–12)); grid/baselines SCR.GRID, lw 2.
//  3. One hot colour: SCR.HOT #FFD23A for "this one / now" (glow 14–18); text on a HOT tag is DARK #111828.
//  4. Errors / what is missed: FAULT #FF5A48 (fills rgba(255,90,72,.4)); never as a background.
//  5. Pale line work PALE #E8EEFA (frames, dots, instruments); quiet text SCR.TXT #C9D6EE; struck numbers DIMT.
//  6. Tokens: chips in the four layer tones LAYER[0..3] (common.js, broad → fine, one colour a row); mono 700 numbers.
//  7. Labels: tag() pills, NAVY fill (#31405F) for names, HOT fill for the thing being said; size 28–32.
//  8. Big numbers: Archivo 800, tracking −2/−3, white; their unit in 36 px 600 SCR.TXT beside or 42 px caps under.
//  9. Motion: idle motion runs on t (the video clock), never on scene time; draw a picture as f(t, K) so the next
//     scene can draw it with END and carry it on ('match' entries). Lights run along curves/wires (runner, wire).
// 10. Real companies are real logos on white cards (modelCard); nothing else gets strong colour.
//
// PARTS (x, y in frame pixels unless said; o = options object; every part draws at alpha 1 unless it takes a)
//  palette  NAVY FAULT PALE GOLD DIMT RIBC DARK PANEL, TAU; END (a K whose every word is long said: a picture's end state)
//  mmss(s) → "2:35" · settle(t, a, d=.6) eased 0..1 from a · mixv(a, b, p) blends two Float32Arrays · lrect(A, B, p)
//    blends {x,y,w,h} · strokeNow(color, lw) strokes the current path round-capped.
//  tokenChip(cx, cy, n, {w=120, h=64, fill=C.BLUE, color='#fff', size=26}) one token: centred chip, mono number n (string).
//  chipColumn(cx, cy, {w=70, h=44, pitch=60, r=8, ys, hot=-1, ids, size}) one slice's four tokens: four chips centred on cx,
//    row q's centre at cy + q·pitch (or ys[q]); one LAYER tone a row; hot = row drawn HOT with glow; ids = four numbers printed.
//  tokenTape(x, y, {cols=50, cs=32.4, n=cols, rows=4, pitch=52, h=40, r=6, t, writing, wob, run, cursor=-1}) the token
//    stream: cols columns of `rows` chips, column k at x + k·cs (chip .8·cs wide), top row at y. n = columns written so far
//    (fractional; new ones drop in from −40); writing = the head column glows HOT; wob = written chips bob on t; run = a HOT
//    light hops over the finished tape; cursor = column drawn HOT (the position being read). 50 × 32.4 = ch3's 1 s tape.
//  tableObj(x, y, w, {seed=0..3, a, train=0..1, special:[{c,r,v,hot,col,a}], dim(c,r), dimA, edge, lit, bend(c,r)}) → {cw,ch,h,at(c,r)}
//    a table of 2,048 sound shapes (64 × 32, 16:9, top-left x,y, w wide). Far: a cached picture; near (cell > 22 px): drawn
//    shape by shape with cell lines. seed = table 1..4 (0 = broad shapes … 3 = finest); train 0 = scribble; special tiles
//    carry their own curve v (Float32Array, null = empty) and hot 0..1 frame; lit 0..1 = HOT outline round the whole table.
//  shapeV(seed, k, u, train=1) one shape's value at u · shapeCurve(seed, k, train, n=96) its curve · TC=64, TR=32, AMP, FRQ.
//  tableTex(seed, train01) the cached 1600 × 900 picture · lensPanel(x, y, cw, ch, n, seed, k0, train) n shapes enlarged in a row.
//  encoderIcon(cx, cy, w, h, {a, flash}) the encoder: a box of four narrowing gates, ENCODER under them (ch3: 190 × 300).
//  decoderBox(x, y, w, h, {t, hot, flash}) the decoder: top-left box, DECODER head, four rows widening downward with the
//    real wave in 4 → 8 → 16 → 32 pieces, a light running down the rows on t; hot 0..1 = yellow frame (ch3: 340 × 370).
//  speaker(x, y, s, t, color=HOT) a speaker with rings leaving it: this is heard now (about 40·s px).
//  sdim(x1, x2, y, str, p=1, color=SCR.TXT) a dimension line on dark, drawn on by p; caps label 40 px under it.
//  brackets(x, w, y0, y1, blur=14, tick=40) two HOT square brackets 30 px outside [x, x + w], from y0 to y1.
//  plot(v, x, y, w, h, {color=SCR.LINE, lw=3, a=0, b=1, dash}) a curve of values −1..1 on baseline y, h tall, from a to b.
//  between(v1, v2, x, y, w, h, fill, b=1) the area between two curves · runner(v, x, y, w, h, u, color='#fff', r=6) a light at u.
//  camMix(A, B, q) between camera views {cx, cy, z} (even in scale, a dolly) · camPath([[A, B, p], …]) a chain of moves;
//    use with kit camera(cx, cy, z, fn) or X = x => 960 + (x − cam.cx)·cam.z.
//  padlock(cx, cy, s, col, open=0) a padlock about 92·s wide; open 0..1 lifts the shackle.
//  modelCard(cx, cy, key, name, year, {w=420, h=196, hot, a}) a company/model card: white, pinned, its real logo (kit logo
//    key: openai google meta sony suno udio universal warner stability), name 48 px, year; hot = gold edge + marker.
//  songWave(x0, x1, wy, hh, {color, glowB=12, hot:[xa, xb]}) the whole lullaby (155 s) as chapter 2 draws it far out.
//  songBar(a=1, hot=0, x0=140, x1=1780, y=560) the fixed 0:00–3:00 bar under it · C2 = chapter 2's last-picture layout.
//  ribbonSq(xL, wR, ry, rh, {tok=0..1, off}) the song squeezed to a ribbon of numbers; tok turns it into four rows of chips.
//  songStrip(x, y, w, h, {len=3.5, u, sw=9, t, a}) the heard passage as a real spectrogram drawn as the head u crosses it
//    (left of sw = table 1 only, right of it = all four tables).
//  book({cx=960, top=170, h=520, pw=700, cols=40, lines=7, open=1, fill=1, t, head}) → {N, per, pos(i)} the token book: two
//    white pages opening from the spine at cx (open 0..1), pw each, a column of four LAYER chips a token, fill 0..1 written,
//    a yellow cursor on token `head` (default: the write head, then a slow scan on t). Chapter 4 opens on it, 7 returns.
//  alphabetStrip(cx, y, t, {n=17, cw=66, ch=96, label}) the alphabet: n shape tiles centred on cx, top y, a HOT one stepping
//    on t; label tag 50 px above ('4 tables × 2,048').
//  promptWords(x, y, s=1.25, {typed, nums, caret, t, emph:[0..1 ×9], head}) → {x,y,w,h,right,lineY(i),wordX} the nine
//    prompt words as chapter 1 lays them on the dark field: the white prompt card (380 × 560 units) top-left at x, y,
//    scale s; emph[i] sweeps the yellow marker behind word i. For chapters 5, 6, 8 (which word the model is reading).
//  bigCount(str, x, y, label, {size=132, color='#fff', lcolor=SCR.LINE, align='left', k=1}) → width: a big Archivo
//    number with a caps label under it, as chapter 1's "9,000 GUESSES"; baseline at y, k scales both about (x, y).
//  wire(x, y, fx, fy, {p=1, color=SCR.LINE, lw=2.5, light=-1, lightColor=HOT, r=6, glowB=12}) the curved wire chapter 1/5
//    run from a word to a machine, drawn on by p; light 0..1 = a glowing bead at that point (e.g. (t·.6) % 1).
//    wirePt(x, y, fx, fy, u) → [X, Y] a point on it.
//  modelBox(cx, cy, w, h, {name='transformer', t, hot=0, busy=0, a=1}) THE music model (chapters 4, 5, 6, 8 all show
//    it): a PANEL box centred on (cx, cy), its name in caps at the head, inside a lattice of layers (rows of nodes, links
//    crossing between rows) with lights travelling up it on t; busy 0..1 = how hard it is working (more, brighter
//    lights); hot 0..1 = yellow frame. Never draw another box for the transformer.
//  oddsOf(seed, n=96, {sharp=3.2, peaks=3, bias}) → Float32Array n: the odds for the next token as bar heights 0..1
//    (tallest = 1): a few tall candidates over a low floor. bias(i) → added pull (logit) on bar i, so a prompt word or
//    a look-back can lift some bars; blend two sets with mixv(a, b, p). · oddsTop(v, k=3) → indices of the k tallest.
//  oddsBars(v, x, y, w, h, {grow=1, pick=-1, pickA=1, color=SCR.LINE, dim=SCR.DIM, gap=.3, floor=3, a=1}) → {bx(i), bw, top(i)}
//    the odds drawn: bars rising from baseline y (x = left end, w wide, tallest h), likely ones in color, the rest dim;
//    pick = the bar chosen (HOT, glowing, by pickA). The 2,048 shapes of a table, shown as n bars.
//  sliceIds [1409, 832, 1104, 1941] · sliceSum (the summary, 257 values −1..1) · sliceShapes[0..3] (the four matched
//    shapes, broad → fine; they add up to nearly sliceSum) · sliceApprox(L) the sum of the first L of them: chapter 3's
//    one slice, for plot(). A slice that comes back in chapters 5, 7 or 8 is THIS slice.
//  decoderBig(x, y, w, h, {t, T0, hot=1, fills:[0..1 ×5], ticks:[0..1 ×5], tickHot:[0..1 ×5], cool:[0..1 ×5], name='decoder',
//    a=1}) → {rows:[{x,y,w,h,cy,n,bw,px(i),v(i)} ×5]} the decoder opened up (chapters 7 and 8): decoderBox's frame and head with
//    five rows, each wider and denser: row 0 = BIG_N0 = 6 summaries (stems), then ×8 → 48, ×5 → 240, ×4 → 960, ×4 → 3,840
//    points (the real wave, .12 s). fills[r] = how much of row r is written, left → right; cool[r] 0 = just stamped (HOT) … 1
//    = settled blue; ticks[r] = the evenly spaced marks under row r (r ≥ 1), one where each point of row r−1 set its stamp
//    down; tickHot[r] lights them. px(i) = the x of point i, v(i) = its value −1..1. Zoom into it with camera(): it stays sharp.
//    BIG_K = [8, 5, 4, 4] the stretches · BIG_RATE = [50, 400, 2000, 8000, 32000] the rates (numbers a second).
//  stampV(u) the one learned pattern every stamp lays down, u 0..1 across its footprint (two steps wide), −1..1.
import {
  C, g, clamp, lerp, win, E, vis, pop, fmt, alpha, at, text, tag, card, chip, line, arrow, rr, highlight,
  measure, big, logo, pin, poly, sampleAt, glow, mix, SCR, camera, INKD, INKD2,
} from '../kit.js';
import { SONG, rnd, LAYER, promptCard } from './common.js';
import ENC from '../encodec.js';

export const NAVY = '#31405F', FAULT = '#FF5A48', PALE = '#E8EEFA', GOLD = '#C99A00', DIMT = '#7F8DA8', RIBC = '#16223A', DARK = '#111828', PANEL = '#0D1320';
export const TAU = Math.PI * 2;

/** Every word long said: a scene's picture drawn with END is the picture it ends on. */
export const END = new Proxy({}, { get: () => -1e6 });
export const settle = (t, a, d = .6) => E.settle(win(t, a, d));

export function tokenChip(cx, cy, n, o = {}) {
  const { w = 120, h = 64, fill = C.BLUE, color = '#fff', size = 26 } = o;
  chip(cx - w / 2, cy - h / 2, w, h, fill, { r: 12 });
  text(n, cx, cy + size * .36, { size, fam: 'mono', weight: 700, color, align: 'center' });
}
export function plot(v, x, y, w, h, o = {}) {
  const { color = SCR.LINE, lw = 3, a = 0, b = 1, dash = null } = o, n = v.length - 1, i0 = Math.round(clamp(a) * n), i1 = Math.round(clamp(b) * n);
  if (i1 <= i0) return;
  g.beginPath(); for (let i = i0; i <= i1; i++) { const X = x + i / n * w, Y = y - v[i] * h / 2; i === i0 ? g.moveTo(X, Y) : g.lineTo(X, Y); }
  g.lineWidth = lw; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]);
}
/** The area between two curves (what one misses of the other). */
export function between(v1, v2, x, y, w, h, fill, b = 1) {
  const n = v1.length - 1, i1 = Math.round(clamp(b) * n); if (i1 < 1) return;
  g.beginPath(); for (let i = 0; i <= i1; i++) { const X = x + i / n * w, Y = y - v1[i] * h / 2; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
  for (let i = i1; i >= 0; i--) g.lineTo(x + i / n * w, y - v2[i] * h / 2);
  g.closePath(); g.fillStyle = fill; g.fill();
}
/** A light running along a curve (u 0..1). */
export function runner(v, x, y, w, h, u, color = '#FFFFFF', r = 6) {
  const n = v.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), p = f - i;
  glow(color, 16, () => { g.beginPath(); g.arc(x + f / n * w, y - (v[i] + (v[i + 1] - v[i]) * p) * h / 2, r, 0, TAU); g.fillStyle = color; g.fill(); });
}
/** A dimension line on the dark field. */
export function sdim(x1, x2, y, str, p = 1, color = SCR.TXT) {
  if (p <= 0) return;
  line(x1, y, lerp(x1, x2, p), y, { color, lw: 1.8 }); line(x1, y - 10, x1, y + 10, { color, lw: 1.8 });
  if (p >= 1) line(x2, y - 10, x2, y + 10, { color, lw: 1.8 });
  if (str) alpha(win(p, .6, .4), () => text(str, (x1 + x2) / 2, y + 40, { size: 28, weight: 700, color, align: 'center', upper: true, track: 1 }));
}
export const strokeNow = (color, lw) => { g.lineWidth = lw; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); };

/** A camera view between two views {cx, cy, z}: the zoom runs evenly in scale, and the nearer view's centre travels
 *  straight across the frame, so a dolly closes on its subject instead of sliding past it. */
export function camMix(A, B, q) {
  const z = Math.exp(lerp(Math.log(A.z), Math.log(B.z), q)), [N, F, u] = B.z >= A.z ? [B, A, 1 - q] : [A, B, q];
  return { cx: N.cx - (N.cx - F.cx) * F.z * u / z, cy: N.cy - (N.cy - F.cy) * F.z * u / z, z };
}
/** The camera along a list of moves [A, B, p]: each later move takes over once it has begun. */
export function camPath(moves) { let cam = moves[0][0]; for (const [A, B, p] of moves) if (p > 0) cam = p >= 1 ? B : camMix(A, B, E.io(p)); return cam; }
/** A small speaker with rings leaving it: this is being heard right now. */
export function speaker(x, y, s, t, color = SCR.HOT) {
  g.beginPath(); g.moveTo(x - 14 * s, y - 7 * s); g.lineTo(x - 5 * s, y - 7 * s); g.lineTo(x + 6 * s, y - 16 * s); g.lineTo(x + 6 * s, y + 16 * s); g.lineTo(x - 5 * s, y + 7 * s); g.lineTo(x - 14 * s, y + 7 * s); g.closePath(); g.fillStyle = color; g.fill();
  for (let k = 0; k < 3; k++) { const u = (t * 2.2 + k / 3) % 1; g.save(); g.globalAlpha *= 1 - u; g.beginPath(); g.arc(x + 6 * s, y, (10 + 26 * u) * s, -.9, .9); g.lineWidth = 3.2 * s; g.strokeStyle = color; g.lineCap = 'round'; g.stroke(); g.restore(); }
}

/** A padlock. */
export function padlock(cx, cy, s, col, open = 0) {
  g.lineWidth = 9 * s; g.strokeStyle = col; g.lineCap = 'round';
  const lift = 26 * s * open;
  g.beginPath(); g.moveTo(cx - 28 * s, cy - 20 * s - lift); g.lineTo(cx - 28 * s, cy - 34 * s - lift); g.arc(cx, cy - 34 * s - lift, 28 * s, Math.PI, 0); g.lineTo(cx + 28 * s, cy - 20 * s - lift * (1 - open)); g.stroke();
  rr(cx - 46 * s, cy - 24 * s, 92 * s, 72 * s, 10 * s); g.fillStyle = col; g.fill();
  g.beginPath(); g.arc(cx, cy + 10 * s, 9 * s, 0, TAU); g.fillStyle = SCR.HOT; g.fill();
}
/** A large pinned card for a model: logo, name, year. */
export function modelCard(cx, cy, key, name, year, o = {}) {
  const { w = 420, h = 196, hot = 0, a = 1 } = o;
  alpha(a, () => {
    card(cx - w / 2, cy - h / 2, w, h, { r: 12, edge: hot > 0 ? GOLD : C.CARD_EDGE, lw: hot > 0 ? 4 : 1.5 });
    if (hot > 0) highlight(cx - w / 2 + 28, cy + 24, measure(name, 48, 800), 50, hot, C.YEL);
    logo(key, cx, cy - 42, 54, { w: 240 });
    text(name, cx - w / 2 + 28, cy + 64, { size: 48, weight: 800 });
    text(year, cx + w / 2 - 28, cy + 64, { size: 38, weight: 600, color: C.INK2, align: 'right' });
    pin(cx, cy - h / 2 + 2);
  });
}

export const mixv = (a, b, p) => { if (p <= 0) return a; if (p >= 1) return b; const v = new Float32Array(a.length); for (let j = 0; j < v.length; j++) v[j] = a[j] + (b[j] - a[j]) * p; return v; };

// ── the tables of sound shapes: 64 × 32 = 2,048 each. Table 1 holds wide, tall shapes; each later one smaller,
// tighter ones. Untrained, every shape is a scribble. ──
export const TC = 64, TR = 32;
export const AMP = [.85, .45, .28, .18], FRQ = [[.5, 1.3], [1.8, 3.4], [3.4, 6], [6, 10]];
export function shapeV(s, k, u, train = 1) {
  const q = s * 4096 + k;
  let tr = 0, sc = 0;
  if (train > 0) {
    const [f0, f1] = FRQ[s], fa = f0 + rnd(q * 3 + 2) * (f1 - f0), fb = f0 + rnd(q * 5 + 3) * (f1 - f0), a = rnd(q * 7 + 1);
    tr = AMP[s] * ((.62 + .38 * a) * Math.sin(u * fa * TAU + rnd(q) * TAU) + (.5 - .32 * a) * Math.sin(u * fb * 1.6 * TAU + rnd(q * 11) * TAU)) / 1.1;
  }
  if (train < 1) { const f = u * 9, i = Math.floor(f), p = f - i, A = rnd(q * 13 + i) * 2 - 1, B = rnd(q * 13 + i + 1) * 2 - 1; sc = .72 * (A + (B - A) * p) + .16 * Math.sin(u * 61 + q); }
  return lerp(sc, tr, train);
}
export const shapeCurve = (s, k, train = 1, n = 96) => Float32Array.from({ length: n + 1 }, (_, j) => shapeV(s, k, j / n, train));

const TEXW = 1600, TEXH = 900, TEX = new Map();
export function tableTex(s, tr) {
  const key = s * 2 + tr; let cv = TEX.get(key); if (cv) return cv;
  cv = Object.assign(document.createElement('canvas'), { width: TEXW, height: TEXH });
  const c = cv.getContext('2d'), cw = TEXW / TC, ch = TEXH / TR, n = tr ? 6 + 3 * s : 10; c.beginPath();
  for (let r = 0; r < TR; r++) for (let q = 0; q < TC; q++) {
    const k = r * TC + q, x0 = q * cw + cw * .14, y0 = (r + .5) * ch;
    for (let i = 0; i <= n; i++) { const X = x0 + i / n * cw * .72, Y = y0 - shapeV(s, k, i / n, tr) * ch * .38; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
  }
  c.lineWidth = 1.7; c.strokeStyle = SCR.LINE; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  TEX.set(key, cv); return cv;
}
/**
 * A table at (x, y), w wide (16:9), in frame pixels. Far away it is a picture; close, its shapes are drawn one by one
 * (only those in the frame) with their cell lines. train 0..1 (scribble → shapes); special: [{ c, r, v, hot, col, a }]
 * tiles drawn with their own curve (v, or empty with v null); dim(c, r) greys the tiles already tried; bend(c, r, u)
 * replaces a tile's shape (the one being nudged).
 */
export function tableObj(x, y, w, o = {}) {
  const { seed = 0, a = 1, train = 1, special = [], dim = null, dimA = 1, edge = 'rgba(91,168,255,.6)', lit = 0, bend = null } = o;
  const h = w * 9 / 16, cw = w / TC, ch = h / TR;
  const out = { cw, ch, h, at: (c, r) => [x + c * cw, y + r * ch] };
  if (a <= .001 || x > 2000 || x + w < -80 || y > 1160 || y + h < -80) return out;
  const near = win(cw, 22, 16);
  alpha(a, () => {
    g.fillStyle = 'rgba(13,19,32,.9)'; g.fillRect(Math.max(-40, x), Math.max(-40, y), Math.min(x + w, 1960) - Math.max(-40, x), Math.min(y + h, 1120) - Math.max(-40, y));
    if (near < 1) alpha(1 - near, () => {
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if (train < 1) alpha(1 - train, () => g.drawImage(tableTex(seed, 0), x, y, w, h));
      if (train > 0) alpha(train, () => g.drawImage(tableTex(seed, 1), x, y, w, h));
      if (dim && dimA > 0) { g.fillStyle = `rgba(13,19,32,${.7 * dimA})`; for (let r = 0; r < TR; r++) for (let c = 0; c < TC; c++) if (dim(c, r)) g.fillRect(x + c * cw, y + r * ch, cw, ch); }
    });
    if (near > 0) alpha(near, () => {
      const c0 = Math.max(0, Math.floor(-x / cw) - 1), c1 = Math.min(TC - 1, Math.floor((1920 - x) / cw) + 1), r0 = Math.max(0, Math.floor(-y / ch) - 1), r1 = Math.min(TR - 1, Math.floor((1080 - y) / ch) + 1);
      if (cw > 60) alpha(win(cw, 60, 80), () => {
        g.beginPath();
        for (let c = c0; c <= c1 + 1; c++) { g.moveTo(x + c * cw, Math.max(y, -40)); g.lineTo(x + c * cw, Math.min(y + h, 1120)); }
        for (let r = r0; r <= r1 + 1; r++) { g.moveTo(Math.max(x, -40), y + r * ch); g.lineTo(Math.min(x + w, 1960), y + r * ch); }
        g.lineWidth = 1.5; g.strokeStyle = '#2B3A5C'; g.stroke();
      });
      const pts = clamp(Math.round(cw / (seed > 1 ? 4 : 6)), 8, 90), P = [new Path2D(), new Path2D()];
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (special.some(q => q.c === c && q.r === r)) continue;
        const k = r * TC + c, x0 = x + c * cw + cw * .14, y0 = y + (r + .5) * ch, path = dim && dimA > .5 && dim(c, r) ? P[1] : P[0], bf = bend ? bend(c, r) : null;
        for (let i = 0; i <= pts; i++) { const u = i / pts, v = bf ? bf(u) : shapeV(seed, k, u, train), X = x0 + u * cw * .72, Y = y0 - v * ch * .38; i ? path.lineTo(X, Y) : path.moveTo(X, Y); }
      }
      const lw = lerp(1.6, 4, win(cw, 40, 300));
      g.lineWidth = lw; g.strokeStyle = SCR.LINE; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(P[0]);
      alpha(.28, () => g.stroke(P[1]));
    });
    for (const q of special) {
      const tx = x + q.c * cw, ty = y + q.r * ch, hot = q.hot ?? 0;
      if (tx > 1960 || tx + cw < -40 || ty > 1120 || ty + ch < -40) continue;
      alpha(q.a ?? 1, () => {
        if (cw < 14) { if (hot > 0) alpha(hot, () => glow(SCR.HOT, 14, () => { g.fillStyle = SCR.HOT; g.fillRect(tx - 2, ty - 2, cw + 4, ch + 4); })); return; }
        rr(tx + 1, ty + 1, cw - 2, ch - 2, Math.min(12, cw * .08)); g.fillStyle = PANEL; g.fill();
        if (q.v) glow(hot > .5 ? SCR.HOT : 'rgba(0,0,0,0)', 12, () => plot(q.v, tx + cw * .14, ty + ch / 2, cw * .72, ch * .76, { color: q.col ?? mix(SCR.LINE, SCR.HOT, hot), lw: lerp(1.8, 5, win(cw, 40, 400)) }));
        if (hot > 0) alpha(hot, () => { rr(tx + 2, ty + 2, cw - 4, ch - 4, Math.min(12, cw * .08)); g.lineWidth = lerp(2.5, 5, win(cw, 60, 300)); g.strokeStyle = SCR.HOT; glow(SCR.HOT, 16, () => g.stroke()); });
      });
    }
    g.lineWidth = 1.8; g.strokeStyle = edge; g.strokeRect(x, y, w, h);
    if (lit > 0) alpha(lit, () => { rr(x - 7, y - 7, w + 14, h + 14, 10); g.lineWidth = 4; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 18, () => g.stroke()); });
  });
  return out;
}

// ── the real song strip of the demos: the spectrogram of what is heard, drawn as the head crosses it ──
const RAMP = [[0, '#111828'], [.38, '#1F3A6E'], [.62, '#3B74D0'], [.8, '#6FC0FF'], [.92, '#FFD23A'], [1, '#FFF4C2']];
function ramp(v) { for (let i = 1; i < RAMP.length; i++) if (v <= RAMP[i][0]) return mix(RAMP[i - 1][1], RAMP[i][1], (v - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0])); return RAMP.at(-1)[1]; }
let SPC = null;
function specCanvases() {
  if (SPC) return SPC;
  const P = ENC.passage, F = P.len * P.rate, B = P.bands, lut = Array.from({ length: 256 }, (_, v) => ramp(Math.pow(v / 255, 1.5)).match(/\d+/g).map(Number));
  SPC = {};
  for (const k of ['one', 'four']) {
    const d = Uint8Array.from(atob(P[k]), c => c.charCodeAt(0)), cv = Object.assign(document.createElement('canvas'), { width: F, height: B }), c = cv.getContext('2d'), im = c.createImageData(F, B);
    for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) { const col = lut[d[f * B + b]], o = ((B - 1 - b) * F + f) * 4; im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255; }
    c.putImageData(im, 0, 0); SPC[k] = cv;
  }
  return SPC;
}
/**
 * The strip: len seconds of the passage across w; u 0..1 the head; up to sw it shows table 1's render, after it the
 * four tables'. Before the head, the passage's own outline, dim.
 */
export function songStrip(x, y, w, h, o = {}) {
  const { len = 3.5, u = 0, sw = 9, t = 0, a = 1 } = o, S = specCanvases(), P = ENC.passage, fr = len * P.rate;
  if (a <= 0) return;
  alpha(a, () => {
    rr(x, y, w, h, 14); g.fillStyle = '#0B111E'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2B3A5C'; g.stroke();
    const ix = x + 14, iy = y + 14, iw = w - 28, ih = h - 28;
    // the passage's outline: where the sound will be
    g.beginPath(); for (let X = 0; X < iw; X += 5) { const sec = P.from + X / iw * len; let m = 0; for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(sampleAt(sec + k / 2400))); const hh = Math.max(2, m * ih * .42); g.moveTo(ix + X, iy + ih / 2 - hh); g.lineTo(ix + X, iy + ih / 2 + hh); }
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(91,168,255,.2)'; g.stroke();
    const part = (k, a0, a1) => { if (a1 <= a0) return; g.save(); g.beginPath(); g.rect(ix + a0 * iw, iy, (a1 - a0) * iw, ih); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(S[k], 0, 0, fr, P.bands, ix, iy, iw, ih); g.restore(); };
    part('one', 0, Math.min(u, sw)); part('four', Math.min(sw, 1), u);
    if (sw < 1 && u > sw) glow(SCR.HOT, 12, () => line(ix + sw * iw, iy - 8, ix + sw * iw, iy + ih + 8, { color: SCR.HOT, lw: 3, dash: [8, 6] }));
    if (u > 0 && u < 1) glow('#FFFFFF', 16, () => line(ix + u * iw, iy - 10, ix + u * iw, iy + ih + 10, { color: '#FFFFFF', lw: 4 }));
    else if (u <= 0) alpha(.5 + .5 * Math.sin(t * 6), () => line(ix, iy - 10, ix, iy + ih + 10, { color: '#FFFFFF', lw: 3 }));
  });
}

// ── chapter 2's last picture (too-far-back's end): the whole song over a fixed 0:00–3:00 bar, its ribbon of numbers
// squeezed between two brackets to "?". the-codec starts on it; a-book-of-sound comes back to it. ──
export const C2 = { WY: 320, HH: 150, BAR: 560, RY: 720, RH: 70, X0: 140, X1: 1780, xL: 560, wR: 800 };
let WSMP = null, WRMS = null, WRAVG = 1;
function wprep() {
  if (WSMP) return true;
  const n = Math.ceil(SONG * 600), a = new Float32Array(n); let any = false;
  for (let i = 0; i < n; i++) { a[i] = sampleAt(i / 600); any ||= a[i] !== 0; }
  if (!any) return false;
  WSMP = a; WRMS = new Float32Array(Math.ceil(n / 20));
  for (let b = 0; b < WRMS.length; b++) { let q = 0; for (let i = b * 20; i < b * 20 + 20 && i < n; i++) q += a[i] * a[i]; WRMS[b] = Math.sqrt(q / 20); }
  WRAVG = WRMS.reduce((x, y) => x + y, 0) / WRMS.length || 1;
  return true;
}
/** The whole song as chapter 2 draws it far out: a bar every 4 px, leaning to the loudness there. */
export function songWave(x0, x1, wy, hh, o = {}) {
  if (!wprep()) return;
  const { color = SCR.LINE, glowB = 12, hot = null } = o, step = 4, ppx = SONG / (x1 - x0) * 600, bl = clamp(Math.log(ppx / 8) / Math.log(60 / 8));
  const col = (x, path) => {
    const ta = (x - x0) / (x1 - x0) * SONG, tb = (x + step - x0) / (x1 - x0) * SONG;
    const i0 = Math.floor(ta * 600), cnt = Math.max(1, Math.round((tb - ta) * 600)), st = Math.max(1, Math.floor(cnt / 40));
    let mn = 1, mx = -1; for (let i = i0; i < i0 + cnt; i += st) { const v = WSMP[i] ?? 0; if (v < mn) mn = v; if (v > mx) mx = v; }
    if (bl > 0) { const b0 = Math.floor(i0 / 20), nb = Math.max(1, Math.round(cnt / 20)), s2 = Math.max(1, Math.floor(nb / 12)); let q = 0, k = 0; for (let b = b0; b < b0 + nb; b += s2) { q += WRMS[clamp(b, 0, WRMS.length - 1)]; k++; } const v = .04 + .94 * Math.pow(clamp(q / k / WRAVG / 1.7), 1.5); mn = lerp(mn, -v, bl); mx = lerp(mx, v, bl); }
    path.moveTo(x + step / 2, wy - mx * hh - 1); path.lineTo(x + step / 2, wy - mn * hh + 1);
  };
  const P = new Path2D(), Q = new Path2D();
  for (let x = Math.floor(x0 / step) * step; x < x1; x += step) col(x, hot && x >= hot[0] && x < hot[1] ? Q : P);
  g.lineWidth = 3; g.lineCap = 'butt'; g.strokeStyle = color;
  glowB ? glow(color, glowB, () => g.stroke(P)) : g.stroke(P);
  if (hot) { g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke(Q)); }
}
/** The squeezed ribbon: thin cells (numbers) along [xL, xL + wR]; tok 0..1 turns it, from the left, into four rows of
 *  tiny token chips (one colour a row). */
export function ribbonSq(xL, wR, ry, rh, o = {}) {
  const { tok = 0, off = 0 } = o, top = ry - rh / 2, p = wR / (SONG * 44100), m = Math.pow(2, Math.ceil(Math.log2(4 / p))), sp = m * p;
  g.fillStyle = RIBC; g.fillRect(xL, top, wR, rh);
  const xt = xL + wR * clamp(tok);
  if (xt < xL + wR) {
    const A = new Path2D(), B = new Path2D(), k0 = Math.ceil((Math.max(xL, xt) - xL - off) / sp);
    for (let k = k0; ; k++) { const x = xL + off + k * sp; if (x > xL + wR) break; (k % 2 ? B : A).moveTo(x, top + 3); (k % 2 ? B : A).lineTo(x, top + rh - 3); }
    g.lineWidth = 1; g.strokeStyle = 'rgba(91,168,255,.34)'; g.stroke(A); alpha(clamp((sp - 4) / 4), () => g.stroke(B));
  }
  if (tok > 0) { const cw = Math.max(2, wR / 180), n = Math.ceil((xt - xL) / cw); for (let r = 0; r < 4; r++) { g.fillStyle = LAYER[r]; g.beginPath(); for (let k = 0; k < n; k++) g.rect(xL + k * cw + .5, top + 4 + r * (rh - 8) / 4 + 1, Math.max(1, cw - 1), (rh - 8) / 4 - 2); g.fill(); } }
  g.lineWidth = 2.2; g.strokeStyle = SCR.LINE; g.beginPath(); g.moveTo(xL, top); g.lineTo(xL + wR, top); g.moveTo(xL, top + rh); g.lineTo(xL + wR, top + rh); g.stroke();
}
export function brackets(x, w, y0, y1, blur = 14, tick = 40) {
  g.save(); g.strokeStyle = SCR.HOT; g.lineWidth = 7; g.lineJoin = 'round'; g.shadowColor = SCR.HOT; g.shadowBlur = blur;
  for (const [bx, d] of [[x - 30, 1], [x + w + 30, -1]]) { g.beginPath(); g.moveTo(bx + tick * d, y0); g.lineTo(bx, y0); g.lineTo(bx, y1); g.lineTo(bx + tick * d, y1); g.stroke(); }
  g.restore();
}
export function songBar(a = 1, hot = 0, x0 = C2.X0, x1 = C2.X1, y = C2.BAR) {
  if (a <= 0) return;
  alpha(a, () => {
    const col = mix('#E8EEFB', '#FFD23A', hot);
    const draw = () => { line(x0, y, x1, y, { color: col, lw: 6 }); line(x0, y - 14, x0, y + 14, { color: col, lw: 4 }); line(x1, y - 14, x1, y + 14, { color: col, lw: 4 }); };
    hot > 0 ? glow(SCR.HOT, 16 * hot, draw) : draw();
    text('0:00', x0, y + 50, { size: 32, fam: 'mono', weight: 600, color: '#FFFFFF' }); text('3:00', x1, y + 50, { size: 32, fam: 'mono', weight: 600, color: '#FFFFFF', align: 'right' });
  });
}

export const lrect = (A, B, p) => ({ x: lerp(A.x, B.x, p), y: lerp(A.y, B.y, p), w: lerp(A.w, B.w, p), h: lerp(A.h, B.h, p) });

/** The encoder as an icon: four gates narrowing left to right. */
export function encoderIcon(cx, cy, w, h, o = {}) {
  const { a = 1, flash = 0 } = o;
  alpha(a, () => {
    rr(cx - w / 2, cy - h / 2, w, h, 14); g.fillStyle = PANEL; g.fill(); g.lineWidth = 3; g.strokeStyle = mix(PALE, SCR.HOT, flash); g.stroke();
    for (let k = 0; k < 4; k++) { const x = cx - w * .3 + k * w * .2, op = h * (.5 - k * .09), tall = h * .36; rr(x - 6, cy - tall, 12, tall - op / 2, 3); g.fillStyle = '#3A4A6E'; g.fill(); rr(x - 6, cy + op / 2, 12, tall - op / 2, 3); g.fill(); }
    text('encoder', cx, cy + h / 2 - 18, { size: 24, weight: 700, color: SCR.TXT, align: 'center', upper: true, track: 1 });
  });
}
/** The decoder: the same machine as in ch7/ch8 (a funnel of four rows widening downward, the real wave in pieces of
 *  4 → 8 → 16 → 32); its frame is pale until it is the one to keep, then yellow. */
export function decoderBox(x, y, w, h, o = {}) {
  const { t = 0, hot = 0, flash = 0 } = o;
  rr(x, y, w, h, 16); g.fillStyle = PANEL; g.fill();
  const fc = mix(PALE, SCR.HOT, Math.max(hot, flash)); rr(x, y, w, h, 16); g.lineWidth = lerp(3, 4, hot); g.strokeStyle = fc; hot > 0 ? glow(SCR.HOT, 16 * hot, () => g.stroke()) : g.stroke();
  const head = clamp(h * .15, 42, 84), avail = h - head - 14, pitch = avail / 4, rowH = pitch * .6;
  text('decoder', x + w / 2, y + head * .72, { size: clamp(h * .06, 24, 34), weight: 700, color: mix(SCR.TXT, SCR.HOT, hot), align: 'center', upper: true, track: 1.5 });
  const T0 = 58.55 + (t * .012) % 6, run = (t * 1.5) % 5.2;
  for (let r = 0; r < 4; r++) {
    const ww = (w - 44) * (.4 + .2 * r), x0 = x + w / 2 - ww / 2, cy = y + head + pitch * r + rowH / 2 + 4, n = 4 << r, bw = ww / n, hl = clamp(1 - Math.abs(run - r - .5) * 1.5);
    rr(x0 - 6, cy - rowH / 2 - 4, ww + 12, rowH + 8, 6); g.fillStyle = '#0B111E'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke();
    g.fillStyle = hl > .45 ? '#BFE2FF' : SCR.LINE;
    for (let k = 0; k < n; k++) { const v = clamp(sampleAt(T0 + (k + .5) / n * .022) * 5, -1, 1), bh = Math.max(2, Math.abs(v) * rowH / 2); g.fillRect(x0 + k * bw + 1, v >= 0 ? cy - bh : cy, Math.max(1.5, bw - 2), bh); }
  }
}

/** Five of a table's shapes enlarged in a row (tiles cw × ch from shape k0 on). */

export function lensPanel(x, y, cw, ch, n, seed, k0, tr) {
  rr(x, y, n * cw, ch, 12); g.fillStyle = PANEL; g.fill();
  g.beginPath(); for (let k = 1; k < n; k++) { g.moveTo(x + k * cw, y + 8); g.lineTo(x + k * cw, y + ch - 8); } g.lineWidth = 1.5; g.strokeStyle = '#2B3A5C'; g.stroke();
  g.beginPath();
  for (let k = 0; k < n; k++) for (let i = 0; i <= 48; i++) { const u = i / 48, X_ = x + k * cw + cw * .12 + u * cw * .76, Y_ = y + ch / 2 - shapeV(seed, k0 + k, u, tr) * ch * .36; i ? g.lineTo(X_, Y_) : g.moveTo(X_, Y_); }
  glow(SCR.LINE, 8, () => strokeNow(SCR.LINE, 3));
  rr(x, y, n * cw, ch, 12); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
}
// ── new shared parts (the same look, gathered from ch1/ch3/ch5) ──
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One slice's four tokens: a column of four chips, one layer tone a row. */
export function chipColumn(cx, cy, o = {}) {
  const { w = 70, h = 44, pitch = 60, r = 8, ys = null, hot = -1, ids = null, size = h * .45 } = o;
  for (let q = 0; q < 4; q++) {
    const y = ys ? ys[q] : cy + q * pitch;
    if (q === hot) glow(SCR.HOT, 16, () => chip(cx - w / 2, y - h / 2, w, h, SCR.HOT, { r }));
    else chip(cx - w / 2, y - h / 2, w, h, LAYER[q], { r });
    if (ids) text(typeof ids[q] === 'number' ? fmt(ids[q]) : String(ids[q]), cx, y + size * .36, { size, fam: 'mono', weight: 700, color: q === hot ? DARK : q < 2 ? '#fff' : C.INK, align: 'center' });
  }
}

/** The token stream: columns of chips written left to right (a-book-of-sound's 1 s tape). */
export function tokenTape(x, y, o = {}) {
  const { cols = 50, cs = 32.4, n = cols, rows = 4, pitch = 52, h = 40, r = 6, t = 0, writing = n < cols, wob = true, run = false, cursor = -1 } = o;
  for (let k = 0; k < cols && k < n; k++) {
    const age = n - k, f = E.out(clamp(age / 2.5)), head = age < 1.2 && writing;
    for (let q = 0; q < rows; q++) {
      const yy = y + lerp(-40, q * pitch, f) + (f >= 1 && wob ? 2.5 * Math.sin(t * 3 - k * .3 + q) : 0);
      if (head || k === cursor) glow(SCR.HOT, 16, () => chip(x + k * cs + cs * .1, yy, cs * .8, h, SCR.HOT, { r }));
      else alpha(f, () => chip(x + k * cs + cs * .1, yy, cs * .8, h, LAYER[q], { r }));
    }
  }
  if (run) { const k = Math.floor((t * .5 % 1) * cols), q = Math.floor(t * 7) % rows; glow(SCR.HOT, 16, () => chip(x + k * cs + cs * .1, y + q * pitch + 2.5 * Math.sin(t * 3 - k * .3 + q), cs * .8, h, SCR.HOT, { r })); }
}

/** The token book: two white pages from the spine at cx, a column of four chips a token. */
export function book(o = {}) {
  const { cx = 960, top = 170, h = 520, pw = 700, cols = 40, lines = 7, open = 1, fill = 1, t = 0 } = o;
  const BY = top, BH = h, PW = pw, per = cols * lines, N = 2 * per, pg = open, fillB = fill;
  const head = o.head ?? (fillB < 1 ? Math.floor(fillB * N) : Math.floor(t * 30) % N);
  for (const side of [-1, 1]) {
    const w = PW * pg, xe = cx + side * w;
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
    g.beginPath(); g.moveTo(cx, BY + 14); g.quadraticCurveTo(cx + side * w / 2, BY - 8, xe, BY + 6); g.lineTo(xe, BY + BH); g.quadraticCurveTo(cx + side * w / 2, BY + BH - 14, cx, BY + BH + 8);
    g.closePath(); g.fillStyle = C.CARD; g.fill(); g.restore(); g.lineWidth = 1.5; g.strokeStyle = C.CARD_EDGE; g.stroke();
  }
  line(cx, BY + 14, cx, BY + BH + 8, { color: C.CARD_EDGE, lw: 2 });
  const pos = idx => { const side = idx >= per ? 1 : 0, q = idx - side * per, l = Math.floor(q / cols), k = q % cols; return [(side ? cx + 34 : cx - PW + 34) + k * 15.8, BY + 40 + l * 66]; };
  for (let r = 0; r < 4; r++) { g.beginPath(); for (let idx = 0; idx < N && idx < fillB * N; idx++) { const [x, y] = pos(idx); if (pg < .3) continue; g.rect(x, y + r * 13, 12, 11); } g.fillStyle = LAYER[r]; g.fill(); }
  if (pg >= .3 && head >= 0) { const [x, y] = pos(head); glow(SCR.HOT, 12, () => { g.fillStyle = C.YEL; g.fillRect(x - 2, y - 2, 16, 4 * 13 + 3); }); }
  return { N, per, pos };
}

/** The alphabet the book is written in: n of the tables' shapes in tiles, one stepping HOT on t. */
export function alphabetStrip(cx, y, t, o = {}) {
  const { n = 17, cw = 66, ch = 96, label = '4 tables × 2,048' } = o;
  if (label) tag(label, cx, y - 50, { size: 30, fill: NAVY, weight: 700 });
  const x0 = cx - n * cw / 2, hot = Math.floor(t * 4) % n;
  for (let c = 0; c < n; c++) {
    const s = c % 4, k = c * 131 + 7; rr(x0 + c * cw + 4, y, cw - 8, ch, 8); g.fillStyle = PANEL; g.fill();
    if (c === hot) { g.lineWidth = 3; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 12, () => g.stroke()); }
    g.beginPath(); for (let i = 0; i <= 30; i++) { const X_ = x0 + c * cw + cw * (.16 + .68 * i / 30), Y_ = y + ch / 2 - shapeV(s, k, i / 30) * ch * .36; i ? g.lineTo(X_, Y_) : g.moveTo(X_, Y_); }
    strokeNow(c === hot ? SCR.HOT : SCR.LINE, 2.6);
  }
}

/** The nine prompt words on the dark field, as chapter 1 lays them (the white prompt card of common.js). */
export function promptWords(x, y, s = 1.25, o = {}) {
  const { emph = [], ...rest } = o;
  let P; at(x, y, s, () => { P = promptCard(0, 0, 380, { ...rest, hl: emph }); });
  return { x, y, w: P.w * s, h: P.h * s, right: x + P.right * s, lineY: i => y + P.lineY(i) * s, wordX: x + 62 * s };
}

/** A big counter: a heavy Archivo number and a small caps label under it (chapter 1's "9,000 GUESSES"). */
export function bigCount(str, x, y, label, o = {}) {
  const { size = 132, color = '#FFFFFF', lcolor = SCR.LINE, align = 'left', k = 1 } = o, q = size / 132;
  let w = 0;
  at(x, y, k, () => {
    w = text(str, 0, 0, { size, weight: 800, track: -3, color, align }) ?? measure(str, size, 800, 'sans', -3);
    if (label) text(label, align === 'left' ? 5 * q : 0, 58 * q, { size: 42 * q, weight: 700, track: 3, color: lcolor, align, upper: true });
  });
  return w;
}

/** A point on the wire from (x, y) to (fx, fy): leaves level, arrives level (the curve of common.js fan). */
export function wirePt(x, y, fx, fy, u) {
  const a = 1 - u;
  return [a * a * a * x + 3 * a * a * u * (x + (fx - x) * .55) + 3 * a * u * u * (fx - (fx - x) * .35) + u * u * u * fx, a * a * a * y + 3 * a * a * u * y + 3 * a * u * u * fy + u * u * u * fy];
}
/** A wire drawn on by p, with a light running along it at `light` (0..1, −1 = none). */
export function wire(x, y, fx, fy, o = {}) {
  const { p = 1, color = SCR.LINE, lw = 2.5, light = -1, lightColor = SCR.HOT, r = 6, glowB = 12 } = o;
  if (p <= 0) return;
  g.beginPath(); g.moveTo(x, y);
  for (let k = 1; k <= 30 * clamp(p); k++) { const [X, Y] = wirePt(x, y, fx, fy, k / 30); g.lineTo(X, Y); }
  g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  glowB ? glow(color, glowB * .5, () => g.stroke()) : g.stroke();
  if (light >= 0 && light <= clamp(p)) { const [X, Y] = wirePt(x, y, fx, fy, light); glow(lightColor, 16, () => { g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fillStyle = lightColor; g.fill(); }); }
}

// ── the model and its odds (added 2026-12-22 for chapters 4–8) ──
export function modelBox(cx, cy, w, h, o = {}) {
  const { name = 'transformer', t = 0, hot = 0, busy = 0, a = 1 } = o;
  alpha(a, () => {
    const x = cx - w / 2, y = cy - h / 2;
    rr(x, y, w, h, 16); g.fillStyle = PANEL; g.fill();
    rr(x, y, w, h, 16); g.lineWidth = lerp(3, 4, hot); g.strokeStyle = mix(PALE, SCR.HOT, hot); hot > 0 ? glow(SCR.HOT, 16 * hot, () => g.stroke()) : g.stroke();
    const head = name ? clamp(h * .2, 42, 84) : 16;
    if (name) text(name, cx, y + head * .7, { size: clamp(h * .085, 24, 34), weight: 700, color: mix(SCR.TXT, SCR.HOT, hot), align: 'center', upper: true, track: 1.5, maxW: w - 36 });
    // the lattice: ROWS layers of COLS nodes; every node links to its three nearest in the row above
    const ROWS = 4, COLS = Math.max(4, Math.min(9, Math.round(w / 64))), ix = x + 30, iw = w - 60, iy = y + head + 14, ih = h - head - 34;
    const P = (r, c) => [ix + (c + .5) / COLS * iw, iy + ih - (r + .5) / ROWS * ih];
    g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.globalAlpha *= .7; g.beginPath();
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) for (const d of [-1, 0, 1]) { const c2 = c + d; if (c2 < 0 || c2 >= COLS) continue; const [x1, y1] = P(r, c), [x2, y2] = P(r + 1, c2); g.moveTo(x1, y1); g.lineTo(x2, y2); }
    g.stroke(); g.globalAlpha /= .7;
    // lights climbing from row to row: more of them, and faster, the busier the model is
    const N = Math.round(lerp(3, 9, clamp(busy)));
    for (let k = 0; k < N; k++) {
      const sp = lerp(.55, 1.25, clamp(busy)) * (.8 + .4 * rnd(k * 7 + 3)), ph = t * sp + rnd(k * 13 + 1) * 9, lap = Math.floor(ph / (ROWS - 1)), u = ph % (ROWS - 1), r = Math.floor(u), f = E.io(u - r);
      const col = j => Math.floor(rnd(lap * 31 + k * 17 + j * 5) * COLS), c1 = col(r), c2 = clamp(c1 + Math.round(rnd(lap * 11 + k * 3 + r) * 2 - 1), 0, COLS - 1);
      const [x1, y1] = P(r, c1), [x2, y2] = P(r + 1, c2), X = lerp(x1, x2, f), Y = lerp(y1, y2, f), c = k % 3 === 0 || hot > .5 ? SCR.HOT : '#BFE2FF';
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(X, Y); g.lineWidth = 2.5; g.strokeStyle = c; g.globalAlpha *= .55; g.stroke(); g.globalAlpha /= .55;
      glow(c, 12, () => { g.beginPath(); g.arc(X, Y, 4.5, 0, TAU); g.fillStyle = c; g.fill(); });
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const [X, Y] = P(r, c); g.beginPath(); g.arc(X, Y, 5, 0, TAU); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = SCR.LINE; g.stroke(); }
  });
}
export function oddsOf(seed = 0, n = 96, o = {}) {
  const { sharp = 3.2, peaks = 3, bias = null } = o, v = new Float32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let l = rnd(seed * 977 + i * 3 + 1) * .9;
    for (let k = 0; k < peaks; k++) { const c = Math.floor(rnd(seed * 131 + k * 29 + 7) * n), d = (i - c) / (n * .018); l += (3.3 - k * .5) * Math.exp(-d * d); }
    if (bias) l += bias(i);
    v[i] = Math.exp(l * sharp / 3.2); if (v[i] > m) m = v[i];
  }
  for (let i = 0; i < n; i++) v[i] /= m;
  return v;
}
export function oddsTop(v, k = 3) { return [...v.keys()].sort((a, b) => v[b] - v[a]).slice(0, k); }
export function oddsBars(v, x, y, w, h, o = {}) {
  const { grow = 1, pick = -1, pickA = 1, color = SCR.LINE, dim = SCR.DIM, gap = .3, floor = 3, a = 1 } = o, n = v.length, bw = w / n;
  const bx = i => x + (i + .5) * bw, top = i => y - Math.max(floor, v[i] * h * clamp(grow));
  alpha(a, () => {
    line(x - 8, y + 1, x + w + 8, y + 1, { color: SCR.DIM, lw: 2 });
    for (let i = 0; i < n; i++) {
      const bh = Math.max(floor, v[i] * h * E.out(clamp(grow * 1.25 - .25 * (i / n)))), ww = Math.max(1.5, bw * (1 - gap));
      if (i === pick && pickA > 0) continue;
      g.fillStyle = v[i] > .32 ? color : mix(dim, color, clamp(v[i] / .32) * .6); g.fillRect(bx(i) - ww / 2, y - bh, ww, bh);
    }
    if (pick >= 0 && pickA > 0) { const bh = Math.max(floor, v[pick] * h * clamp(grow)), ww = Math.max(3, bw * (1 - gap)); g.fillStyle = mix(color, SCR.HOT, pickA); glow(SCR.HOT, 18 * pickA, () => g.fillRect(bx(pick) - ww / 2, y - bh, ww, bh)); }
  });
  return { bx, bw, top };
}

// ── one slice's summary and its four shapes (chapter 3's own numbers) ──
const S_PTS = 256;
const S_SUM = (() => {
  const N = 128, x = new Float32Array(N);
  const parts = [[1, .9, .3], [2, -.6, 1.1], [3, .55, 2.0], [5, .36, .4], [7, -.3, 2.6], [9, .24, 1.3], [12, .2, .8], [15, -.16, 2.2], [19, .13, .5], [24, .1, 1.7], [31, .08, 2.9], [38, .06, .9]];
  for (let i = 0; i < N; i++) { const u = (i + .5) / N; let v = 0; for (const [k, a, q] of parts) v += a * Math.cos(Math.PI * k * u + q); x[i] = v + .04 * (rnd(i * 7 + 3) - .5); }
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) x[i] /= m;
  const c = new Float32Array(N), e = [];
  for (let k = 0; k < N; k++) { let a = 0; for (let i = 0; i < N; i++) a += x[i] * Math.cos(Math.PI * k * (i + .5) / N); c[k] = a * (k ? 2 : 1) / N; e.push(c[k] * c[k] * (k ? .5 : 1)); }
  const order = e.map((_, k) => k).sort((a, b) => e[b] - e[a]);
  const curve = K => Float32Array.from({ length: S_PTS + 1 }, (_, j) => { const i = j / S_PTS * (N - 1); let a = 0; for (let q = 0; q < K; q++) { const k = order[q]; a += c[k] * Math.cos(Math.PI * k * (i + .5) / N); } return a; });
  return { full: curve(N), steps: [0, 3, 8, 18, 44].map(curve) };
})();
export const sliceIds = [1409, 832, 1104, 1941], sliceSum = S_SUM.full;
export function sliceApprox(L) { const i = clamp(Math.floor(L), 0, 3); return mixv(S_SUM.steps[i], S_SUM.steps[i + 1], clamp(L - i)); }
export const sliceShapes = [0, 1, 2, 3].map(i => S_SUM.steps[i + 1].map((v, j) => v - S_SUM.steps[i][j]));

// ── the decoder opened up: every point of a row stamps the same pattern at a fixed step into the row below ──
export const BIG_N0 = 6, BIG_K = [8, 5, 4, 4], BIG_RATE = [50, 400, 2000, 8000, 32000];
const BIG_N = BIG_K.reduce((a, k) => [...a, a.at(-1) * k], [BIG_N0]), BIG_SPAN = BIG_N0 / 50;
/** The stamp: one fixed little pattern, the same for every point of a layer (its height follows the point). */
export const stampV = u => u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) * (.72 + .28 * Math.cos(TAU * 1.5 * (u - .42))) - .16 * Math.sin(TAU * 2 * u);
/** The wave the rows are cut from: 1,920 smoothed values of the real song from T0, scaled to fill a row. */
const BIG_W = new Map();
function bigWave(T0) {
  const key = Math.round(T0 * 600); let w = BIG_W.get(key); if (w) return w;
  const N = 1920, R = 600, f = k => sampleAt((Math.round(T0 * R) + k + .001) / R); w = new Float32Array(N + 1); let m = 0;
  for (let i = 0; i <= N; i++) { const q = i / N * BIG_SPAN * R, k = Math.floor(q), u = q - k, a = f(k - 1), c = f(k), d = f(k + 1), e = f(k + 2); w[i] = c + .5 * u * (d - a + u * (2 * a - 5 * c + 4 * d - e + u * (3 * (c - d) + e - a))); m = Math.max(m, Math.abs(w[i])); }
  for (let i = 0; i <= N; i++) w[i] *= .92 / (m || 1);
  if (BIG_W.size > 40) BIG_W.clear(); BIG_W.set(key, w); return w;
}
export function decoderBig(x, y, w, h, o = {}) {
  const { t = 0, T0 = 60.06, hot = 1, fills = [1, 1, 1, 1, 1], ticks = [0, 1, 1, 1, 1], tickHot = [], cool = [], name = 'decoder', a = 1 } = o;
  const WV = bigWave(T0), at01 = u => WV[Math.round(clamp(u) * 1920)];
  const head = name ? clamp(h * .1, 46, 84) : 18, avail = h - head - 18, pitch = avail / 5, rowH = pitch * .58, rows = [];
  alpha(a, () => {
    rr(x, y, w, h, 16); g.fillStyle = PANEL; g.fill();
    rr(x, y, w, h, 16); g.lineWidth = lerp(3, 4, hot); g.strokeStyle = mix(PALE, SCR.HOT, hot); hot > 0 ? glow(SCR.HOT, 14 * hot, () => g.stroke()) : g.stroke();
    if (name) text(name, x + w / 2, y + head * .7, { size: clamp(h * .045, 24, 36), weight: 700, color: mix(SCR.TXT, SCR.HOT, hot), align: 'center', upper: true, track: 1.5 });
  });
  for (let r = 0; r < 5; r++) {
    const ww = (w - 56) * (.36 + .16 * r), x0 = x + w / 2 - ww / 2, cy = y + head + pitch * r + rowH / 2 + 4, n = BIG_N[r], bw = ww / n;
    const v = i => at01((i + .5) / n), px = i => x0 + (i + .5) * bw;
    rows.push({ x: x0, y: cy - rowH / 2, w: ww, h: rowH, cy, n, bw, px, v });
    alpha(a, () => {
      rr(x0 - 8, cy - rowH / 2 - 5, ww + 16, rowH + 10, 7); g.fillStyle = '#0B111E'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke();
      line(x0, cy, x0 + ww, cy, { color: SCR.GRID, lw: 1.5 });
      const f = clamp(fills[r] ?? 1), end = n * f, col = mix(SCR.HOT, SCR.LINE, cool[r] ?? 1); g.fillStyle = col;
      if (n <= 240) for (let i = 0; i < end; i++) {
        const q = clamp((end - i) / Math.max(1, n * .03)), V = v(i) * q, bh = Math.max(1.5, Math.abs(V) * rowH / 2), b = r === 0 ? Math.min(14, bw * .3) : bw * .74;
        g.fillRect(px(i) - b / 2, V >= 0 ? cy - bh : cy, Math.max(.8, b), bh);
      } else {
        // too dense for bars: the wave itself, filled to the baseline, with its line on top
        const M = Math.min(n, 960), m = Math.floor(M * f); if (m > 1) {
          g.beginPath(); g.moveTo(x0, cy); for (let i = 0; i <= m; i++) { const V = at01(i / M); g.lineTo(x0 + i / M * ww, cy - V * rowH / 2); } g.lineTo(x0 + m / M * ww, cy); g.closePath();
          g.globalAlpha *= r === 4 ? .34 : .5; g.fill(); g.globalAlpha /= r === 4 ? .34 : .5;
          g.beginPath(); for (let i = 0; i <= m; i++) { const V = at01(i / M); i ? g.lineTo(x0 + i / M * ww, cy - V * rowH / 2) : g.moveTo(x0, cy - V * rowH / 2); }
          g.lineWidth = r === 4 ? 2.4 : 1.8; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke();
        }
      }
      // the ruler under a row: one tick for every point of the row above, where that point set its stamp down
      const ta = r ? ticks[r] ?? 0 : 0;
      if (ta > 0) {
        const k = BIG_N[r - 1], ty = cy + rowH / 2 + 9, th = Math.min(13, pitch * .16), hq = tickHot[r] ?? 0, step = ww / k;
        const px1 = step * Math.hypot(g.getTransform().a, g.getTransform().b), thin = clamp((px1 - 1) / 3, .28, 1);   // too fine to tell apart at this zoom: a quiet band
        g.save(); g.globalAlpha *= ta * lerp(.75, 1, hq) * thin; g.strokeStyle = mix(SCR.TXT, SCR.HOT, hq); g.lineWidth = Math.max(.7, Math.min(2.5, step * .4)); g.lineCap = 'butt';
        g.beginPath(); for (let i = 0; i < k; i++) { const X = x0 + (i + .5) * step; g.moveTo(X, ty); g.lineTo(X, ty + th); } hq > .3 ? glow(SCR.HOT, 8 * hq, () => g.stroke()) : g.stroke(); g.restore();
        // lit ticks too fine to tell apart average out to a dull mustard: they hang from one bright line, like a comb
        const spine = hq * clamp((4.5 - px1) / 1.5); if (spine > .02) { g.save(); g.globalAlpha *= ta * spine; g.fillStyle = SCR.HOT; g.fillRect(x0, ty, ww, Math.max(2, th * .3)); g.restore(); }
      }
    });
  }
  return { rows };
}
