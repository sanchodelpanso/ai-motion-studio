// AI music explained, look still A (the channel's pencil system, lane ai = sage): scene S13 "pick-and-repeat" at the
// moment the winning chip drops. The nine-word prompt stands at the front of the row; the song's wave runs above the
// row, one slice per column of four chips (bottom chip = the biggest correction); over the ground on the right, the
// odds for all 2,048 entries, the tallest one hero; its chip falls into the empty slot.
const ROW = { x0: -540, step: 80, n: 8, w: 66, d: 44, hs: [50, 42, 35, 29], gap: 7 };
const SLOT = ROW.x0 + ROW.n * ROW.step;            // the next empty column
const BARS = { x0: 250, x1: 590, n: 40, win: 13 };
const WIN = 1409;

// deterministic token ids
let __s = 7; const rnd = () => ((__s = (__s * 16807) % 2147483647) / 2147483647);
const ids = Array.from({ length: ROW.n }, () => ROW.hs.map(() => Math.floor(rnd() * 2048)));

function chip(h, id, o = {}) {
  const b = DS.block(ROW.w, h, ROW.d, { fill: o.fill ?? 'rest', r: 's', seed: o.seed ?? 1, y: o.y ?? 0, smudge: o.smudge ?? false });
  DS.decal(b, (c, w, hh) => DS.textEm(c, String(id), w / 2, hh / 2 + 0.5, Math.min(17, hh * 0.5), { face: 'code', align: 'center', base: 'middle', col: o.txt ?? 'ink' }), { ppu: 8 });
  return b;
}

function build(p, x) {
  const g = new THREE.Group();
  g.add(DS.ground({ x0: -640, x1: 640 }));

  // the prompt card at the front of the row
  const card = DS.printFront(790, 74, (c, w, h) => {
    c.fillStyle = DS.color('cream'); KIT2D.rr(c, 1, 1, w - 2, h - 2, 6); c.fill();
    DS.captionDraw(c, 'prompt', 22, h / 2, { size: 11, spacing: 3.2 });
    DS.textEm(c, 'an eighties synthpop sea shanty about losing the Wi-Fi', 116, h / 2 + 1, 18, { face: 'code', col: 'ink', base: 'middle' });
  }, { y: 520, z: -40, ppu: 6, solid: true });
  card.position.x = -235; g.add(card);

  // the row: columns of four chips, the biggest correction at the bottom
  for (let i = 0; i < ROW.n; i++) {
    let y = 0;
    ROW.hs.forEach((h, k) => {
      const b = chip(h, ids[i][k], { y, seed: 100 + i * 7 + k, smudge: k === 0 ? {} : false });
      b.position.x = ROW.x0 + i * ROW.step; g.add(b); y += h + ROW.gap;
    });
  }

  // the empty slot: four dashed places, on the paper
  g.add(DS.mark('under', (c, m) => {
    let y = 0;
    c.save(); c.setLineDash([6, 6]); c.strokeStyle = DS.color('line'); c.globalAlpha = 0.55; c.lineWidth = 1.6;
    ROW.hs.forEach((h) => {
      const [ax, ay] = m.at([SLOT - ROW.w / 2, y + h, 0]), [bx, by] = m.at([SLOT + ROW.w / 2, y, 0]);
      KIT2D.rr(c, ax, ay, bx - ax, by - ay, 5); c.stroke(); y += h + ROW.gap;
    });
    c.restore();
  }, {}));

  // the song's wave above the row: one slice per column, the slice still to write dashed and faint
  const WY = 360, L = ROW.x0 - ROW.step / 2, R = SLOT + ROW.step / 2;
  const amp = (x) => { const u = (x - L) / (R - L); return 44 * (0.55 + 0.45 * Math.sin(u * 7.1 + 0.6)) * (0.7 + 0.3 * Math.sin(u * 23.0)); };
  const wav = (x) => Math.sin(x * 0.21) * 0.6 + Math.sin(x * 0.083 + 1.3) * 0.4;
  g.add(DS.mark('under', (c, m) => {
    const line = DS.color('line');
    // slice ticks
    for (let i = 0; i <= ROW.n + 1; i++) {
      const sx = L + i * ROW.step, [tx, ty] = m.at([sx, WY + 56, 0]), [ux, uy] = m.at([sx, WY - 56, 0]);
      KIT2D.pline(c, tx, ty, ux, uy, 1, { lw: 1.1, seed: 60 + i, wob: 0.4 });
    }
    // the wave
    const draw = (x0, x1, dash, a) => {
      c.save(); c.strokeStyle = line; c.lineWidth = 1.7; c.globalAlpha = a; if (dash) c.setLineDash([4, 5]);
      c.beginPath();
      for (let x = x0; x <= x1; x += 1.5) { const [px, py] = m.at([x, WY + amp(x) * wav(x), 0]); if (x === x0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke(); c.restore();
    };
    draw(L, SLOT - ROW.step / 2, false, 0.9);
    draw(SLOT - ROW.step / 2, R, true, 0.35);
    // a faint thread from each slice down to its column
    c.save(); c.setLineDash([2, 6]); c.strokeStyle = line; c.globalAlpha = 0.28; c.lineWidth = 1.2;
    for (let i = 0; i <= ROW.n; i++) { const sx = ROW.x0 + i * ROW.step, [ax, ay] = m.at([sx, WY - 60, 0]), [bx, by] = m.at([sx, 196, 0]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    c.restore();
  }, {}));

  // the odds: one thin bar per entry (a sample of the 2,048), the tallest is the winner
  const hs = Array.from({ length: BARS.n }, (_, i) => {
    if (i === BARS.win) return 230;
    const near = Math.exp(-Math.pow((i - BARS.win) / 2.2, 2)) * 80, far = Math.exp(-Math.pow((i - 31) / 1.8, 2)) * 64;
    return Math.round(10 + rnd() * 12 + near + far);
  });
  const step = (BARS.x1 - BARS.x0) / (BARS.n - 1);
  hs.forEach((h, i) => {
    const b = DS.block(5.5, h, 5.5, { fill: i === BARS.win ? 'hero' : 'rest', r: 0, seed: 300 + i, smudge: false });
    b.position.x = BARS.x0 + i * step; g.add(b);
  });
  const wx = BARS.x0 + BARS.win * step;
  g.add(DS.bracket([BARS.x0 - 6, -12, 0], [BARS.x1 + 6, -12, 0], { arm: 12 }));
  const cap = DS.printFront(240, 54, (c, w, h) => {
    DS.textEm(c, '2,048', w / 2, 22, 30, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'odds, one per entry', w / 2, 46, { size: 9, spacing: 2.6, align: 'center' });
  }, { y: -64, ppu: 6 });
  cap.position.x = (BARS.x0 + BARS.x1) / 2; g.add(cap);
  g.add(DS.tag(String(WIN), { at: [wx + 4, 290, 0], star: true, size: 22 }));

  // the winner's chip, falling into the slot's bottom place
  const fall = chip(ROW.hs[0], WIN, { fill: 'hero', y: 22, seed: 77, smudge: { a: 0.8 }, txt: 'ink' });
  fall.position.x = SLOT; g.add(fall);
  g.add(DS.arrow([wx - 12, 236, 0], [SLOT + 44, 60, 0], { bend: -0.3, seed: 4 }));

  // where we are in the song
  g.add(DS.tag('step 4,512 / 9,000', { at: [470, 520, 0], size: 22 }));
  return g;
}
