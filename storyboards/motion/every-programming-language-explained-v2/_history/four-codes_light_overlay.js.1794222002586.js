// The shot's type over the picture, scene by scene: each part draws on its own scene's clock (s from its start, d its
// length) and its times are words of the voice (x.word), so they move when the voice does.
const PARTS = {};
PARTS["same-pulses"] = (function () {
// Probes on the pins, on "oscilloscope": three small readouts, each on a pin, its trace the very bits arriving there
const PROBES = [[726.0, 393.1, 476.0, 243.10000000000002, 1, 14], [848.2, 416.8, 888.2, 211.8, 4, 17], [932.1, 433.0, 1182.1, 313.0, 6, 19]], BYTES = ["10110010", "01101100", "11010001", "00111010", "10010111", "01011100", "11100011", "00101101"], SPEED = 20.0, BITLEN = 1.7, REF = 220.0;
const times = (x) => ({ on: x.word("same-pulses", "oscilloscope", 0) + 0.0 - x.scenes["same-pulses"][0], off: x.word("same-pulses", "processor,", 0) + 0.6 - x.scenes["same-pulses"][0] });
function draw(c, s, d, X) {
  const T = times(X);
  const k = Math.max(0, Math.min(1, (s - T.on) / .35)) * Math.max(0, Math.min(1, (T.off - s) / .5));
  if (k <= 0) return;
  const now = s + X.scenes['same-pulses'][0], bit = (lane, t) => { const n = Math.floor((t * SPEED - REF) / BITLEN), b = BYTES[((n % 8) + 8) % 8]; return b[lane] === '1'; };
  c.save(); c.globalAlpha = k;
  for (const [px, py, bx, by, lane, num] of PROBES) {
    const W = 228, H = 92, x0 = bx - W / 2, y0 = by - H / 2;
    // the leader from the readout to its pin, and the probe's tip on the pin
    c.strokeStyle = 'rgba(58,59,63,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by + (py > by ? H / 2 : -H / 2)); c.lineTo(px, py); c.stroke();
    c.fillStyle = '#ffa630'; c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(8,10,12,.88)'; c.fillRect(x0, y0, W, H); c.strokeStyle = 'rgba(232,236,240,.35)'; c.lineWidth = 1; c.strokeRect(x0 + .5, y0 + .5, W - 1, H - 1);
    c.strokeStyle = 'rgba(232,236,240,.08)';
    for (let gx = 1; gx < 8; gx++) { c.beginPath(); c.moveTo(x0 + gx * W / 8, y0 + 22); c.lineTo(x0 + gx * W / 8, y0 + H - 8); c.stroke(); }
    c.fillStyle = '#9aa3ac'; c.font = '600 12px "JetBrains Mono", monospace'; c.textBaseline = 'alphabetic';
    c.fillText('PIN ' + num, x0 + 10, y0 + 16); c.textAlign = 'right'; c.fillText('5 V', x0 + W - 10, y0 + 16); c.textAlign = 'left';
    // the last 1.4 seconds of its pin, the newest at the right, high 5 V and low 0 V
    const top = y0 + 32, low = y0 + H - 14, span = 1.4;
    c.strokeStyle = '#ffa630'; c.lineWidth = 2.2; c.lineJoin = 'miter'; c.beginPath();
    let last = null;
    for (let i = 0; i <= 200; i++) {
      const t = now - span + span * i / 200, v = bit(lane, t) ? top : low, x = x0 + 10 + (W - 20) * i / 200;
      if (last === null) c.moveTo(x, v); else if (v !== last) { c.lineTo(x, last); c.lineTo(x, v); } else c.lineTo(x, v);
      last = v;
    }
    c.stroke();
  }
  c.restore();
}
;return draw;
})();
PARTS["the-maze"] = (function () {
// Technical typography over the processor coming apart: the title, then what it does not know, each on its word
const times = (x) => ([x.word("the-maze", "Pause", 0) + 0.0 - x.scenes["the-maze"][0], x.word("the-maze", "'website'", 0) + 0.0 - x.scenes["the-maze"][0], x.word("the-maze", "'list", 0) + 0.0 - x.scenes["the-maze"][0], x.word("the-maze", "'variable.'", 0) + 0.0 - x.scenes["the-maze"][0], x.word("the-maze", "'variable.'", 0) + 1.1 - x.scenes["the-maze"][0]]);
function draw(c, s, d, X) {
  const T = times(X);
  const out = Math.max(0, Math.min(1, (T[4] - s) / .6)), on = (t) => Math.max(0, Math.min(1, (s - t) / .5)) * out;
  c.save(); c.textBaseline = 'alphabetic';
  c.globalAlpha = on(T[0]); c.fillStyle = '#2a2c30'; c.font = '300 52px "Archivo Variable", Archivo, sans-serif'; c.fillText('Inside the processor', 60, 112);
  c.font = '600 28px "JetBrains Mono", monospace'; c.fillStyle = '#5a5d62'; let x = 62;
  for (const [i, t] of [[1, 'NO WEBSITES'], [2, '  ·  NO NUMBERS'], [3, '  ·  NO VARIABLES']]) { c.globalAlpha = on(T[i]); c.fillText(t, x, 160); x += c.measureText(t).width; }
  c.restore();
}
;return draw;
})();
PARTS["routes"] = (function () {
// The pattern and what it opens: the title and what goes in, in small type (the labels on the silicon say the rest)
const times = (x) => ({ title: 0.4 });
function draw(c, s, d, X) {
  const T = times(X);
  const out = Math.max(0, Math.min(1, (d - s) / .8)), on = (t) => Math.max(0, Math.min(1, (s - t) / .5)) * out;
  c.save();
  c.globalAlpha = on(T.title); c.fillStyle = '#2a2c30'; c.font = '300 52px "Archivo Variable", Archivo, sans-serif'; c.fillText('A pattern opens a path', 60, 112);
  c.font = '600 28px "JetBrains Mono", monospace'; c.fillStyle = '#5a5d62'; c.fillText('HIGH AND LOW VOLTAGES ON THE INPUT PINS', 62, 160);
  c.restore();
}
;return draw;
})();
PARTS["bridge"] = (function () {
// The fire's name, on "Doom": where it comes from, in small type under it
const times = (x) => ({ on: x.word("bridge", "Doom", 0) + -0.2 - x.scenes["bridge"][0], off: x.word("bridge", "There\u2019s", 0) + 0.3 - x.scenes["bridge"][0] });
function draw(c, s, d, X) {
  const T = times(X);
  const k = Math.max(0, Math.min(1, (s - T.on) / .5)) * Math.max(0, Math.min(1, (T.off - s) / .5));
  if (k <= 0) return;
  c.save(); c.globalAlpha = k; c.textBaseline = 'alphabetic';
  // a cream band (the paper's colour) behind it, so it reads over the screen it names
  const band = c.createLinearGradient(0, 0, 1260, 0); band.addColorStop(0, 'rgba(4,5,6,.97)'); band.addColorStop(.9, 'rgba(4,5,6,.96)'); band.addColorStop(1, 'rgba(4,5,6,0)');
  // nearly opaque under the whole title, fading only past its end, so the screen's own type never shows through it
  { const b2 = c.createLinearGradient(0, 0, 1260, 0); b2.addColorStop(0, 'rgb(235,231,220)'); b2.addColorStop(.9, 'rgb(235,231,220)'); b2.addColorStop(1, 'rgba(235,231,220,0)'); c.fillStyle = b2; void band; }
  c.fillRect(0, 40, 1260, 152);
  c.fillStyle = '#2a2c30'; c.font = '300 52px "Archivo Variable", Archivo, sans-serif'; c.fillText('The Doom fire', 60, 112);
  c.font = '600 28px "JetBrains Mono", monospace'; c.fillStyle = '#5a5d62'; c.fillText('PLAYSTATION  ·  1995  ·  SPARE CYCLES, SPENT ON FLAMES', 62, 160);
  c.restore();
}
;return draw;
})();
function __dbg(c, s) {
  const h = Math.round(s * 100); if (Math.abs(s * 100 - h) > 1e-4 || h % 10 !== 7) return false;
  if (h % 100 !== 77 || s > 15) { const o = (typeof P !== 'undefined' && P.__CHS) || {}; c.save(); c.fillStyle = 'rgba(0,0,0,.92)'; c.fillRect(0, 0, 1600, 300); c.fillStyle = '#fff'; c.font = '700 64px monospace'; c.textBaseline = 'top'; c.fillText('s ' + s.toFixed(2) + ' t ' + (+o.t).toFixed(2), 20, 10); c.fillText(Object.keys(o).filter(k => k !== 't').map(k => k + ' ' + (Math.round(o[k] * 100) / 100)).join(' '), 20, 90, 1560); c.restore(); return false; }
  const page = Math.floor(s), S0 = (globalThis.__THREE__ && globalThis.THREE && globalThis.THREE.__SCR) || (typeof THREE !== 'undefined' && THREE.__SCR) || (typeof P !== 'undefined' && P.__SCR), src = ([['four-codes',['Look','these','pieces','To','human','completely','different','rules','philosophies','written','decades','apart','One','looks','cryptic','hardware','codes','another','reads','almost','English']],['the-maze',['Pause','appreciate','processor','website','list','numbers','even','variable']],['routes',['When','specific','pattern','voltages','input','pins','physically','opens','two','storage','banks','adding','circuit','Change','voltage','gates','route','multiplier','instead']],['the-board',['answer','eight','sockets','Each','fix','broke','before']]].map(([sc, ws]) => sc + ': ' + ws.map(w => { let r; try { r = __X.word(sc, w, 0); } catch (e) { r = 'ERR'; } return w + '=' + (+r).toFixed(2); }).join(' ')).join('\n') + '\n' + (typeof P !== 'undefined' && P.__SCRX ? __keys(P.__SCRX, 0) : 'NO X').match(/.{1,100}/g).join('\n')).split('\n'), lines = [];
  for (const l of src) { for (let i = 0; i < Math.max(1, l.length); i += 100) lines.push(l.slice(i, i + 100)); }
  c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#fff'; c.font = '600 25px monospace'; c.textBaseline = 'top';
  const st = __DBGOFF + page * 32; c.fillText('L' + st + '/' + lines.length, 1450, 4);
  for (let k = 0; k < 32; k++) { const l = lines[st + k]; if (l != null) c.fillText(l, 6, 4 + k * 28); }
  c.restore(); return true;
}
function stepsCaption(c, s, x) {
  const sc = x.scenes && x.scenes['decode-execute']; if (!sc) return;
  const [a, b] = sc; if (s < a || s > b) return;
  const tE = (x.word && x.word('decode-execute', 'Third', 0)) || a + 8.1;
  const k = Math.min(1, (s - a) / .5, (b - s) / .5); if (k <= 0) return;
  const on = s < tE ? 1 : 2, words = ['FETCH', 'DECODE', 'EXECUTE'];
  c.save(); c.globalAlpha = k; c.font = '600 26px "JetBrains Mono", Menlo, monospace'; c.textBaseline = 'alphabetic';
  let px = 72; const py = 92;
  // a quiet ground: a small flat cream plate with a crisp dark-grey outline, so the board never cuts the letters
  { const tw = words.reduce((t, w) => t + c.measureText(w).width, 0) + 2 * c.measureText('  ·  ').width;
    c.beginPath(); c.roundRect(px - 18, py - 30, tw + 36, 42, 6); c.fillStyle = '#f3efe4'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#4a4e52'; c.stroke(); }
  c.lineJoin = 'round';
  words.forEach((w, i) => {
    if (i === on) { c.lineWidth = 2.5; c.strokeStyle = '#3a3d40'; c.strokeText(w, px, py); c.fillStyle = '#f2a33a'; } else c.fillStyle = '#3a3d40';
    c.fillText(w, px, py); px += c.measureText(w).width;
    if (i < 2) { c.fillStyle = '#6a6e72'; c.fillText('  ·  ', px, py); px += c.measureText('  ·  ').width; }
  });
  c.restore();
}
let __off = null, __offC = null;
function __inScene(x, id, s) { const r = x && x.scenes && x.scenes[id]; return r && s >= r[0] && s < r[1]; }
function __plate(c, x0, y0, x1, y1, a) {
  c.save(); c.globalAlpha = a; c.fillStyle = '#ece9df'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = '#4a4e52'; c.lineWidth = 2; c.strokeRect(x0 - 2, y0 + 1, x1 - x0 + 1, y1 - y0 - 2); c.restore();
}
function draw(c, s, d, x) {
  if (s > 45.5 && s < 46.5) { const src = PARTS['the-maze'].toString() + '\n//---\n' + (typeof stepsCaption === 'function' ? stepsCaption.toString().slice(0, 600) : ''); const i0 = src.indexOf('Inside the processor'); const i = Math.max(0, i0 - 1500); const t = src.slice(i, i + 2600); c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#fff'; c.font = '17px monospace'; const L = []; for (const raw of t.split('\n')) { for (let k = 0; k < Math.max(1, raw.length); k += 150) L.push(raw.slice(k, k + 150)); } c.fillText('len ' + src.length + ' at ' + i0, 10, 18); L.slice(0, 44).forEach((l, j) => c.fillText(l, 10, 40 + j * 19.5)); c.restore(); return; } /*PROBE*/
  if (!__off) { __off = new OffscreenCanvas(1600, 900); __offC = __off.getContext('2d', { willReadFrequently: true }); }
  const o = __offC; o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, 1600, 900); o.globalAlpha = 1;
  o.save(); __draw0(o, s, d, x); o.restore();
  // the-maze: the title and its line on an opaque cream plate, as wide as the longest line, while they show
  if (__inScene(x, 'the-maze', s)) {
    const px = o.getImageData(56, 60, 760, 112).data; let a = 0;
    for (let i = 3; i < px.length; i += 16) if (px[i] > a) a = px[i];
    if (a > 8) __plate(c, -4, 42, 830, 192, Math.min(1, a / 200));
  }
  // bridge: the Doom fire plate ends on a hard edge just past its subtitle (its soft tail cut away)
  if (__inScene(x, 'bridge', s)) {
    const pa = o.getImageData(16, 117, 1, 1).data[3] / 255;
    if (pa > .05) {
      c.save(); c.beginPath(); c.rect(0, 0, 1600, 900); c.rect(1036, 34, -(1036 - 1600), 166); c.clip('evenodd');
      c.drawImage(__off, 0, 0, 1600, 900); c.restore();
      c.save(); c.globalAlpha = pa; c.strokeStyle = '#4a4e52'; c.lineWidth = 2; c.strokeRect(-4, 43, 1040, 148); c.restore();
      return;
    }
  }
  c.drawImage(__off, 0, 0, 1600, 900);
}
function __draw0(c, s, d, x) {
  // decode-execute's close-up on the silicon: the cream margins (the paper's colour) under and left of the die are kept dark, so the lifted
  // lid's out-of-focus engraving and legs never cross the foreground (fades in with the scene, out as the camera pulls back)
  { const se = x.scenes && x.scenes['decode-execute']; if (se) { const t = s - se[0];
    const k = Math.min(1, Math.max(0, t / .5)) * (1 - Math.min(1, Math.max(0, (t - 17.6) / 1)));
    if (false && k > 0 && t < 19) { c.save(); c.globalAlpha = k;
      let g = c.createLinearGradient(0, 684, 0, 900); g.addColorStop(0, 'rgba(235,231,220,0)'); g.addColorStop(.4, 'rgba(235,231,220,.94)'); g.addColorStop(1, 'rgba(235,231,220,1)'); c.fillStyle = g; c.fillRect(0, 684, 1600, 216);
      g = c.createLinearGradient(0, 0, 150, 0); g.addColorStop(0, 'rgba(235,231,220,.96)'); g.addColorStop(.55, 'rgba(235,231,220,.75)'); g.addColorStop(1, 'rgba(235,231,220,0)'); c.fillStyle = g;
      for (let i = 0; i < 24; i++) { const y0 = i * 25, f = y0 < 380 ? 1 : Math.max(0, 1 - (y0 - 380) / 220); c.globalAlpha = k * f * f; c.fillRect(0, y0, 150, 25); }
      c.globalAlpha = k; g = c.createRadialGradient(0, 0, 0, 0, 0, 280); g.addColorStop(0, 'rgba(235,231,220,.9)'); g.addColorStop(.5, 'rgba(235,231,220,.55)'); g.addColorStop(1, 'rgba(235,231,220,0)'); c.fillStyle = g; c.fillRect(0, 0, 280, 280);
      c.restore(); } } }
  // the lid's out-of-focus legs creep in at the top-left and under the die only as the camera pulls back: flat board
  // cream there, hard-edged, opaque (no gradient, nothing shows through); the rest of the close-up has no mask
  { const se = x.scenes && x.scenes['decode-execute']; if (se) { const t = s - se[0];
    const win = (a, b) => Math.min(1, Math.max(0, (t - a) / .3)) * (1 - Math.min(1, Math.max(0, (t - b) / .4)));
    const k = Math.max(win(1.8, 9), win(16.9, 17.45));
    if (k > 0) { c.save(); c.globalAlpha = k; c.fillStyle = '#ece9df'; c.fillRect(0, 792, 1600, 108); c.restore(); } } }
  stepsCaption(c, s, x);
  for (const id in PARTS) {
    const [a, b] = x.scenes[id] || [0, -1];
    if (s >= a && s < b) { c.save(); PARTS[id](c, s - a, b - a, x); c.restore(); }
  }
}