// Scene 01 · nine-hours (0.00–12.33; docs/roman-telescope/plans/01-05-staging.md). Roman's first picture fills the
// frame; nine hours against more than a month, as two time bars on one scale; the camera pulls back and the picture
// is a curved screen in the void, and a loupe shows how sharp it is; the mirror that took it rises in front of it, and
// Hubble's mirror, the same size, rises beside it. Ends on the two discs side by side over a faint floor grid, the
// pair at 56% of the width centred (770, 500), both tilted back alike so they read as one silver.
// Review 1 (2026-12-09, four specialists): bars, loupe, Hubble rising in frame (it was cut by the left edge), the
// boxes gone before the pull-back (they straddled the screen's edges), the end two-shot larger and higher.
import { kit, fit, rim, distFor } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export const options = { transition: { kind: 'cut', length: 0 } };

export function build(X) {
  const K = kit(X), { T, key, hud } = X;
  // the discs: centre height, radius, thickness at the rim (mm); where they end (centres ±AT), toed in TOE° alike so
  // each shows its outer edge (a slab, not a washer) and the studio's streak in mirror image; tilted back TILT° so a
  // disc seen from a little above shows the wall's lighter upper half; Roman's rises alone at Y5°, turns 3° toward us
  // as it holds, then to TOE° as it slides right: poses whose reflection keeps the studio's -40° strip on its face, a
  // streak from the moment it rises to the end (review 3: at 28° it reflected the dark between the strips, plain grey)
  const H = 1350, R = 1200, TH = 300, AT = 1650, TOE = 25, TILT = 12, Y5 = 22;
  // the Carina screen: width (mm along its arc), its bend, the part of the mosaic shown (its ragged black border left
  // out) and so its height
  const IMG = [5000, 3109], CROP = [.075, .07, .92, .94], W = 12000, ARC = 30;
  const h = W / ((IMG[0] * (CROP[2] - CROP[0])) / (IMG[1] * (CROP[3] - CROP[1]))), arc = rad(ARC), Rc = W / arc, half = Rc * Math.sin(arc / 2), sag = Rc * (1 - Math.cos(arc / 2));
  // a point of the screen, (u, v) fractions of the picture shown (v down), in the screen's own frame
  const onScreen = (u, v) => { const f = (u - .5) * arc; return [Rc * Math.sin(f), (.5 - v) * h, Rc * (1 - Math.cos(f))]; };
  // the image fractions → the picture's
  const pu = u => (u - CROP[0]) / (CROP[2] - CROP[0]), pv = v => (v - CROP[1]) / (CROP[3] - CROP[1]);
  // the camera's three distances: the picture filling the frame (4% over), the screen at 66% of the width (its corner
  // brackets inside the margin), the disc (three-quarters on) at 25% of the width; the screen stands so the last puts
  // the disc at z = 0
  const d1 = distFor(W / 1.04), d4 = distFor(2 * half / .66) + sag, dd = distFor((2 * R * Math.cos(rad(Y5)) + TH * Math.sin(rad(Y5))) / .25), Zs = dd - d4;
  const front = (x, d) => [x, H, Zs, 0, 0, Math.round(d), 26, 0];

  // ── the world ──
  K.camera(front(400, d1), 'Straight on: the picture fills the frame, then the camera pulls back from the screen and settles on the two mirrors.');
  K.studio({ floor: 0, cell: 1200 });
  K.pic('screen', 'carina', W, { x: 0, y: H, z: Zs }, { curve: ARC, crop: CROP, about: 'Roman\'s Carina Nebula picture as a gently curved screen floating in the void.' });
  key('screen', 'dim', 0, 1);
  K.prop('roman-m', 'mirror', { x: 0, y: H, z: 0, rot: rad(-Y5), rx: rad(-TILT) }, { about: 'Roman\'s main mirror, 2.4 m across, one piece with a hole.' });
  K.prop('hubble-m', 'mirror', { x: -AT, y: H, z: 0, rot: rad(TOE), rx: rad(-TILT) }, { about: 'Hubble\'s main mirror: the same size.' });

  // ── 1 · the picture, drifting right (the camera trucks left 400 mm and creeps in 4%); its tag rides on it ──
  K.cam(T('this'), front(0, d1 * .96), 'linear');
  hud({ kind: 'tag', t0: T('carina'), t1: T('and'), dout: .3, name: 'CARINA NEBULA', value: '1,000,000,000 PIXELS', near: { id: 'screen', p: onScreen(.125, .70) }, place: 'right', gap: 0 });

  // ── 2 · nine hours: the counter's box draws on, its figure rolls up and lands on "hours"; its time bar is a sliver ──
  const BAR = 744;   // the bars' scale: a month of hours fills the track
  hud({ kind: 'figure', t0: 2.3, t1: 7.5, dout: .45, text: '#', roll: [2.6, T('hours'), 0, 9, 0], unit: 'HOURS', label: 'ROMAN', anchor: 'tr', at: [1500, 225], minW: 380, bar: { of: BAR } });

  // ── 3 · "earlier telescopes would have needed": the grey box under it draws on, its bar runs the whole track by
  //    "month", where its figure comes ──
  hud({ kind: 'figure', t0: T('earlier'), tt: T('month'), t1: 7.5, dout: .45, text: '> 1 MONTH', px: 56, label: 'EARLIER TELESCOPES', anchor: 'tr', at: [1500, 432], col: 'old', minW: 380, bar: { of: BAR, v: BAR, t0: T('earlier') + .35, t1: T('month') } });

  // ── 4 · "this size": the boxes go as the camera pulls back; the picture is a screen, brackets snap onto its corners ──
  K.go(T('this'), T('this') + .8, front(0, d4));
  const corner = (sx, sy) => ({ id: 'screen', p: [sx * half, sy * h / 2, sag] });
  hud({ kind: 'frame', t0: T('this') + .5, t1: T('and'), dout: .3, corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], arm: 34, out: 10 });

  // ── 5 · "this sharp": a loupe on a star cluster, its inset grown out of it at the picture's own pixels; it holds
  //    while the mirror rises (review 2: it was on for 0.7 s) ──
  const C = [3865, 2503], S = 240, crop = [(C[0] - S / 2) / IMG[0], (C[1] - S / 2) / IMG[1], (C[0] + S / 2) / IMG[0], (C[1] + S / 2) / IMG[1]];
  hud({ kind: 'loupe', t0: T('this', 1), gt: T('this', 1) + .12, t1: T('mirror') + .05, dout: .3, src: 'carina', crop,
    spot: [{ id: 'screen', p: onScreen(pu(crop[0]), pv(crop[1])) }, { id: 'screen', p: onScreen(pu(crop[2]), pv(crop[3])) }], box: [1160, 180, 290, 290] });

  // ── 6 · "and the mirror": it rises in front of the screen and lands on "mirror"; then the screen dims and sinks
  //    down and back (so its top edge drops below the disc's tag before the tag comes), and the floor comes under it ──
  K.land('roman-m', T('and') - .1, { from: [0, H - 6500, 0], dur: .55, fade: .2 });
  hud({ kind: 'tag', t0: T('mirror') + .55, t1: null, name: 'ROMAN', value: 'PRIMARY MIRROR', near: { id: 'roman-m', p: [0, R, 0] }, place: 'above', gap: 24 });
  K.to('roman-m', 'at.rot', T('mirror') + .1, rad(-Y5 + 3), T('is') - T('mirror') - .1, 'linear');
  K.to('screen', 'dim', T('mirror'), .3, 1.0, 'eio');
  K.to('screen', 'at.z', T('mirror'), Zs - 6000, 1.0, 'eio');
  K.to('screen', 'at.y', T('mirror'), H - 2500, 1.0, 'eio');
  K.ramp('studio', 'floor', T('mirror') + .1, 1.3, 0, 1, 'eio');

  // ── 7 · "is no bigger than Hubble's": the screen goes; Roman's slides right, turning in; Hubble's rises beside it, the same
  //    size, turned alike in mirror image, its tag landing with it on "Hubble's"; the camera eases to the two-shot and
  //    settles just before the cut ──
  const t7 = T('is');
  K.leave('screen', t7, .5);
  // (Roman's is clear of Hubble's place before Hubble's shows: at 1.0 s their rims met at 11.0)
  K.move('roman-m', t7, [AT, H, 0], .75);
  K.to('roman-m', 'at.rot', t7, rad(-TOE), .75, 'eio');
  K.land('hubble-m', T("hubble's") - .45, { from: [-AT, H - 3000, 0], dur: .45, fade: .25 });
  hud({ kind: 'tag', t0: T("hubble's") - .2, t1: null, name: 'HUBBLE', value: 'PRIMARY MIRROR', near: { id: 'hubble-m', p: [0, R, 0] }, place: 'above', gap: 24, col: 'amber' });
  const two = fit('two', [...rim([-AT, H, 0], R, TOE, TH, 16, TILT), ...rim([AT, H, 0], R, -TOE, TH, 16, TILT)], { pad: .215, du: -.0375, dv: .11 });
  K.go(t7 + .06, X.L - .25, two);

  return 'Scene 01: the Carina picture full frame (tag riding on it; 9 HOURS and > 1 MONTH as time bars on one scale), the pull-back to a curved screen with a loupe on a star cluster, Roman\'s mirror rising, Hubble\'s rising beside it; ends on the two-shot over the floor grid.';
}
