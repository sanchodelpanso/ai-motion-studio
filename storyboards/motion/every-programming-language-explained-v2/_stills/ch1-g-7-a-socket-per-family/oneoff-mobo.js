// The motherboard: an endless black board, seven sockets in a row (chips seat at y 5.6), and golden PCIe lanes out
// to the GPU's big socket at the far right of the row
function build(p) {
  const g = new THREE.Group(), n = 7, pitch = Number(p.pitch) || 64, t = 3, sx = (i) => (i - (n - 1) / 2) * pitch;
  g.add(endless(t, P.board, P.boardSide, 'mobo-tile', 400, (c, T) => boardPrint(c, T, T, 7, { bundles: 20, pads: 6, vias: 90, fill: false })));
  for (let i = 0; i < n; i++) {
    const s = rbox(50, 2.6, 50, P.partTop, { r: 2, side: P.partSide }); s.position.set(sx(i), t, 0); g.add(s);
    const h = rbox(42, .4, 42, P.hole, { r: 1.5, side: P.hole }); h.position.set(sx(i), t + 2.6, 0); g.add(h);
  }
  const gx = sx(n - 1) + 150, gs = rbox(112, 3, 112, P.partTop, { r: 3, side: P.partSide }); gs.position.set(gx, t, 0); g.add(gs);
  const l0 = sx(n - 1) + 28, l1 = gx - 56;
  for (let k = 0; k < 7; k++) { const l = rbox(l1 - l0, .5, 1.4, P.gold, { r: .3, side: P.goldSide }); l.position.set((l0 + l1) / 2, t, -12 + k * 4); g.add(l); }
  return g;
}
function update() {}