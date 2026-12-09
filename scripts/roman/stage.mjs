// Roman Space Telescope explainer (board roman-telescope): what every take shares. The voice's words on a take's
// clock, the node and key helpers, the camera rigs, the moves every beat repeats, and the take's HUD events (drawn by
// the look's HUD.draw in the take's overlay). A scene file (scripts/roman/sc<nn>.mjs) builds on it; scripts/roman.mjs
// write stages it. The plans: docs/roman-telescope/plans/01-05-staging.md and 06-10-staging.md.
//
// The world: a deep navy void, 1 unit = 1 mm, y up, the floor at y = 0 (shown only where hardware stands). Hardware
// stands at its real size; a mirror's face looks along +z. With yaw 0 the camera looks from +z (the front).
import { readFileSync } from 'node:fs';
import path from 'node:path';

export const BOARD = 'roman-telescope';
const rad = d => d * Math.PI / 180;

// ── the voice: every spoken word of a scene on the take's clock (the aligner leaves a time per character) ──
export function voiceWords(ROOT, scenes) {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), t0 = scenes[0].start, out = {};
  for (const s of scenes) {
    const words = out[s.id] = [];
    for (const c of man.clips.filter(c => c.id.startsWith(`${s.id}__`))) {
      const a = JSON.parse(readFileSync(path.join(dir, c.file.replace(/\.wav$/, '.align.json')), 'utf8'));
      let w = null;
      const push = () => { if (w && w.said) words.push({ said: w.said, t: +(c.start - t0 + w.t).toFixed(3), e: +(c.start - t0 + w.e).toFixed(3) }); w = null; };
      a.characters.forEach((ch, i) => { if (/\s/.test(ch)) return push(); w = w ?? { said: '', t: a.starts[i], e: a.ends[i] }; w.e = a.ends[i]; const k = ch.toLowerCase().replace(/[^a-z0-9'’-]/g, ''); w.said += k; });
      push();
    }
  }
  return out;
}

// ── the rigs: orbit = [x, y, z, yaw°, pitch°, dist mm, lens fov°, ortho] ──
export const RIG = {
  front: { yaw: 0, pitch: 0, fov: 26 },     // straight on: a picture, a screen
  two: { yaw: 0, pitch: 10, fov: 26 },      // the two mirrors side by side
  hero: { yaw: 30, pitch: 14, fov: 26 },    // a three-quarter view of hardware
  high: { yaw: 20, pitch: 40, fov: 26 },    // a high three-quarter view of what lies flat (chips, plates)
  macro: { yaw: 20, pitch: 30, fov: 18 },   // close on a chip
};
/** a rig's view of a point: span = the mm of height the frame shows at that point */
export const view = (rig, [x, y, z], span, o = {}) => { const r = { ...RIG[rig], ...o }; return [x, y, z, r.yaw, r.pitch, Math.round(span / (2 * Math.tan(rad(r.fov) / 2))), r.fov, 0]; };
/** the distance at which a lens shows `w` mm across the frame's whole width (16:9) */
export const distFor = (w, fov = 26) => Math.round(w / (2 * Math.tan(rad(fov) / 2) * 16 / 9));
/** where a world point shows in a view: [u, v] in −1…1 of the frame (u right, v down), 16:9 */
export function screen(orbit, [x, y, z]) {
  const [tx, ty, tz, yaw, pitch, dist, fov] = orbit, cy = Math.cos(rad(yaw)), sy = Math.sin(rad(yaw)), cp = Math.cos(rad(pitch)), sp = Math.sin(rad(pitch));
  const dx = x - tx, dy = y - ty, dz = z - tz, r = dx * cy - dz * sy, f = dx * sy + dz * cy, up = dy * cp - f * sp, back = f * cp + dy * sp, depth = dist - back, k = 1 / (Math.tan(rad(fov) / 2) * depth);
  return [r * k * 9 / 16, -up * k, depth];
}
/** frame px of a world point in a view */
export const px = (orbit, p) => { const [u, v] = screen(orbit, p); return [Math.round(800 + u * 800), Math.round(450 + v * 450)]; };
/**
 * The rig's view that holds every point ([x, y, z]) with pad round them (a share of the frame), their middle at
 * (du, dv) off the frame's centre (−1…1 of the half frame: du −0.05 is 40 px left). The target moves in the camera's
 * own plane, so this works straight on as well as from above.
 */
export function fit(rig, pts, o = {}) {
  const r = { ...RIG[rig], ...o }, pad = o.pad ?? .1, cy = Math.cos(rad(r.yaw)), sy = Math.sin(rad(r.yaw)), cp = Math.cos(rad(r.pitch)), sp = Math.sin(rad(r.pitch));
  let t = [0, 0, 0].map((_, k) => pts.reduce((n, p) => n + p[k], 0) / pts.length), span = o.span ?? 4000;
  // the camera's right and up in the world
  const right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
  for (let i = 0; i < 40; i++) {
    const ob = view(rig, t, span, o), s = pts.map(p => screen(ob, p)), u0 = Math.min(...s.map(q => q[0])), u1 = Math.max(...s.map(q => q[0])), v0 = Math.min(...s.map(q => q[1])), v1 = Math.max(...s.map(q => q[1]));
    const cu = (u0 + u1) / 2 - (o.du ?? 0), cv = (v0 + v1) / 2 - (o.dv ?? 0), half = span / 2;
    // move the target by the miss, in the camera's plane; then the span grows or shrinks to the larger extent
    const mu = cu * half * 16 / 9, mv = -cv * half;
    t = t.map((v, k) => v + right[k] * mu + up[k] * mv);
    if (!o.span) span *= Math.max((u1 - u0) / 2, (v1 - v0) / 2) / (1 - 2 * pad) || 1;
  }
  return view(rig, t.map(v => +v.toFixed(1)), Math.round(span), o);
}
/** points round a disc (radius r, its face along +z, turned yaw° about y, then tilted back tilt° so its face looks
 *  up: a node's rot = rad(yaw), rx = −rad(tilt), as three.js turns them) standing at c: its rim and its edge */
export const rim = (c, r, yaw = 0, th = 0, n = 16, tilt = 0) => {
  const out = [], cy = Math.cos(rad(yaw)), sy = Math.sin(rad(yaw)), ct = Math.cos(rad(-tilt)), st = Math.sin(rad(-tilt));
  for (const zz of [th / 2, -th / 2]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, X = x * cy + zz * sy, Z = -x * sy + zz * cy;
    out.push([c[0] + X, c[1] + y * ct - Z * st, c[2] + y * st + Z * ct]);
  }
  return out;
};

// ── a take: its scenes, words, nodes, keys and HUD ──
const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p), bout: p => { if (p <= 0) return 0; const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); } };
export function take({ ROOT, scenes: ids, models = {} }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = ids.map(id => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })());
  const L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voiceWords(ROOT, scenes);
  const norm = w => w.replace(/[’']/g, "'");
  const find = (scene, word, nth) => { let seen = 0; const w = V[scene].find(x => norm(x.said) === norm(word) && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return w; };
  const one = scenes.length === 1 ? scenes[0].id : null;
  /** the moment a word (its nth saying) starts on the take's clock: T('word'), T('word', 1), or T(scene, word, nth) */
  const T = (a, b, c) => (typeof b === 'string' ? find(a, b, c ?? 0).t : find(one, a, b ?? 0).t);
  const E = (a, b, c) => (typeof b === 'string' ? find(a, b, c ?? 0).e : find(one, a, b ?? 0).e);
  const I = [], K = new Map(), EV = [], X = { doc, scenes, L, V, T, E, I, K, EV, models };
  X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, about: o.id, ...o, at: { x: 0, y: 0, z: 0, a: 1, rot: 0, rx: 0, rz: 0, sc: 1, ...o.at } }); return o.id; };
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [+t.toFixed(3), v, e] : [+t.toFixed(3), v]); };
  X.valueAt = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [t0, a] = pts[i - 1], [t1, b, e] = pts[i], f = EASE[e ?? 'linear'](t1 > t0 ? (t - t0) / (t1 - t0) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  /** a HUD event (the look's HUD.draw: tag, figure, slot, dim, frame, label) */
  X.hud = (e) => { EV.push(e); return e; };
  /** the GLB of a Blender model (blender/models/roman/latest.json) */
  X.src = (name) => models[name] ?? (() => { throw new Error(`no model ${name}: python3 scripts/roman/blender.py build ${name}`); })();
  return X;
}
export function clipsOf(K, L) {
  let n = 0;
  return [...K.entries()].map(([k, pts]) => {
    const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    return { id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
  });
}
/** the camera never stands still: between two keys of the same view it creeps closer (about 0.7% a second, at most
 *  4% a stretch); a move lands on its own view */
const unfreeze = (X) => {
  const ck = X.K.get('camera|orbit'); if (!ck?.length) return; ck.sort((a, b) => a[0] - b[0]);
  if (X.L - ck.at(-1)[0] > .4) ck.push([+X.L.toFixed(3), ck.at(-1)[1]]);
  const orig = ck.map(q => q[1]), same = (i, j) => orig[i].every((v, k) => Math.abs(v - orig[j][k]) < 1e-6);
  for (let s0 = 0; s0 < ck.length;) {
    let e = s0; while (e + 1 < ck.length && same(e + 1, s0)) e++;
    let d = 1;
    for (let i = s0 + 1; i <= e; i++) { const dt = ck[i][0] - ck[i - 1][0]; d *= dt >= .3 ? 1 - Math.min(.04, .007 * dt) : 1; const v = [...orig[i]]; v[5] = Math.round(v[5] * d); ck[i] = [ck[i][0], v, 'linear']; }
    s0 = e + 1;
  }
};
/** the take, and its HUD as overlay code (HUD.draw over the take's events) */
export const finish = (X, notes, o = {}) => {
  unfreeze(X);
  const seq = { scene: X.scenes[0].id, length: X.L, dim: '3d', transition: o.transition ?? { kind: 'cut', length: 0 }, instances: X.I, clips: clipsOf(X.K, X.L), span: X.scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes } };
  const overlay = `// The HUD of this take, drawn by the look's HUD.draw (library/looks3d/deep-space-hud/look.js) on the take's clock.
// Written by scripts/roman/sc<nn>.mjs (node --import tsx scripts/roman.mjs write <nn>): edit there, not here.
const EV = ${JSON.stringify(X.EV, null, 1)};
function draw(c, s, d, x) { HUD.draw(c, s, EV); }
`;
  return { seq, overlay };
};

