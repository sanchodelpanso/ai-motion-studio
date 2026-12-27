// The ground, over the whole frame.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  ground(c, -W / 2, -H / 2, W, H, { night: clamp(chv(ch.dark, 0)), grid: p.grid !== 'off', pitch: p.pitch || TUNE.grid });
  c.restore();
}
// In the world: the page as a floor far past the frame (scripts/ledger/world3d.js).
function build(p, x) { return ldGround(p.pitch || TUNE.grid, p.grid !== 'off'); }
function update(o, p, ch, x) { ldGroundSet(o, chv(ch.dark, 0)); }
