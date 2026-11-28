// The Overlap view of a lesson (the Lesson workspace's toolbar, O): what does not fit in the card as the learner has it
// now, marked over the lesson while it stays live. A lesson's picture is two layers: the 3D stage (a few nodes, each a
// whole place) and the player's own pieces over it (a caption, labels, handles, a title block). So who shows in every
// cell of the card comes from both: an id pass of the world with each node told apart into its things (the crane, the
// truck, a drawn tree: what its part put side by side in its root), then the world's lettering (sprites drawn over
// everything) and every piece of the player's laid over that, where each paints. Pink, cross-hatched, named: what is broken (a label on a thing, words across the edge of a
// thing or of the floor, two of the player's pieces on each other, a thing mostly hidden behind another). Pink, hatched
// lightly and not named: a thing partly behind another, as things standing side by side in an isometric picture are.
// Orange: a thing the card's edge cuts. Floors, pads and whatever fills most of the card are the ground: nothing is
// hidden by them or behind them, but words must not run across their edge. A thing standing on or in another (their
// footprints share most of the smaller one's: a module on its truck) hides it as meant. Lines (leaders, dimension
// lines) own nothing. The video's Overlap view (src/mg/overlap-view.ts) is the same idea for a take.
import * as THREE from 'three';
import type { LessonPlayer } from '../lesson/main.ts';
import { OVERLAP_LIMITS, OVERLAP_PAD } from '../mg/overlap.ts';
import type { Renderer3D } from '../mg/render3d.ts';
import { INK, chipper, layMarks, maskSize, owners3d, pack, rgb } from '../mg/view-marks.ts';

const HIDDEN = '#ff3d8b', CUT = '#ff8a1f';
/** The share of a piece of the player's that must lie on a thing for it to count as lying on it. */
const ON_SHARE = 0.2;
/** The share of the smaller of two of the player's pieces that the other must cover. */
const TOUCH_SHARE = 0.02;
/** From this share of a thing behind another it is broken, not just standing behind it. */
const MOSTLY = 0.3;
/** The share of a label's words that must lie off the surface the rest is on for it to count as across an edge. */
const EDGE_SHARE = 0.06;
/** Two things whose footprints share this much of the smaller one's stand on or in each other. */
const STACKED = 0.25;

export interface LessonOverlapReport {
  /** the lesson is at rest (no move playing, no flight): only then is anything judged */
  settled: boolean;
  /** the card, in the page's px: boxes below are in these */
  size: [number, number];
  /**
   * One thing hiding part of another. `of` says what `share` is of: "behind", the hidden one's shape; "front", a label
   * lying on a thing, the label's; "edge", a label's words across the edge of `behind` (a thing, or a node's floor),
   * the words off the surface the rest is on. `minor`: a thing partly behind another, under a third of it.
   */
  hidden: { behind: string; front: string; share: number; of: 'behind' | 'front' | 'edge'; minor?: true; box: [number, number, number, number] }[];
  /** a thing the card's edge cuts: the share of it outside, the edges it crosses */
  cut: { id: string; outside: number; sides: string[]; box: [number, number, number, number] }[];
}

type Kind = 'ground' | 'thing' | 'piece';

/** Whether an object lies flat on the floor: next to no height for its footprint (a pad, a floor, the paper). */
const flatKept = new WeakMap<THREE.Object3D, boolean>();
function flat(o: THREE.Object3D): boolean {
  const had = flatKept.get(o);
  if (had !== undefined) return had;
  const size = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()), is = size.y < 0.03 * Math.max(size.x, size.z);
  flatKept.set(o, is);
  return is;
}

/**
 * A stage's nodes told apart into their things: what a part put side by side in its root (found by going down while a
 * group holds one group). Each of those is a thing by its name (repeats numbered); what lies flat is the node's ground.
 */
