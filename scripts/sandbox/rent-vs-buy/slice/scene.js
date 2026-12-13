// Rent vs buy, 10-second look slice (audit 2026-12-13, P1): a cardboard architectural model in a dim warm studio,
// driven by the simulation's render pack. Amber windows = owner, cool blue = renter, no light = lost the home,
// brightness = net worth against the pair's start. Districts are start years. Everything is geometry; the light in the
// windows is the only data on screen besides the cardboard plates.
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

// ---------------------------------------------------------------------------------------------------------------
// Palette (sampled from look-reference.jpg, then lifted to albedo so the dim key light lands on the sampled values)
// ---------------------------------------------------------------------------------------------------------------
const C = {
  wall: '#d9c6ad', roof: '#cdb89c', table: '#c0a78c', street: '#d6c3aa', backdrop: '#7a6150', plate: '#d9c3a8', ink: '#4a3424',
  amber: new THREE.Color('#ffae55'), blue: new THREE.Color('#8fbde0'), door: new THREE.Color('#5a4030'),
};

// Seeded generator for scenery only (trees, background blocks); data never comes from it.
let seed = 20261213; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------------------------------------------------------
// Renderer, scene, light
// ---------------------------------------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#4e3c30');
scene.fog = new THREE.Fog('#5e4a3c', 45, 110);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 300);

const key = new THREE.DirectionalLight('#ffd8ae', 1.9);
key.position.set(-22, 30, 26); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 120 });
scene.add(key, key.target);
scene.add(new THREE.HemisphereLight('#f0d8bc', '#4a3628', 0.55));

// ---------------------------------------------------------------------------------------------------------------
// Cardboard: a procedural fibre texture, the same paper in every tint
// ---------------------------------------------------------------------------------------------------------------
function cardboardTexture(size = 512, rough = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 34 * rough; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  for (let k = 0; k < 900 * rough; k++) {                       // fibres
    const x = rnd() * size, y = rnd() * size, l = 3 + rnd() * 14, a = rnd() * Math.PI;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'; g.lineWidth = 0.6 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(90,70,50,${0.04 + rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * size, rnd() * size, 4 + rnd() * 18, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const paper = cardboardTexture(), paperBump = cardboardTexture(256, 1.6); paperBump.colorSpace = THREE.NoColorSpace;
const card = (color, repeat = 1) => {
  const map = paper.clone(), bump = paperBump.clone(); map.repeat.set(repeat, repeat); bump.repeat.set(repeat, repeat); map.needsUpdate = bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color, map, bumpMap: bump, bumpScale: 0.6, roughness: 0.97, metalness: 0 });
};

// ---------------------------------------------------------------------------------------------------------------
// The table, the backdrop, the background blocks
// ---------------------------------------------------------------------------------------------------------------
const table = new THREE.Mesh(new THREE.BoxGeometry(160, 0.6, 110), card(C.table, 26));
table.position.set(8, -0.3, -10); table.receiveShadow = true; scene.add(table);
const backdrop = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 60, 64, 1, true, Math.PI * 0.45, Math.PI * 1.1), card(C.backdrop, 10));
backdrop.material.side = THREE.BackSide; backdrop.position.set(8, 28, 20); scene.add(backdrop);
for (const [z, hgt, col, ph] of [[-44, 5, '#bfa184', 0.0], [-52, 8, '#ad8f73', 1.7]]) {
  const pts = [new THREE.Vector2(-70, 0)]; for (let x = -70; x <= 90; x += 4) pts.push(new THREE.Vector2(x, hgt * (0.55 + 0.45 * Math.sin(x * 0.07 + ph) * Math.sin(x * 0.023 + 2 * ph))));
  pts.push(new THREE.Vector2(90, 0)); const hill = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.3, bevelEnabled: false }), card(col, 4));
  hill.position.set(0, 0, z); hill.receiveShadow = true; scene.add(hill);
}
{
  const g = new THREE.BoxGeometry(1, 1, 1), m = card(C.wall, 1.5), n = 70, blocks = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const w = 1.6 + rnd() * 3, h = 1.5 + rnd() * rnd() * 9, d = 1.6 + rnd() * 3;
    o.position.set(-34 + rnd() * 84, h / 2, -30 - rnd() * 18); o.scale.set(w, h, d); o.rotation.set(0, 0, 0); o.updateMatrix(); blocks.setMatrixAt(i, o.matrix);
  }
  blocks.castShadow = blocks.receiveShadow = true; scene.add(blocks);
}

