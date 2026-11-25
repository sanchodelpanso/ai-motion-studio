// hook: the magazine layer, numbered panels in the frame's empty space on the voice's words (written by scripts/v3-takes.mjs)
const PANELS = [
 {
  "kind": "dip",
  "about": "(creator 971) the die to the gates board: the frame eases into the boards' charcoal as the push ends, the camera switches under it, and eases back out over the board",
  "col": "#2e2f33",
  "t": [39.12, 39.47, 39.5, 39.9],
  "cues": [["what-it-reads", "all", 0, 2.07], ["what-it-reads", "all", 0, 2.42], ["what-it-reads", "all", 0, 2.45], ["what-it-reads", "all", 0, 2.85]]
 },
 {
  "kind": "iris",
  "at": [
   800,
   450
  ],
  "t": [31.8, 32.2, 32.32, 32.9],
  "cues": [
   ["what-it-reads", "on", 0, -0.1],
   ["what-it-reads", "off", 0, -0.12],
   ["what-it-reads", "off", 0, 0.1],
   ["what-it-reads", "in", 0, 0.1]
  ]
 },
 {
  "on": [
   "seven-languages",
   "seven",
   0,
   0.4
  ],
  "off": [
   "seven-languages",
   "Swift"
  ],
  "x": 60,
  "y": 54,
  "w": 600,
  "n": 1,
  "title": "Seven languages, one tap",
  "lines": [
   "four on the phone, three in a data centre"
  ]
 }
];

