// question-bubble: BUBBLE? typed in white cut-paper caps beside AI, stamped outward
// in larger tilted copies, then every letter slides in stepped jumps, flips crimson
// and cuts one unbroken round bubble outline that breathes in stepped swells.

const QB_COPIES = [
  [80, -205], [40, 235], [-470, -265], [565, -300], [-525, 190], [610, 245], [-210, 395],
  [430, 410], [-690, -85], [720, -35], [-300, -425], [265, -430], [-720, 420], [745, 425]
];

// one cut-paper letter: hard shadow, face, thin cut edge
function qbLetter(c, chr, x, y, rot, sc, sxk, cap, col, edge) {
  if (sc <= 0) return;
  c.save();
  c.translate(x + SH, y + SH); c.rotate(rot); c.scale(sc * sxk, sc);
  c.fillStyle = P.shadow; c.fillText(chr, 0, cap / 2);
  c.restore();
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(sc * sxk, sc);
  c.fillStyle = col; c.fillText(chr, 0, cap / 2);
  c.strokeStyle = edge; c.lineWidth = 2 / sc; c.lineJoin = 'round';
  c.strokeText(chr, 0, cap / 2);
  c.restore();
}

function qbAngDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const rep = clamp(ch.repeat ?? 0), gat = clamp(ch.gather ?? 0), br = clamp(ch.breathe ?? 0);
  const chars = Array.from(String(p.text ?? 'BUBBLE?'));
  const N = chars.length;
  if (!N) return;
  const size = p.size ?? 150, fs = size / .72, cap = size;
  const sx0 = (p.start_x ?? 635) - 800;

  c.save();
  c.font = FD(fs, 900);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';

  const ws = chars.map(s => c.measureText(s).width);
  const total = ws.reduce((a, b) => a + b, 0);
  const ox = [];
  let acc = 0;
  for (let k = 0; k < N; k++) { ox.push(acc + ws[k] / 2 - total / 2); acc += ws[k]; }
  const lineCX = sx0 + total / 2;

  const kT = inn * N, nT = Math.min(N, Math.max(1, Math.ceil(kT - 1e-6))), tFrac = kT - (nT - 1);

  const NC = QB_COPIES.length;
  const nC = (rep > 0 && inn >= 1) ? Math.min(NC, Math.ceil(rep * NC - 1e-6)) : 0;
  const cFrac = rep * NC - (nC - 1);

  const L = [];
  const addLine = (cx, cy, s, rot, n, popLast, popAll, seedBase) => {
    const co = Math.cos(rot), si = Math.sin(rot);
    for (let k = 0; k < n; k++) {
      let ss = s, lift = 0;
      if ((popLast && k === n - 1) || popAll) { ss = s * 1.08; lift = -6; }
      const lx = ox[k] * ss;
      L.push({ chr: chars[k], x: cx + co * lx, y: cy + si * lx + lift, rot, s: ss, id: seedBase + k });
    }
  };
  for (let i = nC - 1; i >= 0; i--) {
    const [cx, cy] = QB_COPIES[i];
    const s = 1.2 + i * .11;
    const rot = (i % 2 ? 1 : -1) * (1 + hash(i, 3) * 5) * Math.PI / 180;
    addLine(cx, cy, s, rot, N, false, i === nC - 1 && cFrac < .5, (i + 1) * 31);
  }
  addLine(lineCX, 0, 1, 0, nT, inn < 1 && tFrac < .5, false, 0);

  const M = L.length;
  const order = L.map((l, j) => [Math.atan2(l.y, l.x), j]).sort((a, b) => a[0] - b[0]);
  order.forEach(([, j], r) => { L[j].slot = -Math.PI / 2 + (r + .5) / M * Math.PI * 2; });

  const Rm = 275, R0 = 240, R1 = 310;
  const sb = 1 + .03 * Math.sin(Math.PI * Math.floor(br * 10 + 1e-6) / 10);
  const ft = 80 / .72, tS = ft / fs;

  L.forEach(l => {
    if (gat <= 0) { l.u = 0; return; }
    const d = hash(l.id + 7, 17) * .45;
    const u = clamp((gat - d) / .5);
    l.u = u >= 1 ? 1 : Math.floor(u * 6 + 1e-6) / 6;
  });

  const full = gat >= 1;
  const hw = Math.PI / Math.max(1, M) * 1.3;

  c.save();
  c.scale(sb, sb);
  const ringPath = () => {
    if (full) { c.beginPath(); c.arc(0, 0, R1, 0, Math.PI * 2); c.arc(0, 0, R0, Math.PI * 2, 0, true); c.closePath(); return true; }
    let any = false;
    c.beginPath();
    L.forEach(l => {
      if (l.u < 1) return;
      any = true;
      c.moveTo(Math.cos(l.slot - hw) * R1, Math.sin(l.slot - hw) * R1);
      c.arc(0, 0, R1, l.slot - hw, l.slot + hw);
      c.arc(0, 0, R0, l.slot + hw, l.slot - hw, true);
      c.closePath();
    });
    return any;
  };
  if (ringPath()) {
    c.save(); c.translate(SH / sb, SH / sb); ringPath(); c.fillStyle = P.shadow; c.fill(); c.restore();
    ringPath(); c.fillStyle = P.fail; c.fill();
    c.save();
    ringPath(); c.clip();
    c.globalAlpha = .18;
    c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
    c.fillRect(-R1 - 10, -R1 - 10, R1 * 2 + 20, R1 * 2 + 20);
    c.globalAlpha = 1;
    c.font = FD(ft, 900);
    c.strokeStyle = P.ink; c.globalAlpha = .13; c.lineWidth = 1.6; c.lineJoin = 'round';
    const capT = ft * .72;
    L.forEach(l => {
      if (l.u < 1) return;
      c.save();
      c.translate(Math.cos(l.slot) * Rm, Math.sin(l.slot) * Rm);
      c.rotate(l.slot + Math.PI / 2);
      c.strokeText(l.chr, 0, capT / 2);
      c.restore();
    });
    c.restore();
    if (full) {
      c.save();
      c.strokeStyle = P.ink; c.globalAlpha = .12; c.lineWidth = 1.2;
      c.beginPath(); c.arc(0, 0, R1 - .6, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(0, 0, R0 + .6, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
  }

  // white paper crescent highlight on the ring, near its top left
  if (gat >= .97) {
    const pop = gat < .99 ? 1.1 : 1;
    const a0 = Math.PI * 1.1, a1 = Math.PI * 1.42;
    const cres = () => {
      c.beginPath();
      c.arc(0, 0, 298, a0, a1);
      c.arc(15, 15, 296, a1, a0, true);
      c.closePath();
    };
    c.save();
    const mx = Math.cos(Math.PI * 1.26) * 288, my = Math.sin(Math.PI * 1.26) * 288;
    c.translate(mx, my); c.scale(pop, pop); c.translate(-mx, -my);
    c.save(); c.translate(3, 3); cres(); c.fillStyle = P.shadow; c.fill(); c.restore();
    cres(); c.fillStyle = P.card; c.fill();
    c.restore();
  }
  c.restore();

  // letters in flight (and every letter before the gather)
  c.font = FD(fs, 900);
  L.forEach(l => {
    if (l.u >= 1) return;
    if (l.u <= 0) {
      qbLetter(c, l.chr, l.x, l.y, l.rot, l.s, 1, cap, P.card, P.bg);
      return;
    }
    const tx = Math.cos(l.slot) * Rm * sb, ty = Math.sin(l.slot) * Rm * sb, tr = l.slot + Math.PI / 2;
    if (l.u >= 5 / 6) {
      qbLetter(c, l.chr, tx, ty, tr, tS * sb, .2, cap, P.fail, P.fail);
      return;
    }
    const e = eio(l.u / (5 / 6));
    const px = lerp(l.x, tx, e), py = lerp(l.y, ty, e) - Math.sin(e * Math.PI) * 30;
    const rr2 = l.rot + qbAngDiff(l.rot, tr) * e;
    const ss = lerp(l.s, tS * sb, e);
    qbLetter(c, l.chr, px, py, rr2, ss, 1, cap, P.card, P.bg);
  });

  c.restore();
}
