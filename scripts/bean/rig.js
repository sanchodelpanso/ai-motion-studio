// The bean rig: a 3D character rendered flat (unlit), framed like the Gemini
// reference, with the shot's set (boxes, a stack, a carried prop, a label).
// Motion comes as targets — root, facing, lean, feet, hands — from a generated
// clip (Kimodo, kimodo_gen.py) or, with none, a procedural stand-in; the rig
// turns any such targets into the drawing.
//
//   const bean = createBean(canvas, { zoom, cx, cy, yaw, follow });
//   bean.loadShot(shotDoc, takeClip | null); bean.renderAt(t);
//
// Used by the look-test page (bean.js), the one-file player (player.js) and the
// app's character editor (src/character/).
import * as THREE from 'three';

const INK = 0x2f383f, PAPER = 0xecebe5, LINE = 0x3b3c3a, GOLD = 0xe6b44c;
// Proportions measured off the reference where its bean stands 244 px tall
// (1 px = 2.95/720 units): a 175 px body on 70 px of leg, limbs 7 px thick.
const PX = 2.95 / 720;
const BODY_H = 175 * PX, HIP_Y = 70 * PX;   // body height; its bottom's height when standing
const HIP_X = 0.066, HIP_IN = 0.035;          // legs leave the body's underside, 32 px apart
const LEG = (HIP_Y + HIP_IN - 0.02) / 0.985;   // hip joint to ankle: nearly straight when standing
const ARM = 0.33, SH_S = 0.56;                 // shoulders at the waist, 56% up the body
const LIMB_LEG = 0.0145, LIMB_ARM = 0.014;
const VIEW_H = 3.5, ASPECT = 16 / 9;
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// stage units a generated person's metre of travel becomes (kimodo_gen.py's BEAN_PER_METRE)
export const TRAVEL_PER_METRE = 0.44;
export const SEGMENT_HOLD = 1.0;

/**
 * A bean stage on `canvas`. opts: zoom (a close-up of the shot's frame), cx / cy
 * (frame centre, stage units), yaw (degrees: how a clip is turned on the stage),
 * follow (the camera follows the bean), pixelRatio, preserve (keep the drawing
 * buffer, for reading pixels back).
 */
export function createBean(canvas, opts = {}) {
// a stencil: bodies mark it, so an arm's paper outline shows only over a body (drawLimb)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, preserveDrawingBuffer: !!opts.preserve });
renderer.setPixelRatio(opts.pixelRatio ?? 2);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(PAPER);
const ZOOM = opts.zoom ?? 1;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
// One 3D stage, two ways to see it. The shot's camera (flat, orthographic) also
// draws the FLAT layer: its 2D look's devices (paper outlines on arms, the ground
// line, contact shadows). The 3D view (attachFree) draws ROUND instead: a floor
// grid and the shot's frame, with the bodies lit so their form and depth read.
const FLAT = 1, ROUND = 2;
cam.layers.enable(FLAT);
// the actors' ink materials: lit in the 3D view, flat in the shot
const SHADE = new Set();
// The shot's framing: view height in stage units, centre x, ground line as a
// fraction of the frame height from the top (87.6% down, as in the reference).
// An editor may look at the stage another way (setView); the frame stays the shot's.
let frame = { viewH: VIEW_H, cx: 0, groundAt: 0.876, pitch: 0 }, view = null;
// The shot's camera may look down a little (camera.pitch, degrees) so a floor shows
// its depth. Its height is stretched by 1/cos(pitch) so the actors' plane (z = 0)
// keeps its size: a point shows on the screen, in stage units, at y - z * TILT.
// Positions the editor and the readouts (rig()) give are those screen ones.
let TILT = 0, shown = { cx: 0, cy: 0, viewH: VIEW_H };
const aspect = () => { const w = canvas.clientWidth, h = canvas.clientHeight; return w > 0 && h > 0 ? w / h : ASPECT; };
const frameRect = () => {
  const cy = (frame.groundAt - 0.5) * frame.viewH, hw = frame.viewH * ASPECT / 2;
  return { x0: frame.cx - hw, x1: frame.cx + hw, y0: cy - frame.viewH / 2, y1: cy + frame.viewH / 2 };
};
function applyView() {
  const v = view ?? { viewH: frame.viewH / ZOOM, cx: opts.cx ?? frame.cx, cy: opts.cy ?? (frame.groundAt - 0.5) * frame.viewH };
  const a = aspect(), p = frame.pitch, cp = Math.cos(p);
  Object.assign(cam, { left: -v.viewH * a / 2, right: v.viewH * a / 2, top: v.viewH * cp / 2, bottom: -v.viewH * cp / 2 });
  cam.updateProjectionMatrix();
  cam.position.set(v.cx, v.cy + 10 * Math.sin(p), 10 * cp);
  cam.lookAt(v.cx, v.cy, 0);
  cam.updateMatrixWorld();
  shown = { cx: v.cx, cy: v.cy, viewH: v.viewH };
}
function frameView(viewH, cx, groundAt = 0.876, pitchDeg = 0) {
  frame = { viewH, cx, groundAt, pitch: pitchDeg * Math.PI / 180 };
  TILT = Math.tan(frame.pitch);
  ground.scale.x = viewH / VIEW_H;
  ground.position.x = cx;
  applyView();
}

const white = new THREE.MeshBasicMaterial({ color: 0xf6f5f1 });

// ---------- set: ground line, contact shadow, boxes ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(VIEW_H * ASPECT * 0.92, 0.009), new THREE.MeshBasicMaterial({ color: LINE }));
ground.position.set(0, 0, -1);
ground.layers.set(FLAT);
scene.add(ground);
applyView();

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const shadowTex = canvasTex(256, 64, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(60,58,52,0.30)');
  r.addColorStop(0.6, 'rgba(60,58,52,0.12)');
  r.addColorStop(1, 'rgba(60,58,52,0)');
  g.setTransform(1, 0, 0, h / w, 0, 0);
  g.fillStyle = r;
  g.fillRect(0, 0, w, w);
});

function boxTex(i, lit) {
  return canvasTex(256, 256, (g, w) => {
    const p = 14, rr = 26;
    g.clearRect(0, 0, w, w);
    g.beginPath();
    g.roundRect(p, p, w - 2 * p, w - 2 * p, rr);
    g.fillStyle = lit ? '#e6b44c' : '#f3f1eb';
    g.fill();
    // a soft lower band, like the reference's paper boxes
    g.save(); g.clip();
    g.fillStyle = lit ? 'rgba(170,110,20,0.18)' : 'rgba(80,80,70,0.07)';
    g.fillRect(p, w * 0.72, w, w);
    g.restore();
    g.lineWidth = 9;
    g.strokeStyle = '#3b3c3a';
    g.stroke();
    g.fillStyle = '#3b3c3a';
    g.font = '500 92px ui-monospace, Menlo, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`[${i}]`, w / 2, w / 2 + 4);
  });
}
// A printed card's solid: a block behind its front, a little inside its rounded
// edge (looking straight on, the card hides it); its faces toned, its colour the material's
function solidBehind(card, w, h, d, color) {
  const geo = new THREE.BoxGeometry(w, h, d), ks = [0.85, 0.85, 1, 0.75, 0.95, 0.9], col = new Float32Array(geo.attributes.position.count * 3);
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) col.fill(ks[f], (f * 4 + v) * 3, (f * 4 + v) * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, vertexColors: true }));
  m.position.z = -d / 2 - 0.002;
  card.add(m);
  return m;
}
const BOX = 0.36, BOX_GAP = 0.47, BOX_X0 = -0.75;
const boxes = [];
const litBox = (b, lit) => { b.material.map = lit ? b.userData.lit : b.userData.plain; b.userData.solid.material.color.set(lit ? '#e6b44c' : '#f3f1eb'); };
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(BOX, BOX), new THREE.MeshBasicMaterial({ map: boxTex(i, false), transparent: true }));
  m.userData = { plain: m.material.map, lit: boxTex(i, true), base: 1, solid: solidBehind(m, BOX * 0.8, BOX * 0.8, BOX * 0.8, '#f3f1eb') };
  m.position.set(BOX_X0 + i * BOX_GAP, BOX / 2 - 0.004, -0.5);
  scene.add(m);
  boxes.push(m);
}
// size = the drawn box's outer width (its stroke's outer edge spans 237 of the
// texture's 256 px); the box stands on the ground line
function layoutBoxes({ x0, gap, size }) {
  const plane = size * 256 / 237;
  boxes.forEach((m, i) => {
    m.userData.base = plane / BOX;
    m.scale.setScalar(m.userData.base);
    m.position.set(x0 + i * gap, plane / 2 - plane * 9.5 / 256, -0.5);
  });
}

// slabs: a rounded plank with a dark outline and a soft lower band, like the
// reference's stack; size = outer width and height in stage units
const SLAB_FILL = { white: ['#f1efe8', 'rgba(80,80,70,0.08)'], blue: ['#5779a8', 'rgba(20,40,80,0.16)'], gold: ['#daaa5f', 'rgba(150,90,10,0.16)'] };
const slabTexs = {};
function slabTex(color) {
  return slabTexs[color] ??= canvasTex(512, 147, (g, w, h) => {
    const [fill, band] = SLAB_FILL[color] ?? SLAB_FILL.white;
    g.beginPath();
    g.roundRect(5.5, 5.5, w - 11, h - 11, 14);
    g.fillStyle = fill;
    g.fill();
    g.save(); g.clip();
    g.fillStyle = band;
    g.fillRect(0, h * 0.62, w, h);
    g.restore();
    g.lineWidth = 9;
    g.strokeStyle = '#3b3c3a';
    g.stroke();
  });
}
function makeSlab(color, [w, h]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: slabTex(color), transparent: true }));
  solidBehind(m, w * 0.94, h * 0.8, 0.15, (SLAB_FILL[color] ?? SLAB_FILL.white)[0]);
  scene.add(m);
  return m;
}
let STACK = null;
function layoutStack(st) {
  const [w, h] = st.slab;
  // alternate slabs sit a little left and right, the bottom one to the left
  const at = i => new THREE.Vector3(st.x + (i % 2 ? 1 : -1) * st.stagger, h / 2 + i * h, -0.5);
  const slabs = st.colors.map((c, i) => { const m = makeSlab(c, st.slab); m.position.copy(at(i)); return m; });
  STACK = { ...st, slabs, at };
}

// a hand-lettered label with a curved arrow, e.g. PUSH over the stack
function labelTex(text) {
  return canvasTex(512, 256, (g, w, h) => {
    g.strokeStyle = g.fillStyle = '#3b3c3a';
    g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath();
    g.arc(w * 0.56, h * 0.98, w * 0.36, Math.PI * 1.13, Math.PI * 1.72);
    g.stroke();
    // arrowhead at the arc's right end
    const a = Math.PI * 1.72, ex = w * 0.56 + Math.cos(a) * w * 0.36, ey = h * 0.98 + Math.sin(a) * w * 0.36;
    const tx = -Math.sin(a), ty = Math.cos(a);
    g.beginPath();
    g.moveTo(ex - tx * 26 - ty * 16, ey - ty * 26 + tx * 16); g.lineTo(ex, ey); g.lineTo(ex - tx * 26 + ty * 16, ey - ty * 26 - tx * 16);
    g.stroke();
    g.save();
    g.translate(w * 0.27, h * 0.4); g.rotate(-0.5);
    g.font = '600 54px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 0, 0);
    g.restore();
  });
}
const label = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
label.visible = false;
scene.add(label);

