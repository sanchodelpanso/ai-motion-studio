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
      clip: list([], '[u, v, rotation°]: a paper clip'), pin: list([], '[u, v]: a red push pin'), under: list([], '[[u, v], …]: an outline filled under the picture (what its gaps show)'), underCol: text('', 'that fill\'s colour'), away: list([0, -900], 'where out slides it, [dx, dz] mm'), from: list([], 'in slides it from here, [dx, dz] mm'), ink: num(0, '1: ink only, no shadow'),
    },
    channels: { ...DROP, type: num(1, 'its words typed (channel type)'), type2: num(1, 'its fields on type2'), type3: num(1, 'its fields on type3'), stamp: num(1, 'the stamp lands'), mark: num(1, 'the highlighter drawn'), a1: num(1, 'its lines on a1 drawn'), a2: num(1, 'on a2'), a3: num(1, 'on a3'), a4: num(1, 'on a4') },
  },
  printout: {
    about: 'A web page printed on paper lying on the desk: a 2016 Moscow antiques auction in Russian (its feed scrolls and stops on the lot of wartime negatives) or a search page (the query typed, no results).',
    size: [470, 340],
    params: { queries: list([], 'several searches, one after another on channel q'), img: text('', 'the paper (asset)'), mode: text('auction', 'auction | search'), w: num(470, 'width, mm'), ratio: num(.72, 'height over width'), lift: num(1, 'mm above the desk'), light: num(.92, 'light taken back'), lot: text('', 'the negatives lot\'s photo (asset)'), logo: text('', 'the search page\'s logo (asset)'), query: text('', 'the query'), away: list([0, -900], 'where out slides it') },
    channels: { ...DROP, scroll: num(0, 'the feed, in rows'), pick: num(0, 'the negatives lot lit'), mark: num(0, 'its count ringed'), type: num(1, 'the query typed'), none: num(0, 'the no-results line'), q: num(0, 'which of the queries') },
  },
  laptop: {
    about: 'A laptop of about 2016 open on the desk, no maker\'s mark, its screen lit: a Moscow antiques auction whose feed scrolls on the screen and stops on the lot of negatives, or a search page whose queries find nothing.',
    size: [304, 212],
    params: { w: num(304, 'the base\'s width, mm'), open: num(116, 'the lid, degrees from the base'), mode: text('auction', 'auction | search'), lot: text('', 'the negatives lot\'s photo (asset)'), logo: text('', 'the search page\'s logo (asset)'), query: text('', 'the query'), queries: list([], 'several searches, one after another on channel q'), url: text('', 'the auction page\'s address'), stamp: list([], '[text, u, v, rotation°, px]: a stamp across the screen on channel stamp'), glow: num(1.05, 'the screen\'s brightness (over 1.12 it blooms)'), from: list([], 'in slides it from here, [dx, dz] mm'), away: list([0, -900], 'where out slides it') },
    channels: { ...DROP, scroll: num(0, 'the feed, in rows'), pick: num(0, 'the pointer clicks the lot'), mark: num(0, 'its count ringed'), type: num(1, 'the query typed'), none: num(0, 'the no-results line'), q: num(0, 'which of the queries'), stamp: num(0, 'the stamp lands') },
  },
  box3d: {
    about: 'An archive box built in 3D: board walls and floor with thickness under a CC0 cardboard scan, a lid hinged at the back that swings open, rows of small envelopes standing inside with pencilled divider tabs, a typed label, a stamp on the lid.',
    size: [470, 330],
    params: { w: num(470, 'outer width, mm'), depth: num(.7, 'depth over width'), height: num(.26, 'height over width'), t: num(4, 'the board, mm'), rows: num(4, 'rows of envelopes across'), tex: text('', 'the cardboard scan\'s colour (asset)'), nrm: text('', 'its normal map (asset)'), tile: num(620, 'mm one tile of the scan covers'), sat: num(.55, 'the scan\'s colour, under 1 greyer'), tint: text('#d9cfc0', 'laid over it'), openDeg: num(112, 'the lid open, degrees'), label: list([], 'typed lines on the front label'), tabs: list([], 'what the divider tabs say, in turn'), captions: list([], 'each row\'s front envelope'), stamp: list([], '[text, sub, u, v, rotation°, px, colour] on the lid'), from: list([], 'in slides it from here, [dx, dz] mm'), away: list([-1100, 0], 'where out slides it') },
    channels: { ...DROP, open: num(1, 'the lid, 0 shut → 1 open'), stamp: num(1, 'the stamp lands') },
  },
  strip35: {
    about: 'A strip of 35 mm black-and-white negative: amber-brown base, sprocket holes, frames of real photos turned negative; or one frame cut from its roll.',
    size: [420, 60],
    params: { lensR: num(0, 'a round patch where it reads as a positive, mm (0 none)'), lensDy: num(0, 'that patch shifted across the strip, mm'), photos: list([], 'photo assets for its frames'), frames: num(5, 'how many frames'), fw: num(54, 'a frame\'s width, mm'), first: num(0, 'the first frame\'s number past 12'), cut: num(0, '1: one frame cut by hand'), lift: num(1, 'mm above the desk'), from: list([], 'in slides it from here, [dx, dz]'), away: list([0, 900], 'where out slides it') },
    channels: { ...DROP, lit: num(0, 'held up to light'), lensX: num(-1, 'the positive patch, mm from its left end (below 0 none)') },
  },
  magnifier: { about: 'A magnifying glass built in 3D, held above the desk: brass rim, convex glass that enlarges what lies under it, turned wooden handle.', size: [360, 180], params: { r: num(85, 'the lens radius, mm'), lift: num(42, 'the lens height above the desk'), tilt: num(10, 'the handle\'s fall, degrees'), from: list([], 'in slides it from here'), away: list([900, 500], 'where out slides it'), path: list([], 'a glide [[dx, dz], …] in its own frame, on channel u') }, channels: { ...DROP, u: num(0, 'along its glide, 0 → 1') } },
  lightbox: { about: 'A light table: a slim dark case, a frosted panel that glows warm white when switched on.', size: [640, 260], params: { w: num(640, 'the panel, mm'), d: num(260, 'the panel, mm'), h: num(18, 'the case height'), from: list([], 'in slides it from here'), away: list([0, 900], 'where out slides it') }, channels: { ...DROP, on: num(0, 'switched on, 0 → 1 (it flickers once)') } },
  glasses3d: { about: 'Old round glasses built in 3D: heavy dark frames, very thick concave lenses that make what is under them smaller.', size: [300, 140], params: { r: num(64, 'a lens radius, mm'), lift: num(14, 'the lenses above the desk'), from: list([], 'in slides it from here'), away: list([0, 900], 'where out slides it') }, channels: { ...DROP } },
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
  // a photo cropped to its window's shape (a print draws its photo into the window whole, so a 3:2 frame in a squarer
  // window came out squeezed)
  const fit = (photo, pbox, r) => { const f = doc.assets?.find(a => a.id === photo)?.file; if (!f) return undefined; const pa = f.width / f.height, wa = (pbox[2] - pbox[0]) / ((pbox[3] - pbox[1]) * r); if (Math.abs(pa - wa) < .02) return undefined;
    const k = pa > wa ? wa / pa : pa / wa, q = +((1 - k) / 2).toFixed(4); return pa > wa ? [q, 0, +(1 - q).toFixed(4), 1] : [0, q, 1, +(1 - q).toFixed(4)]; };
  const print = (id, photo, x, z, o = {}) => { const pbox = o.pbox ?? [.07, .07, .93, .84], r = o.ratio ?? .82, crop = o.crop ?? (photo && fit(photo, pbox, r)); return node({ id, type: 'sheet', about: o.about ?? `An old print of ${photo || 'nothing'}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'photo-card', w: o.w ?? 240, ratio: r, lift: o.lift ?? 8.0, light: .9,
    ...(photo && { photo }), pbox, tone: o.tone ?? 'sepia', ...(o.pfill && { pfill: o.pfill }), ...(crop && { crop }), ...(o.fields && { fields: o.fields }), ...(o.lines && { lines: o.lines }), ...(o.clip && { clip: o.clip }), away: o.away ?? [0, -900], ...(o.from && { from: o.from }) } }); };
  const card = (id, name, sub, x, z, o = {}) => node({ id, type: 'sheet', about: `An index card: ${name}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'index-card', w: o.w ?? 240, ratio: ratio('index-card'), lift: o.lift ?? 9.0, light: .92,
    fields: [{ at: [.08, .44], text: name, px: o.px ?? 17, font: 'marker', fit: .84, col: INK }, ...(sub ? [{ at: [.08, .72], text: sub, px: 15, font: 'hand', face: 'strong', fit: .84, col: '#3b3a6a' }] : [])], away: o.away ?? [900, 0], ...(o.lines && { lines: o.lines }) } });
  const ink = (id, pts, o = {}) => node({ id, type: 'ink', about: o.about ?? 'A marker stroke.', params: { pts, w: o.w ?? 3, col: o.col ?? R, head: o.head ?? 1, y: o.y ?? 24 } });
  const X = (ch1, ch2, col = R, w = 4) => [{ pts: [[.14, .16], [.5, .5], [.86, .84]], col, w, ch: ch1 }, { pts: [[.86, .14], [.5, .52], [.13, .86]], col, w, ch: ch2 }];
  const ringUV = (cu, cv, ru, rv, ch = 'a1', col = R, w = 2.4) => ({ pts: Array.from({ length: 22 }, (_, i) => { const a = -2.3 + i / 21 * 6.9; return [+(cu + Math.cos(a) * ru * (1 + .03 * Math.sin(i * 2))).toFixed(4), +(cv + Math.sin(a) * rv).toFixed(4)]; }), col, w, ch });
  const ringXZ = (cx, cz, rx, rz) => Array.from({ length: 24 }, (_, i) => { const a = -2.3 + i / 23 * 6.9; return [+(cx + Math.cos(a) * rx * (1 + .03 * Math.sin(i * 2))).toFixed(1), +(cz + Math.sin(a) * rz).toFixed(1)]; });

  // Valery Faminsky's own frames (the creator's berlin and crimea folders, 2026-11-16), where the first cuts had the
  // board's May 1945 pictures standing in for them
  const FR = {
    reich: '575-berlin-germany-may-1945', // the Reichstag in ruins: his view of what Khaldei staged
    bleibt: '499-one-of-the-many-inscriptions-berlin', // "Berlin bleibt deutsch!" on a wall
    tank: '523-the-only-survivor-of-a-tank-crew-the', dogs: '522-dogs-carrying-a-wounded-man-to-an-ev', trams: '486-berlin-germany-may-1945',
    drum: '493-berlin-germany-may-1945', column: '509-berlin-germany-may-1945', clean: '563-berliners-cleaning-the-street-near-t',
    flag: '491-dispatch-of-the-victory-flag-to-mosc', blood: '535-blood-transfusion-to-a-wounded-man-i', carry: '524-carrying-a-wounded-man-to-the-medica',
    walk: '547-berlin-germany-may-1945', paper: '530-berlin-germany-may-1945', kids: '550-war-and-children-east-germany-april', street: '557-berlin-germany-may-1945', repat: '552-soviet-repatriates-berlin-germany-ma',
    sevast: '593-sevastopol-12-may-1944', ambul: '617-soviet-air-ambulances-at-the-cherson', plane: '621-evacuation-of-the-wounded-to-the-mai',
  };
  for (const id of Object.values(FR)) if (!doc.assets?.some(a => a.id === id && a.file)) throw new Error(`no picture ${id}`);
  // the 3D box's board: a CC0 scan of cardboard (ambientCG Cardboard004, the board's Textures folder), drawn greyer
  // and browner than the scan's new-carton orange (the creator's still of the box: old grey-brown board)
  const BOARD3D = { tex: 'cardboard-scan', nrm: 'cardboard-scan-normal', sat: .32, tint: '#cbbfae', tile: 900, tabs: ['IV · 1944', 'V · 1944', 'III · 1945', 'IV · 1945', 'V · 1945'], label: ['НЕГАТИВЫ', '1941 – 1945'] };
  const S = { a: 'listing', b: 'no-trace', c: 'bought', d: 'envelope', e: 'autobiography', f: 'diary', g: 'unlike-textbooks' };

  // ── 2026-11-16, second cut (the creator's review: too literal, flat pacing, a static top-down camera) ──
  // The desk is a row of stations the camera travels between, tilted, turning, pushing in: the cold open (the staged
  // flag, his raw frames), the auction and its lightbox, the name and the search, the box and the envelope under the
  // glass, the autobiography, the map. It ends where it opened. Objects carry the story; the few marks left are stamps,
  // a ring and a route; English subtitles (overlay.js) translate what is written in Russian.
  const ST = { open: [0, 0], auction: [1600, 0], search: [1600, 950], box: [0, 950], auto: [-1600, 950], map: [-1600, 0] };
  const at = (st, dx, dz, r = 0) => ({ x: ST[st][0] + dx, z: ST[st][1] + dz, rot: deg(r) });
  node({ id: 'desk', type: 'graph-desk', about: 'The graph-paper desk.' });
  // what lies at the edges of each station, so a travelling frame always crosses paper
  const DRESS = [['pen', 'open', -560, -300, -34, 'pen', 390, 4], ['scrap', 'open', 620, -330, 9, 'notebook-scrap', 380, .4], ['kraft', 'open', -690, 345, -12, 'kraft-envelope', 420, .3],
    ['scrap-b', 'auction', 650, -320, -6, 'notebook-scrap', 360, .4], ['map-c', 'search', 700, 330, 14, 'map-of-europe', 420, .35], ['kraft-d', 'box', -660, 340, 8, 'kraft-envelope', 400, .3],
    ['scrap-e', 'auto', -640, -320, 7, 'notebook-scrap', 360, .4], ['pen-f', 'map', 560, 330, 24, 'pen', 360, 4]];
  for (const [id, st, dx, dz, r, img, w, lift] of DRESS) node({ id, type: 'sheet', about: 'Something lying at the edge of the desk.', at: at(st, dx, dz, r), params: { img, w, ratio: ratio(img), lift: lift * 5 > 2 ? lift * 5 : 2, ...(img === 'map-of-europe' && { light: .82, sat: .45 }), ...(img === 'kraft-envelope' && { sat: .7 }) } });

  // ── COLD OPEN: the staged flag, then his frames ──
  const flagCap = [{ at: [.07, .955], text: '2 MAY 1945 · YEVGENY KHALDEI · TASS', px: 7.5, font: 'plexcyr', col: '#3b3732' }];
  print('flag', 'khaldei-reichstag-flag', 40, -20, { rot: -2, w: 470, ratio: .82, tone: 'bw', pbox: [.06, .06, .94, .86], fields: flagCap, away: [0, -1100] });
  arrive('flag', T(S.a, 'this') - .15, .5);
  node({ id: 'st-staged', type: 'sheet', about: 'STAGED, stamped over the flag.', at: at('open', 150, 120, -9), params: { w: 260, ratio: .32, lift: 14, ink: 1, stamp: ['STAGED', '', .5, .5, 0, 36], away: [0, -1100] } });
  node({ id: 'st-retouched', type: 'sheet', about: 'RETOUCHED, stamped over the flag.', at: at('open', -120, 150, 7), params: { w: 330, ratio: .3, lift: 15, ink: 1, stamp: ['RETOUCHED', '', .5, .5, 0, 30], away: [0, -1100] } });
  for (const [id, w] of [['st-staged', 'staged'], ['st-retouched', 'retouched']]) { key(id, 'stamp', 0, 0); key(id, 'stamp', T(S.a, w), 0); key(id, 'stamp', T(S.a, w) + .25, 1, 'eout'); }
  // "printed in Soviet history books for generations": the flag leaves; a textbook page with it drops, then two more
  const book = (id, dx, dz, r) => node({ id, type: 'sheet', about: 'A Soviet history textbook page, the flag on it.', at: at('open', dx, dz, r), params: { img: 'textbook-page', w: 340, ratio: ratio('textbook-page'), lift: { 'book-3': 6, 'book-2': 8.5, 'book-1': 11 }[id], light: .92, away: [-1200, 0], photo: 'khaldei-reichstag-flag', pbox: [.12, .24, .9, .58], tone: 'bw',
    fields: [{ at: [.12, .12], text: 'ИСТОРИЯ СССР', px: 15, font: 'plexcyr', face: 'strong', col: '#262422' }, { at: [.12, .17], text: 'Учебник для средней школы', px: 7, font: 'plexcyr', col: '#4a4743' }, { at: [.12, .63], text: 'Знамя Победы над рейхстагом.', px: 7.6, font: 'plexcyr', face: 'strong', col: '#2a2826' }, ...['Советские воины водрузили над Берлином', 'Знамя Победы. Подвиг народа', 'навсегда вошёл в историю.'].map((t, i) => ({ at: [.12, .69 + i * .05], text: t, px: 7, font: 'plexcyr', col: '#3a3835' }))] } });
  book('book-1', -330, 10, -4); book('book-2', -300, 30, 3); book('book-3', -350, -5, -1);
  leave('flag', T(S.a, 'printed') - .1, .6); leave('st-staged', T(S.a, 'printed') - .05, .6); leave('st-retouched', T(S.a, 'printed'), .6);
  arrive('book-3', T(S.a, 'printed'), .45); arrive('book-2', T(S.a, 'books') - .1, .4); arrive('book-1', T(S.a, 'generations') - .05, .4);
  // "And this is how it looked to a man who was never meant to be at the front": his frames slam down, one on each beat
  // (his Reichstag first, against the staged flag on the same building; then a wall's "Berlin bleibt deutsch!", the one
  // man left of a tank's crew, dogs pulling a wounded man)
  const RAW = [[FR.reich, 180, -60, 6, 'this', 1], [FR.bleibt, 330, 120, -8, 'looked', 0], [FR.tank, 90, 150, 4, 'man', 0], [FR.dogs, 400, -150, -5, 'front', 0]];
  RAW.forEach(([ph, dx, dz, r, word, nth], i) => { const id = `raw-${i}`; print(id, ph, ST.open[0] + dx, ST.open[1] + dz, { rot: r, w: 300 - i * 20, tone: 'bw', lift: 10 + i * 1.5, away: [700, 900] }); arrive(id, T(S.a, word, nth) - .12, .22); });
  // "For seventy-one years, nobody saw these pictures": a kraft envelope slides over them; "Nobody even knew his name": a blank tag
  node({ id: 'cover', type: 'sheet', about: 'An old kraft envelope sliding over his pictures.', at: at('open', 230, 20, 5), params: { img: 'kraft-envelope', w: 560, ratio: ratio('kraft-envelope'), lift: 18, sat: .75, from: [900, -60], away: [0, -1200] } });
  arrive('cover', T(S.a, 'nobody') - .3, .9);
  tag('t-blank', '?', '', 260, 30, { rot: -6, w: 300, px: 44, lift: 20, away: [0, -1200] }); arrive('t-blank', T(S.a, 'nobody', 1) - .1, .45);

  // ── THE LISTING (2016) ──
  // (2026-11-16, the creator: "make sure website is scrolled on laptop not on paper") the page on a laptop's screen
  const auction = node({ id: 'auction', type: 'laptop', about: 'A laptop: the Moscow auction page, its feed scrolling on the screen and stopping on the negatives.', at: at('auction', -120, -10, -1.5), params: { mode: 'auction', w: 304, lot: FR.trams, away: [0, -1300] } });
  note('n-moscow', 'MOSCOW · 2016', ST.auction[0] - 400, ST.auction[1] + 150, { rot: -4 }); arrive('n-moscow', T(S.a, 'sixteen') - .2);
  tag('t-bondar', 'ARTHUR BONDAR', 'documentary photographer · Ukraine', ST.auction[0] + 290, ST.auction[1] - 200, { rot: 8, w: 300, away: [0, -1300] }); arrive('t-bondar', T(S.a, 'arthur') - .2);
  // the feed runs in quick flicks (a mouse wheel's notches), slows, and stops on the lot
  key(auction, 'scroll', 0, 0); const sc0 = T(S.a, 'scrolling');
  [[0, 0], [.35, .9], [.55, .9], [.9, 1.9], [1.1, 1.9], [1.45, 2.8], [1.7, 2.8]].forEach(([dt, v]) => key(auction, 'scroll', sc0 + dt, v, 'eout'));
  key(auction, 'scroll', T(S.a, 'one') - .1, 3.3, 'eout'); key(auction, 'scroll', T(S.a, 'stopped') + .25, 4.45, 'eout');
  draw(auction, 'pick', T(S.a, 'stopped'), .35); draw(auction, 'mark', T(S.a, 'five'), .6);
  // "No prints, no postcards": a print and a postcard flick in and are swept away
  print('p-not', FR.column, ST.auction[0] - 430, ST.auction[1] + 220, { rot: -7, w: 200, away: [-900, 300] }); arrive('p-not', T(S.a, 'prints') - .2, .25);
  node({ id: 'c-not', type: 'sheet', about: 'A postcard, which the lot is not.', at: at('auction', 330, 60, 6), params: { img: 'postcard-back', w: 230, ratio: ratio('postcard-back'), lift: 8, away: [900, 300] } }); arrive('c-not', T(S.a, 'postcards') - .2, .25);
  leave('p-not', T(S.a, 'these', 1) - .3, .45); leave('c-not', T(S.a, 'these', 1) - .25, .45);
  // "These were the original strips…": a lightbox switches on beside the page and the strip slides onto it
  node({ id: 'lightbox', type: 'lightbox', about: 'A light table beside the page; it switches on for the negatives.', at: at('auction', 160, 300, -2), params: { w: 600, d: 230 } });
  key('lightbox', 'on', 0, 0); key('lightbox', 'on', T(S.a, 'original') - .2, 0); key('lightbox', 'on', T(S.a, 'original') + .25, 1, 'linear');
  node({ id: 'film', type: 'strip35', about: 'The original 35 mm strip on the lightbox.', at: at('auction', 160, 300, -2), params: { photos: [FR.reich, FR.bleibt, FR.trams, FR.drum, FR.column, FR.clean], frames: 6, fw: 82, lift: 21, from: [-900, 0], away: [0, 1200] } });
  arrive('film', T(S.a, 'strips') - .15, .8); draw('film', 'lit', T(S.a, 'strips') + .4, .6);

  // ── THE NAME, AND NOTHING ──
  tag('t-faminsky', 'VALERY FAMINSKY', 'the photographer', ST.search[0] - 260, ST.search[1] - 40, { rot: -4, w: 430, px: 32, away: [-1200, -100], lines: [ringUV(.69, .45, .28, .24, 'a1')] });
  arrive('t-faminsky', T(S.b, 'valery') - .3, .5);
  const NAMES = [['YEVGENY KHALDEI', 'TASS'], ['DMITRI BALTERMANTS', 'Izvestia'], ['MAX ALPERT', 'TASS'], ['GEORGY ZELMA', 'Izvestia'], ['ARKADY SHAIKHET', 'Front-line Illustration']];
  const FAN = [[200, -230, -8], [330, -150, -2], [430, -40, 5], [300, 80, 9], [180, 190, 3]];
  NAMES.forEach(([n, sub], i) => { const id = `card-${i}`; card(id, n, sub, ST.search[0] + FAN[i][0], ST.search[1] + FAN[i][1], { rot: FAN[i][2], w: 215, away: [1100, 0] }); arrive(id, T(S.b, 'photography') + i * .12, .3); });
  draw('t-faminsky', 'a1', T(S.b, 'never'), .45);
  node({ id: 'w-q', type: 'word', about: 'A question mark by the name.', at: at('search', -10, -150, 8), params: { text: '?', px: 70, col: R } }); draw('w-q', 'draw', T(S.b, 'heard'), .3);
  const so = T(S.b, 'so');
  NAMES.forEach((_, i) => leave(`card-${i}`, so - .45 + i * .04, .45)); leave('t-faminsky', so - .45, .5); draw('w-q', 'draw', so - .5, .2, 1, 0);
  // the laptop slides in: the name typed into a search, then three more searches, all empty; 0 RESULTS stamped across it
  node({ id: 'google', type: 'laptop', about: 'The laptop: the name typed into a search, then three more searches, all empty, 0 RESULTS stamped across the screen.', at: at('search', -90, 10, 1.5), params: { mode: 'search', w: 304, logo: 'google-logo', query: 'Valery Faminsky', queries: ['Valery Faminsky', 'Faminsky article', 'Faminsky exhibition', 'Faminsky photograph'], stamp: ['0 RESULTS', .66, .72, -8, 15], from: [-760, 40], away: [-1300, 0] } });
  arrive('google', T(S.b, 'typed') - .45, .5);
  // the name typed fast, nothing; then three quick searches on "article", "exhibition", "photograph", each nothing
  key('google', 'q', 0, 0); key('google', 'type', 0, 0); key('google', 'none', 0, 0);
  key('google', 'type', T(S.b, 'typed') + .15, 0); key('google', 'type', T(S.b, 'google') + .1, 1, 'linear');
  key('google', 'none', T(S.b, 'nothing') - .35, 0); key('google', 'none', T(S.b, 'nothing') - .1, 1, 'eout');
  [['article', 1], ['exhibition', 2], ['photograph', 3]].forEach(([w, qi]) => {
    const t = T(S.b, w); key('google', 'q', t - .55, qi - 1); key('google', 'q', t - .5, qi);
    key('google', 'none', t - .52, 1); key('google', 'none', t - .5, 0); key('google', 'type', t - .52, 1); key('google', 'type', t - .5, 0); key('google', 'type', t - .1, 1, 'linear'); key('google', 'none', t + .05, 0); key('google', 'none', t + .2, 1, 'eout');
  });
  key('google', 'stamp', 0, 0); key('google', 'stamp', T(S.b, 'nothing'), 0); key('google', 'stamp', T(S.b, 'nothing') + .22, 1, 'eout');
  // "How does a man shoot nearly five hundred frames… and leave no trace at all?": his strip beside the empty search
  node({ id: 'film2', type: 'strip35', about: 'Nearly five hundred frames: a strip of them beside the empty search.', at: at('search', 360, -200, -8), params: { photos: [FR.sevast, FR.ambul, FR.walk, FR.paper], frames: 4, fw: 70, first: 20, lift: 10, from: [900, 0], away: [1200, 0] } });
  arrive('film2', T(S.b, 'five') - .1, .6);
  print('p-who', '', ST.search[0] + 380, ST.search[1] + 130, { rot: 4, w: 220, ratio: 1.2, pfill: '#8d8880', pbox: [.08, .07, .92, .82], fields: [{ at: [.5, .58], text: '?', px: 110, font: 'marker', align: 'center', col: R }], away: [1200, 0] });
  arrive('p-who', T(S.b, 'trace') - .25, .35);

  // ── BOUGHT; THE BOX ──
  tag('t-bondar2', 'ARTHUR BONDAR', 'met the sellers', ST.box[0] + 420, ST.box[1] - 190, { rot: 7, w: 280, away: [1100, 0] }); arrive('t-bondar2', T(S.c, 'met') - .2, .35);
  // (2026-11-16, the creator: "make box real 3d … it feels flat when camera moves or zoom to box") the box built in 3D:
  // it drops shut, SOLD lands on its lid, and on "Inside" the lid swings open on the rows of envelopes
  node({ id: 'box', type: 'box3d', about: 'The box, in 3D: shut, SOLD stamped on its lid; then open on rows of small paper envelopes.', at: at('box', 40, 20, -3), params: { w: 470, ...BOARD3D, stamp: ['SOLD', '', .5, .56, -6, 52], away: [-1100, 0] } });
  arrive('box', T(S.c, 'bought') - .3, .45); key('box', 'stamp', 0, 0); key('box', 'stamp', T(S.c, 'spot'), 0); key('box', 'stamp', T(S.c, 'spot') + .22, 1, 'eout');
  key('box', 'open', 0, 0); key('box', 'open', T(S.c, 'inside') - .2, 0); key('box', 'open', T(S.c, 'inside') + .8, 1, 'eio');

  // ── UNDER THE GLASS ──
  // the box goes; on a second lightbox, a strip of the negatives and one envelope; the glass glides along the strip, and
  // inside its lens the negative reads as a positive (the strip draws that window where the glass is)
  const e0 = T(S.d, 'then');
  leave('box', e0 - .3, .7); leave('t-bondar2', e0 - .3, .6);
  node({ id: 'lightbox2', type: 'lightbox', about: 'A light table with a strip of the negatives.', at: at('box', 60, -170, 1), params: { w: 640, d: 210 } });
  arrive('lightbox2', e0 - .2, .5); key('lightbox2', 'on', 0, 0); key('lightbox2', 'on', e0 + .2, 0); key('lightbox2', 'on', e0 + .55, 1, 'linear');
  const STRIP = { fw: 96, frames: 6 }, stripL = STRIP.frames * (STRIP.fw * 1.06) + STRIP.fw * .4;
  node({ id: 'strip-e', type: 'strip35', about: 'A strip of the negatives on the lightbox, read through the glass.', at: at('box', 60, -170, 1), params: { photos: [FR.clean, FR.flag, FR.blood, FR.carry, FR.reich, FR.street], frames: STRIP.frames, fw: STRIP.fw, lift: 21, lensR: 84, lensDy: -24, from: [-1000, 0], away: [0, -1200] } });
  arrive('strip-e', e0 - .1, .6); draw('strip-e', 'lit', e0 + .5, .5);
  // the glass: from the strip's left end to its right, its lens 74 mm wide in the strip's frame
  const gx0 = ST.box[0] + 60 - stripL / 2 + 70, gx1 = ST.box[0] + 60 + stripL / 2 - 70, gz = ST.box[1] - 170;
  node({ id: 'lens', type: 'magnifier', about: 'The magnifying glass gliding along the negatives: positives inside its lens.', at: { x: gx0, z: gz, rot: deg(-28) }, params: { r: 78, lift: 46, tilt: 9, from: [500, 420], away: [400, 700], path: [[0, 0], [Math.round((gx1 - gx0) * Math.cos(deg(-28))), Math.round((gx1 - gx0) * Math.sin(deg(-28)))]] } });
  arrive('lens', T(S.d, 'magnifying') - .3, .7);
  const glide = [[T(S.d, 'glass') - .1, 0], [T(S.d, 'hand') + .2, 1]];
  key('lens', 'u', 0, 0); glide.forEach(([t, v], i) => key('lens', 'u', t, v, i ? 'eio' : undefined));
  // the strip's window follows the lens: mm from the strip's left end (the lens sits a little left of where its node is
  // laid at the strip's angle; the two keep the same clock)
  key('strip-e', 'lensX', 0, -1); key('strip-e', 'lensX', glide[0][0] - .2, -1); key('strip-e', 'lensX', glide[0][0] - .19, 70); key('strip-e', 'lensX', glide[1][0], stripL - 70, 'eio');
  key('strip-e', 'lensX', T(S.d, 'wrapped') - .3, stripL - 70); key('strip-e', 'lensX', T(S.d, 'wrapped') - .29, -1);
  leave('lens', T(S.d, 'wrapped') - .3, .7);
  // "wrapped in acid-free paper, captioned in handwriting": the envelope; the camera goes close; the caption writes itself
  node({ id: 'env', type: 'sheet', about: 'One envelope, its caption written by hand.', at: at('box', -110, 150, -3), params: { img: 'negative-envelope', w: 420, ratio: ratio('negative-envelope'), lift: 7, light: .92, away: [-1100, 0],
    fields: [{ at: [.14, .62], text: 'Берлин, май 1945', px: 24, font: 'hand', face: 'strong', reveal: 'wipe', col: '#23262e' }, { at: [.14, .77], text: 'Рейхстаг', px: 19, font: 'hand', reveal: 'wipe', col: '#23262e' }] } });
  arrive('env', T(S.d, 'envelopes') - .2, .45); draw('env', 'type', T(S.d, 'captioned'), 1.1);
  // "…paired with a tiny contact print, a positive no bigger than the negative itself": the cut frame and its print
  node({ id: 'neg1', type: 'strip35', about: 'One frame, cut from its roll by hand.', at: at('box', 300, 120, -4), params: { photos: [FR.clean], frames: 1, fw: 120, cut: 1, lift: 11, from: [-300, -240], away: [1000, 0] } });
  arrive('neg1', T(S.d, 'cut') - .2, .6);
  print('p-contact', FR.clean, ST.box[0] + 300, ST.box[1] + 290, { rot: 3, w: 130, ratio: .84, tone: 'bw', pbox: [.08, .08, .92, .86], from: [-420, 0], away: [1000, 0] }); arrive('p-contact', T(S.d, 'contact') - .3, .5);
  ink('i-same', [[ST.box[0] + 241, ST.box[1] + 176], [ST.box[0] + 241, ST.box[1] + 250]], { col: R, w: 2.6, head: 0 }); ink('i-same2', [[ST.box[0] + 359, ST.box[1] + 176], [ST.box[0] + 359, ST.box[1] + 250]], { col: R, w: 2.6, head: 0 });
  draw('i-same', 'draw', T(S.d, 'bigger'), .25); draw('i-same2', 'draw', T(S.d, 'bigger') + .12, .25);

  // ── THE AUTOBIOGRAPHY ──
  const LINES = ['Я, Фаминский Валерий, по профессии фотограф.', 'Снимать начал ещё школьником.', 'В годы войны служил при', 'фотолаборатории, снимал', 'на фронте до самого Берлина.', 'Все негативы сохранил сам,', 'каждый кадр подписан.', '', 'Прилагаю опись и контрольные отпечатки.'];
  node({ id: 'page-under', type: 'sheet', about: 'The page under it.', at: at('auto', 20, 14, 2.5), params: { img: 'typed-page', w: 395, ratio: ratio('typed-page'), lift: 3, light: .9, away: [0, -1300] } });
  node({ id: 'page', type: 'sheet', about: 'The typewritten autobiography, signed.', at: at('auto', 0, 0, -2), params: { img: 'typed-page', w: 400, ratio: ratio('typed-page'), lift: 7, light: .92, away: [0, -1300],
    fields: [{ at: [.5, .13], text: 'АВТОБИОГРАФИЯ', px: 13, font: 'plexcyr', face: 'code', align: 'center', col: '#252320' }, ...LINES.map((t, i) => ({ at: [.11, .22 + i * .055], text: t, px: 8.4, font: 'plexcyr', face: 'code', col: '#2c2a26' })),
      { at: [.42, .82], text: 'В. Фаминский', px: 24, font: 'hand', face: 'strong', reveal: 'wipe', ch: 'type2', fit: .5, col: '#1f2a52' }],
    lines: [ringUV(.66, .8, .27, .055, 'a1')] } });
  arrive('page-under', T(S.e, 'typewritten') - .5, .45); arrive('page', T(S.e, 'typewritten') - .4, .45);
  draw('page', 'type', T(S.e, 'typewritten') - .1, 1.5); draw('page', 'type2', T(S.e, 'signed'), .9); draw('page', 'a1', T(S.e, 'himself') - .1, .45);
  // "This was no pile of snapshots": a handful tossed down beside it, then swept away
  const pile = [[FR.walk, 330, -120, 12], [FR.kids, 400, -40, -9], [FR.repat, 300, 30, 6], [FR.street, 440, -180, -14]];
  pile.forEach(([ph, dx, dz, r], i) => { const id = `snap-${i}`; print(id, ph, ST.auto[0] + dx, ST.auto[1] + dz, { rot: r, w: 170, lift: 10 + i * 1.5, away: [1000, 200] }); arrive(id, T(S.e, 'pile') - .25 + i * .08, .3); leave(id, T(S.e, 'it') - .1 + i * .04, .45); });
  node({ id: 'box3', type: 'box3d', about: 'The archive, open, beside its author\'s life story.', at: at('auto', 360, -10, 5), params: { w: 330, rows: 3, ...BOARD3D, away: [1100, 0] } });
  arrive('box3', T(S.e, 'archive') - .25, .4);
  ink('i-attach', [[ST.auto[0] + 200, ST.auto[1] - 30], [ST.auto[0] + 150, ST.auto[1] - 10], [ST.auto[0] + 110, ST.auto[1] + 6]], { col: R, w: 3 }); draw('i-attach', 'draw', T(S.e, 'attached') - .2, .35);

  // ── THE MAP: FROM CRIMEA TO BERLIN ──
  // the map lies at its station; the diary's prints drop along it; on "from Crimea to Berlin" a red line runs from the
  // Crimean coast up to Berlin, a pin at each end (placed by eye on the generated map: illustrative, not surveyed)
  const mw = 1000, md = mw * ratio('map-of-europe');
  node({ id: 'map', type: 'sheet', about: 'A map of Europe at its station.', at: at('map', 0, 20, -1), params: { img: 'map-of-europe', w: mw, ratio: ratio('map-of-europe'), lift: 2.5, light: .82, sat: .55 } });
  const MAPPT = (u, v) => [ST.map[0] + (u - .5) * mw, ST.map[1] + 20 + (v - .5) * md];
  const crimea = MAPPT(.695, .635), berlin = MAPPT(.48, .51);
  // his diary in order: Crimea in spring 1944 by the Crimean end of the road (Sevastopol, an air ambulance taking the
  // wounded off), then Germany in spring 1945 by the Berlin end (the Victory banner sent off to Moscow, a band in the
  // street, a transfusion in a regimental infirmary)
  const DIARY = [[FR.sevast, .86, .79], [FR.plane, .56, .84], [FR.flag, .3, .29], [FR.drum, .63, .25], [FR.blood, .35, .71]];
  DIARY.forEach(([ph, u, v], i) => { const [x, z] = MAPPT(u, v), id = `d-${i}`; print(id, ph, x, z, { rot: (i % 2 ? 4 : -3), w: 170, lift: 12 + i, away: [0, -1200], ...(i === 0 || i === 3 ? { clip: [.7, .02, 4] } : {}) }); arrive(id, T(S.f, ['envelopes', 'held', 'uncensored', 'diary', 'pictures'][i]) - .2, .35); });
  const route = [crimea, MAPPT(.66, .575), MAPPT(.61, .535), MAPPT(.555, .515), berlin].map(([x, z]) => [Math.round(x), Math.round(z)]);
  node({ id: 'route', type: 'ink', about: 'His road, from Crimea to Berlin, in red ink.', params: { pts: route, w: 5, col: R, head: 1, y: 26 } });
  key('route', 'draw', 0, 0); key('route', 'draw', T(S.f, 'crimea') - .1, 0); key('route', 'draw', T(S.f, 'berlin') + .5, 1, 'eio');
  for (const [id, [x, z], word] of [['pin-c', crimea, 'crimea'], ['pin-b', berlin, 'berlin']]) { node({ id, type: 'sheet', about: 'A red pin.', at: { x, z }, params: { w: 30, ratio: 1, lift: 3, ink: 1, pin: [.5, .5] } }); arrive(id, T(S.f, word) - .1, .3); }

  // ── THE TEXTBOOK AND HIS FRAMES; THE GLASSES ──
  const g0 = T(S.g, 'these');
  // back at the cold open's place: his frame, and the staged flag sliding over it and away, beat after beat (a wipe)
  print('p-his', FR.reich, ST.open[0] + 20, ST.open[1] - 10, { rot: 2, w: 440, tone: 'bw', lift: 22, clip: [.22, .02, 6], away: [1100, 0] });
  arrive('p-his', g0 - .2, .45);
  print('p-flag2', 'khaldei-reichstag-flag', ST.open[0] + 20, ST.open[1] - 10, { rot: -1, w: 440, tone: 'bw', lift: 26, fields: flagCap, from: [-900, 0], away: [1100, 0] });
  key('p-flag2', 'in', 0, 0); [['nothing', 1], ['like', 0], ['soviet', 1], ['printed', 0], ['history', 1], ['textbooks', 0]].forEach(([w, v]) => { key('p-flag2', 'in', T(S.g, w) - .12, 1 - v); key('p-flag2', 'in', T(S.g, w) + .1, v, 'eio'); });
  const why = T(S.g, 'reason');
  leave('p-his', T(S.g, 'and') - .3, .6);
  // the cold open's textbook pages and covered frames left at this station go when the glasses come
  for (const id of ['book-1', 'book-2', 'book-3', 'cover', 't-blank', 'raw-0', 'raw-1', 'raw-2', 'raw-3']) leave(id, g0 - .6, .6);
  tag('t-end', 'VALERY FAMINSKY', 'THE NAME NOBODY KNEW', ST.open[0] - 430, ST.open[1] - 60, { rot: -4, w: 360 }); arrive('t-end', T(S.g, 'nobody') - .2, .4);
  node({ id: 'glasses', type: 'glasses3d', about: 'His thick glasses: concave lenses that make the desk smaller through them.', at: at('open', 90, 60, -8), params: { r: 64, lift: 13 } });
  arrive('glasses', T(S.g, 'pair') - .15, .55);

  // ── the camera: tilted, turning, travelling between stations, pushing in; focus on what it looks at ──
  // O: [target x, y, z, yaw°, pitch°, distance, lens°]
  const C = (st, dx, dz, yaw, pitch, dist, y = 0) => [ST[st][0] + dx, y, ST[st][1] + dz, yaw, pitch, dist, 26];
  // looking square at a laptop's screen (laptop.js, a 304 mm base, the lid at 116°: the screen's middle 115.6 mm up and
  // 146.4 mm behind the base's middle, facing 26° above level): pitch 36–40° sees it nearly flat on
  const SCR = (id, pitch, dist, dy = 0) => { const n = I.find(x => x.id === id), r = n.at.rot ?? 0, dz = -146.4; return [+(n.at.x + dz * Math.sin(r)).toFixed(1), 115.6 + dy, +(n.at.z + dz * Math.cos(r)).toFixed(1), +(r * 180 / Math.PI).toFixed(2), pitch, dist, 26]; };
  const cam = [
    [0, C('open', 40, 0, 10, 56, 1350)], [T(S.a, 'look'), C('open', 40, -10, 6, 60, 1150), 'eio'],
    [T(S.a, 'staged') - .2, C('open', 60, 30, 2, 64, 1000), 'eio'], [T(S.a, 'printed') + .2, C('open', -300, 20, -4, 62, 1100), 'eio'], [T(S.a, 'generations') + .5, C('open', -280, 20, -2, 63, 1080), 'eio'],
    [T(S.a, 'this', 1) - .1, C('open', 120, 20, 4, 66, 1150), 'eio'], [T(S.a, 'front'), C('open', 200, 20, 12, 70, 1050), 'eio'],
    [T(S.a, 'nobody'), C('open', 180, 10, 6, 70, 1250), 'eio'], [T(S.a, 'then'), C('open', 180, 10, 4, 72, 1300), 'eio'],
    // the whip across the desk to the auction
    // (the laptop, then down to its screen as the feed runs and stops, close on the lot)
    [T(S.a, 'sixteen') + .2, C('auction', -20, 20, -4, 64, 1450), 'eio'], [T(S.a, 'scrolling'), SCR('auction', 46, 860, -25), 'eio'],
    [T(S.a, 'stopped') + .2, SCR('auction', 38, 600, -4), 'eio'], [T(S.a, 'war', 1), SCR('auction', 36, 530), 'eio'],
    [T(S.a, 'no') + .1, C('auction', -40, 60, 0, 66, 1350), 'eio'], [T(S.a, 'strips'), C('auction', 160, 260, 4, 58, 900), 'eio'], [T(S.a, 'film') + .4, C('auction', 160, 290, 8, 52, 640), 'eio'],
    [T(S.b, 'seller') + .1, C('search', -200, -20, -6, 66, 1100), 'eio'], [T(S.b, 'photography'), C('search', 80, -20, 4, 70, 1350), 'eio'],
    [T(S.b, 'typed'), C('search', -80, 10, 0, 66, 1150, 40), 'eio'], [T(S.b, 'google'), SCR('google', 38, 560), 'eio'],
    [T(S.b, 'photograph'), SCR('google', 37, 610, 2), 'eio'], [T(S.b, 'how'), C('search', 120, -10, 6, 70, 1400), 'eio'], [T(S.b, 'all'), C('search', 140, 0, 8, 72, 1300), 'eio'],
    // (the box shut, SOLD on its lid; the lid swings up out of the frame; the camera goes down into the rows)
    [T(S.c, 'met') + .1, C('box', 120, 0, -6, 66, 1300, 60), 'eio'], [T(S.c, 'spot'), C('box', 40, 30, -2, 66, 1100, 110), 'eio'],
    [T(S.c, 'inside') - .2, C('box', 40, 30, 0, 64, 1050, 90), 'eio'], [T(S.c, 'envelopes') + .3, C('box', 60, 40, 8, 58, 600, 85), 'eio'],
    [T(S.d, 'magnifying'), C('box', 40, -150, -4, 60, 980), 'eio'], [T(S.d, 'hand') + .2, C('box', 120, -150, 4, 58, 900), 'eio'],
    [T(S.d, 'wrapped'), C('box', -100, 120, -6, 62, 900), 'eio'], [T(S.d, 'handwriting') + .2, C('box', -150, 158, -2, 58, 470), 'eio'],
    [T(S.d, 'contact') - .3, C('box', 120, 200, 4, 62, 900), 'eio'], [T(S.d, 'itself') + .4, C('box', 260, 210, 6, 60, 700), 'eio'],
    [T(S.e, 'at') + .2, C('auto', 0, 0, -8, 64, 1250), 'eio'], [T(S.e, 'signed'), C('auto', 40, 140, -2, 58, 640), 'eio'], [T(S.e, 'himself') + .4, C('auto', 50, 150, 0, 58, 600), 'eio'],
    [T(S.e, 'this'), C('auto', 150, 0, 4, 68, 1250), 'eio'], [T(S.e, 'attached'), C('auto', 170, 0, 6, 70, 1150), 'eio'],
    [T(S.f, 'what') + .2, C('map', 0, 20, -6, 66, 1500), 'eio'],
    [T(S.f, 'crimea') - .2, [crimea[0], 0, crimea[1], 4, 62, 950, 26], 'eio'], [T(S.f, 'berlin') + .6, [berlin[0], 0, berlin[1], 0, 64, 1000, 26], 'eio'], [T(S.f, 'berlin') + 2, [berlin[0] - 40, 0, berlin[1], -4, 66, 1250, 26], 'eio'],
    [g0, C('open', 20, -10, 2, 66, 1100), 'eio'], [T(S.g, 'textbooks') + .3, C('open', 20, -10, 0, 68, 1000), 'eio'],
    [why + .2, C('open', -60, -20, -4, 66, 1250), 'eio'], [T(S.g, 'nobody'), C('open', -120, -20, -2, 66, 1300), 'eio'], [T(S.g, 'and') + .2, C('open', 40, 40, 0, 64, 1000), 'eio'], [T(S.g, 'pair') + .2, C('open', 90, 60, 0, 60, 560), 'eio'],
    // the rack focus: the camera holds; what it focuses on slides from the rims down through the lens to the desk below
    [T(S.g, 'glasses') + .3, C('open', 90, 60, 0, 58, 420, 26), 'eio'], [L, C('open', 90, 60 - 16, 0, 58, 451, 0), 'eio'],
  ];
  node({ id: 'camera', type: 'camera', about: 'Tilted, turning, travelling between the desk\'s stations, pushing in close; focused on what it looks at.', params: { orbit: cam[0][1] } });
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
  // the take's turn of the look (2026-11-16, the creator: "lets make also light as spotlight so it feels more
  // intriguing"): one warm spot over the station the camera is at, a soft-edged pool with the desk falling into a cool
  // shade round it, a faint cool fill so shadows never go black. Before, a white key lit the whole desk evenly.
  // (2026-11-16, the creator: "shadows are constantly blinking") Two causes, both fixed for this take alone:
  // 1. the look aims its key on whatever the camera looks at, every frame; this shot's camera never stops drifting, so
  //    the shadow map's texels slid under every still paper. Here the spot holds over the station the camera is at and
  //    slides to the next only while the camera travels between stations.
  // 2. the look's VSM shadows keep depth in half floats: ~7 mm of depth from a light 4 m away, about the height these
  //    papers float above the grid, so each frame's pixels fell either side of the test (blocky one frame, faint the
  //    next; measured 2026-11-16 over 33 ms). Here PCF (hardware depth compare), 16 taps compared at the receiver's own
  //    plane (the RAM board's soft key), turned by noise fixed to the shadow map's texels, not the screen's pixels, so a
  //    penumbra stays put under a drifting camera.
  const held = `// the desk's stations (scripts/berlin-ch1-take.mjs ST): the spot hangs over the one the camera looks at
const __HOLD = { seen: new WeakSet(), stations: ${JSON.stringify(Object.values(ST))}, aim: new THREE.Vector3() };
// where the spot aims: every station weighed by how near the camera's target is to it, a soft nearest (within a few
// hundred mm of a station, that station; between two only while the camera travels), then partway (spotFollow) toward
// what the camera looks at, so the pool leans after it. Its shadow map spans only the cone, 0.3 mm a texel, so a light
// drifting with the camera moves its shadows smoothly and never makes them crawl.
function __aim(camera) {
  const tg = camera.userData.target || [camera.position.x, 0, camera.position.z], s = TUNE.spotSoft;
  const d2 = __HOLD.stations.map(st => ((st[0] - tg[0]) ** 2 + (st[1] - tg[2]) ** 2) / (s * s)), best = Math.min(...d2);
  let x = 0, z = 0, sum = 0;
  __HOLD.stations.forEach((st, i) => { const g = Math.exp(best - d2[i]); x += st[0] * g; z += st[1] * g; sum += g; });
  const f = TUNE.spotFollow; x /= sum; z /= sum;
  return __HOLD.aim.set(x + (tg[0] - x) * f, 0, z + (tg[2] - z) * f);
}
function __fit(camera) {
  const aim = __aim(camera), R = TUNE.spotDist, y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, k = __S.key;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  k.angle = TUNE.spotAngle * Math.PI / 180; k.penumbra = TUNE.penumbra; k.intensity = TUNE.key; k.color.set(TUNE.keyColor); k.shadow.radius = TUNE.shadowSoft;
  const s = k.shadow.camera; if (s.near !== R * .45 || s.far !== R * 1.6) { s.near = R * .45; s.far = R * 1.6; s.updateProjectionMatrix(); }
  // the fill from the far side, cool and faint: the shade outside the pool and inside shadows
  __S.fill.position.set(aim.x - Math.sin(y) * R * .5, R * .6, aim.z - Math.cos(y) * R * .5); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill; __S.fill.color.set(TUNE.fillColor);
  // the look's shadow-catching floor lies 0.06 mm under this take's desk: too close for the depth buffer, the two fought
  // block by block wherever a shadow fell and the blocks moved with every step of the camera. The desk takes the shadows.
  __S.floor.visible = false;
  return 950;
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
  // the key: a spot (no fall-off with distance: decay 0), its shadow a perspective map held tight round the desk's depth
  const key = __S.key = new THREE.SpotLight(TUNE.keyColor, TUNE.key, 0, TUNE.spotAngle * Math.PI / 180, TUNE.penumbra, 0); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.bias = -.00012; key.shadow.normalBias = .12;
  key.shadow.camera.near = TUNE.spotDist * .45; key.shadow.camera.far = TUNE.spotDist * 1.6;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill), __S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -.01; fl.receiveShadow = true; fl.userData.flat = true; fl.name = 'floor'; scene.add(fl);
}
// the render: focus on what the camera looks at (its orbit's target), shallow when it is close; a soft bloom so a lit
// lightbox glows (a laptop's screen stays under it)
function render(renderer, scene, camera) {
  __fit(camera); __steadyMaterials(scene);
  scene.environmentIntensity = TUNE.env; __S.hemi.intensity = TUNE.hemi; renderer.toneMappingExposure = TUNE.exposure;
  const tg = camera.userData.target, focus = tg ? Math.max(60, Math.hypot(tg[0] - camera.position.x, tg[1] - camera.position.y, tg[2] - camera.position.z)) : 1400;
  const size = renderer.getSize(new THREE.Vector2());
  if (!__HOLD.comp || __HOLD.size[0] !== size.x || __HOLD.size[1] !== size.y) {
    __HOLD.comp?.dispose?.();
    const c = __HOLD.comp = new ADD.EffectComposer(renderer); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__HOLD.rp = new ADD.RenderPass(scene, camera));
    c.addPass(__HOLD.dof = new ADD.BokehPass(scene, camera, { focus: 1000, aperture: TUNE.aperture, maxblur: TUNE.maxBlur }));
    c.addPass(__HOLD.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, .5, 1.12));
    c.addPass(new ADD.OutputPass());
    __HOLD.size = [size.x, size.y];
  }
  __HOLD.rp.camera = camera; __HOLD.dof.camera = camera;
  const u = __HOLD.dof.uniforms; u.focus.value = focus; u.aperture.value = TUNE.aperture * Math.min(12, Math.pow(1000 / focus, 2.4)); u.maxblur.value = TUNE.maxBlur;
  __HOLD.bloom.strength = TUNE.bloom;
  __HOLD.comp.render();
}`;
  const look = {
    code: `${held}\n${soft}`,
    palette: { paper: '#e4e4e2', paperHi: '#ebebe9', paperLo: '#d2d2d0', shadow: '#2e2e2e' },
    tune: { exposure: 1.0, key: 2.3, keyColor: '#fff0dc', spotAngle: 11, penumbra: .72, spotDist: 3000, spotSoft: 260, spotFollow: .6, fill: .05, fillColor: '#d9e2ef', hemi: .12, sky: '#e6edf5', ground: '#c9c9c9', env: .15, room: .45, softbox: 1.6, shadow: .5, shadowSoft: 10, ao: 0, aoRadius: 4, vignette: .6, keyYaw: -48, keyPitch: 62, aperture: .000024, maxBlur: .012, bloom: .28 },
  };
  return { scene: scenes[0].id, length: L, dim: '3d', look, transition: { kind: 'cut', length: 0 }, instances: I, clips, span: scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes: 'Chapter 1 as one collage shot on graph paper (scripts/berlin-ch1-take.mjs), matched to the Vox references.' } };
}

