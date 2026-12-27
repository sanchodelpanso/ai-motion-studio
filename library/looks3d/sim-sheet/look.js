/* RECIPE — Sim Sheet (3D, seen flat)
   A simulation drawn as a flat infographic on clean, flat cream (no grain, no texture, no shadows), seen straight on by an orthographic camera (yaw 0, pitch 0):
   world x = frame x − 800, world y = 450 − frame y, so a part can lay things out in frame pixels (simAt).
   Agents (capsules and dots in muted blue, amber, green, warm grey, each with a thin darker outline) are instanced flat
   meshes: simAgents. Words, cards, tags, slots and arrows are canvas prints on planes: simSheet + simRedraw, drawn with
   the 2D helpers simText, simRR, simTag, simCard, simArrow, simDash, and the still kit below (crowds, streams, paper
   planes, logo tiles, chips, waves, machines, documents). Nothing is shaded or lit; nothing casts a shadow.
   Meaning by form: capsules and dots are people and songs; rounded-square chips are tokens; tiny grey dots are raw
   numbers; grey slot bars are entries of a table; white tiles hold real logos; thin grey paper planes carry a message.
   Red (P.red, text P.redInk) is kept for one meaning in a video; orange marks the one agent being followed.
   Nothing spins or bounces for show: agents jostle, stream and settle; the camera only pans and pushes slowly. */
const P = {
  paper: '#F5F1E7', ink: '#1F1F1F', mute: '#5F5B54', rule: '#D3CDC1', dash: '#B7B1A4', card: '#FAF7F0', cardLine: '#CDC7BA',
  slot: '#E7E2D7', slotLine: '#BDB7AB', slotMark: '#9F998D',
  blue: '#4E7FBA', blueD: '#3A659C', amber: '#EDB44F', amberD: '#C8912E', green: '#46A074', greenD: '#2F7D57', grey: '#ABA59A', greyD: '#878175',
  red: '#E0625A', redD: '#C24B43', redInk: '#B4332B', redFill: '#F7DCD8', redLine: '#D6716A',
  orange: '#E8923A', greenFill: '#DCEEDF', greenLine: '#6BA77A', marker: '#F2C94C',
};
const SIM = { font: '"Helvetica Neue", Helvetica, Arial, sans-serif', ppu: 2 };

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function simRng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const simClamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const simEase = (p) => { p = simClamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const simOut = (p) => { p = simClamp(p); return 1 - Math.pow(1 - p, 3); };
const simBack = (p) => { p = simClamp(p); const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
/** frame px [x, y] → the world point it is at (on the sheet's plane, z) */
const simAt = (x, y, z = 0) => new THREE.Vector3(x - 800, 450 - y, z);

// ── materials and shapes ──
const __simMats = new Map();
/** a flat, unlit material of one colour (or white, for per-instance colours), made once */
function simMat(col = '#ffffff', o = {}) {
  const k = `${col}|${o.opacity ?? 1}`;
  let m = __simMats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: o.opacity ?? 1, depthWrite: false, depthTest: false, toneMapped: false }); m.userData.shared = true; __simMats.set(k, m); }
  return m;
}
const __simGeos = new Map();
/** a rounded rectangle w × h (fully round ends when r = h / 2), centred, flat in x-y */
function simPillGeo(w, h, r = h / 2) {
  const k = `pill|${w}|${h}|${r}`;
  let g = __simGeos.get(k);
  if (!g) {
    const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2;
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x0 + w, y0 + h - r); s.absarc(x0 + w - r, y0 + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x0 + r, y0 + h); s.absarc(x0 + r, y0 + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
    g = new THREE.ShapeGeometry(s, 10); g.userData.shared = true; __simGeos.set(k, g);
  }
  return g;
}
function simDotGeo(r) {
  const k = `dot|${r}`;
  let g = __simGeos.get(k);
  if (!g) { g = new THREE.CircleGeometry(r, 28); g.userData.shared = true; __simGeos.set(k, g); }
  return g;
}

