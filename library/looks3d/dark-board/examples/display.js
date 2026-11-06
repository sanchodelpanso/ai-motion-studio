// The screen plugged into the board's display output (board level, 1 unit = 1 mm): a toy flat monitor standing on the
// paper, its panel 150 wide and 95 tall, about 125 tall on its stand: a white bezel with soft edges (light grey where
// the sun does not reach it) round a 136 × 76.5 screen, a grey back, a light neck on a rounded base, the panel leaning
// back 10°. face turns it about y to look at the camera (degrees, as the camera's yaw: 0 faces +z); title is the heading
// word its page prints; cable [[x, z], …] (mm from the base's centre, its last leg straight into the port and 40 or more
// long) lays a grey cable from the back of the neck along the paper to a white plug in the board's display output, plug
// mm above the paper (the tour board's video port: 10.6); no cable without it. The screen shows a web page made in one
// continuous change, each step waiting for the one before: in settles the monitor onto the paper, runs its cable in from
// the plug (an orange spark at its head) and lights the screen (a browser, its page blank); outline draws bare ink boxes
// in one packed column, box after box, each marked by a pictogram (a heading, a picture, a button, a feed, an email
// form), the pen's head orange; paint fills them in, colours, the heading's type and the spacing, the boxes moving apart
// into two columns; fill brings a visitor's own posts into the feed and their avatar into the header; alive makes it
// work: the orange pointer opens the button's menu, a new post scrolls into the feed (an orange dot by its name) and an
// email typed into the form is flagged in red.
const SW = 1280, SH = 720, BAR = 52, LEAN = 10 * Math.PI / 180;
const FONT = '"Archivo Variable", Archivo, "Arial Black", sans-serif';
// the page's own quiet colours; the rest are the look's
const PG = { off: P.die, chrome: '#e8eaef', dot: '#c4c8d0', page: '#eae9f1', sky: '#dce7f7', far: '#a9c3ec', ghost: '#e5e6ec', text: '#c3c6cf', line: '#cfd2da', tint: '#dde8fb', shade: 'rgba(58, 57, 67, .14)' };
// where each part of the page is, [x, y, w, h] in px of the screen's picture: bare (one packed column, as the page's
// structure alone lays it out) and laid out (two spaced columns, painted); how round each is once painted; the order
// they are drawn on in (down the page) and painted in (each moves out of the way before another spreads over its place)
const BARE = { head: [28, 72, 440, 64], pic: [28, 152, 440, 230], btn: [28, 398, 200, 56], feed: [28, 470, 600, 150], mail: [28, 636, 440, 64] };
const LAID = { head: [0, BAR, SW, 96], pic: [48, 172, 760, 268], btn: [848, 172, 264, 64], feed: [48, 464, 760, 256], mail: [848, 464, 384, 196] };
const ROUND = { head: 0, pic: 16, btn: 32, feed: 16, mail: 16 };
const DRAWN = ['head', 'pic', 'btn', 'feed', 'mail'], PAINTED = ['head', 'btn', 'pic', 'mail', 'feed'];
// each part's share of outline, one after another: as long as the pen's way round it, and a beat for its pictogram
const PEN = (() => {
  const len = DRAWN.map(n => 2 * (BARE[n][2] + BARE[n][3]) + 400), all = len.reduce((a, b) => a + b);
  let from = 0;
  return Object.fromEntries(DRAWN.map((n, i) => [n, [from / all, (from += len[i]) / all]]));
})();
// the pointer's shape, and its way when alive: in over the picture, to the button, down to the form's send button
const ARROW = [[0, 0], [0, 38], [10, 29], [17, 44], [24, 41], [17, 27], [29, 27]], WAY = [[560, 330], [1030, 212], [1184, 592]];

