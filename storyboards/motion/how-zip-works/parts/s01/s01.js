// SC 01 · the-file (machine). The envelope 42.zip · 42 KB at centre on the dark grid; the counter types 42 KB; it steps
// left for a phone photo (3 MB), bigger than it; back at centre the tape peels, the flap opens and amber grains pour
// out both ways past the frame while the counter climbs to 4.5 PB; the flood settles into rows of phones that fill
// while a count runs to 17,000.
function draw(c, p, ch, x) {
  const env = clamp(ch.env ?? 1), cnt = clamp(ch.count || 0), ph = clamp(ch.photo || 0), phOut = clamp(ch.photoOut || 0), tape = clamp(ch.tape ?? 1), flap = clamp(ch.flap || 0);
  const flRaw = ch.flood || 0, fl = clamp(flRaw), climb = clamp(ch.climb || 0), phones = clamp(ch.phones || 0), fill = clamp(ch.fill || 0), num = clamp(ch.num || 0), shift = clamp(ch.shift || 0), scale = clamp(ch.scale || 0), each = clamp(ch.each || 0), hr = clamp(ch.hero || 0), hero = eio(hr), pk = eio(phones), shake = clamp(ch.shake || 0), land = clamp(ch.land || 0);
  // the envelope strains before it bursts (a tremble and a bulge), kicks as the flood leaves, and the number lands with a pop
  const strain = Math.sin(Math.PI * shake), burst = clamp(flRaw * 14) * (1 - clamp(flRaw * 3.2)), pop = land > 0 && land < 1 ? Math.exp(-4.5 * land) * Math.cos(land * Math.PI * 3.2) * Math.min(1, land * 12) : 0;
  c.save(); c.translate(-W / 2, -H / 2);
  // the envelope: centred, stepping left for the photo; once the phones come it shrinks to the top right, beside the
  // readout, so the grid it is counted in stands clear
  const ex = lerp(800 - 300 * eio(shift), 1150, pk) + Math.sin(shake * 52) * 6 * strain, ey = lerp(426, 152, pk) + Math.cos(shake * 43) * 2.6 * strain - 9 * burst, ew = lerp(520, 190, pk) * (1 + .05 * strain + .06 * burst);
  // the hero counter's place under the envelope (frame px): the flood keeps it and the envelope's face clear
  const HX = 800, HY = 772, HS = 132;
  // the flood behind the envelope (it thins as the phones take its place)
  if (fl > 0) zpFlood(c, ex, ey - 30, fl, { a: 1 - phones * .9, grow: Math.max(0, flRaw - 1) * 4, clear: [[ex, ey - 10, ew * .62, ew * .5, .8], [HX, HY, 330, 95, hero]] });
  // the burst: a short flash of light at the mouth of the envelope as the flood leaves
  if (burst > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= burst; const bg = c.createRadialGradient(ex, ey - 150, 10, ex, ey - 150, 640); bg.addColorStop(0, 'rgba(255,240,205,1)'); bg.addColorStop(.12, 'rgba(255,215,150,.85)'); bg.addColorStop(.35, 'rgba(255,170,70,.5)'); bg.addColorStop(1, 'rgba(255,140,30,0)'); c.fillStyle = bg; c.fillRect(ex - 620, ey - 700, 1240, 1100); c.restore(); }
  // seventeen thousand phones: rows across the frame, filling with amber from the bottom row up
  if (phones > 0) {
    // 17 x 8 = 136 icons, each standing for 125 phones (136 x 125 = 17,000); each fills with files, top row first
    const cols = 17, rows = 8, sx = 82, sy = 66;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const px0 = 800 + (i - (cols - 1) / 2) * sx, py0 = 515 + (j - (rows - 1) / 2) * sy;
      const k = clamp(phones * 1.6 - hash(i, j * 31 + 5) * .6); if (k <= 0) continue;
      const f = clamp(fill * (rows + 2) - j - hash(i, j) * 1.5);
      s01Store(c, px0, py0, 1.1, f, k * .9);
    }
  }
  // the photo from a phone: bigger than the file
  if (ph > 0 && phOut < 1) {
    const px0 = 1080 + 640 * (1 - eout(ph)) + 700 * ein(phOut);
    zpPrint(c, px0, 450, 520, { rot: .03, tape: 0, cols: 104, rows: 78 });
    zpCard(c, px0 + 205, 450 - 228, 132, 60, '3 MB', { size: 34, rot: -.05, lift: 7, w8: 500 });
  }
  // the envelope
  if (env > 0) zpEnvelope(c, ex, ey + 30 * (1 - eout(env)), ew, { a: env, size: lerp(520 * .085, 20, pk), flap, tape, lift: 7 + 20 * (1 - eout(env)), glow: fl * .5 * (1 - phones * .5) });
  // the counter: 42 KB, climbing to 4.5 PB on a log scale
  if (cnt > 0) {
    const bytes = Math.pow(10, lerp(Math.log10(42000), Math.log10(4.5e15), eio(climb)));
    const txt = climb > 0 ? zpSize(bytes) : '42 KB'.slice(0, Math.max(1, Math.round(5 * cnt)));
    if (hero <= 0) zpCounter(c, txt, { a: clamp(cnt * 3), hot: /PB$/.test(txt) ? 1 : /TB$/.test(txt) ? .45 : 0 });
    else {
      // while it climbs the counter is the hero: large, centred under the envelope, then back to its corner
      // on the way back it goes right first, then up, so it never crosses the envelope
      const go = 1 - hr, sz = lerp(44, HS, hero) * (1 + .22 * pop), tw = zpTextW(c, '4.5 PB', sz, 500), kx = eout(go), ky = ein(go);
      const cx = lerp(HX, ZP_CX - tw / 2, kx), cy = lerp(HY, ZP_CY, ky);
      zpOnScreen(c, (g) => { g.save(); g.globalAlpha *= .7 * hero * (1 - .5 * pop); g.fillStyle = ZP.machine; g.filter = 'blur(26px)'; g.beginPath(); g.ellipse(cx, cy, tw * .62, sz * .62, 0, 0, Math.PI * 2); g.fill(); g.restore(); });
      // the landing: a ring of amber light runs out from the number
      if (land > 0 && land < 1) zpOnScreen(c, (g) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= Math.pow(1 - land, 2) * .7; g.strokeStyle = 'rgb(255,175,75)'; g.lineWidth = lerp(7, 2, land); g.shadowColor = 'rgba(255,150,40,.8)'; g.shadowBlur = 18; g.beginPath(); g.ellipse(HX, HY, lerp(210, 620, eout(land)), lerp(70, 210, eout(land)), 0, 0, Math.PI * 2); g.stroke(); g.restore(); });
      zpCounter(c, txt, { x: cx + tw / 2, y: cy, size: sz, pin: 1, a: clamp(cnt * 3), hot: /PB$/.test(txt) ? 1 : /TB$/.test(txt) ? .45 : 0 });
    }
  }
  if (num > 0) {
    const n = Math.round(17000 * eout(num) / 100) * 100, txt = n.toLocaleString('en-US');
    zpOnScreen(c, (g) => s01Store(g, ZP_CX - zpTextW(g, '17,000', 40, 500) - 26, ZP_CY + 60, .85, 1, clamp(num * 4) * (1 - hero)));
    zpCounter(c, txt, { y: ZP_CY + 60, size: 40, a: clamp(num * 4) * (1 - hero) });
  }
  // the scale: what one icon stands for, and what one phone holds
  if (scale > 0) zpTag(c, 560, 818, 'each icon = 125 phones', { size: 34, a: scale, rot: -.02 });
  if (each > 0) zpTag(c, 1050, 818, '1 phone = 256 GB', { size: 34, a: each, rot: .02 });
  c.restore();
}
// a phone as storage: its outline, and its screen filling with small files (tiles), row by row from the top
function s01Store(c, x, y, s, k, a = 1) {
  zpPhone(c, x, y, s, 0, a);
  if (k <= 0) return;
  const sw = 15.6 * s, sh = 31.6 * s, x0 = x - sw / 2, y0 = y - 19 * s + 3.2 * s + 3 * s, cols = 2, rows = 4, g = 1.4 * s;
  const tw = (sw - g * (cols + 1)) / cols, th = (sh - 3 * s - g * (rows + 1)) / rows, n = cols * rows;
  c.save(); c.globalAlpha *= a; c.fillStyle = 'rgba(255,160,50,.9)';
  for (let t = 0; t < n; t++) {
    const kt = clamp(k * n - t); if (kt <= 0) break;
    const ci = t % cols, ri = Math.floor(t / cols), bx = x0 + g + ci * (tw + g), by = y0 + g + ri * (th + g);
    c.globalAlpha = a * kt; c.fillRect(bx, by, tw, th);
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
