// A red ink stamp landing on the paper (SOLD, CLOSED): capitals in a rounded frame, slightly uneven, the ink missing in
// specks. Channel on (0 → 1: it comes down and lands with a small jolt; the ink is there from the landing).
function build(p) {
  const text = String(p.text ?? 'SOLD'), px = Number(p.px) || 40, tw = DS.textWidth(text, px, { face: 'numeral' }), W = tw + px * 1.2, H = px * 1.9;
  const m = DS.print(W + 8, H + 8, (c, w, h) => {
    c.save(); c.translate(4, 4); c.strokeStyle = 'rgba(196,52,38,.9)'; c.lineWidth = px * .1; DS.rr(c, px * .08, px * .08, W - px * .16, H - px * .16, px * .2); c.stroke();
    DS.text(c, text, W / 2, H / 2, px, { face: 'numeral', col: 'rgba(196,52,38,.92)', align: 'center', base: 'middle' });
    const r = DS.rng(text.length * 7 + 3); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${.3 + r() * .6})`; const s = .3 + r() * 1.4; c.fillRect(r() * W, r() * H, s, s); }
    c.restore();
  }, { ppu: 8, y: Number(p.y ?? 4.2), lit: false });
  m.renderOrder = 4;
  const o = new THREE.Group(); o.add(DS.named(m, 'stamp')); o.userData.k = { m };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.clamp01(ch.on ?? 0);
  // (review 3) channel gone fades the ink out (at.a could not: the stamp sets its own opacity every frame)
  const gone = DS.clamp01(ch.gone ?? 0);
  k.m.visible = on > 0 && gone < .999;
  const land = on < .7 ? 1.25 - .25 * (on / .7) : 1 + Math.sin((on - .7) / .3 * Math.PI) * .03;
  k.m.scale.setScalar(land); k.m.material.opacity = (on < .7 ? on / .7 * .35 : 1) * (1 - gone);
}