const clamp = (v) => Math.max(0, Math.min(1, v || 0));
const span = (v, a, b) => clamp((v - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
// two #rrggbb colours mixed
function tone(a, b, k) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = (s) => Math.round(mix(x >> s & 255, y >> s & 255, k));
  return `rgb(${m(16)}, ${m(8)}, ${m(0)})`;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }

// a rounded box's outline drawn clockwise from its top-left as far as k (0..1); returns where the pen is
function pen(c, [x, y, w, h], r, k) {
  const q = Math.max(.01, Math.min(r, w / 2, h / 2)), pts = [[x + q, y]];
  for (const [cx, cy, a0] of [[x + w - q, y + q, -Math.PI / 2], [x + w - q, y + h - q, 0], [x + q, y + h - q, Math.PI / 2], [x + q, y + q, Math.PI]])
    for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let left = k * L, head = pts[0];
  c.beginPath(); c.moveTo(head[0], head[1]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / (d || 1));
    head = [ax + (bx - ax) * f, ay + (by - ay) * f]; c.lineTo(head[0], head[1]); left -= d;
  }
  if (k >= 1) c.closePath();
  c.stroke();
  return head;
}

// the pictogram marking each bare box, in ink, on its middle
const MARK = {
  head(c, x, y) { c.lineWidth = 7; c.beginPath(); c.moveTo(x - 20, y - 18); c.lineTo(x + 20, y - 18); c.moveTo(x, y - 18); c.lineTo(x, y + 19); c.stroke(); },
  pic(c, x, y) {
    c.lineWidth = 5; c.beginPath(); c.arc(x + 24, y - 24, 11, 0, Math.PI * 2); c.stroke();
    poly(c, [[x - 48, y + 32], [x - 16, y - 8], [x + 4, y + 14], [x + 20, y - 2], [x + 48, y + 32]]); c.stroke();
  },
  btn(c, x, y) { c.lineWidth = 4; poly(c, ARROW.map(([u, v]) => [x - 11 + u * .78, y - 17 + v * .78])); c.stroke(); },
  feed(c, x, y) {
    c.lineWidth = 5;
    for (let i = -1; i <= 1; i++) {
      c.beginPath(); c.arc(x - 42, y + i * 26, 8, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x - 22, y + i * 26); c.lineTo(x + 48, y + i * 26); c.stroke();
    }
  },
  mail(c, x, y) { c.lineWidth = 4; rr(c, x - 23, y - 16, 46, 32, 4); c.stroke(); c.beginPath(); c.moveTo(x - 20, y - 12); c.lineTo(x, y + 3); c.lineTo(x + 20, y - 12); c.stroke(); },
};

