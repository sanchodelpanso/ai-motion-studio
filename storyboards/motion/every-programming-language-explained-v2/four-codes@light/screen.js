// A small embedded display module on the board: a black PCB on four standoffs, a header of eight pins (or header
// pins at the trace pitch; pins: near or far edge, where its bus leaves) and a crisp terminal panel (1024 × 576) in the style of an instrument display:
// hairline frames on near-black, a bracketed segment strip, the language as a dot-matrix title (title), bracketed
// fields (info: [[label, value], …]), a bordered source panel with its file's chip (file) and the program (lines)
// coloured as code for lang in warm tones round its accent, and an output strip whose thin square wave scrolls with
// the very bits its bus carries (bytes, speed on the clock t0). With panes ([{lines, lang, title, accent, info, file},
// …], up to four) the one display shows them all, two by two, each its own program on the same bits (solo 1 gives the
// whole display to the first again); pane rings one of them in amber neon (-1 none). fire yes gives each program an
// output panel beside it, 64 × 48 pixels, dark until burn (the first pane's; burns the others') lights the fire of the
// PlayStation port of Doom in it (seed: its own flicker): the bottom row white-hot, every pixel above copying the heat
// of one below it minus a random 0, 1 or 2, run step by step (burn counts the steps, about 30 a second; back to 0 it
// is out, at 0.5 only its bottom row burns; its first steps climb straight up, a row a step, then the flames sway).
// zoom 1 gives the whole display to the first program's bottom pixels magnified, each with its heat (0 to 36); rule 1
// marks the white-hot bottom row, rule 2 one pixel taking the heat of the pixel below it, minus its flicker, step by
// step. fire only gives the whole source panel to the fire. on powers the panel (0 dark glass); boot runs between 0
// and 1 as the module starts up (a line of light opening, its self-test typed out, then its language's logo, logo:
// an asset, on a white card; without one its title in large dots); standby 1 shows it waiting (its socket, READY);
// show types the program on character by character with a block cursor; hl lights an amber neon glow round the module.
const FONT = {" ": "0000000", "!": "4444404", "\"": "aa00000", "#": "aavavaa", "$": "4fke5u4", "%": "op248j3", "&": "cik8lid", "'": "4400000", "(": "2488842", ")": "8422248", "*": "04lel40", "+": "044v440", ",": "0000c48", "-": "000v000", ".": "00000cc", "/": "01248g0", "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22", "5": "vgu11he", "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c", ":": "0cc0cc0", ";": "0cc0c48", "<": "248g842", "=": "00v0v00", ">": "8421248", "?": "eh12404", "@": "eh1dlle", "A": "ehhvhhh", "B": "uhhuhhu", "C": "ehggghe", "D": "sihhhis", "E": "vgguggv", "F": "vgguggg", "G": "ehgnhhf", "H": "hhhvhhh", "I": "e44444e", "J": "72222ic", "K": "hikokih", "L": "ggggggv", "M": "hrllhhh", "N": "hhpljhh", "O": "ehhhhhe", "P": "uhhuggg", "Q": "ehhhlid", "R": "uhhukih", "S": "fgge11u", "T": "v444444", "U": "hhhhhhe", "V": "hhhhha4", "W": "hhhllla", "X": "hha4ahh", "Y": "hha4444", "Z": "v1248gv", "[": "e88888e", "\\": "0g84210", "]": "e22222e", "^": "4ah0000", "_": "000000v", "`": "8400000", "a": "00e1fhf", "b": "ggmphhu", "c": "00egghe", "d": "11djhhf", "e": "00ehvge", "f": "698s888", "g": "0fhhf1e", "h": "ggmphhh", "i": "40c444e", "j": "20622ic", "k": "ggikoki", "l": "c44444e", "m": "00qllhh", "n": "00mphhh", "o": "00ehhhe", "p": "00uhugg", "q": "00djf11", "r": "00mpggg", "s": "00ege1u", "t": "88s8896", "u": "00hhhjd", "v": "00hhha4", "w": "00hhlla", "x": "00ha4ah", "y": "00hhf1e", "z": "00v248v", "{": "2448442", "|": "4444444", "}": "8442448", "~": "008l200", "\u2014": "000v000", "\u2019": "4400000"};
const KEYS = {
  asm: ['movsd', 'mulsd', 'divsd', 'mov', 'add', 'mul', 'jmp', 'jz'],
  c: ['double', 'const', 'return', 'int', 'auto', 'constexpr'],
  java: ['static', 'double', 'final', 'return', 'public', 'class'],
  python: ['def', 'return', 'import', 'for', 'in', 'print'],
};
const C = { bg: '#2e2f2d', line: '#2c3339', lineHi: '#4a535c', label: '#7a838b', text: '#c9ced3', num: '#ffcf7a', pun: '#8a939b', com: '#5d666e', chip: '#13171b' };
const MONO = '"JetBrains Mono", Menlo, monospace';
const AMBER = '#ffa630';
function tokens(line, lang, accent) {
  const out = [], keys = KEYS[lang] || [];
  const com = lang === 'asm' ? line.indexOf(';') : lang === 'python' ? line.indexOf('#') : line.indexOf('//');
  const code = com >= 0 ? line.slice(0, com) : line;
  for (const t of code.match(/[A-Za-z_][A-Za-z_0-9]*|[0-9][0-9.e\-]*|\s+|./g) || []) out.push([t, keys.includes(t) ? accent : /^[0-9]/.test(t) ? C.num : /^[A-Za-z_]/.test(t) ? C.text : C.pun]);
  if (com >= 0) out.push([line.slice(com), C.com]);
  return out;
}
// the language in dots, each pixel of the 5 × 7 font a small rounded cell
function dots(c, text, x, y, cell, col) {
  c.fillStyle = col;
  [...text].forEach((ch, i) => {
    const g = FONT[ch] || FONT['?'];
    for (let r = 0; r < 7; r++) { const v = parseInt(g[r], 32); for (let k = 0; k < 5; k++) if (v & (16 >> k)) c.fillRect(x + (i * 6 + k) * cell, y + r * cell, cell * .78, cell * .78); }
  });
}
function bracket(c, x, y, w, h, col) {
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
  c.moveTo(x + 7, y); c.lineTo(x, y); c.lineTo(x, y + h); c.lineTo(x + 7, y + h);
  c.moveTo(x + w - 7, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x + w - 7, y + h); c.stroke();
}
// ---- the Doom fire: heat 0 to 36 a pixel, black to white through red, orange and yellow
const FW = 64, FH = 48, FCOL = 31, FROW = FH - 3, FOCUS = FROW * FW + FCOL, KEEP = 96, CLEAN = 14;
const FIRE = (() => {
  const keys = [[0, '#000000'], [3, '#2a0805'], [7, '#6e1405'], [11, '#a8260a'], [15, '#d8460c'], [19, '#ee6a14'], [23, '#f8901f'], [27, '#fdb43a'], [31, '#ffd36a'], [34, '#ffeab0'], [36, '#ffffff']];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), out = [];
  for (let i = 0; i <= 36; i++) {
    let k = 0; while (keys[k + 1][0] < i) k++;
    const [a, ca] = keys[k], [b, cb] = keys[k + 1], u = (i - a) / (b - a), A = rgb(ca), B = rgb(cb);
    out.push(`rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * u)).join(',')})`);
  }
  return out;
})();
function hash(n, i, seed) {
  let h = Math.imul(n + 0x9e3779b9 + seed * 0x632be5ab, 0x85ebca6b) ^ Math.imul(i + 0x27d4eb2f, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return h >>> 0;
}
// one step of the original loop, in place, column by column: each pixel's heat pushed to the row above, cooled by 0,
// 1 or 2, and (after the first CLEAN steps, which climb straight up) a random column to the side, the sway
const cooling = (r) => (((r >>> 10) & 15) < 11 ? 1 : 0);
function fireStep(f, n, seed) {
  const clean = n <= CLEAN;
  for (let x = 0; x < FW; x++) for (let y = 1; y < FH; y++) {
    const src = y * FW + x, r = hash(n, src, seed);
    if (clean) { f[src - FW] = Math.max(0, f[src] - ((r >>> 14) & 1) - cooling(r)); continue; }
    const q = Math.round(((r & 1023) / 1023) * 3) & 3, to = src - FW - q + 1;
    if (to >= 0) f[to] = Math.max(0, f[src] - (q & 1) - cooling(r));
  }
}
// what a straight-up step takes off the pixel above src: its flicker, 0, 1 or 2
const flicker = (n, src, seed) => { const r = hash(n, src, seed); return ((r >>> 14) & 1) + cooling(r); };
// the fire n steps after it was lit, the same whichever way it is reached: run on from the last one drawn, or again
// from a cold start KEEP steps back (by then nothing of the start is left in it)
function fireAt(u, n) {
  const c = u.fc;
  if (c && c.n === n) return c;
  if (c && n > c.n && n - c.n <= 12) { for (let k = c.n + 1; k <= n; k++) fireStep(c.f, k, u.seed); c.n = n; return c; }
  const f = new Uint8Array(FW * FH);
  for (let x = 0; x < FW; x++) f[(FH - 1) * FW + x] = 36;
  for (let k = Math.max(1, n - KEEP + 1); k <= n; k++) fireStep(f, k, u.seed);
  return (u.fc = { n, f });
}
const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function plate(c, x, y, w, h) { c.fillStyle = '#252624'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(232,236,240,.28)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1); }
// the output: its frame beside the program (zoom 0), the whole display magnified (zoom 1), anchored on the bottom row
function output(c, u, burn, zoom, rule, A) {
  const e = smooth(zoom), lit = burn > 0, n = Math.max(0, Math.floor(burn));
  const B = { x: 28, y: 24, w: 968, h: 528 }, L = (a, b) => a + (b - a) * e;
  const R = { x: L(A.x, B.x), y: L(A.y, B.y), w: L(A.w, B.w), h: L(A.h, B.h) };
  const cs0 = A.w / FW, cs = cs0 * Math.pow(44 / cs0, e), ax = L(FW / 2, FCOL);
  const X = (i) => R.x + R.w / 2 + (i - ax) * cs, Y = (j) => R.y + R.h - 48 * e - (FH - j) * cs;
  const st = lit ? fireAt(u, n) : null; let f = st ? st.f : null;
  const i0 = Math.max(0, Math.floor(ax - R.w / 2 / cs)), i1 = Math.min(FW - 1, Math.ceil(ax + R.w / 2 / cs)), j0 = Math.max(0, FH - Math.ceil(R.h / cs));
  // drain: the heat leaves row by row from the top of what is in view, down to the white-hot bottom row
  const dr = zoom > 0 ? (u.drain || 0) : 0;
  if (f && dr > 0) { const g2 = new Uint8Array(f), cut = j0 + dr * (FH - 1 - j0) * 1.15; for (let j = 0; j < FH - 1; j++) { const k = Math.max(0, Math.min(1, cut - j)); if (k > 0) for (let i = 0; i < FW; i++) g2[j * FW + i] = Math.round(g2[j * FW + i] * (1 - k)); } f = g2; }
  c.save(); c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip();
  c.fillStyle = '#1f201e'; c.fillRect(R.x, R.y, R.w, R.h);
  const g = cs > 9 ? Math.min(3, cs * .07) : cs > 3.5 ? .6 : 0;
  for (let j = j0; j < FH; j++) for (let i = i0; i <= i1; i++) {
    const v = f ? f[j * FW + i] : 0;
    c.fillStyle = v ? FIRE[v] : '#232422'; c.fillRect(X(i) + g / 2, Y(j) + g / 2, cs - g, cs - g);
  }
  // each pixel's heat, once the pixels are big enough to carry it
  const na = Math.max(0, Math.min(1, (cs - 22) / 12));
  if (na > 0) {
    c.font = `600 ${Math.round(cs * .4)}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let j = j0; j < FH; j++) for (let i = i0; i <= i1; i++) {
      const v = f ? f[j * FW + i] : 0;
      c.fillStyle = v > 22 ? `rgba(34,14,4,${na})` : v > 0 ? `rgba(255,236,214,${na * .9})` : `rgba(70,80,90,${na * .55})`;
      c.fillText(String(v), X(i) + cs / 2, Y(j) + cs / 2 + 1);
    }
  }
  // the rule on the pixels: the bottom row white-hot, then a pixel and the one below it, with the sum that made it
  const ra = Math.max(0, Math.min(1, (zoom - .85) / .15));
  if (ra > 0 && rule > 0) {
    // (its tag gives way once the heat climbs over where it sits; the row stays marked, fainter)
    const s1 = Math.min(1, rule) * ra, keep = rule > 1 ? 1 - .4 * Math.min(1, rule - 1) : 1, tagA = s1 * (rule > 1 ? Math.max(0, 1 - 2 * (rule - 1)) : 1);
    c.globalAlpha = s1 * keep; c.strokeStyle = AMBER; c.lineWidth = 3.5;
    c.strokeRect(R.x + 2, Y(FH - 1) + 1, R.w - 4, cs - 2);
    c.font = `600 17px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    const t1 = 'BOTTOM ROW  ·  ALWAYS 36  ·  WHITE-HOT', w1 = c.measureText(t1).width + 28;
    c.globalAlpha = tagA; plate(c, R.x + 14, Y(FH - 1) + cs + 8, w1, 32); c.fillStyle = AMBER; c.fillText(t1, R.x + 28, Y(FH - 1) + cs + 24);
    const s2 = Math.max(0, Math.min(1, rule - 1)) * ra;
    if (s2 > .08 && st && n >= 1 && n < CLEAN) {
      // the next step, as it happens: the heat of the pixel below rises into the marked pixel, its flicker taken off
      // (opaque while it shows, gone at once as it leaves: no see-through plate, no ghost)
      c.globalAlpha = smooth((s2 - .5) / .2);
      const fx = X(FCOL), fy = Y(FROW), below = f[FOCUS + FW], d = flicker(n + 1, FOCUS + FW, u.seed), next = Math.max(0, below - d);
      const p = burn - n, rise = smooth((p - .12) / .5), got = p > .62;
      c.strokeStyle = 'rgba(240,244,248,.95)'; c.lineWidth = 2.5; c.strokeRect(fx + 1.5, fy + cs + 1.5, cs - 3, cs - 3);
      c.strokeStyle = AMBER; c.lineWidth = 4; c.strokeRect(fx + 1, fy + 1, cs - 2, cs - 2);
      // the arrow from the pixel below up into it, bowed out to the right of both
      const ex = fx + cs + 4, ya = fy + cs * 1.5, yb = fy + cs * .55;
      c.strokeStyle = AMBER; c.lineWidth = 3; c.beginPath(); c.moveTo(ex, ya); c.quadraticCurveTo(ex + cs * .75, (ya + yb) / 2, ex + 2, yb); c.stroke();
      c.fillStyle = AMBER; c.beginPath(); c.moveTo(ex - 1, yb - 1); c.lineTo(ex + 13, yb - 4); c.lineTo(ex + 7, yb + 10); c.closePath(); c.fill();
      // the heat itself, a token carried from the pixel below into the marked one
      const tv = got ? next : below, ty = fy + cs - cs * rise, k = cs * .06;
      c.fillStyle = FIRE[tv]; c.fillRect(fx + k, ty + k, cs - 2 * k, cs - 2 * k);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(fx + k, ty + k, cs - 2 * k, cs - 2 * k);
      c.fillStyle = tv > 22 ? '#220e04' : '#ffecd6'; c.font = `700 ${Math.round(cs * .44)}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(tv), fx + cs / 2, ty + cs / 2 + 1);
      // the sum, built up as it happens, on a plate to the right
      c.font = `700 30px ${MONO}`; c.textAlign = 'left';
      const pa = String(below), pb = ` − ${d}`, pc = ` = ${next}`, wa = c.measureText(pa).width, wb = c.measureText(pb).width, wcx = c.measureText(pc).width;
      const px = ex + cs * .95, py = fy - 86 + cs * .8;
      c.font = `500 14px ${MONO}`; const cap = 'THE PIXEL BELOW, MINUS A RANDOM 0, 1 OR 2', wc = c.measureText(cap).width;
      plate(c, px, py, Math.max(wa + wb + wcx, wc) + 32, 86);
      c.font = `700 30px ${MONO}`; c.fillStyle = C.text; c.fillText(pa, px + 16, py + 28);
      if (p > .3) { c.fillStyle = AMBER; c.fillText(pb, px + 16 + wa, py + 28); }
      if (got) { c.fillStyle = C.text; c.fillText(pc, px + 16 + wa + wb, py + 28); }
      c.font = `500 14px ${MONO}`; c.fillStyle = C.label; c.fillText(cap, px + 16, py + 64);
    }
    c.globalAlpha = 1;
  }
  c.restore();
  // its frame and its name: under it beside the program, a tag in its corner when magnified
  c.strokeStyle = e > .5 ? C.lineHi : C.line; c.lineWidth = 1.5; c.strokeRect(R.x - 8.5, R.y - 8.5, R.w + 17, R.h + 17);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if (e < .6) { c.globalAlpha = 1 - e / .6; c.fillStyle = C.label; c.font = `400 14px ${MONO}`; c.fillText('OUTPUT  64x48', R.x, R.y + R.h + 22); c.globalAlpha = 1; }
  if (e > .6) {
    c.globalAlpha = (e - .6) / .4; c.font = `500 15px ${MONO}`;
    const tag = 'OUTPUT, MAGNIFIED  ·  EACH PIXEL A HEAT FROM 0 TO 36', wt = c.measureText(tag).width + 24;
    plate(c, R.x + R.w - wt - 12, R.y + 12, wt, 28); c.fillStyle = C.text; c.textBaseline = 'middle'; c.fillText(tag, R.x + R.w - wt, R.y + 26);
    c.globalAlpha = 1; c.textBaseline = 'alphabetic';
  }
}
function paintPane(c, u, show, t, burn, zoom, rule) {
  const W = 1024, H = 576, A = u.accent;
  c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
  // a faint vertical scan texture, the same every frame
  for (const [x, a] of u.scan) { c.fillStyle = `rgba(150,170,180,${a})`; c.fillRect(x, 0, 1, H); }
  c.strokeStyle = C.line; c.lineWidth = 1.5; c.strokeRect(14.5, 14.5, W - 29, H - 29);
  // the segment strip
  c.fillStyle = C.text; c.font = `600 20px ${MONO}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText('[', 30, 38); c.fillText(']', W - 44, 38);
  u.segs.forEach((on, i) => { c.fillStyle = on ? '#3a4249' : '#191d21'; c.fillRect(64 + i * 34, 30, 20, 16); });
  // the title in dots, the fields beside it
  dots(c, u.title, 34, 66, 7.4, C.text);
  u.info.forEach(([k, v], i) => {
    const y = 78 + i * 34, x = W - 300;
    bracket(c, x, y - 13, 266, 26, C.lineHi);
    c.textAlign = 'right'; c.fillStyle = C.label; c.font = `400 19px ${MONO}`; c.fillText(k + ':', x + 160, y);
    c.textAlign = 'left'; c.fillStyle = C.text; c.font = `700 19px ${MONO}`; c.fillText(String(v), x + 168, y);
  });
  // the source panel: its header, the file's chip, the program typed on
  const px = 32, py = 168, pw = W - 64, ph = 304;
  c.strokeStyle = C.line; c.lineWidth = 1.5; c.strokeRect(px + .5, py + .5, pw, ph); c.beginPath(); c.moveTo(px, py + 44); c.lineTo(px + pw, py + 44); c.stroke();
  c.fillStyle = C.text; c.font = `500 20px ${MONO}`; c.fillText('SOURCE', px + 20, py + 23);
  const chipW = 20 + c.measureText(u.file + '  v').width; c.fillStyle = C.chip; c.fillRect(px + pw - chipW - 12, py + 8, chipW, 28);
  c.fillStyle = C.label; c.font = `400 17px ${MONO}`; c.fillText(u.file, px + pw - chipW, py + 23); c.fillStyle = C.text; c.fillText('v', px + pw - 30, py + 23);
  let left = Math.round(show * u.total), cx = 0, cy = 0;
  c.font = `500 27px ${MONO}`;
  const cw = c.measureText('M').width;
  if (u.fire !== 'only') u.toks.forEach((toks, row) => {
    let col = 0; const y = py + 68 + row * 29.5;
    c.fillStyle = C.com; c.font = `400 15px ${MONO}`; c.fillText(String(row + 1).padStart(2, ' '), px + 14, y); c.font = `500 27px ${MONO}`;
    for (const [tx, colr] of toks) for (const ch of tx) {
      if (left <= 0) return;
      c.fillStyle = colr; c.fillText(ch, px + 54 + col * cw, y); col++; left--; cx = px + 54 + col * cw; cy = y;
    }
  });
  if (u.fire !== 'only' && (show < 1 || Math.floor(t * 2.4) % 2 === 0)) { c.fillStyle = A; c.fillRect(cx + 2, cy - 14, cw * .8, 28); }
  // the output strip: the bus's own bits as a thin square wave, scrolling as they leave for the processor
  // light take (comment 125): no output strip, the screens show only their code
  if (false) {
  const sy = py + ph + 16, sh = H - 32 - sy;
  c.strokeStyle = C.line; c.strokeRect(px + .5, sy + .5, pw, sh);
  c.fillStyle = C.label; c.font = `400 15px ${MONO}`; c.fillText('OUTPUT  >  PINS', px + 18, sy + 18);
  c.fillStyle = C.line; for (let x = px + 180; x < px + pw - 10; x += 24) c.fillRect(x, sy + sh - 8, 1, 6);
  const bits = u.bits, bw = 22, off = ((t * u.speed * 3) % (bits.length * bw) + bits.length * bw) % (bits.length * bw), lo = sy + sh - 14, hi = sy + 14;
  c.strokeStyle = A; c.lineWidth = 2.2; c.beginPath();
  let first = true;
  for (let x = px + 180; x <= px + pw - 12; x += 2) {
    const k = Math.floor((x - px - 180 + off) / bw) % bits.length, y = bits[k] === '1' ? hi : lo;
    if (first) { c.moveTo(x, y); first = false; } else { c.lineTo(x, y); }
  }
  c.stroke();
  }
  // what the program draws: its output beside it (over everything when magnified), or the whole panel
  if (u.fire === 'yes') output(c, u, burn, zoom, rule, { x: 662, y: 224, w: 300, h: 225 });
  if (u.fire === 'only') output(c, u, burn, 0, 0, { x: px + 1, y: py + 45, w: pw - 2, h: (pw - 2) * FH / FW > ph - 46 ? ph - 46 : (pw - 2) * FH / FW });
}
// its self-test typed out, then its language's logo on a white card (or its title in large dots), over everything
function bootPage(c, u, b, t) {
  c.fillStyle = C.bg; c.fillRect(0, 0, 1024, 576);
  if (b < .06) { const e = smooth(b / .06); c.fillStyle = `rgba(214,232,240,${.85 * (1 - e)})`; c.fillRect(0, 286 - e * 270, 1024, 4 + e * 540); return; }
  if (b < .5) {
    const lines = u.boot, n = Math.min(lines.length, Math.floor((b - .06) / .4 * (lines.length + 1)));
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `500 26px ${MONO}`;
    lines.slice(0, n).forEach((l, i) => { c.fillStyle = i === 0 ? C.text : /OK$/.test(l) ? '#9fd6a8' : C.label; c.fillText(l, 48, 62 + i * 40); });
    if (Math.floor(t * 3) % 2 === 0) { c.fillStyle = AMBER; c.fillRect(48, 62 + n * 40 - 14, 16, 28); }
    return;
  }
  const e = smooth((b - .5) / .08) * (1 - smooth((b - .9) / .1)), a = typeof __asset === 'function' ? __asset(u.logo) : null;
  c.globalAlpha = e;
  if (a) {
    const cw = 300, ch = 300, x0 = 512 - cw / 2, y0 = 250 - ch / 2;
    c.fillStyle = '#f2f4f6'; c.beginPath(); c.roundRect(x0, y0, cw, ch, 28); c.fill();
    const k = Math.min((cw - 70) / a.w, (ch - 70) / a.h);
    c.drawImage(a.img, 512 - a.w * k / 2, 250 - a.h * k / 2, a.w * k, a.h * k);
    c.fillStyle = C.text; c.font = `600 30px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(u.name, 512, 460);
  } else {
    const cell = Math.min(22, 860 / (u.name.length * 6)), w = u.name.length * 6 * cell;
    dots(c, u.name, 512 - w / 2, 230, cell, AMBER);
  }
  c.globalAlpha = 1; c.textAlign = 'left';
}
// waiting for its program: its socket in large dots, READY under it, a cursor
function standbyPage(c, u, t) {
  c.fillStyle = C.bg; c.fillRect(0, 0, 1024, 576);
  const name = u.socket ? `SOCKET ${u.socket}` : u.name, cell = Math.min(14, 820 / (name.length * 6)), w = name.length * 6 * cell;
  dots(c, name, 512 - w / 2, 200, cell, '#8a7550');
  c.fillStyle = C.label; c.font = `500 24px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('READY', 500, 360);
  if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = AMBER; c.fillRect(548, 348, 14, 24); }
  c.textAlign = 'left';
}
// the whole display: one program, or its panes two by two (the first's fire magnified over them all), then what is
// over everything (starting up, waiting)
function paint(c, u, st) {
  const k = c.canvas.width / 1024, quad = u.panes.length > 1 && !st.solo;
  c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = C.bg; c.fillRect(0, 0, 1024, 576);
  if (st.standby) { standbyPage(c, u, st.t); return; }
  if (!quad) { paintPane(c, u.panes[0], st.show, st.t, st.burn, st.zoom, st.rule); }
  else {
    const n = u.panes.length;
    u.panes.forEach((pu, i) => {
      // each types on in turn, the first first
      const sh = Math.max(0, Math.min(1, (st.show - i * .12) / (1 - (n - 1) * .12)));
      c.setTransform(k / 2, 0, 0, k / 2, (i % 2) * 512 * k, Math.floor(i / 2) * 288 * k);
      paintPane(c, pu, sh, st.t, i === 0 ? st.burn : st.burns, 0, 0);
    });
    c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = '#1f201e'; c.fillRect(510, 0, 4, 576); c.fillRect(0, 286, 1024, 4);
    if (st.pane >= 0 && st.pane < n) {
      const x = (st.pane % 2) * 512 + 7, y = Math.floor(st.pane / 2) * 288 + 7;
      c.save(); const ga = Math.max(0, 1 - 1.5 * (st.zoom || 0));
      // light take (comments 126, 134): no outline and no glow; the pane being talked about stays bright, the others dim
      c.fillStyle = '#1c1d1c'; c.globalAlpha = ga * .72;
      for (let j = 0; j < n; j++) if (j !== st.pane) c.fillRect((j % 2) * 512, Math.floor(j / 2) * 288, j % 2 ? 512 : 510, j < 2 ? 286 : 286);
      c.restore();
    }
    // whole (comment 131): the code gives way and the first program's fire takes the display, unmagnified, a tag over it
    const wh = smooth(st.whole || 0);
    if (wh > 0) { c.globalAlpha = wh; c.fillStyle = C.bg; c.fillRect(0, 0, 1024, 576); c.globalAlpha = 1; }
    if (st.zoom > 0 || wh > 0) {
      const A0 = { x: 331, y: 112, w: 150, h: 112.5 }, A1 = { x: 160, y: 24, w: 704, h: 528 }, m = (a, b) => a + (b - a) * wh;
      output(c, u.panes[0], st.burn, st.zoom, st.rule, { x: m(A0.x, A1.x), y: m(A0.y, A1.y), w: m(A0.w, A1.w), h: m(A0.h, A1.h) });
      const ta = Math.max(0, (wh - .7) / .3) * Math.max(0, 1 - 3 * (st.zoom || 0));
      if (ta > 0) { c.globalAlpha = ta; c.font = `500 15px ${MONO}`; const tag = 'OUTPUT  ·  64 × 48 PIXELS', wt = c.measureText(tag).width + 24; plate(c, A1.x + A1.w - wt - 12, A1.y + 12, wt, 28); c.fillStyle = C.text; c.textBaseline = 'middle'; c.fillText(tag, A1.x + A1.w - wt, A1.y + 26); c.globalAlpha = 1; c.textBaseline = 'alphabetic'; }
    }
  }
  if (st.boot > 0 && st.boot < 1) bootPage(c, u, st.boot, st.t);
}
function build(p) {
  const g = new THREE.Group(), lines = (p.lines || ['hello']).map(String), lang = String(p.lang || 'c'), title = String(p.title || 'CODE').toUpperCase();
  const PX = Number(p.px) || .36, sw = 136 * PX, sh = 76 * PX, lift = 3.2;
  const accent = String(p.accent || '#ff9d2e');
  // a thin dark satin bezel flush round the glass (the creator's reference), with a narrow tail under its header pins
  const md0 = sh + 11, mw = sw + 3.8, md = sh + 3.8, ZC = -1.5, BZ = '#6b6c6a', BZS = '#4f504e';
  // flat illustration: the bezel's faces in flat tones (unlit), its top mid-grey, its sides darker; the post pass inks its outline
  const flat = (o, top, side) => { const tb = new THREE.MeshBasicMaterial({ color: new THREE.Color(top) }), sb = new THREE.MeshBasicMaterial({ color: new THREE.Color(side) }), th = new THREE.Color(top).getHexString();
    o.traverse(m => { if (!m.isMesh) return; const f = x => (x && x.color && x.color.getHexString() === th) ? tb : sb; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); m.userData.__flatLook = true; }); return o; };
  const board = flat(rbox(mw, 1.4, md, BZ, { r: .7, side: BZS }), BZ, BZS); board.position.set(0, lift, ZC); g.add(board);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const st = rbox(1.6, lift, 1.6, P.legs, { r: .5 }); st.position.set(sx * (mw / 2 - 1.6), 0, ZC + sz * (md / 2 - 1.6)); g.add(st); }
  const bezel = flat(rbox(sw + 3, 1.2, sh + 3, '#626361', { r: .8, side: '#4a4b49' }), '#626361', '#4a4b49'); bezel.position.set(0, lift + 1.4, -1.5); g.add(bezel);
  const pz = p.pins === 'far' ? -(md0 / 2 - 2) : md0 / 2 - 2;
  // its header: eight pins, or header pins at the trace pitch (1.6), where every trace from its processor's side lands
  const hn = Math.round(Number(p.header) || 8), hp = p.header ? 1.6 : 2.2;
  for (let k = 0; k < hn; k++) { const pin = rbox(hp * .62, lift + 1.6, 1, '#8e949c', { r: .2, side: '#6d7178' }); pin.position.set((k - (hn - 1) / 2) * hp, 0, pz); g.add(pin); }
  { const sg = Math.sign(pz), tz0 = ZC + sg * (md / 2 - .5), tz1 = pz + sg * 1.2, tail = flat(rbox(hn * hp + 2.4, 1.4, Math.abs(tz1 - tz0), BZ, { r: .4, side: BZS }), BZ, BZS); tail.position.set(0, lift, (tz0 + tz1) / 2); g.add(tail); }
  // the panel: one canvas of its own, painted again as it types, as its output scrolls and as its fire burns
  const many = Array.isArray(p.panes) && p.panes.length > 1;
  const scr = surface(sw, sh, 'term-' + title + '|' + lines.join('\n') + (many ? '|' + p.panes.map(q => q.title).join('/') : '') + '|' + (p.socket || ''), () => {}, (many ? 2048 : 1024) / sw);
  const tex = scr.material.map; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  scr.material = new THREE.MeshBasicMaterial({ map: tex, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  scr.userData.__glassDone = true; scr.userData.__flatLook = true;
  scr.position.set(0, lift + 2.62, -1.5); g.add(scr);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2e2f2d'), fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  dark.position.set(0, lift + 2.68, -1.5); g.add(dark);
  // the highlight: neon round the module, a fine bright line round its board's edge and its glow spread round it
  const frame = new THREE.Group(); frame.visible = false; frame.position.z = ZC; g.add(frame);
  const ring = rshape(mw + 1.6, md + 1.6, 2), hole = rshape(mw + .7, md + .7, 1.6); ring.holes.push(new THREE.Path(hole.getPoints(8)));
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.ShapeGeometry(ring, 8).rotateX(-Math.PI / 2), coreM); core.position.y = lift + 1.45; core.userData.flat = true; frame.add(core);
  const gm = 10, gk = Math.min(8, 2048 / (mw + 2 * gm));
  const halo = surface(mw + 2 * gm, md + 2 * gm, `screen-neon-${mw.toFixed(1)}x${md.toFixed(1)}`, (c) => {
    c.shadowColor = P.signal; c.shadowBlur = gm * gk * .5; c.strokeStyle = P.signal; c.lineWidth = .9;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.roundRect(gm - .5, gm - .5, mw + 1, md + 1, 2); c.stroke(); }
  }, gk).material.map;
  const haloM = new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const h = new THREE.Mesh(new THREE.PlaneGeometry(mw + 2 * gm, md + 2 * gm).rotateX(-Math.PI / 2), haloM); h.position.y = lift + 1.5; h.userData.flat = true; h.visible = false; frame.add(h);
  // and its light on the board under the module: a wide soft wash, no edge of its own
  const sm = 22, sk = Math.min(4, 1024 / (mw + 2 * sm));
  const wash = surface(mw + 2 * sm, md + 2 * sm, `screen-wash-${mw.toFixed(1)}x${md.toFixed(1)}`, (c) => {
    c.shadowColor = P.signal; c.shadowBlur = sm * sk * .9; c.fillStyle = P.signal;
    c.beginPath(); c.roundRect(sm, sm, mw, md, 3); c.fill();
  }, sk).material.map;
  const washM = new THREE.MeshBasicMaterial({ map: wash, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(mw + 2 * sm, md + 2 * sm).rotateX(-Math.PI / 2), washM); wm.position.y = .3; wm.userData.flat = true; wm.visible = false; frame.add(wm);
  const bits = (p.bytes || ['10110010']).join(''), speed = Number(p.speed) || 34, fire = String(p.fire || 'no'), seed = Number(p.seed) || 7;
  const specs = Array.isArray(p.panes) && p.panes.length ? p.panes.slice(0, 4) : [{ lines, lang, title, accent, info: p.info, file: p.file }];
  const panes = specs.map((q, i) => {
    const ls = (q.lines || ['hello']).map(String), lg = String(q.lang || lang), ac = String(q.accent || accent), rr = rng(String(q.title || title).length * 7 + ls.length + i);
    const sc = []; for (let x = 0; x < 1024; x += 3) if (rr() < .5) sc.push([x, (.012 + rr() * .03).toFixed(3)]);
    return { toks: ls.map(l => tokens(l, lg, ac)), total: ls.reduce((a, l) => a + l.length, 0) || 1, accent: ac, title: String(q.title || title).toUpperCase(), scan: sc,
      lens: ls.map(l => l.replace(/\s+$/, '').length), ind: ls.map(l => l.length - l.replace(/^\s+/, '').length),
      info: q.info || [], file: String(q.file || 'main'), segs: Array.from({ length: 18 }, () => rr() < .6), bits, speed, fire, seed: seed + 4 * i, fc: null };
  });
  const name = String(p.name || title).toUpperCase(), socket = Number(p.socket) || 0;
  const boot = Array.isArray(p.bootLines) && p.bootLines.length ? p.bootLines.map(String) : [
    `${socket ? `SOCKET ${socket}` : name}  ·  POWER ON`, 'SELF TEST ............ OK', 'CORES 8  ·  CACHE 32 MB  OK', 'MEMORY 16384 MB ...... OK', `LOADING ${name} ...`];
  // seen small: the programs as plain amber bars on the charcoal panel, no fine glyphs (the reference's small displays)
  const farT = surface(sw, sh, 'term-far2-' + specs.map(q => String(q.title || title)).join('/') + '|' + specs.map(q => (q.lines || []).length).join(','), (c, w, d) => {
    const k2 = w / 1024; c.save(); c.scale(k2, k2); c.fillStyle = '#2e2f2d'; c.fillRect(0, 0, 1024, 576);
    const quadF = panes.length > 1, cells = quadF ? panes.map((_, i) => [(i % 2) * 512, Math.floor(i / 2) * 288, 512, 288]) : [[0, 0, 1024, 576]];
    panes.forEach((pu, i) => { const [x0, y0, cw, chh] = cells[i] || cells[0], s2 = cw / 1024;
      c.fillStyle = '#e8a33c'; c.fillRect(x0 + 40 * s2, y0 + 36 * s2, Math.min(360, pu.title.length * 46) * s2, 46 * s2);
      c.fillStyle = '#4a4b49'; c.fillRect(x0 + 40 * s2, y0 + 110 * s2, 944 * s2, 6 * s2);
      const n = Math.min(7, pu.lens.length), mx = Math.max(8, ...pu.lens);
      for (let j = 0; j < n; j++) { const L = Math.max(6, pu.lens[j]) / mx, ind = Math.min(6, pu.ind[j] || 0);
        c.fillStyle = j % 3 === 1 ? '#c98a33' : '#e8a33c'; c.fillRect(x0 + (60 + ind * 24) * s2, y0 + (150 + j * 54) * s2, Math.max(80, L * 560) * s2, 26 * s2); }
      c.fillStyle = '#e8a33c'; c.fillRect(x0 + 760 * s2, y0 + 150 * s2, 180 * s2, 24 * s2); c.fillRect(x0 + 760 * s2, y0 + 200 * s2, 120 * s2, 24 * s2);
    });
    if (quadF) { c.fillStyle = '#1f201e'; c.fillRect(510, 0, 4, 576); c.fillRect(0, 286, 1024, 4); }
    c.restore();
  }, 512 / sw).material.map;
  const farM = new THREE.MeshBasicMaterial({ map: farT, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const far = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateX(-Math.PI / 2), farM); far.position.set(0, lift + 2.65, -1.5); far.userData.__glassDone = true; far.userData.flat = true; far.renderOrder = 2; g.add(far);
  const wp = new THREE.Vector3(), bs = new THREE.Vector2();
  far.onBeforeRender = (renderer, scene, camera) => {
    far.getWorldPosition(wp); renderer.getDrawingBufferSize(bs); const H = bs.y || 900;
    let ppu; if (camera.isOrthographicCamera) ppu = H * (camera.zoom || 1) / ((camera.top - camera.bottom) || 1); else { const dd = camera.position.distanceTo(wp) || 1; ppu = H / (2 * dd * Math.tan((camera.fov || 40) * Math.PI / 360)); }
    const px = sw * ppu * (900 / H), f = Math.max(0, Math.min(1, (560 - px) / 160));
    farM.opacity = f * (far.userData.ok ? 1 : 0);
  };
  g.userData = { tex, dark, frame, panes, far, t0: Number(p.t0) || 0, drawn: '', logo: String(p.logo || ''), name, socket, boot };
  return g;
}
function update(g, p, ch, x) {
  g.userData.drain = Math.max(0, Math.min(1, ch.drain ?? 0));
  for (const pu of g.userData.panes) pu.drain = g.userData.drain;
  const u = g.userData, on = (ch.on ?? 1) > .5, show = Math.max(0, Math.min(1, ch.show ?? 1)), t = u.t0 + x.t;
  const burn = Math.max(0, ch.burn ?? 0), burns = Math.max(0, ch.burns ?? 0), zoom = Math.max(0, Math.min(1, ch.zoom ?? 0)), rule = Math.max(0, Math.min(2, ch.rule ?? 0));
  const boot = Math.max(0, Math.min(1, ch.boot ?? 0)), standby = (ch.standby ?? 0) > .5, solo = (ch.solo ?? 0) > .5, pane = Math.round(ch.pane ?? -1), whole = Math.max(0, Math.min(1, ch.whole ?? 0));
  u.dark.visible = !on; u.frame.visible = (ch.hl || 0) > .5;
  u.far.userData.ok = on && !standby && !solo && !(boot > 0 && boot < 1) && zoom < .01 && whole < .01 && show > .3; u.far.visible = u.far.userData.ok;
  if (!on) return;
  // painted again when what it shows has moved on (its output scrolls a step every frame or so, its fire a step a burn)
  const logo = typeof __asset === 'function' && __asset(u.logo) ? 1 : 0;
  const key = [Math.round(u.drain * 60), Math.round(show * 400), Math.round(t * 30), burn > 0 ? Math.floor(burn) : -1, burns > 0 ? Math.floor(burns) : -1, zoom.toFixed(3), rule.toFixed(2), boot.toFixed(3), +standby, +solo, pane, logo, whole.toFixed(3)].join('|');
  if (key === u.drawn) return;
  u.drawn = key; paint(u.tex.image.getContext('2d'), u, { show, t, burn, burns, zoom, rule, boot, standby, solo, pane, whole }); u.tex.needsUpdate = true;
}
