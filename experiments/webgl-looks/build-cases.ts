// Writes the comparison cases of Gates 0–2 as DSL documents, each with the Canvas code it is compared against.
// The numbers are a manual reconstruction of the white/blue style's drawing, worked out here so every one can be
// traced back to the helper it came from. Run: node --import tsx experiments/webgl-looks/build-cases.ts
//
// Reference camera. The style draws round things with 2:1 ellipses (ry = rx × 0.5), so the camera that turns a
// circle into exactly that ellipse looks down at 30° (sin 30° = 0.5). At yaw 0 and a view height of 900 (one world
// unit per logical pixel), a ground point at logical (x, y) is world [x - 800, 0, (y - 450) / sin 30°], a radius
// is the same number in both, and a drawn height h is h / cos 30° in world units. The style's boxes (isoBox) use
// true-isometric screen axes. Gate 2 preserves those with a fixed look-authored geometry basis instead of changing
// the camera that already reproduces cylinders.
import { mkdirSync, writeFileSync } from 'node:fs';

const DIR = 'experiments/webgl-looks';
const COS = Math.cos(Math.PI / 6), SIN = 0.5;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;
const ground = (x: number, y: number) => [r4(x - 800), 0, r4((y - 450) / SIN)];
const tall = (h: number) => r4(h / COS);
const isoBoxCenter = (x: number, y: number, h: number) => {
  const p = ground(x, y);
  return [p[0], r4(h / (2 * COS)), p[2]];
};
/** Front camera (elevation 0): logical (x, y) is world [x - 800, 450 - y]. */
const front = (x: number, y: number, z = 0) => [r4(x - 800), r4(450 - y), z];

const FIXTURE = 'white-blue-isomentrics--v1--shards-split-apart';

// The look recipe: white/blue isomentrics v1, the subset Gates 0–1 calibrate, palette bytes from the style's P.
const look = {
  schemaVersion: 1,
  id: 'white-blue-isomentrics-v1',
  palette: {
    bg: '#F6F7F9', white: '#FFFFFF', top: '#FFFFFF', face: '#EEF2FC', lit: '#8FA8EC', side: '#2F5BD6', dark: '#1E3FA8',
    tint: '#DCE4F8', shade2: '#C9D3EE', head: '#1F2328', text: '#9AA0A8', grid: '#E3E6EB', muted: '#9AA0A8',
  },
  materials: {
    // cylinder(): side gradient white → face (0.55) → lit, across the drum.
    'drum-side': { model: 'gradient', stops: [[0, 'white'], [0.55, 'face'], [1, 'lit']], axis: 'view-x', follow: 'view', dither: 'ordered-8x8' },
    'drum-top': { model: 'solid', color: 'top' },
    // cylinder(): band strokes side → side (0.7) → dark.
    'drum-band': { model: 'gradient', stops: [[0, 'side'], [0.7, 'side'], [1, 'dark']], axis: 'view-x', follow: 'view', dither: 'ordered-8x8' },
    'drum-rim': { model: 'solid', color: 'side' },
    'drum-inner-ring': { model: 'solid', color: 'tint' },
    // pedestal(): lower wall side → side (0.6) → dark, upper collar white → tint, white top, face ring.
    'pedestal-base': { model: 'gradient', stops: [[0, 'side'], [0.6, 'side'], [1, 'dark']], axis: 'view-x', follow: 'view', dither: 'ordered-8x8' },
    'pedestal-collar': { model: 'gradient', stops: [[0, 'white'], [1, 'tint']], axis: 'view-x', follow: 'view', dither: 'ordered-8x8' },
    'pedestal-top': { model: 'solid', color: 'top' },
    'pedestal-ring': { model: 'solid', color: 'face' },
    // Calibration only: flat colours, and the drum gradient without dither to show what dither accounts for.
    'flat-side': { model: 'solid', color: 'side' },
    'flat-dark': { model: 'solid', color: 'dark' },
    'flat-top': { model: 'solid', color: 'top' },
    'flat-face': { model: 'solid', color: 'face' },
    'drum-side-plain': { model: 'gradient', stops: [[0, 'white'], [0.55, 'face'], [1, 'lit']], axis: 'view-x', follow: 'view', dither: 'none' },
    ...Object.fromEntries(['side', 'dark', 'lit', 'tint', 'shade2', 'face', 'head', 'text'].map(c => [`swatch-${c}`, { model: 'solid', color: c }])),
  },
  // castShadow(): the hull filled in shade2 at 0.75, blur(9px).
  shadows: { soft: { model: 'swept-hull', color: 'shade2', opacity: 0.75, blur: 9, blurUnits: 'output-px' } },
  // isoP's authored axes, calibrated against the 30° reference camera. This remains attached to each box on orbit.
  geometryTransforms: {
    'true-isometric': { basis: [[r4(COS), 0, 1], [0, r4(1 / COS), 0], [-r4(COS), 0, 1]] },
  },
  textStyles: {
    // FD(size, 800) with LOOK.font.
    'headline-80': { fontFamily: "'Archivo Variable', 'DM Sans Variable', sans-serif", fontWeight: 800, fontSize: 80, units: 'logical-px', color: 'head', align: 'left', baseline: 'alphabetic', letterSpacing: 0 },
    'callout-26': { fontFamily: "'Archivo Variable', 'DM Sans Variable', sans-serif", fontWeight: 800, fontSize: 26, units: 'logical-px', color: 'head', align: 'left', baseline: 'alphabetic', letterSpacing: 0 },
  },
};