// a round avatar: a person's head and shoulders in white on their colour (k: how much of the person shows)
function avatar(c, x, y, r, col, k) {
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  if (k <= 0) return;
  const a = c.globalAlpha;
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip(); c.globalAlpha = a * k; c.fillStyle = P.white;
  c.beginPath(); c.arc(x, y - r * .2, r * .34, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x, y + r * .7, r * .62, r * .44, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}
// a small landscape: a gold sun over a blue hill
function scenery(c, x, y, w, h, r) {
  c.save(); rr(c, x, y, w, h, r); c.clip();
  c.fillStyle = PG.sky; c.fillRect(x, y, w, h);
  c.fillStyle = P.gold; c.beginPath(); c.arc(x + w * .7, y + h * .32, h * .14, 0, Math.PI * 2); c.fill();
  c.fillStyle = PG.far; poly(c, [[x, y + h], [x, y + h * .66], [x + w * .3, y + h * .42], [x + w * .62, y + h * .7], [x + w, y + h * .5], [x + w, y + h]]); c.fill();
  c.fillStyle = P.blue; poly(c, [[x, y + h], [x, y + h * .84], [x + w * .34, y + h * .6], [x + w * .66, y + h * .86], [x + w, y + h * .72], [x + w, y + h]]); c.fill();
  c.restore();
}
// a post on its card: grey bars until it is someone's (k 0..1), then their avatar, their name, two lines and a picture;
// a fresh one has an orange dot by the name
function card(c, x, y, w, k, who, fresh) {
  c.fillStyle = P.white; rr(c, x, y, w, 100, 16); c.fill();
  avatar(c, x + 50, y + 50, 28, tone(PG.ghost, who, k), k);
  c.fillStyle = tone(PG.ghost, P.ink, k); rr(c, x + 96, y + 24, 170, 15, 8); c.fill();
  c.fillStyle = tone(PG.ghost, PG.text, k); rr(c, x + 96, y + 52, 380, 11, 6); c.fill(); rr(c, x + 96, y + 72, 300, 11, 6); c.fill();
  c.fillStyle = PG.ghost; rr(c, x + w - 120, y + 14, 100, 72, 10); c.fill();
  if (k > 0) { const a = c.globalAlpha; c.globalAlpha = a * k; scenery(c, x + w - 120, y + 14, 100, 72, 10); c.globalAlpha = a; }
  if (fresh) { c.fillStyle = P.signal; c.beginPath(); c.arc(x + 290, y + 31, 8, 0, Math.PI * 2); c.fill(); }
}

// each part painted, e its share (0..1): its colour first, then what is in it; d is what fill and alive have done
const PAINT = {
  head(c, [x, y, w, h], r, e, d, title) {
    c.globalAlpha = span(e, 0, .6); c.fillStyle = P.board; rr(c, x, y, w, h, r); c.fill();
    c.globalAlpha = span(e, .45, 1);
    const cy = y + h / 2;
    // the site's mark, the heading in the page's type, the links
    c.fillStyle = P.white; rr(c, x + 40, cy - 21, 42, 42, 11); c.fill();
    c.fillStyle = P.blue; rr(c, x + 51, cy - 10, 20, 20, 5); c.fill();
    c.fillStyle = P.white;
    if (title) {
      c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      const k = Math.min(1, 560 / Math.max(1, c.measureText(title).width));
      c.save(); c.translate(x + 104, cy + 2); c.scale(k, k); c.fillText(title, 0, 0); c.restore();
    }
    c.globalAlpha *= .55;
    for (let i = 0; i < 3; i++) { rr(c, x + w - 404 + i * 92, cy - 6, 64, 12, 6); c.fill(); }
  },
  pic(c, [x, y, w, h], r, e) {
    c.save(); rr(c, x, y, w, h, r); c.clip();
    c.globalAlpha = span(e, 0, .6); c.fillStyle = PG.sky; c.fillRect(x, y, w, h);
    c.globalAlpha = span(e, .3, .9);
    c.fillStyle = P.gold; c.beginPath(); c.arc(x + w * .72, y + h * .32, h * .12, 0, Math.PI * 2); c.fill();
    c.fillStyle = PG.far; poly(c, [[x, y + h], [x, y + h * .7], [x + w * .16, y + h * .46], [x + w * .34, y + h * .7], [x + w * .55, y + h * .4], [x + w * .78, y + h * .66], [x + w, y + h * .5], [x + w, y + h]]); c.fill();
    c.fillStyle = P.blue; poly(c, [[x, y + h], [x, y + h * .84], [x + w * .24, y + h * .58], [x + w * .46, y + h * .86], [x + w * .66, y + h * .68], [x + w * .88, y + h * .9], [x + w, y + h * .82], [x + w, y + h]]); c.fill();
    c.restore();
  },
  btn(c, [x, y, w, h], r, e, d) {
    c.globalAlpha = span(e, 0, .6); c.fillStyle = tone(P.blue, P.blueDeep, d.press); rr(c, x, y, w, h, r); c.fill();
    c.globalAlpha = span(e, .45, 1); c.fillStyle = P.white; rr(c, x + 32, y + h / 2 - 8, w * .44, 16, 8); c.fill();
    // a chevron: it has a menu (it turns up while the menu is open)
    const cx = x + w - 40, cy = y + h / 2, v = 6 * (1 - 2 * d.menu);
    c.strokeStyle = P.white; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 9, cy - v); c.lineTo(cx, cy + v); c.lineTo(cx + 9, cy - v); c.stroke();
  },
  feed(c, [x, y, w], r, e, d) {
    // posts on cards, one after another down the page; a new one scrolls in on top when it is alive
    c.save(); c.beginPath(); c.rect(x - 8, y - 4, w + 16, SH - y + 4); c.clip();
    c.globalAlpha = span(e, 0, .6);
    const step = 114, down = d.scroll * step;
    if (down > 0) card(c, x, y - step + down, w, 1, P.gold, true);
    for (let i = 0; i < 3; i++) card(c, x, y + i * step + down, w, d.own[i], P.blue);
    c.restore();
  },
  mail(c, [x, y, w, h], r, e, d) {
    c.globalAlpha = span(e, 0, .6); c.fillStyle = P.white; rr(c, x, y, w, h, r); c.fill();
    c.globalAlpha = span(e, .45, 1);
    // an envelope and a title, the field and its send button
    c.strokeStyle = P.blue; c.lineWidth = 4; rr(c, x + 26, y + 26, 46, 32, 5); c.stroke();
    c.beginPath(); c.moveTo(x + 29, y + 30); c.lineTo(x + 49, y + 45); c.lineTo(x + 69, y + 30); c.stroke();
    c.fillStyle = P.ink; rr(c, x + 92, y + 35, 150, 14, 7); c.fill();
    const fx = x + 24, fy = y + 84, fw = w - 128, fh = 58;
    c.fillStyle = P.white; rr(c, fx, fy, fw, fh, 12); c.fill();
    c.strokeStyle = tone(PG.line, P.wrong, d.flag); c.lineWidth = 3 + 2 * d.flag; c.stroke();
    // a grey hint in the empty field; once typed into, what was typed and the caret after it (until it is flagged)
    const ta = c.globalAlpha;
    if (d.typed > 0) {
      c.fillStyle = P.ink; rr(c, fx + 20, fy + 22, 150 * d.typed, 14, 7); c.fill();
      c.globalAlpha = ta * (1 - d.flag); c.fillRect(fx + 26 + 150 * d.typed, fy + 14, 3, 30); c.globalAlpha = ta;
    } else { c.fillStyle = PG.ghost; rr(c, fx + 20, fy + 23, 120, 12, 6); c.fill(); }
    c.fillStyle = tone(P.blue, P.blueDeep, d.send); rr(c, x + w - 92, fy, 68, fh, 12); c.fill();
    c.strokeStyle = P.white; c.lineWidth = 5; c.beginPath();
    c.moveTo(x + w - 70, fy + fh / 2); c.lineTo(x + w - 46, fy + fh / 2); c.moveTo(x + w - 55, fy + fh / 2 - 9); c.lineTo(x + w - 46, fy + fh / 2); c.lineTo(x + w - 55, fy + fh / 2 + 9); c.stroke();
    if (d.flag > 0) {
      // flagged: a red mark in the field and a red line under it
      const k = c.globalAlpha * d.flag, bx = fx + fw - 30, by = fy + fh / 2, br = 14 * (.6 + .4 * d.flag);
      c.globalAlpha = k; c.fillStyle = P.wrong; c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
      c.strokeStyle = P.white; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, by - br * .5); c.lineTo(bx, by + br * .12); c.stroke();
      c.fillStyle = P.white; c.beginPath(); c.arc(bx, by + br * .48, 2.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.wrong; rr(c, fx, fy + fh + 14, 190, 12, 6); c.fill();
    }
  },
};

