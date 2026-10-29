// local:crash-to-chip, a one-off of SC01: the crash line runs down into the Nvidia chip scene 2 opens on (lines
// 378–475 as drawn). Its five windows on the scene's time are channels now: the only lines changed are its head.
// ── 25.1 · the crash line runs down into the Nvidia chip: the board scene 2 opens on ──
const NB_OX = 52.8, NB_OY = 800;
const NB_CX = 800, NB_CY = 450;
const NB_N = [[0, -1], [1, 0], [0, 1], [-1, 0]], NB_T = [[1, 0], [0, 1], [1, 0], [0, 1]];
const NB_RED = 6, NB_TRC = '#C3BFB6';
const NB_LAB = new Set([48, 52, 57, 62, 34, 43, 46, 26, 20, 15, 10, 2]);
const NB_CONN = new Set([0, 16, 31, 63, 40]);
function nbRel(side, t, r) { const n = NB_N[side], g = NB_T[side]; return [NB_CX + g[0] * t + n[0] * r, NB_CY + g[1] * t + n[1] * r]; }
function nbPart(c, pts, p) {
  const ls = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); L += l; }
  let r = clamp(p) * L;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (r >= ls[i - 1]) { c.lineTo(pts[i][0], pts[i][1]); r -= ls[i - 1]; }
    else { const k = r / ls[i - 1]; c.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); break; }
  }
}
function nbFan(side, i) {
  const r = i < 8 ? i : 15 - i, sg = i < 8 ? -1 : 1, n = NB_N[side], g = NB_T[side], key = side * 16 + i;
  const h = 8 + r * 7, L2 = 16 + (7 - r) * 10, S = nbRel(side, -84 + i * 11.2, 120);
  const A = [S[0] + n[0] * h, S[1] + n[1] * h], B = [A[0] + (n[0] + g[0] * sg) * L2, A[1] + (n[1] + g[1] * sg) * L2];
  let kind = 'sig', w = 1.4 + hash(side * 17 + i, 3) * .9, L3 = 8 + hash(side * 5 + 1, i * 3 + 2) * 34;
  if (key === NB_RED) kind = 'red';
  else if (NB_LAB.has(key)) { kind = 'lab'; w = 2.2; L3 = 40; }
  else if (NB_CONN.has(key)) { kind = 'conn'; w = 2.4; L3 = 30; }
  else if (r <= 4 && hash(side * 31 + i, 7) < .3) { kind = 'pwr'; w = 5.5; L3 = 22 + hash(i, side + 9) * 18; }
  return { S, A, B, E: [B[0] + n[0] * L3, B[1] + n[1] * L3], w, kind };
}
const NB_FANS = [];
for (let side = 0; side < 4; side++) for (let i = 0; i < 16; i++) NB_FANS.push(nbFan(side, i));
const NB_TR = [], NB_VIAS = [];
for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  const at = r => [NB_CX + sx * r, NB_CY + sy * r];
  NB_TR.push([at(144), at(106), 5], [at(176), at(156), 4], [at(188), at(202), 4]);
  NB_VIAS.push([...at(206), 5.5]);
}
const NB_CAPS = [[650, 300], [618, 268], [950, 300], [982, 268], [650, 600], [618, 632], [950, 600], [982, 632]];
function nbLine(c, pts, w, col) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function nbVia(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = P.bg; c.fill(); c.strokeStyle = col; c.lineWidth = Math.max(1.2, r * .45); c.stroke(); }
function nbBody(c, pr, x, y, w, d, h, r, o) {
  plane3d(c, pr, [x, y, (o.z ?? 0) + h], [1, 0, 0], [0, 1, 0], cc => {
    rr(cc, -w / 2, -d / 2, w, d, r); cc.fillStyle = o.top; cc.fill();
    cc.strokeStyle = o.line; cc.lineWidth = 1.25; cc.stroke();
    if (o.fn) o.fn(cc);
  });
}
function nbChip(c, pr) {
  nbBody(c, pr, NB_CX, NB_CY, 208, 208, 16, 18, { top: P.card, line: '#B4B0A7', fn: (cc) => {
    rr(cc, -84, -84, 168, 168, 14); cc.fillStyle = '#F3F1EC'; cc.fill(); cc.strokeStyle = P.dim; cc.lineWidth = 1.25; cc.stroke();
    cc.fillStyle = P.ink;
    for (let sd = 0; sd < 4; sd++) for (let q = 0; q < 7; q++) {
      const t = -54 + q * 18;
      if (sd % 2 === 0) cc.fillRect(t - 4, (sd === 0 ? -68 : 68) - 1.6, 8, 3.2);
      else cc.fillRect((sd === 1 ? 68 : -68) - 1.6, t - 4, 3.2, 8);
    }
    cc.beginPath(); cc.arc(-72, -72, 3.2, 0, Math.PI * 2); cc.fillStyle = P.muted; cc.fill();
  } });
  nbBody(c, pr, NB_CX, NB_CY, 96, 96, 4, 12, { z: 16, top: P.ink, line: P.ink, fn: (cc) => {
    rr(cc, -36, -12, 72, 24, 5); cc.fillStyle = '#FFFFFF'; cc.fill();
    pic(cc, 'nvidia-logo', 0, 0, 60, 14);
  } });
}
function crashToChip(c, ext, bend, boardA, fan, viaA) {
  if (ext <= 0) return;
  const pr = view3d({ x: W / 2, y: H / 2, zoom: 1, tilt: 0 });
  const X = 810, Y0 = 499, Y1 = 254 + NB_OY;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  nbLine(c, [[X, Y0], [X, lerp(Y0, Y1, ext)]], 4.2, P.shock);
  if (lerp(Y0, Y1, ext) > 670) nbVia(c, X, 670, 6.5, P.shock);
  c.translate(NB_OX, NB_OY);
  if (boardA > 0) {
    c.globalAlpha = boardA;
    rr(c, NB_CX - 136, NB_CY - 136, 272, 272, 16); c.strokeStyle = P.dim; c.lineWidth = 1.25; c.stroke();
    c.font = FM(12, 500); c.fillStyle = P.muted; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText('U1', NB_CX + 124, NB_CY - 148);
    for (const t of NB_TR) nbLine(c, [t[0], t[1]], t[2], NB_TRC);
    for (const v of NB_VIAS) nbVia(c, v[0], v[1], v[2], NB_TRC);
    for (const f of NB_FANS) {
      if (f.kind === 'red') continue;
      nbPart(c, [f.S, f.A, f.B, f.E], fan); c.strokeStyle = NB_TRC; c.lineWidth = f.w; c.stroke();
      if (f.kind !== 'conn' && viaA > 0) { c.globalAlpha = boardA * viaA; nbVia(c, f.E[0], f.E[1], f.kind === 'pwr' ? 5.2 : 3.6, NB_TRC); c.globalAlpha = boardA; }
    }
    c.fillStyle = P.ink;
    for (let side = 0; side < 4; side++) for (let i = 0; i < 16; i++) {
      const a = nbRel(side, -84 + i * 11.2, 103), b = nbRel(side, -84 + i * 11.2, 120);
      if (side % 2 === 0) c.fillRect(a[0] - 2.8, Math.min(a[1], b[1]), 5.6, 17); else c.fillRect(Math.min(a[0], b[0]), a[1] - 2.8, 17, 5.6);
    }
    for (const [x, y] of NB_CAPS) nbBody(c, pr, x, y, 11, 11, 8, 3, { top: '#D6CEBC', line: '#A39A86' });
    nbChip(c, pr);
    c.globalAlpha = 1;
  }
  const red = NB_FANS[NB_RED];
  if (bend > 0) { nbPart(c, [red.B, red.A, red.S], bend); c.strokeStyle = P.shock; c.lineWidth = 4.2; c.stroke(); }
  c.restore();
}

function draw(c, p, ch, x) {
  crashToChip(c, ch.ext, ch.bend, ch.board, ch.fan, ch.via);
}
