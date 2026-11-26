// A paper world map (2026-11-26, the cache chapter's CDN: copies of a photo kept near the users): a sheet of card with
// the continents in soft pencil, three places marked as they are named. params.w, params.d (mm), params.places
// [{ name, lon, lat }]. Channel pins (0 → places.length): each place's pin and name appear in turn; copies (0 → n):
// a small photo print lies by each pinned place.
function build(p) {
  const W = Number(p.w) || 520, D = Number(p.d) || 250, T = 1.4, places = Array.isArray(p.places) ? p.places : [];
  const LAT1 = 78, LAT0 = -56, X = (lon) => (lon + 180) / 360 * W, Y = (lat) => (LAT1 - lat) / (LAT1 - LAT0) * D;
  const LAND = [
    [[-165, 65], [-140, 70], [-95, 72], [-80, 62], [-60, 50], [-78, 35], [-82, 25], [-97, 18], [-105, 22], [-118, 33], [-125, 48], [-150, 60]],
    [[-80, 10], [-60, 10], [-35, -7], [-40, -22], [-58, -38], [-70, -54], [-74, -40], [-70, -18], [-80, -4]],
    [[-10, 36], [-9, 43], [-2, 48], [5, 54], [8, 58], [25, 70], [40, 66], [45, 50], [35, 45], [27, 37], [15, 38], [5, 43]],
    [[-17, 15], [-10, 32], [10, 37], [32, 31], [43, 11], [51, 11], [40, -15], [32, -28], [20, -35], [13, -20], [9, 2], [-8, 5]],
    [[45, 50], [40, 66], [70, 73], [110, 75], [170, 68], [160, 58], [140, 50], [128, 38], [121, 24], [108, 12], [100, 5], [95, 16], [88, 22], [78, 8], [72, 20], [60, 25], [50, 28], [48, 40]],
    [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [132, -33], [116, -34]],
    [[130, 32], [136, 36], [141, 41], [142, 37], [138, 34]], [[-6, 50], [-3, 58], [1, 53], [0, 51]],
  ];
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    c.lineJoin = 'round';
    for (const poly of LAND) { c.beginPath(); poly.forEach(([lo, la], i) => (i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la)))); c.closePath(); c.fillStyle = 'rgba(120,112,100,.26)'; c.fill(); c.strokeStyle = 'rgba(60,54,48,.85)'; c.lineWidth = 1.9; c.stroke(); }
    const n = s?.pins ?? 0;
    places.forEach((q, i) => { const a = DS.clamp01(n - i); if (a <= 0) return; const x = X(q.lon), y = Y(q.lat), px = h * .088; c.save(); c.globalAlpha = a;
      c.fillStyle = '#c7432e'; c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fill(); c.strokeStyle = '#c7432e'; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y, 14, 0, 6.283); c.stroke();
      const t = String(q.name || ''), tw = DS.textWidth(t, px, { face: 'strong' }), tx = Math.max(4, Math.min(w - tw - 4, x - tw / 2)); DS.text(c, t, tx, y + 32, px, { face: 'strong', col: '#24211e', base: 'middle' }); c.restore(); });
  };
  const card = COL.cardStock(W, D, T, String(p.color || '#f4f0e6')); card.position.y = .5;
  const print = DS.print(W, D, draw, { ppu: 6, lit: true, rough: .93, y: .5 + T, state: { pins: 0 } });
  const sh = COL.softShadow(W, D, { alpha: .42, blur: 6, off: 8, y: .1 });
  const o = new THREE.Group(); o.add(DS.named(sh, 'worldmap-shadow')); o.add(DS.named(card, 'worldmap')); o.add(DS.named(print, 'worldmap-print'));
  o.userData.k = { print, sh };
  return o;
}
function update(o, p, ch) { COL.keepOnDesk(o.userData.k.sh, o); DS.reprint(o.userData.k.print, { pins: Math.round((ch.pins ?? 0) * 10) / 10 }); }
