// CI/CD Pipeline (sheet 03): a rail lying on the paper running back to the right, coral at its start and teal after, the
// stages printed along it (p.stages: Build · Test · Canary), a check tile standing over each stage, and a coral diamond
// sign with a git branch on a post at its start. run (0 → n) the stages pass one by one (their ticks light teal);
// fail (0 → n) the stage that breaks (its tile coral, a cross); sign (0 → 1) the sign lights.
function build(p) {
  const stages = Array.isArray(p.stages) && p.stages.length ? p.stages : ['Build', 'Test', 'Canary'], n = stages.length, step = 70, L = n * step + 70, o = new THREE.Group();
  // the rail runs along -z (up to the right on the screen) from the sign
  const rail = new THREE.Group(); rail.name = 'pipeline-rail';
  const segs = [[P.coral, 0, 70]]; for (let i = 0; i < n; i++) segs.push([i % 2 ? P.tealSoft : P.teal, 70 + i * step, 70 + (i + 1) * step]);
  segs.forEach(([c, a, b2], i) => { const sg = slab(30, 9, b2 - a - 1.5, mat(c), { r: i === 0 ? 6 : 2, b: 2.6, bb: 1.4 }); sg.position.z = -(a + b2) / 2; rail.add(sg); });
  const words = decal(L, 26, (c, W, H) => { stages.forEach((s, i) => write(c, s, 70 + i * step + step * .5, H / 2, 8, { align: 'center', col: P.ink })); }, { y: 0 });
  words.rotation.y = Math.PI / 2; words.position.set(30, 0, -L / 2); rail.add(words);
  o.add(rail);
  // a check tile over each stage, standing on a small foot
  const tiles = [];
  stages.forEach((s, i) => {
    const g = new THREE.Group(); g.name = `pipeline-stage-${i + 1}`;
    const m = mat(P.teal, { own: true });
    const tile = plate([[-17, 0], [17, 0], [17, 34], [-17, 34]], 7, m, { r: 5, b: 2 }); tile.position.y = 14; g.add(tile);
    const foot = slab(14, 14, 7, mat(P.clayDeep), { r: 2, b: 1.4, bb: 1 }); g.add(foot);
    const face = decalFront(28, 28, (c, W, H, st) => icon(c, st.fail ? 'cross' : 'check', 2, 2, W - 4, { col: '#f6f2e8', w: 2.6 }), { y: 17, z: 3.6, state: { fail: 0 } });
    g.add(face);
    g.position.set(0, 9, -(70 + i * step + step * .5)); g.rotation.y = Math.PI / 4; o.add(g); tiles.push({ g, m, face });
  });
  // the sign: a coral diamond on a post with a round base, a git branch on it
  const sign = new THREE.Group(); sign.name = 'pipeline-sign';
  const base = disc(26, 9, mat(P.clay), { b: 3, bb: 2 }); sign.add(base);
  sign.add(rod([0, 9, 0], [0, 92, 0], 3, mat(P.clayDeep)));
  const sm = mat(P.coral, { own: true }); const dia = plate([[0, -32], [32, 0], [0, 32], [-32, 0]], 7, sm, { r: 5, b: 2 }); dia.position.y = 104; sign.add(dia);
  const br = decalFront(30, 30, (c, W, H) => icon(c, 'branch', 1, 1, W - 2, { col: '#f8efe8', fill: P.coral, w: 2 }), { y: 89, z: 3.6 }); sign.add(br);
  sign.position.set(0, 0, 14); sign.rotation.y = Math.PI / 4; o.add(sign);
  o.userData.k = { tiles, sm }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, run = ch.run ?? k.tiles.length, fail = Math.round(ch.fail ?? 0), sg = clamp01(ch.sign ?? 0);
  k.tiles.forEach((t, i) => {
    const on = clamp01(run - i), bad = fail === i + 1;
    t.m.color.set(bad ? P.coral : P.clay).lerp(new THREE.Color(bad ? P.coral : P.teal), bad ? 1 : on);
    t.m.emissive.set(bad ? P.coralGlow : P.tealGlow); t.m.emissiveIntensity = bad ? .3 : on * .15;
    redecal(t.face, { fail: bad ? 1 : 0 });
  });
  k.sm.emissive.set(P.coralGlow); k.sm.emissiveIntensity = sg * .35;
}
