// The benchmark: the classic low-resolution pixel fire on a small screen of its own, standing upright (the XY plane,
// facing +z). w × h square cells of cell units on a dark plate in a thin bezel; the bottom row is white-hot and every
// cell takes the heat of the cell below it, less a random flicker, drifting a cell sideways at random, so flames lick
// up the panel and die out above its middle. The heat runs black → red → orange → yellow → white, and hot cells stand
// out of the plate (relief) as a field of glowing blocks. Its frames step fps times a second on the clock (t0: the
// take's start in the video) and are worked out afresh from the clock alone, so any frame is the same however it was
// reached. in grows the screen from nothing; heat is the bottom row's heat (0 the fire dies down, 1 full).
const RAMP = ['070707', '1f0707', '2f0f07', '470f07', '571707', '671f07', '771f07', '8f2707', '9f2f07', 'af3f07', 'bf4707',
  'c74707', 'df4f07', 'df5707', 'df5707', 'd75f07', 'd75f07', 'd7670f', 'cf6f0f', 'cf770f', 'cf7f0f', 'cf8717', 'c78717',
  'c78f17', 'c7971f', 'bf9f1f', 'bf9f1f', 'bfa727', 'bfa727', 'bfaf2f', 'b7af2f', 'b7b72f', 'b7b737', 'cfcf6f', 'dfdf9f',
  'efefc7', 'ffffff'];
const TOP = RAMP.length - 1;
function hash(a, b, c) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
// frame `step` of a w × h fire whose bottom row holds `src`: the rule run h + 2 steps from cold, which is as many as
// the heat needs to climb the whole panel, so the frame depends on the clock alone
function frame(step, w, h, src, seed, cool) {
  const f = new Uint8Array(w * h);
  for (let s = step - h - 2; s <= step; s++) {
    f.fill(src, (h - 1) * w);
    for (let x = 0; x < w; x++) for (let y = 1; y < h; y++) {
      const i = y * w + x, v = f[i];
      if (!v) { f[i - w] = 0; continue; }
      const r = hash(s, i, seed) & 3, to = Math.max(0, i - w - r + 1);
      f[to] = Math.max(0, v - (r & 1) * cool);
    }
  }
  return f;
}
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group();
  const w = Math.round(Number(p.w) || 64), h = Math.round(Number(p.h) || 40), cell = Number(p.cell) || 2.2;
  const W = w * cell, H = h * cell;
  const bezel = rbox(W + 8, H + 8, 3, P.part, { r: 1.4, side: P.partSide }); bezel.position.z = -2.2; body.add(bezel);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: new THREE.Color('#050506'), fog: false }));
  plate.position.z = -.68; body.add(plate);
  const geo = __shared('firecell', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5));
  const cells = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#c4c4c4'), fog: false }), w * h);
  cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < w * h; i++) cells.setColorAt(i, new THREE.Color('#' + RAMP[0]));
  body.add(cells);
  g.add(body);
  g.userData = {
    body, cells, w, h, cell, W, H, t0: Number(p.t0) || 0, fps: Number(p.fps) || 24, seed: Number(p.seed) || 11,
    cool: Math.max(1, Math.round(72 / (.6 * h))), relief: p.relief === undefined ? 3.2 : Number(p.relief),
    cols: RAMP.map(c => new THREE.Color('#' + c)), m4: new THREE.Matrix4(), drawn: '',
  };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in ?? 1)), heat = Math.max(0, Math.min(1, ch.heat ?? 1));
  u.body.visible = k > .001; u.body.scale.setScalar(Math.max(.001, ease(k)));
  if (!u.body.visible) return;
  const step = Math.floor((u.t0 + x.t) * u.fps), src = Math.round(TOP * heat), key = step + '|' + src;
  if (key === u.drawn) return;
  u.drawn = key;
  const f = frame(step, u.w, u.h, src, u.seed, u.cool), s = u.cell * .9;
  for (let y = 0; y < u.h; y++) for (let xx = 0; xx < u.w; xx++) {
    const i = y * u.w + xx, v = f[i], px = -u.W / 2 + (xx + .5) * u.cell, py = u.H / 2 - (y + .5) * u.cell;
    // a cold cell lies flat in the plate; a hot one stands out of it by its heat
    u.m4.makeScale(s, s, .2 + u.relief * v / TOP).setPosition(px, py, -.6);
    u.cells.setMatrixAt(i, u.m4); u.cells.setColorAt(i, u.cols[v]);
  }
  u.cells.instanceMatrix.needsUpdate = true; u.cells.instanceColor.needsUpdate = true;
}
