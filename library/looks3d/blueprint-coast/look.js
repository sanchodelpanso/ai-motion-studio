/* RECIPE — Blueprint Coast (3D): the logistics showcase's look (showcases/logistics/PLAN.md), after the creator's
   reference picture (showcases/logistics/reference-style.png): an isometric cobalt line drawing on white and lavender.
   - Tones: every surface is one of three flat tones by how it faces the light, which comes from the picture's upper
     right, from behind (TUNE.light): tops lightest, faces to the lower right in between, faces to the lower left
     darkest. A ball gets a crisp light crescent on its upper right; shadows fall to the lower left, in front of things. fill(top, side, dark) makes such a material;
     F names the kit's (F.white(), F.blue(), …), their colours P.<name>Top / Side / Dark; {lit} gives a material its own
     threshold (a tree's crescent lights a third of its ball, as the picture's do).
   - Ink: the look inks every solid in cobalt (P.ink), its silhouette and its creases, TUNE.ink px wide in a picture 960
     px wide, whatever the zoom: it draws each solid's id and facing apart and inks where they change. A flat piece of
     ground (userData.flat: a lot, a road's dash) takes no ink unless it says userData.ink.
   - Shadows: flat periwinkle shapes on the ground only (a ground fill with {shadow}), never on solids.
   - Detail: thin lines (lines(): corrugation, ribs, lot markings), TUNE.thin px wide. Anything with userData.lod (its
     size in m, set by lod()) leaves the picture while that size is under TUNE.lodPx px, so a far view is not a smudge
     (px in a picture 960 px wide, as every width here is, so a screen's density changes nothing).
   - Units: 1 unit = 1 m for vehicles and people; buildings are toy-sized beside them, as in the picture. y up, the
     ground at y 0. The camera: orthographic, orbit [tx, ty, tz, 45, 30, dist, 30, ortho], ortho the metres it shows
     from top to bottom (about 70 for one hub).
   - Colour: white, lavender and cobalt; the carrier's blue on containers and trailers. Amber (F.amber) means one thing,
     the followed shipment, and appears nowhere else but a forklift's beacon.
   - Map: far(o, size) leaves the picture as the camera comes down (roads, hub markers), screen(o, px, unit) keeps a
     marker the same size at any zoom; a part hides a thing for good with userData.hide (the look owns .visible).
   - Kit (one way to draw each thing, so every place draws it alike): tractor, trailer, chassis, container, rig, van,
     car, forklift, pallet, tree, conifer, lamp, bollard, person, block, shed, barrel, panes, crane, ship, words; noCast(o) for
     poles, whose shadows would be hairlines. Vehicles point their nose
     to +x, centred on z 0; place them with at(o, x, y, z, turn). */
const P = {
  // the ground: lavender land and roads, white lots, flat periwinkle shadows on each
  // (2026-11-26, the creator's concept sheets: the map's land white, the close-ups' ground lavender with lots barely
  // lighter, the sea a deep cobalt)
  ground: '#CCCCE4', groundShadow: '#B3B9DC', lot: '#D4D5EB', lotShadow: '#BBC0E0', dash: '#F3F4FB', land: '#FFFFFF', landShadow: '#DCE0F2',
  // the ink: cobalt lines; the pale ones for detail; the darker blue ribs on blue
  ink: '#1040C0', inkSoft: '#97A5DB', inkRib: '#2B56BD', inkLot: '#7D90D4',
  // solids, by tone: top, the face to the lower right, the face to the lower left
  whiteTop: '#FFFFFF', whiteSide: '#EFF1F8', whiteDark: '#E2E5F2',
  shadeTop: '#DDE0F1', shadeSide: '#D0D4EB', shadeDark: '#C4C9E5',
  treeTop: '#FFFFFF', treeSide: '#E6E8F5', treeDark: '#DADDF0',
  blueTop: '#C8D3F1', blueSide: '#6A8EDC', blueDark: '#3466C9',
  paleTop: '#F3F6FD', paleSide: '#DCE4F6', paleDark: '#C3D0EF',
  cobalt: '#1446C8',
  navyTop: '#2C3F8C', navySide: '#24357E', navyDark: '#1D2C70',
  steelTop: '#C6CEE8', steelSide: '#AAB5DF', steelDark: '#8E9ED4',
  amberTop: '#F6C766', amberSide: '#E8A840', amberDark: '#CB8D2F',
  // the map: the sea, a road's white over its cobalt casing, a route of the carrier's lit or waiting
  sea: '#1446C8', road: '#FFFFFF', routeDim: '#B7C1E6', roadEdge: '#9FAEE3', lane2: '#C6CEEE',
};
// TUNE: ink (px at 960 wide), thin (detail lines' px), lodPx (detail leaves under this many px), lit / mid (where the
// tones change, as the face's cosine to the light), crease (degrees: a fold sharper than this is inked), light.
// farPx: what is marked userData.far (a map's roads and markers) leaves as that many metres grow past this many px
const TUNE = { ink: 1.4, thin: .8, lodPx: 4, farPx: 40, lit: .62, mid: .04, crease: 32, light: [.209, .858, -.471], shadowRes: 4096 };

