// Rent vs buy, 10-second look slice (audit 2026-12-13, P1; look pass after the review of the same day): a cardboard
// architectural model in a warm studio, driven by the simulation's render pack.
//   amber windows = owner · dim ember = owner who owes more than the home is worth
//   cool blue = renter · blue with a lit amber door = a buyer renting between homes · grey and unlit = lost the home
//   brightness = net worth against the pair's start. Districts are start years.
// Everything is geometry; the only numbers are on cardboard plates and come from the run's own files.
// window.slice.render(t) draws the frame at t seconds (0–10) and returns the milliseconds it took.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const params = new URLSearchParams(location.search);
const W = Number(params.get('w') ?? 1920), H = Number(params.get('h') ?? 1080);
const data = await (await fetch(params.get('data') ?? '/renders/sandbox/rent-vs-buy/slice/slice-data.json')).json();

// Palette: warm grey-beige card, sampled from look-reference.jpg and lifted to albedo.
const C = {
  wall: '#ddd0be', table: '#c4b5a0', street: '#dfd3c2', backdrop: '#6d5c50', plate: '#e4d6c0', ink: '#4a3424', cut: '#3b2c21',
  amber: new THREE.Color('#ffb05c'), ember: new THREE.Color('#b4571c'), blue: new THREE.Color('#93c0e2'), door: new THREE.Color('#33251b'),
};
// Seeded generator for scenery only (trees, background blocks); data never comes from it.
let seed = 20261213; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------------------------------------------------------
// Renderer, scene, light: a soft warm key, a rim from behind for the roof edges, a neutral fill
// ---------------------------------------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#463a32');
scene.fog = new THREE.Fog('#57483d', 36, 100);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 300);

// ---------------------------------------------------------------------------------------------------------------
// Cardboard: a procedural fibre texture, the same paper in every tint
// ---------------------------------------------------------------------------------------------------------------
function cardboardTexture(size = 512, rough = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
  g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 30 * rough; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  for (let k = 0; k < 900 * rough; k++) {
    const x = rnd() * size, y = rnd() * size, l = 3 + rnd() * 14, a = rnd() * Math.PI;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)'; g.lineWidth = 0.6 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(90,75,60,${0.03 + rnd() * 0.04})`; g.beginPath(); g.arc(rnd() * size, rnd() * size, 4 + rnd() * 18, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const paper = cardboardTexture(), paperBump = cardboardTexture(256, 1.6); paperBump.colorSpace = THREE.NoColorSpace;
const card = (color, repeat = 1) => {
  const map = paper.clone(), bump = paperBump.clone(); map.repeat.set(repeat, repeat); bump.repeat.set(repeat, repeat); map.needsUpdate = bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color, map, bumpMap: bump, bumpScale: 0.6, roughness: 0.97, metalness: 0 });
};
const ni = g => (g.index ? g.toNonIndexed() : g);

