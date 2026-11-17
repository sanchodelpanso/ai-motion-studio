// Chapter 5 "Berlin" (friedrichstrasse → may-twenty) as one shot on the desk (docs/berlin-rest-plan.md): from chapter 4's
// last frame (Berlin's blocks on the approaches map) a sketch map of the city centre slides over; Friedrichstrasse and
// the school; his frame of the man on the blanket under the glass; the school's frames and a dry caption; seventy-one
// years on a tape, The New York Times; the family's certificate checked against the frame line by line, the grandson's
// words; the guns silent, the staged roof against the streets below; no hatred in his lens; the gramophone, the
// matches, the camera turned on himself; the banner sent to Moscow and Berzarin. It ends on the calendar.
import { FR, R, INK, deg } from './kit.mjs';
import { approaches } from './road.mjs';

export function build(X) {
  const { T, S1, node, key, arrive, leave, draw, pulse, steady, at, P, note, tag, print, doc, ink, cross, ringUV, ratio, dress, C, Cxz, loc, st } = X;
  const A = 'friedrichstrasse', B = 'the-blanket', Is = 'inside-school', An = 'anonymous', Ce = 'certificate', Co = 'compare', Fh = 'final-hours', G = 'guns-silent', O = 'ordinary-berliners', N = 'no-hatred', Mp = 'matches-piano', My = 'may-twenty';
  X.ST = { map: [-1650, 1050], blanket: [-750, 1100], streets: [-750, 2150], music: [450, 2150], banner: [450, 1100] };
  X.desk();
  dress([['scrap', 'blanket', 620, 330, 8, 'notebook-scrap', 360, .4], ['pen', 'streets', 640, -320, -24, 'pen', 360, 4], ['kraft', 'music', 660, 330, -8, 'kraft-envelope', 400, .3], ['scrap-b', 'banner', 680, -330, 6, 'notebook-scrap', 340, .4]]);

  // ── chapter 4's last frame: the approaches map, Berlin's blocks filled ──
  const { bx, bz } = approaches(X, true);
  // ── THE CENTRE ── a sketch map of central Berlin, 13.335–13.415° E, 52.498–52.532° N, over it
  const MW = 820, MD = 574, mx = bx, mz = bz - 40, UV = (lo, la) => [+(.06 + (lo - 13.335) / .08 * .88).toFixed(4), +(.08 + (52.532 - la) / .034 * .84).toFixed(4)];
  const AT = (lo, la) => { const [u, v] = UV(lo, la); return [mx + (u - .5) * MW, mz + (v - .5) * MD]; };
  const SPREE = [[13.335, 52.519], [13.36, 52.5205], [13.376, 52.5215], [13.388, 52.5205], [13.396, 52.519], [13.405, 52.516], [13.415, 52.511]].map(q => UV(...q));
  const FRIED = [[13.3878, 52.531], [13.3889, 52.5204], [13.3895, 52.5163], [13.3906, 52.5035]].map(q => UV(...q)), LINDEN = [[13.3777, 52.5163], [13.3995, 52.5175]].map(q => UV(...q));
  const [ru, rv] = UV(13.3761, 52.5186), [gu, gv] = UV(13.3777, 52.5163), [hu, hv] = UV(13.3898, 52.512);
  const PARK = Array.from({ length: 9 }, (_, k) => { const u0 = .075 + k * .04; return { pts: [[u0, .64], [u0 + .1, .39]], col: '#7a9a6a', w: 1.4, ch: 'a4' }; });
  node({ id: 'cmap', type: 'sheet', about: 'A sketch map of central Berlin: the Spree, the Tiergarten, Unter den Linden, Friedrichstrasse, the Reichstag, the Brandenburg Gate.', at: { x: mx, z: mz, rot: deg(1) }, params: {
    img: 'printer-paper', w: MW, ratio: +(MD / MW).toFixed(4), lift: 40, light: .93, from: [-900, 0], away: [-1300, 0],
    lines: [{ pts: SPREE, col: '#3b5a8a', w: 5, ch: 'a4' }, ...PARK, { pts: LINDEN, col: '#5a5550', w: 3, ch: 'a4' }, { pts: FRIED, col: '#5a5550', w: 3, ch: 'a4' }, { pts: FRIED, col: R, w: 5.5, ch: 'a1' },
      { pts: [[ru - .016, rv - .02], [ru + .016, rv - .02], [ru + .016, rv + .02], [ru - .016, rv + .02], [ru - .016, rv - .021]], col: '#2b2824', w: 2.4, ch: 'a4' }, { pts: [[gu, gv - .03], [gu, gv + .03]], col: '#2b2824', w: 4, ch: 'a4' }],
    fields: [{ at: [.06, .1], text: 'BERLIN · THE CENTRE', px: 20, font: 'marker', col: INK }, { at: [.3, .335], text: 'Spree', px: 16, font: 'hand', face: 'strong', col: '#3b5a8a' },
      { at: [.18, .55], text: 'Tiergarten', px: 17, font: 'hand', face: 'strong', col: '#5a7a4a' }, { at: [.7, .42], text: 'Unter den Linden', px: 12, font: 'hand', face: 'strong', col: '#4a4540' },
      { at: [ru - .03, rv - .04], text: 'Reichstag', px: 14, font: 'hand', face: 'strong', col: INK }, { at: [gu - .2, gv + .05], text: 'Brandenburg Gate', px: 14, font: 'hand', face: 'strong', col: INK },
      { at: [hu + .025, .8], text: 'FRIEDRICHSTRASSE', px: 16, font: 'marker', col: R, rot: -88, ch: 'type2' }] } });
  arrive('cmap', T(A, 'april') - .1, 1); draw('cmap', 'a1', T(A, 'friedrichstrasse') - .2, 1); draw('cmap', 'type2', T(A, 'friedrichstrasse') + .2, .6);
  // the calendar that follows the story: 30 April ringed here, later 8 May, then 20 May
  node({ id: 'cal', type: 'calendar', about: 'A desk calendar, April and May 1945, following the story: 30 April, 8 May, 20 May ringed in turn.', at: { x: mx + 600, z: mz - 190, rot: deg(3) }, params: { img: 'printer-paper', w: 360, ratio: .52, lift: 45, start: [0, 1], rings: [[0, 30], [1, 8], [1, 20]], path: [[0, 0], loc(3, [940, 960]), loc(3, [2130, 0])], away: [600, 0] } });
  arrive('cal', T(A, 'thirtieth') - .5, .5); key('cal', 'upto', 0, 0); key('cal', 'upto', T(A, 'thirtieth') - .3, 0); key('cal', 'upto', T(A, 'forty-five'), 29, 'eio'); draw('cal', 'ring', T(A, 'forty-five') + .1, .5, 0, 1);
  // the school on Friedrichstrasse: a red cross on the street, his frame of the first-aid post inside
  const [hx, hz] = AT(13.3898, 52.512);
  node({ id: 'rx', type: 'sheet', about: 'A red cross on Friedrichstrasse: the field hospital in a school.', at: { x: hx, z: hz }, params: { w: 40, ratio: 1, lift: 46, pbox: [0, 0, 1, 1], pfill: '#f6f3ec', light: .95, lines: [{ pts: [[.5, .2], [.5, .8]], col: R, w: 8, ch: 'a1' }, { pts: [[.2, .5], [.8, .5]], col: R, w: 8, ch: 'a1' }], away: [-1300, 0] } });
  arrive('rx', T(A, 'field') - .2, .35);
  print('school', FR.school, mx + 560, mz + 160, { shape: 'photo', w: 220, tone: 'bw', rot: 4, lift: 48, about: 'His frame: the first-aid post in a German school.', away: [-1300, 0] }); arrive('school', T(A, 'school') - .3, .4);
  // he stands across the street: his camera on the map, facing the school; it fires
  const [kx, kz] = AT(13.3935, 52.5118);
  node({ id: 'cam', type: 'camera3d', about: 'His camera across the street from the school.', at: { x: kx + 18, y: 41, z: kz, rot: deg(-90) }, params: { scale: .42, from: [300, 0], away: [-1300, 0] } });
  arrive('cam', T(B, 'stands') - .3, .45); pulse('cam', 'shot', T(B, 'takes') + .1, .06, .2);

  // ── THE FRAME ── the man on the blanket; the glass over what the sentence names
  const [px, pz] = X.ST.blanket, PW = 480, pr = 802 / 1200, cr = pr * .88 + .156, PD = PW * cr;
  const PH = (pu, pv) => [+(px + (.06 + pu * .88 - .5) * PW).toFixed(1), +(pz + ((.06 + pv * pr * .88) / cr - .5) * PD).toFixed(1)];
  print('blanket', FR.carry, px, pz, { shape: 'photo', w: PW, tone: 'bw', lift: 6, about: 'His frame: medics lift a severely wounded soldier down from a cart on a blanket, Friedrichstrasse, 30 April 1945.', away: [0, -1200], from: [-900, 0],
    fields: [{ at: [.5, .94], text: 'Берлин, Фридрихштрассе · 30.IV.1945', px: 8.5, font: 'plexcyr', face: 'code', col: '#3a3632', align: 'center' }] });
  arrive('blanket', T(B, 'frame') - .3, .9);
  const STOPS = [[.42, .62, 'soldier'], [.3, .8, 'cart'], [.46, .5, 'blanket'], [.07, .52, 'signs'], [.2, .25, 'windows'], [.78, .45, 'behind']];
  const [l0x, l0z] = PH(STOPS[0][0], STOPS[0][1]);
  node({ id: 'lens', type: 'magnifier', about: 'The glass over the frame: the soldier, the cart, the blanket, the street signs, the broken windows.', at: { x: l0x, z: l0z, rot: deg(-25) }, params: { r: 70, lift: 44, tilt: 9, thick: .5, bright: 1.9, from: loc(-25, [600, 400]), away: loc(-25, [700, 500]),
    path: STOPS.map(([u, v]) => { const [x, z] = PH(u, v); return loc(-25, [x - l0x, z - l0z]); }) } });
  arrive('lens', T(B, 'medics') - .5, .6); key('lens', 'u', 0, 0);
  STOPS.forEach(([, , w], i) => { if (i) { key('lens', 'u', T(B, w) - .55, (i - 1) / (STOPS.length - 1)); key('lens', 'u', T(B, w) - .05, i / (STOPS.length - 1), 'eio'); } });
  leave('lens', T(Is, 'inside') - .2, .6);
  // inside the school: the transfusion, the rifles, and the caption under the rifles
  print('transf', FR.blood, px + 420, pz - 110, { rot: 3, w: 270, tone: 'bw', lift: 9, about: 'His frame inside the school: a blood transfusion.', away: [900, 0] }); arrive('transf', T(Is, 'transfusions') - .2, .4);
  print('rifles', FR.rifles, px + 430, pz + 150, { rot: -2, w: 270, tone: 'bw', lift: 10, about: 'His frame inside the school: lightly wounded soldiers cleaning their rifles.', away: [900, 0] }); arrive('rifles', T(Is, 'rifles') - .3, .4);
  doc('r-env', 'negative-envelope', px + 450, pz + 360, -3, 300, [['Рана раной, а дело делом', 17, 'strong', { u: .1, v: .64, font: 'hand', reveal: 'wipe', col: '#23262e', fit: .84 }]], { about: 'His envelope for the frame: its dry caption.', lift: 12, away: [900, 0] });
  arrive('r-env', T(Is, 'captions') - .4, .45); draw('r-env', 'type', T(Is, 'wound') - .1, 1.6);
  for (const id of ['transf', 'rifles', 'r-env']) leave(id, T(An, 'for') - .2, .7);

  // ── SEVENTY-ONE YEARS; THE NEW YORK TIMES ──
  const [mxn, mzn] = PH(.42, .52);
  node({ id: 'q-man', type: 'word', about: 'A red question mark over the man on the blanket.', at: { x: mxn + 30, y: 12, z: mzn - 70, rot: deg(8) }, params: { text: '?', px: 62, col: R, font: 'marker' } });
  draw('q-man', 'draw', T(An, 'man') - .1, .35); key('q-man', 'draw', T(An, 'staring') + .2, 1); key('q-man', 'draw', T(An, 'photograph') + .3, 0, 'eio');
  node({ id: 'tape', type: 'tape', about: 'A tape of years: a red bar from 1945 to 2016, seventy-one years.', at: { x: px, z: pz - 300, rot: deg(-1) }, params: { y0: 1940, y1: 2020, start: 1945, count: '{n} YEARS', img: 'printer-paper', w: 760, ratio: .085, lift: 10, from: [0, -500], away: [0, -900] } });
  arrive('tape', T(An, 'for') - .3, .5); key('tape', 't', 0, 1945); key('tape', 't', T(An, 'seventy-one'), 1945); key('tape', 't', T(An, 'anonymous') + .6, 2016, 'eio');
  const NX = px - 460, NZ = pz + 110, NW = 300, NRt = 1.25;
  node({ id: 'nyt', type: 'sheet', about: 'The New York Times, late 2016: his frames on the page (its wordmark; the columns too small to read).', at: { x: NX, z: NZ, rot: deg(-3) }, params: { img: 'printer-paper', w: NW, ratio: NRt, lift: 8, light: .9, sat: .25, photo: 'nyt-logo', pbox: [.1, .035, .9, .1], tone: 'bw', from: [-700, 0], away: [-1100, 0],
    fields: [{ at: [.5, .14], text: 'DECEMBER 2016', px: 5.5, font: 'plexcyr', face: 'strong', col: '#3a3632', align: 'center' },
      ...Array.from({ length: 9 }, (_, i) => ({ at: [.1, .7 + i * .028], text: 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor', px: 3.6, font: 'plexcyr', col: '#7a756e', fit: .38 })),
      ...Array.from({ length: 9 }, (_, i) => ({ at: [.53, .7 + i * .028], text: 'Ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut', px: 3.6, font: 'plexcyr', col: '#7a756e', fit: .38 }))] } });
  arrive('nyt', T(An, 'published') - .3, .55);
  const onPage = (u, v) => { const r = deg(-3), dx = (u - .5) * NW, dz = (v - .5) * NW * NRt; return [NX + dx * Math.cos(r) + dz * Math.sin(r), NZ - dx * Math.sin(r) + dz * Math.cos(r)]; };
  [[FR.carry, .5, .37, 250, 0], [FR.rifles, .29, .63, 118, .1], [FR.blood, .71, .63, 118, .2]].forEach(([ph, u, v, w, dt], i) => { const [x, z] = onPage(u, v), id = `nyt-p${i}`;
    print(id, ph, x, z, { img: '', w, ratio: .667, pbox: [0, 0, 1, 1], tone: 'halftone', rot: -3, lift: 9 + i * .2, ink: 1, about: 'His frame printed on the page.', from: [-700, 0], away: [-1100, 0] }); arrive(id, T(An, 'published') - .3 + dt, .55); });
  tag('t-bondar', 'ARTHUR BONDAR', 'published the archive', NX + 20, NZ + 330, { rot: 4, w: 280, lift: 12, away: [-1100, 0], about: 'A tag: Arthur Bondar.' }); arrive('t-bondar', T(An, 'arthur') - .2, .35);
  const [sx0, sz0] = PH(.42, .62);
  ink('touch', [[NX + 140, NZ - 40], [NX + 220, NZ - 100], [sx0 - 60, sz0 - 60], [sx0 - 14, sz0 - 10]], { w: 3, head: 1, y: 30, about: 'A red line from the page to the man: someone recognised him.' }); draw('touch', 'draw', T(An, 'touch') - .3, .6); key('touch', 'draw', T(Ce, 'certificate') - .5, 1); key('touch', 'draw', T(Ce, 'certificate'), 0, 'eio');
  node({ id: 'lens2', type: 'magnifier', about: 'The glass resting on the man.', at: { x: sx0, z: sz0, rot: deg(-25) }, params: { r: 70, lift: 44, tilt: 9, thick: .5, bright: 1.9, from: loc(-25, [600, 400]), away: loc(-25, [700, 500]) } });
  arrive('lens2', T(An, 'staring') - .4, .6); leave('lens2', T(Ce, 'certificate') - .3, .6);

  // ── THE CERTIFICATE ── an old typed form, the soldier's name withheld; its lines type in as they are said
  const CX = px + 440, CZ = pz, CW = 300, CD = CW * ratio('typed-page'), CV = { head: .12, sol: .22, date: .3, sh: .36, hosp: .46, fr: .52, died: .62, bur: .68 };
  const tick = (v, ch) => ({ pts: [[.83, v - .005], [.865, v + .02], [.935, v - .04]], col: R, w: 3.2, ch });
  doc('cert', 'typed-page', CX, CZ, 0, CW, [
    ['СПРАВКА О СМЕРТИ', 12, 'strong', { u: .5, v: CV.head, align: 'center' }], ['Красноармеец  ___________', 9.5, 'code', { v: CV.sol }],
    ['30 апреля 1945 г. тяжело ранен', 9.5, 'code', { v: CV.date }], ['в левое плечо.', 9.5, 'code', { v: CV.sh }],
    ['Доставлен в полевой госпиталь', 9.5, 'code', { v: CV.hosp, ch: 'type2' }], ['на Фридрихштрассе, Берлин.', 9.5, 'code', { v: CV.fr, ch: 'type2' }],
    ['Умер во время операции.', 9.5, 'code', { v: CV.died, ch: 'type3' }], ['Место захоронения: неизвестно.', 9.5, 'code', { v: CV.bur, ch: 'type3' }]],
    { about: 'The family\'s wartime death certificate: wounded in the left shoulder on 30 April 1945, brought to the field hospital on Friedrichstrasse, died in surgery; burial unknown.', lift: 8, sat: .8, from: [700, 0], away: [900, 0],
      lines2: [tick(CV.sh, 'a1'), tick(CV.hosp, 'a2'), tick(CV.date, 'a3'), { pts: [[.11, CV.bur + .02], [.88, CV.bur + .02]], col: R, w: 2.2, ch: 'a4' }] });
  arrive('cert', T(Ce, 'certificate') - .4, .55);
  key('cert', 'type', 0, 0); key('cert', 'type', T(Ce, 'certificate') + .1, 0); key('cert', 'type', T(Ce, 'certificate') + 1, 40, 'linear'); key('cert', 'type', T(Ce, 'severely') - .1, 40); key('cert', 'type', T(Ce, 'forty-five') + .2, 84, 'linear');
  draw('cert', 'type2', T(Ce, 'brought') - .1, 2.5);
  key('cert', 'type3', 0, 0); key('cert', 'type3', T(Ce, 'died') - .1, 0); key('cert', 'type3', T(Ce, 'surgery') + .4, 23, 'linear'); key('cert', 'type3', T(Ce, 'where') - .1, 23); key('cert', 'type3', T(Ce, 'knew') + .3, 53, 'linear');
  draw('cert', 'a4', T(Ce, 'buried'), .6);
  node({ id: 'q-bur', type: 'word', about: 'A red question mark by the burial line.', at: { x: CX + CW / 2 + 30, z: CZ + (CV.bur - .5) * CD, rot: deg(6) }, params: { text: '?', px: 40, col: R, font: 'marker' } }); draw('q-bur', 'draw', T(Ce, 'nobody') - .1, .3);
  // line by line: each entry joined to the frame by a red line, ticked
  const CP = (v) => [CX - CW / 2 - 4, +(CZ + (v - .5) * CD).toFixed(1)];
  [['m-sh', CV.sh, PH(.42, .6), 'shoulder', 'a1'], ['m-hosp', CV.hosp, PH(.3, .76), 'hospital', 'a2'], ['m-day', CV.date, [px + 40, pz + PD * .44], 'day', 'a3']].forEach(([id, v, to, w, ch]) => {
    const fr = CP(v); ink(id, [fr, [(fr[0] + to[0]) / 2, (fr[1] + to[1]) / 2 - 30], to], { w: 2.8, head: 1, y: 32, about: 'A red line from the certificate\'s entry to the frame.' }); draw(id, 'draw', T(Co, w) - .5, .6); draw('cert', ch, T(Co, w) + .1, .3); });

  // ── THE GRANDSON'S WORDS ──
  doc('quote', 'printer-paper', px, pz + 300, 0, 470, [['"Even if there\'s a chance it isn\'t him,', 15, 'strong', { u: .07, v: .3, font: 'hand', col: '#1f2a52', fit: .9 }], ['for the first time in my life, I know', 15, 'strong', { u: .07, v: .55, font: 'hand', col: '#1f2a52', fit: .9 }], ['what his final hours looked like."', 15, 'strong', { u: .07, v: .8, font: 'hand', col: '#1f2a52', fit: .9 }]],
    { about: 'The grandson\'s words, typed.', ratio: .26, lift: 10, from: [0, 500], away: [0, 900] });
  arrive('quote', T(Fh, 'told') - .3, .5); draw('quote', 'type', T(Fh, 'even') - .1, T(Fh, 'like') - T(Fh, 'even') + .3);
  for (const id of ['m-sh', 'm-hosp', 'm-day']) { key(id, 'draw', T(Fh, 'told') - .5, 1); key(id, 'draw', T(Fh, 'told'), 0, 'eio'); }

  // ── THE GUNS SILENT: THE ROOF AND THE STREETS BELOW ── the calendar slides along; 8 May ringed
  key('cal', 'u', 0, 0); key('cal', 'u', T(G, 'eight') - .6, 0); key('cal', 'u', T(G, 'eight') + .9, .5, 'eio');
  key('cal', 'upto', T(G, 'days') + .3, 29); key('cal', 'upto', T(G, 'eighth'), 37, 'eio'); draw('cal', 'ring', T(G, 'eighth') + .1, .5, 1, 2);
  const [qx, qz] = X.ST.streets;
  print('reich', FR.reich, qx - 60, qz - 90, { shape: 'photo', w: 420, tone: 'bw', rot: -1, lift: 6, about: 'His frame of the ruined Reichstag.', away: [0, -1200] }); arrive('reich', T(G, 'official') - .5, .5);
  print('roof', 'khaldei-reichstag-flag', qx - 20, qz - 210, { w: 260, tone: 'bw', rot: 4, lift: 70, about: 'Khaldei\'s staged flag on the Reichstag roof, raised high over his frame.', away: [0, -1500], stamp: st('STAGED', '', .62, .62, -10, 26), from: [0, -500] });
  arrive('roof', T(G, 'staged') - .7, .6); key('roof', 'stamp', 0, 0); key('roof', 'stamp', T(G, 'staged') + .05, 0); key('roof', 'stamp', T(G, 'staged') + .27, 1, 'eout');
  [[FR.walk, -330, 260, -4, 'walked'], [FR.avenue, -30, 300, 2, 'streets'], [FR.women, 270, 250, 5, 'berliners']].forEach(([ph, dx, dz, r, w], i) => { const id = `below-${i}`;
    print(id, ph, qx + dx, qz + dz, { shape: 'photo', w: i === 2 ? 190 : 260, tone: 'bw', rot: r, lift: 8 + i, about: 'His frame of the streets below: ordinary Berliners.', away: [0, 1200] }); arrive(id, T(G, w) - .2, .35); });
  for (const id of ['reich', 'roof']) leave(id, S1(G) - .4, .7);
  // what he photographed: the loudspeaker, the civilians (a stand-in: the bread queue is not in the folders), the women clearing rubble
  [[FR.loud, -340, -90, 3, 'loudspeaker'], [FR.tramst, -50, -110, -2, 'starving'], [FR.clean, 250, -90, 4, 'women']].forEach(([ph, dx, dz, r, w], i) => { const id = `ord-${i}`;
    print(id, ph, qx + dx, qz + dz, { shape: 'photo', w: i === 2 ? 200 : 270, tone: 'bw', rot: r, lift: 9 + i, about: 'His frame: Berlin, May 1945.', away: [0, -1200] }); arrive(id, T(O, w) - .25, .35); });
  node({ id: 'mini', type: 'sheet', about: 'An index card: the Reichstag and the Brandenburg Gate, the rubble between them.', at: { x: qx + 540, z: qz + 90, rot: deg(-3) }, params: { img: 'index-card', w: 260, ratio: ratio('index-card'), lift: 9, light: .92, away: [900, 0],
    fields: [{ at: [.08, .3], text: 'REICHSTAG', px: 14, font: 'marker', col: INK }, { at: [.56, .86], text: 'BRANDENBURG GATE', px: 12, font: 'marker', col: INK }],
    lines: [{ pts: [[.16, .4], [.32, .4], [.32, .56], [.16, .56], [.16, .395]], col: INK, w: 2.4, ch: 'a1' }, { pts: [[.78, .6], [.78, .74]], col: INK, w: 4, ch: 'a1' }, { pts: [[.33, .52], [.55, .62], [.76, .67]], col: R, w: 3.4, ch: 'a2' }] } });
  arrive('mini', T(O, 'reichstag') - .3, .35); draw('mini', 'a2', T(O, 'brandenburg'), .6);
  // no hatred in his lens: Germans' faces under the glass
  [[FR.kids, -300, 560, 3, 'notice'], [FR.pram, 30, 590, -3, 'extraordinary']].forEach(([ph, dx, dz, r, w], i) => { const id = `face-${i}`; print(id, ph, qx + dx, qz + dz, { shape: 'photo', w: 280, tone: 'bw', rot: r, lift: 9, about: 'His frame of Germans in May 1945, without hatred.', away: [0, 1200] }); arrive(id, T(N, w) - .2, .35); });
  const F1 = [qx - 330, qz + 260], F2 = [qx - 300, qz + 540], F3 = [qx + 30, qz + 580];
  node({ id: 'lens3', type: 'magnifier', about: 'The glass over the faces in his frames.', at: { x: F1[0], z: F1[1], rot: deg(-25) }, params: { r: 70, lift: 44, tilt: 9, thick: .5, bright: 1.9, from: loc(-25, [600, 400]), away: loc(-25, [700, 500]), path: [[0, 0], loc(-25, [F2[0] - F1[0], F2[1] - F1[1]]), loc(-25, [F3[0] - F1[0], F3[1] - F1[1]])] } });
  arrive('lens3', T(N, 'look') - .3, .5); key('lens3', 'u', 0, 0); key('lens3', 'u', T(N, 'notice'), 0); key('lens3', 'u', T(N, 'hatred'), .5, 'eio'); key('lens3', 'u', T(N, 'lens'), .5); key('lens3', 'u', T(N, 'lens') + .8, 1, 'eio'); leave('lens3', T(N, 'soviet') + .2, .6);

  // ── MUSIC, MATCHES, THE CAMERA TURNED ON HIMSELF ──
  const [ux, uz] = X.ST.music;
  node({ id: 'gram', type: 'gramophone3d', about: 'A gramophone, its record turning (his gramophone frame is not in the folders).', at: { x: ux - 230, z: uz - 90, rot: deg(-100) }, params: { scale: .8, from: [-400, 0], away: [-900, 0] } });
  arrive('gram', T(N, 'soviet') - .2, .6); steady('gram', 'spin', .55);
  print('park', FR.park, ux + 150, uz - 140, { rot: 3, w: 280, tone: 'bw', lift: 8, about: 'His frame: Soviet soldiers at rest in a Berlin park.', away: [900, 0] }); arrive('park', T(N, 'soldiers') - .2, .35);
  tag('t-lvov', 'YEVGENY LVOV', 'artist', ux - 220, uz + 170, { rot: -5, w: 240, lift: 10, about: 'A tag: Yevgeny Lvov, artist.' }); arrive('t-lvov', T(Mp, 'lvov') - .3, .35);
  node({ id: 'match', type: 'matchbox3d', about: 'A box of matches: in Berlin, not needed.', at: { x: ux + 10, z: uz + 160, rot: deg(-12) }, params: { w: 62, from: [200, 300], away: [400, 400] } }); arrive('match', T(Mp, 'cigarette') - .3, .45);
  ink('x-match', [[ux - 40, uz + 120], [ux + 60, uz + 200]], { w: 4, head: 0, y: 26, about: 'The matches struck out.' }); ink('x-match2', [[ux + 60, uz + 120], [ux - 40, uz + 200]], { w: 4, head: 0, y: 26 });
  draw('x-match', 'draw', T(Mp, "aren't") - .05, .2); draw('x-match2', 'draw', T(Mp, 'needed') - .05, .2);
  doc('m-env', 'negative-envelope', ux + 270, uz + 200, 3, 300, [['В Берлине спички не нужны', 16, 'strong', { u: .1, v: .64, font: 'hand', reveal: 'wipe', col: '#23262e', fit: .84 }]], { about: 'His caption, written on an envelope (the frame of Lvov is not in the folders).', lift: 10, away: [900, 0] });
  arrive('m-env', T(Mp, 'caption') - .4, .45); draw('m-env', 'type', T(Mp, 'caption') + .4, 2);
  node({ id: 'own', type: 'camera3d', about: 'His camera, turned round on himself.', at: { x: ux - 140, z: uz + 400, rot: deg(170) }, params: { from: [-300, 300], away: [-700, 300] } });
  arrive('own', T(Mp, 'once') - .4, .5); key('own', 'pan', 0, 0); key('own', 'pan', T(Mp, 'turns') - .1, 0); key('own', 'pan', T(Mp, 'camera') + .3, 190, 'eio'); pulse('own', 'shot', T(Mp, 'himself') + .2, .06, .25);
  node({ id: 'keys', type: 'keyboard3d', about: 'A piano\'s keys, from an abandoned piano (his self-portrait at it is not in the folders).', at: { x: ux + 210, z: uz + 420, rot: deg(-4) }, params: { white: 15, from: [500, 100], away: [900, 0] } });
  arrive('keys', T(Mp, 'piano') - .4, .55); pulse('keys', 'press', T(Mp, 'apartment') - .2, .1, .6);
  node({ id: 'specs', type: 'glasses3d', about: 'His thick glasses, set down by the keys.', at: { x: ux + 230, z: uz + 600, rot: deg(-6) }, params: { r: 54, lift: 12, from: [-200, 300], away: [0, 900] } }); arrive('specs', T(Mp, 'abandoned') - .2, .5);

  // ── 20 MAY: THE BANNER; BERZARIN ── the calendar slides along again
  key('cal', 'u', T(My, 'may') - .8, .5); key('cal', 'u', T(My, 'twentieth') + .3, 1, 'eio');
  key('cal', 'upto', T(My, 'twentieth') - .2, 37); key('cal', 'upto', T(My, 'twentieth') + .5, 49, 'eio'); draw('cal', 'ring', T(My, 'twentieth') + .5, .5, 2, 3);
  const [nx2, nz2] = X.ST.banner;
  print('banner', FR.flag, nx2 - 80, nz2 - 40, { shape: 'photo', w: 420, tone: 'bw', rot: -2, lift: 6, about: 'His frame: the Victory Banner sent off from Berlin to Moscow, 20 May 1945.', away: [0, -1200], from: [0, -500] }); arrive('banner', T(My, 'ceremony') - .4, .6);
  print('berz1', FR.berzBed, nx2 - 330, nz2 + 260, { shape: 'photo', w: 280, tone: 'bw', rot: 3, lift: 10, about: 'His frame: Nikolai Berzarin at a wounded man\'s bed.', away: [0, 1200] }); arrive('berz1', T(My, 'records') - .2, .4);
  print('berz2', FR.berzStaff, nx2 + 30, nz2 + 300, { shape: 'photo', w: 260, tone: 'bw', rot: -4, lift: 11, about: 'His frame: Berzarin with the surgical hospital\'s staff.', away: [0, 1200] }); arrive('berz2', T(My, 'surgical') - .2, .4);
  tag('t-berz', 'NIKOLAI BERZARIN', 'commandant of Berlin', nx2 - 330, nz2 + 470, { rot: -4, w: 300, lift: 14, about: 'A tag: Nikolai Berzarin, commandant of Berlin.', away: [0, 1200] }); arrive('t-berz', T(My, 'nikolai') - .3, .35);
  node({ id: 'died', type: 'sheet', about: 'A black-edged card: Berzarin died in June 1945.', at: { x: nx2 + 320, z: nz2 + 420, rot: deg(5) }, params: { img: 'index-card', w: 230, ratio: ratio('index-card'), lift: 12, light: .92, away: [0, 1200],
    fields: [{ at: [.5, .48], text: 'DIED', px: 20, font: 'marker', col: INK, align: 'center' }, { at: [.5, .74], text: 'June 1945, a motorcycle crash', px: 13, font: 'hand', face: 'strong', col: '#2a2420', align: 'center', fit: .86 }],
    lines: [{ pts: [[.04, .06], [.96, .06], [.96, .94], [.04, .94], [.04, .055]], col: '#141414', w: 4, ch: 'a1' }] } });
  arrive('died', T(My, 'died') - .3, .4);

  // ── the camera ──
  const cam = [
    [0, Cxz(bx, bz - 40, 0, 64, 560)], [T(A, 'april') + .7, Cxz(mx + 60, mz - 20, 0, 64, 950), 'eio'], [T(A, 'forty-five') + .3, Cxz(mx + 150, mz - 40, 2, 64, 1250), 'eio'],
    [T(A, 'friedrichstrasse') + .4, Cxz(hx - 60, mz + 20, 0, 64, 1050), 'eio'], [T(A, 'hospital'), Cxz(hx, hz, 0, 60, 760), 'eio'], [T(A, 'school') + .2, Cxz(hx + 160, hz + 40, 2, 62, 900), 'eio'],
    [T(B, 'takes'), Cxz(kx, kz, 0, 56, 520, 30), 'eio'],
    // to the frame, then the glass
    [T(B, 'frame') + .5, C('blanket', 0, 0, 0, 64, 1000), 'eio'], [T(B, 'medics') + .2, C('blanket', -20, 10, 0, 62, 860), 'eio'],
    [T(B, 'soldier'), Cxz(...PH(.42, .6), 0, 60, 640), 'eio'], [T(B, 'cart') + .1, Cxz(...PH(.32, .74), 0, 60, 640), 'eio'], [T(B, 'blanket') + .2, Cxz(...PH(.44, .52), 0, 60, 620), 'eio'],
    [T(B, 'signs') + .1, Cxz(...PH(.12, .48), -2, 60, 660), 'eio'], [T(B, 'windows') + .2, Cxz(...PH(.22, .3), -2, 60, 680), 'eio'], [T(B, 'behind') + .2, Cxz(...PH(.66, .45), 2, 62, 780), 'eio'], [S1(B), C('blanket', 40, 0, 2, 64, 950), 'eio'],
    [T(Is, 'transfusions'), C('blanket', 230, 0, 4, 64, 1000), 'eio'], [T(Is, 'rifles') + .3, C('blanket', 300, 100, 4, 62, 900), 'eio'], [T(Is, 'wound') - .2, C('blanket', 440, 300, 2, 58, 640), 'eio'], [S1(Is) - .2, C('blanket', 440, 320, 0, 58, 600), 'eio'],
    // seventy-one years; the paper; the glass on the man
    [T(An, 'seventy-one') + .3, C('blanket', 0, -100, 0, 64, 1100), 'eio'], [T(An, 'anonymous') + .5, C('blanket', -20, -60, 0, 64, 1050), 'eio'],
    [T(An, 'published'), C('blanket', -260, 80, -4, 64, 1150), 'eio'], [T(An, 'times') + .3, C('blanket', -330, 110, -4, 62, 900), 'eio'], [T(An, 'touch'), C('blanket', -200, 50, -2, 64, 1100), 'eio'],
    [T(An, 'photograph'), Cxz(sx0, sz0, 0, 58, 520, 30), 'eio'], [S1(An) - .1, Cxz(sx0 + 10, sz0, 0, 58, 500, 30), 'eio'],
    // the certificate
    [T(Ce, 'certificate') + .4, C('blanket', 300, 0, 2, 64, 1000), 'eio'], [T(Ce, 'shoulder'), Cxz(CX, CZ - 40, 0, 60, 700), 'eio'], [T(Ce, 'friedrichstrasse'), Cxz(CX, CZ + 20, 0, 60, 680), 'eio'],
    [T(Ce, 'knew') + .2, Cxz(CX, CZ + 70, 0, 60, 680), 'eio'],
    // line by line: both, then each pair
    [T(Co, 'line', 1) + .2, C('blanket', 220, 0, 0, 66, 1250), 'eio'], [T(Co, 'shoulder') + .3, C('blanket', 180, -10, 0, 64, 1150), 'eio'], [T(Co, 'day') + .4, C('blanket', 200, 20, 0, 66, 1250), 'eio'],
    // his words; the camera slowly into the frame
    [T(Fh, 'told'), C('blanket', 0, 160, 0, 62, 1050), 'eio'], [T(Fh, 'like') + .5, Cxz(...PH(.42, .58), 0, 60, 640), 'eio'], [S1(Fh) - .1, Cxz(...PH(.42, .58), 0, 59, 560), 'eio'],
    // the roof and the streets
    [T(G, 'eighth') + .4, C('streets', 200, -270, 4, 62, 1050), 'eio'], [T(G, 'reichstag'), C('streets', -40, -140, 0, 58, 950, 40), 'eio'], [T(G, 'berliners') + .3, C('streets', -20, 150, 0, 64, 1200), 'eio'],
    [T(O, 'loudspeaker') + .2, C('streets', -250, -60, -2, 62, 900), 'eio'], [T(O, 'bread'), C('streets', -40, -80, 0, 62, 900), 'eio'], [T(O, 'brandenburg') + .3, C('streets', 330, 0, 4, 63, 1050), 'eio'],
    [T(N, 'closely') + .2, C('streets', -200, 330, -2, 63, 1050), 'eio'], [T(N, 'hatred') + .3, C('streets', -250, 520, 0, 60, 760), 'eio'], [T(N, 'lens') + .8, C('streets', -60, 560, 2, 60, 800), 'eio'],
    // music, matches, himself
    [T(N, 'gramophone') + .2, C('music', -60, -120, 0, 58, 950, 60), 'eio'], [T(Mp, 'lvov') + .2, C('music', -100, 120, -2, 62, 900), 'eio'], [T(Mp, 'needed') + .2, C('music', 120, 180, 2, 62, 880), 'eio'],
    [T(Mp, 'turns'), C('music', -120, 380, 0, 52, 700, 40), 'eio'], [T(Mp, 'himself') + .4, C('music', -100, 400, 0, 50, 620, 40), 'eio'], [T(Mp, 'apartment'), C('music', 180, 480, 2, 58, 760, 30), 'eio'], [S1(Mp) - .2, C('music', 200, 500, 2, 58, 720, 30), 'eio'],
    // the banner, Berzarin, and the calendar
    [T(My, 'twentieth') + .5, C('banner', 200, -150, 4, 62, 1100), 'eio'], [T(My, 'banner') + .3, C('banner', -80, -40, 0, 60, 900), 'eio'], [T(My, 'berzarin') + .2, C('banner', -150, 300, -2, 62, 1000), 'eio'],
    [T(My, 'died') + .2, C('banner', 120, 330, 2, 62, 1050), 'eio'], [X.L - .6, Cxz(mx + 2730, mz - 190, 0, 62, 560), 'eio'], [X.L, Cxz(mx + 2730, mz - 190, 0, 62, 540), 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));
  const subs = [
    [Is, 'wound', 0, An, 'for', 0, 'His caption: "A wound is a wound, but duty is duty."'],
    [Ce, 'certificate', 0, Ce, 'brought', 0, 'CERTIFICATE OF DEATH · Red Army soldier ______ · severely wounded in the left shoulder, 30 April 1945'],
    [Ce, 'brought', 0, Ce, 'died', 0, 'brought to the field hospital on Friedrichstrasse, Berlin'],
    [Ce, 'died', 0, Co, 'now', 0, 'died during surgery · place of burial: unknown'],
    [Mp, 'caption', 0, Mp, 'and', 0, 'His caption: "In Berlin, matches aren\'t needed."'],
  ];
  return { notes: 'Chapter 5 as one collage shot (scripts/berlin/berlin.mjs): Friedrichstrasse, the frame under the glass, 71 years, the certificate checked line by line, the roof and the streets, the banner.', subs };
}
