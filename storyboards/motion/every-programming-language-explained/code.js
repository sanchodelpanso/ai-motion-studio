// A few lines of real source code on an upright editor panel standing on a short foot (die level, 1 unit = 1 µm;
// 150 wide, 8 deep, the panel `height` tall above its foot). A white rounded slab with real thickness and darker grey
// edges, its face turned to +z: a slim grey title bar with three dots and the language's real logo in its right corner,
// a pale grey gutter of line numbers, then the lines in a chunky monospace: names in dark ink, operators in mid grey,
// numbers in muted slate blue, strings in deep gold, comments soft. Optional extras: mark (or redLine, the marked line,
// 0 the first, default the last), fixed (its correct text), output (what running it prints; worked out from simple
// Python when not given). in raises the panel on its foot, then types the lines on; red fades a soft red band in behind
// the marked line with a thin underline; fix wipes the old text back, types the new, and the band turns green and fades;
// run slides a small cream strip down out of a slot under the panel's bottom edge and types the output on it.
const MONO = '"JetBrains Mono", Menlo, Consolas, monospace';
const ADV = .6;                                   // a monospace character's advance, as a share of its size
const SCREEN = .22;
const cl = (v) => Math.max(0, Math.min(1, v));
const num = (v, d) => { const n = Number(v); return v == null || !Number.isFinite(n) ? d : n; };
const rows = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split('\n')).map(l => String(l).replace(/\t/g, '    ').replace(/\s+$/, ''));

// a line's tokens in their quiet ink colours, [[text, colour], …]
function toks(line, py) {
  const out = [];
  const put = (s, col) => { if (!s) return; const last = out[out.length - 1]; if (last && last[1] === col) last[0] += s; else out.push([s, col]); };
  let i = 0;
  while (i < line.length) {
    const c = line[i], rest = line.slice(i);
    if (py ? c === '#' : rest.startsWith('//')) { put(rest, P.inkSoft); break; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < line.length && line[j] !== c) j += line[j] === '\\' ? 2 : 1;
      j = Math.min(line.length, j + 1); put(line.slice(i, j), P.goldDeep); i = j; continue;
    }
    let m = /^\d+(\.\d+)?/.exec(rest);
    if (m) { put(m[0], P.blueDeep); i += m[0].length; continue; }
    m = /^[A-Za-z_]\w*/.exec(rest);
    if (m) { put(m[0], P.ink); i += m[0].length; continue; }
    if (c === ' ') { put(c, out.length ? out[out.length - 1][1] : P.ink); i++; continue; }
    put(c, P.greyDark); i++;
  }
  return out;
}

