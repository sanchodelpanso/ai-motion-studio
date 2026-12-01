// The episode's one formula on its card.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  formulaCard(c, p.name || 'sd', 0, -18 * (1 - a), { size: p.size || 52, a, label: p.label || '', lift: ch.lift === undefined ? 1.4 : ch.lift, rot: (p.rot || 0) * Math.PI / 180, p: ch.p === undefined ? 1 : ch.p });
}
