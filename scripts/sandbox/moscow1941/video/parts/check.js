// The test laid over the map: the real front of 1 December 1941 as an antique gold cord, a pin on each of the 66 regions with a real
// date, and on the board's front edge one brass slider for each of the model's 76 numbers (viz/calibrate_front.py, wars-data.js).
// Channels: zoom (shrinks with the map) · cord (drawn, north to south) · pins (they drop) · lit · war (weeks since 22 June 1941, from 24 on: the places this run has wrong that month, red, as computed) · miss (TIKHVIN rings red) ·
// name (TIKHVIN) · panel · truck, breaks (a slider rises and is tried) · roll (the sliders of run 1, 2, 3…) · time.
const TH = 40, PIV = [(WARS.box[0] + WARS.box[1]) / 2, -(WARS.box[2] + WARS.box[3]) / 2], Z0 = -WARS.box[2], TIK = M41.ids.indexOf('tikhvin'), NS = WARS.keys.length, ORD = WARS.keys.map((_, i) => i).sort((a, b) => ROLL.bank[a] - ROLL.bank[b] || a - b), SLOT = [];
{ let x = 0, b0 = 0; for (const i of ORD) { if (ROLL.bank[i] !== b0) { x += 4.5; b0 = ROLL.bank[i]; } SLOT[i] = x++; } }   // banks stand apart, room for their names
const NSL = Math.max(...SLOT) + 1, SX = i => WARS.box[0] + 30 + (SLOT[i] + .5) * (WARS.box[1] - WARS.box[0] - 60) / NSL;
const TR = WARS.keys.indexOf('truck_range'), BR = WARS.keys.indexOf('breaking'), SMO = M41.ids.indexOf('smolensk');
const D0 = Date.UTC(1941, 5, 22), MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], dateOf = w => { const d = new Date(D0 + w * 7 * 864e5); return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
// the legend: how many of the 66 the model has right, and which line is which
function legend() {
  const q = __sheet(540, 241, .72, 520, (g, w, h, L) => { const [n, mode] = L, s = h / 250; g.save(); g.scale(s, s); g.save(); g.shadowColor = 'rgba(20,16,10,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = POR.pill; g.beginPath(); g.roundRect(6, 6, 548, 238, 20); g.fill(); g.restore();
    g.fillStyle = POR.pillInk; g.font = `700 50px ${CAPS}`; g.textBaseline = 'alphabetic'; g.fillText(mode ? `MATCH  ${n} / 66` : 'THE FRONT', 34, 74); g.font = `600 27px ${CAPS}`; g.fillStyle = 'rgba(241,234,216,.66)'; if (mode) g.fillText('CITIES ON THE RIGHT SIDE', 36, 108);
    g.fillStyle = 'rgba(241,234,216,.22)'; g.fillRect(34, 124, 492, 2);
    g.lineCap = 'round'; g.lineWidth = 10; g.strokeStyle = POR.gold; g.beginPath(); g.moveTo(36, 166); g.lineTo(116, 166); g.stroke(); g.strokeStyle = POR.cyan; g.setLineDash([20, 13]); g.beginPath(); g.moveTo(36, 216); g.lineTo(120, 216); g.stroke(); g.setLineDash([]);
    g.fillStyle = POR.pillInk; g.font = `700 37px ${CAPS}`; g.fillText('ACTUAL FRONT', 140, 180); g.fillText('SIMULATED FRONT', 140, 230); g.restore(); }, {});
  q.userData.text([[66, 0]]); return q;
}
// the meter: of the 66, how many the model has right, month by month, from December 1941 to the date shown
function meter() {
  const q = __sheet(900, 391, .72, 780, (g, w, h, L) => { const [k] = L, s = h / 330, M = WARS.misses, n = Math.max(1, Math.min(M.length, k)), right = 66 - M[n - 1][1].length; g.save(); g.scale(s, s); g.save(); g.shadowColor = 'rgba(20,16,10,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = POR.pill; g.beginPath(); g.roundRect(6, 6, 748, 318, 22); g.fill(); g.restore();
    g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(241,234,216,.62)'; g.font = `600 28px ${CAPS}`; g.fillText('MATCH WITH REAL HISTORY', 34, 54); g.fillStyle = POR.pillInk; g.font = `700 54px ${CAPS}`; g.fillText(`${Math.round(100 * right / 66)}%`, 34, 116); g.font = `600 26px ${CAPS}`; g.fillStyle = 'rgba(241,234,216,.8)'; g.fillText(`${right} / 66  ·  ${dateOf(M[n - 1][0])}`, 190, 112); g.font = `700 26px ${CAPS}`; g.fillStyle = '#3f8a70'; g.beginPath(); g.arc(560, 45, 10, 0, 7); g.fill(); g.strokeStyle = '#d8463a'; g.lineWidth = 4; g.beginPath(); g.arc(560, 81, 9, 0, 7); g.stroke(); g.fillStyle = '#d8463a'; g.beginPath(); g.arc(560, 81, 4, 0, 7); g.fill(); g.fillStyle = POR.pillInk; g.fillText('RIGHT', 580, 54); g.fillText('WRONG', 580, 90);
    const x0 = 40, x1 = 714, y0 = 300, y1 = 150, bw = (x1 - x0) / M.length; g.fillStyle = 'rgba(241,234,216,.16)'; g.fillRect(x0, y1, x1 - x0, 2); g.font = `600 22px ${CAPS}`; g.fillStyle = 'rgba(241,234,216,.55)'; g.fillText('100%', x1 - 62, y1 - 9);
    for (let i = 0; i < n; i++) { const r = (66 - M[i][1].length) / 66, hh = (y0 - y1) * r; g.fillStyle = i === n - 1 ? POR.gold : 'rgba(233,180,55,.5)'; g.fillRect(x0 + i * bw + 1.5, y0 - hh, bw - 3, hh); }
    g.fillStyle = 'rgba(241,234,216,.5)'; for (const [y, w0] of [[1942, 28], [1943, 80], [1944, 132], [1945, 184]]) { const i = (w0 - 24) / 4; g.fillText(String(y), x0 + i * bw, y0 + 22); } g.restore(); }, {});
  q.userData.text([[1]]); return q;
}
// beside Moscow the map makes room for the platform (parts/theatre.js RING): what is German stands outside the ring, what is Soviet inside it
const MO = M41.ids.indexOf('moscow'), clear = (a, r) => { const dx = a[0] - M41.xy[MO][0], dz = a[1] + M41.xy[MO][1], d = Math.hypot(dx, dz) + .01; if (d < r) { a[0] += dx / d * (r - d); a[1] += dz / d * (r - d); } return a; };
const sideAt = i => M41.changes.reduce((s, [t, j, o]) => j === i && t <= 23.5 ? o : s, M41.owner0[i]);
const PINS = WARS.places.map(([i, ok]) => { const a = [M41.xy[i][0] + 6, -M41.xy[i][1] + 4]; if (i === MO) a[1] += 74; else clear(a, sideAt(i) === 'G' ? 272 : 192); return { i, ok, x: a[0], z: a[1] }; });
// keep the slider closeup focused purely on TRUCK RANGE and BREAKING POINT (no sub-14px micro-labels or right-edge clips)
const NEIGH = [];
const PT = PINS.findIndex(a => a.i === TIK);
function build() {
  const o = new THREE.Group(), g = new THREE.Group(), U = o.userData = { g, cords: [] }; o.add(g);
  const gold = U.gold = brassy({ color: POR.gold, metalness: .35, roughness: .3, emissive: '#c98a10', emissiveIntensity: .42, transparent: true, opacity: 1 }), brass = brassy();
  let tot = 0; for (const c of WARS.line.slice(0, 2)) { const Q = []; c.forEach(([x, y], i) => { const [u, v] = c[i + 1] ?? [x, y], n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 24)); for (let k = 0; k < n; k++) { const px = x + (u - x) * k / n, pz = Math.min(Z0 - 18, -y - (v - y) * k / n); Q.push([px, pz]); } }); Q.forEach(a => clear(a, 238)); for (let r = 0; r < 10; r++) for (let i = 1; i < Q.length - 1; i++) Q[i] = [(Q[i - 1][0] + 2 * Q[i][0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * Q[i][1] + Q[i + 1][1]) / 4];
    const P = new THREE.CatmullRomCurve3(Q.filter((_, i) => i % 2 === 0 || i === Q.length - 1).map(([x, z]) => new THREE.Vector3(x, TH + 8, z)), false, 'catmullrom', .5), L = P.getLength(), n = Math.round(L / 9), t = new THREE.Mesh(new THREE.TubeGeometry(P, n, 7, 10), gold); t.castShadow = true; g.add(named(t, 'real-front')); U.cords.push({ t, n, L, main: !tot }); tot += L; }
  const head = new THREE.SphereGeometry(13, 20, 14), pin = new THREE.CylinderGeometry(1.8, 1.2, 46, 8); pin.translate(0, 23, 0); head.translate(0, 52, 0);
  U.heads = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35 }), 66); U.glow = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .3, metalness: .15 }), 66); U.sticks = new THREE.InstancedMesh(pin, brass, 66);
  for (const m of [U.heads, U.glow, U.sticks]) { m.frustumCulled = false; m.castShadow = m !== U.glow; g.add(m); } U.heads.name = 'pins';
  const stick = (lines, x, z, h, name, cap = 21, left = false) => { const b = named(new THREE.Group(), name), c = callout(lines, cap), mt = new THREE.MeshBasicMaterial({ color: POR.pill, transparent: true, depthWrite: false }), st = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, h, 8), mt); st.position.y = TH + h / 2; c.position.y = TH + h; if (left) c.position.x = -(c.userData.w ?? 0) / 2 + 18; b.add(st, c); b.position.set(x, 0, z); b.userData.op = e => { mt.opacity = .85 * e; c.userData.mat.opacity = e; }; b.visible = false; g.add(b); return b; };
  const nm = U.name = stick(['TIKHVIN', ['ACTUAL: GERMAN  ·  MODEL: SOVIET', '#f3c75f']], PINS[PT].x, PINS[PT].z - 40, 92, 'name-tikhvin');
  const at = id => PINS.find(a => a.i === M41.ids.indexOf(id)); U.verdict = stick([['USSR BREAKS · JAN 1942', '#ff9b7d']], M41.xy[MO][0] + 520, -M41.xy[MO][1] + 330, 95, 'verdict', 34); U.stops = [stick(['STALINGRAD', ['HOLDS', '#8fe0b4']], at('stalingrad').x, at('stalingrad').z - 30, 110, 'name-stalingrad', 30), stick(['KURSK · JUL 1943', ['ACTUAL: SOVIET  ·  MODEL: GERMAN', '#f3c75f']], at('kursk').x, at('kursk').z - 30, 110, 'name-kursk', 30)];
  U.legend = legend(); U.legend.position.set(500, TH + 20, 110); g.add(named(U.legend, 'legend'));
  U.meter = meter(); U.meter.position.set(-1230, TH + 20, 420); g.add(named(U.meter, 'meter'));
  U.tally = readout(440, 140, '0 / 66'); U.tally.position.set(-80, 110, 610); g.add(named(U.tally, 'tally'));
  const ring = new THREE.TorusGeometry(1, .085, 10, 64); ring.rotateX(Math.PI / 2); U.rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 132); U.rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(396), 3); U.rings.frustumCulled = false; g.add(named(U.rings, 'miss-rings'));
  // the panel: walnut, one dark metal plate a bank (as the creator's reference 4.webp), a slot and a knob for each number, the bank's name in front
  const W = WARS.box[1] - WARS.box[0], pn = U.panel = new THREE.Group(); g.add(named(pn, 'panel'));
  const body = new THREE.Mesh(new ADD.RoundedBoxGeometry(W, 150, 330, 4, 12), oakMat(POR.walnut, [.6, .12])); body.position.set(PIV[0], -48, Z0 + 165); body.castShadow = body.receiveShadow = true; pn.add(named(body, 'panel-wood'));
  // its face: brushed bronze, a slot a number, the scale etched beside each
  const bt = (() => { if (__tex.brush) return __tex.brush; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), r = rng(5); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 5200; i++) { const v = 90 + r() * 130 | 0; c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(r() * 1024 - 100, r() * 512, 60 + r() * 400, 1); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 8; return __tex.brush = t; })();
  const sp = (W - 60) / NSL, plateM = new THREE.MeshStandardMaterial({ color: '#3b3d41', metalness: .55, roughness: .5, roughnessMap: bt, bumpMap: bt, bumpScale: .5, envMapIntensity: 1.4 }), screws = new THREE.InstancedMesh(new THREE.CylinderGeometry(5, 5, 3, 16), new THREE.MeshStandardMaterial({ color: '#9a9ea4', metalness: .7, roughness: .35 }), 16);
  ROLL.banks.forEach((_, k) => { const ix = ORD.filter(i => ROLL.bank[i] === k), x0 = SX(ix[0]) - sp * 1.1, x1 = SX(ix[ix.length - 1]) + sp * 1.1, face = new THREE.Mesh(new ADD.RoundedBoxGeometry(x1 - x0, 4, 300, 2, 2), plateM); face.position.set((x0 + x1) / 2, 26.2, Z0 + 162); face.receiveShadow = true; pn.add(named(face, 'panel-face-' + k));
    [[x0 + 14, Z0 + 26], [x1 - 14, Z0 + 26], [x0 + 14, Z0 + 298], [x1 - 14, Z0 + 298]].forEach(([x, z], j) => screws.setMatrixAt(k * 4 + j, new THREE.Matrix4().makeTranslation(x, 28.6, z))); });
  pn.add(named(screws, 'panel-screws'));
  { const [x0, x1, y0, y1] = WARS.box, hw = (x1 - x0) / 2, hd = (y1 - y0) / 2, F = 70; for (const [w, d, x, z] of [[2 * hw + 2 * F, F, PIV[0], PIV[1] - hd - F / 2], [F, 2 * hd + 2, x0 - F / 2, PIV[1]], [F, 2 * hd + 2, x1 + F / 2, PIV[1]], [F, 330, x0 - F / 2, Z0 + 165], [F, 330, x1 + F / 2, Z0 + 165]]) { const m = new THREE.Mesh(new ADD.RoundedBoxGeometry(w, 150, d, 3, 8), w > d ? oakMat(POR.walnut, [.6, .05]) : oakMat('#43301f', [.05, .6])); m.position.set(x, -18, z); m.castShadow = m.receiveShadow = true; pn.add(named(m, 'frame')); } }
  const slot = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 1.2, 176), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 1 }), NS), NT = 11, tick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .8, 1.5), new THREE.MeshStandardMaterial({ color: '#cfc7b6', roughness: .7 }), NS * NT);
  for (let i = 0; i < NS; i++) { slot.setMatrixAt(i, new THREE.Matrix4().makeTranslation(SX(i), 28.2, Z0 + 125)); for (let k = 0; k < NT; k++) { const w = k % 5 ? 5 : 9; tick.setMatrixAt(i * NT + k, new THREE.Matrix4().makeTranslation(SX(i) + 6 + w / 2, 28.3, Z0 + 47 + k * 15.6).scale(new THREE.Vector3(w, 1, 1))); } } slot.receiveShadow = true; pn.add(tick, slot);
  U.banks = ROLL.banks.map((b, k) => { const ix = ORD.filter(i => ROLL.bank[i] === k), x = (SX(ix[0]) + SX(ix[ix.length - 1])) / 2, t = label(`${b} ${ix.length}`, 26, { weight: 700, ink: POR.pillInk, halo: false, track: .08, lean: 1.35 }); t.position.set(x, 30, Z0 + 268); pn.add(named(t, 'bank-' + k)); return t; });
  U.all = callout(['76 UNKNOWNS', 'NOBODY CAN MEASURE THESE'], 40); U.all.position.set(PIV[0], 60, Z0 - 40); U.all.visible = false; pn.add(named(U.all, 'unknowns'));
  { const geo = new THREE.CircleGeometry(1, 96); geo.rotateX(-Math.PI / 2); U.disc = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: 300 }, uA: { value: 0 }, uC: { value: new THREE.Color(POR.amber) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uR, uA; uniform vec3 uC; varying vec2 vP; void main(){ float d = length(vP) * 900.0, f = exp(-max(0.0, d - 60.0) / (2.0 * uR)), w = fwidth(d), an = atan(vP.y, vP.x); float rim = (1.0 - smoothstep(7.0, 7.0 + w * 1.5, abs(d - uR))) * step(.42, fract(an / 6.2832 * 64.0)); gl_FragColor = vec4(uC, uA * (.46 * f * (1.0 - smoothstep(uR * 1.0, uR * 1.45, d)) + .95 * rim)); }` }));
    U.disc.scale.setScalar(900); U.disc.position.set(M41.xy[SMO][0], TH + 3, -M41.xy[SMO][1]); U.disc.renderOrder = 5; U.disc.visible = false; g.add(named(U.disc, 'truck-range'));
    U.rail = callout(['RAILHEAD', 'SMOLENSK'], 20); U.rail.position.set(M41.xy[SMO][0] - 20, TH + 40, -M41.xy[SMO][1] + 70); U.rail.visible = false; g.add(named(U.rail, 'railhead')); }
  U.near = NEIGH.map(([key, t]) => { const i = WARS.keys.indexOf(key), b = label(t, 11.5, { ink: '#5b4a34', halo: false, track: .08 }); b.position.set(SX(i), 42, Z0 + 232); pn.add(named(b, 'name-' + key)); return b; });
  U.knobs = new THREE.InstancedMesh(new ADD.RoundedBoxGeometry(24, 24, 32, 4, 5), clay('#d0a863', { metalness: .25, roughness: .5, envMapIntensity: 1.6 }), NS); U.knobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3).fill(1), 3); U.knobs.castShadow = true; U.knobs.frustumCulled = false; pn.add(named(U.knobs, 'sliders'));
  U.two = [TR, BR].map((i, k) => { const b = new THREE.Mesh(new ADD.RoundedBoxGeometry(27, 27, 36, 4, 6), clay(POR.amber, { roughness: .5, emissive: POR.amber, emissiveIntensity: .3 })); b.castShadow = true; const t = callout(k ? ['65%', 'BREAKING POINT'] : ['300 KM', 'TRUCK RANGE'], 26, { width: 620 }); t.position.set(SX(i), 62, Z0 - 46); pn.add(named(b, k ? 'slider-breaking' : 'slider-truck'), named(t, k ? 'name-breaking' : 'name-truck')); return { b, t, i }; });
  // live map feedback rings linked directly to TRUCK RANGE (concentric brass supply rings) and BREAKING POINT (pulsing crimson stress rings)
  const rg = new THREE.TorusGeometry(1, .016, 8, 96); rg.rotateX(Math.PI / 2);
  U.rangeCenter = [SX(TR) - 18, Z0 - 255];
  U.rangeRings = [0.46, 0.76, 1.06].map((mul, k) => { const m = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#c89232', emissive: '#b87d1e', emissiveIntensity: .45, roughness: .4, metalness: .5, transparent: true, opacity: 0, depthWrite: false })); m.position.set(U.rangeCenter[0], TH + 6, U.rangeCenter[1]); m.visible = false; g.add(named(m, 'truck-ring-' + k)); return { m, mul }; });
  const rdot = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 5, 24), brassy({ emissive: '#b87d1e', emissiveIntensity: .35 })); rdot.position.set(U.rangeCenter[0], TH + 4, U.rangeCenter[1]); rdot.visible = false; g.add(named(rdot, 'truck-hub')); U.rangeDot = rdot;
  U.stressCenters = [[SX(BR) - 55, Z0 - 255]];
  U.stressRings = U.stressCenters.flatMap(([sx, sz], ci) => [0.54, 0.88, 1.16].map((mul, k) => { const m = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#c84032', emissive: '#c84032', emissiveIntensity: .55, roughness: .45, transparent: true, opacity: 0, depthWrite: false })); m.position.set(sx, TH + 6.5, sz); m.visible = false; g.add(named(m, `stress-ring-${ci}-${k}`)); return { m, mul, ci }; }));
  return o;
}
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __c = new THREE.Color(), __d = new THREE.Color();
const back = k => { const c = 1.35, e = Math.max(0, Math.min(1, k)) - 1; return 1 + (c + 1) * e * e * e + c * e * e; };
function update(o, p, ch) {
  const U = o.userData, Z = ch.zoom ?? 1, T = ch.time ?? 0; U.g.visible = (ch.hide ?? 0) < .5; U.g.scale.setScalar(Z); U.g.position.set(PIV[0] * (1 - Z), 0, PIV[1] * (1 - Z));
  const cord = ch.cord ?? 0, ca = ch.cordAlpha ?? 1, off = ch.off ?? 0; U.gold.opacity = ca; for (const { t, n, main } of U.cords) { const k = main ? cord : Math.max(0, cord * 2 - 1); t.visible = k > .002 && ca > .01; t.castShadow = ca > .35; t.geometry.setDrawRange(0, Math.floor(n * k) * 60); }
  let right = 0, rn = 0; const war = ch.war ?? 0, bad = war >= 24 ? new Set(WARS.misses[Math.min(WARS.misses.length - 1, Math.floor((war - 24) / 4))][1]) : null; const miss = ch.miss ?? 0; const pins = ch.pins ?? 0, lit = ch.lit ?? 0, fold = 1 - off;
  PINS.forEach((a, k) => {
    const d = Math.max(0, a.x + 1500) / 2600 * .55 + .004 + ((k * .618) % 1) * .12, t = Math.max(0, Math.min(1, (pins - d) / .3)), y = TH - 6 + (t < .72 ? 150 * (1 - (t / .72) ** 2) : 14 * Math.sin(Math.PI * (t - .72) / .28)), s = t > 0 && a.x > WARS.box[0] ? fold * Math.min(1, t * 6) : 0;
    const wrong = bad ? bad.has(k) : !a.ok, on = wrong ? 0 : smooth((lit - d * .9) / .25), red = wrong ? (bad ? 1 : k === PT ? miss : 0) : 0; __m.compose(__p.set(a.x, y, a.z), __q.identity(), __s.setScalar(s || 1e-5));
    if (on > .5) right++;
    const put = (r, b) => { U.rings.setMatrixAt(rn, __m.compose(__p.set(a.x, TH + 5, a.z), __q.identity(), __s.set(r, r * .8, r))); U.rings.setColorAt(rn++, __c.set('#e7e5dc').lerp(__d.set('#c8372a'), Math.min(1, b))); };
    if (red > .02 && s > .02) { if (k === PT && !bad) { const f = (T * .95) % 1; put(50 * red, 1.5); put((50 + 46 * f) * red, 1.3 * (1 - f)); } else if (bad) put(31, 1.15); }
    __m.compose(__p.set(a.x, y, a.z), __q.identity(), __s.setScalar(s || 1e-5));
    U.heads.setMatrixAt(k, __m); U.sticks.setMatrixAt(k, __m); U.heads.setColorAt(k, __c.set('#f6f3ec'));
    __m.compose(__p.set(a.x, y, a.z), __q, __s.set(s * 1.03 * (on + red > .02 ? 1 : 0) || 1e-5, s * 1.01 * (on + red > .02 ? 1 : 0) || 1e-5, s * 1.03 * (on + red > .02 ? 1 : 0) || 1e-5)); U.glow.setMatrixAt(k, __m); U.glow.setColorAt(k, __c.set('#f6f3ec').lerp(__d.set(red > .02 ? '#c8372a' : '#3f8a70'), red > .02 ? red : on));
  });
  U.rings.count = rn; U.rings.visible = rn > 0; for (const m of [U.heads, U.glow, U.sticks, U.rings]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const tk = ch.tally ?? 0; U.tally.visible = tk > .01; if (war > 0) U.tally.position.set(-1330, 110, -440); else U.tally.position.set(-80, 110, 610); U.tally.userData.mat.opacity = tk; const tt = war >= 199.9 ? '1 IN 6 WRONG' : `${String(right).padStart(2, '\u2007')} / 66`; U.tally.userData.text([tt]);
  const nk = (ch.name ?? 0); U.name.visible = nk > .01; U.name.userData.op(nk); [ch.stal ?? 0, ch.kursk ?? 0].forEach((e, k) => { U.stops[k].visible = e > .01; U.stops[k].userData.op(e); });
  { const lg = ch.legend ?? 0; U.legend.visible = lg > .01; U.legend.userData.mat.opacity = lg; U.legend.userData.text([[right, (ch.lit ?? 0) > .05 ? 1 : 0]]); const me = ch.meter ?? 0; U.meter.visible = me > .01; U.meter.userData.mat.opacity = me; U.meter.userData.text([[war >= 24 ? Math.floor((war - 24) / 4) + 1 : 1]]); const al = ch.unknowns ?? 0; U.all.visible = al > .01; U.all.userData.mat.opacity = al; }
  U.panel.visible = (ch.panel ?? 0) > .01; const roll = ch.roll ?? 0, a = Math.floor(roll), f = smooth(roll - a), at = (k, i) => k <= 0 ? 50 : ROLL.runs[Math.min(ROLL.runs.length, k) - 1].sl[i], val = i => at(a, i) + (at(a + 1, i) - at(a, i)) * f, kz = v => Z0 + 203 - v * 1.56;
  const tries = [ch.truck ?? 0, ch.breaks ?? 0], free = Math.min(1, roll * 3);
  for (let i = 0; i < NS; i++) { const two = i === TR ? tries[0] : i === BR ? tries[1] : 0; U.knobs.setMatrixAt(i, __m.compose(__p.set(SX(i), 38, kz(val(i))), __q.identity(), __s.setScalar(two > .01 ? 1e-5 : 1))); } U.knobs.instanceMatrix.needsUpdate = true; const hush = 1 - .3 * Math.max(...tries) * (1 - free); for (let i = 0; i < NS; i++) U.knobs.setColorAt(i, __c.setScalar(hush)); U.knobs.instanceColor.needsUpdate = true; U.near.forEach(b => { const e = Math.max(...tries) * (1 - free); b.visible = e > .01; b.userData.mat.opacity = .85 * e; });
  const swings = [0, 0];
  U.two.forEach(({ b, t, i }, k) => { const e = tries[k] * (1 - free); b.visible = t.visible = e > .01; const v = k ? (ch.breakV ?? .65) : (ch.truckV ?? 300), n = k ? (v - .3) / .7 * 100 : (v - 240) / 120 * 100; b.position.set(SX(i), 38 + 9 * back(e), kz(n)); b.material.emissiveIntensity = .3 * e; t.userData.mat.opacity = Math.min(1, e);
    t.userData.text([k ? [`${Math.round(v * 100)}%`, 'BREAKING POINT'] : [`${Math.round(v)} KM`, 'TRUCK RANGE']]); });
  { const bk = ch.broke ?? 0, e = tries[1] * (1 - free) * smooth((Math.abs(bk) - .5) / .4); U.verdict.visible = e > .01; U.verdict.userData.op(e); U.verdict.children[1].userData.text([[bk > 0 ? ['USSR BREAKS · JAN 1942', '#ff9b7d'] : ['USSR HOLDS', '#9fd3b0']]]); }
  { const e = tries[0] * (1 - free); U.disc.visible = U.rail.visible = e > .01; U.disc.material.uniforms.uA.value = e; U.disc.material.uniforms.uR.value = ch.truckV ?? 300; U.rail.userData.mat.opacity = e; }
  // drive live supply-range rings from TRUCK RANGE slider and stress halos from BREAKING POINT slider
  const trVis = 0;
  U.rangeDot.visible = trVis > .02;
  const rBase = 165 + 2.8 * swings[0];
  U.rangeRings.forEach(({ m, mul }, k) => { m.visible = trVis > .02; if (!m.visible) return; const r = Math.max(24, rBase * mul); m.scale.set(r, r * .6, r); m.material.opacity = trVis * (.72 - k * .16); });
  const brVis = 0;
  const sBase = 112 + 2.0 * swings[1];
  U.stressRings.forEach(({ m, mul, ci }, k) => { m.visible = brVis > .02; if (!m.visible) return; const pulse = 1 + .05 * Math.sin(T * 5 + ci * 1.7 + k), r = Math.max(20, sBase * mul * pulse); m.scale.set(r, r * .6, r); m.material.opacity = brVis * (.72 - k * .18) * (.68 + .32 * Math.max(0, swings[1] / 34 + .5)); });
}
