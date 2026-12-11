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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.preserve });
renderer.setPixelRatio(opts.pixelRatio ?? 2);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(PAPER);
const ZOOM = opts.zoom ?? 1;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
// The shot's framing: view height in stage units, centre x, ground line as a
// fraction of the frame height from the top (87.6% down, as in the reference).
// An editor may look at the stage another way (setView); the frame stays the shot's.
let frame = { viewH: VIEW_H, cx: 0, groundAt: 0.876 }, view = null;
const aspect = () => { const w = canvas.clientWidth, h = canvas.clientHeight; return w > 0 && h > 0 ? w / h : ASPECT; };
const frameRect = () => {
  const cy = (frame.groundAt - 0.5) * frame.viewH, hw = frame.viewH * ASPECT / 2;
  return { x0: frame.cx - hw, x1: frame.cx + hw, y0: cy - frame.viewH / 2, y1: cy + frame.viewH / 2 };
};
function applyView() {
  const v = view ?? { viewH: frame.viewH / ZOOM, cx: opts.cx ?? frame.cx, cy: opts.cy ?? (frame.groundAt - 0.5) * frame.viewH };
  const a = aspect();
  Object.assign(cam, { left: -v.viewH * a / 2, right: v.viewH * a / 2, top: v.viewH / 2, bottom: -v.viewH / 2 });
  cam.updateProjectionMatrix();
  cam.position.set(v.cx, v.cy, 10);
  cam.lookAt(v.cx, v.cy, 0);
  cam.updateMatrixWorld();
}
function frameView(viewH, cx, groundAt = 0.876) {
  frame = { viewH, cx, groundAt };
  ground.scale.x = viewH / VIEW_H;
  ground.position.x = cx;
  applyView();
}

const ink = new THREE.MeshBasicMaterial({ color: INK });
const inkTop = new THREE.MeshBasicMaterial({ color: INK, transparent: true, depthTest: false, depthWrite: false });
const white = new THREE.MeshBasicMaterial({ color: 0xf6f5f1 });

// ---------- set: ground line, contact shadow, boxes ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(VIEW_H * ASPECT * 0.92, 0.009), new THREE.MeshBasicMaterial({ color: LINE }));
ground.position.set(0, 0, -1);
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
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.06), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
shadow.position.set(0, 0.004, -0.9);
scene.add(shadow);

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
const BOX = 0.36, BOX_GAP = 0.47, BOX_X0 = -0.75;
const boxes = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(BOX, BOX), new THREE.MeshBasicMaterial({ map: boxTex(i, false), transparent: true }));
  m.userData = { plain: m.material.map, lit: boxTex(i, true), base: 1 };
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
  b.material.map = lit ? b.userData.lit : b.userData.plain;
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
// The body group turns with the way the motion heads (its lean and bean curve
// read across the screen); the face and limbs sit on it turned toward the
// camera by the cheat (applyPose)
const body = new THREE.Group();
body.add(new THREE.Mesh(bodyGeo, ink));
scene.add(body);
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
const eyes = [-1, 1].map(() => {
  const e = new THREE.Mesh(eyeGeo, white);
  e.rotation.order = 'YXZ';
  e.scale.set(EYE_W, EYE_H, 1);
  body.add(e);
  return e;
});
function placeEyes(faceAz, blink) {
  eyes.forEach((e, i) => {
    const az = faceAz + (i ? 1 : -1) * EYE_AZ;
    e.position.copy(surface(EYE_S, az, 0.006));
    e.rotation.set(eyeTilt, az, 0);
    e.scale.y = EYE_H * (1 - 0.92 * blink);
  });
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
  g.scale.setScalar(HAND);
  scene.add(g);
  return g;
}
const hands = { L: makeHand(), R: makeHand() };
const FOOT = [0.054, 0.0165, 0.026];
const feet = { L: new THREE.Mesh(handGeo, ink), R: new THREE.Mesh(handGeo, ink) };
for (const f of Object.values(feet)) { f.scale.set(...FOOT); scene.add(f); }

