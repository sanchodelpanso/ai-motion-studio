// Scene 7's contrast (reference 7c): the camera comes down to the desk's level on obsidian. A dark board stands facing
// it, the frame in two: at the left A COIN, and before it the nickel coin itself, large, seen across its rim; at the
// right OCT 1987, Monday's fall as a lit crimson line down to a ring.
const _SP = { pitch: 12 * Math.PI / 180, lift: 330 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const cn = clamp(ch.coin || 0), ln = clamp(ch.line || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  c.fillStyle = DESK.night; c.fillRect(-400, -300, 2400, 1500);
  const v = c.createRadialGradient(W * .5, H * .5, 100, W * .5, H * .5, W * .7); v.addColorStop(0, 'rgba(26,34,40,.5)'); v.addColorStop(1, 'rgba(2,4,6,.6)'); c.fillStyle = v; c.fillRect(-400, -300, 2400, 1500);
  // the right half: a grid, and the fall
  c.save(); c.strokeStyle = '#3A444B'; c.lineWidth = 1.5; c.globalAlpha *= .8; c.beginPath(); for (let gx = 900; gx <= 1500; gx += 100) { c.moveTo(gx + .5, 230); c.lineTo(gx + .5, 830); } for (let gy = 230; gy <= 830; gy += 100) { c.moveTo(900, gy + .5); c.lineTo(1500, gy + .5); } c.stroke(); c.restore();
  c.strokeStyle = '#2E373D'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(806, -300); c.lineTo(806, 1200); c.stroke();
  const pts = [[1050, 250], [1072, 262], [1094, 246]]; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([1116 + 64 * u, 250 - crashAt(u) / 22.61 * 520]); }
  glowLine(c, pts, { lw: 8, glow: 36, k: ln });
  if (ln >= 1) { const q = pts[pts.length - 1]; c.save(); c.strokeStyle = '#F4EFE4'; c.lineWidth = 3; c.fillStyle = DESK.night; c.beginPath(); c.arc(q[0], q[1], 16, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
  c.save(); c.font = SANS(60, 400); c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.fillStyle = '#D0405A'; c.globalAlpha *= clamp(ln * 4); c.fillText('OCT 1987', 1200, 130); c.restore();
  // the left half: the pool of light the coin lies in, and its name
  if (cn > 0) {
    const g = c.createRadialGradient(400, 640, 40, 400, 640, 470); g.addColorStop(0, 'rgba(120,134,150,' + (.3 * cn).toFixed(3) + ')'); g.addColorStop(1, 'rgba(120,134,150,0)'); c.fillStyle = g; c.fillRect(0, 100, 800, 800);
    c.save(); c.font = SANS(60, 400); c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.fillStyle = '#9AA8B4'; c.globalAlpha *= cn; c.fillText('A COIN', 400, 130); c.restore();
  }
  c.restore();
}
function build(p, x) {
  const g = new THREE.Group(), st = pdStage(draw, {}); g.add(st); g.userData.st = st;
  // the board stands, facing a camera that looks along the desk (the take's view: pitch 12, lifted 330)
  st.rotation.x = Math.PI / 2 - _SP.pitch; st.position.y = _SP.lift;
  const coin = pdCoinMake(); g.add(coin); g.userData.coin = coin; coin.visible = false;
  return g;
}
function update(o, p, ch, x) {
  pdPlay(o.userData.st, p, ch, x);
  const cn = clamp(ch.coin || 0) * clamp(ch.in === undefined ? 1 : ch.in), coin = o.userData.coin, e = 1 - Math.pow(1 - cn, 3), t = (x && x.t) || 0;
  // it lies level, before the board's left half, and turns very slowly
  coin.position.set(-262, 244 - 90 * (1 - e), 520); coin.scale.setScalar(3.9); coin.rotation.y = .5 + t * .05; coin.userData.spin.rotation.x = 0; coin.userData.spin.position.y = 3.5; coin.userData.holder.position.y = -3.5;
  pdAlpha(coin, cn);
}
