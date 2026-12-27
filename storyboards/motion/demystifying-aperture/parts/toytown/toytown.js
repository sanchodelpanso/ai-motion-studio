// The toy town the lens looks at (showcases/photography/v2/README.md): a toy diorama at golden hour, built and
// light-baked in Blender (showcases/photography/v2/diorama.py) from found models (Poly Haven, CC0: rocks, wildflowers, a
// fern, stumps; Sketchfab, CC-BY: the log cabins, the pines) and generated toys (version 3, from the creator's
// reference pictures: the red and cream convertible, the black steam engine with its tender and orange coach), loaded
// here as one GLB with its light maps (the look's baked() and glossy()). A road curves past with the red car close
// to the lens and a teal one farther; the train stands on its loop of track; cabins glow; string lights hang on poles
// (their bulbs are the look's point lights: real bokeh); snowy mountains stand in a warm haze under a sunset sky.
// Grass grows over the meadow near where the camera looks, each blade lit by the ground's own bake under it.
// Its own frame: mm, the floor at y 0, +z away from the lens (the lens lies at z -220). Pieces are named for picks and
// comments: car, car2, train (engine, tender, coach), houses (cabins), pines, track, road, mountains, lights, nature.
// Anchors (userData.anchors, from the layout the bake writes): car, car2, train, house, houseTeal, pineNear, peak.
const DIORAMA = '/scenes/assets/demystifying-aperture/diorama/';
// what each baked piece is, by its name's start: the part named for picks, and how it is drawn
const __KINDS = [
  [/^car2/, 'car2'], [/^car$/, 'car'], [/^(engine|tender|coach)/, 'train'], [/^cabin/, 'houses'], [/^pine/, 'pines'],
  [/^(sleepers|rail|ballast)/, 'track'], [/^road/, 'road'], [/^peak/, 'mountains'], [/^(bulb|wire|pole)/, 'lights'], [/^ground/, 'ground'],
];
function __kind(name) { for (const [re, k] of __KINDS) if (re.test(name)) return k; return 'nature'; }

function __loadLayout(g) {
  // (the layout's own anchors, and each peak's upper slope as peak1 … peakN, left to right: a view names the one it shows)
  return fetch(DIORAMA + 'layout.json').then(r => r.json()).then(l => {
    const peaks = Object.fromEntries((l.peaks || []).slice().sort((a, b) => a[0] - b[0]).map((p, i) => [`peak${i + 1}`, [p[0], p[3] * 1.12, p[1]]]));
    g.userData.anchors = { ...l.anchors, ...peaks, pinwheel: [WHEEL.x, WHEEL.y, WHEEL.z], cabinFar: [430, 40, 1240] };
    return l;
  });
}

// a texture's pixels (for the light under each blade of grass)
function __pixels(tex) {
  const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
}
const __lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };

/**
 * Grass: thin curved blades over the meadow where the camera looks (round the lens's stone, along the road's verges,
 * by the cars, round the train, the landscape's foreground), kept off the road and the track, as one instanced mesh.
 * Each blade's colour is its green times the ground's baked light under its root (as the ground's own Lambert has it).
 */
