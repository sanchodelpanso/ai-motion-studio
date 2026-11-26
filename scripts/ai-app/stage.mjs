// What every chapter take from pirates@desk on shares (2026-11-26, the scheduled run that builds scenes 9–47).
//  · carryFrom: a take starts on the frame the take before it ended on, read from that take AS IT IS ON DISK (open@desk
//    and launch@desk were edited in the app after their scripts ran: never rewrite them, never trust their scripts for
//    the end state). Every node still showing at the end is rebuilt with its last values, keyed at 0.
//  · holdNote: the status note in its slot at the frame's top right, as launch@desk holds it on disk (measured there:
//    its middle at 0.656, 0.838 of the half-frame, its size 0.3991 mm a metre of depth, tipped 56° − pitch toward the
//    camera, its lower edge on the paper).
//  · kit2: the row kit plus the moves every chapter repeats (a piece dropping in, a card landing, a bead sent along a
//    path, a thing leaving), so a beat is a few lines.
import path from 'node:path';
import { readGraph } from '../../tools/motion/project-files.ts';
import { BOARD } from './kit.mjs';
import { kit, C, LZ } from './row.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
/** channels whose 0 means "not on the desk any more" */
const GONE0 = ['draw', 'typed', 'stick', 'k', 'n', 'rise'];

export function carryFrom(X, prevKey, o = {}) {
  const g = readGraph(path.join(ROOT, 'storyboards/motion'), BOARD), s = g?.sequences?.[prevKey];
  if (!s) throw new Error(`no take ${prevKey} to carry from`);
  const end = {}; for (const c of s.clips) (end[c.target] ??= {})[c.channel] = c.keys.at(-1)[1];
  const kept = [];
  for (const i of s.instances) {
    const e = end[i.id] ?? {}, a = e['at.a'] ?? i.at?.a ?? 1;
    const gone = a === 0 || (e['at.sc'] ?? i.at?.sc ?? 1) < .01 || GONE0.some(ch => e[ch] === 0 && !(o.keepZero ?? []).includes(`${i.id}|${ch}`));
    if (gone || (o.drop ?? []).includes(i.id)) continue;
    const at = { ...i.at }; for (const [ch, v] of Object.entries(e)) if (ch.startsWith('at.')) at[ch.slice(3)] = v;
    X.node({ id: i.id, type: i.type, about: i.about, at, params: i.params });
    for (const [ch, v] of Object.entries(e)) X.key(i.id, ch, 0, v);
    kept.push(i.id);
  }
  X.carried = new Set(kept); X.end0 = end;
  return kept;
}

/** the status note held in its slot (see the head of this file); o.d: the note's depth in mm (its params.d) */
export function holdNote(X, id, t0, t1, o = {}) {
  const { key, valueAt } = X, SX = .656, SY = .838, K = .0003991, D = o.d ?? 134;
  for (let t = t0; t <= t1 + 1e-6; t = +(t + .04).toFixed(2)) {
    const [tx, ty, tz, yawD, pitchD, dist, lens] = valueAt('camera', 'orbit', t), y = yawD * Math.PI / 180, p = pitchD * Math.PI / 180;
    const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist];
    const f = d.map(v => -v), up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
    const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const tv = Math.tan(lens / 2 * Math.PI / 180), th = tv * 16 / 9, ray = [0, 1, 2].map(k => f[k] + SX * th * r[k] + SY * tv * up[k]);
    const rx = Math.max(0, (56 - pitchD) * Math.PI / 180), k = Math.sin(rx) * D / 2 * K;
    if (ray[1] - k >= -1e-5) continue;
    const s = E[1] / (k - ray[1]);
    key(id, 'at.x', t, +(E[0] + ray[0] * s).toFixed(1)); key(id, 'at.y', t, +(E[1] + ray[1] * s).toFixed(2)); key(id, 'at.z', t, +(E[2] + ray[2] * s).toFixed(1));
    key(id, 'at.rot', t, +y.toFixed(4)); key(id, 'at.rx', t, +rx.toFixed(4)); key(id, 'at.sc', t, +(K * s).toFixed(4));
  }
}

/** the status note every chapter from pirates on uses: USERS, one metric row whose name can change (m1 by m1k), STATUS */
export const NOTE = (metrics, states) => ({ desk: 1, lines: ['users', 'm1', 'state'], metrics: { m1: metrics }, states, w: 440, d: 134, px: 16, lab: .88, fit: 1 });

