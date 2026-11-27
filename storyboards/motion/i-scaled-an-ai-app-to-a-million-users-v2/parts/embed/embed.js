// Embedding Model (sheet 02): a frosted glass prism standing, three-sided, a picture card leaning on its left and a
// column of numbers in brackets floating at its right (what the picture becomes). in (0 → 1) the card slides into the
// glass; out (0 → 1) the numbers come out one by one; glow (0 → 1) the glass lights.
function build(p) {
  const s = Number(p.size) || 150, h = s * 1.02, o = new THREE.Group();
  const gm = glassMat('#e2edf1', { rough: .36, trans: .9, thick: s * .6, att: '#cfe3ea', attD: 380, own: true });
  const tri = [[-s * .5, s * .32], [s * .42, s * .32], [s * .02, -s * .45]];
  const prismM = named(prism(tri, h, gm, { r: 8, b: 4, bb: 3 }), 'embed-prism'); o.add(prismM);
  // the picture card: a photo frame, a mountain and a sun
  const card = new THREE.Group(); card.name = 'embed-card';
  const cw = s * .42, chh = s * .42;
  card.add(plate([[-cw / 2, 0], [cw / 2, 0], [cw / 2, chh], [-cw / 2, chh]], 5, mat('#f4f1e8'), { r: 4, b: 1.6 }));
  const pic = decalFront(cw - 9, chh - 9, (c, W, H) => { c.fillStyle = '#dfe7e2'; c.fillRect(0, 0, W, H); c.fillStyle = P.teal; c.beginPath(); c.moveTo(0, H); c.lineTo(W * .38, H * .4); c.lineTo(W * .62, H * .7); c.lineTo(W * .78, H * .52); c.lineTo(W, H * .8); c.lineTo(W, H); c.fill(); c.fillStyle = P.coral; c.beginPath(); c.arc(W * .74, H * .26, W * .1, 0, 7); c.fill(); c.strokeStyle = P.line; c.lineWidth = 1; c.strokeRect(.5, .5, W - 1, H - 1); }, { y: 4.5, z: 2.55 });
  card.add(pic);
  card.position.set(-s * .5, 0, s * .5); card.rotation.set(-.16, .22, 0); o.add(card);
  // the numbers: a column of 0s and 1s between brackets, standing in the air at the right
  const nums = decalFront(s * .5, s * .5, (c, W, H, st) => {
    c.strokeStyle = P.line; c.lineWidth = 1.6; c.beginPath(); c.moveTo(7, 2); c.lineTo(2, 2); c.lineTo(2, H - 2); c.lineTo(7, H - 2); c.moveTo(W - 7, 2); c.lineTo(W - 2, 2); c.lineTo(W - 2, H - 2); c.lineTo(W - 7, H - 2); c.stroke();
    const rows = ['0 1 0', '1 1 0', '1 0 1', '0 0 0'], shown = Math.round(st.out * rows.length * 3);
    rows.forEach((r, i) => r.split(' ').forEach((d, j) => { if (i * 3 + j < shown) write(c, d, W * (.25 + j * .25), H * (.15 + i * .235), H * .13, { align: 'center', col: P.ink, face: 'code' }); }));
  }, { y: s * .56, z: 0, state: { out: 1 } });
  nums.position.x = s * .62; nums.position.z = -s * .22; nums.rotation.y = 0; o.add(nums);
  const halo = glow('#e9fbf6', s * 2.2, 0); halo.position.y = h * .5; o.add(halo);
  o.userData.k = { gm, card, nums, halo, c0: card.position.clone(), prismM }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 0), out = clamp01(ch.out ?? 1), gl = clamp01(ch.glow ?? 0);
  k.prismM.castShadow = false;
  k.card.position.set(k.c0.x + inn * 70, k.c0.y, k.c0.z - inn * 40); k.card.visible = inn < .97;
  redecal(k.nums, { out: Math.round(out * 30) / 30 }); k.nums.visible = out > .01;
  k.gm.emissive = k.gm.emissive || new THREE.Color(); k.gm.emissive.set('#e5fff8'); k.gm.emissiveIntensity = gl * .3;
  k.halo.material.opacity = gl * .4; k.halo.visible = gl > .01;
}