// ── agents ──
const SIM_KINDS = { capsule: { w: 44, h: 15.5 }, dot: { r: 8 } };
const SIM_COLS = { blue: [P.blue, P.blueD], amber: [P.amber, P.amberD], green: [P.green, P.greenD], grey: [P.grey, P.greyD], red: [P.red, P.redD], orange: [P.orange, '#C2742A'] };
/**
 * simAgents(list): a crowd of flat agents, one per entry of list [{kind: 'capsule'|'dot', col: 'blue'|'amber'|'green'|'grey'|'red'|'orange'}],
 * each drawn as an outline, a fill, and two ghost copies (for what moves). Returns a group with userData:
 *   set(i, x, y, rot, s)            the agent at frame px (x, y), turned rot radians, scaled s (0 hides it)
 *   ghost(i, k, x, y, rot, s)       its ghost k (0 nearer, 1 fainter); s 0 hides it
 *   colour(i, col)                  a new colour name for it
 *   done()                          after a frame's sets
 */
function simAgents(list, o = {}) {
  const g = new THREE.Group(), n = list.length, z = o.z ?? 1;
  const kinds = ['capsule', 'dot'], idx = list.map(() => 0), counts = { capsule: 0, dot: 0 };
  list.forEach((a, i) => { idx[i] = counts[a.kind]++; });
  const layers = {};
  const C = SIM_KINDS.capsule, D = SIM_KINDS.dot, lw = o.lw ?? 1.7;
  for (const kind of kinds) {
    const N = Math.max(1, counts[kind]);
    const fillGeo = kind === 'capsule' ? simPillGeo(C.w, C.h) : simDotGeo(D.r);
    const lineGeo = kind === 'capsule' ? simPillGeo(C.w + lw * 2, C.h + lw * 2) : simDotGeo(D.r + lw);
    const mk = (geo, op, order) => { const m = new THREE.InstancedMesh(geo, simMat('#ffffff', { opacity: op }).clone(), N); m.material.userData.shared = false; m.renderOrder = order; m.frustumCulled = false; m.userData.flat = true; m.count = counts[kind]; g.add(m); return m; };
    layers[kind] = { g1: mk(fillGeo, .13, 10), g0: mk(fillGeo, .26, 11), line: mk(lineGeo, 1, 12), fill: mk(fillGeo, 1, 13) };
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), col = new THREE.Color();
  const put = (mesh, j, x, y, rot, s) => {
    if (!(s > 0.001)) { m4.makeScale(0, 0, 0); mesh.setMatrixAt(j, m4); return; }
    v.set(x - 800, 450 - y, z); q.setFromAxisAngle(Z, -rot); sc.set(s, s, 1); m4.compose(v, q, sc); mesh.setMatrixAt(j, m4);
  };
  const paint = (i, name) => {
    const L = layers[list[i].kind], j = idx[i], [f, d] = SIM_COLS[name] ?? SIM_COLS.grey;
    L.fill.setColorAt(j, col.set(f)); L.g0.setColorAt(j, col.set(f)); L.g1.setColorAt(j, col.set(f)); L.line.setColorAt(j, col.set(d));
  };
  list.forEach((a, i) => { paint(i, a.col); const L = layers[a.kind]; for (const k of ['g1', 'g0', 'line', 'fill']) put(L[k], idx[i], 0, 0, 0, 0); });
  g.userData.set = (i, x, y, rot, s) => { const L = layers[list[i].kind], j = idx[i]; put(L.line, j, x, y, rot, s); put(L.fill, j, x, y, rot, s); };
  g.userData.ghost = (i, k, x, y, rot, s) => { const L = layers[list[i].kind]; put(k ? L.g1 : L.g0, idx[i], x, y, rot, s); };
  g.userData.colour = (i, name) => { list[i].col = name; paint(i, name); };
  g.userData.done = () => { for (const kind of kinds) for (const m of Object.values(layers[kind])) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
  g.userData.flat = true;
  return g;
}

// ── prints: canvas sheets on planes ──
/**
 * simSheet(w, h, draw, o): a w × h (frame px) plane printed by draw(c, state) on a canvas at SIM.ppu, placed with its
 * top-left at frame px o.at [x, y]; o.order (draw order, above agents at 20+), o.ppu. Redraw with simRedraw(sheet, state)
 * (drawn again only when state changed). The plane fades with material.opacity.
 */
function simSheet(w, h, draw, o = {}) {
  const ppu = o.ppu ?? SIM.ppu, cv = new OffscreenCanvas(Math.ceil(w * ppu), Math.ceil(h * ppu)), c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, premultipliedAlpha: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.renderOrder = o.order ?? 20; mesh.userData.flat = true;
  mesh.userData.sheet = { cv, c, tex, w, h, ppu, draw, last: null };
  const at = o.at ?? [0, 0];
  mesh.position.copy(simAt(at[0] + w / 2, at[1] + h / 2, o.z ?? 2));
  // (state null: drawn first by the part's update)
  if (o.state !== null) simRedraw(mesh, o.state ?? {});
  return mesh;
}
function simRedraw(mesh, state) {
  const s = mesh.userData.sheet, key = JSON.stringify(state);
  if (key === s.last) return false;
  s.last = key;
  const c = s.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.cv.width, s.cv.height);
  c.setTransform(s.ppu, 0, 0, s.ppu, 0, 0);
  c.lineCap = 'round'; c.lineJoin = 'round';
  s.draw(c, state, s);
  s.tex.needsUpdate = true;
  return true;
}
/** move a sheet so its top-left is at frame px (x, y) */
function simPlace(mesh, x, y) { const s = mesh.userData.sheet; mesh.position.copy(simAt(x + s.w / 2, y + s.h / 2, mesh.position.z)); }