function thingsOf(r: Renderer3D): { thing(x: THREE.Object3D, node: string): string | null; split: Set<string>; objOf: Map<string, THREE.Object3D> } {
  const tops = new Map<string, THREE.Object3D>(), named = new Map<THREE.Object3D, string | null>(), split = new Set<string>(), objOf = new Map<string, THREE.Object3D>();
  const nameOf = (o: THREE.Object3D): string => {
    const own = (o.userData.part as string | undefined) || o.name;
    if (own) return own;
    let deep = '';
    o.traverse(x => { if (!deep) deep = (x.userData.part as string | undefined) || x.name; });
    return deep || ((o as THREE.Sprite).isSprite ? 'sprite' : 'piece');
  };
  for (const n of r.shown()) {
    if (n.type === 'camera' || n.type === 'group') continue;
    let c = n.obj;
    while (c.children.length === 1 && (c.children[0] as THREE.Group).isGroup) c = c.children[0];
    if (c.children.length < 2) continue;
    tops.set(n.id, c); split.add(n.id);
    const count = new Map<string, number>();
    for (const k of c.children) {
      const isSprite = (k as THREE.Sprite).isSprite, isLine = !!(k as { isLineSegments2?: boolean; isLine?: boolean }).isLineSegments2 || !!(k as { isLine?: boolean }).isLine;
      if (isLine || (!isSprite && flat(k))) { named.set(k, null); continue; }
      const name = nameOf(k), i = (count.get(name) ?? 0) + 1;
      count.set(name, i);
      const id = `${n.id} → ${name}${i > 1 ? ` ${i}` : ''}`;
      named.set(k, id); objOf.set(id, k);
    }
  }
  return {
    split, objOf,
    thing(x, node) {
      const top = tops.get(node);
      if (!top) return null;
      let p: THREE.Object3D | null = x;
      while (p && p.parent !== top) p = p.parent;
      return p ? named.get(p) ?? null : null;
    },
  };
}

const alphaOf = (colour: string) => { const m = /rgba?\(([^)]+)\)/.exec(colour); if (!m) return colour === 'transparent' ? 0 : 1; const p = m[1].split(/[,/ ]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) * (p[3].endsWith('%') ? 0.01 : 1) : 1; };
const squash = (s: string | null | undefined, n = 26) => { const t = (s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

type Shape = [number, number][];
const shapeOf = (b: DOMRect): Shape => [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]];
interface Piece { name: string; /** where it paints: convex shapes in the page's px */ shapes: Shape[]; /** lettering in the world: the node whose part printed it */ node?: string; /** it has a fill of its own (a panel, a chip): not words laid straight on the picture */ filled: boolean }

/** Where an element of the player's paints: its own box when it has a fill, a border or a picture, and each run of its words. */
function paintRects(root: Element): { rects: DOMRect[]; filled: boolean } {
  const out: DOMRect[] = [];
  let box = 0, words = 0;
  const visit = (e: Element) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.3) return;
    const b = e.getBoundingClientRect();
    // (read to a screen reader only: a 1 px box that clips its words)
    if (b.width <= 2 && b.height <= 2 && cs.overflow !== 'visible') return;
    const border = (['Top', 'Left'] as const).some(s => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none' && alphaOf(cs[`border${s}Color`]) > 0.2);
    // (a gradient alone is a wash over the picture, a vignette, a seam: not a box)
    const painted = alphaOf(cs.backgroundColor) > 0.08 || cs.backgroundImage.includes('url(') || border || e instanceof HTMLImageElement || e instanceof HTMLCanvasElement || e instanceof SVGSVGElement || e instanceof HTMLInputElement;
    if (painted && b.width > 1 && b.height > 1) { out.push(b); box = Math.max(box, b.width * b.height); }
    if (e instanceof SVGElement) return;
    for (const n of e.childNodes) {
      if (n.nodeType === 1) visit(n as Element);
      else if (n.nodeType === 3 && n.textContent?.trim() && alphaOf(cs.color) > 0.2) { const range = document.createRange(); range.selectNodeContents(n); for (const w of range.getClientRects()) { out.push(w); words += w.width * w.height; } }
    }
  };
  visit(root);
  return { rects: out.filter(b => b.width > 0.5 && b.height > 0.5), filled: box > words * 0.8 };
}

