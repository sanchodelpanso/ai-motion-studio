// The band that swore it was real (S01, Sim Sheet look), laid out in frame px (1600 × 900):
// a crowd of Spotify listeners (capsules and dots, left) streams into the artist card of The Velvet Sundown (centre:
// avatar with four band members, the name, six numbered tracks with play counts); the dashboard (right) counts monthly
// listeners from the arrivals, with June 2025, two albums, AI-made songs and listeners by week; the bio quote pops above
// the card, its "never use AI" is swiped with a marker, then struck in red; the tracks turn red one by one and AI-MADE
// SONGS counts to 26 / 26; the Suno app icon drops in on a white tile and red arrows run from it into the tracks.
// Arrivals are planned by arrival time (params first, trickle, flood, steady), so the counter lands on the words.
// Channels: clock (the take's seconds), june, year, members (0–4), name (0–2: THE VELVET, SUNDOWN), spot, quote, typed,
// marker, strike, qred, slots (0–6), pulse, tile, sunoTag, arrows.
const L = {
  crowd: { cx: 268, cy: 475, rx: 212, ry: 300, n: 320 },
  card: { x: 540, y: 150, w: 420, h: 640 },
  avatar: { x: 750, y: 270, r: 68 },
  slots: { x: 560, top: 468, w: 380, h: 38, pitch: 48, n: 6 },
  quote: { cx: 750, cy: 88 },
  tile: { cx: 1055, cy: 600, s: 130 },
  panel: { x: 1150, y: 130, w: 330, h: 660 },
  label: { x: 70, y: 125 },
  dash: { x: 508, y0: 150, y1: 800 },
};
const SHARE = [0.31, 0.22, 0.17, 0.13, 0.10, 0.07];
const WEEKS = [0.06, 0.2, 0.48, 1];
const MEMBERS = ['blue', 'amber', 'green', 'grey'];
const slotY = (k) => L.slots.top + L.slots.pitch * k + L.slots.h / 2;
const fmt = (n) => n < 1000 ? String(Math.round(n)) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e4 ? 1 : 0)}K` : `${(n / 1e6).toFixed(2)}M`;
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// the crowd and every listener's trip, fixed by the seed
function __plan(p) {
  const r = simRng(11), C = L.crowd, out = [];
  let tries = 0;
  while (out.length < C.n && tries++ < 60000) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = C.cx + Math.cos(a) * C.rx * d, y = C.cy + Math.sin(a) * C.ry * d;
    if (out.some(o => Math.hypot(o.x - x, (o.y - y) * 1.15) < 24.5)) continue;
    const u = r();
    out.push({ x, y, kind: r() < .62 ? 'capsule' : 'dot', col: u < .34 ? 'blue' : u < .58 ? 'amber' : u < .84 ? 'green' : 'grey', rot: (r() - .5) * Math.PI, ph: r() * 6.28, ph2: r() * 6.28, w1: .6 + r() * .9, w2: .5 + r() * .9 });
  }
  // who leaves, in order: from all over the crowd, a little more from its right side (so it thins evenly)
  const order = out.map((o, i) => [o.x + r() * 420, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const first = out.reduce((b, o, i) => Math.hypot(o.x - 430, o.y - 470) < Math.hypot(out[b].x - 430, out[b].y - 470) && o.kind === 'capsule' ? i : b, 0);
  const rest = order.filter(i => i !== first), trips = [];
  const win = (w, k0) => { const [a, b, n] = w; for (let k = 0; k < n; k++) { const i = rest[k0 + k]; if (i === undefined) return; const f = n > 1 ? k / (n - 1) : 0, ta = a + (b - a) * (f + (r() - .5) * .8 / Math.max(1, n)); trips.push({ i, ta, slot: Math.floor(r() * 6) }); } };
  const F = p.first ?? [0.4, 1.45], T1 = p.trickle ?? [2.3, 4.2, 8], T2 = p.flood ?? [4.3, 6.45, 72], T3 = p.steady ?? [6.6, 16.2, 30];
  trips.push({ i: first, ta: F[1], td: F[0], slot: 0, first: true });
  win(T1, 0); win(T2, T1[2]); win(T3, T1[2] + T2[2]);
  for (const t of trips) {
    const o = out[t.i], ex = L.slots.x - 2, ey = slotY(t.slot), dist = Math.hypot(ex - o.x, ey - o.y);
    if (t.td === undefined) t.td = t.ta - Math.max(.7, Math.min(1.35, dist / 380));
    t.ex = ex; t.ey = ey; t.cx = (o.x + ex) / 2 + (r() - .5) * 40; t.cy = Math.min(o.y, ey) - 30 - r() * 50;
  }
  const by = new Map(trips.map(t => [t.i, t]));
  return { agents: out, trips, by, n2: T1[2], n3: T2[2], peak: Number(p.peak) || 987412 };
}
// the listeners counted by time t (from the arrivals)
function __listeners(P0, t) {
  let a1 = 0, a2 = 0, a3 = 0, a4 = 0, k = 0;
  for (const tr of P0.trips) {
    const f = simClamp((t - (tr.ta - .12)) / .12);
    if (tr.first) a1 += f; else if (k < P0.n2) a2 += f; else if (k < P0.n2 + P0.n3) a3 += f; else a4 += f;
    if (!tr.first) k++;
  }
  if (a2 + a3 + a4 <= 0) return a1;
  if (a3 + a4 <= 0) return 1 + 5 * a2;
  const base = 1 + 5 * P0.n2;
  if (a4 <= 0) return base * Math.pow(P0.peak / base, a3 / P0.n3);
  return P0.peak + 61 * a4;
}
// a marker swipe behind a run of text: from x0 over w, k of it drawn
function __marker(c, x0, y, w, size, k, col) {
  if (k <= 0) return;
  c.save(); c.globalAlpha = .55; c.fillStyle = col; c.fillRect(x0 - 4, y - size * .62, (w + 8) * simClamp(k), size * 1.24); c.restore();
}

function __drawCard(c, s) {
  const { x, y, w, h } = L.card, ox = x - 20, oy = y - 20;
  c.translate(-ox, -oy);
  simCard(c, x, y, w, h, { r: 20 });
  // ARTIST · SPOTIFY, with a green marker under SPOTIFY on "spotify"
  simFont(c, 22, 500);
  const head = 'ARTIST · SPOTIFY', hw = c.measureText(head).width, hx = x + w / 2 - hw / 2, sw = c.measureText('SPOTIFY').width;
  __marker(c, hx + hw - sw, y + 32, sw, 22, s.spot, '#9FD3AE');
  simText(c, head, hx, y + 40, { size: 22, col: P.mute });
  // the avatar: a round frame, the four members standing in it
  const A = L.avatar;
  c.fillStyle = '#EDE8DD'; c.beginPath(); c.arc(A.x, A.y, A.r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.cardLine; c.lineWidth = 2; c.stroke();
  MEMBERS.forEach((m, j) => {
    const k = s.members[j]; if (k <= 0) return;
    const [f, d] = SIM_COLS[m], mx = A.x - 37.5 + j * 25, foot = A.y + 30, hh = 54 * simBack(k);
    c.fillStyle = f; c.strokeStyle = d; c.lineWidth = 2;
    simRR(c, mx - 9, foot - hh, 18, hh, 9); c.fill(); c.stroke();
  });
  // the name, a word group at a time
  const n1 = simClamp(s.name / .25), n2 = simClamp((s.name - 1) / .25);
  if (n1 > 0) {
    simFont(c, 28, 700);
    const full = c.measureText('THE VELVET SUNDOWN').width, a = c.measureText('THE VELVET ').width, x0 = x + w / 2 - full / 2;
    c.save(); c.globalAlpha = n1; simText(c, 'THE VELVET', x0, y + 252 + 6 * (1 - n1), { size: 28, weight: 700 }); c.restore();
    if (n2 > 0) { c.save(); c.globalAlpha = n2; simText(c, 'SUNDOWN', x0 + a, y + 252 + 6 * (1 - n2), { size: 28, weight: 700 }); c.restore(); }
  }
  c.strokeStyle = P.rule; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 20, y + 272); c.lineTo(x + w - 20, y + 272); c.stroke();
  simText(c, 'TOP TRACKS', x + 20, y + 304, { size: 22, col: P.mute });
  const S = L.slots, bars = [170, 128, 196, 110, 150, 138];
  for (let k = 0; k < S.n; k++) {
    const red = simClamp(s.slots - k), pop = Math.sin(Math.PI * Math.min(1, red * 1.6)) * .05, top = S.top + S.pitch * k;
    c.save(); c.translate(S.x + S.w / 2, top + S.h / 2); c.scale(1 + pop, 1 + pop); c.translate(-(S.x + S.w / 2), -(top + S.h / 2));
    simSlot(c, S.x, top, S.w, S.h, { r: 9 });
    if (red > 0) { c.globalAlpha = red; simSlot(c, S.x, top, S.w, S.h, { r: 9, fill: P.redFill, line: P.redLine }); c.globalAlpha = 1; }
    const ink = red > .5 ? P.redInk : P.ink, mark = red > .5 ? P.redInk : P.slotMark, py = top + S.h / 2;
    simText(c, String(k + 1), S.x + 18, py + 1, { size: 22, weight: 700, col: ink, align: 'center', base: 'middle' });
    c.fillStyle = mark; c.beginPath(); const px = S.x + 40; c.moveTo(px, py - 8); c.lineTo(px + 13, py); c.lineTo(px, py + 8); c.closePath(); c.fill();
    c.globalAlpha = .55; c.fillStyle = red > .5 ? P.redLine : P.slotMark; simRR(c, S.x + 66, py - 4.5, bars[k], 9, 4.5); c.fill(); c.globalAlpha = 1;
    simText(c, s.plays[k], S.x + S.w - 16, py + 1, { size: 22, weight: 500, col: ink, align: 'right', base: 'middle' });
    c.restore();
  }
}
function __drawQuote(c, s) {
  const words = ['“YES,', 'WE', 'ARE', 'A', 'REAL', 'BAND', '&', 'WE', 'NEVER', 'USE', 'AI', '#NEVERAI”'], cut = 7, size = 22;
  const line1 = words.slice(0, cut).join(' '), line2 = words.slice(cut).join(' ');
  const W = 480, cx = W / 2, cy = 52;
  const red = s.qred;
  const [bx, by, bw, bh, pad, lh] = simTag(c, [line1, line2], cx, cy, { size, weight: 600, kind: 'neutral', box: true });
  if (red > 0) simTag(c, [line1, line2], cx, cy, { size, weight: 600, kind: 'red', a: red, box: true });
  // the BIO tab on the box's top edge
  simTag(c, 'BIO', bx + 34, by, { size: 16, weight: 700, kind: red > .5 ? 'red' : 'neutral', pad: 7 });
  // only the words said so far
  const n = Math.round(s.typed * words.length), ink = red > .5 ? P.redInk : P.ink;
  simFont(c, size, 600);
  const l1 = words.slice(0, Math.min(n, cut)).join(' '), l2 = words.slice(cut, Math.max(cut, n)).join(' ');
  const y1 = by + pad * .6 + lh * .5 + 2, y2 = by + pad * .6 + lh * 1.5 + 2, x1 = cx - c.measureText(line1).width / 2, x2 = cx - c.measureText(line2).width / 2;
  // the marker under NEVER USE AI
  if (s.marker > 0) { const a = x2 + c.measureText('WE ').width, b = x2 + c.measureText('WE NEVER USE AI').width; __marker(c, a, y2, b - a, size, s.marker, P.marker); }
  if (l1) simText(c, l1, x1, y1, { size, weight: 600, col: ink, base: 'middle' });
  if (l2) simText(c, l2, x2, y2, { size, weight: 600, col: ink, base: 'middle' });
  // the strike: line one, then line two
  if (s.strike > 0) {
    const w1 = c.measureText(line1).width, w2 = c.measureText(line2).width, k1 = simClamp(s.strike * 2), k2 = simClamp(s.strike * 2 - 1);
    c.save(); c.strokeStyle = P.red; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1 - 6, y1); c.lineTo(x1 - 6 + (w1 + 12) * k1, y1); c.stroke();
    if (k2 > 0) { c.beginPath(); c.moveTo(x2 - 6, y2); c.lineTo(x2 - 6 + (w2 + 12) * k2, y2); c.stroke(); }
    c.restore();
  }
  simArrow(c, [[cx, by + bh + 2], [cx, 110]], { col: red > .5 ? P.redLine : P.slotMark, lw: 2, head: 8 });
}
function __drawPanel(c, s) {
  const { w, h } = L.panel, x = 20, y = 20, rule = (yy) => { c.strokeStyle = P.rule; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 22, yy); c.lineTo(x + w - 22, yy); c.stroke(); };
  simCard(c, x, y, w, h, { r: 16 });
  // JUNE types in on "june" with a small swell, 2025 after it
  if (s.june > 0) {
    const sw = 1 + .12 * Math.sin(Math.PI * simClamp(s.june * 1.4));
    c.save(); c.translate(x + 26, y + 60); c.scale(sw, sw);
    simText(c, 'JUNE'.slice(0, Math.ceil(s.june * 4)) + (s.year > 0 ? ' ' + '2025'.slice(0, Math.ceil(s.year * 4)) : ''), 0, 0, { size: 36, weight: 700 });
    c.restore();
  }
  rule(y + 84);
  simText(c, 'MONTHLY LISTENERS:', x + 26, y + 122, { size: 22 });
  const ps = 1 + .1 * s.pulse;
  c.save(); c.translate(x + 26, y + 178); c.scale(ps, ps); simText(c, comma(s.listeners), 0, 0, { size: 48, weight: 700 }); c.restore();
  rule(y + 202);
  simText(c, 'ALBUMS THIS MONTH:', x + 26, y + 240, { size: 22 });
  simText(c, String(s.albums), x + 26, y + 296, { size: 48, weight: 700 });
  rule(y + 320);
  const red = s.songs > 0;
  simText(c, 'AI-MADE SONGS:', x + 26, y + 358, { size: 22, col: red ? P.redInk : P.ink });
  simText(c, `${s.songs} / 26`, x + 26, y + 414, { size: 48, weight: 700, col: red ? P.redInk : P.ink });
  rule(y + 438);
  // listeners by week: four bars in the crowd's colours, filling one after another as the count rises
  simText(c, 'LISTENERS BY WEEK', x + 26, y + 474, { size: 22 });
  const gx = x + 58, gw = w - 90, top = y + 494, cols = ['grey', 'green', 'amber', 'blue'];
  c.strokeStyle = P.rule; c.lineWidth = 1.2;
  for (let q = 1; q <= 4; q++) { const gx2 = gx + gw * q / 4; c.beginPath(); c.moveTo(gx2, top - 4); c.lineTo(gx2, top + 4 * 34); c.stroke(); }
  for (let k = 0; k < 4; k++) {
    const by = top + k * 34, prev = k ? WEEKS[k - 1] : 0, f = simClamp((s.listeners / s.peak - prev) / (WEEKS[k] - prev)), bw = gw * WEEKS[k] * f;
    simText(c, String(k + 1), x + 34, by + 13, { size: 20, align: 'center', base: 'middle' });
    if (bw > 1) { const [fc, dc] = SIM_COLS[cols[k]]; c.fillStyle = fc; c.strokeStyle = dc; c.lineWidth = 1.8; c.fillRect(gx, by, bw, 26); c.strokeRect(gx, by, bw, 26); }
  }
}
function __drawTile(c, s, sh) {
  const S = L.tile.s, x = 20, y = 20;
  simCard(c, x, y, S, S, { r: 28, fill: '#FFFFFF' });
  const img = sh.img;
  if (img) {
    c.save(); simRR(c, x + 12, y + 12, S - 24, S - 24, 20); c.clip();
    c.drawImage(img, x + 12, y + 12, S - 24, S - 24); c.restore();
  }
  if (s.tag > 0) simTag(c, 'SUNO', x + S / 2, y + S + 36, { size: 22, weight: 700, kind: 'red', a: s.tag });
}
function __drawArrows(c, s) {
  // from the tile's left edge back into each track's right end; the sheet's top-left is at (932, 450)
  const tx = L.tile.cx - L.tile.s / 2 - 932, ty = L.tile.cy - 450, ex = L.slots.x + L.slots.w - 932 + 6;
  for (let k = 0; k < 6; k++) {
    const u = simClamp(s.arrows * 1.6 - k * .12); if (u <= 0) continue;
    const ys = slotY(k) - 450, y0 = ty + (ys - ty) * .3;
    simArrow(c, [[tx - 2, y0], [(tx + ex) / 2, (y0 + ys) / 2 - 6], [ex, ys]], { col: P.red, lw: 2.6, head: 9, upto: simOut(u) });
  }
}
function __drawReticle(c, s) {
  const cx = 110, cy = 120, R = 34;
  c.save(); c.globalAlpha = s.a;
  c.strokeStyle = P.orange; c.lineWidth = 2.8; c.setLineDash([7, 6]);
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); c.lineTo(cx + Math.cos(a) * (R + 9), cy + Math.sin(a) * (R + 9)); c.stroke(); }
  simTag(c, 'LISTENER #1', cx, cy - R - 34, { size: 20, weight: 600, kind: 'orange' });
  c.restore();
}

function build(p) {
  const g = new THREE.Group(), P0 = __plan(p);
  const crowd = simAgents(P0.agents.map(a => ({ kind: a.kind, col: a.col })), { z: 1 });
  crowd.traverse(m => { if (m.isMesh) m.renderOrder += 30; });
  g.add(crowd);
  const label = simSheet(340, 48, (c, s) => {
    c.translate(10, 32); c.scale(1 + .08 * s.pulse, 1 + .08 * s.pulse);
    simText(c, 'SPOTIFY LISTENERS', 0, 0, { size: 24, weight: 600, track: .5 });
  }, { at: [L.label.x - 10, L.label.y - 32], order: 24, state: { pulse: 0 } });
  const divider = simSheet(12, L.dash.y1 - L.dash.y0, (c) => simDash(c, 6, 0, 6, L.dash.y1 - L.dash.y0), { at: [L.dash.x - 6, L.dash.y0], order: 21 });
  const card = simSheet(L.card.w + 40, L.card.h + 40, __drawCard, { at: [L.card.x - 20, L.card.y - 20], order: 22, state: null });
  const quote = simSheet(480, 120, __drawQuote, { at: [L.quote.cx - 240, L.quote.cy - 52], order: 25, state: null });
  const panel = simSheet(L.panel.w + 40, L.panel.h + 40, __drawPanel, { at: [L.panel.x - 20, L.panel.y - 20], order: 22, state: null });
  const tile = simSheet(L.tile.s + 40, L.tile.s + 104, __drawTile, { at: [L.tile.cx - L.tile.s / 2 - 20, L.tile.cy - L.tile.s / 2 - 20], order: 26, state: null });
  const arrows = simSheet(80, 280, __drawArrows, { at: [932, 450], order: 27, state: null });
  const reticle = simSheet(220, 170, __drawReticle, { at: [0, 0], order: 50, state: null });
  for (const s of [label, divider, card, quote, panel, tile, arrows, reticle]) g.add(s);
  MODELS.texture('/scenes/assets/ai-music/suno-app-icon.png').then(t => { tile.userData.sheet.img = t.image; tile.userData.sheet.last = null; }).catch(() => {});
  g.userData.bs = { P0, crowd, label, card, quote, panel, tile, arrows, reticle, tileHome: tile.position.clone() };
  return g;
}

function update(o, p, ch) {
  const B = o.userData.bs, P0 = B.P0, t = Number(ch.clock ?? 0), C = B.crowd.userData;
  // the crowd: everyone jostles at home until their trip; a trip is a curve into a track, shrinking as it docks
  let ret = null;
  P0.agents.forEach((a, i) => {
    const wob = (tt) => [a.x + Math.sin(tt * a.w1 + a.ph) * 4.5, a.y + Math.cos(tt * a.w2 + a.ph2) * 3.5, a.rot + Math.sin(tt * a.w2 * .8 + a.ph) * .14];
    const tr = P0.by.get(i);
    const at = (tt) => {
      if (!tr || tt <= tr.td) { const [x, y, r] = wob(tt); return [x, y, r, 1]; }
      const u = simClamp((tt - tr.td) / (tr.ta - tr.td)), e = simEase(u), [x0, y0, r0] = wob(tr.td), m = 1 - e;
      const x = m * m * x0 + 2 * m * e * tr.cx + e * e * tr.ex, y = m * m * y0 + 2 * m * e * tr.cy + e * e * tr.ey;
      const dx = 2 * m * (tr.cx - x0) + 2 * e * (tr.ex - tr.cx), dy = 2 * m * (tr.cy - y0) + 2 * e * (tr.ey - tr.cy);
      const head = a.kind === 'capsule' ? Math.atan2(dy, dx) : 0, rot = r0 + (head - r0) * simClamp(u * 4);
      const s = u < .8 ? 1 + .12 * Math.sin(Math.PI * simClamp(u / .2)) * (u < .2 ? 1 : 0) : 1 - simClamp((u - .8) / .2);
      return [x, y, rot, u >= 1 ? 0 : s];
    };
    const [x, y, r, s] = at(t);
    C.set(i, x, y, r, s);
    const moving = tr && t > tr.td && t < tr.ta;
    for (const k of [0, 1]) { if (moving) { const [gx, gy, gr, gs] = at(t - .07 * (k + 1)); C.ghost(i, k, gx, gy, gr, t - .07 * (k + 1) > tr.td ? gs : 0); } else C.ghost(i, k, 0, 0, 0, 0); }
    if (tr && tr.first) ret = { x, y, a: simClamp((t - (tr.td - .25)) / .25) * (1 - simClamp((t - (tr.ta - .15)) / .25)) };
  });
  C.done();
  // the reticle follows listener #1
  if (ret && ret.a > 0) { B.reticle.visible = true; simPlace(B.reticle, ret.x - 110, ret.y - 120); simRedraw(B.reticle, { a: +ret.a.toFixed(3) }); } else B.reticle.visible = false;
  // the counter, the tracks' plays and the weekly bars come from the arrivals
  const n = __listeners(P0, t), plays = SHARE.map(k => fmt(n * k));
  const r3 = (v) => +Number(v ?? 0).toFixed(3);
  simRedraw(B.label, { pulse: r3(ch.pulse) });
  simRedraw(B.card, { members: [0, 1, 2, 3].map(j => r3(simClamp((Number(ch.members ?? 4) - j * .7) / 1.2))), name: r3(ch.name ?? 2), spot: r3(ch.spot), slots: r3(ch.slots), plays });
  // the bio pops in (a slight grow), types on, gets its marker, its strike, turns red
  const qa = simClamp(Number(ch.quote ?? 0)); B.quote.visible = qa > 0; B.quote.material.opacity = qa; B.quote.scale.setScalar(.9 + .1 * simBack(qa));
  if (qa > 0) simRedraw(B.quote, { typed: r3(ch.typed), marker: r3(ch.marker), strike: r3(ch.strike), qred: r3(ch.qred) });
  simRedraw(B.panel, { june: r3(ch.june ?? 1), year: r3(ch.year ?? 1), listeners: Math.round(n), peak: P0.peak, pulse: r3(ch.pulse), albums: 2, songs: Math.round(26 * simClamp(Number(ch.slots ?? 0) / 6)) });
  // the Suno tile drops in and settles; its tag; the arrows
  const ta = simClamp(Number(ch.tile ?? 0)); B.tile.visible = ta > 0; B.tile.material.opacity = simClamp(ta * 2.5);
  B.tile.position.set(B.tileHome.x, B.tileHome.y + 70 * (1 - simBack(ta)), B.tileHome.z);
  if (ta > 0) simRedraw(B.tile, { tag: r3(ch.sunoTag), img: !!B.tile.userData.sheet.img });
  const aa = Number(ch.arrows ?? 0); B.arrows.visible = aa > 0; if (aa > 0) simRedraw(B.arrows, { arrows: r3(aa) });
}