// ---------------------------------------------------------------------------------------------------------------
// A house: a hollow cardboard shell. The front wall has real openings; the light sits on a card inside the room.
// ---------------------------------------------------------------------------------------------------------------
const HW = 1.0, HD = 0.9, WALL = 0.82, PEAK = 0.42, T = 0.04, INSET = 0.2;
const WINDOWS = [{ x: 0.0, y: 0.95, w: 0.26, h: 0.22 }, { x: -0.18, y: 0.4, w: 0.42, h: 0.34, cross: true }, { x: 0.25, y: 0.64, w: 0.16, h: 0.16 }];
const DOOR = { x: 0.25, y: 0.195, w: 0.17, h: 0.36 };
const pentagon = () => new THREE.Shape([new THREE.Vector2(-HW / 2, 0), new THREE.Vector2(HW / 2, 0), new THREE.Vector2(HW / 2, WALL), new THREE.Vector2(0, WALL + PEAK), new THREE.Vector2(-HW / 2, WALL)]);
const rectPath = (x, y, w, h) => new THREE.Path([new THREE.Vector2(x - w / 2, y - h / 2), new THREE.Vector2(x - w / 2, y + h / 2), new THREE.Vector2(x + w / 2, y + h / 2), new THREE.Vector2(x + w / 2, y - h / 2)]);
function houseGeometry() {
  const parts = [], add = (w, h, d, x, y, z) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); parts.push(b); };
  const front = pentagon(); for (const w of WINDOWS) front.holes.push(rectPath(w.x, w.y, w.w, w.h)); front.holes.push(rectPath(DOOR.x, DOOR.y, DOOR.w, DOOR.h));
  const fg = new THREE.ExtrudeGeometry(front, { depth: T, bevelEnabled: false }); fg.translate(0, 0, HD / 2 - T); parts.push(fg);
  const bg = new THREE.ExtrudeGeometry(pentagon(), { depth: T, bevelEnabled: false }); bg.translate(0, 0, -HD / 2); parts.push(bg);
  for (const s of [-1, 1]) add(T, WALL, HD, s * (HW / 2 - T / 2), WALL / 2, 0);
  const run = HW / 2 + 0.07, drop = PEAK + 0.06, slope = Math.hypot(run, drop), ang = Math.atan2(drop, run);
  for (const s of [-1, 1]) { const slab = new THREE.BoxGeometry(slope, 0.035, HD + 0.12); slab.rotateZ(-s * ang); slab.translate(s * run / 2, WALL + PEAK - drop / 2 + 0.024, 0); parts.push(slab); }
  for (const w of WINDOWS) {                                                                      // sills, and a cross in the big window
    add(w.w + 0.06, 0.024, 0.05, w.x, w.y - w.h / 2 - 0.012, HD / 2 + 0.015);
    if (w.cross) { add(0.02, w.h, 0.02, w.x, w.y, HD / 2 - T / 2); add(w.w, 0.02, 0.02, w.x, w.y + w.h * 0.18, HD / 2 - T / 2); }
  }
  add(0.3, 0.035, 0.14, DOOR.x, 0.0175, HD / 2 + 0.07);                                           // door step
  return mergeGeometries(parts.map(ni));
}
// The lit card inside: the house's cross-section, set back from the front wall, brighter around the lamps.
function glowGeometry() {
  const g = new THREE.ShapeGeometry(pentagon()); g.scale(0.9, 0.95, 1); g.translate(0, 0.02, HD / 2 - INSET);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / HW + 0.5, p.getY(i) / (WALL + PEAK));
  return g;
}
const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 128, 128);
  for (const [x, y, r] of [[41, 87, 60], [64, 30, 34], [96, 62, 28]]) { const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  g.fillStyle = 'rgba(30,30,30,0.45)'; g.fillRect(0, 128 - 22, 128, 22);                             // the floor in shade
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();

// ---------------------------------------------------------------------------------------------------------------
// The city: four rows of two districts, oldest at the back (Detroit start years 2003–2010); one pair per start month,
// buyer and renter side by side. Districts that have not started yet are empty lots, so the city grows toward us.
// ---------------------------------------------------------------------------------------------------------------
const PX = 1.45, PZ = 2.1, DCOLS = 8, DROWS = 3, STREET = 2.6;      // rows far enough apart that every front shows from above
const years = data.city.years, dW = DCOLS * PX, NR = Math.ceil(years.length / 2), PITCH = (DROWS - 1) * PZ + PZ + STREET;
const rowZ = r => -(NR - 1 - r) * PITCH;                                                           // front row of a district row; r = 0 is the back
const districtOrigin = y => { const i = years.indexOf(y); return new THREE.Vector3((i % 2) * (dW + STREET), 0, rowZ(Math.floor(i / 2))); };
const houses = data.city.houses.map((h, k) => {
  const [date, tenure] = h, y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)) - 1;
  const o = districtOrigin(y), row = Math.floor(m / 4), col = (m % 4) * 2 + (tenure === 'rent' ? 1 : 0);
  return { k, date, tenure, startMonth: data.dates.indexOf(date), pos: new THREE.Vector3(o.x + col * PX, 0, o.z - row * PZ), hero: data.city.heroIndex.includes(k) };
});
const cityW = 2 * dW + STREET - PX, cityDepth = (NR - 1) * PITCH + (DROWS - 1) * PZ;
const cityCenter = new THREE.Vector3(cityW / 2, 0, -cityDepth / 2);
const heroPos = houses[data.city.heroIndex[0]].pos, hero = heroPos.clone().add(new THREE.Vector3(PX / 2, 0, 0));

