// Chalk drawn on the board (the creator's board frame, 2026-11-17): white hand-drawn lines of one weight, and flat
// dusty cobalt or coral fills inside a chalk outline. One drawing per node, its box centred on the node: params.kind
// (below); params.w, params.h (its box, mm); params.pts / params.paths (lines, [[x, z]] from the node); params.col (the
// lines' colour: chalk | cobalt | coral | red | gold | pencil); params.text, params.px (handwriting); params.dash (1:
// dashed); params.cols, params.rows (a tray's chips); params.label (a number over it); params.lw (line width).
// Channels: draw (its lines drawn on), fill (a tray's chips filled; a rack's dots lit; a ribbon's width), hot (cobalt →
// coral; a flow line → red), erase (rubbed out to a smudge), lab (its number written), dim, v1, v2 (what a kind moves:
// a flow's packets, a swarm's gathering, a half disc's sizes, a timeline's marks, a coin's share, a chat's words).
// Kinds: oven tray phone laptop console car server rack chat chip box path paths text sheets flow swarm block cross
// arrow bars halves coin coins window pc timeline stack person forecast.
const FILL = { cobalt: [93, 114, 175], coral: [210, 122, 100],   // (2026-11-19, final touches) ~20% more saturation, ~12% more light: the trays pop on the deeper board, on a phone
  gold: [201, 162, 94], chalk: [226, 221, 210] }; // (review 4) chalk: a neutral fill, for what is neither AI's nor consumers'
