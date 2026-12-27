// The machine of "I Took an AI Apart", in the Schematic look (the AI music video's dark field; its kit is imported).
// ONE owner for every shared drawing: the casing with its 32 layers, an opened layer, the token row, the place strip,
// the scoreboard, switches. Scenes (scenes/chN.js) only say what state each is in. The machine stands upright: the
// sentence is the row under it, layer 1 is at the bottom, the answer comes out of the top (the narration says "top").
// Colour roles: blue = the machine and what flows through it; yellow (HOT) = the one thing to watch, fully on or off,
// never a tint; red = a fault; tags = a number or a term.
import { W, H, SCR, INKD, INKD2, ground, setDark, text, tag as kitTag, rr, glow } from '../../ai-music/schematic/kit.js';
export { W, H, INKD, INKD2, text, rr, glow };
/** The kit's tag, with room at its ends that grows with the words. */
export function tag(str, x, y, o = {}) { return kitTag(str, x, y, { padX: Math.max(14, (o.size ?? 22) * .4), ...o }); }

export const HOT = SCR.HOT, LINE = SCR.LINE, DIM = SCR.DIM, RED = '#FF6B5B', GREY = '#3A4356', GREY2 = '#5B647A', PANEL = '#0D1320', EDGE = '#2B3A5C';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const win = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
export const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const out = x => 1 - Math.pow(1 - x, 4);
export const back = x => { const c = 1.05; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** 0→1 over [a, a+d], and back to 0 over [b, b+d2] when b is given. */
export const vis = (t, a, d = .4, b = Infinity, d2 = .4) => out(win(t, a, d)) * (1 - io(win(t, b, d2)));
// colours as hex in and out, so a mix can be mixed again (the kit's mix returns rgb())
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, p) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(p)).toString(16).padStart(2, '0')).join(''); };

let g = null;
export function bind(ctx) { g = ctx; }

// ── where everything stands (px on the 1920 × 1080 canvas at camera z = 1) ──
export const G = {
  col0: 326, pitch: 128, cw: 116, N: 32,        // token columns; 32 layers
  top: 176, bot: 820, caseX: 310, caseY: 164, caseB: 832,
  rowY: 866,                                    // the entry row between the words and layer 1: lists rest here, the place dials stand here
  chipY: 900, chipH: 52,
  sbX: 1680, sbY: 164, sbW: 560, sbH: 436,      // the scoreboard, right of the machine
  ctlY: 640,                                    // the switches, under it
};
// The two standing views. MACHINE: the casing fills the frame (the scoreboard is off to the right, not drawn).
// SET: machine, scoreboard and switches together.
export const VIEW = { machine: { x: 960, y: 540, z: 1 }, set: { x: 1275, y: 520, z: .93 } };
export const camMix = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)) });
export const TOKENS = ['The', 'E', 'iff', 'el', 'Tower', 'is', 'in', 'the', 'city', 'of'];
export const WORDS = [['The', 0, 1], ['Eiffel', 1, 3], ['Tower', 4, 1], ['is', 5, 1], ['in', 6, 1], ['the', 7, 1], ['city', 8, 1], ['of', 9, 1]]; // word, first column, columns
export const colX = k => G.col0 + k * G.pitch, colC = k => colX(k) + G.cw / 2;
export const caseW = cols => cols * G.pitch + 20;
/** Each layer's box, bottom layer first. open = { i, a, h = 400, att = .5 }: layer i grown to h px (a = 1), the others squeezed; att = the attention band's share of it. */
export function layerBoxes(open) {
  const total = G.bot - G.top, base = total / G.N, big = open ? lerp(base, open.h ?? 400, open.a) : base, rest = open ? (total - big) / (G.N - 1) : base, o = [];
  let y = G.bot;
  for (let i = 0; i < G.N; i++) { const p = open && i === open.i ? big : rest; y -= p; o.push({ y: y + 1.3, h: p - 2.6 }); }
  return o;
}

// ── the frame ──
// While the camera travels from one scene's place to the next one's (app.js), both scenes are drawn on one ground:
// PAN = { x, y: the shift, clip: [x, y, w, h], ground: false for the second, measure: only note the camera's offset }.
let PAN = null;
/** Draws a frame: the dark field, then fn inside the camera ({ x, y, z }: the world point at the frame's centre, and the zoom). */
export function frame(ctx, cam, t, fn) {
  g = ctx; const { x = 960, y = 540, z = 1 } = cam ?? {}, ox = -(x - 960) * z, oy = -(y - 540) * z;
  if (PAN?.measure) { PAN.off = [ox, oy]; return; }
  g.save();
  if (PAN?.ground !== false) ground(1, ox + (PAN?.x ?? 0), oy + (PAN?.y ?? 0));
  if (PAN) { g.beginPath(); g.rect(...PAN.clip); g.clip(); g.translate(PAN.x, PAN.y); }
  setDark(true); g.save(); g.translate(W / 2 + 5 * Math.sin(t / 7), H / 2 + 3.5 * Math.sin(t / 9 + 1)); g.scale(z, z); g.translate(-x, -y);
  try { fn(); } finally { g.restore(); g.restore(); setDark(false); }
}
/** Something drawn straight on the screen (a counter, a wall of numbers), over the world. Call it inside frame(). */
export function screen(fn) { if (PAN?.measure) return; g.save(); g.setTransform(1, 0, 0, 1, PAN?.x ?? 0, PAN?.y ?? 0); setDark(true); try { fn(); } finally { g.restore(); } }

export const TRAVEL = 1.1;
const mod = (a, n) => ((a % n) + n) % n, offsetOf = draw => { const m = { measure: true }, was = PAN; PAN = m; try { draw(); } finally { PAN = was; } return m.off ?? [0, 0]; };
/**
 * The camera goes from one place to another over one ground: p = 0..1 of the way, dir says where b lies from a ('right',
 * 'left', 'down', 'up'); a and b each call frame(). The distance is a frame plus what makes the two grids meet.
 */
