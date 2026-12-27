// Under the Hood, episode 1 (The Entire Backend, Explained by One Taxi Ride): what every take shares. The voice's words
// on a take's clock, the node and key helpers, the creator's four camera rigs, and the moves every beat repeats. A scene
// file (scripts/uth/sc<nn>.mjs) builds on it; scripts/uth.mjs write stages it.
//
// The world: a drafting sheet, 1 unit = 1 mm, y up. Every scene is its own take on a clean sheet: only that scene's
// things stand on it (nothing is left over from the scene before), and the cut between two scenes is the cut between
// two rigs. With the hero camera (yaw 40°) world +x reads to the screen's right and a little down, +z to its left and
// down; floor type lies along +x, like the sheet's rules.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

export const BOARD = 'uth-1-backend';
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

// ── the rigs (the creator's spec): orbit = [x, y, z, yaw°, pitch°, dist mm, lens fov°, ortho] ──
export const RIG = {
  hero: { yaw: 40, pitch: 34, fov: 27 },      // 01 hero elevated 3/4, 50 mm, everything sharp
  macro: { yaw: 30, pitch: 22, fov: 16.1 },   // 02 intimate macro, 85 mm, shallow depth of field
  top: { yaw: 0, pitch: 89.9, fov: 10.2 },    // 03 flat top-down, 135 mm
  low: { yaw: 35, pitch: 16, fov: 37.8 },     // 04 low-angle weight, 35 mm
};
/** a rig's view of a point: span = the mm of height the frame shows at that point */
export const view = (rig, [x, y, z], span, o = {}) => { const r = { ...RIG[rig], ...o }; return [x, y, z, r.yaw, r.pitch, Math.round(span / (2 * Math.tan(rad(r.fov) / 2))), r.fov, 0]; };
/** where a world point shows in a view: [u, v] in −1…1 of the frame (u right, v down), 16:9 */
export function screen(orbit, [x, y, z]) {
  const [tx, ty, tz, yaw, pitch, dist, fov] = orbit, cy = Math.cos(rad(yaw)), sy = Math.sin(rad(yaw)), cp = Math.cos(rad(pitch)), sp = Math.sin(rad(pitch));
  const dx = x - tx, dy = y - ty, dz = z - tz, r = dx * cy - dz * sy, f = dx * sy + dz * cy, up = dy * cp - f * sp, back = f * cp + dy * sp, depth = dist - back, k = 1 / (Math.tan(rad(fov) / 2) * depth);
  return [r * k * 9 / 16, -up * k, depth];
}
/** the rig's closest view that holds every point ([x, y, z]) with pad round them (a share of the frame), centred */
export function fit(rig, pts, o = {}) {
  const r = { ...RIG[rig], ...o }, pad = o.pad ?? .1, cy = Math.cos(rad(r.yaw)), sy = Math.sin(rad(r.yaw)), cp = Math.cos(rad(r.pitch)), sp = Math.sin(rad(r.pitch));
  let t = [0, 0, 0].map((_, k) => pts.reduce((n, p) => n + p[k], 0) / pts.length), span = o.span ?? 800;
  for (let i = 0; i < 24; i++) {
    const ob = view(rig, t, span, o), s = pts.map(p => screen(ob, p)), u0 = Math.min(...s.map(q => q[0])), u1 = Math.max(...s.map(q => q[0])), v0 = Math.min(...s.map(q => q[1])), v1 = Math.max(...s.map(q => q[1]));
    const cu = (u0 + u1) / 2 + (o.du ?? 0), cv = (v0 + v1) / 2 + (o.dv ?? 0), half = span / 2;
    // the target slides over the floor (its height kept) by the miss; the span grows to the larger of the two extents
    const du = cu * half * 16 / 9, dv = cv * half / sp;
    t = [t[0] + du * cy + dv * sy, t[1], t[2] - du * sy + dv * cy];
    if (!o.span) span *= Math.max((u1 - u0) / 2, (v1 - v0) / 2) / (1 - 2 * pad) || 1;
  }
  return view(rig, t.map(v => +v.toFixed(1)), Math.round(span) + (o.grow ?? 0), o);
}

