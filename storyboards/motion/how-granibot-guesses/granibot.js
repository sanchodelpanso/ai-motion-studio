// ref: 1 x 16.5–25, y 11.5–33
// Granibot as traced from the creator's picture (the vector "granibot"), sitting: he pops up from his base, waves with
// the arm he holds up, gives a thumbs-up with the other, and his face screen fills with swirls (dizzy) or clue shapes
// (clues) drawn over the traced face, turning with his head. On his wheels he is drawn as before (drawnDraw, below).
function draw(c, p, ch, x) {
  if ((p.mode || 'sit') !== 'sit') return drawnDraw(c, p, ch, x);
  const k = ch.in ?? 1;
  if (!(k > 0)) return;
  const [, by, bw, bh] = x.box || [-95, -97.5, 190, 195], foot = by + bh, t = ch.t || 0;
  const wave = ch.wave || 0, dizzy = ch.dizzy || 0, clues = ch.clues || 0, thumbs = ch.thumbs || 0, e = lerp(.35, 1, bout(clamp(k)));
  c.save();
  c.globalAlpha *= clamp(k * 3);
  c.translate(0, foot); c.scale(e, e); c.translate(0, -foot);
  groundShadow(c, 0, foot - 4, bw * .6, bw * .11);
  const r = vec(c, 'granibot', 0, foot, bh * 1.05, { anchor: 'bottom', pose: { armL: wave * (Math.sin(t * 7) * .35 - .15), armR: -thumbs * 1.2, head: dizzy * Math.sin(t * 5) * .08 } });
  const show = Math.max(dizzy, clues);
  if (r && show > 0) {
    // the screen: x 27–70 %, y 13–41 % of him, on his head (its joint at 55 %, 46 %)
    const hd = r.parts.head, sw = r.w * .41, sh = r.h * .26;
    c.save(); c.translate(hd.x, hd.y); c.rotate(hd.a); c.translate((.485 - .55) * r.w, (.27 - .46) * r.h);
    c.globalAlpha *= clamp(show * 2);
    c.fillStyle = '#050505'; c.beginPath(); c.roundRect(-sw / 2, -sh / 2, sw, sh, sh * .2); c.fill();
    c.lineCap = 'round'; c.lineWidth = sh * .07;
    if (dizzy >= clues) {
      c.strokeStyle = P.glow;
      for (const sx of [-1, 1]) {
        c.beginPath();
        for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 5 + t * 6 * sx, q = sh * .2 * i / 40; i ? c.lineTo(sx * sw * .2 + Math.cos(a) * q, -sh * .06 + Math.sin(a) * q) : c.moveTo(sx * sw * .2, -sh * .06); }
        c.stroke();
      }
    } else {
      c.strokeStyle = P.clue; c.lineWidth = sh * .05;
      c.strokeRect(-sw * .36, -sh * .2, sh * .3, sh * .3);
      c.beginPath(); c.moveTo(-sw * .05, sh * .1); c.lineTo(sw * .05, -sh * .2); c.lineTo(sw * .15, sh * .1); c.closePath(); c.stroke();
      c.beginPath(); c.arc(sw * .3, -sh * .05, sh * .15, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.clue; c.font = FM(sh * .14, 500); c.textAlign = 'center'; c.fillText('1011 0110 1101', 0, sh * .36);
    }
    c.restore();
  }
  c.restore();
}

