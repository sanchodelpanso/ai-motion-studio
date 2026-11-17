// Chapter 6 "Silence" (home → eyes) as one shot on the desk (docs/berlin-rest-plan.md): from chapter 5's calendar to
// 24 May and the road home to Moscow, the box shut and never published; no room on a 1945 front page; the victors'
// misery beside the vanquished's; one small exhibition, the retoucher, a book that never appeared; chapter 2's press
// lane run the other way (accepted in 1941, his own roll cut and filed away) against the box that kept it; seventy-one
// years in the family's apartment, his folded envelope; the light table and Capa, Khaldei; the book and the show in
// Berlin; chapter 1's empty search answered in two chains; the board's reply, his glasses, his frames under them.
import { FR, R, INK, BOARD3D, deg } from './kit.mjs';

export function build(X) {
  const { T, S1, node, key, arrive, leave, draw, pulse, steady, at, P, note, tag, print, card, doc, ink, cross, ringUV, ratio, stamp, dress, C, Cxz, loc, st } = X;
  const Ho = 'home', Nr = 'no-room', Re = 'retoucher', W = 'what-if', Ss = 'silence-saved', Ap = 'apartment', Cm = 'compared', Bk = 'book-and-berlin', An = 'answer', E = 'eyes';
  X.ST = { banner: [450, 1100], map: [1950, 1100], room: [1950, 2150], retouch: [600, 2150], lanes: [-800, 2150], apart: [-800, 2750], answer: [600, 3200], eyes: [1950, 3200] };
  X.desk();
  dress([['scrap-b', 'banner', 680, -330, 6, 'notebook-scrap', 340, .4], ['pen', 'room', 620, 330, -20, 'pen', 360, 4], ['kraft', 'lanes', -620, -330, 8, 'kraft-envelope', 400, .3], ['scrap', 'eyes', 600, 330, -6, 'notebook-scrap', 340, .4]]);

  // ── chapter 5's last frame: the calendar, 20 May ringed; then 24 May ──
  node({ id: 'cal', type: 'calendar', about: 'The desk calendar, April and May 1945: 24 May ringed, the day he came home.', at: { x: 866.5, z: 882.7, rot: deg(3) }, params: { img: 'printer-paper', w: 360, ratio: .52, lift: 45, start: [0, 1], rings: [[0, 30], [1, 8], [1, 20], [1, 24]], away: [600, 0] } });
  key('cal', 'upto', 0, 49); key('cal', 'upto', T(Ho, 'may') - .1, 49); key('cal', 'upto', T(Ho, 'twenty-fourth') + .3, 53, 'eio'); key('cal', 'ring', 0, 3); key('cal', 'ring', T(Ho, 'twenty-fourth') + .3, 3); key('cal', 'ring', T(Ho, 'twenty-fourth') + .8, 4, 'eio');
  // home: the road from Berlin to Moscow on the big map; the box beside Moscow; its lid shut, NOT PUBLISHED
  const mw = 1000, md = mw * ratio('map-of-europe'), MP = (u, v) => [X.ST.map[0] + (u - .5) * mw, X.ST.map[1] + (v - .5) * md];
  node({ id: 'map', type: 'sheet', about: 'A map of Europe.', at: { x: X.ST.map[0], z: X.ST.map[1], rot: deg(-1) }, params: { img: 'map-of-europe', w: mw, ratio: ratio('map-of-europe'), lift: 2.5, light: .82, sat: .55 } });
  ink('home-road', [MP(.48, .51), MP(.56, .47), MP(.64, .43), MP(.72, .42)], { w: 5, col: R, head: 1, y: 6, about: 'His road home: Berlin to Moscow.' }); draw('home-road', 'draw', T(Ho, 'came') - .2, 1.2);
  for (const [id, uv, w] of [['pin-b', [.48, .51], 'valery'], ['pin-m', [.72, .42], 'moscow']]) { const [x, z] = MP(...uv); node({ id, type: 'sheet', about: 'A red pin.', at: { x, z }, params: { w: 30, ratio: 1, lift: 4, ink: 1, pin: [.5, .5] } }); arrive(id, T(Ho, w) - .1, .3); }
  node({ id: 'box', type: 'box3d', about: 'His box of negatives, home in Moscow; its lid shut, NOT PUBLISHED stamped on it.', at: { x: 2680, z: 1030, rot: deg(-4) }, params: { w: 300, rows: 3, ...BOARD3D, stamp: st('НЕ ОПУБЛИКОВАНО', '', .5, .56, -6, 15), away: [0, -1200] } });
  arrive('box', T(Ho, 'negatives') - .4, .5); key('box', 'open', 0, 1); key('box', 'open', T(Ho, 'never') - .2, 1); key('box', 'open', T(Ho, 'published') + .3, 0, 'eio');
  key('box', 'stamp', 0, 0); key('box', 'stamp', T(Ho, 'published') + .45, 0); key('box', 'stamp', T(Ho, 'published') + .65, 1, 'eout');

  // ── NO ROOM ── a 1945 front page full of parades; his prints slide up to it and back
  const [rx, rz] = X.ST.room;
  doc('page45', 'printer-paper', rx - 160, rz - 60, -2, 330, [['ГАЗЕТА', 22, 'strong', { u: .5, v: .1, align: 'center' }], ['9 мая 1945 г.', 7, 'code', { u: .5, v: .15, align: 'center' }], ['ПОБЕДА!', 15, 'strong', { u: .5, v: .22, align: 'center' }]],
    { about: 'A Soviet front page of May 1945: the staged flag, a parade, posed soldiers.', ratio: 1.2, lift: 4, from: [0, -600], away: [0, -1200] });
  arrive('page45', T(Nr, 'post-war') - .3, .6);
  const PG = (u, v) => [rx - 160 + (u - .5) * 330, rz - 60 + (v - .5) * 396];
  [['khaldei-reichstag-flag', .5, .43, 280], [FR.drum, .3, .75, 140], [FR.column, .7, .75, 140]].forEach(([ph, u, v, w], i) => { const [x, z] = PG(u, v), id = `pg-${i}`;
    print(id, ph, x, z, { img: '', w, ratio: .66, pbox: [0, 0, 1, 1], tone: 'halftone', rot: -2, lift: 5 + i * .2, ink: 1, about: 'A parade picture printed on the page.', from: [0, -600], away: [0, -1200] }); arrive(id, T(Nr, 'post-war') - .3, .6); });
  [[FR.carry, 'no', 0], [FR.pram, 'these', 40]].forEach(([ph, w, dz], i) => { const id = `try-${i}`;
    print(id, ph, rx + 170, rz - 80 + dz, { rot: 4 - i * 6, w: 250, tone: 'bw', lift: 12 + i, from: [520, 0], away: [620, 0], about: 'His frame, with no room for it on the page.' }); arrive(id, T(Nr, w) - .2, .45); leave(id, T(Nr, w) + .45, .55); });
  // the misery of the victors beside the misery of the vanquished
  [[FR.ride, 'victors', -150, 'the victors'], [FR.pram, 'vanquished', 150, 'the vanquished']].forEach(([ph, w, dx, label], i) => { const id = `vv-${i}`;
    print(id, ph, rx + dx, rz + 330, { rot: i ? 3 : -3, w: 270, tone: 'bw', lift: 9, about: `His frame: ${label}.`, away: [0, 1200] }); arrive(id, T(Nr, i ? 'alongside' : 'showed') - .2, .4);
    node({ id: `vl-${i}`, type: 'word', about: `"${label}", written under the frame.`, at: { x: rx + dx, z: rz + 510 }, params: { text: label, px: 24, col: R, font: 'hand', face: 'strong' } }); draw(`vl-${i}`, 'draw', T(Nr, w) - .1, .5); });

  // ── ONE EXHIBITION; THE RETOUCHER; A BOOK THAT NEVER APPEARED ──
  const [ex, ez] = X.ST.retouch;
  print('expo', FR.reich, ex - 240, ez - 120, { img: 'printer-paper', w: 200, ratio: 1.05, pbox: [.15, .18, .85, .64], tone: 'bw', lift: 6, about: 'One small matted print: his one exhibition.', away: [0, -1200],
    fields: [{ at: [.5, .82], text: 'В. Фаминский · фотографии', px: 6.5, font: 'plexcyr', face: 'code', col: '#3a3632', align: 'center' }] });
  arrive('expo', T(Re, 'small') - .3, .45);
  doc('file2', 'index-card', ex + 120, ez - 110, 3, 340, [
    ['ЛИЧНАЯ КАРТОЧКА', 12, 'strong', { v: .2 }], ['Фаминский Валерий', 15, 'code', { v: .38 }], ['род. 1914 г., Москва', 11.5, 'code', { v: .52 }],
    ['фоторетушёр', 12, 'code', { v: .67, ch: 'type2' }], ['ум. 1993 г., Москва', 11.5, 'code', { v: .81, ch: 'type3' }]], { about: 'His file card: photo retoucher; died 1993, Moscow.', lift: 7, from: [700, 0], away: [900, 0] });
  arrive('file2', T(Re, 'spent') - .4, .6); draw('file2', 'type2', T(Re, 'retoucher') - .2, .7); draw('file2', 'type3', T(Re, 'died') - .1, 2.4);
  print('retp', FR.column, ex - 170, ez + 160, { rot: -3, w: 280, tone: 'bw', lift: 8, about: 'A portrait print on the retoucher\'s desk.', away: [0, 1200] }); arrive('retp', T(Re, 'career') - .3, .4);
  node({ id: 'brush', type: 'brush3d', about: 'A retoucher\'s brush working over the print.', at: { x: ex - 230, z: ez + 120, rot: deg(-30) }, params: { len: 180, angle: 30, from: [400, 300], away: [600, 400], path: [[0, 0], loc(-30, [40, 20]), loc(-30, [90, -10]), loc(-30, [130, 30])] } });
  arrive('brush', T(Re, 'working') - .3, .5); key('brush', 'u', 0, 0); key('brush', 'u', T(Re, 'quietly'), 0); key('brush', 'u', T(Re, 'died') + .5, 1, 'eio');
  for (let i = 0; i < 5; i++) pulse('brush', 'dab', T(Re, 'quietly') + .2 + i * .55, .1, .25);
  // the book he dreamed of: there for a moment, then gone, a dashed outline where it would be
  node({ id: 'book0', type: 'book3d', about: 'The book of his wartime photographs he dreamed of: it fades, leaving a dashed outline.', at: { x: ex + 260, z: ez + 200, rot: deg(-4) }, params: { w: 230, d: 290, cloth: '#3a3b3e' } });
  key('book0', 'fade', 0, 0); key('book0', 'fade', T(Re, 'book') - .2, 0); key('book0', 'fade', T(Re, 'book') + .5, .75, 'eio'); key('book0', 'fade', T(Re, 'never') - .1, .75); key('book0', 'fade', T(Re, 'appeared') + .5, 0, 'eio');
  draw('book0', 'ghost', T(Re, 'never'), .7);
  for (const id of ['expo', 'file2', 'retp', 'brush']) leave(id, T(W, 'now') - .6, .5);

  // ── THE OTHER WAY ── chapter 2's press lane again, ending at a newspaper archive; accepted in 1941; his own roll
  const [lx, lz] = X.ST.lanes, LZ = lz - 50, X0 = lx - 560, XC = lx - 50, fw = 62, gap = fw * .06, sl = 6 * (fw + gap) + fw * .4, fx = i => -sl / 2 + fw * .2 + i * (fw + gap) + fw / 2;
  node({ id: 'pcam', type: 'camera3d', about: 'A press camera: the job he asked for in 1941.', at: { x: X0, z: LZ, rot: deg(90) }, params: { from: [-500, 0], away: [-900, 0] } }); arrive('pcam', T(W, 'story') - .3, .5);
  node({ id: 'blotter', type: 'sheet', about: 'The censor\'s desk.', at: { x: XC, z: LZ, rot: deg(-1) }, params: { w: 330, ratio: .5, lift: 1.2, pbox: [0, 0, 1, 1], pfill: '#3e4a3d', light: .8, away: [0, -900] } }); arrive('blotter', T(W, 'other') - .3, .4);
  tag('t-censor', 'MILITARY CENSOR', '', XC + 10, LZ - 150, { rot: 2, w: 260, px: 20 }); arrive('t-censor', T(W, 'other') - .1, .35);
  node({ id: 'drawer', type: 'drawer3d', about: 'A state newspaper archive\'s drawer.', at: { x: lx + 520, z: LZ, rot: deg(-90) }, params: { w: 190, d: 360, h: 120, label: 'АРХИВ ГАЗЕТЫ', from: loc(-90, [400, 0]), away: loc(-90, [900, 0]) } }); arrive('drawer', T(W, 'way') - .3, .5);
  node({ id: 'scissors', type: 'scissors3d', about: 'The censor\'s scissors.', at: { x: XC, z: LZ + 70, rot: deg(90) }, params: { len: 120, lift: 9, from: loc(90, [200, 300]), away: loc(90, [400, 500]), path: [[fx(0), 0], [fx(2), 0], [fx(3), 0], [fx(5), 0]].map(q => loc(90, q)) } });
  arrive('scissors', T(W, 'went') - .2, .5);
  doc('app3', 'typed-page', lx - 60, lz - 430, -2, 260, [['ЗАЯВЛЕНИЕ', 12, 'strong', { u: .5, v: .2, align: 'center' }], ['Прошу направить меня на фронт', 8.5, 'code', { v: .31 }], ['фотокорреспондентом.', 8.5, 'code', { v: .37 }], ['июнь 1941 г.', 8, 'code', { v: .66 }], ['В. Фаминский', 20, 'strong', { u: .5, v: .67, font: 'hand', col: '#1f2a52', fit: .4 }]],
    { about: 'His application of 1941: REFUSE lifts off, ACCEPT lands.', lift: 6, stamp: st('ОТКАЗАТЬ', '', .5, .5, -14, 36), from: [0, -600], away: [0, -1200] });
  arrive('app3', T(W, 'suppose') - .4, .55); key('app3', 'stamp', 0, 1); key('app3', 'stamp', T(W, 'said') - .2, 1); key('app3', 'stamp', T(W, 'said') + .15, 0, 'eio');
  stamp('st-yes', 'ПРИНЯТЬ', '', lx - 50, lz - 400, 9, 36, T(W, 'yes') - .05, { about: 'ACCEPT, stamped where REFUSE was.', w: 240, lift: 12, col: '#2f5d3a' });
  tag('t-staff', 'NEWSPAPER STAFF PHOTOGRAPHER', '', X0 - 20, LZ - 150, { rot: -3, w: 300, px: 18 }); arrive('t-staff', T(W, "newspaper's") - .3, .35);
  const ROLL = [FR.carry, FR.blood, FR.rifles, FR.ebers, FR.horses, FR.tank];
  node({ id: 'hisroll', type: 'strip35', about: 'His own roll on the press lane: the censor cuts most of it; what is left goes into the archive.', at: { x: XC, z: LZ }, params: { photos: ROLL, frames: 6, fw, lift: 4, holes: [0, 2, 3, 5], from: [-220, 0], path: [[X0 + 70 + sl / 2 - XC, 0], [0, 0], [lx + 520 - 180 - sl / 2 - 40 - XC, 0]], away: [300, 0] } });
  arrive('hisroll', T(W, 'film') - .2, .3); key('hisroll', 'u', 0, 0); key('hisroll', 'u', T(W, 'goes') - .1, 0); key('hisroll', 'u', T(W, 'went') + .2, .5, 'eio');
  // "where are these negatives today?": the scissors open over it and wait
  key('scissors', 'open', 0, 0); key('scissors', 'open', T(W, 'today') - .3, 0); key('scissors', 'open', T(W, 'today') + .6, .7, 'eio'); key('scissors', 'u', 0, 0);
  node({ id: 'q-roll', type: 'word', about: 'A red question mark over the roll.', at: { x: XC + 250, z: LZ - 70, rot: deg(8) }, params: { text: '?', px: 54, col: R, font: 'marker' } }); draw('q-roll', 'draw', T(W, 'today') - .1, .35); key('q-roll', 'draw', T(Ss, 'most') - .3, 1); key('q-roll', 'draw', T(Ss, 'most'), 0, 'eio');
  // most of them gone: four snips; the cut frames to a pile
  const PILE = [[-110, 190, -12], [-30, 205, 8], [50, 185, -5], [130, 200, 10]];
  [[0, 'most'], [2, 'them'], [3, 'gone'], [5, 'handed']].forEach(([fi, w], j) => {
    const t = T(Ss, w) - .05;
    if (j) { key('scissors', 'u', t - .45, (j - 1) / 3); key('scissors', 'u', t - .25, j / 3, 'eio'); }
    key('scissors', 'open', t - .35, j ? 0 : .7); key('scissors', 'open', t - .18, 1, 'eio'); key('scissors', 'open', t - .08, 1); key('scissors', 'open', t + .05, 0, 'eio');
    key('hisroll', 'cut', t, j); key('hisroll', 'cut', t + .06, j + 1);
    const id = `cut-${j}`, [dx, dz, r] = PILE[j];
    node({ id, type: 'strip35', about: 'A frame of his the censor cut.', at: { x: XC + dx, z: LZ + dz, rot: deg(r) }, params: { photos: [ROLL[fi]], frames: 1, fw, cut: 1, lift: 6 + j, from: loc(r, [fx(fi) - dx, -dz]), away: [0, 0] } }); arrive(id, t + .02, .45);
  });
  leave('scissors', T(Ss, 'handed') + .4, .6);
  // what is left: handed over to the archive (the drawer opens, takes it, shuts)
  key('hisroll', 'u', T(Ss, 'over') - .1, .5); key('hisroll', 'u', T(Ss, 'archive') - .2, 1, 'eio');
  key('drawer', 'open', 0, 0); key('drawer', 'open', T(Ss, 'newspaper') - .2, 0); key('drawer', 'open', T(Ss, 'archive') - .1, .35, 'eio'); key('drawer', 'open', T(Ss, 'they') + .3, .35); key('drawer', 'open', T(Ss, 'passed') + .4, 0, 'eio');
  leave('hisroll', T(Ss, 'they') - .1, .5);
  stamp('st-gone', 'УНИЧТОЖЕНО', '', XC + 10, LZ + 195, -7, 26, T(Ss, 'destroyed') - .05, { about: 'DESTROYED, stamped over the cut frames.', w: 300, lift: 16 });

  // ── THE SILENCE THAT SAVED THEM ── the box, shut, NOT PUBLISHED; it opens: all there
  const [ax, az] = X.ST.apart;
  node({ id: 'box2', type: 'box3d', about: 'The box that kept them: NOT PUBLISHED on its lid; open, every envelope there.', at: { x: ax, z: az - 20, rot: deg(2) }, params: { w: 300, rows: 3, ...BOARD3D, stamp: st('НЕ ОПУБЛИКОВАНО', '', .5, .56, -6, 15), from: [0, 400], away: [0, 1200] } });
  arrive('box2', T(Ss, 'silence') - .5, .6); key('box2', 'open', 0, 0); key('box2', 'open', T(Ss, 'saved') - .2, 0); key('box2', 'open', T(Ss, 'them', 1) + .6, 1, 'eio');
  // seventy-one years in the family's apartment; one envelope, folded by his hands
  node({ id: 'tape', type: 'tape', about: 'A tape of years: 1945 to 2016, seventy-one years at home.', at: { x: ax, z: az - 250, rot: deg(-1) }, params: { y0: 1940, y1: 2020, start: 1945, count: '{n} YEARS', img: 'printer-paper', w: 720, ratio: .085, lift: 8, from: [0, -400], away: [0, -900] } });
  arrive('tape', T(Ap, 'for') - .3, .5); key('tape', 't', 0, 1945); key('tape', 't', T(Ap, 'seven') - .1, 1945); key('tape', 't', T(Ap, 'apartment') + .4, 2016, 'eio');
  doc('env', 'negative-envelope', ax + 330, az + 100, -3, 300, [['Берлин, май 1945', 22, 'strong', { u: .14, v: .62, font: 'hand', reveal: 'wipe', col: '#23262e' }], ['Рейхстаг', 18, 'strong', { u: .14, v: .77, font: 'hand', reveal: 'wipe', col: '#23262e' }]],
    { about: 'One of his envelopes, still folded as he left it, his caption on it.', lift: 9, from: [-330, -120], away: [600, 0] });
  arrive('env', T(Ap, 'wrapped') - .3, .7); draw('env', 'type', T(Ap, 'folded') - .2, 1.6);
  // into the light: the light table under his negatives; Capa, Faminsky, Khaldei side by side
  node({ id: 'lbox', type: 'lightbox', about: 'A light table switched on under his negatives: brought into the light.', at: { x: ax, z: az + 360, rot: deg(1) }, params: { w: 600, d: 190, from: [0, 500] } });
  arrive('lbox', T(Cm, 'when') - .3, .5); key('lbox', 'on', 0, 0); key('lbox', 'on', T(Cm, 'light') - .2, 0); key('lbox', 'on', T(Cm, 'light') + .2, 1, 'linear');
  node({ id: 'neg', type: 'strip35', about: 'His negatives on the light table.', at: { x: ax, z: az + 360, rot: deg(1) }, params: { photos: [FR.carry, FR.clean, FR.kids, FR.flag, FR.reich, FR.dogcart], frames: 6, fw: 84, lift: 21, from: [-900, 0], away: [0, 1200] } });
  arrive('neg', T(Cm, 'brought') - .3, .7); draw('neg', 'lit', T(Cm, 'light'), .5);
  tag('t-bondar', 'ARTHUR BONDAR', '2016', ax - 470, az + 250, { rot: -5, w: 280, about: 'A tag: Arthur Bondar, 2016.' }); arrive('t-bondar', T(Cm, 'arthur') - .2, .35);
  [['FAMINSKY', 'VALERY · medical museum', 0, 'eye', FR.carry], ['ROBERT CAPA', 'Magnum Photos', -380, 'robert', ''], ['YEVGENY KHALDEI', 'TASS', 380, 'khaldei', 'khaldei-reichstag-flag']].forEach(([n, sub, dx, w, ph], i) => {
    const id = `nm-${i}`; card(id, n, sub, ax + dx, az + 600, { rot: [0, -4, 4][i], w: 260, px: 20, about: `An index card: ${n}.`, away: [0, 1200] }); arrive(id, T(Cm, w) - .2, .35);
    if (ph) { const pid = `nmp-${i}`; print(pid, ph, ax + dx, az + 780, { rot: [2, 0, -3][i], w: 210, tone: 'bw', lift: 8, about: `A frame by ${n}.`, away: [0, 1200] }); arrive(pid, T(Cm, w) + .1, .35); } });

  // ── THE BOOK; THE SHOW IN BERLIN ── the outline fills with the book; framed prints under the show's title
  node({ id: 'book1', type: 'book3d', about: 'The book, published at last: Valery Faminsky, Berlin Mai 1945 (Buchkunst Berlin); it opens on the blanket frame.', at: { x: ex + 260, z: ez + 200, rot: deg(-4) }, params: { w: 230, d: 290, cloth: '#2a2b2e', title: 'VALERY FAMINSKY', sub: ['BERLIN MAI 1945'], photo: FR.reich, pbox: [.1, .32, .9, .8], inside: FR.carry, caption: 'Berlin, Friedrichstrasse, 30 April 1945' } });
  arrive('book1', T(Bk, 'published') - .5, .6); key('book0', 'ghost', T(Bk, 'published') - .2, 1); key('book0', 'ghost', T(Bk, 'published') + .2, 0, 'eio');
  key('book1', 'open', 0, 0); key('book1', 'open', T(Bk, 'photographs') - .2, 0); key('book1', 'open', T(Bk, 'went') + .5, 1, 'eio');
  node({ id: 'wall', type: 'sheet', about: 'The exhibition in Berlin: its title, his framed prints.', at: { x: ex - 160, z: ez - 230, rot: deg(-1) }, params: { img: 'printer-paper', w: 620, ratio: .5, lift: 4, light: .92, from: [0, -600], away: [0, -1200],
    fields: [{ at: [.06, .16], text: 'BERLIN, MAI 1945', px: 30, font: 'plexcyr', face: 'strong', col: '#1d1b19' }, { at: [.06, .26], text: 'VALERY FAMINSKY', px: 14, font: 'plexcyr', face: 'label', col: '#3a3632' }] } });
  arrive('wall', T(Bk, 'show') - .4, .55);
  [[FR.clean, -.3, 'show', 120], [FR.trams, 0, 'berlin', 170], [FR.reich, .3, 'city', 170]].forEach(([ph, du, w, pw], i) => { const id = `fr-${i}`;
    print(id, ph, ex - 160 + du * 620, ez - 230 + 50, { img: 'printer-paper', shape: undefined, w: pw, ratio: i ? .85 : 1.3, pbox: i ? [.1, .1, .9, .78] : [.12, .08, .88, .82], tone: 'bw', rot: 0, lift: 6 + i * .3, about: 'His framed print at the show.', away: [0, -1200] }); arrive(id, T(Bk, w) - .1, .35); });
  print('ruins', FR.ruin, ex + 340, ez - 190, { rot: 5, w: 220, tone: 'bw', lift: 7, about: 'His frame of Berlin in ruins, 1945.', away: [900, 0] }); arrive('ruins', T(Bk, 'ruins') - .3, .35);

  // ── THE ANSWER ── chapter 1's empty search, his frames; then two chains: why the press never cut them, why no archive thinned them
  const [qx, qz] = X.ST.answer;
  node({ id: 'google', type: 'laptop', about: 'The laptop: the empty search from chapter 1, 0 RESULTS.', at: { x: qx - 180, z: qz - 140, rot: deg(1.5) }, params: { mode: 'search', w: 304, logo: 'google-logo', query: 'Valery Faminsky', queries: ['Valery Faminsky'], stamp: ['0 RESULTS', .66, .72, -8, 15], from: [-700, 0], away: [-1300, 0] } });
  arrive('google', T(An, 'back') - .3, .55); for (const c of ['type', 'none', 'stamp']) key('google', c, 0, 1);
  node({ id: 'film5', type: 'strip35', about: 'Nearly five hundred frames: his strip beside the empty search.', at: { x: qx + 230, z: qz - 230, rot: deg(-8) }, params: { photos: [FR.carry, FR.horses, FR.dogcart, FR.reich], frames: 4, fw: 70, lift: 8, from: [700, 0], away: [900, 0] } }); arrive('film5', T(An, 'frames') - .3, .6);
  node({ id: 'q-tr', type: 'word', about: 'A red question mark.', at: { x: qx + 210, z: qz - 60, rot: deg(8) }, params: { text: '?', px: 60, col: R, font: 'marker' } }); draw('q-tr', 'draw', T(An, 'trace') - .1, .3);
  const C1 = qz + 160, C2 = qz + 420, cx0 = qx - 330, cx1 = qx, cx2 = qx + 320;
  doc('app4', 'typed-page', cx0, C1, -3, 170, [['ЗАЯВЛЕНИЕ', 10, 'strong', { u: .5, v: .2, align: 'center' }], ['Прошу направить меня на фронт', 7, 'code', { v: .32 }]], { about: 'His application: REFUSED.', lift: 6, stamp: st('ОТКАЗАТЬ', '', .5, .52, -14, 26), from: [0, -500], away: [0, 900] });
  arrive('app4', T(An, 'turned') - .3, .45);
  card('mus', 'MILITARY MEDICAL MUSEUM', 'shot for the museum', cx1, C1, { rot: 2, w: 230, px: 16, about: 'An index card: the Military Medical Museum.', away: [0, 900] }); arrive('mus', T(An, 'museum') - .3, .4);
  node({ id: 'sc2', type: 'scissors3d', about: 'The press censor\'s scissors, struck out: no censor on his film.', at: { x: cx2, z: C1, rot: deg(20) }, params: { len: 90, lift: 6, from: [300, 0], away: [900, 0] } }); arrive('sc2', T(An, 'censor') - .4, .4);
  ink('x-sc', [[cx2 - 80, C1 - 60], [cx2 + 80, C1 + 60]], { w: 5, head: 0, y: 24, about: 'The censor struck out.' }); ink('x-sc2', [[cx2 + 80, C1 - 60], [cx2 - 80, C1 + 60]], { w: 5, head: 0, y: 24 });
  draw('x-sc', 'draw', T(An, 'decided') - .1, .25); draw('x-sc2', 'draw', T(An, 'decided') + .15, .25);
  card('np', 'NEVER PUBLISHED', 'after the war', cx0, C2, { rot: -2, w: 230, px: 18, about: 'An index card: never published.', away: [0, 900] }); arrive('np', T(An, 'nobody') - .3, .4);
  node({ id: 'box3', type: 'box3d', about: 'The box at home, shut.', at: { x: cx1, z: C2, rot: deg(3) }, params: { w: 210, rows: 2, ...BOARD3D, from: [0, 300], away: [0, 900] } }); key('box3', 'open', 0, 0); arrive('box3', T(An, 'home') - .4, .45);
  node({ id: 'dr2', type: 'drawer3d', about: 'An archive drawer, struck out: no archive thinned his film.', at: { x: cx2, z: C2, rot: deg(-6) }, params: { w: 120, d: 220, h: 80, label: 'АРХИВ', from: [300, 0], away: [900, 0] } }); arrive('dr2', T(An, 'archive') - .4, .4);
  ink('x-dr', [[cx2 - 90, C2 - 80], [cx2 + 90, C2 + 80]], { w: 5, head: 0, y: 100, about: 'The archive struck out.' }); ink('x-dr2', [[cx2 + 90, C2 - 80], [cx2 - 90, C2 + 80]], { w: 5, head: 0, y: 100 });
  draw('x-dr', 'draw', T(An, 'thin') - .1, .25); draw('x-dr2', 'draw', T(An, 'out') - .1, .25);
  for (const [id, a, b, z, w] of [['ar1', cx0 + 100, cx1 - 130, C1, 'so'], ['ar2', cx1 + 130, cx2 - 100, C1, 'and'], ['ar3', cx0 + 130, cx1 - 120, C2, 'so'], ['ar4', cx1 + 120, cx2 - 80, C2, 'where']]) {
    ink(id, [[a, z], [(a + b) / 2, z - 14], [b, z]], { w: 3.4, head: 1, y: 30, about: 'An arrow: so.' }); draw(id, 'draw', T(An, w, id === 'ar3' ? 2 : id === 'ar1' || id === 'ar2' ? 1 : 0) - .1, .4); }

  // ── HIS EYES ── the board's reply, his glasses on it; then his frames passing under the lenses; the credit
  const [yx, yz] = X.ST.eyes;
  doc('reply', 'printer-paper', yx, yz, -3, 330, [['ВОЕННЫЙ КОМИССАРИАТ', 10, 'strong', { u: .5, v: .18, align: 'center' }], ['Фаминскому В.', 9, 'code', { v: .34 }], ['Слепой фотограф на фронте не нужен.', 12.5, 'code', { v: .56, fit: .86 }]],
    { about: 'The board\'s reply of 1941, "blind" underlined.', lift: 4, from: [0, -600], away: [-900, 0], lines2: [{ pts: [[.11, .61], [.31, .615]], col: R, w: 2.6, ch: 'a1' }] });
  arrive('reply', T(E, 'valery') - .4, .6); leave('reply', T(E, 'later') - .2, .7);
  node({ id: 'glasses', type: 'glasses3d', about: 'His thick glasses, the frames he took passing under them.', at: { x: yx + 10, z: yz + 30, rot: deg(-6) }, params: { r: 64, lift: 14, from: [-400, 300] } }); arrive('glasses', T(E, 'told') - .3, .6);
  const PASS = [FR.carry, FR.clean, FR.kids, FR.flag, FR.tank, FR.reich];
  PASS.forEach((ph, i) => { const id = `pass-${i}`, t = T(E, 'later') + .1 + i * 1.25;
    print(id, ph, yx + 10, yz + 30, { shape: 'photo', w: 330, tone: 'bw', rot: [-2, 2, -1, 3, -2, 1][i], lift: 5 + i * .3, from: [760, 0], away: [-820, 0], about: 'His frame, seen through his glasses.' }); arrive(id, t, .6); if (i < PASS.length - 1) leave(id, t + 1.25, .6); });
  doc('credit', 'printer-paper', yx + 10, yz + 300, 0, 470, [['PHOTOGRAPHS', 11, 'strong', { u: .08, v: .36 }], ['C', 10, 'strong', { u: .1, v: .73, align: 'center' }], ['Valery Faminsky / Arthur Bondar Collection', 14, 'label', { u: .14, v: .76, fit: .82 }]],
    { about: 'The credit: Photographs © Valery Faminsky / Arthur Bondar Collection.', ratio: .22, lift: 6, from: [0, 400], away: [0, 900], lines2: [ringUV(.1, .68, .024, .11, 'a1', '#2a2824', 1.6)] });
  arrive('credit', T(E, 'ended') - .3, .5); draw('credit', 'type', T(E, 'survived') - .1, 1.8); draw('credit', 'a1', T(E, 'survived'), .4);

  // ── the camera ──
  const cam = [
    [0, Cxz(866.5, 882.7, 0, 62, 540)], [T(Ho, 'twenty-fourth') + .9, Cxz(866.5, 900, 0, 62, 600), 'eio'],
    [T(Ho, 'faminsky') + .4, Cxz(...MP(.6, .47), 0, 64, 1150), 'eio'], [T(Ho, 'negatives') + .3, Cxz(2380, 1040, 2, 62, 1100), 'eio'], [T(Ho, 'published') + .5, Cxz(2620, 1030, 2, 58, 760, 40), 'eio'], [S1(Ho), Cxz(2600, 1030, 0, 58, 740, 40), 'eio'],
    [T(Nr, 'union') + .2, C('room', -100, -60, -2, 64, 1100), 'eio'], [T(Nr, 'these') + .5, C('room', 20, -60, 0, 64, 1100), 'eio'], [T(Nr, 'showed') + .2, C('room', 0, 330, 0, 62, 1000), 'eio'], [S1(Nr) - .2, C('room', 0, 380, 0, 63, 980), 'eio'],
    [T(Re, 'exhibition') + .2, C('retouch', -240, -120, -2, 58, 640), 'eio'], [T(Re, 'career'), C('retouch', 0, -60, 0, 64, 1050), 'eio'], [T(Re, 'retoucher') + .2, C('retouch', -180, 120, -2, 60, 760), 'eio'],
    [T(Re, 'ninety-three') - .3, C('retouch', 110, -100, 2, 62, 800), 'eio'], [T(Re, 'book') + .3, C('retouch', 240, 180, 2, 60, 760), 'eio'], [S1(Re) - .2, C('retouch', 250, 200, 0, 60, 720), 'eio'],
    [T(W, 'way') + .3, C('lanes', -60, -120, 0, 64, 1350), 'eio'], [T(W, 'yes') + .2, C('lanes', -40, -360, 0, 62, 900), 'eio'], [T(W, 'staff') + .2, C('lanes', -300, -120, -2, 62, 1000), 'eio'],
    [T(W, 'went') + .3, C('lanes', -60, -50, 0, 60, 820), 'eio'], [T(W, 'today') + .4, C('lanes', -50, -50, 0, 58, 680), 'eio'], [S1(W) - .2, C('lanes', -50, -40, 0, 57, 600), 'eio'],
    [T(Ss, 'gone') + .3, C('lanes', -40, 30, 0, 62, 900), 'eio'], [T(Ss, 'archive') + .3, C('lanes', 200, -20, 2, 62, 1000), 'eio'], [T(Ss, 'destroyed') + .2, C('lanes', -40, 130, 0, 60, 800), 'eio'],
    [T(Ss, 'saved') + .2, C('apart', 0, -20, 0, 58, 820, 40), 'eio'], [T(Ap, 'apartment') + .3, C('apart', 0, -120, 0, 62, 1000), 'eio'], [T(Ap, 'folded'), C('apart', 300, 100, 2, 58, 620), 'eio'], [S1(Ap) - .2, C('apart', 300, 110, 0, 58, 600), 'eio'],
    [T(Cm, 'light') + .3, C('apart', 0, 340, 0, 60, 820), 'eio'], [T(Cm, 'editors') + .2, C('apart', -60, 420, 0, 64, 1100), 'eio'], [T(Cm, 'khaldei') + .3, C('apart', 0, 660, 0, 64, 1150), 'eio'], [S1(Cm) - .2, C('apart', 0, 640, 0, 65, 1200), 'eio'],
    [T(Bk, 'book') + .4, C('retouch', 250, 200, 0, 62, 900), 'eio'], [T(Bk, 'went') + .4, C('retouch', 200, 150, 0, 60, 820), 'eio'], [T(Bk, 'show') + .3, C('retouch', -120, -200, -2, 62, 1000), 'eio'], [T(Bk, 'earlier'), C('retouch', 30, -180, 2, 64, 1150), 'eio'],
    [T(An, 'search') + .2, X.SCR('google', 40, 640), 'eio'], [T(An, 'frames'), C('answer', -40, -170, 0, 62, 1050), 'eio'], [T(An, 'trace') + .3, C('answer', 0, -150, 2, 63, 1100), 'eio'],
    [T(An, 'museum'), C('answer', 0, C1 - qz, 0, 62, 1050), 'eio'], [T(An, 'hold') + .2, C('answer', 0, C1 - qz + 20, 0, 63, 1100), 'eio'], [T(An, 'home'), C('answer', 0, C2 - qz, 0, 62, 1050), 'eio'], [S1(An) - .2, C('answer', 0, (C1 + C2) / 2 - qz, 0, 66, 1350), 'eio'],
    [T(E, 'told') + .2, C('eyes', 0, 20, 0, 62, 850), 'eio'], [T(E, 'war') + .5, C('eyes', 10, 30, 0, 60, 760), 'eio'],
    [T(E, 'eyes') + .3, C('eyes', 10, 30, 0, 58, 560, 14), 'eio'], [T(E, 'ended'), C('eyes', 10, 40, 0, 58, 520, 14), 'eio'], [T(E, 'survived') + 1.4, C('eyes', 10, 160, 0, 62, 900), 'eio'], [X.L, C('eyes', 10, 165, 0, 62, 920), 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));
  const subs = [
    [Ho, 'published', 0, Nr, 'the', 0, 'NOT PUBLISHED'],
    [Nr, 'post-war', 0, Nr, 'they', 0, 'NEWSPAPER · 9 May 1945 · VICTORY!'],
    [Re, 'retoucher', 0, Re, 'book', 0, 'PERSONAL FILE · photo retoucher · died 1993, Moscow'],
    [W, 'yes', 0, W, 'and', 0, 'ACCEPT'],
    [Ss, 'newspaper', 0, Ss, 'they', 0, 'NEWSPAPER ARCHIVE'],
    [Ss, 'destroyed', 0, Ss, 'so', 0, 'DESTROYED'],
    [Ap, 'folded', 0, Cm, 'when', 0, 'Berlin, May 1945 · Reichstag'],
    [E, 'told', 0, E, 'more', 0, 'MILITARY COMMISSARIAT · "A blind photographer is not needed at the front."'],
  ];
  return { notes: 'Chapter 6 as one collage shot (scripts/berlin/silence.mjs): home and never published, the retoucher, the press lane run the other way, the box that kept them, the light, the book and the show, the answer, his eyes.', subs };
}
