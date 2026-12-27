// 3,000 wars as 3,000 cards: each one a real run of the Monte Carlo (viz/wars.py), its map coloured by who held every region
// that week. Row = seed. Cards the filter threw out rise by cause, then tip and fall; the rest close ranks.
// Channels: zoom (the size of one card in widths of the big map: 1 = the big map's own size, 1/30 = a card 100 wide) · show
// (cards unfold) · wk (the week on every card) · count (the number on the counter) · h1 h2 h3 (the USSR broke, Japan attacked,
// over too early: those cards rise) · grow (the first card becomes 3,000, outwards) · home (1 = the first card is drawn here, not the big map) · rimlit (a warm edge on the picked card) · go (seconds since the failed cards were let go) · close · dots (Moscow held) · pick.
const CW = 100, CH = CW * (WARS.box[3] - WARS.box[2]) / (WARS.box[1] - WARS.box[0]), PX = 108, PZ = 72, COLS = 50, ROWS = 60, PIV = [(WARS.box[0] + WARS.box[1]) / 2, -(WARS.box[2] + WARS.box[3]) / 2];
const HOME = 30 * COLS + 25;
// three real rejected wars cleanly spaced in row 32 (cols 23, 28, 31): [card, tag, its cause]
const EX = [[1623, 'USSR OUT · DEC 1942', 1], [1628, 'JAPAN IN · MAY 1943', 2], [1631, 'WAR OVER · NOV 1943', 3]];
const CARDS = (() => {
  const A = Array.from({ length: 3000 }, (_, i) => ({ i, c: i % COLS, r: Math.floor(i / COLS), why: +WARS.cause[i], rnd: (i * .6180339887) % 1, rn2: (i * .7548776662) % 1 }));
  // the kept cards close into an even block: in column order, the same number to a column (so it does not read as a chart)
  const S = A.filter(a => !a.why).sort((a, b) => a.c - b.c || a.r - b.r), per = S.length / COLS;
  S.forEach((a, k) => { a.tc = Math.min(COLS - 1, Math.floor(k / per)); a.to = k - Math.ceil(a.tc * per) - (Math.ceil(per) - 1) / 2; });
  return A;
})();
function build(p) {
  const o = new THREE.Group(), g = new THREE.Group(), U = o.userData = { g }; o.add(g);
  const u = U.u = { uReg: { value: null }, uWars: { value: null }, uWk: { value: 0 }, uDot: { value: 0 }, uPass: { value: 0 }, uDim: { value: 0 }, uPick: { value: 0 }, uName: { value: 0 }, uWarm: { value: 0 }, uM: { value: new THREE.Vector2() }, uWipe: { value: 1 }, uC: { value: ['#eae4d6', '#86a8bd', '#9dbd94', '#6f665c', '#cfcabd'].map(c => new THREE.Color(c)) }, uSea: { value: new THREE.Color('#6f97a8') } };
  const m = M41.xy[M41.ids.indexOf('moscow')]; u.uM.value.set((m[0] - WARS.box[0]) / (WARS.box[1] - WARS.box[0]), (WARS.box[3] - m[1]) / (WARS.box[3] - WARS.box[2]));
  const geo = new THREE.BoxGeometry(CW, 6, CH); geo.translate(0, -3, 0);
  U.row = new THREE.InstancedBufferAttribute(Float32Array.from(CARDS, a => a.i), 1); U.hot = new THREE.InstancedBufferAttribute(new Float32Array(3000), 1); U.lit = new THREE.InstancedBufferAttribute(new Float32Array(3000), 1); geo.setAttribute('aRow', U.row); geo.setAttribute('aHot', U.hot); geo.setAttribute('aLit', U.lit);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRow, aHot, aLit; varying vec3 vP; varying float vTop, vRow, vHot, vLit;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = vec3(position.x / ${CW.toFixed(3)} + .5, position.y, position.z / ${CH.toFixed(3)} + .5); vTop = normal.y; vRow = aRow; vHot = aHot; vLit = aLit;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying float vTop, vRow, vHot, vLit; uniform sampler2D uReg, uWars; uniform float uWk, uDot, uPass, uDim, uPick, uName, uWarm, uWipe; uniform vec2 uM; uniform vec3 uC[5]; uniform vec3 uSea;
      float regAt(vec2 q){ return floor(texture2D(uReg, q).r * 255.0 + .5); }
      vec3 side(float id, float d){ float k = floor(texture2D(uWars, vec2((id - 1.0 + ${WARS.regions}.0 * d + .5) / ${(WARS.regions * WARS.dates).toFixed(1)}, (vRow + .5) / 3000.0)).r * 255.0 / 50.0 + .5); return k < .5 ? uC[0] : k < 1.5 ? uC[1] : k < 2.5 ? uC[2] : k < 3.5 ? uC[3] : uC[4]; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 q = vP.xz; if (abs(vRow - ${HOME}.0) < .5 && q.x > uWipe) discard; float edge = min(min(q.x, 1.0 - q.x) * ${(CW / CH).toFixed(3)}, min(q.y, 1.0 - q.y)); float fw = max(fwidth(q.x), fwidth(q.y)); float rim = (1.0 - smoothstep(.03, .045 + fw, edge)) * mix(1.0, .6, smoothstep(.01, .04, fw));
        vec3 col = vec3(.74, .70, .62); float dotK = 0.0;
        if (vTop > .5) { float id = regAt(q); float d = clamp(uWk / ${WARS.step}.0 - fract(vRow * .618) * .9, 0.0, ${WARS.dates - 1}.0), f = floor(d);
          float far = smoothstep(.004, .012, fw); col = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = (vec2(i < 2 ? -.25 : .25, i == 0 || i == 2 ? -.25 : .25)) * vec2(fwidth(q.x), fwidth(q.y)); float e = regAt(q + o); col += .25 * (e < .5 ? uSea : mix(side(e, f), side(e, min(f + 1.0, ${WARS.dates - 1}.0)), smoothstep(.2, .8, d - f))); }
          vec2 px = vec2(1.0 / 600.0, 1.0 / 370.0) * 1.2; float b = step(.5, abs(regAt(q + vec2(px.x, 0.0)) - id) + abs(regAt(q + vec2(0.0, px.y)) - id)); col *= 1.0 - .4 * b * (1.0 - far);
          float lum = dot(col, vec3(.3, .55, .15)); col = mix(col, lum * vec3(.8, .82, .86) * .6, .8 * min(1.0, vHot * 1.8)); col *= 1.0 - .55 * uName * (1.0 - smoothstep(.5, .9, vHot));
           float md = length((q - uM) * vec2(${(CW / CH).toFixed(3)}, 1.0)); dotK = vLit * uDot * (smoothstep(.085, .035, md) + .45 * smoothstep(.18, .05, md)); col = mix(col, vec3(.80, .77, .69), rim); }
        float mine = step(abs(vRow - uPick), .5); col *= 1.0 - .74 * uDim * (1.0 - mine); dotK *= 1.0 - .55 * uDim * (1.0 - mine); diffuseColor.rgb = col;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, .56, .18) * 1.9 * dotK + vec3(.55, .05, .035) * vHot * (vTop > .5 ? 1.35 * rim : .7);\nfloat wave = uPass * 1.5 - .5 * mod(vRow, 50.0) / 50.0; totalEmissiveRadiance += vec3(.52, .30, .10) * vLit * (vTop > .5 ? rim : .45) * smoothstep(0.0, .25, wave) * (.32 + .28 * (1.0 - smoothstep(.25, .9, wave))) * (1.0 - .85 * uDim * (1.0 - step(abs(vRow - uPick), .5)));\ntotalEmissiveRadiance += vec3(.82, .52, .22) * uWarm * step(abs(vRow - uPick), .5) * (vTop > .5 ? rim * .75 : .35);');
  };
  mat.customProgramCacheKey = () => 'm41-wars';
  const im = U.im = new THREE.InstancedMesh(geo, mat, 3000); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.visible = false; g.add(named(im, 'wars'));
  const tex = (url, k) => MODELS.texture(url).then(t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; u[k].value = t; });
  tex('/scenes/textures/m41-regions.png', 'uReg'); tex('/scenes/textures/m41-wars.png', 'uWars');
  U.tags = EX.map(([i, t]) => { const b = new THREE.Group(), l = label(t, 10.4, { weight: 700, plate: true, track: .08 }), ln = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, 1), new THREE.MeshBasicMaterial({ color: '#c6a56c', transparent: true, depthTest: false })); ln.renderOrder = 29; ln.scale.z = 33; ln.position.set(0, 8, -24.5); ln.rotation.x = .32; b.add(ln, l); b.userData.parts = [l.userData.mat, ln.material]; b.position.set((i % COLS - 25) * PX, 46, (Math.floor(i / COLS) - 30) * PZ + CH / 2 + 40); g.add(named(b, 'tag-' + i)); return b; });
  // the walnut tray: four sides; the back and front close in with the ranks (nothing under the tiles: what fails the test falls out of it)
  U.tray = [0, 1, 2, 3].map(k => { const long = k < 2, m = new THREE.Mesh(new ADD.RoundedBoxGeometry(long ? 50 * PX + 190 : 80, 70, long ? 80 : 100, 3, 8), new THREE.MeshStandardMaterial({ color: '#7a5238', map: oakTex(), roughness: .5 })); m.castShadow = m.receiveShadow = true; g.add(named(m, 'tray-' + k)); return m; });
  U.plate = readout(1120, 250, '3,000 WARS'); g.add(named(U.plate, 'counter')); return o;
}
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __e = new THREE.Euler();
function update(o, p, ch) {
  const U = o.userData, Z = ch.zoom ?? 1, show = ch.show ?? 0, go = ch.go ?? 0, cl = ch.close ?? 0, H = [0, ch.h1 ?? 0, ch.h2 ?? 0, ch.h3 ?? 0, 0], T = ch.time ?? 0; U.g.visible = show > .001; if (!U.g.visible) return;
  U.im.visible = !!(U.u.uReg.value && U.u.uWars.value); U.g.scale.setScalar(30 * Z); U.g.position.set(PIV[0], 0, PIV[1]); U.u.uWk.value = ch.wk ?? 0; U.u.uDot.value = ch.dots ?? 0; U.u.uPass.value = ch.pass ?? 0; U.u.uDim.value = ch.fade ?? 0; U.u.uWarm.value = ch.rimlit ?? 0; const wipe = ch.wipe ?? 1; U.u.uWipe.value = wipe; U.u.uName.value = smooth(Math.max(H[1], H[2], H[3]) * 1.5) * (1 - (ch.untag ?? 0)); const said = H[3] > .2 ? 3 : H[2] > .2 ? 2 : 1, grow = ch.grow ?? 1; let shown = 0; U.u.uPick.value = PICK.i; let gone = 0;
  U.tags.forEach((b, k) => { const e = smooth(H[EX[k][2]] * 2.4) * (1 - (ch.untag ?? 0)); b.visible = e > .01; b.userData.parts.forEach(m => m.opacity = e * (said === EX[k][2] ? 1 : .78)); });
  for (const a of CARDS) {
    let x = (a.c - 25) * PX, z = (a.r - 30) * PZ, y = 0, rx = 0, rz = 0, s = 1, hot = 0, lit = a.why ? 0 : 1;
    if (a.why) {
      const h = smooth(H[a.why] * 1.6 - a.rnd * .6), t = go - (.1 + a.rnd * .55 + Math.hypot(a.c - 25, (a.r - 30) * .7) * .012); y = 26 * h + Math.sin(T * 3 + a.i) * 1.4 * h; const ex = EX.some(e => e[0] === a.i); hot = h * (ex ? said === a.why ? .95 : .6 : .22); if (ex) y += 34 * h * (1 - (ch.untag ?? 0));
      if (t > 0) { gone++; y -= 620 * t * t; rx = (a.rn2 - .3) * 3.2 * t; rz = (a.rnd - .5) * 4 * t; z += 40 * t; hot *= Math.max(0, 1 - t * 1.2); if (y < -1500) s = 0; }
    } else if (cl > 0) { const e = eio(cl * 1.35 - Math.abs(a.c - 24.5) / 25 * .35); z += (a.to * PZ - z) * e; x += ((a.tc - 25) * PX - x) * e; }
    if (a.i === PICK.i) { const k = smooth(ch.pick ?? 0); y += 34 * k; s *= 1 + .1 * k; }
    if (a.i === HOME) { if (wipe <= .001) s = 0; y += 5 * (1 - smooth(grow * 12)); shown++; } else if (grow < 1) { const d = Math.hypot(a.c - 25, (a.r - 30) * .67) / 33.5, e = Math.max(0, Math.min(1, (grow * 1.16 - d) / .16)); if (e <= 0) s = 0; else { const k = eio(e); s *= .35 + .65 * k; x *= .82 + .18 * k; z *= .82 + .18 * k; y += 30 * Math.sin(Math.PI * k); shown++; } }
                                       // the big map itself stands here until it is a card's size
    U.im.setMatrixAt(a.i, __m.compose(__p.set(x, y, z), __q.setFromEuler(__e.set(rx, 0, rz)), __s.setScalar(s || 1e-5))); U.hot.array[a.i] = hot; U.lit.array[a.i] = lit;
  }
  { const k = eio(cl), z0 = -30.5 * PZ + 12.6 * PZ * k - 40, z1 = 29.5 * PZ - 12 * PZ * k + 40, on = grow > .9 ? smooth((grow - .9) * 10) : 0; U.tray.forEach((m, i) => { m.visible = on > .01; m.material.transparent = on < 1; m.material.opacity = on; if (i < 2) m.position.set(-PX / 2, 0, i ? z1 + 20 : z0 - 20); else { m.position.set(i === 2 ? -25.5 * PX - 15 : 24.5 * PX + 15, 0, (z0 + z1) / 2); m.scale.z = (z1 - z0 + 40) / 100; } }); }
  U.im.instanceMatrix.needsUpdate = U.hot.needsUpdate = U.lit.needsUpdate = true;
  const n = Math.max(1, (grow < 1 ? shown : 3000) - gone), k = eio(cl); U.plate.position.set(-25, 0, 30 * PZ + 235 + (17.5 * PZ - 30 * PZ) * k); const up = ch.counter ?? 1; U.plate.visible = up > .01; U.plate.userData.mat.opacity = up;
  if (n !== U.n) { U.n = n; U.plate.userData.text([`${n.toLocaleString('en-US').padStart(5, '\u2007')} ${n === 1 ? 'WAR' : 'WARS'}`]); }
}
// the card the film goes down to: a kept war near the middle
const PICK = CARDS.filter(a => !a.why).reduce((b, a) => Math.hypot((a.tc - 25) * PX, (a.to - 2) * PZ) < Math.hypot((b.tc - 25) * PX, (b.to - 2) * PZ) ? a : b);
