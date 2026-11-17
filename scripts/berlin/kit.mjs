// The Blind Photographer of Berlin: what every chapter's collage shot shares (docs/berlin-rest-plan.md). The parts'
// definitions, the voice's words on the chapter's clock, Faminsky's frames, the paper pieces (notes, tags, prints,
// cards, ink), the camera's helpers, the take's turn of the look (one warm spot over the station the camera is at) and
// the English subtitles. scripts/berlin-ch1-take.mjs (chapter 1) and scripts/berlin/<chapter>.mjs build on it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const num = (d, about) => ({ kind: 'number', default: d, about }), list = (d, about) => ({ kind: 'list', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
const DROP = { in: num(1, 'dropped onto the desk, 0 → 1'), out: num(0, 'slid away, 0 → 1') };
const MOVE = { from: list([], 'in slides it from here, [dx, dz] mm'), away: list([0, 900], 'where out slides it, [dx, dz] mm') };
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
      path: list([], 'a glide [[dx, dz], …] on channel u'),
    },
    channels: { ...DROP, type: num(1, 'its words typed (channel type)'), type2: num(1, 'its fields on type2'), type3: num(1, 'its fields on type3'), stamp: num(1, 'the stamp lands'), mark: num(1, 'the highlighter drawn'), a1: num(1, 'its lines on a1 drawn'), a2: num(1, 'on a2'), a3: num(1, 'on a3'), a4: num(1, 'on a4'), u: num(0, 'along its glide, 0 → 1') },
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
    about: 'A strip of 35 mm black-and-white negative: amber-brown base, sprocket holes, frames of real photos turned negative; or one frame cut from its roll. Frames can be cut out of it one by one, or still be blank and fill as it is shot.',
    size: [420, 60],
    params: { lensR: num(0, 'a round patch where it reads as a positive, mm (0 none)'), lensDy: num(0, 'that patch shifted across the strip, mm'), photos: list([], 'photo assets for its frames'), frames: num(5, 'how many frames'), fw: num(54, 'a frame\'s width, mm'), first: num(0, 'the first frame\'s number past 12'), cut: num(0, '1: one frame cut by hand'), lift: num(1, 'mm above the desk'), from: list([], 'in slides it from here, [dx, dz]'), away: list([0, 900], 'where out slides it'), holes: list([], 'frames (from 0) cut out one after another on channel cut'), path: list([], 'a glide [[dx, dz], …] on channel u') },
    channels: { ...DROP, lit: num(0, 'held up to light'), lensX: num(-1, 'the positive patch, mm from its left end (below 0 none)'), cut: num(0, 'how many of its holes are cut'), fill: num(99, 'frames from this index on still blank'), u: num(0, 'along its glide, 0 → 1') },
  },
  magnifier: { about: 'A magnifying glass built in 3D, held above the desk: brass rim, convex glass that enlarges what lies under it, turned wooden handle.', size: [360, 180], params: { r: num(85, 'the lens radius, mm'), lift: num(42, 'the lens height above the desk'), tilt: num(10, 'the handle\'s fall, degrees'), from: list([], 'in slides it from here'), away: list([900, 500], 'where out slides it'), path: list([], 'a glide [[dx, dz], …] in its own frame, on channel u'), thick: num(1, 'the glass\'s refracting depth (0 a plain clear glass)'), bright: num(1.1, 'the light the glass gives back') }, channels: { ...DROP, u: num(0, 'along its glide, 0 → 1') } },
  lightbox: { about: 'A light table: a slim dark case, a frosted panel that glows warm white when switched on.', size: [640, 260], params: { w: num(640, 'the panel, mm'), d: num(260, 'the panel, mm'), h: num(18, 'the case height'), from: list([], 'in slides it from here'), away: list([0, 900], 'where out slides it') }, channels: { ...DROP, on: num(0, 'switched on, 0 → 1 (it flickers once)') } },
  glasses3d: { about: 'Old round glasses built in 3D: heavy dark frames, very thick concave lenses that make what is under them smaller.', size: [300, 140], params: { r: num(64, 'a lens radius, mm'), lift: num(14, 'the lenses above the desk'), from: list([], 'in slides it from here'), away: list([0, 900], 'where out slides it') }, channels: { ...DROP } },
  ink: { about: 'A marker stroke on the desk: a curve through its points with an open head, or a ring or a cross (head 0).', size: [200, 100], params: { pts: list([[0, 0], [100, 0]], '[[x, z]] mm from the node'), w: num(4, 'the stroke, mm'), col: text('', 'its colour'), head: num(1, '0: no head'), y: num(.3, 'mm above the desk') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  word: { about: 'A word written large in marker on the desk, revealed left to right, with underlines.', size: [160, 60], params: { text: text('', 'the word'), px: num(30, 'capital height, mm'), col: text('ink', 'its colour'), under: num(0, 'underlines: 0, 1 or 2'), face: text('strong', 'its face'), font: text('marker', 'its font') }, channels: { draw: num(1, 'written, 0 → 1') } },
  // ── chapters 2–6 (2026-11-17) ──
  camera3d: { about: 'A 1940s 35 mm rangefinder camera built in 3D (black body, chrome plates, a collapsible lens), lying on the desk or on a heavy wooden tripod; it pans, tilts and takes a frame.', size: [140, 90], params: { tripod: num(0, '1: on its tripod'), legs: num(330, 'a tripod leg, mm'), scale: num(1, '1: a real camera, 134 mm wide'), ...MOVE }, channels: { ...DROP, pan: num(0, 'degrees round the vertical'), tilt: num(0, 'degrees, lens down'), shot: num(0, '0 → 1 → 0: a frame taken') } },
  scissors3d: { about: 'A censor\'s scissors built in 3D: steel blades crossing at a screw, black finger loops; they open and close over the desk.', size: [200, 60], params: { len: num(120, 'the blades from the screw, mm'), lift: num(6, 'how high it rides'), ...MOVE, away: list([900, 0], 'where out slides it'), path: list([], 'a glide [[dx, dz], …] on channel u') }, channels: { ...DROP, open: num(0, '0 shut → 1 open'), u: num(0, 'along its glide') } },
  calendar: { about: 'A desk calendar card of two months typed in code, days crossed out in red in order, chosen days ringed.', size: [420, 210], params: { months: list([], '[[name, days, first weekday 0 = Monday], …] (APRIL and MAY 1945 when empty)'), start: list([0, 1], '[month index, day] the crossing starts at'), rings: list([], '[[month index, day], …] ringed in turn'), img: text('', 'the paper (asset)'), w: num(420, 'mm'), ratio: num(.5, 'height over width'), lift: num(6, 'mm above the desk'), light: num(.92, 'light taken back'), ...MOVE, away: list([0, -900], 'where out slides it'), path: list([], 'a glide [[dx, dz], …] on channel u') }, channels: { ...DROP, upto: num(0, 'days crossed'), ring: num(0, 'rings drawn'), u: num(0, 'along its glide') } },
  tape: { about: 'A paper strip ruled in years like a tape measure; a red bar runs along it to a year, with marks written under their years and the years it spans counted.', size: [1000, 90], params: { y0: num(1940, 'first year'), y1: num(2020, 'last year'), start: num(1940, 'where the bar starts'), marks: list([], '[[year, text], …]'), count: text('', 'the span, with {n}'), img: text('', 'the paper (asset)'), w: num(1000, 'mm'), ratio: num(.09, 'height over width'), lift: num(5, 'mm above the desk'), light: num(.92, 'light taken back'), ...MOVE, away: list([0, -900], 'where out slides it') }, channels: { ...DROP, t: num(1940, 'the bar\'s end, a year') } },
  tally: { about: 'A grid of small ink stamps printed one after another (a dog, a city block or a dot each), a count made visible.', size: [200, 100], params: { icon: text('dog', 'dog | block | dot'), cols: num(10, 'stamps a row'), count: num(50, 'how many'), cell: num(18, 'mm a stamp'), col: text('', 'the ink'), gap: num(.14, 'of a cell'), img: text('', 'a paper card under them (asset)'), pad: num(0, 'mm round the grid on the card'), ink: num(0, '1: no shadow'), lift: num(4, 'mm above the desk'), light: num(.92, 'light taken back'), away: list([0, -900], 'where out slides it') }, channels: { ...DROP, n: num(0, 'stamps printed') } },
  flag3d: { about: 'A small red flag on a wooden stick, built in 3D, stuck upright into a print (the triumphant frame); its cloth ripples.', size: [80, 140], params: { h: num(130, 'the stick, mm'), fw: num(72, 'the cloth, mm'), fh: num(46, 'the cloth, mm'), col: text('', 'its colour'), away: list([0, -900], 'where out takes it') }, channels: { ...DROP, wave: num(0, 'ripples (key it up steadily)') } },
  gramophone3d: { about: 'A horn gramophone built in 3D: a wooden case, a black record turning on its platter, a tonearm, a brass horn.', size: [240, 300], params: { scale: num(1, '1: a case 220 mm wide'), ...MOVE }, channels: { ...DROP, spin: num(0, 'the record\'s turns (key it up steadily)') } },
  keyboard3d: { about: 'A piano\'s keys built in 3D, from an abandoned upright: yellowed white keys, black keys, dark wooden cheeks and rail.', size: [400, 200], params: { white: num(15, 'white keys'), key: num(4, 'the key that goes down'), ...MOVE }, channels: { ...DROP, press: num(0, 'that key down, 0 → 1') } },
  matchbox3d: { about: 'A Soviet box of matches built in 3D: a card box with dark striking strips, a printed label on top.', size: [52, 36], params: { w: num(52, 'mm'), label: text('СПИЧКИ', 'the label\'s word'), ...MOVE }, channels: { ...DROP } },
  brush3d: { about: 'A retoucher\'s fine brush built in 3D, its tip on the paper, gliding and dabbing.', size: [180, 20], params: { len: num(180, 'mm'), angle: num(32, 'the handle\'s rise, degrees'), path: list([], 'a glide [[dx, dz], …] on channel u'), ...MOVE, away: list([700, 300], 'where out slides it') }, channels: { ...DROP, u: num(0, 'along its glide'), dab: num(0, 'the tip lifts, 0 → 1') } },
  book3d: { about: 'A hardcover photo book built in 3D: cloth boards, a page block, its cover typed in code with a photo; it opens on a spread; a dashed outline shows where a book is not.', size: [240, 300], params: { w: num(240, 'mm'), d: num(300, 'mm'), pages: num(26, 'the page block, mm'), cloth: text('', 'the boards\' colour'), title: text('', 'on the cover'), sub: list([], 'lines under it'), photo: text('', 'the cover photo (asset)'), pbox: list([], '[u0, v0, u1, v1] on the cover'), inside: text('', 'the spread\'s photo (asset)'), caption: text('', 'under it'), ...MOVE, away: list([0, -900], 'where out slides it') }, channels: { ...DROP, open: num(0, 'the cover swung open, 0 → 1'), fade: num(1, '1 the book, 0 gone'), ghost: num(0, 'the dashed outline, 0 → 1') } },
  drawer3d: { about: 'An archive\'s card drawer built in 3D: an oak case, one long drawer sliding out, a brass label holder and ring pull.', size: [190, 360], params: { w: num(190, 'mm'), d: num(360, 'mm'), h: num(120, 'mm'), label: text('АРХИВ', 'its label'), ...MOVE }, channels: { ...DROP, open: num(0, 'the drawer out, 0 → 1') } },
};

// ── the voice: every spoken word of the chapter on its clock (the alignment follows the spoken text: "one thousand
// nine hundred forty-one", not "1941") ──
export function voice(ROOT, BOARD, scenes) {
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

// Valery Faminsky's own frames (the creator's berlin and crimea folders, 2026-11-16; numbers are the archive's)
export const FR = {
  reich: '575-berlin-germany-may-1945', bleibt: '499-one-of-the-many-inscriptions-berlin', tank: '523-the-only-survivor-of-a-tank-crew-the', dogs: '522-dogs-carrying-a-wounded-man-to-an-ev',
  trams: '486-berlin-germany-may-1945', drum: '493-berlin-germany-may-1945', column: '509-berlin-germany-may-1945', clean: '563-berliners-cleaning-the-street-near-t',
  flag: '491-dispatch-of-the-victory-flag-to-mosc', blood: '535-blood-transfusion-to-a-wounded-man-i', carry: '524-carrying-a-wounded-man-to-the-medica',
  walk: '547-berlin-germany-may-1945', paper: '530-berlin-germany-may-1945', kids: '550-war-and-children-east-germany-april', street: '557-berlin-germany-may-1945', repat: '552-soviet-repatriates-berlin-germany-ma',
  sevast: '593-sevastopol-12-may-1944', ambul: '617-soviet-air-ambulances-at-the-cherson', plane: '621-evacuation-of-the-wounded-to-the-mai',
  ruin: '483-berlin-germany-may-1945', loud: '495-announcement-to-berliners-about-the', leaflets: '496-distribution-of-the-text-of-the-capi', park: '502-berlin-germany-may-1945',
  rest: '504-tank-crew-members-on-a-short-rest-ze', tiger: '510-germany-april-may-1945', stretcher: '518-evacuation-of-the-wounded-soldier-be', jeep: '519-we-passed-through-the-shelling-zone',
  ride: '520-waiting-for-a-ride-to-the-medical-st', dogcart: '521-dogs-transporting-the-wounded-from-t', rifles: '525-a-wound-is-a-wound-and-a-deed-is-a-d', horsecart: '526-carrying-a-wounded-man-to-the-regime',
  corridor: '531-germany-april-may-1945', berzStaff: '533-colonel-general-ne-bersarin-first-co', ebers: '534-a-concentration-camp-prisoner-in-ebe', school: '536-first-aid-centre-for-the-wounded-in',
  sling: '542-germany-april-may-1945', bandaging: '543-bandaging-room-of-the-regimental-inf', berzBed: '544-colonel-general-ne-bersarin-first-co', formation: '546-on-the-way-to-the-bandage-back-in-fo',
  pram: '548-what-goes-around-in-1941-comes-aroun', women: '554-berlin-germany-may-1945', avenue: '556-berlin-germany-may-1945-1', tramst: '573-berlin-germany-may-1945', infirmary: '538-in-the-regimental-infirmary-germany',
  shore: '579-the-35th-battery-shore-the-last-cent', horses: '580-horses-shot-by-the-germans-in-the-ar', battery: '583-the-35th-battery-was-destroyed-by-so', gun: '584-a-broken-german-gun-in-one-of-the-bu',
  pows: '585-wounded-germans-and-romanians-in-the', bottles: '597-a-pile-of-empty-wine-bottles-at-the', wreck: '601-broken-german-equipment-at-the-chers', crPlane: '576-liberation-of-crimea-1944',
  bandage: '608-the-moment-of-bandaging-a-wounded-ma', surgery: '612-preparation-for-an-operation-on-the', waitplane: '618-the-wounded-are-waiting-for-evacuati', tent: '631-wounded-men-waiting-to-be-evacuated',
  farewell: '633-wounded-sergeant-goncharenko-vasily', transf2: '637-the-moment-of-blood-transfusion-of-t', cart: '652-wounded-ga-sklyar-taken-to-the-medic', church: '592-a-church-near-the-post-office-sevast',
};
// the 3D box's board: a CC0 scan of cardboard (ambientCG Cardboard004, the board's Textures folder), drawn greyer
export const BOARD3D = { tex: 'cardboard-scan', nrm: 'cardboard-scan-normal', sat: .32, tint: '#cbbfae', tile: 900, tabs: ['IV · 1944', 'V · 1944', 'III · 1945', 'IV · 1945', 'V · 1945'], label: ['НЕГАТИВЫ', '1941 – 1945'] };
export const R = '#c8322b', INK = '#181818', deg = d => d * Math.PI / 180;

// ── a chapter's builder: its scenes and words, nodes and keys, and the paper pieces every chapter lays ──
export function chapter({ ROOT, BOARD, CHAPTER }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = doc.scenes.filter(s => s.chapter === CHAPTER), L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voice(ROOT, BOARD, scenes);
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return +w.t.toFixed(3); };
  // the scene's start and end on the chapter's clock
  const S0 = id => +(scenes.find(s => s.id === id).start - scenes[0].start).toFixed(3), S1 = id => +(scenes.find(s => s.id === id).end - scenes[0].start).toFixed(3);
  const ratio = (id) => { const f = doc.assets?.find(a => a.id === id)?.file; return f ? +(f.height / f.width).toFixed(4) : .75; };
  for (const id of Object.values(FR)) if (!doc.assets?.some(a => a.id === id && a.file)) throw new Error(`no picture ${id}`);
  const I = [], K = new Map(), X = { doc, scenes, L, V, T, S0, S1, ratio, I, K, ST: {} };
  const node = X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ ch: {}, params: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); return o.id; };
  const key = X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [t, v, e] : [t, v]); };
  X.arrive = (id, t, dur = .55) => { key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + dur, 1, 'eout'); };
  X.leave = (id, t, dur = .7) => { key(id, 'out', 0, 0); key(id, 'out', t, 0); key(id, 'out', t + dur, 1, 'eio'); };
  X.draw = (id, ch, t, dur = .5, from = 0, to = 1) => { if (!K.has(`${id}|${ch}`)) key(id, ch, 0, from); key(id, ch, t, from); key(id, ch, t + dur, to, ch.startsWith('type') ? 'linear' : 'eio'); };
  // a value stepped to new levels at moments ([[t, v], …], each eased over dur)
  X.steps = (id, ch, list, dur = .5, e = 'eio', v0 = 0) => { if (!K.has(`${id}|${ch}`)) key(id, ch, 0, v0); let last = v0; for (const [t, v] of list) { key(id, ch, t, last); key(id, ch, t + dur, v, e); last = v; } };
  // a quick 0 → 1 → 0 (a shutter, a press)
  X.pulse = (id, ch, t, up = .08, down = .25) => { if (!K.has(`${id}|${ch}`)) key(id, ch, 0, 0); key(id, ch, t - up, 0); key(id, ch, t, 1, 'eout'); key(id, ch, t + down, 0, 'eio'); };
  // a steady count up over the whole take (a record turning, a flag rippling)
  X.steady = (id, ch, perSec) => { key(id, ch, 0, 0); key(id, ch, L, +(perSec * L).toFixed(2), 'linear'); };
  // a stamp's params, its words set in the Cyrillic face when they are Russian
  X.st = (words, sub, u, v, rot, px, col) => [words, sub, u, v, rot, px, col || '#b3302a', ...(/[А-Яа-яЁё]/.test(words + (sub || '')) ? ['plexcyr'] : [])];
  // an offset along the desk [dx, dz] turned into a node's own frame (its at.rot, degrees): its from, away and path
  X.loc = (rot, [wx, wz]) => { const r = deg(rot), c = Math.cos(r), s = Math.sin(r); return [+(wx * c - wz * s).toFixed(1), +(wx * s + wz * c).toFixed(1)]; };
  X.at = (st, dx, dz, r = 0) => ({ x: X.ST[st][0] + dx, z: X.ST[st][1] + dz, rot: deg(r) });
  X.P = (st, dx, dz) => [X.ST[st][0] + dx, X.ST[st][1] + dz];
  // pieces, each a sheet of generated paper with its words in code
  X.note = (id, lines, x, z, o = {}) => {
    const px = o.px ?? 26, ls = [].concat(lines), longest = Math.max(...ls.map(s => s.length)), w = o.w ?? Math.max(170, Math.round(longest * px * .74 + px * 1.8)), d = o.d ?? Math.round(px * (1.5 + ls.length * 1.35));
    return node({ id, type: 'sheet', about: o.about ?? `A sticky note: ${ls.join(' / ')}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'sticky-note', w, ratio: +(d / w).toFixed(4), lift: o.lift ?? 13.0, light: .93,
      fields: ls.map((s, i) => ({ at: [.5, (px * (1.25 + i * 1.35) + (d - px * (.1 + ls.length * 1.35)) / 2) / d], text: s, px, font: 'marker', face: 'label', align: 'center', fit: .88, col: INK, ...(o.ch && { ch: o.ch }) })), away: o.away ?? [0, -800], ...(o.lines && { lines: o.lines }), ...(o.from && { from: o.from }), ...(o.stamp && { stamp: o.stamp }) } });
  };
  X.tag = (id, title, sub, x, z, o = {}) => node({ id, type: 'sheet', about: o.about ?? `A kraft tag: ${title}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'kraft-tag', w: o.w ?? 300, ratio: ratio('kraft-tag'), lift: o.lift ?? 11.0, light: .92,
    fields: [{ at: [.45, sub ? .5 : .6], text: title, px: o.px ?? 24, font: o.font ?? 'marker', ...(o.face && { face: o.face }), fit: .5, col: INK }, ...(sub ? [{ at: [.45, .74], text: sub, px: (o.px ?? 24) * .62, font: 'hand', face: 'strong', fit: .5, col: '#2a2420' }] : [])],
    away: o.away ?? [0, -900], ...(o.lines && { lines: o.lines }), ...(o.stamp && { stamp: o.stamp }), ...(o.from && { from: o.from }) } });
  // a photo cropped to its window's shape
  X.fit = (photo, pbox, r) => { const f = doc.assets?.find(a => a.id === photo)?.file; if (!f) return undefined; const pa = f.width / f.height, wa = (pbox[2] - pbox[0]) / ((pbox[3] - pbox[1]) * r); if (Math.abs(pa - wa) < .02) return undefined;
    const k = pa > wa ? wa / pa : pa / wa, q = +((1 - k) / 2).toFixed(4); return pa > wa ? [q, 0, +(1 - q).toFixed(4), 1] : [0, q, 1, +(1 - q).toFixed(4)]; };
  // an old print on its card; o.fit 'photo' sizes the card to the photo's own shape
  X.print = (id, photo, x, z, o = {}) => {
    let pbox = o.pbox ?? [.07, .07, .93, .84], r = o.ratio ?? .82;
    if (o.shape === 'photo' && photo) { const f = doc.assets.find(a => a.id === photo).file, pr = f.height / f.width, m = .06; r = +((pr * (1 - 2 * m) + m * 2.6) / 1).toFixed(4); pbox = [m, m / r, 1 - m, (m + pr * (1 - 2 * m)) / r].map(v => +v.toFixed(4)); }
    const crop = o.crop ?? (photo && X.fit(photo, pbox, r));
    return node({ id, type: 'sheet', about: o.about ?? `An old print of ${photo || 'nothing'}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: o.img ?? 'photo-card', w: o.w ?? 240, ratio: r, lift: o.lift ?? 8.0, light: .9,
      ...(photo && { photo }), pbox, tone: o.tone ?? 'sepia', ...(o.pfill && { pfill: o.pfill }), ...(crop && { crop }), ...(o.fields && { fields: o.fields }), ...(o.lines && { lines: o.lines }), ...(o.clip && { clip: o.clip }), ...(o.pin && { pin: o.pin }), ...(o.stamp && { stamp: o.stamp }), away: o.away ?? [0, -900], ...(o.from && { from: o.from }), ...(o.path && { path: o.path }), ...(o.ink && { ink: 1 }) } });
  };
  X.card = (id, name, sub, x, z, o = {}) => node({ id, type: 'sheet', about: o.about ?? `An index card: ${name}.`, at: { x, z, rot: deg(o.rot ?? 0) }, params: { img: 'index-card', w: o.w ?? 240, ratio: ratio('index-card'), lift: o.lift ?? 9.0, light: .92,
    fields: [{ at: [o.cx ?? .08, .44], text: name, px: o.px ?? 17, font: 'marker', fit: .84, col: INK, ...(o.align && { align: o.align }) }, ...(sub ? [{ at: [o.cx ?? .08, .72], text: sub, px: o.spx ?? 15, font: 'hand', face: 'strong', fit: .84, col: '#3b3a6a', ...(o.align && { align: o.align }) }] : [])], away: o.away ?? [900, 0], ...(o.lines && { lines: o.lines }), ...(o.stamp && { stamp: o.stamp }), ...(o.from && { from: o.from }) } });
  // a typed document on old paper: fields [[text, px, face?, opts?], …] down the page from v0 by step
  X.doc = (id, img, x, z, rot, w, lines, o = {}) => node({ id, type: 'sheet', about: o.about ?? `A typed paper: ${lines.map(l => l[0]).filter(Boolean).slice(0, 2).join(' / ')}.`, at: { x, z, rot: deg(rot) }, params: { img, w, ratio: o.ratio ?? ratio(img), lift: o.lift ?? 7, light: o.light ?? .92, sat: o.sat ?? 1,
    fields: lines.map(([t, px, face, f], i) => ({ at: [f?.u ?? o.u ?? .11, f?.v ?? (o.v0 ?? .16) + i * (o.step ?? .06)], text: t, px, font: f?.font ?? 'plexcyr', face: face ?? 'code', col: f?.col ?? '#2a2824', ...(f?.ch && { ch: f.ch }), ...(f?.reveal && { reveal: f.reveal }), ...(f?.align && { align: f.align }), fit: f?.fit ?? .8 })),
    away: o.away ?? [0, -1100], ...(o.lines2 && { lines: o.lines2 }), ...(o.stamp && { stamp: o.stamp }), ...(o.from && { from: o.from }), ...(o.mark && { mark: o.mark }), ...(o.clip && { clip: o.clip }), ...(o.path && { path: o.path }) } });
  X.ink = (id, pts, o = {}) => node({ id, type: 'ink', about: o.about ?? 'A marker stroke.', params: { pts: pts.map(([x, z]) => [Math.round(x), Math.round(z)]), w: o.w ?? 3, col: o.col ?? R, head: o.head ?? 1, y: o.y ?? 24 } });
  X.cross = (ch1, ch2, col = R, w = 4) => [{ pts: [[.14, .16], [.5, .5], [.86, .84]], col, w, ch: ch1 }, { pts: [[.86, .14], [.5, .52], [.13, .86]], col, w, ch: ch2 }];
  X.ringUV = (cu, cv, ru, rv, ch = 'a1', col = R, w = 2.4) => ({ pts: Array.from({ length: 22 }, (_, i) => { const a = -2.3 + i / 21 * 6.9; return [+(cu + Math.cos(a) * ru * (1 + .03 * Math.sin(i * 2))).toFixed(4), +(cv + Math.sin(a) * rv).toFixed(4)]; }), col, w, ch });
  X.ringXZ = (cx, cz, rx, rz) => Array.from({ length: 24 }, (_, i) => { const a = -2.3 + i / 23 * 6.9; return [+(cx + Math.cos(a) * rx * (1 + .03 * Math.sin(i * 2))).toFixed(1), +(cz + Math.sin(a) * rz).toFixed(1)]; });
  X.check = (ch, col = R, w = 5) => ({ pts: [[.2, .55], [.42, .8], [.86, .18]], col, w, ch });
  // a stamp on its own (ink only), landing on its word
  X.stamp = (id, words, sub, x, z, rot, px, t, o = {}) => { node({ id, type: 'sheet', about: o.about ?? `${words}, stamped.`, at: { x, z, rot: deg(rot) }, params: { w: o.w ?? Math.max(160, words.length * px * .9), ratio: o.ratio ?? .4, lift: o.lift ?? 14, ink: 1, stamp: X.st(words, sub, .5, .5, 0, px, o.col), away: o.away ?? [0, -1100] } }); key(id, 'stamp', 0, 0); key(id, 'stamp', t, 0); key(id, 'stamp', t + .22, 1, 'eout'); return id; };
  // the graph-paper desk, wide enough for every station of chapters 2–6; its grid falls on the same 125 mm lines as
  // chapter 1's (a tile's multiple from the origin), so a chapter's first frame meets the last one's
  X.desk = () => node({ id: 'desk', type: 'graph-desk', about: 'The graph-paper desk.', at: { x: 0, z: 1500 }, params: { w: 10000, d: 8000 } });
  // things lying at the edges of each station, so a travelling frame always crosses paper
  X.dress = (list) => { for (const [id, st, dx, dz, r, img, w, lift] of list) node({ id, type: 'sheet', about: 'Something lying at the edge of the desk.', at: X.at(st, dx, dz, r), params: { img, w, ratio: ratio(img), lift: lift * 5 > 2 ? lift * 5 : 2, ...(img === 'map-of-europe' && { light: .82, sat: .45 }), ...(img === 'kraft-envelope' && { sat: .7 }) } }); };
  // O: [target x, y, z, yaw°, pitch°, distance, lens°]
  X.C = (st, dx, dz, yaw, pitch, dist, y = 0) => [X.ST[st][0] + dx, y, X.ST[st][1] + dz, yaw, pitch, dist, 26];
  X.Cxz = (x, z, yaw, pitch, dist, y = 0) => [Math.round(x), y, Math.round(z), yaw, pitch, dist, 26];
  // looking square at a laptop's screen (laptop.js, a 304 mm base, the lid at 116°)
  X.SCR = (id, pitch, dist, dy = 0) => { const n = I.find(x => x.id === id), r = n.at.rot ?? 0, dz = -146.4; return [+(n.at.x + dz * Math.sin(r)).toFixed(1), 115.6 + dy, +(n.at.z + dz * Math.cos(r)).toFixed(1), +(r * 180 / Math.PI).toFixed(2), pitch, dist, 26]; };
  return X;
}

// the tracks: one per node and channel, at moments on the chapter's clock (normalised to the take)
export function clipsOf(K, L) {
  let n = 0;
  return [...K.entries()].map(([k, pts]) => {
    const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    return { id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
  });
}

// the take's turn of the look (2026-11-16): one warm spot over the station the camera is at, the desk falling into a
// cool shade round it; PCF shadows held still (chapter 1's notes in scripts/berlin-ch1-take.mjs say why)
export function lookTurn(stations) {
  const held = `// the desk's stations (scripts/berlin-ch1-take.mjs ST): the spot hangs over the one the camera looks at
const __HOLD = { seen: new WeakSet(), stations: ${JSON.stringify(stations)}, aim: new THREE.Vector3() };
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
  return {
    code: `${held}\n${soft}`,
    palette: { paper: '#e4e4e2', paperHi: '#ebebe9', paperLo: '#d2d2d0', shadow: '#2e2e2e' },
    tune: { exposure: 1.0, key: 2.3, keyColor: '#fff0dc', spotAngle: 11, penumbra: .72, spotDist: 3000, spotSoft: 260, spotFollow: .6, fill: .05, fillColor: '#d9e2ef', hemi: .12, sky: '#e6edf5', ground: '#c9c9c9', env: .15, room: .45, softbox: 1.6, shadow: .5, shadowSoft: 10, ao: 0, aoRadius: 4, vignette: .6, keyYaw: -48, keyPitch: 62, aperture: .000024, maxBlur: .012, bloom: .28 },
  };
}

// English subtitles for what is written in Russian: a lower third, white on a soft dark band, in the board's own baked
// type (DS.text: a web font never draws in the render page), each on the words it belongs to, fading in and out.
// subs: [[scene, word, nth, scene, word, nth, text], …] from the first word's time + .15 to the second's − .2
export function overlay(subs, about) {
  return `// ${about} (scripts/berlin/kit.mjs writes this file).
const SUBS = ${JSON.stringify(subs, null, 0).replace(/\],\[/g, '],\n  [')};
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
}

// a chapter's take from its build: the clips, the look turned to its stations, the subtitles
export function finish(X, { notes, subs }) {
  const clips = clipsOf(X.K, X.L), look = lookTurn(Object.values(X.ST));
  return { seq: { scene: X.scenes[0].id, length: X.L, dim: '3d', look, transition: { kind: 'cut', length: 0 }, instances: X.I, clips, span: X.scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes } }, subs };
}

export function writeTake({ readGraph, writeGraph, DIR, MY, BOARD, KEY, LOOK3D, built }) {
  const motion = readGraph(DIR, BOARD);
  motion.look3d = LOOK3D;
  for (const [type, def] of Object.entries(TYPES)) motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  const { seq, subs } = built;
  if (subs?.length) {
    const file = `takes/${KEY}/overlay.js`;
    mkdirSync(path.join(MY, 'takes', KEY), { recursive: true });
    writeFileSync(path.join(MY, file), overlay(subs, `English subtitles for what is written in Russian in ${KEY}`));
    seq.overlay = { file };
  }
  motion.sequences[KEY] = seq;
  motion.play = { ...motion.play, ...Object.fromEntries(seq.span.map(s => [s, KEY])) };
  writeGraph(DIR, BOARD, motion);
  console.log(`${KEY}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s · plays ${seq.span.join(', ')}`);
}

export async function frames({ API, BOARD, KEY, OUT, times, width }) {
  mkdirSync(OUT, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(KEY)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: times.slice(i, i + 12), width: width ?? 1600 }) });
    const j = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 900));
    for (const f of j.frames) {
      const file = path.join(OUT, `${f.t.toFixed(2).padStart(6, '0')}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
    }
  }
}
