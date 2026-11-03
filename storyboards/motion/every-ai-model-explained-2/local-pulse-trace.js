// local:pulse-trace, a one-off of SC01: the faint red pulse from the unnamed site back to the $3.5T break (lines
// 219–220 and 347–376 as drawn, unchanged). It draws in frame px from the origin, as it was drawn; its pulse runs on x.t.
// Note 3: the unnamed site sits below the whole-market card and a bit to its right, so the three cards form a triangle
const SITE_X = 1460, SITE_Y = 860, SITE_W = 260, SITE_H = 190;
// ── 16.6 · a faint red pulse trace from the unnamed box back to the $3.5T break ──
const TRACE_AT = 16.6;
const TRACE = [[SITE_X - SITE_W / 2, SITE_Y], [1080, SITE_Y], [1080, 262], [795, 262], [795, 322]];
function tracePoint(t) {
  const segs = []; let L = 0;
  for (let i = 1; i < TRACE.length; i++) { const l = Math.hypot(TRACE[i][0] - TRACE[i - 1][0], TRACE[i][1] - TRACE[i - 1][1]); segs.push(l); L += l; }
  let r = t * L;
  for (let i = 0; i < segs.length; i++) {
    if (r <= segs[i] || i === segs.length - 1) { const k = clamp(r / segs[i]); return [lerp(TRACE[i][0], TRACE[i + 1][0], k), lerp(TRACE[i][1], TRACE[i + 1][1], k), i]; }
    r -= segs[i];
  }
}
function pulseTrace(c, s, p) {
  if (p <= 0) return;
  const [ex, ey, ei] = tracePoint(p);
  c.save();
  c.globalAlpha *= .6; c.strokeStyle = P.shock; c.lineWidth = 1.5; c.setLineDash([6, 7]); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(TRACE[0][0], TRACE[0][1]);
  for (let i = 1; i <= ei; i++) c.lineTo(TRACE[i][0], TRACE[i][1]);
  c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
  c.restore();
  c.fillStyle = P.shock; c.beginPath(); c.arc(TRACE[0][0], TRACE[0][1], 3.5, 0, Math.PI * 2); c.fill();
  if (p >= 1) {
    const [px, py] = tracePoint(((s - TRACE_AT) * .35) % 1);
    c.fillStyle = P.shockTint; c.beginPath(); c.arc(px, py, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.shock; c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fill();
    c.save(); c.globalAlpha *= .7; c.strokeStyle = P.shock; c.lineWidth = 1.5;
    c.beginPath(); c.arc(795, 336, 13, 0, Math.PI * 2); c.stroke(); c.restore();
  }
}

function draw(c, p, ch, x) {
  pulseTrace(c, x.t, ch.p);
}
