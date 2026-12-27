// Things more than one scene draws: the prompt card, the song's length, token chips in rows, the crowd, the comb.
import { C, g, clamp, lerp, win, E, alpha, at, text, label, tag, card, chip, line, measure, highlight, person, rr, screen, bars, glow, SCR, spectro } from '../kit.js';

export const PROMPT = ['a', '90s', 'grunge', 'lullaby', 'about', 'a', 'robot', 'falling', 'asleep'];
export const SONG = 155.06;                      // the Gemini take's length in seconds ("Under Iron Skies")
export const CHORUS1 = 58.55, CHORUS2 = 125.55;  // where the two excerpts the video plays start in the song
export const CUE1 = 10.739, CUE2 = 670.991;      // when they start on the video's clock (the board's music cues; make-sound.mjs prints them)
// chapter 2's two excerpts, alone in their pauses: one half-second note, and 2.4 s of the chorus
export const NOTE_AT = 92.1, HOOK_AT = 102.539;
// the three audio demos (make-sound.mjs): table 1 alone (3.5 s), table 1 crossfading into all four tables (5 s), static clearing into melody (2 s)
export const DEMO_ROUGH = 216.185, DEMO_FULL = 253.589, DEMO_NOISE = 697.695;

/** Deterministic pseudo-random in [0, 1) for an integer seed. */
export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * The prompt card: nine numbered lines. typed[i] 0..1 = how much of word i shows; nums 0..1 brings the numbers in;
 * hl[i] 0..1 sweeps a yellow marker behind word i. Returns where each line sits, for leaders and fans.
 */
export function promptCard(x, y, w, o = {}) {
  const { lineH = 50, size = 34, typed = PROMPT.map(() => 1), nums = 1, caret = -1, t = 0, hl = [], head = true, notch = true, numSize = Math.max(18, size * .6) } = o;
  const top = head ? 96 : 52, h = lineH * 9 + top + 14;
  card(x, y, w, h, { r: 16 });
  if (head) label('PROMPT', x + 30, y + 46, { size: 20, color: C.INK2 });
  for (let i = 0; i < 9; i++) {
    const ly = y + top + i * lineH;
    alpha(win(nums, i / 9, 1 / 9), () => text(String(i + 1), x + 46, ly + numSize * .36, { size: numSize, fam: 'mono', weight: 500, color: C.LINE, align: 'right' }));
    const word = PROMPT[i], n = Math.round(word.length * clamp(typed[i] ?? 0));
    if ((hl[i] ?? 0) > 0) highlight(x + 62, ly - size * .66, measure(word, size, 600), size * 1.25, hl[i]);
    if (n > 0) text(word.slice(0, n), x + 62, ly + size * .36, { size, weight: 600 });
    if (caret === i && Math.floor(t * 2.4) % 2 === 0) { const cw = n ? measure(word.slice(0, n), size, 600) : 0; g.fillStyle = C.BLUE; g.fillRect(x + 66 + cw, ly - size * .5, 3, size); }
    if (notch) line(x + w - 16, ly, x + w, ly, { color: C.LINE2, lw: 2 });
  }
  return { x, y, w, h, right: x + w, lineY: i => y + top + i * lineH };
}

/** Curved wires from points (x, y[i]) to one point (fx, fy), drawn on as p goes 0→1 (word i starts at i/18 of p). */
export function fan(x, ys, fx, fy, p, o = {}) {
  const { color = C.LINE, lw = 1.8, weights } = o;
  ys.forEach((y, i) => {
    const q = clamp((p - i / 18) / .5); if (q <= 0) return;
    g.beginPath(); g.moveTo(x, y);
    const n = 30; for (let k = 1; k <= n * q; k++) {
      const u = k / n, a = 1 - u;
      const X = a * a * a * x + 3 * a * a * u * (x + (fx - x) * .55) + 3 * a * u * u * (fx - (fx - x) * .35) + u * u * u * fx;
      const Y = a * a * a * y + 3 * a * a * u * y + 3 * a * u * u * fy + u * u * u * fy;
      g.lineTo(X, Y);
    }
    g.lineWidth = weights ? weights[i] : lw; g.strokeStyle = color; g.lineCap = 'round'; g.stroke();
  });
}

/** Chip colours of the four token layers (1 = the broad brushstroke, 4 = the finest), from dark to light. */
export const LAYER = ['#2E4F8C', C.BLUE, C.BLUE_M, C.BLUE_L];
/** A token chip's colour by row and column: the row's layer tone, with a little deterministic variety. */
export const chipTone = (r, c) => { const v = rnd(r * 97 + c * 13); return v < .22 ? LAYER[Math.max(0, r % 4 - 1)] : v > .9 ? LAYER[Math.min(3, r % 4 + 1)] : LAYER[r % 4]; };

