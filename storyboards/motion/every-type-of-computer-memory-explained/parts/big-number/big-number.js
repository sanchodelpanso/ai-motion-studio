// A very large number in the creator's reference titles' type (thin, wide-set capitals): params.size mm high in a thin
// dark ink, standing upright on the paper like letters cut free of a sheet and turned to the camera (params.yaw,
// degrees), or with params.flat lying printed in the paper. Drawn in by the node's opacity; type as outlines (the kit's
// drawText, face wide).
function build(p) {
  const o = new THREE.Group(), text = String(p.text ?? ''), size = p.size ?? 260;
  const F = glyphFace('wide'), em = size / (F ? F.cap / F.upm : .7), track = size * .08;
  const w = textWidth(text, em, 'wide', track) + size * .6, d = size * 1.6;
  const draw = (x, W, D) => { x.fillStyle = p.col || 'rgba(46,42,37,.9)'; drawText(x, text, W / 2, D / 2, em, 'wide', { align: 'center', mid: true, track }); };
  const ppu = Math.min(2.4, 2800 / w);
  if (p.flat) { const pr = named(print(w, d, draw, { ppu, y: .3, rough: .9 }), 'number'); pr.rotation.z = (p.yaw ?? 40) * Math.PI / 180; o.add(pr); return o; }
  const g = named(new THREE.Group(), 'number'); g.rotation.y = (p.yaw ?? 0) * Math.PI / 180; o.add(g);
  const pr = printFront(w, d, draw, { ppu, rough: .9 }); pr.position.y = d / 2 - size * .3; pr.castShadow = true; g.add(pr);
  return o;
}