// limbs: rubber-hose tubes along a smooth curve through hip/knee/ankle or shoulder/elbow/wrist
// An arm crossing in front of the body gets a thin paper-coloured outline, as
// in the reference, so dark on dark still reads: a slightly fatter tube drawn
// after the body and before the arm, writing no depth. Over the paper it is
// paper-coloured, so only where it lies over the body does it show (its
// start, at the shoulder, is inside the body and hidden).
const halo = new THREE.MeshBasicMaterial({ color: PAPER, depthWrite: false });
const limbs = {};
function drawLimb(key, pts, radius, edge = 0) {
  const old = limbs[key];
  if (old) { scene.remove(old); old.geometry.dispose(); }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8), ink);
  scene.add(m);
  limbs[key] = m;
  if (edge) {
    const oldH = limbs[key + 'H'];
    if (oldH) { scene.remove(oldH); oldH.geometry.dispose(); }
    const h = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius + edge, 8), halo);
    h.renderOrder = 1;
    m.renderOrder = 2;
    scene.add(h);
    limbs[key + 'H'] = h;
  }
  // round caps where the tube starts and ends
  for (const [i, p] of [[0, pts[0]], [1, pts[pts.length - 1]]]) {
    const capKey = key + i;
    if (!limbs[capKey]) { limbs[capKey] = new THREE.Mesh(handGeo, ink); limbs[capKey].scale.setScalar(radius); scene.add(limbs[capKey]); }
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
// pose.heading: the way the motion goes (the clip's own facing); pose.yaw: the
// way the face is shown, cheated toward the camera. The body leans and bends
// in the heading, so a lean reads across the screen; eyes, shoulders and hips
// sit on it turned by the cheat.
// where the last drawn pose put the shoulders, wrists and ankles (the editor's handles)
const reached = { shoulder: {}, wrist: {}, ankle: {} };
function applyPose(pose) {
  const hd = pose.heading ?? pose.yaw, faceAz = pose.yaw - hd;
  const facing = new THREE.Vector3(Math.sin(pose.yaw), 0, Math.cos(pose.yaw));
  const side = new THREE.Vector3().crossVectors(UP, facing); // character's left
  const hF = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)), hS = new THREE.Vector3().crossVectors(UP, hF);

  body.position.set(pose.root.x, HIP_Y + pose.hipLift, pose.root.z);
  body.quaternion.setFromAxisAngle(hS, pose.lean)
    .multiply(_q.setFromAxisAngle(hF, pose.roll ?? 0))
    .multiply(_q.setFromAxisAngle(UP, hd));
  body.updateMatrixWorld(true);
  placeEyes(faceAz, pose.blink);
  const onFace = (x, y, z) => body.localToWorld(new THREE.Vector3(x, y, z).applyAxisAngle(UP, faceAz));

  shadow.position.x = pose.root.x;

  for (const [k, sgn] of [['L', 1], ['R', -1]]) {
    // legs from under the body; a short rubber-hose leg stretches straight
    // rather than leave its foot behind
    const hip = onFace(sgn * HIP_X, HIP_IN, 0);
    const ankle = pose.feet[k];
    reached.ankle[k] = ankle.clone();
    const legL = Math.max(LEG, hip.distanceTo(ankle) / 0.995);
    const knee = ik2(hip, ankle, legL * 0.5, legL * 0.5, pose.kneePole?.[k] ?? facing);
    drawLimb('leg' + k, [hip, knee, ankle], LIMB_LEG);
    // the ankle sits over the foot's back quarter
    const fy = pose.footYaw?.[k] ?? pose.yaw;
    feet[k].position.copy(ankle).add(new THREE.Vector3(Math.sin(fy), 0, Math.cos(fy)).multiplyScalar(FOOT[0] * 0.5));
    feet[k].position.y = Math.max(ankle.y - 0.004, FOOT[1]);
    feet[k].rotation.y = fy - Math.PI / 2;

    // arms from the body's sides, at the waist
    const shoulder = onFace(sgn * bodyHalfWidth(SH_S) * 0.85, SH_S * BODY_H, -0.01);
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
      // a pin is a point on the stage's plane: the hand stays at its own depth
      wrist = wrist.clone().lerp(reach.flat ? reach.to.clone().setZ(wrist.z) : reach.to, reach.w);
      armL = Math.max(armL, wrist.distanceTo(shoulder) / 0.985);
    }
    // an arm holding a prop bends with its elbow down, whatever the clip's arm did
    const pole = reach?.w > 0 ? elbowPole.clone().lerp(side.clone().multiplyScalar(sgn * 0.3).add(new THREE.Vector3(0, -1, 0)), reach.w) : elbowPole;
    const elbow = ik2(shoulder, wrist, armL * 0.5, armL * 0.5, pole);
    reached.wrist[k] = wrist.clone();
    drawLimb('arm' + k, [shoulder, elbow, wrist], LIMB_ARM, 2 * PX);

    // hand: palm at the wrist, turned along the forearm; the finger slides out to point
    const hand = hands[k];
    // hands on a prop are drawn over it, as in the reference
    const top = !!(reach && reach.w > 0.01);
    hand.traverse(o => { if (o.isMesh) { o.material = top ? inkTop : ink; o.renderOrder = top ? 7 : 2; } });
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
  boxes[2].material.map = lit ? boxes[2].userData.lit : boxes[2].userData.plain;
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
  const hip0 = d.frames.reduce((a, f) => a + f[ix.Hips][1], 0) / n;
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
    d, ix, V, hip0, armLen, heading, speed, n, x0: d.origin ?? CLIP_X0,
    s: d.travel ?? TRAVEL / hip0, sV: HIP_Y / hip0, sArm: (ARM * 0.97) / armLen,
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
  const ft = ((t % (n / d.fps + hold)) + (n / d.fps + hold)) % (n / d.fps + hold);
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
  // feet and hands: along the way the body faces as the clip has them; their
  // sideways spread turned with the face, so hips and feet stay in one frame and
  // the legs never cross. "The way the body faces" is held to the nearest quarter
  // turn (the way it travels) while the hips turn less than ~30°: a person who
  // turns the hips to step up or reach shows that in the body, and the foot or
  // hand still goes as far forward on the stage as it went in the clip (in the
  // hips' own frame a forward step came out at a third of its length). Past ~43°
  // it is the hips' heading, so a body turned well round keeps its legs uncrossed.
  const faceSide = new THREE.Vector3().crossVectors(UP, new THREE.Vector3(Math.sin(pose.yaw), 0, Math.cos(pose.yaw)));
  const quarter = Math.round(hd / (Math.PI / 2)) * (Math.PI / 2), dev = hd - quarter;
  const hdL = quarter + dev * ss(0.55, 0.75, Math.abs(dev));
  const lF = new THREE.Vector3(Math.sin(hdL), 0, Math.cos(hdL)), lS = new THREE.Vector3().crossVectors(UP, lF);
  pose.limbFrame = { F: lF, S: lS, side: faceSide };
  for (const [k, side] of [['L', 'Left'], ['R', 'Right']]) {
    const foot = P(side + 'Foot');
    const ank = place(foot), off = ank.clone().sub(pose.root).setY(0);
    ank.copy(pose.root).addScaledVector(lF, off.dot(lF)).addScaledVector(faceSide, off.dot(lS));
    ank.y = 0.02 + Math.max(0, foot.y - CLIP.footRest[side]) * sV;
    pose.feet[k] = ank;
    const toe = P(side + 'ToeBase').sub(foot).setY(0);
    pose.footYaw[k] = Math.atan2(toe.x, toe.z);
    const knee = P(side + 'Shin'), hip = P(side + 'Leg');
    pose.kneePole[k] = knee.clone().sub(hip.clone().lerp(foot, 0.5));
    const sh = P(side + 'Arm'), el = P(side + 'ForeArm'), wr = P(side + 'Hand');
    // arms too: along the heading as the clip has them, their sideways reach
    // turned with the face, and pushed out the further down the hand hangs
    const out = k === 'L' ? 1 : -1;
    const turn = (v, splay) => {
      const lat = v.dot(lS) * out + splay * Math.max(0, -v.y);
      return lF.clone().multiplyScalar(v.dot(lF)).addScaledVector(faceSide, lat * out).setY(v.y);
    };
    pose.handsOff[k] = turn(wr.clone().sub(sh).multiplyScalar(sArm), SPLAY);
    pose.elbowOff[k] = turn(el.clone().sub(sh.clone().lerp(wr, 0.5)), 0);
    // Kimodo's fingers stay in a relaxed rest pose, so a pointing finger is read
    // from the arm: straight and raised to about shoulder height
    const ext = wr.distanceTo(sh) / CLIP.armLen, up = (wr.y - sh.y) / CLIP.armLen;
    pose.point[k] = ss(0.86, 0.96, ext) * ss(-0.6, -0.3, up);
  }
  // a stride wider than the short legs reach dips the body a little (a walk's
  // bob) rather than stretch a leg more than 5%
  const reach = LEG * 1.05;
  for (const [k, sgn] of [['L', 1], ['R', -1]]) {
    const hip = pose.root.clone().addScaledVector(faceSide, sgn * HIP_X), a = pose.feet[k];
    const h2 = (a.x - hip.x) ** 2 + (a.z - hip.z) ** 2;
    if (h2 < reach * reach) pose.hipLift = Math.min(pose.hipLift, a.y + Math.sqrt(reach * reach - h2) - HIP_IN - HIP_Y);
  }
  if (SHOT) shotBeats(pose, fi, ft);
  return pose;
}

