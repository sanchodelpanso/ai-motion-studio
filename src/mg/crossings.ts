// Words crossed, printed over each other or cut by the frame's edge in a 3D frame, measured. A reviewer looking at a
// frame 960 px wide passes a thin light line through a light word as part of the letter: the v3 review (2026-11-15)
// let row outlines cut "0x09", "0x06" and "0x0D" through two rounds. So while a take is drawn for tools, every canvas
// records the words it prints (their glyph boxes, cut to its clip) and the lines it strokes; after a frame, each print's
// records are carried through its plane into the picture (frame px) and checked against each other.
import * as THREE from 'three';

type Pt = [number, number];
type Box = [number, number, number, number];
/** A word printed: its quad inset (a line grazing its edge does not run through it) and whole (f: where its glyphs reach). */
interface Word { s: string; q: Pt[]; f: Pt[]; a: number }
interface Seg { a: Pt; b: Pt; al: number }
interface Rec { words: Word[]; segs: Seg[] }
interface St { path: [Pt, Pt][]; start: Pt | null; cur: Pt | null; clip: Box | null; stack: (Box | null)[]; box: Box | null; boxy: boolean }

const recs = new WeakMap<object, Rec>();
const sts = new WeakMap<object, St>();
let on = 0, installed = false;

/**
 * Record what canvases print from now on (true), or stop (false). Counted: frames drawn for two requests at once (two
 * review loops, a loop and a chat) each turn it on and off, and one finishing must not stop the other's measuring.
 */
export function recordPrints(v: boolean) { install(); on = Math.max(0, on + (v ? 1 : -1)); }
/** Forget what a canvas printed (one drawn over again, frame after frame, without clearing). */
export function forgetPrints(canvas: object) { recs.delete(canvas); }

type Ctx = CanvasRenderingContext2D;
const st = (c: Ctx) => { let s = sts.get(c); if (!s) sts.set(c, s = { path: [], start: null, cur: null, clip: null, stack: [], box: null, boxy: true }); return s; };
const rec = (c: Ctx) => { let r = recs.get(c.canvas); if (!r) recs.set(c.canvas, r = { words: [], segs: [] }); return r; };
const tp = (c: Ctx, x: number, y: number): Pt => { const m = c.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
const boxOf = (ps: Pt[]): Box => [Math.min(...ps.map(p => p[0])), Math.min(...ps.map(p => p[1])), Math.max(...ps.map(p => p[0])), Math.max(...ps.map(p => p[1]))];
const meet = (a: Box, b: Box): Box | null => { const r: Box = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[0] < r[2] && r[1] < r[3] ? r : null; };

/** How opaque a fill or stroke is: the global alpha times the style's own (rgba, #rrggbbaa). */
function alphaOf(c: Ctx, style: unknown) {
  let a = c.globalAlpha;
  if (typeof style === 'string') {
    const m = /rgba?\(([^)]+)\)/.exec(style);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean); if (p.length >= 4) a *= parseFloat(p[3]) * (p[3].endsWith('%') ? .01 : 1); }
    else if (/^#[0-9a-f]{8}$/i.test(style)) a *= parseInt(style.slice(7), 16) / 255;
  }
  return a;
}

/** A segment cut to a box (Liang–Barsky), or null when none of it is inside. */
function clipSeg(p: Pt, q: Pt, b: Box): [Pt, Pt] | null {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - b[0]], [dx, b[2] - p[0]], [-dy, p[1] - b[1]], [dy, b[3] - p[1]]] as [number, number][]) {
    if (pp === 0) { if (qq < 0) return null; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[p[0] + t0 * dx, p[1] + t0 * dy], [p[0] + t1 * dx, p[1] + t1 * dy]];
}

function word(c: Ctx, str: unknown, x: number, y: number, maxW?: number) {
  const s = String(str ?? ''); if (!s.trim()) return;
  const al = alphaOf(c, c.fillStyle); if (al < .2) return;
  const m = c.measureText(s);
  let L = m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight;
  const A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent;
  if (maxW && m.width > maxW) { const k = maxW / m.width; L *= k; R *= k; }
  boxWord(c, s, x, y, L, R, A, D, al);
}