// a box lighting up: it pops, a ring opens and short rays fan out above it
const goldLine = () => new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, depthWrite: false });
const burst = new THREE.Group();
const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 64), goldLine());
burst.add(ring);
const rays = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), goldLine()); burst.add(m); return m; });
burst.visible = false;
scene.add(burst);
function lightBox(i, age) {
  const b = boxes[i];
  const lit = age >= 0;
  litBox(b, lit);
  b.scale.setScalar(b.userData.base * (lit ? 1 + 0.1 * Math.max(0, 1 - age / 0.22) : 1));
  burst.visible = lit && age < 0.9;
  if (!burst.visible) return;
  const size = b.userData.base * BOX * 237 / 256, u = age / 0.9;
  burst.position.set(b.position.x, b.position.y, -0.45);
  const r = size * (0.62 + 0.22 * Math.sqrt(u));
  ring.scale.setScalar(r);
  ring.material.opacity = 0.9 * (1 - u);
  ring.geometry.dispose();
  ring.geometry = new THREE.RingGeometry(1 - 0.008 / r, 1, 64);
  rays.forEach((m, k) => {
    const ang = Math.PI * (0.18 + 0.64 * k / (rays.length - 1));
    const len = size * 0.2 * (1 - 0.4 * u), at = r + size * 0.08 + size * 0.25 * u + len / 2;
    m.position.set(Math.cos(ang) * at, Math.sin(ang) * at, 0);
    m.rotation.z = ang;
    m.scale.set(len, 0.011, 1);
    m.material.opacity = 1 - u * u;
  });
}

// ---------- an actor: a bean of its own look, size and take ----------
// look: { id, color, scale, z, eyes, screen, hair, lead, clamp }. An actor draws
// in its own units (a group scaled by look.scale): the stage's over its scale.
// Its part of the shot (motion, path, pins: DOC) and its take come with the shot.
function makeActor(look = {}) {
const K = look.scale ?? 1;
const group = new THREE.Group();
group.scale.setScalar(K);
group.position.z = look.z ?? 0;
scene.add(group);
// how much higher a point at depth z (the actor's units) sits than it shows on a tilted camera
const lift = zl => (zl * K + group.position.z) * TILT / K;
const ink = new THREE.MeshBasicMaterial({ color: look.color ?? INK });
// the body and its hair mark the stencil where they are drawn (an arm's outline shows only there)
const marks = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp };
const inkBody = new THREE.MeshBasicMaterial({ color: look.color ?? INK, ...marks });
SHADE.add(ink).add(inkBody);
const eyeMat = look.eyes ? new THREE.MeshBasicMaterial({ color: look.eyes }) : white;
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.06), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
shadow.position.set(0, 0.004, -0.9);
shadow.layers.set(FLAT);
group.add(shadow);
let DOC = {};

// ---------- the bean ----------
// Body: a lathe through the reference's outline, traced off two near-front
// frames (2.9 s and 5.0 s): [px below the top, half-width in px] of the 175 px
// body. A round head 69 px wide, a waist of 60, a belly of 74, a round bottom.
const OUTLINE_PX = [
  [0, 0], [0.5, 6], [4, 17], [8, 22.5], [12, 26], [16, 29], [20, 31], [24, 33], [28, 34], [34, 34.3],
  [42, 34], [48, 32.8], [56, 31.3], [64, 30.3], [72, 29.8], [82, 29.8], [90, 30.4], [98, 31.6], [106, 33.1],
  [114, 34.7], [122, 36], [130, 36.8], [137, 37], [144, 36.3], [150, 34.5], [155, 32], [159, 29], [163, 25.5],
  [167, 20.5], [171, 15], [174, 8], [175, 0],
];
// bottom to top, as the lathe wants it
const outline = new THREE.SplineCurve(OUTLINE_PX.slice().reverse().map(([d, w]) => new THREE.Vector2(w * PX, (175 - d) * PX))).getPoints(160);
const HALF = outline.map(p => [p.y / BODY_H, Math.max(p.x, 1e-4)]).sort((a, b) => a[0] - b[0]);
// half-width at a height s (0 bottom .. 1 top)
function bodyHalfWidth(s) {
  let i = 1;
  while (i < HALF.length - 1 && HALF[i][0] < s) i++;
  const [s0, w0] = HALF[i - 1], [s1, w1] = HALF[i];
  return w0 + (w1 - w0) * Math.min(1, Math.max(0, (s - s0) / ((s1 - s0) || 1)));
}
// Seen side-on the head sits 4-5 px ahead of the waist: the back runs straight
// down and the front dips in at the waist, which makes it a bean, not a pill
const fwd = s => 0.018 * ss(0.55, 0.85, s);
const bodyGeo = new THREE.LatheGeometry(outline.map(p => new THREE.Vector2(Math.max(p.x, 1e-4), p.y)), 72);
{
  const p = bodyGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + fwd(p.getY(i) / BODY_H));
}
// The body group turns with the way the motion heads, limbs and all (one rigid
// 3D frame); only the flat render's face is turned toward the camera (placeEyes)
const body = new THREE.Group();
body.add(new THREE.Mesh(bodyGeo, inkBody));
group.add(body);
// a point on the body's surface at height s and azimuth az (0 = straight ahead)
const surface = (s, az, out = 0) => {
  const r = bodyHalfWidth(s) + out;
  return new THREE.Vector3(r * Math.sin(az), s * BODY_H, fwd(s) + r * Math.cos(az));
};

// eyes: white ovals, 7 x 11 px, 19 px apart, 40 px below the top, as measured.
// Each eye lies on the surface: pushed out a little and tilted with the
// surface's slope, so its lower half does not sink into the narrowing top.
const EYE_S = 0.77, EYE_AZ = 0.30, EYE_W = 3.5 * PX, EYE_H = 5.5 * PX;
const eyeGeo = new THREE.CircleGeometry(1, 32);
const eyeTilt = -Math.atan((bodyHalfWidth(EYE_S + 0.01) - bodyHalfWidth(EYE_S - 0.01)) / (0.02 * BODY_H));
// Two faces: the shot's flat render turns its face toward the camera (a look, as the
// reference's bean shows its face walking sideways); the 3D view's faces the way the body does.
const mkEyes = layer => [-1, 1].map(() => {
  const e = new THREE.Mesh(eyeGeo, eyeMat);
  e.rotation.order = 'YXZ';
  e.scale.set(EYE_W, EYE_H, 1);
  e.layers.set(layer);
  body.add(e);
  return e;
});
const faces = [{ eyes: mkEyes(FLAT), layer: FLAT }, { eyes: mkEyes(ROUND), layer: ROUND }];
// a look's extras: a screen for a face (eyes glow on it), a puff of hair on the head
if (look.screen) {
  const mat = new THREE.MeshBasicMaterial({ color: look.screen });
  for (const f of faces) { f.screen = new THREE.Mesh(eyeGeo, mat); f.screen.rotation.order = 'YXZ'; f.screen.layers.set(f.layer); body.add(f.screen); }
}
const hair = look.hair ? new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: look.hair, ...marks })) : null;
if (hair) { SHADE.add(hair.material); hair.scale.set(0.175, 0.12, 0.16); hair.position.set(0, BODY_H * 0.93, 0.004); body.add(hair); }
function placeEyes(faceAz, blink) {
  for (const f of faces) {
    const a0 = f.layer === FLAT ? faceAz : 0;
    if (f.screen) {
      f.screen.position.copy(surface(EYE_S - 0.035, a0, 0.003));
      f.screen.rotation.set(eyeTilt, a0, 0);
      f.screen.scale.set(0.1, 0.072, 1);
    }
    f.eyes.forEach((e, i) => {
      const az = a0 + (i ? 1 : -1) * EYE_AZ;
      e.position.copy(surface(EYE_S, az, 0.006));
      e.rotation.set(eyeTilt, az, 0);
      e.scale.y = EYE_H * (1 - 0.92 * blink);
    });
  }
}

// mitten hands, 15 px across with the thumb; feet 26 px long and flat
const handGeo = new THREE.SphereGeometry(1, 20, 14);
const fingerGeo = new THREE.CapsuleGeometry(0.0075, 0.038, 4, 8);
const thumbGeo = new THREE.CapsuleGeometry(0.008, 0.012, 4, 8);
const HAND = 1.3;
function makeHand() {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(handGeo, ink); palm.scale.set(0.021, 0.019, 0.016); g.add(palm);
  const thumb = new THREE.Mesh(thumbGeo, ink); thumb.position.set(0, 0.014, 0.004); thumb.rotation.z = 0.5; g.add(thumb);
  const finger = new THREE.Mesh(fingerGeo, ink); finger.rotation.z = -Math.PI / 2; g.add(finger);
  g.userData.finger = finger;
  // after the arm outlines, as the arms are
  g.traverse(o => { if (o.isMesh) o.renderOrder = 2; });
  g.scale.setScalar(HAND);
  group.add(g);
  return g;
}
const hands = { L: makeHand(), R: makeHand() };
const FOOT = [0.054, 0.0165, 0.026];
const feet = { L: new THREE.Mesh(handGeo, ink), R: new THREE.Mesh(handGeo, ink) };
for (const f of Object.values(feet)) { f.scale.set(...FOOT); group.add(f); }

// limbs: rubber-hose tubes along a smooth curve through hip/knee/ankle or shoulder/elbow/wrist
// An arm crossing in front of the body gets a thin paper-coloured outline, as
// in the reference, so dark on dark still reads: a slightly fatter tube drawn
// after the body and before the arm, writing no depth, and only where a body
// marked the stencil (over a set's wall or floor it would show as a white rim).
const halo = new THREE.MeshBasicMaterial({ color: PAPER, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
const limbs = {};
function drawLimb(key, pts, radius, edge = 0) {
  const old = limbs[key];
  if (old) { group.remove(old); old.geometry.dispose(); }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8), ink);
  group.add(m);
  limbs[key] = m;
  if (edge) {
    const oldH = limbs[key + 'H'];
    if (oldH) { group.remove(oldH); oldH.geometry.dispose(); }
    // set back by its own thickness (the camera looks along z, so it stays where it
    // is on screen): it shows only where the arm is clearly in front of the body,
    // not where the arm leaves it at the shoulder, which would read as a seam
    const h = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius + edge, 8), halo);
    h.position.z = -(radius + edge + 0.004);
    h.layers.set(FLAT);
    h.renderOrder = 1;
    m.renderOrder = 2;
    group.add(h);
    limbs[key + 'H'] = h;
  }
  // round caps where the tube starts and ends
  for (const [i, p] of [[0, pts[0]], [1, pts[pts.length - 1]]]) {
    const capKey = key + i;
    if (!limbs[capKey]) { limbs[capKey] = new THREE.Mesh(handGeo, ink); limbs[capKey].scale.setScalar(radius); group.add(limbs[capKey]); }
    limbs[capKey].position.copy(p);
    limbs[capKey].renderOrder = edge ? 2 : 0;
  }
}

// two-bone IK: the middle joint, bending toward `pole`
const _d = new THREE.Vector3(), _p = new THREE.Vector3();
function ik2(root, target, l1, l2, pole) {
  _d.subVectors(target, root);
  const d = Math.min(_d.length(), (l1 + l2) * 0.999);
  _d.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  return root.clone().addScaledVector(_d, a).addScaledVector(_p, h);
}

