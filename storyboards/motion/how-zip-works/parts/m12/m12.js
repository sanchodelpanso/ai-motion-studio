// SC 12 · counting, on the mat (take counting@mat). Scene 11's two squares slide off. Every three-bit file as a large
// tile in a row, 000 … 111, a brace over them: 8. Under them every shorter file as a dashed place, each under one tile:
// four of 2 bits, two of 1 bit, the empty file; braces and counts 4, 2, 1; a brace under all: 7. Nothing under 111.
// An arrow drops from each tile into its place, the place turning orange; 111's arrow has to bend into the empty file's
// place: both go red. The two red arrows turn back, a red ? over 110 and 111; a red cross where 111 has no place.
// All of it slides away; one 0 tile, a second, then a row of zeros across the mat; a red stamp: ZIP BOMB.
const ZM12 = { pitch: 186, cardY: 272, slotY: 496, slots: ['00', '01', '10', '11', '0', '1', ''] };
function draw(c, p, ch, x) {
  const Z = ZM12, cv = (k) => clamp(ch[k] || 0), out = cv('out'), deal = ch.deal || 0, eight = cv('eight'), shorter = cv('shorter'), g2 = cv('g2'), g1 = cv('g1'), g0 = cv('g0'), seven = cv('seven'), pulse8 = cv('pulse8'), pulse7 = cv('pulse7');
  const map = ch.map || 0, clash = cv('clash'), back = cv('back'), ask = cv('ask'), cross = cv('cross'), away = cv('away'), zero = cv('zero'), pulse = cv('pulse'), zero2 = cv('zero2'), run = ch.run || 0, bomb = cv('bomb');
  c.save(); c.translate(-W / 2, -H / 2);
  const X = (i) => 800 + (i - 3.5) * Z.pitch, sw = (code) => code.length ? code.length * 52 + 22 : 40;
  // scene 11's squares leave
  if (out < 1) { const dx = 1900 * ein(out); for (const [sx, st] of [[470, 1], [1130, 0]]) zpPaper(c, sx + dx, 420, 528, 528, { lift: 9, col: ZM.paper, r: 4, edge: null }, (g) => { g.fillStyle = '#2F3A44'; const n = 26, cell = 500 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const on = st ? (i % 5 < 2) !== (hash(i, j + 40) > .93) : hash(i * 7 + 3, j * 13 + 5) > .5; if (on) g.fillRect(-250 + i * cell + 1, -250 + j * cell + 1, cell - 2, cell - 2); } }); }
  const aw = 1 - clamp(away * 1.4 - .3), dx = -1900 * ein(away);
  if (aw > 0) {
    c.save(); c.translate(dx, 0);
    const cy = lerp(420, Z.cardY, eio(shorter)), sy = Z.slotY, top = cy + 66, bot = sy - 52;
    // the counts
    const cnt = (k, xa, xb, y, n, up, pu = 0, label) => { if (k <= 0) return; zmBrace(c, xa, xb, y, { k: k * 1.6, h: 24, up }); const s = 1 + .25 * Math.sin(Math.PI * pu); zmSlip(c, (xa + xb) / 2, y + (up ? -64 : 64), n, { size: 56 * s, w: 100 * s, h: 78 * s, w8: 700, a: clamp(k * 3 - .8), col: up ? ZM.orange : ZM.paper, ink: up ? '#FFF6E8' : ZM.ink, lift: 7 }); if (label) zmText(c, label, (xa + xb) / 2, y + 128, { size: 38, w: 600, a: clamp(k * 3 - 1.2) }); };
    cnt(eight, X(0) - 80, X(7) + 80, cy - 74, '8', 1, pulse8);
    cnt(g2, X(0) - 68, X(3) + 68, sy + 56, '4', 0, 0, '2 bits'); cnt(g1, X(4) - 44, X(5) + 44, sy + 56, '2', 0, 0, '1 bit'); cnt(g0, X(6) - 30, X(6) + 30, sy + 56, '1', 0, 0, 'empty');
    if (seven > 0) { zmBrace(c, X(0) - 68, X(6) + 30, sy + 200, { k: seven * 1.6, h: 24 }); const s = 1 + .25 * Math.sin(Math.PI * pulse7); zmSlip(c, (X(0) + X(6)) / 2 - 19, sy + 266, '7', { size: 56 * s, w: 100 * s, h: 78 * s, w8: 700, a: clamp(seven * 3 - .8), col: ZM.orange, ink: '#FFF6E8', lift: 7 }); }
    // the shorter files' places: dashed, orange once a tile is sent there, red when two are
    Z.slots.forEach((code, i) => {
      const k = clamp(shorter * 2.4 - i * .2); if (k <= 0) return; const dg = i < 4 ? g2 : i < 6 ? g1 : g0, cl = clamp((map - i) * 3), red = i === 6 ? clash : 0, w = sw(code);
      if (cl < 1) zmTile(c, X(i), sy, '', { w, h: 84, ghost: 1, a: clamp(k * 2) * (1 - cl) });
      if (cl > 0) zpPaper(c, X(i), sy, w, 84, { lift: 4, a: cl, col: mixc(ZM.orangeSoft, ZM.orange, red), r: 2, edge: null });
      if (code) zmText(c, code, X(i), sy + 2, { size: 52, w: 700, a: clamp(dg * 3), col: cl > .5 ? (red > .5 ? '#FFF6E8' : ZM.ink) : ZM.paper });
    });
    // the arrows
    for (let i = 0; i < 8; i++) {
      const k = clamp((map - i) * (i < 7 ? 3 : 1)); if (k <= 0) continue; const hot = i >= 6 ? clash : 0, down = i >= 6 ? 1 - back : 1, col = mixc(ZM.orange, ZM.orangeDeep, hot);
      const pts = i < 7 ? [[X(i) - (i === 6 ? 8 : 0), top], [X(i) - (i === 6 ? 8 : 0), bot]] : Array.from({ length: 25 }, (_, j) => { const t = j / 24, u = 1 - t; return [u * u * X(7) + 2 * u * t * X(7) + t * t * (X(6) + 14), u * u * top + 2 * u * t * (bot - 30) + t * t * bot]; });
      if (down > 0) zmLine(c, pts, { k, lw: 7, head: 16, a: down, col });
      if (i >= 6 && back > 0) zmLine(c, [...pts].reverse(), { k: back, lw: 7, head: 16, col: ZM.orangeDeep, dash: [14, 10] });
    }
    // the eight three-bit files
    for (let i = 0; i < 8; i++) {
      const k = clamp(deal - i); if (k <= 0) continue; const e = eout(k);
      zmTile(c, X(i), cy - 50 * (1 - e), i.toString(2).padStart(3, '0'), { w: 160, h: 112, size: 62, a: clamp(k * 3), rot: zpN(i, 6) * .02, lift: 5 + 26 * (1 - e), hi: i >= 6 ? clash * .0 : 0 });
      if (i >= 6 && ask > 0) zmStamp(c, X(i), cy - 150, '?', { k: clamp(ask * 1.6 - (i - 6) * .6), size: 70, rot: i === 6 ? -.08 : .08, pad: 18 });
    }
    // the place 111 doesn't have
    if (cross > 0) { c.save(); c.globalAlpha *= clamp(cross * 3); c.strokeStyle = ZM.orangeDeep; c.lineWidth = 14; c.lineCap = 'round'; const q = 38 * eout(cross), xx = X(7), yy = sy; c.beginPath(); c.moveTo(xx - q, yy - q); c.lineTo(xx + q, yy + q); c.moveTo(xx + q, yy - q); c.lineTo(xx - q, yy + q); c.stroke(); c.restore(); }
    c.restore();
  }
  // a pattern: one 0, a second, then a row of them across the mat
  if (zero > 0) {
    const e = eout(zero), P = 78, s2 = eio(zero2) * P / 2, y = 450;
    if (run > 0) for (let i = -11; i <= 12; i++) { const d = i <= 0 ? -i : i - 1; if (d < 1) continue; const k = clamp(run * 40 - d + 1); if (k <= 0) continue; const ee = eout(k); zmTile(c, 800 - P / 2 + i * P, y - 26 * (1 - ee), '0', { w: 72, h: 104, size: 74, a: clamp(k * 2.5), lift: 4 + 26 * (1 - ee) }); }
    { const S1 = lerp(2.4, 1, eio(zero2)); zmTile(c, 800 - s2, y - 70 * (1 - e), '0', { w: 72 * S1, h: 104 * S1, size: 74 * S1, a: clamp(zero * 3), lift: 4 + 30 * (1 - e), hi: Math.sin(Math.PI * pulse) }); }
    if (zero2 > 0) zmTile(c, 800 + P / 2 + 260 * (1 - eout(zero2)), y, '0', { w: 72, h: 104, size: 74, a: clamp(zero2 * 3), lift: 4 + 14 * (1 - eout(zero2)) });
  }
  if (bomb > 0) zmStamp(c, 800, 250, 'ZIP BOMB', { k: bomb, size: 96, rot: -.03, pad: 30 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
