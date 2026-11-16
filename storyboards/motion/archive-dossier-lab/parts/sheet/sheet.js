// A generated sheet lying on the desk (tools/imagegen.ts): paper, a card, a map, a blueprint or a photo print, the
// picture cut out along its own torn edge (its see-through ground is see-through here, and its shadow follows the
// edge). params.img (asset), params.w (mm), params.ratio (the picture's height over its width), params.lift (mm above
// the desk: what lies on what). params.border (mm): a photo print's white border; params.tone 1: the picture as a
// halftone in black and warm white. The words a video shows on it are typed here in code, never generated:
// params.fields [{at: [u, v] (0–1 of the picture, the line's left end and baseline), text, px (capital height, mm),
// face, col}], typed in order by channel type. params.stamp [text, sub, u, v, rotation°, px]: a rubber stamp landing
// on channel stamp. params.clip [u, v, rotation°]: a steel paper clip over its edge. params.pin [u, v]: a push pin.
// Channel in: dropped onto the desk from a little above, turning as it settles.
function halftone(c, img, x, y, w, h, cell) {
  const cw = Math.max(8, Math.round(w / cell)), chh = Math.max(8, Math.round(h / cell));
  const sc = new OffscreenCanvas(cw, chh), sx = sc.getContext('2d', { willReadFrequently: true });
  sx.fillStyle = '#ffffff'; sx.fillRect(0, 0, cw, chh); sx.drawImage(img, 0, 0, cw, chh);
  let px; try { px = sx.getImageData(0, 0, cw, chh).data; } catch { c.drawImage(img, x, y, w, h); return; }
  c.fillStyle = '#efe7d6'; c.fillRect(x, y, w, h); c.fillStyle = '#1f1a16';
  const dx = w / cw, dy = h / chh;
  for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
    const q = (j * cw + i) * 4, l = (.299 * px[q] + .587 * px[q + 1] + .114 * px[q + 2]) / 255, r = Math.sqrt(1 - Math.min(1, l * 1.04)) * .66 * Math.min(dx, dy);
    if (r > .04) { c.beginPath(); c.arc(x + (i + .5) * dx, y + (j + .5) * dy, r, 0, 6.283); c.fill(); }
  }
}
// a rubber stamp: a double frame and its words in red ink, worn (seeded specks where the ink did not take)
function stamp(c, st, W, D, k) {
  const [t1, t2, u, v, deg, px0] = st, px = Number(px0) || 18, face = 'strong';
  const w1 = DS.textWidth(String(t1 || ''), px, { face }), w2 = t2 ? DS.textWidth(String(t2), px, { face }) : 0;
  const bw = Math.max(w1, w2) + px * 1.3, bh = (t2 ? px * 2 + px * .55 : px) + px * 1.1;
  const sc = 1 + (1 - k) * .28, al = Math.min(1, k * 1.6) * .88;
  const kk = 6, cv = new OffscreenCanvas(Math.ceil(bw * kk), Math.ceil(bh * kk));
  const s = cv.getContext('2d'); s.scale(kk, kk); s.fillStyle = s.strokeStyle = '#b5302a'; s.lineJoin = 'round';
  s.lineWidth = px * .13; DS.rr(s, px * .12, px * .12, bw - px * .24, bh - px * .24, px * .22); s.stroke();
  s.lineWidth = px * .05; DS.rr(s, px * .3, px * .3, bw - px * .6, bh - px * .6, px * .14); s.stroke();
  DS.text(s, String(t1 || ''), bw / 2, px * .55 + px, px, { face, align: 'center' });
  if (t2) DS.text(s, String(t2), bw / 2, px * .55 + px * 2.55, px, { face, align: 'center' });
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out';
  const r = DS.rng(DS.seed(String(t1) + t2) * 1000);
  for (let i = 0; i < 900; i++) { s.globalAlpha = .35 + r() * .65; s.beginPath(); s.arc(r() * cv.width, r() * cv.height, (.4 + r() * r() * 3.2) * kk * .25, 0, 6.283); s.fill(); }
  c.save(); c.globalAlpha = al; c.translate(u * W, v * D); c.rotate((Number(deg) || 0) * Math.PI / 180); c.scale(sc, sc);
  c.drawImage(cv, -bw / 2, -bh / 2, bw, bh); c.restore();
}
// a steel paper clip lying along x, its loops across z, about len mm long
function paperClip(len) {
  const L = len, pts = [], arc = (cx, cz, r, a0, a1) => { for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); } };
  pts.push(new THREE.Vector3(L * .38, 0, 0)); arc(L - 4, 4, 4, -Math.PI / 2, Math.PI / 2);
  arc(3.2, 4.8, 3.2, Math.PI / 2, Math.PI * 1.5); arc(L - 8, 3.8, 2.2, -Math.PI / 2, Math.PI / 2);
  pts.push(new THREE.Vector3(L * .32, 0, 6));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, .75, 10, false), new THREE.MeshStandardMaterial({ color: '#b8bcc2', metalness: .9, roughness: .3 }));
  m.castShadow = true; m.position.set(-L / 2, 0, -4); const g = new THREE.Group(); g.add(m); return g;
}
function build(p) {
  const id = String(p.img || ''), w = Number(p.w) || 300, d = w * (Number(p.ratio) || .75), B = Number(p.border) || 0, lift = Number(p.lift) || .6;
  const W = w + 2 * B, D = d + 2 * B, fields = Array.isArray(p.fields) ? p.fields : [], st = Array.isArray(p.stamp) && p.stamp.length ? p.stamp : null;
  const total = fields.reduce((s, f) => s + String(f.text || '').length, 0);
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(W, D, (c, cw, cd, state) => {
    const a = DS.asset(id);
    if (B) { c.fillStyle = '#f2ebdd'; c.fillRect(0, 0, cw, cd); }
    if (a) { if (p.tone) halftone(c, a.img, B, B, w, d, w / 170); else c.drawImage(a.img, B, B, w, d); }
    let left = state?.n ?? 0;
    for (const f of fields) {
      if (left <= 0) break;
      const s = String(f.text || ''), at = f.at || [0, 0];
      DS.text(c, s.slice(0, left), B + at[0] * w, B + at[1] * d, Number(f.px) || 10, { face: f.face || 'code', col: f.col || '#1d1a17', track: f.track ?? 0 });
      left -= s.length;
    }
    if (st && state?.s > 0) stamp(c, st, cw, cd, state.s);
  }, { ppu: Math.min(6, 2600 / Math.max(W, D)), depthWrite: true, rough: .88, state: null });
  print.position.y = 0; print.castShadow = true; print.material.alphaTest = .5; print.material.color.setScalar(Number(p.light) || .86);
  print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .5 });
  body.add(DS.named(print, 'sheet'));
  if (Array.isArray(p.clip) && p.clip.length) {
    const [u, v, deg] = p.clip, cl = paperClip(Math.min(52, Math.max(38, W * .26)));
    cl.position.set(u * W - W / 2, .9, v * D - D / 2); cl.rotation.y = Math.PI / 2 + (Number(deg) || 0) * Math.PI / 180; body.add(DS.named(cl, 'clip'));
  }
  if (Array.isArray(p.pin) && p.pin.length) {
    const pin = new THREE.Group(), head = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6, 4.5, 24), new THREE.MeshStandardMaterial({ color: '#b5302a', roughness: .45 }));
    head.position.y = 3; head.castShadow = true; pin.add(head);
    pin.position.set(p.pin[0] * W - W / 2, 0, p.pin[1] * D - D / 2); body.add(DS.named(pin, 'pin'));
  }
  o.userData.k = { body, print, id, total, lift, st };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1));
  k.body.visible = e > .002;
  k.body.position.y = k.lift + (1 - e) * 70;
  k.body.rotation.y = (1 - e) * .12;
  const s = k.st ? Math.round(DS.clamp01(ch.stamp ?? 1) * 10) / 10 : 0;
  DS.reprint(k.print, { r: DS.ready(k.id), n: Math.round(k.total * DS.clamp01(ch.type ?? 1)), s });
}

