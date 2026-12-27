/* ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   How a 42 KB file holds 4.5 petabytes (board how-zip-works): the look "Bench and Machine" (docs/compression/plan.md),
   from the creator's sixteen reference frames (scenes/refs/zip-ref-01…16.jpg).
   · BENCH: pale grey-green graph paper seen from straight above; one example by hand; a paper ruler bottom centre.
   · MACHINE: the same grid lines on near-black charcoal; the same paper; an amber counter top right.
   · Lights off / on: one ground with a `dark` uniform (the part `ground`), so the paper never moves between the two.
   · One accent, amber. Paper pieces are drawn on the stage with soft shadows; steel tools are real 3D things.
   Every name here starts with zp / ZP. Text on screen: sizes, codes, names and dates only.
   ════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const ZP = {
  // the bench, measured on reference 3 (ground 208/218/214, its lines about 30 darker), and the machine on reference 6
  bench: '#D0DAD6', benchLine: '#AAB5B2', benchMajor: '#97A3A0',
  machine: '#171917', machineLine: '#262A27', machineMajor: '#2E332F',
  paper: '#EFEBDD', paperEdge: 'rgba(150,140,118,.55)', paperShade: '#E2DCCB', card: '#E9E4D4',
  ink: '#2A2B29', soft: '#6F736E', faint: 'rgba(42,43,41,.35)',
  amber: '#F3A23A', amberHi: '#FFC56E', amberDeep: '#D07E1F', amberGlow: 'rgba(255,150,40,',
  tape: 'rgba(212,195,152,.78)', tapeEdge: 'rgba(160,140,95,.5)',
  steel: '#A9AEB1',
  U: null, v2: null,
};

// ── the ground: one material for the bench and the machine ──
const ZP_GROUND_GLSL = `
uniform float zpDark; uniform vec2 zpRes; uniform vec3 zpB0; uniform vec3 zpB1; uniform vec3 zpB2; uniform vec3 zpM0; uniform vec3 zpM1; uniform vec3 zpM2;
float zpLine(vec2 p, float cell, float w) {
  vec2 fw = max(fwidth(p), vec2(1e-4));
  vec2 d = abs(fract(p / cell - .5) - .5) * cell;
  vec2 ww = max(vec2(w), fw);
  vec2 cov = (1. - smoothstep(ww * .5 - fw * .5, ww * .5 + fw * .5, d)) * min(vec2(w) / fw, vec2(1.));
  return max(cov.x, cov.y) * smoothstep(3.5, 8., cell / max(fw.x, fw.y));
}
vec3 zpGround(vec2 p) {
  float l1 = zpLine(p, 20., 1.0), l2 = zpLine(p, 40., 1.25), l5 = zpLine(p, 100., 1.6);
  vec3 b = mix(zpB0, zpB1, l1); b = mix(b, zpB2, l5);
  vec3 m = mix(zpM0, zpM1, max(l2, l1 * .2)); m = mix(m, zpM2, l5 * .8);
  // (mixed as the eye sees it: a linear mix keeps the bench showing until the very end of lights off)
  vec3 col = pow(mix(pow(b, vec3(1. / 2.2)), pow(m, vec3(1. / 2.2)), zpDark), vec3(2.2));
  vec2 uv = gl_FragCoord.xy / zpRes - .5; uv.x *= 1.15; float v = dot(uv, uv);
  return col * (1. - mix(.05, .55, zpDark) * smoothstep(.06, .5, v));
}`;
function zpGroundMat() {
  const m = pdLit(pdPaper({ color: 0xffffff })), lit = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    lit(sh); Object.assign(sh.uniforms, ZP.U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + ZP_GROUND_GLSL).replace('#include <map_fragment>', 'diffuseColor.rgb = zpGround(vPdW.xz);');
  };
  m.customProgramCacheKey = () => 'zp-ground';
  return m;
}
if (!ZP.U) {
  const C = (h) => ({ value: new THREE.Color(h) });
  ZP.U = { zpDark: { value: 0 }, zpRes: { value: new THREE.Vector2(1600, 900) }, zpB0: C(ZP.bench), zpB1: C(ZP.benchLine), zpB2: C(ZP.benchMajor), zpM0: C(ZP.machine), zpM1: C(ZP.machineLine), zpM2: C(ZP.machineMajor) };
  ZP.v2 = new THREE.Vector2();
}
// the world's setup lays the desk; here the desk becomes the ground, and the shade of the room is the same everywhere
const __zpSetup = setup;
setup = function (scene, renderer) {
  __zpSetup(scene, renderer);
  const old = PD.deskMesh.material; PD.deskMesh.material = zpGroundMat(); old.dispose();
  scene.background = new THREE.Color(ZP.machine);
};
const __zpRender = render;
render = function (renderer, scene, camera) { renderer.getDrawingBufferSize(ZP.v2); ZP.U.zpRes.value.copy(ZP.v2); __zpRender(renderer, scene, camera); };
// (the desk's own paper is never swapped in: the ground is the look's)
pdWorld = function (style) { PD.worldStyle = style; };
/** The lights: 0 the bench, 1 the machine (the part `ground` sets it every frame). */
function zpLights(dark) { ZP.U.zpDark.value = clamp(dark); }

// ── small things ──
const zpMono = (size, w = 400) => w + ' ' + size + 'px "JetBrains Mono", "DM Mono", monospace';
const zpSans = (size, w = 500) => w + ' ' + size + 'px "DM Sans Variable", "DM Sans", sans-serif';
/** Device pixels per unit of the drawing here (canvas shadows and filters are in device pixels). */
const zpPx = (c) => { const m = c.getTransform(); return Math.hypot(m.a, m.b) || 1; };
const zpE = { io: eio, out: eout, in: ein };
/** A seeded wobble in −1 … 1. */
const zpN = (i, s = 0) => hash(i, s) * 2 - 1;
/** Text, centred on (x, y) unless told. */
function zpText(c, text, x, y, o = {}) {
  const { size = 40, w = 400, col = ZP.ink, align = 'center', a = 1, font = 'mono', rot = 0, track = 0, base = 'middle' } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (rot) c.rotate(rot);
  c.font = font === 'mono' ? zpMono(size, w) : zpSans(size, w); c.fillStyle = col; c.textAlign = align; c.textBaseline = base;
  if (track) { try { c.letterSpacing = track + 'px'; } catch (e) {} }
  c.fillText(String(text), 0, 0);
  if (track) { try { c.letterSpacing = '0px'; } catch (e) {} }
  c.restore();
}
function zpTextW(c, text, size, w = 400, font = 'mono') { c.save(); c.font = font === 'mono' ? zpMono(size, w) : zpSans(size, w); const r = c.measureText(String(text)).width; c.restore(); return r; }

// ── paper ──
let __zpGrain = null;
function zpGrain() {
  if (__zpGrain) return __zpGrain;
  const cv = _cv(256, 256), g = cv.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (hash(i, 77) - .5) * 26 + (hash(i >> 3, 91) - .5) * 14; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); __zpGrain = cv; return cv;
}
/**
 * A piece of paper lying on the ground: its middle (x, y), w × h, turned rot; lift (px off the ground) sets its shadow;
 * o.path(g, w, h) its own outline (else a rectangle with corners r); draw(g) its print, in its own frame (middle 0, 0).
 */
function zpPaper(c, x, y, w, h, o = {}, draw) {
  const { rot = 0, lift = 5, col = ZP.paper, a = 1, r = 2.5, edge = ZP.paperEdge, path = null, grain = .07, shade = 1, sc = 1 } = o; if (a <= .003 || w <= 0 || h <= 0) return;
  const px = zpPx(c), dark = ZP.U ? ZP.U.zpDark.value : 0;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (rot) c.rotate(rot); if (sc !== 1) c.scale(sc, sc);
  const outline = () => { c.beginPath(); if (path) path(c, w, h); else if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, r); else c.rect(-w / 2, -h / 2, w, h); };
  // two shadows: a soft one cast by its lift (down and to the left, the sun at the upper right) and a tight contact shade
  const sA = (.2 + .12 * dark) * shade, L = Math.max(1, lift);
  c.fillStyle = col;
  c.shadowColor = 'rgba(28,30,28,' + (sA / (1 + L / 40)).toFixed(3) + ')'; c.shadowBlur = (2 + L * .9) * px; c.shadowOffsetX = -L * .55 * px; c.shadowOffsetY = L * .8 * px;
  outline(); c.fill();
  c.shadowColor = 'rgba(28,30,28,' + (sA * 1.1).toFixed(3) + ')'; c.shadowBlur = 1.6 * px; c.shadowOffsetX = -.6 * px; c.shadowOffsetY = 1.1 * px;
  outline(); c.fill();
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
  c.save(); outline(); c.clip();
  if (grain > 0) { c.save(); c.globalAlpha *= grain; c.globalCompositeOperation = 'multiply'; c.fillStyle = c.createPattern(zpGrain(), 'repeat'); c.fillRect(-w / 2, -h / 2, w, h); c.restore(); }
  // a little light across it from the upper right
  const lg = c.createLinearGradient(w / 2, -h / 2, -w / 2, h / 2); lg.addColorStop(0, 'rgba(255,255,255,.10)'); lg.addColorStop(1, 'rgba(0,0,0,.035)'); c.fillStyle = lg; c.fillRect(-w / 2, -h / 2, w, h);
  if (draw) draw(c);
  c.restore();
  if (edge) { c.strokeStyle = edge; c.lineWidth = .9; outline(); c.stroke(); }
  c.restore();
}
/** A strip of masking tape across (x, y): its length, width and turn; its ends torn. */
function zpTape(c, x, y, len = 74, wid = 26, rot = .6, o = {}) {
  const { a = 1, seed = 1 } = o; if (a <= .003) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.rotate(rot);
  const hl = len / 2, hw = wid / 2, n = 6, tear = (side) => { const pts = []; for (let i = 0; i <= n; i++) pts.push([side * hl + zpN(i, seed * 13 + side) * 2.2, -hw + wid * i / n]); return pts; };
  const L = tear(-1), R = tear(1).reverse();
  c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R) c.lineTo(p[0], p[1]); c.closePath();
  c.shadowColor = 'rgba(40,36,25,.16)'; c.shadowBlur = 2 * zpPx(c); c.shadowOffsetX = -.6 * zpPx(c); c.shadowOffsetY = 1 * zpPx(c);
  c.fillStyle = ZP.tape; c.fill(); c.shadowColor = 'transparent';
  c.save(); c.clip(); c.globalAlpha *= .5; c.strokeStyle = 'rgba(255,250,235,.35)'; c.lineWidth = 1; for (let i = -hl; i < hl; i += 5) { c.beginPath(); c.moveTo(i, -hw); c.lineTo(i + 3, hw); c.stroke(); } c.restore();
  c.strokeStyle = ZP.tapeEdge; c.lineWidth = .8; c.stroke();
  c.restore();
}