// ---- materials: three flat tones by the face's angle to the light; the ground's take the shadow ----
const __VS = `
#include <common>
#include <batching_pars_vertex>
#include <shadowmap_pars_vertex>
varying vec3 vN;
void main() {
  #include <batching_vertex>
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vN = transformNormalByInverseViewMatrix(transformedNormal, viewMatrix);
}`;
const __FS = `
uniform vec3 cTop; uniform vec3 cSide; uniform vec3 cDark; uniform vec3 cShadow;
uniform vec3 uLight; uniform vec2 uCut; uniform float uTake; uniform float opacity;
varying vec3 vN;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float d = dot(n, uLight), w = max(fwidth(d) * .7, 1e-4);
  vec3 c = mix(cDark, cSide, smoothstep(uCut.y - w, uCut.y + w, d));
  c = mix(c, cTop, smoothstep(uCut.x - w, uCut.x + w, d));
  if (uTake > .5) c = mix(cShadow, c, smoothstep(.3, .7, getShadowMask()));
  gl_FragColor = vec4(c, opacity);
  #include <colorspace_fragment>
}`;
const __fills = new Map();
function fill(top, side, dark, o) {
  o = o || {};
  const key = [top, side, dark, o.shadow || '', o.side || 0, o.lit || ''].join('|');
  let m = __fills.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { cTop: { value: null }, cSide: { value: null }, cDark: { value: null }, cShadow: { value: null }, uLight: { value: new THREE.Vector3() }, uCut: { value: new THREE.Vector2() }, uTake: { value: 0 }, opacity: { value: 1 } }]),
    vertexShader: __VS, fragmentShader: __FS, lights: true, side: o.side ?? THREE.FrontSide,
  });
  const u = m.uniforms;
  u.cTop.value = new THREE.Color(top); u.cSide.value = new THREE.Color(side); u.cDark.value = new THREE.Color(dark);
  u.cShadow.value = new THREE.Color(o.shadow || dark); u.uTake.value = o.shadow ? 1 : 0;
  u.uLight.value.fromArray(TUNE.light).normalize(); u.uCut.value.set(o.lit ?? TUNE.lit, TUNE.mid);
  m.userData.fill = true; if (o.lit) m.userData.lit = o.lit;
  __fills.set(key, m);
  return m;
}
const __tone = (name, o) => fill(P[name + 'Top'], P[name + 'Side'], P[name + 'Dark'], o);
const F = {
  white: () => __tone('white'), shade: () => __tone('shade'), tree: () => __tone('tree', { lit: .3 }), blue: () => __tone('blue'),
  pale: () => __tone('pale'), navy: () => __tone('navy'), steel: () => __tone('steel'), amber: () => __tone('amber'),
  cobalt: () => fill(P.cobalt, P.cobalt, P.cobalt),
  ground: () => fill(P.ground, P.ground, P.ground, { shadow: P.groundShadow }),
  lot: () => fill(P.lot, P.lot, P.lot, { shadow: P.lotShadow }),
  dash: () => fill(P.dash, P.dash, P.dash, { shadow: P.lotShadow }),
  water: () => fill(P.cobalt, P.cobalt, P.cobalt),
  sea: () => fill(P.sea, P.sea, P.sea),
  land: () => fill(P.land, P.land, P.land, { shadow: P.landShadow }),
};

