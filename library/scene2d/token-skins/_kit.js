// The token kit: helpers every token skin draws with, reading the look's tokens (T) and palette (P), so one skin
// draws any object in any look's manner. In scope with the animatic kit, P, LOOK and textWidth.
const stateOf = i => (i.state.mix < 0.5 ? i.state.from : i.state.to);
const partState = (i, name) => { const q = i.parts && i.parts[name]; return q && q.state ? (q.state.mix < 0.5 ? q.state.from : q.state.to) : null; };
/** The colour a state shows in: attention for active or busy, a warning for failed, none for the rest. */
const toneOf = s => (s === 'failed' || s === 'upset' ? P.warn : ['active', 'visited', 'busy', 'talking', 'highlighted', 'compared', 'typed'].includes(s) ? P.accent : null);
/** Drawing on, in a look that draws things on: a wipe across the box. */
function reveal(c, i, b) { if (i.progress < 1) { c.beginPath(); c.rect(b[0] - 24, b[1] - 60, (b[2] + 48) * i.progress, b[3] + 120); c.clip(); } }
/** Case and brackets as the look sets labels. */
const labelText = t => { let s = String(t); if (T.labels.upper) s = s.toUpperCase(); return T.labels.brackets ? `[ ${s} ]` : s; };
/** The largest size up to `size` at which text fits `max` px wide. */
function fit(text, max, size, mono = true) { const f = mono ? FM : FD; let s = size; while (s > 11 && textWidth(f(s, 500), String(text)) > max) s -= 1; return s; }
function caption(c, text, x, y, o = {}) {
  if (text === undefined || text === null || text === '') return;
  const t = o.raw ? String(text) : labelText(text), size = o.max ? fit(t, o.max, o.size || 20, o.mono !== false) : o.size || 20;
  c.font = (o.mono === false ? FD : FM)(size, o.weight || 500);
  c.fillStyle = o.col || (T.labels.brackets && !o.raw ? P.accent : P.ink);
  c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
/** A rounded rectangle in the look's radius, from its top-left. */
const shape = (c, x, y, w, h, r = T.radius) => rr(c, x, y, w, h, Math.min(r, w / 2, h / 2));
/**
 * A body in the look's manner: its shadow (printed offset in the look's texture, soft, or none), its fill (a raised
 * paper, a faint fill under a line, or solid ink), its outline; a tone (a state's colour) and a highlight on top.
 */
function surface(c, path, o = {}) {
  const tone = o.tone || null, lw = T.stroke + (o.highlight || 0) * 2.5;
  if (T.shadow === 'offset') {
    const [dx, dy] = Array.isArray(LOOK.shadow) ? LOOK.shadow : [8, 8];
    c.save(); c.translate(dx, dy); path(c);
    c.fillStyle = T.texture === 'halftone' ? texture('halftone', { col: P.ink, gap: 7, density: 0.4 }) : T.texture === 'hatch' ? texture('hatch', { col: P.ink, gap: 6, lw: 1.5 }) : P.shadow;
    c.fill(); c.restore();
  } else if (T.shadow === 'soft') { c.save(); c.shadowColor = 'rgba(0,0,0,0.28)'; c.shadowBlur = 18; c.shadowOffsetY = 8; path(c); c.fillStyle = P.bg2; c.fill(); c.restore(); }
  path(c);
  if (T.surface === 'solid') c.fillStyle = tone || P.ink;
  else if (T.surface === 'line') { c.save(); c.globalAlpha *= tone ? 0.22 : 0.55; c.fillStyle = tone || P.bg2; c.fill(); c.restore(); path(c); c.fillStyle = 'transparent'; }
  else c.fillStyle = tone || o.fill || P.bg2;
  c.fill();
  c.strokeStyle = T.surface === 'line' && tone ? tone : P.ink; c.lineWidth = lw; c.stroke();
}
/** Ink for words and marks drawn on a surface: on solid ink fills, the inverse. */
const onSurface = () => (T.surface === 'solid' ? P.ind : P.ink);
/** The usual measure: a body w × h around the origin, with a caption band below when it has words. */
function bodyMeasure(w, h, below, extra = {}) {
  return { layout: [-w / 2, -h / 2, w, h + below], ink: [-w / 2 - 12, -h / 2 - 12, w + 24, h + below + 24],
    anchors: Object.assign({ center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] }, extra.anchors || {}),
    parts: extra.parts || {} };
}