// The sound effects on their words, seconds into the chapter (2026-11-17: the script's [sfx] tags had left every cue at
// its scene's first second, nine sounds at once in the cold open). Each scene's list follows the order the board keeps
// its cues in, with their text unchanged, so the sounds already made stay with them; the times must not fall out of
// that order (the board sorts cues by time, and a sound follows its cue's place in the list).
export function sfxPlan({ ROOT, BOARD, CHAPTER }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = doc.scenes.filter(s => s.chapter === CHAPTER), V = voice(ROOT, BOARD, scenes);
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" is not spoken in ${scene}`); return w.t; };
  return {
    listing: [T('listing', 'this') - .1, T('listing', 'staged'), T('listing', 'retouched'), T('listing', 'this', 1) - .12, T('listing', 'nobody') - .3, T('listing', 'then') + .05, T('listing', 'scrolling'), T('listing', 'stopped'), T('listing', 'original') - .2],
    'no-trace': [T('no-trace', 'typed') + .15, T('no-trace', 'nothing'), T('no-trace', 'article') - .5, T('no-trace', 'exhibition') - .5, T('no-trace', 'photograph') - .5],
    // the stamp on SOLD; the lid lifting as it swings open, after the music has stopped
    bought: [T('bought', 'spot'), T('bought', 'inside') - .2],
    envelope: [T('envelope', 'then') + .2, T('envelope', 'captioned')],
    autobiography: [T('autobiography', 'typewritten') - .1, T('autobiography', 'signed'), T('autobiography', 'pile') - .25],
    diary: [T('diary', 'crimea') - .1],
    'unlike-textbooks': [T('unlike-textbooks', 'nothing') - .12, T('unlike-textbooks', 'pair') + .3],
  };
}