export function travel(p, dir, a, b) {
  const x = clamp(p), u = x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, [px, py] = offsetOf(a), [nx, ny] = offsetOf(b);
  const h = dir === 'left' || dir === 'right', sg = dir === 'right' || dir === 'down' ? 1 : -1, wrap = v => mod(v + 30, 60) - 30;
  const D = h ? W + mod(sg * (px - nx), 60) : H + mod(sg * (py - ny), 60), side = h ? wrap(ny - py) : wrap(nx - px);
  const A = h ? [-sg * D * u, side * u] : [side * u, -sg * D * u], B = h ? [sg * D * (1 - u), -side * (1 - u)] : [-side * (1 - u), sg * D * (1 - u)], box = ([X, Y]) => h ? [X, 0, W, H] : [0, Y, W, H];
  try { PAN = { x: A[0], y: A[1], clip: box(A) }; a(); PAN = { x: B[0], y: B[1], clip: box(B), ground: false }; b(); } finally { PAN = null; }
}
/** A scene in several places: list = [[start, dir, draw], …], in order; the first one's dir is not used. The camera travels at each start. */
export function shots(lt, list) {
  globalThis.__shots = list.map(l => l[0]);   // make-sound.mjs reads the camera's moves here
  let i = 0; while (i < list.length - 1 && lt >= list[i + 1][0]) i++;
  if (PAN) { list[i][2](); return; }   // already travelling between two scenes
  if (i > 0 && lt < list[i][0] + TRAVEL) travel((lt - list[i][0]) / TRAVEL, list[i][1], list[i - 1][2], list[i][2]); else list[i][2]();
}

// ── the casing and its layers ──
const OFFRED = '#9A423C';
const LINKS = [[1, 0], [2, 1], [3, 2], [3, 1], [4, 3], [4, 1], [5, 4], [6, 5], [6, 4], [7, 6], [8, 7], [8, 4], [9, 8], [9, 6], [9, 4], [10, 9], [10, 4]]; // later token ← earlier token
/**
 * m: { cols = 10 (11 while the answer rides along; a fraction while the casing widens), open: { i, a },
 *      lit(i), front(i), attOff(i), mlpOff(i), plus(i): 0..1 per layer,
 *      shiftA, shiftM: px the attention / MLP bands slide out (the hook's exploded view), hotA, hotM, hotCase: 0..1 yellow,
 *      hiAtt, hiMlp: the opened layer's band ringed yellow, arcs: 0..1 drawn, dots: time or null, run(k): 0..1 a dash up block k (runA: how bright), t,
 *      hotA may be a function of the layer; attDead: 0..1 the opened layer's attention band switched off;
 *      boxes: [{ y, h }] instead of the even stack, dx(i): px a layer is moved, layerA(i): how much of it is left, cellOff(i, k) / cellHot(i, k): one token's MLP block,
 *      heads: 0..1 every closed layer's attention band drawn as its 32 heads, headLit(i, h): 0..1, headOff(i, h): 0..1 switched off, headHot: [layer, head] yellow }
 */
