// The road (the creator's reference): one long white board (params.width wide, 6 mm thick) lying on the paper from the
// processor at the origin away along -z, a place every params.step; a technical drawing printed faint on it: two long
// lines in from its edges, a line that jogs at each place, a dashed line, and at each place a tick, a dot with its
// number and the step's dimension to the next. Built as one tile per place laid end to end with no seam (the drawing
// runs on across them); channel slots shows that many tiles (between whole values the next grows out). Channel rise
// lifts it into the memory ladder (the creator's ladder picture): each tile becomes a step, the near end highest
// (params.riser a step, n - 1 risers at the first), the steps going up one after another from the near end; liftOf()
// below is the height of place k at a rise, which a take copies for what stands on the steps. On the ladder each place
// can stand params.drops[k] risers high (places with the same count make one level landing) and widen to
// params.widths[k] mm, growing toward -x with its +x edge kept where the road's was (the drawing stays a band along
// that edge); with neither, every step is one riser lower than the last and the road's width. Tiles are named
// tile-1… (and tile-1-block, tile-1-top) for the Blender round trip.
const TH = 6, INK = 'rgba(120,112,98,.5)', INK_SOFT = 'rgba(120,112,98,.32)', STAGGER = .08;
/** How high place k stands at rise r (0 the flat road, 1 the ladder): its risers, eased in after the ones nearer. */
function riseOf(r, k, n) { return eio(Math.max(0, Math.min(1, r * (1 + STAGGER * (n - 1)) - STAGGER * k))); }
function liftOf(r, k, n, riser, drops) { const d = Array.isArray(drops) && drops[k] != null ? +drops[k] : n - 1 - k; return riser * d * riseOf(r, k, n); }

// the drawing at road distance s (from the near end, growing away) on a canvas spanning [s0, s1]: u across (0 at the
// left edge), canvas y = s1 - s (the canvas top is the far end)
function drawing(x, w, s0, s1, p) {
  const step = p.step, lead = p.lead, n = p.n, Y = (s) => s1 - s;
  x.lineCap = 'round'; x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = .32;
  const line = (u0, a, u1, b) => { x.beginPath(); x.moveTo(u0, Y(a)); x.lineTo(u1, Y(b)); x.stroke(); };
  // two long lines in from the edges
  line(12, s0, 12, s1); line(w - 12, s0, w - 12, s1);
  // the jogging line: along at u = 40, stepping out to 48 for the last third of each place
  for (let k = 0; k < n; k++) {
    const a = k === 0 ? 0 : lead + (k - .5) * step, b = lead + (k + .5) * step, j = lead + (k + .18) * step;
    if (b < s0 || a > s1) continue;
    line(40, a, 40, j); line(40, j, 48, j + 8); line(48, j + 8, 48, b - 8); line(48, b - 8, 40, b);
  }
  // the dashed line
  x.strokeStyle = INK_SOFT; x.setLineDash([3.2, 2.6]); line(w * .58, s0, w * .58, s1); x.setLineDash([]);
  // at each place: a tick across from the left line, a dot on the jogging line with its number, and the dimension to the next
  for (let k = 0; k < n; k++) {
    const s = lead + k * step;
    if (s < s0 - step || s > s1 + step) continue;
    x.strokeStyle = INK; x.fillStyle = INK;
    line(12, s, 32, s);
    x.beginPath(); x.arc(40, Y(s), .9, 0, 7); x.fill();
    drawText(x, String(k + 1).padStart(2, '0'), 43, Y(s) - 3.4, 3.6, 'text', { mid: true, track: .2 });
    if (k < n - 1) {
      const u = w - 24, a = s + 6, b = s + step - 6;
      x.strokeStyle = INK_SOFT; x.fillStyle = INK_SOFT;
      line(u, a, u, b); line(u - 2, a, u + 2, a); line(u - 2, b, u + 2, b);
      x.save(); x.translate(u - 3, Y((a + b) / 2)); x.rotate(-Math.PI / 2); drawText(x, `${step} mm`, 0, 0, 3.4, 'text', { align: 'center', mid: true, track: .2 }); x.restore();
    }
    // a small arc and a leader every other place
    if (k % 2 === 1) { x.strokeStyle = INK_SOFT; x.beginPath(); x.arc(w * .58, Y(s), 9, Math.PI, Math.PI * 1.5); x.stroke(); line(w * .58, s, w * .58 + 26, s); }
  }
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'road'); o.add(root);
  const q = { n: p.n ?? 10, step: p.step ?? 240, lead: p.lead ?? (p.step ?? 240) / 2 }, w = p.width ?? 210;
  const slab = mat('#f8f6f1', { rough: .78, env: .5 }), tiles = [];
  for (let i = 0; i < q.n; i++) {
    // a tile grows from its near edge: its group sits there and its slab runs away from it (the first reaches lead
    // toward the camera from the first place); road distance s runs from the near end of the first
    const len = i === 0 ? q.lead + q.step / 2 : q.step, s0 = i === 0 ? 0 : q.lead + (i - .5) * q.step;
    const t = named(new THREE.Group(), `tile-${i + 1}`); t.position.z = q.lead - s0; root.add(t);
    // the block (scaled up from the paper as it becomes a step) and its top (the drawing, lifted with it)
    const block = named(new THREE.Group(), `tile-${i + 1}-block`), top = named(new THREE.Group(), `tile-${i + 1}-top`); t.add(block, top);
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, TH, len), slab); box.position.set(0, TH / 2, -len / 2); box.castShadow = box.receiveShadow = true; block.add(box);
    const pr = print(w, len, (x, W, D) => drawing(x, W, s0, s0 + len, q), { ppu: 6, y: TH + .02, rough: .7 });
    pr.position.z = -len / 2; top.add(pr);
    tiles.push({ t, block, top });
  }
  o.userData.k = { tiles, n: q.n, riser: p.riser ?? 52, w, drops: Array.isArray(p.drops) ? p.drops : null, widths: Array.isArray(p.widths) ? p.widths : null };
  return o;
}

function update(o, p, ch) {
  const { tiles, n, riser, w, drops, widths } = o.userData.k, s = ch.slots ?? n, r = Math.max(0, Math.min(1, ch.rise || 0));
  tiles.forEach(({ t, block, top }, i) => {
    // a tile not out yet is shrunk to nothing as well as hidden (the Blender round trip records matrices, not visibility)
    const k = Math.max(0, Math.min(1, s - i));
    if (k > 0) t.scale.set(1, 1, eio(k)); else t.scale.setScalar(.0001); t.visible = k > 0;
    const h = liftOf(r, i, n, riser, drops), W = w + ((widths && widths[i] != null ? +widths[i] : w) - w) * riseOf(r, i, n);
    block.scale.set(W / w, (TH + h) / TH, 1); block.position.x = -(W - w) / 2; top.position.y = h;
  });
}