// English subtitles for the Russian on screen: a lower third, white on a soft dark band, in the board's own baked type
// (DS.text: a web font never draws in the render page), each on the words it belongs to, fading in and out
const OVERLAY = `// English subtitles for what is written in Russian (scripts/berlin-ch1-take.mjs writes this file).
const SUBS = [
  ['listing', 'printed', 0, 'listing', 'and', 1, 'HISTORY OF THE USSR · school textbook: "The Victory Banner over the Reichstag."'],
  ['listing', 'someone', 0, 'listing', 'no', 0, 'Negatives, 1941–1945, originals, about 500 pieces · 120 000 roubles'],
  ['envelope', 'captioned', 0, 'envelope', 'contact', 0, 'Berlin, May 1945 · Reichstag'],
  ['autobiography', 'typewritten', 0, 'autobiography', 'this', 0, 'AUTOBIOGRAPHY · "I, Valery Faminsky, a photographer by profession..."'],
];
function draw(c, s, d, x) {
  for (const [s0, w0, n0, s1, w1, n1, text] of SUBS) {
    const t0 = x.word(s0, w0, n0) + .15, t1 = x.word(s1, w1, n1) - .2;
    if (!(s > t0 - .3 && s < t1 + .3)) continue;
    const a = Math.min(1, (s - t0 + .3) / .3, (t1 + .3 - s) / .3);
    if (a <= 0) continue;
    const px = 21, tw = DS.textWidth(text, px, { font: 'plexcyr', face: 'label' }), bw = tw + 48, bh = px * 2.3, bx = 800 - bw / 2, by = 900 - 92 - bh;
    c.save(); c.globalAlpha = a * .82; c.fillStyle = '#141414'; DS.rr(c, bx, by, bw, bh, 6); c.fill();
    c.globalAlpha = a; DS.text(c, text, 800, by + bh / 2, px, { font: 'plexcyr', face: 'label', col: '#f4f1ea', align: 'center', base: 'middle' });
    c.restore();
  }
}
`;
export function write({ readGraph, writeGraph, DIR, MY, BOARD, KEY, CHAPTER, LOOK3D, ROOT }) {
  const motion = readGraph(DIR, BOARD);
  motion.look3d = LOOK3D;
  for (const [type, def] of Object.entries(TYPES)) motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  const seq = build({ ROOT, BOARD, CHAPTER });
  // the English subtitles for what is written in Russian, drawn over the picture (takes/<key>/overlay.js)
  const overlay = `takes/${KEY}/overlay.js`;
  mkdirSync(path.join(MY, 'takes', KEY), { recursive: true });
  writeFileSync(path.join(MY, overlay), OVERLAY);
  seq.overlay = { file: overlay };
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