const camera = (o: { elevationDeg: number; viewHeight?: number; target?: number[] }) => ({
  projection: 'orthographic', rig: 'orbit', target: o.target ?? [0, 0, 0], distance: 3000, yawDeg: 0,
  elevationDeg: o.elevationDeg, viewHeight: r4(o.viewHeight ?? 900), near: 1, far: 6000,
});
const scene = (id: string, cam: ReturnType<typeof camera>, nodes: object[], graphics: object[] = []) => ({
  schemaVersion: 1, id, look: look.id, frame: { width: 1600, height: 900 }, duration: 1, seed: 1,
  background: { color: 'bg', space: 'screen' }, nodes, graphics, camera: cam, tracks: [],
});

/** The database stack as the shards scene draws it at 0 s: pedestal(800, 470, 120) and three cylinder(72, 64) bands. */
function dbCylinderNodes() {
  const t = 120 * 0.24, T = tall(t);           // pedestal(): t = r × 0.24 drawn
  const H = tall(64);                           // each band is 64 drawn
  const nodes: object[] = [
    { id: 'hub', kind: 'group', position: ground(800, 470) },
    { id: 'hub/base', parent: 'hub', kind: 'cylinder', radius: 120, height: r4(0.62 * T), position: [0, r4(0.31 * T), 0], material: { side: 'pedestal-base' },
      // castShadow(_elPts(x, y, rx, ry), t × 2.2, t × 1.1)
      shadow: { style: 'soft', sweep: [r4(2.2 * t), r4(1.1 * t / SIN)], segments: 12 } },
    { id: 'hub/collar', parent: 'hub', kind: 'cylinder', radius: 120, height: r4(0.38 * T), position: [0, r4(0.81 * T), 0], material: { side: 'pedestal-collar', top: 'pedestal-top' } },
    { id: 'hub/ring', parent: 'hub', kind: 'circle-stroke', radius: 96, position: [0, T, 0], width: 2, material: 'pedestal-ring', surface: 'plane', arc: 'full' },
  ];
  for (let i = 0; i < 3; i++) {
    const d = `drum-${i}`;
    nodes.push(
      { id: d, parent: 'hub', kind: 'group', position: [0, r4(T + i * H), 0] },
      // castShadow(_elPts(x, y, rx, ry), hh × 0.9, hh × 0.45)
      { id: `${d}/body`, parent: d, kind: 'cylinder', radius: 72, height: H, position: [0, r4(H / 2), 0], material: { side: 'drum-side', top: 'drum-top' },
        shadow: { style: 'soft', sweep: [r4(0.9 * 64), r4(0.45 * 64 / SIN)], segments: 12 } },
      // Bands at 4 and hh - 4 drawn above the base, 7 wide, the front half only, butt ends.
      { id: `${d}/band-0`, parent: d, kind: 'circle-stroke', radius: 72, position: [0, tall(4), 0], width: 7, material: 'drum-band', surface: 'cylinder', arc: 'view-front' },
      { id: `${d}/band-1`, parent: d, kind: 'circle-stroke', radius: 72, position: [0, tall(60), 0], width: 7, material: 'drum-band', surface: 'cylinder', arc: 'view-front' },
      { id: `${d}/rim`, parent: d, kind: 'circle-stroke', radius: 72, position: [0, H, 0], width: 4, material: 'drum-rim', surface: 'plane', arc: 'full' },
      { id: `${d}/inner-ring`, parent: d, kind: 'circle-stroke', radius: r4(72 * 0.62), position: [0, H, 0], width: 2, material: 'drum-inner-ring', surface: 'plane', arc: 'full' },
    );
  }
  return nodes;
}

