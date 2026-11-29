// ── Instruments (Statistics for Finance toolkit): the gauge, the belief bar, the slider, the grid of months ──
// Flat ink instruments, as the plan asks: no shaded knobs or bezels. The one tactile piece is the slider's ceramic thumb.

// gauge(c, x, y, r, v, o = {min = -1, max = 1, k, a, p = 1, zone, label, marks}): a flat ink protractor centred on x, y
// (its pivot), the needle at v. zone [from, to]: a hatched crimson stretch of the arc (correlations in a crash).
// marks: values to print round the arc (default −1, −.5, 0, +.5, +1). label: tracked caps under the pivot.
function gauge(c, x, y, r, v, o = {}) {
  const { min = -1, max = 1, k = 0, a = 1, p = 1, zone = null, label = '', marks = [-1, -.5, 0, .5, 1], digits = 1 } = o;
  if (a <= 0) return;
  const ang = u => Math.PI + Math.PI * clamp((u - min) / (max - min)), ink = role('ink', k), soft = role('soft', k);
  c.save(); c.globalAlpha *= a;
  if (zone) {
    c.save(); c.beginPath(); c.arc(x, y, r, ang(zone[0]), ang(zone[1])); c.arc(x, y, r * .78, ang(zone[1]), ang(zone[0]), true); c.closePath();
    c.fillStyle = role('crimson', k); c.globalAlpha *= .1; c.fill(); c.globalAlpha /= .1; hatchFill(c, role('crimson', k), { gap: 8, lw: 3, a: .55 }); c.restore();
  }
  c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, Math.PI, Math.PI + Math.PI * clamp(p)); c.stroke();
  c.lineWidth = 1; c.strokeStyle = soft; c.beginPath(); c.arc(x, y, r * .78, Math.PI, Math.PI + Math.PI * clamp(p)); c.stroke();
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    if (i / steps > p) break;
    const t = Math.PI + Math.PI * i / steps, big = i % 10 === 0, mid = i % 5 === 0, l = big ? r * .14 : mid ? r * .09 : r * .05;
    c.strokeStyle = big ? ink : soft; c.lineWidth = big ? 2 : 1; c.beginPath(); c.moveTo(x + Math.cos(t) * r, y + Math.sin(t) * r); c.lineTo(x + Math.cos(t) * (r - l), y + Math.sin(t) * (r - l)); c.stroke();
  }
  for (const mk of marks) { const t = ang(mk); num(c, (mk > 0 ? '+' : mk < 0 ? '−' : '') + (Math.abs(mk) % 1 ? Math.abs(mk).toFixed(digits) : Math.abs(mk)), x + Math.cos(t) * (r + r * .13), y + Math.sin(t) * (r + r * .11), { size: Math.max(12, r * .085), col: soft, align: 'center', a: clamp(p * 2 - .5) }); }
  // the needle: a thin ink blade from the pivot, a cobalt tip (the model's reading)
  const t = ang(v);
  c.strokeStyle = ink; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(t) * r * .08, y - Math.sin(t) * r * .08); c.lineTo(x + Math.cos(t) * r * .7, y + Math.sin(t) * r * .7); c.stroke();
  c.strokeStyle = role('cobalt', k); c.lineWidth = 3; c.beginPath(); c.moveTo(x + Math.cos(t) * r * .7, y + Math.sin(t) * r * .7); c.lineTo(x + Math.cos(t) * r * .95, y + Math.sin(t) * r * .95); c.stroke();
  c.fillStyle = ink; c.beginPath(); c.arc(x, y, r * .045, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r, y + .5); c.lineTo(x + r, y + .5); c.stroke();
  if (label) caps(c, label, x, y + r * .16, { size: Math.max(11, r * .075), col: soft, align: 'center', track: 2.4 });
  c.restore();
}
// beliefBar(c, x, y, w, h, v, o = {k, a, label, marks, tone = 'cobalt', was}): a belief from 0 to 100 % as one bar drawn
// to scale from its top-left corner, in one colour; `was` leaves a hairline where it stood before the last signal;
// marks: [{v, label}] ticks under it; its figure rides at the bar's end.
function beliefBar(c, x, y, w, h, v, o = {}) {
  const { k = 0, a = 1, label = '', marks = [], tone = 'cobalt', was = null, digits = 1 } = o, col = role(tone, k), ink = role('ink', k);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.fillStyle = k > .5 ? 'rgba(255,255,255,.06)' : 'rgba(20,23,31,.05)'; c.fillRect(x, y, w, h);
  c.fillStyle = col; c.fillRect(x, y, w * clamp(v), h);
  c.strokeStyle = role('soft', k); c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
  if (was !== null) { c.strokeStyle = ink; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x + w * was, y - 6); c.lineTo(x + w * was, y + h + 6); c.stroke(); c.setLineDash([]); }
  const fx = x + w * clamp(v), inside = fx > x + w * .82;
  num(c, (v * 100).toFixed(v * 100 >= 10 ? 0 : digits) + '%', inside ? fx - 10 : fx + 10, y + h / 2 + 1, { size: Math.max(16, h * .5), col: inside ? P.ivory : ink, align: inside ? 'right' : 'left', w: 700 });
  axisX(c, x, x + w, y + h + 4, [{ x, label: '0%' }, ...marks.map(m => ({ x: x + w * m.v, label: m.label })), { x: x + w, label: '100%' }], { k, size: 12, line: false });
  if (label) caps(c, label, x, y - 16, { size: 12, col: role('soft', k), track: 2.4 });
  c.restore();
}
// slider(c, x, y, w, v, o = {min = 0, max = 1, k, a, ticks, label, fmt}): a bet-size slider from x to x + w on the line
// y: a hairline track with ticks, the filled stretch in cobalt, the ceramic thumb (a baked prop) at v. Lay it directly
// under a chart's horizontal axis, one to one, so the thumb drives a cursor on the curve.
function slider(c, x, y, w, v, o = {}) {
  const { min = 0, max = 1, k = 0, a = 1, ticks = [], label = '', fmt = null, knob = 18 } = o;
  if (a <= 0) return;
  const u = clamp((v - min) / (max - min)), tx = x + w * u;
  c.save(); c.globalAlpha *= a;
  c.strokeStyle = role('rule', k); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
  c.strokeStyle = role('cobalt', k); c.beginPath(); c.moveTo(x, y); c.lineTo(tx, y); c.stroke();
  axisX(c, x, x + w, y + 12, ticks.map(t => ({ x: x + w * (t.v - min) / (max - min), label: t.label })), { k, size: 12, line: false, tick: 5 });
  knob3(c, tx, y, knob / 26);
  if (fmt) num(c, fmt(v), tx, y - knob - 14, { size: 17, col: role('ink', k), align: 'center', w: 700 });
  if (label) caps(c, label, x, y - knob - 14, { size: 12, col: role('soft', k), track: 2.4 });
  c.restore();
}
// dotGrid(c, x, y, cols, rows, gap, o = {r, k, a, n, tone, ring, ringCol}): a population as dots in time order from
// the top-left (1,000 months = 40 x 25). tone(i): 'stone' | 'crimson' | 'cobalt' | null (not there yet); ring(i): an
// ink ring round dot i (an alarm). n: how many are placed so far.
function dotGrid(c, x, y, cols, rows, gap, o = {}) {
  const { k = 0, a = 1, n = cols * rows, tone = () => 'stone', ring = null } = o, r = o.r || gap * .3;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  const by = {};
  for (let i = 0; i < Math.min(n, cols * rows); i++) { const t = tone(i); if (t) (by[t] = by[t] || []).push(i); }
  for (const t in by) { c.fillStyle = t === 'stone' ? role('stone', k) : role(t, k); c.beginPath(); for (const i of by[t]) { const px = x + (i % cols) * gap, py = y + Math.floor(i / cols) * gap; c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2); } c.fill(); }
  if (ring) { c.strokeStyle = o.ringCol || role('ink', k); c.lineWidth = Math.max(1.5, r * .36); c.beginPath(); for (let i = 0; i < Math.min(n, cols * rows); i++) if (ring(i)) { const px = x + (i % cols) * gap, py = y + Math.floor(i / cols) * gap; c.moveTo(px + r * 1.75, py); c.arc(px, py, r * 1.75, 0, Math.PI * 2); } c.stroke(); }
  c.restore();
}
