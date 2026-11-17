// An archive's card drawer built in 3D: an oak case with one long drawer that slides out toward the node's +z, a brass
// label holder (params.label, typed in code) and a ring pull on its front. params.w, params.d, params.h (the case, mm),
// params.from / params.away ([dx, dz] mm).
// Channels: in (set down), out (slid away), open (the drawer out, 0 → 1: most of its length).
function build(p) {
  const w = Number(p.w) || 190, d = Number(p.d) || 360, h = Number(p.h) || 120, t = 9;
  const oak = new THREE.MeshStandardMaterial({ color: '#8a6038', roughness: .55, metalness: 0, envMapIntensity: .7 });
  const oakDark = new THREE.MeshStandardMaterial({ color: '#6f4a2a', roughness: .55, metalness: 0, envMapIntensity: .7 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d6ad62', roughness: .32, metalness: .6, envMapIntensity: 1.3 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const add = (g, m, x, y, z, par) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; (par || body).add(me); return me; };
  // the case: floor, top, sides, back (open at the front, +z)
  add(new THREE.BoxGeometry(w, t, d), oak, 0, t / 2, 0); add(new THREE.BoxGeometry(w, t, d), oak, 0, h - t / 2, 0);
  add(new THREE.BoxGeometry(t, h, d), oak, -w / 2 + t / 2, h / 2, 0); add(new THREE.BoxGeometry(t, h, d), oak, w / 2 - t / 2, h / 2, 0);
  add(new THREE.BoxGeometry(w, h, t), oak, 0, h / 2, -d / 2 + t / 2);
  // the drawer: a tray and its front
  const dr = new THREE.Group(); body.add(dr);
  const iw = w - t * 2 - 3, ih = h - t * 2 - 3, id = d - t - 4;
  add(new THREE.BoxGeometry(iw, 5, id), oakDark, 0, t + 3, 0, dr);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(5, ih * .8, id), oakDark, sx * (iw / 2 - 2.5), t + ih * .4, 0, dr);
  add(new THREE.BoxGeometry(iw, ih * .8, 5), oakDark, 0, t + ih * .4, -id / 2 + 2.5, dr);
  add(new THREE.BoxGeometry(w - 4, h - 4, 12), oak, 0, h / 2, d / 2 - 4, dr);
  add(new THREE.BoxGeometry(70, 26, 2), brass, 0, h * .68, d / 2 + 3, dr);
  const card = DS.printFront(62, 20, (c, W, D) => { c.fillStyle = '#efe8d8'; c.fillRect(0, 0, W, D); DS.text(c, String(p.label || 'АРХИВ'), W / 2, D * .68, D * .5, { font: 'plexcyr', face: 'strong', col: '#1d1a17', align: 'center' }); }, { ppu: 12, depthWrite: true, rough: .8, state: null, y: h * .68 - 10, z: d / 2 + 4.2 });
  dr.add(card);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 2.2, 10, 32), brass); ring.position.set(0, h * .34, d / 2 + 5); ring.castShadow = true; dr.add(ring);
  o.userData.k = { body, dr, d, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 60, k.from[1] * (1 - e) + k.away[1] * out);
  k.dr.position.z = DS.ease.inOut(DS.clamp01(ch.open ?? 0)) * k.d * .62;
}
