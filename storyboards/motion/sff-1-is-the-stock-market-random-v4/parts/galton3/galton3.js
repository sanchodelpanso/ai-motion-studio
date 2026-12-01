// The model as a machine: a Galton board of steel nails on its card, ceramic balls tipping left or right at each nail.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  galton3(c, 0, 0, { rows: p.rows || 10, pitch: p.pitch || 58, gap: p.gap || 52, n: Math.floor(ch.n === undefined ? p.n || 0 : ch.n), per: p.per || .22, fall: p.fall || 1.6, t: ch.t || 0, seed: p.seed || 1, r: p.r || 9, a, board: p.board !== 'off', total: p.n || 200, fair: p.fair === 'on' });
}
