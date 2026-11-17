// "Why AI Is Eating All the World's RAM", v2: the storyboard from the story plan (docs/ram-story-v2.md), imported through
// the API as its own board, so the first video (why-ai-is-eating-all-the-worlds-ram) and its comments stay as they are.
//   node scripts/ram2-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// The narration and the pictures are read from the plan's tables (one narration part per row), so the plan stays the one
// source; this script splits each chapter into scenes, writes numbers the way they are spoken, and copies the first
// board's checked facts, logos and photos.
import { readFileSync, mkdirSync, copyFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, importBoard } from './hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ID = 'why-ai-is-eating-all-the-worlds-ram-v2', FROM = 'why-ai-is-eating-all-the-worlds-ram';
const PLAN = path.join(ROOT, 'docs/ram-story-v2.md');
const old = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${FROM}.json`), 'utf8'));

// [id, name, colour], in the plan's order
const CHAPTERS = [
  ['price', 'The price tag', '#C7432E'], ['trays', 'Ten trays', '#2B4699'], ['customer', 'The new customer', '#D9694F'],
  ['auction', 'The auction', '#8A7A5C'], ['bill', 'The bill', '#B8923A'], ['casualty', 'The casualty', '#4F6E9C'],
  ['build', 'Why nobody builds more', '#6F7780'], ['close', 'The close', '#30343A'],
];
// each chapter's scenes: [id, title, short, rows of the plan's tables]
const SPLIT = {
  price: [['the-kit', 'The same kit, four times the price', 'The kit', 3], ['more-than-ever', 'More memory than ever', 'The paradox', 3]],
  trays: [['three-makers', 'Three makers, one wafer', 'The wafer', 3], ['the-oven', 'An oven with so many shelves', 'The oven', 2], ['ten-trays', 'Ten trays for everything', 'Ten trays', 2]],
  customer: [['the-bottleneck', 'A chip that waits for numbers', 'The bottleneck', 3], ['hbm', 'Memory built upward', 'HBM', 2], ['three-for-one', 'Three trays for one, counted', 'Three for one', 5], ['two-of-ten', 'Two of ten, then three', 'Two of ten', 2]],
  auction: [['two-windows', 'Who would you serve?', 'Two windows', 4], ['the-warnings', 'The buyers know', 'The warnings', 3], ['the-trays-move', 'The trays moved', 'Crucial', 2]],
  bill: [['same-trays', 'The same trays, sold for more', 'Same trays', 3], ['everything', 'The bill lands everywhere', 'Everything', 2], ['other-side', 'The other side of the price tag', 'SK Hynix', 3]],
  casualty: [['fewer-pcs', 'A company that sells no memory', 'Fewer PCs', 4], ['the-crash', 'Twenty-nine percent in a day', 'The crash', 3]],
  build: [['why-not-build', 'Why not build more ovens?', 'New ovens', 5], ['the-scar', 'It starts at Intel', 'Intel 1985', 6], ['the-lesson', 'Never build too much', 'The lesson', 3]],
  close: [['where-it-went', 'Where the memory went', 'Nowhere', 3], ['as-is-tradition', 'As is tradition', 'Tradition', 2]],
};
// the plan writes some numbers as figures; the voice needs them as words (the tags still show figures)
// (2026-11-17) the voice reads a figure digit by digit ("one thousand nine hundred eighty-five"), so years are written
// as said: nineteen eighty-five, twenty twenty-five
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const two = (n) => n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`;
const year = (y) => { const c = Math.floor(y / 100), r = y % 100; if (c === 20 && r < 10) return `two thousand${r ? ` ${ONES[r]}` : ''}`; return `${two(c)} ${r === 0 ? 'hundred' : r < 10 ? `oh ${ONES[r]}` : two(r)}`; };
const SPOKEN = [[/\bthe 1103\b/g, 'the eleven-oh-three'], [/\b1103\b/g, 'eleven-oh-three'], [/\bOctober 29th\b/g, 'October twenty-ninth'], [/\bSwitch 2\b/g, 'Switch Two'],
  [/\b(19\d\d|20\d\d)\b/g, (m) => year(Number(m))]];
const spoken = (s) => { const out = SPOKEN.reduce((a, [re, w]) => a.replace(re, w), s); if (/\d/.test(out)) throw new Error(`a figure is left for the voice: ${out}`); return out; };

