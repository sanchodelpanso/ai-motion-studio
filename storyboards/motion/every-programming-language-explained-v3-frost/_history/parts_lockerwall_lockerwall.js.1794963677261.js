// The lockers: long-term memory as a detail view (chapter 3, scenes 12–14): a wall of four steel lockers standing on the
// paper beside the memory, each one four bytes, numbered on its door (0x400, 0x404, 0x408, 0x40C), thin projection lines
// tying the wall to the memory's rows past DATA; at its left a ledger board, the system's list of who holds each locker.
// The like's locker is the third: its door swings open and shut, a lamp over it lights while it is held, its name plate
// says whose it is, and inside a value shows (42; 0; 42 again, red, overwriting the other part's flag).
// params: addrs, names (the ledger's names for the others), focus (which locker is the like's, 2), proj [[x, y, z], …]
// (where the projection lines end on the memory, from the node).
// door 0 → 1 the focus locker's door swings open (1 → 0 shut); lamp 0 → 1 its lamp; plate: 0 none, 1 like, 2 FREE,
// 3 is_admin (a fraction crossfades; the ledger's row follows; with no holder the ledger says FREE, comment 380); stale 0 → 1 the 42 inside dims
// (free() erases nothing: the bytes stay, only the ledger changes, comment 383); val: 0 empty, 1 42, 2 0, 3 42 red (a fraction crossfades);
// proj 0 → 1 the projection lines draw.
const __lwK = { BODY: '#5b6570', BODYS: '#46505a', DOOR: '#66717c', DOORS: '#525c66', LT: '#eef1f4', INK: '#26282c', SOFT: '#6b6f74', LED: '#ff6a3d', RED: '#e0343f', BOARD: '#2b2d31', TAPE: '#f4f1ea' };
const __lwW = 104, __lwH = 140, __lwD = 70, __lwGAP = 10, __lwPLATES = ['', 'like', 'FREE', 'is_admin'], __lwVALS = ['', '42', '0', '42'];
function __lwC(v) { return Math.max(0, Math.min(1, v)); }
function __lwE(k) { const t = __lwC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
const __lwX = (i, n) => (i - (n - 1) / 2) * (__lwW + __lwGAP);
function build(p) {
  const g = new THREE.Group(), U = {}, addrs = (Array.isArray(p.addrs) ? p.addrs : ['0x400', '0x404', '0x408', '0x40C']).map(String), n = addrs.length, F = Number(p.focus ?? 2);
  const names = (Array.isArray(p.names) ? p.names : ['title', 'views', '', '']).map(String); U.addrs = addrs; U.names = names; U.F = F;
  U.doors = []; U.inside = null;
  addrs.forEach((a, i) => {
    const o = new THREE.Group(); o.position.x = __lwX(i, n); g.add(o);
    o.add(rbox(__lwW, __lwH, __lwD, __lwBODY(), { r: 3, side: __lwK.BODYS }));
    // inside (seen when the door is open): a dark back with the value on a tape
    if (i === F) { const tv = ink(__lwW - 24, 40, (c, W, H, s) => { s = s || {}; const k = Math.floor(s.v || 0), f = (s.v || 0) - k;
        const one = (j, al) => { const v = __lwVALS[j]; if (!v || al <= .01) return; c.save(); c.globalAlpha = al * (j === 1 ? 1 - .58 * (s.st || 0) : 1); c.fillStyle = j === 3 ? '#fde9e7' : __lwK.TAPE; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 6); c.fill(); txt(c, v, W / 2, H / 2 + 1, 24, { font: 'mono', weight: 700, col: j === 3 ? __lwK.RED : __lwK.INK, align: 'center', base: 'middle' }); c.restore(); };
        one(k, 1 - f); if (f > 0) one(k + 1, f); }, { ppu: 10, lit: false, state: {} });
      tv.rotation.x = Math.PI / 2; tv.position.set(0, __lwH * .55, __lwD / 2 + .9); tv.material.depthWrite = false; o.add(tv); U.inside = tv;
      // (on the body's front face, under the closed door: seen only when it opens)
      const back = rbox(__lwW - 12, __lwH - 16, .6, '#1f2328', { r: .3 }); back.position.set(0, 8, __lwD / 2 + .1); o.add(back); }
    // the door, hinged on its left edge, its number and name plate on its face
    const hinge = new THREE.Group(); hinge.position.set(-__lwW / 2 + 3, 0, __lwD / 2 + 1); o.add(hinge);
    const door = new THREE.Group(); door.position.x = (__lwW - 6) / 2; hinge.add(door);
    door.add(rbox(__lwW - 6, __lwH - 8, 3, __lwK.DOOR, { r: 2, side: __lwK.DOORS })).position.y = 4;
    const face = ink(__lwW - 14, __lwH - 18, (c, W, H, s) => { s = s || {};
      for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(16, 16 + k * 9, W - 32, 3.5); }
      txt(c, a, W / 2, H * .52, 21, { font: 'mono', weight: 700, col: __lwK.LT, align: 'center', base: 'middle' });
      const pl = i === F ? (s.plate || 0) : -1, pk = Math.floor(Math.max(0, pl)), pf = Math.max(0, pl) - pk;
      const plate = (t, al) => { if (!t || al <= .01) return; c.save(); c.globalAlpha = al; c.fillStyle = __lwK.TAPE; c.beginPath(); c.roundRect(10, H * .7, W - 20, 24, 4); c.fill(); txt(c, t, W / 2, H * .7 + 13, 13, { font: 'mono', weight: 700, col: t === 'FREE' ? __lwK.SOFT : __lwK.INK, align: 'center', base: 'middle' }); c.restore(); };
      if (i === F) { plate(__lwPLATES[pk], 1 - pf); if (pf > 0) plate(__lwPLATES[pk + 1], pf); } else plate(names[i], 1);
    }, { ppu: 8, lit: false, state: {} });
    face.rotation.x = Math.PI / 2; face.position.set(0, __lwH / 2, 1.7); face.material.depthWrite = false; door.add(face);
    if (i === F) { U.hinge = hinge; U.face = face; const lamp = new THREE.Mesh(__shared('lwLamp', () => new THREE.SphereGeometry(5, 14, 10)), glow(__lwK.LED).clone()); lamp.material.transparent = true; lamp.position.set(0, __lwH + 6, __lwD / 2 - 6); lamp.userData.flat = true; o.add(lamp); U.lamp = lamp; }
    U.doors.push(face);
  });
  // the ledger: the system's list of who holds which locker
  const lx = __lwX(0, n) - __lwW / 2 - 92;
  const board = new THREE.Group(); board.position.set(lx, 0, 0); g.add(board);
  board.add(rbox(150, 6, 150, __lwK.BOARD, { r: 6, side: '#1b1c1f' }));
  U.ledger = ink(142, 142, (c, W, H, s) => { s = s || {};
    txt(c, 'LEDGER', 10, 16, 12, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .22 });
    addrs.forEach((a, i) => { const y = 42 + i * 26; txt(c, a, 10, y, 13, { font: 'mono', weight: 700, col: __lwK.LT, base: 'middle' });
      if (i === F) { const pl = s.plate || 0, pk = Math.floor(pl), pf = pl - pk; // (review 483) every holder's name in the same light ink (FREE grey); a change is a tape change: the old name slides
        // out below and the new one in from above, inside its row (clipped), never a crossfade
        const w = (t, dy) => { txt(c, t || 'FREE', W - 10, y + dy, 13, { font: 'mono', weight: 700, col: (t === 'FREE' || !t) ? '#9aa0a8' : __lwK.LT, align: 'right', base: 'middle' }); };
        const e = pf * pf * (3 - 2 * pf); c.save(); c.beginPath(); c.rect(W / 2, y - 12, W / 2, 24); c.clip(); w(__lwPLATES[pk], e * 22); if (pf > 0) w(__lwPLATES[pk + 1], (e - 1) * 22); c.restore(); }
      else txt(c, names[i] || 'FREE', W - 10, y, 13, { font: 'mono', weight: 700, col: names[i] ? __lwK.LT : '#9aa0a8', align: 'right', base: 'middle' }); });
  }, { ppu: 8, lit: false, state: {} });
  U.ledger.position.y = 6.2; U.ledger.material.depthWrite = false; board.add(U.ledger);
  // projection lines from the wall's right end to the memory's rows
  const ends = (Array.isArray(p.proj) ? p.proj : []).map(q => new THREE.Vector3(...q.map(Number)));
  const xr = __lwX(n - 1, n) + __lwW / 2, starts = [new THREE.Vector3(xr, __lwH, -__lwD / 2), new THREE.Vector3(xr, 0, __lwD / 2)];
  U.proj = ends.slice(0, 2).map((e, i) => { const m = new THREE.Mesh(__shared('lwProj', () => new THREE.CylinderGeometry(.55, .55, 1, 6).translate(0, .5, 0)), mat('#8a8578')); m.userData.a = starts[i]; m.userData.b = e; m.castShadow = false; g.add(m); return m; });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function __lwBODY() { return __lwK.BODY; }
function update(g, p, ch) {
  const U = g.userData, on = __lwE(ch.on ?? 1), door = __lwE(ch.door ?? 0), lamp = __lwC(ch.lamp ?? 0), plate = Math.max(0, Math.min(3, ch.plate ?? 0)), val = Math.max(0, Math.min(3, ch.val ?? 0)), proj = __lwE(ch.proj ?? 1);
  g.visible = on > .002; g.scale.set(1, Math.max(.001, on), 1);
  U.hinge.rotation.y = -1.9 * door;
  U.lamp.visible = lamp > .01; U.lamp.material.opacity = .2 + .8 * lamp;
  const q = (v) => Math.round(v * 24) / 24;
  reink(U.face, { plate: q(plate) }); reink(U.ledger, { plate: q(plate) }); if (U.inside) reink(U.inside, { v: q(val), st: q(Math.max(0, Math.min(1, ch.stale ?? 0))) });
  U.proj.forEach(m => { const a = m.userData.a, b = a.clone().lerp(m.userData.b, proj), L = a.distanceTo(b); m.position.copy(a); m.scale.set(1, Math.max(1e-4, L), 1); if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.visible = proj > .01; });
}