// ---------- the rig: targets -> drawing ----------
// pose = { root: Vector3 (ground point under the hips), yaw, lean, roll?, hipLift,
//          feet: {L,R: Vector3 ankle}, point: {L,R: 0..1}, blink,
//          hands: {L,R: Vector3 wrist} or handsRel: {L,R: [forward, left, up] from the shoulder}
//          or handsOff: {L,R: Vector3 from the shoulder, stage axes}, elbowOff?: {L,R: Vector3 pole},
//          kneePole?: {L,R: Vector3}, elbowRel?: {L,R: [forward, left, up] pole}, footYaw?: {L,R} }
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
// pose.heading: the way the body faces (the clip's own facing); pose.yaw: the way
// the face is shown in the shot's flat render, cheated toward the camera. The
// body is one rigid 3D frame: it leans and bends in its heading, its hips and
// shoulders are at its sides, its feet point where it heads. Only the flat
// render's eyes turn by the cheat (placeEyes).
// where the last drawn pose put the shoulders, wrists and ankles (the editor's handles)
const reached = { shoulder: {}, wrist: {}, ankle: {} };
function applyPose(pose) {
  const hd = pose.heading ?? pose.yaw, faceAz = pose.yaw - hd;
  const facing = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
  const side = new THREE.Vector3().crossVectors(UP, facing); // character's left
  const hF = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)), hS = new THREE.Vector3().crossVectors(UP, hF);

  body.position.set(pose.root.x, HIP_Y + pose.hipLift, pose.root.z);
  body.quaternion.setFromAxisAngle(hS, pose.lean)
    .multiply(_q.setFromAxisAngle(hF, pose.roll ?? 0))
    .multiply(_q.setFromAxisAngle(UP, hd));
  body.updateMatrixWorld(true);
  placeEyes(faceAz, pose.blink);
  // a point on the body in the actor's units (the group's space, where limbs, hands
  // and feet are drawn): the world's would carry the actor's scale twice
  body.updateMatrix();
  const onBody = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(body.matrix);

  // the contact shadow lies on the floor a tilted camera shows; looking straight on, it stands behind the feet
  if (TILT > 0.01) { shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 5; shadow.position.set(pose.root.x, 0.004, pose.root.z); }
  else { shadow.rotation.x = 0; shadow.scale.y = 1; shadow.position.set(pose.root.x, 0.004, -0.9); }

  for (const [k, sgn] of [['L', 1], ['R', -1]]) {
    // legs from under the body; a short rubber-hose leg stretches straight
    // rather than leave its foot behind
    const hip = onBody(sgn * HIP_X, HIP_IN, 0);
    const ankle = pose.feet[k];
    reached.ankle[k] = ankle.clone();
    const legL = Math.max(LEG, hip.distanceTo(ankle) / 0.995);
    const knee = ik2(hip, ankle, legL * 0.5, legL * 0.5, pose.kneePole?.[k] ?? facing);
    drawLimb('leg' + k, [hip, knee, ankle], LIMB_LEG);
    // the ankle sits over the foot's back quarter
    const fy = pose.footYaw?.[k] ?? hd;
    feet[k].position.copy(ankle).add(new THREE.Vector3(Math.sin(fy), 0, Math.cos(fy)).multiplyScalar(FOOT[0] * 0.5));
    feet[k].position.y = Math.max(ankle.y - 0.004, FOOT[1]);
    feet[k].rotation.y = fy - Math.PI / 2;

    // arms from the body's sides, at the waist
    const shoulder = onBody(sgn * bodyHalfWidth(SH_S) * 0.85, SH_S * BODY_H, -0.01);
    reached.shoulder[k] = shoulder.clone();
    const rel = v => facing.clone().multiplyScalar(v[0]).addScaledVector(side, v[1]).addScaledVector(UP, v[2]);
    let wrist = pose.handsOff ? shoulder.clone().add(pose.handsOff[k])
      : pose.handsRel ? shoulder.clone().add(rel(pose.handsRel[k])) : pose.hands[k];
    const elbowPole = pose.elbowOff ? pose.elbowOff[k] : pose.elbowRel ? rel(pose.elbowRel[k])
      : facing.clone().multiplyScalar(-1).addScaledVector(side, sgn * 0.6).add(new THREE.Vector3(0, -0.4, 0));
    // aim: swing the arm's direction toward a target and stretch it, rubber-hose
    // style, up to `stretch` arm lengths, stopping `short` before the target
    let armL = ARM;
    const aim = pose.aim?.[k];
    if (aim && aim.w > 0) {
      const off = wrist.clone().sub(shoulder), l0 = off.length();
      const to = aim.at.clone().sub(shoulder), dist = to.length();
      const turn = new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(),
        new THREE.Quaternion().setFromUnitVectors(off.normalize(), to.normalize()), aim.w);
      const len = l0 + (Math.min(dist - aim.short, ARM * aim.stretch) - l0) * aim.w;
      wrist = shoulder.clone().addScaledVector(off.applyQuaternion(turn), len);
      armL = Math.max(ARM, len / 0.985);
      pose.point[k] = Math.max(pose.point[k], aim.w);
    }
    // reach: pull the wrist onto a point (a held prop's grip), stretching as needed
    (pose.free ??= {})[k] = wrist.clone();
    const reach = pose.reach?.[k];
    if (reach && reach.w > 0) {
      wrist = wrist.clone().lerp(reach.to, reach.w);
      armL = Math.max(armL, wrist.distanceTo(shoulder) / 0.985);
    }
    // an arm holding a prop bends with its elbow down, whatever the clip's arm did
    const pole = reach?.w > 0 ? elbowPole.clone().lerp(side.clone().multiplyScalar(sgn * 0.3).add(new THREE.Vector3(0, -1, 0)), reach.w) : elbowPole;
    const elbow = ik2(shoulder, wrist, armL * 0.5, armL * 0.5, pole);
    reached.wrist[k] = wrist.clone();
    drawLimb('arm' + k, [shoulder, elbow, wrist], LIMB_ARM, 2 * PX);

    // hand: palm at the wrist, turned along the forearm; the finger slides out to point
    const hand = hands[k];
    const fore = wrist.clone().sub(elbow).normalize();
    hand.position.copy(wrist).addScaledVector(fore, 0.012 * HAND);
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), fore);
    const f = hand.userData.finger;
    f.visible = pose.point[k] > 0.02;
    f.position.set(0.02 + 0.02 * pose.point[k], 0.002, 0);
    f.scale.set(1, Math.max(0.05, pose.point[k]), 1);
  }
}

