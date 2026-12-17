// The test laid over the map: the real front of 1 December 1941 as an antique gold cord, a pin on each of the 66 regions with a real
// date, and on the board's front edge one brass slider for each of the model's 76 numbers (viz/calibrate_front.py, wars-data.js).
// Channels: zoom (shrinks with the map) · cord (drawn, north to south) · pins (they drop) · lit · war (weeks since 22 June 1941, from 24 on: the places this run has wrong that month, red, as computed) · miss (TIKHVIN rings red) ·
// name (TIKHVIN) · panel · truck, breaks (a slider rises and is tried) · roll (the sliders of run 1, 2, 3…) · time.
const TH = 40, PIV = [(WARS.box[0] + WARS.box[1]) / 2, -(WARS.box[2] + WARS.box[3]) / 2], Z0 = -WARS.box[2], TIK = M41.ids.indexOf('tikhvin'), NS = WARS.keys.length, SX = i => WARS.box[0] + (i + .5) * (WARS.box[1] - WARS.box[0]) / NS;
const TR = WARS.keys.indexOf('truck_range'), BR = WARS.keys.indexOf('breaking');
const PINS = WARS.places.map(([i, ok], k) => ({ i, ok, x: M41.xy[i][0] + 6, z: -M41.xy[i][1] + 4 }));
// a few of the other numbers, named as the model has them (data/inputs/params.csv)
const NEIGH = [['dig_in', 'DIGGING IN'], ['speed_soviet', 'SOVIET SPEED'], ['winter_supply', 'WINTER SUPPLY'], ['w_industry', 'LOST FACTORIES'], ['japan_ground', 'JAPAN']];
const PT = PINS.findIndex(a => a.i === TIK);
function build() {
  const o = new THREE.Group(), g = new THREE.Group(), U = o.userData = { g, cords: [] }; o.add(g);
  const gold = new THREE.MeshStandardMaterial({ color: '#94703c', metalness: .85, roughness: .4, emissive: '#4a2d0c', emissiveIntensity: .45 }), brass = new THREE.MeshStandardMaterial({ color: '#b98a45', metalness: .8, roughness: .34 });
  let tot = 0; for (const c of WARS.line.slice(0, 3)) { const P = new THREE.CatmullRomCurve3(c.map(([x, y]) => new THREE.Vector3(x, TH + 8, -y)), false, 'catmullrom', .12), L = P.getLength(), n = Math.round(L / 9), t = new THREE.Mesh(new THREE.TubeGeometry(P, n, 7, 10), gold); t.castShadow = true; g.add(named(t, 'real-front')); U.cords.push({ t, n, L, main: !tot }); tot += L; }
  const head = new THREE.SphereGeometry(13, 20, 14), pin = new THREE.CylinderGeometry(1.8, 1.2, 46, 8); pin.translate(0, 23, 0); head.translate(0, 52, 0);
  U.heads = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35 }), 66); U.glow = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .3, metalness: .15 }), 66); U.sticks = new THREE.InstancedMesh(pin, brass, 66);
  for (const m of [U.heads, U.glow, U.sticks]) { m.frustumCulled = false; m.castShadow = m !== U.glow; g.add(m); } U.heads.name = 'pins';
  const nm = U.name = label('TIKHVIN', 25, { weight: 700 }); nm.position.set(M41.xy[TIK][0], TH + 22, -M41.xy[TIK][1] + 118); g.add(named(nm, 'name-tikhvin'));
  U.tally = readout(440, 140, '0 / 66', { ink: '#ffd9a0' }); U.tally.position.set(-80, 110, 610); g.add(named(U.tally, 'tally'));
  const ring = new THREE.TorusGeometry(1, .085, 10, 64); ring.rotateX(Math.PI / 2); U.rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 132); U.rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(396), 3); U.rings.frustumCulled = false; g.add(named(U.rings, 'miss-rings'));
  // the panel: dark wood, a slot and a knob for each number
  const W = WARS.box[1] - WARS.box[0], pn = U.panel = new THREE.Group(); g.add(named(pn, 'panel'));
  const body = new THREE.Mesh(new ADD.RoundedBoxGeometry(W, 150, 250, 4, 12), card('#3a2a22', .5)); body.position.set(PIV[0], -48, Z0 + 125); body.castShadow = body.receiveShadow = true; pn.add(named(body, 'panel-wood'));
  // its face: brushed bronze, a slot a number, the scale etched beside each
  const bt = (() => { if (__tex.brush) return __tex.brush; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), r = rng(5); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 5200; i++) { const v = 90 + r() * 130 | 0; c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(r() * 1024 - 100, r() * 512, 60 + r() * 400, 1); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 8; return __tex.brush = t; })();
  const face = new THREE.Mesh(new ADD.RoundedBoxGeometry(W - 34, 4, 222, 2, 2), new THREE.MeshStandardMaterial({ color: '#574a3b', metalness: .9, roughness: .72, roughnessMap: bt, bumpMap: bt, bumpScale: .6, envMapIntensity: 2 })); face.position.set(PIV[0], 26.2, Z0 + 124); face.receiveShadow = true; pn.add(named(face, 'panel-face'));
  const slot = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 1.2, 176), new THREE.MeshStandardMaterial({ color: '#0b0908', roughness: 1 }), NS), NT = 11, tick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .8, 1.5), new THREE.MeshStandardMaterial({ color: '#d3b581', metalness: .5, roughness: .4 }), NS * NT);
  for (let i = 0; i < NS; i++) { slot.setMatrixAt(i, new THREE.Matrix4().makeTranslation(SX(i), 28.2, Z0 + 125)); for (let k = 0; k < NT; k++) { const w = k % 5 ? 5 : 9; tick.setMatrixAt(i * NT + k, new THREE.Matrix4().makeTranslation(SX(i) + 6 + w / 2, 28.3, Z0 + 47 + k * 15.6).scale(new THREE.Vector3(w, 1, 1))); } } slot.receiveShadow = true; pn.add(tick, slot);
  U.near = NEIGH.map(([key, t]) => { const i = WARS.keys.indexOf(key), b = label(t, 11.5, { ink: '#cdbf9f', track: .14 }); b.position.set(SX(i), 42, Z0 + 232); pn.add(named(b, 'name-' + key)); return b; });
  U.knobs = new THREE.InstancedMesh(new ADD.RoundedBoxGeometry(24, 24, 32, 4, 5), brass.clone(), NS); U.knobs.material.roughnessMap = bt; U.knobs.material.roughness = .6; U.knobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3).fill(1), 3); U.knobs.castShadow = true; U.knobs.frustumCulled = false; pn.add(named(U.knobs, 'sliders'));
  U.two = [TR, BR].map((i, k) => { const b = new THREE.Mesh(new ADD.RoundedBoxGeometry(27, 27, 36, 4, 6), new THREE.MeshStandardMaterial({ color: '#d9822b', roughness: .4, metalness: .3, emissive: '#c2600f', emissiveIntensity: 1 })); b.castShadow = true; const t = label(k ? 'BREAKING POINT' : 'TRUCK RANGE', 24, { weight: 700, ink: '#ffd9a0' }); t.position.set(SX(i), 62, Z0 + 4); pn.add(named(b, k ? 'slider-breaking' : 'slider-truck'), named(t, k ? 'name-breaking' : 'name-truck')); return { b, t, i }; });
  return o;
}
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __c = new THREE.Color(), __d = new THREE.Color();
const back = k => { const c = 1.35, e = Math.max(0, Math.min(1, k)) - 1; return 1 + (c + 1) * e * e * e + c * e * e; };
function update(o, p, ch) {
  const U = o.userData, Z = ch.zoom ?? 1, T = ch.time ?? 0; U.g.visible = (ch.hide ?? 0) < .5; U.g.scale.setScalar(Z); U.g.position.set(PIV[0] * (1 - Z), 0, PIV[1] * (1 - Z));
  const cord = ch.cord ?? 0, off = ch.off ?? 0; for (const { t, n, main } of U.cords) { const k = main ? cord : Math.max(0, cord * 2 - 1); t.visible = k > .002; t.geometry.setDrawRange(0, Math.floor(n * k) * 60); }
  let right = 0, rn = 0; const war = ch.war ?? 0, bad = war >= 24 ? new Set(WARS.misses[Math.min(WARS.misses.length - 1, Math.floor((war - 24) / 4))][1]) : null; const miss = ch.miss ?? 0; const pins = ch.pins ?? 0, lit = ch.lit ?? 0, fold = 1 - off;
  PINS.forEach((a, k) => {
    const d = Math.max(0, a.x + 1500) / 2600 * .55 + .004 + ((k * .618) % 1) * .12, t = Math.max(0, Math.min(1, (pins - d) / .3)), y = TH - 6 + (t < .72 ? 420 * (1 - (t / .72) ** 2) : 16 * Math.sin(Math.PI * (t - .72) / .28)), s = t > 0 && a.x > WARS.box[0] ? fold * Math.min(1, t * 6) : 0;
    const wrong = bad ? bad.has(k) : !a.ok, on = wrong ? 0 : smooth((lit - d * .9) / .25), red = wrong ? (bad ? 1 : k === PT ? miss : 0) : 0; __m.compose(__p.set(a.x, y, a.z), __q.identity(), __s.setScalar(s || 1e-5));
    if (on > .5) right++;
    const put = (r, b) => { U.rings.setMatrixAt(rn, __m.compose(__p.set(a.x, TH + 5, a.z), __q.identity(), __s.set(r, r * .8, r))); U.rings.setColorAt(rn++, __c.set('#ff2a18').multiplyScalar(b)); };
    if (red > .02 && s > .02) { if (k === PT && !bad) { const f = (T * .95) % 1; put(50 * red, 1.5); put((50 + 46 * f) * red, 1.3 * (1 - f)); } else if (bad) put(31, 1.15); }
    __m.compose(__p.set(a.x, y, a.z), __q.identity(), __s.setScalar(s || 1e-5));
    U.heads.setMatrixAt(k, __m); U.sticks.setMatrixAt(k, __m); U.heads.setColorAt(k, __c.set(a.ok ? '#857f76' : '#16181b'));
    __m.compose(__p.set(a.x, y, a.z), __q, __s.set(s * 1.03 * (on + red > .02 ? 1 : 0) || 1e-5, s * 1.01 * (on + red > .02 ? 1 : 0) || 1e-5, s * 1.03 * (on + red > .02 ? 1 : 0) || 1e-5)); U.glow.setMatrixAt(k, __m); U.glow.setColorAt(k, __c.set(red > .02 ? '#ff2a18' : '#ffb04e').multiplyScalar(red > .02 ? (bad ? 2 : 1.5 + 1.2 * Math.sin(T * 6) ** 2) * red : .3 + .85 * on));
  });
  U.rings.count = rn; U.rings.visible = rn > 0; for (const m of [U.heads, U.glow, U.sticks, U.rings]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const tk = ch.tally ?? 0; U.tally.visible = tk > .01; if (war > 0) U.tally.position.set(-1330, 110, -440); else U.tally.position.set(-80, 110, 610); U.tally.userData.mat.opacity = tk; const tt = war >= 199.9 ? '1 IN 6 WRONG' : `${String(right).padStart(2, '\u2007')} / 66`; U.tally.userData.text([tt]);
  const nk = (ch.name ?? 0); U.name.visible = nk > .01; U.name.userData.mat.opacity = nk;
  U.panel.visible = (ch.panel ?? 0) > .01; const roll = ch.roll ?? 0, a = Math.floor(roll), f = smooth(roll - a), at = (k, i) => k <= 0 ? 50 : WARS.sliders[Math.min(WARS.sliders.length, k) - 1][i], val = i => at(a, i) + (at(a + 1, i) - at(a, i)) * f, kz = v => Z0 + 203 - v * 1.56;
  const tries = [ch.truck ?? 0, ch.breaks ?? 0], free = Math.min(1, roll * 3);
  for (let i = 0; i < NS; i++) { const two = i === TR ? tries[0] : i === BR ? tries[1] : 0; U.knobs.setMatrixAt(i, __m.compose(__p.set(SX(i), 38, kz(val(i))), __q.identity(), __s.setScalar(two > .01 ? 1e-5 : 1))); } U.knobs.instanceMatrix.needsUpdate = true; const hush = 1 - .72 * Math.max(...tries) * (1 - free); for (let i = 0; i < NS; i++) U.knobs.setColorAt(i, __c.setScalar(hush)); U.knobs.instanceColor.needsUpdate = true; U.near.forEach(b => { const e = Math.max(...tries) * (1 - free); b.visible = e > .01; b.userData.mat.opacity = .85 * e; });
  U.two.forEach(({ b, t, i }, k) => { const e = tries[k]; b.visible = t.visible = e > .01; const swing = 34 * Math.sin((T - (p[k ? 'breakAt' : 'truckAt'] ?? 0)) * 3.2) * e * (1 - free); b.position.set(SX(i), 38 + 9 * back(e), kz(val(i) + swing)); b.material.emissiveIntensity = .38 * e; t.userData.mat.opacity = Math.min(1, e); });
}
