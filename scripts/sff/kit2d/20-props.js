// ── The 3D props (Statistics for Finance toolkit): Blender models baked as sprites, placed on the flat page ──
// Every prop is modelled once (blender/models/sff-*), lit once in the sunlit studio (light from the upper left) and
// baked as two pictures: the thing, and the shade it lays on the page. They are the board's assets sff-<id> and
// sff-<id>-shadow; SPR (10-sprites.js) says how big each is. A prop is placed by where it touches the page.
// A lit prop never turns (its light would turn with it), except the flat card cut-outs (the small arrows, tiles): pass
// `rot` and prop() turns the card and lays its own outline as its shade, still down-right.
// Units: 1 = 1 px of the 1600 x 900 frame at home scale. The signature sphere is 70 in radius, a ball 10.

const _MIP = {};
function _asset(id) { try { return (typeof __ASSETS !== 'undefined' && __ASSETS) ? __ASSETS[id] : null; } catch (e) { return null; } }
// A sprite's frame halved until it is near the size it is drawn at (canvas scaling alone would shimmer on small balls).
function _mip(aid, e, frame, cols, px) {
  const it = _asset(aid); if (!it || !it.img) return null;
  let lv = 0, w = e.w; while (w / 2 >= px * 1.5 && w > 16) { w /= 2; lv++; }
  if (!lv) return null;
  const key = aid + '|' + frame + '|' + lv; if (_MIP[key]) return _MIP[key];
  let src = null, sw = e.w, sh = e.h;
  for (let l = 1; l <= lv; l++) {
    const nw = Math.max(1, Math.round(sw / 2)), nh = Math.max(1, Math.round(sh / 2)), cv = _cv(nw, nh); if (!cv) return null;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (src) g.drawImage(src, 0, 0, sw, sh, 0, 0, nw, nh); else g.drawImage(it.img, (frame % cols) * e.w, Math.floor(frame / cols) * e.h, e.w, e.h, 0, 0, nw, nh);
    src = cv; sw = nw; sh = nh;
  }
  return (_MIP[key] = src);
}
function _spr(c, aid, e, clip, x, y, sc, a, at, rot) {
  if (a <= 0 || sc <= 0) return;
  const w = e.w / e.k * sc, h = e.h / e.k * sc, n = clip ? clip[0] : 1, cols = clip ? clip[1] : 1;
  const f = clip ? Math.max(0, Math.min(n - 1, Math.floor((((at % 1) + 1) % 1) * n + 1e-6))) : 0;
  const m = c.getTransform ? c.getTransform() : null, px = w * (m ? Math.hypot(m.a, m.b) : 1), mip = _mip(aid, e, f, cols, px);
  if (mip) {
    c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); if (rot) c.rotate(rot);
    c.drawImage(mip, -w / 2, -h / 2, w, h); c.restore();
  } else pic(c, aid, x, y, w, h, { a, rot: rot || 0, at: clip ? (f + .5) / n : 0, depth: 0 });
}
const _SIL = {};
// A sprite's outline filled with the page's shade colour (for a turned card's shadow).
function _sil(aid, e) {
  if (_SIL[aid] !== undefined) return _SIL[aid];
  const it = _asset(aid); if (!it || !it.img) return null;
  const w = Math.max(8, Math.round(e.w / 2)), h = Math.max(8, Math.round(e.h / 2)), cv = _cv(w, h); if (!cv) return (_SIL[aid] = null);
  const g = cv.getContext('2d'); g.drawImage(it.img, 0, 0, e.w, e.h, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(52,44,34)'; g.fillRect(0, 0, w, h);
  return (_SIL[aid] = cv);
}
const _FLAT = /^(arrow-(?!crash)|tile)/;
// propShadow(c, id, x, y, o = {sc = 1, a = 1, at = 0, lift = 0}): only the shade a prop lays on the page. Draw every
// shadow of a group before its things, so no shadow falls over a neighbour. Lifted, it slides away down-right and thins.
function propShadow(c, id, x, y, o = {}) {
  const e = SPR[id]; if (!e || !e.shadow) return;
  const { sc = 1, a = 1, at = 0, lift = 0 } = o, se = SPR[e.shadow], d = (lift - (e.lift || 0)) * sc;
  if (o.rot && _FLAT.test(id)) {
    const s = _sil('sff-' + id, e), off = (5 + lift) * sc; if (!s || a <= 0) return;
    c.save(); c.globalAlpha *= Math.min(1, a) * .42 / (1 + lift / 140); c.translate(x + e.slide[0] * off, y + e.slide[1] * off); c.rotate(o.rot);
    c.filter = 'blur(' + (1.2 + lift * .05) * sc + 'px)'; c.drawImage(s, -e.w / e.k * sc / 2, -e.h / e.k * sc / 2, e.w / e.k * sc, e.h / e.k * sc); c.restore(); return;
  }
  // a large thing held high: its shade also softens (small things skip the blur, there may be hundreds of them)
  const soft = d > 12 && se.w / se.k * sc > 150, m = c.getTransform ? c.getTransform() : null, zoom = m ? Math.hypot(m.a, m.b) : 1;
  if (soft) { c.save(); c.filter = 'blur(' + (Math.min(30, d * .2) * zoom).toFixed(1) + 'px)'; }
  _spr(c, 'sff-' + e.shadow + '-shadow', se, se.shadowClip, x + e.slide[0] * d, y + e.slide[1] * d, sc * (1 + Math.max(0, d) / (soft ? 500 : 900)), a / (1 + Math.max(0, d) / (soft ? 42 : 80)), at, 0);
  if (soft) c.restore();
}
// prop(c, id, x, y, o = {sc = 1, a = 1, at = 0, lift = 0, rot = 0, shadow = true, sa}): a baked prop where it touches the
// page. at: a clip's place in its turn (0–1). lift: its height over the page (it rises up the picture in the standing
// views, grows a touch in the view from above, and its shadow slides away). shadow false: the thing alone. sa: its
// shade's own strength (0–1), for many things standing close (a field of nails).
function prop(c, id, x, y, o = {}) {
  const e = SPR[id]; if (!e) return;
  const { sc = 1, a = 1, at = 0, lift = 0, rot = 0, shadow = true } = o;
  if (shadow) propShadow(c, id, x, y, o.sa === undefined ? o : { ...o, a: a * o.sa });
  const up = e.view === 'top' ? 0 : (e.view === 'tilt' ? .53 : .978) * (lift - (e.lift || 0)) * sc;
  _spr(c, 'sff-' + id, e, e.clip, x, y - up, sc * (e.view === 'top' ? 1 + Math.max(0, lift - (e.lift || 0)) / 900 : 1), a, at, rot);
}
// The props by name. Tones: cobalt (the model), teal (a second asset), stone (what happened), crimson (loss), ivory.
// ball3(c, x, y, r = 10, tone = 'cobalt', o): a ceramic ball seen from above, centred on x, y.
function ball3(c, x, y, r = 10, tone = 'cobalt', o = {}) { prop(c, 'ball-' + tone, x, y, { ...o, sc: r / 10 }); }
function ball3Shadow(c, x, y, r = 10, o = {}) { propShadow(c, 'ball-cobalt', x, y, { ...o, sc: r / 10 }); }
// sphere3(c, x, y, r = 70, o = {turn, view, tone}): the signature sphere standing on x, y (its foot). view 'front' (the
// sting: give `turn`, the turns rolled so far, and it is seen to roll) or 'top'. tone 'jet': the same sphere in jet, for a
// monochrome opening (front view only).
function sphere3(c, x, y, r = 70, o = {}) {
  const sc = r / 70, jet = o.tone === 'jet' && SPR['sphere-jet'] ? '-jet' : '';
  if (o.view === 'top') return prop(c, 'sphere-top', x, y, { ...o, sc });
  if (o.shadow !== false) propShadow(c, 'sphere', x, y, { ...o, sc });
  prop(c, (o.turn === undefined ? 'sphere' : 'sphere-roll') + jet, x, y, { ...o, sc, at: o.turn || 0, shadow: false });
}
// coin3(c, x, y, r = 60, o = {turn = 0, lift = 0}): the fair coin from above. turn 0 = heads up, .5 = tails up, any
// other value mid flip; lift its height (a flip rises to about 2 r and comes back down to 0).
function coin3(c, x, y, r = 60, o = {}) {
  const sc = r / 60, t = (((o.turn || 0) % 1) + 1) % 1, flat = (o.lift || 0) < 1 && (Math.abs(t) < .004 || Math.abs(t - .5) < .004 || t > .996);
  if (flat) return prop(c, Math.abs(t - .5) < .01 ? 'coin-tails' : 'coin-heads', x, y, { ...o, sc, lift: 0 });
  // in the air its shade is worked out, not baked: the disc's shadow under the same sun for any height and any turn (a
  // baked shade belongs to one height, and a low sun throws it out of the sprite's cell)
  const lift = Math.max(o.lift || 0, 64 * Math.abs(Math.sin(t * 2 * Math.PI)));
  if (o.shadow !== false) _coinShade(c, x, y, r, t, lift * sc, o.a === undefined ? 1 : o.a);
  prop(c, 'coin-flip', x, y, { ...o, sc: sc * (1 + lift / 520), at: t, lift, shadow: false });
}
function _coinShade(c, x, y, r, t, h, a) {
  if (a <= 0) return;
  const th = t * 2 * Math.PI, sl = SPR['coin-flip'].slide, sn = Math.sin(th), cs = Math.cos(th), hh = h + r * .08;
  c.save(); const m = c.getTransform ? c.getTransform() : null, zoom = m ? Math.hypot(m.a, m.b) : 1;
  c.globalAlpha *= Math.min(1, a) * .44 / (1 + hh / 120); c.filter = 'blur(' + ((1.6 + hh * .09) * zoom).toFixed(1) + 'px)'; c.fillStyle = 'rgb(52,44,34)';
  c.transform(r, 0, -r * sl[0] * sn, r * (cs - sl[1] * sn), x + sl[0] * hh, y + sl[1] * hh); c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
}
function peg3(c, x, y, sc = 1, o = {}) { prop(c, 'peg', x, y, { ...o, sc }); }
// tile3(c, x, y, tone = 'stone', sc = 1): a day as a tile of card, 30 x 13, centred.
function tile3(c, x, y, tone = 'stone', sc = 1, o = {}) { prop(c, 'tile-' + tone, x, y, { ...o, sc }); }
// arrow3(c, x, y, tone = 'cobalt', up = true, sc = 1): a push as a card arrow, 92 long, centred; up or down the page.
function arrow3(c, x, y, tone = 'cobalt', up = true, sc = 1, o = {}) { prop(c, 'arrow-' + tone + (up ? '-up' : '-down'), x, y, { ...o, sc }); }
// crashArrow3(c, x, y, sc = 1): the heavy crimson arrow pointing left, 330 long, centred. burst3: the crash day's star.
function crashArrow3(c, x, y, sc = 1, o = {}) { prop(c, 'arrow-crash', x, y, { ...o, sc }); }
function burst3(c, x, y, sc = 1, o = {}) { prop(c, 'burst', x, y, { ...o, sc }); }
// figure3(c, x, y, tone = 'stone', sc = 1): a figurine standing on x, y, 58 tall (it shows about 50 up the picture).
function figure3(c, x, y, tone = 'stone', sc = 1, o = {}) { prop(c, 'figure-' + tone, x, y, { ...o, sc }); }
// pin3(c, x, y, tone = 'crimson', sc = 1): an event pin stuck in the page at x, y.
function pin3(c, x, y, tone = 'crimson', sc = 1, o = {}) { prop(c, 'pin-' + tone, x, y, { ...o, sc }); }
function knob3(c, x, y, sc = 1, o = {}) { prop(c, 'knob', x, y, { ...o, sc }); }
// stamp3(c, x, y, o = {sc, lift, top}): the rubber stamp over x, y; lift it and bring it down to stamp.
function stamp3(c, x, y, o = {}) { prop(c, o.top ? 'stamp-top' : 'stamp', x, y, o); }

// things(c, list): many props at once, all shadows first, then the things from the back of the page to the front.
// list: [{id, x, y, sc, lift, at, a}, …].
function things(c, list) {
  const l = list.filter(t => t && (t.a === undefined || t.a > 0));
  for (const t of l) propShadow(c, t.id, t.x, t.y, t);
  for (const t of [...l].sort((p, q) => (p.y - q.y) || (p.x - q.x))) prop(c, t.id, t.x, t.y, { ...t, shadow: false });
}
