// A small mobile game on a toy phone (board level, 1 unit = 1 mm): a rounded dark slab 28 × 54 × 6 with a light rim,
// leaning back (lean, degrees, default 14) on a light grey stand 36 × 22 centred on the origin, turned about the
// upright by face (degrees: the camera's yaw turns its screen square to the camera, a little less shows its side);
// the screen's middle is about 30 above the paper. The screen is a picture drawn from the channels: a light court, the
// score in big digits at the top, a bouncing ball and a paddle that always gets under it; seed sets where the ball
// starts and how it runs, score is the score at run 0. in raises the stand out of the paper, slides the phone down
// into it and lights the screen; run is the game's time in seconds (the ball, the paddle and the score follow from it:
// a point each time the paddle returns the ball); hitch is one late frame: the ball doubled with a faint ghost where
// the frame before had it, and a small red mark in the screen's corner.
const W = 28, H = 54, T = 6, SW = 23.6, SH = 43.6, K = 22;   // the phone, its screen (mm), the screen's pixels a mm

// the game at a moment, a pure function of its time: the ball runs at a steady speed and turns off the walls, the
// line under the score and the paddle; the paddle glides from where it met the ball to where it will meet it next
const tri = (s) => 1 - Math.abs(2 * (s - Math.floor(s)) - 1);
function play(gm, t) {
  const ball = (tt) => [gm.x0 + (gm.x1 - gm.x0) * tri(tt / gm.tx + gm.u0), gm.y1 + (gm.y0 - gm.y1) * tri(tt / gm.ty + gm.v0)];
  const s = t / gm.ty + gm.v0, k = Math.floor(s), meet = (i) => Math.min(gm.p1, Math.max(gm.p0, ball((i - gm.v0) * gm.ty)[0]));
  return { ball: ball(t), ghost: ball(t - gm.lag), paddle: meet(k) + (meet(k + 1) - meet(k)) * eio((s - k) / .8), score: gm.score + k };
}
// the screen's picture, in mm on its canvas (0, 0 its top left): power 0 is the screen off, 1 lit
function paint(u, s, hitch, power) {
  const c = u.c, gm = u.gm, dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  c.setTransform(K, 0, 0, K, 0, 0); c.clearRect(0, 0, SW, SH);
  c.save(); c.beginPath(); c.roundRect(0, 0, SW, SH, 2.6); c.clip();
  c.fillStyle = P.white; c.fillRect(0, 0, SW, SH);
  c.fillStyle = P.ink; c.font = '800 11px "Archivo Variable", Archivo, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // the score fitted between the screen's edges and clear of the red mark in its corner
  const txt = String(s.score).padStart(2, '0'), room = SW - 9, tw = c.measureText(txt).width;
  c.save(); c.translate(SW / 2, gm.hud / 2 + .4); if (tw > room) c.scale(room / tw, room / tw); c.fillText(txt, 0, 0); c.restore();
  c.fillStyle = P.light; c.fillRect(1.6, gm.hud, SW - 3.2, .4);
  if (hitch > 0) { c.globalAlpha = .32 * hitch; dot(s.ghost[0], s.ghost[1], gm.r, P.ink); c.globalAlpha = 1; }
  dot(s.ball[0], s.ball[1], gm.r, P.ink);
  c.fillStyle = P.board; c.beginPath(); c.roundRect(s.paddle - gm.pw / 2, gm.py, gm.pw, gm.ph, gm.ph / 2); c.fill();
  if (hitch > 0) { c.globalAlpha = hitch; dot(SW - 2.5, 2.5, 1.2, P.wrong); c.globalAlpha = 1; }
  if (power < 1) { c.globalAlpha = 1 - power; c.fillStyle = P.die; c.fillRect(0, 0, SW, SH); c.globalAlpha = 1; }
  c.restore();
}

