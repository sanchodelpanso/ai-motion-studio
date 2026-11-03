// The kit's components (MG-07): the ones every look has, provided by the engine. Their code draws with the look's
// palette (P), its LOOK and the motion kit's helpers (pill, arrow, pic, typeOn…), so each comes out in whatever look
// the video is drawn in. tag, flow and focus point at other nodes ("to": "chart" or "chart.top"); evaluate resolves
// where those are, in the pointing node's own px, as params _to, _from and _rect (evaluate.ts).
import type { ComponentCode, ComponentDef } from './types.ts';

const IN = { in: { kind: 'progress' as const, default: 1, about: '0: not drawn; 1: whole, drawn on the way the look brings things in' } };
const COLOR = { kind: 'choice' as const, about: 'a name of the look\'s palette (ink, accent, warn, muted…) or a colour' };
const TO = { kind: 'text' as const, about: 'the node it points at: "id", or "id.anchor" (center, top, bottom, left, right, topleft, topright, bottomleft, bottomright)' };
const PIN = { kind: 'text' as const, about: 'in a 3D world: the node it rides on ("id" or "id.anchor"), where that is in the picture; its x, y are then px from there' };

export const KIT_DEFS: Record<string, ComponentDef> = {
  group: { type: 'group', about: 'A plain container with a transform: its children move, scale and fade as one.', size: [0, 0], channels: {} },
  camera: {
    type: 'camera', about: 'The scene\'s camera: the point at the centre of the frame and the zoom, keyed on "view".', size: [1600, 900],
    params: { view: { kind: 'list', default: [800, 450, 1], about: '[x, y, zoom] when the scene starts' }, view3d: { kind: 'list', about: 'in a 3D sequence: [eye x, y, z, target x, y, z, lens°, ortho?] when the scene starts' }, orbit: { kind: 'list', about: 'in a 3D sequence, instead of view3d: [target x, y, z, yaw°, pitch°, distance, lens°, ortho?] when the scene starts, keyed on "orbit"' } }, channels: {},
  },
  text: {
    type: 'text', about: 'Words on screen in the look\'s type: a title rising in, a label on a pill, or a line typed on.', size: [640, 90],
    params: {
      text: { kind: 'text', default: '' }, size: { kind: 'number', default: 56, about: 'type size in px' },
      role: { kind: 'choice', default: 'title', about: 'title, label or typed' }, align: { kind: 'choice', default: 'center', about: 'left, center or right, in its box' },
      color: { ...COLOR, default: 'ink' }, pin: PIN,
    },
    channels: IN,
  },
  media: {
    type: 'media', about: 'One of the video\'s pictures or clips (its assets): a real logo, a photo, footage, fitted in its box.', size: [480, 270],
    params: { asset: { kind: 'asset', about: 'the asset\'s id' }, fit: { kind: 'choice', default: 'contain', about: 'contain or cover' }, pin: PIN },
    channels: { ...IN, play: { kind: 'seconds', default: 0, about: 'seconds into a clip: drive it to play the clip' } },
  },
  tag: {
    type: 'tag', about: 'A label on a pill where it is placed, with a leader line to the node it names.', size: [240, 56],
    params: { text: { kind: 'text', default: '' }, to: TO, size: { kind: 'number', default: 26 }, color: { ...COLOR, default: 'ink' }, pin: PIN },
    channels: IN,
  },
  flow: {
    type: 'flow', about: 'A line or arrow from one node to another, drawn on along its length, with a packet running along it.', size: [0, 0],
    params: {
      from: TO, to: TO, head: { kind: 'choice', default: 'yes', about: 'yes: an arrowhead at its end; no: a plain line' },
      bend: { kind: 'number', default: 0, about: 'how far it curves, a fraction of its length (+ to the left)' }, width: { kind: 'number', default: 5 }, color: { ...COLOR, default: 'accent' },
    },
    channels: { ...IN, run: { kind: 'progress', default: 0, about: 'a packet travelling it: 0 at its start, 1 at its end (drawn only between)' } },
  },
  focus: {
    type: 'focus', about: 'The look\'s focus on another node: corner brackets, a ring or a traced box round its bounds.', size: [0, 0],
    params: { to: TO, style: { kind: 'choice', default: 'brackets', about: 'brackets, ring or box' }, pad: { kind: 'number', default: 18 }, color: { ...COLOR, default: 'accent' } },
    channels: IN,
  },
  placeholder: {
    type: 'placeholder', about: 'A labelled box standing in for something not drawn yet, its channels shown as bars.', size: [320, 180],
    params: { label: { kind: 'text', default: '' }, pin: PIN }, channels: IN,
  },
};
/** The kit's types that point at other nodes, whose targets evaluate resolves first. */
export const POINTING = new Set(['tag', 'flow', 'focus']);
/**
 * The kit's 2D types. In a 3D world (MG-19) they are drawn over the picture in frame px, in the 3D look's labels style:
 * what they point at, and what they are pinned to, is found where the camera sees it (render3d.ts).
 */