// a part as far as it has come: drawn on (k), then painted (e), the ink going as the colour comes
function part(c, n, k, e, d, title) {
  if (k <= 0) return;
  const r = BARE[n].map((v, i) => mix(v, LAID[n][i], e)), round = mix(12, ROUND[n], e);
  if (e > 0) { PAINT[n](c, r, round, e, d, title); c.globalAlpha = 1; }
  if (e >= 1) return;
  c.globalAlpha = 1 - span(e, 0, .5); c.strokeStyle = P.ink; c.lineWidth = 4;
  const head = pen(c, r, round, k);
  c.globalAlpha = (1 - span(e, 0, .4)) * span(k, .72, 1);
  if (c.globalAlpha > 0) MARK[n](c, r[0] + r[2] / 2, r[1] + r[3] / 2);
  c.globalAlpha = 1;
  if (k < 1) { c.fillStyle = P.signal; c.beginPath(); c.arc(head[0], head[1], 8, 0, Math.PI * 2); c.fill(); }
}
// the browser round the page: its bar, three buttons and the address
function chrome(c) {
  c.fillStyle = PG.chrome; c.fillRect(0, 0, SW, BAR);
  c.fillStyle = PG.line; c.fillRect(0, BAR - 2, SW, 2);
  c.fillStyle = PG.dot; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(28 + i * 24, BAR / 2, 7, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = P.white; rr(c, 112, 12, 720, 28, 14); c.fill();
  c.fillStyle = PG.ghost; rr(c, 132, 21, 210, 10, 5); c.fill();
}
// the button's menu, unfolding down from it (k 0..1)
function menu(c, k) {
  const [x, by, , bh] = LAID.btn, y = by + bh + 12, w = 300, h = 196;
  c.save(); c.beginPath(); c.rect(x - 20, y - 6, w + 40, (h + 30) * k); c.clip();
  c.fillStyle = PG.shade; rr(c, x + 4, y + 10, w, h, 16); c.fill();
  c.fillStyle = P.white; rr(c, x, y, w, h, 16); c.fill();
  for (let i = 0; i < 3; i++) {
    const ry = y + 20 + i * 58;
    c.fillStyle = PG.tint; rr(c, x + 20, ry, 40, 40, 10); c.fill();
    c.fillStyle = P.blue; c.beginPath(); c.arc(x + 40, ry + 20, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = i ? PG.text : P.ink; rr(c, x + 76, ry + 14, [150, 118, 134][i], 12, 6); c.fill();
  }
  c.restore();
}
// the visitor's pointer: an orange arrow with a white edge, its tip at x, y
function cursor(c, x, y, sc, a) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(sc, sc);
  c.fillStyle = PG.shade; c.translate(3, 5); poly(c, ARROW); c.fill(); c.translate(-3, -5);
  poly(c, ARROW); c.fillStyle = P.signal; c.fill(); c.strokeStyle = P.white; c.lineWidth = 3.5; c.stroke();
  c.restore();
}

// the screen's picture for a state s {on, o, p, f, a}: the browser, the page as far as each step has come, and the dark
// glass while the screen comes on
function page(c, s, title) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.lineCap = 'round'; c.lineJoin = 'round';
  if (s.on <= 0) { c.fillStyle = PG.off; c.fillRect(0, 0, SW, SH); return; }
  // each step waits for the one before: paint for the whole outline, fill and alive for the paint
  const sp = Math.min(s.p, span(s.o, .9, 1)), sf = Math.min(s.f, span(sp, .9, 1)), a = Math.min(s.a, span(sp, .9, 1));
  // how far each part is drawn on (o: one pen, box after box) and painted (e: each starting while the one before is
  // part way)
  const o = {}, e = {};
  DRAWN.forEach((n) => { o[n] = span(s.o, PEN[n][0], PEN[n][1]); });
  PAINTED.forEach((n, i) => { e[n] = o[n] < 1 ? 0 : eio(span(sp, i * .15, i * .15 + .4)); });
  const d = {
    own: [0, 1, 2].map(i => eio(span(sf, .22 + i * .22, .56 + i * .22)) * e.feed),
    press: Math.sin(span(a, .2, .26) * Math.PI) * e.btn,
    menu: eio(span(a, .23, .34)) * e.btn,
    scroll: eio(span(a, .36, .58)) * e.feed,
    typed: Math.ceil(span(a, .6, .76) * 10) / 10 * e.mail,
    send: Math.sin(span(a, .8, .86) * Math.PI) * e.mail,
    flag: eio(span(a, .86, .96)) * e.mail,
  };
  c.fillStyle = tone('#ffffff', PG.page, eio(span(sp, 0, .3))); c.fillRect(0, 0, SW, SH);
  // the bare parts first, then the painted, then those moving, over the rest
  for (const n of [...DRAWN.filter(n => e[n] <= 0), ...DRAWN.filter(n => e[n] >= 1), ...DRAWN.filter(n => e[n] > 0 && e[n] < 1)]) part(c, n, o[n], e[n], d, title);
  // the visitor, signed in: their avatar in the header
  const av = ease(span(sf, 0, .25)) * e.head;
  if (av > 0) {
    const [hx, hy, hw, hh] = LAID.head;
    c.fillStyle = P.white; c.beginPath(); c.arc(hx + hw - 58, hy + hh / 2, 31 * av, 0, Math.PI * 2); c.fill();
    avatar(c, hx + hw - 58, hy + hh / 2, 27 * av, P.blue, 1);
  }
  chrome(c);
  if (d.menu > 0) menu(c, d.menu);
  // the pointer: in over the picture, to the button (a click), then down to the form's send button (a click)
  const pa = span(a, 0, .05) * e.btn;
  if (pa > 0) {
    const t1 = eio(span(a, .05, .2)), t2 = eio(span(a, .62, .78)), [w0, w1, w2] = WAY, at = (i) => w0[i] + (w1[i] - w0[i]) * t1 + (w2[i] - w1[i]) * t2;
    cursor(c, at(0), at(1), 1 - .14 * (d.press + d.send), pa);
  }
  if (s.on < 1) { c.globalAlpha = 1 - s.on; c.fillStyle = PG.off; c.fillRect(0, 0, SW, SH); c.globalAlpha = 1; }
}