// ── 2D drawing in the look ──
function simFont(c, size, weight = 500) { c.font = `${weight} ${size}px ${SIM.font}`; }
/** text at (x, y): o.size, o.weight (500 labels, 700 numbers), o.col, o.align, o.base ('alphabetic' | 'middle' | 'top'), o.track (px). Returns its width. */
function simText(c, text, x, y, o = {}) {
  const size = o.size ?? 20, str = String(text);
  simFont(c, size, o.weight ?? 500);
  c.fillStyle = o.col ?? P.ink; c.textAlign = o.align ?? 'left'; c.textBaseline = o.base ?? 'alphabetic';
  if (o.track) { try { c.letterSpacing = `${o.track}px`; } catch {} }
  c.fillText(str, x, y);
  const w = c.measureText(str).width;
  if (o.track) { try { c.letterSpacing = '0px'; } catch {} }
  return w;
}
function simTextWidth(c, text, size, weight = 500) { simFont(c, size, weight); return c.measureText(String(text)).width; }
function simRR(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
/** a card: cream fill, thin border, flat (o.shadow: a faint one, rarely) */
function simCard(c, x, y, w, h, o = {}) {
  const r = o.r ?? 16;
  c.save();
  if (o.shadow) { c.shadowColor = 'rgba(60,50,30,0.12)'; c.shadowBlur = 10; c.shadowOffsetY = 3; }
  c.fillStyle = o.fill ?? P.card; simRR(c, x, y, w, h, r); c.fill();
  c.restore();
  c.strokeStyle = o.line ?? P.cardLine; c.lineWidth = o.lw ?? 2; simRR(c, x, y, w, h, r); c.stroke();
}
const SIM_TAGS = { neutral: [P.card, P.slotLine, P.ink], red: [P.redFill, P.redLine, P.redInk], green: [P.greenFill, P.greenLine, '#2F6B40'], orange: ['#FBEBD6', P.orange, '#A35A12'] };
/**
 * a tag: lines of uppercase text in a rounded box with a thin border, kind neutral | red | green | orange; (x, y) its
 * centre, o.size (px), o.pad, o.a. Returns its box [x, y, w, h].
 */
function simTag(c, lines, x, y, o = {}) {
  const L = [].concat(lines), size = o.size ?? 20, pad = o.pad ?? size * .6, lh = size * 1.22, [fill, line, ink] = SIM_TAGS[o.kind ?? 'neutral'];
  const w = Math.max(...L.map(s => simTextWidth(c, s, size, o.weight ?? 500))) + pad * 2, h = lh * L.length + pad * 1.2;
  const bx = x - w / 2, by = y - h / 2;
  c.save(); c.globalAlpha *= o.a ?? 1;
  c.fillStyle = fill; simRR(c, bx, by, w, h, o.r ?? 9); c.fill();
  c.strokeStyle = line; c.lineWidth = 1.8; c.stroke();
  if (!o.box) L.forEach((s, i) => simText(c, s, x, by + pad * .6 + lh * (i + .5), { size, col: ink, align: 'center', base: 'middle', weight: o.weight ?? 500 }));
  c.restore();
  // (o.box: the box alone; the caller writes the words, at rows by + pad·0.6 + lh·(i + ½))
  return [bx, by, w, h, pad, lh];
}
/** a thin arrow along points [[x, y], …] (a quadratic through the middle one when there are three), head at the end; o.col, o.lw, o.head, o.upto 0–1 drawn so far */
function simArrow(c, pts, o = {}) {
  const upto = simClamp(o.upto ?? 1); if (upto <= 0) return;
  const at = (u) => {
    if (pts.length === 2) return [pts[0][0] + (pts[1][0] - pts[0][0]) * u, pts[0][1] + (pts[1][1] - pts[0][1]) * u];
    const [a, b, d] = pts, m = 1 - u; return [m * m * a[0] + 2 * m * u * b[0] + u * u * d[0], m * m * a[1] + 2 * m * u * b[1] + u * u * d[1]];
  };
  c.save(); c.strokeStyle = o.col ?? P.mute; c.lineWidth = o.lw ?? 2; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); const N = 24;
  for (let i = 0; i <= N; i++) { const p = at(upto * i / N); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
  c.stroke();
  if (upto > .6) {
    const p1 = at(upto), p0 = at(Math.max(0, upto - .08)), an = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), hd = o.head ?? 9;
    c.beginPath(); c.moveTo(p1[0] - Math.cos(an - .45) * hd, p1[1] - Math.sin(an - .45) * hd); c.lineTo(p1[0], p1[1]); c.lineTo(p1[0] - Math.cos(an + .45) * hd, p1[1] - Math.sin(an + .45) * hd); c.stroke();
  }
  c.restore();
}
/** a dashed line */
function simDash(c, x0, y0, x1, y1, o = {}) {
  c.save(); c.strokeStyle = o.col ?? P.dash; c.lineWidth = o.lw ?? 2; c.setLineDash(o.dash ?? [9, 8]); c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore();
}
/** a slot: a grey rounded bar (the reference's filters and lists); o.fill, o.line */
function simSlot(c, x, y, w, h, o = {}) {
  c.fillStyle = o.fill ?? P.slot; simRR(c, x, y, w, h, o.r ?? 8); c.fill();
  c.strokeStyle = o.line ?? P.slotLine; c.lineWidth = 1.8; c.stroke();
}

