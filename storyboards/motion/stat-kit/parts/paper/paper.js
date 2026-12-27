// The ground, over the whole frame.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  ground(c, -W / 2, -H / 2, W, H, { night: clamp(chv(ch.dark, 0)), grid: p.grid !== 'off', pitch: p.pitch || TUNE.grid });
  c.restore();
}
