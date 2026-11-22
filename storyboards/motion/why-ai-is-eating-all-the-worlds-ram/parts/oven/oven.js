// A memory factory as a countertop oven (the creator's sheet B1, with F4's gauge; rebuilt 2026-11-16 to B1's
// construction and proportions): nearly as tall as it is wide, a matte charcoal body with well rounded edges under a
// thick lid slab that overhangs it a little; a raised door, hinged at its foot, with a wide bevelled frame round a
// rounded window onto a cavity lit from within (the element under the ceiling, rails on its walls, a wire shelf the
// trays slide along), a slim upright handle at the door's right; a drawer panel under the door; at the right a control
// column: a square display (the months a tray bakes), three buttons (the last red), a cream-faced gauge with a red
// needle and a red zone (how hard the oven is run, sheet F4), the latch; vent slots low at the front of both sides. When
// it glows, a warm spill of its light lies on the paper in front of the door. params.w its width in mm (height .92 w
// with the feet and lid, depth .80 w); params.display what the display shows. Channels: door (0 shut → 1 open, falling
// forward), glow (the cavity's light), months (which display word), dial (the needle, 0 → 1), grow (CXMT: a new
// section slides on at its right). Every part that moves is named for the Blender round trip; with params.model the
// same oven modelled in Blender (blender/models/ram-oven/build.py, the same LAYOUT) plays instead.
const AMBER = '#f4b866';
// the layout, as fractions (blender/models/ram-oven/build.py has the same numbers, scripts/ram-takes.mjs OVEN the
// height and the shelf): x of the width from the left edge, y of the body's height (feet and lid apart) down from its top
const LAYOUT = { H: .92, D: .80, FEET: .006, LID: .095, door: [.10, .775, .045, .77], win: [.16, .725, .11, .655], cav: [.13, .755, .09, .70], shelf: .52,
  handle: [.75, .25, .50], drawer: [.11, .775, .795, .95], col: [.80, .965], disp: [.815, .955, .03, .23], buttons: .28, gauge: [.43, .056], latch: [.585, .665], dep: .78, rails: [.20, .31, .42] };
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
  const L = LAYOUT, w = Number(p.w) || 600, h = w * L.H, d = w * L.D, FEET = w * L.FEET, lidH = h * L.LID, hs = h - lidH - FEET, TOPB = FEET + hs, front = d / 2;
  const X = (f) => -w / 2 + f * w, Y = (f) => TOPB - f * hs;
  const o = new THREE.Group(), body = DS.named(new THREE.Group(), 'oven');
  o.add(body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = DS.cyl(w * .022, FEET, 'graphite.950', { seg: 20 }); f.position.set(sx * (w / 2 - w * .06), 0, sz * (d / 2 - w * .06)); body.add(f); }
  // the shell: a box with the cavity cut into its front (a pocketed block lying on its back, stood up), under the lid
  const [cx0, cx1, cyT, cyB] = L.cav, DW = (cx1 - cx0) * w, DH = (cyB - cyT) * hs, dep = d * L.dep;
  const shell = DS.pocketBox(w, d, hs, 'oven', { pockets: [{ x: cx0 * w, y: cyT * hs, w: DW, h: DH, r: w * .012 }], depth: dep, inset: 0, side: 'graphite.900', floor: 'graphite.900', r: w * .045, bevel: w * .01 });
  shell.rotation.x = Math.PI / 2; shell.position.set(0, FEET + hs / 2, -d / 2);
  body.add(DS.named(shell, 'oven-shell'));
  const lid = DS.rbox(w + w * .014, lidH, d + w * .014, 'oven', { r: w * .03, bevel: 2.6 }); lid.position.y = TOPB + 2.5; body.add(DS.named(lid, 'oven-lid'));
  const cx = X(cx0) + DW / 2, cy = Y(cyB) + DH / 2;
  // ── the cavity, lit from within: five walls glowing (their light falls off from the element in the ceiling), the
  // element, rails on the side walls and the wire shelf, all catching the light
  const glowMs = [];
  const wallM = (kind) => { const mm = new THREE.MeshStandardMaterial({ color: '#1c140d', emissive: '#ffffff', emissiveMap: wallTex(kind), emissiveIntensity: .5, roughness: .7, metalness: 0 }); glowMs.push(mm); return mm; };
  const cav = DS.named(new THREE.Group(), 'oven-cavity'); body.add(cav);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, DH - 2), wallM('wall')); back.position.set(cx, cy, front - dep + 1.2); cav.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(dep - 2, DH - 2), wallM('wall')); sw.rotation.y = -s * Math.PI / 2; sw.position.set(cx + s * (DW / 2 - 1.2), cy, front - dep / 2); cav.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, dep - 2), wallM('ceiling')); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, cy + DH / 2 - 1.2, front - dep / 2); cav.add(ceil);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(DW - 2, dep - 2), wallM('floor')); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, cy - DH / 2 + 1.2, front - dep / 2); cav.add(floor);
  // (2026-11-16, the creator: "insides … like clay oven") moulded clay, no metal: ledges along the side walls with round
  // knobs at the front, a thick clay slab for the shelf the trays slide along, all glowing with the cavity
  const clayM = new THREE.MeshStandardMaterial({ color: '#2a1a0e', emissive: '#f4cd8c', emissiveIntensity: .5, roughness: .85, metalness: 0 }); glowMs.push(clayM);
  const ledge = (y) => { for (const s of [-1, 1]) { const x = cx + s * (DW / 2 - 2), l = DS.line([x, y, front - dep + 2], [x, y, front - 6], 9.6, clayM); l.castShadow = false; cav.add(l); const kb = DS.cyl(6.2, 6, clayM, { seg: 18 }); kb.rotation.z = Math.PI / 2; kb.position.set(x - s * 1.5, y, front - 10); cav.add(kb); } };
  for (const f of L.rails) ledge(Y(f));
  const shelfY = Y(L.shelf), sheet = DS.box(DW - 2, 11, dep - 10, clayM, { bevel: 3 });
  sheet.position.set(cx, shelfY - 11, front - dep / 2 - 3); cav.add(sheet);
  ledge(shelfY - 15);
  // ── the door, hinged at its foot: a raised bevelled frame round the window, a dark gasket, tinted glass, the
  // upright handle at its right
  const [dx0, dx1, dyT, dyB] = L.door, doorW = (dx1 - dx0) * w, doorH = (dyB - dyT) * hs, dcx = X(dx0) + doorW / 2, hingeY = Y(dyB);
  const hinge = DS.named(new THREE.Group(), 'oven-door'); hinge.position.set(dcx, hingeY, front + .5); body.add(hinge);
  const [wx0, wx1, wyT, wyB] = L.win, ww = (wx1 - wx0) * w, wh = (wyB - wyT) * hs, wr = w * .026;
  const hdx = X(wx0) + ww / 2 - dcx, hdy = (Y(wyB) + wh / 2) - (hingeY + doorH / 2);
  const at = (s) => s.getPoints(24).map(v => new THREE.Vector2(v.x + hdx, v.y + hdy));
  const winPts = at(DS.rshape(ww, wh, wr));
  const shape = DS.rshape(doorW, doorH, w * .03); shape.holes.push(new THREE.Path(winPts));
  const frame = new THREE.Group(); frame.position.y = doorH / 2; hinge.add(frame);
  const door = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 10, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 3, curveSegments: 10 }), DS.mat('oven'));
  door.castShadow = door.receiveShadow = true; frame.add(DS.named(door, 'oven-door-frame'));
  const gs = new THREE.Shape(at(DS.rshape(ww + w * .02, wh + w * .02, wr + w * .01))); gs.holes.push(new THREE.Path(winPts));
  const gasket = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 2, bevelEnabled: false, curveSegments: 10 }), DS.mat('graphite.950')); gasket.position.z = 13.5; frame.add(gasket);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: '#e9d2a8', transparent: true, opacity: .12, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.4, depthWrite: false }));
  glass.position.set(hdx, hdy, 7); frame.add(DS.named(glass, 'oven-glass'));
  const [hxf, hyT, hyB] = L.handle, hx = X(hxf) - dcx, hy0 = Y(hyB) - hingeY - doorH / 2, hy1 = Y(hyT) - hingeY - doorH / 2;
  const handle = DS.line([hx, hy0, 27], [hx, hy1, 27], w * .019, 'graphite.800'); handle.castShadow = true; frame.add(handle);
  for (const y of [hy0 + 6, hy1 - 6]) frame.add(DS.line([hx, y, 12], [hx, y, 27], w * .012, 'graphite.800'));
  // ── under the door: the drawer panel, raised, with its slot
  const [rx0, rx1, ryT, ryB] = L.drawer, rw = (rx1 - rx0) * w, rh = (ryB - ryT) * hs;
  const drawer = DS.box(rw, rh, 7, 'oven', { bevel: 2.6 }); drawer.position.set(X(rx0) + rw / 2, Y(ryB), front + 2.5); body.add(DS.named(drawer, 'oven-drawer'));
  const slot = DS.box(w * .24, 5.2, 2, 'graphite.950', { bevel: .6 }); slot.position.set(X(rx0) + rw / 2, Y(ryT) - rh * .2 - 2.6, front + 6); body.add(slot);
  // ── the control column: display, buttons, the gauge, the latch
  const [px0, px1] = L.col, pw = (px1 - px0) * w, pcx = X(px0) + pw / 2;
  const words = Array.isArray(p.display) && p.display.length ? p.display.map(String) : ['NOV', 'DEC', 'JAN', 'FEB'];
  const [qx0, qx1, qyT, qyB] = L.disp, qw = (qx1 - qx0) * w, qh = (qyB - qyT) * hs, qcx = X(qx0) + qw / 2, qcy = Y(qyB) + qh / 2;
  const bez = DS.box(qw, qh, 4, 'graphite.800', { bevel: 1.6 }); bez.position.set(qcx, qcy - qh / 2, front + 1); body.add(bez);
  const disp = DS.printFront(qw - 12, qh - 12, (c, cw, ch, s) => {
    c.fillStyle = '#0d0b0a'; DS.rr(c, 0, 0, cw, ch, 2); c.fill();
    DS.text(c, String(s?.t ?? ''), cw / 2, ch / 2, Math.min(ch * .4, cw * .3), { face: 'numeral', col: AMBER, align: 'center', base: 'middle' });
  }, { ppu: 10, lit: false, state: { t: words[0] } });
  disp.position.set(qcx, qcy, front + 3.6); o.add(DS.named(disp, 'oven-months'));
  for (let i = 0; i < 3; i++) { const b = DS.box(pw * .18, pw * .13, 4.5, i === 2 ? '#b23a2c' : 'graphite.700', { bevel: 1.2 }); b.position.set(pcx + (i - 1) * pw * .27, Y(L.buttons) - pw * .065, front + 1.5); body.add(b); }
  // the gauge (sheet F4): an alu bezel, a cream face with ticks, a red zone past .62, a red needle, a dark cap
  const dr = w * L.gauge[1], dial = DS.named(new THREE.Group(), 'oven-dial'); dial.position.set(pcx, Y(L.gauge[0]), front + 2); body.add(dial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(dr * 1.02, dr * .08, 10, 48), DS.mat('alu')); ring.position.z = 1.5; dial.add(ring);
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
  const [lyT, lyB] = L.latch, lh = (lyB - lyT) * hs, latch = DS.box(pw * .3, lh, 5, 'graphite.700', { bevel: 1.2 }); latch.position.set(pcx, Y(lyB), front + 1.5); body.add(latch);
  for (const s of [-1, 1]) { const ls = DS.box(3.2, lh - 14, 1, 'graphite.950', { bevel: .3 }); ls.position.set(pcx + s * pw * .055, Y(lyB) + 7, front + 6.6); body.add(ls); }
  // ── vent slots low at the front of both sides
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const v = DS.box(1.2, hs * .014, d * .3, 'graphite.950', { bevel: .4 }); v.position.set(s * (w / 2 + .1), FEET + hs * .09 + i * hs * .034, front - d * .29); body.add(v); }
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
        // (review) owned by their mesh: the renderer's fade clones any material that isn't, and the glow keys and the
        // kiln shader would then drive a material no longer drawn
        if (mm && /^oven-glow/.test(mm.name)) { x.material = mm.clone(); x.material.userData.owner = x.uuid; glows.push(x.material); }
        else if (mm && mm.name === 'oven-glass') { x.material = mm.clone(); x.material.userData.owner = x.uuid; x.material.transparent = true; x.material.depthWrite = false; glassM = x.material; x.castShadow = false; }
      });
      // (2026-11-16, review: the kiln read as thin metal rods and a thin board) the model's clay ledges thickened into
      // moulded ribs, their knobs rounder and bigger, the clay shelf twice as thick (it keeps its top, the trays slide
      // along it): each mesh's own geometry, scaled about its middle
      m.updateMatrixWorld(true);
      const thick = (x, kind) => {
        // (review) a geometry's clone shares its userData: without a fresh one it inherited the model's shared flag and
        // was never disposed
        const g = x.geometry = x.geometry.clone(); g.userData = {}; g.computeBoundingBox();
        const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), ax = ['x', 'y', 'z'];
        const order = ax.slice().sort((a, b2) => sz[a] - sz[b2]), sc = new THREE.Vector3(1, 1, 1);
        if (kind === 'ledge') { if (sz[order[2]] > sz[order[1]] * 2.2) { sc[order[0]] = 2.1; sc[order[1]] = 2.1; } else sc.setScalar(1.7); }
        else { sc[order[0]] = 2.3; }
        let pivot = c.clone();
        if (kind === 'shelf') {
          // keep the face that looks up where it is
          const up = new THREE.Vector3(order[0] === 'x' ? 1 : 0, order[0] === 'y' ? 1 : 0, order[0] === 'z' ? 1 : 0).transformDirection(x.matrixWorld);
          pivot[order[0]] = up.y >= 0 ? b.max[order[0]] : b.min[order[0]];
        }
        g.translate(-pivot.x, -pivot.y, -pivot.z); g.scale(sc.x, sc.y, sc.z); g.translate(pivot.x, pivot.y, pivot.z); g.computeBoundingSphere();
      };
      m.traverse((x) => {
        if (!x.isMesh || !x.material) return;
        const nm = x.material.name || '', on = x.name || '';
        if (nm === 'oven-glow-clay' || /^oven-ledge/.test(on)) thick(x, 'ledge');
        else if (nm === 'oven-glow-shelf') thick(x, 'shelf');
      });
      // (2026-11-16, measured against B1) the cavity's light falls off from the element under its ceiling: each glowing
      // wall a little bright near the top and on the element's side, dim and deeper amber toward the floor and the
      // corners, instead of each wall one even glow (that read as flat tan planes)
      m.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), box = new THREE.Box3(), tmp = new THREE.Box3();
      m.traverse((x) => { if (x.isMesh && x.material && /^oven-glow-(back|left|right|top|floor)/.test(x.material.name)) { x.geometry.computeBoundingBox(); tmp.copy(x.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld)); box.union(tmp); } });
      if (!box.isEmpty()) m.traverse((x) => {
        if (!x.isMesh || !x.material || !/^oven-glow/.test(x.material.name)) return;
        const mm = x.material, toRoot = new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld), was = mm.onBeforeCompile, key = mm.customProgramCacheKey;
        const U = { uToRoot: { value: toRoot }, uLo: { value: box.min.clone() }, uHi: { value: box.max.clone() } };
        mm.onBeforeCompile = function (sh, r) {
          was?.call(this, sh, r);
          Object.assign(sh.uniforms, U);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uToRoot; varying vec3 vKiln;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKiln = (uToRoot * vec4(position, 1.0)).xyz;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLo; uniform vec3 uHi; varying vec3 vKiln;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 kq = clamp((vKiln - uLo) / max(uHi - uLo, vec3(1e-3)), 0.0, 1.0);
  float kUp = pow(kq.y, 1.4), kSide = 1.0 - abs(kq.x - 0.32) * 1.1, kDeep = 0.75 + 0.25 * kq.z;
  float kLight = (0.5 + 1.25 * kUp) * (0.8 + 0.3 * kSide) * kDeep + 0.9 * exp(-(pow(kq.x - 0.3, 2.0) * 7.0 + pow(1.0 - kq.y, 2.0) * 10.0));
  totalEmissiveRadiance *= kLight * mix(vec3(1.0, 0.8, 0.56), vec3(1.0, 0.98, 0.93), clamp(kUp * 1.3, 0.0, 1.0));`);
        };
        mm.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|kiln1'; };
        mm.needsUpdate = true;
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
    // (sheet B1) the cavity bright: near white under the element, gold on the shelf, orange in the walls' shade
    // (2026-11-16, review) never blown to white, the ceiling and the corners under the element the least pushed
    // (2026-11-16, the creator: "orange was used only on light and no dark inside", measured against B1: one flat
    // orange over 81% of the cavity, where B1's runs warm white → amber) the model's own gradient textures carry the
    // colour; an amber tint over them and a strength past 1 had flattened them to one orange
    for (const mm of k.m.glows) {
      if (!mm.userData.amber) { mm.userData.amber = true; mm.emissive?.set('#fff6ea'); }
      const soft = /ceiling|top/.test(mm.name) ? .7 : /back|left/.test(mm.name) ? .85 : 1;
      mm.emissiveIntensity = (.3 + glow * 1.0) * soft;
    }
    // (sheet B1) the window a warm haze over the light, not a smoked pane
    if (k.m.glass) k.m.glass.opacity = .2 - glow * .05;
  }
  k.hinge.rotation.set(DS.ease.inOut(door) * 1.42, 0, 0);
  // (review) read off the meshes each frame: a fade may have given a mesh its own copy of a shared glow material
  if (!k.glowMeshes) { k.glowMeshes = []; const set = new Set(k.glowMs); o.traverse((x) => { if (x.isMesh && set.has(x.material)) k.glowMeshes.push(x); }); }
  for (const mesh of k.glowMeshes) { const mm = mesh.material; mm.emissiveIntensity = (mm.metalness > .3 ? .12 : .18) + glow * (mm.metalness > .3 ? .5 : 1.15); }
  k.glass.material.opacity = .2 - glow * .05;
  k.spill.material.opacity = glow * (.07 + .22 * DS.ease.inOut(door));
  const i = Math.max(0, Math.min(k.words.length - 1, Math.round(ch.months ?? 0)));
  DS.reprint(k.disp, { t: k.words[i] });
  k.needle.rotation.set(0, 0, -(-Math.PI * .75 + Math.PI * 1.5 * DS.clamp01(ch.dial ?? .6)));
  const g = DS.clamp01(ch.grow ?? 0);
  k.sec.visible = g > .001;
  k.sec.position.set(k.w / 2 + k.sw / 2 + 2 + (1 - DS.ease.out(g)) * 420, 0, 0);
}