// ── the still kit: whole compositions drawn in one print (simSheet 1600 × 900), and the parts made from them ──
const SIM_LEAD = '#3B3833';
/** an agent drawn flat: kind 'capsule' | 'dot', colour name (SIM_COLS) or [fill, edge]; o.s scale, o.a alpha, o.rot */
function simBlob(c, kind, x, y, col, o = {}) {
  const [f, d] = Array.isArray(col) ? col : SIM_COLS[col] ?? [col, col], s = o.s ?? 1;
  c.save(); c.globalAlpha *= o.a ?? 1; c.translate(x, y); c.rotate(o.rot ?? 0);
  c.fillStyle = f; c.strokeStyle = d; c.lineWidth = 1.6;
  if (kind === 'dot') { c.beginPath(); c.arc(0, 0, SIM_KINDS.dot.r * s, 0, Math.PI * 2); c.fill(); c.stroke(); }
  else { const w = SIM_KINDS.capsule.w * s, h = SIM_KINDS.capsule.h * s; simRR(c, -w / 2, -h / 2, w, h, h / 2); c.fill(); c.stroke(); }
  c.restore();
}
/** the same agent with two fading copies behind it, (dx, dy) apart: something moving */
function simMoving(c, kind, x, y, col, dx, dy, o = {}) {
  for (const k of [2, 1]) simBlob(c, kind, x - dx * k, y - dy * k, col, { ...o, a: (o.a ?? 1) * (k === 2 ? .14 : .3) });
  simBlob(c, kind, x, y, col, o);
}
/**
 * a crowd scattered over an area, the same for the same seed: o.ellipse [cx, cy, rx, ry] or o.rect [x, y, w, h], o.n,
 * o.gap (least distance), o.cols {name: weight}, o.dots (share of dots), o.s, o.seed, o.inside(x, y) to keep a place
 * clear, o.paint(a, i) → a colour for it, or null to leave it out. Returns the agents [{x, y, kind, col, rot}].
 */
