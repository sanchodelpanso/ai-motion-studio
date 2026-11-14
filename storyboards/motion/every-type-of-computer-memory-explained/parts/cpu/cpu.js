// The processor core, lid off (110 mm square, a model of one): a satin charcoal substrate with gold lands and rows of
// capacitors, the dark silicon die on its underfill, cobalt blocks of logic on the die (four cores and a cache), a ring
// of gold bond pads round its edge wired to gold fingers on the substrate. A coral pulse crosses the die once per
// beat (channel beat counts them: drive it fast and it is only a flicker, at one a second it crosses and stops).
// Parts are named for the Blender round trip (pulse, pulse-trail-1/2 move); pale turns it to an unlit model.
const SW = 110, ST = 3.2, DW = 52, DD = 40, DH = 1.3, UF = .5, DIE_Y = ST + UF, TOP = DIE_Y + DH, BLK = .45;
const RUN = .42;   // the part of a beat the pulse spends crossing; the rest it is gone

function corePrint(x, w, d) {
  // standard-cell rows and a few wide buses, lighter cobalt on cobalt
  x.fillStyle = 'rgba(190,210,255,.16)';
  for (let z = .6; z < d - .4; z += .7) x.fillRect(.5, z, w - 1, .22);
  x.fillStyle = 'rgba(220,232,255,.28)';
  for (const f of [.3, .62]) x.fillRect(.5, d * f, w - 1, .5);
  x.fillRect(w * .5, .5, .45, d - 1);
}
function cachePrint(x, w, d) {
  // SRAM arrays: a fine grid of identical cells in blocks
  for (let bx = 0; bx < 2; bx++) for (let bz = 0; bz < 4; bz++) {
    const x0 = .6 + bx * (w - 1.2) / 2, z0 = .6 + bz * (d - 1.2) / 4, W = (w - 1.2) / 2 - .5, D = (d - 1.2) / 4 - .5;
    x.fillStyle = 'rgba(160,190,255,.18)'; x.fillRect(x0, z0, W, D);
    x.fillStyle = 'rgba(225,235,255,.22)';
    for (let i = x0 + .35; i < x0 + W; i += .5) x.fillRect(i, z0, .12, D);
    for (let j = z0 + .35; j < z0 + D; j += .5) x.fillRect(x0, j, W, .12);
  }
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'cpu'); o.add(root);
  // the substrate: satin charcoal, its gold lands round the edge and a gold pin-1 triangle
  root.add(named(rbox(SW, ST, SW, mat('#3a3f47', { rough: .48, env: .7 }), { r: 1.2 }), 'substrate'));
  root.add(named(print(SW - 2, SW - 2, (x, w, d) => {
    x.fillStyle = 'rgba(217,180,90,.55)';
    for (let i = 3; i < w - 3; i += 2.2) for (let j = 3; j < d - 3; j += 2.2) {
      const inner = Math.abs(i - w / 2) < 38 && Math.abs(j - d / 2) < 34;
      if (!inner) { x.beginPath(); x.arc(i, j, .45, 0, 7); x.fill(); }
    }
    x.fillStyle = P.gold; x.beginPath(); x.moveTo(2, 2); x.lineTo(9, 2); x.lineTo(2, 9); x.fill();
  }, { ppu: 7, y: ST + .015, rough: .35 }), 'substrate-lands'));
  // capacitors in rows along each side, outside the wire fingers
  const caps = [], ends = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i < 14; i++) {
    const u = -33 + i * 5.1, v = 44, ry = s % 2 ? 0 : Math.PI / 2;
    const [x, z] = [[u, v], [v, u], [u, -v], [-v, u]][s];
    caps.push([x, ST, z, 1.1, .7, 1.3, ry]);
    for (const e of [-1, 1]) ends.push([x + Math.sin(ry) * e * .85, ST, z + Math.cos(ry) * e * .85, 1.14, .72, .42, ry]);
  }
  root.add(named(group(boxes(caps, mat('#b09a76', { rough: .6 })), boxes(ends, SOLDER())), 'capacitors'));
  // the underfill and the die: dark silicon with a sheen
  root.add(named(at(rbox(DW + 4, UF + .2, DD + 4, mat('#2b2620', { rough: .7 }), { r: .3 }), 0, ST - .1, 0), 'underfill'));
  root.add(named(at(rbox(DW, DH, DD, mat('#1c1f25', { rough: .2, metal: .45, env: 1.1 }), { r: .25 }), 0, DIE_Y, 0), 'die'));
  // blocks of logic: four cores and a cache, cobalt, each printed with its cells
  const coreM = print(13.6, 16.4, corePrint, { ppu: 40, y: 0, rough: .4 }).material, cacheM = print(14.2, 34.4, cachePrint, { ppu: 40, y: 0, rough: .4 }).material;
  const blocks = named(new THREE.Group(), 'logic'); root.add(blocks);
  const block = (cx, cz, w, d, col, printMat, name) => {
    const b = named(new THREE.Group(), name);
    b.add(rbox(w, BLK, d, mat(col, { rough: .38, env: .7 }), { r: .2 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - .4, d - .4), printMat); face.rotation.x = -Math.PI / 2; face.position.y = BLK + .01; face.userData.flat = true; b.add(face);
    b.position.set(cx, TOP, cz); blocks.add(b);
  };
  block(-16.6, -9.2, 13.6, 16.4, P.blue, coreM, 'core-1'); block(-16.6, 9.2, 13.6, 16.4, P.blue, coreM, 'core-2');
  block(-1.6, -9.2, 13.6, 16.4, P.blue, coreM, 'core-3'); block(-1.6, 9.2, 13.6, 16.4, P.blue, coreM, 'core-4');
  block(15.4, 0, 14.2, 34.4, P.blueDeep, cacheM, 'cache');
  // bond pads round the die's edge, each wired to a gold finger fanned out on the substrate
  const pads = [], fingers = [], wires = [], PITCH = 1.5;
  const wire = (a, b) => {
    const mid = a.clone().lerp(b, .35); mid.y = TOP + 2.2;
    wires.push([new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 10, .09, 4, false), null]);
  };
  const side = (n, along, fixed, isX) => {
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * PITCH;
      for (const sg of [-1, 1]) {
        const px = isX ? u : sg * fixed, pz = isX ? sg * fixed : u;
        pads.push([px, TOP, pz, .8, .06, .8]);
        const fx = isX ? u * 1.28 : sg * (fixed + 7.5), fz = isX ? sg * (fixed + 7.5) : u * 1.28;
        fingers.push([fx, ST, fz, isX ? .7 : 2.4, .05, isX ? 2.4 : .7, Math.atan2(isX ? u * .28 : 0, 7.5) * (isX ? -sg : 0)]);
        wire(new THREE.Vector3(px, TOP + .05, pz), new THREE.Vector3(fx, ST + .05, fz - (isX ? sg * .8 : 0)));
      }
    }
  };
  side(Math.floor((DW - 4) / PITCH), DW, DD / 2 - 1, true);
  side(Math.floor((DD - 4) / PITCH), DD, DW / 2 - 1, false);
  root.add(named(boxes(pads, GOLD()), 'bond-pads'));
  root.add(named(boxes(fingers, GOLD()), 'bond-fingers'));
  const wm = new THREE.Mesh(merged(wires), metal('#e2c27a', .18)); wm.castShadow = false; wm.receiveShadow = true;
  root.add(named(wm, 'bond-wires'));
  // the pulse: a coral bar of light across the die, two fainter ones behind it
  const glowMat = (k) => new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.8 * k, roughness: .4 });
  const bar = (name, k) => { const b = named(new THREE.Group(), name); const m = rbox(2.2, .7, DD - 6, glowMat(k), { r: .3 }); m.castShadow = false; b.add(m); b.position.y = TOP + BLK + .05; root.add(b); return b; };
  o.userData.pulse = [bar('pulse', 1), bar('pulse-trail-1', .55), bar('pulse-trail-2', .25)];
  return o;
}

function update(o, p, ch) {
  const b = Math.max(0, ch.beat || 0), f = b - Math.floor(b);
  o.userData.pulse.forEach((m, i) => {
    const g = f - i * .045, cross = Math.max(0, Math.min(1, g / RUN));
    const s = g > 0 && g < RUN ? Math.pow(Math.sin(Math.PI * cross), .6) * (1 - i * .25) : 0;
    m.position.set(-DW / 2 + 3 + (DW - 6) * eio(cross), TOP + BLK + .05, 0);
    m.scale.set(Math.max(.001, s), Math.max(.001, s), 1);
  });
  paleTo(o, ch.pale || 0);
}