/**
 * The crowd of listeners: cols × rows people. state(i) returns { q: 0..1 "?", lit: bool, a: 0..1 }.
 */
export function crowd(x0, y0, cols, rows, dx, dy, size, state) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, st = state(i); if (!st || st.a <= 0) continue;
    alpha(st.a, () => person(x0 + c * dx, y0 + r * dy, size * (st.s ?? 1), { color: st.color ?? '#A3AAB6', q: st.q ?? 0, lit: st.lit }));
  }
}

/**
 * The fingerprint: evenly spaced red spikes between x0 and x1 standing on base y, up to height h, shaped by an
 * envelope; p 0..1 sweeps them in left to right; rise 0..1 grows them.
 */
export function comb(x0, x1, y, h, o = {}) {
  const { step = 14, p = 1, rise = 1, color = C.RED, lw = 2.6, env = u => .55 + .45 * Math.sin(u * Math.PI) } = o;
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath();
  for (let x = x0; x <= x0 + (x1 - x0) * clamp(p); x += step) {
    const u = (x - x0) / (x1 - x0), hh = h * env(u) * clamp(rise);
    g.moveTo(x, y); g.lineTo(x, y - hh);
  }
  g.stroke();
}

/** A numbered marker: a small dark circle with a white figure. */
export function marker(n, x, y, r = 22, fill = C.TAG) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  text(String(n), x, y + r * .4, { size: r * 1.1, weight: 800, color: C.TAG_TX, align: 'center' });
}

/** A ghost of a wave: a faint baseline and pale bars, the place a song will be. */
export function ghostWave(x, y, w, h, a = 1) {
  alpha(a, () => {
    line(x, y, x + w, y, { color: C.LINE2, lw: 2, dash: [6, 8] });
    rr(x, y - h / 2, w, h, 12); g.setLineDash([8, 10]); g.lineWidth = 2; g.strokeStyle = C.LINE2; g.stroke(); g.setLineDash([]);
  });
}

/**
 * The Velvet Sundown's artist page, one object for the opening and its callback (S22). Drawn around (x, y) at scale sc,
 * 1640 × 760 at scale 1. st: name 0..1, climb 0..1 (the monthly-listener line running up to almost 1M), bio 0..1 (the
 * line typing), strike 0..1, stamp (a red tag's words) with ai 0..1, date 0..1, t (the clock: the cover's bars and
 * the line's light keep moving).
 */