/** The player's pieces over the picture, back to front: each thing it lays in the card that is not a layer filling it. */
function piecesOf(card: HTMLElement, R: DOMRect): Piece[] {
  const out: Piece[] = [], count = new Map<string, number>();
  const walk = (e: Element) => {
    for (const c of e.children) {
      if (c instanceof HTMLCanvasElement || c instanceof SVGElement || c instanceof HTMLStyleElement) continue;
      const cs = getComputedStyle(c);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.5) continue;
      const b = c.getBoundingClientRect();
      // a layer (it fills most of the card) or a wrapper with no box of its own: its children are the pieces
      if (cs.display === 'contents' || b.width * b.height > 0.5 * R.width * R.height) { walk(c); continue; }
      const { rects, filled } = paintRects(c);
      if (!rects.length) continue;
      const kind = (typeof c.className === 'string' ? c.className : '').split(/\s+/).find(Boolean) ?? c.tagName.toLowerCase();
      const words = squash(c.getAttribute('aria-label') ?? c.querySelector('h1, h2, h3, h4, .hd-t, .sn, .wordmark, [aria-label]')?.textContent ?? c.querySelector('[aria-label]')?.getAttribute('aria-label') ?? c.textContent);
      const base = words ? `${kind} “${words}”` : kind, i = (count.get(base) ?? 0) + 1;
      count.set(base, i);
      out.push({ name: i > 1 ? `${base} ${i}` : base, shapes: rects.map(shapeOf), filled });
    }
  };
  walk(card);
  return out;
}

/** Where a sprite's picture has ink, in its texture: [u0, v0, u1, v1], v up; the whole of it when it cannot be read. */
const inkKept = new WeakMap<object, [number, number, number, number]>();
function inkBounds(map: THREE.Texture): [number, number, number, number] {
  const img = map.image as (CanvasImageSource & { width: number; height: number }) | undefined, whole: [number, number, number, number] = [0, 0, 1, 1];
  if (!img || !img.width || !img.height) return whole;
  const had = inkKept.get(img);
  if (had) return had;
  let got = whole;
  try {
    const N = 160, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
    const c = cv.getContext('2d', { willReadFrequently: true })!;
    c.drawImage(img, 0, 0, N, N);
    const px = c.getImageData(0, 0, N, N).data;
    let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (px[(y * N + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) got = map.flipY ? [x0 / N, 1 - (y1 + 1) / N, (x1 + 1) / N, 1 - y0 / N] : [x0 / N, y0 / N, (x1 + 1) / N, (y1 + 1) / N];
  } catch { /* a picture from elsewhere: all of it */ }
  inkKept.set(img, got);
  return got;
}

/** Lettering in the world: a sprite drawn over everything (no depth test), whatever stands in front of where it is. */
const isLettering = (sp: THREE.Sprite) => sp.material.depthTest === false && !!sp.material.map && sp.material.opacity >= 0.5 && sp.material.blending !== THREE.AdditiveBlending;

/**
 * The world's lettering as pieces laid on the picture: each sprite's ink, as the quad it draws in (the page's px). One
 * whose ink spreads over more than `most` px² is a picture (a map's names, a chart), not a label: it stays the world's.
 */
function letteringOf(r: Renderer3D, things: ReturnType<typeof thingsOf>, toPage: (p: [number, number]) => [number, number], most: number): { pieces: Piece[]; taken: Set<THREE.Object3D> } {
  const out: Piece[] = [], taken = new Set<THREE.Object3D>(), seen = new Set<THREE.Object3D>(), count = new Map<string, number>(), camQ = r.camera.getWorldQuaternion(new THREE.Quaternion());
  const at = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const n of r.shown()) n.obj.traverse(x => {
    const sp = x as THREE.Sprite;
    if (!sp.isSprite || seen.has(x) || !isLettering(sp)) return;
    seen.add(x);
    for (let p: THREE.Object3D | null = x; p; p = p.parent) if (!p.visible) return;
    const [u0, v0, u1, v1] = inkBounds(sp.material.map!);
    sp.matrixWorld.decompose(at, q, sc);
    const m = new THREE.Matrix4().compose(at, camQ, one).multiply(new THREE.Matrix4().makeRotationZ(sp.material.rotation)).multiply(new THREE.Matrix4().makeScale(sc.x, sc.y, 1)).multiply(new THREE.Matrix4().makeTranslation(0.5 - sp.center.x, 0.5 - sp.center.y, 0));
    const shape: Shape = [];
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
      const w = new THREE.Vector3(u - 0.5, v - 0.5, 0).applyMatrix4(m), p = r.project([w.x, w.y, w.z]);
      if (!p) return;
      shape.push(toPage(p));
    }
    if (Math.abs((shape[1][0] - shape[0][0]) * (shape[3][1] - shape[0][1]) - (shape[1][1] - shape[0][1]) * (shape[3][0] - shape[0][0])) > most) return;
    taken.add(x);
    const of = things.thing(x, n.id), base = of && things.objOf.get(of) === x ? of.replace(/ \d+$/, '') : `${of ?? n.id} → ${sp.name || 'lettering'}`, i = (count.get(base) ?? 0) + 1;
    count.set(base, i);
    out.push({ name: i > 1 ? `${base} ${i}` : base, shapes: [shape], node: n.id, filled: false });
  });
  return { pieces: out, taken };
}

