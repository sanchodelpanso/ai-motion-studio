// The airport lesson's stage, version 4 (showcases/english/lesson-plan.md "Version 4"): an illustrated terminal in
// layers. Four scenes (the check-in desk, the scales, the concourse under the departures board, the gate), each a
// background picture far off, the things in front of it nearer (the counter, Amy, a passenger, a queue post, the
// traveller's suitcase), so a camera that moves or a pointer that drifts sees them slide against each
// other. The pictures are generated (Higgsfield Nano Banana, showcases/english/v4/gen.sh) with nothing to read on them;
// every word and number is drawn here: the departures board's split-flap rows, the scales' display, the signs, the
// luggage tag. (The passport lies over the cards, so it is the page's own: editorial.ts.)
// A layer is placed by where it shows from the home camera (px of a 1440 × 810 frame, the camera 1511.5 away with a
// 30° lens, looking straight at the part's origin) and how deep it lies (z; 0 the counter's plane, nearer is +).
// Amy is a rig of drawn states in one frame (welcome, wave, listen, check, skeptic, nod, explain): the state asked for
// takes over, settling from where the last one's head was, she breathes, and she blinks (a patch of closed eyes over the open ones).
// Channels:
// - show: which step's scene, in the lesson's order (ORDER); between two different ones, a dip through paper;
// - amy: her state (0 welcome, 1 wave, 2 listen, 3 check, 4 skeptic, 5 nod, 6 explain);
// - queue: 1 the queue's things there (the post and its belt, the passenger ahead) → 0 gone as the camera steps up;
// - walk: 0 → 1 the passenger ahead walking off;
// - shoes / book / jacket / bottle: 0 in the suitcase → 1 in the carry-on (the jacket: worn); the display reads the weight;
// - unit: 0 kilos, 1 pounds on the display;
// - board, boardStep (added): the departures board: 0 Lisbon's gate not shown, 1 shown as 14 (flipping between);
//   2 at 10:10, Lisbon boarding; 3 Lyon's gate flipped from 22 to 40;
// - lit: 1 the Lisbon row lit on the board (found);
// - held: the thing being dragged out of the case (1 … 4, HELD), not drawn in it meanwhile;
// - drift: 0 → 1 a slow sway while a step rests.
const D0 = 1511.5, HW = 1440, HH = 810;
const FONT = '"Lesson Roboto Condensed", "Lesson DM Sans", sans-serif';
const INK = '#1B2A4A', CREAM = '#F7F3EA', IVORY = '#EFE8D8', TERRA = '#C86D51', SAGE = '#6E9B7B', GOLD = '#D9B872';
// the step's scene, in the lesson's order
const ORDER = ['desk', 'desk', 'concourse', 'desk', 'desk', 'scale', 'desk', 'desk', 'concourse', 'gate'];
const STATES = ['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain'];
// where each state's face is across its frame (px of 844), for settling from one to the next
const HEADX = { welcome: 410, wave: 453, listen: 411, check: 380, skeptic: 392, nod: 398, explain: 330 };
const BLINKS = ['welcome', 'wave', 'listen', 'skeptic', 'explain'];
const HELD = ['shoes', 'book', 'jacket', 'bottle'];
const BAG = { start: 24.6, limit: 23, parts: { shoes: .9, book: .8, jacket: .7, bottle: .6 } };
// the board's flights: flight, destination, boarding time, gate, status early and late
const FLIGHTS = [
  ['BA458', 'MADRID', '09:55', '7', 'BOARDING', 'DEPARTED'],
  ['BA502', 'LISBON', '10:10', '14', 'ON TIME', 'BOARDING'],
  ['BA834', 'DUBLIN', '10:25', '31', 'ON TIME', 'ON TIME'],
  ['BA520', 'LYON', '10:40', '22', 'ON TIME', 'ON TIME'],
  ['BA552', 'ROME', '11:05', '9', 'ON TIME', 'ON TIME'],
];
const LISBON = 1, LYON = 3;

