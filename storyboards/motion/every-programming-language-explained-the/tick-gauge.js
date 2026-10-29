function draw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  var num = function (v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; };
  var ink = Math.min(1, Math.max(0, num(ch.in, 0)));
  var lit = Math.min(1, Math.max(0, num(ch.lit, 0)));
  if (!(ink > 0)) return;

  var n = Math.max(2, Math.round(num(p.n, 40)));
  var L = 480;
  var sx = 10;
  var fadeA = Math.min(1, ink * 1.4);

  function yOf(i) { return L / 2 - (i / (n - 1)) * L; }
  function ramp(lv) {
    return lv < 0.5 ? mixHex(P.structure, P.live, lv * 2) : mixHex(P.live, P.hot, (lv - 0.5) * 2);
  }
  function tickLen(i) { return i % 5 === 0 ? 21 : 11; }

  c.save();
  try {
    // thin dim cyan spine drawing on bottom to top with a white-hot head
    hudPath(c, [[sx, L / 2 + 4], [sx, -L / 2 - 4]], eout(ink), {
      col: mixHex(P.structure, P.live, 0.45), lw: 1, a: 0.9, bloom: 0.6, head: true
    });

    // faint unlit ticks fading up behind the spine's head
    var reach = (n - 1) * ink;
    var shown = Math.floor(reach + 1e-6);
    c.save();
    c.lineWidth = 1;
    c.lineCap = 'round';
    c.strokeStyle = P.structure;
    for (var i = 0; i <= shown && i < n; i++) {
      var py = yOf(i);
      var behind = Math.min(1, Math.max(0, (reach - i) / 3 + 0.34));
      c.globalAlpha = 0.85 * fadeA * behind;
      c.beginPath();
      c.moveTo(sx, py);
      c.lineTo(sx - tickLen(i), py);
      c.stroke();
    }
    c.restore();

    // lit ticks from the bottom, ramping dim -> cyan -> white-hot toward the top
    var m = lit * n;
    for (var j = 0; j < n && j <= shown; j++) {
      var k = Math.min(1, Math.max(0, m - j));
      if (k <= 0) break;
      var lv = 0.3 + 0.7 * ((j + 1) / n);
      var col = ramp(lv);
      var y = yOf(j);
      var top = (m - j) < 1.0001 || j === n - 1;
      hudPath(c, [[sx, y], [sx - tickLen(j), y]], 1, {
        col: col, lw: top ? 2 : 1.5, a: k * fadeA, head: false,
        bloom: 0.6 + lv * 0.8, split: lv > 0.85
      });
      if (top && lv > 0.6) {
        c.save();
        c.globalAlpha = k * 0.35 * ((lv - 0.6) / 0.4) * fadeA;
        c.fillStyle = P.hot;
        c.shadowColor = P.hot;
        c.shadowBlur = 14;
        c.beginPath();
        c.arc(sx, y, 2.4, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  } finally {
    c.restore();
  }
}