function __grass(g, layout, heights, lm, intensity) {
  const grid = layout.grid, R = (s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(29);
  const hAt = (x, z) => {
    const fx = (Math.min(Math.max(x, grid.x0), grid.x1) - grid.x0) / (grid.x1 - grid.x0) * (grid.nx - 1), fz = (Math.min(Math.max(z, grid.z0), grid.z1) - grid.z0) / (grid.z1 - grid.z0) * (grid.nz - 1);
    const i = Math.min(grid.nx - 2, fx | 0), j = Math.min(grid.nz - 2, fz | 0), u = fx - i, v = fz - j, H = (a, b) => heights[b * grid.nx + a] / 10;
    return H(i, j) * (1 - u) * (1 - v) + H(i + 1, j) * u * (1 - v) + H(i, j + 1) * (1 - u) * v + H(i + 1, j + 1) * u * v;
  };
  const road = layout.road, loop = layout.loop;
  const dRoad = (x, z) => { let d = 1e9; for (let i = 0; i < road.length - 1; i++) { const [ax, az] = road[i], [bx, bz] = road[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
  const dLoop = (x, z) => { const nx = (x - loop.x) / loop.rx, nz = (z - loop.z) / loop.rz, r = Math.hypot(nx, nz); return Math.abs(r - 1) * Math.min(loop.rx, loop.rz); };
  // where grass grows thick: patches round the views' near ground
  const patches = [[0, -240, 330], [60, 260, 420], [-260, 520, 300], [290, 420, 380], [-430, 760, 360], [-120, 840, 300], [520, 760, 320], [300, 1100, 380], [-700, 1000, 300]];
  const N = 90000, pts = [];
  for (let n = 0; n < N * 3 && pts.length < N; n++) {
    const p = patches[(R() * patches.length) | 0], a = R() * Math.PI * 2, r = Math.sqrt(R()) * p[2], x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r;
    if (dRoad(x, z) < 62 || dLoop(x, z) < 50 || (Math.abs(x - 6) < 165 && Math.abs(z + 226) < 112)) continue;
    pts.push([x, z]);
  }
  // one blade: a curved strip of four segments, its root at 0, 1 mm wide, 1 tall (scaled per blade)
  const geo = new THREE.BufferGeometry(), pos = [], col = [], idx = [];
  for (let s = 0; s <= 4; s++) {
    const t = s / 4, w = .5 * (1 - t * .85), bend = t * t * .35;
    pos.push(-w, t, bend, w, t, bend);
    const k = .3 + .7 * t, wr = 1 + .35 * t * t; col.push(k * wr, k, k * (1 - .25 * t), k * wr, k, k * (1 - .25 * t));
    if (s < 4) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const greens = [[.2, .25, .06], [.25, .27, .07], [.16, .2, .05], [.34, .29, .09], [.42, .31, .1], [.3, .24, .07]];
  pts.forEach(([x, z], i) => {
    const near = dRoad(x, z), h = (5 + R() * 10) * (near < 150 ? .45 + .55 * Math.max(0, (near - 62) / 88) : 1), w = 1 + R() * .8;
    e.set((R() - .5) * .5, R() * Math.PI * 2, (R() - .5) * .5); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, hAt(x, z) - .5, z), q, new THREE.Vector3(w, h, h));
    im.setMatrixAt(i, m4);
    // the baked light at the root (the ground's map is laid over its extent, x and z)
    const u = (x - grid.x0) / (grid.x1 - grid.x0), v = (z - grid.z0) / (grid.z1 - grid.z0);
    const px = Math.min(lm.w - 1, Math.max(0, Math.round(u * (lm.w - 1)))), py = Math.min(lm.h - 1, Math.max(0, Math.round((1 - v) * (lm.h - 1)))), o = (py * lm.w + px) * 4;
    const k = intensity / Math.PI, gr = greens[(R() * greens.length) | 0], b = .8 + R() * .4;
    c.setRGB(gr[0] * b * __lin(lm.d[o]) * k, gr[1] * b * __lin(lm.d[o + 1]) * k, gr[2] * b * __lin(lm.d[o + 2]) * k);
    im.setColorAt(i, c);
  });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  im.frustumCulled = false; im.userData.noPick = true;
  g.userData.out.add(named(im, 'grass'));
}

/** The baked diorama's pieces given the look's materials: light maps, the toys' reflections, the windows' glow, the bulbs. */
function __dress(root, g, manifest, layout) {
  const lms = {}, tex = (k) => lms[k] ??= MODELS.texture(DIORAMA + manifest.lightmaps[k].file).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; return t; });
  const lights = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    // a piece of several materials comes as a group of meshes: its node (the group) has the name and the extras
    const node = o.userData.lightmap || !o.parent?.userData?.lightmap ? o : o.parent;
    const name = node.name, kind = __kind(name), ud = node.userData, old = o.material, group = ud.lightmap;
    o.userData.part = kind; o.castShadow = false; o.receiveShadow = false;
    if (/^bulb/.test(name)) {
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .2).multiplyScalar(18), fog: false });
      lights.push({ mesh: o, color: [1, .5, .16].map(v => v * 16) });
      return;
    }
    if (/^wire/.test(name)) { o.material = new THREE.MeshBasicMaterial({ color: '#050403' }); return; }
    const entry = group && manifest.lightmaps[group];
    if (!entry) return;
    if (entry.color) {
      // the mountains: their whole colour baked
      tex(group).then(t => { t.channel = 0; o.material = new THREE.MeshBasicMaterial({ map: t }); });
      return;
    }
    const em0 = old?.emissive, glowing = !!em0 && em0.r + em0.g + em0.b > .01;
    const alpha = /^(road|ballast)/.test(name), plant = old && (old.alphaTest > 0 || old.transparent) && !alpha && !glowing;
    tex(group).then(t => {
      // a lit window (the cabin's glass, the coach's and the cab's windows, the headlamps): its emissive colour, a map's or flat, kept in HDR
      const em = old?.emissive, lit = !!em && em.r + em.g + em.b > .01;
      const opts = { color: old?.map ? '#FFFFFF' : old?.color?.clone?.() ?? '#FFFFFF', vertexAlpha: alpha, alphaTest: plant ? Math.max(.4, old.alphaTest) : 0, side: plant ? THREE.DoubleSide : THREE.FrontSide,
        ...(lit && { glow: em.clone(), glowMap: old.emissiveMap ?? null, glowStrength: Math.min(9, old.emissiveIntensity || 1) }) };
      // a toy keeps its own roughness and metal (chrome lamps, hubs), lacquered: its roughness halved; and its normal
      // map (the fine detail of a retopologised toy)
      const rm = old?.roughnessMap ?? null, mm = old?.metalnessMap ?? null;
      // the toys get a photographer's reflector: their light a third up on the bake's
      o.material = group === 'toys' ? glossy(old?.map, t, entry.intensity * 1.35, { rough: rm ? .55 : ud.gloss ?? .32, roughnessMap: rm, metalnessMap: mm, normalMap: old?.normalMap ?? null, glass: old?.transparent && !lit && !old.map ? old.opacity : null, metal: mm ? 1 : /^rail/.test(name) ? .9 : 0, ...opts }) : baked(old?.map, t, entry.intensity, opts);
      if (ud.recolor === 'teal' && old?.map) o.material.map = __recolor(old.map);
    });
  });
  FX.lights = lights;
  g.userData.ready = true;
}
// the second car in another paint: its red turned to teal
function __recolor(map) {
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.filter = 'hue-rotate(168deg) saturate(.8)'; x.drawImage(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = map.flipY; t.colorSpace = THREE.SRGBColorSpace; t.channel = map.channel;
  return t;
}

// ---- the garden pinwheel by the road: four folded sails on a pin, spinning in the wind ----
// spin 0 → 1: one turn (what is shown: slowed down, for the eye). Its smear is the real thing's: TURNS a second over the
// camera's shutter time, which in A follows the aperture (1/4000 s at f/1.4 … 1/15 s at f/22) and in M stays 1/250 s.
const WHEEL = { x: 257, y: 74, z: 672, ground: .4, R: 31, turn: .42, tip: -.05, TURNS: 4 };
// one sail: the triangle between two half-diagonals of a paper square, the corner at one's end rolled over to the middle
function __sail(L, n) {
  const r = .12 * L, x0 = (L - Math.PI * r) / 2, pos = [], idx = [], id = (i, j) => i * (n + 1) - i * (i - 1) / 2 + j;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    const x = i / n * L, y = j / n * L;
    if (x < x0) pos.push(x, y, 0);
    else if (x < x0 + Math.PI * r) { const a = (x - x0) / r; pos.push(x0 + r * Math.sin(a), y, r * (1 - Math.cos(a))); }
    else pos.push(x0 - (x - x0 - Math.PI * r), y, 2 * r);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    idx.push(id(i, j), id(i + 1, j), id(i, j + 1));
    if (j < n - i - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, top: 2 * r };
}
function __pinwheel() {
  const all = named(new THREE.Group(), 'pinwheel'); all.position.set(WHEEL.x, 0, WHEEL.z);
  // (it is its own step's: in the car's views it would stand cut by the picture's edge)
  all.userData.within = 420;
  const toy = (col, rough, metal) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal ?? 0, envMapIntensity: .8 }); golden(e => { m.envMap = e; m.needsUpdate = true; }); return m; };
  const wood = toy('#E0B070', .55), brass = toy('#F5A524', .3);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, WHEEL.y + 2 - WHEEL.ground, 20), wood); stick.position.y = (WHEEL.y + 2 + WHEEL.ground) / 2 - 1; all.add(stick);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), wood); knob.position.y = WHEEL.y + 2.4; all.add(knob);
  const head = new THREE.Group(); head.position.y = WHEEL.y; head.rotation.set(WHEEL.tip, Math.PI + WHEEL.turn, 0, 'YXZ'); all.add(head);
  // the sails: glossy paper, two of each colour, light showing through them as it does through paper
  const paper = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .42, envMapIntensity: .8, side: THREE.DoubleSide });
  golden(e => { paper.envMap = e; paper.needsUpdate = true; });
  paper.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFront; attribute vec3 aBack; varying vec3 vFront; varying vec3 vBack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFront = aFront; vBack = aBack;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFront; varying vec3 vBack;').replace('#include <color_fragment>', 'diffuseColor.rgb = gl_FrontFacing ? vFront : vBack;')
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += .9 * getIBLIrradiance( geometryNormal ) + .75 * getIBLIrradiance( -geometryNormal );'));
  };
  paper.customProgramCacheKey = () => 'pinwheel-paper';
  const rotor = new THREE.Group(), { g: sail, top } = __sail(WHEEL.R, 26), col = h => new THREE.Color(h), n = sail.attributes.position.count;
  const CORAL = col('#E2432B'), CREAM = col('#F6E9CC'), AMBER = col('#F5A524'), TEAL = col('#1F8F87');
  for (let i = 0; i < 4; i++) {
    const s = sail.clone(), [f, b] = i % 2 ? [CREAM, TEAL] : [CORAL, AMBER], A = c => { const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([c.r, c.g, c.b], k * 3); return new THREE.BufferAttribute(a, 3); };
    s.setAttribute('aFront', A(f)); s.setAttribute('aBack', A(b));
    const m = new THREE.Mesh(s, paper); m.rotation.z = i * Math.PI / 2; rotor.add(m);
  }
  const shot = exposure(rotor, WHEEL.R * 1.16); shot.position.z = 3.2; head.add(shot);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 5, 16), brass); pin.rotation.x = Math.PI / 2; pin.position.z = 1.6; head.add(pin);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 18), brass); cap.scale.z = .62; cap.position.z = 3.2 + top + .8; head.add(cap);
  // what a tap on it meets (the sails are drawn as an exposure, not as meshes of the scene)
  const hit = new THREE.Mesh(new THREE.CircleGeometry(WHEEL.R, 40), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); hit.position.z = 3.2; head.add(hit);
  all.traverse(o => { o.userData.part = 'pinwheel'; });
  all.userData.shot = shot;
  return all;
}

