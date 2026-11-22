// Bold condensed capitals on a cut strip of paper (the Vox references' "Cryptocurrency" strips, the sheets' "GET OUT OF
// MEMORY"): the frame's big type. Lying on the floor; a node's at.rx = π/2 hangs it on a wall. params.text, params.px
// (the capitals' height, mm), params.paper and params.ink (colours or roles), params.band (a marker band behind the
// words: a colour, '' for none), params.sub (a small line of capitals over the words), params.logo (an asset before or
// instead of the words), params.strike (1: struck through in salmon marker), params.under (a marker line under the words: a
// colour), params.lift (mm off the ground).
// Channels: on (it slides in from its left, 0 → 1), mark (the band or the strike drawn, 0 → 1).
function build(p) {
  const text = DS.say(String(p.text ?? '')), px = Number(p.px) || 40, face = p.face || 'numeral', sub = p.sub ? DS.say(String(p.sub)) : '', logo = String(p.logo || '');
  const tw = text ? DS.textWidth(text, px, { face, track: .01 }) : 0, lw = logo ? px * (Number(p.logoW) || 3.2) : 0, pad = px * .5;
  const qw = p.quote ? px * .78 : 0, subPx = px * .26, top = sub ? subPx * 2.2 : 0, W = pad * 2 + qw + tw + lw + (text && logo ? px * .4 : 0), H = px * 1.9 + top;
  const draw = (c, w, h, s) => {
    const k = s?.k ?? 1;
    c.fillStyle = DS.color(p.paper || VOX.white); c.fillRect(0, 0, w, h);
    const x0 = pad + qw + lw + (text && logo ? px * .4 : 0), cy = top + (h - top) / 2;
    // opening quote marks in coral (the baked fonts carry none): two dots, each with its tail up to the right
    if (qw) { c.fillStyle = DS.color('coral.500'); for (let i = 0; i < 2; i++) { const qx = pad + px * .14 + i * px * .33, qy = cy - px * .2; c.beginPath(); c.arc(qx, qy, px * .13, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(qx - px * .13, qy); c.quadraticCurveTo(qx - px * .12, qy - px * .34, qx + px * .12, qy - px * .42); c.lineTo(qx + px * .12, qy - px * .3); c.quadraticCurveTo(qx, qy - px * .24, qx + px * .02, qy - px * .1); c.closePath(); c.fill(); } }
    if (p.band && text) {
      const bh = px * 1.36, by = cy - bh / 2, bx = x0 - px * .22, bw = (tw + px * .44) * k;
      c.save(); c.fillStyle = DS.color(p.band); c.globalAlpha = .95; c.beginPath();
      c.moveTo(bx, by + px * .05); c.lineTo(bx + bw, by); c.lineTo(bx + bw - px * .06, by + bh); c.lineTo(bx + px * .04, by + bh - px * .04); c.closePath(); c.fill(); c.restore();
    }
    if (logo) DS.logo(c, logo, pad, top + px * .28, lw, h - top - px * .56, { align: 'left' });
    if (text) DS.text(c, text, x0, cy, px, { face, col: p.ink || 'ink', base: 'middle', track: .01 });
    if (sub) DS.text(c, sub, pad, subPx * 1.75, subPx, { face: 'strong', col: p.subCol || 'inkSoft', base: 'top', track: .12 });
    if (p.under && text && k > 0) {
      c.strokeStyle = DS.color(p.under); c.lineWidth = px * .13; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x0 - px * .05, cy + px * .74); c.quadraticCurveTo(x0 + tw * .5 * k, cy + px * .64, x0 + (tw + px * .1) * k, cy + px * .7); c.stroke();
    }
    if (p.strike && text && k > 0) {
      c.strokeStyle = VOX.salmon; c.lineWidth = px * .11; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x0 - px * .18, cy + px * .16); c.quadraticCurveTo(x0 + tw * .5 * k, cy - px * .02, x0 + (tw + px * .2) * k, cy - px * .2); c.stroke();
    }
    VOX.grain(c, w, h, DS.seed(text + logo) * 1000, Math.min(.5, 2400 / (w * h)));
  };
  const o = new THREE.Group(), piece = VOX.piece(W, H, draw, { lift: Number(p.lift) || 0, ppu: Math.min(14, 3200 / W), color: DS.color(p.paper || VOX.white), state: { k: 1, r: '' } });
  o.add(DS.named(piece, 'strip')); o.userData.k = { piece, W, logo };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.piece.visible = on > .002; k.piece.position.x = -(1 - on) * k.W * .35; k.piece.scale.set(Math.max(.001, on), 1, 1);
  DS.reprint(k.piece.userData.print, { k: Math.round(DS.clamp01(ch.mark ?? 1) * 40) / 40, r: DS.ready(k.logo) });
}
