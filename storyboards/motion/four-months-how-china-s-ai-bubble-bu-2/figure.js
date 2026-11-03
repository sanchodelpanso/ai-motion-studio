// figure: a huge cut-paper numeral figure on a torn white card; slams in, counts in stepped jumps, crumbles digit by digit
function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const run = clamp(ch.run ?? 1);
  const cr = clamp(ch.crumble ?? 0);
  const text = String(p.text ?? '0');
  const col = p.color === 'ink' ? P.ink : p.color === 'calm' ? P.calm : P.fail;

  // an optional word tag before the number (e.g. "Z.AI −80%+")
  const tm = text.match(/^([A-Za-z][A-Za-z.&]*)\s+(.+)$/);
  const tagTxt = tm ? tm[1] : null;
  const main = tm ? tm[2] : text;
  const tiles = !!tagTxt;
  const w = tiles ? 1000 : 460, h = tiles ? 280 : 180;

  // ---- the count (run): whole stepped jumps from the zero format ----
  const nm = main.match(/^([^0-9]*)([0-9][0-9.,]*[0-9]|[0-9])(.*)$/);
  let shown = main;
  const finalStr = main;
  if (nm) {
    const pre = nm[1], num = nm[2], post = nm[3];
    const dt = num.indexOf('.');
    const dec = dt >= 0 ? num.length - dt - 1 : 0;
    const commas = num.indexOf(',') >= 0;
    const units = parseInt(num.replace(/[.,]/g, ''), 10) || 0;
    const N = Math.max(1, Math.min(units, 14));
    const q = run >= 1 ? 1 : Math.floor(run * N + 1e-6) / N;
    const cur = Math.round(units * q);
    const s = String(cur).padStart(dec + 1, '0');
    let ip = dec ? s.slice(0, s.length - dec) : s;
    const fp = dec ? s.slice(s.length - dec) : '';
    if (commas) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let postS = post;
    if (run < 1 && postS.endsWith('+')) postS = postS.slice(0, -1); // the '+' slams on last
    shown = pre + ip + (dec ? '.' + fp : '') + postS;
  }

  // ---- slam in: stepped, one-frame overshoot ----
  const n = 4, f = Math.floor(inn * n + 1e-6);
  let sc = 1, a = 1, dy = 0;
  if (inn < 1) {
    if (f >= n - 1) { sc = .97; }
    else { const k = (f + 1) / n; sc = lerp(1.1, 1, k); a = Math.min(1, .35 + k); dy = -(1 - k) * 16; }
  }

  c.save();
  c.globalAlpha *= a;
  c.translate(0, dy);
  c.scale(sc, sc);
  c.rotate(-2 * Math.PI / 180);

  // ---- the card ----
  const cardW = tiles ? 960 : 440;
  const cardH = tiles ? 100 : 160;
  const cardY = tiles ? 78 : 0;
  const cardPath = () => tornRectPath(c, cardW, cardH, 17, 5, 12);
  pieceShadow(c, 0, cardY, 0, 1, cardPath);
  c.save();
  c.translate(0, cardY);
  cardPath();
  c.fillStyle = P.card; c.fill();
  c.save();
  c.globalAlpha *= .45;
  c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .1 });
  c.fill();
  c.restore();
  c.strokeStyle = P.dim; c.lineWidth = 1.4; c.stroke();
  c.restore();

  // ---- layout: measure at 100 px, draw at 100 px and scale (monospaced digits) ----
  c.save();
  c.font = FD(100, 900);
  const isDigit = s => s >= '0' && s <= '9';
  let dW = 0;
  for (let d = 0; d < 10; d++) dW = Math.max(dW, c.measureText(String(d)).width);
  const adv100 = s => (isDigit(s) ? dW : Math.max(c.measureText(s).width, 24)) * 1.06;
  c.restore();
  const finChars = [...finalStr];
  const sum100 = finChars.reduce((t, s) => t + adv100(s), 0) || 1;
  const avail = tiles ? 700 : 400;
  const cx0 = tiles ? 70 : 0;
  const size = Math.min(tiles ? 160 : 150, avail / (sum100 * (tiles ? 1.12 : 1)) * 100);
  const k = size / 100;
  const tileK = tiles ? 1.12 : 1;
  const finW = sum100 * k * tileK;
  const plusHidden = finalStr.endsWith('+') && !shown.endsWith('+');
  const rightEdge = cx0 + finW / 2 - (plusHidden ? adv100('+') * k * tileK : 0);
  const shChars = [...shown];
  const shW = shChars.reduce((t, s) => t + adv100(s) * k * tileK, 0);
  const glyphs = [];
  let gx = rightEdge - shW;
  shChars.forEach(s => { const ad = adv100(s) * k * tileK; glyphs.push({ s, x: gx + ad / 2, ad }); gx += ad; });

  // ---- the word tag at the card's left end ----
  if (tiles) tag(c, tagTxt, -400, 80, { size: 30, rot: -3, seed: 8 });

  // ---- crumble: left to right, stepped ----
  const cq = Math.floor(cr * 36 + 1e-6) / 36;
  const G = glyphs.length || 1;
  const tt = Math.floor((x.t || 0) * 6);
  const settled = inn >= 1 && run >= 1;
  const gy = tiles ? -22 : 4;
  const tileH = size * 1.15;

  glyphs.forEach((g, i) => {
    const s0 = i / G * .72;
    const u = clamp((cq - s0) / .28);
    const baseRot = (hash(i * 5 + 1, 3) - .5) * .03;
    const baseY = (hash(i * 5 + 2, 4) - .5) * 4;
    let jx = 0, jr = 0;
    if (tiles && settled) { jx = (hash(i * 7, tt) - .5) * 2.4; jr = (hash(i * 7 + 1, tt) - .5) * .014; }
    if (u >= .02 && u < .35) jx += (hash(i, Math.floor(u * 40)) - .5) * 3;

    if (u < .35) {
      c.save();
      c.translate(g.x + jx, gy + baseY);
      c.rotate(baseRot + jr);
      if (tiles) paperCard(c, 0, 0, g.ad * .92, tileH, { seed: 30 + i, torn: true });
      c.save();
      c.scale(k, k);
      c.font = FD(100, 900);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round';
      const so = SH / k;
      c.fillStyle = P.shadow; c.strokeStyle = P.shadow; c.lineWidth = 5;
      c.strokeText(g.s, so, so); c.fillText(g.s, so, so);
      c.strokeStyle = P.card; c.lineWidth = 5;
      c.strokeText(g.s, 0, 0);
      c.fillStyle = col; c.fillText(g.s, 0, 0);
      c.restore();
      if (u >= .02) {
        const cp = clamp(u / .33);
        const pts = [];
        for (let j = 0; j <= 5; j++) pts.push([(hash(i * 11 + j, 7) - .5) * g.ad * .6, -size * .36 + j * size * .14]);
        handLine(c, pts, cp, { col: P.card, lw: 3, seed: 70 + i, wob: 1.5 });
        if (cp > .5) handLine(c, [[-g.ad * .35, (hash(i, 9) - .5) * size * .3], [g.ad * .1, (hash(i, 10) - .5) * size * .3], [g.ad * .35, (hash(i, 11) - .5) * size * .4]], (cp - .5) * 2, { col: P.card, lw: 2.5, seed: 90 + i, wob: 1.2 });
      }
      c.restore();
    } else if (g.s.trim()) {
      // falling paper bits, kept within the box
      const t = (u - .35) / .65;
      const fa = t > .6 ? clamp((1 - t) / .4) : 1;
      if (fa > 0) {
        c.save();
        c.globalAlpha *= fa;
        for (let j = 0; j < 8; j++) {
          const hk = i * 31 + j;
          const px0 = g.x + (hash(hk, 1) - .5) * g.ad * .8;
          const py0 = gy + (hash(hk, 2) - .5) * size * .6;
          const fallD = Math.max(10, h / 2 + 8 - py0) * (.75 + hash(hk, 4) * .25);
          const px = px0 + (hash(hk, 3) - .5) * 50 * t;
          const py = py0 + t * t * fallD;
          const rot = (hash(hk, 5) - .5) * 7 * t;
          const r = size * (.06 + hash(hk, 6) * .06);
          const shape = () => {
            c.beginPath();
            const v = 4 + Math.floor(hash(hk, 7) * 2);
            for (let q = 0; q < v; q++) {
              const an = q / v * Math.PI * 2 + hash(hk, 20 + q) * .8;
              const rq = r * (.6 + hash(hk, 30 + q) * .5);
              q ? c.lineTo(Math.cos(an) * rq, Math.sin(an) * rq) : c.moveTo(Math.cos(an) * rq, Math.sin(an) * rq);
            }
            c.closePath();
          };
          pieceShadow(c, px, py, rot, 1, shape);
          c.save();
          c.translate(px, py); c.rotate(rot);
          shape();
          c.strokeStyle = P.card; c.lineWidth = 2; c.stroke();
          c.fillStyle = col; c.fill();
          c.restore();
        }
        c.restore();
      }
    }
  });

  c.restore();
}