// ---------------------------------------------------------------------------------------------------------------
// A house: cardboard walls with a gable front, two roof slabs with overhang, window and door frames
// ---------------------------------------------------------------------------------------------------------------
const HW = 1.0, HD = 0.9, WALL = 0.82, PEAK = 0.42;
function houseGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(HW, WALL, HD); body.translate(0, WALL / 2, 0); parts.push(body);
  const gable = new THREE.Shape([new THREE.Vector2(-HW / 2, 0), new THREE.Vector2(HW / 2, 0), new THREE.Vector2(0, PEAK)]);
  const gg = new THREE.ExtrudeGeometry(gable, { depth: HD, bevelEnabled: false }); gg.translate(0, WALL, -HD / 2); parts.push(gg);
  const slope = Math.hypot(HW / 2 + 0.06, PEAK + 0.04), ang = Math.atan2(PEAK + 0.04, HW / 2 + 0.06);
  for (const s of [-1, 1]) {
    const slab = new THREE.BoxGeometry(slope, 0.035, HD + 0.1); slab.rotateZ(-s * ang); slab.translate(s * (HW / 4 + 0.015), WALL + PEAK / 2 + 0.03, 0); parts.push(slab);
  }
  const frame = (x, y, w, h) => {                              // window frame strips standing out from the wall
    for (const [fx, fy, fw, fh] of [[x, y + h / 2, w + 0.05, 0.025], [x, y - h / 2, w + 0.05, 0.025], [x - w / 2, y, 0.025, h], [x + w / 2, y, 0.025, h]]) {
      const b = new THREE.BoxGeometry(fw, fh, 0.03); b.translate(fx, fy, HD / 2 + 0.012); parts.push(b);
    }
  };
  for (const w of WINDOWS) frame(w.x, w.y, w.w, w.h);
  const step = new THREE.BoxGeometry(0.3, 0.04, 0.14); step.translate(DOOR.x, 0.02, HD / 2 + 0.07); parts.push(step);
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
}
const WINDOWS = [{ x: 0.0, y: 0.98, w: 0.2, h: 0.17 }, { x: -0.18, y: 0.4, w: 0.36, h: 0.3 }, { x: 0.22, y: 0.62, w: 0.16, h: 0.16 }];
const DOOR = { x: 0.24, y: 0.19, w: 0.17, h: 0.36 };

// ---------------------------------------------------------------------------------------------------------------
// The city: districts are start years (Detroit, 2003–2010), one pair per start month, buyer and renter side by side
// ---------------------------------------------------------------------------------------------------------------
const PX = 1.45, PZ = 1.75, DCOLS = 8, DROWS = 3, STREET = 2.2;
const years = data.city.years, dW = DCOLS * PX, dD = DROWS * PZ;
const districtOrigin = y => { const i = years.indexOf(y), row = i < 4 ? 0 : 1, col = row === 0 ? i : i - 4; return new THREE.Vector3(col * (dW + STREET), 0, -row * (dD + STREET)); };
const houses = data.city.houses.map((h, k) => {
  const [date, tenure] = h, y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)) - 1;
  const o = districtOrigin(y), row = Math.floor(m / 4), col = (m % 4) * 2 + (tenure === 'rent' ? 1 : 0);
  return { k, date, tenure, pos: new THREE.Vector3(o.x + col * PX, 0, o.z - row * PZ), hero: data.city.heroIndex.includes(k) };
});
const cityCenter = new THREE.Vector3(1.5 * (dW + STREET) + dW / 2 - PX / 2, 0, -(dD + STREET) / 2 - dD / 2);

