// cursor: the charcoal opening sheet with a white cut-paper cursor blinking on it.
function curSheetPath(c, w, h, seed, amt) {
  tornRectPath(c, w, h, seed, amt, 22);
}

function curFibres(c, w, h, seed) {
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = P.muted;
  c.lineWidth = 1.6;
  c.globalAlpha *= .14;
  c.beginPath();
  for (let i = 0; i < 180; i++) {
    const fx = (hash(seed, i) - .5) * w * .96;
    const fy = (hash(seed + 1, i) - .5) * h * .96;
    const a = hash(seed + 2, i) * Math.PI;
    const L = 10 + hash(seed + 3, i) * 26;
    const bend = (hash(seed + 4, i) - .5) * 8;
    const ex = fx + Math.cos(a) * L, ey = fy + Math.sin(a) * L;
    c.moveTo(fx, fy);
    c.quadraticCurveTo((fx + ex) / 2 - Math.sin(a) * bend, (fy + ey) / 2 + Math.cos(a) * bend, ex, ey);
  }
  c.stroke();
  c.globalAlpha /= .14;
  c.globalAlpha *= .22;
  c.fillStyle = texture('grain', { col: P.muted, size: 3, density: .1 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
}

function curCursor(c, cx, seed) {
  const cw = 18, chh = 150;
  const path = () => tornRectPath(c, cw, chh, seed, 1.2, 9);
  pieceShadow(c, cx, 0, 0, 1, path);
  c.save();
  c.translate(cx, 0);
  path();
  c.fillStyle = P.card;
  c.fill();
  // the cut edge: a thin warm line down the right side and foot, the paper's thickness
  c.fillStyle = P.dim;
  c.globalAlpha *= .7;
  c.fillRect(cw / 2 - 2.5, -chh / 2 + 2, 2, chh - 4);
  c.fillRect(-cw / 2 + 2, chh / 2 - 3, cw - 4, 2);
  c.restore();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;

  const homeX = p.home_x ?? -420;
  const pitch = p.pitch ?? 85;
  const adv = Math.max(0, ch.advance ?? 0);

  // stepped lift: six whole stop-motion positions between the board and gone
  const q = Math.ceil(inn * 6 - 1e-6) / 6;
  const k = 1 - q;

  const SW = 1780, SHH = 1040;
  const lift = k * 60;
  const ty = -k * k * 1250 - k * 30;
  const tx = -k * 40;
  const sc = 1 + .1 * k;
  const rot = -.035 * k;
  const alpha = k > .7 ? clamp(1 - (k - .7) / .3) : 1;

  c.save();
  c.globalAlpha *= alpha;

  // shadow of the whole sheet on the board, lagging behind as it lifts
  c.save();
  c.translate(SH + lift * .5, SH + lift + ty * .9);
  c.rotate(rot * .8);
  c.scale(sc, sc);
  curSheetPath(c, SW, SHH, 17, 10);
  c.fillStyle = P.shadow;
  c.fill();
  c.restore();

  c.save();
  c.translate(tx, ty);
  c.rotate(rot);
  c.scale(sc, sc);

  // torn white fibre edge, then the charcoal paper inside it
  curSheetPath(c, SW, SHH, 17, 10);
  c.fillStyle = P.card;
  c.fill();
  c.save();
  curSheetPath(c, SW - 12, SHH - 12, 23, 9);
  c.fillStyle = P.ink;
  c.fill();
  c.clip();
  curFibres(c, SW, SHH, 31);
  c.restore();

  // the cursor: snaps in whole letters along the type line
  const n = Math.floor(adv + 1e-6);
  const cx = homeX + n * pitch;
  const typing = adv - n > 1e-6;
  const t = stop12(x.t ?? 0);
  const on = typing || Math.floor(t * 2 + 1e-6) % 2 === 0;
  if (on) curCursor(c, cx, 5 + n);

  c.restore();
  c.restore();
}
