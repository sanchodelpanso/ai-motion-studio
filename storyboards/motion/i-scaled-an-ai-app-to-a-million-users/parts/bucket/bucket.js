// A concrete bucket (the style frame's OBJECT STORAGE): tapered, open at the top, matte grey concrete with a thick rim
// and a darker inside. params.r (top radius, mm), params.h (mm). Channel fill (0 → 1): photo prints show inside.
function build(p) {
  // (style-rules.md) the frame's bucket: short, flared, a thick rim
  const r = Number(p.r) || 62, h = Number(p.h) || 82, rb = r * .7, wall = 11;
  const mat = COL.press(DS.mat('#b9b8b3').clone()); mat.emissive = new THREE.Color('#b9b8b3'); mat.emissiveIntensity = .22; mat.side = THREE.DoubleSide;
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(rb, 0), new THREE.Vector2(r, h), new THREE.Vector2(r - wall, h), new THREE.Vector2(rb - wall, wall), new THREE.Vector2(0, wall)];
  // (2026-11-19, the creator) pressed by hand: the walls cut into rings so they can wobble, then pushed sideways
  const dense = []; pts.forEach((q, i) => { dense.push(q); const nx = pts[i + 1]; if (nx && Math.abs(nx.y - q.y) > 20) for (let k = 1; k < 8; k++) dense.push(new THREE.Vector2(q.x + (nx.x - q.x) * k / 8, q.y + (nx.y - q.y) * k / 8)); });
  const body = new THREE.Mesh(COL.handmade(COL.latheUV(new THREE.LatheGeometry(dense, 72), r, 2 * h), 2 * r, { mode: 'radial', seed: 14, amt: .045 }), mat); body.castShadow = true; body.receiveShadow = true;
  const inside = new THREE.Mesh(new THREE.CircleGeometry(rb - wall, 40).rotateX(-Math.PI / 2).translate(0, wall + .2, 0), DS.mat('#8f8e89'));
  const prints = DS.print((r - wall) * 1.7, (r - wall) * 1.7, (c, w, h2, s) => {
    c.clearRect(0, 0, w, h2); const f = s?.fill ?? 0; if (f <= 0) return;
    const R = DS.rng(4); for (let i = 0; i < 4; i++) { c.save(); c.translate(w / 2 + (R() - .5) * w * .3, h2 / 2 + (R() - .5) * h2 * .3); c.rotate((R() - .5) * 1.2); c.globalAlpha = f; c.fillStyle = '#f4f1ea'; c.fillRect(-w * .26, -h2 * .2, w * .52, h2 * .4); c.fillStyle = ['#6f6a64', '#8a7f8c', '#5d6b74', '#7a7064'][i]; c.fillRect(-w * .23, -h2 * .17, w * .46, h2 * .34); c.restore(); }
  }, { ppu: 4, y: h * .62, state: { fill: 0 } });
  prints.renderOrder = 2;
  const o = new THREE.Group(); o.add(DS.named(body, 'bucket')); o.add(DS.named(inside, 'bucket-in')); o.add(DS.named(prints, 'prints'));
  o.userData.k = { print: prints };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { fill: Math.round(DS.clamp01(ch.fill ?? 0) * 10) / 10 }); }