function simCrowd(c, o = {}) {
  const r = simRng(o.seed ?? 1), out = [], n = o.n ?? 200, gap = o.gap ?? 24, cell = gap, grid = new Map();
  const cols = Object.entries(o.cols ?? { blue: .32, amber: .24, green: .3, grey: .14 }), tot = cols.reduce((a, [, w]) => a + w, 0);
  const pick = () => { let u = r() * tot; for (const [k, w] of cols) { if ((u -= w) <= 0) return k; } return cols[0][0]; };
  const near = (x, y) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(`${gx + i},${gy + j}`) ?? []) if (Math.hypot(q.x - x, q.y - y) < gap) return true; return false; };
  let tries = 0;
  while (out.length < n && tries++ < n * 40) {
    let x, y;
    if (o.ellipse) { const [cx, cy, rx, ry] = o.ellipse, a = r() * Math.PI * 2, d = Math.sqrt(r()); x = cx + Math.cos(a) * rx * d; y = cy + Math.sin(a) * ry * d; }
    else { const [rx, ry, w, h] = o.rect ?? [0, 0, 400, 400]; x = rx + r() * w; y = ry + r() * h; }
    if (o.inside && !o.inside(x, y)) continue;
    if (near(x, y)) continue;
    const a = { x, y, kind: r() < (o.dots ?? .4) ? 'dot' : 'capsule', col: pick(), rot: (r() - .5) * Math.PI };
    out.push(a); const k = `${Math.floor(x / cell)},${Math.floor(y / cell)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(a);
  }
  if (c) out.forEach((a, i) => { const col = o.paint ? o.paint(a, i) : a.col; if (col) simBlob(c, a.kind, a.x, a.y, col, { rot: a.rot, s: o.s, a: o.alpha }); });
  return out;
}
/** a point and the direction along a curve of 2 or 3 points (a quadratic through the middle one) at u 0–1 */
function simAlong(pts, u) {
  if (pts.length === 2) { const [a, b] = pts; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
  const [a, b, d] = pts, m = 1 - u;
  return [m * m * a[0] + 2 * m * u * b[0] + u * u * d[0], m * m * a[1] + 2 * m * u * b[1] + u * u * d[1], Math.atan2(2 * m * (b[1] - a[1]) + 2 * u * (d[1] - b[1]), 2 * m * (b[0] - a[0]) + 2 * u * (d[0] - b[0]))];
}
/**
 * things streaming along a curve: o.n, o.cols, o.kind 'mix' | 'capsule' | 'dot', o.spread (px either side), o.from/o.to
 * (part of the curve), o.seed, o.trail (px between the fading copies; 0 for none), o.s. Returns their [x, y].
 */
function simStream(c, pts, o = {}) {
  const r = simRng(o.seed ?? 3), n = o.n ?? 20, out = [], cols = Object.entries(o.cols ?? { blue: 1, amber: 1, green: 1, grey: .5 }), tot = cols.reduce((a, [, w]) => a + w, 0);
  const pick = () => { let u = r() * tot; for (const [k, w] of cols) { if ((u -= w) <= 0) return k; } return cols[0][0]; };
  for (let i = 0; i < n; i++) {
    const u = (o.from ?? 0) + ((o.to ?? 1) - (o.from ?? 0)) * ((i + r() * .8) / n), [x, y, an] = simAlong(pts, u), off = (r() - .5) * 2 * (o.spread ?? 10);
    const px = x - Math.sin(an) * off, py = y + Math.cos(an) * off, kind = o.kind === 'mix' || !o.kind ? (r() < .45 ? 'dot' : 'capsule') : o.kind, col = pick(), tr = o.trail ?? 9;
    if (tr) simMoving(c, kind, px, py, col, Math.cos(an) * tr, Math.sin(an) * tr, { rot: kind === 'capsule' ? an : 0, s: o.s });
    else simBlob(c, kind, px, py, col, { rot: kind === 'capsule' ? an : 0, s: o.s });
    out.push([px, py]);
  }
  return out;
}
/** a paper plane in thin grey line art, nose along ang: o.s, o.fill, o.line, o.a */
function simPlane(c, x, y, ang = 0, o = {}) {
  const s = o.s ?? 1;
  c.save(); c.globalAlpha *= o.a ?? 1; c.translate(x, y); c.rotate(ang); c.scale(s, s);
  c.lineJoin = 'round'; c.lineWidth = 1.5 / s * s; c.strokeStyle = o.line ?? '#8A857C'; c.fillStyle = o.fill ?? '#FBFAF6';
  c.beginPath(); c.moveTo(22, 0); c.lineTo(-16, -11); c.lineTo(-7, -1); c.lineTo(-14, 9); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(22, 0); c.lineTo(-7, -1); c.moveTo(22, 0); c.lineTo(-10, 4); c.stroke();
  c.restore();
}
/** pictures for a print: simLoad(sheet, {key: url}) loads each once (a still's frame waits for them); simImg(sheet, key) */
function simLoad(sh, map) {
  sh.img = sh.img ?? {};
  for (const [k, url] of Object.entries(map)) MODELS.texture(url).then(t => { sh.img[k] = t.image; sh.last = null; }).catch(() => {});
}
const simImg = (sh, k) => sh?.img?.[k] ?? null;
const simLoaded = (sh) => Object.keys(sh?.img ?? {}).length;
/** a white rounded tile with a thin border (the reference's icon tile): o.r, o.img (fitted inside, o.pad), o.text (a wordmark when there is no picture), o.cover (picture fills the tile, clipped) */
function simTile(c, x, y, w, h, o = {}) {
  const r = o.r ?? 16;
  c.save(); c.globalAlpha *= o.a ?? 1;
  c.fillStyle = o.fill ?? '#FFFFFF'; simRR(c, x, y, w, h, r); c.fill();
  c.strokeStyle = o.line ?? '#CFC9BE'; c.lineWidth = o.lw ?? 1.8; c.stroke();
  const pad = o.pad ?? Math.min(w, h) * .14, im = o.img;
  if (im) {
    if (o.cover) { c.save(); simRR(c, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(4, r - pad)); c.clip(); c.drawImage(im, x + pad, y + pad, w - pad * 2, h - pad * 2); c.restore(); }
    else { const [sx, sy, sw, sh] = o.crop ?? [0, 0, im.width, im.height], k = Math.min((w - pad * 2) / sw, (h - pad * 2) / sh), iw = sw * k, ih = sh * k; c.drawImage(im, sx, sy, sw, sh, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
  } else if (o.text) simText(c, o.text, x + w / 2, y + h / 2 + 1, { size: o.size ?? Math.min(26, h * .3), weight: 800, align: 'center', base: 'middle', col: o.col ?? P.ink });
  c.restore();
}
/** a person icon (head and shoulders), centred at (x, y), s its height */
function simPerson(c, x, y, s, col = P.amber) {
  c.save(); c.fillStyle = col;
  c.beginPath(); c.arc(x, y - s * .2, s * .2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(x - s * .36, y + s * .42); c.quadraticCurveTo(x - s * .36, y + s * .06, x, y + s * .06); c.quadraticCurveTo(x + s * .36, y + s * .06, x + s * .36, y + s * .42); c.closePath(); c.fill();
  c.restore();
}
/** the one being followed: an orange dashed ring with four ticks; o.col, o.lw */
function simReticle(c, x, y, R, o = {}) {
  c.save(); c.globalAlpha *= o.a ?? 1; c.strokeStyle = o.col ?? P.orange; c.lineWidth = o.lw ?? 2.8; c.setLineDash([R * .32, R * .18]);
  c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.beginPath(); c.moveTo(x + Math.cos(a) * (R - 6), y + Math.sin(a) * (R - 6)); c.lineTo(x + Math.cos(a) * (R + 10), y + Math.sin(a) * (R + 10)); c.stroke(); }
  c.restore();
}
/** a floating header: bold uppercase lines, (x, y) the first baseline; o.size (24), o.align, o.col, o.lh */
function simLabel(c, lines, x, y, o = {}) {
  const L = [].concat(lines), size = o.size ?? 24;
  L.forEach((s, i) => simText(c, s, x, y + i * size * (o.lh ?? 1.2), { size, weight: o.weight ?? 700, col: o.col ?? P.ink, align: o.align ?? 'left', track: o.track ?? .3 }));
}
/** a leader: the reference's thin dark curved arrow, from a label to what it names */
function simLead(c, pts, o = {}) { simArrow(c, pts, { col: o.col ?? SIM_LEAD, lw: o.lw ?? 1.8, head: o.head ?? 8, upto: o.upto }); }
/** a token: a rounded square of colour with a darker edge; o.w, o.h, o.text (a number, white, bold), o.a, o.ring (an orange ring round it) */
function simChip(c, x, y, col, o = {}) {
  const w = o.w ?? 26, h = o.h ?? w, [f, d] = Array.isArray(col) ? col : SIM_COLS[col] ?? [col, col];
  c.save(); c.globalAlpha *= o.a ?? 1;
  c.fillStyle = f; c.strokeStyle = d; c.lineWidth = 1.6; simRR(c, x - w / 2, y - h / 2, w, h, o.r ?? Math.min(w, h) * .24); c.fill(); c.stroke();
  if (o.text) simText(c, o.text, x, y + 1, { size: o.size ?? Math.min(20, h * .5), weight: 700, col: o.ink ?? '#FFFFFF', align: 'center', base: 'middle' });
  if (o.ring) { c.strokeStyle = P.orange; c.lineWidth = 2.6; c.setLineDash([6, 4]); simRR(c, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 8); c.stroke(); c.setLineDash([]); }
  c.restore();
}
/** the four token rows' colours, top row first (row 1 the biggest correction) */
const SIM_ROWS = ['blue', 'green', 'amber', 'grey'];
/** a sound wave: o.style 'bars' (a waveform of thin bars, the default) or 'line'; o.col, o.seed, o.step, o.env(u) 0–1, o.lw, o.a */
function simWave(c, x, y, w, h, o = {}) {
  const r = simRng(o.seed ?? 5), env = o.env ?? ((u) => .55 + .45 * Math.sin(u * 9.4 + 1) * Math.sin(u * 3.1 + .4));
  c.save(); c.globalAlpha *= o.a ?? 1;
  if ((o.style ?? 'bars') === 'bars') {
    const step = o.step ?? 4, bw = o.bw ?? Math.max(1.4, step * .55);
    c.fillStyle = o.col ?? P.blue;
    for (let px = 0; px < w; px += step) { const u = px / w, a = Math.max(.06, Math.abs(env(u)) * (.45 + .55 * r())) * h / 2; simRR(c, x + px, y - a, bw, a * 2, bw / 2); c.fill(); }
  } else {
    c.strokeStyle = o.col ?? P.blue; c.lineWidth = o.lw ?? 2.2; c.beginPath();
    const f = o.freq ?? 18;
    for (let px = 0; px <= w; px += 1.5) { const u = px / w, v = env(u) * (Math.sin(u * f * 6.283) * .7 + Math.sin(u * f * 2.7 * 6.283 + 1.3) * .3); if (px) c.lineTo(x + px, y - v * h / 2); else c.moveTo(x + px, y - v * h / 2); }
    c.stroke();
  }
  c.restore();
}
/** samples: dots on thin stems from a baseline y, following a smooth curve (n of them over w); o.col, o.amp, o.freq */
function simStems(c, x, y, w, n, o = {}) {
  const amp = o.amp ?? 80, f = o.freq ?? 1.3;
  c.save(); c.strokeStyle = o.stem ?? '#B9B3A7'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + w + 10, y); c.stroke();
  for (let i = 0; i < n; i++) {
    const px = x + w * i / (n - 1), v = Math.sin(i / (n - 1) * f * 6.283 + .6) * .8 + Math.sin(i / (n - 1) * f * 2.3 * 6.283) * .2, py = y - v * amp;
    c.strokeStyle = o.stem ?? '#B9B3A7'; c.beginPath(); c.moveTo(px, y); c.lineTo(px, py); c.stroke();
    simBlob(c, 'dot', px, py, o.col ?? 'grey', { s: o.s ?? .75 });
  }
  c.restore();
}
/** a machine: a white box with a thin border and its name in bold caps (o.title), o.sub a smaller grey line, o.icon(c, cx, cy) drawn above the name */
function simBox(c, x, y, w, h, o = {}) {
  c.save(); c.globalAlpha *= o.a ?? 1;
  c.fillStyle = o.fill ?? '#FFFFFF'; simRR(c, x, y, w, h, o.r ?? 18); c.fill();
  c.strokeStyle = o.line ?? '#B7B1A4'; c.lineWidth = o.lw ?? 2.2; c.stroke();
  const cy = y + h / 2 + (o.icon ? 22 : 0) + (o.sub ? -10 : 0);
  if (o.icon) o.icon(c, x + w / 2, y + h / 2 - 22);
  if (o.title) simText(c, o.title, x + w / 2, cy, { size: o.size ?? 24, weight: 800, align: 'center', base: 'middle', col: o.col ?? P.ink, track: .6 });
  if (o.sub) simText(c, o.sub, x + w / 2, cy + 28, { size: 20, weight: 500, align: 'center', base: 'middle', col: P.mute });
  c.restore();
}
/** a document page: white, thin border, folded corner; o.title (bold lines), o.lines (grey bars, count), o.quote (lines of real text, marked yellow), o.caption (small caps at the top) */
function simDoc(c, x, y, w, h, o = {}) {
  const f = 26;
  c.save(); c.globalAlpha *= o.a ?? 1;
  c.fillStyle = '#FFFFFF'; c.strokeStyle = '#C9C3B7'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + w - f, y); c.lineTo(x + w, y + f); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + w - f, y); c.lineTo(x + w - f, y + f); c.lineTo(x + w, y + f); c.stroke();
  let yy = y + 34;
  if (o.caption) { simText(c, o.caption, x + 22, yy, { size: 16, weight: 700, col: P.mute, track: .8 }); yy += 30; }
  for (const t of [].concat(o.title ?? [])) { simText(c, t, x + 22, yy, { size: o.titleSize ?? 22, weight: 800 }); yy += (o.titleSize ?? 22) * 1.25; }
  if (o.title) yy += 8;
  for (const t of [].concat(o.quote ?? [])) {
    const tw = simTextWidth(c, t, o.quoteSize ?? 20, 600);
    c.fillStyle = P.marker; c.globalAlpha *= .6; c.fillRect(x + 18, yy - (o.quoteSize ?? 20) * .82, tw + 8, (o.quoteSize ?? 20) * 1.15); c.globalAlpha /= .6;
    simText(c, t, x + 22, yy, { size: o.quoteSize ?? 20, weight: 600 }); yy += (o.quoteSize ?? 20) * 1.35;
  }
  c.fillStyle = '#E4DFD5';
  for (let i = 0; i < (o.lines ?? 0) && yy < y + h - 20; i++) { simRR(c, x + 22, yy - 8, (w - 44) * (i % 4 === 3 ? .6 : .94), 9, 4.5); c.fill(); yy += 22; }
  c.restore();
}
/** a floating stat (the reference's dashboard rows, without the card): a small label over a big number */
function simStat(c, label, value, x, y, o = {}) {
  simText(c, label, x, y, { size: o.lsize ?? 20, weight: 600, col: o.lcol ?? P.mute, align: o.align ?? 'left', track: .6 });
  simText(c, value, x, y + (o.size ?? 54) * 1.02, { size: o.size ?? 54, weight: 800, col: o.col ?? P.ink, align: o.align ?? 'left' });
}
/** a table of entries: cols × rows of small slot cells from (x, y); o.cw, o.ch, o.gap, o.paint(i) → colour name for a lit cell, or null */
function simGrid(c, x, y, cols, rows, o = {}) {
  const cw = o.cw ?? 14, ch = o.ch ?? 10, g = o.gap ?? 3;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i, lit = o.paint ? o.paint(k) : null, px = x + i * (cw + g), py = y + j * (ch + g);
    if (lit) { const [f, d] = SIM_COLS[lit] ?? [lit, lit]; c.fillStyle = f; c.strokeStyle = d; } else { c.fillStyle = P.slot; c.strokeStyle = P.slotLine; }
    c.lineWidth = 1; simRR(c, px, py, cw, ch, Math.min(3, ch / 3)); c.fill(); c.stroke();
  }
  return [cols * (cw + g) - g, rows * (ch + g) - g];
}
/** thin bars from a baseline at y (the odds over a slot): vals 0–1, o.col, o.hi {index: colour}, o.bw, o.gap */
function simBars(c, x, y, h, vals, o = {}) {
  const bw = o.bw ?? 3, g = o.gap ?? 1.5;
  vals.forEach((v, i) => { c.fillStyle = o.hi?.[i] ?? o.col ?? P.slotMark; c.fillRect(x + i * (bw + g), y - v * h, bw, Math.max(1, v * h)); });
  return vals.length * (bw + g) - g;
}

// ── the world ──
function setup(scene, renderer) {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = false;
  // clean flat cream, the reference's own (#F5F1E7): no paper, no grain
  scene.background = new THREE.Color(P.paper);
}