// ---- drawn as before: on his wheels ----
function _n(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

// Recolours the glowing clue marks on the face screen to cyan (P.clue),
// keeping the screen dark: a 'hue' blend clipped to the screen only.
function _clueTint(c, r, mode, w) {
  if (w <= 0.001) return;
  const col = (typeof P !== 'undefined' && P && P.clue) ? P.clue : '#6fd6ee';
  // screen centre: from the returned head when it is plausible, else the known rest place
  let hx = 0, hy = mode === 'wheels' ? -45 : -35;
  if (r && r.head) {
    const h = r.head;
    const rx = Array.isArray(h) ? h[0] : h.x;
    const ry = Array.isArray(h) ? h[1] : h.y;
    if (typeof rx === 'number' && typeof ry === 'number' &&
        Math.abs(rx) < 40 && ry > -95 && ry < 5) { hx = rx; hy = ry; }
  }
  c.save();
  c.beginPath();
  rr(c, hx - 38, hy - 27, 76, 54, 16);
  c.clip();
  c.globalCompositeOperation = 'hue';
  c.globalAlpha *= clamp(w, 0, 1);
  c.fillStyle = col;
  c.fillRect(hx - 40, hy - 29, 80, 58);
  c.restore();
}

// Soft picture-book finish: every solid part the look's helper fills gets a shade side away from
// a warm light at the upper left and a soft highlight; thick limb strokes get the same; outlines thin.
function _shadeCtx(c, opt) {
  if (!c || typeof c.getTransform !== 'function' || typeof Proxy === 'undefined') return c;
  opt = opt || {};
  const maxW = opt.maxW || 1e9;
  let rec = [], filled = false, inkW = 0;
  function parse(col) {
    if (typeof col !== 'string') return null;
    col = col.trim();
    if (col[0] === '#') {
      let h = col.slice(1);
      if (h.length === 3 || h.length === 4) h = h.split('').map(function (q) { return q + q; }).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      const n = parseInt(h.slice(0, 6), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
    }
    const m = col.match(/^rgba?\(([^)]+)\)$/i);
    if (!m) return null;
    const v = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    return v.length < 3 ? null : [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  }
  const lumOf = function (q) { return (0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]) / 255; };
  const dark = function (q) { return Math.round(q[0] * 0.66) + ',' + Math.round(q[1] * 0.5) + ',' + Math.round(q[2] * 0.52); };
  function box() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    function add(m, x, y) {
      const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f;
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    function sq(m, x, y, rx, ry) { add(m, x - rx, y - ry); add(m, x + rx, y - ry); add(m, x - rx, y + ry); add(m, x + rx, y + ry); }
    for (let i = 0; i < rec.length; i++) {
      const n = rec[i][0], a = rec[i][1], m = rec[i][2];
      if (n === 'arc') sq(m, a[0], a[1], a[2], a[2]);
      else if (n === 'ellipse') { const r = Math.max(a[2], a[3]); sq(m, a[0], a[1], r, r); }
      else if (n === 'rect' || n === 'roundRect') { add(m, a[0], a[1]); add(m, a[0] + a[2], a[1] + a[3]); add(m, a[0] + a[2], a[1]); add(m, a[0], a[1] + a[3]); }
      else for (let j = 0; j + 1 < a.length; j += 2) add(m, a[j], a[j + 1]);
    }
    return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }
  function plain() { return c.globalCompositeOperation === 'source-over' && !(c.shadowBlur > 0); }
  function shadeFill(rule) {
    return; // the look shades every form now (v2): no second shading here
    if (!plain()) return;
    const q = parse(c.fillStyle);
    if (!q || q[3] < 0.95) return;
    const b = box();
    if (!b || b[2] < 4 || b[3] < 4 || b[2] > maxW) return;
    const L = lumOf(q), dk = dark(q);
    const sa = L > 0.85 ? 0.42 : 0.72;
    const ha = L < 0.25 ? 0.13 : (L > 0.85 ? 0.3 : 0.5);
    c.save();
    if (rule) c.clip(rule); else c.clip();
    c.setTransform(b[2], 0, 0, b[3], b[0], b[1]);
    let g = c.createRadialGradient(0.3, 0.24, 0, 0.3, 0.24, 1.05);
    g.addColorStop(0, 'rgba(' + dk + ',0)');
    g.addColorStop(0.24, 'rgba(' + dk + ',0)');
    g.addColorStop(0.55, 'rgba(' + dk + ',' + (sa * 0.45) + ')');
    g.addColorStop(0.82, 'rgba(' + dk + ',' + sa + ')');
    g.addColorStop(1, 'rgba(' + dk + ',' + sa + ')');
    c.fillStyle = g;
    c.fillRect(-0.05, -0.05, 1.1, 1.1);
    g = c.createRadialGradient(0.36, 0.2, 0, 0.36, 0.2, 0.5);
    g.addColorStop(0, 'rgba(255,249,236,' + Math.min(0.75, ha * 1.25) + ')');
    g.addColorStop(0.45, 'rgba(255,249,236,' + (ha * 0.5) + ')');
    g.addColorStop(1, 'rgba(255,249,236,0)');
    c.fillStyle = g;
    c.fillRect(-0.05, -0.05, 1.1, 1.1);
    c.restore();
  }
  function replay(dx, dy) {
    c.beginPath();
    for (let i = 0; i < rec.length; i++) {
      const m = rec[i][2];
      c.setTransform(m.a, m.b, m.c, m.d, m.e + dx, m.f + dy);
      c[rec[i][0]].apply(c, rec[i][1]);
    }
  }
  function shadeStroke() {
    return; // the look shades every form now (v2): no second shading here
    if (!plain() || !rec.length) return;
    const q = parse(c.strokeStyle);
    if (!q || q[3] < 0.95) return;
    const m0 = c.getTransform();
    const lw = c.lineWidth, w = lw * Math.sqrt(Math.abs(m0.a * m0.d - m0.b * m0.c));
    if (w < 7) return;
    const dk = dark(q);
    c.save();
    replay(0.17 * w, 0.2 * w); c.setTransform(m0);
    c.lineWidth = lw * 0.42; c.strokeStyle = 'rgba(' + dk + ',0.5)'; c.stroke();
    replay(-0.15 * w, -0.18 * w); c.setTransform(m0);
    c.lineWidth = lw * 0.2; c.strokeStyle = 'rgba(255,249,236,0.32)'; c.stroke();
    replay(0, 0);
    c.restore();
  }
  const hooks = {
    beginPath: function () { rec = []; filled = false; inkW = 0; c.beginPath(); },
    fill: function () {
      const a = Array.prototype.slice.call(arguments);
      c.fill.apply(c, a);
      if (a.length && typeof a[0] !== 'string') return;
      shadeFill(a[0]);
      filled = true;
    },
    stroke: function () {
      if (arguments.length) return c.stroke.apply(c, arguments);
      const q = parse(c.strokeStyle);
      const w = c.lineWidth;
      if (q && q[3] >= 0.95 && lumOf(q) < 0.2) {
        if (filled) { c.lineWidth = w * 0.68; c.stroke(); c.lineWidth = w; }
        else { inkW = w; c.stroke(); }
        return;
      }
      if (inkW > w) { c.lineWidth = w + (inkW - w) * 0.32; c.stroke(); c.lineWidth = w; }
      else c.stroke();
      shadeStroke();
    }
  };
  ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect'].forEach(function (n) {
    hooks[n] = function () {
      const a = Array.prototype.slice.call(arguments);
      rec.push([n, a, c.getTransform()]);
      return c[n].apply(c, a);
    };
  });
  return new Proxy(c, {
    get: function (t, k) {
      if (Object.prototype.hasOwnProperty.call(hooks, k)) return hooks[k];
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    },
    set: function (t, k, v) { t[k] = v; return true; }
  });
}

