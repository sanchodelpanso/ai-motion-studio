// The database: the data-centre inset unfolded into a flat table on the paper, a row per video (a thumbnail, a title,
// the count), this video's row among them (its thumbnail the opening frame: a phone on graph paper). Above it a small
// planner with two routes: A sweeps the table row by row while a counter races (then is dropped, grey); B is the index,
// a small tree, three hops down to this video's row. A bracket can close on the row (it is held). Channels: unfold
// 0 → 1 (the rows appear), sweep 0 → 1 (route A's progress), dropA (over 0.5 A greyed), hops 0 → 3 (route B), lock
// (over 0.5 the bracket on the row), likes (this video's count), ok (over 0.5 its count green).
const VIDS = [['How a CPU Works', '1.2M'], ['Rust in 100 Seconds', '880K'], ['Why Python Is Slow', '412K'], ['Every Programming Language Explained', '41'], ['Learn SQL in 1 Hour', '96K'], ['The Story of C', '230K'], ['GPUs Explained', '57K']];
function build(p) {
  const W = 240, D = 196, g = new THREE.Group(), me = 3;
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .8; rr(c, .4, .4, cw - .8, cd - .8, 3); c.stroke();
    // the planner
    txt(c, 'PLANNER', 6, 10, 6, { font: 'cond', weight: 800, col: P.inkSoft, track: .1 });
    const aGrey = s.dropA, colA = aGrey ? P.inkFaint : P.signal;
    txt(c, 'A · EVERY ROW', 6, 22, 6, { font: 'cond', weight: 800, col: aGrey ? P.inkFaint : P.ink });
    if (s.sweep > 0) txt(c, Math.round(s.sweep * 800000000).toLocaleString('en-US') + ' ROWS', 6, 33, 7, { font: 'mono', weight: 600, col: colA });
    if (aGrey) { c.strokeStyle = P.inkFaint; c.lineWidth = .8; c.beginPath(); c.moveTo(4, 20); c.lineTo(110, 20); c.stroke(); }
    txt(c, 'B · INDEX', 124, 22, 6, { font: 'cond', weight: 800, col: P.ink }); if (s.hops >= 3) txt(c, '3 HOPS', 124, 33, 7, { font: 'cond', weight: 800, col: P.signal });
    // the index tree: three levels, the path to this video's row in orange
    const tx = 180, node = (x, y, on) => { c.fillStyle = on ? P.signal : P.card; c.strokeStyle = on ? P.signal : P.ink; c.lineWidth = .6; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); c.stroke(); };
    const lv = [[[tx, 14]], [[tx - 26, 30], [tx, 30], [tx + 26, 30]], [[tx - 34, 46], [tx - 18, 46], [tx - 8, 46], [tx + 8, 46], [tx + 18, 46], [tx + 34, 46]]];
    const path = [0, 1, 2];
    c.strokeStyle = P.inkSoft; c.lineWidth = .5;
    lv[1].forEach(([x, y]) => { c.beginPath(); c.moveTo(tx, 14); c.lineTo(x, y); c.stroke(); });
    lv[2].forEach(([x, y], i) => { const [px, py] = lv[1][Math.floor(i / 2)]; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); });
    const hop = s.hops;
    if (hop > 0) { c.strokeStyle = P.signal; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tx, 14); if (hop > 1) c.lineTo(lv[1][1][0], 30); if (hop > 2) c.lineTo(lv[2][path[2]][0], 46); c.stroke(); }
    lv.forEach((l, li) => l.forEach(([x, y], i) => node(x, y, hop > li && ((li === 0) || (li === 1 && i === 1) || (li === 2 && i === 2)))));
    c.fillStyle = '#dee1e6'; c.fillRect(4, 56, cw - 8, .6);
    // the table
    const ty = 64, rh = 18;
    txt(c, 'VIDEOS', 6, ty, 6, { font: 'cond', weight: 800, col: P.inkSoft, track: .1 }); txt(c, 'LIKES', cw - 8, ty, 6, { font: 'cond', weight: 800, col: P.inkSoft, align: 'right', track: .1 });
    VIDS.forEach(([title, n], i) => {
      if (i / VIDS.length > s.unfold) return;
      const y = ty + 5 + i * rh, mine = i === me;
      if (s.sweep > 0 && !s.dropA && Math.floor(s.sweep * 40 % VIDS.length) === i) { c.fillStyle = P.signalSoft; c.fillRect(4, y, cw - 8, rh - 2); }
      if (mine && hop >= 3) { c.fillStyle = P.signalSoft; c.fillRect(4, y, cw - 8, rh - 2); }
      // the thumbnail: this video's is the opening frame, a phone on graph paper
      c.fillStyle = mine ? '#edf0f5' : ['#3d4a5c', '#8a5a44', '#4b6b4a', '', '#5b4a7a', '#7a6a3a', '#3a6a7a'][i]; c.fillRect(8, y + 1, 28, 14);
      if (mine) { c.strokeStyle = P.paperEdge; c.lineWidth = .2; for (let x = 8; x < 36; x += 3) { c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x, y + 15); c.stroke(); } c.save(); c.translate(22, y + 8); c.rotate(-.5); c.fillStyle = '#0f0f0f'; rr(c, -3, -5, 6, 10, 1.2); c.fill(); c.restore(); }
      txt(c, title, 40, y + 10.5, 6.4, { font: 'sans', weight: mine ? 700 : 500, col: P.ink, max: cw - 90 });
      const count = mine ? String(s.likes) : n;
      txt(c, count, cw - 8, y + 11, mine ? 9 : 6.6, { font: 'sans', weight: 800, col: mine ? (s.ok ? P.right : P.signal) : P.inkSoft, align: 'right' });
      if (mine && s.lock) { c.strokeStyle = P.ink; c.lineWidth = 1.8; rr(c, 2.5, y - 1.2, cw - 5, rh + .6, 2); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(7, y - 1.2); c.lineTo(2.5, y - 1.2); c.lineTo(2.5, y + rh - .6); c.lineTo(7, y + rh - .6); c.stroke(); c.beginPath(); c.moveTo(cw - 7, y - 1.2); c.lineTo(cw - 2.5, y - 1.2); c.lineTo(cw - 2.5, y + rh - .6); c.lineTo(cw - 7, y + rh - .6); c.stroke(); }
      c.fillStyle = P.paper; c.fillRect(4, y + rh - 1.5, cw - 8, .4);
    });
    logo(c, 'mysql-logo', 60, 2, 50, 14);
  };
  const m = card(W, D, draw, { ppu: 14, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { unfold: Math.round(Math.max(0, Math.min(1, ch.unfold ?? 1)) * 14) / 14, sweep: Math.round(Math.max(0, Math.min(1, ch.sweep ?? 0)) * 200) / 200, dropA: (ch.dropA ?? 0) > .5, hops: Math.round(ch.hops ?? 0), lock: (ch.lock ?? 0) > .5, likes: Math.round(ch.likes ?? 41), ok: (ch.ok ?? 0) > .5 }); }
