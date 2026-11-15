// Thousands of memory chips laid out on the paper: 60 × 50 (3,000) in a grid on a 52 mm pitch, each a 40 mm square of
// black epoxy with twelve gold legs a side and SRAM printed faint on top. They arrive from the middle outward, each one
// dropping into place as the spread passes it (channel n: 0 none → 1 all).
const NX = 60, NZ = 50, PITCH = 52, S = 40, H = 3.2;

function build(p) {
  const o = new THREE.Group(), field = named(new THREE.Group(), 'chip-field'); o.add(field);
  const unit = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
  const body = new ADD.RoundedBoxGeometry(S, H, S, 2, .8); body.translate(0, H / 2 + .6, 0);
  const legs = [];
  for (let i = 0; i < 12; i++) {
    const u = -S / 2 + 3.4 + i * ((S - 6.8) / 11);
    legs.push([unit(1.1, .5, 4.4, u, 0, S / 2 + 1.4)], [unit(1.1, .5, 4.4, u, 0, -S / 2 - 1.4)], [unit(4.4, .5, 1.1, S / 2 + 1.4, 0, u)], [unit(4.4, .5, 1.1, -S / 2 - 1.4, 0, u)]);
  }
  const legGeo = merged(legs.map(([g]) => [g, null]));
  // the top's marking, one texture for all
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#1f2226'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(232,230,222,.32)'; x.beginPath(); x.arc(34, 34, 10, 0, 7); x.fill();
  x.save(); x.scale(256 / S, 256 / S); x.fillStyle = 'rgba(232,230,222,.42)'; drawText(x, 'SRAM', S / 2, S / 2, 7, 'bold', { align: 'center', mid: true, track: .6 }); x.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.PlaneGeometry(S * .9, S * .9).rotateX(-Math.PI / 2); top.translate(0, H + .62, 0);
  const meshes = [[body, mat(P.epoxy, { rough: .55, env: .4 })], [legGeo, GOLD()], [top, new THREE.MeshStandardMaterial({ map: tex, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })]].map(([g, m]) => {
    const im = new THREE.InstancedMesh(g, m, NX * NZ); im.castShadow = im.receiveShadow = true; im.count = 0; field.add(im); return im;
  });
  const spots = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const cx = (i - (NX - 1) / 2) * PITCH, cz = (j - (NZ - 1) / 2) * PITCH; spots.push([cx, cz, Math.hypot(cx, cz)]); }
  spots.sort((a, b) => a[2] - b[2]);
  o.userData.k = { meshes, spots, max: spots.at(-1)[2], drawn: -1 };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, n = Math.max(0, Math.min(1, ch.n ?? 1)), key = n.toFixed(4);
  if (key === k.drawn) return;
  // the spread is a circle growing out from the middle; a chip inside it drops from a little above
  const r = n * (k.max + PITCH * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  let count = 0;
  for (const [cx, cz, d] of k.spots) {
    const v = Math.max(0, Math.min(1, (r - d) / (PITCH * 2)));
    if (v <= 0) break;
    const pos = new THREE.Vector3(cx, (1 - ease(v)) * 30, cz);
    k.meshes.forEach(im => im.setMatrixAt(count, m.compose(pos, q, s)));
    count++;
  }
  k.meshes.forEach(im => { im.count = count; im.instanceMatrix.needsUpdate = true; });
  k.drawn = key;
}
