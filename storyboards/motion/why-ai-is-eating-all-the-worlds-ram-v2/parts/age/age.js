// The flashback's paper (chapter 7): a warm aged tint over the whole desk, a few stains and fibres, faded in and out by
// the node's at.a. It lies just above the desk, under every piece.
function build(p) {
  const W = Number(p.w) || 2200, D = Number(p.d) || 1400;
  const m = DS.print(W, D, (c, w, h) => {
    c.fillStyle = 'rgba(176,122,58,.20)'; c.fillRect(0, 0, w, h);
    const r = DS.rng(29);
    // (review) broad, very soft mottling only: no small round stains that read as dirt at frame size
    for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, R = (.35 + r() * .3) * w, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(130,84,36,.05)'); g.addColorStop(.5, 'rgba(130,84,36,.025)'); g.addColorStop(1, 'rgba(130,84,36,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill(); }
    const v = c.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .62); v.addColorStop(0, 'rgba(90,56,22,0)'); v.addColorStop(1, 'rgba(90,56,22,.26)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }, { ppu: .8, y: .12, lit: false });
  m.renderOrder = 0;
  const o = new THREE.Group(); o.add(DS.named(m, 'age')); return o;
}
function update() {}
