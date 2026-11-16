// Chapter 1 of The Blind Photographer of Berlin as one shot (scripts/berlin-ch1.mjs write | frames): the layout and
// timing, sentence by sentence (docs/berlin-ch1-plan.md has the same as a table). Positions are mm on the desk (x right,
// z toward the bottom of the frame); the camera looks almost straight down, the frame about 1300 × 730 mm.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const num = (d, about) => ({ kind: 'number', default: d, about }), list = (d, about) => ({ kind: 'list', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
const DROP = { in: num(1, 'dropped onto the desk, 0 → 1'), out: num(0, 'slid away, 0 → 1') };
export const TYPES = {
  'graph-desk': { about: 'The desk: a wide sheet of near-white graph paper (the Vox references).', size: [7000, 5000], params: { w: num(7000, 'width, mm'), d: num(5000, 'depth, mm'), cell: num(25, 'the grid, mm'), paper: text('', 'its colour') }, channels: {} },
  sheet: {
    about: 'A generated piece of paper cut from its ground (a card, a sticky note, a kraft tag, an envelope, a typed page, a photo print), a real photo set into it, its words typed or written in code, a stamp, highlighter, marker lines, a paper clip.',
    size: [300, 220],
    params: {
      img: text('', 'the paper (asset)'), w: num(300, 'width, mm'), ratio: num(.75, 'height over width'), lift: num(.6, 'mm above the desk'), light: num(.9, 'how much light it takes back'), sat: num(1, 'its paper\'s colour, under 1 muted'),
      photo: text('', 'a real photo (asset)'), pbox: list([], '[u0, v0, u1, v1]: where on the sheet'), crop: list([], '[u0, v0, u1, v1] of the photo'), tone: text('sepia', 'sepia | bw | color | neg | halftone'), pfill: text('', 'the empty window\'s colour'),
      fields: list([], '[{at: [u, v], text, px, font, face, col, align, rot, reveal: type | wipe, ch: type | type2 | type3, fit}]'),
      stamp: list([], '[text, sub, u, v, rotation°, px, colour]'), mark: list([], 'highlighter [[u0, v0, u1, v1]]'), lines: list([], 'marker lines [{pts: [[u, v]], col, w, head, ch: a1–a4}]'),
      clip: list([], '[u, v, rotation°]: a paper clip'), under: list([], '[[u, v], …]: an outline filled under the picture (what its gaps show)'), underCol: text('', 'that fill\'s colour'), away: list([0, -900], 'where out slides it, [dx, dz] mm'), from: list([], 'in slides it from here, [dx, dz] mm'), ink: num(0, '1: ink only, no shadow'),
    },
    channels: { ...DROP, type: num(1, 'its words typed (channel type)'), type2: num(1, 'its fields on type2'), type3: num(1, 'its fields on type3'), stamp: num(1, 'the stamp lands'), mark: num(1, 'the highlighter drawn'), a1: num(1, 'its lines on a1 drawn'), a2: num(1, 'on a2'), a3: num(1, 'on a3'), a4: num(1, 'on a4') },
  },
  printout: {
    about: 'A web page printed on paper lying on the desk: a 2016 Moscow antiques auction in Russian (its feed scrolls and stops on the lot of wartime negatives) or a search page (the query typed, no results).',
    size: [470, 340],
    params: { img: text('', 'the paper (asset)'), mode: text('auction', 'auction | search'), w: num(470, 'width, mm'), ratio: num(.72, 'height over width'), lift: num(1, 'mm above the desk'), light: num(.92, 'light taken back'), lot: text('', 'the negatives lot\'s photo (asset)'), logo: text('', 'the search page\'s logo (asset)'), query: text('', 'the query'), away: list([0, -900], 'where out slides it') },
    channels: { ...DROP, scroll: num(0, 'the feed, in rows'), pick: num(0, 'the negatives lot lit'), mark: num(0, 'its count ringed'), type: num(1, 'the query typed'), none: num(0, 'the no-results line') },
  },
  strip35: {
    about: 'A strip of 35 mm black-and-white negative: amber-brown base, sprocket holes, frames of real photos turned negative; or one frame cut from its roll.',
    size: [420, 60],
    params: { photos: list([], 'photo assets for its frames'), frames: num(5, 'how many frames'), fw: num(54, 'a frame\'s width, mm'), first: num(0, 'the first frame\'s number past 12'), cut: num(0, '1: one frame cut by hand'), lift: num(1, 'mm above the desk'), from: list([], 'in slides it from here, [dx, dz]'), away: list([0, 900], 'where out slides it') },
    channels: { ...DROP, lit: num(0, 'held up to light') },
  },
  magnifier: { about: 'A magnifying glass built in 3D, held above the desk: brass rim, convex glass that enlarges what lies under it, turned wooden handle.', size: [360, 180], params: { r: num(85, 'the lens radius, mm'), lift: num(42, 'the lens height above the desk'), tilt: num(10, 'the handle\'s fall, degrees'), from: list([], 'in slides it from here'), away: list([900, 500], 'where out slides it') }, channels: { ...DROP } },
  ink: { about: 'A marker stroke on the desk: a curve through its points with an open head, or a ring or a cross (head 0).', size: [200, 100], params: { pts: list([[0, 0], [100, 0]], '[[x, z]] mm from the node'), w: num(4, 'the stroke, mm'), col: text('', 'its colour'), head: num(1, '0: no head'), y: num(.3, 'mm above the desk') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  word: { about: 'A word written large in marker on the desk, revealed left to right, with underlines.', size: [160, 60], params: { text: text('', 'the word'), px: num(30, 'capital height, mm'), col: text('ink', 'its colour'), under: num(0, 'underlines: 0, 1 or 2'), face: text('strong', 'its face'), font: text('marker', 'its font') }, channels: { draw: num(1, 'written, 0 → 1') } },
};

// ── the voice: every spoken word of the chapter on its clock (the alignment follows the spoken text: "two thousand
// sixteen", not "2016") ──
function voice(ROOT, BOARD, scenes) {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), t0 = scenes[0].start, out = {};
  for (const s of scenes) {
    const words = out[s.id] = [];
    for (const c of man.clips.filter(c => c.id.startsWith(`${s.id}__`))) {
      const a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
      let w = '', st = 0;
      const flush = () => { if (w) words.push({ said: w.toLowerCase().replace(/[^a-z0-9'’-]+/g, ''), t: c.start + st - t0 }); w = ''; };
      a.characters.forEach((ch, i) => { if (/\s/.test(ch)) flush(); else { if (!w) st = a.starts[i]; w += ch; } });
      flush();
    }
  }
  return out;
}

export function build({ ROOT, BOARD, CHAPTER }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = doc.scenes.filter(s => s.chapter === CHAPTER), L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voice(ROOT, BOARD, scenes);
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return +w.t.toFixed(3); };
  const ratio = (id) => { const f = doc.assets?.find(a => a.id === id)?.file; return f ? +(f.height / f.width).toFixed(4) : .75; };
  const I = [], K = new Map();
  const node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ ch: {}, params: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); return o.id; };
  const key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [t, v, e] : [t, v]); };
  // arrivals, departures and drawing, each on its moment
  const arrive = (id, t, dur = .55) => { key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + dur, 1, 'eout'); };
  const leave = (id, t, dur = .7) => { key(id, 'out', 0, 0); key(id, 'out', t, 0); key(id, 'out', t + dur, 1, 'eio'); };
  const draw = (id, ch, t, dur = .5, from = 0, to = 1) => { if (!K.has(`${id}|${ch}`)) key(id, ch, 0, from); key(id, ch, t, from); key(id, ch, t + dur, to, ch.startsWith('type') ? 'linear' : 'eio'); };
  const R = '#c8322b', INK = '#181818', deg = d => d * Math.PI / 180;

  // pieces, each a sheet of generated paper with its words in code
  const note = (id, lines, x, z, o = {}) => {
    const px = o.px ?? 26, ls = [].concat(lines), longest = Math.max(...ls.map(s => s.length)), w = o.w ?? Math.max(170, Math.round(longest * px * .74 + px * 1.8)), d = o.d ?? Math.round(px * (1.5 + ls.length * 1.35));
    return node({ id, type: 'sheet', about: o.about ?? `A sticky note: ${ls.join(' / ')}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'sticky-note', w, ratio: +(d / w).toFixed(4), lift: o.lift ?? 13.0, light: .93,
      fields: ls.map((s, i) => ({ at: [.5, (px * (1.25 + i * 1.35) + (d - px * (.1 + ls.length * 1.35)) / 2) / d], text: s, px, font: 'marker', face: 'label', align: 'center', fit: .88, col: INK })), away: o.away ?? [0, -800], ...(o.lines && { lines: o.lines }) } });
  };
  const tag = (id, title, sub, x, z, o = {}) => node({ id, type: 'sheet', about: o.about ?? `A kraft tag: ${title}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'kraft-tag', w: o.w ?? 300, ratio: ratio('kraft-tag'), lift: o.lift ?? 11.0, light: .92,
    fields: [{ at: [.45, sub ? .5 : .6], text: title, px: o.px ?? 24, font: 'marker', fit: .5, col: INK }, ...(sub ? [{ at: [.45, .74], text: sub, px: (o.px ?? 24) * .62, font: 'hand', face: 'strong', fit: .5, col: '#2a2420' }] : [])],
    away: o.away ?? [0, -900], ...(o.lines && { lines: o.lines }), ...(o.stamp && { stamp: o.stamp }) } });
  const print = (id, photo, x, z, o = {}) => node({ id, type: 'sheet', about: o.about ?? `An old print of ${photo || 'nothing'}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'photo-card', w: o.w ?? 240, ratio: o.ratio ?? .82, lift: o.lift ?? 8.0, light: .9,
    ...(photo && { photo }), pbox: o.pbox ?? [.07, .07, .93, .84], tone: o.tone ?? 'sepia', ...(o.pfill && { pfill: o.pfill }), ...(o.crop && { crop: o.crop }), ...(o.fields && { fields: o.fields }), ...(o.lines && { lines: o.lines }), ...(o.clip && { clip: o.clip }), away: o.away ?? [0, -900], ...(o.from && { from: o.from }) } });
  const card = (id, name, sub, x, z, o = {}) => node({ id, type: 'sheet', about: `An index card: ${name}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'index-card', w: o.w ?? 240, ratio: ratio('index-card'), lift: o.lift ?? 9.0, light: .92,
    fields: [{ at: [.08, .44], text: name, px: o.px ?? 17, font: 'marker', fit: .84, col: INK }, ...(sub ? [{ at: [.08, .72], text: sub, px: 15, font: 'hand', face: 'strong', fit: .84, col: '#3b3a6a' }] : [])], away: o.away ?? [900, 0], ...(o.lines && { lines: o.lines }) } });
  const ink = (id, pts, o = {}) => node({ id, type: 'ink', about: o.about ?? 'A marker stroke.', params: { pts, w: o.w ?? 3, col: o.col ?? R, head: o.head ?? 1, y: o.y ?? 24 } });
  const X = (ch1, ch2, col = R, w = 4) => [{ pts: [[.14, .16], [.5, .5], [.86, .84]], col, w, ch: ch1 }, { pts: [[.86, .14], [.5, .52], [.13, .86]], col, w, ch: ch2 }];
  const ringUV = (cu, cv, ru, rv, ch = 'a1', col = R, w = 2.4) => ({ pts: Array.from({ length: 22 }, (_, i) => { const a = -2.3 + i / 21 * 6.9; return [+(cu + Math.cos(a) * ru * (1 + .03 * Math.sin(i * 2))).toFixed(4), +(cv + Math.sin(a) * rv).toFixed(4)]; }), col, w, ch });
  const ringXZ = (cx, cz, rx, rz) => Array.from({ length: 24 }, (_, i) => { const a = -2.3 + i / 23 * 6.9; return [+(cx + Math.cos(a) * rx * (1 + .03 * Math.sin(i * 2))).toFixed(1), +(cz + Math.sin(a) * rz).toFixed(1)]; });

  // the box picture's own outline (its opaque pixels' hull, a hair inside): filled dark under it, its see-through gaps
  // between envelopes read as the box's shadowed inside (the creator's comment 2, "box with empty areas")
  const BOX_IN = { under: [[0.9061, 0.9802], [0.0991, 0.9802], [0.0212, 0.8999], [0.0955, 0.0238], [0.8965, 0.0275], [0.9816, 0.8561], [0.9768, 0.8999]], underCol: '#3b2c1f' };
  const PH = { street: 'ruined-berlin-street-with-trams-may-1945', surrender: 'surrender-announced-to-berliners-may-194', reich: 'reichstag-portico-may-1945', banner: 'victory-banner-sent-to-moscow-20-may-194', berzarin: 'col-gen-n-e-berzarin-first-soviet-comman' };
  const S = { a: 'listing', b: 'no-trace', c: 'bought', d: 'envelope', e: 'autobiography', f: 'diary', g: 'unlike-textbooks' };

  // ── the desk and what always lies on it, at the frame's edges ──
  node({ id: 'desk', type: 'graph-desk', about: 'The graph-paper desk.' });
  node({ id: 'pen', type: 'sheet', about: 'A pen lying at the top left.', at: { x: -600, z: -312, rot: deg(-34) }, params: { img: 'pen', w: 390, ratio: ratio('pen'), lift: 20.0, light: .95 } });
  node({ id: 'scrap', type: 'sheet', about: 'A torn notebook scrap at the top right.', at: { x: 600, z: -318, rot: deg(9) }, params: { img: 'notebook-scrap', w: 380, ratio: ratio('notebook-scrap'), lift: 2 } });
  node({ id: 'kraft', type: 'sheet', about: 'A kraft envelope at the bottom left.', at: { x: -690, z: 345, rot: deg(-12) }, params: { img: 'kraft-envelope', w: 420, ratio: ratio('kraft-envelope'), lift: 2.4, sat: .7 } });
  node({ id: 'map-corner', type: 'sheet', about: 'A corner of an old map at the bottom right.', at: { x: 700, z: 330, rot: deg(14) }, params: { img: 'map-of-europe', w: 420, ratio: ratio('map-of-europe'), lift: 2.2, light: .82, sat: .45 } });

  // ── SC01 · A strange listing ──
  const auction = node({ id: 'auction', type: 'printout', about: 'The Moscow auction page, printed: its feed scrolls and stops on the negatives.', at: { x: -40, z: 6, rot: deg(-1.5) }, params: { img: 'printer-paper', mode: 'auction', w: 480, ratio: ratio('printer-paper'), lift: 6.0, lot: PH.street, away: [-1100, -300] } });
  arrive(auction, .25, .7);
  node({ id: 'auction-under', type: 'sheet', about: 'Another printed page under it.', at: { x: -18, z: 24, rot: deg(3.5) }, params: { img: 'printer-paper', w: 470, ratio: ratio('printer-paper'), lift: 3, light: .9, away: [-1100, -300] } }); arrive('auction-under', .1, .7);
  note('n-moscow', 'MOSCOW · 2016', -40, -262, { rot: 1.5 }); arrive('n-moscow', T(S.a, 'sixteen') - .25);
  tag('t-bondar', 'ARTHUR BONDAR', 'documentary photographer · Ukraine', 395, -120, { rot: 8, w: 300 }); arrive('t-bondar', T(S.a, 'arthur') - .2);
  key(auction, 'scroll', 0, 0); key(auction, 'scroll', T(S.a, 'scrolling'), 0); key(auction, 'scroll', T(S.a, 'one'), 3.2, 'ein'); key(auction, 'scroll', T(S.a, 'stopped') + .35, 4.45, 'eout');
  draw(auction, 'pick', T(S.a, 'stopped'), .5);
  draw(auction, 'mark', T(S.a, 'five'), .8);
  note('n-500', ['NEARLY 500 NEGATIVES', '1941 – 1945'], -40, 222, { rot: -1.2, px: 24 }); arrive('n-500', T(S.a, 'negatives') - .1);
  print('p-not', PH.surrender, -470, 118, { rot: -7, w: 220, lines: X('a1', 'a2'), clip: [.3, .02, -8], away: [-900, 200] }); arrive('p-not', T(S.a, 'prints') - .3); draw('p-not', 'a1', T(S.a, 'prints') + .2, .25); draw('p-not', 'a2', T(S.a, 'prints') + .4, .25);
  node({ id: 'c-not', type: 'sheet', about: 'A postcard, struck out.', at: { x: 430, z: 150, rot: deg(6) }, params: { img: 'postcard-back', w: 250, ratio: ratio('postcard-back'), lift: 8.0, lines: X('a1', 'a2'), away: [900, 200] } });
  arrive('c-not', T(S.a, 'postcards') - .3); draw('c-not', 'a1', T(S.a, 'postcards') + .2, .25); draw('c-not', 'a2', T(S.a, 'postcards') + .4, .25);
  leave('p-not', T(S.a, 'these')); leave('c-not', T(S.a, 'these')); leave('n-500', T(S.a, 'these') + .1);
  node({ id: 'film', type: 'strip35', about: 'The original 35 mm strip, sliding in along the bottom.', at: { x: -40, z: 236, rot: deg(-2) }, params: { photos: [PH.street, PH.surrender, PH.reich, PH.banner, PH.berzarin, PH.street], frames: 6, fw: 74, lift: 10.0, from: [-1300, 0], away: [-1300, 0] } });
  arrive('film', T(S.a, 'original'), 1.2);
  note('n-35', ['35 MM', 'ORIGINALS'], 470, 210, { rot: 3, px: 24 }); arrive('n-35', T(S.a, 'thirty-five') - .2);
  ink('i-35', [[395, 205], [300, 228], [215, 238]], { w: 3, col: INK, about: 'From the note to the film.' }); draw('i-35', 'draw', T(S.a, 'film') - .1, .4);

  // ── SC02 · A name with no trace ──
  const b0 = T(S.b, 'seller');
  leave(auction, b0 - .2, .8); leave('auction-under', b0 - .15, .8); leave('film', b0, .8); leave('n-moscow', b0 - .1); leave('n-35', b0); leave('t-bondar', b0 + .1); draw('i-35', 'draw', b0, .3, 1, 0);
  tag('t-faminsky', 'VALERY FAMINSKY', 'the photographer', -150, -40, { rot: -4, w: 430, px: 32, away: [-1150, -100], lines: [ringUV(.69, .45, .28, .24, 'a1')] }); arrive('t-faminsky', T(S.b, 'valery') - .35, .6);
  const NAMES = [['YEVGENY KHALDEI', 'TASS'], ['DMITRI BALTERMANTS', 'Izvestia'], ['MAX ALPERT', 'TASS'], ['GEORGY ZELMA', 'Izvestia'], ['ARKADY SHAIKHET', 'Front-line Illustration']];
  const GRID = [[285, -248], [505, -190], [285, -100], [505, -42], [285, 48]];
  NAMES.forEach(([n, sub], i) => { const id = `card-${i}`; card(id, n, sub, GRID[i][0], GRID[i][1], { rot: (i % 2 ? 3 : -2.5), w: 215, away: [1000, 0] }); arrive(id, T(S.b, 'photography') + i * .22, .45); });
  note('n-known', ['WAR PHOTOGRAPHERS', 'HE KNEW'], 505, 150, { px: 20, rot: -2 }); arrive('n-known', T(S.b, 'inside'));
  draw('t-faminsky', 'a1', T(S.b, 'never'), .6);
  node({ id: 'w-q', type: 'word', about: 'A question mark by the name.', at: { x: 120, z: -150, rot: deg(8) }, params: { text: '?', px: 70, col: R } }); draw('w-q', 'draw', T(S.b, 'heard'), .4);
  const so = T(S.b, 'so');
  // (the creator's comment 1: the search page landed on the name before it had gone) the name, its question mark and
  // the cards clear on "heard it", and the search page lands only once the desk is empty
  NAMES.forEach((_, i) => leave(`card-${i}`, so - .45 + i * .05, .55)); leave('n-known', so - .4, .55); leave('t-faminsky', so - .45, .6); draw('w-q', 'draw', so - .5, .25, 1, 0);
  node({ id: 'google', type: 'printout', about: 'A search page, printed: the name typed in, no results.', at: { x: -90, z: 10, rot: deg(1.5) }, params: { img: 'printer-paper', mode: 'search', w: 480, ratio: ratio('printer-paper'), lift: 6.0, logo: 'google-logo', query: 'Valery Faminsky', away: [-1150, 0] } });
  node({ id: 'google-under', type: 'sheet', about: 'Another printed page under it.', at: { x: -70, z: 26, rot: deg(-3) }, params: { img: 'printer-paper', w: 470, ratio: ratio('printer-paper'), lift: 3, light: .9, away: [-1150, 0] } }); arrive('google-under', T(S.b, 'typed') - .25, .5);
  arrive('google', T(S.b, 'typed') - .15, .5); draw('google', 'type', T(S.b, 'typed') + .3, 1.2); draw('google', 'none', T(S.b, 'nothing') - .4, .5);
  node({ id: 'st-0', type: 'sheet', about: 'The stamp: 0 RESULTS.', at: { x: -60, z: 80, rot: deg(-6) }, params: { w: 300, ratio: .45, lift: 12.0, ink: 1, stamp: ['0 RESULTS', '', .5, .5, 0, 36], away: [-1150, 0] } });
  key('st-0', 'stamp', 0, 0); key('st-0', 'stamp', T(S.b, 'nothing'), 0); key('st-0', 'stamp', T(S.b, 'nothing') + .3, 1, 'eout');
  const NO = [['ARTICLE', 'article', -215], ['EXHIBITION', 'exhibition', 0], ['PHOTOGRAPH', 'photograph', 215]];
  NO.forEach(([label, word, z], i) => {
    const id = `no-${i}`;
    if (i < 2) card(id, label, '', 430, z, { rot: i ? 2 : -3, w: 230, px: 20, lines: X('a1', 'a2'), away: [1000, 0] });
    else print(id, '', 430, z, { rot: 3, w: 190, ratio: .95, pfill: '#8f8a82', lines: X('a1', 'a2'), away: [1000, 0], fields: [{ at: [.5, .95], text: label, px: 15, font: 'marker', align: 'center', fit: .9, col: INK }] });
    arrive(id, T(S.b, word) - .35, .45); draw(id, 'a1', T(S.b, word) + .15, .22); draw(id, 'a2', T(S.b, word) + .32, .22);
  });
  const how = T(S.b, 'how');
  leave('google', how - .3, .8); leave('google-under', how - .25, .8); leave('st-0', how - .3, .8); NO.forEach((_, i) => leave(`no-${i}`, how - .2 + i * .08));
  print('p-who', '', -170, -10, { rot: 3, w: 270, ratio: 1.22, pfill: '#8d8880', pbox: [.08, .07, .92, .82], fields: [{ at: [.5, .58], text: '?', px: 130, font: 'marker', align: 'center', col: R }], away: [-1100, 0] });
  arrive('p-who', T(S.b, 'man') - .2, .6);
  node({ id: 'film2', type: 'strip35', about: 'Five hundred frames: a strip of them.', at: { x: 255, z: -150, rot: deg(-8) }, params: { photos: [PH.surrender, PH.reich, PH.street, PH.berzarin], frames: 5, fw: 62, first: 20, lift: 10.0, from: [1200, 0], away: [1200, 0] } });
  arrive('film2', T(S.b, 'five') - .1, .9);
  note('n-frames', 'NEARLY 500 FRAMES', 255, -35, { rot: -2, px: 26 }); arrive('n-frames', T(S.b, 'frames'));
  note('n-trace', '0 TRACES', 255, 150, { rot: 2.5, px: 34, lines: [{ pts: [[.12, .82], [.5, .86], [.88, .8]], col: R, w: 3, ch: 'a1' }] }); arrive('n-trace', T(S.b, 'trace') - .25); draw('n-trace', 'a1', T(S.b, 'all') - .1, .4);

  // ── SC03 · Bought on the spot ──
  const c0 = T(S.c, 'out');
  leave('p-who', c0 - .1); leave('film2', c0); leave('n-frames', c0 + .05); leave('n-trace', c0 + .1);
  tag('t-price', 'ASKING PRICE', '120 000 ₽', -390, -130, { rot: -6, w: 380, lines: [{ pts: [[.27, .82], [.6, .84], [.88, .8]], col: R, w: 3, ch: 'a1' }, { pts: [[.3, .9], [.62, .91], [.86, .88]], col: R, w: 2.4, ch: 'a2' }], stamp: ['SOLD', '', .8, .62, -12, 28] });
  arrive('t-price', T(S.c, 'curiosity')); draw('t-price', 'a1', T(S.c, 'steep'), .35); draw('t-price', 'a2', T(S.c, 'steep') + .3, .3);
  key('t-price', 'stamp', 0, 0); key('t-price', 'stamp', T(S.c, 'bought'), 0); key('t-price', 'stamp', T(S.c, 'bought') + .3, 1, 'eout');
  tag('t-bondar2', 'ARTHUR BONDAR', 'met the sellers', 430, -175, { rot: 7, w: 280 }); arrive('t-bondar2', T(S.c, 'met') - .2);
  node({ id: 'box', type: 'sheet', about: 'The box: rows of small paper envelopes.', at: { x: 60, z: 30, rot: deg(-3) }, params: { img: 'archive-box', w: 470, ratio: ratio('archive-box'), lift: 7.0, light: .92, away: [1100, 0], ...BOX_IN } });
  arrive('box', T(S.c, 'box') - .5, .6);
  note('n-bought', 'ARCHIVE BOUGHT', 60, 300, { rot: -1.5, px: 30 }); arrive('n-bought', T(S.c, 'archive') - .1);
  note('n-env', ['SMALL PAPER', 'ENVELOPES'], 250, -105, { rot: 4, px: 20 }); arrive('n-env', T(S.c, 'envelopes') - .2);

  // ── SC04 · What one envelope held ──
  const d0 = T(S.d, 'a');
  leave('t-price', d0 - .4); leave('t-bondar2', d0 - .4); leave('box', d0 - .2, .8); leave('n-bought', d0 - .3); leave('n-env', d0 - .3);
  tag('t-nobody', 'VALERY FAMINSKY', 'a name nobody knows', -300, -70, { rot: -5, w: 360 }); arrive('t-nobody', T(S.d, 'name') - .2);
  node({ id: 'box2', type: 'sheet', about: 'A box sold online.', at: { x: 290, z: -30, rot: deg(4) }, params: { img: 'archive-box', w: 300, ratio: ratio('archive-box'), lift: 7.0, light: .92, away: [1000, 0], ...BOX_IN, stamp: ['SOLD ONLINE', '', .5, .55, -9, 26] } });
  arrive('box2', T(S.d, 'box') - .25); key('box2', 'stamp', 0, 0); key('box2', 'stamp', T(S.d, 'online') - .1, 0); key('box2', 'stamp', T(S.d, 'online') + .2, 1, 'eout');
  note('n-amateur', ["AN AMATEUR'S", 'LEFTOVERS?'], 0, 250, { rot: -2, px: 26 }); arrive('n-amateur', T(S.d, "amateur's") - .2);
  const then = T(S.d, 'then');
  leave('t-nobody', then - .1); leave('box2', then - .1); leave('n-amateur', then);
  node({ id: 'env', type: 'sheet', about: 'One envelope, its caption written by hand.', at: { x: -110, z: 20, rot: deg(-3) }, params: { img: 'negative-envelope', w: 420, ratio: ratio('negative-envelope'), lift: 7.0, light: .92, away: [-1100, 0],
    fields: [{ at: [.14, .62], text: 'Берлин, май 1945', px: 22, font: 'hand', face: 'strong', reveal: 'wipe', col: '#23262e' }, { at: [.14, .76], text: 'Рейхстаг', px: 18, font: 'hand', reveal: 'wipe', col: '#23262e' }] } });
  arrive('env', T(S.d, 'envelopes') - .3, .55); draw('env', 'type', T(S.d, 'captioned'), 1.1);
  // (the creator's comment 3: "make magnifying glass higher quality") a 3D glass, not a picture of one, over the
  // envelope's caption: the handwriting writes itself under it, enlarged; the handle runs down to the right
  node({ id: 'lens', type: 'magnifier', about: 'The magnifying glass over the envelope\'s caption: the handwriting writes itself under the glass, enlarged.', at: { x: -150, z: 52, rot: deg(-30) }, params: { r: 86, lift: 46, tilt: 9, from: [820, 380], away: [980, 480] } });
  arrive('lens', T(S.d, 'magnifying') - .2, 1);
  node({ id: 'neg1', type: 'strip35', about: 'One frame, cut from its roll by hand.', at: { x: 300, z: -150, rot: deg(-4) }, params: { photos: [PH.reich], frames: 1, fw: 120, cut: 1, lift: 11.0, from: [-420, 170], away: [1000, 0] } });
  arrive('neg1', T(S.d, 'cut') - .2, .8);
  note('n-cut', 'CUT BY HAND', 470, -280, { rot: 3, px: 22 }); arrive('n-cut', T(S.d, 'hand') - .3);
  note('n-acid', ['ACID-FREE', 'PAPER'], -480, -128, { rot: -3, px: 22 }); arrive('n-acid', T(S.d, 'acid-free') - .3);
  ink('i-acid', [[-405, -92], [-372, -78], [-330, -66]], { col: INK, w: 2.6 }); draw('i-acid', 'draw', T(S.d, 'paper') - .2, .35);
  note('n-caption', ['HANDWRITTEN', 'CAPTION'], -500, 210, { rot: 2, px: 22 }); arrive('n-caption', T(S.d, 'handwriting') - .3);
  ink('i-caption', [[-430, 170], [-370, 120], [-300, 70]], { col: INK, w: 2.6 }); draw('i-caption', 'draw', T(S.d, 'handwriting') + .1, .35);
  print('p-contact', PH.reich, 300, 40, { rot: 3, w: 130, ratio: .84, tone: 'bw', pbox: [.08, .08, .92, .86], from: [-440, 0], away: [1000, 0] }); arrive('p-contact', T(S.d, 'contact') - .3, .7);
  note('n-contact', ['CONTACT PRINT', 'SAME SIZE'], 480, 200, { rot: -2, px: 20 }); arrive('n-contact', T(S.d, 'print') - .2);
  // the negative's two edges carried down to the print's: the same width
  ink('i-same', [[241, -96], [241, -14]], { col: R, w: 2.6, head: 0 }); ink('i-same2', [[359, -96], [359, -14]], { col: R, w: 2.6, head: 0 });
  draw('i-same', 'draw', T(S.d, 'bigger'), .25); draw('i-same2', 'draw', T(S.d, 'bigger') + .15, .25);

  // ── SC05 · The signed autobiography ──
  const e0 = T(S.e, 'at');
  for (const [id, j] of [['env', 0], ['lens', .05], ['neg1', .1], ['p-contact', .12], ['n-cut', .15], ['n-acid', .15], ['n-caption', .18], ['n-contact', .2]]) leave(id, e0 - .4 + j, .7);
  for (const id of ['i-acid', 'i-caption', 'i-same', 'i-same2']) draw(id, 'draw', e0 - .4, .25, 1, 0);
  const LINES = ['Я, Фаминский Валерий, по профессии фотограф.', 'Снимать начал ещё школьником.', 'В годы войны служил при', 'фотолаборатории, снимал', 'на фронте до самого Берлина.', 'Все негативы сохранил сам,', 'каждый кадр подписан.', '', 'Прилагаю опись и контрольные отпечатки.'];
  node({ id: 'page', type: 'sheet', about: 'The typewritten autobiography, signed.', at: { x: -80, z: 0, rot: deg(-2) }, params: { img: 'typed-page', w: 400, ratio: ratio('typed-page'), lift: 7.0, light: .92, away: [-1100, 0],
    fields: [{ at: [.5, .13], text: 'АВТОБИОГРАФИЯ', px: 13, font: 'plexcyr', face: 'code', align: 'center', col: '#252320' }, ...LINES.map((s, i) => ({ at: [.11, .22 + i * .055], text: s, px: 8.4, font: 'plexcyr', face: 'code', col: '#2c2a26' })),
      { at: [.42, .82], text: 'В. Фаминский', px: 24, font: 'hand', face: 'strong', reveal: 'wipe', ch: 'type2', fit: .5, col: '#1f2a52' }],
    lines: [ringUV(.66, .8, .27, .055, 'a1')] } });
  node({ id: 'page-under', type: 'sheet', about: 'The page under it.', at: { x: -60, z: 14, rot: deg(2.5) }, params: { img: 'typed-page', w: 395, ratio: ratio('typed-page'), lift: 3, light: .9, away: [-1100, 0] } }); arrive('page-under', T(S.e, 'typewritten') - .55, .55);
  arrive('page', T(S.e, 'typewritten') - .45, .55); draw('page', 'type', T(S.e, 'typewritten') - .1, 1.6); draw('page', 'type2', T(S.e, 'signed'), .9); draw('page', 'a1', T(S.e, 'himself') - .1, .5);
  note('n-auto', 'AUTOBIOGRAPHY', -80, -290, { rot: 1.5, px: 28 }); arrive('n-auto', T(S.e, 'autobiography') - .3);
  note('n-signed', ['SIGNED BY', 'THE PHOTOGRAPHER'], 310, 215, { rot: -2.5, px: 22 }); arrive('n-signed', T(S.e, 'photographer') - .2);
  const sigZ = Math.round((.8 - .5) * 400 * ratio('typed-page')), sigX = Math.round(-80 + (.92 - .5) * 400);
  ink('i-signed', [[240, 205], [sigX + 90, Math.round((205 + sigZ) / 2) + 10], [sigX + 18, sigZ + 4]], { col: INK, w: 2.6 }); draw('i-signed', 'draw', T(S.e, 'himself') + .2, .35);
  const pile = [[PH.surrender, 330, -150, 12], [PH.street, 400, -60, -9], [PH.banner, 300, 10, 6], [PH.berzarin, 440, -200, -14]];
  pile.forEach(([ph, x, z, r], i) => { print(`snap-${i}`, ph, x, z, { rot: r, w: 170, lift: 10.0 + i * .3, away: [1000, 0] }); arrive(`snap-${i}`, T(S.e, 'pile') - .3 + i * .1, .4); });
  ink('i-x1', [[255, -255], [515, 75]], { head: 0, w: 5, y: 26 }); ink('i-x2', [[515, -255], [255, 75]], { head: 0, w: 5, y: 26 });
  draw('i-x1', 'draw', T(S.e, 'snapshots') + .1, .25); draw('i-x2', 'draw', T(S.e, 'snapshots') + .3, .25);
  const it = T(S.e, 'it');
  pile.forEach((_, i) => leave(`snap-${i}`, it - .1 + i * .05)); draw('i-x1', 'draw', it - .1, .2, 1, 0); draw('i-x2', 'draw', it - .1, .2, 1, 0); leave('n-signed', it); draw('i-signed', 'draw', it, .2, 1, 0);
  node({ id: 'box3', type: 'sheet', about: 'The archive, beside its author\'s life story.', at: { x: 330, z: -20, rot: deg(5) }, params: { img: 'archive-box', w: 330, ratio: ratio('archive-box'), lift: 7.0, light: .92, away: [1100, 0], ...BOX_IN } });
  arrive('box3', T(S.e, 'archive') - .25);
  ink('i-attach', [[180, -40], [120, -20], [90, 0]], { col: R, w: 3 }); draw('i-attach', 'draw', T(S.e, 'attached') - .2, .4);
  note('n-life', ['AN ARCHIVE', '+ HIS LIFE STORY'], 330, 230, { rot: 2, px: 22 }); arrive('n-life', T(S.e, 'life') - .3);

  // ── SC06 · An uncensored diary ──
  const f0 = T(S.f, 'what');
  for (const [id, j] of [['page', 0], ['page-under', .03], ['box3', .05], ['n-auto', .08], ['n-life', .1]]) leave(id, f0 - .45 + j, .7); draw('i-attach', 'draw', f0 - .45, .2, 1, 0);
  const DIARY = [[PH.street, 'envelopes'], [PH.surrender, 'held'], [PH.reich, 'uncensored'], [PH.banner, 'diary'], [PH.berzarin, 'pictures']];
  DIARY.forEach(([ph, word], i) => { const id = `d-${i}`; print(id, ph, -500 + i * 250, -30 + (i % 2 ? 22 : -14), { rot: (i % 2 ? 3 : -2.5), w: 220, ratio: ph === PH.berzarin ? 1.2 : .82, lift: 10.0 + i * .2, away: [0, -1000], ...(i === 0 || i === 3 ? { clip: [.7, .02, 4] } : {}) }); arrive(id, T(S.f, word) - .25, .45); });
  node({ id: 'map', type: 'sheet', about: 'An old map of Europe sliding in under the prints.', at: { x: 0, z: 20, rot: deg(-1) }, params: { img: 'map-of-europe', w: 1000, ratio: ratio('map-of-europe'), lift: 3, light: .82, sat: .5, from: [0, 900], away: [0, 1000] } });
  arrive('map', T(S.f, 'europe') - .6, 1.1);
  note('n-diary', 'AN UNCENSORED DIARY IN PICTURES', 0, -280, { rot: 1, px: 26 }); arrive('n-diary', T(S.f, 'diary') - .2);
  note('n-last', 'THE LAST DAYS OF THE WAR · 1945', 0, 270, { rot: -1, px: 22 }); arrive('n-last', T(S.f, 'last') - .2);
  leave('n-last', T(S.f, 'kept') + .2);
  note('n-front', ['NEVER MEANT TO BE', 'AT THE FRONT'], 0, 262, { rot: 1.5, px: 24, lines: [{ pts: [[.1, .9], [.5, .93], [.9, .88]], col: R, w: 3, ch: 'a1' }] }); arrive('n-front', T(S.f, 'never') - .25); draw('n-front', 'a1', T(S.f, 'front') - .1, .45);

  // ── SC07 · Nothing like the textbooks ──
  const g0 = T(S.g, 'these');
  DIARY.forEach((_, i) => leave(`d-${i}`, g0 - .5 + i * .06, .7)); leave('map', g0 - .2, .9); leave('n-diary', g0 - .4); leave('n-front', g0 - .4);
  print('p-his', PH.street, 285, -10, { rot: 3, w: 400, tone: 'bw', clip: [.22, .02, 6], away: [1100, 0] }); arrive('p-his', T(S.g, 'frames') - .2, .55);
  note('n-his', 'HIS FRAMES', 285, 262, { rot: -2, px: 28 }); arrive('n-his', T(S.g, 'look') - .1);
  node({ id: 'book', type: 'sheet', about: 'A history textbook page: the official war picture.', at: { x: -305, z: -10, rot: deg(-3) }, params: { img: 'textbook-page', w: 360, ratio: ratio('textbook-page'), lift: 7.0, light: .92, away: [-1100, 0],
    photo: PH.banner, pbox: [.12, .24, .9, .58], tone: 'bw',
    fields: [{ at: [.12, .12], text: 'ИСТОРИЯ СССР', px: 15, font: 'plexcyr', face: 'strong', col: '#262422' }, { at: [.12, .17], text: 'Учебник для 10 класса средней школы', px: 7, font: 'plexcyr', col: '#4a4743' },
      { at: [.12, .63], text: 'Знамя Победы — май 1945 года.', px: 7.6, font: 'plexcyr', face: 'strong', col: '#2a2826' },
      ...['Советские воины водрузили над Берлином', 'Знамя Победы. Героический подвиг народа', 'навсегда вошёл в историю.'].map((s, i) => ({ at: [.12, .69 + i * .05], text: s, px: 7, font: 'plexcyr', col: '#3a3835' }))] } });
  arrive('book', T(S.g, 'soviet') - .3, .55);
  note('n-book', 'THE TEXTBOOK WAR', -305, 262, { rot: 2, px: 26 }); arrive('n-book', T(S.g, 'textbooks') - .2);
  ink('i-neq1', [[-40, -30], [40, -30]], { head: 0, w: 5 }); ink('i-neq2', [[-40, 0], [40, 0]], { head: 0, w: 5 }); ink('i-neq3', [[25, -60], [-25, 30]], { head: 0, w: 5 });
  draw('i-neq1', 'draw', T(S.g, 'printed') - .1, .2); draw('i-neq2', 'draw', T(S.g, 'printed') + .1, .2); draw('i-neq3', 'draw', T(S.g, 'printed') + .3, .25);
  const why = T(S.g, 'reason');
  leave('p-his', why, .8); leave('book', why, .8); leave('n-his', why + .05); leave('n-book', why + .05); for (const id of ['i-neq1', 'i-neq2', 'i-neq3']) draw(id, 'draw', why, .2, 1, 0);
  tag('t-end', 'VALERY FAMINSKY', 'nobody knew his name', -110, -75, { rot: -4, w: 360 }); arrive('t-end', T(S.g, 'nobody') - .2);
  node({ id: 'glasses', type: 'sheet', about: 'A pair of thick glasses.', at: { x: 150, z: 70, rot: deg(-6) }, params: { img: 'thick-glasses', w: 420, ratio: ratio('thick-glasses'), lift: 30.0, light: .95 } });
  arrive('glasses', T(S.g, 'pair') - .1, .6);

  // ── the camera: almost straight down, drifting; closer on the lot, the box and the glasses ──
  const O = (x, z, dist, yaw = 0, pitch = 86) => [x, 0, z, yaw, pitch, dist, 24];
  node({ id: 'camera', type: 'camera', about: 'From above, a slow drift; closer where the story looks closer.', params: { orbit: O(-10, 0, 1790) } });
  const cam = [[0, O(-10, 0, 1790)], [T(S.a, 'someone') - .2, O(-20, 0, 1760)], [T(S.a, 'someone') + 1.1, O(-60, 20, 1380), 'eio'], [T(S.a, 'no') - .2, O(-60, 20, 1380)], [T(S.a, 'no') + .7, O(-10, 10, 1780), 'eio'],
    [T(S.b, 'how') - .3, O(10, 0, 1760), 'eio'], [T(S.c, 'inside') - .1, O(40, 10, 1760), 'eio'], [T(S.c, 'inside') + 1.3, O(60, 30, 1000), 'eio'], [T(S.d, 'a') - .1, O(60, 30, 1000)], [T(S.d, 'a') + .9, O(0, 0, 1790), 'eio'],
    [T(S.e, 'at'), O(-20, 0, 1770), 'eio'], [T(S.f, 'what'), O(0, 10, 1800), 'eio'], [T(S.f, 'all') + 2.2, O(0, 0, 1700), 'eio'], [T(S.g, 'reason'), O(0, 0, 1780), 'eio'], [L, O(110, 50, 1350), 'eio']];
  cam.forEach(([t, v, e]) => key('camera', 'orbit', t, v, e));

  // the tracks: one per node and channel, at moments on the chapter's clock (normalised to the take)
  let n = 0;
  const clips = [...K.entries()].map(([k, pts]) => {
    const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    return { id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
  });
  // the take's turn of the look: the references' neutral light (white key from the upper left, grey ambient, no warm
  // room), the paper near #e4e4e4 with its shadows a soft neutral grey
  // (2026-11-16, the creator: "shadows are constantly blinking") Two causes, both fixed for this take alone:
  // 1. the look aims its key and sizes its shadow box on whatever the camera looks at, every frame; this shot's camera
  //    never stops drifting, so the shadow map's texels slid under every still paper and things near the frame's edge
  //    fell in and out of the box. Here the key, its box and the fill stay put over the whole desk the chapter uses
  //    (±950 mm round the middle: 0.46 mm a texel), the box's depth held tight round the desk.
  // 2. the look's VSM shadows keep depth in half floats: ~7 mm of depth from a light 4 m away, about the height these
  //    papers float above the grid, so each frame's pixels fell either side of the test (blocky one frame, faint the
  //    next; measured 2026-11-16 over 33 ms). Here PCF (hardware depth compare), 16 taps compared at the receiver's own
  //    plane (the RAM board's soft key), turned by noise fixed to the shadow map's texels, not the screen's pixels, so a
  //    penumbra stays put under a drifting camera.
  const held = `const __HOLD = { x: 0, z: 0, half: 950, seen: new WeakSet() };
function __fit(camera) {
  const half = __HOLD.half, aim = __v.set(__HOLD.x, 0, __HOLD.z), R = half * 4;
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .2; s.far = R * 2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft; k.intensity = TUNE.key;
  __S.fill.position.set(aim.x + R * .6, R * .3, aim.z - R * .2); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  // the look's shadow-catching floor lies 0.06 mm under this take's desk: too close for the depth buffer, the two fought
  // block by block wherever a shadow fell and the blocks moved with every step of the camera. The desk takes the shadows.
  __S.floor.visible = false;
  return half;
}`;
  const soft = `const __PCF16 = \`float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		vec3 rdx = dFdx( shadowCoord.xyz ), rdy = dFdy( shadowCoord.xyz );
		float det = rdx.x * rdy.y - rdx.y * rdy.x;
		vec2 dz = abs( det ) > 1e-16 ? vec2( rdy.y * rdx.z - rdx.y * rdy.z, rdx.x * rdy.z - rdy.x * rdx.z ) / det : vec2( 0.0 );
		float g = length( dz ); if ( g > 2.5 ) { dz *= 2.5 / g; g = 2.5; }
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		if ( inFrustum && shadowCoord.z <= 1.0 ) {
			float radius = shadowRadius / shadowMapSize.x;
			float phi = interleavedGradientNoise( floor( shadowCoord.xy * shadowMapSize ) ) * PI2;
			float s = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				vec2 o = vogelDiskSample( i, 16, phi ) * radius;
				s += texture( shadowMap, vec3( shadowCoord.xy + o, shadowCoord.z + dot( o, dz ) - .06 * g * length( o ) ) );
			}
			shadow = s / 16.0;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	\`;
const __PCF16_PARS = (() => {
  const src = THREE.ShaderChunk.shadowmap_pars_fragment, a = src.indexOf('float getShadow( sampler2DShadow shadowMap'), b = src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  return a > 0 && b > a ? src.slice(0, a) + __PCF16 + src.slice(b) : null;
})();
// every material takes the soft PCF as it is first drawn (the take's papers are built as they first show)
function __steadyMaterials(scene) {
  if (!__PCF16_PARS) return;
  scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.isShaderMaterial || __HOLD.seen.has(m)) continue;
      __HOLD.seen.add(m);
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', __PCF16_PARS); };
      m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|pcf16'; };
      m.needsUpdate = true;
    }
  });
}
// the look's studio as it stands, but PCF from the first frame: a shadow type switched once the look had chosen VSM
// left every shadow out (2026-11-16)
function setup(scene, renderer) {
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = __S.bg = __backdrop();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__studioRoom(), .02).texture; scene.environmentIntensity = TUNE.env;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.bias = -.0003; key.shadow.normalBias = .12;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill));
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -.01; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
function render(renderer, scene, camera) {
  __fit(camera); __steadyMaterials(scene);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi; renderer.toneMappingExposure = TUNE.exposure;
  renderer.render(scene, camera);
}`;
  const look = {
    code: `${held}\n${soft}`,
    palette: { paper: '#e4e4e2', paperHi: '#ebebe9', paperLo: '#d2d2d0', shadow: '#2e2e2e' },
    tune: { exposure: 1.0, key: 1.5, keyColor: '#ffffff', fill: .18, fillColor: '#ffffff', hemi: .5, sky: '#ffffff', ground: '#d4d4d4', env: .45, room: .45, softbox: 1.6, shadow: .5, shadowSoft: 12, ao: 0, aoRadius: 4, vignette: .6, keyYaw: -35, keyPitch: 54 },
  };
  return { scene: scenes[0].id, length: L, dim: '3d', look, transition: { kind: 'cut', length: 0 }, instances: I, clips, span: scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes: 'Chapter 1 as one collage shot on graph paper (scripts/berlin-ch1-take.mjs), matched to the Vox references.' } };
}

export function write({ readGraph, writeGraph, DIR, MY, BOARD, KEY, CHAPTER, LOOK3D, ROOT }) {
  const motion = readGraph(DIR, BOARD);
  motion.look3d = LOOK3D;
  for (const [type, def] of Object.entries(TYPES)) motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  const seq = build({ ROOT, BOARD, CHAPTER });
  motion.sequences[KEY] = seq;
  motion.play = { ...motion.play, ...Object.fromEntries(seq.span.map(s => [s, KEY])) };
  writeGraph(DIR, BOARD, motion);
  console.log(`${KEY}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s · plays ${seq.span.join(', ')}`);
}

export async function frames({ API, BOARD, KEY, OUT, times }) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(KEY)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: times.length ? times : [1, 11, 20, 31, 41, 50, 53, 66, 74, 81, 86, 92, 97, 103, 111], width: Number(process.env.WIDTH ?? 1600) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 900));
  mkdirSync(OUT, { recursive: true });
  for (const f of j.frames) {
    const file = path.join(OUT, `${f.t.toFixed(1).padStart(5, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}
