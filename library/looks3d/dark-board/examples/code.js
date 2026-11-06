// A few lines of real source code on a flat editor panel standing on a small easel (board level, 1 unit = 1 mm; about
// 120 wide, 70 deep and 86 tall, 80 deep with its output out; the easel's footprint centred on the origin). A white
// rounded slab tilted back from upright (tilt, degrees from vertical, default 30) and turned to face the camera (face,
// yaw in degrees: give it the camera's orbit yaw), resting on the tray of a light grey A-frame easel, its two legs
// splayed below the tray and meeting at a knob above the panel, a back leg behind. Its face is a screen, printed with
// a light grey title bar, three small dots and a tab with the file's name (file, like "main.c": its ending picks the
// keywords), then the lines (lines: one string a line) in monospace ink, numbered in the gutter, keywords in blue,
// strings in deep gold, comments in soft ink. redLine is the wrong line (0 the first), fixed that line corrected,
// output what running it prints (one or two lines). in raises the easel and the panel, then types the lines on in
// order, an orange caret at the head; red draws a red squiggle under the wrong line and pops a red marker in its
// gutter; fix types the correction over it (back to where it goes wrong, then the rest), the squiggle clears and the
// marker turns green; run slides a dark output strip out of the tray, like a drawer, and types the output on it.
const MONO = '"JetBrains Mono", Menlo, monospace';
// the face is a screen: it gives a little light of its own, so it reads white though it faces away from the sun
const SCREEN = .22;
// keywords by language, picked by the file's ending (anything else reads as C)
const KEYWORDS = {
  c: 'auto bool break case char const continue default define do double else enum extern false float for if include inline int long NULL return short signed sizeof static struct switch true typedef union unsigned void while',
  py: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield',
  js: 'async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield',
  rs: 'as break const continue crate else enum false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
  go: 'break case chan const continue default defer else fallthrough false for func go goto if import interface map nil package range return select struct switch true type var',
};
const ENDINGS = { c: 'c', h: 'c', cc: 'c', cpp: 'c', hpp: 'c', py: 'py', js: 'js', mjs: 'js', jsx: 'js', ts: 'js', tsx: 'js', rs: 'rs', go: 'go' };
const KW = Object.fromEntries(Object.entries(KEYWORDS).map(([k, v]) => [k, new Set(v.split(' '))]));
const cl = (v) => Math.max(0, Math.min(1, v));
// lines from a list or a string with line breaks: tabs as four spaces, no trailing blanks
const rows = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split('\n')).map(l => String(l).replace(/\t/g, '    ').replace(/\s+$/, ''));

// a line's words in their colours, [[text, colour], …]: keywords blue, strings deep gold, comments soft ink, the rest
// ink ('#' starts a comment in Python and a directive in C, whose <header> reads as a string)
function words(line, lang) {
  const out = [], kw = KW[lang] || KW.c, py = lang === 'py';
  const put = (s, col) => { const last = out[out.length - 1]; if (!s) return; if (last && last[1] === col) last[0] += s; else out.push([s, col]); };
  let i = 0;
  const dir = !py && /^\s*#\s*\w+/.exec(line);
  if (dir) { put(dir[0], P.blue); i = dir[0].length; const h = /^(\s*)(<[^>]*>)/.exec(line.slice(i)); if (h) { put(h[1], P.ink); put(h[2], P.goldDeep); i += h[0].length; } }
  while (i < line.length) {
    const c = line[i], rest = line.slice(i);
    if (py ? c === '#' : rest.startsWith('//')) { put(rest, P.inkSoft); break; }
    if (!py && rest.startsWith('/*')) { const e = line.indexOf('*/', i + 2), j = e < 0 ? line.length : e + 2; put(line.slice(i, j), P.inkSoft); i = j; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < line.length && line[j] !== c) j += line[j] === '\\' ? 2 : 1;
      j = Math.min(line.length, j + 1); put(line.slice(i, j), P.goldDeep); i = j; continue;
    }
    const w = /^[A-Za-z_]\w*/.exec(rest);
    if (w) { put(w[0], kw.has(w[0]) ? P.blue : P.ink); i += w[0].length; continue; }
    put(c, P.ink); i++;
  }
  return out;
}