// ---------- procedural motion (stand-in for a motion model) ----------
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const easeOutBack = x => { x = Math.min(1, Math.max(0, x)); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const LOOP = 8.4, T = 0.9, V = 0.6, STANCE = 0.6, LIFT = 0.055;
const X0 = -3.3, TW = 3 * T; // three strides, then one settling step
const S = V * T;
const rootWalk = t => X0 + V * t;
const plantX = ts => rootWalk(ts) + 0.3 * S;
const FOOT_GAP = 0.06;
const A_END = plantX(TW);           // the foot that has just landed at TW stays
const R_END = A_END - FOOT_GAP / 2; // the body settles between the feet
const pointTarget = () => boxes[2].position.clone().add(new THREE.Vector3(0, BOX * 0.3, 0.5));

function walkFoot(t, offset) {
  const c = t / T + offset, k = Math.floor(c), p = c - k;
  const ts = (k - offset) * T;
  if (p < STANCE) return new THREE.Vector3(plantX(ts), 0.02, 0);
  const u = ease((p - STANCE) / (1 - STANCE));
  return new THREE.Vector3(plantX(ts) + (plantX(ts + T) - plantX(ts)) * u, 0.02 + LIFT * Math.sin(Math.PI * u), 0);
}

function poseAt(t) {
  t = ((t % LOOP) + LOOP) % LOOP;
  const yaw = Math.PI / 2 - 0.78; // facing right, turned three-quarters toward camera
  const facing = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const side = new THREE.Vector3().crossVectors(UP, facing);
  const pose = { yaw, lean: 0, hipLift: 0, feet: {}, hands: {}, point: { L: 0, R: 0 }, blink: 0 };
  let walkAmt, phase;
  const footZ = k => side.clone().multiplyScalar(k === 'L' ? 0.05 : -0.05);

  if (t < TW) {
    pose.root = new THREE.Vector3(rootWalk(t), 0, 0);
    pose.feet.L = walkFoot(t, 0).add(footZ('L'));
    pose.feet.R = walkFoot(t, 0.5).add(footZ('R'));
    walkAmt = 1; phase = (t / T) * 2 * Math.PI;
  } else {
    const u = Math.min(1, (t - TW) / 0.45);
    const eo = 1 - Math.pow(1 - u, 2);
    pose.root = new THREE.Vector3(rootWalk(TW) + (R_END - rootWalk(TW)) * eo, 0, 0);
    pose.feet.L = new THREE.Vector3(A_END, 0.02, 0).add(footZ('L'));
    const bFrom = plantX(TW - T / 2), bTo = A_END - FOOT_GAP, su = ease(Math.min(1, (t - TW) / 0.4));
    pose.feet.R = new THREE.Vector3(bFrom + (bTo - bFrom) * su, 0.02 + LIFT * 0.8 * Math.sin(Math.PI * su), 0).add(footZ('R'));
    walkAmt = 1 - ease(u); phase = (TW / T) * 2 * Math.PI + u * Math.PI * 0.5;
  }
  pose.hipLift = -0.012 * (0.5 + 0.5 * Math.cos(2 * phase)) * walkAmt;
  pose.lean = 0.07 * walkAmt;

  // arms: swing against the legs while walking, rest at the sides
  const restDown = (k, swing) => {
    const sgn = k === 'L' ? 1 : -1;
    const sh = new THREE.Vector3(pose.root.x, HIP_Y + SH_S * BODY_H, 0).addScaledVector(side, sgn * 0.14);
    const dir = new THREE.Vector3(0, -1, 0).applyAxisAngle(side, -swing).addScaledVector(side, sgn * 0.12).normalize();
    return sh.addScaledVector(dir, ARM * 0.93);
  };
  const sw = 0.5 * Math.sin(phase) * walkAmt;
  pose.hands.L = restDown('L', -sw);
  pose.hands.R = restDown('R', sw);

  // point at box [2]: the right hand reaches along the line to it, with a small overshoot
  const pIn = easeOutBack((t - 3.55) / 0.55), pOut = ease((t - 6.6) / 0.5);
  const pt = Math.max(0, pIn - pOut);
  if (pt > 0) {
    const sh = new THREE.Vector3(pose.root.x, HIP_Y + SH_S * BODY_H, 0).addScaledVector(side, -0.14);
    const to = pointTarget().sub(sh).normalize();
    const reach = sh.clone().addScaledVector(to, ARM * 0.97);
    pose.hands.R.lerp(reach, Math.min(1.05, pt));
    pose.point.R = ease(Math.min(1, pt * 1.4));
  }
  // box [2] lights once the finger is on it
  const lit = t > 4.05 && t < 7.0;
  litBox(boxes[2], lit);
  boxes[2].scale.setScalar(lit ? 1 + 0.08 * Math.max(0, 1 - (t - 4.05) / 0.25) : 1);

  // one blink while holding
  const b = Math.abs(t - 5.3);
  pose.blink = b < 0.09 ? 1 - b / 0.09 : 0;
  return pose;
}

// ---------- a generated clip (Kimodo) -> the same pose targets ----------
// Root and feet keep their world places. Across the ground they are scaled so
// the human's hip height becomes TRAVEL units, upward so it becomes the bean's
// hip height: the short-legged bean covers the stage a person would, with
// strides wide for its legs, as the reference's bean walks (its legs stretch a
// little at full stride). Arms keep their stage directions, scaled to the
// bean's short arms: the face is turned toward the camera for the look, but a
// point "ahead" must still point across the screen, not at the viewer.
let CLIP = null;
const TRAVEL = 0.417;
// The face is cheated toward the camera, as in the reference: walking right
// (90°) the eyes show turned 27°; a clip facing the camera stays so. The
// body's lean and curve stay in the way it heads.
const CHEAT = 0.3;
// and never more than ~29° from the camera, so both eyes stay on the face
const MAX_TURN = 0.5;
const MAX_LEAN = 0.7, MAX_BACK = 0.15;
const HOLD = 1.0;       // a clip holds its last frame this long before it loops
const CLIP_X0 = -2.4;   // where the clip's origin lands on the stage (a shot moves it)
function loadClip(d) {
  const ix = Object.fromEntries(d.joints.map((n, i) => [n, i]));
  // Kimodo's people face +z. stageYaw turns the clip on the stage: 90° (default)
  // walks along +x, 0° faces the camera; opts.yaw overrides it for a look.
  const yawDeg = Number(opts.yaw ?? d.stageYaw ?? 90);
  const c = Math.cos(yawDeg * Math.PI / 180), sn = Math.sin(yawDeg * Math.PI / 180);
  const V = (f, n) => { const [x, y, z] = d.frames[f][ix[n]]; return new THREE.Vector3(x * c + z * sn, y, -x * sn + z * c); };
  const n = d.frames.length;
  // the person's standing hip height, which scales the clip upward onto the bean's short
  // legs: the clip's average, or (a take that sits or kneels throughout) its legs' length
  const hipMean = d.frames.reduce((a, f) => a + f[ix.Hips][1], 0) / n;
  const hipStand = V(0, 'Hips').y - V(0, 'LeftLeg').y + V(0, 'LeftLeg').distanceTo(V(0, 'LeftShin')) + V(0, 'LeftShin').distanceTo(V(0, 'LeftFoot'))
    + Math.min(...d.frames.map((_, f) => V(f, 'LeftFoot').y));
  const hip0 = Math.max(hipMean, hipStand * 0.96);
  const armLen = V(0, 'LeftArm').distanceTo(V(0, 'LeftForeArm')) + V(0, 'LeftForeArm').distanceTo(V(0, 'LeftHand'));
  // the way the hips face, per frame, smoothed over half a second: the hips
  // swing a little with each step, and the face and feet should not
  const raw = Array.from({ length: n }, (_, f) => { const sd = V(f, 'LeftLeg').sub(V(f, 'RightLeg')); return Math.atan2(-sd.z, sd.x); });
  for (let f = 1; f < n; f++) raw[f] = raw[f - 1] + Math.atan2(Math.sin(raw[f] - raw[f - 1]), Math.cos(raw[f] - raw[f - 1]));
  const heading = raw.map((_, f) => { let a = 0, k = 0; for (let g = Math.max(0, f - 7); g <= Math.min(n - 1, f + 7); g++) { a += raw[g]; k++; } return a / k; });
  // a planted foot's ankle height
  const footRest = side => { const ys = d.frames.map((_, f) => V(f, side + 'Foot').y).sort((a, b) => a - b); return ys[Math.floor(ys.length * 0.05)]; };
  // the spine's usual tilt in this clip (its median, about upright): the
  // bean's lean counts from there
  const tilt = Array.from({ length: n }, (_, f) => {
    const sp = V(f, 'Neck1').sub(V(f, 'Hips')).normalize();
    return Math.atan2(sp.x * Math.sin(heading[f]) + sp.z * Math.cos(heading[f]), sp.y);
  });
  // walking speed (m/s), smoothed: a walking bean tips forward into its stride
  const speed = Array.from({ length: n }, (_, f) => {
    const a = Math.max(0, f - 8), b = Math.min(n - 1, f + 8);
    return V(b, 'Hips').sub(V(a, 'Hips')).setY(0).length() * d.fps / Math.max(1, b - a);
  });
  // a take written for the editor says where its origin is on the stage and how far a metre goes
  CLIP = {
    d, ix, V, hip0, armLen, heading, speed, n, x0: (d.origin ?? CLIP_X0) / K,
    s: (d.travel ?? TRAVEL / hip0) / K, sV: HIP_Y / hip0, sArm: (ARM * 0.97) / armLen,
    footRest: { Left: footRest('Left'), Right: footRest('Right') },
    tilt0: tilt.slice().sort((a, b) => a - b)[Math.floor(n / 2)],
  };
}
// cartoon acting, as in the reference: a walk tips the body forward, and
// hanging arms splay out to clear the belly
const WALK_LEAN = 0.12, SPLAY = 0.22;
function clipPose(t) {
  const { V, s, sV, sArm, n, d } = CLIP;
  const hold = HOLD;
  // a clip loops on its own; in a shot of several actors the shot's clock runs and a take holds its last frame
  const ft = look.clamp ? Math.max(0, Math.min(t, n / d.fps)) : ((t % (n / d.fps + hold)) + (n / d.fps + hold)) % (n / d.fps + hold);
  const fi = Math.min(n - 1, ft * d.fps);
  const f0 = Math.floor(fi), f1 = Math.min(n - 1, f0 + 1), a = fi - f0;
  const P = nm => V(f0, nm).lerp(V(f1, nm), a);
  const place = v => new THREE.Vector3(CLIP.x0 + v.x * s, v.y * sV, v.z * s);

  const hips = P('Hips'), neck = P('Neck1');
  const hd = CLIP.heading[f0] + (CLIP.heading[f1] - CLIP.heading[f0]) * a;
  const hF = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)), hS = new THREE.Vector3().crossVectors(UP, hF);
  const wrapped = Math.atan2(Math.sin(hd), Math.cos(hd));
  const spine = neck.clone().sub(hips).normalize();

  const pose = {
    root: place(hips).setY(0),
    heading: hd,
    yaw: hd - wrapped + Math.max(-MAX_TURN, Math.min(MAX_TURN, wrapped * CHEAT)),
    // a bean bent more than ~40° forward or ~9° back reads as falling over:
    // the rest of a deep bend or a reach overhead is left to the arms
    lean: Math.max(-MAX_BACK, Math.min(MAX_LEAN, Math.atan2(spine.dot(hF), spine.y) - CLIP.tilt0
      + WALK_LEAN * ss(0.3, 1.1, CLIP.speed[f0] + (CLIP.speed[f1] - CLIP.speed[f0]) * a))),
    roll: -Math.atan2(spine.dot(hS), spine.y),
    hipLift: (hips.y - CLIP.hip0) * sV,
    feet: {}, handsOff: {}, elbowOff: {}, kneePole: {}, footYaw: {},
    point: { L: 0, R: 0 }, blink: 0,
  };
  // feet and hands where the person's are: the clip is laid on the stage as one
  // piece (turned, then scaled to the bean: legs and travel by s, arms by sArm),
  // so the body is one rigid 3D frame. The bean's own shape adds one thing:
  // hanging arms splay out along its sides to clear its belly.
  for (const [k, side] of [['L', 'Left'], ['R', 'Right']]) {
    const foot = P(side + 'Foot');
    const ank = place(foot);
    ank.y = 0.02 + Math.max(0, foot.y - CLIP.footRest[side]) * sV;
    pose.feet[k] = ank;
    const toe = P(side + 'ToeBase').sub(foot).setY(0);
    pose.footYaw[k] = Math.atan2(toe.x, toe.z);
    const knee = P(side + 'Shin'), hip = P(side + 'Leg');
    pose.kneePole[k] = knee.clone().sub(hip.clone().lerp(foot, 0.5));
    const sh = P(side + 'Arm'), el = P(side + 'ForeArm'), wr = P(side + 'Hand');
    // the arm as the clip has it, pushed out along the body's side the further down the hand hangs
    const out = k === 'L' ? 1 : -1, v = wr.clone().sub(sh).multiplyScalar(sArm);
    pose.handsOff[k] = v.addScaledVector(hS, out * SPLAY * Math.max(0, -v.y));
    pose.elbowOff[k] = el.clone().sub(sh.clone().lerp(wr, 0.5));
    // Kimodo's fingers stay in a relaxed rest pose, so a pointing finger is read
    // from the arm: straight and raised to about shoulder height
    const ext = wr.distanceTo(sh) / CLIP.armLen, up = (wr.y - sh.y) / CLIP.armLen;
    pose.point[k] = ss(0.86, 0.96, ext) * ss(-0.6, -0.3, up);
  }
  // a stride wider than the short legs reach dips the body a little (a walk's
  // bob) rather than stretch a leg more than 5%
  const reach = LEG * 1.05;
  for (const [k, sgn] of [['L', 1], ['R', -1]]) {
    const hip = pose.root.clone().addScaledVector(hS, sgn * HIP_X), a = pose.feet[k];
    const h2 = (a.x - hip.x) ** 2 + (a.z - hip.z) ** 2;
    if (h2 < reach * reach) pose.hipLift = Math.min(pose.hipLift, a.y + Math.sqrt(reach * reach - h2) - HIP_IN - HIP_Y);
  }
  // sitting with its legs out, a person's legs are as long as its body is tall; the
  // bean's are short, and stretched that far they read as noodles: its feet come in
  if (pose.hipLift < -HIP_Y * 0.5) {
    const MAX_LEG = LEG * 1.5;
    for (const [k, sgn] of [['L', 1], ['R', -1]]) {
      const hip = pose.root.clone().addScaledVector(hS, sgn * HIP_X).setY(HIP_Y + pose.hipLift + HIP_IN), a = pose.feet[k];
      const dx = a.x - hip.x, dz = a.z - hip.z, h = Math.hypot(dx, dz), hMax = Math.sqrt(Math.max(0, MAX_LEG ** 2 - (a.y - hip.y) ** 2));
      if (h > hMax) { a.x = hip.x + dx * hMax / h; a.z = hip.z + dz * hMax / h; }
    }
  }
  if (SHOT && look.lead) shotBeats(pose, fi, ft);
  return pose;
}

// a bean standing still at x, turned a little toward the camera: a shot with no take yet
function standPose(x) {
  const yaw = MAX_TURN * 0.94, heading = Math.PI / 2;
  const root = new THREE.Vector3(x, 0, 0), bodySide = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
  return {
    root, yaw, heading, lean: 0, roll: 0, hipLift: 0, blink: 0, point: { L: 0, R: 0 },
    feet: { L: root.clone().addScaledVector(bodySide, 0.045).setY(0.02), R: root.clone().addScaledVector(bodySide, -0.045).setY(0.02) },
    footYaw: { L: heading, R: heading },
    handsOff: { L: bodySide.clone().multiplyScalar(0.075).setY(-0.3), R: bodySide.clone().multiplyScalar(-0.075).setY(-0.3) },
  };
}