const pileScale = 0.56, binW = HW * pileScale + 0.05, nb = data.pile.edges.length - 1;
const PILE = new THREE.Vector3(cityW + 5 + nb * binW / 2, 0, cityCenter.z + 6);

const key = new THREE.DirectionalLight('#fff0de', 1.7);
key.target.position.set((cityCenter.x + PILE.x) / 2, 0, cityCenter.z); key.position.copy(key.target.position).add(new THREE.Vector3(-22, 32, 26)); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -48, right: 48, top: 40, bottom: -40, near: 1, far: 140 });
scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffe9d2', 1.1); rim.target.position.copy(key.target.position); rim.position.copy(key.target.position).add(new THREE.Vector3(26, 18, -30)); scene.add(rim, rim.target);
scene.add(new THREE.HemisphereLight('#f1e9df', '#5a4b3f', 0.5));

const table = new THREE.Mesh(new THREE.BoxGeometry(220, 0.6, 170), card(C.table, 30)); table.position.set(cityCenter.x + 12, -0.3, cityCenter.z); table.receiveShadow = true; scene.add(table);
const backdrop = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 80, 64, 1, true, Math.PI * 0.4, Math.PI * 1.2), card(C.backdrop, 10));
backdrop.material.side = THREE.BackSide; backdrop.position.set(cityCenter.x + 12, 34, cityCenter.z + 34); scene.add(backdrop);
for (const [dz, hgt, col, ph] of [[-13, 4.5, '#c6b6a1', 0.0], [-20, 7.5, '#ae9c88', 1.7]]) {              // rolling card hills behind the city
  const pts = [new THREE.Vector2(-70, 0)]; for (let x = -70; x <= 120; x += 4) pts.push(new THREE.Vector2(x, hgt * (0.55 + 0.45 * Math.sin(x * 0.07 + ph) * Math.sin(x * 0.023 + 2 * ph))));
  pts.push(new THREE.Vector2(120, 0)); const hill = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.3, bevelEnabled: false }), card(col, 4));
  hill.position.set(0, 0, -cityDepth + dz); hill.receiveShadow = true; scene.add(hill);
}
{
  const n = 70, blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), card('#a69582', 1.5), n), o = new THREE.Object3D();   // a downtown of plain blocks
  for (let i = 0; i < n; i++) { const w = 1.6 + rnd() * 3, h = 1.5 + rnd() * rnd() * 9, d = 1.6 + rnd() * 3; o.position.set(-22 + rnd() * 95, h / 2, -cityDepth - 4 - rnd() * 8); o.scale.set(w, h, d); o.updateMatrix(); blocks.setMatrixAt(i, o.matrix); }
  blocks.castShadow = blocks.receiveShadow = true; scene.add(blocks);
}