export function bandPage(x, y, sc, st = {}) {
  const { name = 1, climb = 1, bio = 1, strike = 0, ai = 0, stamp = 'AI-generated', date = 1, t = 0 } = st;
  at(x, y, sc, () => {
    const W = 1640, H = 760, L = -W / 2 + 40, T = -H / 2 + 40;
    card(-W / 2, -H / 2, W, H, { r: 20 });
    // the cover: a dark sleeve with a sun, and the music moving along its foot
    g.save(); rr(L, T, 300, 300, 12); g.clip();
    g.fillStyle = SCR.BG; g.fillRect(L, T, 300, 300);
    g.beginPath(); g.arc(L + 150, T + 128, 74, 0, Math.PI * 2); g.fillStyle = C.YEL; g.fill();
    for (let k = 0; k < 4; k++) { g.fillStyle = SCR.BG; g.fillRect(L, T + 136 + k * 18, 300, 5 + k * 2); }
    bars(L + 14, T + 292, 272, 96, { at: 62 + t * .5, n: 22, color: SCR.LINE });
    g.restore();
    const X = L + 350;
    label('artist', X, T + 34, { size: 22, color: C.INK2 });
    alpha(name, () => text('The Velvet Sundown', X, T + 112, { size: 84, weight: 700, fam: 'serif' }));
    tag('Spotify', W / 2 - 40, T + 28, { size: 26, align: 'right' });
    alpha(date, () => tag('June 2025', W / 2 - 190, T + 28, { size: 26, align: 'right', fill: C.BLUE_D }));
    // the bio: typed, then struck
    label('bio', X, T + 186, { size: 22, color: C.INK2 });
    const q = '“We Never Use AI.”', n = Math.round(q.length * clamp(bio));
    if (n) text(q.slice(0, n), X, T + 256, { size: 62, weight: 600, fam: 'serif' });
    if (strike > 0) line(X - 12, T + 238, lerp(X - 12, X + measure(q, 62, 600, 'serif') + 12, strike), T + 238, { color: C.RED, lw: 9 });
    // monthly listeners: a line on a dark screen climbing to almost the 1M mark
    const sx = L, sy = T + 340, sw = W - 80, sh = H - 80 - 340;
    screen(sx, sy, sw, sh, { r: 14, grid: 0 });
    const gx = sx + 40, gw = sw - 190, gy = sy + sh - 34, gh = sh - 92;
    for (let k = 1; k <= 4; k++) {
      const yy = gy - gh * k / 4;
      line(gx, yy, gx + gw, yy, { color: k === 4 ? SCR.TXT : SCR.GRID, lw: k === 4 ? 2 : 1.4, dash: k === 4 ? [10, 8] : null });
      text(k === 4 ? '1M' : `${k * 250}k`, gx + gw + 18, yy + 9, { size: k === 4 ? 30 : 22, fam: 'mono', weight: k === 4 ? 700 : 500, color: k === 4 ? '#FFFFFF' : SCR.TXT });
    }
    text('monthly listeners', gx, sy + 36, { size: 24, weight: 600, color: SCR.TXT });
    const f = u => .02 + .94 * (Math.exp(3.4 * u) - 1) / (Math.exp(3.4) - 1) + .012 * Math.sin(u * 37) * u;
    const c = clamp(climb);
    if (c > 0) {
      const N = Math.max(2, Math.round(160 * c));
      g.beginPath(); g.moveTo(gx, gy);
      for (let i = 0; i <= N; i++) { const u = i / N * c; g.lineTo(gx + u * gw, gy - f(u) * gh); }
      g.lineTo(gx + c * gw, gy); g.closePath();
      const gr = g.createLinearGradient(0, gy - gh, 0, gy); gr.addColorStop(0, 'rgba(91,168,255,.5)'); gr.addColorStop(1, 'rgba(91,168,255,.04)');
      g.fillStyle = gr; g.fill();
      glow(SCR.LINE, 18, () => {
        g.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * c; i ? g.lineTo(gx + u * gw, gy - f(u) * gh) : g.moveTo(gx, gy - f(0) * gh); }
        g.lineWidth = 6; g.strokeStyle = SCR.LINE; g.lineJoin = 'round'; g.stroke();
      });
      // the head, and once it has arrived a light that keeps running up the line
      const hx = gx + c * gw, hy = gy - f(c) * gh, pulse = 1 + .25 * Math.sin(t * 5);
      glow(SCR.HOT, 26, () => { g.beginPath(); g.arc(hx, hy, 11 * pulse, 0, Math.PI * 2); g.fillStyle = SCR.HOT; g.fill(); });
      // once it has arrived, rings leave the tip (no dot wandering along the line: that read as a glitch)
      if (c >= 1) { const u = (t * .8) % 1; g.save(); g.globalAlpha *= 1 - u; g.beginPath(); g.arc(hx, hy, 12 + 34 * u, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.stroke(); g.restore(); }
    }
    // the flag
    if (ai > 0) { g.save(); g.translate(L + 150, T + 64); g.rotate(-.08); g.scale(ai, ai); tag(stamp, 0, 0, { size: 34, fill: C.RED }); g.restore(); }
  });
}

/**
 * The hand-over picture between too-far-back (its last frame) and the-codec (its first, which enters as a 'match'):
 * on the dark field, our lullaby's whole spectrogram squeezed between two yellow brackets. p = 0: the strip at full
 * width with the brackets outside it; p = 1: squeezed (the strip is exactly SQ). Both scenes draw this and nothing else
 * at the cut, so the lullaby and its brackets carry across.
 */
export const SQ = { x: 560, y: 350, w: 800, h: 380 };
export function squeezeEnd(p = 1) {
  const x = lerp(140, SQ.x, p), w = lerp(1640, SQ.w, p), { y, h } = SQ;
  spectro(x, y, w, h, 0, SONG);
  g.save(); g.strokeStyle = SCR.HOT; g.lineWidth = 7; g.lineJoin = 'round'; g.shadowColor = SCR.HOT; g.shadowBlur = 14;
  for (const [bx, d] of [[x - 30, 1], [x + w + 30, -1]]) { g.beginPath(); g.moveTo(bx + 40 * d, y - 34); g.lineTo(bx, y - 34); g.lineTo(bx, y + h + 34); g.lineTo(bx + 40 * d, y + h + 34); g.stroke(); }
  g.restore();
}
