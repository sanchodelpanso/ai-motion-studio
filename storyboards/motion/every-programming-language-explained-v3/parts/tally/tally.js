// Swift's counter (chapter 5, scene 23 "clips a tiny counter onto every locker"): a small graphite clip gripping the
// memory plate's left edge beside the like's locker, a light metal jaw over the plate's margin, and on its top a white
// window with the count of notes still pointing at the locker, large; Swift's logo on the paper beside it. When the
// count changes, the old number rolls up out of the window and the new one rolls in.
// on 0 → 1 the clip comes down onto the edge and snaps shut (a small dip and settle, never popping in); count: the number
// shown (whole numbers; between two the roll).
const __tyK = { BODY: '#2b2d31', BODYS: '#1b1c1f', JAW: '#c9ccd1', JAWS: '#9da1a8', WIN: '#f6f4ee', INK: '#26282c' };
const __tyW = 64, __tyD = 50, __tyH = 14;
function __tyC(v) { return Math.max(0, Math.min(1, v)); }
function __tyE(k) { const t = __tyC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __tyWin(c, W, H, s) {
  s = s || {}; const r = 5, n = s.n ?? 0, k = Math.floor(n + 1e-6), f = n - k;
  c.save(); rr(c, 0, 0, W, H, r); c.fillStyle = __tyK.WIN; c.fill(); c.clip();
  // the roll: counting down, the old number rises out of the top as the new one comes up from below
  const put = (v, dy) => txt(c, String(Math.max(0, v)), W / 2, H / 2 + 2 + dy, H * .78, { font: 'mono', weight: 700, col: __tyK.INK, align: 'center', base: 'middle' });
  if (f < .01) put(k, 0); else { const e = f * f * (3 - 2 * f); put(k + 1, -H * (1 - e)); put(k, H * e); }
  c.restore();
  c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke(); c.restore();
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const clip = new THREE.Group(); g.add(clip); U.clip = clip;
  clip.add(rbox(__tyW, __tyH, __tyD, __tyK.BODY, { r: 5, side: __tyK.BODYS }));
  // the jaw: a light metal lip from the body over the plate's margin (the plate's top is 10 over the paper)
  const jaw = rbox(22, 3, __tyD - 12, __tyK.JAW, { r: 1.5, side: __tyK.JAWS }); jaw.position.set(__tyW / 2 + 6, 10.4, 0); clip.add(jaw);
  U.win = ink(__tyW - 14, __tyD - 14, __tyWin, { ppu: 10, lit: false, state: { n: 0 } }); U.win.position.y = __tyH + .25; U.win.material.depthWrite = false; clip.add(U.win);
  // Swift's logo on the paper beside the clip
  U.logo = ink(40, 40, (c, W, H) => logo(c, 'swift-logo', 2, 2, W - 4, H - 4), { ppu: 10, state: 1 }); U.logo.position.set(-__tyW / 2 - 30, .06, 0); U.logo.material.depthWrite = false; U.logo.material.transparent = true; g.add(U.logo);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  U.win.castShadow = false; U.logo.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __tyC(ch.on ?? 1);
  g.visible = on > .002;
  // down from above, a small dip past the edge as it snaps, then settled
  const d = __tyE(on / .8), dip = Math.sin(__tyC((on - .7) / .3) * Math.PI) * 2.2;
  U.clip.position.y = 46 * (1 - d) - dip; U.clip.scale.setScalar(Math.max(.001, .5 + .5 * d));
  U.logo.material.opacity = __tyC((on - .5) * 2);
  reink(U.win, { n: Math.round(Math.max(0, ch.count ?? 3) * 24) / 24 });
}
