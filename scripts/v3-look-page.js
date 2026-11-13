// The phone's page (videoPage), owned by the board: what the display and the phone inset draw. Kept apart from the
// look's turn (scripts/v3-look-turn.js) so it can be worked on alone; scripts/v3-look.mjs sends both as one turn.
// videoPage(c, w, h, s): this video's watch page as the YouTube iOS app draws it in dark mode, on an iPhone of today
// (creator, 2026-11-12: "closer to actual YouTube UI, remove comments, latest iPhone OS and shape, fix corners").
// Top to bottom: the iOS status bar (9:41, the Dynamic Island, signal, Wi-Fi, battery), the player edge to edge showing
// this very shot (a phone on the cream paper) with its red progress bar, the title, views, the channel row with
// its Subscribe pill, the row of action pills (the like pill first, large: thumb, count | thumb down; then Share,
// Remix, Download running off the edge), then the feed of next videos; no comments. Everything is clipped to the
// screen's rounded corners (radius 0.12 × w), so nothing pokes past the bezel. Laid out at about 1.4× the app's own
// sizes so the like pill and its count read at the shots' distances. s = {title, title2, channel, count, liked (0 → 1:
// the thumb filled in the accent colour), tone ('', 'wrong', 'right': the count's colour), ripple (0 → 1: two accent
// rings spreading from the thumb, the press with no finger), next (0 → 1: the first next video warming up)}.
function videoPage(c, w, h, s) {
  const S = s || {}, u = w / 66, white = '#f1f1f1', soft = '#a9a9a9', pill = '#272727', bg = '#0f0f0f';
  const F = (wt, size) => `${wt} ${size * u}px "DM Sans Variable", "DM Sans", sans-serif`;
  const say = (str, x, y, size, o) => { const q = o || {}; c.save(); c.font = F(q.weight || 500, size); c.fillStyle = q.col || white; c.textAlign = q.align || 'left'; c.textBaseline = q.base || 'alphabetic'; try { c.letterSpacing = `${(q.track || 0) * size * u}px`; } catch (e) { /* older canvas */ } let k = 1; const mw = c.measureText(str).width; if (q.max && mw > q.max) k = q.max / mw; c.translate(x, y); c.scale(k, 1); c.fillText(str, 0, 0); c.restore(); return mw * k; };
  const pillShape = (x, y, pw, ph) => { rr(c, x, y, pw, ph, ph / 2); };
  c.save();
  // the screen's rounded corners: nothing outside them
  rr(c, 0, 0, w, h, .12 * w); c.clip();
  c.fillStyle = bg; c.fillRect(0, 0, w, h);

  // ── the status bar (iOS 18): the time, the Dynamic Island, signal, Wi-Fi and battery ──
  const sb = 4.7 * u;
  say('9:41', 9.5 * u, sb + 1.1 * u, 3.1, { weight: 700, align: 'center', track: -.01 });
  c.fillStyle = '#000'; rr(c, w / 2 - 10.2 * u, 1.55 * u, 20.4 * u, 6 * u, 3 * u); c.fill();
  // signal: four bars rising
  for (let i = 0; i < 4; i++) { const bh = (1.05 + i * .55) * u; c.fillStyle = white; rr(c, w - 19.6 * u + i * 1.35 * u, sb + 1 * u - bh, .95 * u, bh, .3 * u); c.fill(); }
  // Wi-Fi: three arcs and a dot, a fan opening upward
  { const cx = w - 11.9 * u, cy = sb + 1.05 * u; c.strokeStyle = white; c.lineCap = 'round';
    for (const [r, lw] of [[2.75, .62], [1.75, .62]]) { c.lineWidth = lw * u; c.beginPath(); c.arc(cx, cy, r * u, -Math.PI * .76, -Math.PI * .24); c.stroke(); }
    c.fillStyle = white; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, .95 * u, -Math.PI * .76, -Math.PI * .24); c.closePath(); c.fill(); }
  // battery: a rounded outline, its charge, the nub
  { const bx = w - 8.6 * u, by = sb - 1.25 * u, bw = 4.7 * u, bh = 2.35 * u;
    c.strokeStyle = 'rgba(241,241,241,.45)'; c.lineWidth = .3 * u; rr(c, bx, by, bw, bh, .75 * u); c.stroke();
    c.fillStyle = white; rr(c, bx + .45 * u, by + .45 * u, bw * .72, bh - .9 * u, .4 * u); c.fill();
    c.fillStyle = 'rgba(241,241,241,.45)'; rr(c, bx + bw + .25 * u, by + .75 * u, .45 * u, bh - 1.5 * u, .2 * u); c.fill(); }

  // ── the player, edge to edge: this very shot, a phone lying on the cream paper, inked ──
  const py = 8.9 * u, ph = w * 9 / 16;
  c.fillStyle = P.paper; c.fillRect(0, py, w, ph);
  c.save(); c.beginPath(); c.rect(0, py, w, ph); c.clip();
  c.translate(w * .5, py + ph * .52); c.rotate(-.62);
  c.fillStyle = 'rgba(74,67,52,.22)'; rr(c, -6.2 * u, -11.2 * u, 14 * u, 26 * u, 3.2 * u); c.fill();
  c.fillStyle = P.case || '#69757b'; rr(c, -7.4 * u, -13 * u, 14 * u, 26 * u, 3.2 * u); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .35 * u; c.stroke();
  c.fillStyle = '#111214'; rr(c, -6.7 * u, -12.3 * u, 12.6 * u, 24.6 * u, 2.6 * u); c.fill();
  c.fillStyle = '#000'; rr(c, -2.4 * u, -11.6 * u, 4.6 * u, 1.3 * u, .65 * u); c.fill();
  c.fillStyle = P.paper; c.fillRect(-6.7 * u, -9.6 * u, 12.6 * u, 7 * u);
  c.fillStyle = '#3a3a3a'; for (const [yy, ww] of [[-1.3, 9], [.5, 6], [3.2, 10]]) c.fillRect(-5.6 * u, yy * u, ww * u, .9 * u);
  c.fillStyle = P.signal; c.beginPath(); c.arc(-4.4 * u, 5.6 * u, .9 * u, 0, Math.PI * 2); c.fill();
  c.restore();
  // the progress bar along the player's foot, the played part red, its scrubber dot
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, py + ph - .55 * u, w, .55 * u);
  c.fillStyle = '#ff0033'; c.fillRect(0, py + ph - .55 * u, w * .38, .55 * u);
  c.beginPath(); c.arc(w * .38, py + ph - .28 * u, 1.05 * u, 0, Math.PI * 2); c.fill();

  // ── the title, the views line, the channel row ──
  let y = py + ph + 5.6 * u;
  say(S.title || 'Every Programming Language', 3.6 * u, y, 3.55, { weight: 700, max: w - 7.2 * u });
  say(S.title2 ?? 'Explained', 3.6 * u, y + 4.5 * u, 3.55, { weight: 700, max: w - 7.2 * u });
  y += 8.6 * u;
  const vw = say('1.2M views  ·  2d ago  ', 3.6 * u, y, 2.35, { weight: 500, col: soft });
  say('...more', 3.6 * u + vw, y, 2.35, { weight: 700, col: white });
  y += 4.2 * u;
  // avatar: a round mark with the channel's initial
  { const ax = 6.6 * u, ay = y + 3 * u, g = c.createLinearGradient(ax - 3 * u, ay - 3 * u, ax + 3 * u, ay + 3 * u); g.addColorStop(0, '#5b8cff'); g.addColorStop(1, '#2f55c9'); c.fillStyle = g; c.beginPath(); c.arc(ax, ay, 3 * u, 0, Math.PI * 2); c.fill();
    say((S.channel || 'VisuPlain')[0], ax, ay + 1.15 * u, 3.1, { weight: 700, align: 'center' }); }
  const cw = say(S.channel || 'VisuPlain', 11.4 * u, y + 4 * u, 2.8, { weight: 700 });
  say('412K', 11.4 * u + cw + 1.4 * u, y + 4 * u, 2.4, { weight: 500, col: soft });
  c.fillStyle = white; pillShape(w - 21 * u, y + .1 * u, 17.6 * u, 5.8 * u); c.fill();
  say('Subscribe', w - 12.2 * u, y + 3.95 * u, 2.5, { weight: 700, col: '#0f0f0f', align: 'center' });
  y += 9.4 * u;

  // ── the action pills: the like pill first and large, then Share, Remix, Download off the right edge ──
  const ah = 8.6 * u, liked = Math.max(0, Math.min(1, S.liked ?? 0)), lx = 3.6 * u, lw = 31 * u;
  c.fillStyle = pill; pillShape(lx, y, lw, ah); c.fill();
  const tone = S.tone === 'wrong' ? P.wrong : S.tone === 'right' ? P.right : white;
  const tcx = lx + 6.2 * u, tcy = y + ah / 2;
  // the press, with no finger: two rings spreading from the thumb as it fills
  const rp = Math.max(0, Math.min(1, S.ripple ?? 0));
  if (rp > 0 && rp < 1) for (const [k, a] of [[1, 1], [.62, .7]]) { c.save(); c.globalAlpha = (1 - rp) * a; c.strokeStyle = P.signal; c.lineWidth = .9 * u; c.beginPath(); c.arc(tcx, tcy, (3.4 + rp * 11 * k) * u, 0, Math.PI * 2); c.stroke(); c.restore(); }
  thumbIcon(c, tcx - 2.75 * u, tcy - 2.85 * u, 5.5 * u, liked > .5, liked > .5 ? P.signal : white);
  say(String(S.count ?? 41), lx + 10.6 * u, tcy + 1.55 * u, 4.4, { weight: 700, col: tone, max: lw * .68 - 11 * u });
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(lx + lw * .68, y + 2 * u, .28 * u, ah - 4 * u);
  c.save(); c.translate(lx + lw * .68 + 5.1 * u, tcy + .25 * u); c.scale(1, -1); thumbIcon(c, -2.5 * u, -2.6 * u, 5 * u, false, white); c.restore();
  // the other pills: an icon and a word each, the row running on past the screen's edge
  let px = lx + lw + 1.8 * u;
  const actions = [['share', 'Share'], ['remix', 'Remix'], ['download', 'Download']];
  for (const [icon, word] of actions) {
    c.save(); c.font = F(600, 2.55); const ww = c.measureText(word).width; c.restore();
    const pw = 9.4 * u + ww;
    c.fillStyle = pill; pillShape(px, y, pw, ah); c.fill();
    const ix = px + 4.4 * u, iy = tcy;
    c.save(); c.strokeStyle = white; c.fillStyle = white; c.lineWidth = .55 * u; c.lineCap = 'round'; c.lineJoin = 'round';
    if (icon === 'share') { c.beginPath(); c.moveTo(ix - 1.8 * u, iy + 1.8 * u); c.quadraticCurveTo(ix - 1.6 * u, iy - 1 * u, ix + 1 * u, iy - .9 * u); c.stroke(); c.beginPath(); c.moveTo(ix + .2 * u, iy - 2.4 * u); c.lineTo(ix + 2 * u, iy - .9 * u); c.lineTo(ix + .2 * u, iy + .6 * u); c.stroke(); }
    else if (icon === 'remix') { for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(ix - 2 * u, iy + sg * 1.1 * u); c.lineTo(ix + 1.6 * u, iy + sg * 1.1 * u); c.stroke(); c.beginPath(); c.moveTo(ix + .7 * u, iy + sg * 1.1 * u - .9 * u); c.lineTo(ix + 1.7 * u, iy + sg * 1.1 * u); c.lineTo(ix + .7 * u, iy + sg * 1.1 * u + .9 * u); c.stroke(); } }
    else { c.beginPath(); c.moveTo(ix, iy - 2.2 * u); c.lineTo(ix, iy + .9 * u); c.stroke(); c.beginPath(); c.moveTo(ix - 1.3 * u, iy - .4 * u); c.lineTo(ix, iy + .9 * u); c.lineTo(ix + 1.3 * u, iy - .4 * u); c.stroke(); c.beginPath(); c.moveTo(ix - 2 * u, iy + 2.2 * u); c.lineTo(ix + 2 * u, iy + 2.2 * u); c.stroke(); }
    c.restore();
    say(word, px + 7.4 * u, tcy + .95 * u, 2.55, { weight: 600 });
    px += pw + 1.8 * u;
    if (px > w) break;
  }
  y += ah + 5.2 * u;

  // ── the feed: the next videos, a full-width thumbnail each, no comments ──
  const nx = Math.max(0, Math.min(1, S.next ?? 0));
  const feed = [['How a CPU Runs Your Code', 'VisuPlain · 3.4M views', '#2b3f66', '#1a2236', '18:07'], ['Why Rust Took Over', 'Code Lens · 890K views', '#3a2c2a', '#1e1716', '12:41']];
  feed.forEach(([title, meta, c1, c2, dur], i) => {
    if (y > h) return;
    const th = w * 9 / 16, warm = i === 0 ? nx : 0;
    const g = c.createLinearGradient(0, y, w, y + th); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; c.fillRect(0, y, w, th);
    // the thumbnail's picture: a chip on a board, drawn simply
    c.save(); c.globalAlpha = .55 + .45 * warm; c.fillStyle = '#4a7457'; rr(c, w * .18, y + th * .2, w * .64, th * .6, 1.6 * u); c.fill();
    c.fillStyle = '#1b1d21'; rr(c, w * .38, y + th * .32, w * .24, th * .36, 1 * u); c.fill();
    c.fillStyle = '#d8b25a'; for (let k = 0; k < 6; k++) { c.fillRect(w * .36, y + th * (.36 + k * .055), w * .02, th * .02); c.fillRect(w * .62, y + th * (.36 + k * .055), w * .02, th * .02); }
    c.restore();
    if (warm > 0) { c.save(); c.globalAlpha = .28 * warm; c.fillStyle = P.signal; c.fillRect(0, y, w, th); c.restore(); c.fillStyle = P.signal; c.fillRect(0, y + th - .55 * u, w * warm, .55 * u); }
    // its duration badge
    c.fillStyle = 'rgba(0,0,0,.78)'; rr(c, w - 10.4 * u, y + th - 5.4 * u, 7.6 * u, 3.6 * u, .8 * u); c.fill();
    say(dur, w - 6.6 * u, y + th - 2.75 * u, 2.2, { weight: 600, align: 'center' });
    y += th + 2.6 * u;
    c.fillStyle = i === 0 ? '#5b8cff' : '#c47a4a'; c.beginPath(); c.arc(6.6 * u, y + 2.6 * u, 2.6 * u, 0, Math.PI * 2); c.fill();
    say(title, 11.4 * u, y + 2.6 * u, 2.7, { weight: 600, max: w - 15 * u });
    say(meta, 11.4 * u, y + 6 * u, 2.25, { weight: 500, col: soft, max: w - 15 * u });
    y += 10.5 * u;
  });

  // the home indicator
  c.fillStyle = 'rgba(241,241,241,.85)'; rr(c, w / 2 - 13 * u, h - 2.6 * u, 26 * u, .9 * u, .45 * u); c.fill();
  c.restore();
}