// ── amber ──
/** A stroke that glows on the machine (and only warms the bench): pts drawn as far as k, an arrow head at the end if o.head. */
function zpGlowLine(c, pts, o = {}) {
  const { k = 1, lw = 3, col = ZP.amber, glow = 1, head = 0, a = 1, dash = null } = o; if (k <= 0 || a <= .003 || pts.length < 2) return;
  // the part of the path drawn so far
  let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let left = tot * clamp(k); const out = [pts[0]];
  for (let i = 1; i < pts.length && left > 0; i++) { const d = seg[i - 1]; if (d <= left) { out.push(pts[i]); left -= d; } else { const f = left / d; out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); left = 0; } }
  if (out.length < 2) return;
  const px = zpPx(c), dark = ZP.U ? ZP.U.zpDark.value : 0, gk = glow * (.35 + .65 * dark);
  const stroke = (w, colr, alpha, blur) => {
    c.save(); c.globalAlpha *= alpha * a; c.strokeStyle = colr; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; if (dash) c.setLineDash(dash);
    if (blur) { c.shadowColor = colr; c.shadowBlur = blur * px; }
    c.beginPath(); c.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) c.lineTo(out[i][0], out[i][1]); c.stroke(); c.restore();
  };
  if (gk > 0) stroke(lw * 3.2, ZP.amberGlow + (.22 * gk).toFixed(3) + ')', 1, 14 * gk);
  stroke(lw, col, 1, 4 * gk);
  if (dark > .3) stroke(lw * .4, ZP.amberHi, .8 * dark, 0);
  if (head && k > .02) {
    const p1 = out[out.length - 1], p0 = out[Math.max(0, out.length - 3)], ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), s = head;
    c.save(); c.globalAlpha *= a; c.fillStyle = col; if (gk > 0) { c.shadowColor = ZP.amber; c.shadowBlur = 6 * gk * px; }
    c.beginPath(); c.moveTo(p1[0] + Math.cos(ang) * s * .35, p1[1] + Math.sin(ang) * s * .35); c.lineTo(p1[0] + Math.cos(ang + 2.6) * s, p1[1] + Math.sin(ang + 2.6) * s); c.lineTo(p1[0] + Math.cos(ang - 2.6) * s, p1[1] + Math.sin(ang - 2.6) * s); c.closePath(); c.fill(); c.restore();
  }
}
/** An arc standing over a row from x1 back to x0 (its arrow at x0), height h above y, drawn on as far as k. */
function zpArc(c, x1, x0, y, h, o = {}) {
  const pts = [], n = 48; for (let i = 0; i <= n; i++) { const t = i / n, xx = lerp(x1, x0, t); pts.push([xx, y - h * Math.sin(Math.PI * t) - (o.skew || 0) * t]); }
  zpGlowLine(c, pts, { lw: 3.4, head: 16, ...o });
}
/** A broad stroke of amber highlighter on the paper from x0 to x1 about y, swept on as far as k (two overlapping,
 *  slanted passes with torn ends that overshoot, as on reference 3; it lies under the tiles). */
function zpHighlight(c, x0, x1, y, h = 150, o = {}) {
  const { k = 1, a = 1, rot = -.15, seed = 3 } = o; if (k <= 0 || a <= 0) return;
  const xe = lerp(x0 - 46, x1 + 46, clamp(k)), mx = (x0 + x1) / 2;
  c.save(); c.globalAlpha *= a; c.translate(mx, y); c.rotate(rot); c.translate(-mx, -y);
  c.beginPath(); c.rect(x0 - 80, y - h * 1.6, xe - x0 + 80, h * 3.2); c.clip();
  for (let p = 0; p < 2; p++) {
    const dy = (p ? .2 : -.17) * h, hh = h * (p ? .62 : .7), wob = (i) => zpN(i, seed * 7 + p) * 7, n = 14, ext = p ? 34 : 50;
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(lerp(x0 - ext, x1 + ext - (p ? 0 : 14), i / n) + (i === 0 ? zpN(seed, p) * 10 : 0), y + dy - hh / 2 + wob(i));
    for (let i = n; i >= 0; i--) c.lineTo(lerp(x0 - ext, x1 + ext - (p ? 0 : 14), i / n) + (i === n ? 12 + zpN(seed + 2, p) * 10 : i === 0 ? -12 : 0), y + dy + hh / 2 + wob(i + 20));
    c.closePath(); c.fillStyle = 'rgba(242,160,46,.58)'; c.fill();
    // the marker's streaks along its run
    c.save(); c.clip(); c.globalAlpha *= .22; c.strokeStyle = 'rgba(214,120,20,1)'; c.lineWidth = 2;
    for (let j = 0; j < 7; j++) { const yy = y + dy - hh / 2 + hh * (j + .5) / 7 + zpN(j, seed + p) * 3; c.beginPath(); c.moveTo(x0 - ext, yy); c.lineTo(x1 + ext, yy + zpN(j + 9, seed) * 4); c.stroke(); }
    c.restore();
  }
  c.restore();
}
/** The machine's counter: amber monospace top right (it may hold a trail, "190 KB → 100 KB"). */
const ZP_CX = 1490, ZP_CY = 82;
function zpCounter(c, text, o = {}) {
  const { x = ZP_CX, y = ZP_CY, size = 44, a = 1, align = 'right', up = 0 } = o; if (a <= .003 || !text) return;
  const px = zpPx(c);
  c.save(); c.globalAlpha *= clamp(a); c.font = zpMono(size, 500); c.textAlign = align; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(255,140,30,.65)'; c.shadowBlur = 16 * px; c.fillStyle = ZP.amber; c.fillText(text, x, y);
  c.shadowBlur = 4 * px; c.fillStyle = ZP.amberHi; c.globalAlpha *= .55; c.fillText(text, x, y);
  c.restore();
  if (up > 0) { const w = zpTextW(c, text, size, 500); zpGlowLine(c, [[x + 24, y + 16], [x + 24, y - 16]], { k: up, lw: 4, head: 12, a }); void w; }
}
/** A size as people write it: 42 KB, 4.5 PB (decimal units). */
function zpSize(bytes) {
  const U = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0, v = bytes; while (v >= 999.5 && i < U.length - 1) { v /= 1000; i++; }
  return (v < 9.95 && i > 0 ? v.toFixed(1) : String(Math.round(v))) + ' ' + U[i];
}

// ── the hand: marker writing for the slips (← 13 × 5), drawn as strokes ──
const ZP_HAND = (() => {
  const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 22) => { const p = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } return p; };
  return {
    '0': [.66, [ell(.32, .5, .27, .5)]],
    '1': [.5, [[[.08, .22], [.3, 0], [.3, 1]]]],
    '2': [.66, [[[.06, .26], [.14, .07], [.33, 0], [.52, .07], [.57, .27], [.45, .5], [.05, 1], [.62, .99]]]],
    '3': [.64, [[[.08, .1], [.3, 0], [.5, .07], [.55, .26], [.4, .44], [.22, .46]], [[.4, .45], [.58, .6], [.58, .84], [.4, 1], [.17, .98], [.03, .87]]]],
    '4': [.66, [[[.46, 1], [.46, 0], [.04, .68], [.64, .68]]]],
    '5': [.64, [[[.58, 0], [.14, 0], [.09, .43], [.3, .37], [.5, .45], [.6, .68], [.5, .92], [.28, 1], [.05, .92]]]],
    '6': [.64, [[[.54, .04], [.3, .04], [.1, .38], [.06, .74], [.22, 1], [.46, .97], [.58, .74], [.44, .53], [.2, .55], [.08, .72]]]],
    '7': [.62, [[[.04, 0], [.6, 0], [.22, 1]]]],
    '8': [.66, [ell(.33, .25, .2, .25, -Math.PI / 2, Math.PI * 1.5), ell(.33, .74, .27, .26, -Math.PI / 2, Math.PI * 1.5)]],
    '9': [.64, [[[.55, .42], [.3, .5], [.1, .33], [.14, .08], [.36, 0], [.56, .13], [.54, .5], [.42, 1]]]],
    '←': [1.04, [[[1, .56], [.02, .56]], [[.3, .3], [.02, .56], [.3, .82]]]],
    '×': [.58, [[[.04, .32], [.48, .86]], [[.48, .32], [.04, .86]]]],
    ' ': [.3, []],
  };
})();
/** Marker writing: text (digits, ←, ×) centred on (x, y), size its height in px. */
function zpHand(c, text, x, y, size = 46, o = {}) {
  const { col = '#262624', a = 1, lw = .13, seed = 5, k = 1 } = o; if (a <= 0) return;
  const chars = [...String(text)], gap = .16, wide = chars.reduce((n, ch) => n + (ZP_HAND[ch] ? ZP_HAND[ch][0] : .6) + gap, -gap) * size;
  c.save(); c.globalAlpha *= clamp(a); c.strokeStyle = col; c.lineWidth = size * lw; c.lineCap = 'round'; c.lineJoin = 'round';
  let xx = x - wide / 2; const y0 = y - size / 2, shown = Math.floor(chars.length * clamp(k) + .0001);
  chars.forEach((ch, i) => {
    const g = ZP_HAND[ch]; if (!g) { xx += .6 * size + gap * size; return; }
    if (i < shown) for (const stroke of g[1]) {
      const pts = stroke.map(([u, v], j) => [xx + u * size + zpN(j + i * 9, seed) * size * .015, y0 + v * size + zpN(j + i * 9, seed + 1) * size * .015 + (i % 2 ? .02 : -.02) * size]);
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let j = 1; j < pts.length - 1; j++) { const mx = (pts[j][0] + pts[j + 1][0]) / 2, my = (pts[j][1] + pts[j + 1][1]) / 2; c.quadraticCurveTo(pts[j][0], pts[j][1], mx, my); }
      c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); c.stroke();
    }
    xx += (g[0] + gap) * size;
  });
  c.restore();
}

