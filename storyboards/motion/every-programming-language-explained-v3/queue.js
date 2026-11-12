// JavaScript's one runner and its queue, printed beside the browser: a small loop track with the runner (an orange
// dot) going round it, and a short queue of task cards waiting (SCROLL, SCROLL, TAP …) that it takes one at a time.
// tasks: the cards, in order; done (how many it has taken: the queue moves up); away (over 0.5 the TAP card has left as a
// dot, its slot empty); back (over 0.5 a DONE card has joined the end of the queue); ok (over 0.5 the runner has taken
// DONE: a green tick in the loop, LIKE SAVED under it); lap (the runner's place, laps).
function build(p) {
  const tasks = (Array.isArray(p.tasks) && p.tasks.length ? p.tasks : ['SCROLL', 'SCROLL', 'TAP', 'SCROLL', 'SCROLL', 'SCROLL']).map(String);
  const W = 150, D = 54, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    txt(c, 'ONE RUNNER · ONE QUEUE', 5, 8, 5, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
    const cx = 22, cy = 32, r = 12;
    c.strokeStyle = P.ink; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    const a = s.lap * Math.PI * 2 - Math.PI / 2; c.fillStyle = P.signal; c.beginPath(); c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 0, 7); c.fill();
    const list = tasks.slice(Math.floor(s.done)).filter((t, i) => !(s.away && t === 'TAP')); if (s.back && !s.ok) list.push('DONE');
    list.slice(-5).forEach((t, i) => {
      const x = 44 + i * 21, hot = t === 'TAP' || t === 'DONE';
      c.fillStyle = t === 'DONE' ? P.rightSoft : hot ? P.signalSoft : '#ece8de'; rr(c, x, 24, 19, 16, 2); c.fill();
      c.strokeStyle = t === 'DONE' ? P.right : hot ? P.signal : P.inkSoft; c.lineWidth = .6; rr(c, x, 24, 19, 16, 2); c.stroke();
      txt(c, t, x + 9.5, 34.4, 4.2, { font: 'cond', weight: 800, col: t === 'DONE' ? P.right : hot ? P.signal : P.ink, align: 'center', max: 17 });
    });
    c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.beginPath(); c.moveTo(43, 32); c.lineTo(36, 32); c.stroke();
    if (s.ok) { // the answer has been picked up: a green tick inside the loop, LIKE SAVED under it
      c.fillStyle = P.rightSoft; c.beginPath(); c.arc(cx, cy, r - 2.5, 0, 7); c.fill();
      c.strokeStyle = P.right; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(cx - 5, cy + .5); c.lineTo(cx - 1.2, cy + 4.2); c.lineTo(cx + 5.5, cy - 4); c.stroke();
      txt(c, 'LIKE SAVED', cx, 51, 4.2, { font: 'cond', weight: 800, col: P.right, align: 'center', max: 40 });
    }
  };
  const m = card(W, D, draw, { ppu: 18, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { done: Math.round(ch.done ?? 0), away: (ch.away ?? 0) > .5, back: (ch.back ?? 0) > .5, ok: (ch.ok ?? 0) > .5, lap: Math.round(((ch.lap ?? 0) % 1) * 24) / 24 }); }
