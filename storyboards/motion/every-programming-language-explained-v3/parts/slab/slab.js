// The fast code under Python: a heavy slab carrying two real logos (NumPy, PyTorch) and WRITTEN IN C++, a thick line
// diving into it from above (from the Python card's train line). line 0 → 1: the line draws; busy over 0.5: the slab's
// cells run at full speed.
function build(p) {
  const W = 170, D = 46, H = 6, g = new THREE.Group();
  g.add(rbox(W, H, D, '#3a3d43', { r: 2, side: P.partSide }));
  const top = ink(W - 4, D - 4, (c, w, d, s) => {
    c.fillStyle = '#3a3d43'; c.fillRect(0, 0, w, d);
    c.fillStyle = '#fbf9f4'; rr(c, 2, 2, 110, 26, 2); c.fill(); logo(c, 'numpy-logo', 4, 4, 48, 22); logo(c, 'pytorch-logo', 58, 4, 52, 22);
    txt(c, 'WRITTEN IN C · C++', 4, d - 6, 7, { font: 'cond', weight: 800, col: '#eef0f2', track: .06 });
    for (let i = 0; i < 12; i++) { c.fillStyle = s.busy && (i + s.tick) % 3 === 0 ? P.signal : '#55595f'; c.fillRect(118 + (i % 4) * 11, 6 + Math.floor(i / 4) * 10, 8, 7); }
  }, { ppu: 16, lit: false, state: {} });
  top.position.y = H + .03; g.add(top);
  g.userData = { top };
  return g;
}
function update(g, p, ch, x) { reink(g.userData.top, { busy: (ch.busy ?? 0) > .5, tick: (ch.busy ?? 0) > .5 ? Math.floor((x?.t ?? 0) * 12) % 3 : 0 }); }