interface Measured { report: LessonOverlapReport; marks: ImageData | null; chips: { text: string; x: number; y: number; colour: string }[]; /** what was told apart in the card, with the share of the card each shows or lies behind in */ seen?: { id: string; kind: Kind; share: number }[] }

/** The card as the learner has it now, measured: what hides what, what the edge cuts, and the marks to lay over it. */
export function measureLessonOverlap(player: LessonPlayer): Measured | null {
  const ui = player.ui, stage = player.stage, state = stage?.drawn;
  if (!ui || !stage || !state) return null;
  const R = ui.stage.getBoundingClientRect();
  if (R.width < 16 || R.height < 16) return null;
  const size: [number, number] = [R.width, R.height], d = player.debug;
  // (moves that loop under a resting step, a truck's visits, are the step as it rests: only a step's own move and a flight count)
  if (d.t !== d.target || (player as unknown as { flight: unknown }).flight) return { report: { settled: false, size, hidden: [], cut: [] }, marks: null, chips: [] };
  const [W, H] = maskSize(size, 840), s = W / R.width, L = OVERLAP_LIMITS;
  const owner = new Uint16Array(W * H), behind = new Uint16Array(W * H), ids: string[] = [], kinds: Kind[] = [];

  // the world: who shows in each cell of the picture and who lies behind, in a margin wider than the picture
  const V = ui.canvas.getBoundingClientRect(), iw = Math.round(V.width * s), ih = Math.round(V.height * s);
  let viewCells = W * H;
  let out3: Uint32Array | null = null, sides3: Uint8Array | null = null, objOf = new Map<string, THREE.Object3D>(), lettering: Piece[] = [];
  if (iw > 8 && ih > 8 && getComputedStyle(ui.canvas).display !== 'none') {
    const ox = Math.round((V.left - R.left) * s), oy = Math.round((V.top - R.top) * s), mx = Math.round(iw * OVERLAP_PAD), my = Math.round(ih * OVERLAP_PAD), pw = iw + 2 * mx, ph = ih + 2 * my;
    viewCells = Math.min(viewCells, iw * ih);
    const things = thingsOf(stage.renderer), { thing, split } = things, [FW, FH] = stage.renderer.framePx;
    objOf = things.objOf;
    const letters = letteringOf(stage.renderer, things, ([x, y]) => [V.left + x / FW * V.width, V.top + y / FH * V.height], 0.06 * R.width * R.height);
    lettering = letters.pieces;
    const got = owners3d(stage.renderer, state, pw, ph, { pad: OVERLAP_PAD, behind: true, thing, sprites: sp => !letters.taken.has(sp), lines: false });
    for (const id of got.ids) { ids.push(id); kinds.push(split.has(id) ? 'ground' : 'thing'); }
    out3 = new Uint32Array(ids.length + 1); sides3 = new Uint8Array(ids.length + 1);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const i = y * pw + x, f = got.owner[i], b = got.behind![i];
      if (!f && !b) continue;
      const side = x < mx ? 1 : x >= mx + iw ? 2 : y < my ? 4 : y >= my + ih ? 8 : 0;
      if (side) { if (f) { out3[f]++; sides3[f] |= side; } if (b) { out3[b]++; sides3[b] |= side; } continue; }
      const cx = x - mx + ox, cy = y - my + oy;
      if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
      owner[cy * W + cx] = f; behind[cy * W + cx] = b;
    }
  }
  const n3 = ids.length;

  // the world's lettering, then the player's pieces over it, back to front, each where it paints; what of one lies past the card's edge
  const pieces = [...lettering, ...piecesOf(ui.stage, R)], pieceOut: { share: number; sides: number }[] = [], under: Map<number, number>[] = [];
  for (const p of pieces) {
    ids.push(p.name); kinds.push('piece');
    const k = ids.length, on = new Map<number, number>();
    under.push(on);
    let all = 0, inside = 0, sides = 0;
    for (const sh of p.shapes) {
      const xs = sh.map(q => q[0]), ys = sh.map(q => q[1]), l = Math.min(...xs), rt = Math.max(...xs), t = Math.min(...ys), bt = Math.max(...ys);
      // (its area by the shoelace; a cell is in it when its middle is on one side of every edge)
      let area = 0;
      for (let e = 0; e < sh.length; e++) { const [ax, ay] = sh[e], [bx, by] = sh[(e + 1) % sh.length]; area += ax * by - bx * ay; }
      const turn = Math.sign(area) || 1;
      all += Math.abs(area) / 2;
      if (l < R.left - 1.5) sides |= 1; if (rt > R.right + 1.5) sides |= 2; if (t < R.top - 1.5) sides |= 4; if (bt > R.bottom + 1.5) sides |= 8;
      const a0 = Math.max(0, Math.floor((l - R.left) * s)), a1 = Math.min(W, Math.ceil((rt - R.left) * s)), b0 = Math.max(0, Math.floor((t - R.top) * s)), b1 = Math.min(H, Math.ceil((bt - R.top) * s));
      for (let y = b0; y < b1; y++) for (let x = a0; x < a1; x++) {
        const mx = R.left + (x + 0.5) / s, my = R.top + (y + 0.5) / s;
        let within = true;
        for (let e = 0; e < sh.length && within; e++) { const [ax, ay] = sh[e], [bx, by] = sh[(e + 1) % sh.length]; within = ((bx - ax) * (my - ay) - (by - ay) * (mx - ax)) * turn >= -0.01; }
        if (!within) continue;
        inside += 1 / (s * s);
        const i = y * W + x, u = owner[i];
        if (u !== k) { on.set(u, (on.get(u) ?? 0) + 1); behind[i] = u; owner[i] = k; }
      }
    }
    pieceOut.push({ share: all ? Math.max(0, 1 - inside / all) : 0, sides });
  }

  // each thing's cells in the card, in front or behind; each pair of one behind another, and where
  const n = ids.length, inF = new Uint32Array(n + 1), x0 = new Int32Array(n + 1).fill(W), y0 = new Int32Array(n + 1).fill(H), x1 = new Int32Array(n + 1).fill(-1), y1 = new Int32Array(n + 1).fill(-1);
  const pairs = new Map<number, { n: number; x0: number; y0: number; x1: number; y1: number }>();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, f = owner[i], b = behind[i];
    if (!f) continue;
    inF[f]++;
    if (x < x0[f]) x0[f] = x; if (x > x1[f]) x1[f] = x; if (y < y0[f]) y0[f] = y; if (y > y1[f]) y1[f] = y;
    if (!b || b === f) continue;
    inF[b]++;
    const key = b * (n + 1) + f, p = pairs.get(key);
    if (!p) pairs.set(key, { n: 1, x0: x, y0: y, x1: x, y1: y });
    else { p.n++; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y; }
  }
  const cells = W * H, least = Math.max(6, Math.round(cells * 0.0004));
  // (a thing that fills most of the picture is its ground, whatever it is called: a photographed scene, a map)
  const judged = (k: number) => kinds[k - 1] !== 'ground' && inF[k] < (k <= n3 ? viewCells : cells) * 0.6;
  const px = (v: number) => v / s, boxOf = (a: number, b: number, e: number, f: number): [number, number, number, number] => [Math.round(px(a)), Math.round(px(b)), Math.round(px(e + 1 - a)), Math.round(px(f + 1 - b))];
  const report: LessonOverlapReport = { settled: true, size, hidden: [], cut: [] }, hiddenKeys = new Map<number, 1 | 2>(), tinted = new Uint8Array(n + 1), cutK = new Uint8Array(n + 1);
  const chips: Measured['chips'] = [], pc = (v: number) => `${Math.round(v * 100)}%`;
  // one thing standing on or in another: their footprints on the floor share most of the smaller one's
  const boxes = new Map<number, THREE.Box3 | null>();
  const boxOfThing = (k: number) => { let b = boxes.get(k); if (b === undefined) { const o = objOf.get(ids[k - 1]); b = o && !(o as THREE.Sprite).isSprite ? new THREE.Box3().setFromObject(o) : null; boxes.set(k, b); } return b; };
  const stacked = (a: number, b: number) => {
    const p = boxOfThing(a), q = boxOfThing(b);
    if (!p || !q || p.isEmpty() || q.isEmpty()) return false;
    const w = Math.min(p.max.x, q.max.x) - Math.max(p.min.x, q.min.x), dp = Math.min(p.max.z, q.max.z) - Math.max(p.min.z, q.min.z);
    const least = Math.min((p.max.x - p.min.x) * (p.max.z - p.min.z), (q.max.x - q.min.x) * (q.max.z - q.min.z));
    return w > 0 && dp > 0 && least > 0 && w * dp >= STACKED * least;
  };
  for (const [key, p] of pairs) {
    const b = Math.floor(key / (n + 1)), f = key % (n + 1);
    if (!judged(b) || !judged(f) || p.n < least) continue;
    const ofBehind = p.n / inF[b], ofFront = p.n / inF[f], kb = kinds[b - 1], kf = kinds[f - 1];
    const lies = kf === 'piece' && kb === 'thing' && ofFront >= ON_SHARE;
    if (!(kb === 'piece' && kf === 'piece' ? Math.max(ofBehind, ofFront) >= TOUCH_SHARE : ofBehind >= L.hiddenMin || lies)) continue;
    if (kb === 'thing' && kf === 'thing' && stacked(b, f)) continue;
    // (a part's own lettering on its own picture, a map's note on the map: printed there)
    const printer = kf === 'piece' ? pieces[f - n3 - 1].node : undefined;
    if (printer && kb === 'thing' && ids[b - 1].startsWith(`${printer} → `) && (objOf.get(ids[b - 1]) as THREE.Sprite | undefined)?.isSprite) continue;
    const of = ofBehind >= L.hiddenMin || !lies ? 'behind' as const : 'front' as const, share = of === 'behind' ? ofBehind : ofFront, minor = kb === 'thing' && kf === 'thing' && ofBehind < MOSTLY;
    hiddenKeys.set(key, minor ? 2 : 1);
    if (!minor) tinted[b] = 1;
    report.hidden.push({ behind: ids[b - 1], front: ids[f - 1], share, of, ...(minor && { minor: true as const }), box: boxOf(p.x0, p.y0, p.x1, p.y1) });
    if (!minor) chips.push({ text: of === 'behind' ? `${ids[b - 1]} behind ${ids[f - 1]} · ${pc(share)}` : `${ids[f - 1]} on ${ids[b - 1]} · ${pc(share)} of it`, x: px(p.x0), y: px(p.y0) - 20, colour: HIDDEN });
  }
  // words laid straight on the picture sit on one surface: the paper, a floor, a thing. Across the edge of one, they are crossed by it.
  const edgeOff = new Int32Array(n + 1).fill(-1);
  for (const [j, p] of pieces.entries()) {
    const k = n3 + j + 1;
    if (p.filled) continue;
    const on = [...under[j]].filter(([u]) => !u || kinds[u - 1] !== 'piece').sort((a, b) => b[1] - a[1]), all = on.reduce((t, [, c]) => t + c, 0);
    if (on.length < 2 || all < least) continue;
    const [main, off] = on, share = (all - main[1]) / all;
    if (share < EDGE_SHARE || off[1] < least / 2) continue;
    // the edge is the thing's, or the floor's: whichever of the two surfaces is not bare paper (the smaller, when neither is)
    const edge = off[0] || main[0], key = edge * (n + 1) + k;
    if (hiddenKeys.get(key) === 1) continue;
    edgeOff[k] = off[0];
    report.hidden.push({ behind: ids[edge - 1], front: p.name, share, of: 'edge', box: boxOf(x0[k], y0[k], x1[k], y1[k]) });
    chips.push({ text: `${p.name} across the edge of ${ids[edge - 1]}`, x: px(x0[k]), y: px(y0[k]) - 20, colour: HIDDEN });
  }
  const sideNames = (m: number) => (['left', 'right', 'top', 'bottom'] as const).filter((_, b) => m & (1 << b));
  for (let k = 1; k <= n; k++) {
    if (!judged(k) || inF[k] < least) continue;
    let outside = 0, sides = 0;
    if (k <= n3) { const o = out3![k]; if (o < least) continue; outside = o / (o + inF[k]); sides = sides3![k]; }
    else { const o = pieceOut[k - n3 - 1]; outside = o.share; sides = o.sides; }
    if (1 - outside >= L.cutShare || !sides) continue;
    cutK[k] = 1;
    report.cut.push({ id: ids[k - 1], outside, sides: sideNames(sides), box: boxOf(x0[k], y0[k], x1[k], y1[k]) });
    chips.push({ text: `${ids[k - 1]} · ${pc(outside)} outside`, x: px(x0[k]), y: px(y0[k]) - 20, colour: CUT });
  }
  report.hidden.sort((p, q) => +!!p.minor - +!!q.minor || q.share - p.share); report.cut.sort((p, q) => q.outside - p.outside);

  const img = new ImageData(W, H), out = new Uint32Array(img.data.buffer), pink = rgb(HIDDEN), orange = rgb(CUT), dark = (v: number[]) => v.map(x => Math.round(x * 0.5));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, f = owner[i];
    if (!f) continue;
    const b = behind[i], key = b ? b * (n + 1) + f : -1;
    const edgeOf = (v: Uint16Array, k: number) => (x > 0 && v[i - 1] !== k) || (x < W - 1 && v[i + 1] !== k) || (y > 0 && v[i - W] !== k) || (y < H - 1 && v[i + W] !== k);
    const how = hiddenKeys.get(key);
    if (how === 1 || (edgeOff[f] >= 0 && b === edgeOff[f])) out[i] = edgeOf(behind, b) || edgeOf(owner, f) ? pack(dark(pink), 255) : pack(pink, (x + y) % 7 < 2 || (x - y + 8192) % 7 < 2 ? 240 : 120);
    else if (how === 2) out[i] = pack(pink, (x + y) % 7 < 2 ? 150 : 36);
    else if (cutK[f]) out[i] = edgeOf(owner, f) ? pack(dark(orange), 255) : pack(orange, 110);
    else if (tinted[f]) out[i] = edgeOf(owner, f) ? pack(dark(pink), 230) : pack(pink, 56);
  }
  return { report, marks: img, chips, seen: ids.map((id, i) => ({ id, kind: kinds[i], share: inF[i + 1] / cells })).filter(x => x.share > 0) };
}