const houseGeo = houseGeometry(), houseMat = card(C.wall, 1), glowGeo = glowGeometry();
const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', map: glowTex });
const houseMesh = new THREE.InstancedMesh(houseGeo, houseMat, houses.length); houseMesh.castShadow = houseMesh.receiveShadow = true; scene.add(houseMesh);
const glowMesh = new THREE.InstancedMesh(glowGeo, glowMat, houses.length); scene.add(glowMesh);
const doorGeo = new THREE.PlaneGeometry(DOOR.w, DOOR.h); doorGeo.translate(DOOR.x, DOOR.y, HD / 2 - T * 0.7);
const doorMesh = new THREE.InstancedMesh(doorGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), houses.length); scene.add(doorMesh);
// Light falling out of the windows onto the street: a soft additive pool in front of each lit house.
const pool = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
const spillGeo = new THREE.PlaneGeometry(1.7, 1.5); spillGeo.rotateX(-Math.PI / 2); spillGeo.translate(-0.05, 0.036, HD / 2 + 0.55);
const spillMesh = new THREE.InstancedMesh(spillGeo, new THREE.MeshBasicMaterial({ map: pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), houses.length); scene.add(spillMesh);
const lotGeo = new THREE.BoxGeometry(HW + 0.2, 0.03, HD + 0.3); lotGeo.translate(0, 0.015, 0.05);
const lots = new THREE.InstancedMesh(lotGeo, card(C.street, 1), houses.length); lots.receiveShadow = true; scene.add(lots);
{ const o = new THREE.Object3D(); houses.forEach((h, i) => { o.position.copy(h.pos); o.updateMatrix(); lots.setMatrixAt(i, o.matrix); }); }

// Streets, and flat cut-out trees along them (scenery).
const trunk = new THREE.BoxGeometry(0.05, 0.5, 0.03); trunk.translate(0, 0.25, 0);
const crown = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24); crown.rotateX(Math.PI / 2); crown.translate(0, 0.72, 0);
const treeGeo = mergeGeometries([ni(trunk), ni(crown)]), treeMat = card('#b9a189', 0.5);
{
  const sm = card(C.street, 6), o = new THREE.Object3D(), streetZ = r => rowZ(r) + 2.35, SW = 2.1;
  for (let r = 0; r < NR; r++) { const s = new THREE.Mesh(new THREE.BoxGeometry(cityW + 9, 0.025, SW), sm); s.position.set(cityW / 2, 0.012, streetZ(r)); s.receiveShadow = true; scene.add(s); }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.025, cityDepth + 8), sm); cross.position.set(dW + STREET / 2 - PX / 2, 0.011, cityCenter.z + 1.5); cross.receiveShadow = true; scene.add(cross);
  const nT = 64, trees = new THREE.InstancedMesh(treeGeo, treeMat, nT);
  for (let i = 0; i < nT; i++) {
    const r = i % NR, x = -1.5 + rnd() * (cityW + 3), z = streetZ(r) + (rnd() < 0.5 ? -1 : 1) * (SW / 2 + 0.2), s = 0.75 + rnd() * 0.5;
    const near = Math.abs(x - hero.x) < 3.4 && Math.abs(z - hero.z) < 8;                                      // keep the hero pair's view clear
    o.position.set(x, 0, z); o.scale.setScalar(near ? 0.0001 : s); o.rotation.set(0, (rnd() - 0.5) * 0.3, 0); o.updateMatrix(); trees.setMatrixAt(i, o.matrix);
  }
  trees.castShadow = true; scene.add(trees);
}

