// "Rent vs buy": the storyboard, written by hand (2026-12-13) from docs/sandbox/rent-vs-buy/outline.md (draft 2) and
// imported through the API.     node scripts/sandbox/rent-vs-buy/video/board.mjs [--dry]
//
// Every number said comes from renders/sandbox/rent-vs-buy/stage4-seed20261213/summary.json or pack/heroes.json of the
// same run (the outline names each path). Look: the cardboard model city (library/looks3d/cardboard): amber windows =
// owner, blue = renter, dim ember = owes more than the house is worth, grey and unlit = lost the home.
import { buildScenes, importBoard } from '../../../hand-board.mjs';

const ID = 'rent-vs-buy';
const CHAPTERS = [
  ['hook', 'Same street', '#C9822F'], ['bet', 'The bet', '#7C8C9A'], ['normal', 'Year ten', '#B79A6B'],
  ['break', 'Year thirty', '#8A5A3C'], ['autopsy', 'What decides it', '#6E7F8C'], ['twist', 'The down payment', '#C9822F'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// ───────────────────────────── SAME STREET ─────────────────────────────
S('same-street', 'Same street, same house', 'Same street', 'hook', {
  hero: true,
  camera: ['The two cardboard houses close, filling the frame', 'Front-on, eye level', 'Slow push in', 'Opens the video'],
  say: [
    'Detroit, March 2006. Two households with the same pay move into the same street, into the same house.',
    'One buys. One rents, next door.',
    'Two years later, the house is worth less than the loan. Ten years later, the buyer has to sell.',
  ],
  see: [
    [0, 'Two cardboard houses side by side, windows lit from inside. A card in front of each: WORTH $176K, OWES $141K and RENTING, SAVINGS $61K.', 'Detroit'],
    [1, 'The left house glows amber (owner), the right one blue (renter).', 'buys'],
    [2, 'The years run. On the buyer\'s card WORTH falls under OWES and the amber window drops to a dim ember.', 'less'],
    [2, 'In 2016 the left house goes grey and unlit: HOME LOST. The renter\'s window stays bright.', 'sell'],
  ],
  onScreen: ['WORTH $176K', 'OWES $141K', 'SAVINGS $61K', 'HOME LOST'],
  purpose: 'A real simulated pair from the run (pack/heroes.json, detroit-2006), shown before any rule is explained.',
  establishes: ['The pair', 'Amber = owner, blue = renter, unlit = lost the home'],
  link: 'Start the same two households six years later.',
  keep: ['The same two houses close the video'],
});
S('six-years-later', 'Six years later', 'Six years later', 'hook', {
  camera: ['Two blocks of 96 small houses, one per pair', 'High three-quarter', 'Slides from one block to the other', 'Travels from the pair'],
  say: [
    'Now start the same two households in 2012.',
    'Of 96 Detroit pairs that started in 2006, not one buyer was ahead after ten years. Of 96 that started in 2012, 94 were.',
  ],
  see: [
    [0, 'The pair\'s windows brighten: a 2012 start, the house climbing.', '2012'],
    [1, 'A block of 96 houses on a plate 2006 · YEAR 10: every window blue (renter ahead).', 'not'],
    [1, 'A second block, 2012 · YEAR 10: all but two windows amber (buyer ahead).', '94'],
  ],
  onScreen: ['2006 · YEAR 10', '2012 · YEAR 10'],
  purpose: 'The start year alone flips the answer: summary stage2.side2006vs2012.detroit.cohort (0 and 0.979 of 96).',
  establishes: ['A lit window in a block = who is ahead in that pair'],
  link: 'Same city, same rules.',
});
S('the-promise', 'Three things decide it', 'The promise', 'hook', {
  camera: ['Up and back over the whole Detroit city, then three tables', 'High', 'Rising pull-back', 'Continues'],
  say: [
    'Same city, same rules. The years you happen to live through can decide it.',
    'We ran these two households from every month since 1975, in three cities, plus ten thousand reshuffled futures.',
    'Over thirty years the renter came out ahead 7 times in 10. Then we changed one number, and it flipped.',
    'Three things decide who wins. The third is the one neither side talks about.',
  ],
  see: [
    [0, 'The camera lifts off the blocks: a whole cardboard city, one district per start year.', 'years'],
    [1, 'Three tables: SAN FRANCISCO, DALLAS, DETROIT, each a city of lit houses.', 'three'],
    [2, 'A cardboard plate: 7 IN 10.', '7'],
    [3, 'Three plates stand up in a row: WHEN YOU START, WHETHER YOU STAY, and a third turned face down.', 'Three'],
  ],
  onScreen: ['SAN FRANCISCO', 'DALLAS', 'DETROIT', '7 IN 10', 'WHEN YOU START', 'WHETHER YOU STAY'],
  purpose: 'The promise and the title\'s claim before 0:45 (stage2.pooled y30: 0.288 exact, 0.304 reshuffled).',
  establishes: ['Three cities', 'Three things decide it; the third is hidden'],
  link: 'First, the spreadsheet everybody uses.',
});

// ───────────────────────────── THE BET ─────────────────────────────
S('the-bet', 'The bet', 'The bet', 'bet', {
  camera: ['The pair, with two cardboard ramps on the table behind them', 'Three-quarter', 'Holds', 'Travels'],
  say: [
    'The usual spreadsheet gives the house a smooth 3 to 4 percent a year, and shares 10. Fed those numbers, our model matches it to within about 1 percent.',
    'Then we swap the smooth lines for 50 years of real prices, rents, mortgage rates and layoffs.',
    'Two rules for now. Both households earn the same, and lose the same jobs in the same months.',
    'The buyer puts 20 percent down. The renter puts that same money into an index fund, on day one.',
  ],
  see: [
    [0, 'Two smooth cardboard ramps rise behind the pair: HOUSE and SHARES.', 'smooth'],
    [0, 'A plate: WITHIN 1%.', '1'],
    [1, 'The ramps snap into jagged cut-outs of the real history: Detroit home prices and US shares, after inflation.', 'real'],
    [2, 'Both houses dim together for a few months: the same job loss.', 'jobs'],
    [3, 'Plates in front of the houses: 20% DOWN and SAME MONEY IN SHARES.', '20'],
  ],
  onScreen: ['HOUSE', 'SHARES', 'WITHIN 1%', '20% DOWN', 'SAME MONEY IN SHARES'],
  purpose: 'The stage 1 check (summary stage1.rows within 1.2%) and only the two rules needed to read the piles.',
  establishes: ['20% down against the same money in shares'],
  link: 'Run every pair for ten years.',
});

// ───────────────────────────── YEAR TEN ─────────────────────────────
S('coin-flip', 'Year ten is a coin flip', 'Coin flip', 'normal', {
  hero: true,
  camera: ['The pile on its ruler, low and wide', 'Front-on', 'Slow push in', 'Travels'],
  say: [
    'Run every pair for ten years. The buyer is ahead in 5 out of 10.',
    'In the real history, in the reshuffled history, and for someone buying today.',
    'Whichever side you are on, half the evidence agrees with you. That is why the argument never ends.',
  ],
  see: [
    [0, 'One hundred small houses drop onto a ruler, BUYER MINUS RENTER, $0 in the middle: blue left, amber right, one hump on $0.', 'ten'],
    [1, 'Plate on the ruler: YEAR 10. Three small tags settle: 52%, 51%, 51%.', 'history'],
    [2, 'The two halves light in turn, blue then amber.', 'half'],
  ],
  onScreen: ['BUYER MINUS RENTER', 'YEAR 10', '$0'],
  purpose: 'The false normal: stage2.pooled year 10 is 0.519 / 0.513 / 0.509.',
  establishes: ['The pile: each house one pair, left = renter ahead, right = buyer ahead'],
  link: 'Keep going.',
});

// ───────────────────────────── YEAR THIRTY ─────────────────────────────
S('year-thirty', 'Year thirty', 'Year thirty', 'break', {
  camera: ['The same pile', 'Front-on', 'Holds, then eases back', 'Continues'],
  say: [
    'Keep going to year 30, and the coin stops being fair.',
    'The buyer is ahead in only 3 out of 10. For someone buying today, 2 out of 10.',
  ],
  see: [
    [0, 'The plate turns YEAR 10 → YEAR 30; the houses slide left across $0.', '30'],
    [1, 'Seven in ten houses stand left of $0.', '3'],
    [1, 'A plate rises beside the pile: BUYING TODAY · 2 IN 10.', '2'],
  ],
  onScreen: ['YEAR 30', 'BUYING TODAY · 2 IN 10'],
  purpose: 'stage2.pooled year 30: 0.288 exact, 0.304 reshuffled, 0.223 today.',
  link: 'And the cities split.',
});
S('three-cities', 'The cities split', 'Three cities', 'break', {
  camera: ['Three tables side by side, a block of 100 houses on each', 'High three-quarter', 'Pans left to right', 'Travels'],
  say: [
    'And the cities split. In San Francisco\'s real history, buyers still won 6 out of 10.',
    'In Detroit\'s, 1 in 100.',
  ],
  see: [
    [0, 'Three blocks of 100 houses: SAN FRANCISCO, DALLAS, DETROIT · YEAR 30. San Francisco\'s mostly amber.', 'Francisco'],
    [1, 'Detroit\'s block: one amber window in a hundred.', '1'],
  ],
  onScreen: ['SAN FRANCISCO', 'DALLAS', 'DETROIT', 'YEAR 30'],
  purpose: 'stage2.pooled.perMetro, exact history, year 30: sf 0.624, dallas 0.218, detroit 0.012.',
  link: 'Detroit shows how it goes wrong.',
});
S('detroit-dark', 'Detroit goes dark', 'Detroit dark', 'break', {
  hero: true,
  camera: ['Down into the Detroit city, then the pair again', 'High, coming down', 'Descends', 'Travels'],
  say: [
    'Detroit shows how it goes wrong on the way. By 2010, almost a third of its owners owed more than their house was worth.',
    'Of the buyers who started in 2007, one in seven lost the house to the bank. And our buyer from the start held on until 2016, then had to sell.',
    'Even that is an undercount: real owners fell behind on payments far more often than ours did.',
  ],
  see: [
    [0, 'The calendar runs 2006 → 2010 over the city; amber windows in the 2005 to 2008 districts drop to ember. Plate: 2010.', '2010'],
    [1, 'Some houses in the 2007 district go grey and unlit and stay so.', 'bank'],
    [1, 'Back to the pair: the buyer\'s card reads HOME LOST.', '2016'],
    [2, 'The camera holds on the dark houses.', 'undercount'],
  ],
  onScreen: ['2010', 'HOME LOST'],
  purpose: 'stage3.calendar.metros.detroit[2010].underwater 0.317; distressByStartYear.detroit[2007] foreclosure 0.146; hero detroit-2006 sold in month 120.',
  link: 'So the first thing is the year you start.',
});

// ───────────────────────────── WHAT DECIDES IT ─────────────────────────────
S('when-you-start', 'The year you start', 'When you start', 'autopsy', {
  camera: ['A San Francisco pair', 'Front-on', 'Slow push in', 'Travels'],
  say: [
    'So the first thing is the year you start.',
    'In San Francisco, buyers who started in 2006 were ahead after five years 0 times in 10. Buyers who started in 2012, nearly every time.',
  ],
  see: [
    [0, 'The first plate, WHEN YOU START, stands up beside a San Francisco pair, bought November 2012.', 'first'],
    [1, 'The buyer\'s card climbs: WORTH $552K → $1,052K, OWES $442K → $340K; the amber window brightens.', '2012'],
  ],
  onScreen: ['WHEN YOU START', 'WORTH $552K', 'OWES $442K'],
  purpose: 'stage2.side2006vs2012.sf.cohort year 5: 0 and 0.99; hero sf-2012.',
  link: 'The second is whether you stay put.',
});
S('staying-put', 'Whether you stay put', 'Staying put', 'autopsy', {
  camera: ['A street of buyers\' houses', 'Three-quarter', 'Tracks along the street', 'Travels'],
  say: [
    'The second is whether you stay put. More than half of buyers sell at some point in 30 years, and a quarter sell within ten.',
    'Every sale costs 6 percent of the house, every purchase 3 percent more, and the loan starts again from month one.',
    'Buyers who never sold ended ahead 34 times in 100. Buyers who moved and bought again: 27.',
  ],
  see: [
    [0, 'WHETHER YOU STAY stands up. Along a street, houses lift off their lots one after another and land on new ones.', 'sell'],
    [1, 'Where each house stood, a toll plate drops: 6%. Where it lands, another: 3%.', '6'],
    [2, 'Two tags: NEVER SOLD 34 IN 100 and MOVED 27 IN 100.', '34'],
  ],
  onScreen: ['WHETHER YOU STAY', '6%', '3%', 'NEVER SOLD 34 IN 100', 'MOVED 27 IN 100'],
  purpose: 'stage3.pooled.boot buyerSoldAny 0.564, within 10 years 0.266; forcedSplit.boot never sold 0.341, moved and sold, never split 0.270.',
  link: 'The third is what the other money really does.',
});
S('other-money', 'What the other money really does', 'Other money', 'autopsy', {
  camera: ['A row of houses, each with a glass jar in front', 'Low three-quarter', 'Slow track', 'Travels'],
  say: [
    'The third is what the other money really does. The spreadsheet renter invests every spare dollar for 30 years. Real households do not: 44 in 100 invest none of it.',
    'With real habits instead, today\'s buyer goes from ahead 4 in 10 to 5 in 10 at year ten. And households that invest nothing are forced to sell their home four times as often.',
    'But by year 30 it barely matters. Even if nobody invests a dollar of the monthly surplus, the renter still wins 7 out of 10.',
    'So it is not the monthly savings. That leaves one thing.',
  ],
  see: [
    [0, 'In front of each house a glass jar. Each month a coin leaves the house: into the jar, or off the edge of the table. Plate: 44 IN 100 SAVE NONE.', '44'],
    [1, 'The row splits: the no-jar houses go dark four times as often.', 'four'],
    [2, 'Every jar empties; the year-30 pile still stands left of $0. Plate: 7 IN 10.', '7'],
    [3, 'The third plate turns face up, still blank.', 'one'],
  ],
  onScreen: ['44 IN 100 SAVE NONE', '7 IN 10'],
  purpose: 'stage4.groups.boot (invests none 0.437, distress 0.102 vs 0.025); sweep.textbook.today[10] 0.402 vs pooled 0.509; stress[0].invest0 0.316 / 0.295 / 0.276.',
  link: 'It is the down payment.',
});

// ───────────────────────────── THE DOWN PAYMENT ─────────────────────────────
S('the-down-payment', 'It was the down payment', 'Down payment', 'twist', {
  hero: true,
  camera: ['The year-30 pile with a cardboard dial beside it', 'Front-on', 'Push in on the dial at each click', 'Travels'],
  say: [
    'It is the down payment. On day one the renter put it into US shares, and from 1975 to 2026, US shares had one of the best half centuries any market has had.',
    'Turn that one number down. Make shares 2 percent a year worse, and in the real history the buyer wins 6 out of 10.',
    'A cautious mix, 60 percent shares and 40 percent bonds, and it is about even.',
    'Keep the down payment in a savings account instead, and the buyer wins close to 9 out of 10.',
    'That is for people who save the way people really save. A renter who also invests every spare dollar still holds the buyer to about 6 in 10.',
  ],
  see: [
    [0, 'The third plate fills: THE DOWN PAYMENT. Beside the year-30 pile, a cardboard dial with three notches.', 'payment'],
    [1, 'Click: SHARES −2% A YEAR. The pile slides right across $0.', 'worse'],
    [2, 'Click: 60 / 40. The pile sits on $0.', 'even'],
    [3, 'Click: IN SAVINGS. The pile slides far right; nearly every window amber.', 'savings'],
    [4, 'A small tag under the dial: ALL SURPLUS INVESTED 6 IN 10.', 'spare'],
  ],
  onScreen: ['THE DOWN PAYMENT', 'SHARES −2% A YEAR', '60 / 40', 'IN SAVINGS'],
  purpose: 'sweep.stress year 30, exact: 0.288 → 0.588 (−2%), 0.457 (60/40), 0.857 (savings); savings with all surplus invested 0.620.',
  link: 'There is a second way to see it.',
});
S('ten-percent', 'Ten percent down', 'Ten percent', 'twist', {
  camera: ['The pile and a second, smaller dial', 'Front-on', 'Holds', 'Continues'],
  say: [
    'There is a second way to see it. Put 10 percent down instead of 20, as many first-time buyers do, and the renter starts with half as much in shares.',
    'The buyer\'s chance at year 30 goes from 3 in 10 to nearly 5.',
  ],
  see: [
    [0, 'A smaller dial: DOWN PAYMENT 20% → 10%. The renter\'s plate SAME MONEY IN SHARES halves.', 'half'],
    [1, 'The year-30 pile slides back toward $0.', '5'],
  ],
  onScreen: ['DOWN PAYMENT 20% → 10%'],
  purpose: 'sweep.sensitivity[downPct].lo year 30: 0.473 exact, 0.459 reshuffled, 0.368 today.',
  link: 'For someone buying this year, the bar is higher.',
});
S('buying-today', 'Buying today', 'Buying today', 'twist', {
  camera: ['A Dallas pair bought today', 'Front-on', 'Slow push in', 'Travels'],
  say: [
    'For someone buying this year, the bar is higher. As history ran, the buyer wins 2 in 10. If shares do 2 percent a year worse, 4 in 10. Better than even only if shares do worse and the renter plays it safe too.',
    'So here is the rule. Buying beats renting when you would not have left that down payment in shares for 30 years anyway. Be honest about which one you are.',
  ],
  see: [
    [0, 'A Dallas pair, bought today at $401K: year 10, the buyer $65K ahead (amber brighter); year 30, $333K behind (blue brighter).', 'year'],
    [1, 'The dial turns back to the first notch.', 'rule'],
  ],
  onScreen: ['YEAR 10', 'YEAR 30'],
  purpose: 'stress, today, year 30: 0.223 / 0.444 / 0.401 / both 0.572; hero dallas-today (today\'s dollars).',
  link: 'Net worth is all we counted.',
});
S('not-in-the-pile', 'What is not in the pile', 'Not in the pile', 'twist', {
  hero: true,
  camera: ['The Detroit pair from the opening', 'Front-on, eye level', 'Slow pull back', 'Ends the video'],
  say: [
    'Net worth is all we counted. Nobody can raise your rent or ask you to leave, the school stays the same, the walls are yours, and at 65 the housing bill is mostly gone.',
    'Those are real, and they are not in this pile. Which bet wins depends on years nobody can see yet. Now you know what each side is betting on.',
  ],
  see: [
    [0, 'Back on the Detroit street, the two houses, both windows lit.', 'counted'],
    [1, 'The camera pulls back over the whole lit city.', 'years'],
  ],
  onScreen: [],
  purpose: 'What net worth leaves out, and the close on the opening pair.',
  link: '',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 152 });
const doc = {
  version: 1, id: ID,
  title: 'Renting Beat Buying 7 Times in 10. Until We Changed One Number',
  kicker: 'Thousands of buyer and renter pairs on fifty years of real prices, rents, rates and layoffs',
  lede: 'Two identical households, one buys and one rents. At ten years it is a coin flip; at thirty the renter is ahead 7 times in 10. Three things decide it: the year you start, whether you stay put, and the down payment sitting in US shares. Take that money out of shares and the buyer wins.',
  source: 'Written by hand on 2026-12-13 from docs/sandbox/rent-vs-buy/outline.md; figures from renders/sandbox/rent-vs-buy/stage4-seed20261213.',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