// Granibot's limbs and chest as in the creator's picture: chunky segmented orange arms with dark grey
// gloved hands, rounded orange legs on dark grey feet, a green display on the chest panel and his name
// lettered above it. The look's granibot() draws the rest; this redraws those parts in their place, in order.
function _botCtx(S, o) {
  const pc = function (k, d) { return (typeof P !== 'undefined' && P && P[k]) ? String(P[k]).toLowerCase() : d; };
  const ROB = pc('robot', '#f7941d'), ROBHI = pc('robotHi', '#ffbf66'), ROBDK = pc('robotDk', '#cc6a10');
  const MET = pc('metal', '#5a5e74'), METHI = pc('metalHi', '#9ca1b8'), INK = pc('ink', '#2e2547');
  const SCR = pc('screen', '#1d1a2e'), GLOW = pc('glow', '#ffd43f');
  const GREEN = '#9fe08a', GREENDK = '#2f8a4a';
  const ROBOTS = [ROB, ROBHI, ROBDK];
  const LW = lineW(1);
  const sitting = o.mode !== 'wheels';
  const thumbs = o.arms === 'thumbs';
  let rec = [], pendInk = 0, pendCol = null, skipOutline = false, slotJust = false;
  let legQ = [];
  let arm = null, leg = null, torso = null, torsoM = null, torsoA = 1, panelTop = null;

  // his name across the chest above the panel, drawn last so nothing covers it
  function nameplate() {
    if (!torso || !torsoM) return;
    const top = torso.y0, pt = panelTop !== null && panelTop > top + 6 ? panelTop : top + 16;
    const gap = pt - top, size = clamp(gap * 0.7, 6, 11);
    S.save();
    S.setTransform(torsoM);
    S.globalAlpha = torsoA;
    S.font = FD(size, 800);
    S.textAlign = 'center';
    S.textBaseline = 'middle';
    S.fillStyle = INK;
    S.globalAlpha *= 0.82;
    S.fillText('GRANIBOT', (torso.x0 + torso.x1) / 2, top + gap * 0.54);
    S.restore();
  }
  function limbPart(pts) {
    const s = pts[0], h = pts[pts.length - 1];
    const e = pts.length > 2 ? pts[1] : [(s[0] + h[0]) / 2, (s[1] + h[1]) / 2];
    S.save();
    S.lineCap = 'round';
    S.lineJoin = 'round';
    if (sitting && s[1] > -60) {
      // a rounded orange leg coming toward us: a thigh under the body ending in a round knee
      // short orange legs sticking forward toward us, out from under the body, no knee ball
      // drawn last (legQ, in __finish), over the bottom of his body, so the thighs come toward us
      const sg = h[0] < s[0] ? -1 : 1;
      legQ.push({ m: S.getTransform(), a: S.globalAlpha, sg: sg });
      leg = { s: s, h: h, end: h, sg: sg };
    } else {
      // a chunky arm in two orange segments with dark grey joints
      // a short chunky orange tube, no ball joints; a hanging arm rests its hand on the rug beside him, clear of his feet
      const sgA = s[0] < 0 ? -1 : 1;
      const wDown = sitting ? clamp((h[1] - s[1] - 25) / 40, 0, 1) : 0;
      const e2 = [lerp(e[0], sgA * 52, wDown), lerp(e[1], -55, wDown)];
      const h2 = [lerp(h[0], sgA * 63, wDown), lerp(h[1], -30, wDown)];
      const d = Math.hypot(h2[0] - e2[0], h2[1] - e2[1]) || 1;
      const wr = [h2[0] - (h2[0] - e2[0]) / d * 6, h2[1] - (h2[1] - e2[1]) / d * 6];
      limb(S, [s, e2, wr], 25, ROB, LW);
      oval(S, s[0], s[1], 15, 15); inkFill(S, ROB, LW);
      arm = { s: s, e: e2, h: h2, h0: h };
    }
    S.restore();
  }
  function glove(a) {
    const h = a.h, e = a.e;
    const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
    S.save();
    S.translate(h[0], h[1]);
    S.rotate(ang);
    S.lineCap = 'round';
    S.lineJoin = 'round';
    if (thumbs && h[1] < a.s[1]) {
      const ux = -Math.sin(ang), uy = -Math.cos(ang);
      limb(S, [[ux * 4, uy * 4], [ux * 15, uy * 15]], 6.5, MET, LW);
      oval(S, 1, 0, 10.5, 9.5); inkFill(S, MET, LW);
    } else {
      for (let i = 0; i < 4; i++) {
        const q = -0.6 + i * 0.4, qx = Math.cos(q), qy = Math.sin(q);
        limb(S, [[qx * 4, qy * 4], [qx * 13, qy * 13]], 5, MET, LW);
      }
      const sg = h[0] * -Math.sin(ang) < 0 ? 1 : -1;
      limb(S, [[0, sg * 4], [4, sg * 11]], 5.2, MET, LW);
      oval(S, 1, 0, 8.5, 8); inkFill(S, MET, LW);
    }
    S.restore();
  }
  function foot(l) { /* drawn with the leg in drawLegs */ }
  function drawLegs() {
    legQ.forEach(function (q) {
      const sg = q.sg;
      S.save();
      S.setTransform(q.m);
      S.globalAlpha = q.a;
      S.lineCap = 'round';
      S.lineJoin = 'round';
      // short, stubby, foreshortened toward us from under the body
      limb(S, [[sg * 14, -18], [sg * 24, -6]], 30, ROB, LW);
      oval(S, sg * 29, 4, 19, 13); inkFill(S, MET, LW);
      oval(S, sg * 30, 6, 12, 7.5);
      S.globalAlpha *= 0.35;
      S.fillStyle = METHI;
      S.fill();
      S.restore();
    });
    legQ = [];
  }
  function bounds() {
    const xs = [], ys = [];
    rec.forEach(function (r) { if (r[0] === 'arcTo') { xs.push(r[1][0], r[1][2]); ys.push(r[1][1], r[1][3]); } });
    if (!xs.length) return null;
    return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
  }
  const hooks = {
    __finish: function () { drawLegs(); nameplate(); },
    beginPath: function () { rec = []; S.beginPath(); },
    fill: function () {
      if (arguments.length && typeof arguments[0] !== 'string') return S.fill.apply(S, arguments);
      const fs = String(S.fillStyle).toLowerCase();
      slotJust = false;
      if (fs === MET && rec.length === 1 && rec[0][0] === 'ellipse') {
        const a = rec[0][1];
        if (arm && Math.hypot(a[0] - arm.h0[0], a[1] - arm.h0[1]) < 6) { glove(arm); arm = null; skipOutline = true; return; }
        if (leg && Math.hypot(a[0] - leg.end[0], a[1] - leg.end[1]) < 14) { foot(leg); leg = null; skipOutline = true; return; }
      }
      const b = bounds();
      if (b) {
        if (!torso && fs === ROB && b.x1 - b.x0 > 60) { torso = b; torsoM = S.getTransform(); torsoA = S.globalAlpha; }
        else if (torso && panelTop === null && fs === ROBDK) panelTop = b.y0;
        else if (torso && fs === SCR && b.x1 - b.x0 < 50) {
          // the chest slot becomes a small green display
          S.fillStyle = GREEN;
          S.fill();
          if (typeof Path2D !== 'undefined') {
            const w = b.x1 - b.x0, hh = b.y1 - b.y0, q = new Path2D();
            q.moveTo(b.x0 + 3, b.y0 + hh * 0.36); q.lineTo(b.x0 + w * 0.55, b.y0 + hh * 0.36);
            q.moveTo(b.x0 + 3, b.y0 + hh * 0.68); q.lineTo(b.x0 + w * 0.35, b.y0 + hh * 0.68);
            S.save();
            S.strokeStyle = GREENDK;
            S.lineWidth = Math.max(1, hh * 0.14);
            S.lineCap = 'round';
            S.stroke(q);
            S.restore();
          }
          slotJust = true;
          return;
        }
      }
      return S.fill();
    },
    fillRect: function (x, y, w, h) {
      if (slotJust && String(S.fillStyle).toLowerCase() === GLOW) {
        const k = S.fillStyle;
        S.fillStyle = GREENDK;
        S.fillRect(x, y, w, h);
        S.fillStyle = k;
        return;
      }
      return S.fillRect(x, y, w, h);
    },
    stroke: function () {
      if (arguments.length) return S.stroke.apply(S, arguments);
      const ss = String(S.strokeStyle).toLowerCase(), w = S.lineWidth;
      if (skipOutline) { skipOutline = false; if (ss === INK) return; }
      const poly = rec.length >= 2 && rec[0][0] === 'moveTo' && rec.slice(1).every(function (r) { return r[0] === 'lineTo'; });
      if (poly && w >= 10) {
        if (ss === INK || (typeof OUTLINE !== 'undefined' && (ss === OUTLINE || ss === OUTLINE_DEEP))) { pendInk = w; pendCol = S.strokeStyle; return; }
        if (ROBOTS.indexOf(ss) >= 0) { pendInk = 0; limbPart(rec.map(function (r) { return [r[1][0], r[1][1]]; })); return; }
        if (pendInk) { const k = S.strokeStyle; S.strokeStyle = pendCol || INK; S.lineWidth = pendInk; S.stroke(); S.strokeStyle = k; S.lineWidth = w; pendInk = 0; }
      }
      return S.stroke();
    }
  };
  ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect'].forEach(function (n) {
    hooks[n] = function () { const a = Array.prototype.slice.call(arguments); rec.push([n, a]); return S[n].apply(S, a); };
  });
  return new Proxy(S, {
    get: function (t, k) {
      if (Object.prototype.hasOwnProperty.call(hooks, k)) return hooks[k];
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    },
    set: function (t, k, v) { t[k] = v; return true; }
  });
}