/**
 * The marks laid on a canvas that lies over the card (its transform in the card's px), and what they mark. Nothing is
 * judged while the lesson moves: the canvas is left clear but for a line saying so.
 */
export function paintLessonOverlap(c: CanvasRenderingContext2D, player: LessonPlayer): LessonOverlapReport | null {
  const m = measureLessonOverlap(player);
  if (!m) return null;
  const frame = m.report.size, rep = m.report, chip = chipper(c, frame), count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  if (m.marks) layMarks(c, frame, m.marks);
  const broken = rep.hidden.filter(h => !h.minor).length, minor = rep.hidden.length - broken;
  const head = !rep.settled ? 'Moving: nothing is judged until the lesson rests'
    : `${broken ? count(broken, 'overlap', 'overlaps') : 'Nothing overlaps'}${minor ? ` · ${minor} partly behind another` : ''} · ${rep.cut.length ? `${rep.cut.length} cut by the edge` : 'nothing cut by the edge'}`;
  // (top right: a lesson's caption and its way back sit top left, its panels along the bottom)
  chip(head, frame[0], 10, 'rgba(12,13,16,.82)', '#f1f2f4', 13);
  for (const k of m.chips.filter(x => x.colour === CUT).slice(0, 12)) chip(k.text, k.x, k.y, CUT, INK, 11);
  for (const k of m.chips.filter(x => x.colour === HIDDEN).slice(0, 14)) chip(k.text, k.x, k.y, HIDDEN, INK, 11);
  return rep;
}