export function machine(m) {
  const cols = m.cols ?? 10, nc = Math.ceil(cols - 1e-6), cw = caseW(cols), boxes = m.boxes ?? layerBoxes(m.open), f = (fn, i) => fn ? clamp(fn(i)) : 0;
  rr(G.caseX, G.caseY, cw, G.caseB - G.caseY, 18); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke();
  if (m.hotCase > .02) { g.save(); g.globalAlpha = clamp(m.hotCase); rr(G.caseX - 3, G.caseY - 3, cw + 6, G.caseB - G.caseY + 6, 20); g.lineWidth = 3; g.strokeStyle = HOT; glow(HOT, 14, () => g.stroke()); g.restore(); }
  const bx = colX(0) - 6, bw = cols * G.pitch, sa = -(m.shiftA ?? 0), sm = m.shiftM ?? 0, hm = clamp(m.hotM ?? 0);
  const colA = k => k < nc - 1 || nc === cols ? 1 : clamp(cols - (nc - 1));   // the column still arriving
  g.save(); if (nc !== cols) { g.beginPath(); g.rect(0, 0, G.caseX + cw - 6, H); g.clip(); }
  const ga0 = g.globalAlpha, tr0 = g.getTransform();
  for (let i = 0; i < G.N; i++) {
    const la = m.layerA ? clamp(m.layerA(i)) : 1, GA = ga0 * la; if (la < .01 || boxes[i].h < .6) continue; g.globalAlpha = GA;
    const dxi = m.dx ? m.dx(i) : 0; g.setTransform(tr0); if (dxi) g.translate(dxi, 0);
    const b = boxes[i], lit = f(m.lit, i), fr = f(m.front, i), aOff = f(m.attOff, i), mOff = f(m.mlpOff, i), big = clamp((b.h - 50) / 150), thin = 1 - big;
    const fa = attShare(m.open, i), hh = b.h * fa - 1, hM = b.h * (1 - fa) - 1, yM = b.y, yA = b.y + b.h * (1 - fa) + 1, a = lit * (1 - aOff), al = lit * (1 - mOff);
    const ha = clamp(typeof m.hotA === 'function' ? m.hotA(i) : m.hotA ?? 0), hd = clamp(m.heads ?? 0);
    // a layer squeezed thin (another one is open) is a plain slab: its two bands would be hairlines
    if (b.h < 13) { g.fillStyle = mix('#182849', '#2C4F96', lit); if (b.h < 4) g.fillRect(bx, b.y, bw, Math.max(.8, b.h)); else { rr(bx, b.y, bw, b.h, 2); g.fill(); } continue; }
    if (thin > .01) {
      g.save(); g.globalAlpha = GA * thin;
      // attention: one line through a dot per token
      rr(bx + sa, yA, bw, hh, Math.min(3, hh / 2)); g.fillStyle = ha > .5 ? '#5E97EE' : mix(mix('#141D31', '#1C3160', a), '#090B11', aOff); g.fill();
      g.lineWidth = 1; g.strokeStyle = ha > .5 ? '#CFE8FF' : mix(mix('#2E4470', '#4F8FDF', a), OFFRED, aOff); g.stroke();
      const cy = yA + hh / 2, r = Math.min(2.6, hh * .34);
      if (aOff < .98 && hd < .99) { g.globalAlpha = GA * thin * (1 - hd) * (1 - aOff) * (.3 + .7 * a); g.strokeStyle = ha > .5 ? '#0F2450' : mix('#4477C0', '#9AD0FF', a); g.lineWidth = Math.min(1.5, hh * .2); g.beginPath(); g.moveTo(colC(0) + sa, cy); g.lineTo(colC(nc - 1) + sa, cy); g.stroke(); g.globalAlpha = GA * thin; }
      for (let k = 0; k < nc && aOff < .98 && hd < .99; k++) { g.globalAlpha = GA * thin * (1 - hd) * colA(k) * (1 - aOff); g.beginPath(); g.arc(colC(k) + sa, cy, r, 0, Math.PI * 2); g.fillStyle = ha > .5 ? '#0F2450' : mix(mix('#4A6CA8', '#D2ECFF', a), GREY2, aOff); g.fill(); }
      // MLP: a separate block per token
      g.globalAlpha = GA * thin; rr(bx + sm, yM, bw, hM, Math.min(3, hM / 2)); g.fillStyle = mix(mix('#141D31', '#182848', al), '#090B11', mOff); g.fill(); g.lineWidth = 1; g.strokeStyle = hm > .5 ? HOT : mix(mix('#2E4470', '#4F8FDF', al), OFFRED, mOff); g.stroke();
      for (let k = 0; k < nc && mOff < .98; k++) { g.globalAlpha = GA * thin * colA(k) * (1 - mOff); rr(colX(k) + 24 + sm, yM + Math.min(1.6, hM * .2), G.cw - 48, hM - 2 * Math.min(1.6, hM * .2), 1.8); const cOff = m.cellOff ? clamp(m.cellOff(i, k)) : 0, cHot = m.cellHot && m.cellHot(i, k) > .5; g.fillStyle = hm > .5 || cHot ? HOT : mix(mix(mix('#2A3F6B', '#7DB6FF', al), GREY2, mOff), '#05070C', cOff); g.fill(); if (cOff > .5) { g.lineWidth = 1.2; g.strokeStyle = RED; g.stroke(); } }
      if (hd > .01) {   // the layer as its 32 heads, side by side: the MLP half steps aside, each head a cell with its own mark
        const cwd = (bw - 6) / 32, y0 = b.y + .6, ch = b.h - 1.2; g.globalAlpha = GA * thin * hd; g.fillStyle = PANEL; g.fillRect(bx - 2, b.y - 1.4, bw + 4, b.h + 2.8); g.lineCap = 'round'; g.lineWidth = 1.5;
        for (let h = 0; h < 32; h++) {
          const hot = m.headHot && m.headHot[0] === i && m.headHot[1] === h, dead = m.headOff ? clamp(m.headOff(i, h)) : 0, l = m.headLit ? clamp(m.headLit(i, h)) : .35, x = bx + 3 + h * cwd + 1.5, w = cwd - 3;
          g.fillStyle = hot ? HOT : mix(mix('#1B2E57', '#9CCBFF', l), '#080B12', dead); g.fillRect(x, y0, w, ch); if (dead > .5) { g.lineWidth = 1; g.strokeStyle = OFFRED; g.strokeRect(x + .5, y0 + .5, w - 1, ch - 1); }
          if ((l < .12 && !hot) || dead > .3) continue; const q = i * 32 + h, x1 = x + 4 + BAR(q * 3 + 1) * (w - 8), x2 = x + 4 + BAR(q * 5 + 2) * (w - 8); g.strokeStyle = hot ? '#141821' : mix('#5F8FD8', '#10203F', l);
          g.beginPath(); g.moveTo(x1, y0 + ch - 2.5); g.quadraticCurveTo((x1 + x2) / 2, y0 - ch * .55, x2, y0 + ch - 2.5); g.stroke();
        }
        g.globalAlpha = GA * thin;
      }
      if (fr > .04) {
        g.globalAlpha = GA * thin * clamp((fr - .3) * 4); glow('#9CCBFF', 14, () => { g.fillStyle = '#F2F8FF';   // the run is light: yellow is kept for the one thing to watch
          if (aOff < .5) for (let k = 0; k < nc; k++) { g.beginPath(); g.arc(colC(k) + sa, cy, r + .6, 0, Math.PI * 2); g.fill(); }
          if (mOff < .5) for (let k = 0; k < nc; k++) { rr(colX(k) + 24 + sm, yM + 1.6, G.cw - 48, Math.max(1, hM - 3.2), 1.8); g.fill(); } });
      }
      g.restore();
    }
    if (big > .01) { g.save(); g.globalAlpha = big; openLayer(m, yA, yM, hh, hM, nc, a, al); g.restore(); }
  }
  g.setTransform(tr0); g.restore();
}
/** Where a token's list sits in an opened layer's attention band, and in its MLP band. */
export const nodeY = (yA, hh) => yA + hh - 28;
const attShare = (open, i) => open && i === open.i ? lerp(.5, open.att ?? .5, open.a) : .5;
/** The bands of layer i: { yA, hh: the attention band (below), yM, hM: the MLP band (above) }. */
export function bands(open, i) { const b = layerBoxes(open)[i], fa = attShare(open, i); return { yA: b.y + b.h * (1 - fa) + 1, yM: b.y, hh: b.h * fa - 1, hM: b.h * (1 - fa) - 1, y: b.y, h: b.h }; }
/** A layer opened up: the attention band (below) with its links between tokens, the MLP band (above) with a block per token. */
function openLayer(m, yA, yM, hh, hM, nc, a, al) {
  const bx = colX(0) - 6, bw = nc * G.pitch, t = m.t ?? 0, hiA = clamp(m.hiAtt ?? 0), hiM = clamp(m.hiMlp ?? 0), dimA = clamp(m.dimAtt ?? 0), dead = clamp(m.attDead ?? 0);
  // each token's line up through the layer
  g.strokeStyle = '#2B4170'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < nc; k++) { g.moveTo(colC(k), yA + hh); g.lineTo(colC(k), yM); } g.stroke();
  // attention (dead: switched off, a dark empty slot)
  rr(bx, yA, bw, hh, 10); g.fillStyle = mix('#121B30', '#07090E', dead); g.fill(); g.lineWidth = hiA > .5 ? 3 : 1.6 + dead; g.strokeStyle = hiA > .5 ? HOT : mix('#3D68B0', OFFRED, dead); if (hiA > .5) glow(HOT, 12, () => g.stroke()); else g.stroke();
  const ny = nodeY(yA, hh), arcs = clamp(m.arcs ?? 0), la = 1 - .6 * dimA;
  const arc = (k, j) => { const x1 = colC(j), x2 = colC(k), top = ny - Math.min(hh - 58, 34 + 15 * (k - j)); return [x1, x2, top]; };
  if (arcs > .01) {
    g.save(); g.globalAlpha *= la; g.strokeStyle = '#6FA8F5'; g.lineWidth = 2; g.lineCap = 'round';
    LINKS.filter(([k]) => k < nc).forEach(([k, j], n) => {
      const p = clamp(arcs * 1.6 - n * .035); if (p <= 0) return; const [x1, x2, top] = arc(k, j);
      g.beginPath(); for (let s = 0; s <= 24 * p; s++) { const u = s / 24, x = lerp(x1, x2, u), y = ny - 14 - (ny - 14 - top) * 4 * u * (1 - u); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      // it only ever runs from an earlier token to a later one: the head is at the later end
      if (p > .98) { g.beginPath(); g.moveTo(x2 - 9, ny - 24); g.lineTo(x2 - 1, ny - 13); g.lineTo(x2 - 13, ny - 14); g.closePath(); g.fillStyle = '#6FA8F5'; g.fill(); }
    });
    if (m.dots != null && dimA < .9) glow('#CFE8FF', 10, () => { g.fillStyle = '#EAF4FF'; LINKS.filter(([k]) => k < nc).forEach(([k, j], n) => { const [x1, x2, top] = arc(k, j), u = (m.dots * .55 + n * .171) % 1; g.beginPath(); g.arc(lerp(x1, x2, u), ny - 14 - (ny - 14 - top) * 4 * u * (1 - u), 5.5, 0, Math.PI * 2); g.fill(); }); });
    g.restore();
  }
  // MLP
  rr(bx, yM, bw, hM, 10); g.fillStyle = '#121B30'; g.fill(); g.lineWidth = hiM > .5 ? 3 : 1.6; g.strokeStyle = hiM > .5 ? HOT : '#3D68B0'; if (hiM > .5) glow(HOT, 12, () => g.stroke()); else g.stroke();
  const pad = Math.min(22, hM * .16);
  for (let k = 0; k < nc; k++) {
    const x = colX(k) + 6, w = G.cw - 12, y = yM + pad, h = hM - 2 * pad, u = m.run ? clamp(m.run(k)) : 0;
    rr(x, y, w, h, 8); g.fillStyle = '#1A2C52'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = mix('#3F66A8', '#7DB6FF', al); g.stroke();
    g.fillStyle = mix('#2F4C82', '#5F97E8', al); for (let n = 0; n < 5; n++) { const yy = y + 16 + n * (h - 32) / 4; rr(x + 10, yy - 4, w - 20, 8, 3); g.fill(); }
    if (u > .01 && u < .99) { g.save(); g.globalAlpha *= clamp(m.runA ?? 1); glow('#CFE8FF', 12, () => { rr(x + 7, y + h - 14 - u * (h - 28) - 5, w - 14, 10, 4); g.fillStyle = '#EAF4FF'; g.fill(); }); g.restore(); }
  }
}