// ---------- a shot: set, framing, a generated clip and its beats ----------
// library/characters/bean/shots/<name>.json; its takes come from kimodo_gen.py
// --shot, which writes renders/characters/bean/<name>/<take>.json
let SHOT = null;
// Load (or reload, in the editor) a shot doc and the take that plays it (null: no
// motion yet, the bean stands at the start of its path)
function loadShot(sh, clip) {
  clearSet();
  CLIP = null;
  if (clip) loadClip(clip);
  if (sh.camera) frameView(sh.camera.viewH ?? VIEW_H, sh.camera.cx ?? 0, sh.camera.ground ?? 0.876);
  if (sh.set?.boxes) layoutBoxes(sh.set.boxes);
  boxes.forEach(b => { b.visible = !!sh.set?.boxes; });
  if (sh.set?.stack) layoutStack(sh.set.stack);
  if (!CLIP) {
    SHOT = { sh, aims: [], lights: [], carry: null, labels: [], stand: sh.path?.[0]?.x ?? sh.actor?.start ?? 0 };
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
      rest: { x: p.x, y: size[1] / 2, ang: 0 },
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
  for (const m of STACK?.slabs ?? []) { scene.remove(m); m.material.dispose(); m.geometry.dispose(); }
  STACK = null;
  if (SHOT?.carry) { scene.remove(SHOT.carry.mesh); SHOT.carry.mesh.material.dispose(); SHOT.carry.mesh.geometry.dispose(); }
  SHOT = null;
  PINS = null;
  PATH = null;
  label.visible = false;
  burst.visible = false;
  for (const b of boxes) { b.material.map = b.userData.plain; b.scale.setScalar(b.userData.base); }
}
// a bean standing still at x, turned a little toward the camera: a shot with no take yet
function standPose(x) {
  const yaw = MAX_TURN * 0.94, heading = Math.PI / 2;
  const root = new THREE.Vector3(x, 0, 0), faceSide = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  return {
    root, yaw, heading, lean: 0, roll: 0, hipLift: 0, blink: 0, point: { L: 0, R: 0 },
    feet: { L: root.clone().addScaledVector(faceSide, 0.045).setY(0.02), R: root.clone().addScaledVector(faceSide, -0.045).setY(0.02) },
    footYaw: { L: heading, R: heading },
    handsOff: { L: faceSide.clone().multiplyScalar(0.075).setY(-0.3), R: faceSide.clone().multiplyScalar(-0.075).setY(-0.3) },
  };
}

// ---------- run ----------
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  applyView();
}

