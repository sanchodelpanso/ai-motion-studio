// amount-bar: a standing column of cut paper / card on a hand-ruled baseline,
// torn top edge, hard shadow, white foot tag with label and optional figure.

function abBox(p) {
  if (Array.isArray(p.box) && p.box.length === 4) return p.box;
  if (p.w && p.h) return [-p.w / 2, -p.h / 2, p.w, p.h];
  const lab = String(p.label ?? '');
  if ((p.figure ?? '') !== '' || p.color === 'grey' || p.color === 'outline') return [-80, -570, 160, 650];
  if (/INNOLIGHT|EOPTOLINK/.test(lab)) return [-70, -230, 140, 460];
  return [-80, -250, 160, 500];
}

function abSeed(str) {
  let s = 7;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// ragged top points, left to right, at height h
function abTop(cw, h, seed, rag, lift) {
  const n = Math.max(4, Math.ceil(cw / 9)), pts = [];
  for (let i = 0; i <= n; i++) {
    const px = -cw / 2 + cw * i / n;
    let py = -h + (hash(seed, i) - .5) * rag * 2 - lift;
    if (i % 3 === 1) py += (hash(seed + 13, i) - .5) * rag;
    pts.push([px, Math.min(0, py)]);
  }
  return pts;
}

function abPath(c, cw, top) {
  c.beginPath();
  c.moveTo(-cw / 2, 0);
  top.forEach(([px, py]) => c.lineTo(px, py));
  c.lineTo(cw / 2, 0);
  c.closePath();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const [, by, bw, bh] = abBox(p);
  const base = by + bh - 80;
  const scale = Math.max(100, bh - 150);
  const cw = Math.round(bw * .72);
  const value = p.value ?? .8;
  const label = String(p.label ?? '').toUpperCase();
  const figure = String(p.figure ?? '');
  const colorKey = p.color ?? 'kraft';
  const seed = abSeed(label + colorKey);

  // stepped stand-up with a one-frame overshoot
  let inS;
  if (inn >= 1) inS = 1;
  else { const k = Math.floor(inn * 6) / 6; inS = k >= 5 / 6 ? 1.05 : k; }

  const g = (ch.grow ?? 0) > 0 ? clamp(ch.grow) : 1;
  const gS = g >= 1 ? 1 : Math.floor(g * 8) / 8;
  const thin = clamp(ch.thin ?? 0), rise = Math.max(0, ch.rise ?? 0);
  const H0 = value * scale * gS;
  const snap = v => Math.round(v / 14) * 14;
  const thinD = snap(H0 * thin), riseD = snap(H0 * rise);
  const hMax = Math.max(0, base - by - 14);
  const h = Math.min(hMax, Math.max(0, H0 - thinD + riseD) * inS);
  const jumps = Math.round(thinD / 14) + Math.round(riseD / 14) * 3 + Math.round(gS * 8) * 7;
  const torn = thin > 0;
  const rag = torn ? 11 : 5;

  const fills = { kraft: P.kraft, fail: P.fail, calm: P.calm, grey: P.dim };
  const fill = fills[colorKey] ?? P.kraft;

  c.save();
  c.translate(0, base);

  if (h > 1.5) {
    const ts = seed + jumps * 17;
    const outer = abTop(cw, h, ts, rag, 3);
    const inner = outer.map(([px, py], i) => [px, Math.min(0, py + 2.5 + hash(ts + 5, i) * rag * .7)]);

    if (colorKey === 'outline') {
      handLine(c, [[-cw / 2, 0], [-cw / 2, -h], [cw / 2, -h], [cw / 2, 0]], 1,
        { col: P.ink, lw: 4, seed: seed + 3, wob: 1.6, dash: [16, 10] });
    } else {
      // hard shadow, kept above the baseline
      c.save();
      c.beginPath(); c.rect(-cw, -h - 40, cw * 2 + 20, h + 42); c.clip();
      c.translate(SH, SH);
      abPath(c, cw, outer); c.fillStyle = P.shadow; c.fill();
      c.restore();

      // white fibre core at the tear
      abPath(c, cw, outer); c.fillStyle = P.card; c.fill();

      // the coloured face
      c.save();
      abPath(c, cw, inner); c.fillStyle = fill; c.fill();
      c.clip();
      // corrugated cut edge on kraft card
      if (colorKey === 'kraft') {
        const ew = 10, ex = cw / 2 - ew;
        c.fillStyle = P.flute; c.fillRect(ex, -h - 30, ew, h + 30);
        c.strokeStyle = P.kraft; c.lineWidth = 1.4;
        c.beginPath();
        let i = 0;
        for (let yy = 0; yy > -h - 30; yy -= 4, i++) {
          const xx = i % 2 ? ex + ew - 2 : ex + 2;
          i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
        }
        c.stroke();
        c.fillStyle = P.ink; c.globalAlpha = .18;
        c.fillRect(ex - 1.5, -h - 30, 1.5, h + 30);
        c.globalAlpha = 1;
      }
      // faint fibre grain
      c.save();
      c.globalAlpha = .07; c.fillStyle = P.ink;
      for (let i = 0; i < 9; i++) {
        const fx = -cw / 2 + 6 + hash(seed + 41, i) * (cw - 22);
        const fy = -hash(seed + 43, i) * h, fl = 20 + hash(seed + 47, i) * 60;
        c.fillRect(fx, fy - fl, 1.4, fl);
      }
      c.globalAlpha = .22;
      c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
      c.fillRect(-cw / 2, -h - 30, cw, h + 30);
      c.restore();
      c.restore();

      // torn-away edge: a few loose fibres left at the ragged top
      if (torn) {
        c.save();
        c.strokeStyle = P.card; c.lineWidth = 1.6; c.lineCap = 'round';
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          const k = Math.floor(hash(ts + 61, i) * (outer.length - 1));
          const [px, py] = outer[k];
          c.moveTo(px, py); c.lineTo(px + (hash(ts + 63, i) - .5) * 8, py - 4 - hash(ts + 67, i) * 6);
        }
        c.stroke();
        c.restore();
      }
    }
  }

  // hand-ruled charcoal baseline, running a little past the column to join its neighbours
  handLine(c, [[-bw / 2 - 4, 0], [bw / 2 + 4, 0]], 1, { col: P.ink, lw: 4, seed: 23, wob: 1.2 });

  // white foot tag
  if (inn >= 1 / 6 && label) {
    const tagSc = inn < .5 ? 1.12 : (inn < 1 && inS > 1 ? .97 : 1);
    let fs = 17;
    c.font = FD(fs, 700);
    let lines = [label];
    const maxW = bw - 22;
    if (c.measureText(label).width > maxW && label.includes(' ')) {
      const words = label.split(' ');
      let best = 1, bestD = 1e9;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        const d = Math.max(c.measureText(a).width, c.measureText(b).width);
        if (d < bestD) { bestD = d; best = i; }
      }
      lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
    }
    let lw = Math.max(...lines.map(l => c.measureText(l).width));
    if (lw > maxW) { fs = fs * maxW / lw; c.font = FD(fs, 700); lw = maxW; }
    const fz = 25;
    c.font = FD(fz, 800);
    const fw = figure ? c.measureText(figure).width : 0;
    const lh = fs * 1.12;
    const tw = Math.min(bw - 4, Math.max(lw, fw) + 18);
    const th = lines.length * lh + (figure ? fz * 1.1 : 0) + 12;
    const ty = 12 + th / 2;
    const rot = (hash(seed, 5) - .5) * 3;
    paperCard(c, 0, ty, tw, th, { rot, sc: tagSc, seed: seed % 50 });
    c.save();
    c.translate(0, ty); c.rotate(rot * Math.PI / 180); c.scale(tagSc, tagSc);
    c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = FD(fs, 700);
    let yy = -th / 2 + 6 + lh / 2;
    lines.forEach(l => { c.fillText(l, 0, yy); yy += lh; });
    if (figure) {
      c.font = FD(fz, 800);
      c.fillText(figure, 0, yy - lh / 2 + fz * .58);
    }
    c.restore();
  }

  c.restore();
}