/** a lying plate stood up: tilted back from upright (tilt° from lying: 90 upright) and turned to face yaw° round; the place's rx, rot, rz */
export const stood = (yaw, tilt = 90) => { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rad(yaw)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rad(tilt))), e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return { rx: +e.x.toFixed(4), rot: +e.y.toFixed(4), rz: +e.z.toFixed(4) }; };

// ── a take: its scenes, words, nodes and keys ──
const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p), bout: p => { if (p <= 0) return 0; const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); } };
export function take({ ROOT, scenes: ids, models = {} }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = ids.map(id => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })());
  const L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voiceWords(ROOT, scenes);
  const find = (scene, word, nth) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return w; };
  const one = scenes.length === 1 ? scenes[0].id : null;
  /** the moment a word (its nth saying) starts on the take's clock: T('word'), T('word', 1), or T(scene, word, nth) */
  const T = (a, b, c) => (typeof b === 'string' ? find(a, b, c ?? 0).t : find(one, a, b ?? 0).t);
  const E = (a, b, c) => (typeof b === 'string' ? find(a, b, c ?? 0).e : find(one, a, b ?? 0).e);
  const I = [], K = new Map(), X = { doc, scenes, L, V, T, E, I, K, models };
  X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, about: o.id, ...o, at: { x: 0, y: 0, z: 0, a: 1, rot: 0, rx: 0, rz: 0, sc: 1, ...o.at } }); return o.id; };
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [+t.toFixed(3), v, e] : [+t.toFixed(3), v]); };
  X.valueAt = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [t0, a] = pts[i - 1], [t1, b, e] = pts[i], f = EASE[e ?? 'linear'](t1 > t0 ? (t - t0) / (t1 - t0) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  /** the exported file of a Blender or generated model (blender/models/uth/latest.json) */
  X.src = (name) => models[name] ?? (() => { throw new Error(`no model ${name}: node scripts/uth/blender-mcp.mjs build ${name}`); })();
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
export const finish = (X, notes) => {
  unfreeze(X);
  return { scene: X.scenes[0].id, length: X.L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: X.I, clips: clipsOf(X.K, X.L), span: X.scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes } };
};

