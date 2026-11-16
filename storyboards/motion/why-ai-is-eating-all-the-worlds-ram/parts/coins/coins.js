// Gold coins, the video's money (sheet B, panels 3–4): 40 mm across, 3.4 thick, a reeded edge and an embossed $ on
// each face. params.layout 'stack' (one on another, a little uneven) or 'row' (lying side by side along x, params.gapX
// apart); params.max how many it can hold. Channel n: how many coins (between whole numbers the next one drops onto the
// stack, or slides into the row). Channel out: the last params.outN coins of the row slide away along +z and go, 0 → 1.
function __coinTex() {
  return DS.shared('coinTex', () => {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
    x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, N, N);
    x.strokeStyle = '#b0b0b0'; x.lineWidth = N * .025; x.beginPath(); x.arc(N / 2, N / 2, N * .44, 0, 6.283); x.stroke();
    x.fillStyle = '#c8c8c8'; x.font = `800 ${N * .56}px "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', N / 2, N * .53);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
  });
}
function __edgeTex() {
  return DS.shared('coinEdge', () => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 8; const x = cv.getContext('2d');
    for (let i = 0; i < 512; i += 4) { x.fillStyle = '#9a9a9a'; x.fillRect(i, 0, 2, 8); x.fillStyle = '#5a5a5a'; x.fillRect(i + 2, 0, 2, 8); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
  });
}
function build(p) {
  const max = Math.max(1, Number(p.max) || 40), o = new THREE.Group(), R = 20, H = 3.4;
  const geo = DS.shared('coinGeo', () => new THREE.CylinderGeometry(R, R, H, 64, 1).translate(0, H / 2, 0));
  const base = DS.color('money');
  const side = new THREE.MeshStandardMaterial({ color: base, metalness: .95, roughness: .22, bumpMap: __edgeTex(), bumpScale: 1.1, envMapIntensity: 1.5 });
  const face = new THREE.MeshStandardMaterial({ color: base, metalness: .95, roughness: .16, bumpMap: __coinTex(), bumpScale: 1.6, envMapIntensity: 1.5 });
  const im = new THREE.InstancedMesh(geo, [side, face, face], max); im.castShadow = true; im.receiveShadow = true; im.count = 0;
  o.add(DS.named(im, 'coins'));
  const one = new THREE.Mesh(geo, [side, face, face]); one.castShadow = true; one.visible = false; o.add(DS.named(one, 'coin-dropping'));
  o.userData.k = { im, one, max, H, layout: p.layout === 'row' ? 'row' : 'stack', gapX: Number(p.gapX) || 46, outN: Number(p.outN) || 2, seen: '' };
  return o;
}
function place(k, i, out) {
  const r = DS.rng(100 + i);
  if (k.layout === 'row') return [i * k.gapX + (r() - .5) * 2, 0, (r() - .5) * 2 + out * 220, r() * 6.283];
  return [(r() - .5) * 2.4, i * (k.H + .05), (r() - .5) * 2.4, r() * 6.283];
}
function update(o, p, ch) {
  const k = o.userData.k, n = Math.max(0, Math.min(k.max, ch.n ?? 0)), whole = Math.floor(n), f = n - whole, out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  const key = `${whole}|${out.toFixed(3)}`;
  if (k.seen !== key) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    let shown = 0;
    for (let i = 0; i < whole; i++) {
      const leaving = k.layout === 'row' && i >= whole - k.outN ? out : 0;
      if (leaving >= .999) continue;
      const [x, y, z, a] = place(k, i, leaving);
      k.im.setMatrixAt(shown++, m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, a, 0)), s.setScalar(1 - leaving * .3)));
      s.setScalar(1);
    }
    k.im.count = shown; k.im.instanceMatrix.needsUpdate = true; k.seen = key;
  }
  k.one.visible = f > .001 && whole < k.max;
  if (k.one.visible) {
    const [x, y, z, a] = place(k, whole, 0), e = f * f;
    if (k.layout === 'row') k.one.position.set(x, 0, z - (1 - DS.ease.out(f)) * 160);
    else k.one.position.set(x, y + (1 - e) * 140, z);
    k.one.rotation.set(k.layout === 'row' ? 0 : (1 - f) * .5, a, 0);
  }
}
