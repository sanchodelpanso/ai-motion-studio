// Little laptops, each the memory of one 16 GB laptop (hbm): a row (params.layout 'row', params.cols across) or a field
// that fills row after row ('field', params.cols × as many rows as it needs); params.pitch apart, each params.w wide.
// Channel n: how many stand (the next one rising into place); fade: the last ones fade to outlines (fewer-pcs), as a
// count from the end.
function build(p) {
  const max = Math.max(1, Number(p.max) || 18), cols = Number(p.cols) || 18, pitch = Number(p.pitch) || 46, w = Number(p.w) || 36, o = new THREE.Group();
  const d = w * .68, t = w * .05;
  const baseG = DS.shared(`lapBase${w}`, () => new ADD.RoundedBoxGeometry(w, t, d, 1, t * .3).translate(0, t / 2, 0));
  const lidG = DS.shared(`lapLid${w}`, () => { const g = new ADD.RoundedBoxGeometry(w, t * .7, d * .95, 1, t * .25); g.translate(0, 0, -d * .475); g.rotateX(-1.95 + Math.PI); g.translate(0, t, -d / 2); return g; });
  const scrG = DS.shared(`lapScr${w}`, () => { const g = new THREE.PlaneGeometry(w * .9, d * .84); g.rotateX(-Math.PI / 2); g.translate(0, t * .37, -d * .475); g.rotateX(-1.95 + Math.PI); g.translate(0, t, -d / 2); return g; });
  const mk = (geo, look) => { const m = new THREE.InstancedMesh(geo, typeof look === 'string' ? DS.mat(look) : look, max); m.castShadow = true; m.receiveShadow = true; m.count = 0; o.add(m); return m; };
  // (2026-11-16) aluminium, as sheet B2's laptop, the screens dark with a faint cobalt light
  const base = mk(baseG, 'alu'), lid = mk(lidG, 'alu'), scr = mk(scrG, new THREE.MeshStandardMaterial({ color: '#15181d', roughness: .2, metalness: .1, emissive: '#2b4699', emissiveIntensity: .12 }));
  o.userData.k = { base, lid, scr, max, cols, pitch, seen: '' };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = Math.max(0, Math.min(k.max, ch.n ?? k.max)), fade = Math.max(0, ch.fade ?? 0), key = `${n.toFixed(2)}|${fade.toFixed(2)}`;
  if (k.seen === key) return; k.seen = key;
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); let c = 0;
  const whole = Math.ceil(n);
  for (let i = 0; i < whole; i++) {
    const f = DS.clamp01(n - i), gone = DS.clamp01(fade - (whole - 1 - i)); if (gone >= 1) continue;
    const col = i % k.cols, row = Math.floor(i / k.cols), e = DS.ease.out(f), sc = Math.max(.001, e * (1 - gone * .9));
    m.compose(v.set(col * k.pitch, (1 - e) * 30, row * k.pitch), q, s.set(sc, sc, sc));
    k.base.setMatrixAt(c, m); k.lid.setMatrixAt(c, m); k.scr.setMatrixAt(c, m); c++;
  }
  for (const im of [k.base, k.lid, k.scr]) { im.count = c; im.instanceMatrix.needsUpdate = true; }
}
