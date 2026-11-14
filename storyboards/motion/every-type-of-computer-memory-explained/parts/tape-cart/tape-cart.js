// A tape cartridge lying flat (102 × 105 × 21.5 mm, the LTO shape): a charcoal shell of two halves with its seam, one
// corner cut away for the leader-pin door, a cobalt write-protect tab, a recessed grip and a white barcode label on its
// front edge; so that it reads as tape at a glance (2026-11-15, the creator: "more recognizable"), a smoked window on
// top over the brown wound reel and its white hub, and a curl of brown leader tape run out of the door onto the paper.
// Parts named for the Blender round trip; pale turns it to an unlit model.
const W = 102, D = 105, H = 21.5, CUT = 16;

function shell(h, y, col) {
  const S = new THREE.Shape(), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, r = 3;
  S.moveTo(x0 + r, -z1); S.lineTo(x1 - CUT, -z1); S.lineTo(x1, -z1 + CUT); S.lineTo(x1, -z0 - r); S.quadraticCurveTo(x1, -z0, x1 - r, -z0);
  S.lineTo(x0 + r, -z0); S.quadraticCurveTo(x0, -z0, x0, -z0 - r); S.lineTo(x0, -z1 + r); S.quadraticCurveTo(x0, -z1, x0 + r, -z1);
  return at(extrude(S, h, mat(col, { rough: .45, env: .6 }), .9), 0, y, 0);
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'tape'); o.add(root);
  root.add(named(shell(H * .48, 0, '#2a2e34'), 'shell-lower'));
  root.add(named(shell(H * .5, H * .5, '#30343a'), 'shell-upper'));
  // the door over the leader pin, on the cut corner
  const door = named(rbox(CUT * 1.3, H * .8, 1.4, mat('#3c4148', { rough: .4, metal: .2 }), { r: .4 }), 'door');
  door.position.set(W / 2 - CUT / 2 - .2, H * .1, D / 2 - CUT / 2 - .2); door.rotation.y = Math.PI / 4; root.add(door);
  // the write-protect tab and the grip
  root.add(named(at(rbox(9, 2.2, 5, mat(P.blue, { rough: .4 }), { r: .6 }), -W / 2 + 12, H - .2, -D / 2 + 6), 'tab'));
  root.add(named(print(40, 12, (x, w, d) => { x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 9; i++) x.fillRect(2 + i * 4.2, 1, 1.6, d - 2); }, { ppu: 16, y: H + .02, rough: .7 }), 'grip'));
  root.children.at(-1).position.z = D / 2 - 14;
  // the label on its front edge (+z face, beside the door): white, a barcode and its number
  const label = named(printFront(78, 15, (x, w, h) => {
    x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, w, h);
    const R = rng(9); let px = 6; x.fillStyle = P.ink;
    while (px < w - 6) { const bw = .5 + R() * 1.4; x.fillRect(px, 2, bw, h - 7.5); px += bw + .5 + R() * 1.2; }
    font(x, 700, 3.4, 'semi-condensed', .6); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('000042L9', w / 2, h - 1.6);
  }, { ppu: 24, rough: .8 }), 'label');
  label.position.set(-W / 2 + 4 + 39, H / 2, D / 2 + .05); root.add(label);
  // the window on top: smoked clear plastic over the reel, the wound tape brown with fine glossy rings, the hub's teeth
  const WX = -4, WZ = -6, WR = 33;
  const reel = named(print(WR * 2 + 2, WR * 2 + 2, (x, w, d) => {
    const cx = w / 2, cy = d / 2;
    x.fillStyle = '#17191c'; x.beginPath(); x.arc(cx, cy, WR, 0, 7); x.fill();
    const g = x.createRadialGradient(cx, cy, 10, cx, cy, WR - 3); g.addColorStop(0, '#3e2617'); g.addColorStop(1, '#6e4529');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, WR - 3, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,214,170,.13)'; x.lineWidth = .3;
    for (let r = 12; r < WR - 3; r += 1.05) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
    x.fillStyle = '#dedbd4'; x.beginPath(); x.arc(cx, cy, 11.5, 0, 7); x.fill();
    x.fillStyle = '#2a2e34'; x.beginPath(); x.arc(cx, cy, 4.2, 0, 7); x.fill();
    for (let i = 0; i < 6; i++) { x.save(); x.translate(cx, cy); x.rotate(i * Math.PI / 3); x.fillRect(5.8, -1.3, 4.4, 2.6); x.restore(); }
    const s = x.createLinearGradient(0, 0, w, d); s.addColorStop(.3, 'rgba(255,255,255,0)'); s.addColorStop(.42, 'rgba(255,255,255,.16)'); s.addColorStop(.52, 'rgba(255,255,255,0)');
    x.fillStyle = s; x.beginPath(); x.arc(cx, cy, WR, 0, 7); x.fill();
  }, { ppu: 12, y: H + .03, rough: .22 }), 'reel-window');
  reel.position.x = WX; reel.position.z = WZ; root.add(reel);
  const rim = named(new THREE.Mesh(new THREE.TorusGeometry(WR, .8, 8, 64), mat('#464b53', { rough: .35, env: .7 })), 'window-rim');
  rim.rotation.x = Math.PI / 2; rim.position.set(WX, H + .1, WZ); root.add(rim);
  // the leader: half-inch tape out of the door at the cut corner, lying on the paper in one small curl (kept within
  // some 23 of the shell, so it stays on the ladder's bottom step)
  const curve = new THREE.CatmullRomCurve3([[W / 2 - 9, D / 2 - 9], [W / 2 + 4, D / 2 + 5], [W / 2 + 15, D / 2 + 11], [W / 2 + 22, D / 2 + 3], [W / 2 + 20, D / 2 - 9], [W / 2 + 10, D / 2 - 13]].map(([x, z]) => new THREE.Vector3(x, .35, z)));
  const N = 60, TW = 12.65, pos = [], idx = [], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N), t = curve.getTangent(i / N), sd = new THREE.Vector3().crossVectors(t, up).normalize().multiplyScalar(TW / 2);
    pos.push(p.x + sd.x, p.y, p.z + sd.z, p.x - sd.x, p.y, p.z - sd.z);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  const leader = named(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: .3, metalness: .1, side: THREE.DoubleSide })), 'leader');
  leader.receiveShadow = true; leader.userData.flat = true; root.add(leader);
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