/** A lesson's overlaps in words, for an agent that reads them beside the picture: places in percent of the card. */
export function lessonOverlapText(rep: LessonOverlapReport): string {
  if (!rep.settled) return 'The lesson was moving: nothing judged.';
  const [FW, FH] = rep.size, pc = (v: number) => `${Math.round(v * 100)}%`, at = (b: [number, number, number, number]) => `x ${Math.round(b[0] / FW * 100)}–${Math.round((b[0] + b[2]) / FW * 100)}%, y ${Math.round(b[1] / FH * 100)}–${Math.round((b[1] + b[3]) / FH * 100)}%`;
  const lines: string[] = [];
  const say = (h: LessonOverlapReport['hidden'][number]) => (h.of === 'behind' ? `${h.behind} is ${pc(h.share)} hidden behind ${h.front}` : h.of === 'front' ? `${h.front} lies on ${h.behind} (${pc(h.share)} of it)` : `${h.front} runs across the edge of ${h.behind} (${pc(h.share)} of its words off the surface the rest is on)`) + ` (${at(h.box)})`;
  const broken = rep.hidden.filter(h => !h.minor), minor = rep.hidden.filter(h => h.minor);
  lines.push(broken.length ? `Overlaps: ${broken.slice(0, 16).map(say).join('; ')}${broken.length > 16 ? `; and ${broken.length - 16} more` : ''}.` : 'Nothing lies on another thing, across an edge, or mostly behind another.');
  if (minor.length) lines.push(`Partly behind another (under a third, as things side by side in this view are): ${minor.slice(0, 10).map(say).join('; ')}${minor.length > 10 ? `; and ${minor.length - 10} more` : ''}.`);
  lines.push(rep.cut.length ? `Cut by the card's edge: ${rep.cut.slice(0, 12).map(k => `${k.id}, ${pc(k.outside)} of it past the ${k.sides.join(' and ')} edge`).join('; ')}${rep.cut.length > 12 ? `; and ${rep.cut.length - 12} more` : ''}.` : 'Nothing is cut by the card\'s edge.');
  return lines.join('\n');
}
