// A home desktop PC with its side panel off (who-gets-the-trays, altman, fewer-pcs; rebuilt 2026-11-16 for the sheets'
// product-shot detail): a graphite mid-tower on four feet, a meshed front with an alu trim and a power button, a vent
// grille on top; inside, the motherboard on the far wall with a tower cooler (fin stack and fan), two RAM sticks standing
// in their slots, a graphics card with two fans, the power supply under its shroud; the tinted glass side panel leaning
// off. Channels: glow (the two sticks lit cobalt from within, 0 → 1), open (the side panel off, 0 → 1).
function mesh(dark) {
  return DS.shared(`pcMesh${dark ? 1 : 0}`, () => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const x = cv.getContext('2d');
    x.fillStyle = dark ? '#1c1d20' : '#2b2d31'; x.fillRect(0, 0, 256, 512);
    x.fillStyle = 'rgba(0,0,0,.75)';
    for (let j = 0; j < 64; j++) for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(4 + i * 8 + (j % 2) * 4, 4 + j * 8, 2.4, 0, 6.283); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'pc'); o.add(g);
  const W = 200, H = 420, D = 400, F = 10;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = DS.cyl(10, F, 'graphite.950', { seg: 16 }); f.position.set(sx * (W / 2 - 22), 0, sz * (D / 2 - 30)); g.add(f); }
  // the case: back, top, bottom, far side and front as slabs, open toward +x (its near side)
  const shell = new THREE.Group(); shell.position.y = F; g.add(shell);
  const wall = (w, h, d, x, y, z, look) => { const m = DS.box(w, h, d, look ?? 'oven', { bevel: 1.6 }); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; shell.add(m); return m; };
  wall(6, H, D, -W / 2 + 3, 0, 0); wall(W, 8, D, 0, H - 8, 0); wall(W, 10, D, 0, 0, 0); wall(W, H, 6, 0, 0, -D / 2 + 3);
  wall(W, H, 14, 0, 0, D / 2 - 7);
  // the front: a mesh panel inset, an alu trim down its edge, the power button near the top
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(W - 34, H - 70), new THREE.MeshStandardMaterial({ map: mesh(true), roughness: .7, metalness: .2 })); fm.position.set(-6, H / 2 - 10, D / 2 + .3); shell.add(fm);
  const trim = DS.box(3, H - 30, 2, 'alu', { bevel: .6 }); trim.position.set(W / 2 - 16, 15, D / 2 + .3); shell.add(trim);
  const btn = new THREE.Mesh(new THREE.TorusGeometry(6, 1.4, 8, 24), DS.mat('alu')); btn.position.set(W / 2 - 30, H - 24, D / 2 + 1); shell.add(btn);
  const btnLed = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), new THREE.MeshBasicMaterial({ color: '#f4efe4' })); btnLed.position.set(W / 2 - 30, H - 24, D / 2 + .9); shell.add(btnLed);
  // the top's vent
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(W - 50, D - 120), new THREE.MeshStandardMaterial({ map: mesh(false), roughness: .7, metalness: .2 })); tv.rotation.x = -Math.PI / 2; tv.position.set(-4, H + .3, -20); shell.add(tv);
  // inside: the board on the far wall
  const board = DS.pcb(300, 2, 260, { role: 'board' }); board.rotation.set(0, 0, -Math.PI / 2); board.position.set(-W / 2 + 7, H - 190, -10); shell.add(board);
  // the tower cooler: a fin stack on a heat pipe block, its fan in front
  const fins = new THREE.Group(); fins.position.set(-W / 2 + 62, H - 140, -50); shell.add(fins);
  for (let i = 0; i < 18; i++) { const f = DS.box(100, 1.2, 70, 'alu', { bevel: .2 }); f.position.y = i * 5.2; fins.add(f); }
  const fan = DS.cyl(42, 22, 'graphite.900', { seg: 32 }); fan.rotation.x = Math.PI / 2; fan.position.set(0, 46, 46); fins.add(fan);
  const hub = DS.cyl(14, 24, 'graphite.700', { seg: 24 }); hub.rotation.x = Math.PI / 2; hub.position.set(0, 46, 46); fins.add(hub);
  // the RAM: two sticks standing in their slots beside the cooler, lit cobalt from within
  const sticks = [];
  // (a stick's length upright, its chips facing +z, its contacts down into the board's slot at -x)
  const upright = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0));
  for (let i = 0; i < 2; i++) { const st = RAM.stick(40 + i); st.quaternion.setFromRotationMatrix(upright); st.scale.setScalar(.95); st.position.set(-W / 2 + 25, H - 150, 34 + i * 13); shell.add(DS.named(st, `pc-stick-${i + 1}`)); sticks.push(st); }
  const glowM = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(60, 150), glowM); glow.rotation.y = Math.PI / 2; glow.position.set(-W / 2 + 40, H - 160, 40); shell.add(glow);
  // the graphics card: a dark shroud with two fans, across the board under the cooler
  const gpu = new THREE.Group(); gpu.position.set(-W / 2 + 60, H - 235, 10); shell.add(gpu);
  const shroud = DS.box(110, 40, 280, 'graphite.800', { bevel: 3 }); gpu.add(shroud);
  for (const z of [-70, 70]) { const gf = DS.cyl(38, 3, 'graphite.950', { seg: 32 }); gf.rotation.z = Math.PI / 2; gf.position.set(56, 20, z); gpu.add(gf); const gh = DS.cyl(12, 4, 'graphite.700', { seg: 20 }); gh.rotation.z = Math.PI / 2; gh.position.set(57, 20, z); gpu.add(gh); }
  const strip = DS.box(2, 6, 200, 'alu', { bevel: .4 }); strip.position.set(56, 34, 0); gpu.add(strip);
  // the power supply's shroud along the floor
  const psu = DS.box(W - 12, 70, D - 20, 'graphite.800', { bevel: 2 }); psu.position.set(0, 10, 0); shell.add(psu);
  // the glass side panel, tinted, leaning off
  const panel = DS.named(new THREE.Mesh(new ADD.RoundedBoxGeometry(6, H - 16, D - 16, 2, 2), new THREE.MeshPhysicalMaterial({ color: '#4a4e55', transparent: true, opacity: .32, roughness: .05, metalness: 0, clearcoat: 1, envMapIntensity: 1.3, depthWrite: false })), 'pc-panel');
  g.add(panel); panel.visible = !Number(p.noPanel);   // (2026-11-16) a frontal still looks in through the open side: the leaning panel stood in the way
  o.userData.k = { g, glowM, panel, W, H, F };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, open = DS.ease.inOut(DS.clamp01(ch.open ?? 1)), glow = DS.clamp01(ch.glow ?? 0);
  k.panel.position.set(k.W / 2 + 3 + open * 92, k.F + k.H / 2, open * 40); k.panel.rotation.set(0, open * .35, -open * .12);
  k.glowM.opacity = glow * .85;
}
