// capital-block: a bundle of steel-blue banknote slips stacked flat, tied across with a charcoal string band,
// a tiny white card tag on the camera side. in drops it from ~40 above with one small rebound, the slips fanning
// a hair then closing; prop slides it 'push' along -z under the structure's edge, the back of the top slips crimping.
function __cbSeed(s) { let h = 17; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }
function __cbInOut(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }

function build(p) {
  const w = p.width || 8, d = p.depth || 8, h = p.height || 3, label = String(p.label || '').toUpperCase();
  const seed = __cbSeed(label + w + d + h), r = rng(seed);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);

  // the slips: n thin banknotes, each a front body and a rear flap that can crimp about a hinge
  const n = Math.max(4, Math.round(h / .42)), pitch = h / n, tk = pitch * .86, f = Math.min(1.8, d * .22);
  const sw = w * .97, sd = d * .97;
  // the top note's printed face: border, guilloche frame, portrait oval, corner numerals
  const bodyD = sd - f;
  const noteFace = printed(`cbnote${sw}x${bodyD}`, sw, bodyD, (c, W, H) => {
    c.fillStyle = P.calm; c.fillRect(0, 0, W, H);
    c.strokeStyle = P.water; c.lineWidth = .12; c.strokeRect(.35, .35, W - .7, H - .7);
    c.lineWidth = .05; c.strokeRect(.6, .6, W - 1.2, H - 1.2);
    c.strokeStyle = P.calmDeep; c.lineWidth = .06;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(W / 2, H / 2, W * .16 + i * .07, H * .26 + i * .05, 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = P.calmDeep; c.beginPath(); c.ellipse(W / 2, H / 2, W * .14, H * .23, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.water; c.lineWidth = .08; c.beginPath(); c.ellipse(W / 2, H / 2, W * .14, H * .23, 0, 0, Math.PI * 2); c.stroke();
    const fs = Math.min(W, H) * .13;
    type(c, '100', 1.1 + fs * .6, 1 + fs * .5, fs, P.water);
    type(c, '100', W - 1.1 - fs * .6, H - 1 - fs * .5, fs, P.water);
    c.fillStyle = P.water; for (let i = 0; i < 6; i++) c.fillRect(W * .12, H * .62 + i * .22, W * .2, .07);
  }, 48);
  const printedMat = new THREE.MeshLambertMaterial({ map: noteFace });

  const notes = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const front = box(sw, tk, bodyD, P.calm, P.calmDeep);
    front.position.z = f / 2 - (d - sd) / 2 * 0 ;
    front.position.z = (sd / 2 - bodyD / 2);
    if (i === n - 1) front.material = [front.material[0], front.material[1], printedMat, front.material[3], front.material[4], front.material[5]];
    s.add(front);
    const hinge = new THREE.Group(); hinge.position.z = -sd / 2 + f; s.add(hinge);
    const flap = box(sw, tk, f, P.calm, P.calmDeep); flap.position.z = -f / 2; hinge.add(flap);
    const home = { x: (r() - .5) * .3, z: (r() - .5) * .3, ry: (r() - .5) * .05, y: i * pitch };
    s.position.set(home.x, home.y, home.z); s.rotation.y = home.ry;
    body.add(s); notes.push({ s, hinge, home, fan: (r() - .5) });
  }

  // the string band: across the top front to back, down both faces, a knot on top
  const bw = .38, bt = .1, bx = -w * .08;
  const band = new THREE.Group(); body.add(band);
  const topF = box(bw, bt, sd - f + .1, P.charcoal); topF.position.set(bx, h - pitch + tk, (sd / 2 - (sd - f) / 2) + .05); band.add(topF);
  const frontS = box(bw, h - pitch + tk + bt, bt, P.charcoal); frontS.position.set(bx, 0, sd / 2 + bt / 2 + .02); band.add(frontS);
  const knot = box(.7, .22, .6, P.charcoal); knot.position.set(bx, h - pitch + tk + bt, sd * .12); knot.rotation.y = .5; band.add(knot);
  const tail = box(.12, .08, 1.4, P.charcoal); tail.position.set(bx + .35, h - pitch + tk + bt, sd * .12 + .6); tail.rotation.y = -.35; band.add(tail);
  const rear = new THREE.Group(); rear.position.set(0, h - pitch + tk, -sd / 2 + f); body.add(rear);
  const topR = box(bw, bt, f + .1, P.charcoal); topR.position.set(bx, 0, -f / 2 - .05); rear.add(topR);
  const backS = box(bw, h - pitch + tk + bt, bt, P.charcoal); backS.position.set(bx, -(h - pitch + tk), -f - bt / 2 - .02); rear.add(backS);

  // the tag: a tiny white card on a cord from the front band, label in typewriter caps
  const len = Math.max(1, label.length), tw = Math.min(w * .9, Math.max(3.6, len * .34 + 1)), th = Math.min(2.2, h * .72);
  const fs = Math.min(th * .32, (tw - .6) / (len * .62));
  const tagFace = printed(`cbtag${label}${tw.toFixed(2)}x${th.toFixed(2)}`, tw, th, (c, W, H) => {
    c.fillStyle = P.card; c.fillRect(0, 0, W, H);
    c.strokeStyle = P.dim; c.lineWidth = .05; c.strokeRect(.12, .12, W - .24, H - .24);
    c.fillStyle = P.dim; c.beginPath(); c.arc(W / 2, H * .18, H * .08, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.muted; c.lineWidth = .04; c.stroke();
    if (label) type(c, label, W / 2, H * .6, fs, P.ink, { mono: true, weight: 500 });
    c.fillStyle = P.pencil; c.fillRect(W * .18, H * .84, W * .64, .04);
  }, 64);
  const tagPivot = new THREE.Group(); tagPivot.position.set(bx, h - .35, sd / 2 + .2); body.add(tagPivot);
  const tag = card(tw, th, .14, P.card, { face: tagFace, torn: .04, seed: seed & 255 });
  tag.position.set(tw * .12, -th - .05, .08); tagPivot.add(tag);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .35, 5), flat(P.charcoal));
  cord.position.set(tw * .06, -.12, .05); cord.rotation.z = -.4; tagPivot.add(cord);

  g.userData = { body, notes, rear, tagPivot, n, pitch };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in ?? 1)), pr = Math.max(0, Math.min(1, ch.prop ?? 0));
  const push = p.push ?? 35, t = (x && x.t) || 0;
  u.body.visible = k > .001;
  if (!u.body.visible) return;

  // drop: fall from ~40, land, one small rebound, rest
  let y;
  if (k < .62) { const a = k / .62; y = 40 * (1 - a * a); }
  else { const b = (k - .62) / .38; y = Math.sin(Math.PI * b) * 1.1 * (1 - b); }
  const fanK = Math.sin(Math.PI * k) * (k < 1 ? 1 : 0);

  const e = __cbInOut(pr);
  u.body.position.set(0, y, -push * e);

  // crimp at the end of the shove: the rear of the upper notes pinched down
  const cr = Math.max(0, Math.min(1, (pr - .72) / .28)), crimp = cr * cr * (3 - 2 * cr);
  u.notes.forEach((nt, i) => {
    const q = i / Math.max(1, u.n - 1);
    nt.s.position.y = nt.home.y + fanK * .14 * i - crimp * .04 * q * i;
    nt.s.rotation.y = nt.home.ry + fanK * nt.fan * .12;
    nt.hinge.rotation.x = -crimp * (.04 + .14 * q) * (1 + (i % 2) * .25);
  });
  u.rear.rotation.x = -crimp * .12;
  u.rear.position.y = u.notes[u.n - 1].s.position.y + u.pitch * .86;

  // the tag hangs a little off the front face and sways gently
  u.tagPivot.rotation.x = -.14 - fanK * .25;
  u.tagPivot.rotation.z = Math.sin(t * 1.3) * .035 + .05;
}
