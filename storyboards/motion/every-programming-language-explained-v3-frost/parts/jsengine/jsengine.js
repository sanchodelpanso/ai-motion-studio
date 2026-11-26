// Chapter 7's engine at work (scene 29; the creator's comments 1079–1083, 2026-11-25: "we say JS is interpreted but we
// don't explain what it means", "show proper code of some array iteration that is compiled to machine code", "the code
// on the card is not connected to the loop"). One card, the code on its left and the engine on its right, so every step
// on the right is drawn from the line it works on.
// Mode A (mode 0): a loop over the videos. The INTERPRETER reads one line at a time (read: the line it is on; a fraction
// slides between lines), shows that line in its slot and does it; the loop's pass count (pass) sits beside the loop body;
// slow 0 → 1 says it is slow. jitOn 0 → 1 the JIT panel comes up under it; hot 0 → 1 the loop is ringed HOT; jit 0 → 1
// its machine code types in (an arrow from the loop to the listing); fast: each whole step the marker moves one line down
// the listing (the loop now running as machine code), the interpreter's slot dimmed (skipped).
// Mode B (mode 1): the page's handlers on the left, the EVENT LOOP on the right: one runner going round, a queue of tasks
// (SCROLL, TAP, SCROLL; REPLY joins on back). take 0 → 4: how many tasks the runner has taken; the task being run lights
// its own lines on the left (TAP the click handler, SCROLL the scroll handler, REPLY the .then(show)); out 0 → 1 the
// request leaves for the network as the TAP runs, while the runner goes on; back 0 → 1 the REPLY card joins the queue.
const __jeW = 1180, __jeD = 560, __jeCX = 570;
const __jeA = ['let total = 0;', 'for (const v of videos) {', '  total += v.likes;', '}'];
const __jeB = ['likeButton.onclick = () =>', '  fetch("/like").then(show);', 'window.onscroll = () =>', '  draw(feed);'];
const __jeASM = ['loop: ldr  w1, [x0], #4', '      add  w2, w2, w1', '      subs x3, x3, #1', '      b.ne loop'];
const __jeQ = ['SCROLL', 'TAP', 'SCROLL', 'REPLY'];
const __jeK = { INK: P.ink, SOFT: '#5f646b', FAINT: '#8a9098', TILE: '#e4e6ea', CORAL: P.signal, HL: 'rgba(255,106,61,.12)', DARK: '#e3e6ea', GRN: '#2f9e62' };
function __jeC(v) { return Math.max(0, Math.min(1, v)); }
function __jeE(k) { const t = __jeC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
const __jeLY = (i) => 128 + i * 52;
function __jeDraw(c, W, H, s) {
  s = s || {}; const mode = __jeC(s.mode || 0);
  // the tab: the language, as every code card has it
  c.fillStyle = 'rgba(38,40,44,.05)'; rr(c, 0, 0, W, 60, 6); c.fill(); c.fillStyle = 'rgba(38,40,44,.12)'; c.fillRect(0, 59, W, 1.5);
  logo(c, 'javascript-logo', 22, 14, 32, 32); txt(c, 'JAVASCRIPT', 66, 31, 20, { font: 'cond', weight: 800, col: __jeK.INK, base: 'middle', track: .14 });
  txt(c, mode < .5 ? 'THE ENGINE' : 'ONE THREAD', W - 24, 31, 18, { font: 'cond', weight: 800, col: __jeK.SOFT, align: 'right', base: 'middle', track: .16 });
  c.fillStyle = 'rgba(38,40,44,.10)'; c.fillRect(__jeCX, 76, 1.5, H - 96);
  // the code, A or B: a change of mode slides the old lines out below and the new in from above, each in its own row
  const code = (lines, al) => { if (al <= .01) return; c.save(); c.globalAlpha = al; lines.forEach((ln, i) => txt(c, ln, 28, __jeLY(i) + 1, 22, { font: 'mono', weight: 500, col: __jeK.INK, base: 'middle' })); c.restore(); };
  // the line(s) being worked on: a soft coral band with a coral bar at its left
  const band = (i0, i1, a) => { if (a <= .01) return; c.save(); c.globalAlpha = a; c.fillStyle = __jeK.HL; rr(c, 12, __jeLY(i0) - 22, __jeCX - 24, __jeLY(i1) - __jeLY(i0) + 44, 6); c.fill(); c.fillStyle = __jeK.CORAL; rr(c, 12, __jeLY(i0) - 22, 5, __jeLY(i1) - __jeLY(i0) + 44, 2.5); c.fill(); c.restore(); };
  if (mode < .999) {
    const a = 1 - mode, rd = s.read ?? -1;
    if (rd >= 0) { const i = Math.floor(rd), f = rd - i, y = __jeLY(i) + (f > 0 ? (__jeLY(Math.min(3, i + 1)) - __jeLY(i)) * __jeE(f) : 0); c.save(); c.globalAlpha = a * (1 - .7 * __jeC(s.fast || 0)); c.fillStyle = __jeK.HL; rr(c, 12, y - 22, __jeCX - 24, 44, 6); c.fill(); c.fillStyle = __jeK.CORAL; rr(c, 12, y - 22, 5, 44, 2.5); c.fill(); c.restore(); }
    code(__jeA, a);
    // the loop's passes, beside its body
    const ps = Math.round(s.pass || 0); if (ps > 0) { c.save(); c.globalAlpha = a; txt(c, '×' + ps.toLocaleString('en-US'), __jeCX - 22, __jeLY(2) + 1, 34, { font: 'cond', weight: 800, col: __jeK.CORAL, align: 'right', base: 'middle' }); c.restore(); }
    // HOT: the loop ringed, its tag on the ring
    const hot = __jeC(s.hot || 0); if (hot > .01) { c.save(); c.globalAlpha = a * hot; c.strokeStyle = __jeK.CORAL; c.lineWidth = 2.4; rr(c, 8, __jeLY(1) - 26, __jeCX - 16, __jeLY(3) - __jeLY(1) + 52, 8); c.stroke();
      c.fillStyle = __jeK.CORAL; rr(c, __jeCX - 92, __jeLY(1) - 40, 72, 26, 6); c.fill(); txt(c, 'HOT', __jeCX - 56, __jeLY(1) - 26, 15, { font: 'cond', weight: 800, col: '#ffffff', align: 'center', base: 'middle', track: .16 }); c.restore(); }
    // the INTERPRETER: its name, what it does, the line it is reading now
    c.save(); c.globalAlpha = a; const X = __jeCX + 30;
    txt(c, 'INTERPRETER', X, 100, 30, { font: 'cond', weight: 800, col: __jeK.INK, base: 'middle', track: .04 });
    txt(c, 'reads one line, works out what it means, does it', X, 132, 21, { font: 'cond', weight: 500, col: __jeK.SOFT, base: 'middle', track: .02 });
    const fz = __jeC(s.fast || 0); c.fillStyle = __jeK.TILE; rr(c, X, 150, W - X - 24, 72, 8); c.fill(); c.strokeStyle = 'rgba(38,40,44,.18)'; c.lineWidth = 1.5; rr(c, X, 150, W - X - 24, 72, 8); c.stroke();
    txt(c, fz > .5 ? 'SKIPPED: THE LOOP RUNS AS MACHINE CODE' : 'READING NOW', X + 16, 170, 15, { font: 'cond', weight: 800, col: __jeK.SOFT, base: 'middle', track: .14 });
    if (rd >= 0 && fz < .5) { const i = Math.round(rd); txt(c, __jeA[Math.max(0, Math.min(3, i))].trim(), X + 16, 200, 21, { font: 'mono', weight: 600, col: __jeK.INK, base: 'middle', max: W - X - 60 }); }
    // the arrow from the line being read to the slot
    if (rd >= 0 && fz < .5) { const y = __jeLY(Math.round(rd)); c.strokeStyle = __jeK.CORAL; c.fillStyle = __jeK.CORAL; c.lineWidth = 2; c.beginPath(); c.moveTo(__jeCX - 8, y); c.lineTo(__jeCX + 10, y); c.lineTo(__jeCX + 10, 186); c.lineTo(X - 8, 186); c.stroke(); c.beginPath(); c.moveTo(X - 2, 186); c.lineTo(X - 10, 181); c.lineTo(X - 10, 191); c.fill(); }
    const sl = __jeC(s.slow || 0); if (sl > .01) { c.globalAlpha = a * sl; txt(c, 'SLOW: every pass reads every line again', X, 248, 21, { font: 'cond', weight: 800, col: __jeK.CORAL, base: 'middle', track: .04 }); }
    c.restore();
    // the JIT: its name, what it does, the machine code it writes for the loop
    const jo = __jeC(s.jitOn || 0); if (jo > .01) { c.save(); c.globalAlpha = a * jo;
      c.fillStyle = 'rgba(38,40,44,.10)'; c.fillRect(X, 274, W - X - 24, 1.5);
      const w1 = txt(c, 'JIT', X, 306, 30, { font: 'cond', weight: 800, col: __jeK.INK, base: 'middle', track: .04 });
      txt(c, '·  JUST-IN-TIME COMPILER', X + w1 + 10, 307, 19, { font: 'cond', weight: 700, col: __jeK.SOFT, base: 'middle', track: .1 });
      txt(c, 'turns code that runs over and over into machine code', X, 338, 21, { font: 'cond', weight: 500, col: __jeK.SOFT, base: 'middle', track: .02 });
      c.fillStyle = __jeK.DARK; rr(c, X, 356, W - X - 24, 172, 8); c.fill();
      const jk = __jeC(s.jit || 0), n = __jeASM.join('').length; let shown = Math.round(jk * n);
      __jeASM.forEach((ln, i) => { const k = Math.min(ln.length, shown); shown -= ln.length; if (k <= 0) return; asmTxt(c, ln.slice(0, k), X + 30, 392 + i * 38, 20, { weight: 600, light: true, base: 'middle' }); });
      if (jk < .01) txt(c, 'machine code for this chip, written here', X + 30, 442, 20, { font: 'cond', weight: 600, col: '#a3a8ae', base: 'middle', track: .06 });
      const fs = s.fast || 0; if (fs > .01 && jk > .99) { const r = Math.floor(fs) % 4; c.fillStyle = __jeK.CORAL; rr(c, X + 12, 392 + r * 38 - 13, 6, 26, 3); c.fill(); }
      // the arrow from the hot loop to the listing
      if (jk > .01) { c.strokeStyle = __jeK.CORAL; c.fillStyle = __jeK.CORAL; c.lineWidth = 2.2; const y0 = __jeLY(3) + 30; c.beginPath(); c.moveTo(__jeCX * .5, y0); c.lineTo(__jeCX * .5, 440); c.lineTo(X - 10, 440); c.stroke(); c.beginPath(); c.moveTo(X - 2, 440); c.lineTo(X - 11, 434); c.lineTo(X - 11, 446); c.fill();
        txt(c, 'compiled once', __jeCX * .5 + 14, 422, 20, { font: 'cond', weight: 700, col: __jeK.CORAL, base: 'middle', track: .06 }); }
      c.restore(); }
  }
  if (mode > .001) {
    const a = mode, tk = Math.max(0, Math.min(4, s.take || 0)), cur = tk > .02 && tk < 4.5 ? Math.floor(tk - .02) : -1, curK = tk - Math.floor(tk), runK = cur >= 0 ? (curK < .02 ? 1 : __jeC(curK * 3)) : 0;
    // the code's lines for the task being run now: TAP the click handler, SCROLL the scroll handler, REPLY its .then(show)
    const task = cur >= 0 ? __jeQ[cur] : '';
    if (task === 'TAP') band(0, 1, a * runK); else if (task === 'SCROLL') band(2, 3, a * runK);
    else if (task === 'REPLY') { c.save(); c.globalAlpha = a * runK; c.fillStyle = 'rgba(47,158,98,.14)'; const x0 = 28 + 17 * 13.2, w = 11 * 13.2; rr(c, x0 - 4, __jeLY(1) - 18, w + 8, 36, 6); c.fill(); c.strokeStyle = __jeK.GRN; c.lineWidth = 2; rr(c, x0 - 4, __jeLY(1) - 18, w + 8, 36, 6); c.stroke(); c.restore(); }
    code(__jeB, a);
    c.save(); c.globalAlpha = a; const X = __jeCX + 30;
    txt(c, 'EVENT LOOP', X, 100, 30, { font: 'cond', weight: 800, col: __jeK.INK, base: 'middle', track: .04 });
    txt(c, 'one runner, one task at a time, never waiting', X, 132, 21, { font: 'cond', weight: 500, col: __jeK.SOFT, base: 'middle', track: .02 });
    // the runner's loop: a ring with the runner going round; the task it runs written in its middle
    const cx = X + 96, cy = 318, R = 80, T = s.t || 0;
    c.strokeStyle = '#aeb4bc'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke(); /* (frosted) the loop a light grey track, the runner the orange dot */
    const ang = T * 2.6 - Math.PI / 2; c.fillStyle = __jeK.CORAL; c.beginPath(); c.arc(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R, 11, 0, Math.PI * 2); c.fill();
    txt(c, 'ONE RUNNER', cx, cy + R + 30, 17, { font: 'cond', weight: 800, col: __jeK.SOFT, align: 'center', base: 'middle', track: .16 });
    if (task) { c.save(); c.globalAlpha = runK; txt(c, task, cx, cy + 2, 24, { font: 'cond', weight: 800, col: task === 'REPLY' ? __jeK.GRN : __jeK.INK, align: 'center', base: 'middle', track: .08 }); c.restore(); }
    // the queue: the tasks waiting, front first, moving up as one is taken; REPLY joins the end on back
    const bk = __jeC(s.back || 0), qx = X + 200, qy = 286, qw = 92, qg = 10, SX = W - 150, SY = 158;
    __jeQ.forEach((q, i) => { if (q === 'REPLY' && bk <= .01) return; const pos = i - tk; if (pos <= -1) return;
      const k = pos < 0 ? 1 + pos : 1, eb = __jeE(bk); let x = qx + Math.max(0, pos) * (qw + qg) - (pos < 0 ? (1 - k) * 60 : 0), y = qy;
      if (q === 'REPLY' && bk < .999) { x = SX + 6 + (x - SX - 6) * eb; y = SY + 20 + (qy - SY - 20) * eb - 70 * Math.sin(Math.PI * eb); }
      c.save(); c.globalAlpha = (pos < 0 ? k : 1);
      c.fillStyle = q === 'REPLY' ? '#d3ebdc' : __jeK.TILE; /* (comment 1115) the TAP tile neutral, its coral outline and word mark it: the pale peach read as yellow */ rr(c, x, y, qw, 64, 8); c.fill(); c.strokeStyle = q === 'REPLY' ? 'rgba(47,158,98,.6)' : q === 'TAP' ? 'rgba(255,106,61,.6)' : 'rgba(38,40,44,.28)'; c.lineWidth = 2; rr(c, x, y, qw, 64, 8); c.stroke();
      txt(c, q, x + qw / 2, y + 33, 17, { font: 'cond', weight: 800, col: q === 'REPLY' ? __jeK.GRN : q === 'TAP' ? __jeK.CORAL : __jeK.INK, align: 'center', base: 'middle', track: .08 }); c.restore(); });
    txt(c, 'WAITING TASKS', qx, qy - 20, 17, { font: 'cond', weight: 800, col: __jeK.SOFT, base: 'middle', track: .16 });
    // the request out to the network while the runner goes on, and its reply coming back
    // (review) the request has somewhere to go: the SERVER, top right; it waits there while the runner goes on, the reply
    // comes back from it into the queue
    const out = __jeC(s.out || 0);
    c.fillStyle = __jeK.DARK; rr(c, SX, SY, 126, 64, 8); c.fill(); c.strokeStyle = 'rgba(38,40,44,.3)'; c.lineWidth = 2; rr(c, SX, SY, 126, 64, 8); c.stroke(); txt(c, 'SERVER', SX + 63, SY + 33, 17, { font: 'cond', weight: 800, col: '#2b2e33', align: 'center', base: 'middle', track: .14 });
    if (out > .01) { const eo = __jeE(out), ox = (cx + 40) + (SX + 63 - cx - 40) * eo, oy = (cy - R) + (SY + 32 - cy + R) * eo - 60 * Math.sin(Math.PI * eo), wait = out > .999 && bk < .01;
      c.save(); c.globalAlpha = out > .999 ? (bk > .01 ? 0 : 1) : 1; c.fillStyle = __jeK.CORAL; rr(c, ox - 58, oy - 17, 116, 34, 8); c.fill(); txt(c, 'POST /like', ox, oy + 1, 16, { font: 'mono', weight: 700, col: '#ffffff', align: 'center', base: 'middle' }); c.restore();
      if (wait || out > .5) { c.save(); c.globalAlpha = __jeC((out - .5) * 3) * (1 - bk); /* (review 2026-11-25) two short lines under the SERVER, clear of WAITING TASKS */ txt(c, 'the like is in flight:', SX + 126, SY + 84, 17, { font: 'cond', weight: 800, col: __jeK.CORAL, align: 'right', base: 'middle', track: .04 }); txt(c, 'the runner goes on', SX + 126, SY + 104, 17, { font: 'cond', weight: 800, col: __jeK.CORAL, align: 'right', base: 'middle', track: .04 }); c.restore(); } }
    c.restore();
  }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const cd = card(__jeW, __jeD, __jeDraw, { t: 1.6, col: P.card, side: P.cardSide, r: 8, ppu: 3, state: {} });
  U.body = cd; g.add(cd); U.print = cd.userData.print; U.print.castShadow = false;
  g.traverse(o => { if (o.isMesh && o !== U.print) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, on = __jeE(ch.on ?? 1); g.visible = on > .002; U.body.scale.setScalar(Math.max(.001, .9 + .1 * on)); U.body.visible = on > .002;
  const q = (v, n) => Math.round(v * n) / n, mode = q(__jeC(ch.mode ?? 0), 30);
  reink(U.print, { mode, read: q(ch.read ?? -1, 30), pass: Math.round(ch.pass ?? 0), slow: q(__jeC(ch.slow ?? 0), 20), jitOn: q(__jeC(ch.jitOn ?? 0), 20), hot: q(__jeC(ch.hot ?? 0), 20), jit: q(__jeC(ch.jit ?? 0), 60), fast: q(ch.fast ?? 0, 4),
    take: q(ch.take ?? 0, 30), back: q(__jeC(ch.back ?? 0), 30), out: q(__jeC(ch.out ?? 0), 40), t: mode > .001 ? q(x?.t ?? 0, 24) : 0 });
}
