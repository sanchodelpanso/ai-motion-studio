// An archive box built in 3D (the creator, 2026-11-16: "make box real 3d with textures … it feels flat when camera
// moves or zoom to box"; it was a generated picture cut out): floor and walls of board with its thickness, covered with
// a CC0 scan of cardboard (ambientCG Cardboard004, its colour and normal maps kept as board assets), the cut edges
// lighter; a lid hinged along the back that swings open (channel open); inside, rows of small paper envelopes standing
// on edge, packed back to front with the last few fallen forward, thin board partitions between the rows, manila divider
// cards whose tabs are pencilled with month and year, a caption on each row's front envelope; a typed label on the
// front; a rubber stamp landing on the lid (channel stamp).
// params.w (outer width, mm), params.depth / params.height (fractions of w), params.t (the board's thickness),
// params.rows (rows of envelopes across), params.tex / params.nrm (the scan's colour and normal maps, assets),
// params.tile (mm one tile of the scan covers), params.sat (the scan's colour, under 1 greyer), params.tint (laid over
// it), params.label (typed lines on the front label), params.tabs (what the divider tabs say, in turn), params.captions
// (each row's front envelope), params.stamp [text, sub, u, v, rotation°, px, colour, font] (on the lid: u across, v from its
// hinge), params.from / params.away ([dx, dz] mm).
// Channels: in (dropped onto the desk), out (slid away), open (the lid: 0 shut, 1 open), stamp.
const TEX = new Map();
// a scan as a repeating texture, once per picture: the colour map drawn greyer first (an archive's old board, not a
// new carton's orange)
function scan(id, colour, sat) {
  const a = id && DS.asset(String(id)); if (!a) return null;
  const key = `${id}|${colour ? sat : 'n'}`;
  if (!TEX.has(key)) {
    let src = a.img;
    if (colour && sat !== 1) {
      const iw = a.img.naturalWidth || a.img.width, ih = a.img.naturalHeight || a.img.height, cv = new OffscreenCanvas(iw, ih), c = cv.getContext('2d');
      c.filter = `saturate(${sat})`; c.drawImage(a.img, 0, 0); src = cv;
    }
    const t = src === a.img ? new THREE.Texture(src) : new THREE.CanvasTexture(src);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; TEX.set(key, t);
  }
  return TEX.get(key);
}
function given(v, n) { return Array.isArray(v) && v.length >= n ? v : null; }
// a piece placed in its parent (Object3D.add answers the parent, so its position is set before it is added)
function put(parent, m, x, y, z, name) { m.position.set(x, y, z); if (name) m.name = name; parent.add(m); return m; }
// a slab of board w × h × d, centred: the scan at one scale on every face (tile mm a tile), each face from its own place
// on it, so no two walls repeat
function board(w, h, d, mats, tile, r) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const span = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = span[f], ou = r(), ov = r();
    for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, ou + uv.getX(j) * su / tile, ov + uv.getY(j) * sv / tile); }
  }
  const m = new THREE.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; return m;
}
// a rubber stamp (as the sheets draw it): a double frame and its words in ink, worn
function stamp(c, st, W, D, k) {
  const [t1, t2, u, v, deg, px0, col, font] = st, px = Number(px0) || 18, face = 'strong', fo = font ? { face, font } : { face };
  const w1 = DS.textWidth(String(t1 || ''), px, fo), w2 = t2 ? DS.textWidth(String(t2), px, fo) : 0;
  const bw = Math.max(w1, w2) + px * 1.3, bh = (t2 ? px * 2 + px * .55 : px) + px * 1.1;
  const sc = 1 + (1 - k) * .3, al = Math.min(1, k * 1.6) * .86, kk = 6, cv = new OffscreenCanvas(Math.ceil(bw * kk), Math.ceil(bh * kk));
  const s = cv.getContext('2d'); s.scale(kk, kk); s.fillStyle = s.strokeStyle = col || '#b3302a'; s.lineJoin = 'round';
  s.lineWidth = px * .13; DS.rr(s, px * .12, px * .12, bw - px * .24, bh - px * .24, px * .22); s.stroke();
  s.lineWidth = px * .05; DS.rr(s, px * .3, px * .3, bw - px * .6, bh - px * .6, px * .14); s.stroke();
  DS.text(s, String(t1 || ''), bw / 2, px * .55 + px, px, { ...fo, align: 'center' });
  if (t2) DS.text(s, String(t2), bw / 2, px * .55 + px * 2.55, px, { ...fo, align: 'center' });
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out';
  const r = DS.rng(DS.seed(String(t1) + t2) * 1000);
  for (let i = 0; i < 900; i++) { s.globalAlpha = .35 + r() * .65; s.beginPath(); s.arc(r() * cv.width, r() * cv.height, (.4 + r() * r() * 3.2) * kk * .25, 0, 6.283); s.fill(); }
  c.save(); c.globalAlpha = al; c.translate(u * W, v * D); c.rotate((Number(deg) || 0) * Math.PI / 180); c.scale(sc, sc);
  c.drawImage(cv, -bw / 2, -bh / 2, bw, bh); c.restore();
}
// old paper: its colour, a darker rim, a few foxing spots
function oldPaper(c, W, H, col, seed) {
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75);
  g.addColorStop(0, 'rgba(120,90,50,0)'); g.addColorStop(1, 'rgba(120,90,50,.2)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = DS.rng(seed); c.fillStyle = 'rgba(130,95,55,.16)';
  for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(r() * W, r() * H, .25 + r() * 1, 0, 6.283); c.fill(); }
}
function build(p) {
  const w = Number(p.w) || 470, d = w * (Number(p.depth) || .7), h = w * (Number(p.height) || .26), t = Number(p.t) || 4, tile = Number(p.tile) || 620;
  const r = DS.rng(DS.seed(`box${w}`) * 1000);
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const card = new THREE.MeshStandardMaterial({ color: p.tint || '#d9cfc0', roughness: .88, metalness: 0, envMapIntensity: .55 });
  const edge = new THREE.MeshStandardMaterial({ color: '#c9b58f', roughness: .95, metalness: 0, envMapIntensity: .4 });
  // walls: the top face (+y) of each is its cut edge
  const wall = [card, card, edge, card, card, card];
  put(body, board(w, h, t, wall, tile, r), 0, h / 2, d / 2 - t / 2, 'front');
  put(body, board(w, h, t, wall, tile, r), 0, h / 2, -d / 2 + t / 2, 'back');
  put(body, board(t, h, d - 2 * t, wall, tile, r), -w / 2 + t / 2, h / 2, 0, 'left');
  put(body, board(t, h, d - 2 * t, wall, tile, r), w / 2 - t / 2, h / 2, 0, 'right');
  put(body, board(w - 2 * t, t, d - 2 * t, card, tile, r), 0, t / 2, 0, 'floor');
  // inside: rows across, each a line of envelopes standing on edge, faces to the front, packed from the back
  const rows = Math.max(1, Math.round(Number(p.rows) || 4)), iw = w - 2 * t, id = d - 2 * t, part = 2.5, rw = (iw - (rows - 1) * part) / rows;
  for (let i = 1; i < rows; i++) put(body, board(part, h * .62, id, wall, tile, r), -iw / 2 + i * rw + (i - .5) * part, h * .31 + t, 0, 'partition');
  const ew = rw - 5, eh = h * .74, et = 1.25, pitch = 2.9, front = id * .1, n = Math.max(4, Math.floor((id - front - 4) / pitch));
  const tabs = Array.isArray(p.tabs) && p.tabs.length ? p.tabs.map(String) : ['IV · 1944', 'V · 1944', 'IV · 1945', 'V · 1945'];
  const caps = Array.isArray(p.captions) ? p.captions.map(String) : [];
  const CREAM = ['#eee6d2', '#e7dcc4', '#efe9da', '#ddd1b6', '#e9e1cc', '#d8ccb0', '#e4dac3'];
  const items = [], dividers = [], fronts = [];
  for (let row = 0; row < rows; row++) {
    const cx = -iw / 2 + row * (rw + part) + rw / 2;
    for (let i = 0; i < n; i++) {
      const fall = Math.max(0, i - (n - 7)) / 7, lean = -.035 + (r() - .5) * .05 + fall * fall * .5;
      const div = i > 6 && i < n - 9 && (i + row * 11) % 31 === 0;
      const hh = div ? eh + 9 : eh - r() * 7, z = -id / 2 + 3 + i * pitch + (r() - .5) * .6;
      const it = { x: cx + (r() - .5) * 2.4, z, h: hh, lean, yaw: (r() - .5) * .03, w: div ? ew + 2 : ew - r() * 3 };
      if (div) { it.tab = tabs[dividers.length % tabs.length]; it.tabAt = [.2, .5, .8][dividers.length % 3]; dividers.push(it); }
      else { it.col = CREAM[Math.floor(r() * CREAM.length)]; items.push(it); }
      if (i === n - 1) fronts.push({ ...it, row });
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  // an envelope stands on its bottom edge and leans on it: its middle sits half its height up the lean
  const place = (it, th) => { E.set(it.lean, it.yaw, 0); Q.setFromEuler(E); V.set(it.x, t + Math.cos(it.lean) * it.h / 2, it.z + Math.sin(it.lean) * it.h / 2); S.set(it.w, it.h, th); return M.compose(V, Q, S); };
  const envs = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .92, metalness: 0, envMapIntensity: .45 }), items.length);
  const col = new THREE.Color();
  items.forEach((it, i) => { envs.setMatrixAt(i, place(it, et)); envs.setColorAt(i, col.set(it.col)); });
  envs.castShadow = true; envs.receiveShadow = true; body.add(DS.named(envs, 'envelopes'));
  if (dividers.length) {
    const manila = new THREE.MeshStandardMaterial({ color: '#d6bd86', roughness: .9, metalness: 0, envMapIntensity: .45 });
    const dv = new THREE.InstancedMesh(unit, manila, dividers.length * 2);
    dividers.forEach((it, i) => {
      dv.setMatrixAt(i * 2, place(it, .9));
      // the tab: a tongue standing above the card's top edge, at its place along it
      const tw = 30, th = 10, tab = { ...it, w: tw, h: th, x: it.x - it.w / 2 + it.tabAt * it.w };
      const lift = it.h;
      E.set(it.lean, it.yaw, 0); Q.setFromEuler(E);
      V.set(0, lift + th / 2, 0).applyQuaternion(Q).add(new THREE.Vector3(tab.x, t, it.z)); S.set(tw, th, .9);
      dv.setMatrixAt(i * 2 + 1, M.compose(V, Q, S));
      // its pencilled label on the tab's front
      const lab = DS.printFront(tw - 3, th - 2.5, (c, W, H) => { const o2 = { font: 'hand', face: 'strong', col: '#3b3a42', align: 'center', base: 'middle' }; DS.text(c, it.tab, W / 2, H / 2, Math.min(H * .62, W * .9 / Math.max(.1, DS.textWidth(it.tab, 1, o2))), o2); }, { ppu: 16, depthWrite: true, rough: .9 });
      // the label's plane is centred on its own origin: on the tab's front face, a little below its middle
      const holder = new THREE.Group(); holder.position.copy(V); holder.quaternion.copy(Q); lab.position.set(0, -.3, .55); holder.add(lab); body.add(holder);
    });
    dv.castShadow = true; dv.receiveShadow = true; body.add(DS.named(dv, 'dividers'));
  }
  // each row's front envelope, fallen forward: its caption in ink
  fronts.forEach((it, i) => {
    const text = caps[i % Math.max(1, caps.length)]; if (!caps.length || !text) return;
    const cw = it.w * .86, chh = Math.min(it.h * .3, 24);
    const lab = DS.printFront(cw, chh, (c, W, H) => { DS.text(c, text, W * .06, H * .62, H * .5, { font: 'hand', face: 'strong', col: '#1f2a52', base: 'middle' }); }, { ppu: 12, depthWrite: true, rough: .9 });
    E.set(it.lean, it.yaw, 0); Q.setFromEuler(E);
    const holder = new THREE.Group(); holder.quaternion.copy(Q);
    holder.position.set(it.x, t, it.z).add(new THREE.Vector3(0, it.h * .62, et / 2 + .15).applyQuaternion(Q));
    lab.position.set(0, -chh / 2, 0); holder.add(lab); body.add(holder);
  });
  // the label on the front, typed
  const lines = Array.isArray(p.label) ? p.label.map(String) : [];
  if (lines.length) {
    const lw = w * .3, lh = h * .3;
    const lab = DS.printFront(lw, lh, (c, W, H) => {
      oldPaper(c, W, H, '#e8e0cb', 7);
      c.strokeStyle = 'rgba(40,36,30,.7)'; c.lineWidth = .35; c.strokeRect(2.2, 2.2, W - 4.4, H - 4.4);
      const k = lines.length, px = Math.min(H * .24, H * .6 / k);
      lines.forEach((s, i) => { let q = px; const tw = DS.textWidth(s, q, { font: 'plexcyr', face: 'code' }); if (tw > W * .84) q *= W * .84 / tw; DS.text(c, s, W / 2, H / 2 + (i - (k - 1) / 2) * px * 1.5, q, { font: 'plexcyr', face: 'code', col: '#2a2722', align: 'center', base: 'middle' }); });
    }, { ppu: 10, depthWrite: true, rough: .9 });
    lab.position.set(0, h * .42, d / 2 + .35); body.add(DS.named(lab, 'label'));
  }
  // the lid, hinged along the back's top edge: a plate with skirts at the front and sides that hang outside the walls
  const g = 1.5, LW = w + 2 * g + 2 * t, LD = d + 2 * g + t, LH = h * .3;
  const lid = new THREE.Group(); lid.position.set(0, h, -d / 2 - g); body.add(DS.named(lid, 'lid'));
  const skirt = [card, card, card, edge, card, card];
  put(lid, board(LW, t, LD, card, tile, r), 0, t / 2, LD / 2, 'lid-top');
  put(lid, board(LW, LH, t, skirt, tile, r), 0, t - LH / 2, LD - t / 2, 'lid-front');
  put(lid, board(t, LH, LD - t, skirt, tile, r), -LW / 2 + t / 2, t - LH / 2, (LD - t) / 2, 'lid-left');
  put(lid, board(t, LH, LD - t, skirt, tile, r), LW / 2 - t / 2, t - LH / 2, (LD - t) / 2, 'lid-right');
  const st = given(p.stamp, 1);
  let ink = null;
  if (st) {
    ink = DS.print(LW, LD, (c, W, D, s) => { if (s?.st > 0) stamp(c, st, W, D, s.st); }, { ppu: 5, rough: .9, state: { st: 0 } });
    ink.position.set(0, t + .25, LD / 2); ink.castShadow = false; lid.add(DS.named(ink, 'stamp'));
  }
  o.userData.k = { body, lid, card, ink, open: (Number(p.openDeg) || 112) * Math.PI / 180, from: given(p.from, 2), away: given(p.away, 2) || [-1100, 0], mapped: false };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  const f = k.from;
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out, (f ? 0 : (1 - e) * 140) + out * 4, (f ? f[1] * (1 - e) : 0) + k.away[1] * out);
  k.body.rotation.y = (1 - e) * .18 - out * .1;
  k.lid.rotation.x = -k.open * DS.ease.inOut(DS.clamp01(ch.open ?? 1));
  if (!k.mapped) {
    const c = scan(p.tex, true, p.sat === undefined ? .55 : Number(p.sat)), n = scan(p.nrm, false);
    if (c) { k.card.map = c; if (n) { k.card.normalMap = n; k.card.normalScale.set(1.2, 1.2); } k.card.needsUpdate = true; k.mapped = true; }
  }
  if (k.ink) DS.reprint(k.ink, { st: Math.round(DS.clamp01(ch.stamp ?? 1) * 10) / 10 });
}