// the cable: from the plug in the board's output back along the paper and up into the neck, run in from the plug as k
// goes 0 → 1 with a spark at its head; points [[x, z], …] in the node's mm, the last the port's face; high the plug's height
function cable(points, turn, high) {
  const R = 2.3, sn = Math.sin(turn), cs = Math.cos(turn), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const spin = (x, z) => [x * cs + z * sn, -x * sn + z * cs];
  const [nx, nz] = spin(0, -17.5), [bx, bz] = spin(0, -1);   // the neck's back, and the way out of it
  const ground = points.map(([x, z]) => V(x, R, z)), end = ground[ground.length - 1];
  const out = V(nx + bx * 14, R, nz + bz * 14), prev = ground.length > 1 ? ground[ground.length - 2] : out;
  const dir = end.clone().sub(prev).setY(0).normalize(), lift = Math.max(R, high);
  const back = (k, y) => end.clone().addScaledVector(dir, -k).setY(y);
  const way = [back(14, lift), ...(lift > R + 1 ? [back(24, (lift + R) / 2), back(34, R)] : []), ...ground.slice(0, -1).reverse(), out, V(nx + bx * 6, 15, nz + bz * 6), V(nx, 30, nz), V(nx - bx * 3, 30, nz - bz * 3)];
  const curve = new THREE.CatmullRomCurve3(way, false, 'centripetal'), n = Math.max(8, Math.ceil(curve.getLength() / 3));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n, R, 8, false), mat(P.grey));
  // the plug: a white block with a grey boot, its front in the port (light, so it stands apart from a blue port)
  const plug = new THREE.Group();
  plug.add(at(rbox(10, 9, 18, P.white, { r: 2, bevel: .6, side: P.whiteSide }), -5, -4.5, 0));
  plug.add(at(rbox(7, 6, 8, P.grey, { r: 2, bevel: .5, side: P.greyDark }), -13.5, -3, 0));
  plug.rotation.y = Math.atan2(-dir.z, dir.x);
  const spark = new THREE.Mesh(__shared('display-spark', () => new THREE.SphereGeometry(R * 1.4, 12, 8)), glow(P.signal));
  spark.userData.flat = true;
  const group = new THREE.Group(); group.add(tube, plug, spark);
  const run = (k) => {
    const kp = ease(span(k, 0, .2)), kc = span(k, .15, 1), j = Math.round(kc * n);
    plug.visible = kp > 0; plug.position.copy(end).setY(lift).addScaledVector(dir, -10 * (1 - kp));
    tube.visible = j > 0; tube.geometry.setDrawRange(0, j * 48);
    spark.visible = j > 0 && j < n; if (spark.visible) spark.position.copy(curve.getPointAt(j / n));
  };
  return { group, run };
}

