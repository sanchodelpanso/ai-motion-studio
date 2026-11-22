// The video's last two seconds (creator, 2026-11-19: "leave 2 seconds on iphone screen for 'thanks for watching' and
// subscribe like ask"): a page laid over the phone's screen when it lies screen up at its home, the phone's own dark
// page tones: THANKS FOR WATCHING large, the channel, and the two buttons the ask is about: the like pill, already filled
// at 42 (the like the whole video followed), and Subscribe, which is pressed with no finger: rings spread from it and it
// turns into the grey Subscribed pill with its bell.
// Place it at the phone's node (lying, rot 0, sc 1): it sits just above the phone's page.
// on 0 → 1 the page fades in over the phone's; sub 0 → 1 the Subscribe press (rings, then Subscribed); count: the like's count.
const __ecW = 66, __ecL = 144;
function __ecC(v) { return Math.max(0, Math.min(1, v)); }
function __ecDraw(c, w, h, s) {
  const u = w / 66, white = '#f1f1f1', soft = '#a9a9a9', sub = __ecC(s.sub || 0);
  const F = (size, wt) => `${wt || 700} ${size * u}px "DM Sans Variable", "DM Sans", sans-serif`;
  c.clearRect(0, 0, w, h);
  c.save(); rr(c, 0, 0, w, h, .12 * w); c.clip();
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#000'; rr(c, w / 2 - 10.2 * u, 1.55 * u, 20.4 * u, 6 * u, 3 * u); c.fill();
  const line = (t, y, size, col, wt) => { c.font = F(size, wt); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(t, w / 2, y); };
  line('Thanks', 40 * u, 9.6, white); line('for watching', 51 * u, 9.6, white);
  // the channel: its avatar and name
  { const ax = w / 2, ay = 70 * u, g = c.createLinearGradient(ax - 5 * u, ay - 5 * u, ax + 5 * u, ay + 5 * u); g.addColorStop(0, '#5b8cff'); g.addColorStop(1, '#2f55c9'); c.fillStyle = g; c.beginPath(); c.arc(ax, ay, 5 * u, 0, Math.PI * 2); c.fill();
    c.font = F(6, 800); c.fillStyle = white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', ax, ay + .3 * u); }
  line('VisuPlain', 83 * u, 4.6, soft, 600);
  // the like pill, filled: the like this video followed
  const ph = 13 * u, py = 92 * u, lw = 32 * u, lx = w / 2 - lw / 2, tcy = py + ph / 2;
  c.fillStyle = '#272727'; rr(c, lx, py, lw, ph, ph / 2); c.fill();
  thumbIcon(c, lx + 4 * u, tcy - 3.8 * u, 7.6 * u, true, P.signal);
  c.font = F(8.4); c.fillStyle = white; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(String(s.count ?? 42), lx + 14 * u, tcy + 3 * u);
  // Subscribe → Subscribed: the press is rings from the button, then the pill turns grey with a bell
  const sw = 50 * u, sx = w / 2 - sw / 2, sy = 111 * u, scy = sy + ph / 2, done = sub >= .45;
  if (sub > 0 && sub < 1) for (const [k, a] of [[1, 1], [.6, .7]]) { c.save(); c.globalAlpha = (1 - sub) * a; c.strokeStyle = white; c.lineWidth = 1.2 * u; rr(c, sx - sub * 9 * k * u, sy - sub * 9 * k * u, sw + sub * 18 * k * u, ph + sub * 18 * k * u, ph / 2 + sub * 9 * k * u); c.stroke(); c.restore(); }
  c.fillStyle = done ? '#272727' : white; rr(c, sx, sy, sw, ph, ph / 2); c.fill();
  c.font = F(5.4); c.fillStyle = done ? white : '#0f0f0f'; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (done) {
    c.fillText('Subscribed', w / 2 + 3.6 * u, scy + .3 * u);
    // the bell
    const bx = sx + 6.2 * u, by = scy; c.strokeStyle = white; c.lineWidth = .7 * u; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(bx - 2.3 * u, by + 1.6 * u); c.quadraticCurveTo(bx - 2 * u, by - 2.8 * u, bx, by - 2.8 * u); c.quadraticCurveTo(bx + 2 * u, by - 2.8 * u, bx + 2.3 * u, by + 1.6 * u); c.closePath(); c.stroke();
    c.beginPath(); c.arc(bx, by + 2.4 * u, .7 * u, 0, Math.PI * 2); c.fillStyle = white; c.fill();
  } else c.fillText('Subscribe', w / 2, scy + .3 * u);
  c.restore();
}
function build(p) {
  const g = new THREE.Group(), U = {};
  U.page = ink(__ecW, __ecL, __ecDraw, { ppu: 14, lit: false, state: { sub: 0, count: Number(p.count ?? 42) } });
  U.page.position.y = 10 + 1.03 + .12; U.page.material.depthWrite = false; U.page.castShadow = false; U.page.renderOrder = 6; g.add(U.page);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __ecC(ch.on ?? 0), sub = __ecC(ch.sub ?? 0);
  U.page.visible = on > .005; U.page.material.opacity = Math.round(on * 24) / 24;
  reink(U.page, { sub: Math.round(sub * 40) / 40, count: Number(p.count ?? 42) });
}
