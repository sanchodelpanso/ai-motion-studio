// A job ticket (2026-11-26, the creator's picture 18-message-queue-stage3: mustard tickets with typed lines riding the
// belt): a small mustard clay tile pressed by hand, a few dark typed lines on its top. params.w, params.d, params.h
// (mm), params.lines (its words; none: three plain rules), params.color. Channel hot (0 → 1): it flushes red (a job
// that waited too long).
function build(p) {
  const W = Number(p.w) || 84, D = Number(p.d) || 56, H = Number(p.h) || 12, col = String(p.color || '#dba33a'), lines = Array.isArray(p.lines) ? p.lines.map(String) : [];
  const body = DS.box(W, H, D, col, { bevel: 3 }); body.geometry = COL.clayBox(W, H, D, 3.5, { seed: DS.seed(lines.join('') + W) + 5, top: .3, lean: .01, amt: .04, seg: 10 });
  body.material = COL.press(body.material.clone(), .4); body.castShadow = true; body.receiveShadow = true;
  const draw = (c, w, h) => {
    c.clearRect(0, 0, w, h);
    if (lines.length) lines.forEach((t, i) => { const px = Math.min(h * .8 / lines.length / 1.15, (w * .86) / Math.max(1, DS.textWidth(t, 1, { face: 'code' }))); DS.text(c, t, w * .07, h * (.5 + (i - (lines.length - 1) / 2) * .29), px, { face: 'code', col: 'rgba(60,44,18,.92)', base: 'middle' }); });
    else { c.strokeStyle = 'rgba(70,52,22,.75)'; c.lineWidth = Math.max(1.1, h * .045); c.setLineDash([h * .09, h * .05]); [.3, .52, .74].forEach((y, i) => { c.beginPath(); c.moveTo(w * .1, h * y); c.lineTo(w * (i === 2 ? .62 : .9), h * y); c.stroke(); }); c.setLineDash([]); }
  };
  const print = DS.print(W * .92, D * .9, draw, { ppu: 9, lit: true, rough: .95, y: H + .15 });
  const sh = COL.softShadow(W, D, { alpha: .5, blur: 3.5, off: 4.5 });
  const o = new THREE.Group(); o.add(DS.named(sh, 'ticket-shadow')); o.add(DS.named(body, 'ticket')); o.add(DS.named(print, 'ticket-print'));
  o.userData.k = { sh, mat: body.material, a: new THREE.Color(col), b: new THREE.Color('#c7432e') };
  return o;
}
function update(o, p, ch) { const k = o.userData.k; COL.keepOnDesk(k.sh, o); k.mat.color.copy(k.a).lerp(k.b, DS.clamp01(ch.hot ?? 0)); }