export function kit2(X) {
  const { node, key, valueAt } = X, K0 = kit(X), { ink, note, out, cam } = K0;
  const has = (id) => X.I.some(n => n.id === id);
  /** show from t (hidden before) */
  const show = (id, t) => { key(id, 'at.a', 0, 0); if (t > .011) key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); };
  const hide = (id, t) => { key(id, 'at.a', t, 1); key(id, 'at.a', t + .01, 0); };
  /** a thing falls onto the desk at t: accelerating, a small rebound, turning to rest (cards, strips, tags) */
  const land = (id, t, o = {}) => {
    const h = o.h ?? 90, y = o.y ?? 0, r = o.rot ?? 0, d = o.dur ?? .26;
    show(id, t);
    key(id, 'at.y', 0, y + h); key(id, 'at.y', t, y + h); key(id, 'at.y', t + d, y, 'ein'); key(id, 'at.y', t + d + .06, y + (o.hop ?? 1.3), 'eout'); key(id, 'at.y', t + d + .12, y, 'ein');
    key(id, 'at.rot', 0, r + (o.spin ?? .13)); key(id, 'at.rot', t, r + (o.spin ?? .13)); key(id, 'at.rot', t + d + .04, r, 'eout');
  };
  /** it leaves: slides off along (dx, dz) accelerating, then is gone */
  const leave = (id, t, o = {}) => {
    const dx = o.dx ?? 0, dz = o.dz ?? -900, d = o.dur ?? .42, x = valueAt(id, 'at.x', t) ?? X.I.find(n => n.id === id).at.x, z = valueAt(id, 'at.z', t) ?? X.I.find(n => n.id === id).at.z;
    if (dx) { key(id, 'at.x', t, x); key(id, 'at.x', t + d, x + dx, 'ein'); }
    if (dz) { key(id, 'at.z', t, z); key(id, 'at.z', t + d, z + dz, 'ein'); }
    hide(id, t + d);
  };
  /** a paper card (parts/card) that lands at t */
  const card = (id, about, params, x, z, t, o = {}) => { node({ id, type: 'card', about, at: { x, y: 90, z, rot: (o.rot ?? 0) + .13, a: 0 }, params }); land(id, t, o); if (o.typed) { key(id, 'typed', 0, 0); key(id, 'typed', t + .3, 0); key(id, 'typed', t + .3 + o.typed, 1); } return id; };
  /** a line of text for a card */
  const L = (text, px, y = .5, o = {}) => ({ text, px, x: o.x ?? .5, y, ...(o.font && { font: o.font }), ...(o.face && { face: o.face }), ...(o.col && { col: o.col }), ...(o.align && { align: o.align }) });
  /** a clay piece (a Blender model through parts/clay) */
  const clay = (id, about, params, x, z, o = {}) => node({ id, type: 'clay', about, at: { x, y: o.y ?? 0, z, rot: o.rot ?? 0, ...(o.a != null && { a: o.a }) }, params });
  /** a clay piece drops in at t from above: falls accelerating, presses, hops, settles */
  const thud = (id, t, o = {}) => {
    const h = o.h ?? 260, d = o.dur ?? .3;
    show(id, t);
    key(id, 'at.y', 0, h); key(id, 'at.y', t, h); key(id, 'at.y', t + d, 0, 'ein'); key(id, 'at.y', t + d + .1, o.hop ?? 9, 'eout'); key(id, 'at.y', t + d + .2, 0, 'ein'); key(id, 'at.y', t + d + .26, (o.hop ?? 9) * .2, 'eout'); key(id, 'at.y', t + d + .32, 0, 'ein');
    return t + d;
  };
  /** a bead sent along points [[x, z], …] from t over dur; o.keep: it stays at the end; o.from: starts hidden and pops */
  const send = (id, about, pts, t, dur, o = {}) => {
    if (!has(id)) node({ id, type: 'bead', about, at: { x: pts[0][0], y: 0, z: pts[0][1], a: 0, sc: .001 }, params: { r: o.r ?? 10, ...(o.col && { color: o.col }), ...(o.band && { band: o.band }) } });
    if (o.pop !== 0) { show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .12, 1, 'eout'); }
    const n = pts.length - 1, len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0) || 1; let acc = 0;
    key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]);
    for (let i = 1; i <= n; i++) { acc += len[i - 1]; const tt = t + dur * acc / tot, e = i === n ? (o.ease ?? 'eout') : undefined; key(id, 'at.x', tt, pts[i][0], e); key(id, 'at.z', tt, pts[i][1], e); }
    if (!o.keep) { key(id, 'at.sc', t + dur, 1); key(id, 'at.sc', t + dur + .12, .001, 'ein'); hide(id, t + dur + .12); }
    return t + dur;
  };
  /** a pen note with its arrow: the words at (x, z), the arrow from a to b drawn as the words end */
  const say = (id, text, x, z, t, a, b, o = {}) => { note(`n-${id}`, o.about ?? `${text.replace(/\n/g, ' ')}, by hand.`, text, x, z, t, { px: o.px ?? 36, w: o.w ?? 420, dur: o.dur, ...(o.col && { col: o.col }), ...(o.under && { under: o.under }) }); if (a) ink(`a-${id}`, `A curved arrow from "${text.replace(/\n/g, ' ')}" to what it means.`, K0.bow(a, b, o.bow ?? .22), t + (o.lag ?? .45), .35, { w: 2.6, ...(o.col && { col: o.col }) }); return id; };
  /** rub the note and its arrow out */
  const unsay = (id, t) => { out(`n-${id}`, 'typed', t, t + .3); if (has(`a-${id}`)) out(`a-${id}`, 'draw', t, t + .25); };
  /** a ring drawn round a place (a marker circle) */
  const ring = (id, about, cx, cz, rx, rz, t, o = {}) => ink(id, about, Array.from({ length: 21 }, (_, i) => { const a = -2.2 + i / 20 * (Math.PI * 2 + .5), w = 1 + .05 * Math.sin(i * 1.7); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; }), t, o.dur ?? .35, { col: o.col ?? '#c7432e', w: o.w ?? 3, head: 0, ...(o.y && { y: o.y }) });
  /** the status note's values stepped */
  const hud = (ch, list, dur = .4) => { for (const [t, v, d] of list) { const was = valueAt('hud', ch, t); key('hud', ch, t, was); key('hud', ch, t + (d ?? dur), v, 'eio'); } };
  /** the status word changes at t (a step, with the drop pressed and let go) */
  const status = (t, v) => { const was = valueAt('hud', 'state', t); key('hud', 'state', t - .01, was); key('hud', 'state', t, v); key('hud', 'flat', t - .05, 1); key('hud', 'flat', t + .05, 1.35, 'eout'); key('hud', 'flat', t + .3, 1, 'eio'); };
  /** a printed name under a piece's square */
  const named = (id, text, x, t, z = LZ) => K0.name(id, `${text}, printed under its square.`, text, x, t);
  /** the chapter's status note, starting as the take before left it: init { users, m1, m1k, state } */
  const note0 = (metrics, states, init = {}) => {
    node({ id: 'hud', type: 'hud', about: 'The status note pinned at the top right: USERS, a second row whose name changes with the story, STATUS with its clay drop.', at: { x: 0, y: 0, z: 0 }, params: NOTE(metrics, states) });
    for (const [ch, v] of [['rows', 3], ['users', init.users ?? 1], ['m1', init.m1 ?? 0], ['m1k', init.m1k ?? 0], ['state', init.state ?? 0], ['pin', 1], ['drop', 1], ['flat', 1]]) key('hud', ch, 0, v);
  };
  /** things slide together from where they are by (dx, dz) between t0 and t1: a wind-up the other way, the slide, a settle */
  const shift = (ids, t0, t1, dx, dz) => { for (const id of ids) { const n = X.I.find(q => q.id === id), x = valueAt(id, 'at.x', t0) ?? n.at.x, z = valueAt(id, 'at.z', t0) ?? n.at.z, L = Math.hypot(dx, dz) || 1, wx = -dx / L * 7, wz = -dz / L * 7;
    key(id, 'at.x', t0, x); key(id, 'at.x', t0 + .14, x + wx, 'eout'); key(id, 'at.x', t1, x + dx + dx / L * 5, 'eio'); key(id, 'at.x', t1 + .16, x + dx, 'eio');
    key(id, 'at.z', t0, z); key(id, 'at.z', t0 + .14, z + wz, 'eout'); key(id, 'at.z', t1, z + dz + dz / L * 5, 'eio'); key(id, 'at.z', t1 + .16, z + dz, 'eio'); } };
  return { ...K0, has, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, named, note0, shift, C };
}