/**
 * A word printed as glyph outlines (the design system's DS.text fills each glyph as a path, which fillText never sees):
 * `x` its left, `base` its baseline, `w` its width, `px` its cap height, in the canvas's own units (2026-11-18: every
 * word of the RAM video was printed so, and none was ever measured).
 */
function glyphWord(c: Ctx, str: unknown, x: number, base: number, w: number, px: number) {
  const s = String(str ?? ''); if (!s.trim() || !(w > 0) || !(px > 0)) return;
  const al = alphaOf(c, c.fillStyle); if (al < .2) return;
  boxWord(c, s, x, base, 0, w, px, px * .2, al);
}

function boxWord(c: Ctx, s: string, x: number, y: number, L: number, R: number, A: number, D: number, al: number) {
  const h = A + D; if (!(h > 0) || !(L + R > 0)) return;
  // inset: a line that only grazes a word's edge does not run through it
  const i = Math.min(h * .14, (L + R) * .08);
  const quad = (k: number) => ([[x - L + k, y - A + k], [x + R - k, y - A + k], [x + R - k, y + D - k], [x - L + k, y + D - k]] as Pt[]).map(([a, b]) => tp(c, a, b));
  let q = quad(i), f = quad(0);
  const clip = st(c).clip;
  if (clip) {
    const b = boxOf(q), cut = meet(b, clip);
    if (!cut) return;   // clipped away: not printed
    // cut by its clip (a tape's window): what shows, kept clear of the window's own edge, where its outline runs
    if (cut[0] > b[0] + .5 || cut[1] > b[1] + .5 || cut[2] < b[2] - .5 || cut[3] < b[3] - .5) {
      const e = 1.5; if (cut[2] - cut[0] <= 2 * e || cut[3] - cut[1] <= 2 * e) return;
      q = [[cut[0] + e, cut[1] + e], [cut[2] - e, cut[1] + e], [cut[2] - e, cut[3] - e], [cut[0] + e, cut[3] - e]];
      const fb = meet(boxOf(f), clip); if (fb) f = [[fb[0], fb[1]], [fb[2], fb[1]], [fb[2], fb[3]], [fb[0], fb[3]]];
    }
  }
  rec(c).words.push({ s, q, f, a: al });
}