// ── the moves every beat repeats ──
export function kit(X) {
  const { node, key, valueAt } = X;
  /** the camera: one node, keyed views */
  const camera = (orbit, about = 'The camera.') => { node({ id: 'camera', type: 'camera', about, params: { orbit } }); key('camera', 'orbit', 0, orbit); };
  const cam = (t, orbit, e) => key('camera', 'orbit', t, orbit, e);
  /** travel from wherever the camera is at t0 to orbit by t1 */
  const go = (t0, t1, orbit, e = 'eio') => { cam(t0, valueAt('camera', 'orbit', t0)); cam(t1, orbit, e); };
  /** the studio: the floor (0 → 1), its grid's major rule (mm), the vignette */
  const studio = (o = {}) => { node({ id: 'studio', type: 'studio', about: 'The studio: the floor, its grid, the vignette.', params: {} }); key('studio', 'floor', 0, o.floor ?? 0); key('studio', 'cell', 0, o.cell ?? 1000); key('studio', 'lift', 0, o.lift ?? 1); };
  /** a thing there from the first frame, or hidden until shown */
  const put = (id, type, at, params = {}, about) => node({ id, type, params, at, ...(about && { about }) });
  const hidden = (id) => key(id, 'at.a', 0, 0);
  /** a thing appears at t: it fades up over a short while as it settles onto its place from lift mm below (o.from: a
   *  place [x, y, z] it travels from instead) */
  const land = (id, t, o = {}) => {
    const n = X.I.find(q => q.id === id), dur = o.dur ?? .4;
    key(id, 'at.a', 0, 0); key(id, 'at.a', Math.max(0, t), 0); key(id, 'at.a', t + (o.fade ?? Math.min(.16, dur * .5)), 1, 'eout');
    const from = o.from ?? [n.at.x, n.at.y - (o.lift ?? 0), n.at.z];
    ['x', 'y', 'z'].forEach((c, i) => { if (Math.abs(from[i] - n.at[c]) < 1e-6) return; key(id, `at.${c}`, 0, from[i]); key(id, `at.${c}`, Math.max(0, t), from[i]); key(id, `at.${c}`, t + dur, n.at[c], o.ease ?? 'expo'); });
  };
  /** it fades away at t over dur */
  const leave = (id, t, dur = .3) => { key(id, 'at.a', t, valueAt(id, 'at.a', t) ?? 1); key(id, 'at.a', t + dur, 0, 'ein'); };
  /** a channel from a to b between t and t + dur; before t it holds a */
  const ramp = (id, ch, t, dur = .5, a = 0, b = 1, e = 'eio') => { if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, a); key(id, ch, t, a); key(id, ch, t + dur, b, e); };
  /** a channel stepped from what it is to v at t over dur */
  const to = (id, ch, t, v, dur = .4, e = 'expo') => { const n = X.I.find(q => q.id === id), was = valueAt(id, ch, t) ?? (ch.startsWith('at.') ? n.at[ch.slice(3)] : 0); if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, was); key(id, ch, t, was); key(id, ch, t + dur, v, e); };
  /** a thing moves to [x, y, z] between t and t + dur */
  const move = (id, t, [x, y, z], dur = .6, e = 'eio') => { to(id, 'at.x', t, x, dur, e); to(id, 'at.y', t, y, dur, e); to(id, 'at.z', t, z, dur, e); };
  /** a Blender model standing as it is (o.hide: named parts left out; o.own: its own materials, for the shine channel) */
  const prop = (id, name, at, o = {}) => put(id, 'prop', at, { src: X.src(name), hud: id, ...(o.hide && { hide: o.hide }), ...(o.skin && { skin: JSON.stringify(o.skin) }), ...(o.own && { own: '1' }) }, o.about);
  /** one of NASA's pictures on a plane w mm wide (o.curve degrees of arc, o.crop [u0, v0, u1, v1] the part shown) */
  const pic = (id, asset, w, at, o = {}) => put(id, 'photo', at, { id: asset, w, curve: o.curve ?? 0, hud: id, ...(o.crop && { crop: o.crop.join(',') }) }, o.about);
  return { camera, cam, go, studio, put, hidden, land, leave, ramp, to, move, prop, pic };
}
