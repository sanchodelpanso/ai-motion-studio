// A chip's datasheet pin-out drawn in ink on the graph paper (board level, 1 unit = 1 mm), about 300 × 190, lying flat
// on y = 0: read with the camera straight overhead, still clear from the isometric angle. In the middle a square chip
// outline 84 across with a pin-1 notch and seven short pins down each side, numbered, the chip's real logo printed
// inside (logo: a picture id) or its name in monospace while there is none (label); from its left pins thin ink leader
// lines bend once at 45° out to small open circles, each with a line pictogram and its words in uppercase monospace
// (pros: [{icon, text}], up to five); from its right pins the same in red (cons). Every chip gets the same layout, so
// drawings compare side by side. Pictograms by name: speed, slow, memory, control, shield, people, globe, gear,
// puzzle, rocket, clock, brain, check, bug, crash, lock, maze, warning, weight, hourglass, tiny, hand, wrench, code
// (and aliases: fast, safe, secure, team, web, ai, done, error, danger, heavy, wait, complex, small, manual…).
// in draws the outline on from its notch, each pin drawn out as the outline passes it in their numbered order, then
// prints the logo; pros draws the left lines out one by one, each item appearing as its line arrives; cons the same on
// the right, in red. The sides wait for the chip, and an exit (in back to 0) takes them away first.
const S = 84, NOTCH = 6.5, PINS = 7, PITCH = 11, TIP = S / 2 + 10, DOT = 88, RING = 2.4, ICON = 12, SPAN = 56;
const WORDS = DOT + RING + 3 + ICON + 3, MONO = '"JetBrains Mono", Menlo, monospace';
const k01 = (v) => Math.max(0, Math.min(1, v || 0));

function build(p) {
  const g = new THREE.Group();
  // three sheets, one a channel: the chip in the middle, the pros on the left, the cons on the right
  const mid = sheet(112, 96, 0), left = sheet(100, 190, -100), right = sheet(100, 190, 100);
  g.add(mid.mesh, left.mesh, right.mesh);
  g.userData = { mid, left, right, pros: side(left.c, p.pros, -1), cons: side(right.c, p.cons, 1) };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, q = (v) => Math.round(k01(v) * 1000) / 1000;
  // the sides draw only once the chip is there, and go first when it goes (an exit runs in back to 0)
  const kin = q(ch.in), cap = k01((kin - .62) / .38), kp = q(Math.min(ch.pros, cap)), kc = q(Math.min(ch.cons, cap));
  const pic = p.logo ? __asset(p.logo) : null;
  paint(u.mid, kin, `${kin}|${pic ? 'logo' : 'name'}`, (c) => drawChip(c, kin, pic, String(p.label ?? '')));
  paint(u.left, kp, kp, (c) => drawSide(c, u.pros, kp, P.chalk));
  paint(u.right, kc, kc, (c) => drawSide(c, u.cons, kc, P.wrong));
}

