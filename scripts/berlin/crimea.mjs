// Chapter 3 "Crimea" (crimea → same-lens) as one shot on the desk (docs/berlin-rest-plan.md): from chapter 2's map of
// his seven fronts down to a hand-drawn map of the peninsula; a frame of the shore too narrow for the battlefield, the
// tripod, three exposures panned and joined by hand; the flag other photographers looked for against what he pointed
// his lens at; the horses; then the road to Berlin on the map, where chapter 4 opens.
import { FR, R, INK, deg } from './kit.mjs';

export function build(X) {
  const { T, S1, node, key, arrive, leave, draw, pulse, steady, at, P, note, tag, print, ink, ratio, dress, C, Cxz } = X;
  const A = 'crimea', B = 'tripod', Pa = 'panorama', O = 'other-lenses', H = 'horses', S = 'same-lens';
  X.ST = { map: [-1650, 1050], shore: [-1650, 2150], flag: [-250, 2150], horses: [-250, 1150] };
  X.desk();
  dress([['scrap', 'shore', 560, 280, 8, 'notebook-scrap', 360, .4], ['pen', 'flag', 560, -330, -24, 'pen', 360, 4], ['kraft', 'horses', 620, 320, -8, 'kraft-envelope', 400, .3], ['scrap-b', 'map', -40, 650, -5, 'notebook-scrap', 340, .4]]);

  // ── the map of Europe as chapter 2 left it: his seven fronts, the tag ──
  const mw = 1000, md = mw * ratio('map-of-europe'), MP = (u, v) => [X.ST.map[0] + (u - .5) * mw, X.ST.map[1] + (v - .5) * md];
  node({ id: 'map', type: 'sheet', about: 'A map of Europe.', at: { x: X.ST.map[0], z: X.ST.map[1], rot: deg(-1) }, params: { img: 'map-of-europe', w: mw, ratio: ratio('map-of-europe'), lift: 2.5, light: .82, sat: .55 } });
  const FRONTS = [[.63, .3], [.618, .365], [.603, .425], [.596, .485], [.607, .54], [.632, .585], [.668, .615]];
  FRONTS.forEach(([u, v], i) => { const id = `front-${i}`, a = MP(u + .022, v - .03), b = MP(u + .04, v), c = MP(u + .022, v + .03);
    ink(id, [a, MP(u - .002, v - .008), MP(u - .002, v + .008), c], { w: 4.6, head: 0, y: 4, about: 'One of the seven fronts he worked on.' });
    node({ id: `${id}-a`, type: 'ink', about: 'Its push west.', params: { pts: [b, MP(u - .04, v)].map(([x, z]) => [Math.round(x), Math.round(z)]), w: 3.4, col: R, head: 1, y: 4 } });
    // "one of those fronts took him to Crimea": all but the southern one fade back; at the end the rest go too
    if (i < 6) { key(id, 'draw', 0, 1); key(id, 'draw', T(A, 'fronts') - .1 + i * .05, 1); key(id, 'draw', T(A, 'took') + i * .05, 0, 'eio'); key(`${id}-a`, 'draw', 0, 1); key(`${id}-a`, 'draw', T(A, 'fronts') - .1 + i * .05, 1); key(`${id}-a`, 'draw', T(A, 'took') + i * .05, 0, 'eio'); }
    else { key(id, 'draw', 0, 1); key(id, 'draw', T(S, 'year') - .2, 1); key(id, 'draw', T(S, 'later'), 0, 'eio'); key(`${id}-a`, 'draw', 0, 1); key(`${id}-a`, 'draw', T(S, 'year') - .2, 1); key(`${id}-a`, 'draw', T(S, 'later'), 0, 'eio'); }
  });
  tag('t-7', '7 FRONTS', '1943 – 1945', ...MP(.86, .33), { rot: 6, w: 260, px: 30, about: 'A tag: seven fronts.', away: [0, -900] }); leave('t-7', T(A, 'took'), .7);

  // ── CRIMEA ── a hand-drawn map of the peninsula slides over the big map's Crimea: the coast, the spring campaign's
  // arrows closing on Sevastopol, pins at Sevastopol and Cape Chersonesus with his frames from each
  const cw = 760, cd = 532, [cx, cz] = MP(.695, .635);
  // longitude and latitude onto the sheet (a plain equirectangular sketch at 45° N: 1.834 mm a km)
  const UV = (lon, lat) => [+(((lon - 32.4) * 78.7 * 1.834 + 68) / cw).toFixed(4), +(((46.25 - lat) * 111 * 1.834 + 74) / cd).toFixed(4)];
  const COAST = [[33.7, 46.12], [33.3, 45.98], [32.95, 45.85], [32.72, 45.72], [32.58, 45.58], [32.49, 45.38], [32.75, 45.32], [33.02, 45.37], [33.37, 45.19], [33.56, 45.06], [33.58, 44.9], [33.54, 44.72], [33.52, 44.62],
    [33.38, 44.58], [33.48, 44.5], [33.6, 44.48], [33.73, 44.39], [34.17, 44.49], [34.41, 44.67], [34.97, 44.84], [35.38, 45.03], [35.62, 45.06], [35.98, 45.02], [36.42, 45.1], [36.47, 45.36], [36.63, 45.45],
    [36.2, 45.47], [35.7, 45.4], [35.3, 45.36], [35.05, 45.32], [34.75, 45.55], [34.55, 45.85], [34.4, 45.98], [34.15, 45.8], [33.9, 45.9], [33.75, 46.05], [33.7, 46.12]].map(([lo, la]) => UV(lo, la));
  const SEV = UV(33.52, 44.61), CHE = UV(33.38, 44.585);
  const ARROWS = [[[33.75, 46.2], [33.95, 45.6], [34.05, 45.1], [33.75, 44.72]], [[34.42, 46.1], [34.35, 45.55], [34.15, 45.05], [33.8, 44.76]], [[36.35, 45.33], [35.7, 45.22], [35.0, 45.08], [34.2, 44.93], [33.85, 44.8]]];
  node({ id: 'cmap', type: 'sheet', about: 'A hand-drawn map of Crimea: its coast, the spring 1944 campaign\'s arrows closing on Sevastopol.', at: { x: cx, z: cz, rot: deg(-2) }, params: {
    img: 'printer-paper', w: cw, ratio: +(cd / cw).toFixed(4), lift: 22, light: .93, from: [900, -60], away: [1100, 0],
    lines: [{ pts: COAST, col: '#2b2824', w: 2.2, ch: 'a1' }, ...ARROWS.map((a, i) => ({ pts: a.map(([lo, la]) => UV(lo, la)), col: R, w: 4.5, head: 1, ch: ['a2', 'a3', 'a4'][i] }))],
    fields: [{ at: [.6, .42], text: 'CRIMEA', px: 34, font: 'marker', col: INK, align: 'center' }, { at: [.55, .93], text: 'BLACK SEA', px: 20, font: 'hand', face: 'strong', col: '#3b5a8a', align: 'center' },
      { at: [.85, .2], text: 'Sea of Azov', px: 17, font: 'hand', face: 'strong', col: '#3b5a8a', align: 'center' },
      { at: [SEV[0] + .03, SEV[1] - .01], text: 'Sevastopol', px: 17, font: 'hand', face: 'strong', col: INK, ch: 'type2' }, { at: [CHE[0] - .02, CHE[1] + .07], text: 'Cape Chersonesus', px: 15, font: 'hand', face: 'strong', col: INK, ch: 'type3' }] } });
  arrive('cmap', T(A, 'crimea') + .5, 1); draw('cmap', 'a1', T(A, 'crimea') + 1, 1.6);
  draw('cmap', 'a2', T(A, 'fought') - .1, .9); draw('cmap', 'a3', T(A, 'brutal'), .9); draw('cmap', 'a4', T(A, 'campaign') + .1, 1.1);
  draw('cmap', 'type2', T(A, 'sevastopol') - .1, .5); draw('cmap', 'type3', T(A, 'chersonesus') - .1, .6);
  const onMap = ([u, v]) => { const r = deg(-2), dx = (u - .5) * cw, dz = (v - .5) * cd; return [cx + dx * Math.cos(r) + dz * Math.sin(r), cz - dx * Math.sin(r) + dz * Math.cos(r)]; };
  for (const [id, uv, w] of [['pin-s', SEV, 'sevastopol'], ['pin-c', CHE, 'chersonesus']]) { const [x, z] = onMap(uv); node({ id, type: 'sheet', about: 'A red pin.', at: { x, z }, params: { w: 30, ratio: 1, lift: 24, ink: 1, pin: [.5, .5], away: [1100, 0] } }); arrive(id, T(A, w) - .15, .3); }
  note('n-44', 'APRIL – MAY 1944', ...onMap([.82, .1]), { rot: 4, lift: 30, away: [1100, 0] }); arrive('n-44', T(A, 'april') - .15);
  const [sx, sz] = onMap(SEV);
  print('p-sev', FR.sevast, sx - 120, sz + 230, { rot: -5, w: 230, tone: 'bw', lift: 34, about: 'His frame: Sevastopol, 12 May 1944.', away: [1100, 0] }); arrive('p-sev', T(A, 'sevastopol') + .1, .35);
  print('p-che', '600-lighthouse-building-at-the-chersones', sx + 130, sz + 250, { rot: 4, w: 230, tone: 'bw', lift: 36, about: 'His frame: the lighthouse at the Chersonese airfield, May 1944.', away: [1100, 0] }); arrive('p-che', T(A, 'chersonesus') + .1, .35);

  // ── TOO WIDE FOR ONE FRAME; THE TRIPOD ── one frame of the shore at the 35th Battery; where the rest of the view would be,
  // blank card; a red viewfinder round the one frame
  const PW = 220, crop = (a, b) => [a, .12, b, .88], ph = FR.shore;
  const pd = Math.round(PW * (807 * .76) / 400);
  const [ox, oz] = X.ST.shore;
  const pano = (id, a, b, dx, r, o = {}) => print(id, ph, ox + dx, oz, { img: '', w: PW, ratio: +(pd / PW).toFixed(4), pbox: [0, 0, 1, 1], crop: crop(a, b), tone: 'bw', rot: r, lift: o.lift ?? 3, about: o.about ?? 'A third of his view of the shore.', away: [0, -1200], ...(o.path && { path: o.path }) });
  pano('pano-m', 1 / 3, 2 / 3, 0, 0, { about: 'One frame: the middle of the shore at the 35th Battery.' }); arrive('pano-m', T(B, 'soviet') - .1, .45);
  for (const [id, dx] of [['gh-l', -PW - 16], ['gh-r', PW + 16]]) { node({ id, type: 'sheet', about: 'Blank card where the rest of the view would be.', at: { x: ox + dx, z: oz }, params: { w: PW, ratio: +(pd / PW).toFixed(4), pbox: [0, 0, 1, 1], pfill: '#d5d0c6', lift: 1.2, light: .9, away: [0, -1200] } }); arrive(id, T(B, 'wide') - .25 + (dx > 0 ? .12 : 0), .4); }
  // a rectangle: each corner held by points just either side of it, so the drawn curve turns sharply there
  const x0 = ox - PW / 2 - 8, x1 = ox + PW / 2 + 8, z0 = oz - pd / 2 - 8, z1 = oz + pd / 2 + 8, e = 3;
  const vf = [[x0 + e, z0], [x1 - e, z0], [x1, z0], [x1, z0 + e], [x1, z1 - e], [x1, z1], [x1 - e, z1], [x0 + e, z1], [x0, z1], [x0, z1 - e], [x0, z0 + e], [x0, z0], [x0 + e + 2, z0]];
  ink('vf', vf, { w: 3.4, head: 0, y: 6, about: 'A red viewfinder round the one frame.' }); draw('vf', 'draw', T(B, 'one') - .1, .5); key('vf', 'draw', T(Pa, 'turned'), 1); key('vf', 'draw', T(Pa, 'turned') + .4, 0, 'eio');
  // the field kit: a camera on the desk; then the heavy tripod set down in front of the frame, lens to it
  node({ id: 'cam-kit', type: 'camera3d', about: 'His camera: no panoramic lens.', at: { x: ox + 30, z: oz + 330, rot: deg(180) }, params: { from: [-500, 200], away: [-700, 300] } });
  arrive('cam-kit', T(B, 'kit') - .3, .55); leave('cam-kit', T(B, 'tripod') - .6, .5);
  node({ id: 'tri', type: 'camera3d', about: 'His camera on a heavy wooden tripod: it pans between exposures.', at: { x: ox, z: oz + 430, rot: deg(180) }, params: { tripod: 1, legs: 330, away: [0, 900] } });
  arrive('tri', T(B, 'tripod') - .2, .5);
  // he shot one frame (the middle), turned and shot the next (right), then another (left)
  const tR = -Math.atan((PW + 16) / 430) * 180 / Math.PI, tL = -tR;
  key('tri', 'pan', 0, 0); key('tri', 'pan', T(Pa, 'turned') - .1, 0); key('tri', 'pan', T(Pa, 'turned') + .55, tR, 'eio'); key('tri', 'pan', T(Pa, 'then') - .1, tR); key('tri', 'pan', T(Pa, 'another') + .05, tL, 'eio');
  pulse('tri', 'shot', T(Pa, 'shot') + .1, .06, .2); pulse('tri', 'shot', T(Pa, 'shot', 1) + .1, .06, .2); pulse('tri', 'shot', T(Pa, 'another') + .35, .06, .2);
  leave('tri', T(Pa, 'afterwards') - .2, .8);
  pano('pano-r', 2 / 3, 1, PW + 16, .6, { path: [[0, 0], [-16, 0]], lift: 3.4 }); arrive('pano-r', T(Pa, 'shot', 1) + .2, .4);
  pano('pano-l', 0, 1 / 3, -PW - 16, -.6, { path: [[0, 0], [16, 0]], lift: 3.6 }); arrive('pano-l', T(Pa, 'another') + .45, .4);
  // joined by hand: the two outer prints slide up against the middle one, tape over the joins
  for (const id of ['pano-r', 'pano-l']) { key(id, 'u', 0, 0); key(id, 'u', T(Pa, 'joined') - .2, 0); key(id, 'u', T(Pa, 'joined') + .4, 1, 'eio'); }
  [[-PW / 2, -3, 'prints'], [PW / 2, 2, 'hand']].forEach(([dx, r, w], i) => { const id = `tape-${i}`; node({ id, type: 'sheet', about: 'A strip of tape over a join.', at: { x: ox + dx, z: oz - pd * .3, rot: deg(r) }, params: { w: 30, ratio: 3.2, pbox: [0, 0, 1, 1], pfill: '#e8dbb0', lift: 6, light: .95, away: [0, -1200] } }); arrive(id, T(Pa, w) - .05, .3);
    const id2 = `tape-${i}b`; node({ id: id2, type: 'sheet', about: 'A strip of tape over a join.', at: { x: ox + dx, z: oz + pd * .3, rot: deg(-r) }, params: { w: 30, ratio: 3.2, pbox: [0, 0, 1, 1], pfill: '#e8dbb0', lift: 6, light: .95, away: [0, -1200] } }); arrive(id2, T(Pa, w) + .15, .3); });
  tag('t-35', 'THE 35TH BATTERY', 'Cape Chersonesus · May 1944', ox, oz + pd / 2 + 70, { rot: -2, w: 320, px: 24, about: 'A tag: the 35th Battery, Cape Chersonesus, May 1944.' }); arrive('t-35', T(Pa, 'scale') - .3, .4);

  // ── THE TRIUMPHANT FRAME, AND WHAT WAS LEFT BEHIND ──
  const [fx, fz] = X.ST.flag;
  print('fort', FR.battery, fx - 360, fz - 40, { shape: 'photo', w: 250, tone: 'bw', rot: -3, lift: 6, about: 'His frame of the ruined 35th Battery: the kind of fortress a flag goes up on.', away: [-900, 0] }); arrive('fort', T(O, 'other') - .2, .45);
  node({ id: 'flag', type: 'flag3d', about: 'A red flag stuck into the ruin: the triumphant frame.', at: { x: fx - 380, z: fz - 120 }, params: { h: 150, fw: 84, fh: 54, away: [0, -900] } }); arrive('flag', T(O, 'flag') - .25, .4); steady('flag', 'wave', .8);
  node({ id: 'cam-o', type: 'camera3d', about: 'Other photographers\' camera, pointed up at the flag.', at: { x: fx - 340, z: fz + 300, rot: deg(183) }, params: { from: [-300, 300], away: [-600, 400] } });
  arrive('cam-o', T(O, 'photographers') - .2, .5); key('cam-o', 'tilt', 0, -14);
  node({ id: 'cam-f', type: 'camera3d', about: 'His camera, on its tripod, turned away from the flag to what the fighting left.', at: { x: fx - 60, z: fz + 250, rot: deg(226) }, params: { tripod: 1, legs: 300, away: [0, 900] } });
  arrive('cam-f', T(O, 'faminsky') - .3, .5); key('cam-f', 'pan', 0, 0); key('cam-f', 'pan', T(O, 'pointed'), 0); key('cam-f', 'pan', T(O, 'lens') + .2, -98, 'eio'); key('cam-f', 'tilt', 0, 0); key('cam-f', 'tilt', T(O, 'lens'), 0); key('cam-f', 'tilt', T(O, 'lens') + .4, 12, 'eio');
  [[FR.gun, 200, -170, 4, 'lens'], [FR.wreck, 420, -20, -5, 'fighting'], [FR.bottles, 220, 140, 6, 'behind']].forEach(([ph2, dx, dz, r, w], i) => { const id = `left-${i}`; print(id, ph2, fx + dx, fz + dz, { rot: r, w: 230, tone: 'bw', lift: 8 + i, about: 'His frame: what the fighting left behind.', away: [900, 0] }); arrive(id, T(O, w) - .1, .35); });

  // ── THE HORSES ──
  const [hx, hz] = X.ST.horses;
  print('horse', FR.horses, hx, hz, { shape: 'photo', w: 470, tone: 'bw', rot: 1, lift: 6, about: 'His frame: horses lying in rows, May 1944.', away: [0, -1200], from: [0, -500] }); arrive('horse', T(H, 'frames') - .3, .8);
  note('n-may', 'MAY 1944', hx + 300, hz - 200, { rot: 6 }); arrive('n-may', T(H, 'may') - .15);
  tag('cap-h', 'Лошади, расстрелянные немцами', '', hx - 60, hz + 230, { rot: -2, w: 470, px: 22, font: 'hand', face: 'strong', about: 'His caption on a tag: horses shot by the Germans.' }); arrive('cap-h', T(H, 'retreating') - .3, .45);
  // not heroes, not villains: a wounded Soviet sergeant saying goodbye; wounded German and Romanian prisoners
  print('hero', FR.farewell, hx - 450, hz - 120, { rot: -5, w: 260, tone: 'bw', lift: 9, about: 'His frame: a wounded Soviet sergeant says goodbye.', away: [0, -1200] }); arrive('hero', T(S, 'heroes') - .2, .35);
  print('villain', FR.pows, hx + 450, hz - 110, { rot: 4, w: 260, tone: 'bw', lift: 10, about: 'His frame: wounded German and Romanian prisoners.', away: [0, -1200] }); arrive('villain', T(S, 'villains') - .2, .35);
  // what the campaign cost: his medical unit's frames settle round them
  [[FR.bandage, -450, 170, 3, 'recording'], [FR.surgery, 450, 180, -3, 'quietly'], [FR.waitplane, -230, -330, -2, 'campaign'], [FR.tent, 230, -330, 4, 'cost']].forEach(([ph2, dx, dz, r, w], i) => { const id = `cost-${i}`;
    print(id, ph2, hx + dx, hz + dz, { rot: r, w: 240, tone: 'bw', lift: 11 + i, about: 'His frame: the medical unit at work.', away: [0, -1200] }); arrive(id, T(S, w) - .15, .35); });

  // ── A YEAR LATER: TO BERLIN ── the hand-drawn map slides off; on the big map a red line from Crimea to Berlin
  for (const id of ['cmap', 'pin-s', 'pin-c', 'n-44', 'p-sev', 'p-che']) leave(id, T(S, 'year') - .3, .8);
  const route = [MP(.695, .635), MP(.66, .575), MP(.61, .535), MP(.555, .515), MP(.48, .51)];
  ink('route', route, { w: 5, col: R, head: 1, y: 26, about: 'His road, a year on: from Crimea to Berlin.' }); key('route', 'draw', 0, 0); key('route', 'draw', T(S, 'carry') - .1, 0); key('route', 'draw', T(S, 'germany') + .2, 1, 'eio');

  // ── the camera ──
  const cam = [
    [0, Cxz(...MP(.64, .5), 0, 64, 1150)], [T(A, 'fronts'), Cxz(...MP(.65, .53), 0, 64, 1100), 'eio'],
    [T(A, 'crimea') + .4, Cxz(...MP(.69, .62), 2, 62, 900), 'eio'], [T(A, 'may') + .3, Cxz(cx, cz - 10, 0, 64, 1150), 'eio'],
    [T(A, 'campaign') + .5, Cxz(cx + 20, cz, 0, 64, 1100), 'eio'], [T(A, 'sevastopol') - .3, Cxz(sx + 30, sz + 120, -2, 62, 900), 'eio'], [S1(A) - .3, Cxz(sx + 20, sz + 160, 0, 62, 860), 'eio'],
    // down to the shore
    [T(B, 'kit') + .2, C('shore', 0, 120, -2, 64, 1100), 'eio'], [T(B, 'frame') + .3, C('shore', 0, 60, 0, 66, 1250), 'eio'],
    [T(B, 'tripod') + .4, C('shore', 0, 200, 2, 56, 1200, 40), 'eio'], [T(Pa, 'another') + .5, C('shore', 0, 160, 0, 58, 1200, 30), 'eio'],
    [T(Pa, 'joined') + .3, C('shore', 0, 0, 0, 64, 900), 'eio'], [T(Pa, 'hand') + .5, C('shore', 0, 0, 0, 64, 860), 'eio'], [T(Pa, 'battlefield') + .2, C('shore', 0, 40, 0, 66, 1150), 'eio'], [S1(Pa) - .2, C('shore', 0, 50, 0, 66, 1180), 'eio'],
    // over to the flag
    [T(O, 'triumphant'), C('flag', -340, 60, -4, 58, 1000, 30), 'eio'], [T(O, 'fortress') + .3, C('flag', -330, 40, -2, 56, 900, 40), 'eio'],
    [T(O, 'lens') + .2, C('flag', 80, 40, 4, 62, 1150), 'eio'], [T(O, 'behind') + .4, C('flag', 160, 0, 6, 64, 1100), 'eio'],
    // the horses, close and slow
    [T(H, 'frames') + .4, C('horses', 0, 0, 0, 64, 900), 'eio'], [T(H, 'rows') + .3, C('horses', 0, -10, 0, 62, 760), 'eio'], [T(H, 'retreating'), C('horses', -20, 60, -2, 62, 820), 'eio'], [S1(H) - .2, C('horses', -10, 40, 0, 62, 760), 'eio'],
    [T(S, 'villains') + .2, C('horses', 0, -20, 0, 64, 1250), 'eio'], [T(S, 'cost') + .4, C('horses', 0, -20, 0, 66, 1450), 'eio'],
    // back to the big map and up the road to Berlin
    [T(S, 'later') + .2, Cxz(...MP(.6, .56), -2, 64, 1250), 'eio'], [T(S, 'germany') + .3, Cxz(...MP(.5, .51), 0, 64, 950), 'eio'], [X.L, Cxz(...MP(.48, .51), 0, 64, 900), 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));
  const subs = [[H, 'retreating', 0, H, 'them', 1, 'His caption: "Horses shot by the Germans"']];
  return { notes: 'Chapter 3 as one collage shot (scripts/berlin/crimea.mjs): the peninsula, the tripod and the hand-joined panorama, the flag and what was left behind, the horses, the road to Berlin.', subs };
}
