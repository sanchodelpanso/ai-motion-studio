// A panel of magnetic core memory as a die-cut print (chapter 7, what the 1103 replaced): a frame and a woven grid of
// tiny ferrite rings on crossing copper wires. params.w, params.d (mm).
function build(p) {
  const W = Number(p.w) || 220, D = Number(p.d) || 160;
  const piece = VOX.piece(W, D, (c, w, h) => {
    c.fillStyle = '#e9e1cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3b3530'; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12);
    const n = 16, m = Math.round(n * h / w), dx = (w - 30) / n, dy = (h - 30) / m;
    c.strokeStyle = 'rgba(150,96,52,.75)'; c.lineWidth = .5;
    for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(15 + i * dx, 12); c.lineTo(15 + i * dx, h - 12); c.stroke(); }
    for (let j = 0; j <= m; j++) { c.beginPath(); c.moveTo(12, 15 + j * dy); c.lineTo(w - 12, 15 + j * dy); c.stroke(); }
    c.strokeStyle = '#2a2420'; c.lineWidth = 1.1;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.save(); c.translate(15 + (i + .5) * dx, 15 + (j + .5) * dy); c.rotate((i + j) % 2 ? .785 : -.785); c.beginPath(); c.ellipse(0, 0, dx * .32, dx * .16, 0, 0, 6.283); c.stroke(); c.restore(); }
  }, { color: '#e9e1cf', ppu: 5, lift: 1.4 });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'core')); return o;
}
function update() {}