function install() {
  if (installed || typeof CanvasRenderingContext2D === 'undefined') return;
  installed = true;
  (globalThis as { __mgPrinted?: unknown }).__mgPrinted = (c: Ctx, s: unknown, x: number, base: number, w: number, px: number) => { if (on) try { glyphWord(c, s, x, base, w, px); } catch { /* measuring never breaks drawing */ } };
  const P = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
  const wrap = (name: string, f: (c: Ctx, a: number[] & unknown[]) => void) => {
    const o = P[name]; if (typeof o !== 'function') return;
    P[name] = function (this: Ctx, ...a: unknown[]) { if (on) try { f(this, a as number[] & unknown[]); } catch { /* measuring never breaks drawing */ } return o.apply(this, a); };
  };
  const to = (c: Ctx, x: number, y: number) => { const s = st(c), p = tp(c, x, y); if (s.cur) s.path.push([s.cur, p]); else s.start = p; s.cur = p; };
  const edges = (c: Ctx, x: number, y: number, w: number, h: number, r = 0) => {
    const s = st(c), k = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    const bb = boxOf([tp(c, x, y), tp(c, x + w, y), tp(c, x, y + h), tp(c, x + w, y + h)]); s.box = s.box ? [Math.min(s.box[0], bb[0]), Math.min(s.box[1], bb[1]), Math.max(s.box[2], bb[2]), Math.max(s.box[3], bb[3])] : bb;
    // a rounded corner as its chord: close enough to say whether a word is crossed
    const ps = ([[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]] as Pt[]).map(([a, b]) => tp(c, a, b));
    for (let j = 0; j < ps.length; j++) s.path.push([ps[j], ps[(j + 1) % ps.length]]);
    s.start = s.cur = tp(c, x, y);
  };
  wrap('beginPath', c => { const s = st(c); s.path = []; s.start = s.cur = null; s.box = null; s.boxy = true; });
  wrap('moveTo', (c, [x, y]) => { const s = st(c); s.start = s.cur = tp(c, x, y); s.boxy = false; });
  wrap('lineTo', (c, [x, y]) => { st(c).boxy = false; to(c, x, y); });
  wrap('quadraticCurveTo', (c, a) => { st(c).boxy = false; to(c, a[2], a[3]); });
  wrap('bezierCurveTo', (c, a) => { st(c).boxy = false; to(c, a[4], a[5]); });
  wrap('arcTo', (c, a) => { st(c).boxy = false; to(c, a[0], a[1]); });
  wrap('arc', (c, [x, y, r, , a1]) => { const s = st(c); s.boxy = false; s.cur = tp(c, x + r * Math.cos(a1), y + r * Math.sin(a1)); s.start ??= s.cur; });
  wrap('ellipse', (c, [x, y, rx, ry, rot, , a1]) => { const s = st(c), e = a1 ?? 0; s.boxy = false; s.cur = tp(c, x + rx * Math.cos(e + (rot || 0)), y + ry * Math.sin(e + (rot || 0))); s.start ??= s.cur; });
  wrap('closePath', c => { const s = st(c); if (s.cur && s.start) s.path.push([s.cur, s.start]); s.cur = s.start; });
  wrap('rect', (c, [x, y, w, h]) => edges(c, x, y, w, h));
  wrap('roundRect', (c, a) => { const r = a[4] as unknown; edges(c, a[0], a[1], a[2], a[3], typeof r === 'number' ? r : Array.isArray(r) ? Number(r[0]) || 0 : 0); });
  wrap('stroke', (c, a) => {
    if (a.length) return;   // a Path2D: its points are not readable
    const s = st(c), al = alphaOf(c, c.strokeStyle); if (al < .2) return;
    const R = rec(c);
    for (const [p, q] of s.path) { const k = s.clip ? clipSeg(p, q, s.clip) : [p, q] as [Pt, Pt]; if (k) R.segs.push({ a: k[0], b: k[1], al }); }
  });
  wrap('strokeRect', (c, [x, y, w, h]) => {
    const al = alphaOf(c, c.strokeStyle); if (al < .2) return;
    const ps = ([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as Pt[]).map(([a, b]) => tp(c, a, b)), R = rec(c), clip = st(c).clip;
    for (let j = 0; j < 4; j++) { const k = clip ? clipSeg(ps[j], ps[(j + 1) % 4], clip) : [ps[j], ps[(j + 1) % 4]] as [Pt, Pt]; if (k) R.segs.push({ a: k[0], b: k[1], al }); }
  });
  // painted over: an opaque box filled after a word or a line covers it in its print (a card laid over the one behind
  // it in a stack hides that card's numbers and outline, which would otherwise read as crossed)
  const cover = (c: Ctx, b: Box) => {
    if (typeof c.fillStyle !== 'string' || alphaOf(c, c.fillStyle) < .85) return;
    const R = recs.get(c.canvas); if (!R) return;
    const clip = st(c).clip, k = clip ? meet(b, clip) : b; if (!k) return;
    const share = (q: Pt[]) => { const wb = boxOf(q), o = meet(wb, k); return o ? (o[2] - o[0]) * (o[3] - o[1]) / Math.max(1e-6, (wb[2] - wb[0]) * (wb[3] - wb[1])) : 0; };
    const inK = (p: Pt) => p[0] >= k[0] && p[0] <= k[2] && p[1] >= k[1] && p[1] <= k[3];
    R.words = R.words.filter(w => share(w.f) < .5);
    // a line under it keeps only what shows past its edge
    R.segs = R.segs.flatMap(g => {
      if (inK(g.a) && inK(g.b)) return [];
      const inner = clipSeg(g.a, g.b, k); if (!inner) return [g];
      const L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1, t = (p: Pt) => Math.hypot(p[0] - g.a[0], p[1] - g.a[1]) / L;
      const [t0, t1] = [t(inner[0]), t(inner[1])].sort((x, y) => x - y), at = (u: number): Pt => [g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u];
      return [...(t0 > .01 ? [{ a: g.a, b: at(t0), al: g.al }] : []), ...(t1 < .99 ? [{ a: at(t1), b: g.b, al: g.al }] : [])];
    });
  };
  // (a box filled: a rect, or a path whose points all lie along its bounds, as a rounded card drawn with lines and arcs)
  const boxish = (s: St): Box | null => {
    if (s.boxy && s.box) return s.box;
    const ps = s.path.flat(); if (ps.length < 4) return null;
    const b = boxOf(ps), e = Math.max(1, Math.min(b[2] - b[0], b[3] - b[1]) * .08);
    return ps.every(p => Math.abs(p[0] - b[0]) < e || Math.abs(p[0] - b[2]) < e || Math.abs(p[1] - b[1]) < e || Math.abs(p[1] - b[3]) < e) ? b : null;
  };
  wrap('fill', (c, a) => { if (a.length && typeof a[0] === 'object') return; const b = boxish(st(c)); if (b) cover(c, b); });
  wrap('fillRect', (c, [x, y, w, h]) => cover(c, boxOf([tp(c, x, y), tp(c, x + w, y), tp(c, x, y + h), tp(c, x + w, y + h)])));
  wrap('fillText', (c, a) => word(c, a[0], a[1], a[2], a[3]));
  wrap('strokeText', (c, a) => word(c, a[0], a[1], a[2], a[3]));
  wrap('clearRect', (c, [x, y, w, h]) => {
    const b = boxOf([tp(c, x, y), tp(c, x + w, y + h)]);
    if (b[0] <= 0 && b[1] <= 0 && b[2] >= c.canvas.width && b[3] >= c.canvas.height) recs.set(c.canvas, { words: [], segs: [] });
  });
  wrap('save', c => { const s = st(c); s.stack.push(s.clip); });
  wrap('restore', c => { const s = st(c); if (s.stack.length) s.clip = s.stack.pop()!; });
  wrap('clip', (c, a) => {
    if (a.length && typeof a[0] === 'object') return;
    const s = st(c), ps = s.path.flat(); if (!ps.length) return;
    const b = boxOf(ps); s.clip = s.clip ? (meet(s.clip, b) ?? [0, 0, 0, 0]) : b;
  });
}

// ---- after a frame: the records carried into the picture and checked

interface Seen { s: string; q: Pt[]; f: Pt[]; by: string; mesh: THREE.Mesh | null; canvas: object }
/** A word the frame shows, for what a review reads off the screen: its text, its box in frame px, whose print it is. */
export interface ShownWord { s: string; box: Box; by: string }
/**
 * A word that something solid of another node covers, wholly (all: it is printed and nobody can read it) or in part:
 * about `letters` of its `of` letters, at `at` (frame px), by `cover` (2026-11-27: a check coin laid on the first
 * letters of "Object Storage", ten friends' name standing behind the phone, and no measure said a word).
 */
export interface CoveredWord { s: string; by: string; cover: string; coverType?: string; all: boolean; letters: number; of: number; at: Pt }
interface Line { a: Pt; b: Pt; by: string; mesh: THREE.Mesh | null; canvas: object }

const cross = (p: Pt, q: Pt, r: Pt, s: Pt) => {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (d === 0) return false;
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
};
const inside = (p: Pt, q: Pt[]) => { let k = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) k = !k; } return k; };
const through = (l: Line, q: Pt[]) => inside(l.a, q) || inside(l.b, q) || q.some((p, i) => cross(l.a, l.b, p, q[(i + 1) % q.length]));
const mid = (q: Pt[]): Pt => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length];