const duration = () => (CLIP ? CLIP.n / CLIP.d.fps + HOLD : SHOT ? (SHOT.sh.motion ?? []).reduce((a, g) => a + g.sec, 0) + HOLD : LOOP);
const wrap = t => ((t % duration()) + duration()) % duration();
// with no take yet, the bean stands, carried along the path as the take will be (kimodo_gen.py's easing)
let PATH = null;
const pathNow = () => PATH ?? SHOT?.sh.path ?? [];
function pathX(t) {
  const k = pathNow();
  if (!k.length) return SHOT?.stand ?? 0;
  if (t <= k[0].t) return k[0].x;
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i].t && k[i].t > k[i - 1].t) {
      const u = (t - k[i - 1].t) / (k[i].t - k[i - 1].t);
      return k[i - 1].x + (k[i].x - k[i - 1].x) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65);
    }
  }
  return k.at(-1).x;
}
const poseOf = t => (CLIP ? clipPose(t) : SHOT ? standPose(pathX(t)) : poseAt(t));
// a carried prop: on the floor, then on the hands (tilted a little, front up),
// gliding onto its place on the stack as the arms lift, then left there; the
// hands are pulled onto its grips throughout, stretching like rubber hoses
const TILT = 0.22;
function carryAt(pose, t) {
  const c = SHOT?.carry;
  if (!c) return false;
  t = wrap(t);
  const [w, h] = c.size, m = c.mesh;
  // the hands close over the slab's top edge, near its back end
  const grips = P => {
    const dir = new THREE.Vector3(Math.cos(P.ang), Math.sin(P.ang), 0), up = new THREE.Vector3(-dir.y, dir.x, 0);
    const back = new THREE.Vector3(P.x, P.y, 0).addScaledVector(dir, -w / 2).addScaledVector(up, 0.42 * h);
    return { R: back.clone().addScaledVector(dir, 0.2 * w), L: back.clone().addScaledVector(dir, 0.36 * w) };
  };
  let P, wReach, held = false;
  if (t < c.pick) {
    P = c.rest;
    wReach = ss(c.pick - 0.6, c.pick, t);
  } else if (t < c.place) {
    // where the hands would hold it: grips' middle at 28% from the back end
    const mid = pose.free.L.clone().add(pose.free.R).multiplyScalar(0.5);
    const ang = TILT * ss(c.pick, c.pick + 0.5, t);
    const held0 = { x: mid.x + Math.cos(ang) * 0.22 * w, y: mid.y + Math.sin(ang) * 0.22 * w, ang };
    // toward a point above its place, then down onto it, so it clears the stack's edge
    const u = ss(c.lift, c.place, t), over = 0.16 * (1 - ss(0.7, 1, u));
    P = { x: held0.x + (c.target.x - held0.x) * u, y: held0.y + (c.target.y + over - held0.y) * u, ang: held0.ang * (1 - u) };
    wReach = 1;
    held = true;
  } else {
    // set down with a tiny settle
    P = { ...c.target, y: c.target.y + 0.025 * (1 - ss(0, 0.12, t - c.place)) };
    wReach = 1 - ss(c.place, c.place + 0.3, t);
  }
  m.position.set(P.x, P.y, held ? 0.3 : t < c.pick ? 0.1 : -0.5);
  m.rotation.z = P.ang;
  m.material.depthTest = !held;
  m.renderOrder = held ? 5 : 0;
  const g = grips(P);
  pose.reach = {
    L: { to: g.L.setZ(pose.free.L.z), w: wReach },
    R: { to: g.R.setZ(pose.free.R.z), w: wReach },
  };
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

// ---------- pins: a hand or foot on a spot of the stage at a time ----------
// shot.pins = [{limb: LH|RH|LF|RF, t, to?, x, y, k, root, x0, s}]: the limb eases
// onto (x, y) over PIN_EASE s before t, stays to `to` and lets go as slowly. The
// take was asked for it too (kimodo_gen.py: k, root are the spot for Kimodo's
// person, from pinToClip); here the bean's limb is put exactly on it.
const PIN_EASE = 0.35;
let PINS = null;
const pinsNow = () => PINS ?? SHOT?.sh.pins ?? [];
const pinWeight = (p, t) => ss(p.t - PIN_EASE, p.t, t) * (1 - ss(p.to ?? p.t, (p.to ?? p.t) + PIN_EASE, t));
function pinsAt(pose, t) {
  for (const p of pinsNow()) {
    const w = pinWeight(p, t);
    if (w <= 0) continue;
    const k = p.limb[0], to = new THREE.Vector3(p.x, p.y, 0);
    if (p.limb[1] === 'H') (pose.reach ??= {})[k] = { to, w, flat: true };
    else if (pose.feet?.[k]) pose.feet[k] = pose.feet[k].clone().lerp(to.setZ(pose.feet[k].z).setY(Math.max(0.02, p.y)), w);
  }
}
// Where a limb on (x, y) at time t is for Kimodo's person, in metres: the arm or
// leg laid as the rig draws it, undone. A hand is measured from the shoulder (the
// bean's arm is the person's, scaled by sArm), a foot from the ground. With no take
// yet, a person of usual size standing where the path has the body.
function pinToClip(limb, t, x, y) {
  const k = limb[0], side = k === 'L' ? 'Left' : 'Right', hand = limb[1] === 'H';
  const saved = PINS;
  PINS = [];
  const pose = poseOf(t);
  applyPose(pose);
  PINS = saved;
  const bs = reached.shoulder[k];
  let toV, rootV, x0, s;
  if (CLIP) {
    const { V, n, d } = CLIP;
    const fi = Math.max(0, Math.min(n - 1, t * d.fps)), f0 = Math.floor(fi), f1 = Math.min(n - 1, f0 + 1), a = fi - f0;
    const P = nm => V(f0, nm).lerp(V(f1, nm), a);
    rootV = P('Hips');
    // clipPose lays a limb's offset out as lF (forward) and lS (sideways, turned
    // onto the face's side): on the stage's x, A per unit of the clip's forward and
    // B per unit of its depth. The depth stays as the take has it; forward is solved.
    const { F: lF, S: lS, side: fs } = pose.limbFrame;
    const A = lF.x * lF.x + fs.x * lS.x, B = lF.x * lF.z + fs.x * lS.z;
    const solve = (dx, depth, plain) => (Math.abs(A) > 0.25 ? (dx - B * depth) / A : plain);
    if (hand) {
      // the bean's wrist = its shoulder + turn((wrist - shoulder) * sArm, SPLAY)
      const sh = P(side + 'Arm'), out = k === 'L' ? 1 : -1;
      const vy = (y - bs.y) / CLIP.sArm, vz = P(side + 'Hand').z - sh.z;
      const dx = x - bs.x - fs.x * out * SPLAY * Math.max(0, -(y - bs.y));
      const vx = solve(dx, vz * CLIP.sArm, x - bs.x) / CLIP.sArm;
      toV = new THREE.Vector3(sh.x + vx, sh.y + vy, sh.z + vz);
    } else {
      // the ankle = root + its offset laid out the same way; its height from the planted foot
      const fz = P(side + 'Foot').z, root = pose.root;
      const u = solve(x - root.x, fz * CLIP.s - root.z, x - root.x);
      toV = new THREE.Vector3((root.x + u - CLIP.x0) / CLIP.s, CLIP.footRest[side] + (Math.max(0.02, y) - 0.02) / CLIP.sV, fz);
    }
    ({ x0, s } = CLIP);
    const yaw = Number(opts.yaw ?? d.stageYaw ?? 90) * Math.PI / 180, c = Math.cos(yaw), sn = Math.sin(yaw);
    const back = v => [v.x * c - v.z * sn, v.y, v.x * sn + v.z * c];
    const r = back(rootV);
    return { k: back(toV).map(v => Math.round(v * 1000) / 1000), root: [r[0], r[2]].map(v => Math.round(v * 1000) / 1000), x0, s };
  }
  // no take: Kimodo's axes straight (forward +z along the stage, the person's left +x)
  s = TRAVEL_PER_METRE; x0 = pathNow()[0]?.x ?? SHOT?.stand ?? 0;
  const hip0 = 0.94, sArm = (ARM * 0.97) / 0.56, sV = HIP_Y / hip0, lat = k === 'L' ? 0.16 : -0.16;
  const rz = (pose.root.x - x0) / s;
  const kk = hand ? [lat * 1.3, 1.3 + (y - bs.y) / sArm, rz + (x - bs.x) / sArm] : [lat * 0.6, 0.08 + (Math.max(0.02, y) - 0.02) / sV, (x - x0) / s];
  return { k: kk.map(v => Math.round(v * 1000) / 1000), root: [0, Math.round(rz * 1000) / 1000], x0, s };
}

let lastPose = null;
function renderAt(t) {
  const pose = poseOf(t);
  pinsAt(pose, t);
  applyPose(pose);
  // props need the hands where the motion put them, then pull the hands onto them
  if (carryAt(pose, t)) applyPose(pose);
  labelsAt(wrap(t));
  if (opts.follow) { cam.position.x = pose.root.x + 0.25; cam.updateMatrixWorld(); }
  renderer.render(scene, cam);
  lastPose = pose;
}

// stage point <-> canvas pixel (CSS px), for handles drawn over the canvas
const toPx = (x, y) => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return [((x - cam.position.x - cam.left) / (cam.right - cam.left)) * w, ((cam.position.y + cam.top - y) / (cam.top - cam.bottom)) * h];
};
const fromPx = (px, py) => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return [cam.position.x + cam.left + (px / w) * (cam.right - cam.left), cam.position.y + cam.top - (py / h) * (cam.top - cam.bottom)];
};

