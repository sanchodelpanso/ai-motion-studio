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
// mark 0 → 1 (comment 697) a thin light ring round the focus locker's number on its door and its row on the ledger; proj 0 → 1 the projection lines draw; pick 0 → 1 (review, scene 12) a thin light ring round the focus locker's row on the ledger: the system
// picking that locker (FREE until its plate flips to like, then the ring eases off).
// dim 0 → 1 (comment 1059, the creator: "3 lockers besides 408, dimmed so they don't take attention") the other lockers fade
// toward the paper, their doors' numbers and plates thinned; the like's locker stays as it is.
// (frosted try 2026-11-26, the creator's locker picture) white plastic lockers, big dark mono numbers, the like's locker and the last in
// smoky white glass, the like's glowing orange from inside while held (lamp); the ledger white with dark type
const __lwK = { BODY: '#f1f2f4', BODYS: '#d8dce1', DOOR: '#f7f8f9', DOORS: '#dfe2e6', LT: '#2b2e33', INK: P.ink, SOFT: P.inkSoft, LED: P.signal, RED: P.wrong, BOARD: '#f4f5f7', TAPE: '#eceef1' };
// (frosted, the creator's locker picture 2026-11-26, 'replicate this style as close as possible') a locker is a rounded white
// box on a small plinth, a lid on top parted from the body by a thin seam, a raised door with rounded corners under the
// lid, two hinge tabs on the door's hinged edge, a handle slot, the number big and dark, a recessed name plate
const __lwFOOT = 4, __lwCAP = 26, __lwSEAM = 1.6, __lwBH = 140 - __lwFOOT - __lwCAP - __lwSEAM, __lwDH = __lwBH - 10, __lwDY = __lwFOOT + 5;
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
    const glass = i === F || i === n - 1;
    { const pl = rbox(__lwW - 12, __lwFOOT + 2, __lwD - 12, '#c6cbd2', { r: 5, bevel: .3 }); o.add(pl);
      const body = rbox(__lwW, __lwBH, __lwD, __lwBODY(), { r: 9, bevel: 2.2, side: __lwK.BODYS }); body.position.y = __lwFOOT; if (glass) body.material = frostGlass({ trans: .76, rough: .6, thick: 6 }); o.add(body);
      // (a glass locker has no opaque seam slab: it would hide the light inside from above)
      if (!glass) { const seam = rbox(__lwW - 3.4, __lwSEAM + 5, __lwD - 3.4, '#bfc5cc', { r: 8, bevel: .2 }); seam.position.y = __lwFOOT + __lwBH - 2.5; o.add(seam); }
      const cap = rbox(__lwW, __lwCAP, __lwD, __lwBODY(), { r: 9, bevel: 3.4, side: __lwK.BODYS }); cap.position.y = __lwFOOT + __lwBH + __lwSEAM; if (glass) cap.material = frostGlass({ trans: .76, rough: .6, thick: 6 }); o.add(cap); }
    // held: a soft orange glow in the lid, as light from inside (a print on the lid's top, a radial fade; its strength is lamp)
    // (frosted, the creator's locker picture and comments 1100–1108: "glowing from inside through muted glass") held: a warm light
    // inside the glass locker (body and lid), seen softened through the frost; its colour rises from the glass's own pale with lamp
    if (i === F) { const core = new THREE.Mesh(__shared('lwCore', () => new ADD.RoundedBoxGeometry(__lwW - 34, __lwH - 54, __lwD - 30, 3, 6)), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), fog: false }));
      core.position.y = __lwFOOT + (__lwH - __lwFOOT) * .48; core.castShadow = false; core.userData.flat = true; core.visible = false; o.add(core); U.core = core; }
    // inside (seen when the door is open): a dark back with the value on a tape
    if (i === F) { const tv = ink(__lwW - 24, 40, (c, W, H, s) => { s = s || {}; const k = Math.floor(s.v || 0), f = (s.v || 0) - k;
        const one = (j, al) => { const v = __lwVALS[j]; if (!v || al <= .01) return; c.save(); c.globalAlpha = al * (j === 1 ? 1 - .58 * (s.st || 0) : 1); c.fillStyle = j === 3 ? '#ffffff' : __lwK.TAPE; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 6); c.fill(); txt(c, v, W / 2, H / 2 + 1, 24, { font: 'mono', weight: 700, col: j === 3 ? __lwK.RED : __lwK.INK, align: 'center', base: 'middle' }); c.restore(); };
        one(k, 1 - f); if (f > 0) one(k + 1, f); }, { ppu: 10, lit: false, state: {} });
      tv.rotation.x = Math.PI / 2; tv.position.set(0, __lwH * .55, __lwD / 2 + .9); tv.material.depthWrite = false; o.add(tv); U.inside = tv;
      // (on the body's front face, under the closed door: seen only when it opens)
      const back = rbox(__lwW - 24, __lwDH - 8, .6, '#dfe3e8', { r: .3 }); back.position.set(0, __lwDY + 4, __lwD / 2 + .1); back.visible = false; o.add(back); U.back = back; }
    // the door, hinged on its left edge, its number and name plate on its face
    const hinge = new THREE.Group(); hinge.position.set(-__lwW / 2 + 7, 0, __lwD / 2 + .6); o.add(hinge);
    const door = new THREE.Group(); door.position.x = (__lwW - 14) / 2; hinge.add(door);
    // (the door a slab laid flat and stood up, so its rounded corners are the front's)
    { const dm = rbox(__lwW - 14, 3.4, __lwDH, __lwK.DOOR, { r: 7, bevel: .9, side: __lwK.DOORS }); dm.rotation.x = Math.PI / 2; if (glass) dm.material = smokyGlass('#f7f8fa', { trans: .7 }); dm.position.y = __lwDY + __lwDH / 2; door.add(dm);
      for (const k of [.2, .8]) { const tab = rbox(5, 11, 5, __lwK.DOOR, { r: 1.2, bevel: .5, side: __lwK.DOORS }); tab.position.set(-(__lwW - 14) / 2 - .5, __lwDY + __lwDH * k - 5.5, 1); door.add(tab); } }
    const face = ink(__lwW - 22, __lwDH - 8, (c, W, H, s) => { s = s || {};
      // a handle slot near the top and an empty recessed plate near the bottom, as on the creator's lockers
      c.fillStyle = 'rgba(38,44,54,.20)'; c.beginPath(); c.roundRect(12, 9, W - 24, 6, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(14, 15, W - 28, 1);
      const py = H * .73, ph = 19;
      c.fillStyle = 'rgba(38,44,54,.10)'; c.beginPath(); c.roundRect(8, py, W - 16, ph, 4); c.fill(); c.strokeStyle = 'rgba(38,44,54,.14)'; c.lineWidth = 1; c.beginPath(); c.roundRect(8, py, W - 16, ph, 4); c.stroke();
      // held: the door's edge glows orange, a soft line as in the picture
      if (i === F && (s.lp || 0) > .01) glowBand(c, 4, 4, W - 8, H - 8, 6, { a: s.lp, fill: .07, line: 2, blur: 5 });
      txt(c, a, W / 2, H * .47, 24, { font: 'mono', weight: 700, col: __lwK.LT, align: 'center', base: 'middle' });
      if (i === F && (s.mk || 0) > .01) { glowBand(c, W / 2 - 39, H * .47 - 15, 78, 28, 6, { a: s.mk, fill: 0, line: 1.6, blur: 4 }); } // (comment 697) mark: a thin light ring round the locker's number as it is said
      const pl = i === F ? (s.plate || 0) : -1, pk = Math.floor(Math.max(0, pl)), pf = Math.max(0, pl) - pk;
      const plate = (t, al) => { if (!t || al <= .01) return; c.save(); c.globalAlpha = al; c.fillStyle = __lwK.TAPE; c.beginPath(); c.roundRect(8, py, W - 16, ph, 4); c.fill(); txt(c, t, W / 2, py + ph / 2 + 1, 12.5, { font: 'mono', weight: 700, col: t === 'FREE' ? __lwK.SOFT : __lwK.INK, align: 'center', base: 'middle' }); c.restore(); };
      if (i === F) { plate(__lwPLATES[pk], 1 - pf); if (pf > 0) plate(__lwPLATES[pk + 1], pf); } else plate(names[i], 1);
    }, { ppu: 8, lit: false, state: {} });
    face.rotation.x = Math.PI / 2; face.position.set(0, __lwDY + __lwDH / 2, 3.6); face.material.depthWrite = false; door.add(face);
    if (i === F) { U.hinge = hinge; U.face = face; const lamp = new THREE.Mesh(__shared('lwLamp', () => new THREE.SphereGeometry(5, 14, 10)), glow(__lwK.LED).clone()); lamp.material.transparent = true; lamp.position.set(0, __lwH + 6, __lwD / 2 - 6); lamp.userData.flat = true; lamp.visible = false; o.add(lamp); U.lamp = lamp; }
    U.doors.push(face);
    // (comment 1059) the others' own materials (copies), so dim can wash them toward the paper without touching the shared ones
    if (i !== F) { const mats = []; o.traverse(m => { if (!m.isMesh || m === face) return; const one = (x) => { const c = x.clone(); mats.push({ m: c, c0: c.color ? c.color.clone() : null }); return c; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); });
      (U.others = U.others || []).push({ mats, face }); }
    else if (U.core) U.core.userData.flat = true;
  });
  // the ledger: the system's list of who holds which locker
  const lx = __lwX(0, n) - __lwW / 2 - 92;
  const board = new THREE.Group(); board.position.set(lx - 14, 0, 0); board.scale.set(1.2, 1, 1.2); g.add(board); U.board = board; // (review, scene 12) the ledger a fifth larger, its right edge where it was: its names read on a phone, clear of the padlock in scene 14
  board.add(rbox(150, 6, 150, __lwK.BOARD, { r: 6, side: '#d9dde2' }));
  U.ledger = ink(142, 142, (c, W, H, s) => { s = s || {};
    txt(c, 'LEDGER', 10, 16, 12, { font: 'cond', weight: 800, col: P.memorySide, base: 'middle', track: .22 });
    const pk = Math.max(s.pick || 0, s.mark || 0);
    if (pk > .01 && F >= 0) { const yf = 42 + F * 26; glowBand(c, 3.5, yf - 14, W - 7, 28, 5, { a: pk, fill: 0, line: 1.4, blur: 4 }); } // the system picks this row
    addrs.forEach((a, i) => { const y = 42 + i * 26; txt(c, a, 10, y, 13, { font: 'mono', weight: 700, col: __lwK.LT, base: 'middle' });
      if (i === F) { const pl = s.plate || 0, pk = Math.floor(pl), pf = pl - pk; // (review 483) every holder's name in the same light ink (FREE grey); a change is a tape change: the old name slides
        // out below and the new one in from above, inside its row (clipped), never a crossfade
        const w = (t, dy) => { txt(c, t || 'FREE', W - 10, y + dy, 13, { font: 'mono', weight: 700, col: (t === 'FREE' || !t) ? '#9aa0a8' : __lwK.LT, align: 'right', base: 'middle' }); };
        const e = pf * pf * (3 - 2 * pf); c.save(); c.beginPath(); c.rect(W / 2, y - 12, W / 2, 24); c.clip(); w(__lwPLATES[pk], e * 22); if (pf > 0) w(__lwPLATES[pk + 1], (e - 1) * 22); c.restore(); }
      else txt(c, names[i] || 'FREE', W - 10, y, 13, { font: 'mono', weight: 700, col: names[i] ? __lwK.LT : P.memorySide, align: 'right', base: 'middle' }); });
  }, { ppu: 8, lit: false, state: {} });
  U.ledger.position.y = 6.2; U.ledger.material.depthWrite = false; board.add(U.ledger);
  // projection lines from the wall's right end to the memory's rows
  const ends = (Array.isArray(p.proj) ? p.proj : []).map(q => new THREE.Vector3(...q.map(Number)));
  const xr = __lwX(n - 1, n) + __lwW / 2, starts = [new THREE.Vector3(xr, __lwH, -__lwD / 2), new THREE.Vector3(xr, 0, __lwD / 2)];
  U.proj = ends.slice(0, 2).map((e, i) => { const m = new THREE.Mesh(__shared('lwProj', () => new THREE.CylinderGeometry(.55, .55, 1, 6).translate(0, .5, 0)), mat('#a0a6ae')); m.userData.a = starts[i]; m.userData.b = e; m.castShadow = false; g.add(m); return m; });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function __lwBODY() { return __lwK.BODY; }
