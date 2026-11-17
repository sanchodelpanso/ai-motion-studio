// Chapter 4 "The road" (april-1945 → into-berlin) as one shot on the desk (docs/berlin-rest-plan.md): a hand-drawn
// map of the land east of Berlin slides over the big map's Berlin; the weeks left on a calendar; the Seelow Heights 90 km
// out; his frames pinned to the map by red threads (the King Tiger, the jeep and its caption); the history book his
// details never reached, the dog carts and the 65,000 dogs; a contact strip: the sole survivor and the frame next to it,
// the censor's scissors that never cut it; then Eberswalde and Berlin block by block, where chapter 5 opens.
import { FR, R, INK, deg } from './kit.mjs';

export function build(X) {
  const { T, S1, node, key, arrive, leave, draw, steps, pulse, at, P, note, tag, print, doc, ink, cross, ringUV, ratio, stamp, dress, C, Cxz, loc } = X;
  const A = 'april-1945', Se = 'seelow', K = 'king-tiger', J = 'jeep', D = 'dog-carts', M = 'medical-dogs', So = 'sole-survivor', Cr = 'the-crew', E = 'eberswalde', I = 'into-berlin';
  X.ST = { map: [-1650, 1050], book: [-1650, 2050], dogs: [-550, 2050], strip: [-250, 1150] };
  X.desk();
  dress([['scrap', 'book', -600, 300, 8, 'notebook-scrap', 360, .4], ['pen', 'dogs', 620, 280, 24, 'pen', 360, 4], ['kraft', 'strip', 650, -300, -8, 'kraft-envelope', 400, .3]]);

  // ── the big map as chapter 3 left it: the red road from Crimea to Berlin ──
  const mw = 1000, md = mw * ratio('map-of-europe'), MP = (u, v) => [X.ST.map[0] + (u - .5) * mw, X.ST.map[1] + (v - .5) * md];
  node({ id: 'map', type: 'sheet', about: 'A map of Europe.', at: { x: X.ST.map[0], z: X.ST.map[1], rot: deg(-1) }, params: { img: 'map-of-europe', w: mw, ratio: ratio('map-of-europe'), lift: 2.5, light: .82, sat: .55 } });
  // (y 4, not 26 as chapter 3 laid it: it looks the same on the big map, and the new map now covers it)
  ink('route', [MP(.695, .635), MP(.66, .575), MP(.61, .535), MP(.555, .515), MP(.48, .51)], { w: 5, col: R, head: 1, y: 4, about: 'His road from Crimea to Berlin.' });

  const { AT, UV, ax, az, bx, bz, b0, b1, s0, mz, W } = approaches(X);
  arrive('amap', T(A, 'april') - .3, 1.1);
  draw('amap', 'a1', T(A, 'fighting') - .1, 3.2); draw('amap', 'a2', T(Se, 'seelow') - .2, 1.2); draw('amap', 'type2', T(Se, 'heights'), .6); draw('amap', 'a3', T(Se, 'forcing') - .2, 1.6); draw('amap', 'type3', T(E, 'eberswalde') - .1, .6);
  note('n-45', 'APRIL 1945', ax - 330, az - 260, { rot: -4, lift: 30, away: [0, -1300] }); arrive('n-45', T(A, 'april') + .5);
  // only weeks left: April crossed off to the 15th, 8 May ringed
  node({ id: 'cal', type: 'calendar', about: 'A desk calendar, April and May 1945: April crossed off to the 15th, 8 May ringed.', at: { x: ax + 650, z: az - 60, rot: deg(4) }, params: { img: 'printer-paper', w: 360, ratio: .52, lift: 8, start: [0, 1], rings: [[1, 8]], away: [600, 0] } });
  arrive('cal', T(A, 'war') - .2, .45); draw('cal', 'upto', T(A, 'only') - .1, .9, 0, 15); draw('cal', 'ring', T(A, 'run') - .1, .6);
  // ninety kilometres: a measure from Berlin to Seelow
  for (const id of ['dim', 'dim-a', 'dim-b']) draw(id, 'draw', T(Se, 'ninety') - .1, .7);
  note('n-90', '90 KM', (b0 + s0) / 2, mz + 40, { rot: 2, lift: 30, px: 22, away: [0, -1300] }); arrive('n-90', T(Se, 'kilometers'), .4);
  tag('t-front', '1st BELORUSSIAN FRONT', '', ...AT(14.95, 52.66), { rot: 6, w: 280, px: 20, lift: 30, away: [0, -1300], about: 'A tag: the First Belorussian Front.' }); arrive('t-front', T(Se, 'belorussian') - .2, .4);
  // his place with the medical units: a red-cross tile riding the arrow west
  const [ra, rz] = AT(14.55, 52.56), [rb, rz2] = AT(13.95, 52.535);
  node({ id: 'rx', type: 'sheet', about: 'A red cross: his place with the front\'s medical units, moving west.', at: { x: ra, z: rz }, params: { w: 46, ratio: 1, lift: 34, pbox: [0, 0, 1, 1], pfill: '#f6f3ec', light: .95, lines: [{ pts: [[.5, .2], [.5, .8]], col: R, w: 9, ch: 'a1' }, { pts: [[.2, .5], [.8, .5]], col: R, w: 9, ch: 'a1' }], path: [[0, 0], [Math.round(rb - ra), Math.round(rz2 - rz)]], away: [0, -1300] } });
  arrive('rx', T(Se, 'faminsky') - .1, .4); key('rx', 'u', 0, 0); key('rx', 'u', T(Se, 'moving'), 0); key('rx', 'u', S1(Se) + 1.5, 1, 'eio');

  // ── HIS FRAMES PINNED TO THE MAP ── a pin where he took each, a red thread to the print
  const pinThread = (id, lo, la, px, pz, t, o = {}) => { const [x, z] = AT(lo, la); node({ id: `${id}-pin`, type: 'sheet', about: 'A red pin.', at: { x, z }, params: { w: 30, ratio: 1, lift: 26, ink: 1, pin: [.5, .5], away: [0, -1300] } }); arrive(`${id}-pin`, t - .2, .3);
    ink(`${id}-th`, [[x, z], [(x + px) / 2 + (o.sag ?? 20), (z + pz) / 2], [px, pz]], { w: 1.6, col: R, head: 0, y: o.y ?? 30, about: 'A red thread from the pin to the print.' }); draw(`${id}-th`, 'draw', t - .05, .45); };
  const [tx, tz] = [ax + 300, az - 470];
  print('tiger', FR.tiger, tx, tz, { shape: 'photo', w: 320, tone: 'bw', rot: 3, lift: 12, about: 'His frame: tank crews resting by a knocked-out King Tiger, Seelow Heights.', away: [0, -1300], lines: [ringUV(.5, .36, .3, .2, 'a1')] });
  arrive('tiger', T(K, 'photographs') - .1, .4); pinThread('tiger', 14.38, 52.58, tx - 40, tz + 110, T(K, 'photographs'));
  draw('tiger', 'a1', T(K, 'tank', 1) - .2, .6);
  tag('t-tiger', 'KING TIGER', 'Tiger II', tx + 250, tz + 40, { rot: 8, w: 230, px: 24, lift: 16, away: [0, -1300], about: 'A tag: the King Tiger.' }); arrive('t-tiger', T(K, 'king') - .2, .35);
  const [jx, jz] = [ax - 160, az - 470];
  print('jeep', FR.jeep, jx, jz, { shape: 'photo', w: 320, tone: 'bw', rot: -3, lift: 14, about: 'His frame from the back of a Willys jeep carrying wounded out of the shelling.', away: [0, -1300] });
  arrive('jeep', T(J, 'jeep') - .3, .4); pinThread('jeep', 14.25, 52.62, jx + 40, jz + 110, T(J, 'jeep'), { sag: -20 });
  tag('t-jeep', 'WILLYS', 'American · Lend-Lease', jx - 230, jz + 60, { rot: -7, w: 220, px: 24, lift: 18, away: [0, -1300], about: 'A tag: the Willys jeep, American, Lend-Lease.' }); arrive('t-jeep', T(J, 'american') - .2, .35);
  const [o0, o1] = AT(14.3, 52.66), [o2, o3] = AT(14.0, 52.7);
  ink('out', [[o0, o1], [(o0 + o2) / 2, o1 - 20], [o2, o3]], { w: 3.4, head: 1, y: 30, about: 'The jeep\'s way out of the shelling zone.' }); draw('out', 'draw', T(J, 'out') - .1, .7);
  doc('j-env', 'negative-envelope', jx - 10, jz - 300, 2, 300, [['Проскочили зону обстрела', 17, 'strong', { u: .1, v: .62, font: 'hand', reveal: 'wipe', col: '#23262e', fit: .84 }]], { about: 'His envelope for the frame: its handwritten title.', lift: 13, away: [0, -1300] });
  arrive('j-env', T(J, 'handwritten') - .3, .45); draw('j-env', 'type', T(J, 'slipped') - .1, 1.3);

  // ── DETAILS THAT RARELY REACH THE HISTORY BOOKS ── his strip beside chapter 1's textbook page; the dog carts
  const [kx, kz] = X.ST.book;
  node({ id: 'book', type: 'sheet', about: 'A Soviet history textbook page, the staged flag on it.', at: { x: kx - 220, z: kz - 30, rot: deg(-3) }, params: { img: 'textbook-page', w: 340, ratio: ratio('textbook-page'), lift: 6, light: .92, away: [-1200, 0], photo: 'khaldei-reichstag-flag', pbox: [.12, .24, .9, .58], tone: 'bw',
    fields: [{ at: [.12, .12], text: 'ИСТОРИЯ СССР', px: 15, font: 'plexcyr', face: 'strong', col: '#262422' }, { at: [.12, .17], text: 'Учебник для средней школы', px: 7, font: 'plexcyr', col: '#4a4743' }, { at: [.12, .63], text: 'Знамя Победы над рейхстагом.', px: 7.6, font: 'plexcyr', face: 'strong', col: '#2a2826' }] } });
  arrive('book', T(D, 'travelled') - .2, .45);
  node({ id: 'film', type: 'strip35', about: 'His strip: the details the book never shows.', at: { x: kx + 230, z: kz - 190, rot: deg(-2) }, params: { photos: [FR.dogcart, FR.jeep, FR.tiger, FR.dogs, FR.carry], frames: 5, fw: 74, lift: 8, from: [700, 0], away: [900, 0] } });
  arrive('film', T(D, 'film') - .3, .8);
  print('dogcart', FR.dogcart, kx + 220, kz + 110, { shape: 'photo', w: 330, tone: 'bw', rot: 2, lift: 12, about: 'His frame: wounded leaving the front on carts pulled by dogs.', away: [900, 0], lines: [ringUV(.46, .73, .2, .12, 'a1')], from: [0, -300] });
  arrive('dogcart', T(D, 'one') - .2, .5); draw('dogcart', 'a1', T(D, 'dogs') - .2, .5);
  // more than 65,000 dogs: a stamp for every thousand
  const [gx, gz] = X.ST.dogs;
  node({ id: 'tally', type: 'tally', about: '65 dog stamps on a card: one for every thousand medical dogs.', at: { x: gx - 40, z: gz - 60, rot: deg(-2) }, params: { icon: 'dog', cols: 13, count: 65, cell: 22, img: 'printer-paper', pad: 22, lift: 6, away: [900, 0] } });
  arrive('tally', T(M, 'red') - .3, .4); draw('tally', 'n', T(M, 'more'), 2.4, 0, 65);
  tag('t-dogs', '65,000+ MEDICAL DOGS', 'each stamp: 1,000 dogs', gx - 40, gz - 210, { rot: -3, w: 360, px: 26, lift: 12, away: [900, 0], about: 'A tag: more than 65,000 medical dogs.' }); arrive('t-dogs', T(M, 'sixty-five') - .2, .4);
  print('dogs2', FR.dogs, gx - 150, gz + 170, { rot: -4, w: 270, tone: 'bw', lift: 10, about: 'His frame: dogs hauling a wounded man.', away: [900, 0] }); arrive('dogs2', T(M, 'hauling') - .2, .4);
  print('amb', '532-berlin-germany-may-1945', gx + 170, gz + 180, { rot: 5, w: 220, tone: 'bw', lift: 12, lines: cross('a1', 'a2'), about: 'An ambulance, which could not get through, crossed out.', away: [900, 0] });
  arrive('amb', T(M, 'no') - .3, .35); draw('amb', 'a1', T(M, 'ambulance') + .1, .2); draw('amb', 'a2', T(M, 'cross') - .05, .2);

  // ── THE CONTACT STRIP ── the sole survivor, the frame beside his (not in the folders: it stays a negative), the scissors
  const [cx, cz] = X.ST.strip, fw = 104, gap = fw * .06, sl = 5 * (fw + gap) + fw * .4, fxs = i => -sl / 2 + fw * .2 + i * (fw + gap) + fw / 2;
  node({ id: 'contact', type: 'strip35', about: 'His contact strip: the sole survivor\'s portrait, and next to it the frame of his crew (kept as a negative here).', at: { x: cx, z: cz - 60 }, params: { photos: [FR.ride, FR.tank, '', FR.horsecart, FR.stretcher], frames: 5, fw, first: 10, lift: 6, lensR: 82, lensDy: -20, from: [-900, 0], away: [0, -1200] } });
  arrive('contact', T(So, 'then') - .3, .7);
  node({ id: 'lens', type: 'magnifier', about: 'The glass over the contact strip.', at: { x: cx + fxs(1), z: cz - 60, rot: deg(-20) }, params: { r: 78, lift: 46, tilt: 9, from: [500, 420], away: [500, 600], path: [[0, 0], loc(-20, [fxs(2) - fxs(1), 0])] } });
  arrive('lens', T(So, 'portrait') - .4, .6); key('lens', 'u', 0, 0); key('lens', 'u', T(Cr, 'neighboring') - .1, 0); key('lens', 'u', T(Cr, 'frame') + .2, 1, 'eio'); leave('lens', T(Cr, 'censor') - .4, .6);
  key('contact', 'lensX', 0, -1); key('contact', 'lensX', T(So, 'portrait') - .1, -1); key('contact', 'lensX', T(So, 'portrait'), sl / 2 + fxs(1)); key('contact', 'lensX', T(Cr, 'neighboring') - .1, sl / 2 + fxs(1)); key('contact', 'lensX', T(Cr, 'frame') + .2, sl / 2 + fxs(2), 'eio');
  key('contact', 'lensX', T(Cr, 'censor') - .4, sl / 2 + fxs(2)); key('contact', 'lensX', T(Cr, 'censor') - .39, -1);
  print('survivor', FR.tank, cx - 200, cz + 200, { shape: 'photo', w: 320, tone: 'bw', rot: -3, lift: 12, about: 'His portrait of the bandaged soldier: the sole survivor of a tank crew.', away: [0, -1200], from: [0, -260] }); arrive('survivor', T(So, 'bandaged') - .2, .5);
  doc('s-env', 'negative-envelope', cx + 190, cz + 220, 3, 300, [['Единственный уцелевший', 15, 'strong', { u: .1, v: .58, font: 'hand', reveal: 'wipe', col: '#23262e', fit: .84 }], ['из экипажа танка', 15, 'strong', { u: .1, v: .74, font: 'hand', reveal: 'wipe', col: '#23262e', fit: .84 }]], { about: 'His envelope: the only survivor of a tank crew.', lift: 13, away: [0, -1200] });
  arrive('s-env', T(So, 'caption') - .4, .45); draw('s-env', 'type', T(So, 'calls') - .1, 1.8);
  // what they were wearing, written beside the frame as it is said
  [['mismatched belts', 'mismatched', -150], ['torn coats', 'torn', 0], ['whatever they could salvage', 'whatever', 170]].forEach(([w2, word, dx], i) => { const id = `w-${i}`;
    node({ id, type: 'word', about: `"${w2}", written by the frame.`, at: { x: cx + fxs(2), z: cz - 290 + i * 40, rot: deg([-2, 1, -1][i]) }, params: { text: w2, px: 21, col: R, font: 'marker' } }); draw(id, 'draw', T(Cr, word) - .1, .5); });
  ink('w-arrow', [[cx + fxs(2) + 20, cz - 180], [cx + fxs(2), cz - 120]], { w: 2.6, head: 1, y: 14, about: 'An arrow from the words to the frame.' }); draw('w-arrow', 'draw', T(Cr, 'salvage'), .3);
  node({ id: 'scissors', type: 'scissors3d', about: 'The censor\'s scissors open round the frame, then withdraw.', at: { x: cx + fxs(2), z: cz + 10, rot: deg(90) }, params: { len: 120, lift: 12, from: loc(90, [520, 380]), away: loc(90, [560, 420]) } });
  arrive('scissors', T(Cr, 'press') - .3, .6); key('scissors', 'open', 0, 0); key('scissors', 'open', T(Cr, 'censor'), 0); key('scissors', 'open', T(Cr, 'destroyed'), 1, 'eio'); leave('scissors', T(Cr, 'survives') - .2, .7);

  // ── EBERSWALDE; INTO BERLIN ── his road bends north to Eberswalde, then into Berlin, block by block
  const road = [AT(14.36, 52.56), AT(14.1, 52.72), AT(13.95, 52.8), AT(13.82, 52.83)];
  ink('road', road, { w: 4.6, col: R, head: 1, y: 30, about: 'His road bending north to Eberswalde.' }); draw('road', 'draw', T(E, 'bends') - .2, 1.6);
  const [ex, ez] = AT(13.82, 52.83);
  node({ id: 'e-pin', type: 'sheet', about: 'A red pin at Eberswalde.', at: { x: ex, z: ez }, params: { w: 30, ratio: 1, lift: 32, ink: 1, pin: [.5, .5], away: [0, -1300] } }); arrive('e-pin', T(E, 'eberswalde') - .2, .3);
  const [px2, pz2] = [ax - 520, az - 430];
  print('ebers', FR.ebers, px2, pz2, { shape: 'photo', w: 250, tone: 'bw', rot: -4, lift: 34, about: 'His frame: a prisoner freed from the Ravensbrück subcamp at Eberswalde.', away: [0, -1300] }); arrive('ebers', T(E, 'prisoners') - .3, .45);
  ink('e-th', [[ex, ez], [(ex + px2) / 2 + 10, (ez + pz2) / 2 + 30], [px2 + 60, pz2 + 160]], { w: 1.6, col: R, head: 0, y: 32, about: 'A red thread.' }); draw('e-th', 'draw', T(E, 'prisoners') - .1, .45);
  tag('t-rav', 'RAVENSBRUCK SUBCAMP', 'freed, April 1945', px2 - 260, pz2 + 30, { rot: 4, w: 300, px: 19, font: 'plexcyr', face: 'strong', lift: 38, away: [0, -1300], about: 'A tag: the Ravensbrück subcamp, freed April 1945.' }); arrive('t-rav', T(E, 'ravensbrck') - .3, .4);
  draw('road2', 'draw', T(I, 'crosses') - .3, 1.2);
  print('ruin', FR.ruin, ax - 560, az + 300, { rot: 3, w: 300, tone: 'bw', lift: 34, about: 'His frame: a Berlin street in ruins.', away: [0, -1300] }); arrive('ruin', T(I, 'burning') - .3, .45);
  draw('blocks', 'n', T(I, 'battle') - .1, 2.3, 0, 35);

  // ── the camera ──
  const cam = [
    [0, Cxz(...MP(.48, .51), 0, 64, 900)], [T(A, 'forty-five') + .3, Cxz(ax + 120, az, 0, 66, 1500), 'eio'], [T(A, 'run') + .2, Cxz(ax + 300, az - 20, 2, 66, 1500), 'eio'],
    [T(A, 'fighting') + .2, Cxz(...AT(14.3, 52.55), 0, 62, 1050), 'eio'], [T(A, 'conflict') + .5, Cxz(...AT(14.2, 52.56), 0, 62, 1000), 'eio'],
    [T(Se, 'ninety') + .2, Cxz(...AT(13.9, 52.5), 0, 64, 1150), 'eio'], [T(Se, 'heights') + .2, Cxz(...AT(14.2, 52.6), 2, 62, 1000), 'eio'], [T(Se, 'units') + .3, Cxz(...AT(14.15, 52.58), 0, 62, 950), 'eio'],
    [T(K, 'photographs') + .4, Cxz(tx - 20, tz + 60, 2, 60, 820), 'eio'], [T(K, 'tiger', 1) + .3, Cxz(tx + 40, tz + 40, 2, 60, 780), 'eio'],
    [T(J, 'jeep') + .2, Cxz(jx, jz + 60, -2, 60, 860), 'eio'], [T(J, 'zone') + .2, Cxz(jx + 60, jz + 180, 0, 62, 1000), 'eio'], [T(J, 'slipped') - .2, Cxz(jx - 10, jz - 290, -2, 58, 640), 'eio'], [S1(J) - .2, Cxz(jx - 10, jz - 280, 0, 58, 600), 'eio'],
    // down to the textbook and the dogs
    [T(D, 'travelled') + .9, C('book', 0, -60, -4, 64, 1150), 'eio'], [T(D, 'history') + .3, C('book', 20, -50, -2, 64, 1100), 'eio'], [T(D, 'dogs') + .3, C('book', 180, 90, 2, 60, 820), 'eio'],
    [T(M, 'more') + .3, C('dogs', -40, -80, 0, 62, 900), 'eio'], [T(M, 'work') + .3, C('dogs', -40, -60, 0, 63, 950), 'eio'], [T(M, 'cross') + .4, C('dogs', 0, 80, 2, 64, 1150), 'eio'],
    // up to the contact strip
    [T(So, 'portrait') + .2, C('strip', -40, -40, -2, 60, 900), 'eio'], [T(So, 'truck') + .2, C('strip', -150, 120, -2, 60, 860), 'eio'], [T(So, 'crew') + .3, C('strip', 120, 150, 2, 60, 900), 'eio'],
    [T(Cr, 'frame') + .4, C('strip', fxs(2), -80, 0, 58, 640), 'eio'], [T(Cr, 'wearing') + .3, C('strip', fxs(2), -110, 0, 56, 560), 'eio'], [T(Cr, 'salvage') + .3, C('strip', fxs(2), -130, 0, 58, 680), 'eio'],
    [T(Cr, 'destroyed') + .3, C('strip', fxs(2), -60, 2, 60, 760), 'eio'], [T(Cr, 'off') + .2, C('strip', 0, 0, 0, 64, 1150), 'eio'],
    // back across to the map: Eberswalde, then into Berlin
    [T(E, 'eberswalde') + .2, Cxz(...AT(13.9, 52.72), -2, 64, 1250), 'eio'], [T(E, 'camp') + .2, Cxz(px2 + 120, pz2 + 150, -2, 62, 1050), 'eio'], [S1(E) - .3, Cxz(px2 + 150, pz2 + 180, 0, 62, 1000), 'eio'],
    [T(I, 'berlin') + .3, Cxz(bx - 60, bz + 60, -2, 62, 1000), 'eio'], [T(I, 'burning') + .3, Cxz(bx - 140, bz + 120, -2, 62, 960), 'eio'], [X.L, Cxz(bx, bz - 40, 0, 64, 560), 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));
  const subs = [[J, 'slipped', 0, D, 'travelled', 0, 'His title: "Slipped through the artillery barrage."'], [So, 'calls', 0, Cr, 'in', 0, 'His caption: "The only survivor of a tank crew."']];
  return { notes: 'Chapter 4 as one collage shot (scripts/berlin/road.mjs): the approaches map, his frames pinned to it, the dogs, the contact strip, Eberswalde, Berlin block by block.', subs };
}