// ── attention, close up (inside an opened layer's attention band) ──
/** The arc from token j's node into token k's, in a band at yA of height hh: [x, y] at u = 0..1. Arcs into one token land side by side on its list. */
export function arcPt(yA, hh, j, k, u, lift) {
  const ny = nodeY(yA, hh) - 16, x1 = colC(j), x2 = colC(k) + (j < k ? (j - (k - 1) / 2) * Math.min(10, 84 / Math.max(1, k)) : 0), top = lift ?? Math.min(hh - 96, 46 + 37 * Math.abs(k - j));
  return [lerp(x1, x2, u), ny - top * 4 * u * (1 - u)];
}
/**
 * The fan: lines from earlier tokens into token k. o: { yA, hh, k, from = every earlier token, p(j): 0..1 drawn, w(j): line width (2),
 *      color = blue, a = 1, dash: [on, off], head = true (an arrowhead at k: a line only ever runs from an earlier token to a later one),
 *      rev: the line grows from k back toward j (k is looking back), lift: px the line rises (default: by how far apart the tokens are) }
 */
export function fan(o) {
  const { yA, hh, k } = o, from = o.from ?? Array.from({ length: k }, (_, j) => j), a = clamp(o.a ?? 1); if (a < .01) return;
  g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.strokeStyle = g.fillStyle = o.color ?? '#6FA8F5'; if (o.dash) g.setLineDash(o.dash);
  for (const j of from) {
    const p = clamp(o.p ? o.p(j) : 1); if (p <= 0) continue; const lw = o.w ? o.w(j) : 2, n = 30;
    g.lineWidth = lw; g.beginPath(); for (let s = 0; s <= n; s++) { const u = s / n * p * .985, [x, y] = arcPt(yA, hh, j, k, o.rev ? .985 - u : u, o.lift); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    if (o.head !== false && (o.rev ? p > .05 : p > .97)) { const [x, y] = arcPt(yA, hh, j, k, 1, o.lift), [xb, yb] = arcPt(yA, hh, j, k, .93, o.lift), an = Math.atan2(y - yb, x - xb), r = 7 + lw * 1.1;
      g.save(); g.setLineDash([]); g.beginPath(); g.moveTo(x, y); g.lineTo(x - r * Math.cos(an - .45), y - r * Math.sin(an - .45)); g.lineTo(x - r * Math.cos(an + .45), y - r * Math.sin(an + .45)); g.closePath(); g.fill(); g.restore(); }
  }
  g.restore();
}
const HPAT = n => {   // a head's pattern of lines: [later token, earlier token]…; invented kinds (neighbour, first token, two back, scattered). Head 2 = each token's neighbour (measured for el ← iff)
  const kind = n === 1 ? 0 : Math.floor(BAR(n * 7 + 3) * 5), o = [];
  for (let k = 1; k < 10; k++) {
    if (kind === 0) { if (n === 1 || k % 2) o.push([k, k - 1]); } else if (kind === 1) { if (k % 2 === n % 2) o.push([k, 0]); } else if (kind === 2) { if (k > 1 && k % 2 === n % 2) o.push([k, k - 2]); }
    else if (kind === 3) { if (BAR(n * 31 + k) < .4) o.push([k, Math.floor(BAR(n * 17 + k * 5) * k)]); } else if (k % 3 === n % 3) { o.push([k, Math.floor(BAR(n * 13 + k) * k)]); }
  }
  return o;
};
/** Where head n's panel stands in a band (8 across, 4 down): { x, y, w, h }. */
export function headBox(yA, hh, n) { const bx = colX(0) - 6 + 16, w = (10 * G.pitch - 32 - 7 * 12) / 8, top = yA + 84, h = (hh - 100 - 3 * 12) / 4; return { x: bx + (n % 8) * (w + 12), y: top + Math.floor(n / 8) * (h + 12), w, h }; }
/** One head as a panel: ten dots and its own pattern of lines. b: { x, y, w, h }; o: { lit: 0..1 brighter, hot: ringed yellow } */
export function headPanel(b, n, o = {}) {
  const l = clamp(o.lit ?? 0), hot = !!o.hot;
  rr(b.x, b.y, b.w, b.h, Math.min(14, 8 * b.h / 82)); g.fillStyle = mix('#0E1629', '#16264A', l); g.fill(); g.lineWidth = hot ? 3 : 1.5; g.strokeStyle = hot ? HOT : mix('#2E4470', '#6FA2F0', l); if (hot) glow(HOT, 10, () => g.stroke()); else g.stroke();
  const sc = b.h / 82, px = k => b.x + 13 * sc + k * (b.w - 26 * sc) / 9, py = b.y + b.h - 13 * sc; g.strokeStyle = mix('#5B8FDC', '#CFE8FF', l); g.lineWidth = Math.min(4, 2.6 * Math.sqrt(sc)); g.lineCap = 'round';
  for (const [k, j] of HPAT(n)) { const top = (b.h - 30 * sc) * Math.min(1, .2 + .1 * (k - j)); g.beginPath(); g.moveTo(px(j), py - 3); g.quadraticCurveTo((px(j) + px(k)) / 2, py - 3 - top * 2, px(k), py - 3); g.stroke(); }
  g.fillStyle = mix('#7FA8E6', '#EAF4FF', l); for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(px(k), py, Math.min(6, 2.8 * Math.sqrt(sc)), 0, Math.PI * 2); g.fill(); }
}
/** The 32 heads of one layer, a panel each. o: { yA, hh, a(n): 0..1, lit(n): 0..1 brighter, hot: n ringed yellow } */
export function headGrid(o) {
  if (o.hh < 150) return;   // the layer is closing: no room for panels
  for (let n = 0; n < 32; n++) { const a = clamp(o.a ? o.a(n) : 1); if (a < .01) continue; g.save(); g.globalAlpha *= a; headPanel(headBox(o.yA, o.hh, n), n, { lit: o.lit ? o.lit(n) : 0, hot: o.hot === n }); g.restore(); }
}
/** A lane round one column: its token, its list, its blocks, and nothing else. a(k): 0..1, hot(k): yellow. */
export function lanes(yTop, a, hot) {
  for (let k = 0; k < 10; k++) { const al = clamp(a(k)); if (al < .01) continue; const h = hot && hot(k) > .5;
    g.save(); g.globalAlpha *= al; rr(colX(k) - 5, yTop, G.cw + 10, G.chipY + G.chipH + 8 - yTop, 12); g.lineWidth = h ? 3 : 2.2; g.strokeStyle = h ? HOT : '#8FC0FF'; if (h) glow(HOT, 12, () => g.stroke()); else g.stroke(); g.restore(); }
}
/** Columns k0..k1 of the machine gone dark (a: 0..1): nothing is running in them. */
export function dimCols(k0, k1, a) { if (a < .01) return; g.save(); g.globalAlpha *= clamp(a) * .78; g.fillStyle = '#080B12'; g.fillRect(colX(k0) - 6, G.top - 2, (k1 - k0 + 1) * G.pitch, G.bot - G.top + 4); g.restore(); }

