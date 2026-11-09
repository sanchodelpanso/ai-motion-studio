// ref: 1 x 5.5–16, y 10.5–33
// Maya as traced from the creator's picture (the vector "maya"), sitting: she pops up from her base, her head tips back
// when she laughs and nods on a thumbs-up. She holds her traced tablet (tablet: 'own'); where the scene's own tablet part
// sits in her hands (tablet: 'scene'), hers is left out and the lap it covered is filled in her jeans' colour. Standing or
// kneeling she is drawn as before (drawnDraw, below).
function draw(c, p, ch, x) {
  if ((p.pose || 'sit') !== 'sit') return drawnDraw(c, p, ch, x);
  const k = ch.in ?? 1;
  if (!(k > 0)) return;
  const [, by, bw, bh] = x.box || [-90, -97.5, 180, 195], foot = by + bh, e = lerp(.35, 1, bout(clamp(k)));
  const o = { anchor: 'bottom', pose: { head: -.14 * (ch.laugh || 0) + .06 * (ch.thumbs || 0) } };
  c.save();
  c.globalAlpha *= clamp(k * 3);
  c.translate(0, foot); c.scale(e, e); c.translate(0, -foot);
  groundShadow(c, 0, foot - 4, bw * .62, bw * .11);
  if (p.tablet === 'scene') {
    vec(c, 'maya', 0, foot, bh * 1.08, { ...o, only: ['tablet'], fill: '#3f7f90' });
    vec(c, 'maya', 0, foot, bh * 1.08, { ...o, hide: ['tablet'] });
  } else vec(c, 'maya', 0, foot, bh * 1.08, o);
  c.restore();
}