// ── the bench's pieces ──
const ZP_ROW = { y: 440, w: 66, h: 94, pitch: 75 };
/** The x of the i-th of n tiles in a row centred on cx. */
const zpRowX = (i, n, cx = 800, pitch = ZP_ROW.pitch) => cx + (i - (n - 1) / 2) * pitch;
/** A letter tile: a cut-paper card with one monospaced lowercase letter (a space is an underscore). */
function zpTile(c, x, y, ch, o = {}) {
  const { w = ZP_ROW.w, h = ZP_ROW.h, size = 58, rot = 0, lift = 4, a = 1, col = ZP.paper, ink = ZP.ink, ghost = 0, sc = 1, hi = 0 } = o; if (a <= .003) return;
  zpPaper(c, x, y, w, h, { rot, lift, a: a * (1 - ghost * .6), col: hi > 0 ? mixc(col, '#F7C77A', hi * .55) : col, sc, r: 2, seed: x }, (g) => {
    zpText(g, ch === ' ' ? '_' : ch, 0, ch === '_' || ch === ' ' ? -4 : 2, { size, col: ink, a: 1 - ghost * .45 });
  });
}
/** A paper slip with marker writing on it (the notes: ← 13 × 5). */
function zpSlip(c, x, y, w, h, text, o = {}) {
  const { rot = -.06, lift = 6, a = 1, size = 48, tape = 2, seed = 2, col = ZP.paper, sc = 1, k = 1 } = o; if (a <= .003) return;
  const cut = (g, W, H) => { const P = [[-W / 2, -H / 2 + 2], [W / 2 - 3, -H / 2], [W / 2, H / 2 - 2], [-W / 2 + 2, H / 2]]; g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < 4; i++) g.lineTo(P[i][0] + zpN(i, seed) * 2, P[i][1] + zpN(i + 5, seed) * 2); g.closePath(); };
  zpPaper(c, x, y, w, h, { rot, lift, a, path: cut, col, sc }, (g) => { zpHand(g, text, 0, 2, size, { seed, k }); });
  if (tape) { c.save(); c.globalAlpha *= clamp(a) * clamp(o.tapeK ?? 1); c.translate(x, y); c.rotate(rot); zpTape(c, -w / 2 + 6, -h / 2 + 8, 60, 24, -.75, { seed }); if (tape > 1) zpTape(c, w / 2 - 6, h / 2 - 8, 60, 24, -.75, { seed: seed + 3 }); c.restore(); }
}
/** The paper ruler bottom centre, its reading in the middle; it slides (dx) as the size changes. */
function zpRuler(c, label, o = {}) {
  const { x = 800, y = 852, w = 940, h = 104, a = 1, dx = 0, label2 = null, mix: mk = 0 } = o; if (a <= .003) return;
  zpPaper(c, x, y, w, h, { lift: 4, a, col: '#EEE8D6', r: 2 }, (g) => {
    g.save(); g.strokeStyle = 'rgba(60,58,50,.78)'; g.lineCap = 'butt';
    const top = -h / 2, step = 9.4, x0 = -w / 2 + 14;
    for (let i = 0, xx = x0 - ((dx % (step * 10)) + step * 10) % (step * 10); xx < w / 2 - 10; i++, xx += step) {
      if (xx < -w / 2 + 10) continue; const n = Math.round((xx - x0 + (dx % (step * 10))) / step), big = ((n % 10) + 10) % 10 === 0, mid = ((n % 5) + 5) % 5 === 0;
      g.lineWidth = big ? 1.6 : 1.1; g.beginPath(); g.moveTo(xx, top + 2); g.lineTo(xx, top + (big ? 26 : mid ? 18 : 11)); g.stroke();
    }
    g.restore();
    if (label2 !== null && mk > 0) { zpText(g, label, 0, 14 - 22 * eio(mk), { size: 34, a: 1 - eio(mk) }); zpText(g, label2, 0, 36 - 22 * eio(mk), { size: 34, a: eio(mk) }); }
    else zpText(g, label, 0, 14, { size: 34 });
  });
}

// ── steel tools: real things in the world, their tips where the drawing says ──
function zpSteelMake(kind) {
  const steel = pdMat('#7C8287', 'metal'), dark = pdMat('#3E4245', 'satin'), g = new THREE.Group();
  const ext = (shape, depth, mat, bevel = .9) => { const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 18 }); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = false; return m; };
  if (kind === 'tweezers') {
    // two long tapered arms meeting at the back (x = L); the tips at x = 0 a hair apart; open by turning the arms
    const L = 470;
    for (const side of [-1, 1]) {
      const s = new THREE.Shape(); s.moveTo(0, side * 1.2); s.lineTo(L * .3, side * 5); s.lineTo(L * .86, side * 6.5); s.lineTo(L, side * 6.5); s.lineTo(L, side * 30); s.lineTo(L * .3, side * 21); s.lineTo(7, side * 7); s.closePath();
      const arm = ext(s, 4.5, steel, 1.2); arm.geometry.translate(-L, 0, 0); arm.position.x = L; arm.userData.side = side; g.add(arm);
    }
    g.userData.L = L;
  } else {
    // scissors: two blades crossing at a pivot, each with a ring for a handle behind it
    const blade = (side) => {
      const b = new THREE.Group(), s = new THREE.Shape();
      s.moveTo(0, 0); s.lineTo(-175, side * 2.2); s.quadraticCurveTo(-120, side * 14, -10, side * 16); s.lineTo(20, side * 10); s.lineTo(20, side * -2); s.closePath();
      b.add(ext(s, 3, steel, .7));
      const ring = new THREE.Shape(), R = 30; ring.absarc(0, 0, R, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, R - 9, 0, Math.PI * 2, true); ring.holes.push(hole);
      const h = ext(ring, 5, dark, 1.2); h.position.set(70, 0, side * -26); b.add(h);
      const neck = new THREE.Shape(); neck.moveTo(14, side * 3); neck.lineTo(48, side * -16); neck.lineTo(58, side * -10); neck.lineTo(22, side * 9); neck.closePath(); b.add(ext(neck, 3.4, dark, .8));
      return b;
    };
    const A = blade(1), B = blade(-1); B.position.y = 4.2; g.add(A, B); g.userData.blades = [A, B];
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 11, 20), steel); pin.position.y = 4; g.add(pin);
  }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  return g;
}
/**
 * Tweezers, no hand on them: their tips at (x, y), their arms running back along `ang` (radians, page frame: 0 to the
 * right, π/2 down); o.open the gap at the tips (px); o.lift how high the tips are off the paper.
 */
function zpTweezers(c, x, y, ang, o = {}) {
  if (!pdMine(c)) return; const { open = 2, lift = 3, a = 1 } = o; if (a <= .01) return;
  const S = PD.cur, at = pdAt(c, x, y), g = pdPool('zp-tweezers', () => zpSteelMake('tweezers')), L = g.userData.L;
  g.position.set(at.x, S.top + lift, at.z); g.rotation.set(0, -(at.rot + ang), 0); g.scale.setScalar(at.s);
  // the arms rise towards the back
  g.rotation.z = 0; g.children.forEach(arm => { const s = arm.userData.side; arm.rotation.set(0, s * Math.asin(clamp(open / 2 / L, 0, .2)), .045); arm.position.y = L * Math.sin(.045); });
  pdAlpha(g, clamp(a));
}
/** Scissors: the pivot at (x, y), the blades pointing along `ang`; o.open their angle (radians, 0 closed). */
function zpScissors(c, x, y, ang, o = {}) {
  if (!pdMine(c)) return; const { open = .3, lift = 3, a = 1, sc = 1 } = o; if (a <= .01) return;
  const S = PD.cur, at = pdAt(c, x, y), g = pdPool('zp-scissors', () => zpSteelMake('scissors')), [A, B] = g.userData.blades;
  g.position.set(at.x, S.top + lift, at.z); g.rotation.set(0, -(at.rot + ang) + Math.PI, 0); g.scale.setScalar(at.s * sc);
  A.rotation.y = open / 2; B.rotation.y = -open / 2;
  pdAlpha(g, clamp(a));
}