/**
 * What the frame the renderer drew last shows wrong in its words, in words (at most `most`): a line running through a
 * word, two words printed over each other, a word cut by the frame's edge. `overlay` is the 2D canvas the frame was
 * drawn on (its labels and overlay code print there), `scale` its px to frame px.
 */
export function crossingsOf(r: { scene: THREE.Scene; camera: THREE.Camera; shown(): { id: string; obj: THREE.Object3D }[] }, frame: [number, number], overlay?: { canvas: object; scale: number }, most = 10): string[] {
  return measurePrints(r, frame, overlay, most).crossings;
}

/**
 * The frame's words measured (crossingsOf), and every word it shows, not hidden behind anything solid (words: for a
 * review to read the screen as a viewer does, what each print says and where, and how large).
 */
export function measurePrints(r: { scene: THREE.Scene; camera: THREE.Camera; shown(): { id: string; obj: THREE.Object3D; type?: string }[] }, frame: [number, number], overlay?: { canvas: object; scale: number }, most = 10): { crossings: string[]; words: ShownWord[]; covered: CoveredWord[] } {
  const [FW, FH] = frame;
  const owner = new Map<THREE.Object3D, string>(), typeOf = new Map<string, string>(); for (const x of r.shown()) { owner.set(x.obj, x.id); if (x.type) typeOf.set(x.id, x.type); }
  const ownerOf = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) { const id = owner.get(p); if (id) return id; } return 'the world'; };
  const seen = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const words: Seen[] = [], lines: Line[] = [];
  r.scene.updateMatrixWorld(); r.camera.updateMatrixWorld();
  const v = new THREE.Vector3();
  const toFrame = (w: THREE.Vector3): Pt | null => { v.copy(w).project(r.camera); return v.z < -1 || v.z > 1 ? null : [(v.x + 1) / 2 * FW, (1 - v.y) / 2 * FH]; };
  r.scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
    const mat = (Array.isArray(m.material) ? m.material : [m.material]).find(x => { const img = (x as THREE.MeshBasicMaterial).map?.image as object | undefined; return !!img && recs.has(img); }) as THREE.MeshBasicMaterial | undefined;
    if (!mat || !seen(m)) return;
    const op = mat.opacity ?? 1, cv = mat.map!.image as HTMLCanvasElement, rc = recs.get(cv)!;
    if (op < .3 || (!rc.words.length && !rc.segs.length)) return;
    const uv = m.geometry.attributes.uv, pos = m.geometry.attributes.position; if (!uv || !pos) return;
    const corner = (u: number, w: number) => { let best = 0, bd = Infinity; for (let i = 0; i < uv.count; i++) { const d = Math.abs(uv.getX(i) - u) + Math.abs(uv.getY(i) - w); if (d < bd) { bd = d; best = i; } } return new THREE.Vector3().fromBufferAttribute(pos, best).applyMatrix4(m.matrixWorld); };
    const P00 = corner(0, 0), U = corner(1, 0).sub(P00), V = corner(0, 1).sub(P00), flip = mat.map!.flipY !== false;
    const at = ([x, y]: Pt) => toFrame(P00.clone().addScaledVector(U, x / cv.width).addScaledVector(V, flip ? 1 - y / cv.height : y / cv.height));
    const by = ownerOf(m);
    for (const w of rc.words) { if (w.a * op < .3) continue; const q = w.q.map(at), f = w.f.map(at); if (q.every(Boolean) && f.every(Boolean)) words.push({ s: w.s, q: q as Pt[], f: f as Pt[], by, mesh: m, canvas: cv }); }
    for (const s of rc.segs) { if (s.al * op < .3) continue; const a = at(s.a), b = at(s.b); if (a && b && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5) lines.push({ a, b, by, mesh: m, canvas: cv }); }
  });
  const flat = overlay && recs.get(overlay.canvas);
  if (flat) {
    const k = overlay.scale, f = ([x, y]: Pt): Pt => [x * k, y * k];
    for (const w of flat.words) if (w.a >= .3) words.push({ s: w.s, q: w.q.map(f), f: w.f.map(f), by: 'the overlay', mesh: null, canvas: overlay.canvas });
    for (const s of flat.segs) if (s.al >= .3) lines.push({ a: f(s.a), b: f(s.b), by: 'the overlay', mesh: null, canvas: overlay.canvas });
  }

  // hidden: something solid stands between the camera and that point of the print (prints themselves never hide)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // (a print hides what is under it where its own pixel is not clear: a dark sheet laid over a board hides the board's
  // chalk, a chalk print over the board hides nothing but its strokes)
  const grids = new Map<object, Uint8ClampedArray | null>();
  const opaqueAt = (h: THREE.Intersection) => {
    const o = h.object as THREE.Mesh, mt = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshBasicMaterial;
    if (!mt || (mt.transparent && mt.opacity < .6)) return false;
    const img = mt.map?.image as (CanvasImageSource & { width?: number }) | undefined;
    if (!mt.transparent) return true;
    if (!img || !img.width || !h.uv) return !o.userData.flat;
    let g = grids.get(img);
    if (g === undefined) { try { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, 64, 64); g = x.getImageData(0, 0, 64, 64).data; } catch { g = null; } grids.set(img, g); }
    // (a print with a picture on it may not be read: taken as covering, as a card with a logo does)
    if (!g) return true;
    const u = h.uv.x, v = mt.map!.flipY !== false ? 1 - h.uv.y : h.uv.y;
    return g[(Math.min(63, Math.max(0, Math.floor(v * 64))) * 64 + Math.min(63, Math.max(0, Math.floor(u * 64)))) * 4 + 3] * mt.opacity > 140;
  };
  // what covers a point of a print: the solid thing a ray from the camera meets first in front of it, or null (a print
  // drawn over everything, depthTest off, as a standing label or the held status tag, is never covered)
  const coverAt = (p: Pt, mesh: THREE.Mesh | null): THREE.Object3D | null => {
    if (!mesh) return null;
    const mm = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material | undefined;
    if (mm && mm.depthTest === false) return null;
    ndc.set(p[0] / FW * 2 - 1, 1 - p[1] / FH * 2); ray.setFromCamera(ndc, r.camera);
    const own = ray.intersectObject(mesh, false)[0]; if (!own) return null;
    const first = ray.intersectObject(r.scene, true).find(h => {
      const o = h.object as THREE.Mesh; if (!o.isMesh || o === mesh || o.userData.ink || !seen(o)) return false;
      return opaqueAt(h);
    });
    return first && first.distance < own.distance - 1 ? first.object : null;
  };
  const hidden = (p: Pt, mesh: THREE.Mesh | null) => !!coverAt(p, mesh);
  const pct = (p: Pt) => `x ${Math.round(p[0] / FW * 100)}%, y ${Math.round(p[1] / FH * 100)}%`;
  const out: string[] = [], said = new Set<string>();
  const say = (key: string, line: string) => { if (!said.has(key) && out.length < most) { said.add(key); out.push(line); } };
  // one line for each pair of prints (a stack of cards' outlines through every number on the card behind is one fault)
  const hits = new Map<string, { key: string; words: string[]; line: (n: number, ex: string) => string }>();
  const hit = (key: string, word: string, _p: Pt, line: (n: number, ex: string) => string) => { const h = hits.get(key); if (h) { if (!h.words.includes(word)) h.words.push(word); } else hits.set(key, { key, words: [word], line }); };
  const onFrame = (q: Pt[]) => { const b = boxOf(q); return b[2] > 0 && b[0] < FW && b[3] > 0 && b[1] < FH; };

  for (const w of words) {
    if (!onFrame(w.q)) continue;
    // cut by the frame's edge: part of the word in, part out
    const b = boxOf(w.q), wd = b[2] - b[0], ht = b[3] - b[1];
    const inX = (Math.min(b[2], FW) - Math.max(b[0], 0)) / wd, inY = (Math.min(b[3], FH) - Math.max(b[1], 0)) / ht;
    if ((inX < .95 && inX > .08) || (inY < .95 && inY > .08)) {
      const edge = b[0] < 0 ? 'left' : b[2] > FW ? 'right' : b[1] < 0 ? 'top' : 'bottom', p: Pt = [Math.max(0, Math.min(FW, (b[0] + b[2]) / 2)), Math.max(0, Math.min(FH, (b[1] + b[3]) / 2))];
      if (!hidden([Math.max(1, Math.min(FW - 1, p[0])), Math.max(1, Math.min(FH - 1, p[1]))], w.mesh)) say(`edge|${w.s}|${w.by}`, `"${w.s}" (${w.by}) is cut by the frame's ${edge} edge`);
    }
    // a line through it
    let crossed = false;
    for (const l of lines) {
      if (!through(l, w.q)) continue;
      // looked at where the line meets the word (a long chalk line's print may not reach the word's middle)
      const inner = clipSeg(l.a, l.b, boxOf(w.q)), p: Pt = inner ? [(inner[0][0] + inner[1][0]) / 2, (inner[0][1] + inner[1][1]) / 2] : mid(w.q);
      if (hidden(p, w.mesh) || hidden(p, l.mesh)) continue;
      hit(`line|${w.by}|${l.by}`, w.s, p, (n, ex) => `a line drawn by ${l.by} runs through ${n > 1 ? `${n} of ${w.by}'s words (${ex})` : `"${w.s}" (${w.by}'s word)`} at ${pct(p)}`);
      crossed = true;
      break;
    }
    // a line that starts or ends inside the word, where its glyphs reach (the inset quad lets it pass): an arrow drawn
    // out of its own label's last letter reads as part of it (2026-11-18: "YOU→" read as "YOɄ", "PHONES" ran into its
    // arrow; the creator marked both)
    if (!crossed) {
      const g = grown(w.f, 2);
      for (const l of lines) {
        const ia = inside(l.a, g), ib = inside(l.b, g);
        if (ia === ib) continue;
        const p = ia ? l.a : l.b;
        if (hidden(p, w.mesh) || hidden(p, l.mesh)) continue;
        hit(`touch|${w.by}|${l.by}`, w.s, p, (n, ex) => `a line drawn by ${l.by}${l.canvas === w.canvas ? ' (in the same print)' : ''} starts inside ${n > 1 ? `${n} of ${w.by}'s words (${ex})` : `"${w.s}" (${w.by}'s word)`} at ${pct(p)}: an arrow or leader should start clear of the letters`);
        break;
      }
    }
  }
  for (const h of hits.values()) say(h.key, h.line(h.words.length, h.words.slice(0, 2).map(x => `"${x}"`).join(', ') + (h.words.length > 2 ? ', …' : '')));
  // the same word from one node in one place is one word: a split-flap tile prints its glyph on both halves, each its
  // own print cut by its own mesh
  const same = (a: Seen, b: Seen) => { if (a.s !== b.s || a.by !== b.by) return false; const A = boxOf(a.f), B = boxOf(b.f), o = meet(A, B); return !!o && (o[2] - o[0]) * (o[3] - o[1]) > .7 * Math.min((A[2] - A[0]) * (A[3] - A[1]), (B[2] - B[0]) * (B[3] - B[1])); };
  for (let i = words.length - 1; i > 0; i--) if (words.slice(0, i).some(w => same(w, words[i]))) words.splice(i, 1);
  // two words of one print on one line over each other (numbers streaming along a line, run together)
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const a = words[i], b = words[j]; if (a.canvas !== b.canvas || a.s === b.s) continue;
    const A = boxOf(a.f), B = boxOf(b.f), ha = A[3] - A[1], hb = B[3] - B[1];
    if (Math.abs((A[1] + A[3]) / 2 - (B[1] + B[3]) / 2) > .35 * Math.min(ha, hb)) continue;
    const ov = Math.min(A[2], B[2]) - Math.max(A[0], B[0]); if (ov < -.12 * Math.min(ha, hb)) continue;
    const p: Pt = [(Math.max(A[0], B[0]) + Math.min(A[2], B[2])) / 2, (A[1] + A[3]) / 2];
    if (!onFrame(a.f) || hidden(p, a.mesh)) continue;
    say(`run|${a.by}|${[a.s, b.s].sort().join('|')}`, `"${a.s}" and "${b.s}" (${a.by}'s words) run into each other on one line at ${pct(p)}`);
  }
  // two words over each other, from different prints
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const a = words[i], b = words[j]; if (a.canvas === b.canvas) continue;
    const A = boxOf(a.q), B = boxOf(b.q), o = meet(A, B); if (!o || !onFrame(a.q)) continue;
    const share = ((o[2] - o[0]) * (o[3] - o[1])) / Math.min((A[2] - A[0]) * (A[3] - A[1]), (B[2] - B[0]) * (B[3] - B[1]));
    if (share < .3) continue;
    const p: Pt = [(o[0] + o[2]) / 2, (o[1] + o[3]) / 2];
    if (hidden(p, a.mesh) || hidden(p, b.mesh)) continue;
    say(`over|${a.s}|${b.s}`, a.s === b.s ? `"${a.s}" is printed twice in one place (${a.by}, ${b.by}) at ${pct(p)}` : `"${a.s}" (${a.by}) and "${b.s}" (${b.by}) print over each other at ${pct(p)}`);
  }
  // every word on the frame, not hidden: what a viewer can read there; and the words something of another node covers,
  // looked at in seven places along the word's middle line
  const shown: ShownWord[] = [], covered: CoveredWord[] = [];
  for (const w of words) {
    if (!onFrame(w.f)) continue;
    const a: Pt = [(w.q[0][0] + w.q[3][0]) / 2, (w.q[0][1] + w.q[3][1]) / 2], b: Pt = [(w.q[1][0] + w.q[2][0]) / 2, (w.q[1][1] + w.q[2][1]) / 2];
    const by = new Map<string, number>(), at: Pt[] = [];
    let mine = 0;
    for (let k = 0; k < 7; k++) {
      const u = (2 * k + 1) / 14, p: Pt = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      if (p[0] < 0 || p[0] > FW || p[1] < 0 || p[1] > FH) continue;
      const o = coverAt(p, w.mesh); if (!o) continue;
      const id = ownerOf(o);
      if (id === w.by) { mine++; continue; }
      by.set(id, (by.get(id) ?? 0) + 1); at.push(p);
    }
    const n = [...by.values()].reduce((s, v) => s + v, 0), letters = w.s.replace(/\s/g, '').length;
    if (n + mine >= 7 || (mine >= 4 && n === 0)) { if (n) { const [cover] = [...by].sort((x, y) => y[1] - x[1])[0]; covered.push({ s: w.s, by: w.by, cover, coverType: typeOf.get(cover), all: true, letters, of: letters, at: at[0] }); } continue; }
    if (n) {
      const [cover] = [...by].sort((x, y) => y[1] - x[1])[0], p = at[0];
      covered.push({ s: w.s, by: w.by, cover, coverType: typeOf.get(cover), all: false, letters: Math.max(1, Math.round(n / 7 * letters)), of: letters, at: p });
    }
    const bx = boxOf(w.f);
    shown.push({ s: w.s, box: [Math.round(bx[0]), Math.round(bx[1]), Math.round(bx[2]), Math.round(bx[3])], by: w.by });
  }
  const named = (id: string) => (typeOf.get(id) && typeOf.get(id) !== id ? `${id} (${typeOf.get(id)})` : id);
  for (const c of covered) {
    if (c.all) say(`hid|${c.s}|${c.by}|${c.cover}`, `"${c.s}" (${c.by}) is hidden behind ${named(c.cover)}.`);
    else say(`cover|${c.s}|${c.by}|${c.cover}`, `"${c.s}" (${c.by}) is partly covered by ${named(c.cover)} at ${pct(c.at)}: about ${c.letters} of its ${c.of} letters.`);
  }
  return { crossings: out, words: shown, covered };
}

/** A quad grown by d px every way from its middle (its corners pushed out along their diagonals). */
function grown(q: Pt[], d: number): Pt[] {
  const [cx, cy] = mid(q);
  return q.map(([x, y]) => { const L = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / L * d * 1.4, y + (y - cy) / L * d * 1.4] as Pt; });
}
