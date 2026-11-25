// The libraries (2026-11-16 rebuild, chapter 9): a long graphite shelf on the paper and library crates arriving on it one
// after another, each a small wooden crate with its logo or name on the lid; 500,000 at the shelf's end. One crate can
// light (the one a line of code calls).
// params: libs [[name, logo], …]. channels: on 0 → 1 the shelf slides in; n 0 → N crates land in turn; count 0 → 1 the
// number at the end; hi (the lit crate, -1 none).
const __shK = { SHELF: P.ink, SHELFS: P.board, WOOD: '#eef0f2', WOODS: '#cdd2d8' /* (frosted try) white crates */, INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, LID: '#fbfbfc', LT: '#f2f3f5', FAINT: P.inkFaint }; /* (frosted try) light type on the black shelf */
function __shC(v) { return Math.max(0, Math.min(1, v)); }
function __shE(k) { const t = __shC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, libs = Array.isArray(p.libs) && p.libs.length ? p.libs : [['NumPy', 'numpy-logo'], ['pandas', ''], ['PyTorch', 'pytorch-logo'], ['SciPy', ''], ['Matplotlib', ''], ['scikit-learn', ''], ['requests', ''], ['Flask', '']];
  const n = libs.length, cw = 88, gap = 14, L = n * (cw + gap) + 260;   // (comment 955) room at the end for the count, clear of the last crate
  U.body = new THREE.Group(); g.add(U.body);
  const sh = rbox(L, 8, 110, __shK.SHELF, { r: 8, side: __shK.SHELFS }); sh.position.x = L / 2 - (cw / 2 + 20); U.body.add(sh);
  U.crates = libs.map(([nm, lg], i) => { const o = new THREE.Group(); o.position.set(i * (cw + gap), 8, 0); U.body.add(o);
    o.add(rbox(cw, 40, 74, __shK.WOOD, { r: 4, bevel: 1, side: __shK.WOODS }));
    const lid = ink(cw - 10, 64, (c, W, H, s) => { s = s || {}; c.fillStyle = __shK.LID; rr(c, 0, 0, W, H, 4); c.fill(); if (s.hi) { c.strokeStyle = P.signal; c.lineWidth = 4; rr(c, 2, 2, W - 4, H - 4, 3); c.stroke(); } /* (comment 1115) the lit crate ringed coral: its pale peach lid rendered yellow */ if (lg) logo(c, lg, W / 2 - 16, 6, 32, 32); txt(c, nm, W / 2, lg ? 52 : H / 2 + 1, lg ? 11 : 13, { font: 'cond', weight: 800, col: __shK.INK, align: 'center', base: 'middle', track: .06, max: W - 6 }); }, { ppu: 10, state: {} });
    lid.position.y = 40.1; lid.material.depthWrite = false; o.add(lid); o.userData.lid = lid; o.visible = false;
    o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); return o; });
  U.count = ink(170, 60, (c, W, H, s) => { s = s || {}; if (!(s.a > .01)) return; c.globalAlpha = s.a; txt(c, '500,000', W / 2, 24, 26, { font: 'mono', weight: 800, col: __shK.LT, align: 'center', base: 'middle' }); txt(c, 'LIBRARIES', W / 2, 48, 13, { font: 'cond', weight: 800, col: __shK.FAINT, align: 'center', base: 'middle', track: .2 }); }, { ppu: 8, state: {} });
  U.count.position.set(n * (cw + gap) + 95, 8.2, 0); U.count.material.depthWrite = false; U.body.add(U.count);   // (comment 955) light type on the dark shelf, clear of the last crate
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __shE(ch.on ?? 1), n = Math.max(0, ch.n ?? 99), hi = Math.round(ch.hi ?? -1);
  g.visible = on > .002; U.body.position.x = 900 * (1 - on);
  U.crates.forEach((o, i) => { const k = __shE(__shC(n - i)); o.visible = k > .002; o.position.y = 8 + (1 - k) * 60; reink(o.userData.lid, { hi: i === hi ? 1 : 0 }); });
  reink(U.count, { a: Math.round(__shC(ch.count ?? 0) * 20) / 20 });
}