// ── the file: an envelope with its flap, taped shut ──
/** The envelope "42.zip · 42 KB": middle (x, y), width w; flap 0 shut … 1 open; tape 1 on … 0 peeled. */
function zpEnvelope(c, x, y, w = 440, o = {}) {
  const { label = '42.zip · 42 KB', flap = 0, tape = 1, a = 1, lift = 7, rot = 0, h = w * .8, size = w * .072, glow = 0, dashed = 0, fill = 1 } = o; if (a <= .003) return;
  const fh = h * .36;
  if (dashed > 0) {
    // only its outline, still to be made
    c.save(); c.globalAlpha *= clamp(a * dashed); c.translate(x, y); c.rotate(rot); c.setLineDash([10, 8]); c.strokeStyle = 'rgba(239,235,221,.8)'; c.lineWidth = 2.4;
    c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.moveTo(-w / 2, -h / 2); c.lineTo(0, -h / 2 + fh); c.lineTo(w / 2, -h / 2); c.stroke(); c.restore();
    if (fill <= 0) return;
  }
  const af = a * (dashed > 0 ? fill : 1); if (af <= .003) return;
  if (glow > 0) { c.save(); c.globalAlpha *= af * glow; const gg = c.createRadialGradient(x, y, w * .2, x, y, w * 1.1); gg.addColorStop(0, 'rgba(255,160,50,.55)'); gg.addColorStop(1, 'rgba(255,140,30,0)'); c.fillStyle = gg; c.fillRect(x - w * 1.2, y - w * 1.2, w * 2.4, w * 2.4); c.restore(); }
  // the open flap stands up behind the top edge
  if (flap > .02) {
    const k = eio(clamp(flap)), up = fh * (k * 2 - 1);
    zpPaper(c, x, y - h / 2, w, Math.abs(up) + 1, { rot, lift: lift + 2, a: af, col: '#E4DFCF', path: (g, W) => { g.moveTo(-W / 2, 0); g.lineTo(W / 2, 0); g.lineTo(0, -up); g.closePath(); } });
  }
  zpPaper(c, x, y, w, h, { rot, lift, a: af, col: ZP.paper, r: 3 }, (g) => {
    // the back's folds
    g.strokeStyle = 'rgba(120,112,92,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(-w * .08, -h * .02); g.moveTo(w / 2, h / 2); g.lineTo(w * .08, -h * .02); g.stroke();
    if (flap <= .5) {
      const k = flap <= .02 ? 0 : eio(clamp(flap)), dn = fh * (1 - k * 2);
      g.save(); g.shadowColor = 'rgba(40,36,28,.18)'; g.shadowBlur = 4 * zpPx(g); g.shadowOffsetY = 2 * zpPx(g); g.fillStyle = '#E7E2D2';
      g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(0, -h / 2 + dn); g.closePath(); g.fill(); g.restore();
    }
    zpText(g, label, 0, h * .14, { size, col: ZP.ink });
  });
  if (tape > .01) zpTape(c, x + w * .02, y - h / 2 + fh * .62, 96, 30, -.18, { a: af * clamp(tape), seed: 4 });
}

// ── particles: the flood (amber, for huge numbers only) ──
/**
 * The flood from (x, y): n grains thrown out on a wide fan, mostly sideways; k how far out (0 at the source, 1 the frame
 * filled and past it); o.settle draws them back into rows (the phones); a its strength.
 */
function zpFlood(c, x, y, k, o = {}) {
  const { n = 3200, a = 1, seed = 11, spread = 1, rings = 760, grow = 0 } = o; if (a <= .003 || k <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.globalCompositeOperation = 'lighter';
  // a soft amber haze where the cloud is thickest
  c.save(); c.globalAlpha *= clamp(k * 1.5) * .55; const hz = c.createRadialGradient(x, y, 30, x, y, 620); hz.addColorStop(0, 'rgba(255,150,40,.40)'); hz.addColorStop(1, 'rgba(255,140,30,0)'); c.fillStyle = hz; c.fillRect(x - 900, y - 600, 1800, 1200); c.restore();
  // the fine grains: thrown out on a wide fan, mostly sideways, past the frame
  c.fillStyle = 'rgb(255,165,55)';
  for (let i = 0; i < n; i++) {
    const h1 = hash(i, seed), h2 = hash(i, seed + 1), h3 = hash(i, seed + 2), h4 = hash(i, seed + 3);
    const side = h1 < .5 ? -1 : 1, ang = (h2 - .5) * 1.2 * spread + (side < 0 ? Math.PI : 0), sp = .2 + Math.pow(h3, .7) * 1.2;
    const start = h4 * .3, kk = clamp((k - start) / (1 - start * .6)); if (kk <= 0) continue;
    const d = eout(kk) * sp * 1000 * (1 + grow * .12), px0 = x + Math.cos(ang) * d * (1 + .25 * h1), py0 = y + Math.sin(ang) * d * .6 + (hash(i, seed + 4) - .5) * 50 * kk;
    c.globalAlpha = clamp(a) * (.35 + .6 * hash(i, seed + 7)) * (.5 + .5 * (1 - clamp(d / 1100)));
    const r = .9 + hash(i, seed + 6) * 2.2; c.beginPath(); c.arc(px0, py0, r, 0, Math.PI * 2); c.fill();
  }
  // the rings: packed close round the source, thinning outwards, wider than tall
  c.strokeStyle = 'rgb(255,172,62)';
  for (let i = 0; i < rings; i++) {
    const h1 = hash(i, seed + 20), h2 = hash(i, seed + 21), h3 = hash(i, seed + 22), h4 = hash(i, seed + 23);
    const start = h4 * .4, kk = clamp((k - start) / (1 - start * .5)); if (kk <= 0) continue;
    const ang = h1 * Math.PI * 2, rr = Math.pow(h2, 1.35) * 520 * eout(kk) * (1 + grow * .1), px0 = x + Math.cos(ang) * rr * 1.45, py0 = y + Math.sin(ang) * rr * .62;
    const near = 1 - clamp(rr / 560), r = (5 + h3 * 13) * (.75 + .5 * near);
    c.globalAlpha = clamp(a) * (.45 + .5 * near) * (.6 + .4 * hash(i, seed + 24)); c.lineWidth = 1.6 + 1.2 * near;
    c.beginPath(); c.arc(px0, py0, r, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
}

// ── the goal note: three icons (the note slip, the cut bit strip, the dashed envelope) with tick boxes; no words ──
/** A mini note slip with an amber arrow curling back. */
function zpIconSlip(c, x, y, s = 1, a = 1) {
  zpPaper(c, x, y, 58 * s, 40 * s, { lift: 2, a, rot: -.05, r: 1.5 }, (g) => { zpGlowLine(g, (() => { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push([lerp(16, -18, t) * s, (6 - 16 * Math.sin(Math.PI * t)) * s]); } return p; })(), { lw: 2.6 * s, head: 7 * s, glow: .4 }); });
}
/** A mini bit strip cut short: three squares and two more cut away past a dashed line. */
function zpIconStrip(c, x, y, s = 1, a = 1) {
  for (let i = 0; i < 5; i++) zpPaper(c, x + (i - 2) * 13 * s + (i > 2 ? 6 * s : 0), y + (i > 2 ? 3 * s : 0), 11.5 * s, 11.5 * s, { lift: 1.5, a: a * (i > 2 ? .45 : 1), r: 1 });
  c.save(); c.globalAlpha *= a; c.strokeStyle = ZP.amber; c.lineWidth = 1.6 * s; c.setLineDash([3 * s, 2.5 * s]); c.beginPath(); c.moveTo(x + 13.5 * s, y - 12 * s); c.lineTo(x + 13.5 * s, y + 14 * s); c.stroke(); c.restore();
}
/** A mini envelope outline, dashed, filled in by k. */
function zpIconEnvelope(c, x, y, s = 1, a = 1, k = 0) {
  const w = 52 * s, h = 36 * s;
  if (k > 0) zpPaper(c, x, y, w, h, { lift: 2, a: a * k, r: 1.5 }, (g) => { g.strokeStyle = 'rgba(120,112,92,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, 0); g.lineTo(w / 2, -h / 2); g.stroke(); });
  c.save(); c.globalAlpha *= a * (1 - k * .8); c.strokeStyle = ZP.ink; c.lineWidth = 1.4; c.setLineDash([4, 3]); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.moveTo(x - w / 2, y - h / 2); c.lineTo(x, y); c.lineTo(x + w / 2, y - h / 2); c.stroke(); c.restore();
}
/** A tick box; k draws the amber tick in. */
function zpTickBox(c, x, y, k = 0, s = 1, a = 1) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = 'rgba(42,43,41,.7)'; c.lineWidth = 1.4; c.strokeRect(x - 9 * s, y - 9 * s, 18 * s, 18 * s); c.restore();
  if (k > 0) zpGlowLine(c, [[x - 7 * s, y], [x - 2 * s, y + 6 * s], [x + 10 * s, y - 10 * s]], { k, lw: 3.2 * s, a, glow: .6 });
}
/** A tick mark alone (an amber check), drawn on as far as k. */
function zpTick(c, x, y, k = 1, s = 1, a = 1) { if (k > 0) zpGlowLine(c, [[x - 8 * s, y], [x - 2 * s, y + 7 * s], [x + 11 * s, y - 10 * s]], { k, lw: 3.4 * s, a, glow: .7 }); }
/** A paper pin. */
function zpPin(c, x, y, a = 1) {
  c.save(); c.globalAlpha *= a; const px = zpPx(c); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 3 * px; c.shadowOffsetX = -1.5 * px; c.shadowOffsetY = 2 * px;
  const g = c.createRadialGradient(x - 2, y - 2, 1, x, y, 7); g.addColorStop(0, '#D9DCDD'); g.addColorStop(1, '#7E8487'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 6.5, 0, Math.PI * 2); c.fill(); c.restore();
}
/** The goal note, pinned top centre: ticks 0…3 (fractions tick in), fill the dashed envelope filled in; sc its scale. */
function zpGoal(c, o = {}) {
  const { x = 800, y = 140, a = 1, ticks = 0, fill = 0, sc = 1.25, rot = .012, drop = 0 } = o; if (a <= .003) return;
  const w = 360 * sc, h = 116 * sc, yy = y - drop;
  zpPaper(c, x, yy, w, h, { rot, lift: 5, a, col: '#ECE7D6' }, (g) => {
    const xs = [-112, 0, 112].map(v => v * sc);
    zpIconSlip(g, xs[0], -16 * sc, sc); zpIconStrip(g, xs[1], -16 * sc, sc); zpIconEnvelope(g, xs[2], -16 * sc, sc, 1, fill);
    xs.forEach((xx, i) => zpTickBox(g, xx, 34 * sc, clamp(ticks - i), sc));
  });
  c.save(); c.translate(x, yy); c.rotate(rot); zpPin(c, -w / 2 + 16 * sc, -h / 2 + 14 * sc, a); zpPin(c, w / 2 - 16 * sc, -h / 2 + 14 * sc, a); c.restore();
}

// ── machine things ──
/** A small paper file card with a name on it (.zip, .png, 70 KB…). */
function zpCard(c, x, y, w, h, text, o = {}) {
  const { size = 30, a = 1, rot = 0, lift = 5, col = ZP.paper, tape = 0, w8 = 400, sc = 1 } = o; if (a <= .003) return;
  zpPaper(c, x, y, w, h, { rot, lift, a, col, sc, r: 3 }, (g) => { if (text) zpText(g, text, 0, 2, { size, w: w8 }); if (o.draw) o.draw(g); });
  if (tape) { c.save(); c.globalAlpha *= a * clamp(tape); c.translate(x, y); c.rotate(rot); zpTape(c, 0, -h / 2 * sc, 70, 24, -.12, { seed: Math.round(x) }); c.restore(); }
}
/** A small amber phone: outline, screen inset and notch; its screen fills amber by k (from the bottom). */
function zpPhone(c, x, y, s, k, a = 1) {
  const w = 20 * s, h = 38 * s, rr = (g, x0, y0, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, ww, hh, r); else g.rect(x0, y0, ww, hh); };
  c.save(); c.globalAlpha *= a; c.strokeStyle = 'rgba(255,170,70,.8)'; c.lineWidth = 1.3; rr(c, x - w / 2, y - h / 2, w, h, 4 * s); c.stroke();
  const sx = x - w / 2 + 2.2 * s, sy = y - h / 2 + 3.2 * s, sw = w - 4.4 * s, sh = h - 6.4 * s;
  c.strokeStyle = 'rgba(255,170,70,.35)'; c.lineWidth = 1; rr(c, sx, sy, sw, sh, 1.6 * s); c.stroke();
  if (k > 0) { const fh = sh * clamp(k); c.fillStyle = 'rgba(255,160,50,.88)'; rr(c, sx, sy + sh - fh, sw, fh, 1.4 * s); c.fill(); }
  c.fillStyle = 'rgba(23,25,23,.9)'; rr(c, x - 3.2 * s, sy + .8 * s, 6.4 * s, 1.8 * s, .9 * s); c.fill();
  c.restore();
}
/** A halftone print of a picture asset (dots on cream), taped by its corners; o.k its slide in. */
function zpHalftoneDots(g, id, w, h, o = {}) {
  const lum = zpLum(id, o.cols || 128, o.rows || 96); if (!lum) { g.fillStyle = '#BDBBB2'; g.fillRect(-w / 2, -h / 2, w, h); return; }
  const { cols, rows, v } = lum, cw = w / cols, chh = h / rows, ink = o.ink || '#1F1F1E';
  g.fillStyle = ink;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let val = v[j * cols + i]; if (o.smooth) val = o.smooth(i, j, val);
    const r = Math.sqrt(clamp(1 - val)) * Math.min(cw, chh) * .62; if (r < .25) continue;
    g.beginPath(); g.arc(-w / 2 + (i + .5) * cw, -h / 2 + (j + .5) * chh, r, 0, Math.PI * 2); g.fill();
  }
}
/** A picture asset's brightness on a cols × rows grid (0 black … 1 white), cached; null until it has loaded. */
const __zpLum = new Map();
function zpLum(id, cols, rows) {
  const key = id + '|' + cols + 'x' + rows; if (__zpLum.has(key)) return __zpLum.get(key);
  const it = _asset(id); if (!it || !it.img) return null;
  const cv = _cv(cols, rows), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  const iw = it.img.width || it.img.naturalWidth, ih = it.img.height || it.img.naturalHeight, want = cols / rows, have = iw / ih;
  let sx = 0, sy = 0, sw = iw, sh = ih; if (have > want) { sw = ih * want; sx = (iw - sw) / 2; } else { sh = iw / want; sy = (ih - sh) / 2; }
  g.drawImage(it.img, sx, sy, sw, sh, 0, 0, cols, rows);
  const d = g.getImageData(0, 0, cols, rows).data, v = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) v[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
  const r = { cols, rows, v }; __zpLum.set(key, r); return r;
}
/** The lighthouse print: a cream halftone photo, w wide (4:3), taped by its corners. */
function zpPrint(c, x, y, w, o = {}) {
  const { a = 1, rot = 0, lift = 6, tape = 1, h = w * .75, id = 'zip-lighthouse', cols = 128, rows = 96, smooth = null, border = 18 } = o; if (a <= .003) return;
  zpPaper(c, x, y, w + border * 2, h + border * 2, { rot, lift, a, col: '#F1EEE4', r: 2 }, (g) => {
    g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); g.fillStyle = '#F4F1E7'; g.fillRect(-w / 2, -h / 2, w, h);
    zpHalftoneDots(g, id, w, h, { cols, rows, smooth }); if (o.over) o.over(g, w, h); g.restore();
  });
  if (tape > 0) { c.save(); c.globalAlpha *= a * clamp(tape); c.translate(x, y); c.rotate(rot); const W2 = w / 2 + border - 4, H2 = h / 2 + border - 4; [[-W2, -H2, .75], [W2, -H2, -.75], [-W2, H2, -.75], [W2, H2, .75]].forEach(([tx, ty, tr], i) => zpTape(c, tx, ty, 74, 26, tr, { seed: 20 + i })); c.restore(); }
}