// with no take yet, the bean stands, carried along the path as the take will be (kimodo_gen.py's easing)
let PATH = null;
const pathNow = () => PATH ?? DOC.path ?? [];
function pathX(t) {
  const k = pathNow();
  if (!k.length) return DOC.stand ?? 0;
  if (t <= k[0].t) return k[0].x;
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i].t && k[i].t > k[i - 1].t) {
      const u = (t - k[i - 1].t) / (k[i].t - k[i - 1].t);
      return k[i - 1].x + (k[i].x - k[i - 1].x) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65);
    }
  }
  return k.at(-1).x;
}
// (pathX is in stage units; the actor draws in its own, the stage's over its scale)
const poseOf = t => (CLIP ? clipPose(t) : SHOT ? standPose(pathX(t) / K) : poseAt(t));
// ---------- pins: a hand, foot or the head on a spot of the stage at a time ----------
// shot.pins = [{limb: LH|RH|LF|RF|HD, t, to?, x, y, z, k, root, x0, s}]: the limb eases
// onto the point (x, y, z) of the 3D stage (stage units: y up from the floor, z toward
// the camera) over PIN_EASE s before t, stays to `to` and lets go as slowly. The take
// was asked for it too (kimodo_gen.py: k, root are the spot for Kimodo's person, from
// pinToClip); here the bean's limb is put exactly on it. A pin with no z (an older
// one) is at its limb's own depth at its time, as the take has it.
const PIN_EASE = 0.35;
let PINS = null;
const pinsNow = () => PINS ?? DOC.pins ?? [];
const pinWeight = (p, t) => ss(p.t - PIN_EASE, p.t, t) * (1 - ss(p.to ?? p.t, (p.to ?? p.t) + PIN_EASE, t));
// a limb's depth at t (the actor's units) as the take has it, pins aside
function limbDepth(limb, t) {
  const pose = poseOf(t);
  applyPose(pose);
  const z = limb === 'HD' ? pivotOf(pose).z : (limb[1] === 'H' ? reached.wrist : reached.ankle)[limb[0]].z;
  redraw();
  return z;
}
// the pose last drawn, drawn again after working something out on another
const redraw = () => { if (lastPose) applyPose(lastPose); };
const depths = new WeakMap();
// a pin's point in the actor's units
function pinLocal(p) {
  if (p.z != null) return new THREE.Vector3(p.x / K, p.y / K, (p.z - group.position.z) / K);
  let d = depths.get(p);
  if (!d || d.clip !== CLIP) { d = { clip: CLIP, z: limbDepth(p.limb, p.t) }; depths.set(p, d); }
  return new THREE.Vector3(p.x / K, p.y / K, d.z);
}
// Pins of one limb that overlap blend: one letting go as the next takes hold (the
// next pin's t one PIN_EASE after the last's end) carries the limb from spot to spot,
// as a wave made of a few pins does.
function pinsAt(pose, t) {
  const sum = {};
  for (const p of pinsNow()) {
    const w = pinWeight(p, t);
    if (w <= 0) continue;
    const a = (sum[p.limb] ??= { w: 0, v: new THREE.Vector3() });
    a.w += w; a.v.addScaledVector(pinLocal(p), w);
  }
  for (const [limb, a] of Object.entries(sum)) {
    const k = limb[0], w = Math.min(1, a.w), to = a.v.divideScalar(a.w);
    if (limb === 'HD') headTo(pose, to, w);
    else if (limb[1] === 'H') (pose.reach ??= {})[k] = { to, w };
    else if (pose.feet?.[k]) pose.feet[k] = pose.feet[k].clone().lerp(to.setY(Math.max(0.02, to.y)), w);
  }
}
// The head: the body tips about its hips (applyPose's lean about the heading's side,
// roll about the heading) so its top points at the pin, in 3D. Leaning back as far as
// forward: a pin asks for it.
const HEAD_TIP = 0.75;
const pivotOf = pose => new THREE.Vector3(pose.root.x, HIP_Y + (pose.hipLift ?? 0), pose.root.z);
const headingAxes = pose => {
  const hd = pose.heading ?? pose.yaw, hF = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
  return { hd, hF, hS: new THREE.Vector3().crossVectors(UP, hF) };
};
// the way the body's top points
function bodyUp(pose) {
  const { hF, hS } = headingAxes(pose);
  return UP.clone().applyAxisAngle(hF, pose.roll ?? 0).applyAxisAngle(hS, pose.lean ?? 0);
}
function headTo(pose, to, w) {
  const dir = to.clone().sub(pivotOf(pose));
  if (dir.lengthSq() < 1e-8) return;
  dir.normalize();
  // the up applyPose gives is cos(roll)·(cos(lean)·UP + sin(lean)·hF) − sin(roll)·hS
  const { hF, hS } = headingAxes(pose);
  const lean = Math.atan2(dir.dot(hF), dir.y), roll = -Math.asin(Math.max(-1, Math.min(1, dir.dot(hS))));
  const tip = (a, b) => Math.max(-HEAD_TIP, Math.min(HEAD_TIP, a + (b - a) * w));
  pose.lean = tip(pose.lean ?? 0, lean);
  pose.roll = tip(pose.roll ?? 0, roll);
}
// Where a limb on (x, y, z) at time t is for Kimodo's person, in metres: the arm or
// leg laid as the rig draws it, undone. A hand is measured from the shoulder (the
// bean's arm is the person's, scaled by sArm), a foot from the ground. With no take
// yet, a person of usual size standing where the path has the body.
function pinToClip(limb, t, x, y, z) {
  const k = limb[0], side = k === 'L' ? 'Left' : 'Right', hand = limb[1] === 'H';
  const saved = PINS;
  PINS = [];
  const pose = poseOf(t);
  applyPose(pose);
  PINS = saved;
  x /= K; y /= K;
  const zl = z != null ? (z - group.position.z) / K : limb === 'HD' ? pivotOf(pose).z : (hand ? reached.wrist : reached.ankle)[k].z;
  // a hand is measured from its shoulder
  const bs = hand ? reached.shoulder[k].clone() : null;
  redraw();
  const r3 = v => Math.round(v * 1000) / 1000;
  let toV, rootV, x0, s;
  if (limb === 'HD') {
    // the person's head turned about the hips as the bean's top turns to point at the pin
    const dir = new THREE.Vector3(x, y, zl).sub(pivotOf(pose));
    if (dir.lengthSq() < 1e-8) dir.copy(bodyUp(pose));
    dir.normalize();
    if (CLIP) {
      const { V, n, d: clip } = CLIP;
      const yaw = Number(opts.yaw ?? clip.stageYaw ?? 90) * Math.PI / 180, c = Math.cos(yaw), sn = Math.sin(yaw);
      const back = v => [v.x * c - v.z * sn, v.y, v.x * sn + v.z * c];
      const fi = Math.max(0, Math.min(n - 1, t * clip.fps)), f0 = Math.floor(fi), f1 = Math.min(n - 1, f0 + 1), a = fi - f0;
      const P = nm => V(f0, nm).lerp(V(f1, nm), a);
      const turn = new THREE.Quaternion().setFromUnitVectors(bodyUp(pose), dir);
      const hips = P('Hips'), head = hips.clone().add(P('Head').sub(hips).applyQuaternion(turn));
      const rr = back(hips);
      return { k: back(head).map(r3), root: [r3(rr[0]), r3(rr[2])], x0: CLIP.x0 * K, s: CLIP.s * K };
    }
    // no take: Kimodo's axes straight (forward +z along the stage, the person's left +x, the stage's -z)
    const sA = TRAVEL_PER_METRE, x0A = (pathNow()[0]?.x ?? DOC.stand ?? 0) / K, rz = (pose.root.x - x0A) / sA;
    return { k: [r3(-0.62 * dir.z), r3(0.94 + 0.62 * dir.y), r3(rz + 0.62 * dir.x)], root: [0, r3(rz)], x0: x0A * K, s: sA * K };
  }
  if (CLIP) {
    const { V, n, d } = CLIP;
    const fi = Math.max(0, Math.min(n - 1, t * d.fps)), f0 = Math.floor(fi), f1 = Math.min(n - 1, f0 + 1), a = fi - f0;
    const P = nm => V(f0, nm).lerp(V(f1, nm), a);
    rootV = P('Hips');
    // clipPose lays the clip on the stage as one piece, so a limb on (x, y, z) is the
    // person's limb there, undone
    if (hand) {
      // the bean's wrist = its shoulder + (wrist - shoulder) * sArm, splayed out along the body's side
      const sh = P(side + 'Arm'), out = k === 'L' ? 1 : -1, { hS } = headingAxes(pose);
      const u = new THREE.Vector3(x, y, zl).sub(bs);
      u.addScaledVector(hS, -out * SPLAY * Math.max(0, -u.y));
      toV = sh.clone().addScaledVector(u, 1 / CLIP.sArm);
    } else {
      // the ankle as the stage has it, scaled back; its height from the planted foot
      toV = new THREE.Vector3((x - CLIP.x0) / CLIP.s, CLIP.footRest[side] + (Math.max(0.02, y) - 0.02) / CLIP.sV, zl / CLIP.s);
    }
    x0 = CLIP.x0 * K; s = CLIP.s * K;
    const yaw = Number(opts.yaw ?? d.stageYaw ?? 90) * Math.PI / 180, c = Math.cos(yaw), sn = Math.sin(yaw);
    const back = v => [v.x * c - v.z * sn, v.y, v.x * sn + v.z * c];
    const r = back(rootV);
    return { k: back(toV).map(r3), root: [r[0], r[2]].map(r3), x0, s };
  }
  // no take: Kimodo's axes straight (forward +z along the stage, the person's left +x, the stage's -z)
  const sA = TRAVEL_PER_METRE, x0A = (pathNow()[0]?.x ?? DOC.stand ?? 0) / K;
  const hip0 = 0.94, sArm = (ARM * 0.97) / 0.56, sV = HIP_Y / hip0, lat = k === 'L' ? 0.16 : -0.16;
  const rz = (pose.root.x - x0A) / sA;
  const kk = hand ? [lat * 1.3 - (zl - bs.z) / sArm, 1.3 + (y - bs.y) / sArm, rz + (x - bs.x) / sArm]
    : [-zl / sA, 0.08 + (Math.max(0.02, y) - 0.02) / sV, (x - x0A) / sA];
  return { k: kk.map(r3), root: [0, r3(rz)], x0: x0A * K, s: sA * K };
}

let lastPose = null;
// on the screen, in stage units
const toStage = v => [v.x * K, (v.y - lift(v.z)) * K];
return {
  id: look.id ?? 'bean', look, group, K,
  /** the actor's part of the shot: { motion, path, pins, stand } */
  setDoc(d) { DOC = d ?? {}; },
  loadClip(d) { CLIP = null; if (d) loadClip(d); },
  get clip() { return CLIP; },
  get doc() { return DOC; },
  clear() { CLIP = null; PINS = null; PATH = null; },
  /** draw at t: the motion, the pins on it; returns the pose (in the actor's units) */
  pose(t) { const p = poseOf(t); pinsAt(p, t); applyPose(p); lastPose = p; return p; },
  applyPose(p) { applyPose(p); lastPose = p; },
  poseOf,
  get lastPose() { return lastPose; },
  get duration() { return CLIP ? CLIP.n / CLIP.d.fps : null; },
  get fps() { return CLIP?.d.fps ?? 30; },
  get segments() { return (CLIP?.d.segments ?? []).map(g => ({ text: g.text, from: g.start / CLIP.d.fps, to: (g.start + g.frames) / CLIP.d.fps })); },
  get placement() { return CLIP ? { x0: CLIP.x0 * K, s: CLIP.s * K } : null; },
  /** after a draw: where its root, hands, feet, wrists and ankles are, and its top, on the stage */
  rig() {
    if (!lastPose) return null;
    const two = o => ({ L: toStage(o.L), R: toStage(o.R) });
    const top = body.localToWorld(new THREE.Vector3(0, BODY_H, 0)), topY = top.y - top.z * TILT;
    const w3 = v => [v.x * K, v.y * K, v.z * K + group.position.z];
    return {
      root: toStage(lastPose.root), hands: two({ L: hands.L.position, R: hands.R.position }), feet: two({ L: feet.L.position, R: feet.R.position }),
      wrists: two(reached.wrist), ankles: two(reached.ankle), top: topY, head: [top.x, topY], pivot: toStage(pivotOf(lastPose)),
      at: { HD: [top.x, top.y, top.z], LH: w3(reached.wrist.L), RH: w3(reached.wrist.R), LF: w3(reached.ankle.L), RF: w3(reached.ankle.R) },
    };
  },
  setPins(pins) { PINS = pins; },
  setPath(path) { PATH = path; },
  /** a pin's point on the 3D stage, [x, y, z] in stage units (an older pin's depth is its limb's at its time) */
  pinAt(p) { const v = pinLocal(p); return [v.x * K, v.y * K, v.z * K + group.position.z]; },
  pinWeight, pinToClip,
  dispose() {
    scene.remove(group);
    group.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== white) o.material.dispose(); });
  },
};
}

// ---------- the cast: one bean, or a shot's actors ----------
// A shot with `actors` ([{ id, look, scale, z, face, motion, path, pins, take }]) has a
// bean for each; the first leads (a one-bean shot's beats belong to it). Its size
// (scale) is the shot's, as kimodo_gen.py reads it; a look is colours:
const LOOKS = {
  bean: {},
  maya: { color: '#6b4434', hair: '#2b1a12' },
  granibot: { color: '#ef912a', screen: '#1d2631', eyes: '#7fe3ff' },
  dad: { color: '#4f6b4b', hair: '#231812' },
};
let lead = makeActor({ id: 'bean', lead: true });
let actors = [lead], castKey = '[{"id":"bean","lead":true}]';
function castFor(sh) {
  const want = sh?.actors
    ? sh.actors.map((a, i) => ({ ...(LOOKS[a.look] ?? {}), ...(typeof a.look === 'object' ? a.look : {}), id: a.id, scale: a.scale ?? 1, z: a.z ?? 0, lead: i === 0, clamp: true }))
    : [{ id: 'bean', lead: true }];
  const key = JSON.stringify(want);
  if (key !== castKey) {
    for (const a of actors) a.dispose();
    actors = want.map(l => makeActor(l));
    lead = actors[0];
    castKey = key;
  }
  if (sh?.actors) sh.actors.forEach((d, i) => actors[i].setDoc({ ...d, stand: d.path?.[0]?.x ?? d.x ?? 0 }));
  else lead.setDoc(sh ? { motion: sh.motion, path: sh.path, pins: sh.pins, stand: sh.path?.[0]?.x ?? sh.actor?.start ?? 0 } : {});
}

