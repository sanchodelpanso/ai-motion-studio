// The guesses (AI music explained, S13 "pick-and-repeat"; plan docs/ai-music-explained/plans/13-pick-and-repeat.md v2).
// The row of tokens runs along −z (up-right in the iso view), one column of four chips per slice of sound, table 1 on
// top; the song starts at column 0. In front of it (down-right) lie four trays, each the codec's table of 2,048
// entries (64 × 32 tiles), with the odds standing on them as pillars. A pick washes a pillar sage; its chip arcs into
// the row (or, once the guesses speed up, drops straight in). Channels (set by scripts/ai-music/takes/13-pick-and-repeat.mjs):
//   rise 0…1    the pillars rise from flat (the match cut from S12's bars)     odds n…n+1  set n of the odds sinks, n+1 rises
//   win 0…1     the current set's picked pillars washed sage and widened      amp2 0…1    the pillars on trays 2–4
//   t2, t3, t4  trays 2–4 slide in (0…1)                                       calm 0…1    pillars sink and every tray fades
//   pick 0…1    the first pick's chip: rises off its pillar, arcs to level 1 of column 10   lit0 0…1  its sage
//   g           guesses done since the first pick: guess k puts a chip in each level (level l, column 10 + k − l);
//               guesses up to `arcK` arc from their pillars, later ones drop straight in. The newest guess stays sage.
//   ent, idTag, trayTags, lv, mg  the tags: MusicGen, "2,048 entries", the pick's number, "table 1…4", the levels' "1…4"
//   step 0…1    the dashed step-line round the staircase's front edge drawn on; stepOut 0…1 it fades   span  the floor line, to column `span`
//   spanTag     "1 s" under it                                                       extra       guesses added to the counter (the race to 9,000)
//   cx, cy, cz, cs  the counter's place and size                               card, cur   the 3:00 waveform card and its cursor (0…1); kx, ky, kz, ks its place and size
const G = {
  Z0: 700, STEP: 80, CW: 66, CD: 44, H: [46, 42, 38, 34], Y: [138, 88, 42, 0], NC: 50, NEAR: 16, start: [9, 9, 8, 7],
  T: { pitch: 8, tile: 6, ni: 64, nj: 32, z1: 204, len: 528, dep: 272, x0: [240, 542, 844, 1146] },
  PH: 100, PW: 8, PWIN: 14, WY: 290, SETS: 3,
  ENV: [.32,.33,.26,.32,.40,.42,.38,.70,.56,.67,.63,.54,.57,.68,.59,.56,.55,.69,.58,.49,.64,.68,.63,.67,.70,.56,.63,.66,.72,.39,.67,.66,.65,.58,.66,.75,.57,.89,.86,.86,.71,.95,.92,.82,.79,.87,.86,.89,.78,.85,.86,.82,.84,.76,.72,.80,.74,.71,.70,.69,.61,.56,.67,.76,.49,.64,.66,.57,.53,.61,.69,.69,.61,.73,.41,.64,.64,.71,.62,.64,.74,.56,.80,.69,.76,.71,1.00,.92,.83,.79,.82,.88,.82,.82,.84,.82,.83,.84,.90,.86,.76,.75,.65,.67,.91,.74,.75,.73,.67,.68,.64,.65,.66,.73,.66,.68,.58,.56,.57,.49,.77,.70,.71,.57,.55,.65,.60,.71,.81,.88,.91,.86,.60,.63,.76,.98,.93,.74,.77,.84,.81,.82,.84,.87,.83,.77,.79,.75,.76,.87,.96,.90,.74,.79,.84,.84,.86,.86,.84,.82,.82,.77,.80,.81,.78,.81,.70,.80,.85,.75,.74,.66,.68,.69,.76,.75,.51,.05,.01,.00],
};
const __gc = (v) => Math.max(0, Math.min(1, v));
const __ge = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const __gback = (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
const __colZ = (c) => G.Z0 - c * G.STEP;
const __lvY = (l) => G.Y[l] + G.H[l] / 2;
const __cellX = (k, j) => G.T.x0[k] + 8 + (j + 0.5) * G.T.pitch;
const __cellZ = (i) => G.T.z1 - 8 - (i + 0.5) * G.T.pitch;
const __fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function __rng(seed) { let s = (seed * 7919 + 13) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// the odds: set n on tray k, a height per entry (2,048) and the picked entry. A codec's table has no neighbourhoods, so
// the likely entries stand apart: about 18 of them, one far above the rest, the others falling away; the rest lie flat.
function __oddsSets() {
  const sets = [];
  for (let n = 0; n < G.SETS; n++) {
    const row = [];
    for (let k = 0; k < 4; k++) {
      const r = __rng(101 * k + 37 * n + 5), top = k === 0 ? 180 : 70, h = new Float32Array(G.T.ni * G.T.nj), used = new Set();
      const cell = () => { for (;;) { const i = 3 + Math.floor(r() * (G.T.ni - 6)), j = 2 + Math.floor(r() * (G.T.nj - 4)), e = j * G.T.ni + i; if (!used.has(e)) { used.add(e); return e; } } };
      const lead = n === 0 && k === 0 ? 14 * G.T.ni + 33 : cell(); used.add(lead);
      h[lead] = top;
      for (let q = 1; q < 18; q++) h[cell()] = top * (0.62 * Math.pow(0.86, q - 1)) * (0.85 + r() * 0.3);
      // the pick: the favourite on the first ask, after that a likely but not always the likeliest entry (sampling)
      const order = [...h.keys()].sort((a, b) => h[b] - h[a]), pick = n === 0 && k === 0 ? order[0] : order[1 + Math.floor(r() * 4)];
      row.push({ h, pick });
    }
    sets.push(row);
  }
  return sets;
}

function __trayCanvas() {
  const k = 2, W = G.T.len, D = G.T.dep, cv = new OffscreenCanvas(W * k, D * k), c = cv.getContext('2d');
  c.scale(k, k); c.lineJoin = 'round';
  c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.beginPath(); KIT2D.rr(c, 1, 1, W - 2, D - 2, 6); c.stroke();
  c.fillStyle = DS.color('restShade'); c.globalAlpha = 0.7;
  const off = (G.T.pitch - G.T.tile) / 2;
  for (let j = 0; j < G.T.nj; j++) for (let i = 0; i < G.T.ni; i++) { c.beginPath(); KIT2D.rr(c, 8 + i * G.T.pitch + off, 8 + j * G.T.pitch + off, G.T.tile, G.T.tile, 1.2); c.fill(); }
  return cv;
}

function __tagA(t, a) {
  t.visible = a > 0.01; if (!t.visible) return;
  t.traverse((m) => { if (m.material && !Array.isArray(m.material)) { m.material.transparent = true; m.material.opacity = a; } });
  t.scale.setScalar(0.7 + 0.3 * __gback(__gc(a)));
}

function build(p, x) {
  const g = new THREE.Group(), S = __oddsSets(), U = (g.userData.u = { S });
  const rnd = __rng(3), ids = Array.from({ length: G.NC }, () => [0, 1, 2, 3].map(() => Math.floor(rnd() * 2048)));
  // the picked entries' numbers go on their chips: the first pick into level 1 of column 10, guess k's into column 10 + k − l
  ids[10][0] = S[0][0].pick;
  for (let k = 1; k < G.SETS; k++) for (let l = 0; l < 4; l++) ids[10 + k - l][l] = S[k][l].pick;
  U.ids = ids;

  // ── the row: near columns as blocks with their numbers, the rest as instances ──
  U.near = [];
  for (let c = 0; c < G.NEAR; c++) {
    U.near.push([0, 1, 2, 3].map((l) => {
      const b = DS.block(G.CW, G.H[l], G.CD, { fill: 'rest', r: 's', seed: 100 + c * 7 + l, smudge: l === 3 ? {} : false });
      const id = ids[c][l];
      DS.decal(b, (cc, w, h) => DS.textEm(cc, String(id), w / 2, h / 2 + 0.5, Math.min(16, h * 0.42), { face: 'code', align: 'center', base: 'middle', col: 'ink' }), { ppu: 8 });
      b.rotation.y = Math.PI / 2; g.add(b); return b;
    }));
  }
  U.far = DS.bars(G.H, G.NC - G.NEAR, { w: G.CD, d: G.CW, r: 's', seed: 7 }); g.add(U.far);

  // ── the trays and their pillars ──
  const cv = __trayCanvas();
  U.trays = [0, 1, 2, 3].map((k) => DS.mark('under', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const x0 = G.T.x0[k] + st.dx, P0 = m.at([x0, 0, G.T.z1]), P1 = m.at([x0, 0, G.T.z1 - G.T.len]), P2 = m.at([x0 + G.T.dep, 0, G.T.z1]);
    c.save(); c.globalAlpha *= st.a;
    c.transform((P1[0] - P0[0]) / G.T.len, (P1[1] - P0[1]) / G.T.len, (P2[0] - P0[0]) / G.T.dep, (P2[1] - P0[1]) / G.T.dep, P0[0], P0[1]);
    c.drawImage(cv, 0, 0, G.T.len, G.T.dep); c.restore();
  }, { a: k === 0 ? 1 : 0, dx: 0 }));
  U.trays.forEach((t) => g.add(t));
  U.pil = [0, 1, 2, 3].map((k) => {
    // the entries that ever stand: tall in any set
    const cells = [];
    for (let e = 0; e < G.T.ni * G.T.nj; e++) if (S.some((row) => row[k].h[e] > 0)) cells.push(e);
    const bars = DS.bars([G.PH], cells.length, { w: G.PW, d: G.PW, r: 0, fill: 'rest', seed: 900 + k });
    const holder = new THREE.Group(); holder.add(bars); g.add(holder);
    return { cells, mesh: bars.userData.body, holder };
  });

  // ── the wave over the row, the empty places, the step-line, the floor line ──
  U.wave = DS.mark('under', (c, m) => {
    const f = m.state.f, line = DS.color('line'), L = __colZ(-0.5), R = __colZ(Math.min(G.NC - 0.5, f + 3.5)), mid = __colZ(f + 0.5);
    const amp = (z) => { const u = (G.Z0 - z) / (G.NC * G.STEP); return 44 * (0.55 + 0.45 * Math.sin(u * 19 + 0.6)) * (0.7 + 0.3 * Math.sin(u * 61)); };
    const wav = (z) => Math.sin(z * 0.21) * 0.6 + Math.sin(z * 0.083 + 1.3) * 0.4;
    const draw = (z0, z1, dash, a) => {
      c.save(); c.strokeStyle = line; c.lineWidth = 1.7; c.globalAlpha *= a; if (dash) c.setLineDash([4, 5]);
      c.beginPath(); let first = true;
      for (let z = z0; z >= z1; z -= 2) { const [px, py] = m.at([0, G.WY + amp(z) * wav(z), z]); if (first) { c.moveTo(px, py); first = false; } else c.lineTo(px, py); }
      c.stroke(); c.restore();
    };
    draw(L, mid, false, 0.85); draw(mid, R, true, 0.35);
    c.save(); c.setLineDash([2, 6]); c.strokeStyle = line; c.globalAlpha *= 0.25; c.lineWidth = 1.1;
    for (let i = 0; i <= Math.min(G.NC, Math.ceil(f) + 1); i++) { const z = __colZ(i - 0.5), [ax, ay] = m.at([0, G.WY - 58, z]), [bx, by] = m.at([0, 196, z]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    c.restore();
  }, { f: 9 });
  U.places = DS.mark('under', (c, m) => {
    const fr = m.state.fr, last = Math.min(G.NC - 1, fr[0] + 3), X = G.CD / 2 + 0.5;
    c.save(); c.setLineDash([5, 5]); c.strokeStyle = DS.color('line'); c.globalAlpha *= 0.5; c.lineWidth = 1.4;
    for (let l = 0; l < 4; l++) for (let col = fr[l] + 1; col <= last; col++) {
      const z = __colZ(col), y0 = G.Y[l], y1 = G.Y[l] + G.H[l];
      const pts = [[X, y0, z + G.CW / 2], [X, y0, z - G.CW / 2], [X, y1, z - G.CW / 2], [X, y1, z + G.CW / 2]].map((q) => m.at(q));
      c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.stroke();
    }
    c.restore();
  }, { fr: [...G.start] });
  U.step = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const fr = st.fr, X = G.CD / 2 + 3, pts = [];
    for (let l = 0; l < 4; l++) {
      const z = __colZ(fr[l]) - G.CW / 2 - 4, top = l === 0 ? G.Y[0] + G.H[0] + 4 : G.Y[l - 1] - 4, bot = G.Y[l] - 4;
      pts.push([X, top, z], [X, bot, z]);
      if (l < 3) pts.push([X, bot, __colZ(fr[l + 1]) - G.CW / 2 - 4]);
    }
    const q = pts.map((v) => m.at(v)), n = q.length - 1, end = st.p * n;
    c.save(); c.globalAlpha *= st.a; c.setLineDash([8, 6]);
    for (let i = 0; i < n && i < end; i++) KIT2D.pline(c, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], Math.min(1, end - i), { lw: 2.2, seed: 40 + i, wob: 0.6 });
    c.restore();
  }, { a: 0, p: 0, fr: [...G.start] });
  U.span = DS.mark('under', (c, m) => {
    const s = m.state.s; if (!(s > 0.05)) return;
    const X = G.CD / 2 + 40, z0 = __colZ(0) + G.CW / 2, z1 = __colZ(Math.min(s, G.NC - 1)) - G.CW / 2;
    const [ax, ay] = m.at([X, 0, z0]), [bx, by] = m.at([X, 0, z1]), tick = (z) => { const [px, py] = m.at([X - 14, 0, z]), [qx, qy] = m.at([X + 14, 0, z]); KIT2D.pline(c, px, py, qx, qy, 1, { lw: 2, seed: 71 }); };
    KIT2D.pline(c, ax, ay, bx, by, 1, { lw: 2.4, seed: 70, wob: 0.8 });
    tick(z0); if (m.state.end) tick(z1);
    for (let n = 10; n < G.NC; n += 10) if (s >= n - 0.5) { const z = (__colZ(n - 1) + __colZ(n)) / 2, [px, py] = m.at([X - 9, 0, z]), [qx, qy] = m.at([X + 9, 0, z]); KIT2D.pline(c, px, py, qx, qy, 1, { lw: 1.6, seed: 72 + n }); }
  }, { s: 0, end: false });
  [U.wave, U.places, U.step, U.span].forEach((mk) => g.add(mk));

  // ── trails: the dashed path of each chip in flight ──
  U.trails = [0, 1, 2, 3].map(() => {
    const t = DS.mark('over', (c, m) => {
      const st = m.state; if (!(st.a > 0.01) || !st.pts) return;
      const q = st.pts.map((v) => m.at(v)), n = Math.max(1, Math.round(st.p * (q.length - 1)));
      c.save(); c.globalAlpha *= st.a * 0.55; c.setLineDash([5, 6]); c.strokeStyle = DS.color('line'); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i <= n; i++) c.lineTo(q[i][0], q[i][1]); c.stroke(); c.restore();
    }, { a: 0, p: 0, pts: null });
    g.add(t); return t;
  });

  // ── tags ──
  const w0 = S[0][0].pick, wi = w0 % G.T.ni, wj = Math.floor(w0 / G.T.ni);
  U.ent = DS.tag('2,048 entries', { at: [G.T.x0[0] + G.T.dep - 10, 90, G.T.z1 - G.T.len + 20], to: [G.T.x0[0] + G.T.dep - 10, 0, G.T.z1 - G.T.len + 20], size: 22 }); g.add(U.ent);
  const wt = [__cellX(0, wj), S[0][0].h[w0], __cellZ(wi)];
  U.idTag = DS.tag(String(w0), { at: [wt[0], wt[1] * 0.55, wt[2] - 120], to: [wt[0], wt[1] * 0.75, wt[2] - 8], star: true, size: 24 }); g.add(U.idTag);
  U.trayTags = [0, 1, 2, 3].map((k) => { const t = DS.tag(`table ${k + 1}`, { at: [G.T.x0[k] + G.T.dep / 2, 0, G.T.z1 + 60], size: 22 }); g.add(t); return t; });
  U.lvTags = [0, 1, 2, 3].map((l) => { const t = DS.tag(String(l + 1), { at: [G.CD / 2, __lvY(l) - 12, __colZ(0) + 95], size: 22 }); g.add(t); return t; });
  U.mgTag = DS.tag('MusicGen', { at: [G.T.x0[1] + G.T.dep / 2, 200, G.T.z1 - G.T.len - 70], to: [G.T.x0[1] + G.T.dep / 2, 0, G.T.z1 - G.T.len + 6], size: 30 }); g.add(U.mgTag);
  U.spanTag = DS.tag('1 s', { at: [G.CD / 2 + 160, 0, __colZ(24.5)], size: 48 }); g.add(U.spanTag);
  U.endTag = DS.tag('50', { at: [G.CD / 2 + 130, 0, __colZ(G.NC - 1) - 30], size: 40 }); g.add(U.endTag);

  // ── the counter: a big numeral card facing the camera ──
  U.count = DS.printFront(330, 104, (c, w, h, st) => {
    const n = st ? st.n : 10;
    DS.textEm(c, __fmt(n), w * 0.5 - 8, h * 0.5 + 2, 66, { face: 'numeral', align: 'right', base: 'middle', col: 'ink' });
    DS.textEm(c, 'guesses', w * 0.5 + 4, h * 0.5 + 12, 32, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
  }, { ppu: 4, state: { n: 10 } });
  U.count.userData.face = 'camera'; U.countG = new THREE.Group(); U.countG.add(U.count); g.add(U.countG);

  // ── the song's waveform card: our three minutes, the first second marked ──
  U.card = DS.printFront(900, 214, (c, w, h, st) => {
    const p = st ? st.p : 0, ca = st ? st.ca : 0, xa = st ? st.xa : 0;
    c.fillStyle = DS.color('paper'); c.strokeStyle = DS.color('line'); c.lineWidth = 2;
    c.beginPath(); KIT2D.rr(c, 4, 4, w - 8, h - 8, 12); c.fill(); c.stroke();
    const x0 = 40, x1 = w - 150, mid = h * 0.5 + 12, n = G.ENV.length, bw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = G.ENV[i] * 52, done = i === 0 || (i + 0.5) / n <= p;
      c.fillStyle = DS.color(done ? 'ink' : 'restShade'); c.globalAlpha = done ? 0.85 : 0.9;
      c.fillRect(x0 + i * bw + bw * 0.15, mid - a, bw * 0.7, a * 2);
    }
    c.globalAlpha = 1;
    const cx = x0 + p * (x1 - x0);
    if (ca > 0.01) { c.globalAlpha = ca; c.strokeStyle = DS.color('line'); c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx, mid - 64); c.lineTo(cx, mid + 64); c.stroke(); c.globalAlpha = 1; }
    if (xa > 0.01) { c.globalAlpha = xa; DS.textEm(c, '× 180', (x0 + x1) / 2, 30, 34, { face: 'strong', align: 'center', base: 'middle', col: 'ink' }); c.globalAlpha = 1; }
    c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + bw / 2, mid + 56); c.lineTo(x0 + bw / 2, mid + 70); c.stroke();
    DS.textEm(c, '1 s', x0 + bw / 2 + 8, mid + 66, 30, { face: 'label', align: 'left', base: 'middle', col: 'ink' });
    DS.textEm(c, '3:00', w - 24, mid, 44, { face: 'strong', align: 'right', base: 'middle', col: 'ink' });
  }, { ppu: 2.5, state: { p: 0, ca: 0, xa: 0 } });
  U.card.userData.face = 'camera'; U.cardG = new THREE.Group(); U.cardG.add(U.card); g.add(U.cardG);
  return g;
}