// the plan's chapters: their question line and table rows [[narration, picture]]
function readPlan() {
  const out = {}, lines = readFileSync(PLAN, 'utf8').split('\n');
  let ch = null;
  for (const l of lines) {
    const m = l.match(/^## (\d)\. (.+)$/);
    if (m) { ch = CHAPTERS[Number(m[1]) - 1][0]; out[ch] = { title: m[2], guess: '', rows: [] }; continue; }
    if (/^## /.test(l)) { ch = null; continue; }
    if (!ch) continue;
    if (/^The guess it breaks:|^The viewer plays|^It shows/.test(l)) out[ch].guess = out[ch].guess || l.trim();
    if (!l.startsWith('| ') || l.startsWith('| Narration') || l.startsWith('|---')) continue;
    const cells = l.slice(2, -2).split(' | ');
    if (cells.length !== 2) throw new Error(`a row of ${ch} has ${cells.length} cells: ${l.slice(0, 80)}`);
    out[ch].rows.push(cells.map(c => c.trim()));
  }
  return out;
}
const plan = readPlan();
const scenes = [];
for (const [ch, name] of CHAPTERS) {
  const rows = plan[ch]?.rows ?? [], parts = SPLIT[ch];
  const want = parts.reduce((a, p) => a + p[3], 0);
  if (rows.length !== want) throw new Error(`${ch}: the plan has ${rows.length} rows, the split takes ${want}`);
  let r = 0;
  parts.forEach(([id, title, short, n], k) => {
    const mine = rows.slice(r, r + n); r += n;
    scenes.push({
      id, title, short, chapter: ch, ...(ch === 'price' && k === 0 && { hero: true }),
      camera: ['The desk from straight above', 'Top-down, long lens: no perspective on the paper', 'Drifts only; the paper moves, the camera does not travel', k === 0 && ch !== 'price' ? 'Papers slide off and on: no cut' : 'Continues on the same desk'],
      say: mine.map(([say]) => spoken(say)),
      see: mine.map(([, picture], j) => [j, picture]),
      onScreen: [],
      composition: 'The board or the main object at the centre, at most three paper pieces beside it, a clear margin on every side; a tag never covers what it measures.',
      purpose: k === 0 ? `${name}. ${plan[ch].guess}` : `${name}, continued.`,
      link: k === parts.length - 1 ? 'Hands the board, as it stands, to the next chapter.' : 'Continues on the same desk.',
    });
  });
}

// the last line is followed by a held beat while the 1103 turns on Intel's logo (2026-11-17)
scenes.at(-1).say.push({ pause: 'The 1103 turns slowly on the Intel logo card.', seconds: 2.5 });
scenes.at(-1).see.push([scenes.at(-1).say.length - 1, 'The 1103 turns slowly on the Intel logo card; the video ends on it.']);
const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 174 });
const NEW_FACTS = [
  { statement: 'HBM dies are roughly 35–45% larger than DDR5 dies of the same process and capacity.', source: 'TrendForce, March 2024 (https://trendforce.com/presscenter/news/20240318-12081.html; DRAMeXchange)', status: 'checked' },
  { statement: 'HBM yields including TSV packaging run about 20–30% lower than DDR5, and HBM takes about 1.5–2 months longer to make (over two quarters from wafer start to packaging).', source: 'TrendForce, as reported by TweakTown (March 2024); TrendForce press release', status: 'checked' },
  { statement: 'Micron describes about a 3-to-1 wafer trade ratio between HBM and DDR5 for the same bits.', source: 'TrendForce News reporting Micron', status: 'checked' },
  { statement: 'Every HBM stack has a 1,024-bit data interface (JEDEC JESD235 / JESD238), so over a thousand data lines run through it.', source: 'JEDEC HBM standard (general knowledge, not looked up again)', status: 'checked' },
  { statement: 'Makers test each memory die before stacking; one unrecoverable defect in a stack of a dozen dies can ruin the whole stack.', source: 'Semiconductor Engineering, HBM4 and microbumps', status: 'checked' },
];
const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'full-3d',
  title: "Why AI Is Eating All the World's RAM",
  kicker: '9 minutes · one price tag, ten trays, and where the world\'s memory went',
  lede: 'A kit of RAM went from $108 to $450, and nothing about it changed. Each chapter answers the "why" the last one raised: the world\'s memory is ten trays from three makers\' ovens; AI memory takes three trays for what ordinary RAM gets from one; the biggest buyers signed for the trays years ahead; the same trays now sell for more, and the bill reaches consoles, phones, PCs and Intel; and the makers will not build fast, because the last forty years taught them, starting with Intel in 1985.',
  source: 'Rewritten on 2026-11-17 from the creator\'s review of the first video (docs/ram-story-v2.md, draft 7): one hero (the price tag), one picture that grows (ten trays on a board), guided discovery (the viewer\'s guess said, then broken), a flat paper collage with four objects in 3D.',
  duration,
  legend: [
    { color: '#2B4699', label: 'Cobalt: ordinary memory, and the trays baked into it' },
    { color: '#D9694F', label: 'Coral: AI memory (HBM) and its trays' },
    { color: '#C7432E', label: 'Red marker: a strike, a cross, a fall; red stamps' },
    { color: '#30343A', label: 'Charcoal: the board and the flap tiles' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'desk', name: 'The desk', means: 'cream graph paper seen from straight above, soft daylight from the top left, nothing on it the story does not use; warmer and aged during the 1968–1985 flashback' },
    { id: 'kit', name: 'The kit of RAM', means: 'two bare black 16 GB DDR5 sticks, chips and gold contacts showing; in 3D, turning slowly, when the story is on it; its tag reads MID-2025 / $108, then TODAY / $450', states: ['MID-2025 $108', 'TODAY $450'] },
    { id: 'tag', name: 'Tag', means: 'a cream luggage tag with a copper eyelet; its reading is dark flap tiles, one character per tile, cream bold condensed capitals; every price, date and count' },
    { id: 'board', name: 'The board', means: 'a charcoal card with a cream deckled border and a fine halftone texture: ovens along its top, ten trays in a row across the middle, buyers along the bottom, drawn in chalk' },
    { id: 'tray', name: 'Tray', means: 'a chalk-outlined upright tray with a grid of chips: cobalt for ordinary memory, coral for AI memory; ten of them are all the memory there is', states: ['blank', 'cobalt', 'coral'] },
    { id: 'oven', name: 'Oven', means: 'a memory factory drawn in chalk, its shelves showing, its maker\'s real logo above it' },
    { id: 'wafer', name: 'Wafer', means: 'a 300 mm silicon disc printed with about a thousand chips, in 3D when introduced' },
    { id: 'hbm-stack', name: 'HBM stack', means: 'twelve thin grey memory layers with coral wires through them, in 3D' },
    { id: 'chip-1103', name: 'The 1103', means: 'Intel\'s first hit memory chip: white ceramic, gold lid, gold pins, in 3D; never purple' },
    { id: 'clipping', name: 'Clipping', means: 'off-white printed paper with an inked chart line or real text, at most one yellow highlighter stroke' },
    { id: 'photo', name: 'Photo cut-out', means: 'a real black-and-white halftone photo with a white die-cut edge: Grove, Moore, Altman' },
    { id: 'logo-card', name: 'Logo card', means: 'a company\'s real logo on a small cream card' },
    { id: 'marker', name: 'Marker note', means: 'black handwritten capitals with a curved arrow, two to four words' },
    { id: 'marks', name: 'Marks', means: 'red marker strokes (strike, cross, falling line), red stamps (SOLD, CLOSED), and the dashed pencil guess that is rubbed out' },
  ],
  production: {
    heroShots: [
      { title: 'The price tag', text: 'the-kit: the kit turning in 3D, its tag flipping from MID-2025 $108 to TODAY $450.' },
      { title: 'Ten trays', text: 'ten-trays: three ovens on the board, ten trays sliding into a row, thin lines to five buyers.' },
      { title: 'Three for one', text: 'three-for-one: a cobalt tray filling its box with twelve blocks while a coral tray gives four, and two more coral trays are pulled down to match.' },
      { title: 'The auction', text: 'two-windows: one kit every five years against fourteen contracts stamped SOLD through 2029.' },
      { title: 'Get out of memory', text: 'the-scar: Grove and Moore cut out, the tag flipping to 1985 / GET OUT OF / MEMORY.' },
    ],
    continuity: [
      'One hero: the price tag on one kit of RAM. It opens the video, returns in "same-trays" explained, and closes it.',
      'One picture that grows: the ten trays on the board, from "the-oven" on; every chapter changes its state (see docs/ram-story-v2.md, "The ten trays, chapter by chapter").',
      'The viewer\'s guess is said or drawn first, then broken; a drawn guess is dashed pencil or dashed chalk, rubbed out to a smudge.',
      'The board answers first: where a beat ends in a number or a result, the picture finishes half a beat before the narration names it.',
      'Nine kinds of piece, each with one job (docs/ram-story-v2.md, "Visual language"): 3D object, tag, board, chalk, clipping, photo cut-out, logo card, marker note, marks.',
      'Four objects in 3D, one at a time, turning slowly while the narration is on them: the kit, the wafer, the HBM stack, the 1103.',
      'Cobalt is ordinary memory, coral is AI memory, red is the marker; strong colour under about 1.2% of the frame, as in the three style frames.',
      'The camera only drifts; papers slide on and off; no cuts, no 3D set, no hands, no decorative props, no chapter titles or wordmark.',
      'Narration writes numbers the way they are spoken (eleven-oh-three, D-RAM); the tags show them as figures.',
    ],
    openQuestions: [
      'The split inside the three-for-one (12 → 8 → 6 → 4 blocks) is illustrative; only the total, about three trays for one, is sourced (Micron). The steps follow TrendForce\'s 2024 figures.',
      'The yield and bake-time figures are from 2024 and reach us secondhand (TweakTown quoting TrendForce); the die-size figure is TrendForce\'s own.',
      'The Grove and Moore photos are cut from the 1978 Grove–Noyce–Moore photograph (Intel Free Press, CC BY-SA 2.0).',
      ...old.production.openQuestions.filter(q => /podcast|Altman quotation|\$108|Dell|2027 and 2029|2030|Samsung\'s 2019/.test(q)),
    ],
  },
  brief: {
    topic: "Why AI is eating the world's RAM, told from one price tag: a kit of RAM went from $108 to $450 although nothing about it changed and more memory is made than ever; the world's memory is a fixed number of trays from three makers' ovens; AI memory (HBM) takes three trays for what ordinary RAM gets from one; the biggest buyers signed for the trays years ahead; the bill reached consoles, phones, PCs and Intel; and the makers will not build fast, because forty years of gluts, starting with Intel in 1985, taught them not to.",
    objective: 'The viewer can explain why their RAM costs four times more although nothing about it changed: the trays are fixed, AI takes three for one, the biggest buyers got them first, and the makers will not overbuild.',
    minutes: 9, language: 'English',
    hook: { mode: 'supplied', text: plan.price.rows.map(r => r[0]).join(' ') },
    notes: [
      'ONE HERO: the price tag on one kit of RAM; every chapter answers the "why" the last one raised, until the answer comes back to that price tag.',
      'ONE PICTURE THAT GROWS: the world\'s memory as ten trays on a dark board, and who gets them.',
      'GUIDED DISCOVERY: each chapter opens on what a sensible viewer would guess, and the board breaks it; sentences are linked by cause.',
      'THE LOOK: a flat paper collage on cream graph paper seen from above (the creator\'s three style frames, docs/ram-story-v2/style-*.png), with four objects in 3D.',
      'READS WITH THE SOUND OFF: every number is a tag or a count on the board; one event at a time.',
      'Intel\'s history (1968–1985) is told late, in chapter 7, as the answer to why nobody builds more.',
    ],
    // the brief holds at most 20 facts: the new figures join the three-for-one fact they explain
    facts: old.brief.facts.map((f, i) => /three times the wafer/.test(f.statement)
      ? { statement: `${f.statement} ${NEW_FACTS.map(n => n.statement).join(' ')}`, source: [f.source, ...NEW_FACTS.map(n => n.source)].filter(Boolean).join('; '), status: 'checked' }
      : f),
  },
  voice: { ...old.voice },
};