// The hero pair's rooms: cut-out furniture between the wall and the lit card (table and chairs for the owner, a sofa
// and a floor lamp for the renter), and a bulb in each window.
{
  const cut = new THREE.MeshBasicMaterial({ color: C.cut }), bulb = new THREE.MeshBasicMaterial({ color: '#fff6e0' });
  const box = (m, w, h, x, y, base) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), m); b.position.set(base.x + x, y, base.z + HD / 2 - INSET + 0.05); scene.add(b); };
  data.city.heroIndex.forEach((k, j) => {
    const b = houses[k].pos, big = WINDOWS[1], wx = big.x, y0 = big.y - big.h / 2;
    if (j === 0) { box(cut, 0.16, 0.012, wx + 0.1, y0 + 0.1, b); box(cut, 0.012, 0.1, wx + 0.05, y0 + 0.05, b); box(cut, 0.012, 0.1, wx + 0.15, y0 + 0.05, b);
      box(cut, 0.012, 0.16, wx - 0.03, y0 + 0.08, b); box(cut, 0.05, 0.012, wx - 0.005, y0 + 0.075, b); box(cut, 0.05, 0.09, wx - 0.13, y0 + 0.045, b); box(cut, 0.012, 0.09, wx - 0.13, y0 + 0.13, b); box(cut, 0.07, 0.05, wx - 0.13, y0 + 0.19, b); }
    else { box(cut, 0.22, 0.06, wx + 0.07, y0 + 0.05, b); box(cut, 0.03, 0.11, wx - 0.04, y0 + 0.055, b); box(cut, 0.03, 0.11, wx + 0.18, y0 + 0.055, b); box(cut, 0.008, 0.2, wx - 0.13, y0 + 0.1, b); box(cut, 0.07, 0.05, wx - 0.13, y0 + 0.215, b); }
    for (const dx of [-0.1, 0.1]) { box(cut, 0.004, 0.06, wx + dx, y0 + big.h - 0.03, b); box(bulb, 0.028, 0.028, wx + dx, y0 + big.h - 0.072, b); }
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Cardboard plates with printed text (each line shrinks to fit the card)
// ---------------------------------------------------------------------------------------------------------------
const FONT = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
function fitText(g, text, weight, px, x, y, maxW) { g.font = `${weight} ${px}px ${FONT}`; const w = g.measureText(text).width; if (w > maxW) g.font = `${weight} ${px * maxW / w}px ${FONT}`; g.fillText(text, x, y); }
function plate(w, h, d) {
  const cv = document.createElement('canvas'); cv.width = Math.round(512 * w / h); cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), side = card(C.plate, 0.3);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, face, side]); m.castShadow = m.receiveShadow = true;
  let last = null;
  m.userData.set = (text, sub) => {
    if (text + '|' + sub === last) return; last = text + '|' + sub;
    g.drawImage(paper.image, 0, 0, cv.width, cv.height); g.fillStyle = 'rgba(238,225,204,0.86)'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, 500, sub ? 250 : 300, cv.width / 2, sub ? cv.height * 0.34 : cv.height / 2, cv.width * 0.88);
    if (sub) fitText(g, sub, 400, 170, cv.width / 2, cv.height * 0.76, cv.width * 0.88);
    tex.needsUpdate = true;
  };
  return m;
}
// The hero pair's balance sheet on a small card standing in front of each house: the run's own dollars that month.
const k$ = v => `$${Math.round(v / 1000)}K`;
const sheet = data.city.heroIndex.map(k => { const p = plate(0.84, 0.28, 0.02); p.position.set(houses[k].pos.x, 0.145, houses[k].pos.z + HD / 2 + 0.66); p.rotation.x = -0.3; scene.add(p); return p; });   // nearly upright: a card pitched further back shears its print off-centre