// each scene: its background (the picture's px size, how many home px one of its px is, the px at the frame's
// middle, its depth), and what stands in it
const SCENES = {
  desk: {
    bg: { asset: 'desk', pw: 1344, ph: 768, m: 1.307, cx: 672, cy: 384, z: -900 },
    amy: { cx: 978, top: 272, h: 344, z: -40 },
    layers: [
      { id: 'passenger', asset: 'passenger', at: [352, 500], w: 152, z: -120, order: 5, gate: 'queue' },
      { id: 'counter', asset: 'counter', at: [792, 664], w: 637, z: 0, order: 6 },
      { id: 'suitcase', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
      { id: 'tag', draw: 'tag', at: [1062, 730], w: 150, h: 120, rot: 0, z: 440, order: 11 },
      { id: 'stanchion', asset: 'stanchion', at: [60, 700], w: 420, z: 560, order: 12, gate: 'queue' },
    ],
    // points for bubbles and pins, home px and depth
    anchors: { suitcase: [952, 800, 430], tag: [1074, 742, 440], monitor: [720, 430, 0] },
  },
  scale: {
    bg: { asset: 'scale', pw: 1484, ph: 768, m: 1.13, cx: 682, cy: 364.6, z: -300 },
    amy: { cx: 955, top: 118, h: 322, z: -300, order: 1 },
    front: { asset: 'scale-front', order: 2 }, near: { asset: 'scale-near', order: 2.8 },
    // the display's screen and the things in the case, in the picture's px
    on: [{ draw: 'lcd', corners: [[274, 359], [467, 349], [486, 446], [294, 467]], w: 520, h: 270 }],
    things: {
      jacket: { asset: 'item-jacket', from: [748, 590], w: 118, to: [960, 610] },
      book: { asset: 'item-book', from: [655, 590], w: 72, to: [1056, 608] },
      shoes: { asset: 'item-shoes', from: [562, 574], w: 84, to: [1004, 598] },
      bottle: { asset: 'item-bottle', from: [826, 566], w: 36, to: [948, 596] },
    },
    regions: { holdall: [836, 548, 1110, 768], case: [448, 430, 868, 716] },
    layers: [],
    panchors: { display: [380, 405], hang: [318, 452], holdall: [962, 588], case: [650, 520], bottleSpot: [948, 590], 'item-shoes': [562, 574], 'item-book': [655, 590], 'item-jacket': [748, 590], 'item-bottle': [826, 566] },
  },
  concourse: {
    bg: { asset: 'concourse', pw: 1344, ph: 768, m: 1.16, cx: 672, cy: 362.4, z: -600 },
    on: [
      { draw: 'board', corners: [[441, 110], [903, 110], [903, 317], [441, 317]], w: 1848, h: 828, rows: true },
      { draw: 'gate', corners: [[884, 350], [974, 350], [974, 385], [884, 385]], w: 400, h: 156 },
    ],
    layers: [
      { id: 'traveller', asset: 'traveller', at: [946, 596], w: 300, z: 260, order: 6, gate: 'late' },
      { id: 'suitcase3', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
    ],
    panchors: { board: [672, 213], gateSign: [943, 368] },
  },
  gate: {
    bg: { asset: 'gate', pw: 1344, ph: 768, m: 1.12, cx: 672, cy: 384, z: -600 },
    on: [{ draw: 'gate', corners: [[912, 279], [1014, 279], [1014, 317], [912, 317]], w: 408, h: 152 }],
    layers: [
      { id: 'suitcase4', asset: 'suitcase', at: [952, 898], w: 366, z: 430, order: 10 },
    ],
    panchors: { jet: [520, 330], door: [962, 300] },
  },
};

// ---- placing ----
const __s = (z) => (D0 - z) / D0;
// a home point (px) at a depth, in the part's own space
const __at = (hx, hy, z) => [(hx - HW / 2) * __s(z), (HH / 2 - hy) * __s(z), z];
// a background's px as a home point
const __home = (bg, u, v) => [HW / 2 + (u - bg.cx) * bg.m, HH / 2 + (v - bg.cy) * bg.m];
function __mat(tex, o) { return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...(o ?? {}) }); }
function __texOf(id) { const a = asset(id); if (!a) return { t: null, a: null }; const t = new THREE.Texture(a.img); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, a }; }
function __canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, x: c.getContext('2d'), t, key: '' }; }
// the unit square onto four corners (top left, top right, bottom right, bottom left), as a projective map
function __quad([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { const det = dx1 * dy2 - dx2 * dy1; g = (dx3 * dy2 - dx2 * dy3) / det; h = (dx1 * dy3 - dx3 * dy1) / det; }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (s, t) => { const w = g * s + h * t + 1; return [(a * s + b * t + x0) / w, (d * s + e * t + y0) / w]; };
}
// a picture drawn in code over four corners of its parent's unit plane (corners as fractions: x right, y down)
function __over(tex, corners) {
  const geo = new THREE.PlaneGeometry(1, 1, 8, 8), pos = geo.attributes.position, uv = geo.attributes.uv, map = __quad(corners);
  for (let i = 0; i < pos.count; i++) { const [u, v] = map(uv.getX(i), 1 - uv.getY(i)); pos.setXYZ(i, u - .5, .5 - v, 0); }
  pos.needsUpdate = true; geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, __mat(tex)); m.raycast = () => {};
  return m;
}

