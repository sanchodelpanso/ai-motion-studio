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
    return; // the look shades every form now (v2): no second shading here
    if (c.globalCompositeOperation !== 'source-over' || c.shadowBlur > 0) return;
    const q = parse(c.fillStyle);
    if (!q || q[3] < 0.95) return;
    const b = box();
    if (!b || b[2] < 4 || b[3] < 4 || b[2] > maxW) return;
    const L = lumOf(q), dk = dark(q);
    const sa = L > 0.85 ? 0.4 : 0.62;
    const ha = L > 0.85 ? 0.3 : 0.5;
    c.save();
    if (rule) c.clip(rule); else c.clip();
    c.setTransform(b[2], 0, 0, b[3], b[0], b[1]);
    let g = c.createRadialGradient(0.3, 0.24, 0, 0.3, 0.24, 1.05);
    g.addColorStop(0, 'rgba(' + dk + ',0)');
    g.addColorStop(0.26, 'rgba(' + dk + ',0)');
    g.addColorStop(0.58, 'rgba(' + dk + ',' + (sa * 0.45) + ')');
    g.addColorStop(0.85, 'rgba(' + dk + ',' + sa + ')');
    g.addColorStop(1, 'rgba(' + dk + ',' + sa + ')');
    c.fillStyle = g;
    c.fillRect(-0.05, -0.05, 1.1, 1.1);
    g = c.createRadialGradient(0.36, 0.2, 0, 0.36, 0.2, 0.5);
    g.addColorStop(0, 'rgba(255,249,236,' + ha + ')');
    g.addColorStop(0.45, 'rgba(255,249,236,' + (ha * 0.45) + ')');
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

