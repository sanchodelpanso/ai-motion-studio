function _pc(names, d) {
  if (typeof P !== 'undefined' && P) {
    for (let i = 0; i < names.length; i++) if (P[names[i]]) return P[names[i]];
  }
  return d;
}

// One round bush: a cluster of puffs filled flat with a single outer ink line.
function _bush(c, bx, by, s, flip, lw) {
  const ink = _pc(['ink', 'navy', 'line'], '#3b2f4a');
  const col = _pc(['leaf', 'bush', 'green', 'grass', 'mint'], '#8fcf86');
  const puffs = [
    [0, -70, 62], [-58, -42, 50], [56, -40, 52], [-92, -14, 38], [92, -12, 40], [0, -30, 60]
  ];
  groundShadow(c, bx, by, 120 * s, 18 * s);
  c.beginPath();
  for (let i = 0; i < puffs.length; i++) {
    const q = puffs[i];
    const px = bx + q[0] * s * flip, py = by + q[1] * s, pr = q[2] * s;
    c.moveTo(px + pr, py);
    c.arc(px, py, pr, 0, Math.PI * 2);
  }
  // a flat base so it sits on the lawn
  c.rect(bx - 104 * s, by - 30 * s, 208 * s, 30 * s);
  // outer outline only: stroke wide, then cover the inner lines with the fill
  c.lineWidth = lw * 2;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = col;
  c.fill();
}

function draw(c, p, ch, x) {
  // The garden backdrop: static, no params, no channels.
  const fw = (typeof W === 'number' && W > 0) ? W : 1600;
  const fh = (typeof H === 'number' && H > 0) ? H : 900;

  c.save();
  c.save();
  c.translate(-800, -450);
  c.scale(1600 / fw, 900 / fh);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  backdrop(c, 'garden');
  c.restore();

  // round green bushes at the far left and far right, on the fence line
  c.beginPath();
  c.rect(-800, -450, 1600, 900);
  c.clip();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const lw = (typeof lineW === 'function') ? lineW(1) : 3.6;
  _bush(c, -740, 130, 1, 1, lw);
  _bush(c, 740, 130, 1, -1, lw);
  c.restore();
}