// The approaches map and what chapter 4 draws on it that is still in sight at its end (the measure, his road into
// Berlin, the blocks): built here for chapter 4, and again for chapter 5's first second as chapter 4 left it (end).
export function approaches(X, end = false) {
  const { node, key, ink, ratio } = X;
  const mw = 1000, md = mw * ratio('map-of-europe'), MP = (u, v) => [X.ST.map[0] + (u - .5) * mw, X.ST.map[1] + (v - .5) * md];
  // ── THE APPROACHES ── a hand-drawn map, 12.9–14.9° E, 52.2–53.0° N (5.7 mm a km): the Oder, the Spree and the Havel,
  // Berlin, the Seelow Heights; shell bursts along the river, the front's arrow, his road
  const W = 900, Dd = 600, [ax, az] = MP(.48, .51), UV = (lo, la) => [+(.07 + (lo - 12.9) / 2 * .86).toFixed(4), +(.1 + (53.0 - la) / .8 * .82).toFixed(4)];
  const AT = (lo, la) => { const [u, v] = UV(lo, la); return [ax + (u - .5) * W, az + (v - .5) * Dd]; };
  const ODER = [[14.05, 53.02], [14.15, 52.87], [14.35, 52.76], [14.55, 52.66], [14.65, 52.59], [14.6, 52.47], [14.55, 52.35], [14.62, 52.18]].map(q => UV(...q));
  const SPREE = [[13.85, 52.4], [13.6, 52.45], [13.4, 52.515], [13.25, 52.53], [13.18, 52.52]].map(q => UV(...q)), HAVEL = [[13.22, 52.75], [13.2, 52.6], [13.18, 52.45], [13.05, 52.38]].map(q => UV(...q));
  const [bu, bv] = UV(13.4, 52.52), CITY = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI * 2, r = 1 + .12 * Math.sin(a * 3) + .07 * Math.cos(a * 5); return [+(bu + Math.cos(a) * .115 * r).toFixed(4), +(bv + Math.sin(a) * .17 * r).toFixed(4)]; });
  const RIDGE = [[14.17, 52.7], [14.27, 52.62], [14.36, 52.55], [14.43, 52.48], [14.5, 52.41]].map(q => UV(...q));
  const HATCH = RIDGE.slice(0, -1).flatMap((p, i) => { const q = RIDGE[i + 1]; return [0, .5].map(f => { const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f; return { pts: [[x, y], [x + .022, y + .01]], col: '#5a4a3a', w: 1.6, ch: 'a2' }; }); });
  const BURST = (lo, la, s = .018) => { const [u, v] = UV(lo, la); return [0, 1, 2, 3].map(k => { const a = k / 4 * Math.PI; return { pts: [[u - Math.cos(a) * s * .7, v - Math.sin(a) * s], [u + Math.cos(a) * s * .7, v + Math.sin(a) * s]], col: R, w: 2.2, ch: 'a1' }; }); };
  node({ id: 'amap', type: 'sheet', about: 'A hand-drawn map of the land east of Berlin, April 1945: the Oder, the Seelow Heights, Berlin.', at: { x: ax, z: az }, params: {
    img: 'printer-paper', w: W, ratio: +(Dd / W).toFixed(4), lift: 22, light: .93, from: [0, -800], away: [0, -1300],
    lines: [{ pts: ODER, col: '#3b5a8a', w: 4, ch: 'a4' }, { pts: SPREE, col: '#3b5a8a', w: 2.6, ch: 'a4' }, { pts: HAVEL, col: '#3b5a8a', w: 2.6, ch: 'a4' }, { pts: CITY, col: '#2b2824', w: 2.4, ch: 'a4' },
      { pts: RIDGE, col: '#5a4a3a', w: 2.4, ch: 'a2' }, ...HATCH, ...[[14.6, 52.62], [14.45, 52.52], [14.62, 52.42], [14.3, 52.66], [14.5, 52.33]].flatMap(([lo, la]) => BURST(lo, la)),
      { pts: [[14.85, 52.56], [14.55, 52.56], [14.2, 52.55], [13.85, 52.53], [13.62, 52.52]].map(q => UV(...q)), col: R, w: 7, head: 1, ch: 'a3' }],
    fields: [{ at: [bu, bv + .015], text: 'BERLIN', px: 26, font: 'marker', col: INK, align: 'center' }, { at: [...UV(14.72, 52.8)], text: 'ODER', px: 18, font: 'marker', col: '#3b5a8a', align: 'center' },
      { at: [...UV(13.62, 52.43)], text: 'Spree', px: 15, font: 'hand', face: 'strong', col: '#3b5a8a' }, { at: [...UV(14.32, 52.5)], text: 'Seelow', px: 17, font: 'hand', face: 'strong', col: INK },
      { at: [...UV(14.12, 52.77)], text: 'SEELOW HEIGHTS', px: 15, font: 'marker', col: '#5a4a3a', ch: 'type2' }, { at: [...UV(13.68, 52.86)], text: 'Eberswalde', px: 17, font: 'hand', face: 'strong', col: INK, ch: 'type3' }] } });
  const [b0, b1] = AT(13.42, 52.47), [s0] = AT(14.36, 52.47), mz = b1 + 70, [bx, bz] = AT(13.4, 52.52);
  ink('dim', [[b0, mz], [s0, mz]], { w: 2.4, col: INK, head: 0, y: 26, about: 'A measure from Berlin to the heights.' }); ink('dim-a', [[b0, mz - 14], [b0, mz + 14]], { w: 2.4, col: INK, head: 0, y: 26 }); ink('dim-b', [[s0, mz - 14], [s0, mz + 14]], { w: 2.4, col: INK, head: 0, y: 26 });
  ink('road2', [AT(13.82, 52.83), AT(13.65, 52.72), AT(13.5, 52.6), AT(13.42, 52.53)], { w: 4.6, col: R, head: 1, y: 30, about: 'His road into Berlin.' });
  node({ id: 'blocks', type: 'tally', about: 'Berlin\'s blocks filling red one by one: fought block by block.', at: { x: bx, z: bz - 62 }, params: { icon: 'block', cols: 7, count: 35, cell: 14, col: '#b8291f', gap: .16, ink: 1, lift: 26, away: [0, -1300] } });
  if (end) key('blocks', 'n', 0, 35);
  return { MP, AT, UV, ax, az, bx, bz, b0, b1, s0, mz, W };
}