// ── the moves every beat repeats ──
export function kit(X) {
  const { node, key, valueAt } = X;
  /** the camera: one node, keyed views */
  const camera = (orbit, about = 'One of the four rigs.') => { node({ id: 'camera', type: 'camera', about, params: { orbit } }); key('camera', 'orbit', 0, orbit); };
  const cam = (t, orbit, e) => key('camera', 'orbit', t, orbit, e);
  /** travel from wherever the camera is at t0 to orbit by t1 */
  const go = (t0, t1, orbit, e = 'eio') => { cam(t0, valueAt('camera', 'orbit', t0)); cam(t1, orbit, e); };
  /** the studio: the lights' state (dark the power cut), the lens (blur 0 → 1, focus mm or 0 = the camera's target), rain */
  const studio = (o = {}) => { node({ id: 'studio', type: 'studio', about: 'The studio: its lights, lens and weather.', params: { rain: !!o.rain } }); for (const ch of ['dark', 'blur', 'focus', 'rain']) key('studio', ch, 0, o[ch] === true ? 1 : o[ch] ?? 0); };
  /** a thing there from the first frame, or hidden until shown */
  const put = (id, type, at, params = {}, about) => node({ id, type, params, at, ...(about && { about }) });
  const hidden = (id) => key(id, 'at.a', 0, 0);
  /** a thing appears at t: it fades up over dur while it settles down onto its place from lift mm above (a snap) */
  const land = (id, t, o = {}) => {
    const n = X.I.find(q => q.id === id), dur = o.dur ?? .4, lift = o.lift ?? 26;
    key(id, 'at.a', 0, 0); key(id, 'at.a', Math.max(0, t), 0); key(id, 'at.a', t + Math.min(.16, dur * .5), 1, 'eout');
    if (lift) { key(id, 'at.y', 0, n.at.y + lift); key(id, 'at.y', Math.max(0, t), n.at.y + lift); key(id, 'at.y', t + dur, n.at.y, 'expo'); }
  };
  /** it fades away at t over dur */
  const leave = (id, t, dur = .3) => { key(id, 'at.a', t, valueAt(id, 'at.a', t) ?? 1); key(id, 'at.a', t + dur, 0, 'ein'); };
  /** a channel from a to b between t and t + dur; before t it holds a */
  const ramp = (id, ch, t, dur = .5, a = 0, b = 1, e = 'eio') => { if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, a); key(id, ch, t, a); key(id, ch, t + dur, b, e); };
  /** a channel stepped from what it is to v at t over dur */
  const to = (id, ch, t, v, dur = .4, e = 'expo') => { const n = X.I.find(q => q.id === id), was = valueAt(id, ch, t) ?? (ch.startsWith('at.') ? n.at[ch.slice(3)] : 0); if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, was); key(id, ch, t, was); key(id, ch, t + dur, v, e); };
  /** a thing slides on the floor to [x, z] between t and t + dur (hardware: a snap; data: linear) */
  const slide = (id, t, [x, z], dur = .4, e = 'expo') => { to(id, 'at.x', t, x, dur, e); to(id, 'at.z', t, z, dur, e); };
  /** flush floor ink: a line of type lying along +x at [x, z] (o.px, col, face, align, rot) */
  const ink = (id, text, [x, z], o = {}) => put(id, 'ink', { x, z, rot: o.rot ?? 0, y: o.y ?? 0 }, { text, px: o.px ?? 22, col: o.col ?? 'ink', face: o.face ?? 'code', align: o.align ?? 'center', ...(o.kind && { kind: o.kind }), ...(o.w && { w: o.w }), ...(o.seed && { seed: o.seed }), ...(o.stand && { stand: true }) }, o.about);
  /** a Blender or generated model standing as it is */
  const prop = (id, name, at, o = {}) => put(id, 'prop', at, { src: X.src(name), ...(o.skin && { skin: o.skin }), ...(o.shadow && { shadow: o.shadow }) }, o.about);
  /** things standing on a plate turn with it about a hinge on the floor (o.pivot [x, z], o.axis [x, z]) from deg0 to deg1 between t and t + dur (a hood) */
  const hinge = (ids, t, dur, deg0, deg1, o = {}) => {
    const ax = new THREE.Vector3(o.axis[0], 0, o.axis[1]).normalize(), pv = new THREE.Vector3(o.pivot[0], 0, o.pivot[1]), up = new THREE.Vector3(0, 1, 0), steps = o.steps ?? 8, e = o.ease ?? (u => 1 - Math.pow(2, -9 * u) * (1 - u));
    for (const id of ids) {
      const n = X.I.find(q => q.id === id), b = (X.base ??= new Map()).get(id) ?? { x: n.at.x ?? 0, y: n.at.y ?? 0, z: n.at.z ?? 0, rot: n.at.rot ?? 0 }; X.base.set(id, b);
      const pose = (deg) => { const q = new THREE.Quaternion().setFromAxisAngle(ax, deg * Math.PI / 180), p = new THREE.Vector3(b.x, b.y, b.z).sub(pv).applyQuaternion(q).add(pv), eu = new THREE.Euler().setFromQuaternion(q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, b.rot)), 'XYZ'); return { 'at.x': p.x, 'at.y': p.y, 'at.z': p.z, 'at.rx': eu.x, 'at.rot': eu.y, 'at.rz': eu.z }; };
      const first = pose(deg0); for (const ch in first) if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, +first[ch].toFixed(4));
      for (let i = 0; i <= steps; i++) { const u = i / steps, P = pose(deg0 + (deg1 - deg0) * e(u)); for (const ch in P) key(id, ch, t + dur * u, +P[ch].toFixed(4), 'linear'); }
    }
  };
  return { camera, cam, go, studio, put, hidden, land, leave, ramp, to, slide, ink, prop, hinge };
}
