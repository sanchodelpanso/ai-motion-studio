function _pc(keys, fb) {
  if (typeof P !== 'undefined' && P) {
    for (const k of keys) if (P[k]) return P[k];
  }
  return fb;
}

function _num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

// toon overshoot (back-out)
function _bo(t) {
  t = clamp(t, 0, 1);
  const s = 1.9;
  t -= 1;
  return 1 + t * t * ((s + 1) * t + s);
}

function _wrap(v, span) { return ((v % span) + span) % span; }

function _rocket(c, x, y, ang, play, lw, C) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  // flame
  const fl = 2.6 + Math.sin(play * 22) * 0.9 + Math.sin(play * 13.7) * 0.5;
  c.beginPath();
  c.moveTo(-4.4, -1.5);
  c.quadraticCurveTo(-5.4 - fl * 0.6, -1.0, -5.0 - fl, 0);
  c.quadraticCurveTo(-5.4 - fl * 0.6, 1.0, -4.4, 1.5);
  c.closePath();
  inkFill(c, C.ACC, lw * 0.4);
  // fins
  c.beginPath();
  c.moveTo(-3.0, -2.2); c.lineTo(-5.6, -4.8); c.lineTo(-0.6, -2.4); c.closePath();
  inkFill(c, C.ACC, lw * 0.4);
  c.beginPath();
  c.moveTo(-3.0, 2.2); c.lineTo(-5.6, 4.8); c.lineTo(-0.6, 2.4); c.closePath();
  inkFill(c, C.ACC, lw * 0.4);
  // body
  c.beginPath();
  c.moveTo(-4.5, -2.6);
  c.lineTo(2, -2.6);
  c.quadraticCurveTo(8, -2.2, 8.6, 0);
  c.quadraticCurveTo(8, 2.2, 2, 2.6);
  c.lineTo(-4.5, 2.6);
  c.quadraticCurveTo(-5.6, 0, -4.5, -2.6);
  c.closePath();
  inkFill(c, C.CREAM, lw * 0.45);
  // porthole
  c.beginPath();
  c.arc(1.6, 0, 1.35, 0, Math.PI * 2);
  inkFill(c, C.SKYB, lw * 0.35);
  c.restore();
}

function _ship(c, lw, play, C) {
  // soft cyan glow
  c.save();
  const g = c.createRadialGradient(0, 0, 2, 0, 0, 24);
  g.addColorStop(0, C.CLUE);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha *= 0.55;
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 24, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.save();
  c.rotate(0.42);
  // flame
  const fl = 4 + Math.sin(play * 20) * 1.2 + Math.sin(play * 11.3) * 0.6;
  c.beginPath();
  c.moveTo(-3.2, 9);
  c.quadraticCurveTo(-1.6, 10 + fl, 0, 11 + fl);
  c.quadraticCurveTo(1.6, 10 + fl, 3.2, 9);
  c.closePath();
  inkFill(c, C.ACC, lw * 0.55);
  // fins
  c.beginPath();
  rr(c, -10, 2, 6, 9, 3);
  inkFill(c, C.CLUE, lw * 0.6);
  c.beginPath();
  rr(c, 4, 2, 6, 9, 3);
  inkFill(c, C.CLUE, lw * 0.6);
  // chubby rounded body
  c.beginPath();
  c.moveTo(0, -13);
  c.bezierCurveTo(5.5, -11, 7.6, -3, 7, 4);
  c.quadraticCurveTo(6.6, 10, 0, 10);
  c.quadraticCurveTo(-6.6, 10, -7, 4);
  c.bezierCurveTo(-7.6, -3, -5.5, -11, 0, -13);
  c.closePath();
  inkFill(c, C.CREAM, lw * 0.7);
  if (typeof clueGlow === 'function') clueGlow(c, 1, lw * 0.7);
  // porthole
  c.beginPath();
  c.arc(0, -2, 3.6, 0, Math.PI * 2);
  inkFill(c, C.CLUE, lw * 0.6);
  c.beginPath();
  c.arc(-1.2, -3.2, 1.0, 0, Math.PI * 2);
  c.fillStyle = C.WHITE;
  c.fill();
  c.restore();
}