// ── marks for the notes and the reading (review round 1: a bracket is a length, an arrow a distance, × a count) ──
/** A bracket over x0…x1 at y, its legs h down; amber (glowing) unless o.ink (a marker stroke); drawn as far as k. */
function zpBracket(c, x0, x1, y, o = {}) {
  const { h = 14, k = 1, a = 1, ink = false, lw = 3.2, col = ink ? '#262624' : ZP.amber } = o; if (k <= 0 || a <= 0) return;
  const pts = [[x0, y + h], [x0, y], [x1, y], [x1, y + h]];
  if (!ink) { zpGlowLine(c, pts, { k, lw, a, col, glow: o.glow ?? .8 }); return; }
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  const tot = Math.abs(h) * 2 + (x1 - x0); let left = tot * clamp(k); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < 4 && left > 0; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), f = Math.min(1, left / d); c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); left -= d; }
  c.stroke(); c.restore();
}
/** A note slip, written on one line as on references 4 and 5: "← 13" (go back) and a dimension line round the
 *  length, |— 5 —| (copy); kd / kl write each as said; sc shrinks it whole (the note costs two letters). */
function zpNote(c, x, y, dist, len, o = {}) {
  const { w = 390, h = 150, rot = -.045, lift = 6, a = 1, kd = 1, kl = 1, tape = 0, seed = 2, size = 58, sc = 1 } = o; if (a <= .003) return;
  const cut = (g, W, H) => { const P = [[-W / 2, -H / 2 + 3], [W / 2 - 4, -H / 2], [W / 2, H / 2 - 3], [-W / 2 + 3, H / 2]]; g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < 4; i++) g.lineTo(P[i][0] + zpN(i, seed) * 3, P[i][1] + zpN(i + 5, seed) * 3); g.closePath(); };
  zpPaper(c, x, y, w, h, { rot, lift, a, path: cut, col: o.col || ZP.paper, sc }, (g) => {
    if (kd > 0) zpHand(g, '← ' + dist, -w * .22, 2, size, { seed, k: kd });
    if (kl > 0) {
      const cx = o.cx ?? w * .27, half = o.half ?? w * .17, tw = o.gap ?? String(len).length * size * .5 + 22;
      zpSpan(g, cx - half, cx + half, 4, { ink: true, k: clamp(kl * 2), lw: size * .075, gap: tw, h: size * .62 });
      if (kl > .3) zpHand(g, String(len), cx, 2, size * .9, { seed: seed + 3, k: clamp((kl - .3) / .5) });
    }
  });
  if (tape > 0) { c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.rotate(rot); if (sc !== 1) c.scale(sc, sc); zpTape(c, -w / 2 + 10, -h / 2 + 10, 96, 36, -.7, { seed, a: clamp(tape * 2) }); if (tape > .5) zpTape(c, w / 2 - 12, h / 2 - 10, 96, 36, -.7, { seed: seed + 3, a: clamp(tape * 2 - 1) }); c.restore(); }
}
/** The reader: an amber pointer, its tip at (x, y), pointing down (or up if o.up); o.trail a streak behind it. */
function zpPointer(c, x, y, o = {}) {
  const { a = 1, s = 1, up = false, trail = null } = o; if (a <= .003) return;
  const d = up ? -1 : 1, w = 46 * s, hh = 50 * s;
  if (trail && trail.length > 1) zpGlowLine(c, trail, { lw: 5 * s, a: a * .5, glow: .9 });
  c.save(); c.globalAlpha *= a; const px = zpPx(c), dark = ZP.U ? ZP.U.zpDark.value : 0;
  c.shadowColor = 'rgba(30,26,20,.28)'; c.shadowBlur = 6 * px; c.shadowOffsetX = -3 * px; c.shadowOffsetY = 4 * px;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x - w / 2, y - d * hh); c.lineTo(x + w / 2, y - d * hh); c.closePath(); c.fillStyle = ZP.amber; c.fill();
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
  if (dark > .3) { c.shadowColor = 'rgba(255,150,40,.7)'; c.shadowBlur = 14 * px * dark; c.fill(); }
  c.strokeStyle = ZP.amberDeep; c.lineWidth = 1.6; c.stroke(); c.restore();
}
/** A dashed outline of a tile (a place for one). */
function zpTileGhost(c, x, y, o = {}) {
  const { a = 1, w = ZP_ROW.w, h = ZP_ROW.h, col = ZP.amberDeep, lw = 2.2 } = o; if (a <= .003) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([8, 6]); c.strokeRect(x - w / 2, y - h / 2, w, h); c.restore();
}
/** A small amber count mark (a dot over a tile counted). */
function zpDot(c, x, y, o = {}) { const { a = 1, r = 5 } = o; if (a <= .003) return; zpGlowLine(c, [[x - .5, y], [x + .5, y]], { lw: r * 2, a, glow: .7 }); }

