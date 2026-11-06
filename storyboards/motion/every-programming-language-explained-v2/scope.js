// An oscilloscope: a black instrument standing on the board, its glowing screen showing the processor's pins as
// pulse trains (four channels drawn over one another, so identical runs read as one line), a probe cable from its
// face to a pin (tip: where the probe touches, in its own coordinates). The trace scrolls on the clock (t0: the scene's
// start in the video, so it runs on unbroken from scene to scene)
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 92, H = 62, D = 36;
  const body = rbox(W, D, H, P.part, { r: 3, bevel: .8, side: P.partSide }); body.rotation.x = Math.PI / 2; body.position.set(0, H / 2, -D); g.add(body);
  const bits = String(p.bits || '0100110101100011');
  const scr = surface(W * .64, H * .66, 'scope-' + bits, (c, w, d) => {
    c.fillStyle = '#05070a'; c.fillRect(0, 0, w, d);
    c.strokeStyle = '#1b2129'; c.lineWidth = .22;
    for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, d); c.stroke(); }
    for (let j = 1; j < 8; j++) { c.beginPath(); c.moveTo(0, j * d / 8); c.lineTo(w, j * d / 8); c.stroke(); }
    const y0 = d * .7, y1 = d * .32, step = w / bits.length;
    for (let ch = 3; ch >= 0; ch--) {
      c.strokeStyle = ch ? 'rgba(255,166,48,.4)' : P.signalHot; c.lineWidth = ch ? .7 : .45; c.beginPath();
      for (let i = 0; i < bits.length; i++) { const y = bits[i] === '1' ? y1 : y0; if (!i) c.moveTo(0, y); else c.lineTo(i * step, y); c.lineTo((i + 1) * step, y); }
      c.stroke();
    }
    c.fillStyle = '#9aa3ac'; c.font = '600 2.6px ' + MONO; c.fillText('CH1 CH2 CH3 CH4 · IDENTICAL', 2.2, 4);
  }, 14);
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  scr.rotation.x = Math.PI / 2; scr.position.set(-W * .12, H * .55, .2); g.add(scr);
  for (let k = 0; k < 3; k++) { const kn = cyl(3.2, 3, P.partTop, 16); kn.rotation.x = Math.PI / 2; kn.position.set(W * .33, H * (.72 - k * .2), 0); g.add(kn); }
  // the probe cable, sagging from the face's port to the tip, and the probe itself
  const tip = p.tip || [-120, 4, -40], from = new THREE.Vector3(W * .33, H * .14, 1), to = new THREE.Vector3(tip[0], tip[1] + 6, tip[2]);
  const mid = from.clone().lerp(to, .5); mid.y = Math.min(from.y, to.y) - 3;
  const curve = new THREE.CatmullRomCurve3([from, mid, to]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .9, 6), mat(P.silver)); g.add(cable);
  const probe = cyl(1.6, 9, P.light, 12); probe.position.set(tip[0], tip[1], tip[2]); g.add(probe);
  const hook = cyl(.5, 3, P.signal, 8); hook.position.set(tip[0], tip[1] - 2, tip[2]); g.add(hook);
  g.userData = { map: scr.material.map, t0: Number(p.t0) || 0 };
  scr.material.map.wrapS = THREE.RepeatWrapping;
  return g;
}
function update(g, p, ch, x) { g.userData.map.offset.x = ((g.userData.t0 + x.t) * .08) % 1; }