const DB_CANVAS = `function draw(c, s, d) {
  pedestal(c, 800, 470, 120, 1);
  const hubTop = 470 - 120 * 0.24;
  for (let i = 0; i < 3; i++) cylinder(c, 800, hubTop - i * 64, 72, 64, 1, { bands: 2 });
}`;

const shadowCasters = [
  { id: 'caster-a', kind: 'cylinder', radius: 150, height: tall(80), position: [ground(560, 470)[0], r4(tall(80) / 2), ground(560, 470)[2]], material: { side: 'flat-side', top: 'flat-top' },
    shadow: { style: 'soft', sweep: [120, r4(60 / SIN)], segments: 12 } },
  { id: 'caster-b', kind: 'cylinder', radius: 150, height: tall(80), position: [ground(1100, 470)[0], r4(tall(80) / 2), ground(1100, 470)[2]], material: { side: 'flat-side', top: 'flat-top' },
    shadow: { style: 'soft', sweep: [120, r4(60 / SIN)], segments: 12, opacity: 0.5 } },
];
const SHADOW_CANVAS = (pre: string) => `function draw(c, s, d) {
  ${pre}
  const caster = (x, y, a) => {
    castShadow(c, _elPts(x, y, 150, 75), 120, 60, a);
    _cylSide(c, x, y, 150, 75, 80, P.side);
    c.beginPath(); c.ellipse(x, y - 80, 150, 75, 0, 0, Math.PI * 2); c.fillStyle = P.top; c.fill();
  };
  caster(560, 470, 1);
  caster(1100, 470, 0.5);
}`;

const SWATCHES = ['side', 'dark', 'lit', 'tint', 'shade2', 'face', 'head', 'text'];
const ISO_BOX_FACES = {
  positiveX: 'flat-side', negativeX: 'flat-side', positiveY: 'flat-top', negativeY: 'flat-top',
  positiveZ: 'flat-face', negativeZ: 'flat-face',
};

interface Case {
  id: string; title: string; gate: number; kind: 'webgl' | 'baseline';
  canvas: { fixture: string; code?: string; plain?: string };
  webgl?: { look: string; scene: string };
  times: number[]; duration: number;
  regions?: Record<string, [number, number, number, number]>;
  note?: string;
}

const scenes: Record<string, object> = {
  'micro-palette': scene('micro-palette', camera({ elevationDeg: 0 }),
    SWATCHES.map((c, i) => ({ id: `swatch-${c}`, kind: 'box', size: [150, 300, 10], position: front(100 + i * 175 + 75, 450), material: `swatch-${c}` }))),
  'micro-gradient': scene('micro-gradient', camera({ elevationDeg: 0 }), [
    { id: 'drum-side', kind: 'box', size: [1200, 200, 10], position: front(800, 200), material: 'drum-side' },
    { id: 'drum-band', kind: 'box', size: [1200, 200, 10], position: front(800, 450), material: 'drum-band' },
    { id: 'drum-side-plain', kind: 'box', size: [1200, 200, 10], position: front(800, 700), material: 'drum-side-plain' },
  ]),
  'micro-alpha': scene('micro-alpha', camera({ elevationDeg: 0 }), [
    { id: 'a', kind: 'box', size: [600, 400, 10], position: front(600, 400, 0), material: 'flat-side', opacity: 0.5 },
    { id: 'b', kind: 'box', size: [600, 400, 10], position: front(1000, 550, 20), material: 'flat-dark', opacity: 0.6 },
  ]),
  'micro-stroke': scene('micro-stroke', camera({ elevationDeg: 30 }), [
    { id: 'front-arc', kind: 'circle-stroke', radius: 200, position: ground(500, 450), width: 7, material: 'flat-side', surface: 'plane', arc: 'view-front' },
    { id: 'ring', kind: 'circle-stroke', radius: 200, position: ground(1100, 450), width: 4, material: 'flat-dark', surface: 'plane', arc: 'full' },
  ]),
  'micro-shadow': scene('micro-shadow', camera({ elevationDeg: 30 }), shadowCasters),
  'micro-shadow-zoom': scene('micro-shadow-zoom', camera({ elevationDeg: 30, viewHeight: 900 / 1.05 }), shadowCasters),
  'micro-text': scene('micro-text', camera({ elevationDeg: 0 }), [], [
    { id: 'headline', kind: 'text', space: 'screen', position: [200, 300], text: 'ONE DATABASE', style: 'headline-80' },
    { id: 'callout', kind: 'text', space: 'screen', position: [200, 420], text: 'Shard 1', style: 'callout-26' },
  ]),
  'db-cylinder': scene('db-cylinder', camera({ elevationDeg: 30 }), dbCylinderNodes()),
  // The shards scene's 2D camera at 0 s frames logical (800, 470) at zoom 1.05: target that ground point, 900 / 1.05 high.
  'db-cylinder-zoom': scene('db-cylinder-zoom', camera({ elevationDeg: 30, viewHeight: 900 / 1.05, target: ground(800, 470) }), dbCylinderNodes()),
  'iso-box': scene('iso-box', camera({ elevationDeg: 30 }), [
    { id: 'box', kind: 'box', size: [300, 140, 220], position: isoBoxCenter(800, 540, 140), material: ISO_BOX_FACES, geometryTransform: 'true-isometric' },
  ]),
  'mixed-projection': scene('mixed-projection', camera({ elevationDeg: 30 }), [
    { id: 'drum', kind: 'cylinder', radius: 100, height: tall(140), position: [ground(480, 540)[0], r4(tall(140) / 2), ground(480, 540)[2]], material: { side: 'flat-side', top: 'flat-top' } },
    { id: 'box', kind: 'box', size: [300, 140, 220], position: isoBoxCenter(1080, 540, 140), material: ISO_BOX_FACES, geometryTransform: 'true-isometric' },
  ]),
};

