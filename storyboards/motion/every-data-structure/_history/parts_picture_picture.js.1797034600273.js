// Shared by the data-structures parts: one frame of 1600 × 900 px (1 px = 1 unit at the home shot), the ground line
// at y = 690 (the camera looks at y = 240). Every part draws on a card of the whole frame, so all of them share these coordinates.
const FW = 1600, FH = 900, GY = 690;
const P = {
  txt: (c, t, x, y, s, o = {}) => DS.textEm(c, String(t), x, y, s, { face: o.face ?? 'label', align: o.align ?? 'center', base: o.base ?? 'middle', col: o.col ?? 'ink' }),
  path: (c, o = {}) => { c.strokeStyle = DS.color(o.col ?? 'line'); c.lineWidth = o.lw ?? 2.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(o.dash ?? []); },
  box: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); KIT2D.rr(c, x, y, w, h, o.r ?? 6); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  line: (c, x0, y0, x1, y1, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); },
  head: (c, x, y, an, o = {}) => { const s = o.hs ?? 10; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, { ...o, dash: [] }); c.beginPath(); c.moveTo(x - s * Math.cos(an - 0.45), y - s * Math.sin(an - 0.45)); c.lineTo(x, y); c.lineTo(x - s * Math.cos(an + 0.45), y - s * Math.sin(an + 0.45)); c.stroke(); c.restore(); },
  arrow: (c, x0, y0, x1, y1, o = {}) => { P.line(c, x0, y0, x1, y1, o); P.head(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), o); },
  // a leap from (x0, y0) to (x1, y1) rising by lift (falling when negative), an arrow head where it lands
  arc: (c, x0, y0, x1, y1, lift, o = {}) => { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - lift * 2; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.restore(); if (o.head !== false) P.head(c, x1, y1, Math.atan2(y1 - my, x1 - mx), o); },
  dot: (c, x, y, r, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  hatch: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 0.55; c.beginPath(); c.rect(x, y, w, h); c.clip(); P.path(c, { col: o.col ?? 'muted', lw: 1.2 }); const g = o.gap ?? 9; c.beginPath(); for (let k = -h; k < w; k += g) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore(); },
  // the ≈ sign, the jump mark (a small leaping arc) and the arrow mark, drawn (the type has no such glyphs)
  approx: (c, x, y, s, o = {}) => { c.save(); P.path(c, { lw: s * 0.13, ...o }); for (const dy of [-s * 0.18, s * 0.18]) { c.beginPath(); c.moveTo(x - s * 0.42, y + dy); c.bezierCurveTo(x - s * 0.2, y + dy - s * 0.24, x + s * 0.2, y + dy + s * 0.24, x + s * 0.42, y + dy); c.stroke(); } c.restore(); },
  jump: (c, x, y, s, o = {}) => { P.arc(c, x - s * 0.45, y + s * 0.3, x + s * 0.45, y + s * 0.3, s * 0.34, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  point: (c, x, y, s, o = {}) => { P.arrow(c, x - s * 0.45, y, x + s * 0.45, y, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  marks: (c, m, x, y, s, o = {}) => { let px = x; for (const k of m) { if (k === 'j') P.jump(c, px + s * 0.5, y, s, o); else if (k === 'a') P.point(c, px + s * 0.5, y, s, o); else if (k === 'x') { P.point(c, px + s * 0.5, y, s, { ...o, col: 'muted' }); P.line(c, px, y + s * 0.3, px + s, y - s * 0.3, { col: 'ink', lw: s * 0.12 }); } else P.approx(c, px + s * 0.5, y, s, o); px += s * 1.25; } return px - x; },
  card: (draw, z) => { const m = DS.printFront(FW, FH, (c, w, h, st) => { if (st) draw(c, st); }, { ppu: 2, state: null }); m.position.set(0, GY - FH / 2, z ?? 0); m.userData.face = 'camera'; return m; },
  spec: (p) => { try { return JSON.parse(p.spec || '{}'); } catch (e) { return {}; } },
};

// The picture: the structure as textbooks draw it, in pencil on the paper above the strip. spec (JSON): kind + its own
// fields. It keeps to the frame's middle (x 390…1210, y 60…520). Orange (hero) only on what breaks.
const NODE = (c, x, y, t, o = {}) => { const r = o.r ?? 24; P.dot(c, x, y, r, { fill: o.fill ?? 'cream', lw: o.lw ?? 2.4, col: o.col, a: o.a }); if (t != null) P.txt(c, t, x, y + 1, o.s ?? 18, { face: o.face ?? 'strong', col: o.fill === 'chip' ? 'cream' : (o.tc ?? 'ink') }); };
const LINK = (c, x0, y0, x1, y1, r0, r1, o = {}) => { const an = Math.atan2(y1 - y0, x1 - x0), ax = x0 + Math.cos(an) * r0, ay = y0 + Math.sin(an) * r0, bx = x1 - Math.cos(an) * r1, by = y1 - Math.sin(an) * r1; (o.head ? P.arrow : P.line)(c, ax, ay, bx, by, o); };
const CELL = (c, x, y, w, h, t, o = {}) => { P.box(c, x, y, w, h, { fill: o.fill ?? 'cream', lw: o.lw ?? 2.4, r: o.r ?? 6, col: o.col, dash: o.dash }); if (t != null && t !== '') P.txt(c, t, x + w / 2, y + h / 2 + 1, o.s ?? 19, { face: o.face ?? 'strong', col: o.fill === 'chip' ? 'cream' : (o.tc ?? 'ink') }); };
const GRIND = (c, x, y, s, key) => { P.box(c, x - s / 2, y - s / 2, s, s, { fill: 'rest', lw: 2.4, r: s * 0.18 }); c.save(); P.path(c, { lw: 2 }); c.beginPath(); for (let k = 0; k <= 6; k++) { const px = x - s * 0.3 + k * s * 0.1, py = y + (k % 2 ? -1 : 1) * s * 0.16; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); c.restore(); if (key != null) P.txt(c, key, x, y + s / 2 + 12, 13, { face: 'numeral', col: 'muted' }); };
// small drawings of the shapes (scene 1 and the last frame)
const ICON = {
  tree: (c, x, y, s, o) => { const L = [[0, -0.36], [-0.26, -0.02], [0.26, -0.02], [-0.4, 0.32], [-0.13, 0.32], [0.13, 0.32], [0.4, 0.32]]; [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => P.line(c, x + L[a][0] * s, y + L[a][1] * s, x + L[b][0] * s, y + L[b][1] * s, o)); L.forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.075, { ...o, fill: 'paper' })); },
  ring: (c, x, y, s, o) => { for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; c.save(); c.translate(x + Math.cos(an) * s * 0.33, y + Math.sin(an) * s * 0.33); c.rotate(an + Math.PI / 2); P.box(c, -s * 0.115, -s * 0.075, s * 0.23, s * 0.15, { ...o, r: 3 }); c.restore(); } },
  web: (c, x, y, s, o) => { const L = [[-0.38, -0.2], [-0.05, -0.38], [0.36, -0.24], [0.4, 0.2], [0.02, 0.36], [-0.36, 0.22], [0, 0]]; [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4], [1, 6], [3, 6], [0, 4]].forEach(([a, b]) => P.line(c, x + L[a][0] * s, y + L[a][1] * s, x + L[b][0] * s, y + L[b][1] * s, { ...o, lw: (o.lw ?? 2) * 0.8 })); L.forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.07, { ...o, fill: 'paper' })); },
  row: (c, x, y, s, o) => { for (let i = 0; i < 5; i++) P.box(c, x - s * 0.45 + i * s * 0.18, y - s * 0.1, s * 0.16, s * 0.2, { ...o, r: 3 }); },
  chain: (c, x, y, s, o) => { for (let i = 0; i < 3; i++) { P.box(c, x - s * 0.45 + i * s * 0.34, y - s * 0.1, s * 0.2, s * 0.2, { ...o, r: 3 }); if (i < 2) P.arrow(c, x - s * 0.24 + i * s * 0.34, y, x - s * 0.12 + i * s * 0.34, y, { ...o, hs: s * 0.05 }); } },
  table: (c, x, y, s, o) => { for (let i = 0; i < 8; i++) { const bx = x - s * 0.4 + (i % 4) * s * 0.2, by = y - s * 0.2 + Math.floor(i / 4) * s * 0.2; if (i === 2 || i === 5) P.hatch(c, bx, by, s * 0.2, s * 0.2, { gap: 6 }); P.box(c, bx, by, s * 0.2, s * 0.2, { ...o, r: 1 }); } },
  trie: (c, x, y, s, o) => { const top = [0, -0.36], mid = [[-0.3, 0], [0, 0], [0.3, 0]], bot = [[-0.4, 0.34], [-0.2, 0.34], [0, 0.34], [0.2, 0.34], [0.4, 0.34]]; mid.forEach(m => P.line(c, x, y + top[1] * s, x + m[0] * s, y, o)); [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4]].forEach(([a, b]) => P.line(c, x + mid[a][0] * s, y, x + bot[b][0] * s, y + bot[b][1] * s, o)); [top, ...mid, ...bot].forEach(([dx, dy]) => P.dot(c, x + dx * s, y + dy * s, s * 0.06, { ...o, fill: 'paper' })); },
  pages: (c, x, y, s, o) => { P.box(c, x - s * 0.22, y - s * 0.3, s * 0.44, s * 0.16, { ...o, r: 3 }); for (let i = 0; i < 3; i++) { P.line(c, x + (i - 1) * s * 0.14, y - s * 0.14, x + (i - 1) * s * 0.32, y + s * 0.12, o); P.box(c, x + (i - 1) * s * 0.32 - s * 0.14, y + s * 0.12, s * 0.28, s * 0.16, { ...o, r: 3 }); } },
  files: (c, x, y, s, o) => { [0.3, 0.55, 0.9].forEach((w, i) => P.box(c, x - s * 0.45, y - s * 0.3 + i * s * 0.22, s * w, s * 0.15, { ...o, r: 3 })); },
  bits: (c, x, y, s, o) => { '0110100101'.split('').forEach((b, i) => P.txt(c, b, x - s * 0.4 + i * s * 0.09, y, s * 0.16, { face: 'numeral', col: o.col ?? 'ink' })); },
};
const PIC = {
  shapes: (c, S) => { c.save(); c.globalAlpha = 0.8; [['tree', 560], ['ring', 800], ['web', 1040]].forEach(([k, x]) => { ICON[k](c, x, 280, 250, { col: 'ink', lw: 2.2 }); P.line(c, x, 420, x, 500, { col: 'muted', dash: [5, 7], lw: 1.8 }); P.head(c, x, 502, Math.PI / 2, { col: 'muted', lw: 1.8, hs: 9 }); }); c.restore(); },
  all: (c, S) => { c.save(); c.globalAlpha = 0.55; ['row', 'ring', 'chain', 'table', 'tree', 'trie', 'web', 'pages', 'files', 'bits'].forEach((k, i) => ICON[k](c, 480 + (i % 5) * 160, 190 + Math.floor(i / 5) * 190, 150, { col: 'ink', lw: 1.8 })); c.restore(); },
  row: (c, S) => { const n = S.names.length, w = 80, x0 = 800 - n * w / 2, y = 250; S.names.forEach((t, i) => { const on = i === S.on; CELL(c, x0 + i * w + 3, y, w - 6, 66, t, { fill: on ? 'chip' : 'cream', s: 21 }); P.txt(c, i, x0 + i * w + w / 2, y - 20, 17, { face: 'numeral', col: on ? 'ink' : 'muted' }); }); },
  chain: (c, S) => { const n = S.names.length, w = 128, x0 = 800 - n * w / 2, y = 250; S.names.forEach((t, i) => { CELL(c, x0 + i * w + 4, y, 86, 66, t, { s: 21 }); if (i < n - 1) P.arrow(c, x0 + i * w + 94, y + 33, x0 + (i + 1) * w, y + 33, { lw: 2.6 }); }); },
  // a name through the grinder to a slot of the table; a third of the slots empty
  table: (c, S) => { const y = 150; P.txt(c, S.name, 520, y, 28, { face: 'strong' }); P.arrow(c, 578, y, 640, y, { lw: 2.6 }); GRIND(c, 690, y, 70); P.arrow(c, 740, y, 802, y, { lw: 2.6 }); P.txt(c, S.slot, 880, y, 30, { face: 'numeral' });
    const w = 78, n = S.slots.length / 2, x0 = 800 - n * w / 2; S.slots.forEach((t, i) => { const bx = x0 + (i % n) * w, by = 270 + Math.floor(i / n) * 74, on = t === S.name; if (t === '') P.hatch(c, bx + 3, by, w - 6, 62); CELL(c, bx + 3, by, w - 6, 62, t, { fill: t === '' ? undefined : on ? 'chip' : 'cream', s: 19 }); }); DS.captionDraw(c, S.note ?? '', 800, 452, { size: 16, align: 'center' }); },
  // a tree of values: [text, parent index]; a search tree draws arrows, a heap plain lines
  tree: (c, S) => { const lv = [[800], [600, 1000], [500, 700, 900, 1100], [450, 550, 650, 750, 850, 950, 1050, 1150]], pos = (i) => { const d = Math.floor(Math.log2(i + 1)); return [lv[d][i + 1 - (1 << d)], 110 + d * (S.gap ?? 120)]; }, r = S.r ?? 34;
    S.nodes.forEach((t, i) => { if (!i || t == null) return; const [x, y] = pos(i), [px, py] = pos((i - 1) >> 1); LINK(c, px, py, x, y, r, r, { head: !!S.arrows, lw: 2.4 }); });
    S.nodes.forEach((t, i) => { if (t == null) return; const [x, y] = pos(i); NODE(c, x, y, t, { r, s: S.s ?? 19, fill: (S.on ?? []).includes(i) ? 'chip' : 'cream' }); if (S.slots) P.txt(c, i, x + r + 12, y - r + 4, 15, { face: 'numeral', col: 'muted' }); }); },
  trie: (c, S) => { const R = 26, root = [620, 90], l1 = [['a', 440], ['l', 560], ['m', 680], ['s', 800]], l2 = [['a', 580], ['i', 680], ['o', 780]], l3 = [['a', 580], ['k', 680], ['l', 780]], on = { lw: 3.6 }, off = { lw: 2, col: 'muted' };
    l1.forEach(([t, x]) => LINK(c, root[0], root[1], x, 200, 14, R, { head: true, ...(t === 'm' ? on : off) })); l2.forEach(([t, x]) => LINK(c, 680, 200, x, 310, R, R, { head: true, ...(t === 'i' ? on : off) })); l3.forEach(([t, x]) => LINK(c, 680, 310, x, 420, R, R, { head: true, ...(t === 'a' ? on : off) }));
    P.dot(c, root[0], root[1], 12, { fill: 'ink', col: false }); l1.forEach(([t, x]) => NODE(c, x, 200, t, { r: R, fill: t === 'm' ? 'chip' : 'cream', s: 22 })); l2.forEach(([t, x]) => NODE(c, x, 310, t, { r: R, fill: t === 'i' ? 'chip' : 'cream', s: 22 })); l3.forEach(([t, x]) => NODE(c, x, 420, t, { r: R, fill: t === 'a' ? 'chip' : 'cream', s: 22 }));
    const lx = 900, ly = 250; P.line(c, 610, 420, lx - 6, 420, { dash: [5, 6], lw: 1.8, col: 'muted' }); P.box(c, lx, ly, 280, 210, { fill: 'cream', lw: 2.4, r: 10 }); DS.captionDraw(c, 'best five under mia', lx + 18, ly + 26, { size: 15 }); S.best.forEach(([t, n], i) => { P.txt(c, t, lx + 20, ly + 62 + i * 29, 19, { align: 'left', face: i ? 'label' : 'strong' }); P.txt(c, n, lx + 262, ly + 62 + i * 29, 16, { align: 'right', face: 'numeral', col: 'muted' }); });
    [[720, 190], [720, 300]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) P.line(c, x, y + k * 7, x + 26, y + k * 7, { lw: 1.6, col: 'muted' }); }); },
  web: (c, S) => { const N = 9, pos = (i) => { const an = -Math.PI / 2 + i * 2 * Math.PI / N; return [800 + Math.cos(an) * 250, 290 + Math.sin(an) * 195]; }, R = 26;
    S.links.forEach(([a, b]) => { const [x0, y0] = pos(a - 1), [x1, y1] = pos(b - 1), on = a === S.on; if (!on) LINK(c, x0, y0, x1, y1, R, R, { head: true, lw: 1.5, col: 'muted', hs: 8 }); });
    S.links.forEach(([a, b]) => { const [x0, y0] = pos(a - 1), [x1, y1] = pos(b - 1); if (a === S.on) LINK(c, x0, y0, x1, y1, R, R, { head: true, lw: 3.6, hs: 13 }); });
    for (let i = 0; i < N; i++) { const [x, y] = pos(i), on = i + 1 === S.on; NODE(c, x, y, i + 1, { r: R, fill: on ? 'chip' : 'cream', s: 21, face: 'numeral' }); } },
  // an LRU cache: a table of slots that jump to entries, the entries in a two-way chain from front to back
  lru: (c, S) => { const n = S.names.length, w = 126, x0 = 470, y = 330; DS.captionDraw(c, 'front', x0 + 43, y + 96, { size: 15, align: 'center' }); DS.captionDraw(c, 'back', x0 + (n - 1) * w + 43, y + 96, { size: 15, align: 'center' });
    S.names.forEach((t, i) => { CELL(c, x0 + i * w, y, 86, 62, t, { fill: i === S.on ? 'chip' : 'cream', s: 20 }); if (i < n - 1) { P.arrow(c, x0 + i * w + 90, y + 22, x0 + (i + 1) * w - 4, y + 22, { lw: 2.2, hs: 8 }); P.arrow(c, x0 + (i + 1) * w - 4, y + 42, x0 + i * w + 90, y + 42, { lw: 2.2, hs: 8 }); } });
    const sy = 110, sw = 62; S.slots.forEach((t, i) => { if (t === '') P.hatch(c, x0 + i * sw + 150, sy, sw - 4, 50); CELL(c, x0 + i * sw + 150, sy, sw - 4, 50, t === '' ? '' : '', { fill: t === '' ? undefined : i === S.slot ? 'chip' : 'cream' }); if (t !== '') P.dot(c, x0 + i * sw + 150 + (sw - 4) / 2, sy + 25, 4, { fill: i === S.slot ? 'cream' : 'ink', col: false }); });
    DS.captionDraw(c, 'hash map', x0 + 132, sy + 25, { size: 15, align: 'right' }); const tx = x0 + S.on * w + 43; P.arc(c, x0 + S.slot * sw + 150 + (sw - 4) / 2, sy + 54, tx, y - 6, -52, { lw: 3.2 });
    P.arc(c, tx, y + 70, x0 + 43, y + 70, -34, { lw: 2.2, dash: [6, 6], col: 'ink' }); },
  // a B+ tree: wide pages, few levels; one page opened
  btree: (c, S) => { const pg = (x, y, w, on, k = 7) => { P.box(c, x - w / 2, y, w, 38, { fill: on ? 'chip' : 'cream', lw: on ? 3 : 2.2, r: 5 }); for (let i = 1; i < k; i++) P.line(c, x - w / 2 + i * w / k, y + 6, x - w / 2 + i * w / k, y + 32, { lw: 1.4, col: on ? 'cream' : 'muted' }); };
    const l2 = [460, 630, 800, 970, 1140], l3 = [], on2 = 2, on3 = 9; for (let i = 0; i < 20; i++) l3.push(430 + i * 39);
    l2.forEach((x, i) => P.line(c, 800 + (i - 2) * 46, 108, x, 168, { lw: i === on2 ? 3.2 : 1.6, col: i === on2 ? 'ink' : 'muted' })); l3.forEach((x, i) => { const p = Math.floor(i / 4); P.line(c, l2[p] + ((i % 4) - 1.5) * 30, 206, x, 262, { lw: i === on3 ? 3.2 : 1.2, col: i === on3 ? 'ink' : 'muted' }); });
    pg(800, 70, 250, true, 9); l2.forEach((x, i) => pg(x, 168, 150, i === on2)); l3.forEach((x, i) => pg(x, 262, 34, i === on3, 3));
    DS.captionDraw(c, 'in memory', 1000, 89, { size: 15 }); P.line(c, 400, 232, 1200, 232, { dash: [4, 8], lw: 1.4, col: 'muted' }); DS.captionDraw(c, 'on disk', 1128, 245, { size: 14 });
    const x0 = 420, y = 372, w = 760; P.line(c, l3[on3] - 14, 302, x0 + 20, y, { lw: 1.4, col: 'muted', dash: [4, 5] }); P.line(c, l3[on3] + 14, 302, x0 + w - 20, y, { lw: 1.4, col: 'muted', dash: [4, 5] }); P.box(c, x0, y, w, 70, { fill: 'cream', lw: 2.6, r: 8 });
    S.page.forEach((t, i) => { const cx = x0 + (i + 0.5) * w / S.page.length, num = /^\d/.test(t); if (num) P.box(c, cx - 30, y + 18, 60, 34, { fill: 'rest', lw: 1.4, r: 4 }); P.txt(c, t, cx, y + 36, num ? 16 : 21, { face: num ? 'numeral' : 'strong', col: t === S.name ? 'ink' : num ? 'ink' : 'muted' }); if (t === S.name) P.line(c, cx - 24, y + 54, cx + 24, y + 54, { lw: 3 }); });
    const T = S.count, tx = 800 - (T.length - 1) * 95; T.forEach((t, i) => { P.txt(c, t, tx + i * 190, 482, i ? 22 : 24, { face: 'numeral' }); if (i < T.length - 1) P.arrow(c, tx + i * 190 + 82, 482, tx + i * 190 + 112, 482, { lw: 2.2, hs: 8 }); }); },
  // an LSM tree: changes sorted in memory, flushed as files, files merged into bigger ones
  lsm: (c, S) => { const file = (x, y, w, t, o = {}) => { P.box(c, x, y, w, 40, { fill: o.fill ?? 'cream', lw: 2.2, r: 5, dash: o.dash }); for (let k = 12; k < w - 8; k += 14) P.line(c, x + k, y + 9, x + k, y + 31, { lw: 1.3, col: 'muted' }); if (t) DS.captionDraw(c, t, x - 14, y + 20, { size: 14, align: 'right' }); };
    DS.captionDraw(c, 'in memory, sorted', 800, 78, { size: 15, align: 'center' }); ['ana', 'eli', 'kai', 'mia', 'zoe'].forEach((t, i) => CELL(c, 610 + i * 76, 96, 72, 46, t, { s: 17, fill: 'rest' }));
    P.arrow(c, 800, 150, 800, 196, { lw: 2.6 }); DS.captionDraw(c, 'one pass', 818, 172, { size: 14 });
    [0, 1, 2, 3].forEach(i => file(520 + i * 150, 206, 120, i ? '' : 'new')); [0, 1].forEach(i => file(520 + i * 300, 310, 270, i ? '' : 'merged')); file(520, 414, 570, 'older');
    P.arrow(c, 580, 250, 620, 306, { dash: [5, 5], lw: 2 }); P.arrow(c, 730, 250, 690, 306, { dash: [5, 5], lw: 2 }); P.arrow(c, 655, 354, 720, 410, { dash: [5, 5], lw: 2 }); P.arrow(c, 955, 354, 890, 410, { dash: [5, 5], lw: 2 }); },
  // a Bloom filter: a name through seven grinders, seven offsets
  gate: (c, S) => { P.txt(c, S.name, 800, 96, 30, { face: 'strong' }); S.offs.forEach((o, i) => { const x = 485 + i * 105; P.line(c, 800 + (i - 3) * 16, 118, x, 172, { lw: 1.8 }); GRIND(c, x, 208, 60, 'key ' + (i + 1)); P.txt(c, o, x, 276, 20, { face: 'numeral' }); });
    const fx = 440, fy = 372; DS.captionDraw(c, 'twelve files, twelve strips', fx, fy - 20, { size: 15 }); for (let i = 0; i < 12; i++) { const x = fx + i * 61; P.box(c, x, fy, 54, 34, { fill: 'cream', lw: 1.8, r: 4 }); P.txt(c, 'no', x + 27, fy + 17, 16, { face: 'strong' }); }
    P.txt(c, 'not in any file: 0 reads', 800, 452, 20, { face: 'label', col: 'muted' }); },
  // HyperLogLog: a scrambled number; its first bits pick a counter, the rest count zeros
  coins: (c, S) => { P.txt(c, S.id, 500, 110, 24, { face: 'numeral' }); P.arrow(c, 606, 110, 652, 110, { lw: 2.4 }); GRIND(c, 700, 110, 60); P.arrow(c, 748, 110, 794, 110, { lw: 2.4 });
    const bits = S.bits.split(''), w = 25, x0 = 800 - bits.length * w / 2, y = 196, k = S.pick; bits.forEach((b, i) => { const z = i >= k && i < k + S.zeros; CELL(c, x0 + i * w + 1.5, y, w - 3, 40, b, { s: 17, face: 'numeral', fill: i < k ? 'rest' : z ? 'chip' : 'cream', lw: 1.6, r: 3 }); });
    const br = (a, b, t, t2) => { const xa = x0 + a * w, xb = x0 + b * w, yy = y + 54; P.line(c, xa, yy, xb, yy, { lw: 2.2 }); P.line(c, xa, yy, xa, yy - 8, { lw: 2.2 }); P.line(c, xb, yy, xb, yy - 8, { lw: 2.2 }); P.txt(c, t, (xa + xb) / 2, yy + 22, 19, { face: 'strong' }); if (t2) DS.captionDraw(c, t2, (xa + xb) / 2, yy + 48, { size: 14, align: 'center' }); };
    br(0, k, S.counter, 'which counter'); br(k, k + S.zeros, S.zeros + ' zeros', 'the run');
    for (let i = 0; i < 10; i++) NODE(c, 578 + i * 50, 392, 'H', { r: 19, s: 16, fill: 'rest' }); P.txt(c, '20 in a row: 1 in 1,000,000', 800, 446, 19, { col: 'muted' }); },
};
function build(p, x) {
  const S = P.spec(p), g = new THREE.Group();
  const card = P.card((c) => { const f = PIC[S.kind]; if (f) f(c, S); }, -20);
  g.add(card); g.userData.sc = { card };
  return g;
}
function update(o, p, ch, x) { DS.reprint(o.userData.sc.card, { k: 1 }); }
