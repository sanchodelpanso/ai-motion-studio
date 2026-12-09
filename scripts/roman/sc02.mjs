// Scene 02 · the-spy-mirror (20.92–45.31; docs/roman-telescope/plans/01-05-staging.md). "In twenty twelve, that
// agency, the National Reconnaissance Office, told NASA it had two telescopes it no longer needed. NASA used one of
// them, had the mirror reshaped and resurfaced, and built Roman around it. So how does a second-hand mirror see two
// hundred times more sky in one shot? Mostly, a camera made of eighteen chips. And then a link that can carry the
// flood home."
// Continuous from 01: it opens on 01's last frame (Roman's disc, its tag, NRO stamped beside it). The camera pulls
// back as 2012 stamps down top right: the disc stands in a bare telescope's cell and struts, its twin glides in, an
// NRO box lands on the floor under them. On "NASA" a NASA box lands farther along the floor, and on "two telescopes"
// both glide over to it. NASA keeps one: the twin slides away. Its cell and struts go, the mirror tips face up onto a
// polishing machine whose brass head comes down on "reshaped" and sweeps; on "resurfaced" the dull face brightens.
// The mirror lifts and stands up facing Roman's aperture, and NASA's Roman settles round it, see-through, the mirror
// showing inside (MIRROR · 2.4 m), then goes solid as the question begins. ×200 SKY rolls up top right on "two
// hundred times". On "mostly a camera" the camera pushes in and brackets close round Roman's instrument end; two slots
// pin at top left on "eighteen chips" and "And then a link", and the brackets move to the antenna's dish on "link". Ends with Roman turning slowly.
import { kit, fit, rim, px } from './stage.mjs';
import { DISC, END } from './sc01.mjs';

const rad = d => d * Math.PI / 180;
const { H, R, AT, TOE, TILT } = DISC;
export const options = { transition: { kind: 'cut', length: 0 } };   // continuous: 01's last frame

