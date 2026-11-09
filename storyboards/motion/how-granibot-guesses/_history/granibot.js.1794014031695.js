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
  rr(c, hx - 50, hy - 30, 100, 60, 16);
  c.clip();
  c.globalCompositeOperation = 'hue';
  c.globalAlpha *= clamp(w, 0, 1);
  c.fillStyle = col;
  c.fillRect(hx - 52, hy - 32, 104, 64);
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
    g.addColorStop(0.3, 'rgba(' + dk + ',0)');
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
  function replay(dx, dy) {
    c.beginPath();
    for (let i = 0; i < rec.length; i++) {
      const m = rec[i][2];
      c.setTransform(m.a, m.b, m.c, m.d, m.e + dx, m.f + dy);
      c[rec[i][0]].apply(c, rec[i][1]);
    }
  }
  function shadeStroke() {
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

function draw(c, p, ch, x) {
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
  const __log = [];
  let __rec = [];
  const __pc = new Proxy(c, { get: function (t, k) {
    if (k === 'beginPath') return function () { __rec = []; t.beginPath(); };
    if (['moveTo','lineTo','arc','ellipse','arcTo','bezierCurveTo','quadraticCurveTo','rect','roundRect'].indexOf(k) >= 0) return function () { const a = Array.prototype.slice.call(arguments); __rec.push([k, a]); return t[k].apply(t, a); };
    if (k === 'fill' || k === 'stroke') return function () { const m = t.getTransform(); const f = function (v) { return typeof v === 'number' ? v.toFixed(0) : ''; }; __log.push([k[0], k === 'fill' ? t.fillStyle : t.strokeStyle, (+t.lineWidth).toFixed(1), __rec.map(function (r) { return r[0].slice(0, 2); }).join('').slice(0, 14), __rec.length ? __rec[0][1].slice(0, 4).map(f).join(',') : '', __rec.length ? __rec[__rec.length - 1][1].slice(0, 2).map(f).join(',') : '', m.a.toFixed(2), m.e.toFixed(0), m.f.toFixed(0)].join(' ')); return t[k].apply(t, arguments); };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }, set: function (t, k, v) { t[k] = v; return true; } });
  const r = granibot(__pc, 0, 0, 1, o);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#ffffff'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.fillStyle = '#000000'; c.font = '17px monospace';
  for (let i = 0; i < __log.length; i++) { const col = Math.floor(i / 44); c.fillText(i + ' ' + __log[i], 6 + col * (c.canvas.width / 2), 18 + (i % 44) * 20); }
  c.restore();
  _clueTint(c, r, mode, clueShare);
  c.restore();
  return r;
}