function update(g, p, ch) {
  const U = g.userData, on = __lwE(ch.on ?? 1), door = __lwE(ch.door ?? 0), lamp = __lwC(ch.lamp ?? 0), plate = Math.max(0, Math.min(3, ch.plate ?? 0)), val = Math.max(0, Math.min(3, ch.val ?? 0)), proj = __lwE(ch.proj ?? 1);
  g.visible = on > .002; g.scale.set(1, Math.max(.001, on), 1);
  // (creator, 2026-11-19, scene 14 too dense) ledger 1 → 0: the ledger board sinks into the paper and is gone
  { const lg = __lwE(ch.ledger ?? 1); U.board.visible = lg > .01; U.board.scale.set(1.2, Math.max(.001, lg), 1.2); U.board.position.y = -8 * (1 - lg); }
  U.hinge.rotation.y = -1.9 * door;
  U.lamp.visible = false; // (frosted) the lamp is the glow in the lid now, no ball over the locker
  if (U.back) U.back.visible = door > .02;   // (only once the door opens: shut, it would hide the light behind the glass door)
  if (U.core) { U.core.visible = lamp > .01; U.core.material.color.set('#e9ecef').lerp(new THREE.Color('#ff9a54'), lamp); }
  // the door's face (number, name plate) is on its outside: once the door swings past edge-on it faces away, so nothing of it is drawn (its words then lay edge-on over each other, 0x408 on is_admin)
  U.face.visible = door < .8;
  const q = (v) => Math.round(v * 24) / 24;
  reink(U.face, { plate: q(plate), mk: q(__lwC(ch.mark ?? 0)), lp: q(lamp) }); reink(U.ledger, { plate: q(plate), pick: q(__lwC(ch.pick ?? 0)), mark: q(__lwC(ch.mark ?? 0)) });
  // (comment 697) the value inside shows only as the door opens: with the door shut it lay in the door's own thickness and its
  // print (drawn nearer the camera) showed through the door, over the number, from far away
  if (U.inside) { const vis = __lwC((door - .7) / .25); /* (it shows once the door has swung nearly edge-on: earlier it printed through the swinging door over its plate) */ U.inside.visible = vis > .01; U.inside.material.opacity = vis; reink(U.inside, { v: q(val), st: q(Math.max(0, Math.min(1, ch.stale ?? 0))) }); }
  { const dm = __lwC(ch.dim ?? 0), paper = new THREE.Color(P.paperEdge || P.paper);
    (U.others || []).forEach(({ mats, face }) => { mats.forEach(({ m, c0 }) => { if (c0) m.color.copy(c0).lerp(paper, .3 * dm); });
      face.material.transparent = true; face.material.opacity = 1 - .26 * dm; }); }
  U.proj.forEach(m => { const a = m.userData.a, b = a.clone().lerp(m.userData.b, proj), L = a.distanceTo(b); m.position.copy(a); m.scale.set(1, Math.max(1e-4, L), 1); if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.visible = proj > .01; });
}
