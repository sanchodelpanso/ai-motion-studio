// Scene 01 · nine-hours (0.00–20.92; docs/roman-telescope/plans/01-05-staging.md). The creator's keyframe of
// 2026-12-09 (four panels), its retention notes, and the hook re-voiced to them the same day: "A billion pixels. Of
// the Carina Nebula. Earlier telescopes would have needed more than a month for a patch this size, this sharp. Roman,
// NASA's newest telescope, did it in nine hours. And its mirror is no bigger than Hubble's: the exact same two point
// four metres. In fact, it was built… for America's spy-satellite agency."
// The opening is already moving (a fast push into the picture's core as its pixel count rolls up); > 1 MONTH slams
// down in red; the camera pulls back to the picture as a curved screen, a loupe on a dust pillar (HUBBLE-LEVEL
// RESOLUTION); Roman's 9 HOURS runs like a stopwatch and locks, and the month is struck out; Roman's mirror swings in,
// and the camera travels to it and Hubble's side by side on a glossy floor, their tags gaining 2.4 m as it is said;
// the camera leans in to Roman's and NRO stamps onto it on "spy-satellite agency". Scene 02 opens on that frame.
// Reviews (2026-12-09, two rounds of four on the first cut of this staging): bars on one scale, tags never sliding
// across a disc, the pair tagged together, chrome that reads, a strike that leaves the figure readable.
import { kit, fit, rim, distFor } from './stage.mjs';

const rad = d => d * Math.PI / 180;
// the discs: centre height, radius, thickness (mm); where they end (centres ±AT), toed out TOE° alike so each faces
// its tag and shows its inner rim (the keyframe); tilted back TILT° so, from the two-shot's 10° above, the studio
// wall's lit edge crosses the face below its middle (chrome: light over a dark band). Scene 02 starts from them.
export const DISC = { H: 1350, R: 1200, TH: 250, AT: 1700, TOE: 25, TILT: 9.5, FZ: 100 };
const { H, R, TH, AT, TOE, TILT, FZ } = DISC;
// the last frame, which scene 02 opens on: the camera leaning in to Roman's disc (left of centre), its tag, the stamp
export const END = {
  view: () => fit('two', rim([AT, H, 0], R, TOE, TH, 16, TILT), { pad: .19, du: -.28, dv: .14 }),
  lean: () => fit('two', rim([AT, H, 0], R, TOE, TH, 16, TILT), { pad: .2, du: -.28, dv: .14 }),
  tag: (o) => ({ kind: 'tag', name: 'ROMAN', value: 'PRIMARY MIRROR', minW: 340, near: { id: 'roman-m', p: [R * .55, R * 1.22, 0] }, place: 'ne', gap: 30, to: { id: 'roman-m', p: [R * .45, R * .5, FZ] }, ...o }),
  stamp: (o) => ({ kind: 'figure', stamp: true, text: 'NRO', px: 92, label: 'NATIONAL RECONNAISSANCE OFFICE', lpx: 26, at: [1165, 470], col: 'white', minW: 470, ...o }),
};
export const options = { transition: { kind: 'cut', length: 0 } };