// ---- what is drawn in code ----
const __font = (wt, px) => `${wt} ${Math.round(px)}px ${FONT}`;
// the departures board: a cream header, then rows of split-flap tiles; Lisbon's row lit sage once it is the learner's
function __flapChar(n) { return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[(n * 7 + 3) % 36]; }
function __board(s, v, lit) {
  const flipA = v > 1e-3 && v < 1 - 1e-3, flipB = v > 2 + 1e-3 && v < 3 - 1e-3, late = v >= 2 - 1e-3, tick = Math.floor(v * 36);
  const key = `${late}|${flipA ? tick : v >= 1 - 1e-3}|${flipB ? tick : v >= 3 - 1e-3}|${lit > .5}`;
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = '#16233F'; x.fillRect(0, 0, w, h);
  const pad = w * .022, head = h * .135, labels = h * .085, top = pad + head + labels, rowH = (h - top - pad * .7) / FLIGHTS.length;
  // the header
  x.fillStyle = '#EFE6CF'; x.beginPath(); x.roundRect(pad, pad, w - pad * 2, head, 10); x.fill();
  x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = __font(700, head * .56);
  x.fillText('DEPARTURES', pad + head * 1.25, pad + head * .54);
  // a little plane in a navy square
  x.fillStyle = INK; x.beginPath(); x.roundRect(pad + head * .2, pad + head * .16, head * .8, head * .68, 6); x.fill();
  x.save(); x.translate(pad + head * .6, pad + head * .5); x.scale(head / 60, head / 60); x.fillStyle = '#EFE6CF';
  x.beginPath(); x.moveTo(14, 0); x.lineTo(3, -3); x.lineTo(-4, -13); x.lineTo(-8, -13); x.lineTo(-4, -3); x.lineTo(-11, -3); x.lineTo(-14, -8); x.lineTo(-16, -8); x.lineTo(-14, 0); x.lineTo(-16, 8); x.lineTo(-14, 8); x.lineTo(-11, 3); x.lineTo(-4, 3); x.lineTo(-8, 13); x.lineTo(-4, 13); x.lineTo(3, 3); x.closePath(); x.fill(); x.restore();
  x.textAlign = 'right'; x.font = __font(600, head * .5); x.fillStyle = INK; x.fillText(late ? '10:10' : '09:40', w - pad - head * .4, pad + head * .54);
  // columns: flight, destination, time, gate, status, in tiles
  const tw = (w - pad * 2) / 35, cols = [0, 6, 14.5, 20.5, 24], lens = [5, 7, 5, 3, 11];
  x.textAlign = 'left'; x.font = __font(600, labels * .46); x.fillStyle = '#AEB8CC';
  ['FLIGHT', 'DESTINATION', 'BOARDS', 'GATE', 'STATUS'].forEach((t, i) => x.fillText(t, pad + cols[i] * tw + tw * .12, pad + head + labels * .58));
  FLIGHTS.forEach((f, r) => {
    const y = top + r * rowH, th = rowH * .8, ty = y + (rowH - th) / 2;
    let [flight, dest, time, gate, early, later] = f, status = late ? later : early, row = null, ink = '#F3EBD8', statusInk = /BOARDING/.test(status) ? '#A9D4B2' : /DEPARTED/.test(status) ? '#8A93A8' : '#F3EBD8';
    if (r === LISBON) {
      if (v < 1 - 1e-3) gate = flipA ? __flapChar(tick) + __flapChar(tick + 5) : '--';
      if (lit > .5 || late) { row = SAGE; ink = '#FFFFFF'; statusInk = '#FFFFFF'; }
    }
    if (r === LYON && v > 2 + 1e-3) { gate = flipB ? __flapChar(tick + 2) + __flapChar(tick + 9) : '40'; status = flipB ? 'GATE' : 'GATE CHANGE'; statusInk = '#F0B49E'; }
    const dim = late && r !== LISBON && !(r === LYON && v > 2 + 1e-3) ? .62 : 1;
    [flight, dest, time, gate, status].forEach((text, ci) => {
      for (let k = 0; k < lens[ci]; k++) {
        const tx = pad + (cols[ci] + k) * tw, chr = text[k] ?? '';
        x.fillStyle = row ? (ci === 3 ? '#F7F3EA' : '#7FAE8B') : '#22335A'; x.globalAlpha = row ? 1 : .95;
        x.beginPath(); x.roundRect(tx + 1.5, ty, tw - 3, th, 4); x.fill();
        x.fillStyle = 'rgba(8, 14, 30, .38)'; x.fillRect(tx + 1.5, ty + th / 2 - 1, tw - 3, 2);
        if (!chr || chr === ' ') continue;
        x.globalAlpha = dim; x.textAlign = 'center'; x.font = __font(600, th * .62);
        x.fillStyle = row && ci === 3 ? INK : ci === 4 ? statusInk : ink; x.fillText(chr, tx + tw / 2, ty + th * .54);
      }
    });
    x.globalAlpha = 1;
  });
  s.t.needsUpdate = true;
}
// the scales' display: the weight in seven segments, terracotta over the limit, sage within it; kilos or pounds
const __SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function __digit(x, d, X, Y, w, h, t, on, off) {
  const half = h / 2, segs = { a: [X + t * .6, Y, w - t * 1.2, t, 0], g: [X + t * .6, Y + half - t / 2, w - t * 1.2, t, 0], d: [X + t * .6, Y + h - t, w - t * 1.2, t, 0], f: [X, Y + t * .6, t, half - t * .7, 1], b: [X + w - t, Y + t * .6, t, half - t * .7, 1], e: [X, Y + half + t * .1, t, half - t * .7, 1], c: [X + w - t, Y + half + t * .1, t, half - t * .7, 1] };
  for (const [k, [sx, sy, sw, sh, v]] of Object.entries(segs)) {
    x.fillStyle = (__SEGS[d] ?? '').includes(k) ? on : off;
    x.beginPath();
    if (!v) { x.moveTo(sx, sy + sh / 2); x.lineTo(sx + sh / 2, sy); x.lineTo(sx + sw - sh / 2, sy); x.lineTo(sx + sw, sy + sh / 2); x.lineTo(sx + sw - sh / 2, sy + sh); x.lineTo(sx + sh / 2, sy + sh); }
    else { x.moveTo(sx + sw / 2, sy); x.lineTo(sx + sw, sy + sw / 2); x.lineTo(sx + sw, sy + sh - sw / 2); x.lineTo(sx + sw / 2, sy + sh); x.lineTo(sx, sy + sh - sw / 2); x.lineTo(sx, sy + sw / 2); }
    x.closePath(); x.fill();
  }
}
function __lcd(s, kg, lb) {
  const over = kg > BAG.limit + 1e-6, text = (lb ? kg * 2.20462 : kg).toFixed(1), key = `${text}${over}${lb}`;
  if (s.key === key) return;
  s.key = key;
  const { x, c } = s, w = c.width, h = c.height, on = over ? '#F08A66' : '#9BD3A6', off = over ? 'rgba(240, 138, 102, .09)' : 'rgba(155, 211, 166, .09)';
  x.fillStyle = '#121C33'; x.fillRect(0, 0, w, h);
  x.save(); x.shadowColor = on; x.shadowBlur = h * .05;
  const dh = h * .56, dw = dh * .5, t = dh * .12, y0 = (h - dh) / 2, chars = text.padStart(4, ' ').split('');
  let X = w * .09;
  for (const ch of chars) {
    if (ch === '.') { x.fillStyle = on; x.beginPath(); x.arc(X + t * .2, y0 + dh - t / 2, t * .55, 0, Math.PI * 2); x.fill(); X += t * 1.6; continue; }
    __digit(x, ch === ' ' ? -1 : +ch, X, y0, dw, dh, t, on, off); X += dw + t * 1.3;
  }
  x.restore();
  x.fillStyle = on; x.font = __font(600, h * .24); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillText(lb ? 'lb' : 'kg', w * .79, y0 + dh);
  s.t.needsUpdate = true;
}
// a gate's sign: white on navy
function __gate(s, early) {
  const key = early ? 'gates' : 'gate';
  if (s.key === key) return; s.key = key;
  const { x, c } = s, w = c.width, h = c.height;
  x.fillStyle = INK; x.beginPath(); x.roundRect(0, 0, w, h, 14); x.fill();
  x.fillStyle = CREAM; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = __font(600, h * .58); x.fillText(early ? 'Gates' : 'Gate 14', w / 2, h * .54);
  s.t.needsUpdate = true;
}
// the luggage tag: kraft paper, a hole, the route, hanging on a cord from the suitcase's handle
function __tag(s) {
  if (s.key) return; s.key = 'tag';
  const { x, c } = s, w = c.width, h = c.height, u = w / 150;
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#5B3A1E'; x.lineWidth = 3 * u; x.lineCap = 'round';
  x.beginPath(); x.moveTo(4 * u, 8 * u); x.bezierCurveTo(26 * u, 4 * u, 34 * u, 26 * u, 44 * u, 40 * u); x.stroke();
  x.beginPath(); x.moveTo(4 * u, 16 * u); x.bezierCurveTo(16 * u, 34 * u, 30 * u, 40 * u, 44 * u, 42 * u); x.stroke();
  x.save(); x.translate(40 * u, 38 * u); x.rotate(.42);
  const W = 96 * u, H = 46 * u;
  x.fillStyle = '#E3C79A'; x.beginPath(); x.moveTo(14 * u, -H / 2); x.lineTo(W - 6 * u, -H / 2); x.arcTo(W, -H / 2, W, -H / 2 + 6 * u, 6 * u); x.lineTo(W, H / 2 - 6 * u); x.arcTo(W, H / 2, W - 6 * u, H / 2, 6 * u); x.lineTo(14 * u, H / 2); x.lineTo(-2 * u, 10 * u); x.lineTo(-2 * u, -10 * u); x.closePath(); x.fill();
  x.strokeStyle = '#A47C46'; x.lineWidth = 1.8 * u; x.stroke();
  x.fillStyle = '#7A5A30'; x.beginPath(); x.arc(8 * u, 0, 4 * u, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3A2A14'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = __font(700, 21 * u); x.fillText('LHR-LIS', W * .57, 1.5 * u);
  x.restore();
  s.t.needsUpdate = true;
}
const __DRAW = { tag: __tag };

// the pointer over the page, -1 … 1 across the window (one listener for the page; none where there is no window)
const __ptr = (globalThis.__airportPtr ??= (() => {
  const p = { x: 0, y: 0, sx: 0, sy: 0 };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pointermove', e => { p.x = Math.max(-1, Math.min(1, e.clientX / Math.max(1, window.innerWidth) * 2 - 1)); p.y = Math.max(-1, Math.min(1, e.clientY / Math.max(1, window.innerHeight) * 2 - 1)); }, { passive: true });
  return p;
})());

// ---- Amy: her states on one plane each, the plane's foot at the group's origin ----
function __amy(def) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
  const a0 = asset('amy-welcome'), ar = a0 ? a0.w / a0.h : .905, w = def.h * ar, s = __s(def.z);
  const p = __at(def.cx, def.top + def.h, def.z);
  g.position.set(p[0], p[1], p[2]);
  const body = new THREE.Group(); body.scale.set(w * s, def.h * s, 1); g.add(body);
  const states = STATES.map(st => { const { t } = __texOf(`amy-${st}`), m = new THREE.Mesh(geo, __mat(t)); m.raycast = () => {}; m.visible = false; body.add(m); return m; });
  const blinks = {};
  for (const st of BLINKS) { const { t } = __texOf(`amy-${st}-blink`); if (!t) continue; const m = new THREE.Mesh(geo, __mat(t)); m.raycast = () => {}; m.visible = false; body.add(m); blinks[st] = m; }
  // a region for her (clicks, comments)
  const hit = named(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })), 'amy'); body.add(hit);
  return { g, body, states, blinks, state: 0, prev: 0, since: -9, def, w, head: [def.cx + w * .02, def.top + def.h * .04, def.z], face: [def.cx + w * .02, def.top + def.h * .15, def.z], mouth: [def.cx - w * .16, def.top + def.h * .2, def.z] };
}

