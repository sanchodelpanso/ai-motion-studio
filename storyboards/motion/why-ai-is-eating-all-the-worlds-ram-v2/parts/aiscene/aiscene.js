// How an AI model uses memory, drawn full frame on the dark sheet (review 1, 2026-11-17: "make it more explanatory that
// this is AI data center or model, now its just some table", "all of this does not even close explains what narration
// says"). Left: the model, first as a network, then as what it really is, a stack of layers full of numbers (400 GB).
// Right: the AI chip, and above it a chat being answered one word at a time. Every word reads the whole stack: a scan
// runs through each layer in turn, its numbers flow to the chip, the chip flashes for an instant, one word appears.
// Then the chip waits: the way in narrows into a bottleneck where numbers queue; last, the circuit board: the memory a
// few centimetres away across the traces, and the ruler's 4 CM turns into miles.
// Channels: net, cards (network → stack of layers), label (400 GB), chat, gpu (each drawn 0 → 1); scan (reads: whole
// numbers are words written, the fraction is how far the current read has gone); instant (MATH: INSTANT), wait (the
// busy meter), neck (the bottleneck, 0 → 1), flow (numbers moving, in places), pcb (the circuit board, 0 → 1), miles.
const AW = 1600, AH = 900;
const NETX = [140, 230, 320, 410, 500, 590], NETN = [4, 6, 7, 7, 6, 3], NETY = (n, i) => 470 + (i - (n - 1) / 2) * 62;
const CARD = (k) => ({ x: 112 + k * 58, y: 236 + k * 30, w: 300, h: 330 });
const GPU = { x: 1250, y: 560, s: 240 }, PATH0 = [714, 566], PATH1 = [GPU.x - GPU.s / 2 - 14, 560];
const ANSWER = 'Prices rose because AI reads every number'.split(' ');
const DRAM = [380, 470, 560, 650].map(y => ({ x: 560, y, w: 130, h: 66 }));
function numsRow(seed, n) { const r = DS.rng(seed), out = []; for (let i = 0; i < n; i++) out.push(((r() - .5) * 4).toFixed(2)); return out.join(' '); }
function build(p) {
  const rows = Array.from({ length: 6 }, (_, k) => Array.from({ length: 16 }, (_, j) => numsRow(k * 97 + j * 13 + 5, 4)));
  const m = DS.print(AW, AH, (c, w, h, s) => draw(c, s || {}, rows), { ppu: 1.4, y: Number(p.y ?? 6.8), lit: false, state: {} });
  m.renderOrder = 5;
  const o = new THREE.Group(); o.add(DS.named(m, 'aiscene')); o.userData.k = { m };
  return o;
}
const E3 = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;
function draw(c, s, rows) {
  const net = s.n ?? 0, cards = s.c ?? 0, lab = s.l ?? 0, chat = s.h ?? 0, gpu = s.g ?? 0, scan = s.s ?? 0, inst = s.i ?? 0, wait = s.w ?? 0, neck = s.k ?? 0, flow = s.f ?? 0, pcb = s.p ?? 0, miles = s.m ?? 0;
  const W = Math.floor(scan + 1e-6), F = scan - W, reading = gpu > .9 && scan > 0 && F > .004 && F < .8 && pcb < .5, ci = reading ? Math.min(5, Math.floor(F / .8 * 6)) : -1;
  // the read's highlight, continuous: it eases in on layer 1, slides from layer to layer and eases out after layer 6
  const env = reading ? Math.max(0, Math.min(1, F / .08, (.8 - F) / .08)) : 0, pos = Math.max(0, Math.min(5, F / .8 * 6 - .5)), heat = (k) => env * Math.max(0, 1 - Math.abs(pos - k));
  const words = Math.min(ANSWER.length, W + (scan > 0 && F >= .9 ? 1 : 0)), flash = scan > 0 && F >= .8 && F < .96 ? Math.sin((F - .8) / .16 * Math.PI) : 0;
  // ── the model: a network ──
  const na = net * (1 - E3(cards * 1.6));
  if (na > 0.01) {
    c.save(); c.globalAlpha = na;
    for (let j = 0; j < 5; j++) { const k = Math.max(0, Math.min(1, net * 4 - j * .6 - .3)); if (k <= 0) continue; // (review: links popped on in one frame) each column's links grow over a quarter of net
      for (let a = 0; a < NETN[j]; a++) for (let b = 0; b < NETN[j + 1]; b++) { const x0 = NETX[j], y0 = NETY(NETN[j], a), x1 = NETX[j + 1], y1 = NETY(NETN[j + 1], b); c.strokeStyle = `rgba(238,234,224,${(.30 * Math.min(1, k * 1.5)).toFixed(3)})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); c.stroke(); } }
    NETX.forEach((x, j) => { const k = E3(Math.max(0, Math.min(1, net * 4 - j * .6))); if (k <= 0) return; for (let i = 0; i < NETN[j]; i++) { c.fillStyle = BP.ground; c.beginPath(); c.arc(x, NETY(NETN[j], i), 10 * k, 0, 6.283); c.fill(); BP.glow(c, COL.circle(x, NETY(NETN[j], i), 10 * k, 20), { w: 2, glow: 5 }); } });
    c.restore();
  }
  if (net > 0) { c.save(); c.globalAlpha = Math.min(1, net * 5) * (1 - E3(pcb * 2)); BP.mono(c, 'AI MODEL', 365, 196, 30, { align: 'center' }); c.restore(); }
  // ── the same model as it is stored: layers of numbers, stacked ──
  if (cards > 0 && pcb < .5) {
    const t = E3(cards); c.save(); c.globalAlpha = 1 - E3(pcb * 2);
    for (let k = 0; k < 6; k++) {
      const n = NETN[k], fin = CARD(k), st = { x: NETX[k] - 14, y: NETY(n, 0) - 18, w: 28, h: (n - 1) * 62 + 36 };
      const r = { x: lerp(st.x, fin.x, t), y: lerp(st.y, fin.y, t), w: lerp(st.w, fin.w, t), h: lerp(st.h, fin.h, t) }, hk = heat(k);
      c.fillStyle = `rgb(${Math.round(48 + 4 * hk)},${Math.round(49 + 15 * hk)},${Math.round(53 + 17 * hk)})`; DS.rr(c, r.x, r.y, r.w, r.h, 6); c.fill();
      BP.glow(c, COL.rrect(r.x, r.y, r.w, r.h, 6), { w: 1.4, col: BP.line, glow: 3, alpha: Math.min(1, t * 2) * (1 - hk) });
      if (hk > .01) BP.glow(c, COL.rrect(r.x, r.y, r.w, r.h, 6), { w: 2.4, col: BP.cyan, glow: 10, alpha: Math.min(1, t * 2) * hk });
      if (t > .55) {
        c.save(); c.globalAlpha = Math.min(1, (t - .55) / .45); c.beginPath(); c.rect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); c.clip();
        const ga = c.globalAlpha;
        // (review: labels too small, the cards behind showed cut-off columns of numbers) LAYER n at 20 px in each card's top strip;
        // the front card's numbers at 16 px, the cards behind ruled with plain bars of number-texture
        const body = (lc, nc) => { BP.mono(c, `LAYER ${k + 1}`, r.x + 14, r.y + 23, 20, { col: lc });
          if (k === 5) rows[k].slice(0, 12).forEach((row, j) => row.split(' ').slice(0, 3).forEach((v, q) => BP.mono(c, v, r.x + 82 + q * 88, r.y + 58 + j * 21, 16, { col: nc, align: 'right' }))); // (review: ragged columns) each number right-aligned in its own fixed column, so a minus sign never shifts the rest of its row
          else { c.fillStyle = nc; for (let j = 0; j < 16; j++) for (let q = 0; q < 4; q++) { const bw = 30 + ((k * 7 + j * 3 + q * 5) % 4) * 5; c.fillRect(r.x + 14 + q * 52, r.y + 46 + j * 17.5, bw, 4); } } };
        if (hk < .99) { c.globalAlpha = ga * (1 - hk); body(BP.soft, k === 5 ? 'rgba(238,234,224,.5)' : 'rgba(238,234,224,.16)'); }
        if (hk > .01) { c.globalAlpha = ga * hk; body(BP.cyan, k === 5 ? 'rgba(160,226,236,.95)' : 'rgba(160,226,236,.45)'); }
        c.globalAlpha = ga;
        c.restore();
      }
    }
    c.restore();
  }
  // (review: the stack is the model as it sits in memory) a cobalt bracket round it, IN MEMORY (RAM), from the chip's
  // arrival; cobalt as the circuit board's MEMORY it turns into
  if (cards > .9 && gpu > 0 && pcb < .5) {
    c.save(); c.globalAlpha = Math.min(1, gpu * 1.6) * (1 - E3(pcb * 2)); c.setLineDash([10, 7]);
    BP.glow(c, COL.rrect(94, 218, PATH0[0] - 94, 516, 12), { w: 1.6, col: BP.cobalt, glow: 4 }); c.setLineDash([]);
    BP.mono(c, 'IN MEMORY (RAM)', PATH0[0] - 14, 250, 21, { align: 'right', col: BP.cobalt }); c.restore();
  }
  if (lab > 0) { c.save(); c.globalAlpha = lab * (1 - E3(pcb * 2)); BP.mono(c, '400 GB OF NUMBERS', 420, 640 + 150, 26, { align: 'center', col: BP.line }); c.restore(); }
  // one full pass per word: which word, which layer the read is on, six ticks filling as it goes down the stack
  // each caption fades: the finished word's "ALL 6 LAYERS READ" holds, then gives way to the next word's read
  if (gpu > .9 && scan > 0 && pcb < .5 && neck < .08 && W <= ANSWER.length) {
    const na = Math.min(1, gpu) * Math.max(0, 1 - neck / .08), cl = (v) => Math.max(0, Math.min(1, v));
    const cap = (txt, done, cur, a) => { if (a <= .01) return; c.save(); c.globalAlpha = a; BP.mono(c, txt, 420, 842, 26, { align: 'center', col: BP.cyan });
      for (let k = 0; k < 6; k++) { const x = 420 - 3 * 34 + k * 34 + 4; c.fillStyle = k < done ? 'rgba(120,214,228,.9)' : (k === cur ? 'rgba(120,214,228,.55)' : 'rgba(238,234,224,.14)'); c.fillRect(x, 856, 26, 8); } c.restore(); };
    if (W >= 1 && F < .06) cap(`WORD ${W} · ALL 6 LAYERS READ`, 6, -1, na * (1 - cl(F / .03)));
    if (reading && W < ANSWER.length) cap(`WORD ${W + 1} · READING LAYER ${ci + 1} OF 6`, ci, ci, na * cl((F - .03) / .04));
    if (F >= .8 && W < ANSWER.length) cap(`WORD ${W + 1} · ALL 6 LAYERS READ`, 6, -1, na);
  }
  // ── the circuit board: the stack becomes the memory chips beside the board's edge ──
  if (pcb > 0) {
    const t = E3(pcb);
    c.save(); c.globalAlpha = t;
    BP.glow(c, COL.rrect(440, 300, 1010, 560, 14), { w: 1.6, col: BP.soft, glow: 0 });
    BP.mono(c, 'CIRCUIT BOARD', 460, 288, 15, { col: BP.soft });
    DRAM.forEach((d, i) => { c.fillStyle = '#303446'; DS.rr(c, d.x - d.w / 2, d.y - d.h / 2, d.w, d.h, 4); c.fill(); BP.glow(c, COL.rrect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h, 4), { col: BP.cobalt, w: 1.8, glow: 6 }); for (let q = 0; q < 6; q++) { c.fillStyle = BP.soft; c.fillRect(d.x - d.w / 2 + 12 + q * 19, d.y + d.h / 2, 3, 7); c.fillRect(d.x - d.w / 2 + 12 + q * 19, d.y - d.h / 2 - 7, 3, 7); } });
    BP.mono(c, 'MEMORY', 560, 720, 18, { align: 'center', col: BP.cobalt });
    // the traces: a bus from each memory chip across the board to the processor
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const y0 = DRAM[i].y - 12 + j * 12, y1 = 480 + i * 30 + j * 8, pts = [[DRAM[i].x + DRAM[i].w / 2, y0], [820, y0], [880, y1], [PATH1[0], y1]]; COL.reveal(c, [pts], Math.min(1, pcb * 1.4), (cc, q) => BP.glow(cc, q, { col: 'rgba(238,234,224,.55)', w: 1.1, glow: 0 })); }
    c.restore();
    // the ruler under the traces
    if (pcb > .6) {
      const k = (pcb - .6) / .4, y = 832, x0 = DRAM[0].x + DRAM[0].w / 2 + 4, x1 = PATH1[0];
      c.save(); c.globalAlpha = Math.min(1, k * 2);
      BP.glow(c, [[x0, y], [x0 + (x1 - x0) * Math.min(1, k * 1.5), y]], { w: 1.6, glow: 0 }); for (const x of [x0, x1]) BP.glow(c, [[x, y - 8], [x, y + 8]], { w: 1.6, glow: 0 });
      for (let i = 1; i < 10; i++) BP.glow(c, [[x0 + (x1 - x0) * i / 10, y - 5], [x0 + (x1 - x0) * i / 10, y + 5]], { w: 1, glow: 0, alpha: .7 });
      // (review: "= MILES" read as a unit conversion, and the ruler struck it through) the words a line above the ruler:
      // 4 CM, then in red hand "feels like MILES", the pair centred on the ruler once it is written
      const tw = DS.textWidth('4 CM', 26, { face: 'code' }), hw = DS.textWidth('feels like MILES', 36, { font: 'hand', face: 'strong' }), mx = (x0 + x1) / 2, ty = y - 44;
      const lx = mx - (tw + (miles > 0 ? 16 + hw : 0)) / 2 * Math.min(1, miles * 3);
      BP.mono(c, '4 CM', lx + tw / 2, ty, 26, { align: 'center' });
      if (miles > 0) COL.hand(c, ['feels like MILES'], lx + tw + 16, ty, 36, Math.min(1, miles * 1.4), { col: BP.red });
      c.restore();
    }
  }
  // ── the chip ──
  if (gpu > 0) {
    const g = GPU, x0 = g.x - g.s / 2, y0 = g.y - g.s / 2, k = Math.min(1, gpu * 1.3);
    c.fillStyle = '#2a2c30'; c.globalAlpha = Math.min(1, gpu * 2); DS.rr(c, x0, y0, g.s, g.s, 12); c.fill(); c.globalAlpha = 1;
    COL.reveal(c, [COL.rrect(x0, y0, g.s, g.s, 12)], k, (cc, q) => BP.glow(cc, q, { w: 2.2, glow: 6 }));
    if (gpu > .4) {
      const a = Math.min(1, (gpu - .4) / .4);
      c.save(); c.globalAlpha = a;
      for (let i = 0; i < 10; i++) { const t = x0 + 24 + i * (g.s - 48) / 9; for (const [ax, ay, bx, by] of [[t, y0, t, y0 - 14], [t, y0 + g.s, t, y0 + g.s + 14], [x0, t - x0 + y0, x0 - 14, t - x0 + y0], [x0 + g.s, t - x0 + y0, x0 + g.s + 14, t - x0 + y0]]) BP.glow(c, [[ax, ay], [bx, by]], { w: 1.4, glow: 0, alpha: .8 }); }
      const d = 150, dx = g.x - d / 2, dy = g.y - d / 2;
      BP.glow(c, COL.rrect(dx, dy, d, d, 6), { w: 1.6, col: BP.soft, glow: 0 });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const lit = flash > 0 ? flash : 0; c.fillStyle = lit > 0 ? `rgba(232,184,96,${(.25 + .7 * lit).toFixed(3)})` : 'rgba(238,234,224,.12)'; c.fillRect(dx + 8 + i * 23.5, dy + 8 + j * 23.5, 18, 18); }
      if (flash > 0) { const gl = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.s * .9); gl.addColorStop(0, `rgba(232,184,96,${(.35 * flash).toFixed(3)})`); gl.addColorStop(1, 'rgba(232,184,96,0)'); c.fillStyle = gl; c.fillRect(x0 - g.s, y0 - g.s, g.s * 3, g.s * 3); }
      BP.mono(c, 'AI CHIP', g.x, y0 + g.s + 44, 22, { align: 'center' });
      c.restore();
    }
  }
  // ── the way in: numbers flowing along it; a bottleneck where they queue ──
  if (gpu > .5) {
    const a = Math.min(1, (gpu - .5) * 2), [ax, ay] = pcb > .5 ? [DRAM[1].x + 70, 515] : PATH0, [bx, by] = PATH1, nk = E3(neck), mx = (ax + bx) / 2, half = lerp(18, 3, nk);
    c.save(); c.globalAlpha = a * (1 - E3(pcb * 2.2));
    // the pipe: two lines, pinched in the middle by the neck
    const pipe = (sg) => { const out = []; for (let i = 0; i <= 40; i++) { const t = i / 40, x = lerp(ax, bx, t), y = lerp(ay, by, t), pinch = Math.exp(-Math.pow((t - .5) / .035, 2)), hw = 18 - (18 - half) * pinch; out.push([x, y + sg * hw]); } return out; };
    BP.glow(c, pipe(-1), { w: 1.4, glow: 0, col: neck > .5 ? 'rgba(226,96,76,.9)' : BP.soft }); BP.glow(c, pipe(1), { w: 1.4, glow: 0, col: neck > .5 ? 'rgba(226,96,76,.9)' : BP.soft });
    c.restore();
    // packets: during a read, a run of numbers goes in; with the neck, they jam before it and pass one at a time
    const PW = 56, GAP = 16, pk = (x, y, txt, col) => { c.save(); c.fillStyle = '#2d2e31'; DS.rr(c, x - PW / 2, y - 13, PW, 26, 4); c.fill(); BP.glow(c, COL.rrect(x - PW / 2, y - 13, PW, 26, 4), { w: 1.2, col, glow: 4 }); BP.mono(c, txt, x, y + 6, 16, { align: 'center', col }); c.restore(); };
    const tx = ['0.27', '1.30', '0.08', '2.41', '0.66', '3.02', '0.91', '1.75'];
    // a run of seven, one packet's width plus a gap apart, from the bracket's edge to the chip's pins
    const pa = ax + PW / 2 + 6, pb = bx - PW / 2 - 6, sp = (PW + GAP) / (pb - pa);
    if (reading && neck < .05) { const run = F / .8; for (let i = 0; i < 7; i++) { const t = run * (1 + 6 * sp) - i * sp; if (t < 0 || t > 1) continue; c.save(); c.globalAlpha *= Math.min(1, t / .06, (1 - t) / .06); pk(lerp(pa, pb, t), lerp(ay, by, t), tx[i], BP.cyan); c.restore(); } }
    if (neck > .05 && pcb < .5) {
      const qf = lerp(0, 7, nk), q = Math.ceil(qf - .001), L = bx - ax;
      // the queue: as many whole packets as fit between the bracket and the neck, a gap apart; one at a time past it
      // (review: the pipe's lines ran into the chips at the neck) the pinch is short and the chips stop clear of it, inside the open pipe
      const NG = 22, room = Math.max(1, Math.floor((mx - NG - (ax + 6)) / (PW + GAP))), qn = Math.min(q, room);
      for (let i = 0; i < qn; i++) { c.save(); c.globalAlpha *= Math.max(0, Math.min(1, qf - i)); pk(mx - NG - PW / 2 - i * (PW + GAP), lerp(ay, by, .5), tx[i % 8], BP.cyan); c.restore(); }
      const ph = flow - Math.floor(flow), x0p = mx + NG + PW / 2, x = x0p + ph * (pb - x0p); c.save(); c.globalAlpha *= Math.min(1, ph / .12, (1 - ph) / .08); pk(x, lerp(ay, by, .5 + ph * .5), tx[(Math.floor(flow)) % 8], BP.cyan); c.restore();
      if (nk > .3) { c.save(); c.globalAlpha = Math.min(1, (nk - .3) / .4); BP.mono(c, 'BOTTLENECK', mx, lerp(ay, by, .5) - 48, 22, { align: 'center', col: BP.red }); c.restore(); }
    }
    // (review: chips sat on the traces, the lines ending at their edges) two lanes, just above and just below the gathered traces
    if (pcb > .5) { for (let i = 0; i < 4; i++) { const t = ((flow * .08 + i * .25) % 1), y = i % 2 ? 586 + 8 + 13 : 480 - 8 - 13; c.save(); c.globalAlpha *= Math.min(1, t / .1, (1 - t) / .1); pk(lerp(880 + PW / 2 + 8, PATH1[0] - PW / 2 - 4, t), y, tx[i], BP.cyan); c.restore(); } }
  }
  // ── the chip's two clocks: its math takes an instant; most of the time it waits ──
  if (inst > 0 && pcb < .5) BP.callout(c, [GPU.x + 30, GPU.y - 30], [GPU.x + 60, GPU.y - 196], ['MATH:', 'AN INSTANT'], 20, inst * (1 - E3(pcb * 2)), { col: BP.amber });
  if (wait > 0 && pcb < .5) {
    const bw = 440, x0 = GPU.x - bw / 2, y = GPU.y + GPU.s / 2 + 74, a = Math.min(1, wait * 1.5) * (1 - E3(pcb * 2));
    c.save(); c.globalAlpha = a;
    BP.glow(c, COL.rrect(x0, y, bw, 18, 3), { w: 1.4, glow: 0 }); c.fillStyle = BP.amber; c.fillRect(x0 + 2, y + 2, bw * .04, 14);
    c.fillStyle = 'rgba(226,96,76,.25)'; c.fillRect(x0 + 6 + bw * .04, y + 2, (bw - 8 - bw * .04) * Math.min(1, wait), 14);
    BP.mono(c, 'BUSY 4%', x0, y + 48, 24, { col: BP.amber }); BP.mono(c, 'WAITING 96%', x0 + bw, y + 48, 24, { col: BP.red, align: 'right' });
    c.restore();
  }
  // ── the chat, answered one word per read ──
  if (chat > 0) {
    const x0 = 860, y0 = 64, bw = 660, bh = 180, k = Math.min(1, chat * 1.4);
    c.fillStyle = '#2b2c2f'; c.globalAlpha = Math.min(1, chat * 2); DS.rr(c, x0, y0, bw, bh, 16); c.fill(); c.globalAlpha = 1;
    COL.reveal(c, [COL.rrect(x0, y0, bw, bh, 16)], k, (cc, q) => BP.glow(cc, q, { w: 1.8, glow: 4 }));
    if (chat > .5) {
      const a = Math.min(1, (chat - .5) * 2), sx = x0 + 44, sy = y0 + 116, R = 20, star = [];
      for (let i = 0; i <= 8; i++) { const an = -Math.PI / 2 + i * Math.PI / 4, rr = (i % 2 ? .32 : 1) * R; star.push([sx + Math.cos(an) * rr, sy + Math.sin(an) * rr]); }
      c.save(); c.globalAlpha = a;
      // the question, right-aligned in its own bubble
      const qt = 'why is RAM so expensive?', qw = DS.textWidth(qt, 26, { face: 'code' });
      c.fillStyle = '#3a3b3f'; DS.rr(c, x0 + bw - qw - 50, y0 + 14, qw + 36, 48, 12); c.fill(); BP.mono(c, qt, x0 + bw - 32, y0 + 47, 26, { align: 'right', col: BP.line });
      c.fillStyle = BP.coral; COL.path(c, COL.curve(star, 3)); c.fill();
      BP.mono(c, 'AI', sx, sy + 50, 24, { align: 'center', col: BP.coral });
      let x = x0 + 86; const y = y0 + 126;
      for (let i = 0; i < words; i++) { BP.mono(c, ANSWER[i], x, y, 26); x += DS.textWidth(ANSWER[i] + ' ', 26, { face: 'code' }); }
      if (Math.floor((s.t ?? 0) * 2) % 2 === 0 && words < ANSWER.length) { c.fillStyle = BP.line; c.fillRect(x, y - 22, 12, 26); }
      c.restore();
    }
  }
}
function update(o, p, ch, x) {
  const q = (v, n = 100) => Math.round(DS.clamp01(Number(v) || 0) * n) / n, sc = Math.round((Number(ch.scan) || 0) * 200) / 200, fl = Math.round((Number(ch.flow) || 0) * 40) / 40;
  DS.reprint(o.userData.k.m, { n: q(ch.net), c: q(ch.cards), l: q(ch.label, 30), h: q(ch.chat), g: q(ch.gpu), s: sc, i: q(ch.instant, 40), w: q(ch.wait, 40), k: q(ch.neck), f: fl, p: q(ch.pcb), m: q(ch.miles, 60), t: (Number(ch.chat) || 0) > .5 ? Math.floor((x?.t ?? 0) * 2) / 2 : 0 });
}