const houseMat = card(C.wall, 1);
const houseMesh = new THREE.InstancedMesh(houseGeometry(), houseMat, houses.length);
houseMesh.castShadow = houseMesh.receiveShadow = true; scene.add(houseMesh);
const winGeo = mergeGeometries([...WINDOWS.map(w => { const g = new THREE.PlaneGeometry(w.w, w.h); g.translate(w.x, w.y, HD / 2 + 0.004); return g; })]);
const glass = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 40, 4, 64, 64, 90); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#d8d8d8'); gr.addColorStop(1, '#5a5a5a'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(64, 30, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(40,40,40,0.55)'; g.fillRect(0, 98, 128, 30);   // lamp, sill shadow
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const winMat = new THREE.MeshBasicMaterial({ color: '#ffffff', map: glass });
const winMesh = new THREE.InstancedMesh(winGeo, winMat, houses.length); scene.add(winMesh);
const doorGeo = new THREE.PlaneGeometry(DOOR.w, DOOR.h); doorGeo.translate(DOOR.x, DOOR.y, HD / 2 + 0.004);
const doorMesh = new THREE.InstancedMesh(doorGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), houses.length); scene.add(doorMesh);
// Light falling out of the windows onto the street: a soft additive pool in front of each lit house.
const pool = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
const spillGeo = new THREE.PlaneGeometry(1.5, 1.0); spillGeo.rotateX(-Math.PI / 2); spillGeo.translate(-0.05, 0.012, HD / 2 + 0.45);
const spillMesh = new THREE.InstancedMesh(spillGeo, new THREE.MeshBasicMaterial({ map: pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), houses.length); scene.add(spillMesh);
const lotGeo = new THREE.BoxGeometry(HW + 0.2, 0.03, HD + 0.3); lotGeo.translate(0, 0.015, 0.05);
const lots = new THREE.InstancedMesh(lotGeo, card(C.street, 1), houses.length); lots.receiveShadow = true; scene.add(lots);
{ const o = new THREE.Object3D(); houses.forEach((h, i) => { o.position.copy(h.pos); o.updateMatrix(); lots.setMatrixAt(i, o.matrix); }); }

// Streets between districts and trees along them (scenery).
{
  const sm = card(C.street, 6), o = new THREE.Object3D();
  for (let r = 0; r < 2; r++) { const s = new THREE.Mesh(new THREE.BoxGeometry(4 * (dW + STREET) + 4, 0.025, STREET * 0.7), sm); s.position.set(1.5 * (dW + STREET) + dW / 2 - PX / 2, 0.012, -r * (dD + STREET) + PZ * 0.85); s.receiveShadow = true; scene.add(s); }
  const trunk = new THREE.BoxGeometry(0.05, 0.5, 0.03); trunk.translate(0, 0.25, 0);
  const crown = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24); crown.rotateX(Math.PI / 2); crown.translate(0, 0.72, 0);
  const tg = mergeGeometries([trunk.toNonIndexed(), crown.toNonIndexed()]), nT = 90, trees = new THREE.InstancedMesh(tg, card('#a8876a', 0.5), nT);
  for (let i = 0; i < nT; i++) {
    const r = i % 2, x = -1.5 + rnd() * (4 * (dW + STREET)), z = -r * (dD + STREET) + PZ * 0.85 + (rnd() < 0.5 ? -1 : 1) * STREET * 0.42;
    const hp = houses[data.city.heroIndex[0]].pos; if (Math.abs(x - hp.x - PX / 2) < 2.6 && z > hp.z) { o.scale.setScalar(0.0001); o.updateMatrix(); trees.setMatrixAt(i, o.matrix); continue; }
    const s = 0.75 + rnd() * 0.5; o.position.set(x, 0, z); o.scale.set(s, s, s); o.rotation.set(0, (rnd() - 0.5) * 0.3, 0); o.updateMatrix(); trees.setMatrixAt(i, o.matrix);
  }
  trees.castShadow = true; scene.add(trees);
  const hp = houses[data.city.heroIndex[0]].pos;
  for (const [dx, s] of [[-0.95, 1.35], [PX + 0.95, 1.25]]) {
    const tr = new THREE.Mesh(tg, card('#a8876a', 0.5)); tr.position.set(hp.x + dx, 0, hp.z + 0.75); tr.scale.setScalar(s); tr.castShadow = true; scene.add(tr);
  }
  for (const dx of [-0.32, PX - 0.32]) { const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.16), card(C.wall, 0.3)); box.position.set(hp.x + dx, 0.07, hp.z + HD / 2 + 0.22); box.castShadow = true; scene.add(box); }
}