export const SCREEN_KIT = new Set(['text', 'media', 'tag', 'flow', 'focus', 'placeholder']);
/** The kit's 2D types that can be pinned to a node (pin). */
export const PINNED = new Set(['text', 'media', 'tag', 'placeholder']);

const colour = 'function __col(v, d) { return (typeof P !== \'undefined\' && P && P[v]) || (typeof v === \'string\' && /^(#|rgb|hsl)/.test(v) ? v : (P && P[d]) || \'#fff\'); }';
const eased = 'function __e(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }';

export const KIT_CODE: ComponentCode[] = [
  { type: 'group', code: 'function draw(c, p, ch, x) {}' },
  { type: 'text', code: `${colour}\n${eased}
function draw(c, p, ch, x) {
  if (!(ch.in > 0) || !p.text) return;
  const [bx, , bw] = x.box || [-320, -45, 640, 90], col = __col(p.color, 'ink'), size = p.size || 56;
  const ax = p.align === 'left' ? bx : p.align === 'right' ? bx + bw : 0;
  if (p.role === 'label') { pill(c, p.text, ax, 0, __e(ch.in), { size: size * .55, align: p.align || 'center', fill: col }); return; }
  if (p.role === 'typed') { const cps = 28; typeOn(c, p.text, ax, 0, ch.in * String(p.text).length / cps, 0, { size, col, align: p.align || 'left', caret: ch.in < 1 }); return; }
  c.save(); c.globalAlpha *= __e(ch.in); c.translate(0, (1 - __e(ch.in)) * size * .3);
  c.font = FD(size); c.fillStyle = col; c.textAlign = p.align || 'center'; c.textBaseline = 'middle'; c.fillText(String(p.text), ax, 0);
  c.restore();
}` },
  { type: 'media', code: `${eased}
function draw(c, p, ch, x) {
  if (!(ch.in > 0) || !p.asset) return;
  const [bx, by, bw, bh] = x.box || [-240, -135, 480, 270];
  pic(c, p.asset, bx + bw / 2, by + bh / 2, bw, bh, { a: __e(ch.in), sc: .96 + .04 * __e(ch.in), fit: p.fit || 'contain', at: ch.play || 0 });
}` },
  { type: 'tag', code: `${colour}\n${eased}
function draw(c, p, ch, x) {
  if (!(ch.in > 0)) return;
  const col = __col(p.color, 'ink'), to = p._to;
  if (to) { c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(0, 0); c.lineTo(to[0] * __e(ch.in), to[1] * __e(ch.in)); c.stroke(); c.restore(); dot(c, to[0], to[1], 6 * __e(ch.in), { fill: col }); }
  if (p.text) pill(c, p.text, 0, 0, __e(ch.in), { size: p.size || 26, fill: col });
}` },
  { type: 'flow', code: `${colour}
function draw(c, p, ch, x) {
  const a = p._from, b = p._to;
  if (!a || !b || !(ch.in > 0)) return;
  const col = __col(p.color, 'accent'), bend = p.bend || 0;
  arrow(c, a[0], a[1], b[0], b[1], ch.in, { col, lw: p.width || 5, head: p.head !== 'no', bend });
  if (ch.run > 0 && ch.run < 1) {
    const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend, t = ch.run;
    dot(c, (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1], (p.width || 5) * 1.8, { fill: col });
  }
}` },
  { type: 'focus', code: `${colour}\n${eased}
function draw(c, p, ch, x) {
  const r = p._rect;
  if (!r || !(ch.in > 0)) return;
  const pad = p.pad == null ? 18 : p.pad, col = __col(p.color, 'accent'), k = __e(ch.in);
  const x0 = r[0] - pad, y0 = r[1] - pad, w = r[2] + pad * 2, h = r[3] + pad * 2;
  if (p.style === 'ring') { ring(c, x0 + w / 2, y0 + h / 2, Math.hypot(w, h) / 2, k, { col, lw: 4 }); return; }
  if (p.style === 'box') { trace(c, x0, y0, w, h, (typeof LOOK !== 'undefined' && LOOK && LOOK.r) || 8, k, col, 4); return; }
  const L = Math.min(w, h) * .22 * k;
  c.save(); c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'square'; c.globalAlpha *= Math.min(1, ch.in * 2);
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) {
    c.beginPath(); c.moveTo(cx, cy + sy * L); c.lineTo(cx, cy); c.lineTo(cx + sx * L, cy); c.stroke();
  }
  c.restore();
}` },
  { type: 'placeholder', code: `
function draw(c, p, ch, x) {
  if (!(ch.in > 0)) return;
  const [bx, by, bw, bh] = x.box || [-160, -90, 320, 180];
  c.save(); c.globalAlpha *= Math.min(1, ch.in); c.strokeStyle = (typeof P !== 'undefined' && P.ink) || '#fff'; c.lineWidth = 2; c.setLineDash([10, 7]);
  c.strokeRect(bx, by, bw, bh); c.setLineDash([]);
  c.fillStyle = c.strokeStyle; c.font = FM(Math.max(12, Math.min(28, bh / 6))); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(p.label || 'placeholder'), bx + bw / 2, by + bh / 2);
  c.restore();
}` },
];