function drawnDraw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  const vin = _n(ch.in, 1);
  if (vin <= 0) return;

  const mode = p.mode === 'wheels' ? 'wheels' : 'sit';
  const kinds = ['happy', 'wow', 'puzzled', 'think', 'oops'];
  const restFace = kinds.indexOf(p.face) >= 0 ? p.face : 'happy';

  const kWave = clamp(_n(ch.wave, 0), 0, 1);
  const kThumbs = clamp(_n(ch.thumbs, 0), 0, 1);
  const kDizzy = clamp(_n(ch.dizzy, 0), 0, 1);
  const kClues = clamp(_n(ch.clues, 0), 0, 1);
  // 't' is a channel here: it swings the wave, spins the swirls, scrolls the clues.
  const t = _n(ch.t, 0);

  const o = {
    mode: mode,
    face: restFace,
    arms: 'down',
    t: t,
    in: clamp(vin, 0, 1),
    a: 1
  };

  // Face: dizzy shows over clues; clues over the resting face.
  let clueShare = 0;
  if (kDizzy > 0) {
    o.from = kClues >= 0.5 ? 'clues' : restFace;
    o.face = 'dizzy';
    o.k = eio(kDizzy);
    clueShare = kClues >= 0.5 ? 1 - o.k : 0;
  } else if (kClues > 0) {
    o.from = restFace;
    o.face = 'clues';
    o.k = eio(kClues);
    clueShare = o.k;
  } else {
    o.from = restFace;
    o.face = restFace;
    o.k = 1;
  }

  // Arms: the stronger of the two arm channels takes the arms.
  if (kThumbs > 0 && kThumbs >= kWave) {
    o.arms = 'thumbs';
    o.armsFrom = 'down';
    o.ka = eio(kThumbs);
  } else if (kWave > 0) {
    o.arms = 'wave';
    o.armsFrom = 'down';
    o.ka = eio(kWave);
  } else {
    o.arms = 'down';
    o.armsFrom = 'down';
    o.ka = 1;
  }

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const bot = _botCtx(_shadeCtx(c), o);
  const r = granibot(bot, 0, 0, 1, o);
  bot.__finish();
  _clueTint(c, r, mode, clueShare);
  c.restore();
  return r;
}
