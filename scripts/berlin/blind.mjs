// Chapter 2 "Blind" (born → seven-fronts) as one shot on the desk (docs/berlin-rest-plan.md): his file, the refusal,
// the letters, Kotov's strings and the museum posting, then the two routes a roll of film could take (the press lane:
// camera, censor's scissors, newspaper page; the museum lane: camera, field medical unit, museum record), and the map of
// his seven fronts. It opens on chapter 1's last frame (the glasses, close) and ends on the map, where chapter 3 opens.
import { FR, R, INK, deg } from './kit.mjs';

export function build(X) {
  const { T, S1, node, key, arrive, leave, draw, steps, pulse, at, P, note, tag, print, card, doc, ink, cross, ringUV, ratio, stamp, dress, C, st, loc } = X;
  const A = 'born', B = 'rejected', Lt = 'letters', K = 'stepfather', Po = 'posting', Pr = 'press-route', Cu = 'cut-frames', O = 'one-change', M = 'mandate', F7 = 'seven-fronts';
  X.ST = { open: [0, 0], board: [1500, 0], kotov: [1500, 1000], lanes: [0, 1050], top: [-900, 450], map: [-1650, 1050] };
  node({ id: 'desk', type: 'graph-desk', about: 'The graph-paper desk.' });
  dress([['pen', 'open', -600, -320, -30, 'pen', 380, 4], ['scrap', 'board', 640, -300, 8, 'notebook-scrap', 360, .4], ['kraft', 'kotov', 700, 330, -10, 'kraft-envelope', 420, .3],
    ['scrap-b', 'lanes', 760, -420, -6, 'notebook-scrap', 340, .4], ['pen-b', 'board', -560, 330, 22, 'pen', 360, 4], ['kraft-b', 'open', 660, -340, 12, 'kraft-envelope', 380, .3]]);

  // ── HIS FILE (born) ── chapter 1 ended close on his glasses here; the camera pulls back as his file slides under them
  node({ id: 'glasses', type: 'glasses3d', about: 'His thick glasses (where chapter 1 left them).', at: at('open', 90, 60, -8), params: { r: 64, lift: 13, away: [300, -50] } });
  doc('file', 'index-card', ...Object.values(at('open', -230, -40, -3)).slice(0, 2), -3, 360, [
    ['ЛИЧНАЯ КАРТОЧКА', 12, 'strong', { v: .2 }], ['Фаминский Валерий', 15, 'code', { v: .4, ch: 'type' }], ['род. 1914 г., Москва', 12, 'code', { v: .55, ch: 'type' }],
    ['фотолаборатория завода «Авиахим»', 10.5, 'code', { v: .71, ch: 'type2' }]], { about: 'His personal file card: name, born 1914 in Moscow; then his work, the photo lab of the Aviakhim plant.', lift: 6, from: [-700, 40], away: [-1100, 0] });
  arrive('file', T(A, 'valery') - .35, .7); draw('file', 'type', T(A, 'faminsky') + .1, 2.6); draw('file', 'type2', T(A, 'photo') - .1, 2.2);
  stamp('st-41', '22.VI.1941', '', ...P('open', 130, -170), -7, 22, T(A, 'germany'), { about: 'The day of the invasion, stamped.', w: 300 });
  // his application to go to the front, typed and signed
  doc('app', 'typed-page', ...P('open', 400, 0), 3, 300, [
    ['В районный военкомат', 8.5, 'code', { u: .5, v: .1, align: 'center' }], ['ЗАЯВЛЕНИЕ', 13, 'strong', { u: .5, v: .2, align: 'center' }],
    ['Прошу направить меня на фронт', 9.5, 'code', { v: .31 }], ['фотокорреспондентом.', 9.5, 'code', { v: .37 }], ['Фотограф, работал в', 8.5, 'code', { v: .46 }], ['фотолаборатории завода.', 8.5, 'code', { v: .51 }],
    ['июнь 1941 г.', 8.5, 'code', { v: .66 }], ['В. Фаминский', 22, 'strong', { u: .5, v: .67, font: 'hand', reveal: 'wipe', ch: 'type2', col: '#1f2a52', fit: .4 }]],
    { about: 'His application: send me to the front as a photo correspondent. Signed; then REFUSE stamped across it.', lift: 7, stamp: st('ОТКАЗАТЬ', '', .5, .5, -14, 40), away: [0, -1200] });
  arrive('app', T(A, 'volunteered') - .5, .5); draw('app', 'type', T(A, 'volunteered') - .2, 2.6); draw('app', 'type2', T(A, 'correspondent'), .9);
  key('app', 'stamp', 0, 0); key('app', 'stamp', T(B, 'spot') - .05, 0); key('app', 'stamp', T(B, 'spot') + .17, 1, 'eout');
  // "took one look at those glasses": the glasses slide onto the application (out to .97 keeps them in sight)
  key('glasses', 'out', 0, 0); key('glasses', 'out', T(B, 'took') - .1, 0); key('glasses', 'out', T(B, 'glasses') + .1, .9, 'eio');
  // the board's reply, its one line typed, "blind" underlined
  doc('reply', 'printer-paper', ...P('open', 150, 170), -4, 330, [
    ['ВОЕННЫЙ КОМИССАРИАТ', 10, 'strong', { u: .5, v: .18, align: 'center' }], ['Фаминскому В.', 9, 'code', { v: .34 }], ['Слепой фотограф на фронте не нужен.', 12.5, 'code', { v: .56, fit: .86 }]],
    { about: 'The board\'s answer: "A blind photographer is not needed at the front", "blind" underlined in red.', lift: 16, from: [80, 520], away: [0, 1200], lines2: [{ pts: [[.11, .61], [.31, .615]], col: R, w: 2.6, ch: 'a1' }] });
  arrive('reply', T(B, 'official') - .2, .6); key('reply', 'type', 0, 0); key('reply', 'type', T(B, 'official') + .3, 0); key('reply', 'type', T(B, 'blunt'), 32, 'linear'); key('reply', 'type', T(B, 'we') - .1, 32); key('reply', 'type', T(B, 'front') + .2, 67, 'linear');
  draw('reply', 'a1', T(B, 'blind'), .4);

  // ── THE LETTERS ── for two years, to every office he could reach; the last to Stalin; all returned
  const OFFICES = [['Наркомат обороны СССР', '1941'], ['Главное политическое', '1941', 'управление РККА'], ['Штаб Московского', '1942', 'военного округа'], ['Военкомат г. Москвы', '1942'],
    ['Редакция газеты', '1942', '«Красная звезда»'], ['Политуправление', '1943', 'Западного фронта'], ['Отдел кадров ГлавПУР', '1943']];
  const PILE = [[-330, -170, -9], [180, -200, 7], [-120, 120, 4], [320, 60, -6], [-360, 140, 11], [90, -40, -3], [330, -150, 12]];
  OFFICES.forEach(([a1, yr, a2], i) => {
    const id = `env-${i}`, [dx, dz, r] = PILE[i];
    doc(id, 'kraft-envelope', ...P('board', dx, dz), r, 270, [[a1, 9.5, 'code', { u: .14, v: .5 }], ...(a2 ? [[a2, 9.5, 'code', { u: .14, v: .58 }]] : [])], { about: `A letter to ${a1}.`, lift: 6 + i * 1.6, sat: .7, stamp: st(yr, 'МОСКВА', .78, .28, -12, 11, '#3b3a6a'), away: [-900, 600] });
    arrive(id, T(Lt, 'for') + .1 + i * .48, .3);
  });
  doc('env-stalin', 'kraft-envelope', ...P('board', 30, 40), -2, 330, [['Москва, Кремль.', 12, 'code', { u: .14, v: .48 }], ['Товарищу Сталину И. В.', 12, 'code', { u: .14, v: .6 }]],
    { about: 'The last letter: to Comrade Stalin, the Kremlin.', lift: 20, sat: .7, stamp: st('1943', 'МОСКВА', .8, .26, -8, 12, '#3b3a6a'), away: [-900, 600] });
  arrive('env-stalin', T(Lt, 'even') - .15, .45);
  [[-190, -60, -16], [150, 80, 9], [40, -170, -4]].forEach(([dx, dz, r], i) => stamp(`st-ret-${i}`, 'ВОЗВРАТ', '', ...P('board', dx, dz), r, 26, T(Lt, 'nothing') - .1 + i * .28, { about: 'RETURNED, stamped over the letters.', lift: 24 + i, away: [-900, 600] }));

  // ── KOTOV'S STRINGS; THE POSTING ──
  note('n-43', 'LATE 1943', ...P('kotov', -420, -270), { rot: -5 }); arrive('n-43', T(K, 'late') - .15);
  card('kotov', 'PYOTR KOTOV', 'painter · his stepfather', ...P('kotov', -360, -60), { rot: -4, w: 300, px: 22, about: 'An index card: Pyotr Kotov, painter, his stepfather.' }); arrive('kotov', T(K, 'pyotr') - .3, .45);
  node({ id: 'brush-k', type: 'brush3d', about: 'A painter\'s brush by Kotov\'s card.', at: at('kotov', -300, 80, 15), params: { len: 220, angle: 14, from: [-400, 120], away: [-900, 200] } }); arrive('brush-k', T(K, 'painter') - .4, .6);
  // the order slides in from the right as the red string runs from Kotov's card to it
  doc('order', 'typed-page', ...P('kotov', 90, 20), 3, 300, [
    ['ПРЕДПИСАНИЕ', 13, 'strong', { u: .5, v: .14, align: 'center' }], ['Тов. Фаминскому В.', 9.5, 'code', { v: .26 }],
    ['Направляетесь на фронт', 10, 'code', { v: .36, ch: 'type2' }], ['в качестве фотографа', 10, 'code', { v: .46, ch: 'type3' }], ['Военно-медицинского музея', 10, 'code', { v: .52, ch: 'type3' }], ['Красной Армии.', 10, 'code', { v: .58, ch: 'type3' }]],
    { about: 'The assignment order: to the front, as a photographer of the Military Medical Museum of the Red Army.', lift: 8, from: [700, 60], away: [0, 1200] });
  arrive('order', T(K, 'pulled') - .2, 1.6); draw('order', 'type', T(K, 'assignment') - .3, .8); draw('order', 'type2', T(Po, 'going') - .2, 1.2); draw('order', 'type3', T(Po, 'enlisted'), 3.2);
  ink('string', [P('kotov', -230, -60), P('kotov', -120, -140), P('kotov', -20, -60), P('kotov', 20, -60)], { w: 2.2, head: 0, y: 14, about: 'A red string from Kotov\'s card to the order: strings pulled.' });
  draw('string', 'draw', T(K, 'pulled') - .1, 1.1);
  // no newspaper, no state news agency, not the propaganda department; the museum
  const PRESS = [['NEWSPAPER', '', 'newspaper', 0, [400, -250, 5]], ['STATE NEWS AGENCY', '', 'state', 0, [420, -110, -3]], ['PROPAGANDA DEPT.', '', 'propaganda', 0, [400, 30, 4]]];
  PRESS.forEach(([n, , w, nth, [dx, dz, r]], i) => { const id = `no-${i}`; card(id, n, '', ...P('kotov', dx, dz), { rot: r, w: 250, px: 20, lines: cross('a1', 'a2'), about: `An index card: ${n}, struck out.`, away: [900, 0] });
    arrive(id, T(Po, w) - .35, .3); draw(id, 'a1', T(Po, w) + .15, .2); draw(id, 'a2', T(Po, w) + .35, .2); leave(id, T(Po, 'that') - .2 + i * .05, .6); });
  card('museum', 'MILITARY MEDICAL MUSEUM', 'of the Red Army', ...P('kotov', 420, 190), { rot: -2, w: 300, px: 19, lines: [ringUV(.5, .5, .5, .44, 'a1')], about: 'An index card: the Military Medical Museum of the Red Army, ringed.', away: [900, 0] });
  arrive('museum', T(Po, 'military') - .3, .4); draw('museum', 'a1', T(Po, 'army'), .6);

  // ── THE TWO ROUTES ── the press lane above (z −180), the museum lane below (z +180), left to right
  const L1 = X.ST.lanes[1] - 180, L2 = X.ST.lanes[1] + 180, X0 = -600, XC = -40, XP = 460;
  node({ id: 'cam1', type: 'camera3d', about: 'A press photographer\'s camera at the start of the press lane.', at: { x: X0, z: L1, rot: deg(90) }, params: { from: [-500, 0], away: [-900, 0] } });
  arrive('cam1', T(Pr, 'follow') - .4, .6);
  tag('t-press', 'NEWSPAPER PHOTOGRAPHER', '', X0 - 10, L1 - 150, { rot: -3, w: 280, px: 20, about: 'A tag: the newspaper photographer.' }); arrive('t-press', T(Pr, 'newspaper') - .3, .35);
  const ROLL = ['khaldei-reichstag-flag', FR.ride, FR.sling, FR.column, FR.stretcher, FR.drum], fw = 62, gap = fw * .06, stripL = 6 * (fw + gap) + fw * .4;
  // the censor's desk: a dark blotter, a tag, the scissors resting by it
  node({ id: 'blotter', type: 'sheet', about: 'The censor\'s desk: a dark green blotter.', at: { x: XC, z: L1, rot: deg(-1) }, params: { w: 330, ratio: .5, lift: 1.2, pbox: [0, 0, 1, 1], pfill: '#3e4a3d', light: .8, away: [0, -900] } });
  arrive('blotter', T(Pr, 'goes') - .4, .45);
  tag('t-censor', 'MILITARY CENSOR', '', XC + 10, L1 - 150, { rot: 2, w: 260, px: 20, about: 'A tag: the military censor.' }); arrive('t-censor', T(Pr, 'censor') - .3, .35);
  const fx = (i) => -stripL / 2 + fw * .2 + i * (fw + gap) + fw / 2;
  node({ id: 'scissors', type: 'scissors3d', about: 'The censor\'s scissors: they cut the frames that might lower morale out of the roll.', at: { x: XC, z: L1 + 70, rot: deg(90) }, params: { len: 120, lift: 9, from: loc(90, [200, 300]), away: loc(90, [400, 500]), path: [[fx(1), 0], [fx(2), 0], [fx(4), 0]].map(q => loc(90, q)) } });
  arrive('scissors', T(Pr, 'job') - .2, .5);
  // the roll: six frames, shot one after another (the camera fires, the frames fill), out along the lane to the censor
  node({ id: 'roll', type: 'strip35', about: 'One roll of film: shot at the front, then cut by the censor (exhausted, torn, suffering), what is left on to the page.', at: { x: XC, z: L1 }, params: { photos: ROLL, frames: 6, fw, lift: 4, holes: [1, 2, 4], from: [-220, 0], path: [[X0 + 70 + stripL / 2 - XC, 0], [0, 0], [XP - XC - 40, -150]], away: [900, 0] } });
  const sh = T(Pr, 'shoots');
  arrive('roll', sh - .2, .25); key('roll', 'fill', 0, 0); key('roll', 'u', 0, 0);
  for (let i = 0; i < 6; i++) { const t = sh + i * .22; pulse('cam1', 'shot', t, .05, .14); key('roll', 'fill', t, i); key('roll', 'fill', t + .01, i + 1); }
  key('roll', 'u', T(Pr, 'roll', 1) - .1, 0); key('roll', 'u', T(Pr, 'censor') + .2, .5, 'eio');
  // "destroy anything that might lower morale": three snips; each cut frame drops to the censor's pile between the lanes
  const CUTS = [[1, FR.ride, 'destroy'], [2, FR.sling, 'might'], [4, FR.stretcher, 'morale']];
  const PILEC = [[-70, 175, -14], [10, 190, 9], [80, 168, -4]];
  CUTS.forEach(([fi, ph, w], j) => {
    const t = T(Pr, w) - .1;
    if (j === 0) { key('scissors', 'open', 0, 0); key('scissors', 'u', 0, 0); }
    else { key('scissors', 'u', t - .62, (j - 1) / 2); key('scissors', 'u', t - .4, j / 2, 'eio'); }
    key('scissors', 'open', t - .5, 0); key('scissors', 'open', t - .28, 1, 'eio'); key('scissors', 'open', t - .12, 1); key('scissors', 'open', t + .04, 0, 'eio');
    key('roll', 'cut', t, j); key('roll', 'cut', t + .08, j + 1);
    // the cut frame: from its place in the roll down to the pile
    const id = `cut-${j}`, [dx, dz, r] = PILEC[j];
    node({ id, type: 'strip35', about: 'A frame the censor cut out.', at: { x: XC + dx, z: X.ST.lanes[1] + dz - 180, rot: deg(r) }, params: { photos: [ph], frames: 1, fw, cut: 1, lift: 6 + j, from: loc(r, [fx(fi) - dx, -dz]), away: loc(r, [fx(j) - dx, 360 - dz]) } });
    arrive(id, t + .02, .5);
  });
  // "only what survives reaches the page": the roll runs on; the frames left print on the page in halftone
  key('roll', 'u', T(Pr, 'only') - .2, .5); key('roll', 'u', T(Pr, 'page') + .1, 1, 'eio');
  doc('page', 'printer-paper', XP + 40, L1 - 10, 1.5, 300, [['ФРОНТОВАЯ ГАЗЕТА', 17, 'strong', { u: .5, v: .13, align: 'center', fit: .86 }], ['№ 214', 6.5, 'code', { u: .5, v: .2, align: 'center' }],
    ...['Наши войска продолжали', 'успешное наступление.', 'Бойцы проявили', 'мужество и отвагу.', 'Враг отступает.'].map((t, i) => [t, 6, 'code', { u: .56, v: .32 + i * .055 }])],
    { about: 'A front-line newspaper page; the frames that survived the censor print on it.', ratio: .86, lift: 2, light: .9, away: [900, 0] });
  arrive('page', T(Pr, 'censor') + .4, .5);
  const ON_PAGE = [['khaldei-reichstag-flag', -60, -20, 132, 'survives'], [FR.column, -60, 92, 132, 'reaches'], [FR.drum, 95, 92, 100, 'page']];
  ON_PAGE.forEach(([ph, dx, dz, w, word], i) => { const id = `hp-${i}`; print(id, ph, XP + 40 + dx, L1 - 10 + dz, { img: '', w, ratio: .68, pbox: [0, 0, 1, 1], tone: 'halftone', lift: 3 + i * .3, ink: 1, about: 'A frame printed in halftone on the page.' }); arrive(id, T(Pr, word) - .05, .35); });

  // "never looks exhausted / never torn / no dead soldier, no suffering": each cut frame lifted from the pile, crossed out
  const SHOW = [[FR.ride, 'exhausted', -330], [FR.sling, 'torn', 0], [FR.stretcher, 'dead', 330]];
  SHOW.forEach(([ph, w, dx], i) => { const id = `big-${i}`; print(id, ph, dx, L1 - 300, { rot: [-4, 3, -2][i], w: 230, tone: 'bw', lift: 30 + i, lines: cross('a1', 'a2'), from: [XC - dx, 480], away: [XC - dx, 480], about: 'A frame the censor cut, held up and crossed out.' });
    arrive(id, T(Cu, w) - .45, .45); draw(id, 'a1', T(Cu, w) + .05, .18); draw(id, 'a2', T(Cu, w) + .25, .18); leave(id, S1(Cu) - .9 + i * .1, .6); });
  // the missing: where the dead soldier would be, only the hole in the roll; ringed
  ink('ring-hole', X.ringXZ(XP - 40 + fx(4), L1 - 150, 46, 34), { w: 2.6, head: 0, y: 8, about: 'A ring round the hole in the roll.' });
  key('ring-hole', 'draw', 0, 0); key('ring-hole', 'draw', T(Cu, 'suffering') - .2, 0); key('ring-hole', 'draw', T(Cu, 'kind') + .3, 1, 'eio');

  // ── ONE CHANGE ── the museum lane slides in under the press lane: the same camera, a medical unit, the museum's record
  node({ id: 'cam2', type: 'camera3d', about: 'The same kind of camera, at the start of the museum lane.', at: { x: X0, z: L2, rot: deg(90) }, params: { from: [-500, 0], away: [-900, 0] } });
  arrive('cam2', T(O, 'change') - .2, .6);
  ink('ring-c1', X.ringXZ(X0 + 6, L1, 95, 105), { w: 2.6, head: 0, y: 30, about: 'A ring round the press camera.' }); draw('ring-c1', 'draw', T(O, 'same') - .1, .45);
  ink('ring-c2', X.ringXZ(X0 + 6, L2, 95, 105), { w: 2.6, head: 0, y: 30, about: 'A ring round his camera: the same kind.' }); draw('ring-c2', 'draw', T(O, 'camera') - .25, .45);
  tag('t-museum', 'MEDICAL MUSEUM PHOTOGRAPHER', '', X0 - 10, L2 + 150, { rot: 2, w: 290, px: 20, about: 'A tag: the medical museum\'s photographer.' }); arrive('t-museum', T(O, 'photographer') - .3, .35);
  node({ id: 'unit', type: 'sheet', about: 'An index card: a field medical unit, a red cross.', at: { x: XC, z: L2, rot: deg(2) }, params: { img: 'index-card', w: 260, ratio: ratio('index-card'), lift: 2, light: .92, away: [0, 900],
    fields: [{ at: [.5, .82], text: 'FIELD MEDICAL UNIT', px: 17, font: 'marker', align: 'center', fit: .86, col: INK }], lines: [{ pts: [[.5, .2], [.5, .62]], col: R, w: 11, ch: 'a1' }, { pts: [[.37, .41], [.63, .41]], col: R, w: 11, ch: 'a1' }] } });
  arrive('unit', T(O, 'field') - .4, .4);
  card('record', 'MUSEUM RECORD', 'Military Medical Museum', XP + 40, L2, { rot: -2, w: 300, px: 22, stamp: st('ВММ', 'КА', .8, .3, -12, 13, '#3b3a6a'), about: 'An index card: the museum\'s record.', away: [900, 0], lift: 2 });
  arrive('record', T(O, 'record') - .35, .4);
  // "what gets onto that film?": the second camera fires on a blank roll
  const ROLL2 = [FR.ride, FR.sling, FR.stretcher, FR.plane, FR.surgery, FR.blood];
  node({ id: 'roll2', type: 'strip35', about: 'His roll: the frames the censor cut, then evacuations, surgery, transfusions; whole to the museum.', at: { x: XC, z: L2 }, params: { photos: ROLL2, frames: 6, fw, lift: 6, from: [-220, 0], path: [[X0 + 70 + stripL / 2 - XC, 0], [0, 0], [XP - XC + 40, 0]], away: [900, 0] } });
  arrive('roll2', T(O, 'what') - .2, .3); key('roll2', 'fill', 0, 0); key('roll2', 'u', 0, 0);
  pulse('cam2', 'shot', T(O, 'film') - .05, .06, .2);
  key('roll2', 'u', T(O, 'film') + .2, 0); key('roll2', 'u', T(O, 'film') + 2.2, .5, 'eio');
  // "the very things a press censor cut": the pile's frames fly down into his roll
  CUTS.forEach(([, , ], j) => { const id = `cut-${j}`, [dx, dz] = PILEC[j]; key(id, 'out', 0, 0); key(id, 'out', T(M, 'very') - .1 + j * .22, 0); key(id, 'out', T(M, 'cut') + .25 + j * .22, 1, 'eio');
    key('roll2', 'fill', T(M, 'cut') + .26 + j * .22, j); key('roll2', 'fill', T(M, 'cut') + .27 + j * .22, j + 1); });
  // his brief: evacuations, field surgery, blood transfusions, the physical toll (his frames, large, under the museum lane)
  const BRIEF = [[FR.plane, 'evacuations', -390], [FR.surgery, 'surgery', -130], [FR.blood, 'blood', 130], [FR.tank, 'toll', 390]];
  BRIEF.forEach(([ph, w, dx], i) => { const id = `brief-${i}`; print(id, ph, dx, L2 + 330, { rot: [-3, 2, -2, 4][i], w: 230, tone: 'bw', lift: 12 + i, about: 'His frame: what his brief was.', away: [0, 900] }); arrive(id, T(M, w) - .3, .35);
    if (i < 3) { pulse('cam2', 'shot', T(M, w) - .1, .05, .16); key('roll2', 'fill', T(M, w) - .1, 3 + i); key('roll2', 'fill', T(M, w) - .09, 4 + i); } });
  key('roll2', 'u', T(M, 'free') - .4, .5); key('roll2', 'u', T(M, 'was', 2) + .2, 1, 'eio');

  // ── SEVEN FRONTS ── the refused application again, his frames fanned over it; then the map and his seven fronts
  doc('app2', 'typed-page', ...P('top', -40, 0), -2, 300, [['ЗАЯВЛЕНИЕ', 13, 'strong', { u: .5, v: .2, align: 'center' }], ['Прошу направить меня на фронт', 9.5, 'code', { v: .31 }], ['фотокорреспондентом.', 9.5, 'code', { v: .37 }],
    ['июнь 1941 г.', 8.5, 'code', { v: .66 }], ['В. Фаминский', 22, 'strong', { u: .5, v: .67, font: 'hand', col: '#1f2a52', fit: .4 }]], { about: 'His application, REFUSE stamped across it.', lift: 4, stamp: st('ОТКАЗАТЬ', '', .5, .5, -14, 40), from: [0, -700], away: [0, -1200] });
  arrive('app2', T(F7, 'kept') - .5, .7);
  const FAN = [[FR.carry, -260, -40, -10], [FR.blood, -130, 60, -4], [FR.dogcart, 10, -50, 3], [FR.horses, 150, 50, 8], [FR.reich, 280, -30, 12]];
  FAN.forEach(([ph, dx, dz, r], i) => { const id = `fan-${i}`; print(id, ph, ...P('top', dx, dz), { rot: r, w: 210, tone: 'bw', lift: 10 + i * 1.5, about: 'His frames, fanned over the refusal.', away: [-2400, 300] }); arrive(id, T(F7, ['reason', 'these', 'pictures', 'exist', 'exist'][i]) - .2 + (i === 4 ? .25 : 0), .3); });
  // the map of Europe; seven red fronts along the eastern front, drawn one after another, counted on a tag
  const mw = 1000, md = mw * ratio('map-of-europe'), MP = (u, v) => [X.ST.map[0] + (u - .5) * mw, X.ST.map[1] + (v - .5) * md];
  node({ id: 'map', type: 'sheet', about: 'A map of Europe.', at: { x: X.ST.map[0], z: X.ST.map[1], rot: deg(-1) }, params: { img: 'map-of-europe', w: mw, ratio: ratio('map-of-europe'), lift: 2.5, light: .82, sat: .55 } });
  const FRONTS = [[.63, .3], [.618, .365], [.603, .425], [.596, .485], [.607, .54], [.632, .585], [.668, .615]];
  FRONTS.forEach(([u, v], i) => { const id = `front-${i}`, a = MP(u + .022, v - .03), b = MP(u + .04, v), c = MP(u + .022, v + .03);
    ink(id, [a, MP(u - .002, v - .008), MP(u - .002, v + .008), c], { w: 4.6, head: 0, y: 4, about: 'One of the seven fronts he worked on.' });
    node({ id: `${id}-a`, type: 'ink', about: 'Its push west.', params: { pts: [b, MP(u - .04, v)].map(([x, z]) => [Math.round(x), Math.round(z)]), w: 3.4, col: R, head: 1, y: 4 } });
    const t = T(F7, 'carried') + i * .3; draw(id, 'draw', t, .25); draw(`${id}-a`, 'draw', t + .12, .25); });
  tag('t-7', '7 FRONTS', '1943 – 1945', ...MP(.86, .33), { rot: 6, w: 260, px: 30, about: 'A tag: seven fronts.' }); arrive('t-7', T(F7, 'seven') - .2, .4);

  // ── the camera ──
  const cam = [
    [0, C('open', 90, 44, 0, 58, 451)],
    [T(A, 'their') + .4, C('open', 40, 30, -2, 60, 620), 'eio'], [T(A, 'faminsky') + .2, C('open', -110, 0, -4, 63, 950), 'eio'],
    [T(A, 'fourteen'), C('open', -230, -30, -2, 60, 700), 'eio'], [T(A, 'photo') + .2, C('open', -220, 10, 0, 58, 620), 'eio'],
    [T(A, 'invaded'), C('open', 110, -30, 4, 64, 1200), 'eio'], [T(A, 'front'), C('open', 400, 0, 4, 60, 820), 'eio'], [T(A, 'correspondent') + .5, C('open', 400, 40, 2, 58, 760), 'eio'],
    [T(B, 'glasses') + .3, C('open', 400, 0, 0, 56, 560), 'eio'], [T(B, 'spot') + .4, C('open', 380, 20, -2, 60, 700), 'eio'],
    [T(B, 'answer'), C('open', 160, 170, -2, 60, 720), 'eio'], [T(B, 'front') + .3, C('open', 120, 190, 0, 58, 560), 'eio'], [S1(B), C('open', 140, 180, 2, 60, 640), 'eio'],
    // over to the letters
    [T(Lt, 'years') + .4, C('board', 0, -20, -4, 66, 1250), 'eio'], [T(Lt, 'reach'), C('board', 0, -10, -2, 66, 1180), 'eio'],
    [T(Lt, 'stalin'), C('board', 40, 50, 0, 60, 680), 'eio'], [T(Lt, 'worked') + .3, C('board', 0, 10, 2, 64, 1000), 'eio'],
    // down to Kotov
    [T(K, 'stepfather') + .3, C('kotov', -260, -150, -4, 64, 1050), 'eio'], [T(K, 'painter'), C('kotov', -300, -40, -2, 60, 780), 'eio'],
    [T(K, 'strings') + .3, C('kotov', -60, -20, 2, 64, 1050), 'eio'], [T(K, 'assignment') + .3, C('kotov', 80, 20, 2, 60, 820), 'eio'],
    [T(Po, 'last'), C('kotov', 100, 0, 0, 60, 760), 'eio'], [T(Po, 'newspaper'), C('kotov', 260, -100, 2, 64, 980), 'eio'], [T(Po, 'department') + .2, C('kotov', 280, -90, 4, 64, 960), 'eio'],
    [T(Po, 'museum'), C('kotov', 260, 110, 2, 62, 980), 'eio'], [T(Po, 'detail') + .2, C('kotov', 400, 180, 0, 58, 640), 'eio'],
    // the press lane, left to right
    [T(Pr, 'follow') + .2, C('lanes', -380, -180, -4, 62, 900), 'eio'], [T(Pr, 'front') + .2, C('lanes', -300, -180, -2, 60, 820), 'eio'],
    [T(Pr, 'censor') + .2, C('lanes', -60, -170, 0, 60, 760), 'eio'], [T(Pr, 'morale') + .3, C('lanes', -40, -130, 2, 58, 700), 'eio'],
    [T(Pr, 'page') + .3, C('lanes', 300, -170, 4, 62, 900), 'eio'],
    // the frames the press never shows, held up over the lane
    [T(Cu, 'press') + .2, C('lanes', -240, -440, -2, 62, 1000), 'eio'], [T(Cu, 'exhausted') + .4, C('lanes', -260, -450, -2, 62, 960), 'eio'],
    [T(Cu, 'torn') + .2, C('lanes', 20, -450, 0, 62, 960), 'eio'], [T(Cu, 'dead') + .2, C('lanes', 300, -440, 2, 62, 980), 'eio'], [T(Cu, 'kind') + .3, C('lanes', 340, -330, 4, 62, 1080), 'eio'], [S1(Cu) - .3, C('lanes', 300, -300, 4, 63, 1150), 'eio'],
    // both lanes
    [T(O, 'thing') + .3, C('lanes', -80, 0, 0, 66, 1500), 'eio'], [T(O, 'same') + .2, C('lanes', -400, 0, -2, 63, 1400), 'eio'], [T(O, 'camera') + .3, C('lanes', -430, 10, -2, 63, 1350), 'eio'],
    [T(O, 'units'), C('lanes', -60, 160, 0, 62, 1000), 'eio'], [T(O, 'record') + .2, C('lanes', 300, 170, 2, 62, 1000), 'eio'],
    [T(O, 'film') + .2, C('lanes', -330, 180, -2, 58, 720), 'eio'], [S1(O) - .3, C('lanes', -240, 180, 0, 58, 640), 'eio'],
    [T(M, 'cut') + .4, C('lanes', -120, 120, 0, 62, 1000), 'eio'], [T(M, 'evacuations'), C('lanes', -150, 330, -2, 62, 1100), 'eio'], [T(M, 'toll') + .3, C('lanes', 120, 330, 2, 62, 1150), 'eio'],
    [T(M, 'free'), C('lanes', 0, 40, 0, 66, 1650), 'eio'], [S1(M) - .1, C('lanes', 20, 40, 0, 67, 1720), 'eio'],
    // the refusal again; then the map
    [T(F7, 'kept') + .2, C('top', -40, 0, -2, 64, 1100), 'eio'], [T(F7, 'exist') + .4, C('top', 0, 0, 2, 66, 1250), 'eio'],
    [T(F7, 'carried') - .2, [MP(.62, .46)[0], 0, MP(.62, .46)[1], -2, 64, 1250, 26], 'eio'], [X.L, [MP(.64, .5)[0], 0, MP(.64, .5)[1], 0, 64, 1150, 26], 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));

  const subs = [
    [A, 'valery', 0, A, 'photo', 0, 'PERSONAL FILE · Valery Faminsky · born 1914, Moscow'],
    [A, 'photo', 0, A, 'when', 0, 'photo lab of the Aviakhim plant'],
    [A, 'volunteered', 0, B, 'glasses', 0, 'APPLICATION · "I ask to be sent to the front as a photo correspondent."'],
    [B, 'spot', 0, B, 'official', 0, 'REFUSE'],
    [B, 'blunt', 0, Lt, 'two', 0, 'MILITARY COMMISSARIAT · "A blind photographer is not needed at the front."'],
    [Lt, 'joseph', 0, Lt, 'nothing', 0, 'Moscow, the Kremlin · To Comrade Stalin'],
    [Lt, 'nothing', 0, K, 'then', 0, 'RETURNED'],
    [K, 'assignment', 0, Po, 'no', 0, 'ORDER · Comrade Faminsky: you are sent to the front'],
    [Po, 'enlisted', 0, Po, 'detail', 0, '…as a photographer of the Military Medical Museum of the Red Army.'],
    [Pr, 'only', 0, Cu, 'so', 0, 'FRONT-LINE NEWSPAPER'],
    [F7, 'kept', 0, F7, 'reason', 0, 'REFUSE'],
  ];
  return { notes: 'Chapter 2 as one collage shot (scripts/berlin/blind.mjs): his file, the refusal, the letters, the posting, the two routes of a roll of film, the seven fronts.', subs };
}