// ---------------------------------------------------------------------------------------------------------------
// Cardboard plates with printed text (the date on the city, the year and dollar ruler on the pile)
// ---------------------------------------------------------------------------------------------------------------
function plate(w, h, d, fontPx = 120) {
  const cv = document.createElement('canvas'); cv.width = Math.round(512 * w / h); cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), side = card(C.plate, 0.3);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, face, side]); m.castShadow = m.receiveShadow = true;
  let last = null;
  m.userData.set = (text, sub) => {
    if (text + sub === last) return; last = text + sub;
    g.drawImage(paper.image, 0, 0, cv.width, cv.height); g.fillStyle = 'rgba(232,212,186,0.82)'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `500 ${fontPx * 1.9}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`; g.fillText(text, cv.width / 2, sub ? cv.height * 0.4 : cv.height / 2);
    if (sub) { g.font = `400 ${fontPx * 0.95}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`; g.fillText(sub, cv.width / 2, cv.height * 0.8); }
    tex.needsUpdate = true;
  };
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The pile: households moved to their net worth at year 10 on a dollar ruler (50 owners, 50 renters, each the median of
// 2% of its tenure's households; dark where that buyer lost its home)
// ---------------------------------------------------------------------------------------------------------------
const PILE = new THREE.Vector3(cityCenter.x + 2 * (dW + STREET) + 9, 0, 5.5);
const pileScale = 0.62, binW = 1.9;
const stackCount = {};
const pileItems = data.pile.houses.map(([tenure, bin, dollars, , lost], i) => {
  const h = (stackCount[bin] = (stackCount[bin] ?? -1) + 1), level = Math.floor(h / 3), col = h % 3;
  const nb = data.pile.edges.length - 1, x = PILE.x + (bin + 0.5 - nb / 2) * binW + (col - 1 + (level % 2) * 0.5 - 0.25) * (HW * pileScale + 0.02);
  return { tenure, lost, pos: new THREE.Vector3(x, 0.32 + level * (WALL + PEAK + 0.04) * pileScale, PILE.z + (level % 2) * 0.12), order: i, level };
});
const pileMid = pileItems.reduce((s, p) => s + p.pos.x, 0) / pileItems.length, pileTop = Math.max(...pileItems.map(p => p.pos.y));
const pileHouse = new THREE.InstancedMesh(houseGeometry(), houseMat, pileItems.length); pileHouse.castShadow = pileHouse.receiveShadow = true; scene.add(pileHouse);
const pileWin = new THREE.InstancedMesh(winGeo, winMat, pileItems.length); scene.add(pileWin);
{
  const nb = data.pile.edges.length - 1, len = nb * binW + 1.2;
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(len, 0.32, 2.6), card(C.plate, 2)); ruler.position.set(PILE.x, 0.16, PILE.z); ruler.castShadow = ruler.receiveShadow = true; scene.add(ruler);
  for (let b = 0; b <= nb; b++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.35), new THREE.MeshStandardMaterial({ color: C.ink })); tk.position.set(PILE.x + (b - nb / 2) * binW, 0.33, PILE.z + 1.12); scene.add(tk); }
  const labels = plate(len, 0.5, 0.04, 40); labels.position.set(PILE.x, 0.25, PILE.z + 1.32); labels.rotation.x = -0.35; scene.add(labels);
  const lc = labels.material[4].map.image, g = lc.getContext('2d');
  g.drawImage(paper.image, 0, 0, lc.width, lc.height); g.fillStyle = 'rgba(232,212,186,0.85)'; g.fillRect(0, 0, lc.width, lc.height);
  g.fillStyle = C.ink; g.font = '500 300px "Avenir Next", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fmt = v => v == null ? '' : v === 0 ? '$0' : `${v < 0 ? '−' : '+'}${Math.abs(v) >= 1e6 ? `$${Math.abs(v) / 1e6}M` : `$${Math.abs(v) / 1e3}k`}`;
  data.pile.edges.forEach((e, b) => { if (b === 0 || b === nb) return; g.fillText(fmt(e), lc.width * (0.6 + b * binW) / len, lc.height / 2); });
  labels.material[4].map.needsUpdate = true;
}
// The corner plate (as in the reference): a cardboard card drawn over the frame, outside the depth of field.
const cornerPlate = plate(4.2, 1.0, 0.01, 150), datePlate = cornerPlate, plateTex = cornerPlate.material[4].map;

