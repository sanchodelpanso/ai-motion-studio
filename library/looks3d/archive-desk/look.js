/* RECIPE — Archive Desk (3D)
   An old wooden desk at night under one warm lamp (The Blind Photographer of Berlin, 2026-11-14; the Blender test
   blender/shots/berlin-desk and the creator's references: a top-down desk of browser windows printed as cards, kraft
   tags, old prints, paper clips and tape). Real surfaces, not drawn ones: the desk is a scanned CC0 wood (Poly Haven
   wood_table), every sheet of paper carries a scanned paper relief (ambientCG Paper006), card is scanned cardboard
   (ambientCG Cardboard004); what is printed on them is drawn on canvas (browser pages, labels, captions, handwriting).
   Light: the room is black. The desk lamp (a board type, so it can click on) makes one warm pool with soft edges that
   falls off into darkness; a faint warm bounce keeps the desk's far edges just readable. Dust turns in the beam.
   Units: 1 unit = 1 mm; y is up, the desk top is y = 0 and things lie on it. Seen from above, a little tilted, as a
   person leaning over the desk sees it (orbit pitch 55–80, lens 26–40).
   Colour: the paper's creams and the wood's browns. Red pencil (P.red) marks what the story strikes out or rings;
   amber (P.amber) is light through film. Nothing glows that is not lit.
   Helpers: mat, paperMat (a scanned paper surface in a colour), cardMat, sheet (a sheet lying on the desk with a
   canvas print on top, a little curl, real thickness), sheetRedraw, rbox, at, named, ease, eio, fadeTo, texFile
   (a scan from scenes/textures/archive-desk, loaded once), photoImage (one of the board's pictures as an image for a
   canvas, once loaded), FONTS (typewriter, hand, ui, serif).
   Three.js add-ons come as ADD: RoundedBoxGeometry, EffectComposer, RenderPass, GTAOPass, OutputPass. */
const P = {
  black: '#000000', wood: '#8a6446', paper: '#efe6d2', paperWhite: '#f6f1e6', paperOld: '#e2d3b4', kraft: '#b48f63', kraftDeep: '#8e6a42',
  card: '#cdb994', ink: '#26221e', inkSoft: '#5d554b', inkFaint: '#9a8f80', blueInk: '#1f2f6b', red: '#b3342b', amber: '#e9a24a',
  filmBase: '#4a2c14', filmEdge: '#2a170a', tape: '#efe3c4', steel: '#a9adb1', ui: '#f4f4f2', uiLine: '#d6d6d2', link: '#1f5fbf',
};
// TUNE: exposure; bounce (the faint warm light the black room gives back, so the desk's far edges just read); woodTile
// (mm across one tile of the desk scan); paperRelief (how strongly the paper scan's fibres catch the lamp); ao, aoRadius.
const TUNE = { exposure: .82, bounce: .015, bounceColor: '#ffcf9a', woodTile: 1100, woodTint: '#b39478', woodRelief: .22, paperRelief: .4, ao: .9, aoRadius: 6 };

const FONTS = {
  typewriter: '"American Typewriter", "Courier New", Courier, monospace',
  hand: '"Bradley Hand", "Segoe Script", "Snell Roundhand", cursive',
  ui: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
};
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function at(o, x, y, z, ry) { o.position.set(x || 0, y ?? o.position.y, z || 0); if (ry !== undefined) o.rotation.y = ry; return o; }
function named(o, name) { o.name = name; return o; }
function fadeTo(o, a) { o.traverse(m => { if (!m.isMesh && !m.isPoints) return; for (const mm of Array.isArray(m.material) ? m.material : [m.material]) { if (mm.userData.base === undefined) { mm.userData.base = mm.opacity; mm.userData.clear = mm.transparent; } mm.transparent = a < 1 || mm.userData.clear; mm.opacity = mm.userData.base * a; } }); o.visible = a > .001; }

// ---- scans, loaded once: a frame drawn for a picture waits for them ----
const TEX = '/scenes/textures/archive-desk/';
const __files = new Map();
/** A scan as a texture, repeating rx × ry times across its surface (each repeat its own clone, sharing the image). */
function texFile(name, colour, rx, ry, rot) {
  const key = `${name}|${rx}|${ry}|${rot || 0}`;
  if (__files.has(key)) return __files.get(key);
  const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || rx || 1); t.anisotropy = 16;
  if (rot) { t.center.set(.5, .5); t.rotation = rot; }
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.userData.shared = true;
  MODELS.texture(TEX + name).then(src => { t.image = src.image; t.needsUpdate = true; });
  __files.set(key, t);
  return t;
}
const __imgs = new Map();
/** One of the board's pictures (a /scenes/assets/... url) as an image a canvas can draw, null until it has loaded. */
function photoImage(url, then) {
  let e = __imgs.get(url);
  if (!e) { e = { img: null, waiting: [] }; __imgs.set(url, e); MODELS.texture(url).then(t => { e.img = t.image; e.waiting.splice(0).forEach(f => f(e.img)); }); }
  if (e.img) { then?.(e.img); return e.img; }
  if (then) e.waiting.push(then);
  return null;
}