// ---------- blockout: the set, built in 3D ----------
// set.blocks, in stage units: y up from the floor, z toward the camera (the actors stand at z = 0)
//   { kind: 'floor', color }                                 the floor (y = 0), from the wall to well in front
//   { kind: 'wall', z, color }                               a wall across the stage at depth z
//   { kind: 'box', x, y, z, w, h, d, color, label, line }    a block standing on y (the floor unless set), centred on x, z
//   { kind: 'shelf', x, y, z, w, h, d, color, boards, label } an open-fronted case, boards at those heights
//   { kind: 'rug', x, z, w, d, color, line }                 a mat lying on the floor
//   { kind: 'ball', x, y, z, w, h, d, color, label }         a round thing resting on y
// In the shot they are flat colour, as the bodies are: a block's top a shade lighter,
// its sides darker, a line round its front (a round thing's outline drawn by its
// back faces, on the flat layer); the 3D view lights them. A floor shows its depth
// when the shot's camera looks down (camera.pitch). set.paper is the background
// beyond the set, set.groundLine: false hides the ground line.
function shapeTex(b, w, h) {
  const long = 512, wPx = Math.max(16, Math.round(w >= h ? long : long * w / h)), hPx = Math.max(16, Math.round(h >= w ? long : long * h / w));
  return canvasTex(wPx, hPx, (g, W, H) => {
    const lw = 5;
    g.beginPath();
    if (b.kind === 'ellipse' || b.kind === 'bubble') g.ellipse(W / 2, H / 2, W / 2 - lw, H / 2 - lw, 0, 0, Math.PI * 2);
    else g.roundRect(lw, lw, W - 2 * lw, H - 2 * lw, Math.min(W, H) * (b.r ?? 0.08));
    g.fillStyle = b.color ?? '#d8d2c4';
    g.fill();
    if (b.line !== false) { g.lineWidth = lw; g.strokeStyle = b.line ?? 'rgba(60,58,52,0.4)'; g.stroke(); }
    if (b.label || b.text) {
      const text = b.label ?? b.text, size = Math.round(Math.min(H * (b.text ? 0.5 : 0.2), W * 1.5 / Math.max(3, text.length), b.text ? 200 : 72));
      g.fillStyle = b.ink ?? (b.text ? '#2f383f' : 'rgba(60,58,52,0.55)');
      g.font = `${b.text ? 600 : 500} ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + size * 0.05);
    }
  });
}
function shapeMesh(b, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shapeTex(b, w, h), transparent: true, depthWrite: false }));
  scene.add(m);
  return m;
}
let BLOCKS = [];
function dropMesh(root) {
  scene.remove(root);
  root.traverse(o => { if (!o.isMesh) return; SHADE.delete(o.material); o.material.map?.dispose(); o.material.dispose(); o.geometry.dispose(); });
}
function clearBlocks() {
  for (const m of [...BLOCKS, ...PROPS.map(p => p.mesh), ...EVENTS.map(e => e.mesh)]) dropMesh(m);
  BLOCKS = []; PROPS = []; EVENTS = [];
}
const SET_LINE = 'rgba(60,58,52,0.4)', SET_PPU = 700;
const tone = (c, k) => { const col = new THREE.Color(c); return k >= 0 ? col.lerp(new THREE.Color(1, 1, 1), k) : col.multiplyScalar(1 + k); };
// a flat-colour material the 3D view lights
const setMat = o => { const m = new THREE.MeshBasicMaterial(o); SHADE.add(m); return m; };
// a block's faces in flat tones: top lighter, sides darker (BoxGeometry's faces: +x -x +y -y +z -z)
function toneBox(geo, color, inner = 0) {
  const ks = [-0.12, -0.12, 0.3, -0.2, inner, -0.1], c = geo.attributes.position.count, col = new Float32Array(c * 3);
  for (let f = 0; f < 6; f++) { const t = tone(color, ks[f]); for (let v = 0; v < 4; v++) col.set([t.r, t.g, t.b], (f * 4 + v) * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const slabOf = (w, h, d, color, inner) => new THREE.Mesh(toneBox(new THREE.BoxGeometry(w, h, d), color, inner), setMat({ vertexColors: true }));
// what is printed on a front: its colour to the edges, a line round it, a label; or only the line (fill: false)
function frontTex(b, w, h, { fill = true, label = b.label } = {}) {
  const W = Math.max(16, Math.min(1024, Math.round(w * SET_PPU))), H = Math.max(16, Math.min(1024, Math.round(h * SET_PPU)));
  return canvasTex(W, H, (g, W, H) => {
    if (fill) { g.fillStyle = b.color ?? '#d8d2c4'; g.fillRect(0, 0, W, H); }
    if (b.line !== false) { const lw = 4; g.lineWidth = lw; g.strokeStyle = b.line ?? SET_LINE; g.strokeRect(lw / 2, lw / 2, W - lw, H - lw); }
    if (label) {
      // on a face, a fifth of its height; on its own (a label decal), most of it
      const size = Math.round(Math.min(H * (fill ? 0.2 : 0.6), W * 1.5 / Math.max(3, label.length), 100));
      g.fillStyle = b.ink ?? 'rgba(60,58,52,0.55)';
      g.font = `500 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, W / 2, H / 2 + size * 0.05);
    }
  });
}
function decal(map, w, h, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), setMat({ map, transparent: true, depthWrite: false }));
  m.position.z = z;
  return m;
}
function makeBlock(b) {
  const x = b.x ?? 0, y = b.y ?? 0, z = b.z ?? -1, w = b.w ?? 0.5, h = b.h ?? 0.5, d = b.d ?? 0.3, color = b.color ?? '#d8d2c4';
  let m;
  if (b.kind === 'floor') {
    // from the wall (or far back) to well in front of the camera's view
    const back = b.back ?? -20, front = 8;
    m = new THREE.Mesh(new THREE.PlaneGeometry(60, front - back), setMat({ color }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0, (back + front) / 2);
  } else if (b.kind === 'wall') {
    m = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), setMat({ color }));
    m.position.set(0, 10, z);
  } else if (b.kind === 'box') {
    m = slabOf(w, h, d, color);
    m.add(decal(frontTex(b, w, h), w, h, d / 2 + 0.001));
    m.position.set(x, y + h / 2, z);
  } else if (b.kind === 'shelf') {
    // a back, two sides, a top and a bottom, and boards; the inside a shade darker
    const t = b.t ?? 0.035;
    m = new THREE.Group();
    const part = (pw, ph, pd, px, py, pz, inner) => { const p = slabOf(pw, ph, pd, color, inner); p.position.set(px, py, pz); m.add(p); };
    part(w, h, t, 0, 0, -d / 2 + t / 2, -0.1);
    part(t, h, d, -w / 2 + t / 2, 0, 0);
    part(t, h, d, w / 2 - t / 2, 0, 0);
    part(w, t, d, 0, h / 2 - t / 2, 0);
    part(w, t, d, 0, -h / 2 + t / 2, 0);
    for (const by of b.boards ?? []) part(w - 2 * t, t * 0.8, d - t, 0, by - h / 2 - t * 0.4, t / 2);
    m.add(decal(frontTex(b, w, h, { fill: false, label: null }), w, h, d / 2 + 0.001));
    if (b.label) m.add(decal(frontTex({ ...b, line: false }, w - 2 * t, h * 0.3, { fill: false }), w - 2 * t, h * 0.3, -d / 2 + t + 0.001));
    m.position.set(x, y + h / 2, z);
  } else if (b.kind === 'rug') {
    // drawn so its line shows as wide across the floor's depth as across it on a tilted camera
    const T = Math.max(0.1, TILT), W = Math.min(1024, Math.round(w * 400)), H = Math.min(1024, Math.round(d * 400));
    const map = canvasTex(W, H, (g, W, H) => {
      const lw = 4, ry = (H / 2 - lw / T) * T;
      g.save(); g.scale(1, 1 / T);
      g.beginPath(); g.ellipse(W / 2, H / 2 * T, W / 2 - lw, ry, 0, 0, Math.PI * 2);
      g.fillStyle = color; g.fill();
      if (b.line !== false) { g.lineWidth = lw; g.strokeStyle = b.line ?? SET_LINE; g.stroke(); }
      g.restore();
    });
    m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), setMat({ map, alphaTest: 0.5 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.002, z);
  } else if (b.kind === 'ball') {
    m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 24), setMat({ color }));
    m.scale.set(w, h, d);
    // its outline: the back faces a little larger, on the flat layer (the shot's look)
    const hull = new THREE.Mesh(m.geometry.clone(), new THREE.MeshBasicMaterial({ color: tone(color, -0.45), side: THREE.BackSide }));
    hull.scale.setScalar(1 + 0.012 / Math.min(w, h));
    hull.layers.set(FLAT);
    m.add(hull);
    if (b.label) { const lw = w * 0.9, lh = h * 0.3, l = decal(frontTex({ ...b, line: false }, lw, lh, { fill: false }), lw / w, lh / h, 0.5 + 0.002); m.add(l); }
    m.position.set(x, y + h / 2, z);
  } else return null;
  return m;
}
function layoutBlocks(list) {
  const wall = (list ?? []).find(b => b.kind === 'wall');
  // the 3D view's grid, faint over a set's own floor
  floorGrid.material.transparent = true;
  floorGrid.material.opacity = (list ?? []).some(b => b.kind === 'floor') ? 0.22 : 1;
  for (const b of list ?? []) {
    const m = makeBlock(b.kind === 'floor' && wall ? { ...b, back: wall.z ?? -1 } : b);
    if (!m) continue;
    scene.add(m);
    BLOCKS.push(m);
  }
}

// ---------- props: held between an actor's hands ----------
// shot.props: [{ id, w, h, d, r, color, label, hold: { actor, from, to }, face, lean, out, lift, tilt, x, y, z }]:
// a slab of the 3D stage, w × h and d thick, its corners rounded by r (of its short side),
// its front printed as the card was and its edge and back a shade darker. Held from..to,
// the actor's hands grip its two side edges: its front faces the holder, turned `face`
// of the way (0..1) toward the shot's camera, its top leaning back `lean` degrees,
// rolled `tilt` radians, `out` in front of where the hands hang and `lift` above.
// Otherwise it stands at (x, y, z) facing the camera, or is hidden.
let PROPS = [];
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2;
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0); s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0);
  s.lineTo(x0 + w, y0 + h - r); s.absarc(x0 + w - r, y0 + h - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y0 + h); s.absarc(x0 + r, y0 + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function makeProp(p) {
  const w = p.w ?? 0.16, h = p.h ?? 0.11, d = p.d ?? Math.min(w, h) * 0.1, color = p.color ?? '#d8d2c4';
  const root = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(roundRect(w, h, Math.min(w, h) * (p.r ?? 0.12)), { depth: d, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -d / 2);
  root.add(new THREE.Mesh(geo, setMat({ color: tone(color, -0.3) })));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), setMat({ map: shapeTex({ kind: 'rect', r: 0.12, ...p }, w, h), alphaTest: 0.5 }));
  front.position.z = d / 2 + 0.0008;
  root.add(front);
  scene.add(root);
  return root;
}
function layoutProps(sh) {
  for (const p of sh.props ?? []) PROPS.push({ ...p, mesh: makeProp(p) });
  for (const e of sh.events ?? []) {
    const w = e.w ?? 0.4, h = e.h ?? (e.kind === 'bubble' ? 0.3 : 0.22);
    const mesh = shapeMesh({ kind: e.kind === 'bubble' ? 'bubble' : 'rect', r: e.kind === 'tag' ? 0.5 : 0.1, color: e.color ?? (e.kind === 'bubble' ? '#ffffff' : '#fff4d6'), ...e, label: undefined, text: e.text ?? '' }, w, h);
    mesh.material.depthTest = false;
    mesh.renderOrder = 8;
    mesh.visible = false;
    EVENTS.push({ ...e, mesh });
  }
}
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function holdAt(a, pose, t) {
  let held = false;
  for (const p of PROPS) {
    if (p.hold?.actor !== a.id || !pose.free) continue;
    const on = t >= (p.hold.from ?? 0) && t < (p.hold.to ?? Infinity);
    const m = p.mesh;
    if (on) {
      // its frame: the front's normal n (back at the holder, turned toward the camera), up v, across u
      const UP = new THREE.Vector3(0, 1, 0);
      const hd = pose.heading ?? pose.yaw, hF = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)), hS = new THREE.Vector3().crossVectors(UP, hF);
      const back = hd + Math.PI, ny = back + wrapA(0 - back) * (p.face ?? 0), lean = (p.lean ?? 0) * Math.PI / 180;
      const flat = new THREE.Vector3(Math.sin(ny), 0, Math.cos(ny));
      const n = flat.clone().multiplyScalar(Math.cos(lean)).addScaledVector(UP, Math.sin(lean));
      let v = UP.clone().multiplyScalar(Math.cos(lean)).addScaledVector(flat, -Math.sin(lean));
      let u = v.clone().cross(n);
      if (p.tilt) { u.applyAxisAngle(n, p.tilt); v.applyAxisAngle(n, p.tilt); }
      // where the hands hang, in stage units; the slab between them
      const K = a.K, gz = a.group.position.z, st = q => new THREE.Vector3(q.x * K, q.y * K, q.z * K + gz);
      const fL = st(pose.free.L), fR = st(pose.free.R), mid = fL.clone().add(fR).multiplyScalar(0.5)
        .addScaledVector(hF, p.out ?? 0).add(new THREE.Vector3(0, p.lift ?? 0, 0));
      m.position.copy(mid);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, n));
      m.visible = true;
      // each hand on a side edge (the left hand on the holder's left), a little below the
      // middle as hands hold a slab from under it, kept on the edge; the palm over the front
      const w = p.w ?? 0.16, h = p.h ?? 0.11, d = p.d ?? Math.min(w, h) * 0.1;
      const sL = u.dot(hS) > 0 ? 1 : -1;
      const grip = (f, sg) => {
        const up = Math.max(-h * 0.35, Math.min(h * 0.2, f.clone().sub(mid).dot(v) - h * 0.2));
        const g = mid.clone().addScaledVector(u, sg * (w / 2 + 0.008)).addScaledVector(v, up).addScaledVector(n, d / 2 + 0.006);
        return new THREE.Vector3(g.x / K, g.y / K, (g.z - gz) / K);
      };
      pose.reach = { L: { to: grip(fL, sL), w: 1 }, R: { to: grip(fR, -sL), w: 1 } };
      pose.point = { L: 0, R: 0 };   // a hand holding something does not point
      held = true;
    } else if (p.x != null) {
      m.position.set(p.x, p.y ?? 0, p.z ?? 0);
      m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), p.tilt ?? 0);
      m.visible = true;
    } else m.visible = false;
  }
  return held;
}