// ---------------------------------------------------------------------------------------------------------------
// Post: ambient occlusion for contact shadows, bloom for the windows, tilt-shift depth of field, vignette and grain
// ---------------------------------------------------------------------------------------------------------------
const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H); gtao.blendIntensity = 0.85; gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.0 }); composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.45, 0.82); composer.addPass(bloom);
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.0016, maxblur: 0.009 }); composer.addPass(bokeh);
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, tPlate: { value: null }, uRect: { value: new THREE.Vector4(0.03, 1 - 0.03 - 0.2 * (W / H) / 4.2, 0.2, 0.2 * (W / H) / 4.2) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tPlate; uniform vec4 uRect; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = smoothstep(0.85, 0.25, length(d * vec2(1.0, 0.8)));
      c.rgb *= mix(0.62, 1.0, v); c.rgb += (h(vUv * 1000.0) - 0.5) * 0.018;
      vec2 sh = (vUv - uRect.xy - vec2(0.003, -0.005)) / uRect.zw; if (all(greaterThan(sh, vec2(0.0))) && all(lessThan(sh, vec2(1.0)))) c.rgb *= 0.7;
      vec2 q = (vUv - uRect.xy) / uRect.zw; if (all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { vec3 pc = texture2D(tPlate, q).rgb; c.rgb = pow(pc, vec3(2.2)) * 0.8; }
      gl_FragColor = c; }`,
}));
composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------------------------------------------
// Time: the story clock and the camera
// ---------------------------------------------------------------------------------------------------------------
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const MONTH0 = data.city.monthIndex0, MONTH1 = data.city.monthIndex1;   // calendar indices (into dates) the clock runs between
const monthAt = t => MONTH0 + (MONTH1 - MONTH0) * ease((t - 2.4) / 4.6);
const hero = houses[data.city.heroIndex[0]].pos.clone().add(new THREE.Vector3(PX / 2, 0, 0));
const shots = [
  { t: 0.0, pos: hero.clone().add(new THREE.Vector3(0.6, 0.75, 4.6)), look: hero.clone().add(new THREE.Vector3(0, 0.62, 0)) },
  { t: 2.4, pos: hero.clone().add(new THREE.Vector3(1.6, 2.6, 8.5)), look: hero.clone().add(new THREE.Vector3(-0.5, 0.4, -1.2)) },
  { t: 6.4, pos: cityCenter.clone().add(new THREE.Vector3(5, 15, 21)), look: cityCenter.clone().add(new THREE.Vector3(1, 0, -1)) },
  { t: 7.6, pos: cityCenter.clone().lerp(PILE, 0.55).add(new THREE.Vector3(0, 9, 20)), look: cityCenter.clone().lerp(PILE, 0.75) },
  { t: 10.0, pos: new THREE.Vector3(pileMid + 0.3, 2.6 + pileTop * 0.45, PILE.z + 13 + pileTop * 1.6), look: new THREE.Vector3(pileMid, pileTop * 0.42 + 0.2, PILE.z) },
];
const posCurve = new THREE.CatmullRomCurve3(shots.map(s => s.pos), false, 'centripetal'), lookCurve = new THREE.CatmullRomCurve3(shots.map(s => s.look), false, 'centripetal');
const shotU = t => {                                               // time → curve parameter, eased inside each leg
  const n = shots.length - 1; let i = shots.findIndex((s, j) => j < n && t >= s.t && t <= shots[j + 1].t); if (i < 0) i = t < 0 ? 0 : n - 1;
  const a = shots[i], b = shots[i + 1], u = ease((t - a.t) / (b.t - a.t));
  return (i + u) / n;
};

const o = new THREE.Object3D(), col = new THREE.Color(), black = new THREE.Color(0, 0, 0);
function lightColor(state, bright) {
  if (state === 0 || state === 5 || state === 3) return black;
  const base = state === 2 || state === 4 ? C.blue : C.amber;
  return col.copy(base).multiplyScalar(0.35 + 3.2 * Math.pow(bright / 255, 1.2));
}
function houseState(h, m) {
  if (h.hero) { const s = data.city.hero[h.tenure], i = Math.floor(m) - s.monthIndex0; if (i < 0) return [5, 0]; return [s.state[Math.min(i, s.state.length - 1)], s.bright[Math.min(i, s.bright.length - 1)]]; }
  const f = Math.max(0, Math.min(data.city.frames - 1, Math.floor((m - data.city.frameMonth0) / 3))), j = h.k * data.city.frames + f;
  return [data.city.state[j], data.city.bright[j]];
}

function draw(t) {
  const m = monthAt(t), wallDark = new THREE.Color(0.5, 0.48, 0.47), wallLit = new THREE.Color(1, 1, 1);
  houses.forEach((h, i) => {
    const [st, br] = houseState(h, m);
    const built = st === 5 ? 0 : 1, rise = built ? (h.startMonth <= MONTH0 ? 1 : Math.min(1, (m - h.startMonth) / 2.5 + 0.0001)) : 0;
    o.position.copy(h.pos); o.scale.set(1, Math.max(0.0001, ease(rise)), 1); o.updateMatrix();
    houseMesh.setMatrixAt(i, o.matrix); winMesh.setMatrixAt(i, o.matrix); doorMesh.setMatrixAt(i, o.matrix);
    houseMesh.setColorAt(i, st === 0 ? wallDark : wallLit);
    const lc = lightColor(st, br); winMesh.setColorAt(i, lc);
    doorMesh.setColorAt(i, st === 0 ? col.set('#3a2c22') : col.copy(C.door));
    o.scale.set(1, 1, 1); o.updateMatrix(); spillMesh.setMatrixAt(i, o.matrix); spillMesh.setColorAt(i, col.copy(lc).multiplyScalar(0.16 * ease(rise)));
  });
  for (const mm of [houseMesh, winMesh, doorMesh, spillMesh]) { mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; }
  // Pile: houses drop in, lowest first, as the camera arrives.
  pileItems.forEach((p, i) => {
    const start = 7.2 + p.level * 0.12 + (i % 7) * 0.03, u = ease((t - start) / 0.45);
    o.position.copy(p.pos); o.position.y += (1 - u) * 3.5; o.scale.setScalar(pileScale * Math.max(0.0001, u)); o.updateMatrix();
    pileHouse.setMatrixAt(i, o.matrix); pileWin.setMatrixAt(i, o.matrix);
    pileHouse.setColorAt(i, p.lost ? new THREE.Color(0.5, 0.48, 0.47) : new THREE.Color(1, 1, 1));
    pileWin.setColorAt(i, p.lost ? black : col.copy(p.tenure === 'buy' ? C.amber : C.blue).multiplyScalar(1.5));
  });
  for (const mm of [pileHouse, pileWin]) { mm.instanceMatrix.needsUpdate = true; mm.instanceColor.needsUpdate = true; }
  const d = data.dates[Math.round(m)], yr = Math.max(0, Math.floor((Math.round(m) - data.city.heroStart) / 12));
  if (t < 8.2) datePlate.userData.set(`YEAR ${yr}`, `Detroit, ${new Date(`${d}-15`).toLocaleString('en-US', { month: 'long' })} ${d.slice(0, 4)}`);
  else datePlate.userData.set(data.pile.title, data.pile.sub);
  const u = shotU(t); camera.position.copy(posCurve.getPointAt(u)); const look = lookCurve.getPointAt(u); camera.lookAt(look);
  bokeh.uniforms.focus.value = camera.position.distanceTo(look); bokeh.uniforms.aperture.value = t > 8.5 ? 0.0016 - 0.001 * ease((t - 8.5) / 1.2) : 0.0016;
  composer.passes.at(-2).uniforms.uTime.value = t; composer.passes.at(-2).uniforms.tPlate.value = plateTex;
  composer.render();
}
houses.forEach(h => { h.startMonth = data.dates.indexOf(h.date); });

window.slice = { ready: true, render: t => { const t0 = performance.now(); draw(t); renderer.getContext().finish(); return performance.now() - t0; }, gl: (() => { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; })() };
if (!params.has('headless')) { const t0 = performance.now(); const loop = () => { window.slice.render(((performance.now() - t0) / 1000) % 10); requestAnimationFrame(loop); }; loop(); }
