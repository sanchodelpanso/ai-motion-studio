// The note's lane in chapter 3, scene 13 (split off copyrace so the 0x5F00 slip, a node of its own, stands between its two
// pieces without lying inside a bigger part): the counter "0 BYTES" → "8 BYTES" and the lane's line of code on a small code card,
// each drawn exactly as the copy's lane draws its own (copyrace). on 0 → 1 the piece comes in; k 0 → 1 the counter reads 8;
// away 0 → 1 it slides off to the right, out of the frame, with the lanes.
const __ltK = { INK: P.ink, SOFT: P.inkSoft };
function __ltC(v) { return Math.max(0, Math.min(1, v)); }
function __ltE(k) { const t = __ltC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __ltCode(line) {
  const W = 200, H = 60; // (the header's C a size that reads on a phone: 16)
  const draw = (c, cw, chh) => { c.save(); rr(c, 0, 0, cw, chh, 5); c.clip();
      c.fillStyle = '#dadde2'; c.fillRect(0, 0, cw, 26); c.fillStyle = '#d2d5da'; c.fillRect(0, 25, cw, 1);
      logo(c, 'c-logo-2', 8, 4, 18, 18); txt(c, 'C', 33, 13.5, 16, { font: 'cond', weight: 800, col: __ltK.INK, base: 'middle', track: .12 });
      txt(c, line, 12, 43, 16, { font: 'mono', weight: 500, col: __ltK.INK, base: 'middle' }); c.restore();
    c.save(); c.lineWidth = 1; c.strokeStyle = P.batterySide; rr(c, .5, .5, cw - 1, chh - 1, 4.5); c.stroke(); c.restore(); };
  return card(W, H, draw, { t: 1.2, col: P.paper, side: '#c6c9ce', r: 5, ppu: 8, state: 1 });
}
function build(p) {
  const g = new THREE.Group(), U = {}, R = new THREE.Group(); g.add(R); U.root = R;
  if (p.kind === 'count') {
    U.cnt = ink(150, 34, (c, W, H, s) => txt(c, (s?.k ? '8' : '0') + ' BYTES', W / 2, H / 2 + 1, 19, { font: 'mono', weight: 700, col: s?.k ? __ltK.INK : __ltK.SOFT, align: 'center', base: 'middle' }), { ppu: 8, state: { k: 0 } });
    U.cnt.position.y = .05;
    // (creator, 2026-11-19) under the lane's line of code (sayZ below this counter), what it does: ONLY THE ADDRESS, once the note is handed over
    U.say = ink(240, 28, (c, W, H) => txt(c, '→ ONLY THE ADDRESS', W / 2, H / 2 + 1, 17, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .1 }), { ppu: 8, lit: false, state: 1 });
    U.say.position.set(0, .05, Number(p.sayZ ?? 0)); U.say.material.depthWrite = false; U.say.visible = false; R.add(U.say); U.cnt.material.depthWrite = false; R.add(U.cnt);
  } else { U.code = __ltCode(String(p.line || 'draw(&photo);')); R.add(U.code); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); if (U.cnt) U.cnt.castShadow = false; if (U.say) U.say.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __ltE(ch.on ?? 1), b = __ltC(ch.k ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on));
  const aw = __ltE(ch.away ?? 0); U.root.position.x = aw * 560; U.root.visible = aw < .999;
  if (U.cnt) reink(U.cnt, { k: b > .95 ? 1 : 0 });
  if (U.say) U.say.visible = !!p.sayZ && b > .95;
}