function build() {
  const g = new THREE.Group(), anchors = {}, scenes = {}, unit = new THREE.PlaneGeometry(1, 1);
  const ghost = new THREE.MeshBasicMaterial({ visible: false });
  for (const [id, def] of Object.entries(SCENES)) {
    const sg = named(new THREE.Group(), id), sc = { id, g: sg, mats: [], amy: null, things: {}, draws: [], gated: [], sway: [], def };
    const push = (mesh, order, z) => { mesh.renderOrder = order; sc.mats.push({ mesh, base: 1 }); sc.sway.push({ mesh, z, x0: mesh.position.x, y0: mesh.position.y }); return mesh; };
    // the background, and what is drawn on it
    const bg = def.bg, { t: bt } = __texOf(bg.asset), plane = new THREE.Mesh(unit, __mat(bt, { color: bt ? '#FFFFFF' : '#D9C9A8' }));
    const bc = __home(bg, bg.pw / 2, bg.ph / 2), bp = __at(bc[0], bc[1], bg.z), bs = __s(bg.z);
    plane.position.set(bp[0], bp[1], bp[2]); plane.scale.set(bg.pw * bg.m * bs, bg.ph * bg.m * bs, 1); plane.raycast = () => {};
    sg.add(named(push(plane, 0, bg.z), `${id} picture`));
    for (const o of def.on ?? []) {
      const s = __canvas(o.w, o.h), m = __over(s.t, o.corners.map(([u, v]) => [u / bg.pw, v / bg.ph]));
      m.renderOrder = .5; plane.add(m); sc.mats.push({ mesh: m, base: 1 }); sc.draws.push({ kind: o.draw, s });
      // the board's rows, each a region to tap
      if (o.rows) {
        const [[x0, y0], , [x1, y1]] = o.corners, top = y0 + (y1 - y0) * .29, rh = (y1 - y0) * .69 / FLIGHTS.length;
        FLIGHTS.forEach((f, r) => { const hm = named(new THREE.Mesh(unit, ghost), `row-${f[0]}`); hm.position.set((x0 + x1) / 2 / bg.pw - .5, .5 - (top + rh * (r + .5)) / bg.ph, .001); hm.scale.set((x1 - x0) / bg.pw, rh / bg.ph, 1); plane.add(hm); const hp = __home(bg, (x0 + x1) / 2, top + rh * (r + .5)); anchors[`row-${f[0]}`] = __at(hp[0], hp[1], bg.z); });
        const hm = named(new THREE.Mesh(unit, ghost), 'board'); hm.position.set((x0 + x1) / 2 / bg.pw - .5, .5 - (y0 + y1) / 2 / bg.ph, .0005); hm.scale.set((x1 - x0) / bg.pw, (y1 - y0) / bg.ph, 1); plane.add(hm);
      }
    }
    for (const [name, [u, v]] of Object.entries(def.panchors ?? {})) { const hp = __home(bg, u, v); anchors[name] = __at(hp[0], hp[1], bg.z); }
    for (const [name, [u0, v0, u1, v1]] of Object.entries(def.regions ?? {})) { const hm = named(new THREE.Mesh(unit, ghost), name); hm.position.set((u0 + u1) / 2 / bg.pw - .5, .5 - (v0 + v1) / 2 / bg.ph, .002); hm.scale.set((u1 - u0) / bg.pw, (v1 - v0) / bg.ph, 1); plane.add(hm); }
    // Amy
    if (def.amy) { const A = __amy(def.amy); A.g.renderOrder = def.amy.order ?? 4; A.states.concat(Object.values(A.blinks)).forEach(m => { m.renderOrder = def.amy.order ?? 4; }); sg.add(A.g); sc.amy = A; sc.sway.push({ mesh: A.g, z: def.amy.z, x0: A.g.position.x, y0: A.g.position.y }); }
    // what stands in front of her in the background's own picture (a counter)
    if (def.front) { const { t } = __texOf(def.front.asset), fm = new THREE.Mesh(unit, __mat(t)); fm.position.copy(plane.position); fm.scale.copy(plane.scale); fm.raycast = () => {}; fm.visible = !!t; sg.add(push(fm, def.front.order, bg.z)); }
    // and the near wall of an open case, in front of what is in it
    if (def.near) { const { t } = __texOf(def.near.asset), fm = new THREE.Mesh(unit, __mat(t)); fm.position.copy(plane.position); fm.scale.copy(plane.scale); fm.raycast = () => {}; fm.visible = !!t; sg.add(push(fm, def.near.order, bg.z)); }
    // the things in the case (the scales): each a sprite that travels to the carry-on
    for (const [name, th] of Object.entries(def.things ?? {})) {
      const { t, a } = __texOf(th.asset), m = named(new THREE.Mesh(unit, __mat(t)), name), ar = a ? a.h / a.w : 1;
      m.renderOrder = 2.5; sg.add(m); sc.mats.push({ mesh: m, base: 1 });
      sc.things[name] = { mesh: m, th, ar, bg };
    }
    // the layers in front
    for (const L of def.layers ?? []) {
      let tex, ar = 1, canvas = null;
      if (L.asset) { const { t, a } = __texOf(L.asset); tex = t; ar = a ? a.h / a.w : 1; } else { canvas = __canvas(Math.round(L.w * 4), Math.round(L.h * 4)); tex = canvas.t; ar = L.h / L.w; sc.draws.push({ kind: L.draw, s: canvas }); }
      const m = named(new THREE.Mesh(unit, __mat(tex)), L.id), p = __at(L.at[0], L.at[1], L.z), s = __s(L.z);
      m.position.set(p[0], p[1], p[2]); m.scale.set(L.w * s, L.w * ar * s, 1); m.rotation.z = L.rot ?? 0; m.visible = !!tex;
      sg.add(push(m, L.order, L.z));
      if (L.gate) sc.gated.push({ mesh: m, ch: L.gate, L });
      for (const q of L.quads ?? []) { const s2 = __canvas(q.w, q.h), qm = __over(s2.t, q.corners); qm.renderOrder = L.order + .1; m.add(qm); sc.mats.push({ mesh: qm, base: 1 }); sc.draws.push({ kind: q.draw, s: s2 }); }
    }
    for (const [name, [hx, hy, z]] of Object.entries(def.anchors ?? {})) anchors[name] = __at(hx, hy, z);
    g.add(sg); scenes[id] = sc;
  }
  const veil = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: '#F1E8D4', toneMapped: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  veil.position.set(0, 0, 700); veil.scale.set(1600, 1000, 1); veil.renderOrder = 500; veil.raycast = () => {}; veil.visible = false; g.add(veil);
  g.userData = { scenes, anchors, veil, noShadow: true, t0: (typeof performance !== 'undefined' ? performance.now() : 0) };
  return g;
}