// ── the sentence under the machine ──
/** chips: [{ k, span = 1, text, a = 1, hot = 0, list = 0 (it has become a list: ticks, dimmer word), flash = 0, dy = 0, grow = 0 (px wider: 12 closes the gap to the next chip) }] */
export function chips(list) {
  for (const c of list) {
    const a = clamp(c.a ?? 1); if (a < .01) continue;
    const gr = c.grow ?? 0, x = colX(c.k) - gr / 2, w = (c.span ?? 1) * G.pitch - 12 + gr, y = G.chipY + (c.dy ?? 0), hot = (c.hot ?? 0) > .5, li = clamp(c.list ?? 0), fl = clamp(c.flash ?? 0);
    g.save(); g.globalAlpha *= a;
    rr(x, y, w, G.chipH, 9); g.fillStyle = hot ? HOT : mix(mix('#1F3B72', '#16284C', li), '#6FA2F0', fl * .8); if (hot) glow(HOT, 14, () => g.fill()); else g.fill();
    g.lineWidth = 1.6; g.strokeStyle = hot ? HOT : mix('#6F93D2', '#8FC0FF', li); g.stroke();
    text(c.text, x + w / 2, y + 38, { size: 34, weight: 700, fam: 'mono', color: hot ? '#141821' : INKD, align: 'center', maxW: w - 8 });
    g.restore();
  }
}
/** Each token's place, a numbered badge over it, on one rail (the rail leads to the position switch). o: { cols, a, off = 0 (switched off: every badge blank and grey), hot } */
export function dials(o = {}) {
  const cols = o.cols ?? 10, nc = Math.ceil(cols - 1e-6), off = clamp(o.off ?? 0), a = clamp(o.a ?? 1), hot = (o.hot ?? 0) > .5; if (a < .01) return;
  g.save(); g.globalAlpha *= a;
  g.strokeStyle = mix(mix(DIM, LINE, .45), OFFRED, off); g.lineWidth = 2; g.beginPath(); g.moveTo(colC(0), G.rowY); g.lineTo(G.caseX + caseW(cols) + 54, G.rowY); g.stroke();
  for (let k = 0; k < nc; k++) {
    const cx = colC(k), cy = G.rowY;
    g.beginPath(); g.arc(cx, cy, 24, 0, Math.PI * 2); g.fillStyle = hot ? HOT : mix('#1B315E', '#0B0E15', off); g.fill(); g.lineWidth = 2.4; g.strokeStyle = hot ? HOT : mix('#6FA2F0', OFFRED, off); g.stroke();
    if (off < .5) text(String(k + 1), cx, cy + 10, { size: 28, weight: 700, fam: 'mono', color: hot ? '#141821' : INKD, align: 'center' });
  }
  g.restore();
}
/** A switch's lead into the machine: from the casing's right edge at height y to x1. on: 1 live … 0 dead. */
export function lead(y, x1, on = 1, a = 1, cols = 10) {
  if (a < .01) return; g.save(); g.globalAlpha *= clamp(a); g.strokeStyle = mix(OFFRED, mix(DIM, LINE, .55), clamp(on)); g.lineWidth = 2.4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(G.caseX + caseW(cols), y); g.lineTo(x1, y); g.stroke(); g.beginPath(); g.arc(G.caseX + caseW(cols), y, 5, 0, Math.PI * 2); g.fillStyle = g.strokeStyle; g.fill(); g.restore();
}
// ── a list: what a token is to the machine ──
const SH = (k, n, v) => { let s = ((k + 1) * 73856093 ^ (n + 1) * 19349663 ^ (v + 1) * 83492791) >>> 0; s = (s ^ (s >>> 13)) * 1274126177 >>> 0; return ((s >>> 9) % 1000) / 1000; };
/**
 * One token's list of numbers as a strip of ten shaded cells, the same object wherever a list is shown. (cx, cy) its
 * centre; k = the token; ver = how many layers have rewritten it (a fraction blends two versions, so cells change as it
 * climbs). o: { a, w = 96, h = 18, tone: 'hot' (ringed yellow) | 'dim' (grey: a copy kept for comparison) }
 */