// ---------- events: story beats as labelled shapes ----------
// shot.events: [{ at, to, kind: card | bubble | tag, text, x, y, w, h, color, on: { actor, at: head | hands } }]:
// pops in at `at`, goes at `to`; (x, y) is on the stage, or an offset from what `on` names.
let EVENTS = [];
function eventsAt(t) {
  for (const e of EVENTS) {
    const age = t - e.at, on = age >= 0 && t < (e.to ?? Infinity);
    e.mesh.visible = on;
    if (!on) continue;
    let x = e.x ?? 0, y = e.y ?? 0;
    const a = e.on && actors.find(v => v.id === e.on.actor), r = a?.rig();
    if (r) {
      const at = e.on.at === 'hands' ? [(r.wrists.L[0] + r.wrists.R[0]) / 2, (r.wrists.L[1] + r.wrists.R[1]) / 2] : [r.root[0], r.top];
      x += at[0]; y += at[1];
    }
    const u = easeOutPop(age / 0.3);
    e.mesh.position.set(x, y + 3 * TILT, 3);
    e.mesh.scale.setScalar(0.4 + 0.6 * u);
    e.mesh.material.opacity = Math.min(1, age / 0.12);
  }
}
const easeOutPop = x => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------- a shot: set, framing, a generated clip and its beats ----------
// library/characters/bean/shots/<name>.json; its takes come from kimodo_gen.py
// --shot, which writes renders/characters/bean/<name>/<take>.json
let SHOT = null;
// Load (or reload, in the editor) a shot doc and the take that plays it (null: no
// motion yet, the bean stands at the start of its path)
function loadShot(sh, clip) {
  clearSet();
  castFor(sh);
  if (sh.actors) {
    // clip: { actorId: take } (or null)
    for (const a of actors) a.loadClip(clip?.[a.id] ?? null);
  } else lead.loadClip(clip);
  const CLIP = lead.clip;
  if (sh.camera) frameView(sh.camera.viewH ?? VIEW_H, sh.camera.cx ?? 0, sh.camera.ground ?? 0.876, sh.camera.pitch ?? 0);
  else if (frame.pitch) frameView(frame.viewH, frame.cx, frame.groundAt, 0);
  layoutBlocks(sh.set?.blocks);
  layoutProps(sh);
  if (sh.set?.paper) scene.background = new THREE.Color(sh.set.paper);
  ground.visible = sh.set?.groundLine !== false;
  if (sh.set?.boxes) layoutBoxes(sh.set.boxes);
  boxes.forEach(b => { b.visible = !!sh.set?.boxes; });
  if (sh.set?.stack) layoutStack(sh.set.stack);
  if (!CLIP || sh.actors) {
    SHOT = { sh, aims: [], lights: [], carry: null, labels: [] };
    return;
  }
  const { V, s, d, n } = CLIP;
  // an older clip (no origin) is placed so its (last) walk ends where the shot says the actor stops
  const stop = sh.actor?.stop ?? sh.actor?.moves?.at(-1)?.to ?? sh.path?.at(-1)?.x;
  if (d.origin == null && stop != null) CLIP.x0 = stop - V(d.walkEndFrame ?? 0, 'Hips').x * s;

  // a prop picked up and placed: picked when the hands are lowest in the pick
  // segment, placed when they are highest in the place segment
  let carry = null, labels = [];
  const handY = f => (V(f, 'LeftHand').y + V(f, 'RightHand').y) / 2;
  const extreme = (seg, better) => {
    let best = seg.start;
    for (let f = seg.start; f < seg.start + seg.frames; f++) if (better(handY(f), handY(best))) best = f;
    return best;
  };
  const pick = (sh.beats ?? []).find(b => b.do === 'pick'), place = (sh.beats ?? []).find(b => b.do === 'place');
  if (pick && place && STACK && d.segments?.[pick.segment] && d.segments?.[place.segment]) {
    const p = sh.set.props[pick.prop], size = STACK.slab, mesh = makeSlab(p.color, size);
    const segP = d.segments[place.segment];
    carry = {
      mesh, size,
      rest: { x: p.x, y: size[1] / 2, z: 0.1, ang: 0 },
      target: (({ x, y }) => ({ x, y, ang: 0 }))(STACK.at(STACK.slabs.length)),
      pick: extreme(d.segments[pick.segment], (a, b) => a < b) / d.fps,
      place: extreme(segP, (a, b) => a > b) / d.fps,
      lift: segP.start / d.fps,
    };
  }
  for (const b of sh.beats ?? []) {
    if (b.do !== 'label' || !STACK) continue;
    const top = STACK.at(STACK.slabs.length + (carry ? 1 : 0));
    label.material.map = labelTex(b.text);
    label.material.needsUpdate = true;
    labels.push({ at: (b.when === 'place' && carry ? carry.place : Number(b.at ?? 0)) + 0.15, x: STACK.x - 0.12, y: top.y + 0.2 });
  }

  const aims = [], lights = [];
  for (const b of sh.beats ?? []) {
    if (b.do !== 'aim') continue;
    // how far the clip's own arm is raised, 0 hanging .. 1 its highest in the
    // beat's segment; the aim follows the clip's gesture, only its direction
    // and length change. Kept to the one raise that peaks inside the segment.
    const side = b.hand === 'L' ? 'Left' : 'Right';
    const seg = d.segments?.[b.segment ?? 0];
    if (!seg) continue;
    const raise = Array.from({ length: n }, (_, f) => {
      const o = V(f, side + 'Hand').sub(V(f, side + 'Arm')).normalize();
      return Math.acos(Math.max(-1, Math.min(1, -o.y)));
    });
    let peak = seg.start;
    for (let f = seg.start; f < seg.start + seg.frames; f++) if (raise[f] > raise[peak]) peak = f;
    const w = raise.map(r => ss(0.3, 0.85, r / raise[peak]));
    let f0 = peak, f1 = peak;
    while (f0 > 0 && w[f0 - 1] > 0) f0--;
    while (f1 < n - 1 && w[f1 + 1] > 0) f1++;
    const wt = w.map((v, f) => (f >= f0 && f <= f1 ? v : 0));
    const box = Number(String(b.at).split(':')[1]);
    let arrive = peak;
    for (let f = f0; f <= peak; f++) if (wt[f] >= 0.9) { arrive = f; break; }
    aims.push({ k: b.hand ?? 'R', box, w: wt, stretch: b.stretch ?? 1, lean: b.lean ?? 0, arrive: arrive / d.fps });
  }
  for (const b of sh.beats ?? []) {
    if (b.do !== 'light') continue;
    const by = aims.find(a => a.box === b.box);
    lights.push({ box: b.box, at: b.when === 'aim' && by ? by.arrive : Number(b.at ?? 0) });
  }
  SHOT = { sh, aims, lights, carry, labels };
}
function shotBeats(pose, fi, ft) {
  const f0 = Math.floor(fi), a = fi - f0;
  pose.aim = {};
  for (const m of SHOT.aims) {
    const w = m.w[f0] + ((m.w[f0 + 1] ?? m.w[f0]) - m.w[f0]) * a;
    // aim at the box's top edge, a little short of it, as in the reference
    const b = boxes[m.box], size = b.userData.base * BOX * 237 / 256;
    pose.aim[m.k] = { at: new THREE.Vector3(b.position.x, b.position.y + size * 0.5, 0), w, stretch: m.stretch, short: size * 1.1 };
    // cartoon acting: the body tips toward what it points at
    pose.lean += m.lean * w;
  }
  for (const l of SHOT.lights) lightBox(l.box, ft - l.at);
}

// a shot's set, cleared before another is laid out
function clearSet() {
  for (const m of STACK?.slabs ?? []) { scene.remove(m); m.traverse(o => { if (o.isMesh) { o.material.dispose(); o.geometry.dispose(); } }); }
  STACK = null;
  clearBlocks();
  scene.background = new THREE.Color(PAPER);
  ground.visible = true;
  if (SHOT?.carry) { scene.remove(SHOT.carry.mesh); SHOT.carry.mesh.traverse(o => { if (o.isMesh) { o.material.dispose(); o.geometry.dispose(); } }); }
  SHOT = null;
  for (const a of actors) a.clear();
  label.visible = false;
  burst.visible = false;
  for (const b of boxes) { litBox(b, false); b.scale.setScalar(b.userData.base); }
}
// ---------- run ----------
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  applyView();
}

// a shot of several actors runs its own length (its voice's); one bean, its take's plus a hold
function duration() {
  if (SHOT?.sh.actors) return (SHOT.sh.duration ?? Math.max(1, ...actors.map(a => a.duration ?? (a.doc?.motion ?? []).reduce((s, g) => s + g.sec, 0)))) + SEGMENT_HOLD;
  if (lead.clip) return lead.duration + SEGMENT_HOLD;
  return SHOT ? (SHOT.sh.motion ?? []).reduce((a, g) => a + g.sec, 0) + SEGMENT_HOLD : 8.4;
}
const wrap = t => ((t % duration()) + duration()) % duration();
// a carried prop: on the floor, then on the hands (tilted a little, front up),
// gliding onto its place on the stack as the arms lift, then left there; the
// hands are pulled onto its grips throughout, stretching like rubber hoses
const SLAB_TILT = 0.22;
function carryAt(pose, t) {
  const c = SHOT?.carry;
  if (!c) return false;
  t = wrap(t);
  const [w, h] = c.size, m = c.mesh;
  // the hands close over the slab's top edge, near its back end, over its front
  const K = lead.K, gz = lead.group.position.z;
  const grips = P => {
    const dir = new THREE.Vector3(Math.cos(P.ang), Math.sin(P.ang), 0), up = new THREE.Vector3(-dir.y, dir.x, 0);
    const back = new THREE.Vector3(P.x, P.y, P.z + 0.012).addScaledVector(dir, -w / 2).addScaledVector(up, 0.42 * h);
    const own = v => new THREE.Vector3(v.x / K, v.y / K, (v.z - gz) / K);
    return { R: own(back.clone().addScaledVector(dir, 0.2 * w)), L: own(back.clone().addScaledVector(dir, 0.36 * w)) };
  };
  // its depth: where it rests, then the hands', then the stack's
  const handsZ = (pose.free.L.z + pose.free.R.z) / 2 * K + gz, stackZ = STACK.at(0).z;
  let P, wReach;
  if (t < c.pick) {
    P = c.rest;
    wReach = ss(c.pick - 0.6, c.pick, t);
  } else if (t < c.place) {
    // where the hands would hold it: grips' middle at 28% from the back end
    const mid = pose.free.L.clone().add(pose.free.R).multiplyScalar(0.5);
    const ang = SLAB_TILT * ss(c.pick, c.pick + 0.5, t);
    const held0 = { x: mid.x * K + Math.cos(ang) * 0.22 * w, y: mid.y * K + Math.sin(ang) * 0.22 * w, z: handsZ, ang };
    // taken up from where it rested, toward a point above its place, then down onto it, so it clears the stack's edge
    held0.z = c.rest.z + (handsZ - c.rest.z) * ss(c.pick, c.pick + 0.4, t);
    const u = ss(c.lift, c.place, t), over = 0.16 * (1 - ss(0.7, 1, u));
    P = { x: held0.x + (c.target.x - held0.x) * u, y: held0.y + (c.target.y + over - held0.y) * u, z: held0.z + (stackZ - held0.z) * u, ang: held0.ang * (1 - u) };
    wReach = 1;
  } else {
    // set down with a tiny settle
    P = { ...c.target, z: stackZ, y: c.target.y + 0.025 * (1 - ss(0, 0.12, t - c.place)) };
    wReach = 1 - ss(c.place, c.place + 0.3, t);
  }
  m.position.set(P.x, P.y, P.z);
  m.rotation.z = P.ang;
  const g = grips(P);
  pose.reach = { L: { to: g.L, w: wReach }, R: { to: g.R, w: wReach } };
  return wReach > 0;
}
function labelsAt(t) {
  for (const l of SHOT?.labels ?? []) {
    const age = t - l.at;
    label.visible = age > 0;
    if (!label.visible) continue;
    const u = ss(0, 0.35, age);
    label.material.opacity = u;
    label.position.set(l.x - 0.04 * (1 - u), l.y, -0.4);
    label.scale.setScalar(0.9 + 0.1 * u);
  }
}

