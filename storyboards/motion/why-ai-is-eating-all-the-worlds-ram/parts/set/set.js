// A set for one composed frame (2026-11-16, the Vox references): a seamless paper sweep, a floor that curves up into a
// wall, printed with one ground all over (params.kind: cream dotted paper, dark gridded board, a green cutting mat,
// plain grey paper). The collage hangs on its wall or lies on its floor; the models stand in front. params.w across,
// params.front and params.back (the floor from the node toward the camera and away from it, mm), params.h the wall's
// height, params.r the cove's radius, params.pitch the grid's cell (mm), params.wall the wall's tone against the floor's
// (1 the same; the creator's chapter 1 sheet: a wall a shade darker than the table). It stands far from the table.
function build(p) {
  const kind = String(p.kind || 'cream'), G = VOX.ground[kind] || VOX.ground.cream;
  const W = Number(p.w) || 8000, F = Number(p.front) || 2500, Bk = Number(p.back) || 300, H = Number(p.h) || 3000, R = Math.min(Number(p.r) || 60, Bk), pitch = Number(p.pitch) || 40;
  const N = 8, T = pitch * N, S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), u = S / N;
  c.fillStyle = G.base; c.fillRect(0, 0, S, S);
  c.save(); c.scale(S / T, S / T); VOX.grain(c, T, T, 21, kind === 'dark' ? .5 : .35); c.restore();
  if (G.dot) { c.fillStyle = G.dot; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { c.beginPath(); c.arc((i + .5) * u, (j + .5) * u, u * .035, 0, 6.283); c.fill(); } }
  if (G.line) for (let i = 0; i < N; i++) {
    const strong = G.strong && i % 4 === 0; c.strokeStyle = strong ? G.strong : G.line; c.lineWidth = strong ? u * .04 : u * .022;
    c.setLineDash(G.dotted && !strong ? [u * .05, u * .07] : []);
    c.beginPath(); c.moveTo((i + .5) * u, 0); c.lineTo((i + .5) * u, S); c.moveTo(0, (i + .5) * u); c.lineTo(S, (i + .5) * u); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 16;
  const flat = F + Bk - R, arc = Math.PI * R / 2, L = flat + arc + (H - R), segs = 60;
  const g = new THREE.PlaneGeometry(W, L, 1, segs), pos = g.attributes.position, uv = g.attributes.uv;
  // rows gathered round the cove so its curve is smooth
  const rows = segs + 1, per = pos.count / rows;
  for (let r = 0; r < rows; r++) {
    const k = r / segs, s = k < .2 ? k / .2 * (flat - 4) : k < .8 ? flat - 4 + (k - .2) / .6 * (arc + 8) : flat + arc + 4 + (k - .8) / .2 * (H - R - 4);
    for (let j = 0; j < per; j++) {
      const i = r * per + j, x = pos.getX(i); let y, z;
      if (s < flat) { y = 0; z = F - s; } else if (s < flat + arc) { const a = (s - flat) / R; y = R * (1 - Math.cos(a)); z = -(Bk - R) - R * Math.sin(a); } else { y = R + (s - flat - arc); z = -Bk; }
      pos.setXYZ(i, -x, y, z); uv.setXY(i, -x / T, s / T);   // mirrored across x, so the sweep faces up and toward the camera
    }
  }
  g.computeVertexNormals();
  // the wall a shade darker than the floor, turning through the cove
  const tone = Number(p.wall) || 1, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), t = Math.min(1, Math.max(0, (y - R * .3) / (R * .7 + 80))), v = 1 + (tone - 1) * t * t * (3 - 2 * t); cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .96, metalness: 0, envMapIntensity: kind === 'dark' ? .35 : .7 }));
  // (review) the look sets every material's reflection on first sight unless userData.env says: the cream ground was
  // matched to the sheets at 1, the dark ground wants little
  m.material.userData.env = kind === 'dark' ? .35 : 1;
  m.receiveShadow = true; m.userData.flat = true; m.position.y = -.05;
  const o = new THREE.Group(); o.add(DS.named(m, 'set'));
  return o;
}
function update() {}
