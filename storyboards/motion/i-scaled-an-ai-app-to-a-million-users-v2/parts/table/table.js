// A small table (the creator's comment 30, "fast searchable rows of text and numbers: quickly show an animated search
// table"; Postgres's tables of users, filters, photos): a thin porcelain card, a header row and rows of short mono text
// and numbers. p.title its name, p.cols the header's cells, p.rows [[cell…]…], p.last a row that comes in later, p.hit
// the row a search stops on (from 0). p.w, p.h its size (mm). p.stand 1: standing facing +z, leaning back p.tilt degrees;
// p.top 1: drawn over everything (an aside held in the frame). Channels: in (0 → 1) it comes up; write (0 → 1) its rows
// type in; scan (0 → 1) a teal bar runs down the rows and stops on p.hit; add (0 → 1) the last row slides in; bad (0 → 1)
// that row turns coral (it does not fit).
function build(p) {
  const w = Number(p.w) || 300, h = Number(p.h) || 190, t = 5, o = new THREE.Group(), body = new THREE.Group(); body.name = 'table';
  const cols = Array.isArray(p.cols) ? p.cols.map(String) : ['id', 'name', 'value'], rows = Array.isArray(p.rows) ? p.rows.map(r => (Array.isArray(r) ? r.map(String) : [String(r)])) : [], last = Array.isArray(p.last) ? p.last.map(String) : null;
  body.add(slab(w, t, h, mat('#f4f1e8'), { r: 8, b: 2, bb: 1 }));
  const face = decal(w - 8, h - 8, (c, W, H, st) => {
    const title = String(p.title ?? ''), head = title ? H * .17 : 0, nr = rows.length + (last ? 1 : 0), rh = (H - head - H * .06) / Math.max(nr + 1, 4), cw = W / cols.length;
    const longest = cols.map((x, i) => Math.max(x.length, ...rows.map(r => (r[i] ?? '').length), last ? (last[i] ?? '').length : 0)), px = Math.min(rh * .42, ...longest.map(n => cw * .9 / (Math.max(n, 3) * .62)));
    if (title) write(c, title, W * .04, head * .55, px * 1.05, { col: P.ink, face: 'strong' });
    const y0 = head + rh * .5;
    c.fillStyle = '#e6e0d2'; c.fillRect(0, y0 - rh * .5, W, rh);
    cols.forEach((x, i) => write(c, x, i * cw + W * .03, y0, px * .9, { col: P.inkSoft, face: 'strong' }));
    c.strokeStyle = P.inkFaint; c.lineWidth = .8;
    const shownRows = Math.round(st.write * rows.length * 100) / 100;
    rows.forEach((r, j) => {
      const y = y0 + (j + 1) * rh, k = Math.max(0, Math.min(1, shownRows - j)); if (k <= 0) return;
      c.beginPath(); c.moveTo(0, y - rh * .5); c.lineTo(W, y - rh * .5); c.stroke();
      r.forEach((x, i) => write(c, x.slice(0, Math.ceil(x.length * k)), i * cw + W * .03, y, px, { col: P.ink }));
    });
    if (last && st.add > 0) {
      const y = y0 + (rows.length + 1) * rh + (1 - st.add) * rh * .6;
      c.globalAlpha = st.add; if (st.bad > 0) { c.fillStyle = `rgba(227,146,121,${.85 * st.bad})`; c.fillRect(0, y - rh * .5, W, rh); }
      if (st.lit > 0) { c.fillStyle = `rgba(111,148,143,${.5 * st.lit})`; c.fillRect(0, y - rh * .5, W, rh); }
      last.forEach((x, i) => write(c, x, i * cw + W * .03, y, px, { col: st.bad > .5 ? '#5a2a1f' : P.ink })); c.globalAlpha = 1;
    }
    if (st.scan > 0 && st.scan < 1.001) {
      const hit = Math.max(0, Math.min(rows.length - 1, Number(p.hit ?? rows.length - 1))), pos = st.scan * (hit + 1), y = y0 + Math.min(pos, hit + 1) * rh;
      c.fillStyle = `rgba(111,148,143,${st.scan >= .999 ? .42 : .3})`; c.fillRect(0, y - rh * .5, W, rh);
    }
  }, { y: t, ppu: 8, lit: false, state: { write: 1, scan: 0, add: 0, bad: 0, lit: 0 } });
  body.add(face);
  const k = { body, face, stand: !!Number(p.stand) };
  if (k.stand) {
    body.rotation.x = Math.PI / 2; body.position.y = h / 2;
    const g = new THREE.Group(); g.add(body); g.rotation.x = -(Number(p.tilt) || 0) * Math.PI / 180; o.add(g);
  } else o.add(body);
  if (p.top) o.traverse(x => { if (x.isMesh || x.isLine2) { x.material.depthTest = false; x.renderOrder = x.userData.print ? 31 : 30; } });
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), e = inn <= 0 ? .001 : Math.min(1.06, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .06));
  k.body.scale.setScalar(Math.max(.001, e)); k.body.visible = inn > .01;
  const r = (v) => Math.round(clamp01(v) * 40) / 40;
  redecal(k.face, { write: r(ch.write ?? 1), scan: r(ch.scan ?? 0), add: r(ch.add ?? 0), bad: r(ch.bad ?? 0), lit: r(ch.lit ?? 0) });
}
