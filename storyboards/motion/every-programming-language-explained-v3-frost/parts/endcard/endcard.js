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
  // the channel: its avatar (the channel's own logo, round, creator 2026-11-24) and name
  { const ax = w / 2, ay = 70 * u; c.save(); c.beginPath(); c.arc(ax, ay, 5 * u, 0, Math.PI * 2); c.clip(); c.fillStyle = '#e6e9ee'; c.fillRect(ax - 5 * u, ay - 5 * u, 10 * u, 10 * u); logo(c, 'visuplain-logo', ax - 5 * u, ay - 5 * u, 10 * u, 10 * u); /* the whole logo inside the circle (creator: 'logo should fit in circle') */ c.restore(); }
  line('VisuPlain', 83 * u, 4.6, soft, 600);
  // the like pill, filled: the like this video followed
  const ph = 13 * u, py = 92 * u, lw = 32 * u, lx = w / 2 - lw / 2, tcy = py + ph / 2;
  c.fillStyle = '#272727'; rr(c, lx, py, lw, ph, ph / 2); c.fill();
  thumbIcon(c, lx + 4 * u, tcy - 3.8 * u, 7.6 * u, true, P.signal);
  c.font = F(8.4); c.fillStyle = white; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(String(s.count ?? 42), lx + 14 * u, tcy + 3 * u);
  // Subscribe → Subscribed (creator 2026-11-24: "make subscribed animated"), pressed with no finger: 0–.18 the pill gives
  // under the press; .12–.7 rings spread from it; .25–.55 it turns from white to grey while Subscribe slides up and out and
  // Subscribed slides up in with its bell; .5–.8 it springs back a little past its size; .55–1 the bell rings, dying away
  const sw = 50 * u, sx0 = w / 2 - sw / 2, sy0 = 111 * u, E = (k) => { k = __ecC(k); return k * k * (3 - 2 * k); };
  const press = sub < .18 ? E(sub / .18) : 1 - E((sub - .18) / .32), spring = Math.sin(__ecC((sub - .5) / .3) * Math.PI) * .045;
  const sc = 1 - .07 * press + spring, mo = E((sub - .25) / .3), pw = sw * sc, phs = ph * sc, sx = w / 2 - pw / 2, sy = sy0 + (ph - phs) / 2, scy = sy0 + ph / 2;
  const ring = __ecC((sub - .12) / .58);
  if (ring > 0 && ring < 1) for (const [k, a] of [[1, 1], [.6, .7]]) { c.save(); c.globalAlpha = (1 - ring) * a; c.strokeStyle = white; c.lineWidth = 1.2 * u; rr(c, sx0 - ring * 9 * k * u, sy0 - ring * 9 * k * u, sw + ring * 18 * k * u, ph + ring * 18 * k * u, ph / 2 + ring * 9 * k * u); c.stroke(); c.restore(); }
  const mix = (A, B, k) => '#' + new THREE.Color(A).lerp(new THREE.Color(B), k).getHexString();
  c.fillStyle = mix(press > .01 && mo < .01 ? '#dedede' : white, '#272727', mo); rr(c, sx, sy, pw, phs, phs / 2); c.fill();
  c.save(); rr(c, sx, sy, pw, phs, phs / 2); c.clip(); c.font = F(5.4 * sc); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (mo < 1) { c.globalAlpha = 1 - mo; c.fillStyle = '#0f0f0f'; c.fillText('Subscribe', w / 2, scy + .3 * u - mo * 6 * u); }
  if (mo > 0) {
    c.globalAlpha = mo; const dy = (1 - mo) * 6 * u; c.fillStyle = white; c.fillText('Subscribed', w / 2 + 3.6 * u, scy + .3 * u + dy);
    // the bell, ringing: a swing about its top that dies away
    const bx = sx + 6.2 * u * sc, by = scy + dy, sw2 = sub > .55 ? Math.sin((sub - .55) * 40) * .45 * (1 - __ecC((sub - .55) / .45)) : 0;
    c.save(); c.translate(bx, by - 2.8 * u); c.rotate(sw2); c.translate(-bx, -(by - 2.8 * u));
    c.strokeStyle = white; c.lineWidth = .7 * u; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(bx - 2.3 * u, by + 1.6 * u); c.quadraticCurveTo(bx - 2 * u, by - 2.8 * u, bx, by - 2.8 * u); c.quadraticCurveTo(bx + 2 * u, by - 2.8 * u, bx + 2.3 * u, by + 1.6 * u); c.closePath(); c.stroke();
    c.beginPath(); c.arc(bx, by + 2.4 * u, .7 * u, 0, Math.PI * 2); c.fillStyle = white; c.fill(); c.restore();
  }
  c.restore();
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
  reink(U.page, { sub: Math.round(sub * 60) / 60, count: Number(p.count ?? 42) });
}