export function strip(cx, cy, k, ver = 0, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const w = o.w ?? 96, h = o.h ?? 18, n = 10, cwd = (w - 8) / n, v0 = Math.floor(ver), fr = ver - v0;
  g.save(); g.globalAlpha *= a;
  rr(cx - w / 2, cy - h / 2, w, h, Math.min(5, h / 3)); g.fillStyle = '#0B1222'; g.fill();
  for (let i = 0; i < n; i++) {
    // a layer changes only a few cells: cell i takes a new shade every third or fourth layer
    const step = v => Math.floor((v + i * 1.7) / 3.3), s0 = SH(k, i, step(v0)), s1 = SH(k, i, step(v0 + 1)), s = lerp(s0, s1, fr);
    g.fillStyle = o.tone === 'dim' ? mix('#2B3344', '#6B7690', s) : mix('#24498F', '#CFE8FF', s);
    g.fillRect(cx - w / 2 + 4 + i * cwd + .6, cy - h / 2 + 3, cwd - 1.2, h - 6);
  }
  if (o.tone === 'hot') { rr(cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, 7); g.lineWidth = 3; g.strokeStyle = HOT; glow(HOT, 12, () => g.stroke()); }
  g.restore();
}
// ── the scoreboard ──
const WIRE_Y = 62;
export const OUT_Y = 128;   // where the ten lists stand when they come out of the top
/** A point on the wire from the list above column `col` to the scoreboard, u = 0..1. dx: the scoreboard pushed right (the casing an extra column wide). */
export function wirePoint(u, col = 9, dx = 0) {
  const x0 = colC(col), x1 = G.sbX + dx + 90, a = OUT_Y - WIRE_Y, b = x1 - x0, c = G.sbY - WIRE_Y + 40, d = clamp(u) * (a + b + c);
  return d < a ? [x0, OUT_Y - d] : d < a + b ? [x0 + (d - a), WIRE_Y] : [x1, WIRE_Y + (d - a - b)];
}
const BAR = n => { let s = (n * 2654435761) >>> 0; s = (s ^ (s >>> 13)) * 1274126177 >>> 0; return ((s >>> 8) % 1000) / 1000; };
/**
 * s: { a = 1, dx = 0, col = 9 (the column its wire comes from), field: 0..1 filled, scored: 0..1 (the bars take their own heights,
 *      left to right; before that they are flat), seed, win: 0..1 the winner's bar, name + pct: beside it (name yellow),
 *      rows: [{ text, a }] small runners-up, lines: [{ text, color, a, y, size }] large, under the chart (y: px from the panel's top), chart: 0..1 (0 = the chart steps aside for the lines), counter: text, hot: 0..1 }
 */
