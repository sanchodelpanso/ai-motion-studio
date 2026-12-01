// Scene 7's contrast (reference 7c), over the whole frame on obsidian: at the left A COIN, the nickel coin large and low
// in the dark; at the right OCT 1987, Monday's fall as a lit crimson line down to a ring.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), cn = clamp(ch.coin || 0), ln = clamp(ch.line || 0), t = (x && x.t) || 0;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  c.fillStyle = DESK.night; c.fillRect(-200, -200, 2000, 1300);
  const v = c.createRadialGradient(W * .5, H * .5, 100, W * .5, H * .5, W * .7); v.addColorStop(0, 'rgba(26,34,40,.5)'); v.addColorStop(1, 'rgba(2,4,6,.6)'); c.fillStyle = v; c.fillRect(-200, -200, 2000, 1300);
  // the right half: a grid, and the fall
  c.save(); c.strokeStyle = '#3A444B'; c.lineWidth = 1; c.globalAlpha *= .8; c.beginPath(); for (let gx = 900; gx <= 1500; gx += 100) { c.moveTo(gx + .5, 230); c.lineTo(gx + .5, 830); } for (let gy = 230; gy <= 830; gy += 100) { c.moveTo(900, gy + .5); c.lineTo(1500, gy + .5); } c.stroke(); c.restore();
  c.strokeStyle = '#2E373D'; c.lineWidth = 2; c.beginPath(); c.moveTo(806, 0); c.lineTo(806, 900); c.stroke();
  const pts = [[1050, 250], [1072, 262], [1094, 246]]; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([1116 + 64 * u, 250 - crashAt(u) / 22.61 * 520]); }
  glowLine(c, pts, { lw: 8, glow: 36, k: ln });
  if (ln >= 1) { const q = pts[pts.length - 1]; c.save(); c.strokeStyle = '#F4EFE4'; c.lineWidth = 3; c.fillStyle = DESK.night; c.beginPath(); c.arc(q[0], q[1], 16, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
  c.save(); c.font = SANS(56, 400); c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.fillStyle = '#C5364B'; c.globalAlpha *= clamp(ln * 4); c.fillText('OCT 1987', 1200, 130); c.restore();
  // the left half: the coin, large, low, in its own pool of light
  if (cn > 0) {
    c.save(); c.beginPath(); c.rect(0, 0, 800, 900); c.clip();
    const g = c.createRadialGradient(400, 560, 60, 400, 560, 520); g.addColorStop(0, 'rgba(120,134,150,' + (.26 * cn).toFixed(3) + ')'); g.addColorStop(1, 'rgba(120,134,150,0)'); c.fillStyle = g; c.fillRect(0, 0, 800, 900);
    coin3(c, 400, 560 + 60 * (1 - e(cn)), 240, { turn: 0, a: cn, shadow: false });
    c.fillStyle = 'rgba(7,11,14,.38)'; c.fillRect(0, 0, 800, 900);
    c.restore();
    c.save(); c.font = SANS(56, 400); c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (er) {} c.fillStyle = '#8A99A6'; c.globalAlpha *= cn; c.fillText('A COIN', 400, 130); c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
