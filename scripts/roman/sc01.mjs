// Scene 01 · nine-hours (0.00–12.33; docs/roman-telescope/plans/01-05-staging.md). The creator's keyframe of
// 2026-12-09 (four panels) and its retention notes: the opening is already moving (a fast push into the Carina
// picture's core as its pixel count rolls up), 9 HOURS locks like a stopwatch, > 1 MONTH slams down in red and is
// struck out, the camera pulls back to the picture as a curved screen with a loupe on a star cluster (HUBBLE-LEVEL
// RESOLUTION), Roman's mirror swings into the foreground, and the camera travels to the two mirrors side by side on a
// glossy floor, each tagged 2.4 m, under 200× MORE SKY PER SHOT. Ends on that two-shot: the pair at 53% of the width
// centred (800, 465), toed out alike so each faces its tag.
// Reviews of the first version (2026-12-09, four rounds): bars on one scale, the loupe held, tags on dark ground or
// whole on the picture, Hubble's tag landing with its disc, the discs never touching, mirrors read as one metal.
import { kit, fit, rim, distFor } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export const options = { transition: { kind: 'cut', length: 0 } };

export function build(X) {
  const K = kit(X), { T, key, hud } = X;
  // the discs: centre height, radius, thickness (mm); where they end (centres ±AT), toed out TOE° alike so each faces
  // its tag and shows its inner rim (the keyframe), its face reflecting the studio's ±61° strip as a streak; tilted
  // back TILT° so, from the two-shot's 10° above, the face shows the studio's horizon just below its middle (chrome:
  // light over dark; a flat face reflects 2·TILT − 10° at its centre)
  const H = 1350, R = 1200, TH = 250, AT = 1700, TOE = 25, TILT = 9.5, FZ = 100;
  // the Carina screen: width (mm along its arc), its bend, the part of the mosaic shown (its ragged black border left
  // out) and so its height
  const IMG = [5000, 3109], CROP = [.075, .07, .92, .94], W = 12000, ARC = 30;
  const h = W / ((IMG[0] * (CROP[2] - CROP[0])) / (IMG[1] * (CROP[3] - CROP[1]))), arc = rad(ARC), Rc = W / arc, half = Rc * Math.sin(arc / 2), sag = Rc * (1 - Math.cos(arc / 2));
  // a point of the screen, (u, v) fractions of the picture shown (v down), in the screen's own frame
  const onScreen = (u, v) => { const f = (u - .5) * arc; return [Rc * Math.sin(f), (.5 - v) * h, Rc * (1 - Math.cos(f))]; };
  // the image fractions → the picture's
  const pu = u => (u - CROP[0]) / (CROP[2] - CROP[0]), pv = v => (v - CROP[1]) / (CROP[3] - CROP[1]);
  // Roman's disc in the foreground, as the keyframe's third panel: turned Y1° toward the middle, 19% of the frame's
  // width, centred at (FX, FY) px of the pull-back's frame; at depth Dm. The screen stands so that disc is at z = 0.
  const Y1 = 35, FX = 1200, FY = 662;
  const Dm = distFor((2 * R * Math.cos(rad(Y1)) + TH * Math.sin(rad(Y1))) / .19), th = Math.tan(rad(13));
  const d1 = distFor(W / 1.04), d4 = distFor(2 * half / .66) + sag, Zs = Dm - d4;
  const P1 = [Math.round((FX / 800 - 1) * th * 16 / 9 * Dm), Math.round(H - (FY / 450 - 1) * th * Dm), 0];
  const front = (x, d, y = H) => [Math.round(x), Math.round(y), Zs, 0, 0, Math.round(d), 26, 0];
  // the picture's blazing core (the blue cavity), where the opening pushes in
  const core = onScreen(.48, .6);

  // ── the world ──
  K.camera(front(0, d1), 'Straight on: the picture fills the frame and the camera pushes into its core, then pulls back from the screen and travels to the two mirrors.');
  K.studio({ floor: 0, cell: 1200 });
  K.pic('screen', 'carina', W, { x: 0, y: H, z: Zs }, { curve: ARC, crop: CROP, about: 'Roman\'s Carina Nebula picture as a gently curved screen floating in the void.' });
  key('screen', 'dim', 0, 1);
  K.prop('roman-m', 'mirror', { x: P1[0], y: P1[1], z: P1[2], rot: rad(-80), rx: rad(-TILT) }, { about: 'Roman\'s main mirror, 2.4 m across, one piece with a hole.' });
  K.prop('hubble-m', 'mirror', { x: -AT, y: H, z: 0, rot: rad(-80), rx: rad(-TILT) }, { about: 'Hubble\'s main mirror: the same size.' });

  // ── 1 · already moving: a fast push into the core (cubic out from the first frame), then a slow creep; the tag lands
  //    on "billion", its pixel count rolling up ──
  K.go(0, 2.4, front(core[0], d1 * .72, H + core[1]), 'eout');
  K.cam(T('this'), front(core[0], d1 * .64, H + core[1]), 'linear');
  const roll = [], r0 = T('billion') + .1, r1 = r0 + .8;
  for (let i = 0; i <= 24; i++) { const p = i / 24, v = Math.round(1e9 * (1 - Math.pow(1 - p, 3)) / (p < 1 ? 1237 : 1)) * (p < 1 ? 1237 : 1); roll.push([+(r0 + p * (r1 - r0)).toFixed(3), `${v.toLocaleString('en-US')} PIXELS`]); }
  hud({ kind: 'tag', t0: T('billion') - .05, t1: T('this'), dout: .35, name: 'CARINA NEBULA', vt: roll, at: [800, 668], align: 'center', px: 46, vpx: 30, minW: 400 });

  // ── 2 · nine hours: the counter's box draws on with its figure rolling up like a stopwatch from the start, and it
  //    locks (a flash) on "hours"; its time bar is a sliver ──
  const BAR = 744;   // the bars' scale: a month of hours fills the track
  hud({ kind: 'figure', t0: 2.1, t1: 7.5, dout: .45, text: '#', roll: [2.2, T('hours'), 0, 9, 0], unit: 'HOURS', label: 'ROMAN', anchor: 'tr', at: [1500, 225], minW: 380, bar: { of: BAR } });

  // ── 3 · "earlier telescopes would have needed": the red box under it draws on, its bar runs the whole track by
  //    "month", where > 1 MONTH slams down; then it is struck out ──
  hud({ kind: 'figure', t0: T('earlier'), tt: T('month'), stamp: true, strike: T('month') + .7, t1: 7.5, dout: .45, text: '> 1 MONTH', px: 56, label: 'EARLIER TELESCOPES', anchor: 'tr', at: [1500, 432], col: 'red', minW: 380, bar: { of: BAR, v: BAR, t0: T('earlier') + .35, t1: T('month') } });

  // ── 4 · "this size": the boxes go as the camera pulls back from the core; the picture is a screen, brackets snap
  //    onto its corners ──
  K.go(T('this'), T('this') + 1.0, front(0, d4));
  const corner = (sx, sy) => ({ id: 'screen', p: [sx * half, sy * h / 2, sag] });
  hud({ kind: 'frame', t0: T('this') + .5, t1: T('and'), dout: .3, corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], arm: 34, out: 10 });

  // ── 5 · "this sharp": a loupe on a knot of glowing gas with two spiked stars, mid-right on the picture (clear of
  //    where the mirror swings in), its inset grown out of it at the picture's own pixels, labelled; it holds while
  //    the mirror swings in, its caption well above the disc, and is gone before the disc moves on ──
  const C = [3440, 1330], S = 260, crop = [(C[0] - S / 2) / IMG[0], (C[1] - S / 2) / IMG[1], (C[0] + S / 2) / IMG[0], (C[1] + S / 2) / IMG[1]];
  hud({ kind: 'loupe', t0: T('this', 1), gt: T('this', 1) + .12, t1: T('is') - .45, dout: .3, src: 'carina', crop, label: 'HUBBLE-LEVEL RESOLUTION', lpx: 22,
    spot: [{ id: 'screen', p: onScreen(pu(crop[0]), pv(crop[1])) }, { id: 'screen', p: onScreen(pu(crop[2]), pv(crop[3])) }], box: [1130, 84, 330, 330] });

  // ── 6 · "and the mirror": it swings in from the right into the foreground, below the loupe, and lands on "mirror";
  //    its tag comes to its left, on the picture, with a leader to its face ──
  K.land('roman-m', T('and') - .1, { from: [P1[0] + 4200, P1[1], P1[2]], dur: .5, fade: .12 });
  K.to('roman-m', 'at.rot', T('and') - .1, rad(-Y1), .5, 'eout');
  // (it lands on "mirror" as the disc settles, solid by the time "that did it" is said, and fades as the disc moves on:
  //  sliding it to its new place crossed the disc; it comes back there with Hubble's, the pair tagged together)
  hud({ kind: 'tag', t0: T('mirror') - .2, din: .2, t1: T('is') - .1, dout: .25, name: 'ROMAN', value: 'PRIMARY MIRROR · 2.4 m', near: { id: 'roman-m', p: [-R * 1.02, -R * .2, 0] }, place: 'left', gap: 34, to: { id: 'roman-m', p: [-R * .55, -R * .1, FZ] } });

  // ── 7 · "is no bigger than Hubble's": the screen goes as the floor comes (one change of set); Roman's rises and
  //    slides to its place, swinging round to face out to its tag, done before Hubble's lands; Hubble's swings in
  //    from the left, tagged as it comes, and lands on "Hubble's"; 200× MORE SKY PER SHOT (cyan: Roman's) snaps in
  //    under the pair on the bass hit (against Hubble's infrared camera, as checked); the camera has settled by then ──
  const t7 = T('is');
  K.cam(t7, front(0, d4 * .985), 'linear');   // the hold creeps in while the mirror swings in
  K.to('screen', 'dim', t7, .3, .5, 'eio');
  K.to('screen', 'at.z', t7, Zs - 6000, .8, 'ein');
  K.leave('screen', t7 + .05, .5);
  K.to('roman-m', 'at.x', t7 - .1, AT, .95, 'eio');
  K.to('roman-m', 'at.y', t7 - .1, H, .8, 'eout');
  K.to('roman-m', 'at.rot', t7 - .1, rad(TOE), .95, 'eio');
  K.ramp('studio', 'floor', t7 + .1, .8, 0, 1, 'eio');
  K.land('hubble-m', T("hubble's") - .5, { from: [-AT - 5200, H, 0], dur: .5, fade: .12 });
  K.to('hubble-m', 'at.rot', T("hubble's") - .5, rad(-TOE), .5, 'eout');
  hud({ kind: 'tag', t0: T("hubble's") - .42, t1: null, name: 'ROMAN', value: 'PRIMARY MIRROR · 2.4 m', near: { id: 'roman-m', p: [R * .55, R * 1.22, 0] }, place: 'ne', gap: 30, to: { id: 'roman-m', p: [R * .45, R * .5, FZ] } });
  hud({ kind: 'tag', t0: T("hubble's") - .42, t1: null, name: 'HUBBLE', value: 'PRIMARY MIRROR · 2.4 m', col: 'amber', near: { id: 'hubble-m', p: [-R * .55, R * 1.22, 0] }, place: 'nw', gap: 30, to: { id: 'hubble-m', p: [-R * .45, R * .5, FZ] } });
  hud({ kind: 'tag', t0: T("hubble's") + .35, din: .12, t1: null, name: '200× MORE SKY PER SHOT', value: 'VS HUBBLE IR CAMERA', at: [800, 786], align: 'center', px: 44, vpx: 26 });
  const two = fit('two', [...rim([-AT, H, 0], R, -TOE, TH, 16, TILT), ...rim([AT, H, 0], R, TOE, TH, 16, TILT)], { pad: .2, du: 0, dv: 0 });
  K.go(t7 + .06, X.L - .5, two);   // settled as the line lands; the next scene opens on this frame

  return 'Scene 01: a fast push into the Carina picture (1,000,000,000 PIXELS rolling up), 9 HOURS locking against > 1 MONTH slammed down in red and struck out, the pull-back to a curved screen with a loupe (HUBBLE-LEVEL RESOLUTION), Roman\'s mirror swinging into the foreground, then the two mirrors side by side on a glossy floor, tagged 2.4 m each, under 200× MORE SKY PER SHOT.';
}
