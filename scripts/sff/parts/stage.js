// The ground of every scene: sunlit alabaster stock (grid, fibres, the room's soft shade), dissolving to obsidian.
function draw(c, p, ch, x) {
  c.save(); c.translate(-W / 2, -H / 2);
  stage(c, { dark: ch.dark || 0, grid: p.grid === 'off' ? 0 : 1, shade: ch.shade === undefined ? 1 : ch.shade, marks: ch.marks || 0 });
  c.restore();
}