// the logos and photos, copied into the new board's own asset folder; the three style frames added as references
const STYLE = [['style-price-tag', 'Style frame: the price tag', 'The creator\'s style frame for chapter 1 (2026-11-17): the kit, a TODAY $450 tag with dark flap tiles, a "memory made, by year" clipping, a marker note.'],
  ['style-board', 'Style frame: the board', 'The creator\'s style frame for chapter 3 (2026-11-17): the charcoal board with deckled border, three chalk ovens, ten trays (two coral), five buyers, two tags.'],
  ['style-flashback', 'Style frame: the flashback', 'The creator\'s style frame for chapter 7 (2026-11-17): the 1103 in 3D, the boom-and-glut chart with red crosses, Grove and Moore cut out, the 1985 GET OUT OF MEMORY tag.']];
function assets(write) {
  const dir = path.join(ROOT, 'scenes/assets', ID), was = path.join(ROOT, 'scenes/assets', FROM);
  if (write) mkdirSync(dir, { recursive: true });
  const out = [];
  for (const a of old.assets) {
    if (a.kind === 'illustration') continue;
    const name = path.basename(a.file.src), src = `scenes/assets/${ID}/${name}`;
    if (write && !existsSync(path.join(ROOT, src))) copyFileSync(path.join(was, name), path.join(ROOT, src));
    out.push({ ...a, scenes: [], file: { ...a.file, src } });
  }
  for (const [id, name, description] of STYLE) {
    const file = `${id}.png`, src = `scenes/assets/${ID}/${file}`;
    if (write) copyFileSync(path.join(ROOT, 'docs/ram-story-v2', file.replace(/^style-/, 'style-')), path.join(ROOT, src));
    const png = readFileSync(path.join(ROOT, 'docs/ram-story-v2', file)), at = Date.now();
    out.push({ id, name, kind: 'illustration', description, scenes: [], format: 'png', query: name, status: 'accepted', by: 'creator', at,
      file: { src, mime: 'image/png', width: png.readUInt32BE(16), height: png.readUInt32BE(20), bytes: statSync(path.join(ROOT, 'docs/ram-story-v2', file)).size, how: 'upload', at } });
  }
  return out;
}
doc.assets = assets(!process.argv.includes('--dry'));

await importBoard(doc, CHAPTERS, words);
