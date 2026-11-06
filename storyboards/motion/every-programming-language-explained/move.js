// One machine move as the chip reads it (die level, 1 unit = 1 µm), with no words: a low light grey rounded slab
// 60 × 14 and 4 tall on the die floor, darker grey sides, with a row of eight raised cream tiles along its top, each
// printed with a chunky ink 1 or 0 (bits), and a small gold contact at its right end (+x) where its pulse leaves.
// in: the slab rises out of the floor, then its tiles pop up left to right. run: each whole step is one firing, using
// the next entry of aims (cycling): the tiles light orange left to right, then a glowing line draws on along the
// floor, 1 above it, from the contact to each target (straight along x, then a 45° bend onto it), a spark at its head,
// and a soft flash where it lands; then all fades back, so at whole values it rests unlit.
const SL = 60, SD = 14, SH = 4;                       // the slab
const TS = 5.6, TD = 8, TH = 1.4, TGAP = 1.1;         // a tile: across, deep, tall, and the gap between
const LW = 1.2, LY = 1;                               // the pulse line: width, height above the floor
const clamp = (k) => Math.max(0, Math.min(1, k));
const sRGB = (hex) => new THREE.Color(hex).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
const TOP = [sRGB(P.latch), sRGB(P.signal)], SIDE = [sRGB(P.whiteSide), sRGB(P.signal)];
function tint(m, [a, b], e) { m.color.setRGB(a.r + (b.r - a.r) * e, a.g + (b.g - a.g) * e, a.b + (b.b - a.b) * e, THREE.SRGBColorSpace); }

// a bit as strokes: a chunky rounded 1 or 0 in ink
function bitDraw(c, w, d, one) {
  const h = Math.min(d, w * 1.4) * .66, cx = w / 2, cy = d / 2;
  c.strokeStyle = P.ink; c.lineWidth = h * .2; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  if (one) {
    const x = cx + h * .05, top = cy - h / 2, bot = cy + h / 2;
    c.moveTo(x - h * .27, top + h * .22); c.lineTo(x, top); c.lineTo(x, bot);
    c.moveTo(x - h * .25, bot); c.lineTo(x + h * .25, bot);
  } else {
    const r = h * .3;
    c.moveTo(cx - r, cy - h / 2 + r); c.arc(cx, cy - h / 2 + r, r, Math.PI, 0); c.lineTo(cx + r, cy + h / 2 - r);
    c.arc(cx, cy + h / 2 - r, r, 0, Math.PI); c.closePath();
  }
  c.stroke();
}

// a material of its own (so it can fade without touching the look's shared ones)
function ownMat(col, base, list) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: base, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.userData = { base };
  list.push(m);
  return m;
}

// one pulse: a glowing line along pts [[x, z], …] at height LY, with a spark at its head and a soft flash at its end
function pulse(pts) {
  const g = new THREE.Group(), mats = [], segs = [];
  const lineM = ownMat(P.signal, .97, mats), haloM = ownMat(P.signal, .24, mats);
  const flashM = ownMat(P.signal, .32, mats), flashRingM = ownMat(P.signal, .85, mats);
  const unit = __shared(`mvLine${LW}`, () => { const b = new THREE.BoxGeometry(1, .2, LW); b.translate(.5, .1, 0); return b; });
  const haloU = __shared(`mvHalo${LW}`, () => { const b = new THREE.BoxGeometry(1, .1, LW * 3.2); b.translate(.5, .05, 0); return b; });
  const joint = __shared(`mvJoint${LW}`, () => new THREE.CylinderGeometry(LW / 2, LW / 2, .2, 12));
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 1e-3) continue;
    const turn = -Math.atan2(z1 - z0, x1 - x0);
    const line = new THREE.Mesh(unit, lineM), halo = new THREE.Mesh(haloU, haloM);
    for (const m of [line, halo]) { m.position.set(x0, LY, z0); m.rotation.y = turn; m.userData.flat = true; g.add(m); }
    const j = new THREE.Mesh(joint, lineM); j.position.set(x1, LY + .1, z1); j.userData.flat = true; g.add(j);
    segs.push({ line, halo, j, len, from: L, x0, z0, dx: (x1 - x0) / len, dz: (z1 - z0) / len }); L += len;
  }
  const spark = new THREE.Mesh(__shared(`mvSpark${LW}`, () => new THREE.SphereGeometry(LW * 1.15, 12, 8)), glow(P.signalHot));
  spark.userData.flat = true; g.add(spark);
  const [ex, ez] = pts[pts.length - 1];
  const flash = new THREE.Group();
  const disc = new THREE.Mesh(__shared('mvFlashDisc', () => new THREE.CircleGeometry(20, 32).rotateX(-Math.PI / 2)), flashM);
  const rim = new THREE.Mesh(__shared('mvFlashRing', () => new THREE.RingGeometry(18.6, 20, 40).rotateX(-Math.PI / 2)), flashRingM);
  disc.userData.flat = rim.userData.flat = true;
  rim.position.y = .03;
  flash.add(disc, rim); flash.position.set(ex, LY + .05, ez); g.add(flash);
  // k: drawn on 0..1; fk: flash 0..1; op: opacity 0..1
  const draw = (k, fk, op) => {
    const reach = clamp(k) * L;
    let head = null;
    for (const s of segs) {
      const f = clamp((reach - s.from) / s.len);
      s.line.visible = s.halo.visible = f > 0;
      s.line.scale.x = s.halo.scale.x = Math.max(1e-4, f * s.len);
      s.j.visible = f >= 1;
      if (f > 0 && f < 1) head = [s.x0 + s.dx * f * s.len, s.z0 + s.dz * f * s.len];
    }
    spark.visible = !!head && op > 0;
    if (head) spark.position.set(head[0], LY + .35, head[1]);
    flash.visible = fk > 0 && fk < 1 && op > 0;
    flash.scale.setScalar(.25 + .75 * ease(fk));
    const fo = Math.sin(Math.PI * clamp(fk));
    lineM.opacity = lineM.userData.base * op; haloM.opacity = haloM.userData.base * op;
    flashM.opacity = flashM.userData.base * op * fo; flashRingM.opacity = flashRingM.userData.base * op * fo;
    g.visible = op > 0 && k > 0;
  };
  draw(0, 0, 0);
  return { group: g, draw };
}