// ---------------------------------------------------------------------------------------------------------------
// The pile: 100 pairs on the buyer-minus-renter ruler at year 10, in equal-width bins, so a stack's height is how many
// pairs ended there. Blue where the renter is ahead, amber where the buyer is, grey where the buyer lost the home.
// ---------------------------------------------------------------------------------------------------------------
const stackCount = {};
const pileItems = data.pile.houses.map(([winner, bin, , , lost]) => {
  const level = (stackCount[bin] = (stackCount[bin] ?? -1) + 1);
  return { winner, lost, level, pos: new THREE.Vector3(PILE.x + (bin + 0.5 - nb / 2) * binW, 0.3 + level * (WALL + PEAK + 0.05) * pileScale, PILE.z) };
});
const pileTop = Math.max(...pileItems.map(p => p.pos.y)) + (WALL + PEAK) * pileScale;
const pileHouse = new THREE.InstancedMesh(houseGeo, houseMat, pileItems.length); pileHouse.castShadow = pileHouse.receiveShadow = true; scene.add(pileHouse);
const pileGlow = new THREE.InstancedMesh(glowGeo, glowMat, pileItems.length); scene.add(pileGlow);
{
  const len = nb * binW + 0.8;
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 1.9), card(C.plate, 2)); ruler.position.set(PILE.x, 0.15, PILE.z + 0.2); ruler.castShadow = ruler.receiveShadow = true; scene.add(ruler);
  const ink = new THREE.MeshStandardMaterial({ color: C.ink });
  const inner = data.pile.edges.map((e, b) => [e, b]).filter(([e]) => e != null), step = inner[1][0] - inner[0][0], every = 4;
  const labels = plate(len, 0.5, 0.04); labels.position.set(PILE.x, 0.23, PILE.z + 1.24); labels.rotation.x = -0.45; scene.add(labels);
  const lc = labels.material[4].map.image, g = lc.getContext('2d');
  g.drawImage(paper.image, 0, 0, lc.width, lc.height); g.fillStyle = 'rgba(238,225,204,0.88)'; g.fillRect(0, 0, lc.width, lc.height);
  g.fillStyle = C.ink; g.font = `500 250px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fmt = v => v === 0 ? '$0' : `${v < 0 ? '−' : '+'}$${Math.abs(v) >= 1e6 ? `${+(Math.abs(v) / 1e6).toFixed(1)}M` : `${Math.round(Math.abs(v) / 1e3)}K`}`;
  for (const [e, b] of inner) {
    const major = Math.round(e / step) % every === 0, tk = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.035 : 0.02, 0.02, major ? 0.3 : 0.16), ink); tk.position.set(PILE.x + (b - nb / 2) * binW, 0.31, PILE.z + 1.0 - (major ? 0 : 0.07)); scene.add(tk);
    if (major) g.fillText(fmt(e), lc.width * (0.4 + b * binW) / len, lc.height / 2);
  }
  labels.material[4].map.needsUpdate = true;
}
// The corner plate (as in the reference), composited over the frame outside the depth of field.
const cornerPlate = plate(4.2, 1.0, 0.01), plateTex = cornerPlate.material[4].map;

// ---------------------------------------------------------------------------------------------------------------
// Post: ambient occlusion, bloom for the windows, tilt-shift depth of field, vignette and grain, the corner plate
// ---------------------------------------------------------------------------------------------------------------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H); gtao.blendIntensity = 0.85; gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.0 }); composer.addPass(gtao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.7, 0.55, 1.0));
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.0016, maxblur: 0.009 }); composer.addPass(bokeh);
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, tPlate: { value: plateTex }, uRect: { value: new THREE.Vector4(0.03, 1 - 0.03 - 0.2 * (W / H) / 4.2, 0.2, 0.2 * (W / H) / 4.2) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tPlate; uniform vec4 uRect; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = smoothstep(0.95, 0.3, length(d * vec2(1.0, 0.8)));
      c.rgb *= mix(0.7, 1.0, v); c.rgb += (h(vUv * 1000.0) - 0.5) * 0.016;
      vec2 sh = (vUv - uRect.xy - vec2(0.003, -0.005)) / uRect.zw; if (all(greaterThan(sh, vec2(0.0))) && all(lessThan(sh, vec2(1.0)))) c.rgb *= 0.7;
      vec2 q = (vUv - uRect.xy) / uRect.zw; if (all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { vec3 pc = texture2D(tPlate, q).rgb; c.rgb = pow(pc, vec3(2.2)) * 0.8; }
      gl_FragColor = c; }`,
});
finish.uniforms.tPlate.value = plateTex;                 // ShaderPass clones its uniforms: point it back at the live texture
composer.addPass(finish); composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------------------------------------------
// Time: the story clock and one continuous camera move (pair → city → pile)
// ---------------------------------------------------------------------------------------------------------------
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const MONTH0 = data.city.monthIndex0, MONTH1 = data.city.monthIndex1;
const monthAt = t => MONTH0 + (MONTH1 - MONTH0) * Math.min(1, Math.max(0, (t - 0.7) / 6.0));          // the clock runs evenly, 0.7 s → 6.7 s
const pileDist = Math.max(nb * binW * 1.1, pileTop * 2.3) + 1.2;
const shots = [
  { t: 0.0, pos: hero.clone().add(new THREE.Vector3(0, 0.7, 3.7)), look: hero.clone().add(new THREE.Vector3(0, 0.5, 0)) },
  { t: 3.4, pos: hero.clone().add(new THREE.Vector3(0.15, 1.9, 3.8)), look: hero.clone().add(new THREE.Vector3(0, 0.42, 0)) },
  { t: 6.6, pos: cityCenter.clone().add(new THREE.Vector3(0.3, 17.5, cityDepth / 2 + 16.5)), look: cityCenter.clone().add(new THREE.Vector3(0, 0, 2.6)) },
  { t: 7.9, pos: cityCenter.clone().lerp(PILE, 0.7).add(new THREE.Vector3(0, 9, cityDepth / 2 + 13)), look: cityCenter.clone().lerp(PILE, 0.85).add(new THREE.Vector3(0, 1.5, 0)) },
  { t: 10.0, pos: new THREE.Vector3(PILE.x + 0.3, pileTop * 0.5 + 1.6, PILE.z + pileDist), look: new THREE.Vector3(PILE.x, pileTop * 0.55, PILE.z) },
];
const posCurve = new THREE.CatmullRomCurve3(shots.map(s => s.pos), false, 'centripetal'), lookCurve = new THREE.CatmullRomCurve3(shots.map(s => s.look), false, 'centripetal');
const shotU = t => {
  const n = shots.length - 1; let i = shots.findIndex((s, j) => j < n && t >= s.t && t <= shots[j + 1].t); if (i < 0) i = t < 0 ? 0 : n - 1;
  const a = shots[i], b = shots[i + 1], u = ease((t - a.t) / (b.t - a.t));
  return (i + u) / n;
};

