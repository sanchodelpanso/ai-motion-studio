// A very large number in the creator's reference titles' type (thin, wide-set capitals): params.size mm high in a thin
// dark ink, standing upright on the paper like letters cut free of a sheet and turned to the camera (params.yaw,
// degrees), or with params.flat lying printed in the paper. Drawn in by the node's opacity; type as outlines (the kit's
// drawText, face wide).
// the text centred at (cx, y), character by character, each comma drawn with a long tail (the face's own comma is a stub
// that reads as a full stop at a distance: thousands must read as commas)
function drawNumber(x, text, cx, y, em, track) {
  const F = glyphFace('wide'); if (!F) return;
  const s = em / F.upm, by = y + F.cap * s / 2;
  let u = cx - textWidth(text, em, 'wide', track) / 2;
  for (const ch of text) {
    const adv = textWidth(ch, em, 'wide', 0);
    if (ch === ',') {
      x.save(); x.translate(u, by); x.scale(s, -s); x.beginPath();
      x.moveTo(86, 100); x.lineTo(182, 100); x.lineTo(182, 10); x.quadraticCurveTo(170, -150, 60, -270);
      x.lineTo(30, -250); x.quadraticCurveTo(110, -130, 118, 0); x.lineTo(86, 0); x.closePath(); x.fill(); x.restore();
    } else drawText(x, ch, u, y, em, 'wide', { mid: true });
    u += adv + track;
  }
}
function build(p) {
  const o = new THREE.Group(), text = String(p.text ?? ''), size = p.size ?? 260;
  const F = glyphFace('wide'), em = size / (F ? F.cap / F.upm : .7), track = size * .08;
  const w = textWidth(text, em, 'wide', track) + size * .6, d = size * 1.6;
  const draw = (x, W, D) => { x.fillStyle = p.col || 'rgba(46,42,37,.9)'; drawNumber(x, text, W / 2, D / 2, em, track); };
  const ppu = Math.min(2.4, 2800 / w);
  if (p.flat) { const pr = named(print(w, d, draw, { ppu, y: .3, rough: .9 }), 'number'); pr.rotation.z = (p.yaw ?? 40) * Math.PI / 180; o.add(pr); return o; }
  const g = named(new THREE.Group(), 'number'); g.rotation.y = (p.yaw ?? 0) * Math.PI / 180; o.add(g);
  const pr = printFront(w, d, draw, { ppu, rough: .9 }); pr.position.y = d / 2 + size * .05; pr.castShadow = true; g.add(pr);   // the baseline lifted off the paper, so the commas' tails show
  return o;
}