/** A dimension line |—— label ——| from x0 to x1 at y (a length): amber unless o.ink; a gap of o.gap px in its middle
 *  for its label (amber text, size o.size, when o.label); drawn out from the middle as far as k. */
function zpSpan(c, x0, x1, y, o = {}) {
  const { k = 1, a = 1, ink = false, lw = 3.4, gap = 0, h = 22, label = null, size = 34 } = o; if (k <= 0 || a <= 0) return;
  const m = (x0 + x1) / 2, e = eout(clamp(k)), l0 = lerp(m - gap / 2, x0, e), r0 = lerp(m + gap / 2, x1, e);
  const segs = [[[m - gap / 2, y], [l0, y]], [[m + gap / 2, y], [r0, y]]], ends = k > .98 ? [[[x0, y - h / 2], [x0, y + h / 2]], [[x1, y - h / 2], [x1, y + h / 2]]] : [];
  if (ink) { c.save(); c.globalAlpha *= a; c.strokeStyle = '#262624'; c.lineWidth = lw; c.lineCap = 'round'; for (const sg of [...segs, ...ends]) { c.beginPath(); c.moveTo(sg[0][0], sg[0][1]); c.lineTo(sg[1][0], sg[1][1]); c.stroke(); } c.restore(); }
  else for (const sg of [...segs, ...ends]) zpGlowLine(c, sg, { lw, a, glow: .8 });
  if (label !== null) { const dk = ZP.U ? ZP.U.zpDark.value : 0; zpText(c, label, m, y + 1, { size, w: 600, col: dk > .5 ? ZP.amber : ZP.amberDeep, a: a * clamp(k * 3) }); }
}

// ── a real file: Hamlet on a long paper tape pulled from a fat roll (scenes 6, 10, 11) ──
// The text (Act 3, scene 1, lower-cased; a line break is a run of four spaces, as indentation in a text file). Its
// repeats are found for real (a greedy search back up to 1000 characters for the longest copy of 3 or more), so every
// arc on the tape points at a real earlier copy.
const ZP_HAMLET = ['to be or not to be that is the question:', "whether 'tis nobler in the mind to suffer", 'the slings and arrows of outrageous fortune,', 'or to take arms against a sea of troubles', 'and by opposing end them. to die: to sleep;', 'no more; and by a sleep to say we end', 'the heart-ache and the thousand natural shocks', "that flesh is heir to, 'tis a consummation", "devoutly to be wish'd. to die, to sleep;", "to sleep: perchance to dream: ay, there's the rub;", 'for in that sleep of death what dreams may come', 'when we have shuffled off this mortal coil,', "must give us pause: there's the respect", 'that makes calamity of so long life;', 'for who would bear the whips and scorns of time,', "the oppressor's wrong, the proud man's contumely,", "the pangs of despised love, the law's delay,", 'the insolence of office and the spurns', 'that patient merit of the unworthy takes,', 'when he himself might his quietus make', 'with a bare bodkin? who would fardels bear,', 'to grunt and sweat under a weary life,', 'but that the dread of something after death,', "the undiscover'd country from whose bourn", 'no traveller returns, puzzles the will', 'and makes us rather bear those ills we have', 'than fly to others that we know not of?', 'thus conscience does make cowards of us all;', 'and thus the native hue of resolution', "is sicklied o'er with the pale cast of thought,", 'and enterprises of great pith and moment', 'with this regard their currents turn awry,', 'and lose the name of action. soft you now!', 'the fair ophelia! nymph, in thy orisons', "be all my sins remember'd.", 'polonius.', 'what do you read, my lord?', 'hamlet.', 'words, words, words.', 'polonius.', 'what is the matter, my lord?', 'hamlet.', 'between who?', 'polonius.', 'i mean, the matter that you read, my lord.', 'hamlet.', 'slanders, sir: for the satirical rogue says here', 'that old men have grey beards, that their faces', 'are wrinkled, their eyes purging thick amber', 'and plum-tree gum, and that they have', 'a plentiful lack of wit, together with', 'most weak hams: all which, sir, though i most', 'powerfully and potently believe, yet i hold it', 'not honesty to have it thus set down.'].join('    ');
let __zpHam = null;
/** The tape's repeats: [{at, len, dist}] in reading order (the later copy at `at`, its earlier copy `dist` back). */
function zpHamlet() {
  if (__zpHam) return __zpHam;
  const s = ZP_HAMLET, out = [], last = new Map();
  for (let i = 0; i < s.length;) {
    let best = 0, bd = 0;
    for (let j = Math.max(0, i - 1000); j < i; j++) { let l = 0; while (i + l < s.length && s[j + l] === s[i + l] && l < 258) l++; if (l > best || (l === best && l > 0 && i - j < bd)) { best = l; bd = i - j; } }
    if (best >= 3) { out.push({ at: i, len: best, dist: bd }); i += best; } else i++;
  }
  const find = (w, from = 0) => s.indexOf(w, from);
  // the three held examples, all in one view: "the" (the matter … the matter), "my lord" (… my lord? … my lord.), spaces
  const the1 = find('the matter'), the2 = find('the matter', the1 + 1), lord1 = find('my lord', the1), lord2 = find('my lord', lord1 + 1);
  const sp2 = s.lastIndexOf('    ', the2), sp1 = s.lastIndexOf('    ', sp2 - 1);
  __zpHam = { s, reps: out, the1, the2, lord1, lord2, sp1, sp2 };
  return __zpHam;
}
/** The roll the tape comes from: a fat paper roll lying across the tape at (x, y), radius r, as wide as the tape (its
 *  curve shaded across it, its shadow long to the lower left). */
function zpRoll(c, x, y, r, o = {}) {
  const { a = 1, wide = 124 } = o; if (a <= .003) return;
  zpPaper(c, x, y, r * 2, wide + 8, { lift: r * .75, a, col: '#E2DAC4', r: 5, grain: .05 }, (g) => {
    const lg = g.createLinearGradient(-r, 0, r, 0);
    lg.addColorStop(0, 'rgba(40,34,24,.42)'); lg.addColorStop(.22, 'rgba(40,34,24,.10)'); lg.addColorStop(.6, 'rgba(255,255,255,.22)'); lg.addColorStop(.82, 'rgba(255,255,255,.08)'); lg.addColorStop(1, 'rgba(40,34,24,.38)');
    g.fillStyle = lg; g.fillRect(-r, -wide, r * 2, wide * 2);
    // the wound edges of the paper at the roll's two ends
    g.strokeStyle = 'rgba(110,100,80,.35)'; g.lineWidth = 1; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-r * .92, e * (wide / 2 + 2 - i * 2.2)); g.lineTo(r * .92, e * (wide / 2 + 2 - i * 2.2)); g.stroke(); }
  });
}
/**
 * The Hamlet tape across the frame at y: its text pulled left so that character `from` sits at x0 + 12; the tape ends
 * at xEnd (it leaves the roll there); its free end at x0 − from·cw. o.boxes [[i0, i1], …] boxed in amber.
 */
function zpHamTape(c, from, y, o = {}) {
  const { x0 = 150, xEnd = 1400, h = 108, a = 1, size = 16, boxes = [], boxK = 1, left = null } = o; if (a <= .003) return;
  const H = zpHamlet(), cw = zpTextW(c, 'm', size), free = left ?? (x0 - from * cw);
  const xL = Math.max(-60, free), w = xEnd - xL; if (w <= 2) return { cw };
  zpPaper(c, xL + w / 2, y, w, h, { lift: 3, a, col: '#F0ECDF', r: 1.5 }, (g) => {
    const ox = -w / 2 + (x0 + 12 - xL) - from * cw;
    const i0 = Math.max(0, Math.floor((xL - (x0 + 12 - from * cw)) / cw) - 1), i1 = Math.min(H.s.length, Math.ceil((xEnd - (x0 + 12 - from * cw)) / cw) + 1);
    for (const [b0, b1, al] of boxes) { if (b1 < i0 || b0 > i1) continue; g.save(); g.globalAlpha *= (al ?? 1) * boxK; g.fillStyle = 'rgba(243,162,58,.32)'; g.fillRect(ox + b0 * cw - 3, -h * .3, (b1 - b0) * cw + 6, h * .6); g.strokeStyle = ZP.amberDeep; g.lineWidth = 2.2; g.strokeRect(ox + b0 * cw - 3, -h * .3, (b1 - b0) * cw + 6, h * .6); g.restore(); }
    g.font = zpMono(size, 500); g.textBaseline = 'middle'; g.textAlign = 'left';
    for (let i = i0; i < i1; i++) { const ch = H.s[i]; if (ch === ' ') { g.fillStyle = 'rgba(42,43,41,.22)'; g.fillText('_', ox + i * cw, 0); } else { g.fillStyle = ZP.ink; g.fillText(ch, ox + i * cw, 1); } }
    // fine rules along the tape's edges, as on ticker tape
    g.strokeStyle = 'rgba(120,112,92,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2, -h / 2 + 7); g.lineTo(w / 2, -h / 2 + 7); g.moveTo(-w / 2, h / 2 - 7); g.lineTo(w / 2, h / 2 - 7); g.stroke();
  });
  return { cw };
}
/** The tape's arcs: every repeat found so far (its later copy before character `read`), from the later copy back to the
 *  earlier, above and below the tape in turn; thin, except the ones in o.bold. */
