// cpu-chip — an isometric processor package: dark slate slab with a thin cyan rim and connector pads,
// a two-half lid that slides apart along the grid onto a raised core (which can glow peach), and a cyan bus trace.
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1);
  if (k <= 0) return;
  const op = eio(clamp(ch.open ?? 0)), heat = clamp(ch.core ?? 0);
  const S = 136, H0 = 18, Y = 14;                    // footprint, slab height, floor centre (keeps the box)
  c.save();

  // ── the package slab, rising out of the floor with its shadow
  const base = slab(c, 0, Y, S, S, H0, { col: mix(P.idle, P.bg, .3), in: k });
  const P3 = base.P3, zt = base.z + base.h;

  // connector pads along both front faces
  const ta = clamp(k * 2 - 1);
  if (ta > 0) {
    c.save(); c.globalAlpha *= ta;
    edgeTicks(c, base, S, S, { step: 13, lw: 2.2, col: rgba(P.steel, .85) });
    c.restore();
  }

  // thin cyan rim round the top: it runs bare-metal
  const ra = clamp(k * 2 - .8);
  if (ra > 0) {
    const T = [P3(-S / 2, -S / 2, zt), P3(S / 2, -S / 2, zt), P3(S / 2, S / 2, zt), P3(-S / 2, S / 2, zt)];
    const outline = () => { c.beginPath(); c.moveTo(...T[0]); for (let i = 1; i < 4; i++) c.lineTo(...T[i]); c.closePath(); };
    c.save(); c.globalAlpha *= ra; c.lineJoin = 'round';
    c.globalCompositeOperation = 'lighter'; outline(); c.strokeStyle = rgba(P.metal, .16); c.lineWidth = 5; c.stroke();
    c.globalCompositeOperation = 'source-over'; outline(); c.strokeStyle = rgba(P.metal, .9); c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.moveTo(...P3(-S / 2, S / 2, zt - 2)); c.lineTo(...P3(S / 2, S / 2, zt - 2)); c.lineTo(...P3(S / 2, -S / 2, zt - 2));
    c.strokeStyle = rgba(P.metal, .35); c.lineWidth = 1; c.stroke();
    c.restore();
  }

  // ── lid and core
  const LW = 104, LD = 42, LH = 7, slide = op * 24;
  const lidIn = clamp(k * 1.6 - .6);
  const lidCol = mix(P.idle, P.steel, .22);
  const lid = (vc) => {
    const [fx, fy] = P3(0, vc, 0);
    return slab(c, fx, fy, LW, LD, LH, { col: lidCol, z: zt, in: lidIn, shadow: false });
  };

  // back half (slides up-right along v)
  if (lidIn > 0) lid(-(LD / 2 + slide));

  // the core, raised as the lid opens
  const coreA = clamp(op * 4) * clamp(k * 2 - 1);
  if (coreA > 0) {
    const CS = 58, CH = lerp(3, 16, op);
    const [cx, cy] = P3(0, 0, 0);
    const col = mix(mix(P.idle, P.bg, .1), P.now, heat * .35);
    const core = slab(c, cx, cy, CS, CS, CH, { col, z: zt, glow: heat, glowCol: P.now, a: coreA, shadow: false });
    const zc = core.z + core.h;
    c.save(); c.globalAlpha *= coreA; c.lineWidth = 1.3; c.lineJoin = 'round';
    c.strokeStyle = rgba(mix(P.steel, mix(P.now, P.ink, .5), heat), .55 + .35 * heat); c.beginPath();
    for (const q of [.36, .24, .12]) {
      const r = CS * q;
      c.moveTo(...P3(-r, -r, zc)); c.lineTo(...P3(r, -r, zc)); c.lineTo(...P3(r, r, zc)); c.lineTo(...P3(-r, r, zc)); c.closePath();
    }
    c.stroke(); c.restore();
  }

  // front half (slides down-left along v)
  if (lidIn > 0) {
    lid(LD / 2 + slide);
    const zl = zt + LH * lidIn;
    const closed = clamp(1 - op * 6);
    if (closed > 0) {                              // the seam while closed
      c.save(); c.globalAlpha *= lidIn * closed;
      c.strokeStyle = rgba(P.shadow, .6); c.lineWidth = 1.2; c.beginPath();
      c.moveTo(...P3(-LW / 2, 0, zl)); c.lineTo(...P3(LW / 2, 0, zl)); c.stroke();
      if (heat > 0) {                              // a working core leaks peach light through the closed lid
        c.globalCompositeOperation = 'lighter';
        const [gx, gy] = P3(0, 0, zl);
        c.save(); c.translate(gx, gy); c.scale(1, .58);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 110);
        g.addColorStop(0, rgba(P.now, .32 * heat)); g.addColorStop(1, rgba(P.now, 0));
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, 110, 0, Math.PI * 2); c.fill(); c.restore();
        c.lineCap = 'round';
        c.strokeStyle = rgba(P.now, .25 * heat); c.lineWidth = 6; c.beginPath();
        c.moveTo(...P3(-LW / 2 + 6, 0, zl)); c.lineTo(...P3(LW / 2 - 6, 0, zl)); c.stroke();
        c.strokeStyle = rgba(P.now, .9 * heat); c.lineWidth = 1.6; c.beginPath();
        c.moveTo(...P3(-LW / 2 + 6, 0, zl)); c.lineTo(...P3(LW / 2 - 6, 0, zl)); c.stroke();
      }
      c.restore();
    }
  }

  // ── the bus trace: leaves the front-right face and runs down-right along u
  const tp = clamp((op - .25) / .75);
  if (tp > 0) {
    c.save(); c.globalAlpha *= clamp(k); c.lineCap = 'round'; c.lineJoin = 'round';
    [-12, 0, 12].forEach((v, i) => {
      const pts = [P3(S / 2, v, 3), P3(S / 2 + 4, v, 0), P3(S / 2 + 58, v, 0)];
      const pp = clamp(tp * 1.15 - i * .075);
      if (pp <= 0) return;
      const part = cutPath(pts, pp);
      const line = (w, style) => { c.beginPath(); part.forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.lineWidth = w; c.strokeStyle = style; c.stroke(); };
      c.globalCompositeOperation = 'lighter'; line(7, rgba(P.metal, .14));
      c.globalCompositeOperation = 'source-over'; line(2.4, rgba(P.metal, .95));
      if (pp >= 1) {
        const e = part[part.length - 1];
        c.fillStyle = P.metal; c.beginPath(); c.arc(e[0], e[1], 2.6, 0, Math.PI * 2); c.fill();
      }
    });
    c.restore();
  }

  c.restore();
}
