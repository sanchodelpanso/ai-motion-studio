// The hologram of reference shot 7: a cyan beam rising from the projector on the table into a glowing framed picture
// of Granibot as a cowboy riding a horse on Mars (the figure traced from the video: vector hologram). `in` 0 → .4 the
// beam rises, .4 → 1 the picture opens out of it; `flicker` makes it waver like a projection.
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1), f = clamp(ch.flicker ?? 0, 0, 1), t = x.t ?? 0;
  if (k <= 0) return;
  const W = 240, H = 200, top = -150, beam = clamp(k / .4, 0, 1), pic = clamp((k - .4) / .6, 0, 1);
  const wav = 1 - f * (.25 + .25 * Math.sin(t * 37) * Math.sin(t * 11));
  c.save(); c.globalAlpha *= wav;
  // the beam: from the projector's lens (0, 150) up to the picture's foot
  const by = 150 - (150 - (top + H)) * beam, g = c.createLinearGradient(0, 150, 0, top + H);
  g.addColorStop(0, 'rgba(120,240,255,.7)'); g.addColorStop(1, 'rgba(120,240,255,.12)');
  c.fillStyle = g; c.beginPath(); c.moveTo(-26, 150); c.lineTo(26, 150); c.lineTo(W * .42 * beam, by); c.lineTo(-W * .42 * beam, by); c.closePath(); c.fill();
  if (pic > 0) {
    const s = bout(pic);
    c.save(); c.translate(0, top + H / 2); c.scale(s, s);
    // the frame's glow, the Mars picture inside it, the cowboy over it
    c.shadowColor = 'rgba(110,235,255,.9)'; c.shadowBlur = 26; c.fillStyle = '#7fe6f5'; rr(c, -W / 2 - 8, -H / 2 - 8, W + 16, H + 16, 16); c.fill(); c.shadowBlur = 0;
    rr(c, -W / 2, -H / 2, W, H, 10); c.save(); c.clip();
    const sky = c.createLinearGradient(0, -H / 2, 0, H / 2); sky.addColorStop(0, '#f7c9a0'); sky.addColorStop(.55, '#ec9a6c'); sky.addColorStop(1, '#c8603e');
    c.fillStyle = sky; c.fillRect(-W / 2, -H / 2, W, H);
    c.fillStyle = '#b85538'; c.beginPath(); c.moveTo(-W / 2, H * .18); c.quadraticCurveTo(-W * .2, H * .02, 0, H * .14); c.quadraticCurveTo(W * .25, H * .26, W / 2, H * .08); c.lineTo(W / 2, H / 2); c.lineTo(-W / 2, H / 2); c.fill();
    c.fillStyle = '#e1593c'; c.beginPath(); c.arc(-W * .36, -H * .3, H * .08, 0, Math.PI * 2); c.fill();
    vec(c, 'hologram', W * .02, H * .06, H * .86);
    c.restore();
    c.strokeStyle = 'rgba(230,255,255,.9)'; c.lineWidth = 4; rr(c, -W / 2, -H / 2, W, H, 10); c.stroke();
    // scan lines
    c.globalAlpha *= .12; c.fillStyle = '#fff'; for (let y = -H / 2; y < H / 2; y += 6) c.fillRect(-W / 2, y + (t * 30) % 6, W, 1.5);
    c.restore();
  }
  c.restore();
}