function update(g, p, ch) {
  const w = g.userData.wheel?.userData.shot;
  if (!w) return;
  const s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), shutter = 1 / 250 * ((ch.mode ?? 0) > .5 ? 1 : Math.pow(2, s - 4));
  w.userData.angle = (ch.spin ?? 0) * Math.PI * 2;
  w.userData.sweep = WHEEL.TURNS * Math.PI * 2 * shutter;
}

function build() {
  const g = new THREE.Group();
  setSky(DIORAMA + 'sky.hdr');
  g.userData.anchors = {};
  // (out of the lens's own studio altogether: nothing of it shows there)
  const out = g.userData.out = new THREE.Group(); out.userData.outdoors = true; g.add(out);
  const holder = new THREE.Group(); holder.scale.setScalar(1000); out.add(holder);
  out.add(g.userData.wheel = __pinwheel());
  // low far hills over the foot of the mountains as the pinwheel's view sees them (they stand past the meadow's edge)
  // (lit from above by their slope, as the meadow's bake is)
  const hill = new THREE.MeshBasicMaterial({ vertexColors: true }), dome = new THREE.SphereGeometry(1, 64, 32), lo = new THREE.Color('#857650'), hi = new THREE.Color('#B7A67C'), c = new THREE.Color(), cols = [];
  for (let i = 0; i < dome.attributes.position.count; i++) { c.copy(lo).lerp(hi, Math.pow(Math.max(0, dome.attributes.position.getY(i)), 1.4)); cols.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  for (const [x, z, w, h] of [[540, 2400, 400, 150], [840, 2470, 380, 168], [280, 2420, 330, 128]]) { const m = new THREE.Mesh(dome, hill); m.scale.set(w, h, 110); m.position.set(x, 12, z); out.add(named(m, 'hills')); }
  Promise.all([fetch(DIORAMA + 'manifest.json').then(r => r.json()), __loadLayout(g), fetch(DIORAMA + 'height.bin').then(r => r.arrayBuffer())]).then(([manifest, layout, hb]) => {
    holder.add(MODELS.load(DIORAMA + manifest.glb, root => __dress(root, g, manifest, layout)));
    MODELS.texture(DIORAMA + manifest.lightmaps.ground.file).then(t => __grass(g, layout, new Int16Array(hb), __pixels(t), manifest.lightmaps.ground.intensity));
  }, e => console.warn('The diorama did not load:', e));
  return g;
}
