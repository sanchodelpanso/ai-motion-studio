function draw(c, p, ch, x) {
  ch = ch || {};
  var inn = clamp(Number(ch.in) || 0);
  if (!(inn > 0)) return;
  var fo = clamp(Number(ch.focus) || 0);
  var pu = clamp(Number(ch.pulse) || 0);

  var w = 300, h = 110, hw = w / 2, hh = h / 2;

  // pulse: white-hot by 0.5, back to cyan by 1
  var fl = 0;
  if (pu > 0 && pu < 1) fl = eio(clamp(pu < 0.5 ? pu / 0.5 : (1 - pu) / 0.5));
  var col = mixHex(P.live, P.hot, fl);

  // draw-on phases
  var eP = eout(clamp(inn / 0.6));
  var fA = clamp((inn - 0.1) / 0.5);
  var dP = clamp((inn - 0.3) / 0.4);
  var qP = eio(clamp((inn - 0.5) / 0.45));
  var dotA = clamp((inn - 0.9) / 0.1);

  c.save();

  // faint glass fill and inner bloom
  if (fA > 0) {
    c.save();
    c.globalAlpha = fA * 0.38;
    c.fillStyle = P.glass;
    c.fillRect(-hw, -hh, w, h);
    var g = c.createRadialGradient(0, 0, 4, 0, 0, hw);
    g.addColorStop(0, col + '2a');
    g.addColorStop(0.6, col + '0c');
    g.addColorStop(1, col + '00');
    c.globalAlpha = clamp(fA * (1 + fl * 0.8));
    c.fillStyle = g;
    c.fillRect(-hw, -hh, w, h);
    c.restore();
  }

  // dim dashed inner outline: unfilled
  if (dP > 0) {
    var ix = hw - 9, iy = hh - 9;
    hudPath(c, [[-ix, -iy], [ix, -iy], [ix, iy], [-ix, iy]], dP,
      { col: P.muted, lw: 1, a: 0.55, closed: true, bloom: 0, head: false, dash: [6, 5] });
  }

  // edges: from top and bottom centres outward to the side midpoints
  var eo = { col: col, lw: 1.5, a: 1, bloom: 1 + fl * 0.8, head: true };
  var sides = [-1, 1];
  for (var i = 0; i < 2; i++) {
    for (var j = 0; j < 2; j++) {
      var sy = sides[i], sx = sides[j];
      hudPath(c, [[0, sy * hh], [sx * hw, sy * hh], [sx * hw, 0]], eP, eo);
    }
  }

  // question mark in monospaced vector strokes, chromatic split
  if (qP > 0) {
    var Q = [[-17, -18], [-17, -27], [-9, -35], [9, -35], [17, -27], [17, -15], [0, -3], [0, 11]];
    hudPath(c, Q, qP, { col: col, lw: 3.2, a: 1, bloom: 1.2 + fl, split: true, head: true });
    if (dotA > 0) {
      hudPath(c, [[0, 23], [0, 27]], 1, { col: col, lw: 4.2, a: dotA, bloom: 1.2 + fl, split: true, head: false });
    }
  }

  // focus: amber brackets snap in from ~30 px outside; mid-edge ticks blink on at the end
  if (fo > 0) {
    brackets(c, 0, 0, 1, { w: w + 12, h: h + 12, p: fo, col: P.select, split: true, len: 22 });
    var ta = clamp((fo - 0.8) / 0.2);
    if (ta > 0) {
      var tb = ta < 1 ? ta * (0.6 + 0.4 * Math.abs(Math.sin(ta * Math.PI * 2))) : 1;
      var gp = 14;
      var T = [[0, -hh - gp, 0, -hh - gp - 10], [0, hh + gp, 0, hh + gp + 10],
               [-hw - gp, 0, -hw - gp - 10, 0], [hw + gp, 0, hw + gp + 10, 0]];
      for (var k = 0; k < T.length; k++) {
        var s = T[k];
        hudPath(c, [[s[0], s[1]], [s[2], s[3]]], 1, { col: P.select, a: tb, head: false });
      }
    }
  }

  c.restore();
}