/** A token as the one thing to watch: a yellow box with its text. The scoreboard's winner, and the same box on its way to the sentence. */
export function tokenBox(x, y, w, h, str, size, o = {}) {
  rr(x, y, w, h, h * .17); g.fillStyle = o.fill ?? HOT; if (o.fill) g.fill(); else glow(HOT, 14, () => g.fill());
  text(str, x + w / 2, y + h / 2 + size * .36 + (o.dy ?? 0), { size, weight: 700, fam: 'mono', color: '#141821', align: 'center' });
}
/** Where the scoreboard writes its winner. A comma alone is drawn big and lifted, or it reads as a speck in an empty box. */
export function winnerBox(dx, name) { const mark = name.trim().length === 1 && !/\w/.test(name), size = mark ? 104 : 50, w = Math.max(96, name.length * size * .6 + 44); return { x: G.sbX + dx + 184, y: G.sbY + 82, w, h: 72, size, dy: mark ? -30 : 0 }; }
export function scoreboard(s = {}) {
  const x = G.sbX + (s.dx ?? 0), { sbY: y, sbW: w, sbH: h } = G, a = clamp(s.a ?? 1); if (a < .01) return;
  g.save(); g.globalAlpha *= a;
  g.strokeStyle = mix(DIM, LINE, .35); g.lineWidth = 1.8; g.beginPath(); g.moveTo(colC(s.col ?? 9), OUT_Y - 20); g.lineTo(colC(s.col ?? 9), WIRE_Y); g.lineTo(x + 90, WIRE_Y); g.lineTo(x + 90, y); g.stroke();
  rr(x, y, w, h, 18); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = (s.hot ?? 0) > .5 ? HOT : EDGE; if ((s.hot ?? 0) > .5) glow(HOT, 14, () => g.stroke()); else g.stroke();
  const base = y + 290, x0 = x + 34, x1 = x + w - 34, n = 164, step = (x1 - x0) / n, fill = clamp(s.field ?? 0), sc = clamp(s.scored ?? 1), wi = 18, ww = 22, wn = s.win ?? 0, ch = clamp(s.chart ?? 1);
  g.save(); g.globalAlpha *= ch; g.strokeStyle = INKD2; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, base); g.lineTo(x1, base); g.stroke();
  for (let i = 0; i < n * fill; i++) {
    if (i >= wi && i < wi + ww && wn > .01) continue;
    const own = clamp(sc * n * 1.15 - i), bh = lerp(26, 2 + 11 * BAR(i + 31 * (s.seed ?? 1)) ** 3, own);
    g.fillStyle = mix('#3E5683', '#5B8FE0', own); g.fillRect(x0 + i * step, base - bh, step - 1.2, bh);
  }
  if (wn > .005) {
    // ghost: the answer kept, greyed, while another one is being compared with it
    const gh = clamp(s.ghost ?? 0), bh = 214 * wn, bx = x0 + wi * step, bw = ww * step - 1.2, gr = g.createLinearGradient(0, base - bh, 0, base); gr.addColorStop(0, mix('#8CC8FF', '#59627A', gh)); gr.addColorStop(1, mix('#2F66C4', '#343B4C', gh));
    glow(gh > .5 ? 'rgba(0,0,0,0)' : LINE, 20, () => { rr(bx, base - bh, bw, bh, 6); g.fillStyle = gr; g.fill(); });
    const tx = bx + bw + 30, na = clamp(s.nameA ?? 1);
    if (s.name && na > .01) { const b = winnerBox(s.dx ?? 0, s.name); g.save(); g.globalAlpha *= na; tokenBox(b.x, b.y, b.w, b.h, s.name, b.size, { fill: (s.bad ?? 0) > .5 ? '#6C7488' : mix(HOT, '#6C7488', gh), dy: b.dy }); g.restore(); }
    if (s.pct) text(s.pct, tx - 4, base - 30, { size: 112, weight: 800, color: (s.bad ?? 0) > .5 ? RED : mix(INKD, '#737C92', gh), track: -3 });
  }
  g.restore();
  // the runners-up, in a row under the chart
  { let rx = x0; (s.rows ?? []).forEach(r => { const ra = clamp(r.a ?? 1), wd = r.text.length * 16.2; if (ra > .01) { g.save(); g.globalAlpha *= ra; text(r.text, rx, base + 46, { size: 27, weight: 500, fam: 'mono', color: INKD }); g.restore(); } rx += wd + 19; }); }
  if (s.counter && (s.counterA ?? 1) > .01) { g.save(); g.globalAlpha *= clamp(s.counterA ?? 1); tag(s.counter, x + w / 2, y + h - 52, { size: 30 }); g.restore(); }
  (s.lines ?? []).forEach((l, i) => { if (!l.text) return; g.save(); g.globalAlpha *= clamp(l.a ?? 1); text(l.text, x + w / 2, y + (l.y ?? 360 + i * 56), { size: l.size ?? 50, weight: 700, fam: 'mono', color: l.color ?? INKD, align: 'center' }); g.restore(); });
  g.restore();
}

