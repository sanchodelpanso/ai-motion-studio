// A processor, the one model the video uses for every chip it shows: a quad flat package of size, its fine grey legs on
// all four sides (n to a side at pitch), under a glossy machined metal lid on a copper rim. The lid's markings are cut
// into the metal (a bump map: they read engraved, catching the light at their edges, frosted where cut): a title, a
// logo (an asset id: a language's own logo, its colours turned into depths of cut, its white left polished; haskell
// draws Haskell's logo), small lines of type (marks) and a ring mark; pattern circuit engraves a circuit plan over most
// of the lid instead, spec a block of fine specification text (seed: its own). blank yes leaves the lid bare until engrave
// (0 → 1) cuts them in line by line, as a laser does, the freshly cut lines glowing hot; laser above 0.5 shows the
// beam, its spot and its sparks while it cuts. neon (or heat) makes the lid's edge glow like neon in the signal's amber, its
// light spread on the board round it. open takes the package apart as an exploded view, every layer always above the one
// under it: the top (body, rim, lid) lifts first, then the interposer (a substrate of copper micro-bumps and small
// capacitors) last; the leadframe with its legs stays on the board. The silicon is its own part, opened by the same
// channel between them (die: share (open − 0.2) / 0.6, two gaps up). clear carries the top on up out of sight. A layer
// casts no shadow while it is lifted.
const MONO = '"JetBrains Mono", Menlo, monospace', SANS = '"Archivo Variable", Archivo, sans-serif';
const share = (o, a) => Math.max(0, Math.min(1, (o - a) / .6));
const eio3 = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
function smoothen(g, crease) {
  const geo = g.index ? g.toNonIndexed() : g, pos = geo.attributes.position, n = pos.count, cosC = Math.cos(crease ?? .7);
  const fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) fn.set([b.x, b.y, b.z], (i + k) * 3); }
  const key = i => `${Math.round(pos.getX(i) * 200)},${Math.round(pos.getY(i) * 200)},${Math.round(pos.getZ(i) * 200)}`, at = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (const j of at.get(key(i))) if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] >= cosC) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; out.set([x / l, y / l, z / l], i * 3); }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return geo;
}
const additive = (map, col) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(col || '#ffffff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
// a soft glow round a rounded rectangle w × d (its border), spreading m units out and in: a neon tube's light
function glowRing(w, d, r, m, col, key) {
  const k = Math.min(10, 2048 / (w + 2 * m));
  return surface(w + 2 * m, d + 2 * m, key, (c) => {
    // only the blur of the line is drawn (the line itself sits off the canvas): a soft glow, no hard tube
    const off = (w + 2 * m) * k + 64;
    c.shadowColor = col; c.shadowBlur = m * k * .32; c.shadowOffsetX = off; c.strokeStyle = col; c.lineWidth = Math.max(1.5, k * .5); c.globalAlpha = .75;
    const path = () => { c.beginPath(); c.roundRect(m - off / k, m, w, d, r); };
    path(); c.stroke();
  }, k).material.map;
}
// a language's logo as two pictures of a cut: its tones (darker colours cut darker) and its depth (red: how deep,
// green: frosted, blue: metal), its white left as polished metal. Made once a logo, when its picture has arrived
function logoCuts(id) {
  const a = typeof __asset === 'function' ? __asset(id) : null;
  if (!a) return null;
  const S = 320, k = Math.min(S / a.w, S / a.h), w = Math.max(2, Math.round(a.w * k)), h = Math.max(2, Math.round(a.h * k));
  const make = mode => surface(w, h, `qfp-logo-${mode}-${id}`, (c) => {
    c.drawImage(a.img, 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      const al = px[i + 3] / 255, r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
      const L = .2126 * r + .7152 * g + .0722 * b, sat = Math.max(r, g, b) - Math.min(r, g, b), white = L > .86 && sat < .14;
      if (mode === 'c') { const t = 92 + Math.round(L * 70); px[i] = t; px[i + 1] = t + 5; px[i + 2] = t + 11; }
      else { px[i] = Math.round(40 + L * 120); px[i + 1] = 178; px[i + 2] = 196; }
      px[i + 3] = white ? 0 : Math.round(al * 255);
    }
    c.putImageData(d, 0, 0);
  }, 1).material.map.image;
  return { c: make('c'), d: make('d'), w, h };
}
// Haskell's logo (the chevron, the lambda, the two bars), drawn in its three tones of cut
function haskell(c, x, y, s, mode) {
  const u = s / 17, tone = mode === 'c' ? ['#5e636a', '#6c7178', '#7b8087'] : ['rgb(50,178,196)', 'rgb(70,178,196)', 'rgb(95,178,196)'];
  const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(x + px * u, y + py * u) : c.moveTo(x + px * u, y + py * u))); c.closePath(); c.fill(); };
  poly([[0, 12], [4, 6], [0, 0], [3, 0], [7, 6], [3, 12]], tone[0]);
  poly([[4, 12], [8, 6], [4, 0], [7, 0], [15, 12], [12, 12], [9.5, 8.25], [7, 12]], tone[1]);
  poly([[13.66, 8.5], [12.33, 6.5], [17, 6.5], [17, 8.5]], tone[2]); poly([[11.66, 5.5], [10.33, 3.5], [17, 3.5], [17, 5.5]], tone[2]);
}
// everything cut into the lid, in its colours (mode c) or its depths (mode d), on a face F units square
// an engraved circuit plan over most of the lid, as a die photo has it: blocks in a frame, buses between them at 45
// degrees, a band of fine cells (seeded, so every lid that asks for it has its own)
function circuitArt(c, F, mode, seed) {
  // a fine circuit plan etched shallow into the satin metal (the creator's reference): many thin lines at 45 degrees
  // ending on small pads, a few fine blocks of cells; low contrast, no raised slabs
  if (mode === 'c') return boldCircuit(c, F, seed);
  const ink = mode === 'c' ? '#767b81' : 'rgb(30,150,196)', r = rng(seed), x0 = F * .08, y0 = F * .08, w = F * .84, h = F * .66;
  c.strokeStyle = ink; c.fillStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = F * .0028; c.strokeRect(x0, y0, w, h);
  const fb = [];
  for (let i = 0; i < 16; i++) {
    const bw = w * (.05 + r() * .11), bh = h * (.06 + r() * .13), bx = x0 + F * .02 + r() * (w - bw - F * .04), by = y0 + F * .02 + r() * (h - bh - F * .04);
    if (fb.some(([a, b, cw, ch]) => bx < a + cw + F * .03 && bx + bw > a - F * .03 && by < b + ch + F * .03 && by + bh > b - F * .03)) continue;
    fb.push([bx, by, bw, bh]); c.lineWidth = F * .002; c.strokeRect(bx, by, bw, bh);
    c.lineWidth = F * .0011;
    for (let yy = by + F * .007; yy < by + bh - F * .004; yy += F * .0065) { c.beginPath(); c.moveTo(bx + F * .004, yy); c.lineTo(bx + bw - F * .004, yy); c.stroke(); }
  }
  const G = F * .012, cx = v => Math.max(x0 + G, Math.min(x0 + w - G, v)), cy = v => Math.max(y0 + G, Math.min(y0 + h - G, v));
  c.lineWidth = F * .0017;
  for (let i = 0; i < 80; i++) {
    let x = x0 + G + Math.round(r() * (w - 2 * G) / G) * G, y = y0 + G + Math.round(r() * (h - 2 * G) / G) * G;
    const pts = [[x, y]], dir = r() < .5 ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const L = G * (2 + Math.floor(r() * 8));
      if (k % 2 === 0) x = cx(x + dir * L); else { const s = r() < .5 ? 1 : -1, q = Math.min(L * .5, s > 0 ? y0 + h - G - y : y - y0 - G); x = cx(x + dir * q); y = cy(y + s * q); }
      pts.push([x, y]);
    }
    c.beginPath(); pts.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
    for (const [a, b] of [pts[0], pts[pts.length - 1]]) { c.beginPath(); c.arc(a, b, F * .0034, 0, Math.PI * 2); c.fill(); }
  }
  if (fb) return;
  const blocks = [];
  for (let i = 0; i < 9; i++) {
    const bw = w * (.12 + r() * .2), bh = h * (.12 + r() * .22), bx = x0 + F * .02 + r() * (w - bw - F * .04), by = y0 + F * .02 + r() * (h - bh - F * .04);
    if (blocks.some(([a, b, cw, ch]) => bx < a + cw + F * .02 && bx + bw > a - F * .02 && by < b + ch + F * .02 && by + bh > b - F * .02)) continue;
    blocks.push([bx, by, bw, bh]); c.strokeRect(bx, by, bw, bh);
    if (r() < .5) for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(bx + bw * k / 5, by + bh * .15); c.lineTo(bx + bw * k / 5, by + bh * .85); c.stroke(); }
    else for (let a = bx + F * .01; a < bx + bw - F * .01; a += F * .018) for (let b = by + F * .01; b < by + bh - F * .01; b += F * .018) c.strokeRect(a, b, F * .008, F * .008);
  }
  c.lineWidth = F * .003;
  for (let i = 0; i + 1 < blocks.length; i++) {
    const [ax, ay, aw, ah] = blocks[i], [bx, by, bw, bh] = blocks[i + 1], p = [ax + aw, ay + ah / 2], q = [bx, by + bh / 2];
    for (let k = -2; k <= 2; k++) {
      const o = k * F * .008, mx = (p[0] + q[0]) / 2, d = Math.abs(q[1] - p[1]) / 2;
      c.beginPath(); c.moveTo(p[0], p[1] + o); c.lineTo(mx - d, p[1] + o); c.lineTo(mx + d, q[1] + o); c.lineTo(q[0], q[1] + o); c.stroke();
    }
  }
}
// the reference's lid plan: a few bold copper runs at 45 degrees ending on pads, flat orange with a dark outline
function boldCircuit(c, F, seed) {
  const x0 = F * .1, y0 = F * .08, w = F * .8, h = F * .66, flip = (Number(seed) || 0) % 2 === 1;
  const P = ([a, b]) => [x0 + (flip ? 1 - a : a) * w, y0 + b * h];
  const plan = [
    [[.42, .40], [.25, .40], [.15, .30], [.04, .30]],
    [[.42, .54], [.22, .54], [.12, .64]],
    [[.50, .32], [.50, .16], [.40, .06]],
    [[.60, .32], [.60, .18], [.70, .08], [.86, .08]],
    [[.68, .44], [.84, .44], [.94, .34]],
    [[.68, .56], [.80, .56], [.90, .66], [.90, .86]],
    [[.54, .62], [.54, .80], [.44, .90], [.28, .90]],
    [[.62, .62], [.70, .70], [.70, .94]],
  ];
  const routes = plan.map(p => p.map(P));
  const core = [P([.42, .32]), P([.68, .62])];
  const path = pts => { c.beginPath(); pts.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b))); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pad = ([a, b], k) => { const s = F * (k ? .07 : .055); c.beginPath(); if (c.roundRect) c.roundRect(a - s / 2, b - s / 2, s, s, s * .25); else c.rect(a - s / 2, b - s / 2, s, s); };
  // the dark outline first, wider; then the copper on it
  c.strokeStyle = '#4a4e52'; c.fillStyle = '#4a4e52';
  const cr = () => { const [a, b] = core[0], [e, f] = core[1]; c.beginPath(); c.rect(Math.min(a, e), b, Math.abs(e - a), f - b); };
  for (const p of routes) { c.lineWidth = F * .04; path(p); c.stroke(); pad(p[p.length - 1], 1); c.lineWidth = F * .012; c.stroke(); }
  cr(); c.lineWidth = F * .012; c.stroke();
  c.strokeStyle = '#e39a45'; c.fillStyle = '#e39a45';
  for (const p of routes) { c.lineWidth = F * .026; path(p); c.stroke(); pad(p[p.length - 1], 1); c.fill(); }
  cr(); c.fill();
  // the die pad's own fine marks, dark, so it reads as a part and not a blot
  c.strokeStyle = '#b8732c'; c.lineWidth = F * .006; { const [a, b] = core[0], [e, f] = core[1], l = Math.min(a, e), r2 = Math.max(a, e); for (let k = 1; k < 4; k++) { const yy = b + (f - b) * k / 4; c.beginPath(); c.moveTo(l + F * .03, yy); c.lineTo(r2 - F * .03, yy); c.stroke(); } }
}
// a block of fine specification text over most of the lid
function specArt(c, F, mode, seed) {
  const ink = mode === 'c' ? '#aaaeb3' : 'rgb(90,178,196)', r = rng(seed), words = ['ARCH', 'X86-64', 'CORES', 'THREADS', 'CACHE', 'L2', 'L3', 'TDP', 'FREQ', 'GHZ', 'MB', 'REV', 'LOT', 'DATE', 'SKU', 'VID', 'PCIE', 'DDR5'];
  c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `600 ${F * .033}px ${MONO}`;
  for (let i = 0; i < 12; i++) {
    let line = ''; while (line.length < 26) line += words[Math.floor(r() * words.length)] + (r() < .5 ? ' ' + Math.floor(r() * 9999) : '') + '  ';
    c.fillText(line.slice(0, 28), F * .08, F * (.2 + i * .045));
  }
}
function lidArt(c, F, u, mode, logo) {
  const ink = mode === 'c' ? '#83878c' : 'rgb(60,178,196)', fine = mode === 'c' ? '#a3a7ac' : 'rgb(90,178,196)';
  if (u.pattern === 'circuit' || u.pattern === 'spec') {
    if (u.pattern === 'circuit') circuitArt(c, F, mode, u.seed); else specArt(c, F, mode, u.seed);
    c.fillStyle = mode === 'c' && u.pattern === 'circuit' ? '#4a4e52' : fine; c.textAlign = 'left'; c.font = `${u.pattern === 'circuit' ? 700 : 600} ${F * .042}px ${MONO}`;
    u.marks.slice(0, 1).forEach(t => c.fillText(t, F * .08, F * .86));
    if (u.pattern === 'spec' && u.title) { c.fillStyle = ink; c.textAlign = 'right'; c.font = `700 ${F * .12}px ${SANS}`; c.fillText(u.title, F * .92, F * .16); }
    c.strokeStyle = fine; c.lineWidth = F * .006; c.beginPath(); c.arc(F * .85, F * .85, F * .04, 0, Math.PI * 2); c.stroke();
    return;
  }
  const hasLogo = !!u.logo, L = F * .36;
  if (logo) { const s = Math.min(L / logo.w, L / logo.h); c.drawImage(mode === 'c' ? logo.c : logo.d, F * .08 + (L - logo.w * s) / 2, F * .08 + (L - logo.h * s) / 2, logo.w * s, logo.h * s); }
  else if (u.logo === 'haskell') haskell(c, F * .08, F * .08 + L * .15, L, mode);
  if (u.title) {
    c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'right';
    const size = F * (u.title.length > 5 ? .1 : u.title.length > 3 ? .13 : .16);
    // a thin engraving, as the reference's lid has it: light strokes, not heavy block letters
    c.font = `700 ${size * 1.25}px ${SANS}`; c.fillText(u.title, F * .92, hasLogo ? F * .3 : F * .28);
  }
  c.fillStyle = fine; c.textAlign = 'left'; c.font = `600 ${F * .042}px ${MONO}`;
  u.marks.forEach((t, i) => c.fillText(t, F * .08, F * (.6 + i * .075)));
  c.strokeStyle = fine; c.lineWidth = F * .006; c.beginPath(); c.arc(F * .85, F * .85, F * .04, 0, Math.PI * 2); c.stroke();
  c.font = `600 ${F * .03}px ${MONO}`; c.textAlign = 'center'; c.fillText('T1', F * .85, F * .862);
}
function build(p) {
  const g = new THREE.Group(), S = Number(p.size) || 48, n = Math.round(Number(p.n) || 28), pitch = Number(p.pitch) || 1.6;
  const W = S - 3, F = W - 2.2, gap = Number(p.gap) || 22;
  const metal = (col, m, r) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), metalness: m, roughness: r });
  // ---- the leadframe, on the board: legs (grey), a plate over their inner ends with a grid of small contacts
  const base = new THREE.Group(); g.add(base);
  const list = [];
  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * pitch, c = Math.cos(ang), s = Math.sin(ang), at = (x, z) => [x * c + z * s, -x * s + z * c];
    list.push([...at(o, S / 2 - 1.5), 1.6, ang, 7, .3], [...at(o, S / 2 + 2.15), .95, ang, .35, 1.5], [...at(o, S / 2 + 2.7), .2, ang, 1.3, .25]);
  }
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#ffffff', .75, .32), list.length);
  // each leg's colour its own (grey, orange when a 1 reaches it): a bus asks for its leg through req (comments 127, 128)
  { const grey = new THREE.Color('#5d626a'); for (let k = 0; k < list.length; k++) legs.setColorAt(k, grey); }
  legs.userData.pinLegs = { n, S, pitch, req: new Float32Array(4 * n), shown: new Float32Array(4 * n) };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  list.forEach(([x, z, y, ang, len, hgt], k) => { q.setFromAxisAngle(up, ang); legs.setMatrixAt(k, m4.compose(v.set(x, y, z), q, sc.set(.55, hgt, len))); });
  legs.instanceMatrix.needsUpdate = true; base.add(legs);
  const plate = rbox(S + 2, 1, S + 2, '#1f2226', { r: 1.2, side: '#16181b' }); plate.position.y = .9; base.add(plate);
  const cm = 22, cst = (S - 2) / cm, cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(cst * .6, .5, cst * .6), metal('#8f959d', .85, .3), cm * cm);
  for (let a = 0, k = 0; a < cm; a++) for (let b = 0; b < cm; b++, k++) cubes.setMatrixAt(k, m4.makeTranslation(-(S - 2) / 2 + cst * (a + .5), 2.15, -(S - 2) / 2 + cst * (b + .5)));
  cubes.instanceMatrix.needsUpdate = true; base.add(cubes);
  // ---- the interposer: a dark substrate with its fine routing, copper micro-bumps where the silicon sits, capacitors
  const inter = new THREE.Group(); inter.position.y = 2.4; g.add(inter);
  const IS = S * .96, sub = rbox(IS, .7, IS, '#1b1c1f', { r: 1, side: '#111214' }); inter.add(sub);
  const print = surface(IS - 1.2, IS - 1.2, 'qfp-interposer-' + S, (c, w, d) => {
    c.fillStyle = '#c9cbcd'; c.fillRect(0, 0, w, d);
    // the board's charcoal mask with mid-grey routing, as the reference has it: everything printed on it from here is
    // drawn grey (no green, no orange)
    const r = rng(7); c.lineWidth = .16;
    for (let i = 0; i < 90; i++) {
      const side = i % 4, o = .12 + r() * .76, cx = w / 2, cz = d / 2;
      const [x0, y0] = side === 0 ? [o * w, 1] : side === 1 ? [w - 1, o * d] : side === 2 ? [o * w, d - 1] : [1, o * d];
      const x1 = cx + (x0 - cx) * .45, y1 = cz + (y0 - cz) * .45;
      c.strokeStyle = r() < .5 ? 'rgba(150,104,72,.55)' : 'rgba(120,86,62,.45)';
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * .5, y0 + (y1 - y0) * .5 + (side % 2 ? 0 : 0)); c.lineTo(x1, y1); c.stroke();
    }
  }, 14);
  print.position.y = .71; inter.add(print);
  const bx = 22, bz = 15, bumps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .42, .3, 10), metal('#9a6b52', .85, .3), bx * bz);
  for (let a = 0, k = 0; a < bx; a++) for (let b = 0; b < bz; b++, k++) bumps.setMatrixAt(k, m4.makeTranslation(-S * .43 + S * .86 * (a + .5) / bx, .85, -S * .3 + S * .6 * (b + .5) / bz));
  bumps.instanceMatrix.needsUpdate = true; inter.add(bumps);
  const capM = metal('#1d1f23', .2, .45), endM = metal('#a9aeb5', .85, .3);
  for (const zs of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = -S * .38 + i * S * .095, z = zs * S * .4, body = rbox(2.2, .6, 1.1, '#1d1f23', { r: .2 }); body.material = capM; body.position.set(x, .7, z); inter.add(body);
    for (const e of [-1, 1]) { const end = new THREE.Mesh(new THREE.BoxGeometry(.4, .62, 1.14), endM); end.position.set(x + e * 1.1, 1.01, z); inter.add(end); }
  }
  // ---- the top: the black body, the copper rim, the glossy lid and its engraved face
  const top = new THREE.Group(); g.add(top);
  const body = rbox(S, 1.98, S, '#1d1f23', { r: .9, bevel: .4, side: '#16181b' }); body.position.y = .8; top.add(body);
  // flat illustration (the light version): each face one flat tone, unlit; the post pass inks the outlines
  const flatM = (o, topC, sideC) => { const tb = new THREE.MeshBasicMaterial({ color: new THREE.Color(topC) }), sb = new THREE.MeshBasicMaterial({ color: new THREE.Color(sideC) }), th = new THREE.Color(topC).getHexString();
    o.traverse(m => { if (!m.isMesh) return; const f = x => (x && x.color && x.color.getHexString() === th) ? tb : sb; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); m.userData.__flatLook = true; }); return o; };
  const rim = flatM(rbox(W + 1.4, .7, W + 1.4, '#c87a40', { r: 1.6, side: '#9a5a2e' }), '#c87a40', '#9a5a2e'); rim.position.y = 2.78; top.add(rim);
  // the lid: its top the bevel band (a touch darker than the face it frames), its sides darker again
  const lid = flatM(rbox(W, 2.2, W, '#adb1b6', { r: 1.2, bevel: .15, side: '#868a8f' }), '#adb1b6', '#868a8f');
  lid.position.y = 3.48; top.add(lid);
  // the engraving: two canvases of the face (its colours; its depth, frost and metal), redrawn as the laser cuts, and
  // the glow of the lines just cut
  const R = 512, tag = `${S}|${p.title ?? ''}|${p.logo ?? ''}|${(p.marks || []).join('/')}|${p.blank ?? ''}|${p.key ?? ''}|${p.pattern ?? ''}|${p.seed ?? ''}`;
  const canvasOf = (kind, fill) => { const t = surface(F, F, `qfp-${kind}-${tag}`, (c, w, d) => { c.fillStyle = fill; c.fillRect(0, 0, w, d); }, R / F).material.map; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const colorT = canvasOf('c', '#cbced2'), dataT = canvasOf('d', 'rgb(255,56,230)'), heatT = canvasOf('h', 'rgba(0,0,0,0)');
  dataT.colorSpace = THREE.NoColorSpace;
  // the face flat: its own picture, unlit (no bump, no sheen), so it reads as an illustration's light silver top
  const faceM = new THREE.MeshBasicMaterial({ map: colorT, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(F, F).rotateX(-Math.PI / 2), faceM); face.position.y = 5.74; top.add(face);
  // ---- the laser: a thin beam from above onto the cut (two crossed planes, so it reads from any side), its spot, sparks
  const beamT = surface(4, 64, 'qfp-laser-beam', (c, w, d) => {
    const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,140,60,0)'); gx.addColorStop(.5, 'rgba(255,236,210,1)'); gx.addColorStop(1, 'rgba(255,140,60,0)');
    c.fillStyle = gx; c.fillRect(0, 0, w, d); c.globalCompositeOperation = 'destination-in';
    const gy = c.createLinearGradient(0, 0, 0, d); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(.7, 'rgba(0,0,0,.8)'); gy.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gy; c.fillRect(0, 0, w, d);
  }, 8).material.map;
  const dotT = surface(16, 16, 'qfp-hot-dot', (c, w, d) => { const gr = c.createRadialGradient(w / 2, d / 2, 0, w / 2, d / 2, w / 2); gr.addColorStop(0, 'rgba(255,240,220,1)'); gr.addColorStop(.25, 'rgba(255,170,80,.6)'); gr.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, d); }, 8).material.map;
  const laser = new THREE.Group(); laser.visible = false; top.add(laser);
  const beamM = additive(beamT);
  for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.7, 70), beamM); b.position.y = 40; b.rotation.y = r; b.userData.flat = true; laser.add(b); }
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), additive(dotT)); spot.position.y = 5.05; spot.userData.flat = true; laser.add(spot);
  const sparks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.7, .7), additive(dotT), 10); sparks.userData.flat = true; sparks.frustumCulled = false; laser.add(sparks);
  // ---- the neon: a fine bright line round the lid's top edge, its soft glow, warm light on the board round the chip
  const neon = new THREE.Group(); neon.visible = false; top.add(neon);
  const lineShape = rshape(W + 1.1, W + 1.1, 2), hole = rshape(W + .5, W + .5, 1.7); lineShape.holes.push(new THREE.Path(hole.getPoints(8)));
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.ShapeGeometry(lineShape, 8).rotateX(-Math.PI / 2), coreM); core.position.y = 5.6; core.userData.flat = true; neon.add(core);
  const haloM = additive(glowRing(W + .8, W + .8, 2, 7, P.signal, `qfp-neon-${W}`));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(W + 14.8, W + 14.8).rotateX(-Math.PI / 2), haloM); halo.position.y = 5.8; halo.userData.flat = true; neon.add(halo);
  // the neon's light on the metal: a soft silver sheen across the lid, so the glow adds light and the lid reads glossy
  const sheenT = surface(64, 64, 'qfp-lid-sheen', (c, w, d) => { const sg = c.createLinearGradient(0, 0, w, d); sg.addColorStop(0, 'rgba(255,255,255,.12)'); sg.addColorStop(.3, 'rgba(240,244,250,.7)'); sg.addColorStop(.55, 'rgba(210,216,226,.32)'); sg.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = sg; c.fillRect(0, 0, w, d); }, 8).material.map;
  const sheenM = additive(sheenT, '#b4bcc6'); sheenM.opacity = 0;
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(W - 1.2, W - 1.2).rotateX(-Math.PI / 2), sheenM); sheen.position.y = 5.3; sheen.renderOrder = 3; sheen.userData.flat = true; neon.add(sheen);
  const floorM = additive(glowRing(S + 6, S + 6, 3, 16, P.signal, `qfp-neon-floor-${S}`));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(S + 38, S + 38).rotateX(-Math.PI / 2), floorM); floor.userData.flat = true;
  const floorG = new THREE.Group(); floorG.position.y = .35; floorG.visible = false; floorG.add(floor); g.add(floorG);
  // what casts a shadow while it rests, and stops while it is lifted
  const casters = [], collect = (o, list) => o.traverse(m => { if (m.isMesh && !m.userData.flat) list.push(m); });
  const topCast = [], interCast = []; collect(top, topCast); collect(inter, interCast);
  g.userData = { sheenM, base, inter, top, face, faceM, colorT, dataT, heatT, laser, spot, sparks, neon, coreM, haloM, floorG, floorM, topCast, interCast, casters,
    legs, ioRate: Number(p.ioRate) || 9, ioDensity: Number(p.ioDensity) || .38, grey: new THREE.Color('#5d626a'), hot: new THREE.Color('#ff7a1c'), col: new THREE.Color(),
    W, F, R, gap, S, blank: p.blank === 'yes', drawn: -2, logo: null, logoId: String(p.logo || ''), m4, q, v, sc,
    art: { title: String(p.title ?? 'CPU'), logo: String(p.logo || ''), marks: (p.marks || ['SOCKET-1 PROCESSOR', '3221 007RZ  N6000', 'ABC 000', '000000123']).map(String), pattern: String(p.pattern || ''), seed: Number(p.seed) || 3 } };
  return g;
}
// the face drawn as cut to e (the rows from the far edge to e of the way down), the band just cut glowing
function drawFace(u, e) {
  const R = u.R, k = R / u.F, row = e * u.F;
  const wantLogo = u.logoId && u.logoId !== 'haskell';
  if (wantLogo && !u.logo) u.logo = logoCuts(u.logoId);
  for (const [tex, mode, fill] of [[u.colorT, 'c', '#cbced2'], [u.dataT, 'd', 'rgb(255,56,230)']]) {
    const c = tex.image.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'; c.fillStyle = fill; c.fillRect(0, 0, R, R);
    if (e > 0) {
      c.setTransform(k, 0, 0, k, 0, 0); c.save(); c.beginPath(); c.rect(0, 0, u.F, row); c.clip();
      if (mode === 'd') c.filter = 'blur(1px)';
      lidArt(c, u.F, u.art, mode, u.logo); c.restore(); c.filter = 'none';
    }
    tex.needsUpdate = true;
  }
  const h = u.heatT.image.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, R, R);
  if (e > 0 && e < 1) {
    const band = u.F * .14;
    h.setTransform(k, 0, 0, k, 0, 0); h.save(); h.beginPath(); h.rect(0, Math.max(0, row - band), u.F, Math.min(row, band)); h.clip();
    lidArt(h, u.F, u.art, 'c', u.logo); h.globalCompositeOperation = 'source-in';
    const gr = h.createLinearGradient(0, row - band, 0, row); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    h.fillStyle = gr; h.fillRect(0, row - band, u.F, band); h.restore();
  }
  u.heatT.needsUpdate = true;
  u.drawn = e; u.drawnLogo = !!u.logo || !wantLogo;
}
function update(g, p, ch, x) {
  const u = g.userData, open = Math.max(0, Math.min(1, ch.open || 0)), cl = Math.max(0, Math.min(1, ch.clear || 0)), ce = cl * cl * (3 - 2 * cl);
  // the exploded view: the top over its share from 0, the interposer over its share from 0.4 (the silicon's is 0.2)
  // the legs: each turns orange itself as a 1 reaches it, asked by a bus (req) or, while io is up, on its own, every
  // leg on all four sides (comments 127, 128)
  { const L = u.legs, pl = L.userData.pinLegs, io = Math.max(0, Math.min(1, ch.io || 0)), t = x.t;
    for (let k = 0; k < 4 * pl.n; k++) {
      let f = pl.req[k]; pl.req[k] = 0;
      if (io > .01) { const r = t * u.ioRate + ((k * .6180339) % 1), tick = Math.floor(r), h = Math.sin(k * 127.1 + tick * 311.7) * 43758.5453; if (h - Math.floor(h) < u.ioDensity) f = Math.max(f, io * (1 - (r - tick) * .55)); }
      if (Math.abs(f - pl.shown[k]) < .02) continue;
      pl.shown[k] = f; u.col.copy(u.grey).lerp(u.hot, Math.min(1, f * 1.3));
      for (let j = 0; j < 3; j++) L.setColorAt(k * 3 + j, u.col);
      L.instanceColor.needsUpdate = true;
    } }
  const sTop = share(open, 0), sInt = share(open, .4);
  const yTop = 3 * u.gap * eio3(sTop) + ce * 520, yInt = u.gap * eio3(sInt);
  u.top.position.y = yTop; u.top.rotation.z = Math.sin(sTop * Math.PI) * .05;
  u.inter.position.y = 2.4 + yInt; u.inter.rotation.x = Math.sin(sInt * Math.PI) * .04;
  for (const m of u.topCast) m.castShadow = yTop < .5;
  for (const m of u.interCast) m.castShadow = yInt < .5;
  // the engraving: cut in as engrave rises (a lid not blank shows it whole), redrawn when it has moved on or the logo
  // has arrived
  const e = u.blank ? Math.max(0, Math.min(1, ch.engrave || 0)) : 1;
  if (Math.abs(e - u.drawn) > .0015 || (!u.drawnLogo && e > 0 && (u.logo || logoCuts(u.logoId)))) drawFace(u, e);
  u.faceM.emissiveIntensity = e > 0 && e < 1 ? 2.2 : 0;
  // the laser over the row being cut, sweeping across it
  const lasing = u.blank && (ch.laser ?? 0) > .5 && e > 0 && e < 1;
  u.laser.visible = lasing;
  if (lasing) {
    const sw = ((x.t * 7) % 2 + 2) % 2, f = sw < 1 ? sw : 2 - sw, sx = -u.F * .42 + f * u.F * .84, sz = -u.F / 2 + e * u.F;
    u.laser.position.set(sx, 0, sz);
    const r = rng(Math.floor(x.t * 30));
    for (let i = 0; i < 10; i++) {
      const a = r() * Math.PI * 2, d = .6 + r() * 2.6, hgt = 5.2 + r() * 2.2, s = .25 + r() * .6;
      u.q.identity(); u.sparks.setMatrixAt(i, u.m4.compose(u.v.set(Math.cos(a) * d, hgt, Math.sin(a) * d), u.q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), u.sc.set(s, s, s)));
    }
    u.sparks.instanceMatrix.needsUpdate = true;
  }
  // the neon round the lid
  const nv = Math.max(0, Math.min(1.4, Math.max(ch.neon || 0, ch.heat || 0)));
  u.neon.visible = u.floorG.visible = nv > .01;
  u.coreM.opacity = Math.min(1, nv); if (u.sheenM) u.sheenM.opacity = 0; u.haloM.opacity = 0; u.floorM.opacity = 0;
  // flat vector take (comment 134): no glow, the highlight is the flat amber line round the lid alone
  u.floorG.visible = false;
}