// ---- shapes: geometry made once per size, never disposed with a part ----
const __G = new Map();
function __shared(key, make) { let g = __G.get(key); if (!g) { g = make(); g.userData.shared = true; __G.set(key, g); } return g; }
const __r = (v) => Math.round(v * 1000) / 1000;
// a box standing on y 0, its base's middle at the origin
function box(w, h, d, m) { return new THREE.Mesh(__shared(`box ${__r(w)} ${__r(h)} ${__r(d)}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)), m); }
// a box hung from its top's middle (an arm from the shoulder)
function hung(w, h, d, m) { return new THREE.Mesh(__shared(`hung ${__r(w)} ${__r(h)} ${__r(d)}`, () => new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0)), m); }
function cyl(r, h, m, seg) { seg = seg ?? 24; return new THREE.Mesh(__shared(`cyl ${__r(r)} ${__r(h)} ${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg).translate(0, h / 2, 0)), m); }
// a cylinder lying along x, centred (a fuel tank)
function cylX(r, len, m) { return new THREE.Mesh(__shared(`cylx ${__r(r)} ${__r(len)}`, () => new THREE.CylinderGeometry(r, r, len, 20).rotateZ(Math.PI / 2)), m); }
function cone(r, h, m) { return new THREE.Mesh(__shared(`cone ${__r(r)} ${__r(h)}`, () => new THREE.ConeGeometry(r, h, 28).translate(0, h / 2, 0)), m); }
function ball(r, m) { return new THREE.Mesh(__shared(`ball ${__r(r)}`, () => new THREE.SphereGeometry(r, 40, 26)), m); }
// a flat piece of ground w (x) by d (z) at height y; ink: outlined like a solid
function slab(w, d, m, y, ink) {
  const s = new THREE.Mesh(__shared(`slab ${__r(w)} ${__r(d)}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), m);
  s.position.y = y ?? .02; s.userData.flat = true; if (ink) s.userData.ink = true;
  return s;
}
function disc(r, m, y, ink) {
  const s = new THREE.Mesh(__shared(`disc ${__r(r)}`, () => new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2)), m);
  s.position.y = y ?? .02; s.userData.flat = true; if (ink) s.userData.ink = true;
  return s;
}
// a flat piece of ground of any outline: points [x, z] in order
function patch(pts, m, y, ink) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const s = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24).rotateX(-Math.PI / 2), m);
  s.position.y = y ?? .02; s.userData.flat = true; if (ink) s.userData.ink = true;
  return s;
}
// a rounded rectangle's outline as points [x, z], w by d, corners r
function roundRect(w, d, r, seg) {
  seg = seg ?? 8; const out = [], cs = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, .5], [-w / 2 + r, -d / 2 + r, 1], [w / 2 - r, -d / 2 + r, 1.5]];
  for (const [cx, cz, a0] of cs) for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg * .5) * Math.PI; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return out;
}
function at(o, x, y, z, turn) { o.position.set(x ?? 0, y ?? 0, z ?? 0); if (turn) o.rotation.y = turn; return o; }
function named(o, name) { o.name = name; o.userData.part = name; return o; }
function lod(o, size) { o.userData.lod = size; return o; }
// leaves the picture as the camera comes down: kept while `size` m is under TUNE.farPx px (a map's markers and roads)
function far(o, size) { o.userData.far = size; return o; }
// drawn the same size in the picture at any zoom: `px` px for each `unit` m of it (a truck's marker on a map)
function screen(o, px, unit) { o.userData.px = [px, unit ?? 1]; return o; }
function group(...kids) { const g = new THREE.Group(); for (const k of kids) if (k) g.add(k); return g; }

// thin lines: pairs of points [x1, y1, z1, x2, y2, z2, …], px wide in a 960 px picture; size: they fade out of the
// picture as that many metres (their spacing) gets under TUNE.lodPx px (lines of one size share a material and fade as one)
const __lineMats = new Map();
// o.far: they leave as the camera comes down (a map's roads); o.own: a material of their own, to recolour (a route)
let __own = 0;
function lines(pts, col, px, size, o) {
  col = col ?? P.inkSoft; px = px ?? TUNE.thin; o = o || {};
  const key = o.own ? `own ${++__own}` : `${col}|${px}|${size ?? ''}|${o.far ?? ''}`;
  let m = __lineMats.get(key);
  if (!m) { m = new LINES.LineMaterial({ linewidth: px, worldUnits: false }); m.color = new THREE.Color(col); m.userData.px = px; m.userData.lod = size; m.userData.far = o.far; __lineMats.set(key, m); }
  const l = new LINES.LineSegments2(new LINES.LineSegmentsGeometry().setPositions(pts), m);
  Object.assign(l.userData, { line: true, flat: true, noPick: true });
  if (size) l.userData.lod = size;
  return l;
}

// words painted on a surface (a door's number, a sign, a van's side): a flat plane w by h m facing +z, the text in
// o.col (cobalt) on o.bg (none: see-through), o.weight; no ink of its own (a painted mark is not a solid)
const __words = new Map();
function words(text, w, h, o) {
  o = o || {};
  const key = [text, w, h, o.col ?? P.ink, o.bg ?? '', o.weight ?? 700].join('|');
  let m = __words.get(key);
  if (!m) {
    const H = 96, W = Math.max(32, Math.round(H * w / h)), c = new OffscreenCanvas(W, H), x = c.getContext('2d');
    if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
    x.fillStyle = o.col ?? P.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = H * .72; x.font = `${o.weight ?? 700} ${size}px "Lesson Jakarta", Inter, system-ui, sans-serif`;
    while (x.measureText(text).width > W * .92 && size > 8) { size -= 2; x.font = `${o.weight ?? 700} ${size}px "Lesson Jakarta", Inter, system-ui, sans-serif`; }
    x.fillText(text, W / 2, H / 2 + size * .04);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true;
    m = new THREE.MeshBasicMaterial({ map: t, transparent: !o.bg, depthWrite: !!o.bg, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    __words.set(key, m);
  }
  const p = new THREE.Mesh(__shared(`wordplane ${__r(w)} ${__r(h)}`, () => new THREE.PlaneGeometry(w, h)), m);
  p.userData.flat = true; p.userData.noPick = true; p.userData.noId = true;
  return p;
}

// ---- the kit ----
// a wheel: its axle along z, centred
function wheel(r, w) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(__shared(`tyre ${__r(r)} ${__r(w)}`, () => new THREE.CylinderGeometry(r, r, w, 22).rotateX(Math.PI / 2)), F.navy()));
  const hub = new THREE.Mesh(__shared(`hub ${__r(r)} ${__r(w)}`, () => new THREE.CylinderGeometry(r * .45, r * .45, w + .04, 16).rotateX(Math.PI / 2)), F.steel());
  g.add(lod(hub, r));
  return g;
}
function __wheels(g, xs, r, track, w) { for (const x of xs) for (const s of [-1, 1]) g.add(at(wheel(r, w), x, r, s * track)); }

// a conventional US tractor (long nose), 7 m: its hitch (the fifth wheel) at x -2.3
function tractor(o) {
  o = o || {};
  const g = new THREE.Group(), paint = o.paint ?? F.white(), glass = F.cobalt(), navy = F.navy(), steel = F.steel();
  g.add(at(box(7.0, .32, 1.0, navy), .1, .74, 0));
  g.add(at(box(1.85, 1.42, 2.3, paint), 2.62, 1.06, 0));
  g.add(lod(at(box(.06, .95, 1.25, glass), 3.56, 1.16, 0), .8));
  g.add(at(box(.34, .34, 2.46, steel), 3.6, .66, 0));
  g.add(at(box(2.7, 2.56, 2.56, paint), .35, 1.06, 0));
  g.add(at(box(1.0, .46, 2.4, paint), -.4, 3.62, 0));
  g.add(at(box(.06, .76, 2.2, glass), 1.71, 2.66, 0));
  for (const s of [-1, 1]) {
    g.add(lod(at(box(.86, .64, .06, glass), 1.15, 2.72, s * 1.29), .6));
    g.add(at(cylX(.3, 1.2, steel), .3, .76, s * 1.1));
    g.add(lod(at(cyl(.07, 1.7, steel), -.98, 2.4, s * 1.0), .4));
  }
  g.add(at(box(1.3, .12, 1.7, navy), -2.3, 1.0, 0));
  __wheels(g, [2.75, -1.75, -3.0], .52, 1.0, .46);
  return g;
}
// a 53 ft dry van trailer, 15.9 m, centred: kingpin at x +6.95; dropped: standing on its legs, no tractor
function trailer(o) {
  o = o || {};
  const g = new THREE.Group(), L = 15.9, W = 2.56, H = 2.85, y0 = 1.22, body = o.paint ?? F.white(), navy = F.navy(), steel = F.steel();
  g.add(at(box(L, H, W, body), 0, y0, 0));
  g.add(at(box(L - .8, .26, 1.3, navy), -.2, y0 - .26, 0));
  __wheels(g, [-5.35, -6.6], .52, 1.0, .5);
  for (const s of [-1, 1]) g.add(at(box(.14, y0 - .26 - (o.dropped ? 0 : .35), .14, steel), 5.3, o.dropped ? 0 : .35, s * .86));
  g.add(at(box(.16, .16, 2.3, steel), -L / 2 + .12, .5, 0));
  const pts = [], rib = o.rib ?? P.inkSoft;
  for (let x = -L / 2 + .55; x < L / 2 - .3; x += 1.06) for (const s of [-1, 1]) pts.push(x, y0 + .14, s * (W / 2 + .02), x, y0 + H - .14, s * (W / 2 + .02));
  g.add(lines(pts, rib, TUNE.thin, 1.06));
  // the rear doors: two leaves, their bars
  const bx = -L / 2 - .02, dp = [bx, y0 + .1, 0, bx, y0 + H - .1, 0];
  for (const z of [-.9, -.5, .5, .9]) dp.push(bx, y0 + .2, z, bx, y0 + H - .2, z);
  g.add(lines(dp, o.paint ? rib : P.inkSoft, TUNE.thin, .4));
  g.userData.kingpin = 6.95;
  return g;
}
// a 40 ft container, 12.2 m, standing on y 0, centred; its doors at -x
function container(o) {
  o = o || {};
  const g = new THREE.Group(), L = 12.19, W = 2.44, H = 2.59, paint = o.paint ?? F.blue(), rib = o.rib ?? (o.paint ? P.inkSoft : P.inkRib);
  g.add(box(L, H, W, paint));
  const pts = [];
  for (let x = -L / 2 + .45; x < L / 2 - .3; x += .62) for (const s of [-1, 1]) pts.push(x, .1, s * (W / 2 + .02), x, H - .1, s * (W / 2 + .02));
  const ex = -L / 2 - .02;
  pts.push(ex, .08, 0, ex, H - .08, 0);
  for (const z of [-.85, -.45, .45, .85]) pts.push(ex, .15, z, ex, H - .15, z);
  for (const x of [L / 2 + .02]) for (const z of [-.6, 0, .6]) pts.push(x, .15, z, x, H - .15, z);
  g.add(lines(pts, rib, TUNE.thin, .62));
  return g;
}
// a container chassis carrying a container (o.container: its paint), 12.5 m, centred: kingpin at +5.6
function chassis(o) {
  o = o || {};
  const g = new THREE.Group(), navy = F.navy();
  g.add(at(box(12.4, .3, 1.1, navy), 0, .98, 0));
  for (const x of [-5.9, 5.9]) g.add(at(box(.3, .2, 2.4, navy), x, 1.08, 0));
  __wheels(g, [-4.3, -5.5], .52, 1.0, .5);
  for (const s of [-1, 1]) g.add(at(box(.14, .63, .14, F.steel()), 3.8, .35, s * .8));
  if (o.container !== false) g.add(at(container({ paint: o.container, rib: o.rib }), 0, 1.28, 0));
  g.userData.kingpin = 5.6;
  return g;
}
// a tractor with its load, the load's rear at the origin, the nose toward +x: load 'trailer' (default), 'container'
// (a chassis with o.container's paint), or tractor false (a trailer dropped at a door)
function rig(o) {
  o = o || {};
  const g = new THREE.Group(), boxed = o.load === 'container';
  const load = boxed ? chassis(o) : trailer({ ...o, dropped: o.tractor === false }), half = boxed ? 6.2 : 7.95;
  g.add(at(load, half, 0, 0));
  if (o.tractor !== false) g.add(at(tractor({ paint: o.cab }), half + load.userData.kingpin + 2.3, 0, 0));
  return g;
}
// a delivery van, 6 m
function van(o) {
  o = o || {};
  const g = new THREE.Group(), paint = o.paint ?? F.white(), glass = F.cobalt();
  g.add(at(box(4.4, 2.15, 2.0, paint), -.75, .42, 0));
  g.add(at(box(1.5, 1.1, 1.96, paint), 2.2, .42, 0));
  g.add(at(box(.06, .8, 1.7, glass), 1.47, 1.62, 0));
  for (const s of [-1, 1]) { g.add(lod(at(box(.8, .66, .06, glass), 1.0, 1.62, s * 1.01), .5)); g.add(lod(at(box(1.5, .55, .06, glass), -1.3, 1.72, s * 1.01), .5)); }
  __wheels(g, [2.1, -1.9], .38, .82, .3);
  return g;
}
// a car, 4.6 m
function car(o) {
  o = o || {};
  const g = new THREE.Group(), paint = o.paint ?? F.white(), glass = F.cobalt();
  g.add(at(box(4.6, .72, 1.82, paint), 0, .3, 0));
  g.add(at(box(2.5, .64, 1.62, paint), -.25, 1.02, 0));
  g.add(at(box(.06, .5, 1.44, glass), 1.01, 1.08, 0));
  g.add(at(box(.06, .5, 1.44, glass), -1.51, 1.08, 0));
  for (const s of [-1, 1]) g.add(lod(at(box(2.1, .46, .06, glass), -.25, 1.1, s * .82), .4));
  __wheels(g, [1.45, -1.45], .33, .78, .24);
  return g;
}
// a pallet with its cartons (paint: F.amber() only for the followed shipment), 1.2 m
function pallet(o) {
  o = o || {};
  const g = new THREE.Group(), h = o.h ?? .95;
  g.add(box(1.2, .14, 1.0, F.steel()));
  g.add(at(box(1.1, h, .94, o.paint ?? F.pale()), 0, .14, 0));
  g.add(lines([-.56, .14 + h * .5, .48, .56, .14 + h * .5, .48, .56, .14 + h * .5, -.48, .56, .14 + h * .5, .48], o.paint ? P.amberDark : P.inkSoft, TUNE.thin, .5));
  return g;
}
// a forklift, its forks toward +x; load: a pallet's options, carried on the forks
function forklift(o) {
  o = o || {};
  const g = new THREE.Group(), paint = o.paint ?? F.white(), navy = F.navy(), steel = F.steel();
  g.add(at(box(1.9, .95, 1.12, paint), -.25, .3, 0));
  g.add(at(box(.55, 1.05, 1.12, navy), -1.42, .3, 0));
  for (const x of [-.95, .55]) for (const s of [-1, 1]) g.add(at(box(.07, .95, .07, steel), x, 1.25, s * .5));
  g.add(at(box(1.62, .07, 1.12, navy), -.2, 2.2, 0));
  g.add(at(cyl(.08, .14, F.amber()), -.8, 2.27, 0));
  for (const s of [-1, 1]) g.add(at(box(.1, 2.6, .1, navy), .86, .1, s * .36));
  g.add(at(box(.1, .1, .82, navy), .86, 2.6, 0));
  const lift = o.lift ?? .15;
  for (const s of [-1, 1]) g.add(at(box(1.15, .06, .12, steel), 1.5, lift, s * .3));
  g.add(at(box(.08, .7, .82, navy), .96, lift, 0));
  __wheels(g, [.45, -1.05], .3, .5, .24);
  if (o.load) g.add(at(pallet(o.load), 1.55, lift + .06, 0));
  return g;
}
// a street tree: a white cloud of three balls on a trunk, its pit a ring on the ground (o.r: the main ball's radius)
function tree(o) {
  o = o || {};
  const r = o.r ?? 2.3, g = new THREE.Group(), m = F.tree(), top = 2.4 + r * .8;
  g.add(lod(disc(1.15, F.lot(), .03, true), 1.4));
  g.add(cyl(.2, 2.6, F.cobalt(), 12));
  g.add(at(ball(r, m), 0, top, 0));
  if (o.cloud !== false) { g.add(at(ball(r * .72, m), r * .55, top - r * .25, r * .35)); g.add(at(ball(r * .66, m), -r * .45, top - r * .3, -r * .3)); }
  return g;
}
// a conifer: two white cones on a stub
function conifer(o) {
  o = o || {};
  const h = o.h ?? 4.2, g = new THREE.Group();
  g.add(cyl(.12, .6, F.cobalt(), 10));
  g.add(at(cone(h * .3, h * .62, F.tree()), 0, .5, 0));
  g.add(at(cone(h * .22, h * .48, F.tree()), 0, .5 + h * .42, 0));
  return g;
}
// marks a thing's solids as casting no shadow (a pole's would be a hairline across the ground)
function noCast(o) { o.traverse(m => { if (m.isMesh) m.userData.noCast = true; }); return o; }
// a street lamp, its arm toward +x; kind 'globe': a ball on top instead
function lamp(o) {
  o = o || {};
  const h = o.h ?? 6, g = new THREE.Group();
  g.add(cyl(.1, h, F.white(), 10));
  if (o.kind === 'globe') g.add(at(ball(.3, F.white()), 0, h + .2, 0));
  else { g.add(at(box(1.5, .1, .1, F.white()), .7, h - .12, 0)); g.add(at(box(.9, .22, .42, F.white()), 1.45, h - .32, 0)); }
  return noCast(g);
}
function bollard() { return group(cyl(.12, .9, F.white(), 12), at(cyl(.13, .14, F.cobalt(), 12), 0, .62, 0)); }
// a person facing +x, toy-sized as the picture draws them (2.7 m, chunky, so they read beside a truck): pose 'stand',
// 'wave' (right arm up), 'cheer' (both), 'walk', 'point'; shirt: a fill (white); hat: a hard hat (cobalt), false: none
function person(o) {
  o = o || {};
  const g = new THREE.Group(), cloth = o.shirt ?? F.white(), legs = F.blue(), pose = o.pose ?? 'stand', step = pose === 'walk' ? .3 : 0;
  for (const s of [-1, 1]) { const leg = at(hung(.3, 1.08, .28, legs), 0, 1.08, s * .17); leg.rotation.z = s * step; g.add(leg); }
  g.add(at(box(.46, .82, .7, cloth), 0, 1.02, 0));
  const arm = (s, up, fwd) => { const a = at(hung(.22, .78, .22, cloth), 0, 1.78, s * .46); a.rotation.x = -s * up; a.rotation.z = fwd; return a; };
  const r = pose === 'wave' || pose === 'cheer' ? 2.75 : .1, l = pose === 'cheer' ? 2.75 : .1;
  g.add(arm(1, r, pose === 'point' ? 1.45 : pose === 'walk' ? -.35 : 0));
  g.add(arm(-1, l, pose === 'walk' ? .35 : 0));
  g.add(at(ball(.25, F.white()), 0, 2.08, 0));
  if (o.hat !== false) g.add(at(new THREE.Mesh(__shared('hat', () => new THREE.SphereGeometry(.28, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), o.hat ?? F.cobalt()), 0, 2.14, 0));
  g.scale.setScalar(1.12);
  return lod(g, 1.4);
}
// window panes along a face of a box w (x) by d (z): face '+x' or '+z' (the two the camera sees), n of them, each
// pw wide and ph tall from y0, arched on top when arch; glass by default
function panes(w, d, face, n, y0, pw, ph, o) {
  o = o || {};
  const g = new THREE.Group(), len = face === '+x' ? d : w, m = o.m ?? F.cobalt(), gap = len / n;
  const geo = o.arch ? __shared(`arch ${__r(pw)} ${__r(ph)}`, () => {
    const s = new THREE.Shape(), r = pw / 2;
    s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, ph - r); s.absarc(0, ph - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
    return new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false, curveSegments: 10 });
  }) : __shared(`pane ${__r(pw)} ${__r(ph)}`, () => new THREE.BoxGeometry(pw, ph, .08).translate(0, ph / 2, .04));
  for (let i = 0; i < n; i++) {
    const c = -len / 2 + gap * (i + .5), p = new THREE.Mesh(geo, m);
    if (face === '+x') { p.position.set(w / 2 - .02, y0, -c); p.rotation.y = Math.PI / 2; } else p.position.set(c, y0, d / 2 - .02);
    g.add(p);
  }
  return lod(g, Math.min(pw, ph));
}
// a flat-roofed block w (x) by d (z) by h with a parapet; o.lower: a recessed ground floor that tall, on columns
function block(w, d, h, o) {
  o = o || {};
  const g = new THREE.Group(), m = o.m ?? F.white(), t = .45, rh = .55, lo = o.lower ?? 0;
  if (lo) {
    g.add(box(w - 1.6, lo, d - 1.6, F.shade()));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [1, 0]]) g.add(at(box(.5, lo, .5, m), x * (w / 2 - .45), 0, z * (d / 2 - .45)));
  }
  g.add(at(box(w, h - lo, d, m), 0, lo, 0));
  for (const s of [-1, 1]) { g.add(at(box(w, rh, t, m), 0, h, s * (d / 2 - t / 2))); g.add(at(box(t, rh, d - 2 * t, m), s * (w / 2 - t / 2), h, 0)); }
  return g;
}
// a shed w (x) by d (z) by h to its eaves with a pitched roof (ridge along x, rising rise), ribbed
function shed(w, d, h, rise, o) {
  o = o || {};
  const g = new THREE.Group(), m = o.m ?? F.white(), ov = .5;
  g.add(box(w, h, d, m));
  const s = new THREE.Shape([new THREE.Vector2(-d / 2 - ov, 0), new THREE.Vector2(d / 2 + ov, 0), new THREE.Vector2(0, rise)]);
  const roof = new THREE.Mesh(__shared(`roof ${__r(w)} ${__r(d)} ${__r(rise)}`, () => new THREE.ExtrudeGeometry(s, { depth: w + 2 * ov, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-(w + 2 * ov) / 2, 0, 0)), o.roof ?? F.white());
  g.add(at(roof, 0, h, 0));
  // the roof's ribs, eave to ridge on the slope toward the camera, and the walls' corrugation
  const pts = [];
  for (let x = -w / 2 - ov + .4; x < w / 2 + ov - .2; x += o.rib ?? .8) pts.push(x, h + .04, d / 2 + ov - .02, x, h + rise + .02, .02);
  g.add(lines(pts, P.inkSoft, TUNE.thin, o.rib ?? .8));
  const wp = [];
  for (const s of [-1, 1]) {
    for (let x = -w / 2 + .5; x < w / 2; x += .9) wp.push(x, .2, s * (d / 2 + .02), x, h - .15, s * (d / 2 + .02));
    for (let z = -d / 2 + .5; z < d / 2; z += .9) wp.push(s * (w / 2 + .02), .2, z, s * (w / 2 + .02), h - .15, z);
  }
  g.add(lines(wp, P.inkSoft, TUNE.thin, .9));
  return g;
}
// a block w (x) by d (z) by h under a barrel roof (its axis along x), arcs across it
function barrel(w, d, h, o) {
  o = o || {};
  const g = new THREE.Group(), m = o.m ?? F.white(), r = d / 2;
  g.add(box(w, h, d, m));
  g.add(at(new THREE.Mesh(__shared(`barrel ${__r(w)} ${__r(r)}`, () => new THREE.CylinderGeometry(r, r, w, 36, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)), m), 0, h, 0));
  const pts = [];
  for (let x = -w / 2 + 1.2; x < w / 2 - .5; x += 1.6) for (let i = 0; i < 18; i++) {
    const a0 = i / 18 * Math.PI, a1 = (i + 1) / 18 * Math.PI;
    pts.push(x, h + Math.sin(a0) * (r + .03), Math.cos(a0) * (r + .03), x, h + Math.sin(a1) * (r + .03), Math.cos(a1) * (r + .03));
  }
  g.add(lines(pts, P.inkSoft, TUNE.thin, 1.6));
  return g;
}

// a bar between two points [x, y, z] (a truss's member, a crane's A-frame or stay), w m thick
const __yAxis = new THREE.Vector3(0, 1, 0);
function strut(a, b, w, m) {
  const A = new THREE.Vector3(a[0], a[1], a[2]), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const s = new THREE.Mesh(__shared('strut', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)), m);
  s.scale.set(w, len, w); s.position.copy(A); s.quaternion.setFromUnitVectors(__yAxis, d.normalize());
  return s;
}
// a ship-to-shore gantry crane, its boom reaching toward -z over the water (turn it to face the water): white legs
// `span` apart across the quay, `h` high, an A-frame over them, a blue boom `reach` past the waterside legs, stays from
// the A-frame's apex to the boom's ends; o.trolley (m from the waterside legs, + over the water) and o.drop (the
// spreader's height) place what hangs from it, o.hang false leaves that to the part (to move it)
function crane(o) {
  o = o || {};
  const g = new THREE.Group(), span = o.span ?? 16, h = o.h ?? 30, reach = o.reach ?? 40, back = 12, w = 14, white = F.white(), navy = F.navy(), blue = F.blue();
  for (const x of [-w / 2, w / 2]) for (const z of [0, span]) { g.add(at(box(1.4, h, 1.4, white), x, 0, z)); g.add(at(box(2.2, 1.2, 2.6, navy), x, 0, z)); }
  for (const z of [0, span]) { g.add(at(box(w + 1.4, 1.4, 1.4, white), 0, h * .5, z)); g.add(at(box(w + 1.4, 1.6, 1.6, white), 0, h - 1.6, z)); }
  for (const x of [-w / 2, w / 2]) { g.add(at(box(1.4, 1.6, span, white), x, h - 1.6, span / 2)); g.add(strut([x, 2, 0], [x, h * .5, span], .7, white)); }
  // the A-frame over the legs, its apex above the landside third
  const apex = [0, h + 15, span * .62];
  for (const x of [-w / 2, w / 2]) { g.add(strut([x, h, 0], [x * .35, apex[1], apex[2]], 1.1, white)); g.add(strut([x, h, span], [x * .35, apex[1], apex[2]], 1.1, white)); }
  g.add(at(box(w * .35 * 2 + 1.2, 1.4, 1.4, white), 0, apex[1] - .7, apex[2]));
  // the boom, blue, its machinery house at the back, the stays
  g.add(at(box(2.8, 2.4, reach + span + back, blue), 0, h, (span + back - reach) / 2));
  g.add(at(box(6.4, 4.2, 7, white), 0, h + 2.4, span + back - 4));
  for (const [x, end] of [[-1, -reach + 3], [1, -reach + 3], [-1, span + back - 2], [1, span + back - 2]]) g.add(strut([x * .6, apex[1], apex[2]], [x * 1.1, h + 2.4, end], .35, white));
  if (o.hang === false) return g;
  const tz = -(o.trolley ?? 20), drop = o.drop ?? 14, sp = new THREE.Group();
  sp.add(at(box(3.2, 1.4, 3.4, navy), 0, h - 1.4, tz));
  for (const s of [-1, 1]) sp.add(strut([s * .9, h - 1.4, tz], [s * .9, drop + .5, tz], .12, navy));
  sp.add(at(box(12.4, .5, 2.6, navy), 0, drop, tz));
  sp.children[sp.children.length - 1].rotation.y = Math.PI / 2;
  g.add(sp); g.userData.spreader = sp;
  return g;
}
// a container ship, `len` m long along x, its bow to +x: a white hull over a navy waterline, a white bridge and funnel
// aft, white and pale containers on deck in rows (o.tiers high; o.under: slots [x, z] stacked one short, for a container
// of the part's own on top); rows at x = -len/2 + 16 + 12.5k, z = -beam/2 + 2.5 + 2.6m; userData.deck (its height)
function ship(o) {
  o = o || {};
  const g = new THREE.Group(), len = o.len ?? 100, beam = o.beam ?? 18, free = o.free ?? 6, navy = F.navy(), white = F.white();
  const hull = new THREE.Shape([new THREE.Vector2(-len / 2, -beam / 2), new THREE.Vector2(len / 2 - 12, -beam / 2), new THREE.Vector2(len / 2, 0), new THREE.Vector2(len / 2 - 12, beam / 2), new THREE.Vector2(-len / 2, beam / 2)]);
  const lower = __shared(`hull-lo ${len} ${beam}`, () => new THREE.ExtrudeGeometry(hull, { depth: 1.6, bevelEnabled: false }).rotateX(-Math.PI / 2));
  const upper = __shared(`hull-up ${len} ${beam} ${free}`, () => new THREE.ExtrudeGeometry(hull, { depth: free - 1.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 1.6, 0));
  g.add(new THREE.Mesh(lower, navy), new THREE.Mesh(upper, white));
  g.add(at(box(10, 13, beam - 2, white), -len / 2 + 7, free, 0));
  g.add(at(box(11, .6, beam, white), -len / 2 + 7, free + 13, 0));
  g.add(at(box(3, 5, 3.2, white), -len / 2 + 4, free + 13.6, 0));
  const pane = lod(panes(10, beam - 2, '+x', 5, 10.5, 1.3, 1.5), .8); pane.position.set(-len / 2 + 7, free, 0); g.add(pane);
  const tiers = o.tiers ?? 3, paints = [F.white(), F.white(), F.pale(), F.white(), F.blue()];
  let n = 0;
  for (let x = -len / 2 + 16; x < len / 2 - 22; x += 12.5) for (let z = -beam / 2 + 2.5; z < beam / 2 - 2; z += 2.6) {
    const own = (o.under ?? []).some(([ux, uz]) => Math.abs(ux - x) < 1 && Math.abs(uz - z) < 1), k = own ? tiers - 1 : 2 + ((n * 7 + Math.round(x)) % (tiers - 1));
    for (let y = 0; y < k; y++) { const pt = paints[(n + y * 3) % paints.length], c = container({ paint: pt === F.blue() ? undefined : pt, rib: pt === F.blue() ? P.inkRib : P.inkSoft }); g.add(at(c, x, free + y * 2.59, z)); }
    n++;
  }
  g.userData.deck = free;
  return g;
}

// ---- the world: lavender ground, a key light for the shadows' shapes ----
const __S = { key: null, ground: null };
function setup(scene, renderer) {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color(P.land);
  const key = __S.key = new THREE.DirectionalLight('#ffffff', 1);
  key.castShadow = true; key.shadow.mapSize.set(TUNE.shadowRes, TUNE.shadowRes); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 1;
  scene.add(key, key.target);
  const gr = __S.ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), F.land());
  gr.scale.set(80000, 1, 80000); gr.userData.flat = true; gr.userData.noPick = true; gr.receiveShadow = true; gr.name = 'ground';
  scene.add(gr);
}
// the key and its shadow box follow what the camera looks at, sized to the ground it sees
const __a = new THREE.Vector3(), __l = new THREE.Vector3();
function __fit(camera) {
  const aim = __a.set(...(camera.userData.target || [0, 0, 0]));
  let half;
  if (camera.isOrthographicCamera) { const w = (camera.right - camera.left) / camera.zoom, h = (camera.top - camera.bottom) / camera.zoom; half = Math.max(w, h * 2) * .6 + 12; }
  else half = camera.position.distanceTo(aim) * Math.tan((camera.fov || 30) * Math.PI / 360) * 2.4 + 12;
  const L = __l.fromArray(TUNE.light).normalize(), R = half * 3 + 200, k = __S.key, s = k.shadow.camera;
  k.position.copy(aim).addScaledVector(L, R); k.target.position.copy(aim); k.target.updateMatrixWorld();
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = 1; s.far = R * 2 + 200; s.updateProjectionMatrix();
  __S.ground.position.set(aim.x, 0, aim.z);
}
// px a metre is now, at the picture's height H
function __ppm(camera, H) {
  if (camera.isOrthographicCamera) return H / ((camera.top - camera.bottom) / camera.zoom);
  const d = camera.position.distanceTo(__a.set(...(camera.userData.target || [0, 0, 0])));
  return H / (2 * d * Math.tan((camera.fov || 30) * Math.PI / 360));
}

// ---- drawing a frame: the colours, each solid's id and facing, then the colours inked where those change ----
const __ID = new THREE.ShaderMaterial({
  uniforms: { uId: { value: 0 } },
  vertexShader: `
    #include <common>
    #include <batching_pars_vertex>
    uniform float uId;
    varying vec2 vId; varying vec3 vVN;
    void main() {
      #include <batching_vertex>
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      float id = uId;
      #ifdef USE_INSTANCING
      if (uId > .5) id += float(gl_InstanceID);
      #endif
      vId = vec2(mod(id, 256.0), floor(id / 256.0)) / 255.0;
      vVN = normalize(transformedNormal);
    }`,
  fragmentShader: `
    varying vec2 vId; varying vec3 vVN;
    void main() { vec3 n = normalize(vVN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(vId, n.xy * .5 + .5); }`,
});
const __C = { mat: null, scene: null, cam: null };
function __composite() {
  if (__C.mat) return __C.mat;
  __C.mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tId: { value: null }, texel: { value: new THREE.Vector2() }, uHalf: { value: 1 }, uInk: { value: new THREE.Color() }, uCos: { value: .85 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tColor; uniform sampler2D tId; uniform vec2 texel; uniform float uHalf; uniform vec3 uInk; uniform float uCos;
      varying vec2 vUv;
      float idOf(vec4 s) { return floor(s.r * 255.0 + .5) + floor(s.g * 255.0 + .5) * 256.0; }
      vec3 nOf(vec4 s) { vec2 v = s.ba * 2.0 - 1.0; return vec3(v, sqrt(max(0.0, 1.0 - dot(v, v)))); }
      void main() {
        vec4 c0 = texture2D(tId, vUv); float i0 = idOf(c0); vec3 n0 = nOf(c0);
        float best = 99.0, R = uHalf + 1.0;
        for (int y = -5; y <= 5; y++) for (int x = -5; x <= 5; x++) {
          vec2 o = vec2(float(x), float(y)); float d = length(o);
          if (d > R || d < .5) continue;
          vec4 s = texture2D(tId, vUv + o * texel); float i1 = idOf(s);
          if (i1 != i0 || (i0 > .5 && dot(nOf(s), n0) < uCos)) best = min(best, d);
        }
        float ink = clamp(uHalf + 1.0 - best, 0.0, 1.0);
        gl_FragColor = vec4(mix(texture2D(tColor, vUv).rgb, uInk, ink), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __C.mat); q.frustumCulled = false;
  __C.scene = new THREE.Scene(); __C.scene.add(q);
  __C.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return __C.mat;
}
// each renderer its own pictures, sized to its drawing buffer
const __T = new WeakMap(), __sz = new THREE.Vector2(), __cc = new THREE.Color();
function __targets(renderer) {
  const s = renderer.getDrawingBufferSize(__sz);
  let t = __T.get(renderer);
  if (!t) { t = { w: 0, h: 0 }; __T.set(renderer, t); }
  if (t.w !== s.x || t.h !== s.y) {
    t.color?.dispose(); t.id?.dispose();
    t.color = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 });
    t.id = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    t.w = s.x; t.h = s.y;
  }
  return t;
}
function render(renderer, scene, camera) {
  const t = __targets(renderer), k = t.w / 960;
  __fit(camera);
  // what is shown: detail too fine for this zoom leaves, never at once (lines fade, solids shrink to their foot); the
  // fills follow TUNE and their fades
  // px a metre is in a picture 960 px wide (as widths are), whatever the canvas's size or the screen's density
  const ppm = __ppm(camera, t.h) / k, shown = [];
  const keep = (size) => { const v = size * ppm / TUNE.lodPx; return v >= 1.3 ? 1 : v <= .7 ? 0 : (v - .7) / .6; };
  const keepFar = (size) => { const v = size * ppm / TUNE.farPx; return v <= .7 ? 1 : v >= 1.3 ? 0 : (1.3 - v) / .6; };
  for (const m of __lineMats.values()) if (m.userData.lod || m.userData.far) { const f = (m.userData.lod ? keep(m.userData.lod) : 1) * (m.userData.far ? keepFar(m.userData.far) : 1); m.opacity = f * (m.userData.alpha ?? 1); m.transparent = m.opacity < .999; }
  const walk = (o) => {
    if (o.userData.lod !== undefined || o.userData.far !== undefined || o.userData.px) {
      if (o.userData.line) o.visible = o.material.opacity > .01;
      else {
        const f = (o.userData.lod !== undefined ? keep(o.userData.lod) : 1) * (o.userData.far !== undefined ? keepFar(o.userData.far) : 1);
        const base = o.userData.lodScale ?? (o.userData.lodScale = o.scale.x), sz = o.userData.px ? o.userData.px[0] / (o.userData.px[1] * ppm) : 1;
        o.visible = f > .01 && o.userData.hide !== true; o.scale.setScalar(base * sz * Math.max(f, .01));
      }
    } else if (o.userData.hide !== undefined) o.visible = !o.userData.hide;
    if (!o.visible) return;
    if (o.isMesh && o.userData.noCast) o.castShadow = false;
    if (o.isMesh || o.isLine || o.isPoints || o.isSprite) shown.push(o);
    for (const c of o.children) walk(c);
  };
  walk(scene);
  for (const f of __fills.values()) { f.uniforms.uLight.value.fromArray(TUNE.light).normalize(); f.uniforms.uCut.value.set(f.userData.lit ?? TUNE.lit, TUNE.mid); }
  for (const o of shown) { const m = o.material; if (m && m.userData && m.userData.fill) { m.uniforms.opacity.value = m.opacity; if (m.userData.owner) { m.uniforms.uLight.value.fromArray(TUNE.light).normalize(); m.uniforms.uCut.value.set(m.userData.lit ?? TUNE.lit, TUNE.mid); } } }
  for (const m of __lineMats.values()) { m.resolution.set(t.w, t.h); m.linewidth = m.userData.px * k; }
  // 1. the colours
  renderer.setRenderTarget(t.color); renderer.clear(); renderer.render(scene, camera);
  // 2. each solid's id and facing (flat ground and lines out)
  const bg = scene.background, auto = renderer.shadowMap.autoUpdate, swapped = [], hid = [];
  renderer.getClearColor(__cc); const alpha = renderer.getClearAlpha();
  scene.background = null; renderer.shadowMap.autoUpdate = false;
  let n = 1;
  for (const o of shown) {
    if (!o.isMesh || o.userData.line || o.userData.noId) { o.visible = false; hid.push(o); continue; }
    const mat = Array.isArray(o.material) ? o.material[0] : o.material, flat = o.userData.flat && !o.userData.ink;
    let im = o.userData.__id;
    if (!im || im.side !== mat.side) { im = o.userData.__id = __ID.clone(); im.side = mat.side; }
    im.uniforms.uId.value = flat ? 0 : n;
    if (!flat) n += o.isInstancedMesh ? o.count : 1;
    swapped.push([o, o.material]); o.material = im;
  }
  renderer.setRenderTarget(t.id); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  for (const [o, m] of swapped) o.material = m;
  for (const o of hid) o.visible = true;
  scene.background = bg; renderer.shadowMap.autoUpdate = auto; renderer.setClearColor(__cc, alpha);
  // 3. inked, to the canvas
  const u = __composite().uniforms;
  u.tColor.value = t.color.texture; u.tId.value = t.id.texture; u.texel.value.set(1 / t.w, 1 / t.h);
  u.uHalf.value = Math.min(4, TUNE.ink * k / 2); u.uInk.value.set(P.ink); u.uCos.value = Math.cos(TUNE.crease * Math.PI / 180);
  renderer.setRenderTarget(null); renderer.render(__C.scene, __C.cam);
}