// ── switches ──
/** A switch, centred on (x, y). on: 1 on … 0 off. o: { name: a tag left of it (hot: the name in yellow), state: false hides ON / OFF right of it, a } */
export function toggle(x, y, on, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const k = clamp(on);
  g.save(); g.globalAlpha *= a;
  rr(x - 72, y - 32, 144, 64, 32); g.fillStyle = mix('#232936', '#1F4C93', k); g.fill(); g.lineWidth = 3; g.strokeStyle = mix(RED, LINE, k); g.stroke();
  g.beginPath(); g.arc(x - 40 + 80 * on, y, 24, 0, Math.PI * 2); g.fillStyle = mix('#8E98AD', '#EAF3FF', k); glow(k > .5 ? LINE : 'rgba(0,0,0,0)', 12, () => g.fill());
  if (o.state !== false) text(k > .5 ? 'ON' : 'OFF', x + 92, y + 13, { size: 36, weight: 700, fam: 'mono', color: k > .5 ? INKD : RED });
  if (o.name) tag(o.name, x - 92, y, { size: 34, align: 'right', ...(o.hot ? { fill: HOT, color: '#141821', weight: 700 } : {}) });
  g.restore();
}
/** Where the three switches stand, under the scoreboard: bottom to top in the machine's own order. */
export const SW = { mlp: [G.sbX + 330, 706], attention: [G.sbX + 330, 808], position: [G.sbX + 330, 910] };
/** A yellow tag naming a part (the thing being pointed at). */
export function hotTag(str, x, y, a = 1, o = {}) { if (a < .01) return; g.save(); g.globalAlpha *= clamp(a); tag(str, x, y, { size: 34, fill: HOT, color: '#141821', weight: 700, ...o }); g.restore(); }
/** A bracket (yellow unless a colour is given): a line from (x0, y0) to (x1, y1), horizontal or vertical, with a tick at each end. */
export function bracket(x0, y0, x1, y1, a = 1, color = HOT) {
  if (a < .02) return; const v = Math.abs(x1 - x0) < 1; g.save(); g.globalAlpha *= clamp(a); g.strokeStyle = color; g.lineWidth = 3;
  glow(color === HOT ? HOT : 'rgba(0,0,0,0)', 10, () => { g.beginPath(); if (v) { g.moveTo(x0 - 9, y0); g.lineTo(x0 + 9, y0); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1 - 9, y1); g.lineTo(x1 + 9, y1); } else { g.moveTo(x0, y0 - 9); g.lineTo(x0, y0 + 9); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1, y1 - 9); g.lineTo(x1, y1 + 9); } g.stroke(); });
  g.restore();
}
/** A yellow ring round a box. */
export function ring(x, y, w, h, a = 1, r = 12) { if (a < .02) return; g.save(); g.globalAlpha *= clamp(a); rr(x, y, w, h, r); g.lineWidth = 3; g.strokeStyle = HOT; glow(HOT, 14, () => g.stroke()); g.restore(); }

// ── the finish (the AI music stage's): bright lines bleed a little light, corners fall off, a fine moving grain ──
let B1 = null, B2 = null, GRAIN = null;
export function finish(ctx, t) {
  const cv = ctx.canvas, mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  B1 ??= mk(W / 4, H / 4); B2 ??= mk(W / 16, H / 16);
  const b1 = B1.getContext('2d'), b2 = B2.getContext('2d');
  b1.globalCompositeOperation = 'copy'; b1.filter = 'contrast(2.3) blur(5px)'; b1.drawImage(cv, 0, 0, W / 4, H / 4);
  b1.filter = 'none'; b1.globalCompositeOperation = 'destination-over'; b1.fillStyle = '#000'; b1.fillRect(0, 0, W / 4, H / 4);
  b2.globalCompositeOperation = 'copy'; b2.filter = 'blur(5px)'; b2.drawImage(B1, 0, 0, W / 16, H / 16);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = .3; ctx.drawImage(B1, 0, 0, W, H); ctx.globalAlpha = .16; ctx.drawImage(B2, 0, 0, W, H);
  const l = ctx.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, W * .62); l.addColorStop(0, 'rgba(70,104,176,.07)'); l.addColorStop(1, 'rgba(70,104,176,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = l; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, Math.hypot(W, H) / 2);
  v.addColorStop(0, 'rgba(3,6,14,0)'); v.addColorStop(.6, 'rgba(3,6,14,.115)'); v.addColorStop(1, 'rgba(3,6,14,.36)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (!GRAIN) {
    const n = mk(256, 256), c = n.getContext('2d'), im = c.createImageData(256, 256); let sd = 1234567;
    for (let i = 0; i < 256 * 256; i++) { sd = (sd * 1664525 + 1013904223) >>> 0; const q = 128 + ((sd >>> 16) % 97 - 48); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = q; im.data[i * 4 + 3] = 255; }
    c.putImageData(im, 0, 0); GRAIN = ctx.createPattern(n, 'repeat');
  }
  const k = Math.floor(t * 30), ox = (k * 97) % 256, oy = (k * 57) % 256;
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .055; ctx.translate(-ox, -oy); ctx.fillStyle = GRAIN; ctx.fillRect(ox, oy, W, H);
  ctx.restore();
}
