// A hardcover photo book built in 3D, lying closed on the desk: cloth-covered boards, a block of pages with their
// edges, the cover printed in code (params.title, params.sub lines, a photo params.photo (asset) in params.pbox), and
// inside, a spread (params.inside: a photo across the right page) seen when it opens. The spine is on the node's -x.
// params.w, params.d (mm), params.cloth (the boards' colour). Under it, a dashed outline of the book on the desk shows
// on channel ghost (a book that is not there: fade the book out with channel fade).
// Channels: in (dropped onto the desk), out (slid away), open (the front cover swings over the spine, 0 → 1),
// fade (1 the book, 0 gone), ghost (the dashed outline, 0 → 1).
function build(p) {
  const w = Number(p.w) || 240, d = Number(p.d) || 300, t = 3.4, pages = Number(p.pages) || 26;
  const cloth = new THREE.MeshStandardMaterial({ color: p.cloth || '#2a2b2e', roughness: .85, metalness: 0, transparent: true });
  const paper = new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: .95, metalness: 0, transparent: true });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), cloth); back.position.y = t / 2; back.castShadow = true; back.receiveShadow = true; body.add(back);
  const block = new THREE.Mesh(new THREE.BoxGeometry(w - 8, pages, d - 8), paper); block.position.set(2, t + pages / 2, 0); block.castShadow = true; block.receiveShadow = true; body.add(block);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(t, pages + t * 2, d), cloth); spine.position.set(-w / 2 + t / 2, (pages + t * 2) / 2, 0); spine.castShadow = true; body.add(spine);
  // the inside spread, on top of the page block
  const inside = DS.print(w - 10, d - 10, (c, W, D) => {
    c.fillStyle = '#f1ece1'; c.fillRect(0, 0, W, D);
    const a = p.inside && DS.asset(String(p.inside));
    if (a) { const iw = a.img.naturalWidth || a.img.width, ih = a.img.naturalHeight || a.img.height, bw = W * .84, bh = Math.min(D * .62, bw * ih / iw); c.filter = 'grayscale(1) contrast(1.08)'; c.drawImage(a.img, (W - bw) / 2, D * .14, bw, bh); c.filter = 'none'; }
    DS.text(c, String(p.caption || ''), W * .08, D * .9, D * .022, { font: 'plexcyr', col: '#4a463f' });
  }, { ppu: 5, depthWrite: true, rough: .9, state: null });
  inside.position.set(2, t + pages + .2, 0); inside.receiveShadow = true; inside.material.transparent = true; body.add(inside);
  // the front cover, hinged at the spine
  const hinge = new THREE.Group(); hinge.position.set(-w / 2, t + pages + t / 2, 0); body.add(hinge);
  const front = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), cloth); front.position.x = w / 2; front.castShadow = true; front.receiveShadow = true; hinge.add(front);
  const cover = DS.print(w - 16, d - 16, (c, W, D) => {
    c.fillStyle = p.cloth || '#2a2b2e'; c.fillRect(0, 0, W, D);
    const a = p.photo && DS.asset(String(p.photo)), b = Array.isArray(p.pbox) && p.pbox.length === 4 ? p.pbox : [.1, .3, .9, .78];
    if (a) { const iw = a.img.naturalWidth || a.img.width, ih = a.img.naturalHeight || a.img.height, bw = (b[2] - b[0]) * W, bh = (b[3] - b[1]) * D, r = Math.max(bw / iw, bh / ih), sw = bw / r, sh = bh / r;
      c.filter = 'grayscale(1) contrast(1.1)'; c.drawImage(a.img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, b[0] * W, b[1] * D, bw, bh); c.filter = 'none'; }
    // the title set to fit the cover's width
    const tt = String(p.title || ''), to = { font: 'plexcyr', face: 'strong', col: '#f0ebe0' }, tp = Math.min(D * .062, W * .8 / Math.max(.1, DS.textWidth(tt, 1, to)));
    DS.text(c, tt, W * .1, D * .14, tp, to);
    (Array.isArray(p.sub) ? p.sub : []).forEach((s, i) => DS.text(c, String(s), W * .1, D * .2 + i * D * .04, D * .03, { font: 'plexcyr', col: '#d6d0c4' }));
  }, { ppu: 6, depthWrite: true, rough: .8, state: null });
  cover.position.set(w / 2, t / 2 + .15, 0); cover.receiveShadow = true; cover.material.transparent = true; hinge.add(DS.named(cover, 'cover'));
  // the dashed outline of where it lies
  const ghost = DS.print(w + 24, d + 24, (c, W, D) => {
    c.strokeStyle = '#3a3632'; c.lineWidth = 2.2; c.setLineDash([9, 7]); c.strokeRect(6, 6, W - 12, D - 12);
  }, { ppu: 4, depthWrite: false, rough: 1, state: null });
  ghost.position.y = .4; ghost.material.transparent = true; ghost.renderOrder = 2; o.add(ghost);
  o.userData.k = { body, hinge, ghost, mats: [cloth, paper, inside.material, cover.material], from: Array.isArray(p.from) && p.from.length === 2 ? p.from : null, away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0)), f = k.from, fade = DS.clamp01(ch.fade ?? 1);
  k.body.visible = e > .002 && out < .999 && fade > .01;
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out, (f ? 0 : (1 - e) * 80) + out * 6, (f ? f[1] * (1 - e) : 0) + k.away[1] * out);
  for (const m of k.mats) { m.opacity = fade; m.depthWrite = fade > .98; }
  k.hinge.rotation.z = -DS.ease.inOut(DS.clamp01(ch.open ?? 0)) * Math.PI * .96;
  const g = DS.clamp01(ch.ghost ?? 0); k.ghost.visible = g > .01; k.ghost.material.opacity = g;
}
