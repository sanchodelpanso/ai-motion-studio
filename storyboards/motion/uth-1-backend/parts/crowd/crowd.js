// Many of one small thing (a Blender model drawn many times, p.src; p.n of them), each with the look's print on it
// (p.print request: a request card lying, its print on top; slip: a job slip standing, its print on its front; none).
// p.mode says how they stand and move:
//   wall    standing in rows behind the node's place (p.cols a row, p.w wide, rows p.gap apart); in (0 → 1) they land in one wave
//   river   lying, running along +x in p.lanes lanes over p.w (p.d across); flow (mm) moves them at a constant speed; in how many
//   radial  lying round the node's place: in (0 → 1) they come in from p.r1 to p.r0 (+ p.band), out (0 → 1) they leave again
//   hall    standing on a floor p.w × p.d (p.y its height), facing p.face (radians): fill (0 → 1) how many are inside; flow (mm) they cross it along +x
//   queue   standing one behind another along +x, p.gap apart, the head at +p.w / 2: in how many; flow marches them to the head
function build(p) {
  const n = Number(p.n) || 60, r = rng((Number(p.seed) || 1) * 97), k = { n, q: new THREE.Object3D(), ims: [], seeds: Array.from({ length: n }, () => [r(), r(), r(), r(), r()]) };
  const stand = p.print === 'slip';
  const g = instanced(String(p.src), n, (im) => {
    k.ims.push(im);
    if (p.print === 'none') return;
    const tex = shared('crowd-' + p.print, () => {
      const cv = document.createElement('canvas'); cv.width = 198; cv.height = stand ? 256 : 258; const c = cv.getContext('2d'); c.scale(2, 2);
      if (stand) { c.fillStyle = P.inkSoft; c.fillRect(8, 12, 30, 5); c.fillStyle = P.tealSoft; c.fillRect(8, 26, 60, 5); c.fillStyle = P.gridMajor; c.fillRect(8, 38, 46, 5); c.fillRect(8, 50, 54, 5); }
      else { write(c, 'REQUEST', 9, 15, 8.2, { col: P.inkSoft }); c.fillStyle = P.tealSoft; c.fillRect(9, 34, 58, 5.2); c.fillRect(9, 47, 40, 5.2); c.fillStyle = P.gridMajor; c.fillRect(9, 60, 49, 5.2); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    });
    const pg = stand ? new THREE.PlaneGeometry(62, 80).translate(0, 44, 2.9) : new THREE.PlaneGeometry(99, 129).rotateX(-Math.PI / 2).translate(0, 12.3, 0);
    const pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .9, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n);
    pm.customDepthMaterial = __noShadow; pm.castShadow = false; pm.receiveShadow = true; pm.frustumCulled = false; pm.userData.flat = true; pm.userData.noInk = true; pm.renderOrder = 1; g.add(pm); k.ims.push(pm);
  });
  g.name = 'crowd'; g.userData.k = k; return g;
}
function update(g, p, ch, x) {
  const k = g.userData.k; if (!k.ims.length) return;
  const q = k.q, n = k.n, mode = String(p.mode || 'river'), IN = clamp01(ch.in), W = Number(p.w) || 600, D = Number(p.d) || 300, S = Number(p.sc) || 1, flow = ch.flow || 0;
  for (let i = 0; i < n; i++) {
    const d = k.seeds[i]; let sc = S; q.rotation.set(0, 0, 0);
    if (mode === 'wall') {
      const cols = Number(p.cols) || 10, row = Math.floor(i / cols), col = i % cols, t = snap(clamp01(IN * 1.7 - (col / cols) * .3 - row * .1 - d[0] * .2));
      q.position.set((col - (cols - 1) / 2) * (W / cols) + (row % 2) * W / cols * .42, 67.5 * S + (1 - t) * 240, -row * (Number(p.gap) || 34)); q.rotation.x = Math.PI / 2 - .13; sc = t > .01 ? S : 0;
    } else if (mode === 'river') {
      const lanes = Number(p.lanes) || 3, lane = i % lanes, per = Math.ceil(n / lanes), s = (((Math.floor(i / lanes) + d[0] * .3 + lane * .37) / per + flow / W) % 1 + 1) % 1;
      q.position.set(-W / 2 + s * W, 0, (lane - (lanes - 1) / 2) * (D / lanes) + (d[1] - .5) * 10); q.rotation.y = (Number(p.face) || 0) + (d[2] - .5) * .1; sc = S * Math.min(1, s / .05, (1 - s) / .05) * (d[3] < IN ? 1 : 0);
    } else if (mode === 'radial') {
      const a = (i + d[0] * .7) / n * 6.2832, r0 = Number(p.r0) || 200, r1 = Number(p.r1) || 620, t = eio(clamp01(IN * 1.5 - d[1] * .5)), o = eio(clamp01((ch.out || 0) * 1.5 - d[2] * .5));
      const rr = r1 + (r0 + d[3] * (Number(p.band) || 120) - r1) * t + (r1 * 1.3 - r0) * o;
      q.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr * .8); q.rotation.y = -a + Math.PI / 2 + (d[4] - .5) * .3; sc = S * Math.min(1, t * 4) * (1 - o * o);
    } else if (mode === 'hall') {
      const s = ((d[0] + flow / W) % 1 + 1) % 1;
      q.position.set(-W / 2 + s * W, Number(p.y) || 12, (d[1] - .5) * D); q.rotation.y = (Number(p.face) || 0) + (d[2] - .5) * .7; sc = S * snap(clamp01((clamp01(ch.fill) * 1.06 - d[3]) * 14)) * Math.min(1, s / .03, (1 - s) / .03);
    } else {
      const gap = Number(p.gap) || 22, ph = ((flow % gap) + gap) % gap, shown = IN * n;
      q.position.set(W / 2 - i * gap + ph, (Number(p.y) || 12) + (i === 0 ? ph / gap * 46 : 0), 0); q.rotation.y = (p.face === undefined || p.face === '' ? Math.PI / 2 : Number(p.face)) + (d[2] - .5) * .12;
      sc = S * clamp01(shown - i) * (i === 0 ? 1 - ph / gap : 1) * (flow > 0 && i === Math.ceil(shown) - 1 && i > 0 ? clamp01(ph / gap * 2.5) : 1);   // the head is lifted out; the last one joins
    }
    q.scale.setScalar(Math.max(1e-4, sc)); q.updateMatrix(); for (const im of k.ims) im.setMatrixAt(i, q.matrix);
  }
  for (const im of k.ims) im.instanceMatrix.needsUpdate = true;
}