export function build(X) {
  const K = kit(X), { T, key, hud } = X;
  // ── where things stand (mm): Roman's disc as 01 left it (A0) in a bare telescope, its twin (B0) beside and behind
  //    it; both glide GO along x to A1 / B1. The polishing machine stands at A1, on the floor; Roman (NASA's model,
  //    aperture +x, the barrel's axis 400 mm under its middle and 100 mm toward −z) stands so the mirror at M5 is in
  //    its barrel, facing the aperture ──
  const GO = 3800, A0 = [AT, H, 0], B0 = [-1600, H, -900], A1 = [AT + GO, H, 0], B1 = [B0[0] + GO, H, B0[2]];
  const RC = [A1[0] + 800, 2270, 100], M5 = [A1[0], RC[1] - 400, RC[2] - 100];
  // a bare telescope's outline for framing: its cell (r 1.34 m) and its secondary 2.3 m in front
  const ota = (c) => [...rim(c, 1340, 0, 300, 16, 0), ...rim([c[0], c[1], c[2] + 2300], 360, 0, 120, 8, 0)];
  const hero = (pts, o) => fit('hero', pts, { yaw: 25, pitch: 14, ...o });
  const FZB = 1400, floor = (c) => [[c[0], 0, FZB], [c[0] + 1400, 0, FZB]];
  const V1 = hero([...ota(A0), ...ota(B0), ...ota(A1), ...ota(B1), ...floor(A0), ...floor(B0), ...floor(A1), ...floor(B1)], { pad: .12, du: 0, dv: .1 });
  // the floor boxes' places: a floor point in front of a pair (z FZB, under its struts) that shows straight under
  // its middle in V1, where the pair starts (NRO) and where it ends (NASA)
  const mid = (p, q) => [(p[0] + q[0]) / 2, H, (p[2] + q[2]) / 2];
  const under = (c) => { const want = px(V1, c)[0], f = (x) => px(V1, [x, 0, FZB])[0] - want, d0 = f(c[0]), d1 = f(c[0] + 1000); return [Math.round(c[0] - d0 * 1000 / (d1 - d0)), 0, FZB]; };
  const NRO = under(mid(A0, B0)), NASA = under(mid(A1, B1));
  const V3 = hero(ota(A1), { yaw: 30, pitch: 16, pad: .17, dv: .05 });
  const P0 = A1[0], table = [...rim([P0, 350, 0], 1450, 0, 350, 16, 90), [P0 + 1950, 2050, 0], [P0 + 300, 2000, 0]];
  const V4 = hero(table, { yaw: 30, pitch: 35, pad: .15, dv: .06 });
  const box = []; for (const x of [-4960, 4960]) for (const y of [-2270, 2270]) for (const z of [-2620, 2620]) box.push([RC[0] + x, RC[1] + y, RC[2] + z]);
  const V5 = hero(box, { yaw: 30, pitch: 12, pad: .14, du: -.06, dv: .2 }), V6 = hero(box, { yaw: 38, pitch: 12, pad: .14, du: -.06, dv: .2 });
  const V7 = hero(box, { yaw: 44, pitch: 12, pad: .1, du: -.02, dv: .26 }), V8 = hero(box, { yaw: 50, pitch: 12, pad: .1, du: -.02, dv: .26 });
  // brackets' corners (Roman's own mm): its instrument end (−x, behind the mirror: where the camera is) and the
  // antenna's dish on its mast (−4270, +2140)
  const corners = (x0, x1, y0, y1, z0, z1) => { const q = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) q.push({ id: 'roman', p: [x, y, z] }); return q; };
  const INST = corners(-4900, -1800, -2200, 1300, -2500, 2500), DISH = corners(-4920, -3620, 1950, 2300, -650, 650);

  // ── the world ──
  K.camera(END.view(), 'Opens on 01\'s last frame, pulls back to a three-quarter view of the two telescopes on the floor, pushes in on one, tilts down onto the polishing machine, then pulls back to Roman and orbits it slowly.');
  K.studio({ floor: 1, cell: 1200 });
  K.prop('roman-m', 'mirror', { x: A0[0], y: H, z: 0, rot: rad(TOE), rx: rad(-TILT) }, { own: true, about: 'Roman\'s main mirror, as 01 left it: the one mirror of 01–02.' });
  K.prop('ota-a', 'ota', { x: A0[0], y: H, z: 0 }, { hide: 'ota.primary', about: 'The cell, struts and secondary round Roman\'s mirror: one of the NRO\'s two spare telescopes.' });
  K.prop('ota-b', 'ota', { x: B0[0], y: H, z: B0[2] }, { about: 'The NRO\'s other spare telescope, identical.' });
  K.prop('pol-base', 'polish', { x: P0, y: 0, z: 0 }, { hide: 'polish.arm,polish.spindle,polish.head', about: 'The polishing machine\'s turntable and pillar.' });
  K.prop('pol-arm', 'polish', { x: P0, y: 250, z: 0 }, { hide: 'polish.table,polish.pillar', about: 'The polishing machine\'s arm, spindle and brass head, raised.' });
  K.prop('roman', 'roman', { x: RC[0], y: RC[1], z: RC[2] }, { about: 'NASA\'s model of the Roman Space Telescope, its aperture toward the camera.' });

  // ── 1 · "In twenty twelve, that agency, the National Reconnaissance Office,": 01's frame holds a beat; its tag and
  //    stamp go as the camera pulls back. 2012 stamps down top right on "twelve". The disc turns square and a cell,
  //    six struts and a secondary close round it from the front; its twin slides up from behind it on the left. On "that
  //    agency" an NRO box lands on the floor under them; the year goes as the voice names the agency ──
  const tb = .3;
  hud(END.tag({ t0: -1, t1: tb - .05, dout: .3, value: 'PRIMARY MIRROR · 2.4 m' }));
  hud(END.stamp({ t0: -1, tt: -1, t1: tb + .05, dout: .35 }));
  K.go(tb, 2.4, V1);
  K.to('roman-m', 'at.rot', tb, 0, 1.0, 'eio');
  K.to('roman-m', 'at.rx', tb, 0, 1.0, 'eio');
  K.land('ota-a', 1.0, { from: [A0[0], H, 1800], dur: .8, fade: .35, ease: 'eout' });
  K.land('ota-b', 2.0, { from: [B0[0], H, B0[2] - 3000], dur: .9, fade: .5, ease: 'eout' });
  hud({ kind: 'figure', t0: T('twelve') - .15, tt: T('twelve'), stamp: true, t1: T('national'), dout: .35, text: '2012', px: 104, anchor: 'tr', at: [1500, 225], minW: 300, col: 'white' });
  hud({ kind: 'tag', t0: T('that') - .05, t1: T('longer'), dout: .45, name: 'NRO', value: 'NATIONAL RECONNAISSANCE OFFICE', near: NRO, place: 'below', gap: 0 });

  // ── 2 · "told NASA it had two telescopes it no longer needed.": a NASA box lands on the floor farther along on
  //    "NASA"; on "two telescopes" both telescopes glide over to it, and the NRO box goes as they arrive ──
  hud({ kind: 'tag', t0: T('nasa') - .05, t1: T('them') + .1, dout: .35, name: 'NASA', near: NASA, place: 'below', gap: 0, minW: 200 });
  const g0 = T('two'), gd = 1.3;
  K.move('roman-m', g0, A1, gd); K.move('ota-a', g0, A1, gd); K.move('ota-b', g0, B1, gd);

  // ── 3 · "NASA used one of them,": the boxes and the year go; the twin slides back into the dark and fades; the
  //    camera pushes in on the one NASA kept ──
  K.to('ota-b', 'at.z', T('used'), B1[2] - 5000, 1.0, 'ein');
  K.leave('ota-b', T('used') + .35, .6);
  K.go(T('nasa', 1), T('them') + .5, V3);

  // ── 4 · "had the mirror reshaped and resurfaced,": the cell, struts and secondary go; the mirror tips face up,
  //    dull, and lowers onto a polishing machine rising under it; the camera tilts down onto it. On "reshaped" the
  //    brass head comes down on the face and sweeps across it (POLISHING TABLE · L3HARRIS); on "resurfaced" the
  //    face brightens ──
  const t4 = T('had', 1);
  K.leave('ota-a', t4, .4);
  K.to('roman-m', 'at.rx', t4, rad(-90), .65, 'eio');
  K.to('roman-m', 'at.y', t4, 530, .65, 'eio');   // its back on the table (.39 m), its face at 630 mm
  K.ramp('roman-m', 'shine', t4, .6, 1, .4);
  K.land('pol-base', t4 + .15, { lift: 500, dur: .5 });
  K.land('pol-arm', t4 + .15, { lift: 500, dur: .5 });
  K.go(t4, t4 + 1.0, V4);
  const tr = T('reshaped');
  K.to('pol-arm', 'at.y', tr - .12, -120, .25, 'eio');   // the head's face on the mirror's
  [-300, 330, -250, 320, -200, 300].forEach((dx, i) => K.to('pol-arm', 'at.x', tr + .15 + i * .3, P0 + dx, .3, 'eio'));
  hud({ kind: 'tag', t0: tr - .05, t1: T('and', 1), dout: .3, name: 'POLISHING TABLE', value: 'L3HARRIS', near: { id: 'pol-base', p: [1950, 2050, 0] }, place: 'ne', gap: 26, to: { id: 'pol-base', p: [1950, 1960, 0] } });
  K.to('roman-m', 'shine', T('resurfaced'), 1.35, .9, 'eio');

  // ── 5 · "and built Roman around it.": the head lifts and the machine goes; the mirror rises and stands up in its
  //    place facing +x (Roman's aperture); on "Roman" NASA's Roman settles round it from above, see-through (28%), so
  //    the mirror shows inside its barrel; MIRROR · 2.4 m points up at it from under Roman on "around", ROMAN SPACE
  //    TELESCOPE lands above on "it". The camera has pulled back off the table first (from just after "resurfaced")
  //    to Roman at half the width. Roman goes solid on "So" ──
  const t5 = T('and', 1);
  K.to('pol-arm', 'at.y', t5 - .3, 450, .3, 'ein');
  K.leave('pol-arm', t5 - .05, .35);
  K.leave('pol-base', t5, .4);
  K.move('roman-m', t5, M5, .7);
  K.to('roman-m', 'at.rx', t5, 0, .7, 'eio');
  K.to('roman-m', 'at.rot', t5, rad(90), .7, 'eio');
  K.to('roman-m', 'shine', T('around'), 1, .5, 'eio');
  key('roman', 'at.a', 0, 0); key('roman', 'at.a', T('roman'), 0); key('roman', 'at.a', T('roman') + .5, .28, 'eout');
  key('roman', 'at.a', T('so'), .28); key('roman', 'at.a', T('so') + .9, 1, 'eio');
  key('roman', 'at.y', 0, RC[1] + 600); key('roman', 'at.y', T('roman'), RC[1] + 600); key('roman', 'at.y', T('roman') + .8, RC[1], 'eout');
  K.go(T('resurfaced') + .75, T('it', 2), V5);   // pulled back before Roman shows
  hud({ kind: 'tag', t0: T('around') - .05, t1: T('so') + .3, dout: .4, name: 'MIRROR', value: '2.4 m', minW: 200, near: { id: 'roman-m', p: [0, -1950, 0] }, place: 'below', gap: 18, to: { id: 'roman-m', p: [0, -R * .55, 0] } });
  hud({ kind: 'tag', t0: T('it', 2) - .05, t1: T('two', 1) - .35, dout: .35, name: 'ROMAN SPACE TELESCOPE', near: { id: 'roman', p: [0, 2400, 0] }, place: 'above', gap: 30 });

  // ── 6 · "So how does a second-hand mirror see two hundred times more sky in one shot?": Roman goes solid and turns
  //    slowly; on "two hundred" the counter rolls up top right, locked by "times" ──
  K.cam(T('mostly'), V6, 'linear');
  hud({ kind: 'figure', t0: T('two', 1) - .2, t1: null, text: '×#', roll: [T('two', 1), T('times') + .1, 1, 200, 0], unit: 'SKY', label: 'VS HUBBLE IR CAMERA', anchor: 'tr', at: [1500, 225], minW: 360 });

  // ── 7–8 · "Mostly, a camera made of eighteen chips. And then a link that can carry the flood home.": on "mostly" the
  //    camera pushes in a little and keeps turning; on "camera" brackets close round Roman's instrument end (where the
  //    camera is; 04 shows its chips) and the first slot pins at top left on "eighteen chips"; on "And then" the
  //    second slot pins and the brackets go, closing round the antenna's dish on "link" ──
  K.go(T('mostly'), T('made') + .2, V7);
  K.cam(X.L, V8, 'linear');
  hud({ kind: 'slot', t0: T('eighteen') - .1, t1: null, text: '18 CHIPS · 300 MP', at: [400, 120], w: 340 });
  hud({ kind: 'slot', t0: T('and', 2) - .05, t1: null, text: '1.4 TB / DAY', at: [760, 120], w: 340 });
  hud({ kind: 'frame', t0: T('camera') - .05, t1: T('and', 2) - .05, dout: .3, corners: INST, arm: 30, out: 10 });
  hud({ kind: 'frame', t0: T('link') - .05, t1: null, corners: DISH, arm: 16, out: 8 });

  return 'Scene 02: from 01\'s mirror and NRO stamp, the camera pulls back as 2012 stamps down: the mirror in a bare telescope beside an identical twin over an NRO box; both glide to a NASA box; the twin slides away; the mirror tips face up onto a polishing machine (POLISHING TABLE · L3HARRIS), the head sweeps and the face brightens; it stands up and NASA\'s Roman settles round it see-through, the mirror inside (MIRROR · 2.4 m, ROMAN SPACE TELESCOPE), then goes solid; ×200 SKY (VS HUBBLE IR CAMERA) rolls up; brackets close round the instrument end, then the antenna dish; slots 18 CHIPS · 300 MP and 1.4 TB / DAY.';
}