const plain = '#F6F7F9';
const webgl = (id: string) => ({ look: look.id, scene: id });
const cases: Case[] = [
  { id: 'baseline-shards', title: 'Harness check: live Canvas vs frozen references', gate: 0, kind: 'baseline', canvas: { fixture: FIXTURE }, times: [0, 2.25, 4.5, 6.75], duration: 7,
    note: 'The lab must reproduce the frozen PNGs byte for byte, or no other comparison can be trusted.' },
  { id: 'micro-palette', title: 'Opaque palette fills', gate: 0, kind: 'webgl', webgl: webgl('micro-palette'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {\n  [${SWATCHES.map(c => `P.${c}`).join(', ')}].forEach((col, i) => { c.fillStyle = col; c.fillRect(100 + i * 175, 300, 150, 300); });\n}` },
    regions: { swatches: [100, 300, 1375, 300] } },
  { id: 'micro-gradient', title: 'Gradients, with and without dither', gate: 0, kind: 'webgl', webgl: webgl('micro-gradient'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  const rows = [[['#FFFFFF', 0], [P.face, 0.55], [P.lit, 1]], [[P.side, 0], [P.side, 0.7], [P.dark, 1]], [['#FFFFFF', 0], [P.face, 0.55], [P.lit, 1]]];
  rows.forEach((stops, i) => { const g = c.createLinearGradient(200, 0, 1400, 0); stops.forEach(([col, at]) => g.addColorStop(at, col)); c.fillStyle = g; c.fillRect(200, 100 + i * 250, 1200, 200); });
}` },
    regions: { 'drum-side (dithered)': [200, 100, 1200, 200], 'drum-band (dithered)': [200, 350, 1200, 200], 'drum-side (not dithered)': [200, 600, 1200, 200] },
    note: 'The third row is drawn without dither in WebGL on purpose: it shows what the dither accounts for.' },
  { id: 'micro-alpha', title: 'Translucent overlap', gate: 0, kind: 'webgl', webgl: webgl('micro-alpha'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  c.globalAlpha = 0.5; c.fillStyle = P.side; c.fillRect(300, 200, 600, 400);
  c.globalAlpha = 0.6; c.fillStyle = P.dark; c.fillRect(700, 350, 600, 400);
}` },
    regions: { 'a only': [300, 200, 400, 150], overlap: [700, 350, 200, 250], 'b only': [900, 600, 400, 150] } },
  { id: 'micro-stroke', title: 'Ellipse strokes: front half (butt) and full ring', gate: 0, kind: 'webgl', webgl: webgl('micro-stroke'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  c.lineCap = 'butt';
  c.lineWidth = 7; c.strokeStyle = P.side; c.beginPath(); c.ellipse(500, 450, 200, 100, 0, Math.PI, 0, true); c.stroke();
  c.lineWidth = 4; c.strokeStyle = P.dark; c.beginPath(); c.ellipse(1100, 450, 200, 100, 0, 0, Math.PI * 2); c.stroke();
}` },
    regions: { 'front arc': [290, 440, 420, 120], ring: [890, 340, 420, 220] } },
  { id: 'micro-shadow', title: 'Swept-hull shadow, full and half opacity', gate: 0, kind: 'webgl', webgl: webgl('micro-shadow'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: SHADOW_CANVAS('') },
    regions: { 'shadow a (outside body)': [600, 470, 260, 170], 'shadow b (outside body)': [1140, 470, 260, 170] } },
  { id: 'micro-shadow-zoom', title: 'Swept-hull shadow under the 2D camera zoom (1.05)', gate: 0, kind: 'webgl', webgl: webgl('micro-shadow-zoom'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: SHADOW_CANVAS('camera(c, s, [[0, 800, 450, 1.05]]);') },
    note: 'Canvas blur ignores the transform, so the blur stays 9 output pixels while the shapes scale.' },
  { id: 'micro-text', title: 'Text edges', gate: 0, kind: 'webgl', webgl: webgl('micro-text'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  c.fillStyle = P.head; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = FD(80, 800); c.fillText('ONE DATABASE', 200, 300);
  c.font = FD(26, 800); c.fillText('Shard 1', 200, 420);
}` },
    regions: { headline: [190, 220, 700, 100], callout: [190, 390, 140, 40] } },
  { id: 'db-cylinder', title: 'Database stack and pedestal, reference view', gate: 1, kind: 'webgl', webgl: webgl('db-cylinder'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: DB_CANVAS },
    regions: { pedestal: [670, 380, 260, 160], drums: [720, 200, 160, 280], 'shadow side': [860, 300, 160, 300] } },
  { id: 'db-cylinder-zoom', title: 'Database stack under the scene\'s 0 s camera (800, 470, ×1.05)', gate: 1, kind: 'webgl', webgl: webgl('db-cylinder-zoom'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: DB_CANVAS.replace('function draw(c, s, d) {', 'function draw(c, s, d) {\n  camera(c, s, [[0, 800, 470, 1.05]]);') } },
  { id: 'iso-box', title: 'True-isometric box through a fixed geometry basis', gate: 2, kind: 'webgl', webgl: webgl('iso-box'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  const Pt = (u, v, z) => isoP(800, 540, 1, u, v, z), hw = 150, hd = 110, h = 140;
  _poly(c, [Pt(-hw, hd, 0), Pt(hw, hd, 0), Pt(hw, hd, h), Pt(-hw, hd, h)], P.face);
  _poly(c, [Pt(hw, hd, 0), Pt(hw, -hd, 0), Pt(hw, -hd, h), Pt(hw, hd, h)], P.side);
  _poly(c, [Pt(-hw, -hd, h), Pt(hw, -hd, h), Pt(hw, hd, h), Pt(-hw, hd, h)], P.top);
}` },
    regions: { box: [550, 280, 500, 300] },
    note: 'This isolates projection and flat face colour. The helper\'s bevel strokes are intentionally excluded from the Gate 2 geometry primitive.' },
  { id: 'mixed-projection', title: 'Calibrated cylinder and authored-isometric box under one camera', gate: 2, kind: 'webgl', webgl: webgl('mixed-projection'), times: [0], duration: 1,
    canvas: { fixture: FIXTURE, plain, code: `function draw(c, s, d) {
  _cylSide(c, 480, 540, 100, 50, 140, P.side);
  c.beginPath(); c.ellipse(480, 400, 100, 50, 0, 0, Math.PI * 2); c.fillStyle = P.top; c.fill();
  const Pt = (u, v, z) => isoP(1080, 540, 1, u, v, z), hw = 150, hd = 110, h = 140;
  _poly(c, [Pt(-hw, hd, 0), Pt(hw, hd, 0), Pt(hw, hd, h), Pt(-hw, hd, h)], P.face);
  _poly(c, [Pt(hw, hd, 0), Pt(hw, -hd, 0), Pt(hw, -hd, h), Pt(hw, hd, h)], P.side);
  _poly(c, [Pt(-hw, -hd, h), Pt(hw, -hd, h), Pt(hw, hd, h), Pt(-hw, hd, h)], P.top);
}` },
    regions: { cylinder: [370, 340, 220, 260], box: [830, 280, 500, 300] },
    note: 'The 30° camera preserves 2:1 circular tops; the fixed box basis preserves isoP\'s ±30° axes.' },
];

mkdirSync(`${DIR}/scenes`, { recursive: true });
mkdirSync(`${DIR}/cases`, { recursive: true });
writeFileSync(`${DIR}/scenes/${look.id}.look.json`, JSON.stringify(look, null, 1) + '\n');
for (const [id, s] of Object.entries(scenes)) writeFileSync(`${DIR}/scenes/${id}.scene.json`, JSON.stringify(s, null, 1) + '\n');
for (const c of cases) writeFileSync(`${DIR}/cases/${c.id}.json`, JSON.stringify(c, null, 1) + '\n');
console.log(`wrote 1 look, ${Object.keys(scenes).length} scenes, ${cases.length} cases`);