export function build(X) {
  const K = kit(X), { T, key, hud } = X;
  // the Carina screen: width (mm along its arc), its bend, the part of the mosaic shown (its ragged black border left
  // out) and so its height
  const IMG = [5000, 3109], CROP = [.075, .07, .92, .94], W = 12000, ARC = 30;
  const h = W / ((IMG[0] * (CROP[2] - CROP[0])) / (IMG[1] * (CROP[3] - CROP[1]))), arc = rad(ARC), Rc = W / arc, half = Rc * Math.sin(arc / 2), sag = Rc * (1 - Math.cos(arc / 2));
  // a point of the screen, (u, v) fractions of the picture shown (v down), in the screen's own frame
  const onScreen = (u, v) => { const f = (u - .5) * arc; return [Rc * Math.sin(f), (.5 - v) * h, Rc * (1 - Math.cos(f))]; };
  // the image fractions → the picture's
  const pu = u => (u - CROP[0]) / (CROP[2] - CROP[0]), pv = v => (v - CROP[1]) / (CROP[3] - CROP[1]);
  // the pull-back's frame: the screen at 66% of the width, shifted XP px left so the two boxes keep a column of their
  // own on the right (the camera stands XS mm right of the screen's middle)
  const d4 = distFor(2 * half / .66) + sag, XP = 210, XS = XP * 2 * half / (1600 * .66);
  // Roman's disc in the foreground, as the keyframe's third panel: turned Y1° toward the middle, 19% of the frame's
  // width, centred at (FX, FY) px of the pull-back's frame; at depth Dm. The screen stands so that disc is at z = 0.
  const Y1 = 35, FX = 1200, FY = 662;
  const Dm = distFor((2 * R * Math.cos(rad(Y1)) + TH * Math.sin(rad(Y1))) / .19), th = Math.tan(rad(13));
  const d1 = distFor(W / 1.04), Zs = Dm - d4;
  const P1 = [Math.round(XS + (FX / 800 - 1) * th * 16 / 9 * Dm), Math.round(H - (FY / 450 - 1) * th * Dm), 0];
  const front = (x, d, y = H) => [Math.round(x), Math.round(y), Zs, 0, 0, Math.round(d), 26, 0];
  // the picture's blazing core (the blue cavity), where the opening pushes in
  const core = onScreen(.48, .6);

  // ── the world ──
  K.camera(front(0, d1), 'Straight on: the picture fills the frame and the camera pushes into its core, then pulls back from the screen and travels to the two mirrors, leaning in to Roman\'s at the end.');
  K.studio({ floor: 0, cell: 1200 });
  K.pic('screen', 'carina', W, { x: 0, y: H, z: Zs }, { curve: ARC, crop: CROP, about: 'Roman\'s Carina Nebula picture as a gently curved screen floating in the void.' });
  key('screen', 'dim', 0, 1);
  K.prop('roman-m', 'mirror', { x: P1[0], y: P1[1], z: P1[2], rot: rad(-80), rx: rad(-TILT) }, { about: 'Roman\'s main mirror, 2.4 m across, one piece with a hole.' });
  K.prop('hubble-m', 'mirror', { x: -AT, y: H, z: 0, rot: rad(-80), rx: rad(-TILT) }, { about: 'Hubble\'s main mirror: the same size.' });

  // ── 1 · "A billion pixels. Of the Carina Nebula.": already moving, a fast push into the core (cubic out from the
  //    first frame), then a slow creep; the tag lands on "billion", its pixel count rolling up ──
  K.go(0, 2.4, front(core[0], d1 * .72, H + core[1]), 'eout');
  K.cam(T('this'), front(core[0], d1 * .64, H + core[1]), 'linear');
  const roll = [], r0 = T('billion'), r1 = T('pixels') + .25;   // lands as "pixels" is said
  for (let i = 0; i <= 24; i++) { const p = i / 24, v = Math.round(1e9 * (1 - Math.pow(1 - p, 3)) / (p < 1 ? 1237 : 1)) * (p < 1 ? 1237 : 1); roll.push([+(r0 + p * (r1 - r0)).toFixed(3), `${v.toLocaleString('en-US')} PIXELS`]); }
  hud({ kind: 'tag', t0: T('billion') - .05, t1: T('this'), dout: .35, name: 'CARINA NEBULA', vt: roll, at: [800, 668], align: 'center', px: 46, vpx: 30, minW: 400 });

  // ── 2 · "Earlier telescopes would have needed more than a month": a red box draws on at the top right, its time bar
  //    runs the whole track by "month", where > 1 MONTH slams down ──
  const BAR = 744;   // the bars' scale: a month of hours fills the track
  const tOut = T('and') - .2;   // the boxes go as the mirror swings in
  hud({ kind: 'figure', t0: T('earlier'), tt: T('month'), stamp: true, strike: T('hours') + .2, t1: tOut, dout: .35, text: '> 1 MONTH', px: 56, label: 'EARLIER TELESCOPES', anchor: 'tr', at: [1520, 88], col: 'red', minW: 360, bar: { of: BAR, v: BAR, t0: T('earlier') + .35, t1: T('month') } });

  // ── 3 · "for a patch this size,": the camera pulls back; the picture is a screen, left of the boxes' column;
  //    brackets snap onto its corners, then give way to the loupe ──
  K.go(T('this'), T('this') + 1.0, front(XS, d4));
  const corner = (sx, sy) => ({ id: 'screen', p: [sx * half, sy * h / 2, sag] });
  hud({ kind: 'frame', t0: T('this') + .5, t1: T('this', 1) + .05, dout: .25, corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], arm: 34, out: 10 });

  // ── 4 · "this sharp.": a loupe on a dark dust pillar with spiked stars, low on the picture's left; its inset grows
  //    up to the picture's top left corner, inside it, at the picture's own pixels, labelled; it holds through "nine hours" ──
  const C = [1010, 2010], S = 260, crop = [(C[0] - S / 2) / IMG[0], (C[1] - S / 2) / IMG[1], (C[0] + S / 2) / IMG[0], (C[1] + S / 2) / IMG[1]];
  hud({ kind: 'loupe', t0: T('this', 1), gt: T('this', 1) + .12, t1: T('hours') + .3, dout: .3, src: 'carina', crop, label: 'HUBBLE-LEVEL RESOLUTION', lpx: 22,
    spot: [{ id: 'screen', p: onScreen(pu(crop[0]), pv(crop[1])) }, { id: 'screen', p: onScreen(pu(crop[2]), pv(crop[3])) }], box: [96, 128, 320, 320] });

  // ── 5 · "Roman, NASA's newest telescope, did it in nine hours.": Roman's counter draws on under the red box on
  //    "Roman" and runs like a stopwatch at an even pace (8 on "nine"), locking (a flash) on "hours"; its bar is a
  //    sliver; the month is struck out right after ──
  hud({ kind: 'figure', t0: T('roman') - .1, t1: tOut, dout: .35, text: '#', roll: [T('roman') + .1, T('hours'), 0, 9, 0, 'lin'], unit: 'HOURS', label: 'ROMAN', anchor: 'tr', at: [1520, 262], minW: 360, bar: { of: BAR } });

  // ── 6 · "And its mirror": the boxes go; Roman's chrome disc swings in from the right into the foreground and lands
  //    on "mirror", a streak across its face, the picture through its hole ──
  K.cam(T('is'), front(XS, d4 * .985), 'linear');   // the hold creeps in
  K.land('roman-m', T('and') - .15, { from: [P1[0] + 4200, P1[1], P1[2]], dur: .5, fade: .12 });
  K.to('roman-m', 'at.rot', T('and') - .15, rad(-Y1), .5, 'eout');

  // ── 7 · "is no bigger than Hubble's: the exact same two point four metres.": the screen goes as the glossy floor
  //    comes; Roman's disc rises and slides to its place, swinging round to face out, done as Hubble's lands on
  //    "Hubble's"; both are tagged as it lands, and each tag gains 2.4 m on "two point four metres" ──
  const t7 = T('is');
  K.to('screen', 'dim', t7, .3, .5, 'eio');
  K.to('screen', 'at.z', t7, Zs - 6000, .8, 'ein');
  K.leave('screen', t7 + .05, .5);
  K.to('roman-m', 'at.x', t7 - .05, AT, .72, 'eio');
  K.to('roman-m', 'at.y', t7 - .05, H, .6, 'eout');
  K.to('roman-m', 'at.rot', t7 - .05, rad(TOE), .72, 'eio');
  K.ramp('studio', 'floor', t7 + .1, .8, 0, 1, 'eio');
  K.land('hubble-m', T("hubble's") - .48, { from: [-AT - 5200, H, 0], dur: .5, fade: .12 });
  K.to('hubble-m', 'at.rot', T("hubble's") - .48, rad(-TOE), .5, 'eout');
  const mm = [[T('two'), 'PRIMARY MIRROR · 2.4 m']];
  hud(END.tag({ t0: T("hubble's") - .1, t1: null, vt: mm }));
  hud({ kind: 'tag', t0: T("hubble's") - .1, t1: T('fact'), dout: .4, name: 'HUBBLE', value: 'PRIMARY MIRROR', vt: mm, minW: 340, col: 'amber', near: { id: 'hubble-m', p: [-R * .55, R * 1.22, 0] }, place: 'nw', gap: 30, to: { id: 'hubble-m', p: [-R * .45, R * .5, FZ] } });
  const two = fit('two', [...rim([-AT, H, 0], R, -TOE, TH, 16, TILT), ...rim([AT, H, 0], R, TOE, TH, 16, TILT)], { pad: .2, du: 0, dv: 0 });
  K.go(t7 + .06, T('two') - .3, two);

  // ── 8 · "In fact, it was built… for America's spy-satellite agency.": Hubble's mirror and tag go, and the camera
  //    leans in to Roman's disc (60% of the height, left of centre so it and the stamp sit centred as a pair, its tag
  //    above right); on "spy-satellite" NRO stamps down to its right, the agency's name over it (a name, not the
  //    line). Scene 02 opens on this frame. ──
  K.cam(T('fact'), fit('two', [...rim([-AT, H, 0], R, -TOE, TH, 16, TILT), ...rim([AT, H, 0], R, TOE, TH, 16, TILT)], { pad: .195, du: 0, dv: 0 }), 'linear');   // the two-shot creeps
  K.to('hubble-m', 'at.x', T('fact'), -AT - 4200, .75, 'ein');
  K.leave('hubble-m', T('fact') + .3, .45);
  K.go(T('fact') - .1, T('fact') + 1.25, END.lean());   // done as Hubble's is gone
  K.cam(X.L, END.view(), 'linear');
  hud(END.stamp({ t0: T('spy-satellite') - .12, tt: T('spy-satellite'), t1: null }));

  return 'Scene 01: a fast push into the Carina picture (1,000,000,000 PIXELS rolling up), > 1 MONTH slammed down in red, the pull-back to a curved screen with a loupe (HUBBLE-LEVEL RESOLUTION), Roman\'s 9 HOURS running and locking as the month is struck out, Roman\'s mirror swinging into the foreground, the two mirrors side by side on a glossy floor tagged 2.4 m each, then Hubble\'s slides away and the camera leans in to Roman\'s as NRO · NATIONAL RECONNAISSANCE OFFICE stamps beside it.';
}