function _rgba(col, a) {
  if (typeof col === 'string' && col[0] === '#') {
    let h = col.slice(1);
    if (h.length === 3) h = h.split('').map(function (q) { return q + q; }).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  return col;
}

function draw(c, p, ch, x) {
  c = _shadeCtx(c, { maxW: ((c && c.canvas && c.canvas.width) || 1600) * 0.5 });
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
  const PAPER = _pc(['paper'], '#fffdf6');
  const RUG = _pc(['rugCream'], '#fff3e2');
  const PINK = _pc(['rugPink'], '#f6b2ad');
  const BUTTER = _pc(['rugButter'], '#ffdb8e');
  const LAV = _pc(['rugLav'], '#c8b8f0');
  const RTEAL = _pc(['rugTeal'], '#8fd0c6');
  const LILAC = _pc(['lilac'], '#b79be6');
  const RED = _pc(['stripe'], '#e5484d');
  const BLUE = _pc(['book2'], '#5b84c9');
  const GREEN = _pc(['grass'], '#8fc85c');
  const BEAR = _pc(['card'], '#d39a5f');
  const METAL = _pc(['metal'], '#5a5e74');
  const INK = _pc(['ink'], '#2e2547');
  const RECESS = '#f6e6d4', BLUEHI = '#86a8e2', BUTTERDK = '#e6b65c', TEALHI = '#b3e3da', TEALDK = '#6fbcb0';
  const BINPINK = '#f49ab0', BINPINKDK = '#d9748e', BELLY = '#efcfa4';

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

  const bx = function (x0, y0, w, h, r, col, k) { c.beginPath(); rr(c, x0, y0, w, h, r); inkFill(c, col, lw * (k || 1)); };
  const tri = function (x0, y0, w, h, col) { c.beginPath(); c.moveTo(x0, y0 + h); c.lineTo(x0 + w / 2, y0); c.lineTo(x0 + w, y0 + h); c.closePath(); inkFill(c, col, lw * 0.9); };
  const ball = function (x0, y0, r, col) { c.beginPath(); c.arc(x0, y0, r, 0, Math.PI * 2); inkFill(c, col, lw * 0.9); };

  // wall art, upper left: a small pastel print
  bx(360, 52, 196, 144, 14, PAPER);
  c.save();
  c.beginPath(); rr(c, 374, 66, 168, 116, 8); c.clip();
  c.fillStyle = '#fdeee6'; c.fillRect(374, 66, 168, 116);
  c.beginPath(); c.arc(414, 100, 15, 0, Math.PI * 2); c.fillStyle = BUTTER; c.fill();
  c.beginPath(); c.moveTo(374, 182); c.quadraticCurveTo(430, 96, 500, 150); c.lineTo(542, 182); c.closePath(); c.fillStyle = PINK; c.fill();
  c.beginPath(); c.moveTo(452, 182); c.quadraticCurveTo(506, 116, 542, 126); c.lineTo(542, 182); c.closePath(); c.fillStyle = RTEAL; c.fill();
  c.restore();
  c.beginPath(); rr(c, 374, 66, 168, 116, 8); c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();

  // wall art, upper right: a big pastel print in pink and teal
  bx(1286, 36, 280, 206, 16, PAPER);
  c.save();
  c.beginPath(); rr(c, 1302, 52, 248, 174, 10); c.clip();
  c.fillStyle = '#fdf1e8'; c.fillRect(1302, 52, 248, 174);
  c.beginPath(); c.moveTo(1302, 52); c.lineTo(1446, 52); c.quadraticCurveTo(1396, 150, 1452, 226); c.lineTo(1302, 226); c.closePath(); c.fillStyle = PINK; c.fill();
  c.beginPath(); c.moveTo(1550, 52); c.lineTo(1488, 52); c.quadraticCurveTo(1520, 140, 1470, 226); c.lineTo(1550, 226); c.closePath(); c.fillStyle = RTEAL; c.fill();
  c.beginPath(); c.arc(1372, 118, 22, 0, Math.PI * 2); c.fillStyle = BUTTER; c.fill();
  c.beginPath(); c.arc(1506, 186, 14, 0, Math.PI * 2); c.fillStyle = LAV; c.fill();
  c.restore();
  c.beginPath(); rr(c, 1302, 52, 248, 174, 10); c.strokeStyle = INK; c.lineWidth = lw * 0.7; c.stroke();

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

  // a tall cubby shelf at the left, full of blocks and triangle toys (it stands on the floor at y 620)
  groundShadow(c, 180, 622, 160, 10);
  bx(34, -30, 290, 650, 18, PAPER);
  [[16, 150], [190, 170], [384, 216]].forEach(function (rw) { bx(50, rw[0], 122, rw[1], 10, RECESS, 0.7); bx(186, rw[0], 122, rw[1], 10, RECESS, 0.7); });
  tri(64, 72, 96, 92, LILAC);
  bx(206, 128, 82, 34, 12, PINK);
  bx(216, 98, 62, 32, 12, BUTTER);
  bx(228, 72, 38, 28, 10, RTEAL);
  ball(247, 62, 8, RED);
  bx(60, 300, 58, 58, 8, RED);
  bx(122, 306, 44, 52, 8, BUTTER);
  tri(60, 240, 58, 60, LILAC);
  bx(198, 304, 54, 54, 8, RTEAL);
  tri(198, 246, 54, 58, GREEN);
  bx(256, 318, 44, 40, 8, BLUE);
  bx(58, 480, 106, 116, 10, BLUE);
  bx(52, 466, 118, 24, 8, BLUEHI);
  ball(214, 494, 20, PINK);
  ball(252, 486, 19, RTEAL);
  ball(284, 500, 16, RED);
  bx(192, 504, 110, 92, 12, BUTTER);
  bx(227, 522, 40, 12, 6, BUTTERDK, 0.6);

  // a low toy cabinet at the right with pink and yellow bins
  const kx = 1238, ky = 440;
  groundShadow(c, kx + 175, 622, 190, 10);
  bx(kx, ky, 350, 180, 16, RTEAL);
  bx(kx - 10, ky - 10, 370, 24, 10, TEALHI);
  bx(kx + 16, ky + 28, 152, 136, 10, TEALDK, 0.7);
  bx(kx + 182, ky + 28, 152, 136, 10, TEALDK, 0.7);
  bx(kx + 26, ky + 50, 132, 106, 12, BINPINK);
  bx(kx + 72, ky + 66, 40, 12, 6, BINPINKDK, 0.6);
  bx(kx + 192, ky + 50, 132, 106, 12, BUTTER);
  bx(kx + 238, ky + 66, 40, 12, 6, BUTTERDK, 0.6);

  // a teddy bear sitting on the cabinet
  const tx = 1358, ty = 430;
  ball(tx - 30, ty - 10, 15, BEAR);
  ball(tx + 30, ty - 10, 15, BEAR);
  c.beginPath(); oval(c, tx, ty - 44, 40, 38, 0); inkFill(c, BEAR, lw);
  c.beginPath(); oval(c, tx - 40, ty - 52, 12, 20, 0.5); inkFill(c, BEAR, lw);
  c.beginPath(); oval(c, tx + 40, ty - 52, 12, 20, -0.5); inkFill(c, BEAR, lw);
  c.beginPath(); oval(c, tx, ty - 38, 22, 22, 0); inkFill(c, BELLY, lw * 0.6);
  ball(tx - 28, ty - 118, 13, BEAR);
  ball(tx + 28, ty - 118, 13, BEAR);
  ball(tx - 28, ty - 118, 6, BELLY);
  ball(tx + 28, ty - 118, 6, BELLY);
  c.beginPath(); oval(c, tx, ty - 96, 34, 30, 0); inkFill(c, BEAR, lw);
  c.beginPath(); oval(c, tx, ty - 86, 14, 10, 0); inkFill(c, BELLY, lw * 0.6);
  c.beginPath(); oval(c, tx, ty - 90, 5, 3.6, 0); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(tx - 12, ty - 102, 3.6, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(tx + 12, ty - 102, 3.6, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
  c.beginPath(); c.moveTo(tx - 5, ty - 83); c.quadraticCurveTo(tx, ty - 79, tx + 5, ty - 83); c.strokeStyle = INK; c.lineWidth = lw * 0.6; c.stroke();

  // a toy truck beside it
  const vx = 1462, vy = 430;
  bx(vx, vy - 60, 66, 46, 8, GREEN);
  bx(vx + 64, vy - 50, 44, 36, 8, RED);
  bx(vx + 72, vy - 44, 24, 15, 4, '#cfeef8', 0.6);
  ball(vx + 18, vy - 12, 12, METAL);
  ball(vx + 18, vy - 12, 4.5, PAPER);
  ball(vx + 88, vy - 12, 12, METAL);
  ball(vx + 88, vy - 12, 4.5, PAPER);

  // rug: a round cream rug patched with pastel triangles, centred at 820, 720
  groundShadow(c, 822, 728, 470, 104);
  c.beginPath();
  oval(c, 820, 720, 460, 96, 0);
  inkFill(c, RUG, lw);
  c.save();
  c.beginPath();
  oval(c, 820, 720, 430, 84, 0);
  c.clip();
  const RC = [PINK, RTEAL, BUTTER, LAV];
  for (let r = 0; r < 2; r++) {
    const y0 = 636 + r * 84, y1 = y0 + 84;
    for (let i = 0; i < 11; i++) {
      const xa = 360 + i * 92 - (r ? 46 : 0);
      const tris = [[[xa, y1], [xa + 46, y0], [xa + 92, y1]], [[xa + 46, y0], [xa + 138, y0], [xa + 92, y1]]];
      tris.forEach(function (t, j) {
        if (hash(i * 2 + j, r + 3) < 0.28) return;
        const col = RC[Math.floor(hash(i * 2 + j, r + 9) * 4) % 4];
        const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3, k = 0.86;
        c.beginPath();
        t.forEach(function (pt, n) { const px = mx + (pt[0] - mx) * k, py = my + (pt[1] - my) * k; if (n) c.lineTo(px, py); else c.moveTo(px, py); });
        c.closePath();
        c.fillStyle = _rgba(col, 0.92);
        c.fill();
      });
    }
  }
  c.restore();
  c.beginPath();
  oval(c, 820, 720, 430, 84, 0);
  c.strokeStyle = _rgba(INK, 0.5);
  c.lineWidth = lw * 0.6;
  c.stroke();

  c.restore();
}