function zpHamArcs(c, from, read, y, o = {}) {
  const { x0 = 150, size = 16, a = 1, h = 108, maxH = 150, dim = 0, xMin = -80, xMax = 1420, n = Infinity } = o; if (a <= .003) return;
  const H = zpHamlet(), cw = zpTextW(c, 'm', size), X = (i) => x0 + 12 + (i - from) * cw;
  c.save(); c.lineCap = 'round';
  let shown = 0;
  for (let k = 0; k < H.reps.length; k++) {
    const r = H.reps[k]; if (r.at >= read) break; if (shown++ > n) break;
    const xs = X(r.at + r.len / 2), xd = X(r.at - r.dist + r.len / 2); if (xs > xMax || xd < xMin) continue;
    const up = k % 2 === 0, hh = Math.min(maxH, 14 + (xs - xd) * .3), yy = up ? y - h / 2 - 4 : y + h / 2 + 4, sgn = up ? -1 : 1;
    const fresh = clamp((read - r.at) / 14), al = a * (1 - dim * .75) * (.35 + .5 * clamp(1 - (read - r.at) / 900)) * fresh;
    c.globalAlpha = al; c.strokeStyle = ZP.amber; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(xs, yy); c.quadraticCurveTo((xs + xd) / 2, yy + sgn * hh * 2, xd, yy); c.stroke();
  }
  c.restore();
}

// ── bits (scenes 7–9, 11–13) ──
/** A bit square: a small paper square, s wide, with its digit (or blank); hi warms it amber; o.ring an amber outline. */
function zpBit(c, x, y, s, digit, o = {}) {
  const { a = 1, hi = 0, lift = 3, rot = 0, ring = 0, size = s * .7, da = 1 } = o; if (a <= .003) return;
  zpPaper(c, x, y, s * .9, s * .9, { lift, a, rot, r: 1.5, col: hi > 0 ? mixc(ZP.paper, '#F6C27A', hi * .6) : ZP.paper }, (g) => { if (digit !== null && digit !== undefined && digit !== '' && da > 0) zpText(g, digit, 0, 1, { size, a: da }); });
  if (ring > 0) zpGlowLine(c, [[x - s * .47, y - s * .47], [x + s * .47, y - s * .47], [x + s * .47, y + s * .47], [x - s * .47, y + s * .47], [x - s * .47, y - s * .47]], { lw: 2.6, a: a * ring, glow: .7 });
}
/** A row of bit squares from the left edge x0, pitch s; bits a string; o.digits false leaves them blank; o.k lays them down. */
function zpBits(c, x0, y, s, bits, o = {}) {
  const { a = 1, k = 1, digits = true, hi = 0, da = 1, ring = 0 } = o;
  for (let i = 0; i < bits.length; i++) { const kk = clamp(k * bits.length - i); if (kk <= 0) break; zpBit(c, x0 + (i + .5) * s, y - 14 * (1 - eout(kk)), s, digits ? bits[i] : '', { a: a * clamp(kk * 2), hi, da, ring, lift: 3 + 10 * (1 - eout(kk)) }); }
}
/** A small paper tag with typed text (a code book's line, a percentage), taped at its left end if o.tape. */
function zpTag(c, x, y, text, o = {}) {
  const { size = 30, a = 1, rot = -.03, col = ZP.paper, w8 = 500, pad = 18, tape = 0, ink = ZP.ink } = o; if (a <= .003) return;
  const w = zpTextW(c, text, size, w8) + pad * 2, h = size * 1.6;
  zpPaper(c, x, y, w, h, { rot, lift: 5, a, col, r: 2 }, (g) => zpText(g, text, 0, 1, { size, w: w8, col: ink }));
  if (tape) { c.save(); c.globalAlpha *= a * clamp(tape); c.translate(x, y); c.rotate(rot); zpTape(c, -w / 2 + 6, 0, 54, 22, 1.25, { seed: Math.round(x + y) }); c.restore(); }
  return w;
}
// ── letters by how often they come (scenes 7–9): e t o a z, as in Hamlet (o before a in Shakespeare) ──
const ZP_LET = { xs: [216, 508, 800, 1092, 1384], L: 'etoaz', n: [8, 6, 6, 5, 1], base: 696, pitch: 74, tw: 66, th: 70, size: 50, sy: 784, sq: 34 };
const ZP_BYTE = { e: '01100101', t: '01110100', o: '01101111', a: '01100001', z: '01111010' };
/** The letter stacks: their tiles fall (fall 0…1) a row at a time, so the columns grow together; o.dy moves them all. */
function zpStacks(c, fall, o = {}) {
  const { a = 1, dy = 0, xs = ZP_LET.xs, lift = 0, hi = null } = o, S = ZP_LET, tot = S.n.reduce((p, v) => p + v, 0); if (a <= .003) return;
  let k = 0;
  for (let j = 0; j < 8; j++) for (let s = 0; s < 5; s++) {
    if (j >= S.n[s]) continue; const kk = clamp((fall * tot - k * .8) / 3); k++; if (kk <= 0) continue; const e = eout(kk);
    zpTile(c, xs[s] + zpN(k, 3) * 2, S.base - j * S.pitch - 150 * (1 - e) + dy, S.L[s], { w: S.tw, h: S.th, size: S.size, a: a * clamp(kk * 3), lift: 4 + lift + 24 * (1 - e), rot: zpN(k, 9) * .03, hi: hi ? hi(s, j) : 0 });
  }
}
/** The short codes handed out by how common a letter is (prefix-free with S9's _ = 00 and b = 1010). */
const ZP_CODE = { e: '010', t: '011', o: '100', a: '1011', z: '1101001111' };
/** Eight dashed squares: the old price of a letter (s the square pitch, x0 the left edge). */
function zpBitGhosts(c, x0, y, s, n = 8, o = {}) {
  const { a = 1, k = 1 } = o; if (a <= .003 || k <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = 'rgba(42,43,41,.5)'; c.lineWidth = 1.5; c.setLineDash([4, 3]);
  const m = Math.ceil(clamp(k) * n); for (let j = 0; j < m; j++) c.strokeRect(x0 + j * s + s * .05, y - s * .45, s * .9, s * .9);
  c.restore();
}

// ── the Deflate machine (scenes 10, 11): the Hamlet tape pulled from its roll (right) through station 1 (repeats become
// notes) and station 2 (short codes), thinner after each; arcs flick back from station 1's mouth to earlier copies ──
const ZP_DEF = { y: 450, s1: 1130, s2: 650, sw: 270, sh: 250, rollX: 1462, hA: 108, hB: 80, hC: 56, size: 16 };
let __zpRepOf = null;
/** For every character of the tape, the long repeat (4 or more) it belongs to, or −1. */
function zpRepOf() {
  if (__zpRepOf) return __zpRepOf; const H = zpHamlet(), m = new Int32Array(H.s.length).fill(-1);
  H.reps.forEach((r, k) => { if (r.len >= 4) for (let i = r.at; i < r.at + r.len; i++) m[i] = k; }); return (__zpRepOf = m);
}
/** A station: a block of paper over the tape at (x, y), its icon on top (1 the note slip, 2 the cut strip). */
function zpStation(c, x, y, n, o = {}) {
  const { a = 1, drop = 0, glow = 0 } = o, w = ZP_DEF.sw, h = ZP_DEF.sh, yy = y - drop; if (a <= .003) return;
  zpPaper(c, x, yy, w, h, { lift: 16 + drop * .15, a, col: '#F2EEE2', r: 6 });
  if (n === 1) zpIconSlip(c, x, yy, 1.7, a); else zpIconStrip(c, x, yy, 2.1, a);
  if (glow > 0) { const X0 = x - w / 2 - 7, X1 = x + w / 2 + 7, Y0 = yy - h / 2 - 7, Y1 = yy + h / 2 + 7; zpGlowLine(c, [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0]], { lw: 3, a: a * glow, glow: 1 }); }
}
/** Tape B: the text with its long repeats turned into small amber notes, from xa to xb. */
function zpNoteTape(c, xa, xb, y, h, from, cw) {
  if (xb - xa < 2) return; const H = zpHamlet(), R = zpRepOf(), X = (i) => 162 + (i - from) * cw;
  zpPaper(c, (xa + xb) / 2, y, xb - xa, h, { lift: 3, col: '#F0ECDF', r: 1.5 }, (g) => {
    g.save(); g.translate(-(xa + xb) / 2, -y); g.beginPath(); g.rect(xa, y - h / 2, xb - xa, h); g.clip();
    const i0 = Math.max(0, Math.floor(from + (xa - 162) / cw) - 1), i1 = Math.min(H.s.length, Math.ceil(from + (xb - 162) / cw) + 1);
    g.font = zpMono(15, 500); g.textBaseline = 'middle'; g.textAlign = 'left'; let last = -2;
    for (let i = i0; i < i1; i++) {
      const k = R[i];
      if (k < 0) { const chh = H.s[i]; if (chh !== ' ') { g.fillStyle = ZP.ink; g.fillText(chh, X(i), y + 1); } continue; }
      if (k === last) continue; last = k; const r = H.reps[k], x0 = X(r.at) - 1, x1 = X(r.at + r.len) - 2;
      g.fillStyle = 'rgba(243,162,58,.28)'; g.strokeStyle = ZP.amberDeep; g.lineWidth = 1.6; g.beginPath(); if (g.roundRect) g.roundRect(x0, y - 13, x1 - x0, 26, 3); else g.rect(x0, y - 13, x1 - x0, 26); g.fill(); g.stroke();
      g.fillStyle = ZP.amberDeep; g.font = zpMono(14, 700); g.fillText('←', x0 + 3, y + 1); g.font = zpMono(15, 500);
    }
    g.strokeStyle = 'rgba(120,112,92,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xa, y - h / 2 + 6); g.lineTo(xb, y - h / 2 + 6); g.moveTo(xa, y + h / 2 - 6); g.lineTo(xb, y + h / 2 - 6); g.stroke();
    g.restore();
  });
}
/** Tape C: bits, from xa to xb, moving with the tape (px its travel); code by code, a faint tick between codes. */
function zpBitTape(c, xa, xb, y, h, px) {
  if (xb - xa < 2) return; const step = 8.4;
  zpPaper(c, (xa + xb) / 2, y, xb - xa, h, { lift: 2.5, col: '#EEEADC', r: 1.5 }, (g) => {
    g.save(); g.translate(-(xa + xb) / 2, -y); g.beginPath(); g.rect(xa, y - h / 2, xb - xa, h); g.clip();
    g.font = zpMono(13, 500); g.textBaseline = 'middle'; g.textAlign = 'center';
    const k0 = Math.floor((xa + px) / step) - 1, k1 = Math.ceil((xb + px) / step) + 1;
    for (let k = k0; k <= k1; k++) {
      const xx = k * step - px; g.fillStyle = ZP.ink; g.fillText(hash(k, 5) > .5 ? '1' : '0', xx, y - 2);
      if (hash(k, 11) < .27) { g.fillStyle = 'rgba(42,43,41,.35)'; g.fillRect(xx + step / 2 - .5, y + 10, 1, 8); }
    }
    g.restore();
  });
}
/**
 * The machine. o.lead the tape's free end (x: it is pulled left through the stations), o.flow its text (character at
 * x 162), o.arcs, o.g1 / o.g2 the stations' amber outlines, o.drop1 / o.drop2 / o.a1 / o.a2 the stations coming in,
 * o.rollIn the roll rolling in, o.a all of it.
 */
