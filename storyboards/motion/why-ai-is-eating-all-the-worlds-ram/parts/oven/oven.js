// A memory factory as a countertop oven (the creator's sheet B, panel 1): a charcoal satin box with rounded edges on four
// short feet. Its door, hinged at its foot, has a window onto an amber-lit cavity with rails, a real hollow the trays go
// into. A control panel at the right holds a small display (the months a tray bakes) and a dial (how hard the oven is
// run); vents run along its right side. params.w is its width in mm (height .72 w, depth .74 w); params.display lists what
// the display shows. Channels: door (0 shut → 1 open, falling forward), glow (the cavity's light), months (which
// display word, 0 → n), dial (the needle, 0 → 1), grow (CXMT: a new section slides on at its right, 0 → 1).
// Every part that moves is named for the Blender round trip.
const AMBER = '#f0b25c';
function build(p) {
  const w = Number(p.w) || 600, h = w * .72, d = w * .74, FEET = w * .022, o = new THREE.Group(), body = DS.named(new THREE.Group(), 'oven');
  o.add(body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = DS.cyl(w * .022, FEET, 'graphite.900'); f.position.set(sx * (w / 2 - w * .08), 0, sz * (d / 2 - w * .08)); body.add(f); }
  // the shell: a box (depth d) with the cavity cut into its front, made as a pocketed block lying on its back and stood up
  const m = w * .045, DW = w * .64, DH = h * .70, top = h * .12;
  const shell = DS.pocketBox(w, d, h, 'oven', { pockets: [{ x: m, y: top, w: DW, h: DH, r: w * .012 }], depth: d * .8, inset: 0, side: 'oven', floor: 'graphite.900', r: w * .06, bevel: w * .006 });
  shell.rotation.x = Math.PI / 2; shell.position.set(0, FEET + h / 2, -d / 2);
  body.add(DS.named(shell, 'oven-shell'));
  const cx = -w / 2 + m + DW / 2, cy = FEET + h - top - DH / 2, front = d / 2;
  // the cavity's lining, lit from within, seen through the door or the open front; three rails on its walls
  // the light falls off from the cavity's middle to its corners, warmer and darker toward the walls (sheet B1)
  const glowMap = DS.shared('ovenGlow', () => {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
    const g = x.createRadialGradient(N * .5, N * .42, N * .05, N * .5, N * .5, N * .72); g.addColorStop(0, '#fff1cf'); g.addColorStop(.45, '#f3b866'); g.addColorStop(1, '#6e3a12');
    x.fillStyle = g; x.fillRect(0, 0, N, N);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const lightM = new THREE.MeshStandardMaterial({ color: '#2b2118', emissive: '#ffffff', emissiveMap: glowMap, emissiveIntensity: .4, roughness: .6, side: THREE.BackSide });
  const liner = new THREE.Mesh(new THREE.BoxGeometry(DW - 1, DH - 1, d * .8 - 1), lightM); liner.position.set(cx, cy, front - d * .4); body.add(DS.named(liner, 'oven-cavity'));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const rail = DS.line([cx + s * (DW / 2 - 3), cy - DH * .32 + i * DH * .28, front - d * .78], [cx + s * (DW / 2 - 3), cy - DH * .32 + i * DH * .28, front - 4], 3, 'alu');
    rail.castShadow = false; body.add(rail);
  }
  // the door, hinged at its foot: a frame with a window
  const hinge = DS.named(new THREE.Group(), 'oven-door'); hinge.position.set(cx, cy - DH / 2 - 2, front + .5); body.add(hinge);
  const doorW = DW + w * .03, doorH = DH + w * .03, frame = new THREE.Group();
  const outline = [[-doorW / 2, 0], [doorW / 2, 0], [doorW / 2, -doorH], [-doorW / 2, -doorH]];
  const hole = [[0, -doorH / 2, 0]];
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const win = new THREE.Path(); const ww = doorW * .78, wh = doorH * .62, r = 10;
  win.moveTo(-ww / 2 + r, doorH / 2 - wh / 2); win.lineTo(ww / 2 - r, doorH / 2 - wh / 2); win.quadraticCurveTo(ww / 2, doorH / 2 - wh / 2, ww / 2, doorH / 2 - wh / 2 + r);
  win.lineTo(ww / 2, doorH / 2 + wh / 2 - r); win.quadraticCurveTo(ww / 2, doorH / 2 + wh / 2, ww / 2 - r, doorH / 2 + wh / 2); win.lineTo(-ww / 2 + r, doorH / 2 + wh / 2);
  win.quadraticCurveTo(-ww / 2, doorH / 2 + wh / 2, -ww / 2, doorH / 2 + wh / 2 - r); win.lineTo(-ww / 2, doorH / 2 - wh / 2 + r); win.quadraticCurveTo(-ww / 2, doorH / 2 - wh / 2, -ww / 2 + r, doorH / 2 - wh / 2);
  shape.holes.push(win);
  const dg = new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 3, curveSegments: 10 });
  const door = new THREE.Mesh(dg, DS.mat('oven')); door.castShadow = door.receiveShadow = true; frame.add(DS.named(door, 'oven-door-frame'));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: '#3a2a1a', transparent: true, opacity: .32, roughness: .05, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }));
  glass.position.set(0, doorH / 2, 7); frame.add(DS.named(glass, 'oven-glass'));
  // the handle across the door's top
  const handle = DS.line([-doorW * .32, doorH - doorH * .07, 26], [doorW * .32, doorH - doorH * .07, 26], 9, 'alu'); handle.castShadow = true; frame.add(handle);
  for (const s of [-1, 1]) { const post = DS.line([s * doorW * .3, doorH - doorH * .07, 12], [s * doorW * .3, doorH - doorH * .07, 27], 6, 'alu'); frame.add(post); }
  hinge.add(frame);
  // the control panel: a darker inset plate, the display and the dial
  const px0 = -w / 2 + m + DW + m * .9, pw = w / 2 - m * .9 - px0, pcx = px0 + pw / 2;
  const plate = DS.box(pw, DH, 3, 'graphite.900', { bevel: 1 }); plate.position.set(pcx, cy - DH / 2, front - .5); body.add(plate);
  const words = Array.isArray(p.display) && p.display.length ? p.display.map(String) : ['NOV', 'DEC', 'JAN', 'FEB'];
  const disp = DS.printFront(pw * .78, pw * .34, (c, cw, ch, s) => {
    c.fillStyle = '#0b0a09'; DS.rr(c, 0, 0, cw, ch, 2); c.fill();
    DS.text(c, String(s?.t ?? ''), cw / 2, ch / 2, ch * .5, { face: 'numeral', col: AMBER, align: 'center', base: 'middle' });
  }, { ppu: 10, lit: false, state: { t: words[0] } });
  disp.position.set(pcx, cy + DH * .32, front + 3.1); body.add(DS.named(disp, 'oven-display'));
  // the dial: a round face with ticks and an amber needle
  const dr = pw * .36, dial = DS.named(new THREE.Group(), 'oven-dial'); dial.position.set(pcx, cy - DH * .02, front + 3); body.add(dial);
  const faceP = DS.printFront(dr * 2, dr * 2, (c, cw) => {
    const R = cw / 2; c.fillStyle = '#1a1816'; c.beginPath(); c.arc(R, R, R, 0, 6.283); c.fill();
    c.strokeStyle = '#d8cdb8'; c.lineWidth = R * .05;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (.75 + 1.5 * i / 10); c.beginPath(); c.moveTo(R + Math.cos(a) * R * .78, R + Math.sin(a) * R * .78); c.lineTo(R + Math.cos(a) * R * (i % 5 ? .9 : .95), R + Math.sin(a) * R * (i % 5 ? .9 : .95)); c.stroke(); }
  }, { ppu: 12, lit: false });
  faceP.position.set(0, 0, 0); dial.add(faceP);
  const knob = DS.cyl(dr * .42, 8, 'graphite.700'); knob.rotation.x = Math.PI / 2; knob.position.z = 0; dial.add(knob);
  const needle = DS.named(new THREE.Group(), 'oven-needle'); needle.position.z = 9; dial.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(dr * .1, dr * .78, 2), new THREE.MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: .8 })); nm.position.y = dr * .39; needle.add(nm);
  for (let i = 0; i < 2; i++) { const b = DS.box(pw * .26, pw * .14, 4, 'graphite.700', { bevel: 1 }); b.position.set(pcx + (i ? 1 : -1) * pw * .18, cy - DH * .42, front + 1); body.add(b); }
  // vents along the right side
  for (let i = 0; i < 6; i++) { const v = DS.box(2, h * .035, d * .5, 'graphite.950', { bevel: .5 }); v.position.set(w / 2 + .2, FEET + h * .25 + i * h * .07, -d * .05); body.add(v); }
  // CXMT's new section: a smaller box that slides on at the right
  const sec = DS.named(new THREE.Group(), 'oven-section'), sw = w * .42;
  const sb = DS.rbox(sw, h * .82, d * .9, 'oven', { r: w * .05 }); sb.position.y = FEET; sec.add(sb);
  for (let i = 0; i < 3; i++) { const v = DS.box(sw * .7, h * .03, 2, 'graphite.950', { bevel: .5 }); v.position.set(0, FEET + h * .3 + i * h * .12, d * .45 + .5); sec.add(v); }
  sec.visible = false; body.add(sec);
  o.userData.k = { hinge, lightM, glass, disp, words, needle, sec, w, sw, d };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, door = DS.clamp01(ch.door ?? 0), glow = DS.clamp01(ch.glow ?? .5);
  k.hinge.rotation.set(DS.ease.inOut(door) * 1.42, 0, 0);
  k.lightM.emissiveIntensity = .12 + glow * 1.05;
  k.glass.material.opacity = .32 - glow * .12;
  const i = Math.max(0, Math.min(k.words.length - 1, Math.round(ch.months ?? 0)));
  DS.reprint(k.disp, { t: k.words[i] });
  k.needle.rotation.set(0, 0, -(-Math.PI * .75 + Math.PI * 1.5 * DS.clamp01(ch.dial ?? .6)) + Math.PI / 2 * 0);
  const g = DS.clamp01(ch.grow ?? 0);
  k.sec.visible = g > .001;
  k.sec.position.set(k.w / 2 + k.sw / 2 + 2 + (1 - DS.ease.out(g)) * 420, 0, 0);
}