// the path from the contact to a target: along x, then a 45° bend onto it
function route(sx, t) {
  const tx = Number(t[0]) || 0, tz = Number(t[1]) || 0, adz = Math.abs(tz);
  if (adz < .01) return [[sx, 0], [Math.max(sx + 1, tx), 0]];
  const cx = Math.max(sx, tx - adz);
  return cx > sx + .01 ? [[sx, 0], [cx, 0], [tx, tz]] : [[sx, 0], [tx, tz]];
}

function build(p) {
  let bits = String(p.bits ?? '10110001').replace(/[^01]/g, '');
  bits = (bits + '00000000').slice(0, 8);
  const n = 8, row = n * TS + (n - 1) * TGAP;
  const g = new THREE.Group(), body = new THREE.Group();
  // the slab: light grey top, darker grey sides, softened edges
  body.add(rbox(SL, SH, SD, P.whiteSide, { r: 2.2, bevel: .6, side: P.grey }));
  // the gold contact at the right end, where the pulse leaves
  const contact = rbox(2.4, .8, 5, P.gold, { r: .5, bevel: .15, side: P.goldSide });
  contact.position.set(SL / 2 - 1.8, SH, 0);
  body.add(contact);
  const lip = rbox(1.2, 1.6, 3.2, P.gold, { r: .3, side: P.goldSide });
  lip.position.set(SL / 2 + .1, SH * .3, 0);
  body.add(lip);
  // the tiles: cream keys, each with its own two materials so it can light
  const key = __shared('mvTile', () => rbox(TS, TH, TD, P.latch, { r: TS * .2, bevel: TH * .22 }).geometry), tiles = [];
  for (let i = 0; i < n; i++) {
    const t = new THREE.Group();
    const top = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.latch), flatShading: true, transparent: true });
    const side = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.whiteSide), flatShading: true, transparent: true });
    const block = new THREE.Mesh(key, [top, side]);
    top.userData = { owner: block.uuid, base: 1 }; side.userData = { owner: block.uuid, base: 1 };
    const one = bits[i] === '1';
    const print = surface(TS * .8, TD * .78, `mvbit${one ? 1 : 0}`, (c, W, D) => bitDraw(c, W, D, one), 64);
    print.position.y = TH + .02;
    t.add(block, print);
    t.position.set(-row / 2 + TS / 2 + i * (TS + TGAP), SH, 0);
    body.add(t); tiles.push({ t, top, side });
  }
  g.add(body);
  // the pulses, one set per firing entry
  const sx = SL / 2 + .8, sets = [];
  const aims = Array.isArray(p.aims) ? p.aims : [];
  for (const entry of aims) {
    const list = Array.isArray(entry) ? (Array.isArray(entry[0]) ? entry : [entry]) : [];
    const set = [];
    for (const t of list) {
      if (!Array.isArray(t) || t.length < 2) continue;
      const pl = pulse(route(sx, t));
      g.add(pl.group); set.push(pl);
    }
    sets.push(set);
  }
  g.userData = { body, tiles, sets, n };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, k = ch.in ?? 1, run = ch.run || 0, last = u.n - 1;
  const a = u.tiles[0].top.opacity;
  // in: the slab rises, then the tiles pop up left to right
  rise(u.body, k / .55);
  u.tiles.forEach((q, i) => {
    const e = ease((k - .45 - i / last * .4) / .15);
    q.t.visible = e > .001;
    const s = Math.max(.001, e);
    q.t.scale.set(.75 + .25 * s, s, .75 + .25 * s);
  });
  // run: one firing per whole step
  const step = Math.floor(run), f = run - step;
  const firing = f > 0 && k > 0;
  u.tiles.forEach((q, i) => {
    const on = clamp((f - .03 - i / last * .3) / .06), off = clamp((f - .8 - i / last * .04) / .14);
    const e = firing ? eio(on) * (1 - eio(off)) : 0;
    tint(q.top, TOP, e); tint(q.side, SIDE, e);
  });
  const L = u.sets.length, cur = L ? ((step % L) + L) % L : -1;
  u.sets.forEach((set, si) => {
    for (const pl of set) {
      if (!firing || si !== cur) { pl.draw(0, 0, 0); continue; }
      const draw = ease((f - .4) / .36), fk = clamp((f - .72) / .24), op = (1 - eio((f - .8) / .18)) * a;
      pl.draw(draw, fk, op);
    }
  });
}
