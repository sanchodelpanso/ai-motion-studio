// A function's scratchpad (chapter 3, scene 12 "it gets a scratchpad: a fresh page for its working values"): a pad of
// paper on the desk, a dark binding at its top edge with SCRATCHPAD on it. When the function runs a fresh page lands on
// the pad with a slot for each local value (its name and a box); values are written into the boxes as their lines run;
// when the function returns the page tears off and slides away out of the frame, its values with it.
// params: slots [[name, value], …].
// page 0 → 1 a fresh page lands; fill 0 → n values written, in order; tear 0 → 1 the page tears off and slides away.
const __spK = { PAD: '#f3eee3', PADS: '#d9d1c1', BIND: '#2b2d31', LT: '#e6e8ec', INK: '#26282c', SOFT: '#6b6f74', BOX: '#ffffff', ORA: '#ff6a3d' };
const __spW = 190, __spD = 220;
function __spC(v) { return Math.max(0, Math.min(1, v)); }
function __spE(k) { const t = __spC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, slots = (Array.isArray(p.slots) && p.slots.length ? p.slots : [['count', '42']]).map(s => s.map(String));
  g.add(rbox(__spW, 10, __spD, __spK.PAD, { r: 3, side: __spK.PADS }));
  const bind = rbox(__spW + 6, 14, 30, __spK.BIND, { r: 4, side: '#1b1c1f' }); bind.position.z = -__spD / 2 + 12; g.add(bind);
  const bt = ink(__spW, 26, (c, W, H) => txt(c, 'SCRATCHPAD', W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: __spK.LT, align: 'center', base: 'middle', track: .24 }), { ppu: 8, lit: false, state: 1 });
  bt.position.set(0, 14.2, -__spD / 2 + 12); bt.material.depthWrite = false; g.add(bt);
  // the page: slots of name and box
  U.page = new THREE.Group(); g.add(U.page);
  const pg = card(__spW - 10, __spD - 44, (c, W, H, s) => { s = s || {};
    slots.forEach(([name, val], i) => { const y = 34 + i * 58;
      txt(c, name, 14, y, 15, { font: 'mono', weight: 600, col: __spK.SOFT, base: 'middle' });
      c.fillStyle = __spK.BOX; c.strokeStyle = 'rgba(38,40,44,.5)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(14, y + 10, W - 28, 30, 5); c.fill(); c.stroke();
      const k = __spC((s.fill || 0) - i); if (k > .01) { c.save(); c.globalAlpha = k; txt(c, val, W / 2, y + 26, 20, { font: 'mono', weight: 700, col: __spK.INK, align: 'center', base: 'middle' }); c.restore(); } });
  }, { t: .8, col: '#ffffff', side: '#e2dccf', r: 2, ppu: 8, state: {} });
  U.page.add(pg); U.print = pg.userData.print; U.page.position.set(0, 10.2, 14);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); bt.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, page = __spE(ch.page ?? 1), fill = Math.max(0, ch.fill ?? 0), tear = __spE(ch.tear ?? 0);
  // the page lands from just above; tearing, it lifts at its free corner and slides off to the left, out of the frame
  U.page.visible = page > .002 && tear < .999;
  U.page.position.set(-900 * tear, 10.2 + 30 * (1 - page) + 12 * Math.sin(Math.PI * Math.min(1, tear * 2)), 14 - 20 * (1 - page));
  U.page.rotation.set(0, .35 * tear, -.08 * Math.sin(Math.PI * Math.min(1, tear * 2)));
  reink(U.print, { fill: Math.round(fill * 30) / 30 });
}
