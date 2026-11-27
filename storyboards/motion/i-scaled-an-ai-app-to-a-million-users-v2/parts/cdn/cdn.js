// CDN Edge Node (sheet 02): a porcelain dome on a round base, a globe's lines drawn on it. glow (0 → 1) lights it from
// inside; pulse (0 → 1, loops) a ring of light runs out from it across the paper (an answer sent from the edge).
function build(p) {
  const r = Number(p.r) || 88, o = new THREE.Group();
  const base = disc(r * 1.16, 9, mat(P.clay), { b: 3.5, bb: 2.4, seg: 96 }); o.add(base); const step = disc(r * 1.05, 7, mat(P.clay), { b: 2.6, bb: 1, seg: 96 }); step.position.y = 8; o.add(step);
  const dm = mat(P.clay, { own: true });
  const dome = named(new THREE.Mesh(new THREE.SphereGeometry(r, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), dm), 'cdn-dome'); dome.position.y = 14; o.add(dome);
  // its lines: meridians and two parallels, drawn as ink on it
  const lines = []; const seg = 64;
  for (let m = 0; m < 6; m++) { const a = m / 6 * Math.PI + Math.PI / 12; for (let i = 0; i < seg; i++) { const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI; const P0 = [Math.cos(t0) * Math.cos(a), Math.sin(t0), Math.cos(t0) * Math.sin(a)], P1 = [Math.cos(t1) * Math.cos(a), Math.sin(t1), Math.cos(t1) * Math.sin(a)]; if (P0[1] < 0 || P1[1] < 0) continue; lines.push(...P0.map((v, j) => v * (r + .5) + (j === 1 ? 14 : 0)), ...P1.map((v, j) => v * (r + .5) + (j === 1 ? 14 : 0))); } }
  for (const el of [.4, .82, 1.2]) { const rr = Math.cos(el) * (r + .5), y = Math.sin(el) * (r + .5) + 14; for (let i = 0; i < seg * 2; i++) { const a0 = i / (seg * 2) * Math.PI * 2, a1 = (i + 1) / (seg * 2) * Math.PI * 2; lines.push(Math.cos(a0) * rr, y, Math.sin(a0) * rr, Math.cos(a1) * rr, y, Math.sin(a1) * rr); } }
  const ink = edgeLines(lines, { w: 1.1, col: P.inkSoft }); o.add(ink);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: P.tealGlow, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  ring.userData.noInk = true; ring.userData.flat = true; ring.position.y = .3; o.add(ring);
  const halo = glow('#fff2d8', r * 3, 0); halo.position.y = r * .6; o.add(halo);
  o.userData.k = { dm, ring, halo, r }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, gl = clamp01(ch.glow ?? 0), pu = ch.pulse ?? 0, f = pu - Math.floor(pu);
  k.dm.emissive.set('#fff1d6'); k.dm.emissiveIntensity = gl * .25; k.halo.material.opacity = gl * .4; k.halo.visible = gl > .01;
  const on = pu > 0; k.ring.visible = on; const s = k.r * (1.2 + f * 3.2); k.ring.scale.set(s, 1, s); k.ring.material.opacity = on ? (1 - f) * .6 : 0;
}
