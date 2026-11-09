// Sheer linen curtains at the room's glass doors: for each opening a pair of pleated sheer panels, about 70 cm gathered
// width each, drawn back to both sides of the opening and overlapping its edges a little. They hang from a hidden
// track inside the ceiling bulkhead, floor to ceiling, hems just kissing the floor. They glow warm where the sun comes
// through and cast no shadow (userData.flat). They breathe on the ambient clock, each panel a little out of phase.
// With openings given, the node stands at the room's origin and openings are in the room's own cm: back wall along
// world x at z = −d/2, right wall along world z at x = w/2. With no openings, one pair flanks a 160 cm door centred on
// the node's origin, inside its 300 × 20 footprint.
// params: openings [[wall 'back' | 'right' | 'left' | 'front', from, to], …]; sway (1 = gentle 2–3 cm drift at the hem);
// optional w, d, h (room size, default 900 × 660 × 280).
// in (optional, rest 1): each panel unfurls down from its track.
function build(p) {
  const W = +p.w || 900, D = +p.d || 660, H = +p.h || 280, g = new THREE.Group();
  const mat = linen(P.linen), panelW = 70, inset = 13, overlap = 18, cornerGap = 20;
  const top = H - 1.5, hem = 0.4, dropH = top - hem;
  const walls = {
    back: { at: [0, 0, -D / 2], turn: 0, len: W, along: c => c, z: inset },
    front: { at: [0, 0, D / 2], turn: Math.PI, len: W, along: c => -c, z: inset },
    right: { at: [W / 2, 0, 0], turn: -Math.PI / 2, len: D, along: c => c, z: inset },
    left: { at: [-W / 2, 0, 0], turn: Math.PI / 2, len: D, along: c => -c, z: inset },
    here: { at: [0, 0, 0], turn: 0, len: 300 + 2 * cornerGap, along: c => c, z: 0 },
  };
  const panels = [];
  let list = Array.isArray(p.openings) ? p.openings.filter(o => Array.isArray(o) && o.length >= 3 && walls[o[0]]) : [];
  if (!list.length) list = [['here', -80, 80]];
  let idx = 0;
  for (const o of list) {
    const s = walls[o[0]];
    let a = s.along(+o[1]), b = s.along(+o[2]); if (a > b) [a, b] = [b, a];
    const lim = s.len / 2 - cornerGap - panelW / 2;
    const centres = [
      Math.max(-lim, Math.min(lim, a + overlap - panelW / 2)),
      Math.max(-lim, Math.min(lim, b - overlap + panelW / 2)),
    ];
    const holderWall = new THREE.Group();
    holderWall.position.set(...s.at); holderWall.rotation.y = s.turn; g.add(holderWall);
    for (const cx of centres) {
      // the hanger sits at the track; the drape hangs down from it so it can unfurl from the top
      const hanger = new THREE.Group();
      hanger.position.set(cx, top, s.z);
      const m = drape(panelW, dropH, mat, { fold: 16, depth: 7 });
      m.userData.flat = true; m.castShadow = false;
      m.position.y = -dropH;
      hanger.add(m); holderWall.add(hanger);
      panels.push({ hanger, mesh: m, phase: idx * 1.7 + cx * 0.013 });
      idx++;
    }
  }
  g.userData.panels = panels;
  return g;
}
function update(g, p, ch, x) {
  const k = clamp01(ch?.in ?? 1), e = eio(k), t = (x && x.t) || 0;
  const amt = (p.sway === undefined ? 1 : +p.sway) * 0.9;
  for (const pn of g.userData.panels || []) {
    pn.hanger.visible = k > 0.001;
    pn.hanger.scale.y = Math.max(0.001, e);
    if (pn.hanger.visible) drapeSway(pn.mesh, t * 0.75 + pn.phase, amt);
  }
}
