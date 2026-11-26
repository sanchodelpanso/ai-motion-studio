// The USERS card (the style frames' "USERS: 3,000"; docs/ai-app-million-users/style-rules.md): a cream paper card, a
// little tilted, a soft drop shadow down-right, a beige pushpin at its top, typewriter type. One line by default; rows
// by params.lines (users, goal, latency, state). Held to the frame top right by the take (the engine has no overlay);
// unlit and shadowless, its colours exact. params.w, params.d (mm, the card), params.px (type size), params.goal.
// Channels: rows (rows shown, 0 → n), users, latency (ms), state (0 healthy), goal (0 → 1), served (0 → 1: the share of
// the users answered, the row "SERVED 3/10"; '–' at none).
function kindsOf(p) { return Array.isArray(p.texts) && p.texts.length ? p.texts.map(() => 'text') : Array.isArray(p.lines) && p.lines.length ? p.lines : ['users']; }
function build(p) {
  const W = Number(p.w) || 300, D = Number(p.d) || 90, M = 16;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // (the creator's target frames) params.texts: the card's own lines ("USERS: ? |", "STATUS: YOU DON'T")
  const kinds = Array.isArray(p.texts) && p.texts.length ? p.texts.map(() => 'text') : Array.isArray(p.lines) && p.lines.length ? p.lines : ['users'];
  const rowsOf = (c, w, h, s) => {
    const k = s?.rows ?? 0, px = Number(p.px) || 30, x = 22, top = 24, step = (h - top - 10) / kinds.length;
    kinds.forEach((kind, i) => {
      const a = DS.clamp01(k - i); if (a <= 0) return;
      const y = top + step * (i + .5);
      c.save(); c.globalAlpha = a;
      if (Array.isArray(p.texts) && p.texts[i] != null) DS.text(c, String(p.texts[i]), x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else if (kind === 'users') DS.text(c, `USERS: ${fmt(s?.users ?? 1)}`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else if (kind === 'goal') { const str = String(p.goal || ''), n = Math.round((s?.goal ?? 0) * str.length), gp = Math.min(px, (w - 2 * x) / Math.max(1, DS.textWidth(str, 1, { face: 'code' }))); DS.text(c, str.slice(0, n), x, y, gp, { face: 'code', col: 'rgba(78,72,66,.8)', base: 'middle' }); }
      else if (kind === 'latency') DS.text(c, `LATENCY: ${fmt(s?.latency ?? 35)} ms`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else if (kind === 'served') DS.text(c, `SERVED: ${(s?.served ?? 1) > 0 ? `${fmt(s?.served ?? 1)}/${fmt(s?.users ?? 1)}` : '–'}`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else { const st = s?.state ?? 0; c.fillStyle = st ? COL.red : P.sage; c.beginPath(); c.arc(x + 9, y, 8, 0, 6.283); c.fill(); DS.text(c, st ? 'DOWN' : 'HEALTHY', x + 28, y, px, { face: 'code', col: '#3a3631', base: 'middle' }); }
      c.restore();
    });
  };
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    const cw = w - 2 * M, chh = h - 2 * M;
    c.save(); c.translate(w / 2, h / 2); c.rotate(-.025);
    c.save(); c.filter = 'blur(5px)'; c.fillStyle = 'rgba(70,60,48,.26)'; c.fillRect(-cw / 2 + 5, -chh / 2 + 7, cw, chh); c.restore();
    c.fillStyle = '#f7f4ed'; c.fillRect(-cw / 2, -chh / 2, cw, chh);
    c.strokeStyle = 'rgba(150,138,118,.35)'; c.lineWidth = 1; c.strokeRect(-cw / 2 + .5, -chh / 2 + .5, cw - 1, chh - 1);
    // the pushpin: its shadow, then a beige head with a highlight
    c.save(); c.filter = 'blur(2px)'; c.fillStyle = 'rgba(70,60,48,.3)'; c.beginPath(); c.arc(4, -chh / 2 + 15, 7, 0, 6.283); c.fill(); c.restore();
    const g = c.createRadialGradient(-3, -chh / 2 + 9, 1, 0, -chh / 2 + 12, 8); g.addColorStop(0, '#f1e9da'); g.addColorStop(1, '#c4b49a');
    c.fillStyle = g; c.beginPath(); c.arc(0, -chh / 2 + 12, 7.5, 0, 6.283); c.fill();
    c.translate(-cw / 2, -chh / 2);
    rowsOf(c, cw, chh, s);
    c.restore();
  };
  // (the creator's comment, 2026-11-19: "note like this in plane of bg with perspective, and bent a bit with pin, use
  // same font like an old print machine colour") params.desk: a sheet of paper lying on the desk, lit, a little bent
  // (a corner lifting, a soft arch), held by a white pushpin, typed in the worn typewriter face in faded ink; its
  // status dot a small clay sphere. Placed in the world by the take, never held to the frame.
  if (p.desk) {
    // (the creator's comment 27: "better text UX patterns … hard to see there are 3 lines of different meaning") each
    // line a row of its own: its name small and grey in a left column, its value larger and dark in a right column,
    // a thin pencil rule between rows
    const px = Number(p.px) || 26, rowsN = kinds.length, top = 16, step = (D - top - 8) / rowsN, x0 = 16, labK = Number(p.lab) || .74;
    const pair = (kind, i, s) => {
      if (Array.isArray(p.texts) && p.texts[i] != null) { const t = String(p.texts[i]), j = t.indexOf(':'); return j > 0 ? [t.slice(0, j), t.slice(j + 1).trim()] : ['', t]; }
      if (kind === 'users') return ['USERS', fmt(s?.users ?? 1)];
      // (2026-11-26) a metric row: params.metrics[kind] = [[name, before, after, red from, decimals], …], the one shown
      // picked by channel <kind>k (AI BILL $2,840 · DB CPU 99% · QUEUE 48,000); its value red from its level on
      if (/^m[1-3]$/.test(kind) && p.metrics && p.metrics[kind]) { const defs = Array.isArray(p.metrics[kind][0]) ? p.metrics[kind] : [p.metrics[kind]], d = defs[Math.max(0, Math.min(defs.length - 1, Math.round(s?.[kind + 'k'] ?? 0)))], v = s?.[kind] ?? 0; return [String(d[0]), d[5] != null ? String(d[5]) : `${d[1] || ''}${d[4] ? Number(v).toFixed(d[4]) : fmt(v)}${d[2] || ''}`, d[5] == null && d[3] != null && v >= d[3]]; }   // d[5]: words instead of the number (no reading at all)
      // (review comment 40) why the status turns healthy: every user who tried it was answered, counted as they are
      if (kind === 'served') return ['SERVED', (s?.served ?? 1) > 0 ? `${fmt(s?.served ?? 1)}/${fmt(s?.users ?? 1)}` : '–'];
      if (kind === 'latency') return ['LATENCY', (s?.latency ?? 35) > 0 ? `${fmt(s?.latency ?? 35)} ms` : '–'];
      if (Array.isArray(p.states) && p.states.length) { const e = p.states[Math.max(0, Math.min(p.states.length - 1, Math.round(s?.state ?? 0)))]; return ['STATUS', String(Array.isArray(e) ? e[0] : e)]; }
      return ['STATUS', (s?.state ?? 0) ? 'DOWN' : 'HEALTHY'];
    };
    // (review comment 40) params.lab: the names' size against the values' (default .74); params.fit: 1 puts the values
    // just right of the widest name instead of at 0.41 of the card, so larger type still fits the card
    // (2026-11-26) the value column stands right of the widest name shown NOW (a metric row's name can change)
    const xvOf = (s) => p.fit ? x0 + Math.max(...kinds.map((kind, i) => DS.textWidth(pair(kind, i, s)[0], px * labK, { font: 'pen', face: 'code' }))) + px * .8 : W * .41;
    const xv0 = xvOf({ rows: 9, users: 1, served: 1, latency: 35, state: 0 });
    const deskDraw = (c, w, h, s) => {
      const xv = xvOf(s ?? {});
      c.fillStyle = '#f3efe5'; c.fillRect(0, 0, w, h);
      const k = s?.rows ?? 0;
      kinds.forEach((kind, i) => {
        const a = DS.clamp01(k - i); if (a <= 0) return; const y = top + step * (i + .5), [name, val, hot] = pair(kind, i, s);
        c.save(); c.globalAlpha = a;
        DS.text(c, name, x0, y + px * .06, px * labK, { font: 'pen', face: 'code', col: 'rgba(120,112,102,.95)', base: 'middle' });
        const st0 = Array.isArray(p.states) && p.states.length ? p.states[Math.max(0, Math.min(p.states.length - 1, Math.round(s?.state ?? 0)))] : null;
        // (review comment 42) a clear gap between the clay drop (spread up to 1.32 × its radius) and the status word
        const vx = xv + (kind === 'state' && (!st0 || (Array.isArray(st0) && st0[2])) ? px * 1.75 : 0);
        // (scene 3 picture) a status word may carry a marker highlight behind it (OVERLOADED orange, CRASHING red)
        const hl = kind === 'state' && Array.isArray(p.states) && p.states.length ? (p.states[Math.max(0, Math.min(p.states.length - 1, Math.round(s?.state ?? 0)))] || [])[1] : null;
        // (2026-11-26) a value never runs past the paper: type a size smaller when it would
        const vpx = px * .95 * Math.min(1, (w - x0 * .7 - vx) / Math.max(1, DS.textWidth(val, px * .95, { font: 'pen', face: 'code' })));
        if (hl) { c.save(); c.fillStyle = hl; c.globalAlpha = .5; c.fillRect(vx - px * .2, y - px * .55, DS.textWidth(val, vpx, { font: 'pen', face: 'code' }) + px * .3, px * 1.1); c.restore(); }
        DS.text(c, val, vx, y, vpx, { font: 'pen', face: 'code', col: hot ? 'rgba(178,58,40,.97)' : 'rgba(40,36,33,.95)', base: 'middle' });
        if (i < rowsN - 1) { c.strokeStyle = 'rgba(120,110,98,.6)'; c.lineWidth = .7; c.beginPath(); c.moveTo(x0, top + step * (i + 1)); c.lineTo(w - x0, top + step * (i + 1) + .4); c.stroke(); }
        c.restore();
      });
      // an old typewriter's ink: lighter where the ribbon was dry, only on the letters
      const R = DS.rng(11); c.save(); c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < w * h / 6; i++) { c.fillStyle = `rgba(243,239,229,${.15 + R() * .3})`; c.fillRect(R() * w, R() * h, .4 + R() * 1.2, .4 + R() * .8); }
      c.restore();
    };
    const sheet = DS.print(W, D, deskDraw, { ppu: 7, lit: true, rough: .93, state: { rows: 0, users: 1, latency: 35, served: 1, state: 0 } });
    // the paper bent: a soft arch across it, the lower right corner lifting
    const g = new THREE.PlaneGeometry(W, D, 28, 14); g.rotateX(-Math.PI / 2);
    const bend = (x, z) => { const u = x / W + .5, v = z / D + .5, cn = Math.max(0, (u - .62) / .38) * Math.max(0, (v - .5) / .5); return 1.6 * Math.sin(u * Math.PI) + 10 * cn * cn + 1.2 * (1 - u) * v; };
    const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, bend(pos.getX(i), pos.getZ(i)) + 1.8);
    g.computeVertexNormals(); sheet.geometry = g; sheet.position.y = 0;
    const m = sheet.material; m.transparent = false; m.depthWrite = true; m.polygonOffset = false; m.side = THREE.DoubleSide;
    MODELS.texture('/scenes/models/ai-paper-tooth.png').then(t0 => { const t = t0.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(W / COL.PAPER_MM, D / COL.PAPER_MM); t.needsUpdate = true; m.normalMap = t; m.normalScale.set(.35, .35); m.needsUpdate = true; });
    sheet.castShadow = true; sheet.receiveShadow = false; sheet.userData.flat = false;   // (comment 15) no wedges of its own shadow
    const noteSh = COL.softShadow(W, D, { alpha: .45, blur: 5, off: 6, y: .1 }); const o = new THREE.Group(); o.add(DS.named(noteSh, 'hud-note-shadow')); o.add(DS.named(sheet, 'hud-note'));
    // the pushpin: white plastic, a little tilted, its needle in the paper. Channel pin (0 → 1): it comes down from
    // above and sticks (comment 26: "as it is pinned")
    const pm = new THREE.MeshStandardMaterial({ color: '#efebe3', roughness: .42, metalness: 0 }), pin = new THREE.Group();
    const prof = [[0, 0], [1.1, 0], [1.1, 3.2], [5.6, 3.6], [6.2, 4.6], [5.4, 5.6], [3.0, 6.6], [2.3, 9], [2.2, 13], [2.9, 15.4], [6.6, 16.6], [7.4, 17.6], [7.4, 19], [6.4, 19.9], [0, 20.2]].map(([r, y]) => new THREE.Vector2(r, y));
    const head = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), pm); head.castShadow = true; pin.add(head);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(.55, .3, 4, 8), new THREE.MeshStandardMaterial({ color: '#9a9a9e', metalness: .8, roughness: .3 })); needle.position.y = 1; pin.add(needle);
    // (review comment 42) the pin in the note's top left corner, in the margin above the first row's name, leaning away
    // from the rows, so its head never sits on a value's last digit
    const pxp = -W / 2 + 9, pz = -D / 2 + 6, pinY = bend(pxp, pz) + 1.8; pin.position.set(pxp, pinY, pz); pin.rotation.set(-.12, 0, -.3); pin.scale.setScalar(1.25); o.add(DS.named(pin, 'hud-pin'));
    const pinSh = COL.softShadow(30, 15, { round: 1, alpha: .6, blur: 3.4, off: 8, at: [pxp, pz], bend: (x, z) => bend(x, z) + 1.95 }); o.add(DS.named(pinSh, 'hud-pin-shadow'));
    // the status dot (comment 26: "like a drop that falls and gets flatter, like it's half liquid"): a soft clay drop.
    // Channel drop (0 → 1): it falls from above; channel flat (0 → 1, may overshoot): it spreads into a low dome
    let ball = null, ballSh = null, by = 0, br = 0; const si = Array.isArray(p.states) && p.states.length && !p.states.some(e => Array.isArray(e) && e[2]) ? -1 : kinds.indexOf('state');
    if (si >= 0) { const bm = COL.press(DS.mat('#8fa385').clone(), .4); bm.roughness = .85; br = px * .5; ball = new THREE.Mesh(new THREE.SphereGeometry(br, 28, 18).translate(0, br, 0), bm); ball.castShadow = true; const cx = xv0 + px * .45 - W / 2, cz = top + step * (si + .5) - D / 2; by = bend(cx, cz) + 1.8; ball.position.set(cx, by, cz); o.add(DS.named(ball, 'hud-dot')); ballSh = COL.softShadow(br * 2.6, br * 2, { round: 1, alpha: .7, off: br * .7, blur: br * .42, at: [cx, cz], bend: (x, z) => bend(x, z) + 1.95 }); o.add(DS.named(ballSh, 'hud-dot-shadow')); }
    o.userData.k = { print: sheet, ball, ballSh, by, pin, pinSh, pinY, noteSh, desk: true, xvOf, xv0, bx0: ball ? ball.position.x : 0, sx0: ballSh ? ballSh.position.x : 0 };
    return o;
  }
  const print = DS.print(W + 2 * M, D + 2 * M, draw, { ppu: 5, lit: false, state: { rows: 0, users: 1, latency: 35, served: 1, state: 0, goal: 0 } });
  print.castShadow = false; print.receiveShadow = false;
  print.renderOrder = 10;   // (frames) after the logo prints on tiles behind it, which showed through
  const o = new THREE.Group(); o.add(DS.named(print, 'hud'));
  o.userData.k = { print };
  // (2026-11-19, the creator's pick) params.model: the USERS card as the engraved clay pill (blender/models/ai-users-pill,
  // 300 × 96 × 34 mm, plain); USERS: and the number pressed into its top as a print; the paper card goes
  if (p.model) {
    const num = DS.print(270, 76, (c, w, h, s) => { c.clearRect(0, 0, w, h); const t = `USERS: ${Math.round(s?.users ?? 1).toLocaleString('en-US')}`, px = Math.min(36, (w - 8) / Math.max(1, DS.textWidth(t, 1, { font: 'inter', face: 'strong' }))); COL.engrave(c, (cc, col) => DS.text(cc, t, w / 2, h / 2, px, { font: 'inter', face: 'strong', col, align: 'center', base: 'middle' }), { depth: 1.4, lip: 'rgba(255,252,244,.85)', edge: 'rgba(60,50,40,.55)', floor: 'rgba(58,52,46,.62)' }); }, { ppu: 6, y: 34.2, state: { users: -1 } });
    num.renderOrder = 2;
    // (frames: the GLB's body didn't show when the card arrived mid-take) the pill built here: a soft clay slab, its edges
    // rounded as the Blender one (blender/models/ai-users-pill keeps the reference shape)
    const pill = DS.box(300, 34, 96, '#f3eee5', { bevel: 16 }); pill.castShadow = false; pill.receiveShadow = false;
    pill.material = pill.material.clone(); pill.material.emissive = new THREE.Color('#f3eee5'); pill.material.emissiveIntensity = .32;
    const holder = new THREE.Group(); holder.add(pill); holder.add(num); print.visible = false;
    o.add(DS.named(holder, 'hud-pill')); o.userData.k.num = num;
  }
  return o;
}
function update(o, p, ch) {
  if (o.userData.k.desk) {
    const k = o.userData.k; COL.keepOnDesk(k.noteSh, o);   // the note's shadow waits on the desk while the note falls
    const mq = (v) => Math.abs(v ?? 0) < 20 ? Math.round((v ?? 0) * 10) / 10 : Math.round(v);
    DS.reprint(k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), served: Math.round(DS.clamp01(ch.served ?? 1) * Math.round(ch.users ?? 1)), state: Math.round(ch.state ?? 0), m1: mq(ch.m1), m2: mq(ch.m2), m3: mq(ch.m3), m1k: Math.round(ch.m1k ?? 0), m2k: Math.round(ch.m2k ?? 0), m3k: Math.round(ch.m3k ?? 0) });
    const pn = DS.clamp01(ch.pin ?? 1); k.pin.visible = pn > 0; k.pin.position.y = k.pinY + (1 - pn) * 150; k.pinSh.visible = pn > .6; k.pinSh.material.opacity = DS.clamp01((pn - .6) / .4);
    if (k.ball) { const dxv = k.xvOf({ m1k: Math.round(ch.m1k ?? 0), m2k: Math.round(ch.m2k ?? 0), m3k: Math.round(ch.m3k ?? 0), users: 1, served: 1, latency: 35, state: 0 }) - k.xv0; k.ball.position.x = k.bx0 + dxv; k.ballSh.position.x = k.sx0 + dxv; }
    if (k.ball) { const dr = DS.clamp01(ch.drop ?? 1), fl = Math.max(0, ch.flat ?? 1), r = Math.round(ch.state ?? 0), se = Array.isArray(p.states) && p.states.length ? p.states[Math.max(0, Math.min(p.states.length - 1, r))] : null; k.ball.material.color.set(se ? (typeof se[2] === 'string' ? se[2] : '#8fa385') : r ? '#a8503c' : '#8fa385'); k.ball.visible = dr > 0; k.ball.position.y = k.by + (1 - dr) * 110; const sy = 1 - .55 * fl, sx = 1 + .32 * fl; k.ball.scale.set(sx, Math.max(.2, sy), sx); k.ballSh.visible = dr > .5; k.ballSh.material.opacity = DS.clamp01((dr - .5) * 2); k.ballSh.scale.setScalar(.7 + .3 * Math.min(1, fl)); }
    return;
  }
  if (o.userData.k.num) DS.reprint(o.userData.k.num, { users: Math.round(ch.users ?? 1) }); DS.reprint(o.userData.k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), served: Math.round(DS.clamp01(ch.served ?? 1) * Math.round(ch.users ?? 1)), state: Math.round(ch.state ?? 0), goal: Math.round(DS.clamp01(ch.goal ?? 0) * 20) / 20 }); }
