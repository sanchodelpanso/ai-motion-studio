// Gold coins, the video's money (sheet B, panels 3–4; rebuilt 2026-11-16 to the sheet's coins): 40 mm across, 4.1
// thick, a raised rim round a recessed field struck with a bold $ inside a beaded ring, a reeded edge (real grooves),
// satin gold. params.layout 'stack' (one on another, a little uneven) or 'row' (lying side by side along x,
// params.gapX apart); params.max how many it can hold. Channel n: how many coins (between whole numbers the next one
// drops onto the stack, or slides into the row). Channel out: the last params.outN coins of the row slide away along +z
// and go, 0 → 1.
// (2026-11-16, sheets B3/B4 "as close to image as possible") chunkier, a pillowed edge, satin ochre gold, a stack that
// leans a little coin to coin
const R = 20, H = 4.1;
// the relief struck on both faces, as a height map: the $ (the system's own outlines), a beaded ring, a fine line ring
function __relief() {
  return DS.shared('coinRelief3', () => {
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), C = N / 2;
    x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, N, N);
    x.save(); x.filter = 'blur(2.2px)';
    x.strokeStyle = '#9a9a9a'; x.lineWidth = N * .012; x.beginPath(); x.arc(C, C, N * .385, 0, 6.283); x.stroke();
    for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283, g = x.createRadialGradient(C + Math.cos(a) * N * .425, C + Math.sin(a) * N * .425, 0, C + Math.cos(a) * N * .425, C + Math.sin(a) * N * .425, N * .016); g.addColorStop(0, '#d8d8d8'); g.addColorStop(1, 'rgba(90,90,90,0)'); x.fillStyle = g; x.beginPath(); x.arc(C + Math.cos(a) * N * .425, C + Math.sin(a) * N * .425, N * .016, 0, 6.283); x.fill(); }
    x.restore();
    // the $: a soft dome under crisp edges (a struck figure: rounded, raised)
    x.save(); x.filter = 'blur(6px)'; x.scale(N / 100, N / 100); DS.text(x, '$', 50, 51, 58, { face: 'numeral', col: '#b8b8b8', align: 'center', base: 'middle' }); x.restore();
    x.save(); x.filter = 'blur(1.4px)'; x.scale(N / 100, N / 100); DS.text(x, '$', 50, 51, 55, { face: 'numeral', col: '#ececec', align: 'center', base: 'middle' }); x.restore();
    // (sheet B3) a struck coin's sandy grain over the field
    const r = DS.rng(21);
    for (let i = 0; i < 9000; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; x.fillRect(r() * N, r() * N, 2, 2); }
    // small stars either side of the $
    x.save(); x.filter = 'blur(1.4px)'; x.fillStyle = '#c8c8c8';
    for (const s of [-1, 1]) { const cx = C + s * N * .27, cy = C, rr = N * .028; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr * .45 : rr; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); }
    x.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
  });
}
// one coin: the reeded edge band (group 0) and both faces with their rims (group 1), its foot on y = 0
function __coinGeo() {
  return DS.shared('coinGeo5', () => {
    const pos = [], nor = [], uv = [], idx = [], groups = [];
    const add = (p, n, t) => { pos.push(...p); nor.push(...n); uv.push(...t); return pos.length / 3 - 1; };
    // the edge: 240 columns, every other one set in (the reeding), smooth across a groove
    const EN = 240, e0 = idx.length, yb = .75, yt = H - .75;
    for (let i = 0; i <= EN; i++) {
      const a = i / EN * Math.PI * 2, r = i % 2 ? R - .32 : R, c = Math.cos(a), s = Math.sin(a);
      add([c * r, yb, s * r], [c, 0, s], [i / EN * 40, 0]); add([c * r, yt, s * r], [c, 0, s], [i / EN * 40, 1]);
    }
    for (let i = 0; i < EN; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    groups.push([e0, idx.length - e0, 0]);
    // each face: a lathe of its profile (radius, height above the face plane) with planar uvs; normals from the profile
    const f0 = idx.length, SEG = 72;
    const prof = [[0, -.38], [R - 2.5, -.38], [R - 2.1, 0], [R - .9, 0], [R - .3, -.25], [R, -.75]];
    for (const side of [1, -1]) {
      const base = pos.length / 3, y0 = side > 0 ? H : 0;
      for (let j = 0; j < prof.length; j++) {
        const [r, h] = prof[j], [r2, h2] = prof[Math.min(prof.length - 1, j + 1)], [r1, h1] = prof[Math.max(0, j - 1)];
        // the profile's normal (in r, y), facing out of the face
        let nr = -(h2 - h1), ny = (r2 - r1); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
        if (j === 0) { nr = 0; ny = 1; }
        for (let i = 0; i <= SEG; i++) {
          const a = i / SEG * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
          add([c * r, y0 + side * h, s * r], [c * nr, side * ny, s * nr], [.5 + c * r / (2 * R), .5 + (side > 0 ? -s : s) * r / (2 * R)]);
        }
      }
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < SEG; i++) {
        const a = base + j * (SEG + 1) + i, b = a + SEG + 1;
        if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    groups.push([f0, idx.length - f0, 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); for (const [s, c, m] of groups) g.addGroup(s, c, m);
    g.computeBoundingSphere();
    return g;
  });
}
function build(p) {
  const max = Math.max(1, Number(p.max) || 40), o = new THREE.Group();
  const base = DS.color('money');
  const side = new THREE.MeshStandardMaterial({ color: '#dcb15e', metalness: .7, roughness: .48 });
  const face = new THREE.MeshStandardMaterial({ color: '#e4bd6a', metalness: .7, roughness: .46, bumpMap: __relief(), bumpScale: 2.6 });
  side.userData.env = face.userData.env = 1.4;
  const geo = __coinGeo();
  const im = new THREE.InstancedMesh(geo, [side, face], max); im.castShadow = true; im.receiveShadow = true; im.count = 0;
  o.add(DS.named(im, 'coins'));
  const one = new THREE.Mesh(geo, [side, face]); one.castShadow = true; one.visible = false; o.add(DS.named(one, 'coin-dropping'));
  o.userData.k = { im, one, max, H, layout: p.layout === 'row' ? 'row' : 'stack', gapX: Number(p.gapX) || 46, outN: Number(p.outN) || 2, seen: '' };
  return o;
}
function place(k, i, out) {
  const r = DS.rng(100 + i);
  if (k.layout === 'row') return [i * k.gapX + (r() - .5) * 2, 0, (r() - .5) * 2 + out * 220, r() * 6.283];
  return [(r() - .5) * 3.6, i * (k.H + .05), (r() - .5) * 3.6, r() * 6.283, (r() - .5) * .05, (r() - .5) * .05];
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
      const [x, y, z, a, tx = 0, tz = 0] = place(k, i, leaving);
      k.im.setMatrixAt(shown++, m.compose(v.set(x, y, z), q.setFromEuler(e.set(tx, a, tz)), s.setScalar(1 - leaving * .3)));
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