// ---- materials ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .7, metalness: o.metal ?? 0, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }) }));
  return __mats.get(key);
}
/** Paper in a colour with the scanned paper's fibres in its surface, one scan tile every `tile` mm on a w × d sheet. */
function paperMat(col, w, d, o) {
  o = o || {};
  const tile = o.tile ?? 160, rx = Math.max(.2, (w || tile) / tile), ry = Math.max(.2, (d || tile) / tile);
  return new THREE.MeshStandardMaterial({
    // the scan's fibres in the relief only: its roughness map caught the lamp as glossy blotches across a page
    color: col, map: o.map ?? null, roughness: o.rough ?? 1,
    normalMap: texFile('paper-normal.jpg', false, rx, ry), normalScale: new THREE.Vector2(TUNE.paperRelief, TUNE.paperRelief), metalness: 0,
    ...(o.transparent && { transparent: true }),
  });
}
/** Scanned cardboard: kraft, its colour from the scan, tinted. */
function cardMat(w, d, tint) {
  const rx = Math.max(.2, w / 400), ry = Math.max(.2, d / 400);
  return new THREE.MeshStandardMaterial({ color: tint || '#ffffff', map: texFile('card-color.jpg', true, rx, ry), roughnessMap: texFile('card-roughness.jpg', false, rx, ry), normalMap: texFile('card-normal.jpg', false, rx, ry), roughness: 1, metalness: 0 });
}

// ---- shapes ----
function rbox(w, h, d, col, o) {
  o = o || {};
  const r = Math.min(o.r ?? Math.min(w, h, d) * .12, w / 2 - .01, h / 2 - .01, d / 2 - .01);
  const g = new ADD.RoundedBoxGeometry(w, h, d, o.seg ?? 3, Math.max(.01, r)); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, o.material ?? (typeof col === 'string' ? mat(col, o) : col));
}
/**
 * A sheet lying on the desk, w across (x) and d deep (z), t thick, its top printed by draw(c, w, d) on a canvas in mm
 * (ppm pixels a millimetre), its corners curling up by `curl` mm. The paper under the print keeps the scanned fibres.
 * Its print can be drawn again: sheetRedraw(mesh, draw).
 */
function sheet(w, d, draw, o) {
  o = o || {};
  const t = o.t ?? .25, ppm = o.ppm ?? 5, curl = o.curl ?? 0;
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(w * ppm)); cv.height = Math.max(2, Math.round(d * ppm));
  const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const paint = fn => { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.scale(cv.width / w, cv.height / d); fn(cx, w, d); tex.needsUpdate = true; };
  paint(draw);
  const seg = curl ? 24 : 1, geo = new THREE.PlaneGeometry(w, d, seg, seg);
  geo.rotateX(-Math.PI / 2);
  if (curl) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2), v = p.getZ(i) / (d / 2); p.setY(i, curl * (Math.pow(Math.abs(u), 3) * .6 + Math.pow(Math.abs(v), 3) * .4) * (o.curlSide === 'corner' ? Math.max(0, u * v) * 2 : 1)); }
    geo.computeVertexNormals();
  }
  const pm = paperMat(o.paper ?? '#ffffff', w, d, { map: tex, rough: o.rough });
  // cut: the print's own transparency is the sheet's outline (a tag's clipped corners, a film's sprocket holes)
  if (o.cut) { pm.alphaTest = .5; pm.side = THREE.DoubleSide; }
  if (o.emissive) { pm.emissive = new THREE.Color('#ffffff'); pm.emissiveMap = tex; pm.emissiveIntensity = 0; }
  if (o.rough !== undefined) pm.roughness = o.rough;
  const top = new THREE.Mesh(geo, pm);
  top.position.y = t; top.receiveShadow = true; top.castShadow = true;
  g.add(named(top, 'print'));
  // the sheet's edge, so it has thickness against the desk (a cut sheet is its print alone, its shadow from it)
  if (!o.cut) {
    // its top a little under the print's, so the two never meet in the lamp's shadow map (they did: the page lay in
    // its own shadow but for a ragged patch)
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w - .2, t * .7, d - .2), mat(o.edge ?? P.paperOld, { rough: .95 }));
    edge.position.y = t * .35; edge.castShadow = false; edge.receiveShadow = true; g.add(edge);
  }
  g.userData.top = top;
  g.userData.paint = paint; g.userData.w = w; g.userData.d = d;
  return g;
}
function sheetRedraw(sh, draw) { sh.userData.paint(draw); }

// ---- the room: black, the desk under it, a faint warm bounce ----
const __S = { comp: null, size: [0, 0], bounce: null };
function setup(scene, renderer) {
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color(P.black);
  scene.add(__S.bounce = new THREE.HemisphereLight(TUNE.bounceColor, '#000000', TUNE.bounce));
  const W = 6000, tiles = W / TUNE.woodTile;
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({
    color: TUNE.woodTint, map: texFile('wood-color.jpg', true, tiles, tiles, Math.PI / 2), roughnessMap: texFile('wood-roughness.jpg', false, tiles, tiles, Math.PI / 2),
    normalMap: texFile('wood-normal.jpg', false, tiles, tiles, Math.PI / 2), normalScale: new THREE.Vector2(TUNE.woodRelief, TUNE.woodRelief), roughness: 1, metalness: 0,
  }));
  desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; desk.userData.flat = true; desk.name = 'desk';
  scene.add(desk);
}
function render(renderer, scene, camera) {
  renderer.toneMappingExposure = TUNE.exposure; __S.bounce.intensity = TUNE.bounce;
  const size = renderer.getSize(new THREE.Vector2());
  if (!(TUNE.ao > 0)) { renderer.render(scene, camera); return; }
  if (!__S.comp || __S.size[0] !== size.x || __S.size[1] !== size.y) {
    __S.comp?.dispose?.();
    const c = __S.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__S.ao = new ADD.GTAOPass(scene, camera, size.x, size.y));
    c.addPass(new ADD.OutputPass());
    __S.size = [size.x, size.y];
  }
  __S.rp.camera = camera; __S.ao.camera = camera;
  __S.ao.updateGtaoMaterial({ radius: TUNE.aoRadius, distanceExponent: 1.4, thickness: TUNE.aoRadius * 1.5, scale: 1.1, samples: 16 });
  __S.ao.blendIntensity = TUNE.ao;
  __S.comp.render();
}