// sheet(w, d, draw): a flat print on the screen, w × d lying on y = 0, its left edge at x = 0, drawn once into a canvas
// of its own; reveal(mesh, f) shows its left part f (0..1) without drawing again, as typing shows a line
function sheet(w, d, draw) {
  const k = Math.min(16, 2048 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const c = cv.getContext('2d'); c.scale(k, k); draw(c, w, d);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(w / 2, 0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: SCREEN, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.material.userData = { owner: m.uuid, base: 1 };
  m.userData.flat = true;
  m.renderOrder = 1;                               // after the face it lies on, even while the node fades
  return m;
}
function reveal(m, f) {
  const e = cl(f);
  m.visible = e > 0; m.scale.x = Math.max(1e-4, e); m.material.map.repeat.x = Math.max(1e-4, e);
}
// a line of type (code with its number, or output) as a sheet: lead units before its first character, then its
// characters each in a column cw wide (the font is monospaced), so show(mesh, n) reveals whole characters (n -1
// hides it, 0 shows only what leads)
function typeLine(chars, lead, cw, d, draw) {
  const w = lead + Math.max(1, chars) * cw + .6, m = sheet(w, d, draw);
  m.userData.line = { lead, w, cw };
  return m;
}
function show(m, n) { const t = m.userData.line; reveal(m, n < 0 ? 0 : (t.lead + n * t.cw) / t.w); }
// how much of a line is typed at k (0..1 of its turn): -1 before it starts, its indent at once, then a character at a time
function typed(k, text) {
  if (k <= 0) return -1;
  const ind = text.length - text.trimStart().length;
  return ind + Math.ceil(cl((k - .2) / .8) * (text.length - ind) - 1e-6);
}
// each line's turn of 0..1, by its length (a blank line a short pause)
function turns(list) {
  const wt = list.map(t => 3 + t.trim().length), sum = wt.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return wt.map(x => { const a = acc / sum; acc += x; return [a, acc / sum]; });
}
// a rounded rectangle's path (top: only its top corners rounded)
function rrect(c, x, y, w, h, r, top) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  if (top) { c.lineTo(x + w, y + h); c.lineTo(x, y + h); } else { c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); }
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
// a gutter marker size across: a red tile with a white cross, or a green one with a white tick
function marker(col, tick, size) {
  const g = new THREE.Group(), h = size * .24;
  g.add(rbox(size, h, size, col, { r: size * .3, bevel: h * .3 }));
  const mark = surface(size * .78, size * .78, tick ? 'code-tick' : 'code-cross', (c, w, d) => {
    c.strokeStyle = P.print; c.lineWidth = w * .17; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (tick) { c.moveTo(w * .2, d * .54); c.lineTo(w * .42, d * .75); c.lineTo(w * .8, d * .28); }
    else { c.moveTo(w * .28, d * .28); c.lineTo(w * .72, d * .72); c.moveTo(w * .72, d * .28); c.lineTo(w * .28, d * .72); }
    c.stroke();
  }, 64);
  mark.position.y = h + .02; g.add(mark);
  return g;
}
// a slim part from a to b ([x, y, z]), t thick, its broad faces turned to n (a leg of the easel)
function strut(a, b, t, n) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length();
  dir.normalize();
  const x = new THREE.Vector3().crossVectors(dir, n).normalize(), z = new THREE.Vector3().crossVectors(x, dir);
  const m = rbox(t, len, t, P.grey, { r: t * .3, bevel: t * .18 });
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z));
  m.position.set(a[0], a[1], a[2]);
  return m;
}