function zpDeflate(c, o = {}) {
  const D = ZP_DEF, { a = 1, lead = -80, flow = 0, arcs = 0, g1 = 0, g2 = 0, drop1 = 0, drop2 = 0, a1 = 1, a2 = 1, rollIn = 1, rollR = 46 } = o; if (a <= .003) return;
  const H = zpHamlet(), cw = zpTextW(c, 'm', D.size), y = D.y, x1L = D.s1 - D.sw / 2, x1R = D.s1 + D.sw / 2, x2L = D.s2 - D.sw / 2, x2R = D.s2 + D.sw / 2;
  const rx = D.rollX + 360 * (1 - eout(rollIn)), X = (i) => 162 + (i - flow) * cw;
  c.save(); c.globalAlpha *= a;
  if (rollIn > 0 && lead < rx - 50) {
    if (lead < x2L + 10) zpBitTape(c, Math.max(lead, -80), x2L + 10, y, D.hC, flow * cw);
    if (lead < x1L + 10) zpNoteTape(c, Math.max(lead, x2R - 10), x1L + 10, y, D.hB, flow, cw);
    zpHamTape(c, flow, y, { x0: 150, xEnd: rx - 50, size: D.size, left: Math.max(lead, x1R - 10) });
  }
  if (rollIn > 0) zpRoll(c, rx, y, rollR);
  // arcs, drawn on the desk under the stations: every long repeat (a note on tape B) flicks back from station 1's mouth
  // to its earlier copy, wherever that lies in view and not under a station
  if (arcs > 0 && lead < x1R) {
    const ia = flow + (x1R - 162) / cw, hid = (x) => (x > x2L - 8 && x < x2R + 8) || (x > x1L - 8 && x < x1R + 8);
    H.reps.forEach((r, k) => {
      if (r.at < ia - 70 || r.at > ia + 4 || r.len < 4) return; const xs = X(r.at + r.len / 2), xd = X(r.at - r.dist + r.len / 2); if (xd < -40 || xs - xd < 30 || hid(xd)) return;
      const al = arcs * clamp((r.at - (ia - 70)) / 70) * clamp((ia + 4 - r.at) / 4), up = k % 2 === 0, sg = up ? -1 : 1, hh = Math.min(up ? 150 : 105, 20 + (xs - xd) * .32), yy = y + sg * (D.hA / 2 + 4), pts = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24, q = 1 - t; pts.push([q * q * xs + 2 * q * t * (xs + xd) / 2 + t * t * xd, q * q * yy + 2 * q * t * (yy + sg * hh * 2) + t * t * yy]); }
      zpGlowLine(c, pts, { lw: 1.8, a: al, glow: .55 });
    });
  }
  if (o.under) o.under(c);
  zpStation(c, D.s2, y, 2, { a: a2, drop: drop2, glow: g2 }); zpStation(c, D.s1, y, 1, { a: a1, drop: drop1, glow: g1 });
  c.restore();
}
/** A file's bits as a square of cells (dark = 1), n × n, size px wide, centre (x, y): 'noise' (a zipped file) or
 *  'hamlet' (the text's own bytes, eight bits a character, three characters a row: its columns stripe). */
function zpBitSquare(c, x, y, size, src = 'noise', o = {}) {
  const { a = 1, n = src === 'noise' ? 32 : 24, lift = 10, k = 1, off = 0 } = o; if (a <= .003 || k <= 0) return;
  const S = size * k, cell = S / n, Hs = zpHamlet().s;
  zpPaper(c, x, y, S + 16 * k, S + 16 * k, { lift, a, col: '#F2EEE2', r: 3 }, (g) => {
    g.fillStyle = '#1E1F1D';
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      let bit;
      if (src === 'noise') bit = hash(r * 131 + q, 17) > .5;
      else { const code = Hs.charCodeAt(off + r * (n / 8) + Math.floor(q / 8)) || 32; bit = (code >> (7 - q % 8)) & 1; }
      if (bit) g.fillRect(-S / 2 + q * cell, -S / 2 + r * cell, cell + .4, cell + .4);
    }
  });
}
/** The four 2-bit patterns 00 01 10 11 as paper bars from x0 to x1 standing on yb, heights v[i] × hmax, grown by k. */
function zpPairBars(c, x0, x1, yb, hmax, v, o = {}) {
  const { k = 1, a = 1, hot = -1 } = o; if (a <= .003) return; const w = (x1 - x0) / 4;
  ['00', '01', '10', '11'].forEach((lab, i) => {
    const kk = eout(clamp(k * 1.6 - i * .2)), h = Math.max(2, hmax * v[i] * kk), cx = x0 + w * (i + .5);
    if (kk > 0) zpPaper(c, cx, yb - h / 2, w * .62, h, { lift: 5, a, r: 2, col: i === hot ? mixc(ZP.paper, '#F6C27A', .5) : ZP.paper });
    zpText(c, lab, cx, yb + 26, { size: 28, w: 500, a: a * clamp(k * 3), col: (ZP.U ? ZP.U.zpDark.value : 0) > .5 ? '#DDD6C4' : ZP.ink });
  });
}
/** How often each 2-bit pattern comes in Hamlet's bytes (its first 3000 characters, aligned pairs). */
let __zpPairs = null;
function zpHamletPairs() {
  if (__zpPairs) return __zpPairs; const s = zpHamlet().s, n = [0, 0, 0, 0];
  for (let i = 0; i < Math.min(3000, s.length); i++) { const b = s.charCodeAt(i); for (let j = 0; j < 4; j++) n[(b >> (6 - 2 * j)) & 3]++; }
  const m = Math.max(...n); return (__zpPairs = n.map(v => v / m));
}

// ── counting (scene 12): files as cards of bit squares, the shorter files as dashed slots ──
/** A file card: a paper card holding its bit squares (s the square pitch), centre (x, y). */
function zpBitCard(c, x, y, code, o = {}) {
  const { a = 1, rot = 0, lift = 5, s = 56, hi = 0 } = o; if (a <= .003) return; const w = Math.max(1, code.length) * s + 28, h = s + 20;
  zpPaper(c, x, y, w, h, { rot, lift, a, r: 3, col: '#EDE8D8' });
  c.save(); c.translate(x, y); c.rotate(rot); for (let j = 0; j < code.length; j++) zpBit(c, (j - (code.length - 1) / 2) * s, 0, s, code[j], { a, lift: 2, hi }); c.restore();
}
/** A slot for a shorter file: a dashed outline as wide as its code (an empty file is a sliver), its digits faint. */
function zpSlot(c, x0, y, code, o = {}) {
  const { a = 1, k = 1, digits = 1, s = 56, hot = 0 } = o; if (a <= .003 || k <= 0) return; const w = code.length ? code.length * s + 12 : 26, h = s + 14;
  c.save(); c.globalAlpha *= a * clamp(k * 2); c.strokeStyle = hot > 0 ? ZP.amberDeep : 'rgba(42,43,41,.55)'; c.lineWidth = 2; c.setLineDash([7, 5]);
  c.strokeRect(x0, y - h / 2, w * clamp(k), h); c.restore();
  for (let j = 0; j < code.length; j++) zpText(c, code[j], x0 + 6 + (j + .5) * s, y + 2, { size: 34, w: 500, a: a * .5 * clamp(digits * 3 - j * .5) });
  return w;
}
/** A taped paper square with an amber cross on it (strokes drawn on by k). */
function zpCross(c, x, y, s = 1, o = {}) {
  const { k = 1, a = 1, rot = .08, drop = 0 } = o; if (a <= .003 || k <= 0) return; const yy = y - drop;
  zpPaper(c, x, yy, 120 * s, 120 * s, { rot, lift: 6 + drop * .25, a: a * clamp(k * 4), r: 2 });
  c.save(); c.translate(x, yy); c.rotate(rot);
  zpGlowLine(c, [[-36 * s, -36 * s], [36 * s, 36 * s]], { k: clamp(k * 2 - .3), lw: 15 * s, a, glow: .5 });
  zpGlowLine(c, [[36 * s, -36 * s], [-36 * s, 36 * s]], { k: clamp(k * 2 - 1), lw: 15 * s, a, glow: .5 });
  c.globalAlpha *= a * clamp(k * 4); zpTape(c, -48 * s, -54 * s, 62, 24, -.55, { seed: 7 }); zpTape(c, 50 * s, 52 * s, 62, 24, -.55, { seed: 8 });
  c.restore();
}
