// A memory factory as a countertop oven (the creator's sheets B1 and F3, rebuilt 2026-11-16 to their construction): a
// matte charcoal body on four rubber feet under a lid plate that overhangs it a little; a raised door, hinged at its
// foot, with a big rounded window onto a cavity lit from within (a bright ceiling, the back wall glowing warm, ribs on
// its walls, a wire shelf), a real hollow the trays go into; under the door a drawer strip; at the right a control
// column: a small display (the months a tray bakes), three buttons, a cream-faced gauge with a red needle and a red zone
// (how hard the oven is run, sheet F4), two more buttons; vent slits low on both sides. When it glows, a warm spill of
// its light lies on the paper in front of the door. params.w its width in mm (height .742 w with the feet, depth
// .74 w); params.display what the display shows. Channels: door (0 shut → 1 open, falling forward), glow (the cavity's
// light), months (which display word), dial (the needle, 0 → 1), grow (CXMT: a new section slides on at its right).
// Every part that moves is named for the Blender round trip.
const AMBER = '#f4b866';
// the cavity's light on each of its walls: a canvas gradient, brightest under the ceiling (the element), warm below
function wallTex(kind) {
  return DS.shared(`ovenWall-${kind}`, () => {
    const W = 256, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    if (kind === 'ceiling') {
      const g = x.createRadialGradient(W / 2, H * .55, 4, W / 2, H * .55, W * .7); g.addColorStop(0, '#fffaf0'); g.addColorStop(.5, '#ffe2ae'); g.addColorStop(1, '#e7a35a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // the element: two glowing bars along it
      x.fillStyle = 'rgba(255,255,250,.9)'; x.fillRect(W * .12, H * .3, W * .76, H * .05); x.fillRect(W * .12, H * .62, W * .76, H * .05);
    } else if (kind === 'floor') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9a5a24'); g.addColorStop(1, '#e8a85e');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else {
      // back and side walls: bright at the top, warm toward the floor, a little darker at the side edges
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe9bf'); g.addColorStop(.3, '#f6bd6c'); g.addColorStop(1, '#b8692a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const e = x.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(110,55,15,.35)'); e.addColorStop(.18, 'rgba(110,55,15,0)'); e.addColorStop(.82, 'rgba(110,55,15,0)'); e.addColorStop(1, 'rgba(110,55,15,.35)');
      x.fillStyle = e; x.fillRect(0, 0, W, H);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
function build(p) {
  const w = Number(p.w) || 600, h = w * .72, d = w * .74, FEET = w * .022, o = new THREE.Group(), body = DS.named(new THREE.Group(), 'oven');
  o.add(body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = DS.cyl(w * .026, FEET, 'graphite.950', { seg: 20 }); f.position.set(sx * (w / 2 - w * .07), 0, sz * (d / 2 - w * .07)); body.add(f); }
  // the shell: a box with the cavity cut into its front (a pocketed block lying on its back, stood up), under the lid
  const m = w * .045, DW = w * .64, DH = h * .70, top = h * .12, lidH = h * .05, hs = h - lidH;
  const shell = DS.pocketBox(w, d, hs, 'oven', { pockets: [{ x: m, y: top - lidH, w: DW, h: DH, r: w * .016 }], depth: d * .8, inset: 0, side: 'graphite.900', floor: 'graphite.900', r: w * .05, bevel: w * .008 });
  shell.rotation.x = Math.PI / 2; shell.position.set(0, FEET + hs / 2, -d / 2);
  body.add(DS.named(shell, 'oven-shell'));
  const lid = DS.rbox(w + w * .014, lidH, d + w * .014, 'oven', { r: w * .055, bevel: Math.min(lidH * .4, w * .012) }); lid.position.y = FEET + hs; body.add(DS.named(lid, 'oven-lid'));
  const cx = -w / 2 + m + DW / 2, cy = FEET + h - top - DH / 2, front = d / 2, dep = d * .8;
  // ── the cavity, lit from within: five walls glowing (their light falls off from the element in the ceiling), ribs
  // on the side walls and a wire shelf, both catching the light
  const glowMs = [];
  const wallM = (kind) => { const mm = new THREE.MeshStandardMaterial({ color: '#1c140d', emissive: '#ffffff', emissiveMap: wallTex(kind), emissiveIntensity: .5, roughness: .7, metalness: 0 }); glowMs.push(mm); return mm; };
  const cav = DS.named(new THREE.Group(), 'oven-cavity'); body.add(cav);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, DH - 2), wallM('wall')); back.position.set(cx, cy, front - dep + 1.2); cav.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(dep - 2, DH - 2), wallM('wall')); sw.rotation.y = -s * Math.PI / 2; sw.position.set(cx + s * (DW / 2 - 1.2), cy, front - dep / 2); cav.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, dep - 2), wallM('ceiling')); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, cy + DH / 2 - 1.2, front - dep / 2); cav.add(ceil);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, dep - 2), wallM('floor')); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, cy - DH / 2 + 1.2, front - dep / 2); cav.add(floor);
  const wireM = new THREE.MeshStandardMaterial({ color: '#6b5640', emissive: '#f7c886', emissiveIntensity: .3, roughness: .35, metalness: .6 }); glowMs.push(wireM);
  const rodR = Math.max(1.2, w * .0035);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const y = cy - DH * .34 + i * DH * .22, rib = DS.line([cx + s * (DW / 2 - 4), y, front - dep + 6], [cx + s * (DW / 2 - 4), y, front - 3], rodR * 2.4, wireM);
    rib.castShadow = false; cav.add(rib);
  }
  const shelfY = cy - DH / 2 + DH * .06;
  for (let i = 0; i <= 10; i++) { const x = cx - DW / 2 + 8 + i * (DW - 16) / 10; const r = DS.line([x, shelfY, front - dep + 8], [x, shelfY, front - 6], rodR * 1.6, wireM); r.castShadow = false; cav.add(r); }
  for (const z of [front - dep + 10, front - dep / 2, front - 8]) { const r = DS.line([cx - DW / 2 + 5, shelfY + rodR, z], [cx + DW / 2 - 5, shelfY + rodR, z], rodR * 2, wireM); r.castShadow = false; cav.add(r); }
  // ── the door, hinged at its foot: a raised frame round a big rounded window, a black gasket, tinted glass, a slim
  // dark handle across its top
  const doorW = DW + w * .06, doorH = DH + w * .05, hingeY = cy - DH / 2 - w * .012;
  const hinge = DS.named(new THREE.Group(), 'oven-door'); hinge.position.set(cx, hingeY, front + .5); body.add(hinge);
  // (the door is centred on its frame group, lifted so its foot is the hinge; the window sits holeDy off its middle,
  // level with the cavity's)
  const ww = DW - w * .025, wh = DH - w * .035, wr = w * .03, holeDy = (cy - hingeY) - doorH / 2;
  const at = (s) => s.getPoints(24).map(v => new THREE.Vector2(v.x, v.y + holeDy));
  const winPts = at(DS.rshape(ww, wh, wr));
  const shape = DS.rshape(doorW, doorH, w * .028); shape.holes.push(new THREE.Path(winPts));
  const frame = new THREE.Group(); frame.position.y = doorH / 2; hinge.add(frame);
  const door = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 10, bevelEnabled: true, bevelThickness: 2.5, bevelSize: 2.5, bevelSegments: 3, curveSegments: 10 }), DS.mat('oven'));
  door.castShadow = door.receiveShadow = true; frame.add(DS.named(door, 'oven-door-frame'));
  const gs = new THREE.Shape(at(DS.rshape(ww + w * .022, wh + w * .022, wr + w * .011))); gs.holes.push(new THREE.Path(winPts));
  const gasket = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 1.5, bevelEnabled: false, curveSegments: 10 }), DS.mat('graphite.950')); gasket.position.z = 12.6; frame.add(gasket);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: '#2a1c12', transparent: true, opacity: .2, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.4, depthWrite: false }));
  glass.position.set(0, holeDy, 6); frame.add(DS.named(glass, 'oven-glass'));
  const hy = doorH / 2 - w * .03;
  const handle = DS.line([-doorW * .3, hy, 24], [doorW * .3, hy, 24], w * .016, 'graphite.800'); handle.castShadow = true; frame.add(handle);
  for (const s of [-1, 1]) frame.add(DS.line([s * doorW * .28, hy, 10], [s * doorW * .28, hy, 25], w * .011, 'graphite.800'));
  // ── under the door: a drawer strip with its slot
  const stripTop = hingeY - w * .014, stripH = Math.max(8, stripTop - (FEET + w * .045));
  const strip = DS.box(doorW, stripH, 4, 'oven', { bevel: 1.4 }); strip.position.set(cx, stripTop - stripH, front - 1); body.add(strip);
  const slot = DS.box(doorW * .3, Math.max(2, stripH * .16), 2, 'graphite.950', { bevel: .5 }); slot.position.set(cx, stripTop - stripH * .5 - stripH * .08, front + 2.4); body.add(slot);
  // ── the control column: display, buttons, the gauge, buttons
  const px0 = -w / 2 + m + DW + m * .9, pw = w / 2 - m * .9 - px0, pcx = px0 + pw / 2;
  const words = Array.isArray(p.display) && p.display.length ? p.display.map(String) : ['NOV', 'DEC', 'JAN', 'FEB'];
  const bez = DS.box(pw * .86, pw * .42, 3, 'graphite.800', { bevel: 1 }); bez.position.set(pcx, cy + DH * .3 - pw * .21, front - .5); body.add(bez);
  const disp = DS.printFront(pw * .74, pw * .3, (c, cw, ch, s) => {
    c.fillStyle = '#0d0b0a'; DS.rr(c, 0, 0, cw, ch, 2); c.fill();
    DS.text(c, String(s?.t ?? ''), cw / 2, ch / 2, ch * .48, { face: 'numeral', col: AMBER, align: 'center', base: 'middle' });
  }, { ppu: 10, lit: false, state: { t: words[0] } });
  disp.position.set(pcx, cy + DH * .3, front + 2.7); o.add(DS.named(disp, 'oven-months'));
  for (let i = 0; i < 3; i++) { const b = DS.box(pw * .17, pw * .1, 3.5, 'graphite.700', { bevel: .8 }); b.position.set(pcx + (i - 1) * pw * .24, cy + DH * .13, front); body.add(b); }
  // the gauge (sheet F4): an alu bezel, a cream face with ticks, a red zone past .62, a red needle, a dark cap
  const dr = pw * .36, dial = DS.named(new THREE.Group(), 'oven-dial'); dial.position.set(pcx, cy - DH * .1, front + 2); body.add(dial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(dr * 1.02, dr * .07, 10, 48), DS.mat('alu')); ring.position.z = 1.5; dial.add(ring);
  const faceP = DS.printFront(dr * 2, dr * 2, (c, cw) => {
    const R = cw / 2, a0 = Math.PI * .75, span = Math.PI * 1.5;
    c.fillStyle = '#f2ead8'; c.beginPath(); c.arc(R, R, R, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(210,58,42,.85)'; c.lineWidth = R * .1; c.beginPath(); c.arc(R, R, R * .8, a0 + span * .62, a0 + span); c.stroke();
    c.strokeStyle = '#1d1a17';
    for (let i = 0; i <= 20; i++) { const a = a0 + span * i / 20, big = i % 5 === 0; c.lineWidth = R * (big ? .05 : .025); c.beginPath(); c.moveTo(R + Math.cos(a) * R * (big ? .66 : .72), R + Math.sin(a) * R * (big ? .66 : .72)); c.lineTo(R + Math.cos(a) * R * .86, R + Math.sin(a) * R * .86); c.stroke(); }
  }, { ppu: 12 });
  faceP.position.set(0, 0, 0); dial.add(faceP);
  const needle = DS.named(new THREE.Group(), 'oven-needle'); needle.position.z = 2.2; dial.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(dr * .07, dr * .8, 1.2), new THREE.MeshStandardMaterial({ color: '#d23a2a', roughness: .4 })); nm.position.y = dr * .36; needle.add(nm);
  const cap = DS.cyl(dr * .12, 3, 'graphite.800', { seg: 20 }); cap.rotation.x = Math.PI / 2; cap.position.z = 1.5; dial.add(cap);
  for (let i = 0; i < 2; i++) { const b = DS.box(pw * .26, pw * .12, 3.5, 'graphite.700', { bevel: .8 }); b.position.set(pcx + (i ? 1 : -1) * pw * .18, cy - DH * .42, front); body.add(b); }
  // ── vent slits low on both sides
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const v = DS.box(1.2, h * .016, d * .34, 'graphite.950', { bevel: .4 }); v.position.set(s * (w / 2 + .1), FEET + h * .1 + i * h * .045, d * .08); body.add(v); }
  // ── the spill of its light on the paper in front of the door
  const spillT = DS.shared('ovenSpill', () => { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); const g = x.createRadialGradient(N / 2, N * .12, 2, N / 2, N * .25, N * .62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(cv); return t; });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(DW * 1.5, DW * 1.1), new THREE.MeshBasicMaterial({ color: '#ffb35e', map: spillT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(cx, .6 - FEET * 0, front + DW * .55); spill.userData.flat = true; spill.castShadow = spill.receiveShadow = false; o.add(DS.named(spill, 'oven-spill'));
  // ── CXMT's new section: a smaller box that slides on at the right
  const sec = DS.named(new THREE.Group(), 'oven-section'), sw = w * .42;
  const sb = DS.rbox(sw, h * .82, d * .9, 'oven', { r: w * .05 }); sb.position.y = FEET; sec.add(sb);
  for (let i = 0; i < 3; i++) { const v = DS.box(sw * .7, h * .03, 2, 'graphite.950', { bevel: .5 }); v.position.set(0, FEET + h * .3 + i * h * .12, d * .45 + .5); sec.add(v); }
  sec.visible = false; o.add(sec);
  o.userData.k = { hinge, glowMs, glass, disp, words, needle, sec, spill, w, sw, d, m: null };
  o.userData.modelRoot = body;
  // (2026-11-16) params.model: the oven modelled in Blender to these same proportions (blender/models/ram-oven, built
  // at w 600), scaled to this one's width; once it lands the code-built body goes and the same channels move its
  // named parts: oven-door (about x), oven-needle (about z), its oven-glow-* lights (each oven its own copies) and glass
  if (p.model) {
    const holder = MODELS.load(String(p.model), (m) => {
      const k = o.userData.k, glows = [];
      let glassM = null;
      m.traverse((x) => {
        if (!x.isMesh) return;
        const mm = x.material;
        if (mm && /^oven-glow/.test(mm.name)) { x.material = mm.clone(); glows.push(x.material); }
        else if (mm && mm.name === 'oven-glass') { x.material = mm.clone(); x.material.transparent = true; x.material.depthWrite = false; glassM = x.material; x.castShadow = false; }
      });
      k.m = { door: m.getObjectByName('oven-door'), needle: m.getObjectByName('oven-needle'), glows, glass: glassM };
      body.visible = false; o.userData.modelRoot = m;
    });
    holder.scale.setScalar(w / 600); o.add(DS.named(holder, 'oven-model'));
  }
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, door = DS.clamp01(ch.door ?? 0), glow = DS.clamp01(ch.glow ?? .5);
  if (k.m) {
    k.m.door?.rotation.set(DS.ease.inOut(door) * 1.42, 0, 0);
    k.m.needle?.rotation.set(0, 0, -(-Math.PI * .75 + Math.PI * 1.5 * DS.clamp01(ch.dial ?? .6)));
    for (const mm of k.m.glows) mm.emissiveIntensity = (mm.metalness > .3 ? .15 : .25) + glow * (mm.metalness > .3 ? .45 : 1.25);
    if (k.m.glass) k.m.glass.opacity = .24 - glow * .08;
  }
  k.hinge.rotation.set(DS.ease.inOut(door) * 1.42, 0, 0);
  for (const mm of k.glowMs) mm.emissiveIntensity = (mm.metalness > .3 ? .12 : .18) + glow * (mm.metalness > .3 ? .5 : 1.15);
  k.glass.material.opacity = .22 - glow * .08;
  k.spill.material.opacity = glow * (.07 + .22 * DS.ease.inOut(door));
  const i = Math.max(0, Math.min(k.words.length - 1, Math.round(ch.months ?? 0)));
  DS.reprint(k.disp, { t: k.words[i] });
  k.needle.rotation.set(0, 0, -(-Math.PI * .75 + Math.PI * 1.5 * DS.clamp01(ch.dial ?? .6)));
  const g = DS.clamp01(ch.grow ?? 0);
  k.sec.visible = g > .001;
  k.sec.position.set(k.w / 2 + k.sw / 2 + 2 + (1 - DS.ease.out(g)) * 420, 0, 0);
}
