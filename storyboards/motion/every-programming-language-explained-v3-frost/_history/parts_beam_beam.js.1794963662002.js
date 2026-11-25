// The like as a piercing line of light (creator, 2026-11-12: "a piercing line, not this dot"): a thin line in the
// accent colour drawn point to point through the phone's layers (the like button → the SoC → the modem → down to the
// paper), so it passes straight through every layer between, with a bright head where it is being drawn and a soft
// halo the look's bloom gives it. points: [[x, y, z], …] from its place. draw 0 → 1: how much of it is drawn (by
// length); from 0 → 1: where it starts (a tail leaving as the head goes on); head over 0.5: the head shows; quiet 0 → 1:
// it dims to a faint trace once its moment has passed. col: the palette's colour ('signal', the like; 'net', the
// network's teal, as the line to the server). Units: mm.
function build(p) {
  const g = new THREE.Group();
  const pts = (Array.isArray(p.points) && p.points.length > 1 ? p.points : [[0, 0, 0], [0, 0, 10]]).map(q => new THREE.Vector3(+q[0] || 0, +q[1] || 0, +q[2] || 0));
  const w = Number(p.w) || .45, segs = [];
  let L = 0;
  const C = P[p.col] || P.signal, CH = P[(p.col || 'signal') + 'Hot'] || P.signalHot;
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(C), fog: false, transparent: true });
  const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(CH), fog: false, transparent: true, opacity: .28, depthWrite: false });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); geo.translate(0, .5, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    const m = new THREE.Mesh(geo, core), h = new THREE.Mesh(geo, halo);
    for (const [o, r] of [[m, w / 2], [h, w * 1.6]]) { o.position.copy(a); o.quaternion.copy(q); o.scale.set(r, len, r); o.userData.flat = o === h; g.add(o); }
    segs.push({ a, b, len, from: L, m, h, r: w / 2 }); L += len;
  }
  // the head: a small bright bead with a wider soft glow
  // dot (mm, 0 = off): the head drawn as one bright solid dot in the line's colour with a soft halo, big enough to read
  // in a 400 px frame (reviewer, comment 357: the like is one bright coral dot, never a faint smudge)
  const head = new THREE.Group(), dot = Number(p.dot) || 0;
  head.add(new THREE.Mesh(new THREE.SphereGeometry(dot || w * 1.5, 20, 14), new THREE.MeshBasicMaterial({ color: dot ? new THREE.Color(C).lerp(new THREE.Color(CH), .35) : new THREE.Color(CH).lerp(new THREE.Color('#ffffff'), .5), fog: false })));
  const hg = new THREE.Mesh(new THREE.SphereGeometry(dot ? dot * 2 : w * 4, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(C), fog: false, transparent: true, opacity: dot ? .3 : .35, depthWrite: false }));
  hg.userData.flat = true; head.add(hg); g.add(head);
  g.userData = { segs, L, head, core, halo, dot };
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}
function update(g, p, ch) {
  const u = g.userData, d = Math.max(0, Math.min(1, ch.draw ?? 0)) * u.L, f = Math.max(0, Math.min(1, ch.from ?? 0)) * u.L;
  const quiet = Math.max(0, Math.min(1, ch.quiet ?? 0));
  // light casts no shadow (creator, 2026-11-13): kept off every frame, whatever the runtime set after build
  if (!u.noShadow) { u.noShadow = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
  u.core.opacity = 1 - quiet * .8; u.halo.opacity = .28 * (1 - quiet);
  // fully quiet: gone (inside the chip, where it would cross the close-ups as a band)
  g.visible = quiet < .99;
  let tip = null;
  for (const s of u.segs) {
    const s0 = Math.max(s.from, f), s1 = Math.min(s.from + s.len, d), on = s1 > s0 + 1e-4;
    for (const [o, r] of [[s.m, s.r], [s.h, s.r * 3.2]]) {
      o.visible = on; if (!on) continue;
      const k0 = (s0 - s.from) / s.len, k1 = (s1 - s.from) / s.len;
      o.position.copy(s.a).lerp(s.b, k0); o.scale.set(r, Math.max(1e-4, (k1 - k0) * s.len), r);
    }
    if (d > s.from && d <= s.from + s.len + 1e-6) tip = s.a.clone().lerp(s.b, (d - s.from) / s.len);
  }
  if (!tip && d >= u.L && u.segs.length) tip = u.segs[u.segs.length - 1].b.clone();
  u.head.visible = !!tip && d > f && (ch.head ?? 1) > .5 && quiet < .5;
  if (tip) u.head.position.copy(tip);
  // a dot head grows as it leaves and shrinks as its tail catches it: it never pops in or out (comment 357)
  if (u.dot) u.head.scale.setScalar(Math.max(.001, Math.min(1, (d - f) / (u.dot * 3))));
  accent(g, true);
}