function build(p) {
  const lean = (p.lean ?? 14) * Math.PI / 180, g = new THREE.Group(), turn = new THREE.Group(), stand = new THREE.Group();
  turn.rotation.y = (p.face || 0) * Math.PI / 180;
  // the stand: a base, a lip in front of the phone's foot and a back rest at the phone's lean; zs is where the phone's
  // back foot stands, so the base is centred on the origin
  const bh = 2.4, back = 12.5, front = T * Math.cos(lean) + 3.3, zs = (back - front) / 2;
  stand.add(rbox(36, bh, back + front, P.light, { r: 4, bevel: .6, side: P.whiteSide }));
  stand.add(at(rbox(36, 2.6, 3, P.light, { r: 1.2, bevel: .5, side: P.whiteSide }), 0, bh, zs + front - 1.5));
  const rest = new THREE.Group(); rest.position.set(0, bh, zs); rest.rotation.x = -lean;
  rest.add(at(rbox(13, 22, 2.6, P.light, { r: 1.2, bevel: .5, side: P.whiteSide }), 0, -.8, -1.35));
  stand.add(rest);
  // the phone, built lying face up (x across, its top toward -z), then stood up on its back foot and leaned back
  const tilt = new THREE.Group(), drop = new THREE.Group(), body = new THREE.Group();
  tilt.position.set(0, bh, zs); tilt.rotation.x = -lean;
  body.rotation.x = Math.PI / 2; body.position.y = H / 2;
  body.add(rbox(W, T, H, P.black, { r: 4.8, bevel: .9, side: P.light }));
  // the earpiece and front camera over the screen, a side button, and the camera bump on its back (the underside while
  // it lies face up) with its lens
  const earpiece = at(rbox(6, .2, 1, P.hole, { r: .5 }), 0, T, -H / 2 + 2.6), cam = at(cyl(.65, .2, P.hole, 12), 5.2, T, -H / 2 + 2.6);
  earpiece.userData.flat = cam.userData.flat = true;
  body.add(earpiece, cam, at(rbox(1.2, 2.4, 7, P.light, { r: .5, bevel: .3, side: P.whiteSide }), W / 2, T / 2 - 1.2, -H / 2 + 15));
  body.add(at(rbox(8.5, .9, 8.5, P.blackTop, { r: 2.4, bevel: .3, side: P.black }), W / 2 - 6.5, -.9, -H / 2 + 6.5), at(cyl(2, .5, P.hole, 16), W / 2 - 6.5, -1.4, -H / 2 + 6.5));
  // the screen: its own canvas, drawn again in update only when what it shows has changed
  const cv = new OffscreenCanvas(Math.round(SW * K), Math.round(SH * K)), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sg = new THREE.PlaneGeometry(SW, SH); sg.rotateX(-Math.PI / 2);
  const screen = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  screen.material.userData = { owner: screen.uuid, base: 1 };
  screen.userData.flat = true; screen.position.y = T + .03;
  body.add(screen);
  drop.add(body); tilt.add(drop);
  turn.add(stand, tilt);
  g.add(turn);
  // the game's court (mm on the screen) and its run, steady for a seed
  const r = rng(p.seed ?? 1), hud = 12.4, br = 1.55, pw = 8.6, ph = 1.9, py = SH - 4.8;
  const gm = { hud, r: br, pw, ph, py, x0: 1.4 + br, x1: SW - 1.4 - br, y0: hud + 1 + br, y1: py - br, p0: 1.4 + pw / 2, p1: SW - 1.4 - pw / 2,
    tx: 2.1 + r() * .8, ty: 1.35 + r() * .25, u0: r(), v0: .2 + r() * .55, lag: .1, score: p.score || 0 };
  g.userData = { stand, drop, tex, c: cv.getContext('2d'), gm, drawn: null };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  rise(u.stand, ch.in / .35);
  settle(u.drop, (ch.in - .25) / .55, 34);
  // what the screen shows, in steps fine enough to be smooth: drawn only when it has changed
  const run = Math.round(Math.max(0, ch.run || 0) * 240) / 240, hitch = Math.round(Math.min(1, Math.max(0, ch.hitch || 0)) * 100) / 100;
  const power = Math.round(Math.min(1, Math.max(0, (ch.in - .8) / .2)) * 100) / 100, key = `${run} ${hitch} ${power}`;
  if (u.drawn !== key) { paint(u, play(u.gm, run), hitch, eio(power)); u.drawn = key; u.tex.needsUpdate = true; }
}
