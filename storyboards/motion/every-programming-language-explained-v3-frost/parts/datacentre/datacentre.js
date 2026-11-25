// The data centre (creator, 2026-11-13, their second picture: "I like the simplicity of the server"): three plain
// charcoal server units stacked, inked by the look like every part. Each unit's front (+z, the face the desk's camera
// sees at yaw 35°) is a slim bezel round one wide recessed mesh panel, a light bracket handle at its left end and a short
// column of status LEDs at its right; its top and side plain with one shallow recessed panel. The stack hovers 4 mm over
// the paper with its own close soft shadow.
// blink: a clock in seconds (a take drives it linearly): every LED blinks on its own fixed rhythm from it (power steady,
// activity flickering, one slow), the same picture for the same value, no randomness.
// lit 0 → 1: the like has arrived (their animation): the middle unit slides out like a drawer and its inside glows teal
// (P.net), its LEDs teal. w, d: kept so older takes still place it (the stack is 44 × 44 × about 51 whatever they say).
// scale: the whole stack bigger or smaller (1). out0, out1, out2 0 → 1 (creator, comment 192: "animate each layer of
// server shift with glow"): that unit (0 the bottom, 2 the top) slides out like a drawer, its front glows teal and its
// LEDs turn teal, while its language is named. rise: how far below its place it starts as on goes 0 → 1 (70), far enough
// to come up from beyond the frame's bottom edge where a near-level camera would otherwise see it pop in.
const UW = 44, UD = 44, UH = 15, GAP = .9, HOVER = 4, N = 3, SLIDE = 13;
function build(p) {
  const g = new THREE.Group(), stack = new THREE.Group(); stack.position.y = HOVER; g.add(stack);
  stack.scale.setScalar(Number(p.scale) > 0 ? Number(p.scale) : 1); stack.position.y = HOVER * stack.scale.x;
  const F = UD / 2, R = UW / 2;
  const BODY = P.server || P.server, SIDE = P.serverSide || P.trace, FACE = P.serverFace || P.serverFace, MESH = P.serverMesh || P.ink;
  const ledG = __shared('dcLed2', () => new THREE.CylinderGeometry(.55, .55, .5, 14).rotateX(Math.PI / 2));
  const leds = [], units = [];
  // the mesh: a dark panel with a fine grid of round holes (a print on the recessed face)
  const meshPrint = (w, h) => {
    const m = ink(w, h, (c, cw, cd) => {
      c.fillStyle = MESH; c.fillRect(0, 0, cw, cd);
      c.fillStyle = P.boardSide;
      for (let y = .9, r = 0; y < cd - .5; y += 1.05, r++) for (let x = .9 + (r % 2) * .52; x < cw - .5; x += 1.05) { c.beginPath(); c.arc(x, y, .34, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 26 });
    m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(w, h); return m;
  };
  for (let i = 0; i < N; i++) {
    const u = new THREE.Group(); u.position.y = i * (UH + GAP); stack.add(u);
    const body = rbox(UW, UH, UD, BODY, { r: 1.2, bevel: .5, side: SIDE }); u.add(body);
    // the front: a bezel plate standing a little proud, the recessed mesh in it
    const bezel = box(UW - 1.2, UH - 1.2, .8, FACE); bezel.position.set(0, .6, F + .35); u.add(bezel);
    const mw = UW - 15, mh = UH - 5;
    const well = box(mw + .6, mh + .6, .3, P.board); well.position.set(1.5, 2.2, F + .65); u.add(well);
    const mesh = meshPrint(mw, mh); mesh.position.set(1.5, 2.5 + mh / 2, F + .82); u.add(mesh);
    // the handle: a light bracket at the left end
    const hx = -R + 3.6;
    const hb = box(1.4, UH - 4.6, 1.3, '#9aa3a7'); hb.position.set(hx, 2.3, F + 1.1); u.add(hb);
    for (const y of [2.3, UH - 3.7]) { const arm = box(2.6, 1, 1.6, '#9aa3a7'); arm.position.set(hx + .6, y, F + .9); u.add(arm); }
    // the LEDs: a short column at the right end
    // (review 454) idle LEDs are all one quiet dim green; teal only while their drawer is out, never orange
    [['power', P.right], ['act', P.right], ['act', P.right], ['slow', P.right]].forEach(([kind, col], k) => {
      const m = new THREE.Mesh(ledG, mat(P.ink)); m.position.set(R - 3.4, UH - 3.4 - k * 2.4, F + .95); u.add(m);
      leds.push({ m, i, k, kind, on: glow(col) });
    });
    // the side and top: one shallow recessed panel each
    const sp = box(.3, UH - 6, UD - 12, SIDE); sp.position.set(R + .02, 3, -2); u.add(sp);
    if (i === N - 1) { const tp = box(UW - 10, .3, UD - 10, FACE); tp.position.set(0, UH + .01, -1); u.add(tp); }
    // the drawer's inside, seen only when it slides out: a teal glowing tray under its top
    const tray = new THREE.Mesh(new THREE.PlaneGeometry(UW - 4, UD - 4).rotateX(-Math.PI / 2), glow(P.net || P.net));
    tray.position.set(0, UH + .25, 0); tray.visible = false; u.add(tray);
    // the front's glow when it slides out: a teal light over the mesh panel, its strength set in update
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(mw + .6, mh + .6), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.net || P.net), transparent: true, opacity: 0, fog: false, depthWrite: false }));
    shine.position.set(1.5, 2.5 + mh / 2, F + .9); shine.visible = false; shine.userData.flat = true; u.add(shine);
    units.push({ u, tray, shine, z: 0 });
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  for (const l of leds) l.m.castShadow = false;
  for (const x of units) { x.tray.castShadow = false; x.shine.castShadow = false; x.shine.receiveShadow = false; }
  g.userData = { leds, units, off: mat(P.ink), net: glow(P.net || P.net), stack, y0: stack.position.y, rise: Number(p.rise) > 0 ? Number(p.rise) : 70 };
  return g;
}
function __dcHash(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
function update(g, p, ch) {
  const u = g.userData, t = Number.isFinite(ch.blink) ? ch.blink : 0, k = Math.max(0, Math.min(1, ch.lit ?? 0)), lit = k > .5;
  // (2026-11-16) on 0 → 1: the stack rises out of the paper to its place (the paper hides what is still below it)
  { const o = Math.max(0, Math.min(1, ch.on ?? 1)), e = eio(o); g.visible = o > .002; u.stack.position.y = u.y0 - (1 - e) * u.rise * (u.stack.scale.x || 1); }
  // the middle unit slides out as a drawer; its tray glows while it is out
  const outs = [ch.out0, ch.out1, ch.out2].map((v, i) => Math.max(i === 1 ? k : 0, Math.max(0, Math.min(1, v ?? 0))));
  u.units.forEach((x, i) => {
    const e = eio(outs[i]);
    x.u.position.z = e * SLIDE;
    // the tray stops under the unit above: only the part slid out shows (scaled from the front edge); the top one has none
    x.tray.visible = e > .02 && i < N - 1;
    if (x.tray.visible) { x.tray.scale.z = Math.max(.02, Math.min(1, (e * SLIDE + .5) / (UD - 4))); x.tray.position.z = (UD - 4) / 2 - (UD - 4) * x.tray.scale.z / 2; }
    x.shine.visible = e > .02; x.shine.material.opacity = .62 * e;
  });
  for (const l of u.leds) {
    let on;
    const out = outs[l.i] > .5;
    if (out) on = true;
    else if (l.kind === 'power') on = true;
    else if (l.kind === 'slow') { const per = 1.6 + __dcHash(l.i, 3) * 1.4; on = ((t / per + __dcHash(l.i, 5)) % 1) < .5; }
    else {
      const per = .11 + __dcHash(l.i, l.k) * .16, burst = 1.2 + __dcHash(l.i + 9, l.k) * 1.6, ph = __dcHash(l.k, l.i + 4);
      on = ((t / burst + ph) % 1) < .62 && ((t / per + ph * 3.7) % 1) < .55;
    }
    const want = !on ? u.off : out ? u.net : l.on;
    if (l.m.material !== want) l.m.material = want;
  }
}