const __clamp = (v) => Math.max(0, Math.min(1, v));
const __ease = (k) => k * k * (3 - 2 * k);

function update(g, p, ch) {
  const { scenes, anchors } = g.userData, now = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
  const n = ORDER.length, s = Math.max(0, Math.min(n - 1, ch.show ?? 0)), base = Math.floor(s + 1e-6), f = s - base;
  const from = ORDER[base], to = ORDER[Math.min(n - 1, base + 1)], weight = {};
  for (const id of Object.keys(scenes)) weight[id] = 0;
  // a change of scene dips through paper: the last gone before the next comes, so no two pictures ever show at once
  const cut = to !== from, top = cut && f > .5 ? to : from;
  weight[top] = 1;
  const veil = cut ? 1 - Math.abs(2 * f - 1) : 0;
  g.userData.veil.visible = veil > .002; g.userData.veil.material.opacity = Math.min(1, veil * 1.35);
  // the sway: the drift's and the pointer's, as a camera stepping sideways would show it (near things move most)
  __ptr.sx += (__ptr.x - __ptr.sx) * .06; __ptr.sy += (__ptr.y - __ptr.sy) * .06;
  const dx = Math.sin((ch.drift ?? 0) * Math.PI * 2) * 14 + __ptr.sx * 22, dy = __ptr.sy * 5;
  for (const [id, sc] of Object.entries(scenes)) {
    const w = weight[id], on = w > .002;
    sc.g.visible = on;
    if (!on) continue;
    const add = 0;
    for (const sw of sc.sway) { const k = sw.z / (D0 - sw.z); sw.mesh.position.x = sw.x0 + dx * k; sw.mesh.position.y = sw.y0 - dy * k; }
    for (const m of sc.mats) { m.mesh.material.opacity = w * m.base; if (m.mesh.userData.order0 === undefined) m.mesh.userData.order0 = m.mesh.renderOrder; m.mesh.renderOrder = m.mesh.userData.order0 + add; }
    // the queue's things: gone as the camera steps up; the passenger walking off
    for (const gt of sc.gated) {
      const q = gt.ch === 'late' ? ((ch.board ?? 0) >= 1.5 ? 1 : 0) : __clamp(ch[gt.ch] ?? 0), L = gt.L, sz = __s(L.z), p0 = __at(L.at[0], L.at[1], L.z);
      gt.mesh.visible = q > .01;
      if (gt.ch === 'late') continue;
      if (L.id === 'passenger') {
        const wk = __clamp(ch.walk ?? 0), bob = Math.abs(Math.sin(wk * Math.PI * 7)) * 5;
        gt.mesh.position.x = p0[0] - (wk * 250 + (1 - q) * 160) * sz + dx * (L.z / (D0 - L.z)); gt.mesh.position.y = p0[1] + bob * sz;
        const k = 1 - wk * .12; gt.mesh.scale.set(L.w * sz * k, L.w * sz * k * (gt.mesh.material.map ? gt.mesh.material.map.image.height / gt.mesh.material.map.image.width : 2.6), 1);
        gt.mesh.material.opacity = w * Math.min(1, q * 2) * __clamp((1 - wk) * 5);
      } else { gt.mesh.position.x = p0[0] - (1 - q) * 520 * sz + dx * (L.z / (D0 - L.z)); gt.mesh.material.opacity = w * __clamp(q * 1.6); }
    }
    // what is drawn in code
    for (const d of sc.draws) {
      if (d.kind === 'board') __board(d.s, Math.max(0, Math.min(3, (ch.board ?? 0) + (ch.boardStep ?? 0))), ch.lit ?? 0);
      else if (d.kind === 'lcd') __lcd(d.s, BAG.start - Object.entries(BAG.parts).reduce((sum, [k, kg]) => sum + kg * (__clamp(ch[k] ?? 0) > .5 ? 1 : 0), 0), (ch.unit ?? 0) > .5);
      else if (d.kind === 'gate') __gate(d.s, id === 'concourse' && (ch.board ?? 0) < 1.5);
      else __DRAW[d.kind]?.(d.s);
    }
    // the things in the case: each on its way to the carry-on by its channel (an arc; small and gone as it drops in)
    for (const [name, T] of Object.entries(sc.things)) {
      const k = __ease(__clamp(ch[name] ?? 0)), th = T.th, bg = T.bg, worn = name === 'jacket';
      const tx = worn ? th.from[0] - 40 : th.to[0], ty = worn ? th.from[1] + 330 : th.to[1];
      const u = th.from[0] + (tx - th.from[0]) * k, v = th.from[1] + (ty - th.from[1]) * k - Math.sin(k * Math.PI) * (worn ? 20 : 120);
      const hp = __home(bg, u, v), pp = __at(hp[0], hp[1], bg.z), sz = __s(bg.z), size = th.w * bg.m * sz * (worn ? 1 + k * 1.6 : 1 - k * .16);
      T.mesh.position.set(pp[0] + dx * (bg.z / (D0 - bg.z)), pp[1], pp[2] + 1); T.mesh.scale.set(size, size * T.ar, 1); T.mesh.rotation.z = (worn ? .2 : name === 'bottle' ? .1 : name === 'book' ? -.14 : -.1) * k + (worn ? 0 : Math.sin(k * Math.PI) * -.35);
      T.mesh.material.opacity = w * (worn ? __clamp((1 - k) * 2.4) : 1);
      T.mesh.visible = T.mesh.material.opacity > .01 && HELD[Math.round(ch.held ?? 0) - 1] !== name;
      T.mesh.renderOrder = (k > .02 && k < .72 ? 3 : name === 'jacket' ? 2.4 : 2.5) + add;
    }
    // Amy: the state asked for comes in over the last; she breathes; she blinks
    const A = sc.amy;
    if (A) {
      const want = Math.max(0, Math.min(STATES.length - 1, Math.round(ch.amy ?? 0)));
      if (want !== A.state) { A.prev = A.state; A.state = want; A.since = now; }
      const k = __clamp((now - A.since) / .26), order = (A.def.order ?? 4) + add;
      // the new state takes over at once, its head where the last one's was, and settles into its own place (two states
      // faded over each other would show two heads)
      const lean = (HEADX[STATES[A.prev]] - HEADX[STATES[A.state]]) / 844 * (1 - __ease(k));
      A.states.forEach((m, i) => { m.visible = i === A.state; m.material.opacity = w; m.renderOrder = order + .02; m.position.x = lean; });
      const breath = 1 + Math.sin(now * 1.35) * .0045, pop = 1 - Math.sin(k * Math.PI) * .012;
      A.body.scale.y = A.def.h * __s(A.def.z) * breath * pop;
      // a blink: about every four seconds, a tenth of a second; now and then two
      const cyc = now / 3.9, part = cyc - Math.floor(cyc), turn = Math.floor(cyc), two = (turn * 7919) % 5 === 0;
      const shut = k >= 1 && (part < .033 || (two && part > .075 && part < .105));
      for (const [st, m] of Object.entries(A.blinks)) { m.visible = shut && STATES[A.state] === st; m.material.opacity = w; m.renderOrder = order + .03; }
      if (id === top) { anchors.amy = __at(...A.head); anchors.amyFace = __at(...A.face); anchors.amyMouth = __at(...A.mouth); }
    }
  }
}
