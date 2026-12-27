// Bogosort (sorting video, chapter 13's coda): the race's 32 values as thin bars facing the viewer, shuffled again
// and again at random; under them a timeline on a log scale (a second, a year, the age of the universe) and a bar
// for how long bogosort needs at a billion shuffles a second (32! shuffles: about 10^26 seconds), shooting past the
// age of the universe; then `600,000,000 ×` over the stretch past it.
//   params: n (32), w (640), name ('bogo')      in 0…1  everything shows      shuf  the shuffle clock (each whole number
//   a new order)      bar 0…1  the time bar grows      label 0…1  the times-the-universe label
const __bg = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), n = p.n || 32, W = p.w || 640, CW = W + 60, CH = 520;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const x0 = 30, step = W / n, bw = step * 0.66, rowBase = 230, hk = 4.2;
    c.save(); c.globalAlpha *= st.in;
    // a fresh shuffle per whole number of the clock (a hash, no randomness)
    const order = Array.from({ length: n }, (_, i) => i + 1); let s = (Math.floor(st.shuf) * 2654435761 + 97) >>> 0;
    const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    order.forEach((v, i) => { const hh = 6 + v * hk, xx = x0 + i * step + (step - bw) / 2; c.fillStyle = DS.color('rest'); c.beginPath(); KIT2D.rr(c, xx, rowBase - hh, bw, hh, 2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.4; c.stroke(); });
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 8, rowBase); c.lineTo(x0 + W + 8, rowBase); c.stroke();
    // the timeline: log10 seconds from 0 to 27
    const ty = 360, L = (e) => x0 + e / 27 * W, end = 26.4;
    c.lineWidth = 1.8; c.beginPath(); c.moveTo(x0, ty); c.lineTo(x0 + W, ty); c.stroke();
    for (const [e, t] of [[0, 'a second'], [7.5, 'a year'], [17.64, 'age of the universe']]) { c.lineWidth = 1.6; c.beginPath(); c.moveTo(L(e), ty - 8); c.lineTo(L(e), ty + 8); c.stroke(); DS.textEm(c, t, L(e), ty + 28, 17, { face: 'code', align: e === 0 ? 'left' : 'center', base: 'middle', col: 'ink' }); }
    const bx = L(end) * __bg(st.bar) + x0 * (1 - __bg(st.bar));
    if (st.bar > 0.01) { c.fillStyle = DS.color('hero'); c.beginPath(); KIT2D.rr(c, x0, ty - 26, Math.max(2, bx - x0), 16, 5); c.fill(); }
    if (st.label > 0.01) {
      c.globalAlpha = st.in * st.label; const a = L(17.64), b = L(end);
      c.strokeStyle = DS.color('hero'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(a, ty - 40); c.lineTo(a, ty - 48); c.lineTo(b, ty - 48); c.lineTo(b, ty - 40); c.stroke();
      DS.textEm(c, '600,000,000 ×', (a + b) / 2, ty - 70, 30, { face: 'numeral', align: 'center', base: 'middle', col: 'hero' });
    }
    c.globalAlpha = st.in; { const o = { size: 26 }; DS.chipDraw(c, p.name || 'bogo', x0 + DS.chipSize(p.name || 'bogo', o)[0] / 2, 40, o); }
    DS.captionDraw(c, 'a billion shuffles a second', x0 + W, 40, { size: 12, spacing: 2, align: 'right' });
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set(0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.bg = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.bg.card, a = __bg(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), shuf: Math.floor(ch.shuf ?? 0), bar: +__bg(ch.bar ?? 0).toFixed(3), label: +__bg(ch.label ?? 0).toFixed(2) });
}
