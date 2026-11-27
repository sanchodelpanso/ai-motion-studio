// Object storage, the bucket (sheet 01): a porcelain pail with its bail handle down in front and a coral grip, a sheet
// of paper standing in it, its corner folded, printed raw / photo.jpg / photo_url (p.lines). paper (0 → 1) lifts the
// sheet up out of it (0: down inside); drop (0 → 1) drops a photo in.
function build(p) {
  const r0 = 50, r1 = 70, h = 112, wall = 4, o = new THREE.Group();
  const pail = named(lathe([[0, 0], [r0 - 3, 0], [r0, 2.5], [r1, h - 3], [r1 + 1, h], [r1 - wall + 1, h], [r1 - wall, h - 3], [r0 - wall, wall + 2], [r0 - wall - 2, wall], [0, wall]], mat(P.clay), { seg: 96 }), 'bucket-pail'); o.add(pail);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r1 - 1.2, 3.2, 14, 96), mat(P.clay)); rim.rotation.x = Math.PI / 2; rim.position.y = h - .5; o.add(rim);
  // two rings drawn round its waist, as the sheet has (thin ink bands)
  for (const y of [h * .2, h * .78]) { const rr = r0 + (r1 - r0) * y / h + .4; const band = new THREE.Mesh(new THREE.TorusGeometry(rr, .55, 6, 96), inkMat()); band.rotation.x = Math.PI / 2; band.position.y = y; band.userData.noInk = true; o.add(band); }
  // the ears and the bail, hanging down in front, a coral grip on it
  for (const x of [-1, 1]) { const ear = disc(7, 5, mat(P.clayDeep), { b: 1.5, bb: 1.5 }); ear.rotation.z = Math.PI / 2 * x; ear.position.set(x * (r0 + (r1 - r0) * .82 + 2), h * .82, 0); o.add(ear); }
  const ex = r0 + (r1 - r0) * .82 + 5;
  const bail = named(tube([[-ex, h * .82, 0], [-ex * .84, h * .58, r1 * .55], [0, h * .42, r1 * 1.04], [ex * .84, h * .58, r1 * .55], [ex, h * .82, 0]], 2.4, mat(P.clayDeep)), 'bucket-bail'); o.add(bail);
  const grip = named(slab(30, 9, 9, mat(P.coral), { r: 4.4, b: 4, bb: 4 }), 'bucket-grip'); grip.position.set(0, h * .42 - 4.5, r1 * 1.04); o.add(grip);
  // the sheet standing in it, its top right corner folded over
  const sheet = new THREE.Group(); sheet.name = 'bucket-sheet';
  const sw = 98, sh = 116, f = 22;
  const page = plate([[-sw / 2, 0], [sw / 2, 0], [sw / 2, sh - f], [sw / 2 - f, sh], [-sw / 2, sh]], 2, mat('#f6f3ea'), { b: .6, bb: .6 }); sheet.add(page);
  const flap = plate([[sw / 2 - f, sh], [sw / 2 - f, sh - f], [sw / 2, sh - f]], 1.4, mat('#ddd6c7'), { b: .4, bb: .4 }); flap.position.z = 1.6; sheet.add(flap);
  const lines = Array.isArray(p.lines) ? p.lines : ['raw', 'photo.jpg', 'photo_url'];
  const txt = decalFront(sw - 16, sh * .46, (c, W, H) => { lines.forEach((s, i) => write(c, s, 0, H * .18 + i * H * .31, H * .19, { col: P.ink })); }, { y: sh * .46, z: 1.05 });
  sheet.add(txt);
  sheet.position.set(-6, h * .4, -4); sheet.rotation.set(-.05, -.04, .02); o.add(sheet);
  // what lies at its bottom, blurred colour (as the sheet's pail shows): two soft blobs
  for (const [c, x, z] of [[P.tealSoft, -14, 6], [P.coralSoft, 16, -4]]) { const b = ball(13, mat(c)); b.scale.set(1.2, .5, 1); b.position.set(x, wall + 5, z); o.add(b); }
  o.userData.k = { sheet, y0: sheet.position.y }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, pp = clamp01(ch.paper ?? 1), e = 1 - Math.pow(1 - pp, 3);
  k.sheet.position.y = 6 + (k.y0 - 6) * e; k.sheet.visible = pp > .01;
}
