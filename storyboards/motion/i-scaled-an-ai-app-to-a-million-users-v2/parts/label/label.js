// A label (the sheets' names; the scenes' "10K Users", "Bots", "Allowed", "1M"): words in JetBrains Mono (p.face code;
// strong for Mona bold), lying on the paper reading along x (turn the node to run it along another line), or standing
// up facing +z (p.stand). p.px its capitals' height in mm; p.color its ink; p.align left | center | right. write (0 → 1)
// types it out letter by letter.
function build(p) {
  const s = String(p.text ?? 'Label'), px = Number(p.px) || 16, face = String(p.face || 'code'), col = String(p.color || P.ink), align = String(p.align || 'center');
  const w = textW(s, px, { face }) + px * 1.2, h = px * 2.2, o = new THREE.Group();
  const draw = (c, W, H, st) => { const n = Math.round(st.write * s.length); write(c, s.slice(0, n), align === 'left' ? px * .6 : align === 'right' ? W - px * .6 : (W - textW(s, px, { face })) / 2, H / 2, px, { col, face }); };
  const d = p.stand ? decalFront(w, h, draw, { ppu: 10, lit: false, state: { write: 1 } }) : decal(w, h, draw, { ppu: 10, state: { write: 1 } });
  if (!p.stand) { const dx = align === 'left' ? w / 2 - px * .6 : align === 'right' ? -(w / 2 - px * .6) : 0; d.position.x = dx; }
  else d.position.y -= px * .6;
  d.material.depthTest = !p.stand;
  // p.tilt (degrees): a standing label leans back to face a camera looking down that much (turn the node to its yaw)
  const g = new THREE.Group(); g.add(d); if (p.stand && Number(p.tilt)) g.rotation.x = -Number(p.tilt) * Math.PI / 180;
  o.add(g); o.userData.k = { d };
  return o;
}
function update(o, p, ch) { redecal(o.userData.k.d, { write: Math.round(clamp01(ch.write ?? 1) * 80) / 80 }); }