return {
  loadShot, loadClip(d) { clearSet(); loadClip(d); }, renderAt, resize, poseOf,
  get duration() { return duration(); },
  get fps() { return CLIP?.d.fps ?? 30; },
  get about() { return SHOT?.sh.about ?? CLIP?.d.text ?? ''; },
  get segments() { return (CLIP?.d.segments ?? []).map(g => ({ text: g.text, from: g.start / CLIP.d.fps, to: (g.start + g.frames) / CLIP.d.fps })); },
  get lights() { return (SHOT?.lights ?? []).map(l => ({ box: l.box, at: l.at })); },
  get marks() {
    return [
      ...(SHOT?.lights ?? []).map(l => ({ at: l.at, text: `box [${l.box}] lights` })),
      ...(SHOT?.carry ? [{ at: SHOT.carry.pick, text: 'picks the slab up' }, { at: SHOT.carry.place, text: 'sets it on the stack' }] : []),
    ];
  },
  /** where the clip's origin sits on the stage and how many stage units a metre is */
  get placement() { return CLIP ? { x0: CLIP.x0, s: CLIP.s } : null; },
  /** the shot's frame on the stage (stage units) */
  frameRect,
  /** look at the stage another way ({cx, cy, viewH}), or null for the shot's frame */
  setView(v) { view = v; applyView(); },
  toPx, fromPx,
  /** after renderAt: where the bean's root, hands, feet, wrists and ankles are on the stage */
  rig() {
    if (!lastPose) return null;
    const p = v => [v.x, v.y];
    const two = o => ({ L: p(o.L), R: p(o.R) });
    return {
      root: p(lastPose.root), hands: { L: p(hands.L.position), R: p(hands.R.position) }, feet: { L: p(feet.L.position), R: p(feet.R.position) },
      wrists: two(reached.wrist), ankles: two(reached.ankle), top: body.localToWorld(new THREE.Vector3(0, BODY_H, 0)).y,
    };
  },
  /** the pins the rig draws (the shot's own, unless set here as the editor changes them) */
  setPins(pins) { PINS = pins; },
  /** the path the bean is carried along before it has a take (the shot's own, unless set here) */
  setPath(path) { PATH = path; },
  /** how strongly a pin holds its limb at a time, 0..1 */
  pinWeight,
  /** a limb on (x, y) at time t, for Kimodo's person: {k, root, x0, s} (the pin's fields) */
  pinToClip,
  dispose() {
    scene.traverse(o => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose(); m?.dispose(); }); });
    renderer.dispose();
  },
};
}