function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(), panel = new THREE.Group(), turn = (p.face || 0) * Math.PI / 180;
  const upright = (o) => { o.rotation.x = Math.PI / 2; return o; };
  // the stand: a rounded base and the neck rising from its back
  body.add(rbox(66, 5, 46, P.light, { r: 14, bevel: 1.6, side: P.whiteSide }));
  body.add(at(rbox(22, 74, 9, P.light, { r: 4, bevel: 1.2, side: P.grey }), 0, 4, -13));
  // the panel, hung on the neck and leaning back: a grey back, the bezel, a dark rim round the screen, a small button on
  // the chin
  panel.add(at(upright(rbox(104, 6, 62, P.grey, { r: 12, bevel: 1.8, side: P.greyDark })), 0, 0, -6));
  panel.add(upright(rbox(150, 9, 95, P.white, { r: 9, bevel: 2.4, side: P.whiteSide })));
  const rim = new THREE.Mesh(new THREE.ShapeGeometry(rshape(138.8, 79.3, 1.4), 3), mat(P.die));
  rim.position.set(0, 2.25, 9.04); rim.userData.flat = true; panel.add(rim);
  panel.add(at(upright(cyl(1.6, 1, P.grey, 10)), 62, -41.5, 8.6));
  // the screen: the page, drawn into a canvas of its own whenever what it shows changes, lit from within
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(136, 76.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  screen.material.userData = { owner: screen.uuid, base: 1 };
  screen.position.set(0, 2.25, 9.12); screen.userData.flat = true; panel.add(screen);
  panel.position.set(0, 72, -2.5); panel.rotation.x = -LEAN;
  body.add(panel); body.rotation.y = turn;
  g.add(body);
  const cord = Array.isArray(p.cable) && p.cable.length ? cable(p.cable, turn, Number(p.plug ?? 10.6)) : null;
  if (cord) g.add(cord.group);
  g.userData = { body, cord, title: String(p.title ?? ''), screen: { c: cv.getContext('2d'), tex, drawn: null } };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = clamp(ch.in);
  // in: the monitor settles, its cable runs in from the plug, the screen comes on
  settle(u.body, span(k, 0, .5), 36);
  if (u.cord) u.cord.run(span(k, .45, .85));
  const q = (v) => Math.round(clamp(v) * 1000) / 1000;
  const s = { on: q(eio(span(k, u.cord ? .85 : .6, 1))), o: q(ch.outline), p: q(ch.paint), f: q(ch.fill), a: q(ch.alive) };
  const key = `${s.on} ${s.o} ${s.p} ${s.f} ${s.a}`;
  if (key !== u.screen.drawn) { page(u.screen.c, s, u.title); u.screen.tex.needsUpdate = true; u.screen.drawn = key; }
}
