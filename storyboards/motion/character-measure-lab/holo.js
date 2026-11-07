// The hologram card the tablet throws up, as in the creator's picture (301 × 221 there): a glowing cyan frame round a
// sky of a spaceship game (a pink flying saucer with its glass dome, sparkles, a small planet), joined to the tablet by
// a soft beam of light from bx, by. pop scales it from its middle (0 gone, 1 as drawn), dx/dy move it in px; at rest
// it sits where the picture has it.
function _hoStar(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .32 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
function draw(c, p, ch, x) {
  const pop = Math.max(0, ch.pop ?? 1), dx = ch.dx ?? 0, dy = ch.dy ?? 0, t = (x.t ?? 0) * (p.idle ?? 1);
  if (pop <= .001) return;
  const W = 280, H = 200, bx = p.bx ?? -112, by = p.by ?? 266;
  c.save();
  // the beam: from the tablet to the card's lower left, brightest at the tablet
  const cx = dx, cy = dy, k = pop;
  const g = c.createLinearGradient(bx, by, cx - W * .3 * k, cy + H * .3 * k);
  g.addColorStop(0, 'rgba(150,240,245,.55)'); g.addColorStop(1, 'rgba(150,240,245,.12)');
  c.fillStyle = g; c.beginPath(); c.moveTo(bx - 6, by + 2); c.lineTo(bx + 8, by - 4);
  c.lineTo(cx + W * .12 * k, cy + H * .5 * k); c.lineTo(cx - W * .5 * k, cy + H * .5 * k); c.lineTo(cx - W * .5 * k, cy + H * .05 * k); c.closePath(); c.fill();
  c.translate(cx, cy); c.scale(k, k);
  // the frame: a soft cyan glow, a pale rim, then the sky inside
  const flick = .9 + .1 * Math.sin(t * 7);
  c.save(); c.shadowColor = 'rgba(120,235,245,.95)'; c.shadowBlur = 26 * flick; c.fillStyle = '#c8f6fa'; rr(c, -W / 2 - 9, -H / 2 - 9, W + 18, H + 18, 22); c.fill(); c.restore();
  const sky = c.createLinearGradient(0, -H / 2, 0, H / 2);
  sky.addColorStop(0, '#7fd8ee'); sky.addColorStop(.55, '#b9e3f2'); sky.addColorStop(1, '#efc3e6');
  c.fillStyle = sky; rr(c, -W / 2, -H / 2, W, H, 14); c.fill();
  c.save(); rr(c, -W / 2, -H / 2, W, H, 14); c.clip();
  // sparkles and specks
  _hoStar(c, -104, -62, 13, '#fff3a0'); _hoStar(c, 98, -70, 10, '#fff3a0'); _hoStar(c, 60, -84, 6, '#ffffff');
  c.fillStyle = 'rgba(255,255,255,.85)'; for (const [sx, sy, r] of [[-60, -78, 2.5], [-30, 70, 2], [120, 10, 2.5], [-118, 40, 2], [20, -88, 1.8]]) { c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill(); }
  // a small purple planet, lower right
  c.fillStyle = '#8f7fb8'; c.beginPath(); c.arc(104, 62, 15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7564a3'; for (const [px, py, r] of [[99, 57, 4], [110, 67, 3], [102, 70, 2.2]]) { c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); }
  // the flying saucer, tilted: its tail fin, its pink body, its glass dome with two round windows
  c.save(); c.translate(0, 8 + Math.sin(t * 2.2) * 2); c.rotate(-.12);
  c.fillStyle = '#c58ad8'; thru(c, [[-118, -20], [-96, 2], [-70, 6], [-78, -8]], { k: .6 }); c.fill();
  c.fillStyle = '#b06fd0'; thru(c, [[-86, 18], [-108, 46], [-64, 26]], { k: .6 }); c.fill();
  c.fillStyle = '#9fe4e8'; c.beginPath(); c.ellipse(4, -10, 38, 30, 0, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-8, -24, 10, 6, -.4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#5b8fb0'; c.lineWidth = 3.5; for (const wx of [-6, 16]) { c.beginPath(); c.arc(wx, -14, 7, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = '#f08fbb'; c.beginPath(); c.ellipse(4, 2, 92, 22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f7b3d2'; c.beginPath(); c.ellipse(4, -4, 80, 10, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe680'; for (const lx of [-56, -24, 10, 44, 74]) { c.beginPath(); c.arc(lx, 8, 4, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; rr(c, -W / 2, -H / 2, W, H, 14); c.stroke();
  c.restore();
}
