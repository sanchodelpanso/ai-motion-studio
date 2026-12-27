// SC 01 · the-file (machine). The envelope 42.zip · 42 KB at centre on the dark grid; the counter types 42 KB; it steps
// left for a phone photo (3 MB), bigger than it; back at centre the tape peels, the flap opens and amber grains pour
// out both ways past the frame while the counter climbs to 4.5 PB; the flood settles into rows of phones that fill
// while a count runs to 17,000.
function draw(c, p, ch, x) {
  const env = clamp(ch.env ?? 1), cnt = clamp(ch.count || 0), ph = clamp(ch.photo || 0), phOut = clamp(ch.photoOut || 0), tape = clamp(ch.tape ?? 1), flap = clamp(ch.flap || 0);
  const flRaw = ch.flood || 0, fl = clamp(flRaw), climb = clamp(ch.climb || 0), phones = clamp(ch.phones || 0), fill = clamp(ch.fill || 0), num = clamp(ch.num || 0), shift = clamp(ch.shift || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const ex = 800 - 300 * eio(shift), ey = 450;
  // the flood behind the envelope (it thins as the phones take its place)
  if (fl > 0) zpFlood(c, ex, ey - 30, fl, { a: 1 - phones * .8, grow: Math.max(0, flRaw - 1) * 4 });
  // seventeen thousand phones: rows across the frame, filling with amber from the bottom row up
  if (phones > 0) {
    const cols = 23, rows = 6, sx = 64, sy = 104;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const px0 = 800 + (i - (cols - 1) / 2) * sx, py0 = 470 + (j - (rows - 1) / 2) * sy;
      const k = clamp(phones * 1.6 - hash(i, j * 31 + 5) * .6); if (k <= 0) continue;
      const f = clamp(fill * (rows + 2) - (rows - 1 - j) - hash(i, j) * 1.5);
      zpPhone(c, px0, py0, 1.25, f, k * .9);
    }
  }
  // the photo from a phone: bigger than the file
  if (ph > 0 && phOut < 1) {
    const px0 = 1080 + 640 * (1 - eout(ph)) + 700 * ein(phOut);
    zpPrint(c, px0, 450, 520, { rot: .03, tape: 0, cols: 104, rows: 78 });
    zpCard(c, px0 + 205, 450 - 228, 132, 60, '3 MB', { size: 34, rot: -.05, lift: 7, w8: 500 });
  }
  // the envelope
  if (env > 0) zpEnvelope(c, ex, ey + 30 * (1 - eout(env)), lerp(440, 330, eio(phones)), { a: env, flap, tape, lift: 7 + 20 * (1 - eout(env)), glow: fl * .5 * (1 - phones * .5) });
  // the counter: 42 KB, climbing to 4.5 PB on a log scale
  if (cnt > 0) {
    const bytes = Math.pow(10, lerp(Math.log10(42000), Math.log10(4.5e15), eio(climb)));
    zpCounter(c, climb > 0 ? zpSize(bytes) : '42 KB'.slice(0, Math.max(1, Math.round(5 * cnt))), { a: clamp(cnt * 3) });
  }
  if (num > 0) {
    const n = Math.round(17000 * eout(num) / 100) * 100, txt = n.toLocaleString('en-US');
    zpPhone(c, 1546 - zpTextW(c, '17,000', 40, 500) - 26, 130, .85, 1, clamp(num * 4));
    zpCounter(c, txt, { y: 130, size: 40, a: clamp(num * 4) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