function build(p) {
  const W = p.w || 112, H = p.h || 74, T = 3.2, B = .8, BAR = 9.5, GUT = 12, GAP = 2.4, TY = 7, TH = 5, LT = 3.4;
  const tilt = Math.max(0, Math.min(55, Number(p.tilt ?? 30))) * Math.PI / 180, st = Math.cos(tilt), ct = Math.sin(tilt);
  const lines = rows(p.lines), file = String(p.file || 'main.c'), lang = ENDINGS[file.split('.').pop().toLowerCase()] || 'c';
  const rl = Math.round(Number(p.redLine ?? -1)), red = rl >= 0 && rl < lines.length ? rl : -1;
  const was = red >= 0 ? lines[red] : '', now = red >= 0 && rows(p.fixed).length ? rows(p.fixed)[0] : was;
  let pre = 0;
  while (pre < was.length && pre < now.length && was[pre] === now[pre]) pre++;
  const output = rows(p.output).slice(0, 2);
  // the type: JetBrains Mono as large as fits (4.2 at most), every character the same width
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `500 100px ${MONO}`;
  const adv = probe.measureText('0000000000').width / 1000;
  const left = -W / 2 + B + 3, top = -H + BAR + 3.6, fitW = W - 2 * B - 7 - GUT - GAP, fitH = H - BAR - 8.6;
  const s = Math.min(4.2, fitW / (Math.max(10, now.length, ...lines.map(l => l.length)) * adv), fitH / (Math.max(1, lines.length) * 1.42));
  const cw = adv * s, pitch = s * 1.42, codeX = left + GUT + GAP, rowZ = (i) => top + (i + .5) * pitch;
  const g = new THREE.Group(), body = new THREE.Group(), stand = new THREE.Group(), lift = new THREE.Group(), tilted = new THREE.Group(), panel = new THREE.Group();

  // the panel, built lying face up: its bottom edge along x at the origin, its top edge at z = -H
  panel.add(at(rbox(W, T, H, P.white, { r: 5, bevel: B, side: P.whiteSide }), 0, 0, -H / 2));
  // its face, printed once: the white window, the light grey title bar, three dots and the file's tab
  const FW = W - 2 * B, FD = H - 2 * B, barD = BAR - B, tabW = Math.max(18, file.length * 3.1 * adv + 9), tabD = barD - 1.8;
  const face = surface(FW, FD, `code-face-${FW}x${FD}-${file}`, (c, w, d) => {
    rrect(c, 0, 0, w, d, 5 - B); c.fillStyle = P.white; c.fill();
    rrect(c, 0, 0, w, barD, 5 - B, true); c.fillStyle = P.light; c.fill();
    c.fillStyle = P.grey;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(4.4 + i * 3.6, barD / 2, 1.05, 0, Math.PI * 2); c.fill(); }
    rrect(c, 16, barD - tabD, tabW, tabD, 1.6, true); c.fillStyle = P.white; c.fill();
    c.fillStyle = P.ink; c.font = `500 3.1px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(file, 16 + tabW / 2, barD - tabD / 2 + .15);
  }, 16);
  // (lit a little from inside, and solid, its rounded corners cut, so the lines' sheets always draw over it)
  Object.assign(face.material, { emissiveMap: face.material.map, emissiveIntensity: SCREEN, transparent: false, alphaTest: .5 });
  face.material.emissive.set('#ffffff');
  panel.add(at(face, 0, T + .02, -H / 2));
  // the code: each line its number and its words, typed on by revealing it a character at a time
  const codeLine = (text, num) => typeLine(text.length, GUT + GAP, cw, pitch, (c, w, d) => {
    c.textBaseline = 'middle';
    c.textAlign = 'right'; c.fillStyle = P.grey; c.font = `500 ${s * .8}px ${MONO}`; c.fillText(String(num), GUT - .8, d / 2);
    c.textAlign = 'left'; c.font = `500 ${s}px ${MONO}`;
    let col = 0;
    for (const [t, colour] of words(text, lang)) { c.fillStyle = colour; c.fillText(t, GUT + GAP + col * cw, d / 2); col += t.length; }
  });
  const win = turns(lines), code = lines.map((text, i) => {
    const mesh = at(codeLine(text, i + 1), left, T + .04, rowZ(i)); panel.add(mesh);
    return { text, mesh, a: win[i][0], b: win[i][1] };
  });
  // the wrong line: its correction (in the same place), a red squiggle under its words, the two markers in its gutter
  let fixed = null, squig = null, wrong = null, right = null, x0 = 0, x1 = 0;
  if (red >= 0) {
    fixed = at(codeLine(now, red + 1), left, T + .04, rowZ(red)); panel.add(fixed);
    x0 = was.length - was.trimStart().length; x1 = was.length;
    if (x1 > x0) {
      const d = s * .42;
      squig = at(sheet((x1 - x0) * cw, d, (c, w) => {
        const n = Math.max(2, Math.round(w / (d * 1.15))), step = w / n;
        c.strokeStyle = P.wrong; c.lineWidth = d * .26; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, d / 2);
        for (let i = 0; i < n; i++) c.quadraticCurveTo((i + .5) * step, i % 2 ? d * .92 : d * .08, (i + 1) * step, d / 2);
        c.stroke();
      }), codeX + x0 * cw, T + .06, rowZ(red) + s * .62);
      panel.add(squig);
    }
    const size = Math.min(4, pitch * .7);
    wrong = at(marker(P.wrong, false, size), left + size / 2 + .4, T, rowZ(red));
    right = at(marker(P.right, true, size), left + size / 2 + .4, T, rowZ(red));
    panel.add(wrong, right);
  }
  // the caret: what is being typed now
  const caret = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, s * 1.2).translate(0, .15, 0), glow(P.signal));
  caret.userData.flat = true; panel.add(caret);
  tilted.rotation.x = Math.PI / 2 - tilt; tilted.add(panel);

  // the easel, worked out from the tilt, in the stand's own frame (the tray's front at z = 0): the panel stands on the
  // tray behind its lip, going up its face along (y, z) = (st, -ct), its face turned to (ct, st); the legs run in a
  // plane just behind it, from the paper (splayed below the tray) to a knob above its top; the back leg hangs from the knob
  const top0 = TY + TH, zp = -2.2 - .3 - T * st, o = LT / 2 + .1, ly = top0 - o * ct, lz = zp - o * st;
  const s0 = -ly / st, sA = H + 10, ay = ly + sA * st, az = lz - sA * ct, fz = lz - s0 * ct;
  const bz = az - ay * Math.tan(12 * Math.PI / 180), n = new THREE.Vector3(0, ct, st);
  for (const sx of [-1, 1]) stand.add(strut([sx * (W / 2 - 4), 0, fz], [sx * 1.6, ay, az], LT, n));
  const knob = at(rbox(8, 5, LT + 1, P.grey, { r: 1.6, bevel: .7 }), 0, ay - 2.5 * st, az + 2.5 * ct);
  knob.rotation.x = -tilt; stand.add(knob);
  stand.add(strut([0, 0, bz], [0, ay - (o + 1) * ct, az - (o + 1) * st], LT, n));
  // the tray and its lip, and the output strip: a dark drawer in the tray, its front flush with the tray's until it runs
  const so = 6.2, row = so * 1.45, cwo = adv * so, DS = Math.max(12, 5 + output.length * row), DT = DS + 2.6;
  const WS = Math.round(Math.min(W * .62, Math.max(40, so * 1.3 + Math.max(0, ...output.map(t => t.length)) * cwo + 9)));
  stand.add(at(rbox(W + 2, TH, DT, P.light, { r: 2, bevel: .6, side: P.grey }), 0, TY, -DT / 2));
  stand.add(at(rbox(W + 2, 1.8, 2.2, P.light, { r: .7, bevel: .3, side: P.grey }), 0, top0, -1.1));
  const strip = new THREE.Group(), owin = turns(output);
  strip.add(rbox(WS, 2.2, DS, P.board, { r: 1.8, bevel: .5, side: P.boardSide }));
  const out = output.map((text, j) => {
    // a small grey run mark before the first line, then the words in the paper's white
    const mesh = typeLine(text.length, so * 1.3, cwo, row, (c, w, d) => {
      if (!j) { c.fillStyle = P.grey; c.beginPath(); c.moveTo(so * .14, d / 2 - so * .3); c.lineTo(so * .64, d / 2); c.lineTo(so * .14, d / 2 + so * .3); c.closePath(); c.fill(); }
      c.fillStyle = P.print; c.textBaseline = 'middle'; c.font = `500 ${so}px ${MONO}`; c.fillText(text, so * 1.3, d / 2);
    });
    strip.add(at(mesh, -WS / 2 + 3.5, 2.23, (j - (output.length - 1) / 2) * row));
    return { text, mesh, a: owin[j][0], b: owin[j][1] };
  });
  const zIn = .15 - DS / 2;
  strip.position.set(0, TY + 1.2, zIn); stand.add(strip);
  lift.position.set(0, top0, zp); lift.add(tilted); stand.add(lift);
  stand.position.z = -bz / 2;                     // the easel's footprint centred on the origin
  body.rotation.y = (Number(p.face) || 0) * Math.PI / 180;
  body.add(stand); g.add(body);
  g.userData = { stand, panel, code, red, was, now, pre, fixed, squig, wrong, right, x0, x1, caret, codeX, cw, rowZ, T, strip, out, zIn, travel: DS - 2.2 };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, cin = ch.in ?? 0, red = ch.red ?? 0, fix = u.red >= 0 ? ch.fix ?? 0 : 0, run = ch.run ?? 0;
  // in: the easel rises out of the paper, then the panel rises up its face from the tray
  rise(u.stand, cin / .24);
  const up = ease((cin - .1) / .24);
  u.panel.visible = up > .001; u.panel.scale.z = Math.max(.001, up);
  // in: the lines type on in order at an even pace, each line's number first, the caret at the head
  const tk = cin >= 1 ? 1 : (cin - .34) / .66;
  // fix: back to where the line goes wrong, then the rest of the correction, a character at a time (.05 to .74)
  const del = u.was.length - u.pre, ins = u.now.length - u.pre, flip = .05 + .69 * del / Math.max(1, del + ins), late = fix >= flip && fix > .05;
  const edit = late ? u.pre + Math.round(cl((fix - flip) / (.74 - flip || 1)) * ins) : u.was.length - Math.round(cl((fix - .05) / (flip - .05 || 1)) * del);
  let caret = null, nRed = -1;
  u.code.forEach((ln, i) => {
    const k = cl((tk - ln.a) / (ln.b - ln.a)), mine = i === u.red;
    let n = typed(k, mine && late ? u.now : ln.text);
    if (mine) { n = Math.min(n, edit); nRed = n; show(late ? u.fixed : ln.mesh, n); show(late ? ln.mesh : u.fixed, -1); }
    else show(ln.mesh, n);
    if (k > 0 && tk < 1) caret = [i, n];
  });
  if (!caret && tk >= 1 && u.red >= 0 && fix > .03 && fix < .8) caret = [u.red, nRed];
  u.caret.visible = !!caret;
  if (caret) u.caret.position.set(u.codeX + caret[1] * u.cw - .3, u.T, u.rowZ(caret[0]));
  // red: the squiggle draws on under what is typed of the wrong line; fix clears it once the line is retyped
  if (u.squig) reveal(u.squig, Math.min(cl((red - .15) / .6), ((late ? Math.min(u.pre, nRed) : nRed) - u.x0) / (u.x1 - u.x0)) * (1 - cl((fix - .76) / .1)));
  if (u.wrong) {
    const pop = nRed >= 0 ? cl(red / .3) : 0;
    grow(u.wrong, Math.min(pop, 1 - cl((fix - .76) / .1)));
    grow(u.right, Math.min(pop, cl((fix - .84) / .13)));
  }
  // run: the drawer slides out of the tray, then the output types on
  u.strip.position.z = u.zIn + ease(run / .5) * u.travel;
  const tt = (run - .45) / .5;
  for (const o of u.out) show(o.mesh, typed(cl((tt - o.a) / (o.b - o.a)), o.text));
}