// where a chip goes: column c, level l, its centre
const __slot = (c, l) => [0, G.Y[l], __colZ(c)];
// a point on the arc from a picked pillar's top to a slot, apex 300 above the floor
function __arc(a, b, f) {
  const mid = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 300 - Math.max(a[1], b[1]) * 0.35, (a[2] + b[2]) / 2], u = 1 - f;
  return [0, 1, 2].map((i) => u * u * a[i] + 2 * u * f * mid[i] + f * f * b[i]);
}

function update(o, p, ch, x) {
  const U = o.userData.u, S = U.S, num = (k, d) => (Number.isFinite(ch[k]) ? ch[k] : d);
  const rise = __gc(num('rise', 1)), odds = Math.max(0, Math.min(G.SETS - 1, num('odds', 0))), win = __gc(num('win', 0)), amp2 = __gc(num('amp2', 0));
  const calm = __gc(num('calm', 0)), pick = __gc(num('pick', 0)), lit0 = __gc(num('lit0', 0)), gg = Math.max(0, num('g', 0)), arcK = p.arcK ?? 2;
  const ta = [1, __gc(num('t2', 0)), __gc(num('t3', 0)), __gc(num('t4', 0))];

  // ── the odds: which set stands, how high ──
  const n0 = Math.floor(odds), f0 = odds - n0, cur = f0 < 0.5 ? n0 : Math.min(G.SETS - 1, n0 + 1);
  const hk = f0 === 0 ? 1 : f0 < 0.5 ? 1 - __ge(f0 / 0.5) : __ge((f0 - 0.5) / 0.5);
  const top = (k, s) => { const e = S[s][k].pick, h = S[s][k].h[e]; return [__cellX(k, Math.floor(e / G.T.ni)), h, __cellZ(e % G.T.ni)]; };
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  for (let k = 0; k < 4; k++) {
    const P = U.pil[k], arr = ta[k], dx = (1 - __ge(arr)) * 260, amp = (k === 0 ? 1 : amp2) * rise * (1 - __ge(calm)) * hk, aIK = P.mesh.geometry.attributes.aIK;
    P.holder.position.x = dx;
    DS.set(U.trays[k], { a: __ge(arr) * (1 - __ge(calm)), dx });
    const pk = S[cur][k].pick;
    P.cells.forEach((e, j) => {
      const h = S[cur][k].h[e] * amp, isW = e === pk, wk = isW ? win : 0;
      if (h < 3) { mx.makeTranslation(0, -10000, 0); P.mesh.setMatrixAt(j, mx); aIK.setX(j, 0); return; }
      const sw = 1 + wk * (G.PWIN / G.PW - 1);
      pos.set(__cellX(k, Math.floor(e / G.T.ni)), h / 2, __cellZ(e % G.T.ni)); scl.set(sw, h / G.PH, sw);
      mx.compose(pos, q, scl); P.mesh.setMatrixAt(j, mx); aIK.setX(j, wk);
    });
    P.mesh.instanceMatrix.needsUpdate = true; aIK.needsUpdate = true;
  }

  // ── the row: what has landed, what is in flight ──
  const K = Math.floor(gg + 1e-6), fr = [0, 1, 2, 3].map((l) => Math.max(G.start[l], l === 0 && pick >= 1 ? 10 : -1, K >= 1 ? Math.min(G.NC - 1, 10 + K - l) : -1));
  let trail = 0;
  const fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fp = new THREE.Vector3(), fs = new THREE.Vector3();
  const place = (c, l, xyz, wash, show, sc = 1) => {
    if (c < G.NEAR) { const b = U.near[c][l]; b.visible = show && sc > 0.01; if (b.visible) { b.position.set(xyz[0], xyz[1], xyz[2]); b.scale.setScalar(sc); DS.wash(b, wash); } return; }
    const mesh = U.far.children[l], j = c - G.NEAR, aIK = mesh.geometry.attributes.aIK;
    if (!show || sc <= 0.01) fm.makeTranslation(0, -10000, 0);
    else { fp.set(xyz[0], xyz[1] + (G.H[l] * sc) / 2, xyz[2]); fs.set(sc, sc, sc); fm.compose(fp, fq, fs); }
    mesh.setMatrixAt(j, fm); mesh.instanceMatrix.needsUpdate = true; aIK.setX(j, show ? wash : 0); aIK.needsUpdate = true;
  };
  for (let c = 0; c < G.NC; c++) for (let l = 0; l < 4; l++) {
    const at = __slot(c, l);
    if (c <= G.start[l]) { place(c, l, at, 0, true); continue; }
    if (c === 10 && l === 0) {
      // the first pick: off its pillar (0 … 0.18), then the arc
      if (pick <= 0) { place(c, l, at, 0, false); continue; }
      const a = top(0, 0), b = at, f = __gc((pick - 0.18) / 0.82), up = __gc(pick / 0.18);
      const xyz = pick < 0.18 ? [a[0], a[1] + 4 + up * 30, a[2]] : __arc([a[0], a[1] + 34, a[2]], b, __ge(f));
      place(c, l, xyz, lit0, true, __gback(up));
      if (pick < 1 && trail < 4) { const pts = []; for (let i = 0; i <= 24; i++) pts.push(__arc([a[0], a[1] + 34, a[2]], b, i / 24).map((v, j) => (j === 1 ? v + G.H[0] / 2 : v))); DS.set(U.trails[trail++], { a: 1, p: __ge(f), pts }); }
      continue;
    }
    const k = c - 10 + l; if (k < 1) { place(c, l, at, 0, true); continue; }
    const f = __gc(gg - (k - 1));
    if (f <= 0) { place(c, l, at, 0, false); continue; }
    const wash = __gc((k + 1 - gg) / 0.25);
    if (f >= 1) { place(c, l, at, wash, true); continue; }
    if (k <= arcK && k < G.SETS) {
      const a = top(l, k), up = __gc(f / 0.18), ff = __gc((f - 0.18) / 0.82);
      const xyz = f < 0.18 ? [a[0], a[1] + 4 + up * 30, a[2]] : __arc([a[0], a[1] + 34, a[2]], at, __ge(ff));
      place(c, l, xyz, 1, true, __gback(up));
      if (trail < 4) { const pts = []; for (let i = 0; i <= 24; i++) pts.push(__arc([a[0], a[1] + 34, a[2]], at, i / 24).map((v, j) => (j === 1 ? v + G.H[l] / 2 : v))); DS.set(U.trails[trail++], { a: 1, p: __ge(ff), pts }); }
    } else place(c, l, [at[0], at[1] + (1 - __ge(f)) * 70, at[2]], 1, true, 0.35 + 0.65 * __ge(__gc(f / 0.4)));
  }
  for (let i = trail; i < 4; i++) DS.set(U.trails[i], { a: 0, p: 0, pts: null });

  // ── marks ──
  DS.set(U.wave, { f: Math.min(G.NC - 1, fr[0]) });
  DS.set(U.places, { fr });
  DS.set(U.step, { a: __gc(num('step', 0) * 2) * (1 - __gc(num('stepOut', 0))), p: __gc(num('step', 0) * 1.6), fr });
  const span = num('span', 0); DS.set(U.span, { s: span, end: span >= G.NC - 1.01 });

  // ── tags ──
  __tagA(U.ent, __gc(num('ent', 0)));
  __tagA(U.idTag, __gc(num('idTag', 0)));
  const tt = __gc(num('trayTags', 0));
  U.trayTags.forEach((t, k) => { t.position.x = G.T.x0[k] + G.T.dep / 2 + (1 - __ge(ta[k])) * 260; __tagA(t, Math.min(tt, ta[k]) * (1 - __ge(calm))); });
  const lv = __gc(num('lv', 0)); U.lvTags.forEach((t, l) => __tagA(t, __gc(lv * 4 - l) * (1 - __ge(calm))));
  __tagA(U.spanTag, __gc(num('spanTag', 0)));
  __tagA(U.endTag, __gc(num('spanTag', 0)));
  __tagA(U.mgTag, __gc(num('mg', 0)));

  // ── the counter and the card ──
  const n = 10 + (pick >= 1 ? 1 : 0) + Math.min(K, 39) + Math.round(num('extra', 0));
  DS.reprint(U.count, { n });
  U.countG.position.set(num('cx', 0), num('cy', 430), num('cz', -20)); U.countG.scale.setScalar(num('cs', 0.7));
  const ca = __gc(num('card', 0)); __tagA(U.cardG, ca);
  U.cardG.position.set(num('kx', 0), num('ky', 1080), num('kz', -280)); U.cardG.scale.multiplyScalar(num('ks', 1));
  DS.reprint(U.card, { p: Math.round(__gc(num('cur', 0)) * 360) / 360, ca: Math.round(__gc(num('curA', 0)) * 20) / 20, xa: Math.round(__gc(num('x180', 0)) * 20) / 20 });
}