// a tiny evaluator for simple Python: assignments of arithmetic and print(...)
function calc(src, env) {
  const t = src.match(/\d+\.?\d*|[A-Za-z_]\w*|\/\/|\*\*|"[^"]*"|'[^']*'|\S/g) || [];
  let i = 0;
  const peek = () => t[i], next = () => t[i++];
  const atom = () => {
    const k = next(); if (k == null) throw 0;
    if (k === '(') { const v = sum(); next(); return v; }
    if (k === '-') return -atom();
    if (/^\d/.test(k)) return Number(k);
    if (/^["']/.test(k)) return k.slice(1, -1);
    if (Object.prototype.hasOwnProperty.call(env, k)) return env[k];
    throw 0;
  };
  const pw = () => { const a = atom(); if (peek() === '**') { next(); return a ** pw(); } return a; };
  const prod = () => { let a = pw(); while (['*', '/', '//', '%'].includes(peek())) { const o = next(), b = pw(); a = o === '*' ? a * b : o === '/' ? a / b : o === '//' ? Math.floor(a / b) : a % b; } return a; };
  const sum = () => { let a = prod(); while (peek() === '+' || peek() === '-') { const o = next(), b = prod(); a = o === '+' ? a + b : a - b; } return a; };
  const v = sum(); if (i < t.length) throw 0; return v;
}
function runPy(lines) {
  const env = {}, out = []; let last = null;
  try {
    for (const l of lines) {
      const s = l.trim(); if (!s || s.startsWith('#')) continue;
      let m = /^print\((.*)\)$/.exec(s);
      if (m) { out.push(m[1].trim() ? m[1].split(',').map(a => String(calc(a, env))).join(' ') : ''); continue; }
      m = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(s);
      if (m) { env[m[1]] = calc(m[2], env); last = m[1]; continue; }
      out.push(String(calc(s, env)));
    }
  } catch (e) { return out.length ? out : []; }
  if (!out.length && last) out.push(String(env[last]));
  return out;
}

// a flat print w × d lying on y = 0, its left edge at x = 0, drawn once by the look's surface; its own copy of the
// picture, so reveal can show its left part without touching other nodes
function sheet(w, d, key, draw) {
  const m = surface(w, d, key, draw, 16);
  m.geometry.translate(w / 2, 0, 0);
  const tex = m.material.map.clone(); tex.userData = {}; tex.needsUpdate = true;
  Object.assign(m.material, { map: tex, emissiveMap: tex, emissiveIntensity: SCREEN, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.material.emissive.set('#ffffff'); m.material.needsUpdate = true;
  m.material.userData = { owner: m.uuid, base: 1 };
  m.userData.flat = true; m.renderOrder = 1;
  return m;
}
function reveal(m, f) { const e = cl(f); m.visible = e > 0; m.scale.x = Math.max(1e-4, e); m.material.map.repeat.x = Math.max(1e-4, e); }
function typeLine(chars, lead, cw, d, key, draw) {
  const w = lead + Math.max(1, chars) * cw + .8, m = sheet(w, d, key, draw);
  m.userData.line = { lead, w, cw };
  return m;
}
function show(m, n) { const t = m.userData.line; reveal(m, n < 0 ? 0 : (t.lead + n * t.cw) / t.w); }
function typed(k, text) {
  if (!(k > 0)) return -1;
  const ind = text.length - text.trimStart().length;
  return ind + Math.ceil(cl((k - .2) / .8) * (text.length - ind) - 1e-6);
}
function turns(list) {
  const wt = list.map(t => 3 + t.trim().length), sum = wt.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return wt.map(x => { const a = acc / sum; acc += x; return [a, acc / sum]; });
}
function rrect(c, x, y, w, h, r, top) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  if (top) { c.lineTo(x + w, y + h); c.lineTo(x, y + h); } else { c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); }
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
// characters each in their own column (the type is monospaced, so the columns match the reveal)
function mono(c, text, x, y, cw) { for (let i = 0; i < text.length; i++) if (text[i] !== ' ') c.fillText(text[i], x + (i + .5) * cw, y); }
// a soft see-through plane lying on y = 0 (the band behind a line, its underline)
function tintPlane(w, d, col) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5 }));
  m.material.userData = { owner: m.uuid, base: 0 };
  m.userData.flat = true; m.visible = false;
  return m;
}
function setA(m, a) { const v = cl(a); m.visible = v > .002; m.material.opacity = v; m.material.userData.base = v; }