function _padlock(c, cx, cy, pr, lw, C) {
  const a = clamp(pr / 0.5, 0, 1);
  if (a <= 0) return;
  const s = Math.max(0, _bo(a));
  const shut = eio(clamp((pr - 0.5) / 0.35, 0, 1));
  const lift = 3.2 * (1 - shut);
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.globalAlpha *= clamp(a * 3, 0, 1);
  // shackle
  c.beginPath();
  c.moveTo(-3, -0.5 - lift);
  c.lineTo(-3, -3.6 - lift);
  c.arc(0, -3.6 - lift, 3, Math.PI, 0, false);
  c.lineTo(3, -0.5 - lift * 0.3);
  c.strokeStyle = C.INK;
  c.lineWidth = lw * 1.25;
  c.stroke();
  c.strokeStyle = C.METAL;
  c.lineWidth = lw * 0.5;
  c.stroke();
  // body
  c.beginPath();
  rr(c, -5.2, -1.6, 10.4, 8.4, 2.2);
  inkFill(c, C.ACC, lw * 0.6);
  // keyhole
  c.beginPath();
  c.arc(0, 1.8, 1.1, 0, Math.PI * 2);
  c.fillStyle = C.INK;
  c.fill();
  c.beginPath();
  rr(c, -0.45, 1.8, 0.9, 2.6, 0.45);
  c.fill();
  c.restore();

  // the click: a quick ring that fades before rest
  const ck = clamp((pr - 0.85) / 0.15, 0, 1);
  if (ck > 0 && ck < 1) {
    c.save();
    c.globalAlpha *= (1 - ck) * 0.8;
    c.strokeStyle = C.ACC;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    c.arc(cx, cy + 1, 6 + ck * 6, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
}

// Soft picture-book finish (as on Maya and Granibot): solid parts get a shade side away from an
// upper-left light and a soft highlight; outlines thin.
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
    g = c.createRadialGradient(0.36, 0.2, 0, 0.36, 0.2, 0.44);
    g.addColorStop(0, 'rgba(255,249,236,' + ha + ')');
    g.addColorStop(1, 'rgba(255,249,236,0)');
    c.fillStyle = g;
    c.fillRect(-0.05, -0.05, 1.1, 1.1);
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
      if (q && q[3] >= 0.95 && lumOf(q) < 0.2 && filled) { c.lineWidth = w * 0.68; c.stroke(); c.lineWidth = w; return; }
      c.stroke();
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

function _rgba(col, a) {
  if (typeof col === 'string' && col[0] === '#') {
    let h = col.slice(1);
    if (h.length === 3) h = h.split('').map(function (q) { return q + q; }).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  return 'rgba(67,211,234,' + a + ')';
}

// The suggested next video as a hologram card: a rounded glowing frame, 66 x 50 about its centre,
// showing a little pink flying saucer among stars.
function _holoCard(c, lw, play, C) {
  const w = 66, h = 50;
  c.save();
  c.shadowColor = C.CLUE;
  c.shadowBlur = 22;
  c.fillStyle = _rgba(C.CLUE, 0.5);
  c.beginPath(); rr(c, -w / 2, -h / 2, w, h, 9); c.fill();
  c.restore();
  const fg = c.createLinearGradient(0, -h / 2, 0, h / 2);
  fg.addColorStop(0, '#dcf8fd');
  fg.addColorStop(1, '#a8e8f4');
  c.fillStyle = fg;
  c.beginPath(); rr(c, -w / 2, -h / 2, w, h, 9); c.fill();
  const iw = w - 8, ih = h - 8;
  c.save();
  c.beginPath(); rr(c, -iw / 2, -ih / 2, iw, ih, 6); c.clip();
  const sg = c.createLinearGradient(0, -ih / 2, 0, ih / 2);
  sg.addColorStop(0, '#c9ecfb');
  sg.addColorStop(1, '#e6dcfa');
  c.fillStyle = sg;
  c.fillRect(-iw / 2, -ih / 2, iw, ih);
  sparkle(c, -20, -12, 2.6, '#ffe98a');
  sparkle(c, 21, -13, 2.2, '#ffe98a');
  sparkle(c, 13, 13, 1.8, C.WHITE);
  c.beginPath(); c.arc(21, 11, 4.2, 0, Math.PI * 2); inkFill(c, C.PURPLE, lw * 0.4);
  // the saucer
  c.save();
  c.translate(-2, 1 + Math.sin(play * 2) * 0.5);
  c.rotate(-0.12);
  c.beginPath(); c.moveTo(-17, -1); c.quadraticCurveTo(-24, -9, -20, -10); c.quadraticCurveTo(-14, -6, -10, -2); c.closePath();
  inkFill(c, C.PURPLE, lw * 0.5);
  c.beginPath(); c.ellipse(0, -3, 9.5, 9, 0, Math.PI, 0); c.closePath();
  inkFill(c, '#c8f3fb', lw * 0.5);
  c.beginPath(); c.arc(-3, -7, 1.8, 0, Math.PI * 2); c.fillStyle = C.WHITE; c.fill();
  c.beginPath(); c.ellipse(0, 1, 21, 6.5, 0, 0, Math.PI * 2); inkFill(c, '#f7a8c8', lw * 0.6);
  c.beginPath(); c.ellipse(0, 5, 12, 3.2, 0, 0, Math.PI); inkFill(c, C.PURPLE, lw * 0.5);
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 8, 1, 1.8, 0, Math.PI * 2); c.fillStyle = C.CREAM; c.fill(); }
  c.restore();
  // a play mark in the corner
  c.beginPath(); c.arc(iw / 2 - 6, ih / 2 - 6, 3.6, 0, Math.PI * 2); c.fillStyle = _rgba(C.INK, 0.35); c.fill();
  c.beginPath(); c.moveTo(iw / 2 - 7.2, ih / 2 - 8); c.lineTo(iw / 2 - 4, ih / 2 - 6); c.lineTo(iw / 2 - 7.2, ih / 2 - 4); c.closePath();
  c.fillStyle = C.WHITE; c.fill();
  // faint scan lines
  c.globalAlpha *= 0.1;
  c.fillStyle = C.WHITE;
  for (let yy = -ih / 2 + 2; yy < ih / 2; yy += 3) c.fillRect(-iw / 2, yy, iw, 1);
  c.restore();
  // glass sheen and glowing rim
  c.save();
  c.globalAlpha *= 0.3;
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.beginPath(); c.moveTo(-w / 2 + 6, -h / 2 + 4); c.lineTo(-w / 2 + 22, -h / 2 + 4); c.lineTo(-w / 2 + 6, -h / 2 + 24); c.closePath(); c.fill();
  c.restore();
  c.beginPath(); rr(c, -w / 2, -h / 2, w, h, 9);
  c.strokeStyle = _rgba(C.CLUE, 0.9); c.lineWidth = lw * 0.9; c.stroke();
  c.beginPath(); rr(c, -iw / 2, -ih / 2, iw, ih, 6);
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = lw * 0.4; c.stroke();
}

function draw(c, p, ch, x) {
  c = _shadeCtx(c);
  p = p || {};
  ch = ch || {};
  const vin = _num(ch.in, 1);
  if (vin <= 0) return;

  const nx = clamp(_num(ch.next, 0), 0, 1);
  const pr = clamp(_num(ch.private, 0), 0, 1);
  const play = _num(ch.play, 0);
  const screen = p.screen === 'form' ? 'form' : 'video';
  const rot = _num(p.rot, 0);

  const C = {
    INK: _pc(['ink', 'line', 'outline'], '#2f2a4a'),
    LILAC: _pc(['lilac', 'tablet', 'case'], '#cdb9f0'),
    SCREEN: _pc(['screen', 'dark', 'night'], '#26203f'),
    PURPLE: _pc(['madeup', 'purple'], '#b79be6'),
    CREAM: _pc(['cream', 'paper', 'tagFill'], '#fff3dc'),
    WHITE: _pc(['white', 'paper', 'cream'], '#ffffff'),
    ACC: _pc(['accent'], '#f39a4b'),
    CLUE: _pc(['clue'], '#6fd6ee'),
    SKYB: _pc(['sky', 'skyBlue'], '#bfe4f3'),
    PINK: _pc(['pink', 'wall', 'peach'], '#f8cfb6'),
    PIN: _pc(['warn', 'wrong', 'accent'], '#f06f5f'),
    METAL: _pc(['metal', 'silver', 'cream'], '#d9dbe6')
  };

  const lw = lineW(1);

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // toon pop up from the base
  c.translate(0, 23);
  grow(c, clamp(vin, 0, 1));
  c.translate(0, -23);

  // the tablet's turn, and its tilt back toward Maya (tilt 0..1 leans the screen up to her face)
  const tilt = clamp(_num(p.tilt, 0), 0, 1);
  c.save();
  c.rotate(rot);
  if (tilt > 0) c.transform(1, 0, -0.16 * tilt, 1 - 0.16 * tilt, 0, 0);

  // side button on the top edge
  c.beginPath();
  rr(c, 15, -25.4, 9, 4.4, 2);
  inkFill(c, C.LILAC, lw * 0.7);

  // the case
  c.beginPath();
  rr(c, -32.5, -23, 65, 46, 8);
  inkFill(c, C.LILAC, lw);
  // soft inner rim
  c.save();
  c.globalAlpha *= 0.35;
  c.strokeStyle = C.WHITE;
  c.lineWidth = lw * 0.5;
  c.beginPath();
  rr(c, -30.6, -21.1, 61.2, 42.2, 6.5);
  c.stroke();
  c.restore();
  // front camera
  c.beginPath();
  c.arc(0, -21.3, 0.9, 0, Math.PI * 2);
  c.fillStyle = C.INK;
  c.fill();

  // the screen
  const SX = -28.5, SY = -19.5, SW = 57, SH = 39, SR = 3.5;
  c.beginPath();
  rr(c, SX, SY, SW, SH, SR);
  inkFill(c, screen === 'form' ? C.CREAM : C.SCREEN, lw * 0.6);

  c.save();
  c.beginPath();
  rr(c, SX, SY, SW, SH, SR);
  c.clip();

  if (screen === 'video') {
    // purple sky
    const g = c.createLinearGradient(0, SY, 0, SY + SH);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, C.PURPLE);
    c.save();
    c.globalAlpha *= 0.75;
    c.fillStyle = g;
    c.fillRect(SX, SY, SW, SH);
    c.restore();

    // a slow planet
    const px = _wrap(48 - play * 1.6, 96) - 36;
    c.beginPath();
    c.arc(px, -9, 4.4, 0, Math.PI * 2);
    inkFill(c, C.PINK, lw * 0.4);
    c.save();
    c.strokeStyle = C.CREAM;
    c.lineWidth = lw * 0.4;
    c.beginPath();
    oval(c, px, -9, 7.2, 1.8, -0.3);
    c.stroke();
    c.restore();

    // stars drifting past, twinkling
    for (let i = 0; i < 12; i++) {
      const bx = hash(i, 1) * 64;
      const by = -16.5 + hash(i, 2) * 29;
      const sp = 4 + hash(i, 3) * 6;
      const sx = _wrap(bx - play * sp, 64) - 32;
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(play * (2 + hash(i, 4) * 3) + i * 1.7));
      const r = 0.55 + hash(i, 5) * 0.55;
      c.save();
      c.globalAlpha *= tw;
      if (i % 3 === 0) {
        sparkle(c, sx, by, r * 2.6, C.CREAM);
      } else {
        c.beginPath();
        c.arc(sx, by, r, 0, Math.PI * 2);
        c.fillStyle = C.CREAM;
        c.fill();
      }
      c.restore();
    }

    // the rocket weaving
    const ry = Math.sin(play * 1.9) * 6.5 - 2;
    const rx = -6 + Math.sin(play * 0.7) * 6;
    const ang = Math.cos(play * 1.9) * 0.38;
    _rocket(c, rx, ry, ang, play, lw, C);

    // play bar
    const frac = 0.08 + 0.88 * _wrap(play / 40, 1);
    const bx0 = -25, bx1 = 25, byy = 15.6;
    c.save();
    c.lineCap = 'round';
    c.globalAlpha *= 0.45;
    c.strokeStyle = C.WHITE;
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(bx0, byy); c.lineTo(bx1, byy); c.stroke();
    c.restore();
    const bxe = lerp(bx0, bx1, frac);
    c.save();
    c.strokeStyle = C.ACC;
    c.lineWidth = 1.6;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx0, byy); c.lineTo(bxe, byy); c.stroke();
    c.beginPath();
    c.arc(bxe, byy, 1.6, 0, Math.PI * 2);
    c.fillStyle = C.CREAM;
    c.fill();
    c.restore();
  } else {
    // a form: header strip, a pin, one empty address box, a button
    c.fillStyle = C.LILAC;
    c.fillRect(SX, SY, SW, 7);
    c.save();
    c.globalAlpha *= 0.5;
    c.fillStyle = C.INK;
    c.beginPath(); rr(c, -22, -17.4, 14, 2.6, 1.3); c.fill();
    c.restore();

    // pin pictogram
    const pcx = -19, pcy = 0.4;
    c.beginPath();
    c.moveTo(pcx, pcy + 4.4);
    c.arc(pcx, pcy - 1.2, 3.3, Math.PI * 0.78, Math.PI * 2.22);
    c.closePath();
    inkFill(c, C.PIN, lw * 0.5);
    c.beginPath();
    c.arc(pcx, pcy - 1.3, 1.2, 0, Math.PI * 2);
    c.fillStyle = C.CREAM;
    c.fill();

    // empty address box
    c.beginPath();
    rr(c, -12, -4.6, 34, 10, 3);
    inkFill(c, C.WHITE, lw * 0.55);
    if (pr > 0) {
      c.save();
      c.globalAlpha *= 0.12 * pr;
      c.beginPath();
      rr(c, -12, -4.6, 34, 10, 3);
      c.fillStyle = C.INK;
      c.fill();
      c.restore();
    }

    // button
    c.save();
    c.globalAlpha *= 1 - 0.45 * pr;
    c.beginPath();
    rr(c, -12, 9, 16, 5.6, 2.8);
    inkFill(c, C.ACC, lw * 0.5);
    c.restore();

    _padlock(c, 5, -1.2, pr, lw, C);
  }

  // glass glint
  c.save();
  c.globalAlpha *= 0.08;
  c.fillStyle = C.WHITE;
  c.beginPath();
  c.moveTo(SX, SY + 10); c.lineTo(SX + 16, SY); c.lineTo(SX + 24, SY); c.lineTo(SX, SY + 18);
  c.closePath();
  c.fill();
  c.restore();
  c.restore(); // screen clip
  c.restore(); // the tablet's turn and tilt

  // the suggested next video: it rises out of the screen and settles as a floating hologram card
  // beside Maya's head (cardX, cardY from the tablet's centre), joined to the screen by a soft cyan beam
  if (nx > 0) {
    const e = _bo(nx);
    const CXp = _num(p.cardX, 97), CYp = _num(p.cardY, -88);
    const bob = Math.sin(play * 1.6) * 0.6 * nx;
    const cx = lerp(10, CXp, e), cy = lerp(-12, CYp, e) + bob;
    const s = Math.max(0.05, lerp(0.12, 1, e));
    const CW = 66 * s, CH = 50 * s;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const tp = function (px, py) { return [px * cr - py * sr, px * sr + py * cr]; };
    const b0 = tp(2, -19), b1 = tp(24, -19);
    const bm = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2];
    // the beam
    c.save();
    c.globalAlpha *= clamp(nx * 2.5, 0, 1);
    const bg = c.createLinearGradient(bm[0], bm[1], cx, cy + CH / 2);
    bg.addColorStop(0, _rgba(C.CLUE, 0.75));
    bg.addColorStop(1, _rgba(C.CLUE, 0.16));
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(b0[0], b0[1]);
    c.lineTo(cx - CW / 2 + 3 * s, cy + CH / 2 - 2 * s);
    c.lineTo(cx + CW / 2 - 3 * s, cy + CH / 2 - 2 * s);
    c.lineTo(b1[0], b1[1]);
    c.closePath();
    c.fill();
    const gg = c.createRadialGradient(bm[0], bm[1], 0, bm[0], bm[1], 16);
    gg.addColorStop(0, _rgba(C.CLUE, 0.6));
    gg.addColorStop(1, _rgba(C.CLUE, 0));
    c.fillStyle = gg;
    c.beginPath(); c.arc(bm[0], bm[1], 16, 0, Math.PI * 2); c.fill();
    c.restore();
    // the card
    c.save();
    c.globalAlpha *= clamp(nx * 3, 0, 1);
    c.translate(cx, cy);
    c.scale(s, s);
    _holoCard(c, lw, play, C);
    c.restore();
    // two still twinkles beside it
    c.save();
    c.globalAlpha *= clamp((nx - 0.6) / 0.4, 0, 1);
    sparkle(c, cx + CW / 2 + 4, cy - CH / 2 + 2, 3.2, C.CLUE);
    sparkle(c, cx - CW / 2 - 3, cy - CH / 2 + 10, 2.2, C.CLUE);
    c.restore();
  }

  c.restore();
}
