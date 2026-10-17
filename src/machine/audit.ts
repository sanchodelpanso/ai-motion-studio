// The audit (docs/machine-plan.md, M-07): deterministic checks of a machine, no model. It evaluates the compiled
// machine with the scene graph itself, at rest and at the end of each truth test, from a sweep of camera angles, and
// reports each failure with its parts and where it was seen:
//   budget   30–60 parts, a repeat counted once
//   maps     every row names a part; every part that stands for something is in a row
//   mounts   every part stands on another (or the ground) and touches it (a moving subject is not held to it)
//   overlap  no two parts pass into each other, but those meant to (`through`, or standing on each other)
//   order    of two solids that overlap on the frame, the one the camera sees first draws last (a ray decides)
//   truth    every truth test reaches its values
import { boundsOf, evaluate, groundPoint, type Item, type V2, type V3 } from '../sg/evaluate.ts';
import { runModel, stateAt } from '../sg/model.ts';
import type { Drive, SceneDoc, Theme } from '../sg/types.ts';
import { allParts, compileMachine } from './compile.ts';
import type { MachineVersion } from './types.ts';

export type AuditCheck = 'budget' | 'maps' | 'mounts' | 'overlap' | 'order' | 'truth';
export interface AuditFinding { check: AuditCheck; parts?: string[]; detail: string; seen?: string[] }
export interface AuditReport { at: number; ok: boolean; parts: number; views: number; moments: string[]; findings: AuditFinding[] }
export interface AuditOptions {
  views?: { yaw: number; pitch: number }[];
  /** The instance's props for every check (the housing open, say). */
  props?: Record<string, unknown>;
  /** Contact and overlap tolerance, in the machine's units. */
  tolerance?: number;
}

export const BUDGET = { min: 30, max: 60 };
const VIEWS = [0, 45, 90, 135, 180, 225, 270, 315].flatMap(yaw => [20, 40, 65].map(pitch => ({ yaw, pitch })));
const THEME: Theme = { id: 'audit', name: 'audit', palette: { bg: '#ffffff', ink: '#000000', accent: '#ff0000' }, fonts: { display: 'sans-serif', mono: 'monospace' }, camera: { projection: 'orbit' }, materials: {}, shadows: {}, background: [], prefabs: {} };

const base = (id: string) => id.replace(/#\d+$/, '');
const apart = (a: [V3, V3], b: [V3, V3]) => Math.max(0, ...[0, 1, 2].map(i => Math.max(a[0][i] - b[1][i], b[0][i] - a[1][i])));
const overlapOf = (a: [V3, V3], b: [V3, V3]) => Math.min(...[0, 1, 2].map(i => Math.min(a[1][i], b[1][i]) - Math.max(a[0][i], b[0][i])));
/** A solid that shows: a box or a cylinder in the world, not faded out. */
const solid = (it: Item) => it.space === 'world' && (it.shape.kind === 'box' || it.shape.kind === 'cylinder') && it.opacity > 0.05;

/** The convex hull of points on the frame, counter-clockwise. */
function hull(pts: V2[]): V2[] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [], up: V2[] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
/** Where two convex polygons overlap (Sutherland–Hodgman), as a polygon. */
function clip(subject: V2[], by: V2[]): V2[] {
  let out = subject;
  for (let i = 0; i < by.length && out.length; i++) {
    const a = by[i], b = by[(i + 1) % by.length], inside = (p: V2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
    const cut = (p: V2, q: V2): V2 => { const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), d2 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), t = d1 / (d1 - d2); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    const inp = out; out = [];
    inp.forEach((p, j) => { const q = inp[(j + 1) % inp.length]; if (inside(q)) { if (!inside(p)) out.push(cut(p, q)); out.push(q); } else if (inside(p)) out.push(cut(p, q)); });
  }
  return out;
}
const area = (p: V2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

/** The machine evaluated as one instance, at a moment, from an orbit camera: its items in the order they are drawn. */
function drawn(v: MachineVersion, props: Record<string, unknown>, view: { yaw: number; pitch: number }, moment: { drive: Drive; t: number; start?: string }): Item[] {
  const theme = { ...THEME, prefabs: { machine: compileMachine(v) } };
  const doc: SceneDoc = { sg: 1, id: 'audit', look: 'audit', duration: Math.max(1, moment.t + 0.1), root: { children: [
    { id: 'camera', camera: { projection: 'orbit', yaw: view.yaw, pitch: view.pitch, target: [800, 450, 80] } },
    { id: 'm', use: 'machine', ground: [800, 450], props, ...(moment.drive.length && { drive: moment.drive }), ...(moment.start && { start: moment.start }) },
  ] } };
  return evaluate(doc, theme, moment.t).scene.flatMap(b => b.items);
}

/** Where the camera's ray through a frame point first enters a world box (smaller: nearer); undefined when it misses. */
function entry(box: [V3, V3], yaw: number, pitch: number, at: V2): number | undefined {
  const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  const T = groundPoint([800, 450, 80]), K = Math.sqrt(1.5), o: V2 = [(T[0] - T[1]) * 0.866, (T[0] + T[1]) * 0.5 - T[2]];
  const a = (at[0] - o[0]) / K, b = (at[1] - o[1]) / K, ea: V3 = [cy, -sy, 0], eb: V3 = [sy * sp, cy * sp, -cp], ec: V3 = [sy * cp, cy * cp, sp];
  const O: V3 = [0, 1, 2].map(i => T[i] + a * ea[i] + b * eb[i] + 1e4 * ec[i]) as V3, dir: V3 = [-ec[0], -ec[1], -ec[2]];
  let t0 = -Infinity, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dir[i]) < 1e-9) { if (O[i] < box[0][i] || O[i] > box[1][i]) return undefined; continue; }
    const u = (box[0][i] - O[i]) / dir[i], w = (box[1][i] - O[i]) / dir[i];
    t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
  }
  return t0 <= t1 ? t0 : undefined;
}