// ---------- the 3D view: the same stage from anywhere ----------
// orbit: { yaw, pitch, dist, tx, ty, tz }: the camera turned about a target (yaw 0 = from the front)
const FREE_FOV = 30, FREE_BG = new THREE.Color(0x16181b);
let free = null;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8a80, 2.3));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(-3, 5, 6);
scene.add(sun);
const floorGrid = new THREE.GridHelper(16, 64, 0x6d737a, 0x3a3e44);
floorGrid.position.y = 0.001;
floorGrid.layers.set(ROUND);
scene.add(floorGrid);
const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ color: 0x24272b }));
floorPlane.rotation.x = -Math.PI / 2;
floorPlane.position.y = -0.002;
floorPlane.layers.set(ROUND);
scene.add(floorPlane);
// the shot's frame where the actors are (z = 0): what its camera sees of them
const frameBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: 0x34d2e8 }));
frameBox.layers.set(ROUND);
scene.add(frameBox);
// in the 3D view the ink is lit, and what the shot draws over everything (the
// events' cards and bubbles) takes its place in depth
const lit = new WeakMap(), deep = new WeakMap();
const litOf = m => {
  let t = lit.get(m);
  if (!t) {
    t = new THREE.MeshLambertMaterial({ color: m.color, map: m.map ?? null, vertexColors: m.vertexColors, alphaTest: m.alphaTest, side: m.side });
    if (m.map) Object.assign(t, { transparent: m.transparent, depthWrite: m.depthWrite });
    lit.set(m, t);
  }
  return t;
};
const deepOf = m => { let t = deep.get(m); if (!t) { t = m.clone(); t.depthTest = true; t.depthWrite = true; deep.set(m, t); } t.map = m.map; t.opacity = m.opacity; t.color?.copy(m.color); return t; };
function freeRest() {
  const f = frameRect(), w = f.x1 - f.x0, h = f.y1 - f.y0;
  const aspect = free ? Math.max(0.3, free.canvas.clientWidth / Math.max(1, free.canvas.clientHeight)) : ASPECT;
  const half = Math.tan(FREE_FOV / 2 * Math.PI / 180);
  return { yaw: 0.55, pitch: 0.3, dist: Math.max(w / 2 / (half * aspect), h / 2 / half) * 1.05, tx: (f.x0 + f.x1) / 2, ty: Math.max(0.2, (f.y0 + f.y1) / 2 * 0.6), tz: 0 };
}
// the orbit after a drag of (dx, dy) CSS px: what is under the pointer moves with it
function panFree(o, dx, dy) {
  const k = 2 * o.dist * Math.tan(FREE_FOV / 2 * Math.PI / 180) / Math.max(1, free?.canvas.clientHeight ?? 1);
  const sy = Math.sin(o.yaw), cy = Math.cos(o.yaw), sp = Math.sin(o.pitch), cp = Math.cos(o.pitch);
  return { ...o, tx: o.tx - cy * dx * k - sp * sy * dy * k, ty: o.ty + cp * dy * k, tz: o.tz + sy * dx * k - sp * cy * dy * k };
}
// the 3D view's camera where its orbit has it, for the canvas's size now
function aimFree() {
  const c = free.canvas, w = c.clientWidth, h = c.clientHeight;
  const o = free.orbit ?? freeRest(), pc = free.cam, cp = Math.cos(o.pitch);
  pc.aspect = w / Math.max(1, h);
  pc.updateProjectionMatrix();
  pc.position.set(o.tx + o.dist * Math.sin(o.yaw) * cp, o.ty + o.dist * Math.sin(o.pitch), o.tz + o.dist * Math.cos(o.yaw) * cp);
  pc.lookAt(o.tx, o.ty, o.tz);
  pc.updateMatrixWorld();
  return { pc, w, h };
}
// a stage point in the 3D view (CSS px), null behind its camera
function freePx(x, y, z) {
  if (!free) return null;
  const { pc, w, h } = aimFree(), v = new THREE.Vector3(x, y, z);
  if (v.clone().applyMatrix4(pc.matrixWorldInverse).z >= -pc.near) return null;
  v.project(pc);
  return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h];
}
// the point under (px, py) of the 3D view on the plane through `at` that faces its camera
function freeFrom(px, py, at) {
  if (!free) return at;
  const { pc, w, h } = aimFree(), ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(px / Math.max(1, w) * 2 - 1, 1 - py / Math.max(1, h) * 2), pc);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(pc.getWorldDirection(new THREE.Vector3()), new THREE.Vector3(...at));
  const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
  return hit ? [hit.x, hit.y, hit.z] : at;
}
function renderFree() {
  if (!free) return;
  const c = free.canvas, w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const r = free.renderer, pr = r.getPixelRatio();
  if (c.width !== Math.round(w * pr) || c.height !== Math.round(h * pr)) r.setSize(w, h, false);
  const { pc } = aimFree();
  const f = frameRect();
  frameBox.scale.set(f.x1 - f.x0, (f.y1 - f.y0) * Math.cos(frame.pitch), 1);
  frameBox.rotation.x = -frame.pitch;
  frameBox.position.set((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, 0);
  floorGrid.position.x = floorPlane.position.x = Math.round((f.x0 + f.x1) / 2 / 0.25) * 0.25;
  const swapped = [];
  scene.traverse(ob => {
    if (!ob.isMesh || !ob.material) return;
    const m = ob.material, t = SHADE.has(m) ? litOf(m) : m.depthTest === false ? deepOf(m) : m;
    if (t !== m) { swapped.push(ob, m); ob.material = t; }
  });
  const bg = scene.background;
  scene.background = FREE_BG;
  r.render(scene, pc);
  scene.background = bg;
  for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
}

function renderAt(t) {
  for (const a of actors) {
    const pose = a.pose(SHOT?.sh.actors ? wrap(t) : t);
    // props need the hands where the motion put them, then pull the hands onto them
    if (a === lead && !SHOT?.sh.actors && carryAt(pose, t)) a.applyPose(pose);
    if (holdAt(a, pose, SHOT?.sh.actors ? wrap(t) : t)) a.applyPose(pose);
  }
  labelsAt(wrap(t));
  eventsAt(wrap(t));
  if (opts.follow) { cam.position.x = lead.lastPose.root.x * lead.K + 0.25; cam.updateMatrixWorld(); }
  renderer.render(scene, cam);
  renderFree();
}

// stage point <-> canvas pixel (CSS px), for handles drawn over the canvas
const toPx = (x, y) => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return [((x - cam.position.x - cam.left) / (cam.right - cam.left)) * w, ((shown.cy + shown.viewH / 2 - y) / shown.viewH) * h];
};
const fromPx = (px, py) => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return [cam.position.x + cam.left + (px / w) * (cam.right - cam.left), shown.cy + shown.viewH / 2 - (py / h) * shown.viewH];
};

return {
  loadShot, loadClip(d) { clearSet(); castFor(null); lead.loadClip(d); }, renderAt, resize,
  poseOf: t => lead.poseOf(t),
  get duration() { return duration(); },
  get fps() { return lead.fps; },
  get about() { return SHOT?.sh.about ?? lead.clip?.d.text ?? ''; },
  get segments() { return lead.segments; },
  get lights() { return (SHOT?.lights ?? []).map(l => ({ box: l.box, at: l.at })); },
  get marks() {
    return [
      ...(SHOT?.lights ?? []).map(l => ({ at: l.at, text: `box [${l.box}] lights` })),
      ...(SHOT?.carry ? [{ at: SHOT.carry.pick, text: 'picks the slab up' }, { at: SHOT.carry.place, text: 'sets it on the stack' }] : []),
      ...(SHOT?.sh.events ?? []).map(e => ({ at: e.at, text: e.text ?? e.kind })),
    ];
  },
  /** where the clip's origin sits on the stage and how many stage units a metre is */
  get placement() { return lead.placement; },
  /** the shot's frame on the stage (stage units) */
  frameRect,
  /** look at the stage another way ({cx, cy, viewH}), or null for the shot's frame */
  setView(v) { view = v; applyView(); },
  toPx, fromPx,
  /** tan of the shot camera's tilt: a point at depth z shows at y - z * tilt */
  get tilt() { return TILT; },
  /** the 3D view: draw the stage on a canvas of its own too, from a free camera (null takes it away) */
  attachFree(c) {
    if (free?.canvas === c) return;
    if (free) { free.renderer.dispose(); free = null; }
    if (!c) return;
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    r.setPixelRatio(opts.pixelRatio ?? 2);
    r.outputColorSpace = THREE.SRGBColorSpace;
    const pc = new THREE.PerspectiveCamera(FREE_FOV, 1, 0.02, 200);
    pc.layers.enable(ROUND);
    free = { canvas: c, renderer: r, cam: pc, orbit: null };
  },
  /** the 3D view's camera (null: where it starts, the shot's frame seen from the front right); draws it */
  setFree(o) { if (free) { free.orbit = o; renderFree(); } },
  freeRest, panFree, renderFree,
  /** a stage point (x, y, z) in the 3D view, CSS px; null behind its camera */
  freePx,
  /** the stage point under (px, py) of the 3D view, on the plane through `at` that faces its camera */
  freeFrom,
  /** after renderAt: where the bean's root, hands, feet, wrists and ankles are on the stage */
  rig: () => lead.rig(),
  /** the pins the rig draws (the shot's own, unless set here as the editor changes them) */
  setPins: pins => lead.setPins(pins),
  /** the path the bean is carried along before it has a take (the shot's own, unless set here) */
  setPath: path => lead.setPath(path),
  /** how strongly a pin holds its limb at a time, 0..1 */
  pinWeight: (p, t) => lead.pinWeight(p, t),
  /** a limb on (x, y, z) at time t, for Kimodo's person: {k, root, x0, s} (the pin's fields) */
  pinToClip: (...a) => lead.pinToClip(...a),
  pinAt: p => lead.pinAt(p),
  /** one actor of the shot (the same calls, for that actor), and the actors' ids */
  actor: id => actors.find(a => a.id === id) ?? null,
  get actors() { return actors.map(a => a.id); },
  dispose() {
    for (const a of actors) a.dispose();
    scene.traverse(o => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose(); m?.dispose(); }); });
    renderer.dispose();
    free?.renderer.dispose();
  },
};
}