// ---- drawn as before: her poses the picture does not show ----
// Soft picture-book finish: every solid part the look's helper fills gets a shade side away from
// a warm light at the upper left and a soft highlight; thick limb strokes get the same; outlines thin.
function _shadeCtx(c, opt) {
  if (!c || typeof c.getTransform !== 'function' || typeof Proxy === 'undefined') return c;
  opt = opt || {};
  const maxW = opt.maxW || 1e9;
  let rec = [], filled = false, inkW = 0, crease = false;
  // Her outfit as in the creator's picture: a pink-and-white striped tee, teal-blue jeans.
  const JEANS_OLD = '#4170ad', STRIPE_OLD = '#e5484d', SHIRT = '#fffaf3';
  const JEANS = '#3f8ea6', JEANS_FRONT = '#4c9db5', JEANS_BACK = '#357f96', PINK = '#f38aa7';
  const INKC = (typeof P !== 'undefined' && P && P.ink) ? P.ink : '#2e2547';
  // Sitting cross-legged: the jeans read as two legs, each shin crossing in front to the opposite trainer.
  function crossedShins() {
    if (typeof Path2D === 'undefined') return;
    c.save();
    c.clip();
    c.lineCap = 'round';
    const shin = function (x0, y0, x1, y1, col) {
      const q = new Path2D();
      q.moveTo(x0, y0); q.lineTo(x1, y1);
      c.strokeStyle = INKC; c.lineWidth = 25; c.stroke(q);
      c.strokeStyle = col; c.lineWidth = 20.5; c.stroke(q);
    };
    shin(-62, -34, 54, -13, JEANS_BACK);
    shin(62, -34, -54, -13, JEANS_FRONT);
    const hl = new Path2D();
    hl.moveTo(50, -36); hl.lineTo(-40, -19);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 5; c.stroke(hl);
    c.restore();
  }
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
    const ha = L < 0.25 ? 0.3 : (L > 0.85 ? 0.3 : 0.5);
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
      const fs = String(c.fillStyle).toLowerCase();
      const jeans = fs === JEANS_OLD;
      if (jeans) c.fillStyle = JEANS;
      else if (fs === STRIPE_OLD) c.fillStyle = PINK;
      c.fill.apply(c, a);
      if (a.length && typeof a[0] !== 'string') return;
      shadeFill(a[0]);
      filled = true;
      crease = false;
      if (jeans && opt.pose === 'sit' && rec.some(function (r) { return r[0] === 'arcTo'; })) { crossedShins(); crease = true; }
    },
    fillRect: function (x, y, w, h) {
      const fs = String(c.fillStyle).toLowerCase();
      if (fs === STRIPE_OLD) { c.fillStyle = PINK; c.fillRect(x, y, w, h); c.fillStyle = fs; return; }
      if (fs === JEANS_OLD) { c.fillStyle = JEANS; c.fillRect(x, y, w, h); c.fillStyle = fs; return; }
      return c.fillRect(x, y, w, h);
    },
    stroke: function () {
      if (arguments.length) return c.stroke.apply(c, arguments);
      const ss = String(c.strokeStyle).toLowerCase();
      // the old crease between the legs gives way to the crossed shins
      if (crease && rec.length === 2 && rec[1][0] === 'quadraticCurveTo') { crease = false; return; }
      if (ss === JEANS_OLD) c.strokeStyle = JEANS;
      if (ss === STRIPE_OLD) c.strokeStyle = PINK;
      if (ss === SHIRT && c.lineWidth >= 10 && rec.length === 2 && rec[1][0] === 'lineTo') {
        // a sleeve: white with pink bands across it
        const sw = c.lineWidth, sw2 = inkW > sw ? sw + (inkW - sw) * 0.32 : sw;
        c.lineWidth = sw2; c.stroke(); c.lineWidth = sw;
        shadeStroke();
        c.save();
        c.setLineDash([sw * 0.2, sw * 0.2]);
        c.lineDashOffset = sw * 0.05;
        c.lineCap = 'butt';
        c.lineWidth = sw2 * 0.9;
        c.strokeStyle = PINK;
        c.stroke();
        c.restore();
        return;
      }
      const q = parse(c.strokeStyle);
      const w = c.lineWidth;
      const isOutline = typeof OUTLINE !== 'undefined' && (ss === OUTLINE || ss === OUTLINE_DEEP);
      if (q && q[3] >= 0.95 && lumOf(q) < 0.2 && !isOutline) {
        if (filled) { c.lineWidth = w * 0.68; c.stroke(); c.lineWidth = w; }
        else { inkW = w; c.stroke(); }
        return;
      }
      if (isOutline) c.stroke();
      else if (inkW > w) { c.lineWidth = w + (inkW - w) * 0.32; c.stroke(); c.lineWidth = w; }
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

function drawnDraw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  const vin = typeof ch.in === 'number' ? ch.in : 1;
  if (vin <= 0) return;

  const pose = p.pose || 'sit';
  const restArms = p.arms || 'down';
  const restFace = p.face || 'smile';

  const kLaugh = clamp(typeof ch.laugh === 'number' ? ch.laugh : 0, 0, 1);
  const kThumbs = clamp(typeof ch.thumbs === 'number' ? ch.thumbs : 0, 0, 1);

  const o = {
    pose: pose,
    arms: restArms,
    face: restFace,
    t: (x && typeof x.t === 'number') ? x.t : 0,
    in: clamp(vin, 0, 1),
    a: 1
  };

  // The stronger of the two arm channels takes the arms; the other rests.
  if (kThumbs > 0 && kThumbs >= kLaugh) {
    o.arms = 'thumbs';
    o.from = restArms;
    o.k = eio(kThumbs);
    o.face = restFace;
  } else if (kLaugh > 0) {
    o.arms = 'laugh';
    o.from = restArms;
    o.k = eio(kLaugh);
    // The face crossfades as the hands reach her cheeks.
    o.face = kLaugh >= 0.5 ? 'laugh' : restFace;
  }

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const r = maya(_shadeCtx(c, { pose: pose }), 0, 0, 1, o);
  c.restore();
  return r;
}
