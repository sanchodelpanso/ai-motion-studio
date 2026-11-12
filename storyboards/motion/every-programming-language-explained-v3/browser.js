// A browser card beside the phone: on its left a browser frame showing the same YouTube page (videoPage, scrolling
// with scroll), on its right the JavaScript engine inside it: the text it was sent, a reading head (an orange frame)
// walking it one word at a time, a count climbing beside the loop line, the loop stamped into a row of cells once it
// has run often enough (then the head skips it), and a speed gauge. Channels: text (over 0.5 the text has arrived),
// read (the word the head is on, -1 none), count (the loop's count), hot (over 0.5 the loop in orange), stamp (over 0.5
// its cells), skip (over 0.5 the head passes it by, its cells flash), speed (0 → 1 the needle), scroll (the page's
// offset, px of the page), liked (over 0.5 the thumb filled), dim (the engine greyed: not running).
const LINES = ['button.onclick = () =>', '  likes = likes + 1', 'for (v of feed) draw(v)'];
function build(p) {
  const W = 190, D = 120, g = new THREE.Group();
  const words = []; LINES.forEach((l, li) => { let x = 0; for (const w of l.split(/(\s+)/)) { if (w.trim()) words.push({ li, x, w }); x += w.length; } });
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .8; rr(c, .4, .4, cw - .8, cd - .8, 3); c.stroke();
    // the browser frame: tab, address bar, the page
    const wx = 5, wy = 5, ww = 66, wh = cd - 10;
    c.fillStyle = '#e4e0d6'; rr(c, wx, wy, ww, wh, 2); c.fill();
    c.fillStyle = '#c9c4b8'; c.beginPath(); c.arc(wx + 4, wy + 4, 1.2, 0, 7); c.arc(wx + 8, wy + 4, 1.2, 0, 7); c.arc(wx + 12, wy + 4, 1.2, 0, 7); c.fill();
    c.fillStyle = '#fbf9f4'; rr(c, wx + 16, wy + 1.8, ww - 20, 4.6, 2.3); c.fill(); txt(c, 'youtube.com', wx + 19, wy + 5.3, 3.4, { font: 'sans', weight: 600, col: P.inkSoft });
    c.save(); c.beginPath(); c.rect(wx + 2, wy + 9, ww - 4, wh - 11); c.clip(); c.translate(wx + 2, wy + 9 - (s.scroll % 60)); const k = (ww - 4) / 66; c.scale(k, k);
    videoPage(c, 66, 200, { count: s.likes, liked: s.liked }); c.restore();
    // the engine
    const ex = 78, ey = 6, ew = cw - ex - 5;
    c.globalAlpha = s.dim ? .35 : 1;
    txt(c, 'JAVASCRIPT ENGINE', ex, ey + 6, 5.4, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
    const fs = 5.6, ch = fs * .6, ly = (li) => ey + 20 + li * 13;
    if (s.text) {
      LINES.forEach((l, li) => {
        if (li === 2 && s.hot) { c.fillStyle = P.signalSoft; c.fillRect(ex - 1, ly(2) - 7, ew - 18, 10); }
        txt(c, l, ex, ly(li), fs, { font: 'mono', weight: 600, col: li === 2 && s.hot ? P.signal : P.ink, max: ew - 20 });
      });
      if (s.count > 0) { c.fillStyle = s.hot ? P.signal : P.ink; rr(c, cw - 22, ly(2) - 6, 15, 8, 2); c.fill(); txt(c, '×' + s.count, cw - 14.5, ly(2) + .4, s.count > 99 ? 3.6 : 5, { font: 'sans', weight: 800, col: '#fff', align: 'center' }); }
      const w = words[s.read];
      if (w && !(s.skip && w.li === 2)) { c.strokeStyle = P.signal; c.lineWidth = 1.1; rr(c, ex + w.x * ch - 1, ly(w.li) - 6.5, w.w.length * ch + 2, 9, 1.5); c.stroke(); }
      if (s.stamp) for (let b = 0; b < 8; b++) { c.fillStyle = (s.skip && b % 2) || '10001011'[b] === '1' ? P.signal : '#dcd9d1'; c.fillRect(ex + b * 6, ly(2) + 6, 4.6, 4.6); }
    }
    // the speed gauge
    const gx = ex + ew / 2, gy = cd - 15, gr = 32;
    c.strokeStyle = P.inkFaint; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, gr, Math.PI, 0); c.stroke();
    c.strokeStyle = P.right; c.beginPath(); c.arc(gx, gy, gr, Math.PI * 1.85, 0); c.stroke();
    const a = Math.PI * (1 + s.speed); c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(a) * (gr - 2), gy + Math.sin(a) * (gr - 2)); c.stroke();
    txt(c, 'SPEED', gx, gy + 10, 7.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center' });
    c.globalAlpha = 1;
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m);
  g.userData = { print: m.userData.print, n: words.length };
  return g;
}
function update(g, p, ch) {
  reink(g.userData.print, { text: (ch.text ?? 1) > .5, read: Math.round(ch.read ?? -1), count: Math.round(ch.count ?? 0), hot: (ch.hot ?? 0) > .5, stamp: (ch.stamp ?? 0) > .5, skip: (ch.skip ?? 0) > .5,
    speed: Math.round(Math.max(0, Math.min(1, ch.speed ?? .2)) * 30) / 30, scroll: Math.round(ch.scroll ?? 0), liked: (ch.liked ?? 1) > .5 ? 1 : 0, likes: Math.round(ch.likes ?? 42), dim: (ch.dim ?? 0) > .5 });
}
