function _pc(keys, fb) {
  if (typeof P !== 'undefined' && P) {
    for (const k of keys) if (P[k]) return P[k];
  }
  return fb;
}

function _cloud(c, x, y, s, fill, lw) {
  c.beginPath();
  c.moveTo(x - 46 * s, y + 14 * s);
  c.arc(x - 30 * s, y + 2 * s, 18 * s, Math.PI * 0.75, Math.PI * 1.6);
  c.arc(x - 2 * s, y - 10 * s, 24 * s, Math.PI * 1.1, Math.PI * 1.95);
  c.arc(x + 28 * s, y + 2 * s, 18 * s, Math.PI * 1.4, Math.PI * 0.25);
  c.lineTo(x - 46 * s, y + 20 * s);
  c.closePath();
  inkFill(c, fill, lw);
}

// Soft picture-book finish (as on Maya and Granibot): solid parts narrower than maxW get a shade side
// away from an upper-left light and a soft highlight; outlines thin. The wall and floor stay flat.
function _shadeCtx(c, opt) {
  if (!c || typeof c.getTransform !== 'function' || typeof Proxy === 'undefined') return c;
  opt = opt || {};
  const maxW = opt.maxW || 1e9;
  let rec = [], filled = false;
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
  function shadeFill(rule) {
    if (c.globalCompositeOperation !== 'source-over' || c.shadowBlur > 0) return;
    const q = parse(c.fillStyle);
    if (!q || q[3] < 0.95) return;
    const b = box();
    if (!b || b[2] < 4 || b[3] < 4 || b[2] > maxW) return;
    const L = lumOf(q), dk = dark(q);
    const sa = L > 0.85 ? 0.32 : 0.5;
    const ha = L > 0.85 ? 0.25 : 0.4;
    c.save();
    if (rule) c.clip(rule); else c.clip();
    c.setTransform(b[2], 0, 0, b[3], b[0], b[1]);
    let g = c.createRadialGradient(0.3, 0.24, 0, 0.3, 0.24, 1.05);
    g.addColorStop(0, 'rgba(' + dk + ',0)');
    g.addColorStop(0.32, 'rgba(' + dk + ',0)');
    g.addColorStop(0.95, 'rgba(' + dk + ',' + sa + ')');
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
    beginPath: function () { rec = []; filled = false; c.beginPath(); },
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

function draw(c, p, ch, x) {
  c = _shadeCtx(c, { maxW: ((c && c.canvas && c.canvas.width) || 1600) * 0.62 });
  const vin = (ch && typeof ch.in === 'number') ? ch.in : 1;
  if (vin <= 0) return;

  const WALL = _pc(['wall', 'peach'], '#f8cfb6');
  const CREAM = _pc(['cream', 'paper', 'tagFill'], '#fff3dc');
  const SKY = _pc(['sky', 'skyBlue'], '#bfe4f3');
  const FLOOR = _pc(['floor', 'wood'], '#dca674');
  const FLOOR2 = _pc(['floorDark', 'woodDark'], '#c88e5d');
  const TEAL = _pc(['teal', 'rug'], '#8ed4c7');
  const SHELF = _pc(['shelf', 'woodLight', 'floor', 'wood'], '#e7b58c');
  const T1 = _pc(['accent'], '#f39a4b');
  const T2 = _pc(['checked'], '#9bd68b');
  const T3 = _pc(['madeup'], '#b79be6');
  const T4 = _pc(['clue'], '#6fd6ee');

  const lw = lineW(1);

  c.save();
  c.globalAlpha *= clamp(vin, 0, 1);
  c.translate(-800, -450);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // wall
  c.beginPath();
  c.rect(-4, -4, 1608, 628);
  inkFill(c, WALL, 0);

  // round-cornered pane showing sky, upper right
  const gx = 1060, gy = 100, gw = 300, gh = 270;
  c.beginPath();
  rr(c, gx - 18, gy - 18, gw + 36, gh + 36, 52);
  inkFill(c, CREAM, lw);
  c.beginPath();
  rr(c, gx, gy, gw, gh, 38);
  inkFill(c, SKY, lw);
  c.save();
  c.beginPath();
  rr(c, gx, gy, gw, gh, 38);
  c.clip();
  _cloud(c, gx + 80, gy + 80, 0.9, CREAM, lw * 0.8);
  _cloud(c, gx + 220, gy + 170, 0.75, CREAM, lw * 0.8);
  c.restore();
  // frame bars
  c.beginPath();
  rr(c, gx + gw / 2 - 7, gy, 14, gh, 6);
  inkFill(c, CREAM, lw);
  c.beginPath();
  rr(c, gx, gy + gh / 2 - 7, gw, 14, 6);
  inkFill(c, CREAM, lw);
  // sill
  c.beginPath();
  rr(c, gx - 34, gy + gh + 14, gw + 68, 22, 11);
  inkFill(c, CREAM, lw);

  // faint low toy shelf at the left
  c.save();
  c.globalAlpha *= 0.5;
  const sx = 80, sy = 430, sw = 250, sh = 190;
  c.beginPath();
  rr(c, sx, sy, sw, sh, 18);
  inkFill(c, SHELF, lw);
  c.beginPath();
  rr(c, sx + 16, sy + 18, sw - 32, 70, 10);
  inkFill(c, WALL, lw * 0.8);
  c.beginPath();
  rr(c, sx + 16, sy + 104, sw - 32, 70, 10);
  inkFill(c, WALL, lw * 0.8);
  // toys: blocks, a ball, a little stack
  c.beginPath(); rr(c, sx + 32, sy + 52, 34, 34, 6); inkFill(c, T1, lw * 0.8);
  c.beginPath(); rr(c, sx + 72, sy + 58, 28, 28, 6); inkFill(c, T4, lw * 0.8);
  c.beginPath(); rr(c, sx + 50, sy + 26, 30, 28, 6); inkFill(c, T2, lw * 0.8);
  c.beginPath(); c.arc(sx + 170, sy + 66, 20, 0, Math.PI * 2); inkFill(c, T3, lw * 0.8);
  c.beginPath(); rr(c, sx + 40, sy + 128, 22, 46, 5); inkFill(c, T2, lw * 0.8);
  c.beginPath(); rr(c, sx + 66, sy + 120, 22, 54, 5); inkFill(c, T1, lw * 0.8);
  c.beginPath(); rr(c, sx + 92, sy + 134, 22, 40, 5); inkFill(c, T3, lw * 0.8);
  c.beginPath(); oval(c, sx + 178, sy + 160, 34, 14, 0); inkFill(c, T4, lw * 0.8);
  c.beginPath(); oval(c, sx + 178, sy + 146, 22, 10, 0); inkFill(c, T1, lw * 0.8);
  c.restore();

  // floor
  c.beginPath();
  c.rect(-4, 620, 1608, 284);
  inkFill(c, FLOOR, 0);
  c.save();
  c.globalAlpha *= 0.45;
  c.strokeStyle = FLOOR2;
  c.lineWidth = lw * 0.9;
  [690, 790].forEach(function (yy) {
    c.beginPath(); c.moveTo(-4, yy); c.lineTo(1604, yy); c.stroke();
  });
  c.restore();

  // skirting board where wall meets floor (y 620)
  c.beginPath();
  c.rect(-10, 602, 1620, 18);
  inkFill(c, CREAM, lw);

  // rug: teal oval with a cream border, centred at 820, 720
  groundShadow(c, 822, 728, 470, 104);
  c.beginPath();
  oval(c, 820, 720, 460, 96, 0);
  inkFill(c, CREAM, lw);
  c.beginPath();
  oval(c, 820, 720, 424, 80, 0);
  inkFill(c, TEAL, lw);
  c.save();
  c.globalAlpha *= 0.7;
  c.beginPath();
  oval(c, 820, 720, 370, 62, 0);
  c.strokeStyle = CREAM;
  c.lineWidth = lw * 1.4;
  c.stroke();
  c.restore();

  c.restore();
}