const o = new THREE.Object3D(), col = new THREE.Color(), black = new THREE.Color(0, 0, 0);
const wallOwn = new THREE.Color(1, 0.99, 0.97), wallRent = new THREE.Color(0.93, 0.95, 0.99), wallDark = new THREE.Color(0.42, 0.41, 0.41), wallUnder = new THREE.Color(0.78, 0.75, 0.73);
function lightColor(state, bright) {
  if (state === 0 || state === 5 || state === 3) return black;
  if (state === 6) return col.copy(C.ember).multiplyScalar(0.42);                                              // underwater: a fixed low ember
  return col.copy(state === 2 || state === 4 ? C.blue : C.amber).multiplyScalar(0.95 + 2.6 * Math.pow(bright / 255, 1.2));
}
function houseState(h, m) {
  if (h.hero) { const s = data.city.hero[h.tenure], i = Math.floor(m) - s.monthIndex0; if (i < 0) return [5, 0]; const j = Math.min(i, s.state.length - 1); return [s.state[j], s.bright[j]]; }
  const f = Math.max(0, Math.min(data.city.frames - 1, Math.floor((m - data.city.frameMonth0) / 3))), j = h.k * data.city.frames + f;
  return [data.city.state[j], data.city.bright[j]];
}

function draw(t) {
  const m = monthAt(t), mi = Math.round(m);
  houses.forEach((h, i) => {
    const [st, br] = houseState(h, m);
    const rise = st === 5 ? 0 : h.startMonth <= MONTH0 ? 1 : ease(Math.min(1, (m - h.startMonth) / 2.5 + 0.0001));
    o.position.copy(h.pos); o.rotation.set(0, 0, 0); o.scale.set(1, Math.max(0.0001, rise), 1); o.updateMatrix();
    houseMesh.setMatrixAt(i, o.matrix); glowMesh.setMatrixAt(i, o.matrix); doorMesh.setMatrixAt(i, o.matrix);
    houseMesh.setColorAt(i, st === 0 ? wallDark : st === 6 ? wallUnder : h.tenure === 'rent' ? wallRent : wallOwn);
    glowMesh.setColorAt(i, lightColor(st, br));
    doorMesh.setColorAt(i, st === 4 ? col.copy(C.amber).multiplyScalar(1.8) : st === 0 ? black : C.door);
    o.scale.set(1, 1, 1); o.updateMatrix(); spillMesh.setMatrixAt(i, o.matrix); spillMesh.setColorAt(i, col.copy(lightColor(st, br)).multiplyScalar(0.3 * rise));
  });
  for (const mm of [houseMesh, glowMesh, doorMesh, spillMesh]) { mm.instanceMatrix.needsUpdate = true; mm.instanceColor.needsUpdate = true; }
  pileItems.forEach((p, i) => {                                                      // the pile drops in, lowest first, as the camera arrives
    const start = 7.3 + p.level * 0.13 + (i % 7) * 0.03, u = ease((t - start) / 0.45);
    o.position.copy(p.pos); o.position.y += (1 - u) * 3.5; o.rotation.set(0, 0, 0); o.scale.setScalar(pileScale * Math.max(0.0001, u)); o.updateMatrix();
    pileHouse.setMatrixAt(i, o.matrix); pileGlow.setMatrixAt(i, o.matrix);
    pileHouse.setColorAt(i, p.lost ? wallDark : p.winner === 'buy' ? wallOwn : wallRent);
    pileGlow.setColorAt(i, p.lost ? black : col.copy(p.winner === 'buy' ? C.amber : C.blue).multiplyScalar(1.7));
  });
  for (const mm of [pileHouse, pileGlow]) { mm.instanceMatrix.needsUpdate = true; mm.instanceColor.needsUpdate = true; }
  // Plates: the hero pair's balance sheet, and the corner card.
  const hb = data.city.hero.buy, hr = data.city.hero.rent, j = Math.max(0, Math.min(hb.state.length - 1, mi - hb.monthIndex0));
  if (hb.state[j] === 0) sheet[0].userData.set('HOME LOST', `SAVINGS ${k$(hb.savings[j])}`); else sheet[0].userData.set(`WORTH ${k$(hb.homeValue[j])}`, `OWES ${k$(hb.owed[j])}`);
  sheet[1].userData.set('RENTING', `SAVINGS ${k$(hr.savings[j])}`);
  const d = data.dates[mi], yr = Math.max(0, Math.floor((mi - data.city.heroStart) / 12));
  if (t < 8.3) cornerPlate.userData.set(`YEAR ${yr}`, `Detroit, ${new Date(`${d}-15`).toLocaleString('en-US', { month: 'long' })} ${d.slice(0, 4)}`);
  else cornerPlate.userData.set(data.pile.title, data.pile.sub);
  const u = shotU(t); camera.position.copy(posCurve.getPoint(u)); const look = lookCurve.getPoint(u); camera.lookAt(look);
  bokeh.uniforms.focus.value = camera.position.distanceTo(look) - (t < 3.4 ? 0.7 : 0);
  bokeh.uniforms.aperture.value = t < 3.4 ? 0.001 : 0.001 - 0.00065 * ease((t - 3.4) / 2.2);
  finish.uniforms.uTime.value = t;
  composer.render();
}

window.slice = { ready: true, render: t => { const t0 = performance.now(); draw(t); renderer.getContext().finish(); return performance.now() - t0; }, gl: (() => { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; })() };
if (!params.has('headless')) { const t0 = performance.now(); const loop = () => { window.slice.render(((performance.now() - t0) / 1000) % 10); requestAnimationFrame(loop); }; loop(); }
