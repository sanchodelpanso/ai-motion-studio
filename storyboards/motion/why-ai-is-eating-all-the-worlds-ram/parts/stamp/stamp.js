// A rubber stamp's mark (the creator's chapter 1 sheet: SOLD OUT in the empty tray): red ink capitals in a box, the ink
// broken where the rubber didn't bite, printed on whatever it lies on. params.text, params.w (mm), params.col.
// Channel on: 0 → 1, the stamp comes down: the mark lands a little large and settles. (review) Its opacity is the
// renderer's (a node's fade): written here it stayed solid while the tray it lies in faded out.
function build(p) {
  const text = DS.say(String(p.text || 'SOLD OUT')), w = Number(p.w) || 170, h = w * .32, col = p.col || '#c33a2c';
  const print = DS.print(w, h, (c, cw, ch) => {
    c.save(); c.strokeStyle = col; c.lineWidth = ch * .075;
    DS.rr(c, ch * .07, ch * .07, cw - ch * .14, ch - ch * .14, ch * .12); c.stroke();
    let px = ch * .5; while (px > 2 && DS.textWidth(text, px, { face: 'numeral', track: .06 }) > cw - ch * .5) px -= .2;
    DS.text(c, text, cw / 2, ch / 2, px, { face: 'numeral', col, align: 'center', base: 'middle', track: .06 });
    // where the rubber didn't bite: specks and streaks of the paper showing through
    c.globalCompositeOperation = 'destination-out'; const r = DS.rng(11);
    for (let i = 0; i < 1400; i++) { c.globalAlpha = .25 + r() * .75; const s = .25 + r() * 1.3; c.fillRect(r() * cw, r() * ch, s, s * (.4 + r())); }
    for (let i = 0; i < 9; i++) { c.globalAlpha = .35; c.fillRect(r() * cw, r() * ch, cw * (.08 + r() * .3), .5 + r() * .6); }
    c.restore();
  }, { ppu: 10, rough: .9, y: .4 });
  print.renderOrder = 2;
  const o = new THREE.Group(), g = new THREE.Group(); g.add(DS.named(print, 'stamp')); o.add(g);
  o.userData.k = { g, print };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.clamp01(ch.on ?? 1), e = Math.min(1, on / .55);
  k.g.visible = on > .02; k.g.scale.setScalar(1 + (1 - DS.ease.out(e)) * .4);
}