// The magazine layer, flat to the screen (creator, 2026-11-12: "2D drawings are always flat to the screen", "fonts are
// bad"): notes set as the Switch page sets them (a navy number disc, a condensed bold heading, a few words of copy in a
// light sans, one thin leader that leaves the block on the side of its target and ends in a small ring), and the
// stack as a flat drawing. Dark ink on the cream (creator, 2026-11-13: the anatomy page): its floors filled in that page's
// muted colours, outlined in ink; the accent only where something is happening.
const INK = '#26282c', SOFT = 'rgba(38,40,44,.74)', DISC = '#26282c', CREAM = '#f7f2e2', ACC = '#ff6a3d';
const HEAD = '"Roboto Condensed", "Archivo Variable", sans-serif', BODY = '"DM Sans Variable", "DM Sans", sans-serif';
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function k01(s, a, b) { return Math.min(1, Math.max(0, (s - a) / .45)) * Math.min(1, Math.max(0, (b - s) / .35)); }
function ease(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3); }
function disc(c, x, y, r, n) { c.fillStyle = DISC; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.font = '700 ' + Math.round(r * 1.25) + 'px ' + HEAD; c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + r * .06); c.textAlign = 'left'; }
function note(c, p, k, s, x) {
  const w = p.w || 520, R = 24, x0 = p.x + (p.n ? 2 * R + 16 : 0), tw = w - (x0 - p.x), ts = p.titleSize || 48, bs = p.size || 32;
  // laid out first, so the cream card (the anatomy page's text block) fits behind it: readable on any ground
  c.save();
  c.font = '700 ' + ts + 'px ' + HEAD; try { c.letterSpacing = (ts * .02) + 'px'; } catch (e) {}
  const heads = wrap(c, String(p.title || '').toUpperCase(), tw); let right = x0;
  for (const l of heads) right = Math.max(right, x0 + c.measureText(l).width);
  try { c.letterSpacing = '0px'; } catch (e) {}
  c.font = '400 ' + bs + 'px ' + BODY; const body = [];
  for (const line of p.lines || []) for (const l of wrap(c, line, tw)) { body.push(l); right = Math.max(right, x0 + c.measureText(l).width); }
  const yEnd = p.y + R + ts * .36 + heads.length * ts * 1.08 + bs * .25 + body.length * bs * 1.36 - bs * 1.0;
  c.restore();
  c.save(); c.globalAlpha = k; c.translate(0, (1 - ease(k)) * 8);
  const PX = 22, PY = 18;
  c.fillStyle = 'rgba(250,246,234,.96)'; c.beginPath(); c.roundRect(p.x - PX, p.y - PY, right - p.x + 2 * PX, yEnd - p.y + 2 * PY, 8); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  if (p.n) disc(c, p.x + R, p.y + R, R, p.n);
  c.font = '700 ' + ts + 'px ' + HEAD; c.fillStyle = INK; c.textBaseline = 'alphabetic';
  try { c.letterSpacing = (ts * .02) + 'px'; } catch (e) {}
  let y = p.y + R + ts * .36;
  for (const l of heads) { c.fillText(l, x0, y); y += ts * 1.08; }
  try { c.letterSpacing = '0px'; } catch (e) {}
  c.font = '400 ' + bs + 'px ' + BODY; c.fillStyle = SOFT; y += bs * .25;
  for (const l of body) { c.fillText(l, x0, y); y += bs * 1.36; }
  // the leader waits for its moment (p.leadOn: the camera there), then leaves the card on its target's side
  const lk = p.leadOn ? Math.min(1, Math.max(0, (s - cueT(x, p.leadOn, 1e9)) / .4)) : (k - .5) / .4;
  if (p.lead && lk > 0) {
    const [tx, ty] = p.lead, f = Math.min(1, lk);
    let sx, sy;
    if (tx > right + PX) { sx = right + PX; sy = p.y + R; } else if (tx < p.x - PX) { sx = p.x - PX; sy = p.y + R; } else { sx = p.n ? p.x + R : x0; sy = yEnd + PY; }
    const ex = sx + (tx - sx) * f, ey = sy + (ty - sy) * f;
    // a thin cream halo under the ink line and its dot, so it reads on the dark die as on the paper
    c.lineCap = 'round'; c.strokeStyle = CREAM; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    if (f >= 1) { c.fillStyle = CREAM; c.beginPath(); c.arc(tx, ty, 7.5, 0, Math.PI * 2); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(tx, ty, 5, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}
// the stack, flat to the screen (creator, 2026-11-13: "boring", "remove this text"): no heading. The chip at its foot,
// eight floors stacked on it like the anatomy page's blocks (filled in its muted colours, inked), a spine through their
// middles; each floor drops in with a small bounce (p.drawOn over p.drawDur), then shows its languages (p.nameOn): a
// single language as its logo and name, a family as its logos in a row. On p.sweepOn your like climbs the spine from the
// chip, each floor lighting as it passes; the GPU's tall card beside them.
const FLOORS = [[['MACHINE CODE', '']], [['ASSEMBLY', '']], [['C', 'c-logo-2']], [['C++', 'c-logo'], ['RUST', 'rust-logo']], [['JAVA', 'java-logo'], ['C#', 'net-logo'], ['KOTLIN', 'kotlin-logo'], ['GO', 'go-logo'], ['SWIFT', 'swift-logo']], [['JAVASCRIPT', 'javascript-logo'], ['TYPESCRIPT', 'typescript-logo']], [['PYTHON', 'python-logo']], [['SQL', 'sql-logo']]];
// the anatomy page's floor colours, darkest at the chip, lightest furthest from it; the GPU's card a cool grey
const FILLS = ['#4f5254', '#5c6268', '#7088a0', '#a76557', '#98a088', '#b4b48e', '#d1c6a6', '#e7dfc8'], GPU_FILL = '#8e979e';
function onFill(hex) { const n = parseInt(hex.slice(1), 16), l = (.2126 * (n >> 16) + .7152 * ((n >> 8) & 255) + .0722 * (n & 255)) / 255; return l > .45 ? INK : CREAM; }
function backOut(k) { const e = Math.max(0, Math.min(1, k)), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); }
function badge(c, id, x, y, h) { if (!id || typeof logo !== 'function') return 0; const w = h * (id === 'go-logo' ? 1.6 : 1); try { logo(c, id, x, y, w, h); } catch (e) { return 0; } return w; }
function stack(c, p, k, s, x) {
  const t = (cue, fb) => cueT(x, cue, fb), dr = Math.max(0, Math.min(10, (s - t(p.drawOn, 0)) / (p.drawDur || 3) * 10)), nm = Math.max(0, Math.min(10, (s - t(p.nameOn, 1e9)) / (p.nameDur || 1.4) * 10));
  const W = p.w || 420, H = p.h || 560, gw = W * .12, cw = W - gw - 18, GAP = 12, fh = (H - 7 * GAP) / 8, X0 = p.x + 40, Y1 = p.y + H, mid = X0 + cw / 2;
  const sw = p.sweepOn ? (s - t(p.sweepOn, 1e9)) / (p.sweepDur || 2) : -1;
  c.save(); c.globalAlpha = k; c.lineJoin = 'round';
  // the chip at the foot: a dark package with its pins, the spine leaving its top
  const chA = Math.min(1, dr * 2), cy = Y1 + 40;
  if (chA > 0) {
    c.globalAlpha = k * chA;
    c.fillStyle = '#c9ccc9'; c.strokeStyle = INK; c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.roundRect(mid - 99 + i * 17, cy - 30, 8, 60, 2); c.fill(); c.stroke(); }
    c.fillStyle = '#3a4044'; c.beginPath(); c.roundRect(mid - 112, cy - 22, 224, 44, 6); c.fill(); c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#566065'; c.beginPath(); c.roundRect(mid - 44, cy - 12, 88, 24, 4); c.fill();
    c.fillStyle = '#2a2f32'; c.beginPath(); c.arc(mid - 96, cy - 10, 4, 0, Math.PI * 2); c.fill();
  }
  // the spine: one ink line up the middle, drawn as the floors arrive
  const top = Y1 - Math.min(8, dr) / 8 * H;
  c.globalAlpha = k; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(mid, cy - 14); c.lineTo(mid, top); c.stroke();
  // your like climbing it (a bright run with a glow), lighting each floor it passes
  const yLike = Y1 - Math.max(0, Math.min(1, sw)) * (H + 20) + 20;
  if (sw > 0 && sw < 1.15) { c.save(); c.shadowColor = ACC; c.shadowBlur = 18; c.strokeStyle = ACC; c.lineWidth = 6; c.beginPath(); c.moveTo(mid, Math.min(cy - 14, yLike + 70)); c.lineTo(mid, yLike); c.stroke(); c.fillStyle = '#fff1ea'; c.beginPath(); c.arc(mid, yLike, 6, 0, Math.PI * 2); c.fill(); c.restore(); }
  FLOORS.forEach((langs, i) => {
    const a = Math.max(0, Math.min(1, dr - i)); if (a <= 0) return;
    const by = Y1 - (i + 1) * fh - i * GAP - (1 - backOut(a)) * 46, fill = FILLS[i];
    const hot = sw > 0 && yLike <= by + fh && sw < 1.15 + i * 0;
    c.globalAlpha = k * Math.min(1, a * 2);
    c.fillStyle = fill; c.beginPath(); c.roundRect(X0, by, cw, fh, 5); c.fill();
    c.strokeStyle = hot ? ACC : INK; c.lineWidth = hot ? 4 : 2; c.stroke();
    if (nm > i) {
      c.globalAlpha = k * Math.min(1, nm - i);
      const ink2 = onFill(fill), lh = fh * .5, ty = by + fh / 2;
      c.font = '700 ' + Math.round(fh * .4) + 'px ' + HEAD; c.textBaseline = 'middle'; c.fillStyle = ink2;
      try { c.letterSpacing = '1px'; } catch (e) {}
      if (langs.length === 1) {
        const [name, id] = langs[0], tw = c.measureText(name).width, lw = id ? lh * (id === 'go-logo' ? 1.6 : 1) + 12 : 0, x0 = mid - (tw + lw) / 2;
        if (id) badge(c, id, x0, ty - lh / 2, lh);
        c.fillText(name, x0 + lw, ty + 1);
      } else {
        // a family: its logos in a row, each over a small name
        const n = langs.length, slot = cw / n, sh = fh * .44;
        langs.forEach(([name, id], j) => {
          const cx = X0 + slot * (j + .5), lw = sh * (id === 'go-logo' ? 1.6 : 1);
          badge(c, id, cx - lw / 2, by + fh * .1, sh);
          c.font = '700 ' + Math.round(fh * .24) + 'px ' + HEAD; c.textAlign = 'center'; c.fillText(name, cx, by + fh * .78); c.textAlign = 'left';
        });
      }
      try { c.letterSpacing = '0px'; } catch (e) {}
    }
  });
  // the GPU's tall card beside the column, in once the floors are in
  const ga = Math.max(0, Math.min(1, dr - 8)); 
  if (ga > 0) {
    const bx = X0 + cw + 18, byT = Y1 - H; c.globalAlpha = k * ga;
    c.fillStyle = GPU_FILL; c.beginPath(); c.roundRect(bx, byT, gw, H, 5); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(bx + gw / 2, byT + H / 2); c.rotate(-Math.PI / 2); c.font = '700 30px ' + HEAD; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (e) {} c.fillText('GPU', 0, 1); c.restore();
  }
  // the scale: an arrow up the left side, the higher the further from the chip
  if (dr >= 10) {
    const xa = p.x + 8; c.globalAlpha = k;
    c.strokeStyle = SOFT; c.lineWidth = 2; c.beginPath(); c.moveTo(xa, Y1); c.lineTo(xa, Y1 - H + 12); c.stroke();
    c.fillStyle = SOFT; c.beginPath(); c.moveTo(xa, Y1 - H); c.lineTo(xa - 6, Y1 - H + 13); c.lineTo(xa + 6, Y1 - H + 13); c.closePath(); c.fill();
    c.save(); c.translate(xa - 12, Y1 - H / 2); c.rotate(-Math.PI / 2); c.font = '500 22px ' + BODY; c.fillStyle = SOFT; c.textAlign = 'center'; c.fillText('further from the chip', 0, 0); c.restore();
  }
  c.restore();
}
// the ALU as a blueprint sheet on the cream page (creator, 2026-11-13: "once we land on the ALU schematic, pure flat
// view with cream background", their blueprint-card reference): the camera has turned square-on to Core 1, and the
// frame becomes the page, the die's view drawing in to a blue sheet with a fine grid, white drawing, a title block.
// The schematic plays p.tracks (path 0 → 3: switches → A and B → the operation → RESULT; a, b, res; op 0 add, 1
// subtract; pat 0 → 1 two switches flipping), the open path in the accent with a glow.
function track(list, s, step) {
  let prev = list[0];
  for (const q of list) { if (q[0] > s) { if (step || !prev) return prev ? prev[1] : q[1]; const f = (s - prev[0]) / Math.max(1e-6, q[0] - prev[0]); return prev[1] + (q[1] - prev[1]) * Math.max(0, Math.min(1, f)); } prev = q; }
  return prev ? prev[1] : 0;
}
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function polyPart(c, pts, f) {
  const L = polyLen(pts) * Math.max(0, Math.min(1, f)); let acc = 0; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + l >= L) { const g = (L - acc) / Math.max(1e-6, l); c.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * g, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * g); break; } c.lineTo(pts[i][0], pts[i][1]); acc += l; }
  c.stroke();
}
// the way into the core and back out (creator, 2026-11-13: no blueprint sheet on blue): the cream of the paper opens
// from a point of the frame as a circle until it is the whole frame, holds, then clears to show what is under it (the
// cascade on the cream paper); out: the cream comes back over the frame, then closes into the point. Times on the take's
// clock: t = [start, covered, clearing, clear]; out: true runs it the other way (cover by fading, uncover by closing).
const PAGE = '#ece5d1';
function iris(c, p, s) {
  const [t0, t1, t2, t3] = p.t, [px, py] = p.at || [800, 450], R = Math.hypot(Math.max(px, 1600 - px), Math.max(py, 900 - py)) + 4;
  if (s < t0 || s > t3) return;
  c.save(); c.fillStyle = PAGE;
  const grow = (k) => { const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; c.beginPath(); c.arc(px, py, Math.max(.5, R * e), 0, Math.PI * 2); c.fill(); };
  if (!p.out) {
    if (s < t1) grow((s - t0) / Math.max(1e-3, t1 - t0));
    else { c.globalAlpha = s < t2 ? 1 : 1 - ease((s - t2) / Math.max(1e-3, t3 - t2)); c.fillRect(0, 0, 1600, 900); }
  } else {
    // out as in (creator, comment 197): the cream opens from the point as a circle, never a fade, holds, then closes into it
    if (s < t1) grow((s - t0) / Math.max(1e-3, t1 - t0));
    else if (s < t2) c.fillRect(0, 0, 1600, 900);
    else grow(1 - (s - t2) / Math.max(1e-3, t3 - t2));
  }
  c.restore();
}
// dip: a fill of one colour over the frame, easing in over [t0, t1], held to t2, easing out to t3 (a cut hidden in it)
function dip(c, p, s) {
  const [t0, t1, t2, t3] = p.t; if (s < t0 || s > t3) return;
  const k = s < t1 ? (s - t0) / Math.max(1e-3, t1 - t0) : s < t2 ? 1 : 1 - (s - t2) / Math.max(1e-3, t3 - t2), e = k * k * (3 - 2 * Math.max(0, Math.min(1, k)));
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, e)); c.fillStyle = p.col || '#2e2f33'; c.fillRect(0, 0, 1600, 900); c.restore();
}
function cueT(x, cue, fallback) { if (cue === null || cue === undefined) return fallback; if (typeof cue === 'number') return cue; const t = x.word(cue[0], cue[1], cue[2] || 0); return (isFinite(t) ? t : fallback) + (cue[3] || 0); }
function draw(c, s, d, x) {
  for (const p of PANELS) {
    if (p.kind === 'iris') { iris(c, p.cues ? { ...p, t: p.cues.map((q, i) => cueT(x, q, p.t[i])) } : p, s); continue; }
    if (p.kind === 'dip') { dip(c, p.cues ? { ...p, t: p.cues.map((q, i) => cueT(x, q, p.t[i])) } : p, s); continue; }
    const a = cueT(x, p.on, 0), b = cueT(x, p.off, d + 1), k = k01(s, a, b);
    if (k <= 0) continue;
    // no heading panels anywhere in the video (creator, comment 189): only the stack drawing is drawn here
    if (p.kind === 'stack') stack(c, p, k, s, x);
  }
}
