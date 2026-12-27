// "Rent vs buy", cut 3: a live simulation run (docs/sandbox/rent-vs-buy/beats-v3.md). Built a chapter at a time:
// chapter 1 is the pilot. Board rent-vs-buy-live; the old cut stays on board rent-vs-buy.
//     node scripts/sandbox/rent-vs-buy/video/board-live.mjs [--dry]
//
// Spoken numbers are few (beats-v3 rule 4); every figure on screen is the run's own (stage4-seed20261213:
// summary.json, pack/heroes.json). Years are written as words so the voice reads them as years.
import { buildScenes, importBoard } from '../../../hand-board.mjs';

const ID = 'rent-vs-buy-live';
const CHAPTERS = [
  ['pair', 'One pair, two starts', '#C9822F'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// ───────────────────────────── 1 · ONE PAIR, TWO STARTS (dark spotlight studio) ─────────────────────────────
S('cold-open', 'Two houses drop', 'Cold open', 'pair', {
  hero: true,
  camera: ['Two cardboard houses under one spotlight on a dark table', 'Three-quarter, low', 'Slow orbit', 'Opens the video'],
  say: [
    'Detroit, March two thousand six.',
    'Two households. Same pay, same street, the same house. One buys. One rents, next door.',
    'Thirty years from now, one of them will be far richer, and the reason is not the one people argue about. So let\'s run it, and watch.',
  ],
  see: [
    [0, 'Black. A spotlight clicks on over an empty table; a flip clock reads MARCH 2006.', 'Detroit'],
    [1, 'Two cardboard houses drop onto the table one after the other.', 'households'],
    [1, 'The left window warms amber, the right goes blue.', 'buys'],
    [2, 'A rope stretched between them over a 0–100 rail sits dead centre: 50 / 50.', 'richer'],
    [2, 'A PLAY lever drops; the clock starts to roll.', 'run'],
  ],
  onScreen: ['MARCH 2006', '50 / 50'],
  purpose: 'The question as a race that has not been run yet: no verdict.',
  establishes: ['Amber = owner, blue = renter', 'The rope: who is ahead'],
  link: 'Press play.',
  keep: ['The rope and the flip clock stay with every run'],
});
S('press-play', 'Press play', 'Press play', 'pair', {
  camera: ['The pair close, plates in front', 'Three-quarter, street level', 'Push in, then the studio cools', 'Continues'],
  say: [
    'Month three, the first repair bill lands on the buyer alone.',
    'Then two thousand eight. Detroit prices start to fall, and they keep falling.',
    'By that summer, the buyer owes the bank more than the house is worth. The renter\'s savings dip with the market, then come back.',
  ],
  see: [
    [0, 'The clock rolls month by month; WORTH, OWES and SAVINGS count live. A red brick with the repair cost drops on the buyer\'s roof.', 'repair'],
    [1, 'The studio light cools; the city behind dims block by block as the calendar reaches 2008.', 'fall'],
    [2, 'OWES passes WORTH: the WORTH plate flips red, UNDERWATER. The rope slides towards the renter.', 'owes'],
  ],
  onScreen: ['WORTH', 'OWES', 'SAVINGS', 'UNDERWATER'],
  purpose: 'Watch the crash happen to one pair, month by month (pack/heroes.json detroit-2006: underwater from 2008-07).',
  link: 'Five years later, a layoff.',
});
S('job-loss', 'The layoff', 'Layoff', 'pair', {
  camera: ['The buyer\'s house on its shelf beside a glass coin tube', 'Low, close', 'Tilt as the shelf tips', 'Continues'],
  say: [
    'Five years later, the same layoff hits both households. That is one of our rules: what happens to one happens to the other.',
    'The buyer\'s paycheck stops. The mortgage does not. The savings drain, month after month, to nothing.',
    'Four missed payments. In March two thousand sixteen, the buyer sells for whatever the house will fetch. The renter, laid off the same months, still has a cushion.',
  ],
  see: [
    [0, 'JOB LOSS on both houses; the buyer\'s shelf tilts.', 'layoff'],
    [1, 'The glass coin tube beside the buyer drains coin by coin to empty (savings $25K to $0).', 'drain'],
    [2, 'Four red tallies; the buyer\'s light clicks off and a red flag drops on the roof: FORCED SALE. The rope swings hard to the renter.', 'sells'],
    [2, 'The renter\'s tube is still more than half full.', 'cushion'],
  ],
  onScreen: ['JOB LOSS', 'FORCED SALE'],
  purpose: 'The forced sale as a mechanism you can watch (detroit-2006: job loss months 90–124, savings to 0 by month 110, sale month 120).',
  link: 'Now rewind.',
});
S('rewind', 'Rewind to 2012', 'Rewind', 'pair', {
  camera: ['The same table, the same pair', 'Three-quarter, street level', 'Everything runs backwards, then forwards fast', 'Continues'],
  say: [
    'Now rewind.',
    'Same city, the same kind of household, the same kind of house. But this time they start in March two thousand twelve, near the bottom.',
    'Prices climb from the first month. Ten years in, the buyer is far ahead, and still in the house.',
  ],
  see: [
    [0, 'Tape rewind: the clock spins back, the flag lifts off, the light comes back on, the brick flies up.', 'rewind'],
    [1, 'The clock stops at MARCH 2012; the studio warms.', 'twelve'],
    [2, 'PLAY at four times: WORTH climbs away from OWES, the rope swings to the buyer.', 'climb'],
  ],
  onScreen: ['MARCH 2012'],
  purpose: 'The opposite world for the same kind of pair (pack/heroes.json detroit-2012: never sold, buyer $78K ahead at year 10).',
  link: 'Same rules, opposite result.',
});
S('the-question', 'Which one is normal', 'The question', 'pair', {
  camera: ['The two runs side by side, then the table beyond', 'Three-quarter, rising', 'Crane up and back', 'Ends chapter 1'],
  say: [
    'Same rules. Only the start month changed, and it flipped the result.',
    'To find out which one is normal, we ran every start month since nineteen seventy-five, in three cities, plus ten thousand futures reshuffled from real history.',
    'Three things decide who wins. The third is the one nobody argues about.',
  ],
  see: [
    [0, 'The dark 2006 house and the lit 2012 house side by side, their ropes at opposite ends.', 'flipped'],
    [1, 'The camera cranes up: behind the pair the table runs on into a city of thousands of houses switching on.', 'ran'],
    [2, 'Three plates rise; the third stays face-down.', 'Three'],
  ],
  onScreen: [],
  purpose: 'Turn one story into the question the whole run answers; the promise.',
  link: 'Into the machine.',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 152 });
const doc = {
  version: 1, id: ID,
  title: 'We Ran Rent vs Buy 10,000 Times. One Number Decides It',
  kicker: 'A live simulation run: real prices, rents, rates and layoffs since 1975',
  lede: 'Two identical households, one buys, one rents. We run their lives on real history and watch who ends up richer.',
  source: 'Written by hand on 2026-12-14 from docs/sandbox/rent-vs-buy/beats-v3.md; figures from renders/sandbox/rent-vs-buy/stage4-seed20261213.',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};
if (process.argv.includes('--dry')) { for (const s of built) console.log(s.id.padEnd(14), (s.end - s.start).toFixed(1)); console.log('total', duration); }
else await importBoard(doc, CHAPTERS, words);