const INK = { chalk: '241,236,226', cobalt: '140,160,214', coral: '231,144,121', red: '226,92,70', gold: '214,180,112', pencil: '52,47,42', ink: '28,24,21', amber: '226,150,62' };
// (2026-11-17, review 1) kinds drawn in clean ink or pencil on the desk (col ink | pencil), not chalk
const CLEAN = ['pencil', 'ink'];
// a rough world map (lon, lat), for "every oven on Earth" (review 1): coarse coastlines, enough to read as the world
const WORLD = [
  [[-168,66],[-162,70],[-150,71],[-140,70],[-128,70],[-115,68],[-95,72],[-85,70],[-80,63],[-75,62],[-65,60],[-60,55],[-56,52],[-60,47],[-66,44],[-70,42],[-75,38],[-76,35],[-81,31],[-80,26],[-82,25],[-84,30],[-90,29],[-97,27],[-97,22],[-92,18],[-88,21],[-87,16],[-83,10],[-79,9],[-80,7],[-85,10],[-92,14],[-105,20],[-110,24],[-112,30],[-117,32],[-121,35],[-124,40],[-124,46],[-125,49],[-131,54],[-137,58],[-145,60],[-152,59],[-158,56],[-165,54],[-160,58],[-166,61],[-168,66]],
  [[-55,60],[-45,60],[-38,65],[-22,70],[-18,77],[-30,83],[-50,82],[-65,78],[-70,76],[-58,70],[-53,66],[-55,60]],
  [[-79,9],[-75,11],[-72,12],[-63,11],[-60,8],[-52,5],[-50,0],[-45,-2],[-38,-4],[-35,-7],[-38,-13],[-40,-20],[-44,-23],[-48,-26],[-53,-33],[-58,-38],[-62,-40],[-65,-45],[-68,-50],[-70,-55],[-74,-52],[-74,-45],[-73,-38],[-71,-30],[-70,-20],[-75,-15],[-78,-8],[-81,-4],[-80,0],[-78,3],[-77,7],[-79,9]],
  [[-9,37],[-9,43],[-2,43.5],[-1.5,46],[-4.5,48],[-1.5,49.5],[2,51],[4,52],[7,53.5],[8.5,55],[8,57.3],[10.5,57.5],[10.5,56],[12.5,54.5],[14,54],[18,54.8],[21,55],[21,57],[24,57.5],[24,59],[28,60],[23,60],[21,61],[21.5,63.5],[25,65.5],[22,65.8],[18,63],[17,61],[18.5,60],[16,56],[12.7,56],[11.5,58],[8,58],[5.5,59],[5,61.5],[7,62.5],[10,63.5],[13,66],[15,68],[18,69.8],[23,70.5],[28,71],[31,70],[33,69.3],[40,67],[41,66],[44,68],[54,68.5],[60,69.5],[68,71],[73,72.5],[80,73],[88,75],[100,77],[105,77.5],[113,73.5],[120,73],[130,71],[140,72.5],[150,71.5],[160,69.5],[170,70],[180,68.5],[180,65],[178,64.5],[172,61],[163,60],[163,56],[156,51],[156,57],[160,61],[152,59],[143,59],[137,54],[141,52],[140,48],[135,43.5],[131,42.6],[129,41],[129.5,37.5],[128.5,35],[126.3,34.5],[126.5,37.7],[125,39.5],[122,40],[121,39],[118,39],[119.5,37],[122.5,37],[120.5,34.5],[121.8,31],[122,29],[120,26],[116.5,23],[113,22],[110,21.5],[108,21.5],[106.5,20],[105.5,18],[108.5,15],[109,11.5],[105,8.6],[103,10.5],[100,13],[100,9],[101,6.5],[103.5,4],[104,1.4],[101,2.8],[98.5,8],[98.5,12],[97.5,16.5],[94.5,16],[94,19],[92,21.5],[90,22],[86.5,20],[84,18],[80,15],[80,10],[77.5,8],[76,10],[74,15],[72.8,19],[72.5,21],[69,22.5],[66.5,25.4],[61.5,25],[57,25.8],[56.4,27],[52,27.8],[50,30],[48,30],[48.5,28.5],[50,26.5],[51.5,24.2],[56,26.3],[58.7,23.5],[57,19],[55,17],[52,16],[48,14],[44,12.7],[42.8,14.5],[40,20],[37,25],[35,28],[34.4,29.5],[32.6,29.9],[34,31.2],[35.5,33.5],[36,36],[32.5,36.2],[30,36.4],[27.3,37],[26.3,38.5],[26.5,40],[23,40.5],[24,38],[22.5,36.5],[21.6,37.5],[19.5,40],[19.5,42],[16,43.5],[13.5,45.5],[12.3,44.5],[14,42],[16,41.4],[18,40],[16.5,38.5],[15.6,40],[12,41.9],[10.5,43],[8.5,44.3],[6.5,43.2],[3.2,43],[3.2,41.9],[0.2,40],[-0.3,39],[0.2,38.5],[-2.1,36.7],[-5.6,36],[-7.4,37.2],[-9,37]],
  [[-17,21],[-16.5,24],[-13,27.5],[-10,30],[-9.6,32.5],[-6,35.8],[-2,35.2],[3,36.8],[10,37.2],[11,35.2],[10.5,33.8],[15,32.3],[20,30.8],[22.3,32.9],[25,31.7],[29,30.9],[32.3,31.3],[34.2,31],[34.5,28],[35.5,24],[37,21],[38.5,18],[42,13],[43.3,11.5],[51,12],[51.3,10.5],[48,4.5],[44,0],[40,-3],[39,-6],[40,-10.5],[40.5,-15],[37,-17.5],[35,-21],[35.5,-24],[33,-26],[32.5,-29],[30,-31.5],[27,-33.8],[22,-34.3],[18.5,-34.2],[17.8,-31],[15,-27],[14.5,-23],[12,-18],[13.6,-12],[12.2,-6],[9,-0.7],[9.7,3],[8.5,4.5],[5.6,4.4],[1.5,6.1],[-2,4.9],[-7.5,4.4],[-11.5,6.9],[-13.5,9.6],[-16.7,12.5],[-17.5,14.7],[-16.4,19.6],[-17,21]],
  [[49.5,-12],[50.5,-15.5],[49.5,-17],[47,-24.8],[44,-24.3],[43.3,-21],[44.3,-17],[46.5,-15.7],[49.5,-12]],
  [[113.5,-22],[114,-26.5],[115,-34],[118,-35],[123,-33.8],[126,-32.3],[131,-31.5],[135,-34.8],[138,-35.7],[139.7,-37.5],[144,-38.3],[147,-38],[150,-37.5],[151.5,-33],[153.2,-29],[153,-25.3],[150.8,-22.6],[146.3,-19],[145.4,-15],[143.5,-14],[142.5,-10.7],[141.5,-13],[141.6,-17],[140,-17.6],[136.7,-15.8],[135.6,-14.5],[137,-12.2],[132.5,-11.3],[129.7,-14.9],[126.8,-13.8],[124.5,-16.4],[122.2,-18],[120,-19.8],[116.7,-20.6],[113.5,-22]],
  [[130,31],[131.5,31.5],[132,33.8],[135,33.5],[136.5,34.5],[139.5,35],[140.9,36.9],[141.8,40],[141.4,41.4],[140,40.5],[139.8,39],[138.5,37.5],[136.8,37.2],[135.8,35.6],[133,35.5],[131,34.3],[130,33],[130,31]],
  [[140,41.5],[141.5,42.5],[143.5,42],[145.5,43.3],[144,44.2],[141.8,45.4],[141.5,43.5],[140,42.5],[140,41.5]],
  [[-5.7,50],[1.5,51],[1.7,52.7],[0,53.5],[-2,55.5],[-1.6,57.6],[-3,58.6],[-5,58.6],[-6,56.5],[-5,55],[-3,54.5],[-4.5,53.3],[-4.7,52],[-5.5,51.6],[-3,51.2],[-5.7,50]],
  [[-6,52],[-6.2,54],[-7.5,55.3],[-10,54],[-10,51.6],[-8,51.6],[-6,52]],
  [[95.3,5.5],[98,4],[100.5,2],[104,-1.5],[106,-3.3],[105.8,-5.8],[102.3,-4],[100.3,-0.8],[98.6,1.5],[95.3,5.5]],
  [[109,1.5],[111,3.5],[115.5,5.5],[119,6],[118.3,4.3],[118.9,1],[117.5,-1],[116,-4],[113,-3.2],[110,-1.4],[109,1.5]],
  [[105.2,-6.8],[108.4,-6.2],[111,-6.5],[114.5,-7.8],[110,-8.2],[106.5,-7.4],[105.2,-6.8]],
  [[121,25],[122,25],[121.5,22.5],[120.7,22],[120.1,23.5],[121,25]],
];
const rgba = (c, a) => `rgba(${INK[c] ?? INK.chalk},${(+a).toFixed(3)})`;
const fillOf = (hot) => FILL.cobalt.map((v, i) => Math.round(v + (FILL.coral[i] - v) * hot));
// icons in a box (also drawn many times by a swarm)
function icon(kind, w, h, p) {
  const S = [], R = COL.rrect, C = COL.circle;
  if (kind === 'oven') {
    S.push(R(0, 0, w, h, h * .07)); S.push([[0, h * .22], [w, h * .22]]);
    S.push(R(w * .07, h * .065, w * .2, h * .09, 1.5));
    for (const k of [.64, .75, .86]) S.push(C(w * k, h * .11, h * .045, 16));
    const wx = w * .07, wy = h * .31, ww = w * .86, wh = h * .6;
    S.push(R(wx, wy, ww, wh, h * .04));
    const sy = wy + wh * .9; S.push([[wx + 4, sy], [wx + ww - 4, sy]]);
    for (let x = wx + 9; x < wx + ww - 6; x += Math.max(6, w * .045)) S.push([[x, sy], [x, sy + h * .035]]);
    S.push([[w * .14, h], [w * .14, h + h * .045]], [[w * .86, h], [w * .86, h + h * .045]]);
    // (review 1) shelves: params.slots places side by side in the window, each on its own ledge
    const ns = Number(p?.slots) || 0;
    for (let i = 0; i < ns; i++) { const sw = ww / ns, x0 = wx + i * sw + sw * .1, x1 = wx + (i + 1) * sw - sw * .1, ly = wy + wh * .86; S.push([[x0, ly], [x1, ly]], [[x0, ly], [x0, ly + 4]], [[x1, ly], [x1, ly + 4]]); }
  } else if (kind === 'factory') {
    // a works with a saw-tooth roof, two chimneys, a row of windows and a wide door (where the chips come out)
    const b = h * .42, x1 = w * .74;
    S.push([[0, h], [0, b], [x1 * .2, b - h * .2], [x1 * .2, b], [x1 * .45, b - h * .2], [x1 * .45, b], [x1 * .7, b - h * .2], [x1 * .7, b], [x1, b], [x1, h]]);
    S.push([[x1, h], [w, h], [w, h * .62], [x1, h * .62]]);
    for (const cx of [w * .8, w * .92]) S.push([[cx - w * .03, h * .62], [cx - w * .025, h * .08], [cx + w * .025, h * .08], [cx + w * .03, h * .62]]);
    for (let i = 0; i < 4; i++) S.push(R(x1 * (.08 + i * .23), b + h * .1, x1 * .13, h * .13, 1.5));
    S.push([[x1 * .36, h], [x1 * .36, h * .76], [x1 * .64, h * .76], [x1 * .64, h]]);
    S.push([[-w * .04, h], [w * 1.04, h]]);
  } else if (kind === 'mine') {
    // (review 3: "draw mine better") a mountain of two peaks; in its foot a timber-framed mouth (two posts under a
    // lintel beam that overhangs them), dark inside; rails with sleepers running out toward us; an ore cart beside them
    S.push(COL.curve([[0, h], [w * .09, h * .64], [w * .22, h * .3], [w * .33, h * .16], [w * .43, h * .3], [w * .55, h * .04], [w * .7, h * .24], [w * .87, h * .6], [w, h]], 8));
    const m0 = w * .3, m1 = w * .58, mt = h * .5;
    S.push([[m0, h], [m0 + w * .012, mt], [m1 - w * .012, mt], [m1, h]]);
    S.push([[m0 + w * .04, h], [m0 + w * .05, mt + h * .075], [m1 - w * .05, mt + h * .075], [m1 - w * .04, h]]);
    S.push([[m0 - w * .03, mt], [m0 - w * .03, mt - h * .055], [m1 + w * .03, mt - h * .055], [m1 + w * .03, mt], [m0 - w * .03, mt]]);
    S.push([[w * .41, h * .74], [w * .36, h]], [[w * .47, h * .74], [w * .52, h]]);
    for (let i = 0; i < 3; i++) { const y = h * (.8 + i * .07), k = (y - h * .74) / (h * .26); S.push([[w * (.41 - .05 * k) - 3, y], [w * (.47 + .05 * k) + 3, y]]); }
    // the cart: a tub on two wheels, ore heaped in it
    const cx = w * .7, cy = h * .8, cw = w * .2, chh = h * .13;
    S.push([[cx, cy], [cx + cw * .1, cy + chh], [cx + cw * .9, cy + chh], [cx + cw, cy], [cx, cy]]);
    S.push(COL.curve([[cx + cw * .06, cy], [cx + cw * .22, cy - chh * .5], [cx + cw * .4, cy - chh * .22], [cx + cw * .58, cy - chh * .62], [cx + cw * .78, cy - chh * .28], [cx + cw * .94, cy]], 5));
    for (const k of [.28, .72]) S.push(C(cx + cw * k, cy + chh + h * .035, h * .035, 12));
    S.push([[-w * .04, h], [w * 1.04, h]]);
  } else if (kind === 'crane') {
    // (review 1, "the big ones under construction") a tower crane: a lattice mast, a jib, a counterweight, a hook on its line
    const mx = w * .3, top = h * .12;
    S.push([[mx - 6, h], [mx - 6, top]], [[mx + 6, h], [mx + 6, top]]);
    for (let y = h - 14; y > top + 6; y -= 16) S.push([[mx - 6, y], [mx + 6, y - 14]]);
    S.push([[0, top], [w, top]], [[0, top + 8], [w, top + 8]], [[mx, top], [mx, top - h * .1]], [[mx, top - h * .1], [w * .9, top]], [[mx, top - h * .1], [w * .05, top]]);
    S.push(R(w * .02, top + 8, w * .14, h * .07, 1.5));
  } else if (kind === 'ai') {
    // the new customer (review 1: "does not even close give a hint that this is AI"): a rack of servers marked with the
    // sparkle every AI product wears, AI written under it
    // (params.side 1 / -1: the box fills the part's height, h × .6 wide at its left / right, and AI is written beside it, 16 mm clear of the
    // outline; without it the box fills the part's width but for a 6% margin, so the part's box is the rack's, and AI is written
    // under it, a quarter of its height under the foot: never over the rack's own line)
    const sd = Number(p?.side), bw = sd ? Math.min(w * .64, h * .6) : w * .88, x = sd > 0 ? 0 : sd < 0 ? w - bw : w * .06, bh = h * (sd ? 1 : .74);
    S.push(R(x, 0, bw, bh, 3));
    for (let i = 1; i <= 5; i++) S.push([[x + bw * .1, bh * i / 6], [x + bw * .9, bh * i / 6]]);
  } else if (kind === 'tray') {
    // (2026-11-17, review 1: "why now its rectangular not circle?") a tray is the wafer it carries: a disc with its notch
    const D = Math.min(w, h), r = D / 2, cx = w / 2, cy = h / 2, n = 40, out = [];
    // (the notch at its foot: the first and last points pulled in)
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI * 2, k = i === 0 || i === n ? .93 : 1; out.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]); }
    S.push(out);
  } else if (kind === 'block') S.push(R(0, 0, w, h, Math.min(5, w * .08)));
  // (review 2: "closer to iphone as its most recognizable") an all-screen phone: a rounded slab about 1 : 2, the pill at the
  // top of its screen, the bar at its foot, its side buttons; no inner screen frame and no round button
  else if (kind === 'phone') { const bw = Math.min(w * .58, h * .5), x = (w - bw) / 2; S.push(R(x, 0, bw, h, bw * .2, 7)); S.push(R(x + bw * .31, h * .055, bw * .38, h * .04, h * .02)); S.push([[x + bw * .32, h * .945], [x + bw * .68, h * .945]]); S.push([[x + bw + 2.4, h * .26], [x + bw + 2.4, h * .4]]); S.push([[x - 2.4, h * .2], [x - 2.4, h * .27]], [[x - 2.4, h * .31], [x - 2.4, h * .43]]); }
  else if (kind === 'laptop') { S.push(R(w * .16, 0, w * .68, h * .7, 3)); S.push(R(w * .21, h * .07, w * .58, h * .56, 1.5)); S.push([[w * .03, h], [w * .97, h], [w * .86, h * .72], [w * .14, h * .72], [w * .03, h]]); }
  else if (kind === 'console') {
    S.push(COL.curve([[w * .22, h * .22], [w * .5, h * .2], [w * .78, h * .22], [w * .95, h * .7], [w * .84, h * .95], [w * .68, h * .74], [w * .32, h * .74], [w * .16, h * .95], [w * .05, h * .7], [w * .22, h * .22]], 8));
    S.push([[w * .2, h * .47], [w * .34, h * .47]], [[w * .27, h * .39], [w * .27, h * .55]]);
    for (const [a, b] of [[.68, .4], [.77, .48], [.68, .56], [.59, .48]]) S.push(C(w * a, h * b, h * .035, 10));
  } else if (kind === 'car') {
    S.push(COL.curve([[w * .02, h * .72], [w * .04, h * .5], [w * .24, h * .43], [w * .36, h * .16], [w * .66, h * .16], [w * .8, h * .43], [w * .96, h * .5], [w * .98, h * .72]], 6));
    S.push([[w * .02, h * .72], [w * .13, h * .72]], [[w * .35, h * .72], [w * .67, h * .72]], [[w * .89, h * .72], [w * .98, h * .72]]);
    S.push([[w * .3, h * .43], [w * .4, h * .22], [w * .62, h * .22], [w * .72, h * .43], [w * .3, h * .43]], [[w * .51, h * .22], [w * .51, h * .43]]);
    S.push(C(w * .24, h * .74, h * .14, 18), C(w * .78, h * .74, h * .14, 18));
  } else if (kind === 'server' || kind === 'pc') { const x = w * .26, bw = w * .48; S.push(R(x, 0, bw, h, 3)); for (let i = 1; i <= 4; i++) S.push([[x + bw * .14, h * i / 6], [x + bw * .86, h * i / 6]]); S.push(C(x + bw * .78, h * .86, h * .03, 8), C(x + bw * .62, h * .86, h * .03, 8)); }
  else if (kind === 'rack') { S.push(R(0, 0, w, h, 3)); S.push([[w * .08, h * .06], [w * .92, h * .06]], [[w * .08, h * .94], [w * .92, h * .94]]); }
  else if (kind === 'chat') { S.push(R(0, 0, w, h, Math.min(8, h * .12))); S.push([[0, h * .22], [w, h * .22]]); S.push(C(w * .07, h * .11, h * .04, 10)); }
  else if (kind === 'chip') { S.push(R(w * .18, h * .18, w * .64, h * .64, 3)); for (let i = 0; i < 5; i++) { const t = .26 + i * .12; S.push([[w * t, h * .18], [w * t, h * .04]], [[w * t, h * .82], [w * t, h * .96]], [[w * .18, h * t], [w * .04, h * t]], [[w * .82, h * t], [w * .96, h * t]]); } }
  else if (kind === 'box') S.push(R(0, 0, w, h, 4));
  else if (kind === 'sheets') { S.push(R(0, 0, w, h, 2)); for (let y = h * .14; y < h - 2; y += Math.max(4, h / 16)) S.push([[w * .04, y], [w * .96, y]]); }
  else if (kind === 'cross') S.push([[0, 0], [w, h]], [[w, 0], [0, h]]);
  // (review 2: "revise this window representation, not visually clear") a kiosk window: a striped awning with a scalloped
  // hem, the opening between two posts, a counter slab and the booth under it; who buys stands in the opening, what
  // they buy lies on the counter (the arch with a line read as a doorway; a frame over a slanted counter read as a laptop)
  else if (kind === 'window') { const ah = h * .2, n = 8, x0 = -w * .04, x1 = w * 1.04, sw = (x1 - x0) / n, r = sw / 2; S.push([[x0, ah], [w * .07, 0], [w * .93, 0], [x1, ah]]); for (let k = 0; k < n; k++) S.push(COL.circle(x0 + sw * (k + .5), ah, r, 8, Math.PI, -Math.PI)); for (let k = 1; k < n; k++) S.push([[w * .07 + w * .86 * k / n, 0], [x0 + sw * k, ah]]); S.push([[w * .03, ah + r], [w * .03, h * .7]], [[w * .97, ah + r], [w * .97, h * .7]]); S.push(R(-w * .05, h * .7, w * 1.1, h * .07, 1.5)); S.push([[w * .03, h * .77], [w * .03, h], [w * .97, h], [w * .97, h * .77]]); }
  else if (kind === 'stack') { const NL = Math.max(1, Number(p?.layers) || 6); for (let i = 0; i < NL; i++) S.push(R(0, h - (i + 1) * h / (NL + .4), w, h / (NL + 1.4), 1.5)); } // (params.layers: its layers, 6 when left out)
  else if (kind === 'person') { S.push(C(w / 2, h * .22, h * .17, 20)); S.push(COL.curve([[w * .08, h], [w * .14, h * .62], [w * .5, h * .5], [w * .86, h * .62], [w * .92, h]], 8)); }
  else if (kind === 'forecast') { S.push(R(0, h * .3, w, h * .42, 2)); }
  return S;
}
function build(p) {
  const kind = p.kind || 'tray', lineKinds = ['path', 'paths', 'flow', 'arrow', 'timeline'];
  const lw = Number(p.lw) || (lineKinds.includes(kind) ? 1.7 : kind === 'tray' || kind === 'block' ? 2 : 2.5), M = 10 + lw * 2;
  const col = p.col || (kind === 'cross' ? 'red' : kind === 'person' ? 'pencil' : 'chalk'), dash = Number(p.dash) ? [lw * 3.2, lw * 2.6] : null;
  let w = Number(p.w) || 60, h = Number(p.h) || 80, off = [0, 0], strokes = [];
  if (lineKinds.includes(kind)) {
    const all = (kind === 'paths' ? (p.paths ?? []) : [p.pts ?? [[0, 0], [50, 0]]]).map(q => q.map(([x, z]) => [Number(x), Number(z)]));
    const xs = all.flat().map(a => a[0]), zs = all.flat().map(a => a[1]), x0 = Math.min(...xs), z0 = Math.min(...zs);
    w = Math.max(2, Math.max(...xs) - x0); h = Math.max(2, Math.max(...zs) - z0); off = [x0 + w / 2, z0 + h / 2];
    strokes = all.map(q => q.map(([x, z]) => [x - x0, z - z0]));
    // a timeline's labels sit above and below its line: room for them inside the print, the centre unchanged
    if (kind === 'timeline') { const tp = (Number(p.tpx) || 14) * 2.6; strokes = strokes.map(q => q.map(([x, z]) => [x + tp, z + tp])); h += tp * 2; w += tp * 2; }
  } else if (!['text', 'swarm', 'bars', 'halves', 'coin', 'coins', 'pc', 'flames', 'smoke', 'fab', 'world'].includes(kind)) strokes = icon(kind, w, h, p);
  const lab = p.label !== undefined && p.label !== '' ? String(p.label) : '', labPx = Number(p.labPx) || Math.min(26, w * .36), top = lab ? labPx * 1.6 : 0;
  const cols = Number(p.cols) || 4, rows = Number(p.rows) || 5, pad = Math.max(4, w * .09), gap = Math.max(1.4, w * .03);
  const cw = (w - pad * 2 - gap * (cols - 1)) / cols, chh = (h - pad * 2 - gap * (rows - 1)) / rows;
  const seed = Number(p.seed) || Math.round((w * 7 + h * 13 + (kind.length * 31)) % 997);
  const draw = (c, W, H, s) => {
    const e = s?.e ?? 0, d = s?.d ?? 0, dim = 1 - (s?.m ?? 0) * .7, hot = s?.h ?? 0, f = s?.f ?? 0, v1 = s?.a ?? 0, v2 = s?.b ?? 0, A = (1 - e * .94) * dim;
    c.save(); c.translate(M, M + top); c.globalAlpha = 1;
    // pencil (on the desk) is a clean graphite line, not chalk
    // (review: a strike-out in chalk read as a dotted, dirty edge) params.solid 1: any colour drawn as one clean solid stroke
    const line = (strk, o) => (CLEAN.includes(col) || Number(p.solid)) ? COL.reveal(c, strk, d, (cc, q) => COL.inkStroke(cc, q, { col: rgba(col, (1 - e) * dim * (col === 'ink' ? .92 : 1)), w: Math.max(lw, col === 'ink' ? 2.4 : 3), dash })) : COL.chalkDraw(c, strk, d, { w: lw, seed, dash, erase: e, box: [0, 0, w, h], smudge: .004, col: rgba(col, 1), alpha: dim, ...o });
    if (kind === 'tray') {
      // (review 1) a round wafer: its dies a grid clipped to the disc (params.dies across), filled row by row (fill);
      // v2 turns them coral from the bottom up, like an hourglass; v1 lights the cut lines
      const D = Math.min(w, h), r = D / 2, cx = w / 2, cy = h / 2, nd = Number(p.dies) || 6, cs = D * .84 / nd, gp = Math.max(1, cs * .1), fc = fillOf(hot);
      const cl = [];
      for (let j = 0; j < nd; j++) for (let i = 0; i < nd; i++) { const x = cx + (i - nd / 2) * cs, y = cy + (j - nd / 2) * cs; if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([u, v]) => Math.hypot(x + u * cs - cx, y + v * cs - cy) <= r * .95)) cl.push([x, y]); }
      const N = cl.length;
      cl.forEach(([x, y], i) => {
        const a = Math.max(0, Math.min(1, f * N - i)) * (1 - e) * Math.min(1, d * 1.5) * dim, cc = (N - 1 - i) < Math.max(v2, hot) * N - 1e-6 ? FILL.coral : FILL.cobalt; // (review 1: a tray turns coral from the bottom up; a blend passed through purple)
        if (a > 0) { c.fillStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${(.92 * a).toFixed(3)})`; c.fillRect(x + gp / 2, y + gp / 2, cs - gp, cs - gp); }
        else if (d > .5) { c.strokeStyle = rgba('chalk', .2 * (1 - e) * Math.min(1, (d - .5) * 2) * dim); c.lineWidth = .7; c.strokeRect(x + gp / 2, y + gp / 2, cs - gp, cs - gp); }
      });
      if (v1 > 0) { c.save(); c.beginPath(); c.arc(cx, cy, r * .97, 0, 6.283); c.clip(); c.strokeStyle = rgba('chalk', .9 * v1 * A); c.lineWidth = 1.2; c.setLineDash([3, 2]); for (let i = 1; i < nd; i++) { const x = cx + (i - nd / 2) * cs; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); const y = cy + (i - nd / 2) * cs; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.restore(); }
      line(strokes);
    } else if (kind === 'block') {
      const fc = p.col === 'coral' ? FILL.coral : p.col === 'gold' ? FILL.gold : fillOf(hot);
      if (d > 0) { c.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},${(.94 * Math.min(1, d * 1.4) * A).toFixed(3)})`; DS.rr(c, 0, 0, w, h, 2.5); c.fill(); }
      line(strokes, { col: rgba('chalk', 1), alpha: dim * (f > 0 ? .35 : 1) });
    } else if (kind === 'rack') {
      line(strokes);
      const n = Number(p.dots) || 72, dc = Number(p.dotCols) || 6, dr = Math.ceil(n / dc), dx = (w * .76) / dc, dy = (h * .78) / dr;
      for (let i = 0; i < n; i++) { const lit = Math.max(0, Math.min(1, f * n - i)); const x = w * .12 + (i % dc + .5) * dx, y = h * .11 + (Math.floor(i / dc) + .5) * dy;
        if (d > .3) { c.fillStyle = lit > 0 ? `rgba(${FILL.coral.join(',')},${(lit * A).toFixed(3)})` : rgba('chalk', .25 * A * Math.min(1, (d - .3) * 2)); c.beginPath(); c.arc(x, y, Math.min(dx, dy) * .28, 0, 6.283); c.fill(); } }
    } else if (kind === 'chat') {
      line(strokes);
      const words = String(p.text ?? 'the memory is').split(' '), k = Math.floor(v1 * words.length + 1e-6), px = Math.min(h * .14, 18);
      let x = w * .07, y = h * .42; c.save(); c.globalAlpha = A;
      for (let i = 0; i < Math.min(k, words.length); i++) { const ww = DS.textWidth(words[i], px, { font: 'hand', face: 'strong' }); if (x + ww > w * .93) { x = w * .07; y += px * 1.45; } DS.text(c, words[i], x, y + px, px, { font: 'hand', face: 'strong', col: rgba('chalk', .95) }); x += ww + px * .35; }
      // the cursor blinks where the next word goes
      if (d > .9 && k < words.length && Math.floor((s?.t ?? 0) * 2) % 2 === 0) { c.fillStyle = rgba('chalk', .9); c.fillRect(x, y + 2, 1.6, px); }
      c.restore();
    } else if (kind === 'sheets') {
      line(strokes);
      if (d > .6) { c.save(); c.globalAlpha = A * Math.min(1, (d - .6) * 2.5); const px = Math.min(10, w * .11); for (let r = 0; r < 3; r++) DS.text(c, ['3.14 0.27 9.81', '1.62 4.40 0.07', '2.71 6.02 8.31'][r], w / 2, h * .04 + px * (1.3 + r * 1.4) - h * .1, px, { font: 'hand', face: 'strong', col: rgba('chalk', .85), align: 'center' }); c.restore(); }
    } else if (kind === 'flow') {
      // a line from the stack to the chip; packets of numbers move along it (v1: how far they have gone, in packets);
      // hot turns it red; fill widens it to a ribbon
      const pts = strokes[0], L = COL.len(pts), wide = lw + f * 14;
      // (params.packets 1: only the packets, running along a line already drawn)
      if (!Number(p.packets)) COL.chalkDraw(c, [pts], d, { w: wide, seed, erase: e, col: hot > .5 ? rgba('red', 1) : rgba(col, 1), alpha: dim, box: [0, 0, w, h], smudge: .004 });
      if ((d > .98 || Number(p.packets)) && v1 > 0) {
        const step = Number(p.step) || 26, n = Math.ceil(L / step) + 1, res = COL.resample(pts, 1);
        for (let i = 0; i < n; i++) { const at = ((v1 * step + i * step) % (n * step)); if (at > L) continue; const q = res[Math.min(res.length - 1, Math.round(at))]; const sz = 4 + f * 4;
          c.fillStyle = rgba(hot > .5 ? 'red' : (p.col && p.col !== 'chalk' ? p.col : 'chalk'), .9 * A * (1 - e)); if (Number(p.heads)) { const q2 = res[Math.min(res.length - 1, Math.round(at) + 4)], q1 = res[Math.max(0, Math.round(at) - 4)], an = Math.atan2(q2[1] - q1[1], q2[0] - q1[0]), r = sz * 1.5; c.beginPath(); c.moveTo(q[0] + Math.cos(an) * r, q[1] + Math.sin(an) * r); c.lineTo(q[0] + Math.cos(an + 2.5) * r, q[1] + Math.sin(an + 2.5) * r); c.lineTo(q[0] + Math.cos(an - 2.5) * r, q[1] + Math.sin(an - 2.5) * r); c.closePath(); c.fill(); }
          else if (p.col === 'gold') { c.beginPath(); c.arc(q[0], q[1], sz * .75, 0, 6.283); c.fill(); } else c.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz); }
      }
    } else if (kind === 'swarm') {
      // many small icons (params.icon) in a grid, drawn one by one (draw), gathering into the middle and shrinking (v1)
      const n = Number(p.n) || 18, gc = Number(p.gcols) || 6, gr = Math.ceil(n / gc), iw = w / gc, ih = h / gr, g = v1 * v1 * (3 - 2 * v1);
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, Math.min(1, d * n - i)); if (a <= 0) continue;
        const cx = (i % gc + .5) * iw, cy = (Math.floor(i / gc) + .5) * ih, x = cx + (w / 2 - cx) * g, y = cy + (h / 2 - cy) * g, k = (1 - g * .92) * .78;
        c.save(); c.translate(x - iw * k / 2, y - ih * k / 2); const ic = icon(p.icon || 'laptop', iw * k, ih * k, p);
        if (CLEAN.includes(col)) for (const q of ic) COL.inkStroke(c, q, { col: rgba(col, a * dim * (1 - g * .6) * (1 - e)), w: Math.max(1.6, lw) }); else COL.chalkDraw(c, ic, 1, { w: Math.max(.8, lw * .6), seed: seed + i, col: rgba(col, 1), alpha: a * dim * (1 - g * .6) }); c.restore();
      }
      const xk = Number(p.cross); if (xk >= 0 && v2 > 0 && xk < n) { const cx = (xk % gc + .5) * iw, cy = (Math.floor(xk / gc) + .5) * ih; c.save(); c.translate(cx - iw * .32, cy - ih * .32); COL.reveal(c, icon('cross', iw * .64, ih * .64), v2, (cc, q) => COL.inkStroke(cc, q, { col: rgba('red', (1 - e) * dim), w: 7 })); c.restore(); }
    } else if (kind === 'bars') {
      // bars from a baseline (params.values: −.12 is twelve percent down), grown by fill; labels under each
      const vals = (p.values ?? [-.12, -.1]).map(Number), n = vals.length, bw = w / (n * 1.6), base = h * .25, sc = h * .7 / Math.max(...vals.map(Math.abs));
      line([[[0, base], [w, base]]]);
      vals.forEach((v, i) => { const x = w * .1 + i * bw * 1.6, hh = Math.abs(v) * sc * f, y = v < 0 ? base : base - hh; if (hh > .5) { c.fillStyle = rgba('red', .55 * A); c.fillRect(x, y, bw, hh); c.strokeStyle = rgba('chalk', .9 * A); c.lineWidth = 1.4; c.strokeRect(x, y, bw, hh); } });
    } else if (kind === 'halves') {
      // a disc in two halves (left v1, right v2: each half's radius as a share of the whole), labels under
      // (review 1) hot merges the two halves into one disc of the same total area: what is left against the dashed whole
      const R = Math.min(w / 2, h) * .48, cx = w / 2, cy = h * .52, ra0 = Math.max(.02, v1) * R, rb0 = Math.max(.02, v2) * R, net = Number(p.net) || 0, rT = net > 0 ? R * net : Math.sqrt((ra0 * ra0 + rb0 * rb0) / 2), mg = Math.max(0, Math.min(1, (hot - .45) / .55)), ra = ra0 + (rT - ra0) * hot, rb = rb0 + (rT - rb0) * hot;
      const half = (r, a0) => [[cx, cy - r], ...COL.circle(cx, cy, r, 18, a0, Math.PI).slice(1), [cx, cy - r]];
      // (review 2) params.net: the merged disc's radius as a share of the whole (smaller than the dashed start: the company lost); the halves' colours give way to one chalk disc, the lost ring between it and the dashed start in red
      // (review 3: a coral ring made coral mean the loss) the merged disc keeps its two halves' colours, only smaller; what
      // was lost is the neutral dashed ring of the whole round it, no fill
      c.fillStyle = `rgba(${FILL.cobalt.join(',')},${(.85 * A * Math.min(1, d * 1.5)).toFixed(3)})`; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, ra, Math.PI / 2, Math.PI * 1.5); c.fill();
      c.fillStyle = `rgba(${FILL.coral.join(',')},${(.85 * A * Math.min(1, d * 1.5)).toFixed(3)})`; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, rb, -Math.PI / 2, Math.PI / 2); c.fill();
      // (fill: the whole disc as it was, dashed, to measure the halves against)
      if (f > 0) { c.save(); c.setLineDash([6, 5]); c.strokeStyle = rgba('chalk', Math.min(1, .7 * f + .6 * hot) * A); c.lineWidth = 1.6 + 1.2 * hot; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.stroke(); c.restore(); }
      line([half(ra, Math.PI / 2), half(rb, -Math.PI / 2)], { alpha: dim });
      // (review 1) one label per half, each set on its own side of the split in its half's colour (they overprinted)
      // (review 3) the captions half as large again, in cream chalk; each half's meaning kept in a small dot of its colour
      if (d > .8) { const px = Math.min(24, h * .15), ly = cy + R * 1.12 + px * 1.3, fnt = { font: 'hand', face: 'strong' }, dot = (x, cc, a) => { c.fillStyle = `rgba(${cc.join(',')},${a})`; c.beginPath(); c.arc(x, ly - px * .34, px * .22, 0, 6.283); c.fill(); };
        c.save(); c.globalAlpha = A * Math.min(1, (d - .8) * 5);
        if (mg > .5) DS.text(c, String(p.textNet ?? 'NET: SMALLER'), cx, ly, px, { ...fnt, col: rgba('chalk', (mg - .5) * 2), align: 'center' });
        c.globalAlpha *= Math.max(0, 1 - mg * 2);
        { const ta = String(p.textA ?? 'PCs'), tw = DS.textWidth(ta, px, fnt); DS.text(c, ta, cx - 10, ly, px, { ...fnt, col: rgba('chalk', 1), align: 'right' }); dot(cx - 10 - tw - px * .4, FILL.cobalt, 1); }
        { const tb = String(p.textB ?? 'DATA CENTRES'), x0 = cx + 10 + px * .55, room = w + M - x0 - 4, tw = DS.textWidth(tb, px, fnt), pb = Math.min(px, px * room / Math.max(1, tw)); dot(cx + 10 + px * .2, FILL.coral, 1); DS.text(c, tb, x0, ly, pb, { ...fnt, col: rgba('chalk', 1), align: 'left' }); }
        c.restore(); }
      // "½" on each half while the split is even; then an arrow in each: down where it shrank, up where it grew
      if (d > .9) {
        const fade = Math.min(1, (d - .9) * 10) * A * (1 - mg), mark = (r, side, v) => {
          const mx = cx + side * r * .5, half = Math.max(0, 1 - Math.abs(v - 1) / .1), dv = Math.max(0, Math.min(1, (Math.abs(v - 1) - .03) / .08)), up = v > 1;
          if (half > 0) DS.text(c, '1/2', mx, cy + Math.min(9, r * .2), Math.min(24, r * .4), { font: 'hand', face: 'strong', col: rgba('chalk', .95 * half * fade), align: 'center' });
          if (dv > 0) { const L2 = Math.max(9, Math.min(22, r * .42)), y0 = up ? cy + L2 : cy - L2, y1 = up ? cy - L2 : cy + L2, hd = L2 * .55, dir = up ? 1 : -1;
            c.save(); c.strokeStyle = rgba('chalk', .95 * dv * fade); c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round';
            c.beginPath(); c.moveTo(mx, y0); c.lineTo(mx, y1); c.moveTo(mx - hd, y1 + dir * hd); c.lineTo(mx, y1); c.lineTo(mx + hd, y1 + dir * hd); c.stroke(); c.restore(); }
        };
        mark(ra, -1, v1); mark(rb, 1, v2);
        // (review 2) the net mark: one red arrow down in the merged disc
        if (mg > 0) { const L2 = Math.max(10, Math.min(24, ra * .45)), hd = L2 * .55; c.save(); c.strokeStyle = rgba('chalk', .95 * mg * Math.min(1, (d - .9) * 10) * A); c.lineWidth = 3.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx, cy - L2); c.lineTo(cx, cy + L2); c.moveTo(cx - hd, cy + L2 - hd); c.lineTo(cx, cy + L2); c.lineTo(cx + hd, cy + L2 - hd); c.stroke(); c.restore(); }
      }
    } else if (kind === 'coin') {
      // one large coin, v1 of it filled (a wedge from the top, clockwise)
      const R = Math.min(w, h) * .46, cx = w / 2, cy = h / 2;
      if (v1 > 0) { c.fillStyle = `rgba(${FILL.gold.join(',')},${(.85 * A).toFixed(3)})`; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + v1 * Math.PI * 2); c.fill(); }
      line([COL.circle(cx, cy, R, 40), COL.circle(cx, cy, R * .84, 36)]);
    } else if (kind === 'coins') {
      // a stack of coins seen from the side, f of params.n high
      const n = Number(p.n) || 20, k = Math.round(f * n), ch2 = h / n;
      for (let i = 0; i < k; i++) { const y = h - (i + 1) * ch2; c.fillStyle = `rgba(${FILL.gold.join(',')},${(.8 * A).toFixed(3)})`; DS.rr(c, 0, y + ch2 * .1, w, ch2 * .82, ch2 * .4); c.fill(); c.strokeStyle = rgba('chalk', .7 * A); c.lineWidth = .9; DS.rr(c, 0, y + ch2 * .1, w, ch2 * .82, ch2 * .4); c.stroke(); }
    } else if (kind === 'pc') {
      // (review 2) a tower, its RAM stick, and a day ring beside them: v1 of the day lit in cobalt (the time the RAM is
      // in use), the rest of the ring pale and hatched (idle). Time, not capacity: the stick itself is never filled.
      line(icon('pc', w * .5, h, p));
      const k = Math.min(1, d * 1.4) * A, ink = (a) => rgba(col === 'chalk' ? 'ink' : col, a), cb = FILL.cobalt.join(',');
      // the RAM stick: a definite ink outline, a light cobalt fill, its chips and its gold pins
      const sx = w * .52, sw = w * .46, sy = h * .02, sh = h * .17;
      if (k > 0) {
        c.fillStyle = `rgba(${cb},${(.16 * k).toFixed(3)})`; DS.rr(c, sx, sy, sw, sh, 3); c.fill();
        c.strokeStyle = ink(.9 * k); c.lineWidth = 2.2; DS.rr(c, sx, sy, sw, sh, 3); c.stroke();
        for (let i = 0; i < 4; i++) { const cw2 = sw * .17, cx2 = sx + sw * .07 + i * (sw * .86 - cw2) / 3; c.fillStyle = ink(.55 * k); c.fillRect(cx2, sy + sh * .2, cw2, sh * .46); }
        c.fillStyle = `rgba(${FILL.gold.join(',')},${(.9 * k).toFixed(3)})`; for (let x = sx + 6; x < sx + sw - 6; x += 6) c.fillRect(x, sy + sh * .78, 3, sh * .16);
      }
      if (d > .5) COL.hand(c, ['RAM'], sx + sw / 2, sy + sh + 26, 22, Math.min(1, (d - .5) / .3), { align: 'center', col: ink(A) });
      // (review 5) v2: the stick marked in red as the quote names it: 0 → .45 an underline under RAM, .5 → 1 an arrow
      // from the stick into the tower (the memory sitting in their own computer)
      if (v2 > 0 && k > 0) {
        const u = Math.min(1, v2 / .45), ay = sy + sh + 34;
        COL.reveal(c, [COL.curve([[sx + sw * .3, ay], [sx + sw * .5, ay + 2], [sx + sw * .7, ay - 1]])], u, (cc, q) => COL.inkStroke(cc, q, { w: 5, col: COL.red, alpha: .9 * A }));
        const a = Math.max(0, Math.min(1, (v2 - .5) / .5));
        if (a > 0) { const tx = w * .37 + 10, ty = h * .32, path = COL.curve([[sx - 6, sy + sh * .55], [sx - (sx - tx) * .45, sy + sh * .55 + (ty - sy - sh * .55) * .2], [tx, ty]]);
          COL.reveal(c, [path], a, (cc, q) => COL.inkStroke(cc, q, { w: 4.5, col: COL.red, alpha: .9 * A }));
          if (a > .85) COL.head(c, path, 16, { k: (a - .85) / .15, w: 4.5, col: COL.red, alpha: .9 * A }); }
      }
      // the day ring: 24 hours, idle hatched; v1 of it lit cobalt from midnight (the top), clockwise
      const R = Math.min(w * .23, h * .3), cx = sx + sw / 2, cy = h - R - 4, rw = R * .42, a0 = -Math.PI / 2;
      if (k > 0) {
        c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.arc(cx, cy, R - rw, 0, 6.283, true); c.clip('evenodd');
        c.fillStyle = rgba('pencil', .1 * k); c.fillRect(cx - R, cy - R, R * 2, R * 2);
        c.strokeStyle = ink(.3 * k); c.lineWidth = 1.2; // the hatch as segments inside the band only (never across the hours in the middle)
        const r0 = R - rw, q = Math.SQRT1_2; for (let o = -R; o <= R; o += 5) { const hc = (r) => Math.sqrt(Math.max(0, r * r - o * o)), ho = hc(R), hi2 = Math.abs(o) < r0 ? hc(r0) : 0, seg = (u0, u1) => { c.beginPath(); c.moveTo(cx + o * q + u0 * q, cy + o * q - u0 * q); c.lineTo(cx + o * q + u1 * q, cy + o * q - u1 * q); c.stroke(); }; if (hi2 > 0) { seg(-ho, -hi2); seg(hi2, ho); } else seg(-ho, ho); }
        if (v1 > 0) { c.fillStyle = `rgba(${cb},${(.95 * k).toFixed(3)})`; const a1 = a0 + Math.max(v1, .002) * 6.283; c.beginPath(); c.arc(cx, cy, R, a0, a1); c.arc(cx, cy, R - rw, a1, a0, true); c.closePath(); c.fill(); }
        c.restore();
        c.strokeStyle = ink(.9 * k); c.lineWidth = 2.4; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.stroke(); c.beginPath(); c.arc(cx, cy, R - rw, 0, 6.283); c.stroke();
        DS.text(c, '24 H', cx, cy + 8, 20, { face: 'numeral', col: ink(.85 * k), align: 'center' });
      }
    } else if (kind === 'timeline') {
      // an axis (params.pts), ticks with labels (params.ticks [[0 → 1, label]]), marks moving on it (params.marks
      // [[label, colour]]: v1 the first one's place, v2 the second's)
      const pts = strokes[0]; line([pts]);
      const at = (u) => { const r = COL.cut(pts, u * COL.len(pts)); return r[r.length - 1]; };
      if (d > .5) for (const [u, lb] of (p.ticks ?? [])) { const q = at(Number(u)); c.strokeStyle = rgba('chalk', .8 * A); c.lineWidth = 1.2; c.beginPath(); c.moveTo(q[0], q[1] - 6); c.lineTo(q[0], q[1] + 6); c.stroke(); DS.text(c, String(lb), q[0], q[1] + 10 + (Number(p.tpx) || 14), Number(p.tpx) || 14, { font: 'hand', face: 'strong', col: rgba('chalk', .85 * A), align: 'center' }); }
      (p.marks ?? []).forEach(([lb, mc], i) => { const v = i ? v2 : v1; if (v <= 0) return; const q = at(Math.min(1, v)); c.fillStyle = rgba(mc || 'coral', A); c.beginPath(); c.arc(q[0], q[1], 6, 0, 6.283); c.fill(); DS.text(c, String(lb), q[0], q[1] - 14 - (Number(p.tpx) ? Number(p.tpx) * .4 : 0), Number(p.tpx) || 14, { font: 'hand', face: 'strong', col: rgba(mc || 'coral', A), align: 'center' }); });
    } else if (kind === 'arrow') {
      const pts = COL.curve(strokes[0], 10); line([pts]); if (d > .85) COL.head(c, pts, Math.max(10, lw * 6), { col: rgba(col, A), w: lw, k: (d - .85) / .15 });
    } else if (kind === 'stack') {
      const NL = Math.max(1, Number(p.layers) || 6); for (let i = 0; i < NL; i++) { const a = Math.max(0, Math.min(1, f * NL - i)); if (a > 0) { c.fillStyle = `rgba(${(FILL[p.fillCol] || FILL.coral).join(',')},${(.85 * a * A).toFixed(3)})`; DS.rr(c, 0, h - (i + 1) * h / (NL + .4), w, h / (NL + 1.4), 1.5); c.fill(); } }
      line(strokes);
    } else if (kind === 'forecast') {
      // what was expected (the outline) against what came (filled to v1); the gap filled red (v2)
      // (review 1) the bar sits in a band (y .3h → .72h) with params.textA over it and params.textB under the gap
      const by = h * .3, bh = h * .42, txt = onDesk ? '42,38,34' : INK.chalk;
      line(strokes);
      // (review: a lavender UI bar on no palette colour) the board's own cobalt for what came, solid; coral for the miss,
      // with its value (params.textB) on it in cream; the bar taped to the desk at both ends, as the tags are
      const got = Math.max(0, Math.min(1, v1)) * w * .88;
      if (got > 0) { c.fillStyle = `rgba(${FILL.cobalt.join(',')},${(A).toFixed(3)})`; c.fillRect(2, by + 2, got, bh - 4); }
      if (v2 > 0) { c.fillStyle = `rgba(${FILL.coral.join(',')},${(A).toFixed(3)})`; c.fillRect(got + 2, by + 2, (w - got - 4) * v2, bh - 4); }
      if (d > .3) { const ta = A * Math.min(1, (d - .3) * 2) * .8; c.save(); c.fillStyle = `rgba(236,226,200,${ta.toFixed(3)})`; c.strokeStyle = `rgba(150,130,96,${(ta * .5).toFixed(3)})`; c.lineWidth = .8;
        for (const [tx, rot] of [[6, -.35], [w - 6, .3]]) { c.save(); c.translate(tx, by + bh / 2); c.rotate(rot); c.fillRect(-9, -bh * .7, 18, bh * 1.4); c.strokeRect(-9, -bh * .7, 18, bh * 1.4); c.restore(); } c.restore(); }
      if (d > .7 && p.textA) DS.text(c, String(p.textA), 0, by - Math.min(10, h * .07), (() => { const q = Math.min(24, h * .18), tw = DS.textWidth(String(p.textA), q, { face: 'strong' }); return tw > w - 6 ? q * (w - 6) / tw : q; })(), { face: 'strong', col: `rgba(${txt},${(A * Math.min(1, (d - .7) * 3.4)).toFixed(3)})`, align: 'left' });
      if (v2 > .5 && p.textB) { const gw = (w - got - 4) - 22, gx = got + 2 + (w - got - 4) / 2 - 9, q = Math.min(bh * .56, 26), tw = DS.textWidth(String(p.textB), q, { face: 'strong' }), px = tw > gw ? q * gw / tw : q; DS.text(c, String(p.textB), gx, by + bh / 2 + px * .36, px, { face: 'strong', col: `rgba(250,244,230,${(A * Math.min(1, (v2 - .5) * 2)).toFixed(3)})`, align: 'center' }); }
    } else if (kind === 'oven') {
      // (review 1) baking: the window glows warm (hot), the lines over it
      if (hot > 0) { const wx = w * .07, wy = h * .31, ww = w * .86, wh = h * .6, g = c.createRadialGradient(w / 2, wy + wh * .6, 0, w / 2, wy + wh * .6, ww * .6); g.addColorStop(0, `rgba(226,140,96,${(.34 * hot * A).toFixed(3)})`); g.addColorStop(1, `rgba(226,140,96,${(.08 * hot * A).toFixed(3)})`); c.fillStyle = g; DS.rr(c, wx, wy, ww, wh, h * .04); c.fill(); }
      line(strokes);
    } else if (kind === 'crane') {
      line(strokes);
      if (d > .8) { const tr = .45 + .4 * (.5 - .5 * Math.cos((v1 % 1) * Math.PI * 2)), x = w * tr, top = h * .12 + 8, hy = top + h * (.25 + .2 * Math.sin(v1 * 5)); COL.chalkStroke(c, [[x, top], [x, hy]], { w: 1.2, seed: seed + 9, col: rgba(col, 1), alpha: A }); COL.chalkStroke(c, [[x - 6, hy], [x, hy + 8], [x + 6, hy]], { w: 1.6, seed: seed + 11, col: rgba(col, 1), alpha: A }); }
    } else if (kind === 'mine') {
      line(strokes);
      // its mouth is dark (drawn with the lines); v1: planks nailed across it, one after another, crossing
      { const m0 = w * .3, m1 = w * .58, mt = h * .5, k = Math.max(0, Math.min(1, d * 2 - 1)) * A; if (k > 0) { c.fillStyle = rgba(col === 'pencil' ? 'pencil' : 'ink', .5 * k); c.beginPath(); c.moveTo(m0 + w * .04, h); c.lineTo(m0 + w * .05, mt + h * .075); c.lineTo(m1 - w * .05, mt + h * .075); c.lineTo(m1 - w * .04, h); c.closePath(); c.fill(); }
        if (v1 > 0) for (let i = 0; i < 3; i++) { const q = Math.max(0, Math.min(1, v1 * 3 - i)); if (q <= 0) continue; const y = h * (.62 + i * .12), x0 = m0 - w * .02, x1 = m1 + w * .02, tl = (i % 2 ? 9 : -9); COL.inkStroke(c, [[x0, y + tl], [x0 + (x1 - x0) * q, y + tl - 2 * tl * q]], { col: rgba(col === 'pencil' ? 'pencil' : 'ink', A), w: 8 }); } }
    } else if (kind === 'factory') {
      line(strokes);
      // v1: smoke from the chimneys (from the clock, so it never stops)
      if (v1 > 0) { const t = s?.t ?? 0; for (const [i, cx] of [[0, w * .8], [1, w * .92]].map(([i, x]) => [i, x])) for (let k = 0; k < 4; k++) { const ph = ((t * .35 + k / 4 + i * .13) % 1), r0 = w * (.025 + ph * .07); c.strokeStyle = rgba(CLEAN.includes(col) ? 'pencil' : 'chalk', (1 - ph) * .55 * v1 * A); c.lineWidth = 1.4; c.beginPath(); c.arc(cx + Math.sin(ph * 5 + i) * w * .03, h * .06 - ph * h * .45, r0, 0, 6.283); c.stroke(); } }
    } else if (kind === 'flames') {
      // fire along a roof (the guess's burning factory): tongues of red marker with amber inside, flickering on the clock
      // (review 3: "adjust flames better": six equal spikes read as a crown) one body of fire: tongues of unequal height
      // that overlap at the foot and lean with the draught, each a teardrop with a curled tip, three inks deep (red,
      // amber, a pale core), flickering on smooth sines
      const t = s?.t ?? 0, HT = [.48, .8, .6, 1, .72, .9, .52], n = HT.length, g = Math.min(1, d * 1.2) * A;
      const tongue = (fx, fw, ht, lean, sc) => COL.curve([[fx - fw * sc, h], [fx - fw * 1.02 * sc, h - ht * .3 * sc], [fx - fw * .42 * sc + lean * .45, h - ht * .68 * sc], [fx + lean * sc, h - ht * sc], [fx + fw * .28 * sc + lean * .6, h - ht * .58 * sc], [fx + fw * .95 * sc, h - ht * .27 * sc], [fx + fw * sc, h]], 7);
      for (const [sc, ink, al] of [[1, INK.red, .84], [.66, INK.amber, .92], [.34, '250,216,128', .9]]) for (let i = 0; i < n; i++) {
        const fx = w * (i + .5) / n, fl = .86 + .1 * Math.sin(t * 4.1 + i * 1.7) + .06 * Math.sin(t * 6.3 + i * 2.9), ht = h * HT[i] * fl * g, fw = w / n * .8, lean = (w * .045 + Math.sin(t * 3.1 + i * 1.3) * fw * .2) * HT[i];
        c.fillStyle = `rgba(${ink},${(al * g).toFixed(3)})`; COL.path(c, tongue(fx, fw, ht, lean, sc)); c.fill();
      }
    } else if (kind === 'smoke') {
      const t = s?.t ?? 0;
      for (let k = 0; k < 7; k++) { const ph = (t * .3 + k / 7) % 1, r0 = w * (.08 + ph * .22); c.fillStyle = `rgba(90,84,78,${((1 - ph) * .22 * d * A).toFixed(3)})`; c.beginPath(); c.arc(w / 2 + Math.sin(ph * 4 + k) * w * .18, h - ph * h * .9, r0, 0, 6.283); c.fill(); }
    } else if (kind === 'ai') {
      line(strokes);
      // its seventy-two chips in the drawers, lit coral by fill
      const side = Number(p.side) || 0, sbw = Math.min(w * .64, h * .6);
      { const bw = side ? sbw : w * .88, x0 = side > 0 ? 0 : side < 0 ? w - bw : w * .06, bh = h * (side ? 1 : .74), n = 72, dc = 12, dr = 6;
        for (let i = 0; i < n; i++) { const lit = Math.max(0, Math.min(1, f * n - i)), r = Math.floor(i / dc), q = i % dc, cx = x0 + bw * (.08 + .84 * (q + .5) / dc), cy = bh * ((Math.floor(r) + 1) / 6) - bh / 12 + (r % 1);
          if (d > .3) { c.fillStyle = lit > 0 ? `rgba(${FILL.coral.join(',')},${(lit * A * .9).toFixed(3)})` : rgba('chalk', .18 * A); c.beginPath(); c.arc(cx, cy, Math.min(bw / dc, bh / 6) * .22, 0, 6.283); c.fill(); } } }
      // the sparkle on the rack, coral inside a chalk outline; AI written under it
      const sx = side > 0 ? sbw / 2 : side < 0 ? w - sbw / 2 : w / 2, sy = h * (side ? .5 : .37), R = Math.min(side ? w * .26 : w * .88 * .4, h * .2), k = Math.max(0, Math.min(1, (d - .4) / .4));
      if (k > 0) { const star = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, rr = (i % 2 ? .3 : 1) * R * k; star.push([sx + Math.cos(a) * rr, sy + Math.sin(a) * rr]); }
        c.fillStyle = `rgba(${FILL.coral.join(',')},${(.95 * A).toFixed(3)})`; COL.path(c, COL.curve(star, 3)); c.fill(); COL.chalkStroke(c, COL.curve(star, 3), { w: 1.4, seed, col: rgba('chalk', 1), alpha: A }); }
      if (d > .7) { if (side) COL.hand(c, ['AI'], side > 0 ? sbw + 16 : w - sbw - 16, h * .92, 27, (d - .7) / .3, { col: rgba('chalk', A), align: side > 0 ? 'left' : 'right' });
        else COL.hand(c, ['AI'], w / 2, h * .74 + Math.min(h * .2, 34) * 1.25, Math.min(h * .2, 34), (d - .7) / .3, { align: 'center', col: rgba('chalk', A) }); }
    } else if (kind === 'fab') {
      // (review 1: "2d blueprint like animation of machine going on top of wafer to make layer by layer, and in same time
      // we show months pass by") inside the oven, enlarged: a gantry runs over the wafer, laying one layer each pass
      // (v1: passes, a bridge going right then left), the wafer's dies filling in layer by layer (fill 0 → 1); a cut
      // through the wafer below stacks the layers; LAYER n counts them
      const R = Math.min(w * .5, h * .38), cx = w / 2, cy = R + 6, rw = R * .8, passes = Math.max(0, v1), lap = Math.floor(passes), ph = passes - lap, right = lap % 2 === 0;
      const bx = cx + (right ? -1 + 2 * ph : 1 - 2 * ph) * R * .88, L = 12, done = Math.min(L, Math.floor(f * L + 1e-6)), cur = f * L - done;
      // the lens: a chalk circle round it all
      COL.chalkDraw(c, [COL.circle(cx, cy, R, 48)], d, { w: 2.2, seed, col: rgba('chalk', 1), alpha: dim, erase: e, box: [0, 0, w, h], smudge: .004 });
      if (d > .3) {
        const a1 = Math.min(1, (d - .3) / .4) * A;
        c.save(); c.beginPath(); c.arc(cx, cy, R - 3, 0, 6.283); c.clip();
        // the wafer and its dies
        // (review 3) no outline of its own: the lens circle and the dies read as the wafer
        const nd = 10, cs = rw * 1.62 / nd, cells = [];
        for (let j = 0; j < nd; j++) for (let i = 0; i < nd; i++) { const x = cx + (i - nd / 2) * cs, y = cy + (j - nd / 2) * cs; if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([u, v]) => Math.hypot(x + u * cs - cx, y + v * cs - cy) <= rw * .96)) cells.push([x, y, i]); }
        const tone = (k) => k % 3 === 2 ? FILL.cobalt : k % 3 === 1 ? [205, 200, 190] : [150, 160, 196];
        for (let k = 0; k <= Math.min(done, L - 1); k++) {
          const part = k < done ? 1 : cur; if (part <= 0) continue;
          const tc = tone(k), al = (k === L - 1 || k < done ? (.16 + .05 * k) : .2) * a1 * (f >= .999 ? a1 * a1 : 1);
          c.save();
          if (k === done) { c.beginPath(); right ? c.rect(0, 0, bx, h) : c.rect(bx, 0, w - bx, h); c.clip(); }
          for (const [x, y] of cells) {
            c.fillStyle = `rgba(${tc[0]},${tc[1]},${tc[2]},${Math.min(.92, al).toFixed(3)})`;
            if (k % 3 === 1) { c.fillRect(x + cs * .1, y + cs * .45, cs * .8, cs * .1); }
            else if (k % 3 === 0) { c.fillRect(x + cs * .45, y + cs * .1, cs * .1, cs * .8); }
            else c.fillRect(x + cs * .12, y + cs * .12, cs * .76, cs * .76);
          }
          c.restore();
        }
        if (f >= .999) for (const [x, y] of cells) { c.fillStyle = `rgba(${FILL.cobalt.join(',')},${(.92 * a1).toFixed(3)})`; c.fillRect(x + cs * .1, y + cs * .1, cs * .8, cs * .8); }
        // the gantry: rails top and bottom, the bridge across, the head riding it, its beam on the wafer
        if (f < .999 && v1 > 0) {
          c.strokeStyle = rgba('chalk', .75 * a1); c.lineWidth = 1.6;
          for (const ry of [cy - R * .9, cy + R * .9]) { c.beginPath(); c.moveTo(cx - R, ry); c.lineTo(cx + R, ry); c.stroke(); }
          c.lineWidth = 3; c.beginPath(); c.moveTo(bx, cy - R * .92); c.lineTo(bx, cy + R * .92); c.stroke();
          const hy = cy + Math.sin(passes * Math.PI * 7) * rw * .8;
          c.fillStyle = rgba('chalk', .95 * a1); c.fillRect(bx - 10, hy - 7, 20, 14);
          const gl = c.createRadialGradient(bx, hy, 0, bx, hy, 22); gl.addColorStop(0, `rgba(240,210,150,${(.85 * a1).toFixed(3)})`); gl.addColorStop(1, 'rgba(240,210,150,0)'); c.fillStyle = gl; c.beginPath(); c.arc(bx, hy, 22, 0, 6.283); c.fill();
        }
        c.restore();
        // the cut below: silicon, then the layers laid so far
        const sx = cx - R * .95, sw = R * 1.9, sy = cy + R + 26, sh = 12;
        c.fillStyle = rgba('chalk', .16 * a1); c.fillRect(sx, sy, sw, sh); c.strokeStyle = rgba('chalk', .8 * a1); c.lineWidth = 1.2; c.strokeRect(sx, sy, sw, sh);
        const lh = 4.2;
        for (let k = 0; k < done + (cur > 0 ? 1 : 0) && k < L; k++) { const tc = tone(k), part = k < done ? 1 : cur, ly = sy - (k + 1) * lh; c.fillStyle = `rgba(${tc[0]},${tc[1]},${tc[2]},${(.85 * a1).toFixed(3)})`; k === done ? (right ? c.fillRect(sx, ly, sw * part, lh - .8) : c.fillRect(sx + sw * (1 - part), ly, sw * part, lh - .8)) : c.fillRect(sx, ly, sw, lh - .8); }
        const nl = Math.round(f * 140);
        DS.text(c, 'SILICON', sx, sy + sh + 20, 18, { face: 'code', col: rgba('chalk', .95 * a1) }); // (review 3) as large and bright as LAYER n
        DS.text(c, `LAYER ${Math.max(1, nl)}`, sx + sw, sy + sh + 20, 18, { face: 'code', col: rgba('chalk', .95 * a1), align: 'right' });
      }
    } else if (kind === 'world') {
      // a rough world map in chalk (every oven on Earth), params.dots [[lon, lat], …] drawn after it
      const P = (lon, lat) => [(lon + 180) / 360 * w, (75 - lat) / 130 * h], polys = WORLD.map(q => q.map(([lo, la]) => P(lo, la)));
      if (CLEAN.includes(col)) COL.reveal(c, polys, d, (cc, q) => COL.inkStroke(cc, q, { col: rgba(col, (1 - e) * dim), w: lw || 1.6 }));
      else COL.chalkDraw(c, polys, d, { w: lw || 1.6, seed, col: rgba(col, 1), alpha: dim * .9, erase: e, box: [0, 0, w, h], smudge: .004 });
    } else if (kind === 'text') {
      if (d > 0 && e < 1) COL.hand(c, String(p.text ?? '').split('\n'), w / 2, (Number(p.px) || 30), Number(p.px) || 30, d, { align: 'center', col: rgba(col, A) });
    } else if ((kind === 'path' || kind === 'paths') && hot > 0 && col !== 'coral' && !CLEAN.includes(col)) {
      // (review 5) hot on a line: it turns coral along its length (a wire changing owner: AI's), its old colour fading
      // under the coral as it goes, so nothing of it is left at 1
      if (hot < 1) line(strokes, { alpha: dim * (1 - hot) });
      COL.chalkDraw(c, strokes, Math.min(d, hot), { w: lw, seed, dash, erase: e, box: [0, 0, w, h], smudge: .004, col: rgba('coral', 1), alpha: dim });
    } else line(strokes);
    if (lab &&(s?.l ?? 0) > 0) COL.hand(c, [lab], w / 2, -labPx * .45, labPx, s.l, { align: 'center', col: rgba('chalk', .9 * (1 - e) * dim) });
    c.restore();
  };
  const onDesk = CLEAN.includes(col) || Number(p.desk);
  const m = DS.print(w + M * 2, h + M * 2 + top + (kind === 'oven' ? h * .05 : 0), draw, { ppu: Number(p.ppu) || (w > 400 || h > 400 ? 3 : 6), y: onDesk ? .35 : 3.45 + (Number(p.layer) || 0) * .25, lit: false, state: { d: 0 } });
  m.renderOrder = 2 + (Number(p.layer) || 0);
  m.position.x = off[0]; m.position.z = off[1] - top / 2 + (kind === 'oven' ? h * .025 : 0);
  const o = new THREE.Group(); o.add(DS.named(m, 'chalk')); o.userData.k = { m, y: m.position.y, kind, live: kind === 'chat' ? 2 : kind === 'flames' ? 24 : ['smoke', 'factory'].includes(kind) ? 12 : 0 };
  return o;
}
function update(o, p, ch, x) {
  const q = (v, n = 90) => Math.round(DS.clamp01(Number(v) || 0) * n) / n, k = o.userData.k;
  // its height above the board is kept whatever the node's scale (scaled down, it sank under the board)
  k.m.position.y = k.y / Math.max(.05, o.scale.y || 1);
  DS.reprint(k.m, { d: q(ch.draw), f: q(ch.fill, 120), h: q(ch.hot, 40), e: q(ch.erase, 40), l: q(ch.lab, 30), m: q(ch.dim, 20),
    a: Math.round((Number(ch.v1) || 0) * 200) / 200, b: Math.round((Number(ch.v2) || 0) * 200) / 200, t: k.live && (k.kind !== 'factory' || (Number(ch.v1) || 0) > 0) ? Math.floor((x?.t ?? 0) * k.live) / k.live : 0 });
}
