// The desk's bare paper under every scene (screen space); `dark` turns it to obsidian for the crash.
function draw(c, p, ch, x) {
  c.save(); c.translate(-W / 2, -H / 2);
  const d = clamp(ch.dark || 0);
  deskBase(c, { grid: ch.grid || 0, dark: d });
  if (d > .6) nightGrid(c, clamp((d - .6) / .4) * (ch.ngrid === undefined ? 1 : ch.ngrid), 80, ch.gx || 0);
  c.restore();
}