function build(p) {
  const W = 150, H = Math.max(30, Number(p.height) || 80), T = 4, B = .9, FH = 14, FD = 7;
  const BAR = Math.max(7, Math.min(11, H * .12)), RAD = 5;
  const lines = rows(p.lines), logoId = p.logo || 'logo-python', py = /py/i.test(logoId);
  const mk = Math.round(Number(p.mark ?? p.redLine ?? lines.length - 1));
  const red = lines.length && mk >= 0 && mk < lines.length ? mk : -1;
  const was = red >= 0 ? lines[red] : '';
  const now = red >= 0 && rows(p.fixed).length ? rows(p.fixed)[0] : was;
  let pre = 0;
  if (was === now) pre = was.length - was.trimStart().length;
  else while (pre < was.length && pre < now.length && was[pre] === now[pre]) pre++;
  const fixedLines = lines.map((l, i) => i === red ? now : l);
  const output = (p.output != null ? rows(p.output) : py ? runPy(fixedLines) : []).slice(0, 2);

  // the type: chunky monospace, as large as fits
  const adv = ADV;
  const maxLen = Math.max(8, now.length, ...lines.map(l => l.length));
  const s0 = Math.min(H * .12, (W - 2 * B - 14) / (maxLen * adv + 3.2), (H - BAR - 10) / (Math.max(1, lines.length) * 1.5));
  const s = Math.max(1.5, s0), cw = adv * s, pitch = s * 1.5, GUT = s * 2.4, GAP = s * .7;
  const left = -W / 2 + B, codeX = left + GUT + GAP, top = -H + BAR + s * .55, rowZ = (i) => top + (i + .5) * pitch;

  const g = new THREE.Group(), body = new THREE.Group(), upright = new THREE.Group(), panel = new THREE.Group();

  // the foot: a short light grey plinth
  body.add(rbox(W * .86, FH, FD, P.light, { r: 2, bevel: .7, side: P.grey }));

  // the panel, built lying face up: bottom edge on x at the origin, top edge at z = -H
  panel.add(at(rbox(W, T, H, P.white, { r: RAD, bevel: B, side: P.grey }), 0, 0, -H / 2));
  const FW = W - 2 * B, FDp = H - 2 * B, barD = BAR - B;
  const face = surface(FW, FDp, `code3d-face-${FW}x${FDp}x${GUT.toFixed(2)}x${BAR.toFixed(2)}`, (c, w, d) => {
    rrect(c, 0, 0, w, d, RAD - B); c.fillStyle = P.white; c.fill();
    rrect(c, 0, 0, w, barD, RAD - B, true); c.fillStyle = P.light; c.fill();
    c.fillStyle = P.whiteSide; c.fillRect(0, barD - .35, w, .35);
    c.fillStyle = P.light; c.fillRect(0, barD, GUT, d - barD - (RAD - B));
    c.beginPath(); c.moveTo(0, d - (RAD - B)); c.lineTo(GUT, d - (RAD - B)); c.lineTo(GUT, d); c.lineTo(RAD - B, d); c.quadraticCurveTo(0, d, 0, d - (RAD - B)); c.fill();
    c.fillStyle = P.grey;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(barD * .55 + i * barD * .5, barD / 2, barD * .14, 0, Math.PI * 2); c.fill(); }
  }, 12);
  Object.assign(face.material, { emissiveMap: face.material.map, emissiveIntensity: SCREEN, transparent: false, alphaTest: .5 });
  face.material.emissive.set('#ffffff');
  panel.add(at(face, 0, T + .02, -H / 2));

  // the language's logo, small in the title bar's right corner
  const LD = barD * .78, LW = LD * 3;
  const name = String(logoId).replace(/^logo-/, '');
  const logo = printed(LW, LD, name.charAt(0).toUpperCase() + name.slice(1), { logo: logoId, color: P.greyDark, pad: .06, size: LD * .6 });
  logo.position.set(W / 2 - B - LW / 2 - 1.6, T + .05, -H + B + barD / 2);
  panel.add(logo);

  // the band and underline behind the marked line
  let bandR = null, bandG = null, ulR = null, ulG = null;
  if (red >= 0) {
    const bw = FW - GUT - 2, bx = left + GUT + bw / 2 + 1;
    bandR = at(tintPlane(bw, pitch * .96, P.wrong), bx, T + .035, rowZ(red));
    bandG = at(tintPlane(bw, pitch * .96, P.right), bx, T + .035, rowZ(red));
    bandR.renderOrder = bandG.renderOrder = .5;
    const x0 = Math.min(was.length - was.trimStart().length, now.length - now.trimStart().length);
    const x1 = Math.max(was.length, now.length, x0 + 1), uw = (x1 - x0) * cw, ux = codeX + x0 * cw + uw / 2, uz = rowZ(red) + s * .6;
    ulR = at(tintPlane(uw, Math.max(.35, s * .09), P.wrong), ux, T + .07, uz);
    ulG = at(tintPlane(uw, Math.max(.35, s * .09), P.right), ux, T + .07, uz);
    ulR.renderOrder = ulG.renderOrder = 2;
    panel.add(bandR, bandG, ulR, ulG);
  }

  // the code lines
  const codeLine = (text, n) => typeLine(text.length, GUT + GAP, cw, pitch, `code3d-line-${py ? 'py' : 'x'}-${s.toFixed(3)}-${n}-${text}`, (c, w, d) => {
    c.textBaseline = 'middle';
    c.textAlign = 'right'; c.fillStyle = P.greyDark; c.font = `600 ${s * .78}px ${MONO}`; c.fillText(String(n), GUT - s * .45, d / 2);
    c.textAlign = 'center'; c.font = `700 ${s}px ${MONO}`;
    let col = 0;
    for (const [t, colour] of toks(text, py)) { c.fillStyle = colour; mono(c, t, GUT + GAP + col * cw, d / 2, cw); col += t.length; }
  });
  const win = turns(lines);
  const code = lines.map((text, i) => {
    const mesh = at(codeLine(text, i + 1), left, T + .05, rowZ(i)); panel.add(mesh);
    return { text, mesh, a: win[i][0], b: win[i][1] };
  });
  let fixed = null;
  if (red >= 0) { fixed = at(codeLine(now, red + 1), left, T + .05, rowZ(red)); panel.add(fixed); show(fixed, -1); }

  // the caret, in ink
  const caret = new THREE.Mesh(new THREE.BoxGeometry(Math.max(.5, s * .1), .3, s * 1.15).translate(0, .15, 0), glow(P.ink));
  caret.userData.flat = true; caret.visible = false; panel.add(caret);

  upright.rotation.x = Math.PI / 2; upright.position.set(0, FH, -T / 2); upright.add(panel);
  body.add(upright);

  // the output: a slot lip under the panel's bottom edge and a cream strip hanging from it
  const nOut = Math.max(1, output.length), DS = FH - 1.6, so = Math.min(5.2, (DS - 3) / (nOut * 1.45)), orow = so * 1.45, cwo = adv * so;
  const WS = Math.round(Math.min(W * .6, Math.max(44, so * 1.6 + Math.max(4, ...output.map(t => t.length)) * cwo + 8)));
  body.add(at(rbox(WS + 6, 2.2, 4.2, P.light, { r: .8, bevel: .4, side: P.grey }), 0, FH - 1.1, 3.9));
  const stripG = new THREE.Group();
  stripG.add(at(rbox(WS, DS, 1.2, P.latch, { r: .5, side: P.whiteSide }), 0, -DS, 0));
  stripG.position.set(0, FH - 1.1, 4.4); stripG.visible = false;
  body.add(stripG);
  const otext = new THREE.Group();
  otext.rotation.x = Math.PI / 2; otext.position.set(-WS / 2 + 2.5, FH - 1.1, 5.06);
  const owin = turns(output);
  const out = output.map((text, j) => {
    const mesh = typeLine(text.length, so * 1.5, cwo, orow, `code3d-out-${so.toFixed(3)}-${j}-${text}`, (c, w, d) => {
      if (!j) { c.fillStyle = P.greyDark; c.beginPath(); c.moveTo(so * .15, d / 2 - so * .3); c.lineTo(so * .7, d / 2); c.lineTo(so * .15, d / 2 + so * .3); c.closePath(); c.fill(); }
      c.fillStyle = P.ink; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${so}px ${MONO}`; mono(c, text, so * 1.5, d / 2, cwo);
    });
    otext.add(at(mesh, 0, 0, 1.6 + (j + .5) * orow));
    show(mesh, -1);
    return { text, mesh, a: owin[j][0], b: owin[j][1] };
  });
  otext.visible = false;
  body.add(otext);

  g.add(body);
  g.userData = { body, code, red, was, now, pre, fixed, caret, codeX, cw, rowZ, T, bandR, bandG, ulR, ulG, stripG, otext, out, logo, lastN: lines.length };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, c = ch || {};
  const cin = cl(num(c.in, 0)), red = cl(num(c.red, 0)), fix = u.red >= 0 ? cl(num(c.fix, 0)) : 0, run = cl(num(c.run, 0));

  // run: the cream strip slides down out of the slot, then the output types on (set first, every frame)
  const e = ease(run / .45), on = cin > 0 && run > 0;
  u.stripG.visible = on && e > .001; u.stripG.scale.y = Math.max(.001, e);
  u.otext.visible = on;
  const tt = (run - .5) / .45;
  for (const o of u.out) show(o.mesh, on ? typed(cl((tt - o.a) / ((o.b - o.a) || 1)), o.text) : -1);

  // red: a soft band fades in behind the line, a thin underline under it; fix turns it green, then fades it
  if (u.bandR) {
    const shown = cin > 0 ? cl((cin - .3) / .1) : 0, back = 1 - cl((fix - .4) / .25);
    const mr = ease(red / .7) * back * shown, ul = ease((red - .3) / .7) * back * shown;
    const gr = cl((fix - .4) / .25) * (1 - cl((fix - .82) / .18)) * shown;
    setA(u.bandR, mr * .28); setA(u.ulR, ul * .9);
    setA(u.bandG, gr * .28); setA(u.ulG, gr * .9);
  }

  // in: the panel rises out of the floor on its foot, then its lines type on
  rise(u.body, cin / .36);
  const tk = cin >= 1 ? 1 : (cin - .38) / .62;
  // fix: wipe back to where it goes wrong, then type the correction
  const del = u.was.length - u.pre, ins = u.now.length - u.pre, late = fix >= .42;
  const edit = late ? u.pre + Math.round(cl((fix - .45) / .33) * ins) : u.was.length - Math.round(cl((fix - .05) / .35) * del);
  let caret = null, nRed = -1;
  u.code.forEach((ln, i) => {
    const k = cl((tk - ln.a) / ((ln.b - ln.a) || 1)), mine = i === u.red;
    let n = typed(k, mine && late ? u.now : ln.text);
    if (mine && u.fixed) {
      n = n < 0 ? n : Math.min(n, edit); nRed = n;
      show(late ? u.fixed : ln.mesh, n); show(late ? ln.mesh : u.fixed, -1);
    } else show(ln.mesh, n);
    if (k > 0 && tk < 1) caret = [i, n];
  });
  const t = num(x && x.t, 0);
  if (!caret && tk >= 1 && u.red >= 0 && fix > .03 && fix < .8) caret = [u.red, nRed];
  if (!caret && tk >= 1 && u.lastN > 0 && cin > 0) {
    const i = u.lastN - 1, txt = i === u.red && late ? u.now : u.code[i].text;
    if ((t % 1.2) < .7) caret = [i, txt.length];
  }
  u.caret.visible = !!caret && cin > 0;
  if (caret) u.caret.position.set(u.codeX + Math.max(0, caret[1]) * u.cw + .15, u.T + .06, u.rowZ(caret[0]));

  try { reprint(u.logo); } catch (err) { /* the logo keeps its text until its picture can be drawn */ }
}
