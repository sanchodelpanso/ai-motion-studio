// SC 01 · the-file, on the mat (take the-file@mat). The envelope 42.zip, large, a slip under it: 42 KB. It opens and
// file cards pour out of it across the mat while the slip counts up to 4.5 PB. Then the cards go; one phone, large
// (1 phone = 256 GB), steps to the left as a wall of small phones fills in beside it, a brace joining them: 17,000 phones.
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), open = cv('open'), pour = cv('pour'), grow = cv('grow'), clear = cv('clear'), phone = cv('phone'), wall = cv('wall'), tag = cv('tag');
  c.save(); c.translate(-W / 2, -H / 2);
  const ea = 1 - clamp(clear * 1.6), ey = 430 + 0 * open;
  // the files pour out: cards flying from the envelope's mouth to all sides, more and more
  if (pour > 0 && ea > 0) for (let i = 0; i < 150; i++) {
    const t0 = hash(i, 1) * .8, k = clamp((pour - t0) / .28); if (k <= 0) continue;
    const an = hash(i, 2) * Math.PI * 2, R = 240 + hash(i, 3) * 720, e = eout(k), px = 800 + Math.cos(an) * R * e, py = ey - 60 + Math.sin(an) * R * .62 * e, s = lerp(.3, 1, e) * (.7 + .6 * hash(i, 4));
    zpPaper(c, px, py + 700 * ein(clamp(clear * 1.5 - hash(i, 6) * .4)), 64 * s, 82 * s, { lift: 4 + 20 * (1 - e), a: clamp(k * 4) * ea, rot: (hash(i, 5) - .5) * 1.2, col: i % 7 === 0 ? ZM.orangeSoft : ZM.paper, r: 2, edge: null, grain: 0 }, (g) => { g.fillStyle = 'rgba(37,40,43,.5)'; for (let l = 0; l < 3; l++) g.fillRect(-20 * s, (-18 + l * 14) * s, (40 - l * 8) * s, 4 * s); });
  }
  if (ea > 0) {
    zpEnvelope(c, 800, ey + 700 * ein(clamp(clear * 1.5)), 480, { label: '42.zip', size: 52, flap: eio(open), tape: 1 - clamp(open * 3), lift: 9, a: ea });
    // the size, on a slip: 42 KB, then everything that came out of it
    const bytes = Math.pow(10, lerp(Math.log10(42000), Math.log10(4.5e15), eio(grow))), big = grow > .02;
    zmSlip(c, 800, 742 + 700 * ein(clamp(clear * 1.5)), zpSize(bytes), { size: lerp(64, 96, eio(grow)), w: lerp(330, 520, eio(grow)), a: ea, col: mixc(ZM.paper, ZM.orange, clamp(grow * 10)), ink: grow > .05 ? '#FFF6E8' : ZM.ink, w8: 700, rot: -.012, lift: 8 });
  }
  // one phone, then the wall of them
  if (phone > 0) {
    const e = eio(wall), px = lerp(800, 255, e), s = lerp(300, 250, e) * (1 - .5 * (1 - eout(phone)));
    const cols = 20, rows = 10, gx0 = 590, gx1 = 1470, gy0 = 140, gy1 = 760, cw = (gx1 - gx0) / (cols - 1), rh = (gy1 - gy0) / (rows - 1);
    if (wall > 0) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = clamp(wall * 2.6 - (i + j * .6) / (cols + rows * .6) * 1.6); if (k <= 0) continue; zmPhone(c, gx0 + i * cw, gy0 + j * rh - 14 * (1 - eout(k)), 30, { a: clamp(k * 3), lift: 2 + 8 * (1 - eout(k)) }); }
    zmPhone(c, px, 430, s, { a: clamp(phone * 3), lift: 10, label: ['1 phone', '256 GB'], rot: -.02 });
    if (wall > .75) { c.save(); c.translate(gx0 - 64, (gy0 + gy1) / 2); c.rotate(-Math.PI / 2); zmBrace(c, -(gy1 - gy0) / 2 - 34, (gy1 - gy0) / 2 + 34, 0, { k: (wall - .75) * 4, h: 40, lw: 7, up: 1 }); c.restore(); }
    if (tag > 0) zmCard(c, (gx0 + gx1) / 2, 450 + 20 * (1 - eout(tag)), [['17,000 phones', 62, 700], ['= 4.5 PB', 48, 700]], { a: clamp(tag * 4), rot: -.01, w: 560, lift: 12 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