// sheet(w, d, x): a canvas of its own (10 px a unit) lying flat on the paper over w × d, centred at x; paint draws on it
// in the drawing's units, (0, 0) the drawing's centre, x across and z towards the viewer. alphaTest drops its empty
// pixels, so the bare canvas never shows (black) even when a fade has left the material opaque
function sheet(w, d, x) {
  const k = 10, cv = new OffscreenCanvas(Math.round(w * k), Math.round(d * k)), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.material.userData = { owner: m.uuid, base: 1 };
  m.material.addEventListener('dispose', () => tex.dispose());
  m.position.set(x, .06, 0); m.userData.flat = true; m.visible = false;
  return { mesh: m, c: cv.getContext('2d'), k, w, d, x, drawn: null };
}
// paint(sheet, k, state, draw): redraws the sheet only when state (what it shows) has changed; hidden while k is 0
function paint(s, k, state, draw) {
  s.mesh.visible = k > 0;
  if (s.drawn === state) return;
  const c = s.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(s.k, 0, 0, s.k, (s.w / 2 - s.x) * s.k, s.d / 2 * s.k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (k > 0) draw(c);
  s.mesh.material.map.needsUpdate = true; s.drawn = state;
}

// the chip: its outline drawn from the notch round to the left, so it passes the pins in their numbered order (down
// the left, up the right), each pin drawn out as the outline passes it; then its print
const R = 3.5, EDGE = S / 2 - R, PERIM = 8 * EDGE - 2 * NOTCH + 2 * Math.PI * R + Math.PI * NOTCH;
// how far along the outline pin i (0 = pin 1) is, as a share of it
const pinAt = (i) => (EDGE - NOTCH + Math.PI * R / 2 + (i < PINS ? EDGE + (i - (PINS - 1) / 2) * PITCH : 5 * EDGE + Math.PI * R + (i - PINS - (PINS - 1) / 2) * PITCH)) / PERIM;
function drawChip(c, k, pic, label) {
  const h = S / 2, a = k01(k / .62);
  c.strokeStyle = c.fillStyle = P.chalk;
  if (a > 0) {
    c.lineWidth = 1.2; c.setLineDash(a < 1 ? [a * PERIM, PERIM] : []);
    c.beginPath(); c.moveTo(-NOTCH, -h);
    c.arcTo(-h, -h, -h, h, R); c.arcTo(-h, h, h, h, R); c.arcTo(h, h, h, -h, R); c.arcTo(h, -h, 0, -h, R);
    c.lineTo(NOTCH, -h); c.arc(0, -h, NOTCH, 0, Math.PI); c.closePath(); c.stroke();
    c.setLineDash([]);
  }
  c.font = `500 3.6px ${MONO}`; c.textBaseline = 'middle';
  for (let i = 0; i < PINS * 2; i++) {
    const e = k01((a - pinAt(i)) / .08);
    if (e <= 0) continue;
    const sx = i < PINS ? -1 : 1, z = ((i < PINS ? i : 2 * PINS - 1 - i) - (PINS - 1) / 2) * PITCH;
    c.lineWidth = 1.7; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(sx * h, z); c.lineTo(sx * (h + (TIP - h) * e), z); c.stroke();
    c.globalAlpha = e; c.fillStyle = P.chalkSoft; c.textAlign = sx < 0 ? 'left' : 'right';
    c.fillText(String(i + 1), sx * (h - 4), z + .2);
    c.globalAlpha = 1; c.fillStyle = P.chalk;
  }
  c.lineCap = 'round';
  const f = eio((k - .62) / .38);
  if (f <= 0) return;
  c.globalAlpha = f;
  if (pic) {
    const s = Math.min(44 / pic.w, 44 / pic.h);
    c.drawImage(pic.img, -pic.w * s / 2, 2 - pic.h * s / 2, pic.w * s, pic.h * s);
  } else if (label) {
    c.font = `500 20px ${MONO}`; c.textAlign = 'center';
    const fit = Math.min(1, 56 / c.measureText(label).width);
    c.save(); c.translate(0, 2); c.scale(fit, fit); c.fillText(label, 0, 0); c.restore();
  }
  c.globalAlpha = 1;
}

// side(c, list, sx): one side's items laid out once: rows spread over ±SPAN, each led from the pin nearest its share
// of the side; the words in one line, or two, or smaller, to fit the column
function side(c, list, sx) {
  const items = (Array.isArray(list) ? list : []).slice(0, 5).map(v => typeof v === 'string' ? { icon: v, text: v } : v || {});
  const n = items.length, pitch = Math.min(SPAN, 2 * SPAN / Math.max(1, n - 1));
  return items.map((v, i) => {
    const z = (i - (n - 1) / 2) * pitch, zp = Math.sign(z) * Math.round(Math.abs(z) / SPAN * 3) * PITCH;
    const path = [[sx * (TIP - .6), zp], [sx * (TIP + Math.abs(z - zp)), z], [sx * (DOT - RING), z]];
    return { sx, z, path, icon: String(v.icon ?? '').trim().toLowerCase(), ...words(c, String(v.text ?? '').trim().toUpperCase(), 150 - WORDS - 1) };
  });
}
function words(c, text, max) {
  let size = 7.2, lines = [text];
  c.font = `500 ${size}px ${MONO}`;
  if (c.measureText(text).width > max && text.includes(' ')) {
    const cut = [...text.matchAll(/ /g)].map(m => m.index).sort((x, y) => Math.abs(x - text.length / 2) - Math.abs(y - text.length / 2))[0];
    lines = [text.slice(0, cut), text.slice(cut + 1)];
  }
  const widest = Math.max(...lines.map(l => c.measureText(l).width));
  if (widest > max) size *= max / widest;
  c.font = `500 ${size}px ${MONO}`;
  return { lines, size, widths: lines.map(l => c.measureText(l).width) };
}
function drawSide(c, items, k, col) {
  c.strokeStyle = c.fillStyle = col;
  items.forEach((it, i) => {
    const u = k01(k * items.length - i), sx = it.sx;
    if (u <= 0) return;
    // the leader, drawn out from its pin
    c.lineWidth = .8; c.beginPath();
    let rest = eio(u / .6) * it.path.reduce((s, q, j) => j ? s + Math.hypot(q[0] - it.path[j - 1][0], q[1] - it.path[j - 1][1]) : 0, 0);
    c.moveTo(...it.path[0]);
    for (let j = 1; j < it.path.length && rest > 0; j++) {
      const [x0, z0] = it.path[j - 1], [x1, z1] = it.path[j], l = Math.hypot(x1 - x0, z1 - z0), f = Math.min(1, rest / (l || 1));
      c.lineTo(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f); rest -= l;
    }
    c.stroke();
    // its open circle, closing round as the line arrives
    const b = k01((u - .56) / .14), cx = sx * DOT, a0 = sx < 0 ? 0 : Math.PI;
    if (b > 0) { c.beginPath(); c.arc(cx, it.z, RING, a0, a0 + sx * b * Math.PI * 2, sx < 0); c.stroke(); }
    // the pictogram, wiped on away from the circle
    const w = k01((u - .64) / .16), ix = sx * (DOT + RING + 3 + ICON / 2);
    if (w > 0) {
      c.save();
      c.beginPath(); c.rect(sx < 0 ? ix + ICON / 2 + 1 - w * (ICON + 2) : ix - ICON / 2 - 1, it.z - ICON / 2 - 1, w * (ICON + 2), ICON + 2); c.clip();
      c.translate(ix - ICON / 2, it.z - ICON / 2); c.scale(ICON / 24, ICON / 24); c.lineWidth = 1.9;
      pictogram(c, it.icon);
      c.restore();
    }
    // the words, typed on
    const t = k01((u - .72) / .28), all = it.lines.join('').length;
    let shown = Math.floor(t * all + .5);
    if (shown <= 0) return;
    c.font = `500 ${it.size}px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    it.lines.forEach((l, j) => {
      const z = it.z + (j - (it.lines.length - 1) / 2) * it.size * 1.12, x = sx < 0 ? -WORDS - it.widths[j] : WORDS;
      if (shown > 0) c.fillText(l.slice(0, shown), x, z + it.size * .04);
      shown -= l.length;
    });
  });
}

// the pictograms: simple line icons in a 24 box, stroked 1.9 in the ink of their line (f: filled parts; mirror: the
// path drawn again mirrored about the middle; turn: degrees clockwise about the middle)
const O = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const star = (n, rs, ri) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? ri : rs[(i / 2) % rs.length]; return `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`; }).join('') + 'Z';
const cog = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, p = (r, d) => `${(12 + Math.cos(a + d) * r).toFixed(2)} ${(12 + Math.sin(a + d) * r).toFixed(2)}`; return `${i ? 'L' : 'M'}${p(7.4, -.25)}L${p(9.8, -.15)}L${p(9.8, .15)}L${p(7.4, .25)}`; }).join('') + 'Z';
const GAUGE = 'M4.2 19.5A9 9 0 1 1 19.8 19.5';
const ICONS = {
  speed: { s: `${GAUGE}M12 15L16.9 10.5`, f: O(12, 15, 1.8) },
  slow: { s: `${GAUGE}M12 15L5.8 12.9`, f: O(12, 15, 1.8) },
  memory: { s: 'M2.4 6.4H21.6V16H2.4ZM6.6 16V19.6M10.2 16V19.6M13.8 16V19.6M17.4 16V19.6', f: 'M5.2 9.2h3.6v4h-3.6ZM10.2 9.2h3.6v4h-3.6ZM15.2 9.2h3.6v4h-3.6Z' },
  control: { s: `M3 6H12.6M17.4 6H21M3 12H5.6M10.4 12H21M3 18H14.6M19.4 18H21${O(15, 6, 2.4)}${O(8, 12, 2.4)}${O(17, 18, 2.4)}` },
  shield: { s: 'M12 2.8L19.8 5.8V11.4C19.8 16.2 16.6 19.6 12 21.4C7.4 19.6 4.2 16.2 4.2 11.4V5.8Z' },
  people: { s: `${O(9, 7.6, 3.4)}M2.8 20.6V19C2.8 15.9 5.2 13.8 8.2 13.8H9.8C12.8 13.8 15.2 15.9 15.2 19V20.6M15.6 4.4C17.4 4.6 18.8 6 18.8 7.8C18.8 9.6 17.4 11 15.6 11.2M17.8 14C20 14.6 21.2 16.4 21.2 19V20.6` },
  globe: { s: `${O(12, 12, 9.4)}M12 2.6C8.6 5.4 7.6 9 7.6 12C7.6 15 8.6 18.6 12 21.4C15.4 18.6 16.4 15 16.4 12C16.4 9 15.4 5.4 12 2.6ZM2.6 12H21.4` },
  gear: { s: `${cog}${O(12, 12, 3)}` },
  puzzle: { s: 'M4 7.6H8.4A2.6 2.6 0 1 1 13.2 7.6H17V11.4A2.6 2.6 0 1 1 17 16.2V20.4H4Z' },
  rocket: { s: `M12 2.6C15.4 5.6 16.2 9.6 15.8 15H8.2C7.8 9.6 8.6 5.6 12 2.6Z${O(12, 9.2, 1.8)}M8.4 11.6L5.4 15.6V17L8.2 15.6M15.6 11.6L18.6 15.6V17L15.8 15.6M10.2 17.6L12 21.2L13.8 17.6`, turn: 45 },
  clock: { s: `${O(12, 12, 9.4)}M12 6.6V12L15.6 14` },
  brain: { s: 'M12 5.4C11.2 3.6 7.8 3.4 7 5.6C4.6 5.8 3.4 8.4 4.6 10.4C2.8 11.8 3.2 15.2 5.6 15.8C5.8 18.6 9 19.8 10.8 18.2C11.4 19.4 12 19.6 12 19.6V5.4M7.4 9.2C8.9 9.2 9.8 10.3 9.6 11.8M6.8 13.2C7.9 13.4 8.6 14.4 8.4 15.6', mirror: true },
  check: { s: 'M4.6 12.6L9.6 17.6L19.6 6.8' },
  bug: { s: 'M7 14A5 6.2 0 1 0 17 14A5 6.2 0 1 0 7 14ZM9 8.6C9 6.4 10.3 5.2 12 5.2C13.7 5.2 15 6.4 15 8.6M12 8.6V20.2M7.2 11L3.6 9.4M7 14.6H3M7.6 18L4.2 19.8M16.8 11L20.4 9.4M17 14.6H21M16.4 18L19.8 19.8M10.4 5.6L8.8 3.2M13.6 5.6L15.2 3.2' },
  crash: { s: star(9, [10, 8.2, 9.8, 8.6, 10.2, 8, 9.6, 8.4, 9.9], 4.9) },
  lock: { s: 'M5.4 10.6H18.6V20.6H5.4ZM8.2 10.6V7.6C8.2 5.4 9.9 3.6 12 3.6C14.1 3.6 15.8 5.4 15.8 7.6V10.6M12 15V17.4', f: O(12, 14.8, 1.5) },
  maze: { s: 'M9.6 3H21V21H3V3H6M7 7H14.4M17 7V17H7V7M17 12H21M11 11H13V17M3 14.5H7' },
  warning: { s: 'M12 3.4L21.4 19.8H2.6ZM12 9.4V14', f: O(12, 16.9, 1.25) },
  weight: { s: `M6.6 9.2H17.4L20.6 20.6H3.4Z${O(12, 5.9, 2.6)}` },
  hourglass: { s: 'M5.6 3H18.4M5.6 21H18.4M7.4 3C7.4 8.6 11.6 9.6 11.6 12C11.6 14.4 7.4 15.4 7.4 21M16.6 3C16.6 8.6 12.4 9.6 12.4 12C12.4 14.4 16.6 15.4 16.6 21', f: 'M9.4 19.6L12 16.6L14.6 19.6Z' },
  tiny: { s: 'M9.6 9.6H14.4V14.4H9.6ZM3.6 3.6L7.6 7.6M7.6 4.4V7.6H4.4M20.4 3.6L16.4 7.6M16.4 4.4V7.6H19.6M3.6 20.4L7.6 16.4M4.4 16.4H7.6V19.6M20.4 20.4L16.4 16.4M19.6 16.4H16.4V19.6' },
  hand: { s: 'M9 12V5.6A1.5 1.5 0 0 1 12 5.6V11M12 11V4A1.5 1.5 0 0 1 15 4V11M15 11V5.6A1.5 1.5 0 0 1 18 5.6V12M18 12V14.6C18 18.4 15.6 21 12.2 21C9.8 21 8.4 20 7.2 18.4L4.2 14.2A1.4 1.4 0 0 1 6.4 12.6L9 15V12' },
  wrench: { s: 'M13.4 13L6 20.4A1.7 1.7 0 0 1 3.6 18L11 10.6A5.2 5.2 0 0 1 17.6 3.8L15 6.4L15.6 8.4L17.6 9L20.2 6.4A5.2 5.2 0 0 1 13.4 13Z' },
  code: { s: 'M8.6 7L3.6 12L8.6 17M15.4 7L20.4 12L15.4 17M13.4 5L10.6 19' },
};
const ALIAS = { fast: 'speed', performance: 'speed', safe: 'shield', safety: 'shield', secure: 'lock', security: 'lock', team: 'people', community: 'people', users: 'people', web: 'globe', world: 'globe', portable: 'globe', settings: 'gear', modular: 'puzzle', libraries: 'puzzle', launch: 'rocket', time: 'clock', ai: 'brain', smart: 'brain', ok: 'check', done: 'check', easy: 'check', error: 'crash', boom: 'crash', danger: 'warning', unsafe: 'warning', risk: 'warning', heavy: 'weight', bloat: 'weight', wait: 'hourglass', compile: 'hourglass', complex: 'maze', hard: 'maze', small: 'tiny', light: 'tiny', manual: 'hand', 'by hand': 'hand', tool: 'wrench', tools: 'wrench', fix: 'wrench', syntax: 'code', ram: 'memory' };
const PATHS = {};
function pictogram(c, name) {
  const key = ICONS[name] ? name : ALIAS[name], ic = ICONS[key];
  if (!ic) return;
  const d = PATHS[key] || (PATHS[key] = { s: new Path2D(ic.s), f: ic.f && new Path2D(ic.f) });
  const draw = () => { c.stroke(d.s); if (d.f) c.fill(d.f); };
  if (ic.turn) { c.translate(12, 12); c.rotate(ic.turn * Math.PI / 180); c.translate(-12, -12); }
  draw();
  if (ic.mirror) { c.translate(24, 0); c.scale(-1, 1); draw(); }
}
