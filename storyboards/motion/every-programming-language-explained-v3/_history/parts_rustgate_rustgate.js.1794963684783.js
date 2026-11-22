// Rust's gate, CHECK (chapter 6, scenes 25–27): the compiler's check as a gate standing on the paper between the Rust card
// and the memory, two graphite posts and a crossbar with CHECK on its top and a status lamp; a shutter drops between the
// posts to refuse a program. A program (a paper slip with code lines) rides in from the card's side (+z); when the gate
// lets it pass, its machine cells ride out to its right (+x, toward the memory) and settle in a row: the same cells C++
// gives, labelled so.
// on 0 → 1 the gate rises out of the paper (posts first, then the bar); shut 0 → 1 the shutter drops (1 → 0 it lifts);
// tone: 0 neutral, 1 red (refused), 2 green (passed), the lamp and the shutter's face; slip 0 → 1 the program rides in
// (it stops at a shut shutter); out 0 → 1 the cells ride out one after another and settle.
const __rgK = { POST: '#2b2d31', POSTS: '#1b1c1f', BAR: '#33363b', LT: '#e6e8ec', RED: '#e0343f', GRN: '#2fa266', GREY: '#8d9299', ON: '#2c54c6', OFF: '#060607', SLIP: '#f6f4ee', INK: '#26282c' };
const __rgW = 170, __rgH = 140, __rgBITS = '11010001';
function __rgC(v) { return Math.max(0, Math.min(1, v)); }
function __rgWn(v, a, b) { return __rgC((v - a) / (b - a)); }
function __rgE(k) { const t = __rgC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __rgMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __rgC(k)).toString(16).padStart(2, '0')).join(''); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.posts = [-1, 1].map(sx => { const o = new THREE.Group(); o.position.x = sx * (__rgW / 2 - 9); o.add(rbox(18, __rgH, 18, __rgK.POST, { r: 3, side: __rgK.POSTS })); g.add(o); return o; });
  const bar = new THREE.Group(); bar.position.y = __rgH; g.add(bar); U.bar = bar;
  bar.add(rbox(__rgW + 14, 18, 26, __rgK.BAR, { r: 4, side: __rgK.POSTS }));
  const bt = ink(__rgW, 22, (c, W, H) => txt(c, 'CHECK', W / 2 - 8, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __rgK.LT, align: 'center', base: 'middle', track: .3 }), { ppu: 10, lit: false, state: 1 }); bt.position.y = 18.2; bt.material.depthWrite = false; bar.add(bt);
  U.lampMat = glow(__rgK.GREY).clone(); const lamp = new THREE.Mesh(__shared('rgLamp', () => new THREE.SphereGeometry(5, 16, 12)), U.lampMat); lamp.position.set(__rgW / 2 - 12, 22, 0); lamp.userData.flat = true; bar.add(lamp);
  // the shutter: a slab between the posts that drops from the bar
  const sh = new THREE.Group(); sh.position.y = __rgH; g.add(sh); U.sh = sh;
  U.shMesh = rbox(__rgW - 36, 1, 8, __rgK.BAR, { r: 1.5, side: __rgK.POSTS }); U.shMesh.position.y = -1; sh.add(U.shMesh);
  U.shBase = U.shMesh.material;
  // the program slip, and the cells that leave
  U.slip = new THREE.Group(); g.add(U.slip);
  U.slip.add(rbox(56, 2, 38, __rgK.SLIP, { r: 2, side: '#dcd4c4' }));
  const sp = ink(50, 32, (c, W, H) => { c.fillStyle = 'rgba(38,40,44,.55)'; for (let i = 0; i < 4; i++) c.fillRect(4, 6 + i * 7, [34, 26, 38, 18][i], 2.4); }, { ppu: 10, state: 1 }); sp.position.y = 2.1; sp.material.depthWrite = false; U.slip.add(sp);
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = [...__rgBITS].map(b => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __rgK.ON : __rgK.OFF)); m.visible = false; g.add(m); return m; });
  U.label = ink(220, 24, (c, W, H) => txt(c, 'THE SAME CELLS AS C++', W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: __rgK.INK, align: 'center', base: 'middle', track: .14 }), { ppu: 8, state: 1 });
  U.label.position.set(182, .05, 30); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  bt.castShadow = false; sp.castShadow = false; U.label.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __rgC, W = __rgWn, E = __rgE;
  const on = C(ch.on ?? 1), shut = E(ch.shut ?? 0), tone = Math.max(0, Math.min(2, ch.tone ?? 0)), slip = C(ch.slip ?? 0), out = C(ch.out ?? 0);
  g.visible = on > .002;
  const kp = E(W(on, 0, .6)), kb = E(W(on, .4, 1));
  U.posts.forEach(o => { o.scale.set(1, Math.max(.001, kp), 1); o.visible = kp > .002; });
  U.bar.position.y = __rgH * kp; U.bar.scale.setScalar(Math.max(.001, .3 + .7 * kb)); U.bar.visible = kb > .002;
  // the status: red as it refuses, green as it passes
  const col = tone <= 1 ? __rgMix(__rgK.GREY, __rgK.RED, tone) : __rgMix(__rgK.RED, __rgK.GRN, tone - 1);
  U.lampMat.color.set(col); U.lampMat.emissive?.set?.(col);
  // the shutter grows down from the bar to the paper
  const hS = (__rgH - 4) * shut; U.sh.position.y = __rgH * kp; U.shMesh.visible = shut > .01 && kp > .99; U.shMesh.scale.y = Math.max(.001, hS); U.shMesh.position.y = -hS;
  U.shMesh.material = shut > .01 && tone > .5 ? mat(__rgMix(__rgK.BAR, tone <= 1.5 ? __rgK.RED : __rgK.GRN, 1)) : U.shBase; // (comment 511) the panel the same alert red as the LED, refused drawn one way
  // the slip rides in from the card's side; a shut gate stops it at the shutter
  const sz = 110 - (shut > .5 ? 96 : 110) * E(slip); U.slip.position.set(0, 1, sz); U.slip.visible = slip > .002 && !(out > .4);
  // the cells ride out one after another and settle in a row beyond the gate
  U.cells.forEach((m, j) => { const k = E(W(out, j * .07, j * .07 + .45)); m.visible = k > .002; if (!m.visible) return;
    const x1 = 112 + j * 20; m.position.set(x1 * k, 6 + 10 * Math.sin(k * Math.PI), -6 * k); });
  U.label.material.opacity = W(out, .7, 1);
}