export function auditMachine(v: MachineVersion, o: AuditOptions = {}): AuditReport {
  const tol = o.tolerance ?? 2, findings: AuditFinding[] = [], every = allParts(v), views = o.views ?? VIEWS;
  const props = { ...v.params, ...o.props }, topOf = new Map<string, string>(), top = new Map(v.parts.map(p => [p.id, p]));
  for (const { part, of } of every) { let id = of ?? part.id; while (!top.has(id)) { const up = every.find(e => e.part.id === id)?.of; if (!up) break; id = up; } topOf.set(part.id, of ? id : part.id); }

  // budget and maps
  if (every.length < BUDGET.min || every.length > BUDGET.max) findings.push({ check: 'budget', detail: `${every.length} parts; a machine has ${BUDGET.min}–${BUDGET.max} (a repeat counted once).` });
  const ids = new Set(every.map(e => e.part.id));
  for (const m of v.maps) if (!ids.has(m.part)) findings.push({ check: 'maps', parts: [m.part], detail: `"${m.concept}" names a part that is not there.` });
  for (const { part } of every) if (part.means && !v.maps.some(m => m.part === part.id)) findings.push({ check: 'maps', parts: [part.id], detail: `it stands for "${part.means}" but no row of the map names it.` });

  // what stands on what
  for (const p of v.parts) {
    if (!p.on) findings.push({ check: 'mounts', parts: [p.id], detail: 'it stands on nothing: name the part it stands on, or ground.' });
    else if (p.on !== 'ground' && !top.has(p.on)) findings.push({ check: 'mounts', parts: [p.id], detail: `it stands on "${p.on}", which is not one of the parts.` });
  }

  // the moments it is seen at: at rest, and where each truth test ends
  const moments = [{ name: 'rest', drive: [] as Drive, t: 0 }, ...v.truth.tests.map(tc => ({ name: tc.name, drive: tc.drive, t: Math.max(...tc.expect.map(e => e.t)), start: tc.start }))];
  const seenOnce = new Set<string>();
  const report = (f: AuditFinding, where: string) => {
    const key = `${f.check}|${(f.parts ?? []).join('|')}|${f.detail}`;
    const same = findings.find(x => `${x.check}|${(x.parts ?? []).join('|')}|${x.detail}` === key);
    if (same) { if (same.seen && same.seen.length < 6 && !same.seen.includes(where)) same.seen.push(where); return; }
    findings.push({ ...f, seen: [where] }); seenOnce.add(key);
  };
  for (const mo of moments) {
    // contact and overlap, from the default view's items (the world boxes do not depend on the camera)
    const items = drawn(v, props, { yaw: 45, pitch: 35.264 }, mo).filter(solid);
    const boxes = new Map<string, [V3, V3]>();
    // The parts' own solids (a piece goes with its part, and the audit leaves it to the part).
    for (const it of items) {
      const id = base(it.id), b = boundsOf(it);
      if (!top.has(id) || !b) continue;
      boxes.set(it.id, b);
    }
    for (const [key, b] of boxes) {
      const p = top.get(base(key));
      if (!p?.on || p.on === 'ground' || p.group === 'subject') continue;
      const under = [...boxes].filter(([k]) => base(k) === p.on).map(([, x]) => x);
      if (under.length && Math.min(...under.map(u => apart(b, u))) > tol) report({ check: 'mounts', parts: [base(key), p.on], detail: `it does not touch ${p.on}, which it stands on (${Math.min(...under.map(u => apart(b, u))).toFixed(1)} apart).` }, mo.name);
    }
    const list = [...boxes];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [ka, a] = list[i], [kb, b] = list[j], pa = top.get(base(ka))!, pb = top.get(base(kb))!;
      if (pa.id === pb.id && !ka.includes('#')) continue;
      if (pa.on === pb.id || pb.on === pa.id || pa.through?.includes(pb.id) || pb.through?.includes(pa.id)) continue;
      const d = overlapOf(a, b);
      if (d > tol) report({ check: 'overlap', parts: [ka, kb], detail: `they pass into each other by ${d.toFixed(1)}.` }, mo.name);
    }
    // drawing order from every view: of two solids of different parts overlapping on the frame, the one the camera's
    // ray meets first in their overlap must be drawn after the other.
    for (const view of views) {
      const its = drawn(v, props, view, mo).map((it, i) => ({ it, i })).filter(({ it }) => solid(it) && top.has(base(it.id)));
      const shapes = its.map(({ it, i }) => {
        const b = boundsOf(it)!, corners: V3[] = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1 ? b[1][0] : b[0][0], c & 2 ? b[1][1] : b[0][1], c & 4 ? b[1][2] : b[0][2]]);
        const y = view.yaw * Math.PI / 180, p = view.pitch * Math.PI / 180, T = groundPoint([800, 450, 80]), K = Math.sqrt(1.5), o: V2 = [(T[0] - T[1]) * 0.866, (T[0] + T[1]) * 0.5 - T[2]];
        const sc = (q: V3): V2 => { const x = q[0] - T[0], yy = q[1] - T[1], z = q[2] - T[2], d = x * Math.sin(y) + yy * Math.cos(y); return [o[0] + K * (x * Math.cos(y) - yy * Math.sin(y)), o[1] + K * (d * Math.sin(p) - z * Math.cos(p))]; };
        return { id: it.id, owner: base(it.id), i, box: b, poly: hull(corners.map(sc)) };
      });
      for (let a = 0; a < shapes.length; a++) for (let c = a + 1; c < shapes.length; c++) {
        const A = shapes[a], B = shapes[c];
        if (A.owner === B.owner && !A.id.includes('#')) continue;
        const pa = top.get(A.owner)!, pb = top.get(B.owner)!;
        if (pa.through?.includes(pb.id) || pb.through?.includes(pa.id) || overlapOf(A.box, B.box) > 0.5) continue;
        const shared = clip(A.poly, B.poly);
        if (shared.length < 3 || area(shared) < 9) continue;
        const mid: V2 = [shared.reduce((s, q) => s + q[0], 0) / shared.length, shared.reduce((s, q) => s + q[1], 0) / shared.length];
        const ea = entry(A.box, view.yaw, view.pitch, mid), eb = entry(B.box, view.yaw, view.pitch, mid);
        if (ea === undefined || eb === undefined || Math.abs(ea - eb) < 0.5) continue;
        const front = ea < eb ? A : B, back = front === A ? B : A;
        if (front.i < back.i) report({ check: 'order', parts: [base(front.id), base(back.id)], detail: `${base(front.id)} is in front of ${base(back.id)} but drawn before it.` }, `${mo.name} @ yaw ${view.yaw}, pitch ${view.pitch}`);
      }
    }
  }

  // truth
  for (const tc of v.truth.tests) {
    const run = runModel(v.truth.model, tc.drive, tc.duration, 1, tc.start);
    if (run.error) { findings.push({ check: 'truth', detail: `${tc.name}: ${run.error}` }); continue; }
    for (const ex of tc.expect) {
      const got = Number(ex.v.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], stateAt(run, ex.t, v.truth.model.held)));
      if (!(Math.abs(got - ex.value) <= (ex.tol ?? 1e-9))) findings.push({ check: 'truth', detail: `${tc.name}: ${ex.v} at ${ex.t} s is ${got}, not ${ex.value}.` });
    }
  }
  return { at: Date.now(), ok: !findings.length, parts: every.length, views: views.length, moments: moments.map(m => m.name), findings };
}
