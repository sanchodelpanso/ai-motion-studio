// "Why AI Is Eating All the World's RAM": the storyboard, planned by hand (2026-11-15) and imported through the API.
//   node scripts/ram-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// An industry story told as one chain of cause and effect, with each piece of technology explained at the moment the
// story needs it. The hook is a dated paradox (more memory than ever, not enough to go round; Intel, which quit RAM in
// 1985, losing 28.6% in a day to a RAM shortage). One analogy carries it: a memory factory is an oven with a fixed
// number of trays (wafers); ten trays stand for a month of the world's memory, and the video is about who gets them.
// It ends where it began, on Intel and 1985.
// The brief is final from the first import (the server refuses a changed brief): later facts go in production notes.
//
// SOURCES (all read on 2026-11-15; use them for the video's description):
//   Intel, 30 Oct 2026 (−28.6%, worst day since 1974; Q4 guide $15–16B vs ~$17B; PCs −12% 2026, −10% 2027; Dell, AMD):
//     https://beinsure.com/news/intel-intc-shares-plunge-as-investment-banks-slash-targets/
//     https://finance.yahoo.com/markets/stocks/articles/intel-stocks-drop-28-today-200244088.html
//     https://247wallst.com/investing/2026/10/30/intel-plunges-25-as-weak-outlook-and-pc-slump-overshadow-earnings-beat-dell-tumbles-13-amd-sinks-10-nvidia-falls-3/
//   Intel Q3 2026 segments ($16.5B; client $8.1B −5%; data centre and AI $7.3B +78%):
//     https://www.intc.com/news-events/press-releases/detail/1786/intel-reports-third-quarter-2026-financial-results
//   Intel's 1985 exit from DRAM (Grove and Moore): https://www.npr.org/transcripts/150057676
//   HBM's share of DRAM wafers (about 20% now, nearly 30% in 2027):
//     https://www.trendforce.com/news/2026/09/29/news-samsung-sees-hbm-taking-nearly-30-of-industry-dram-capacity-in-2027-up-from-20-currently/
//   Nvidia Rubin (288 GB HBM4 per GPU, 72 per rack, 20.7 TB): https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/
//   SK Hynix Q3 2026 (₩83.3T ≈ $62B, 80% margin, sold out through 2029, 14 customers):
//     https://www.trendforce.com/news/2026/10/28/news-sk-hynix-3q26-opm-hits-record-80-says-dram-hbm-effectively-sold-out-to-2029-14-lta-customers-signed/
//   Counterpoint Q3 2026 (DRAM revenue +369% to ~$200B; shares 38 / 29 / 21 / 9): https://counterpointresearch.com/en/insights/dram-super-cycle-nears-dollar-200b
//   Anthropic S-1, risk factors (26 Oct 2026): https://www.sec.gov/Archives/edgar/data/0002130357/000162828026067168/anthropicpbc-sx1.htm
//     https://en.sedaily.com/finance/2026/10/27/anthropic-flags-hbm-supply-risk-from-samsung-sk-hynix-in
//   Sam Altman on Cheeky Pint (29 Oct 2026; the words at 29:22, the makers' caution at 27:48, Intel at 28:50): https://www.youtube.com/watch?v=iMsUcCYNKqY
//   Micron ends Crucial (3 Dec 2025): https://www.axios.com/2025/12/03/micron-exits-crucial-consumer-business
//   RAM kit prices: https://www.tomshardware.com/pc-components/ram/ram-price-index-2026-lowest-price-on-ddr5-and-ddr4-memory-of-all-capacities
//   Switch 2 and Xbox prices: https://www.wpxi.com/contributor/switch-2-price/KET42PLN4M62VCTEURUOWX4OHY/
//   Phones (IDC, −16.7% in 2026): https://www.idc.com/resource-center/blog/smartphone-shipments-set-for-record-16-7-drop-in-2026-as-the-memory-crisis-hits-full-force/
//   Samsung's HBM team (2019): https://www.kedglobal.com/newsView/ked202403290013
//   CXMT (debut +466%, 1260H list, Entity List calls): https://www.cnbc.com/2026/07/27/cxmt-china-market-debut-chipmaker-ipo.html
//     https://qz.com/cotton-urges-commerce-cxmt-entity-list-memory-chips-111226
//   New fabs: https://www.koreajoongangdaily.com/business/sk-hynix-board-approves-38b-investment-to-build-two-facilities-for-dram-and-nand-chips/12814527
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'why-ai-is-eating-all-the-worlds-ram';
const CHAPTERS = [
  ['hook', 'The shortage', '#E2553A'], ['quit', 'Why Intel quit', '#8A7A5C'], ['trays', 'The oven and its trays', '#2C54C6'], ['ai', 'AI arrives', '#E2553A'],
  ['choice', 'The choice', '#B7A26A'], ['you', 'It reaches you', '#D9B45A'], ['intel', 'Back to Intel', '#4F8EC2'], ['winners', 'Winners and losers', '#5B79B8'],
  ['ovens', 'Why not build more', '#6F7780'], ['close', 'The trays', '#30343A'],
];
const TABLE = 'Three-quarter from above, long lens';
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE SHORTAGE ─────────────────────────────
S('more-than-ever', 'More memory than ever, and not enough', 'The paradox', 'hook', {
  hero: true,
  camera: ['The end of an oven and the wafers coming out of it, then one kit of RAM', TABLE, 'Holds as the wafers pile up; follows the pile a little way as it slides off; settles close on the kit', 'Opens the video'],
  say: ['Right now, the world is making more memory than at any time in history.', "And there isn't enough to go around.", 'In mid-2025, this kit of RAM cost about a hundred dollars. Today: four hundred and fifty.'],
  see: [
    [0, 'Cream paper, soft light. A gleaming silicon wafer slides out of a long charcoal oven, covered edge to edge in memory chips. Another follows, and another, stacking into a tall pile; a counter beside the pile runs up and up.'],
    [1, 'The whole pile slides away along the paper and out of the right edge of the frame, pulled toward something unseen. Where it stood, one small thing is left: a kit of two RAM sticks.', "isn't"],
    [2, 'Close on the kit: blue boards, black chips, gold contacts. A white flap-display price tag stands beside it reading $108, with AUG 2025 small under it. The flaps turn over, digit by digit, to $450 · NOV 2026.', 'hundred'],
  ],
  onScreen: ['32 GB', '$108 · AUG 2025', '$450 · NOV 2026'],
  composition: 'The oven at the left edge, the pile in the middle; when the pile leaves, the kit sits alone a little right of centre with its price tag large beside it.',
  purpose: 'The hook: a paradox with numbers. Record production, a shortage, and a price the viewer can feel.',
  assumes: [], establishes: ['The world is making more memory than ever', 'There is not enough of it', 'A 32 GB kit went from about $100 to $450'],
  link: 'It has hit more than shoppers.',
  keep: ['The pile of wafers leaves to the right, toward something not yet shown', 'The price tag turns from $108 to $450'],
});
S('intel-crash', 'Twenty-nine percent in a day', 'Intel', 'hook', {
  hero: true,
  camera: ['An Intel processor and the line of its share price; then an old memory chip beside it', TABLE, 'Travels along the paper from the kit to the processor; pushes in on the old chip at the end', 'Travels along the table; no cut'],
  say: ['And one Friday in October, the same shortage erased almost twenty-nine percent of Intel in a day: its worst since 1974.', "Intel doesn't make RAM. It quit in 1985.", "So where is all the memory going? And why can't anyone just make more?", 'To see why no one builds more, look at why Intel quit.'],
  see: [
    [0, 'The camera travels along the paper to a modern Intel processor, the Intel logo on a boxed tag beside it. A thin line is drawn on the paper like a share chart: it runs level, then drops off a cliff. A flap tag on the line turns to −28.6%, with 30 OCT 2026 under it.', 'erased'],
    [1, 'Next to the processor lies a much older chip: purple ceramic, a gold lid, two rows of gold legs, the old Intel logo. Its tag: 1985.', 'quit'],
    [2, 'Wide for a moment: far to the right, the pile of wafers from the opening is still sliding away into the distance; in the middle of the table stands the oven, its door shut.', 'where'],
    [3, 'The camera pushes in on the old chip until it fills the frame.', 'look'],
  ],
  onScreen: ['INTEL −28.6% · 30 OCT 2026', '1985'],
  composition: 'The processor and the falling line fill the frame; the old chip sits small at their side until the push in.',
  purpose: 'The riddle that the video answers: a company that does not make RAM, sunk by a RAM shortage. Two questions are asked.',
  assumes: ['The shortage'], establishes: ['Intel lost 28.6% in one day, its worst since 1974', 'Intel has not made RAM since 1985', 'Two questions: where the memory goes, and why no one makes more'],
  link: 'Back to 1985.',
  keep: ['The tag reads −28.6%', 'The old chip is tagged 1985'],
});

// ───────────────────────────── WHY INTEL QUIT ─────────────────────────────
S('memory-company', 'A memory company', 'Founded on memory', 'quit', {
  camera: ['The old Intel chip and a panel of magnetic core memory', TABLE, 'Holds close; a slow drift as the chips multiply', 'Stays on the old chip'],
  say: ['Intel was founded in 1968 to make memory.', "Two years later, its eleven-oh-three chip began replacing the magnetic memory inside computers. It was Intel's first hit."],
  see: [
    [0, 'The old chip on the paper. Its tag turns back from 1985 to 1968; beside it, a small boxed tag with the first Intel logo.'],
    [1, 'A panel of magnetic core memory lies on the paper: a woven grid of tiny rings on crossing wires, the size of a hand. The chip, now tagged 1103 · 1970, lands beside it; the panel dims and slides away, and chips like it multiply into neat rows.', 'eleven'],
  ],
  onScreen: ['1968', '1103 · 1970'],
  composition: 'The chip and the core panel side by side, the panel much the larger; then rows of chips filling the paper behind.',
  purpose: 'Intel began as a memory company: the stake of what it later gave up.',
  assumes: ['Intel quit RAM in 1985'], establishes: ['Intel was founded in 1968 to make memory', 'The 1103 (1970) was its first hit'],
  link: 'So what went wrong?',
  keep: ['The chip is the 1103, dated 1970'],
});
S('the-same-chip', 'Only price is left', 'A commodity', 'quit', {
  camera: ['Two identical chips and a socket, then a row of chips with price tags', TABLE, 'Close on the two chips; pulls back along the row as the prices fall', 'Travels a short way along the rows of chips'],
  say: ['But a memory chip from one company works exactly like a memory chip from another.', 'So when Japanese makers learned to build them better and cheaper, there was only one thing left to compete on: price.', "By 1985, Intel's memory business was bleeding money."],
  see: [
    [0, 'Two chips side by side, identical but for their logos: Intel on one, NEC on the other. Each in turn drops into the same socket on a small board, and the board lights the same way.', 'exactly'],
    [1, 'More chips line up behind the second, with the real logos of NEC, Hitachi, Toshiba and Fujitsu. Under every chip stands a price tag, and all the tags tick downward together, step after step.', 'Japanese'],
    [2, "A thin line across the paper marks what a chip costs to make. Intel's price tag sinks through it and keeps going; the tag turns coral.", 'bleeding'],
  ],
  onScreen: ['COST TO MAKE'],
  composition: 'The socket in the middle with a chip either side; then the row of chips receding, their price tags in a line below them.',
  purpose: 'Why memory is a brutal business: every chip is interchangeable, so makers compete only on price.',
  assumes: ['Intel made memory'], establishes: ['Memory chips from different makers are interchangeable', 'Japanese makers undercut Intel', 'By 1985 Intel was losing money on memory'],
  link: 'Two men had to decide what to do about it.',
  keep: ['Both chips light the same board', "Intel's price ends below the cost line"],
});
S('grove-and-moore', 'What would a new boss do?', 'The decision', 'quit', {
  hero: true,
  camera: ['A photograph of Andy Grove and Gordon Moore as a print on the paper', 'Nearly straight down on the print, a slight tilt', 'A slow push on the print; follows the chip to the edge of the table; settles on the new processor', 'The camera rises from the row of chips to the print'],
  say: ["So Intel's president, Andy Grove, asked its chairman, Gordon Moore, a question.", 'If the board threw us out and brought in a new boss, what would he do?', "Moore's answer: get out of memory.", 'So they did it themselves. In October 1985, Intel left the business it was built on, and bet everything on processors.'],
  see: [
    [0, 'A real photograph of Andy Grove and Gordon Moore from the 1980s lies on the paper as a print, its layers drifting slightly apart as the camera moves. A date tag beside it: 1985.'],
    [1, 'The camera holds on the print. On the paper between the two men lies the memory chip.', 'board'],
    [2, 'The memory chip slides slowly toward the edge of the table.', 'get'],
    [3, 'It goes over the edge. Where it lay, a new chip lands: a square ceramic processor marked 386, tagged OCT 1985. Round it, the paper fills with the outlines of personal computers.', 'October'],
  ],
  onScreen: ['1985', '386 · OCT 1985'],
  composition: 'The print fills most of the frame, the chip small and central on it; the edge of the table runs along the bottom of the frame.',
  purpose: 'The human centre of the back story: Intel chooses to leave memory. Planted for the ending.',
  assumes: ['Intel was losing money on memory'], establishes: ['Grove asked Moore what a new boss would do; the answer was to get out of memory', 'Intel left memory in October 1985 and bet on processors'],
  link: 'And the ones who stayed?',
  keep: ['A real photograph, not a drawing', 'The memory chip leaves; the 386 takes its place'],
});
S('three-left', 'Dozens became three', 'Three left', 'quit', {
  camera: ['A long line of prices across the paper, logo tags standing along it', TABLE, 'Travels along the line from left to right; rises at the end to take in the ovens', 'The camera pulls back from the 386 along the table'],
  say: ['For the companies that stayed, memory remained a brutal business.', 'Every boom ended in a glut. Every glut killed someone.', 'Dozens of makers became three: Samsung, SK Hynix and Micron.', 'And every one of them learned the same lesson: never build too much.'],
  see: [
    [0, 'A long line is drawn across the paper: the price of memory through the years, swinging up and down like waves. Along it stand dozens of small boxed tags, the real logos of memory makers.'],
    [1, 'With every trough of the line, a few tags tip over and lie flat. Two of them carry dates as they fall: QIMONDA · 2009, ELPIDA · 2012.', 'glut'],
    [2, 'Three tags are left standing, and grow: Samsung, SK Hynix, Micron. Behind each rises a long charcoal oven, sized to its share: 38%, 29%, 21%. A fourth, much smaller, stands at the back: CXMT, 9%.', 'three'],
    [3, 'On each oven a small dial sits at a cautious setting, well short of full.', 'never'],
  ],
  onScreen: ['QIMONDA · 2009', 'ELPIDA · 2012', '38%', '29%', '21%', '9%'],
  composition: 'The wave line runs the width of the frame; the three ovens rise behind its right-hand end.',
  purpose: 'Memory after Intel: booms, gluts, bankruptcies, and three survivors who learned caution. Planted for "why not build more".',
  assumes: ['Memory competes on price'], establishes: ['Memory gluts bankrupted makers', 'Three makers remain: Samsung 38%, SK Hynix 29%, Micron 21%', 'They learned never to build too much'],
  link: 'Here is what those three actually make.',
  keep: ['Three large ovens and one small one', 'The dials sit short of full'],
});

// ───────────────────────────── THE OVEN AND ITS TRAYS ─────────────────────────────
S('the-wafer', 'A wafer', 'The wafer', 'trays', {
  camera: ['One wafer on the paper, then its surface, then inside one chip', 'Three-quarter, then nearly straight down', 'One unbroken push from the whole wafer into a single chip', 'The camera comes down from the ovens to one wafer in front of them'],
  say: ['Here is what those three actually make.', 'A disc of silicon the size of a vinyl record: a wafer. Printed on it, about a thousand memory chips.', 'And in every chip, billions of microscopic buckets, each holding one bit as a tiny charge.'],
  see: [
    [0, 'One wafer lies on the paper, mirror-bright.'],
    [1, 'A vinyl record lands beside it: exactly the same size. The camera closes on the wafer until its surface is a grid of small rectangles; a count beside it: 1,000 CHIPS.', 'vinyl'],
    [2, 'Into one rectangle: rows of tiny glass buckets on dark silicon, some full of coral charge, some empty, a small 1 or 0 badge over each.', 'buckets'],
  ],
  onScreen: ['300 MM', '1,000 CHIPS', '1', '0'],
  composition: 'The wafer and the record side by side, equal circles; then the grid of chips filling the frame.',
  purpose: 'What a memory maker physically produces: wafers of chips, each chip billions of charge buckets.',
  assumes: ['Three makers'], establishes: ['A wafer is a 300 mm disc carrying about a thousand memory chips', 'Each chip stores bits as charge in tiny buckets'],
  link: 'And a factory can only make so many of them.',
  keep: ['The wafer and the record are the same size', 'The buckets of the Computer Memory video'],
});
S('the-oven', 'An oven with a fixed number of trays', 'The oven', 'trays', {
  hero: true,
  camera: ['The oven, then all four ovens with a rack of ten trays in front of them', TABLE, 'Pulls back out of the chip to the oven; holds for a tray going through; pulls back wide to the rack', 'Pulls back out of the wafer'],
  say: ['Think of a memory factory as an oven with a fixed number of trays.', 'Every wafer is a tray. It goes in blank, and comes out about three months later, full of chips.', 'Add up every oven on Earth, and the number of trays barely changes from one month to the next.', 'Those trays are all the memory there is: for every phone, every laptop, every console, every car and every server.'],
  see: [
    [0, 'Back out to the long charcoal oven: a row of slots along its side, a warm glow behind a glass door.'],
    [1, 'A blank wafer rides in on a thin tray. A calendar tag beside the door flips through three months. The tray comes out of the far end, the wafer now covered in chips.', 'blank'],
    [2, 'Pull back to all four ovens. In front of them one long rack fills with ten trays, side by side: everything the world bakes in a month. A tag on the rack: 10 TRAYS · ONE MONTH.', 'every'],
    [3, 'Thin lines run from the trays to small models standing in front of the rack: four trays to a row of phones, three to servers, two to laptops and desktop PCs, one to everything else: a console, a car, a television.', 'phone'],
  ],
  onScreen: ['3 MONTHS', '10 TRAYS · ONE MONTH'],
  composition: 'The ovens across the back, the rack of ten trays across the middle, the small device models in a row along the front.',
  purpose: 'The analogy the whole video runs on: wafer capacity is a fixed number of trays, and ten trays stand for the world\'s monthly memory.',
  assumes: ['A wafer'], establishes: ['A memory factory makes a fixed number of wafers', 'A wafer takes about three months', 'Ten trays = one month of the world\'s memory, shared between phones, servers, PCs and the rest'],
  link: 'Then a new customer arrived.',
  keep: ['Ten trays', 'Before AI: phones 4, servers 3, PCs 2, everything else 1'],
});

// ───────────────────────────── AI ARRIVES ─────────────────────────────
S('ai-needs-memory', 'A chip that reads everything', 'AI', 'ai', {
  camera: ['The right end of the table: a rack of AI servers and one AI chip in front of it', TABLE, 'Travels right along the table to the rack; a slow push on the chip', 'Travels along the table past the rack of trays; no cut'],
  say: ['Then the chatbots arrived.', 'A large AI model is hundreds of gigabytes of numbers. And to write a single word, the chip has to read through all of them.', 'So an AI chip is only as fast as the memory right beside it.'],
  see: [
    [0, 'At the right end of the table, where the wafers of the opening went, stands something new: a tall rack of AI servers, and in front of it one large processor on its package, the Nvidia logo on a boxed tag.'],
    [1, 'Beside the processor lies a wide field of tiny tiles, every tile a number: the model. The whole field streams through the chip in one long ribbon; when the last tile has passed, one word appears on a white tag, a letter at a time.', 'single'],
    [2, 'The ribbon runs again for the next word. Hard against the edges of the processor, small towers of memory light up, feeding it.', 'memory'],
  ],
  onScreen: [],
  composition: 'The chip at the right, the field of tiles filling the left two thirds, the rack behind.',
  purpose: 'Why AI needs enormous, fast memory beside the processor.',
  assumes: ['The trays'], establishes: ['An AI model is hundreds of gigabytes of numbers', 'Writing one word reads all of them', 'AI chips are limited by their memory'],
  link: 'That memory has a name.',
  keep: ['The whole field of tiles passes for one word', 'This is where the wafers of the opening went'],
});
S('hbm', 'Eighteen laptops on one chip', 'HBM', 'ai', {
  camera: ['One memory tower lifted apart; then the chip; then the rack', TABLE, 'Rises with the tower as it comes apart; pulls back to the chip, then to the whole rack', 'Pushes in on one of the towers'],
  say: ['That memory is called HBM: ordinary memory chips, ground thinner than paper, stacked twelve high and wired straight through.', "One of Nvidia's newest AI chips carries two hundred and eighty-eight gigabytes of it: the memory of eighteen laptops.", 'A single rack holds seventy-two of those chips.'],
  see: [
    [0, 'One tower lifts apart: a dark base chip and twelve thin blue chips above it, columns of fine gold wire running straight down through all of them.', 'stacked'],
    [1, 'The tower closes. Eight towers stand round the processor; a tag reads 288 GB. Eighteen small laptops line up beside the chip, each tagged 16 GB.', 'eighteen'],
    [2, 'Pull back to the rack: seventy-two of the chips, a tag reading 20.7 TB. In front of the rack the laptops multiply into a field of 1,296.', 'seventy-two'],
  ],
  onScreen: ['HBM', '288 GB', '18 × 16 GB', '72 CHIPS · 20.7 TB', '1,296 LAPTOPS'],
  composition: 'The lifted tower fills the frame first; then the chip with its eight towers and the row of laptops; then the rack with the field of laptops before it.',
  purpose: 'What HBM is and how much one AI chip and one rack consume, in units a viewer owns.',
  assumes: ['AI chips need memory beside them'], establishes: ['HBM is ordinary memory chips stacked twelve high', 'One Nvidia chip carries 288 GB: eighteen laptops', 'A rack holds 72 chips'],
  link: 'And it comes from the same place as every other kind.',
  keep: ['Twelve memory chips over one base chip', 'Eight towers round the processor', '288 GB = 18 laptops of 16 GB'],
});
S('three-for-one', 'Three trays for one', 'Three for one', 'ai', {
  hero: true,
  camera: ['The rack of ten trays, then two chips side by side, then a balance', TABLE, 'Returns to the rack; close for the two chips; holds on the balance', 'Travels back along the table to the rack of trays'],
  say: ['And HBM is baked from the same wafers, in the same ovens.', 'But it is greedy. The chips are bigger, stacking ruins some of them, and each one takes longer to make.', 'To get the same amount of memory, HBM needs about three trays where ordinary RAM needs one.', 'Every gigabyte that goes into an AI chip takes three away from everything else.'],
  see: [
    [0, 'Back at the rack of ten trays. One tray glows coral and slides toward the AI side of the table.', 'same'],
    [1, 'Two chips side by side, one from each kind of tray: an ordinary memory chip, and an HBM chip, visibly larger, its surface dotted with the gold ends of the through-wires. A stack of HBM chips presses together; one cracks and slides aside.', 'bigger'],
    [2, 'A simple balance on the paper. On one side, one cobalt tray and what it yields: one block of memory. On the other, three coral trays and what they yield: one block of the same size. A tag between them: 3 : 1.', 'three'],
    [3, 'Three trays leave the rack together for one tower of HBM. The phones and laptops under the gap they leave go dim.', 'Every'],
  ],
  onScreen: ['3 : 1'],
  composition: 'The balance centred: one tray and its block on the left, three trays and the same block on the right, the tag between.',
  purpose: 'The physical bottleneck: HBM costs three times the wafers for the same memory.',
  assumes: ['The trays', 'HBM'], establishes: ['HBM comes from the same wafers and ovens', 'It needs about three trays for the memory one tray of ordinary RAM gives'],
  link: 'How many trays is that, so far?',
  keep: ['Three coral trays balance one cobalt tray', 'The blocks of memory on both sides are the same size'],
});
S('two-of-ten', 'Two trays of ten, then three', 'Two of ten', 'ai', {
  camera: ['The rack of ten trays and the models in front of it', TABLE, 'Holds square on the rack', 'Stays on the rack'],
  say: ['Today, about two of every ten trays on Earth are baked into HBM. Next year: three.', { pause: 'A third tray begins to turn coral.', seconds: 1 }, "And AI doesn't stop there. Every one of those racks needs ordinary memory too, by the terabyte."],
  see: [
    [0, 'The rack of ten. Two trays lift out of the lanes that led to phones and to PCs, one from each, and turn coral; a small AI chip stands under them. A third begins to turn, tagged 2027.', 'two'],
    [2, 'One more tray leaves the phones for the servers, which now hold four, a small data-centre rack standing under them. What is left: two trays for phones, one for PCs, one for everything else. The models under the lost trays stand dark.', 'ordinary'],
  ],
  onScreen: ['2026 · 2 OF 10', '2027 · 3 OF 10'],
  composition: 'The ten trays in one row across the frame; the coral ones at the right, nearest the AI side of the table.',
  purpose: 'The scale of the shift, on the ten trays: AI now takes most of them.',
  assumes: ['Three for one'], establishes: ['About 20% of wafers go to HBM now, about 30% next year', 'AI servers also take ordinary memory', 'Phones and PCs are left with fewer trays'],
  link: 'Why would the makers let that happen?',
  keep: ['Now: HBM 2, servers 4, phones 2, PCs 1, everything else 1', 'Phones lose two trays and PCs one: two go to HBM, one to servers', 'The total is still ten'],
});

// ───────────────────────────── THE CHOICE ─────────────────────────────
S('who-gets-the-trays', 'Look at who is asking', 'Two customers', 'choice', {
  camera: ['The view from the door of an oven, out along the table', 'Low, level with the oven door', 'A slow turn from the left of the table to the right', 'The camera comes round behind the rack to the oven door'],
  say: ['Now stand where the memory makers stand, and look at who is asking.', 'On one side, someone who buys one kit of RAM every five years.', 'On the other, the biggest buyers on Earth, signing contracts years ahead. SK Hynix has fourteen such customers, and has sold everything its ovens will bake through 2029.'],
  see: [
    [0, "The view from the oven's door, looking out along the table."],
    [1, 'To the left, one desktop PC with its side panel off and one kit of RAM beside it; under it a small calendar flips through five years.', 'kit'],
    [2, 'To the right, a row of fourteen sealed contract folders, each on a small stand, calendars beside them running 2027, 2028, 2029. The SK Hynix logo on the oven; a tag across its output: SOLD OUT THROUGH 2029.', 'fourteen'],
  ],
  onScreen: ['14 CONTRACTS', 'SOLD OUT THROUGH 2029'],
  composition: 'The oven door frames the shot: the single PC small at the left, the row of fourteen folders long at the right.',
  purpose: 'The business logic: one small occasional buyer against huge buyers on multi-year contracts.',
  assumes: ['AI takes the trays'], establishes: ['SK Hynix has 14 long-term customers', 'Its memory is sold out through 2029'],
  link: 'Those buyers know how scarce it is.',
  keep: ['One PC against fourteen contracts', 'The tag reads SOLD OUT THROUGH 2029'],
});
S('the-filing', 'A risk worth warning investors about', 'The filing', 'choice', {
  camera: ['A printed page on the paper', 'Nearly straight down on the page', 'A slow push on the marked passage', 'The camera comes down from the folders to a page lying beside them'],
  say: ['One AI company, Anthropic, has just filed to sell its shares to the public.', 'Among the risks it lists for investors: that the three companies that make this memory may not be able to make enough, fast enough.'],
  see: [
    [0, 'A printed page lies on the paper: the cover of a stock-market filing, the Anthropic logo on it, and a tag beside it: S-1 · 26 OCT 2026.'],
    [1, 'The page turns to RISK FACTORS. One passage has a line in its margin, and three names in it are underlined: SK hynix, Samsung, Micron.', 'three'],
  ],
  onScreen: ['S-1 · 26 OCT 2026', 'RISK FACTORS', 'SK hynix', 'Samsung', 'Micron'],
  composition: 'The page fills the frame, slightly turned; the three underlined names fall near the centre.',
  purpose: 'Evidence from the buyers\' side: an AI company warns its own investors that memory may run short.',
  assumes: ['Three makers', 'Big buyers'], establishes: ['Anthropic\'s IPO filing names the three memory makers as a supply risk'],
  link: 'Three days later, someone said it more bluntly.',
  keep: ['The filing is dated 26 OCT 2026', 'Only the three names are picked out'],
});
S('altman', 'Quite terrible', 'The quote', 'choice', {
  camera: ['A photograph of Sam Altman as a print, and a home PC beside it', TABLE, 'Holds; a small move from the print to the PC', 'The camera slides from the page to a print lying next to it'],
  say: ['Three days later, the head of OpenAI, Sam Altman, was on a podcast, talking about people who run AI on their own computers.', "Quote: from a global allocation perspective, it's quite terrible to have everybody have a bunch of the world's limited supply of D-RAM sitting in their own computer, being used five percent of the time."],
  see: [
    [0, 'A real photograph of Sam Altman lies on the paper as a print, a tag beside it: CHEEKY PINT · 29 OCT 2026.'],
    [1, 'Beside the print, a home PC with its side open, its two sticks of RAM lit cobalt; a small gauge over them sits at 5%. Further along the paper, the memory of one server with a gauge of its own, full. Nothing moves between the two. On a white card, only the words that matter, in quotation marks: “quite terrible” … “5% of the time”.', 'quite'],
  ],
  onScreen: ['CHEEKY PINT · 29 OCT 2026', '“quite terrible”', '“5% of the time”', '5%'],
  composition: 'The print at the left, the open PC and then the server memory to the right, each with its gauge; the white card between the print and the PC.',
  purpose: 'The view from the AI side, in its own words: memory in home computers is poorly used.',
  assumes: ['Memory is scarce'], establishes: ['Sam Altman called memory sitting in people\'s own computers a "quite terrible" use of a limited supply'],
  link: 'The makers had already acted on the same arithmetic.',
  keep: ['A real photograph', 'The quoted words are exact', 'He was speaking about running AI models on home computers', 'Two gauges only: nothing is shown being taken out of the PC'],
});
S('the-trays-move', 'The trays moved', 'Crucial', 'choice', {
  hero: true,
  camera: ['The rack of ten trays; then a shop shelf beside the Micron oven; then the whole table', TABLE, 'Holds on the rack as trays lift away; moves to the shelf; pulls back wide', 'The camera rises from the PC back to the rack'],
  say: ['So the trays moved.', 'In December 2025, Micron shut down Crucial, the brand it had sold to PC builders for twenty-nine years, and sent those chips to bigger customers.', 'Nobody broke a rule. The ovens simply went where the money was.'],
  see: [
    [0, 'The rack of ten. One by one, trays lift out of the lanes that led to phones and PCs and settle on the AI side of the table.'],
    [1, 'A boxed kit of RAM with the Crucial logo stands on a shop shelf, a tag beside it: 1996 – 2026. The shelf empties; the logo tag turns face down. Behind it, the conveyor from the Micron oven swings away from the shelf and toward the server racks.', 'Crucial'],
    [2, 'Wide on the table: the AI side crowded with coral trays, the device side thin.', 'money'],
  ],
  onScreen: ['DEC 2025', 'CRUCIAL · 1996 – 2026'],
  composition: 'The shelf at the left with its one box; the conveyor swinging across the middle; the racks at the right.',
  purpose: 'The choice made visible with a real, dated event: a maker drops its consumer brand to supply bigger buyers.',
  assumes: ['Two kinds of customer'], establishes: ['Micron ended its 29-year-old Crucial brand in December 2025 to supply larger customers', 'Supply followed the money'],
  link: 'And the people on the thin side felt it.',
  keep: ['The Crucial logo turns face down', 'The conveyor swings from the shelf to the racks'],
});

// ───────────────────────────── IT REACHES YOU ─────────────────────────────
S('price-not-volume', 'The same trays, sold for more', 'The price', 'you', {
  camera: ['The kit of RAM and its price tag; then the rack of ten trays with a stack of coins behind it', TABLE, 'Travels left along the table to the kit; moves to the rack of trays and holds there', 'Travels along the table; no cut'],
  say: ['And when the trays for ordinary memory run short, the price does what prices do.', 'In a single year, the money flowing to memory makers grew almost five times over, to nearly two hundred billion dollars in one quarter.', 'Almost none of that is more memory. It is the same trays, sold for more.'],
  see: [
    [0, 'The kit of RAM from the opening, its price tag turning upward again: $108, $200, $320, $450.'],
    [1, 'The rack of ten trays, held still in the frame. Behind it stands a short stack of gold coins tagged Q3 2025. The stack climbs to nearly five times its height, its tag turning to Q3 2026 · $200 BILLION; beside it: +369%.', 'five'],
    [2, 'While the coins climbed, the rack barely changed: the same ten trays, and a sliver of an eleventh.', 'same'],
  ],
  onScreen: ['$450', 'Q3 2025', 'Q3 2026 · $200 BILLION', '+369%'],
  composition: 'The rack of trays across the lower half of the frame, unmoving; the coin stack rising behind it to the top of the frame.',
  purpose: 'The price mechanism, with the money shown: revenue is up almost fivefold while output barely moved.',
  assumes: ['Fewer trays for ordinary memory'], establishes: ['Memory makers\' revenue rose 369% in a year to nearly $200 billion a quarter', 'Almost all of it is price, not volume'],
  link: 'And memory is in more than PCs.',
  keep: ['The coin stack grows to about 4.7 times its height', 'The rack stays in frame the whole time and gains only a sliver'],
});
S('it-is-in-everything', 'Memory is in everything', 'Everything', 'you', {
  camera: ['A row of opened devices on the paper', TABLE, 'Travels along the row, pausing at each price tag', 'The camera moves along the front of the table to the devices'],
  say: ['And memory is in everything.', 'Nintendo raised the price of the Switch 2 by fifty dollars, and named the memory shortage as the biggest reason.', 'Microsoft raised the Xbox by as much as a hundred and fifty.', 'And phone makers are heading for the sharpest fall in sales ever recorded: one phone in six, gone.'],
  see: [
    [0, 'A row of devices on the paper, each opened like a model kit: a laptop, a phone, a Switch 2, an Xbox, a graphics card. In every one, the memory chips glow cobalt.'],
    [1, 'The price tag by the Switch 2 turns from $449.99 to $499.99, the Nintendo logo on its boxed tag.', 'Switch'],
    [2, 'The tag by the Xbox turns up by $150, to $799.99.', 'Xbox'],
    [3, 'Six phones stand in a line. One turns coral, then fades to an outline. A tag: −16.7% · 2026.', 'six'],
  ],
  onScreen: ['$449.99 → $499.99', '+$150 · $799.99', '−16.7% · 2026'],
  composition: 'The devices evenly spaced in one row, their lids lifted off beside them; price tags stand in front of each.',
  purpose: 'The shortage reaches everyday things, with named, dated examples.',
  assumes: ['Memory prices rose'], establishes: ['The Switch 2 rose $50, with memory named as the biggest reason', 'The Xbox rose up to $150', 'Phone shipments are falling 16.7% in 2026, a record'],
  link: 'And one more product.',
  keep: ['The memory chips glow in every device', 'One phone of six turns coral and fades'],
});
S('fewer-pcs', 'Fewer PCs', 'PCs', 'you', {
  camera: ['A shelf of laptops, then a row of ten', TABLE, 'Travels along the row toward the Intel processor at its end', 'Continues along the row of devices'],
  say: ['And then, PCs. When a laptop costs more, fewer people buy one.', 'Intel itself expects the PC market to shrink twelve percent this year, and ten percent next.'],
  see: [
    [0, 'A shelf of laptops, their price tags all turning upward. The nearest is opened like a model kit: beside its cobalt memory chips sits its processor, the Intel logo on it.'],
    [1, 'Ten laptops in a row. One fades, and part of a second: −12% · 2026. Then another: −10% · 2027. The camera drifts along the row toward the Intel processor waiting at its end.', 'twelve'],
  ],
  onScreen: ['−12% · 2026', '−10% · 2027'],
  composition: 'The row of ten laptops runs toward the right, where the Intel processor and its level share line come into view.',
  purpose: 'The bridge back to the opening riddle: dearer PCs mean fewer PCs.',
  assumes: ['Devices got dearer'], establishes: ['Intel expects the PC market to shrink 12% in 2026 and 10% in 2027'],
  link: 'Which brings us back to Intel.',
  keep: ['The opened laptop shows an Intel processor beside its memory', 'The row ends at the Intel processor of the opening'],
});

// ───────────────────────────── BACK TO INTEL ─────────────────────────────
S('intel-two-halves', "Intel's two halves", 'Two halves', 'intel', {
  camera: ['The Intel processor, and two blocks standing for its two businesses', TABLE, 'Holds; a small move from the first block to the second', 'Arrives at the processor from the row of laptops'],
  say: ['Which brings us back to Intel.', "Half of Intel's money still comes from the chips inside PCs.", 'Most of the rest was having its best run in fifteen years: selling processors to the very data centres that are eating the memory.'],
  see: [
    [0, 'The Intel processor and its share line from the opening, the line still level, before the cliff.'],
    [1, "Intel's last quarter as two blocks standing on the paper. The first, with a laptop chip on it: PCs · $8.1 BILLION · −5%.", 'Half'],
    [2, 'The second, with a server chip on it: DATA CENTRES · $7.3 BILLION · +78%. Behind this block stand the AI racks from across the table, coral trays still arriving at them.', 'fifteen'],
  ],
  onScreen: ['PCs · $8.1 BILLION · −5%', 'DATA CENTRES · $7.3 BILLION · +78%'],
  composition: 'The two blocks side by side, nearly the same height; the PC block edging down, the data-centre block edging up.',
  purpose: 'The irony inside Intel: AI lifts one half of the company and starves the other.',
  assumes: ['PCs are shrinking', 'AI is buying'], establishes: ['About half of Intel\'s revenue is PC chips ($8.1B, −5%)', 'Its data-centre business grew 78%, its best in 15 years'],
  link: 'It was not enough.',
  keep: ['$8.1 billion against $7.3 billion', 'The share line is still level here'],
});
S('the-crash', 'The crash', 'The crash', 'intel', {
  hero: true,
  camera: ['The two blocks and the share line; then the old memory chip beside the fallen line', TABLE, 'Follows the line over the cliff; settles on the old chip and the kit of RAM', 'Stays on Intel'],
  say: ["It wasn't enough. On October 29th, the day that podcast came out, Intel warned that its next quarter would come in about a billion and a half dollars short.", 'By the next evening, almost twenty-nine percent of the company was gone.', { pause: 'The share line lies at the foot of the cliff.', seconds: 1 }, 'Dell fell thirteen percent with it. AMD, ten.', 'In 1985, memory was so cheap that it drove Intel out of the business. In 2026, it was so expensive that it took a quarter of Intel anyway.'],
  see: [
    [0, 'A flap tag beside the two blocks: NEXT QUARTER · $15–16 BILLION. Above it, a fainter tag: EXPECTED · $17 BILLION. The gap between them is marked: −$1.5 BILLION.', 'short'],
    [1, 'The share line reaches the cliff and falls. Its tag turns to −28.6%.', 'twenty-nine'],
    [3, 'Two shorter lines beside it fall too, with their real logos: Dell −13%, AMD −10%.', 'Dell'],
    [4, 'The old purple chip slides in beside the fallen line, its small price tag far below the cost line, as before: 1985. Next to it, the kit of RAM with its tag at $450: 2026.', '1985'],
  ],
  onScreen: ['NEXT QUARTER · $15–16 BILLION', 'EXPECTED · $17 BILLION', '−$1.5 BILLION', '−28.6%', 'DELL −13%', 'AMD −10%', '1985', '2026 · $450'],
  composition: 'The falling line dominates; at its foot the old chip and the kit of RAM stand side by side, each with its price tag.',
  purpose: 'The answer to the opening riddle, and the irony that closes the loop on 1985.',
  assumes: ['Intel quit memory when it was too cheap', 'PCs are shrinking'], establishes: ['Intel guided about $1.5 billion below expectations and fell 28.6%', 'Dell fell 13% and AMD 10% the same day', 'Cheap memory drove Intel out in 1985; dear memory hurt it in 2026'],
  link: 'Someone is on the other side of that.',
  keep: ['−28.6%', 'The 1985 chip and the 2026 kit side by side'],
});

// ───────────────────────────── WINNERS AND LOSERS ─────────────────────────────
S('sk-hynix', 'The one that kept building', 'SK Hynix', 'winners', {
  camera: ['The price tag of the kit, then the SK Hynix oven behind it', TABLE, 'Comes round the price tag to the oven behind it; holds', 'The camera moves round the kit of RAM to what stands behind its price tag'],
  say: ['Someone is on the other side of every price tag.', 'SK Hynix showed its first HBM in 2013, and kept building it for ten years while almost nobody was buying.', 'Last quarter it made sixty-two billion dollars in profit: eighty cents of every dollar it took in.'],
  see: [
    [0, 'The price tag of the kit of RAM; the camera goes round to its other side, and behind it stands the SK Hynix oven.'],
    [1, 'On a shelf by the oven, a small early HBM tower, four chips high, tagged 2013. A calendar beside it flips through ten years; the tower grows taller with each generation, and nothing comes for it. Then, in 2023, trays of them begin leaving for the AI racks.', '2013'],
    [2, 'Ten gold coins arrive at the oven; two leave again as costs; eight stay. Tags: 80%, and $62 BILLION · Q3 2026.', 'eighty'],
  ],
  onScreen: ['2013', '80%', '$62 BILLION · Q3 2026'],
  composition: 'The oven fills the back of the frame; the shelf with the small tower at the left, the ten coins in a row at the right.',
  purpose: 'The winner, and why: a ten-year bet on HBM, now paying eighty cents on the dollar.',
  assumes: ['HBM', 'Prices rose'], establishes: ['SK Hynix showed its first HBM in 2013', 'It made about $62 billion operating profit in Q3 2026, an 80% margin'],
  link: 'The biggest maker chose differently.',
  keep: ['Eight coins of ten stay', '$62 BILLION'],
});
S('samsung', 'The one that stopped', 'Samsung', 'winners', {
  camera: ['The largest oven and a box in front of it', TABLE, 'Travels from the SK Hynix oven to the Samsung oven; holds on the box', 'Travels along the row of ovens'],
  say: ['Samsung, the biggest memory maker on Earth, went the other way.', 'In 2019, Korean press reported, it broke up its HBM team, judging that the market would stay small.', 'It has spent the years since catching up.'],
  see: [
    [0, 'The largest oven, with the Samsung logo.'],
    [1, 'In front of it an HBM tower is lowered into a box, and the lid closes; a tag: 2019.', '2019'],
    [2, 'The box opens again, years later, in a hurry. On a small board by the AI racks, three bars show who supplies the HBM: SK Hynix the tallest, Samsung behind it, Micron third.', 'catching'],
  ],
  onScreen: ['2019'],
  composition: 'The Samsung oven is the largest thing in the frame; the box sits small in front of it.',
  purpose: 'The loser of the HBM bet: the largest maker, late to the product that matters now.',
  assumes: ['SK Hynix bet on HBM'], establishes: ['Samsung reportedly disbanded its HBM team in 2019', 'It has been catching up since'],
  link: 'And there is one more oven.',
  keep: ['Samsung has the biggest oven', 'The 2019 claim is attributed to Korean press'],
});
S('cxmt', 'The fourth oven', 'CXMT', 'winners', {
  camera: ['The small fourth oven at the back, and a gate across the path from it', TABLE, 'Pushes past the big ovens to the small one; follows its trays to the gate', 'Travels to the back of the row of ovens'],
  say: ['And then there is the fourth oven.', 'CXMT, in China, bakes ordinary memory, and is building as fast as it can. When its shares began trading in July, they rose four hundred and sixty-six percent in one day.', "It may be the one company that could bring prices down. It is also on the Pentagon's list of firms it says work with China's military, a label China rejects, and American lawmakers want it cut off."],
  see: [
    [0, 'The small oven at the back, the CXMT logo on it. New sections are being added to it as we watch.'],
    [1, 'Trays of ordinary memory, cobalt, come off its line. A share tag beside it: +466% · 27 JUL 2026. A second tag: 9% OF THE WORLD.', 'four'],
    [2, 'Its trays roll toward the device side of the table, where they are wanted. A gate arm comes down across their path, half closed; on the gate post, a small tag: US DEFENSE DEPT · 1260H LIST.', 'Pentagon'],
  ],
  onScreen: ['+466% · 27 JUL 2026', '9% OF THE WORLD', 'US DEFENSE DEPT · 1260H LIST'],
  composition: 'The small oven at the upper left, its trays rolling down toward the devices at the lower right, the gate between them.',
  purpose: 'The wildcard: the one maker adding ordinary memory fast is the one Washington wants shut out.',
  assumes: ['Three makers and a small fourth'], establishes: ['CXMT makes ordinary memory and is expanding; about 9% share', 'Its shares rose 466% on debut', 'It is on the Pentagon\'s 1260H list, which China rejects; US lawmakers want it restricted'],
  link: 'So why not just build more ovens everywhere else?',
  keep: ['The gate is half closed, not shut', 'Its trays are cobalt: ordinary memory'],
});

// ───────────────────────────── WHY NOT BUILD MORE ─────────────────────────────
S('a-new-oven', 'A new oven', 'Build more?', 'ovens', {
  camera: ['An empty plot beside the three big ovens', TABLE, 'Holds as the frame rises; a move to the rail line and the crate', 'Travels back along the ovens to an empty plot beside them'],
  say: ['So why not just build more ovens?', 'Because one costs around twenty billion dollars, and takes years to build. The big ones under construction now open between 2027 and 2029.', 'And the machines that print their finest layers come from a single company in the Netherlands.'],
  see: [
    [0, 'An empty plot on the table beside the three big ovens, marked out with stakes.'],
    [1, 'A steel frame rises on the plot, slowly; calendar tags turn beside it: 2027, 2028, 2029. A tall stack of coins stands next to it: $20 BILLION.', 'twenty'],
    [2, 'One long crate arrives on a small rail line across the paper, the ASML logo on its side, from a small outline map of the Netherlands. Behind it, a queue of empty rail cars waits.', 'Netherlands'],
  ],
  onScreen: ['$20 BILLION', '2027', '2028', '2029'],
  composition: 'The half-built frame in the middle, the coin stack beside it as tall as the frame, the rail line entering from the right.',
  purpose: 'The practical limits on new supply: cost, time, and one supplier of the key machines.',
  assumes: ['Demand outruns the trays'], establishes: ['A new memory factory costs about $20 billion and takes years', 'The big ones open between 2027 and 2029', 'The key machines come from one Dutch company, ASML'],
  link: 'But there is an older reason.',
  keep: ['The frame is still unfinished at the end of the scene', 'The crate carries the real ASML logo'],
});
S('they-remember', 'They all remember', 'The lesson', 'ovens', {
  camera: ['The wave line of prices, the three ovens behind it', TABLE, 'Travels along the wave line once more; rises to the ovens and their dials', 'The camera moves from the plot to the line of prices on the paper'],
  say: ['But the real reason is older.', 'For forty years, every time these companies built too much, prices collapsed and someone went bankrupt.', 'They all remember. It is the lesson Intel learned in 1985.', 'So the new ovens come slowly. And SK Hynix is already sold out through 2029.'],
  see: [
    [0, 'The wave line of prices from before runs across the paper again, the fallen logo tags still lying along its troughs.'],
    [1, 'The camera follows the line through its crashes, a year tag at each: 1985, 2001, 2008, 2012, 2023.', 'forty'],
    [2, 'The dials on the three ovens, still at their cautious setting. At the start of the line, at 1985, stands the old purple chip.', 'remember'],
    [3, 'The frame of the new oven, half built. A tag across the SK Hynix oven: SOLD OUT THROUGH 2029.', '2029'],
  ],
  onScreen: ['1985', '2001', '2008', '2012', '2023', 'SOLD OUT THROUGH 2029'],
  composition: 'The wave line in the foreground with its year tags; the three ovens behind, their dials readable.',
  purpose: 'Pays off the plant: the makers hold back because of forty years of gluts, beginning with the one that drove Intel out.',
  assumes: ['Gluts killed makers', 'Intel quit in 1985'], establishes: ['Makers build cautiously because overbuilding has bankrupted them before', 'SK Hynix is sold out through 2029'],
  link: 'So, the first question.',
  keep: ['The dials have not moved since "three-left"', 'The 1985 chip stands at the start of the line'],
});

// ───────────────────────────── THE TRAYS ─────────────────────────────
S('the-trays', 'Where the memory went', 'The answer', 'close', {
  hero: true,
  camera: ['The whole table: ovens, the rack of ten trays, the AI racks, the kit of RAM', TABLE, 'Wide and slowly rising; ends on the kit of RAM with the racks behind it', 'Pulls back to the whole table'],
  say: ['So where did all the memory go?', 'Nowhere. The ovens are baking more than ever. The trays just stopped going where they used to.', { pause: 'The last trays reach the phones and PCs.', seconds: 1.2 }, 'Until the new ovens open, your next laptop is bidding against a data centre.'],
  see: [
    [0, 'The whole table, wide: the ovens in the middle, the rack of ten trays in front of them.'],
    [1, 'The trays leave the rack: two coral ones to the HBM towers, four more to the server racks, and what is left, slowly, to the phones, the PCs and the rest.', 'trays'],
    [3, 'The kit of RAM from the opening, its price tag at $450. On the far side of the table, the wall of AI racks. The tag ticks up one more step.', 'bidding'],
  ],
  onScreen: ['$450'],
  composition: 'The table as one picture, left to right: 1985 and the fallen line, the ovens and the rack, the AI racks; the kit of RAM in the foreground.',
  purpose: 'Answers the first question of the hook in one picture, and states the consequence.',
  assumes: ['Everything'], establishes: ['The memory is being made; it goes to AI', 'Until new factories open, ordinary buyers compete with data centres'],
  link: 'One last thing from that podcast.',
  keep: ['Ten trays: two to HBM, four to servers, four to everything else', 'The price tag ticks up once more'],
});
S('as-is-tradition', 'As is tradition', 'Tradition', 'close', {
  hero: true,
  camera: ['The row of ovens, the dashed outline of a fifth beside them, an empty tray, and the old memory chip', TABLE, 'A slow push toward the dashed outline; holds', 'The camera travels back from the kit of RAM to the ovens'],
  say: ['And on that same podcast, one more idea came up for where new memory could come from.', 'Intel could get back into the memory game.', { pause: 'The old Intel memory chip slides back across the table.', seconds: 1.2 }, 'As is tradition.'],
  see: [
    [0, 'The podcast tag once more: CHEEKY PINT · 29 OCT 2026.'],
    [1, 'Beside the ovens, next to the unfinished frame, the dashed outline of a fifth oven appears on the paper. On it stands a boxed tag with the Intel logo, and a flap tag that turns over to a question mark. An empty tray lies in front of it.', 'memory'],
    [2, 'From the far left of the table, where it went over the edge in 1985, the old purple memory chip slides back across the paper and stops beside the empty tray.'],
    [3, 'Hold on the chip, the empty tray and the dashed outline; small behind them, the price tag at $450.'],
  ],
  onScreen: ['CHEEKY PINT · 29 OCT 2026', '?', '1985'],
  composition: 'The dashed outline of the fifth oven at the centre, the empty tray in front of it, the old chip arriving from the left; the price tag small in the distance.',
  purpose: 'The bookend: the story that began with Intel leaving memory ends with the suggestion that it return.',
  assumes: ['Intel left memory in 1985'], establishes: ['On the same podcast it was suggested Intel could return to memory: "as is tradition"'],
  link: 'Ends the video on the chip it began with.',
  keep: ['The words "as is tradition" are from the podcast', 'The fifth oven is only a dashed outline with a question mark: nothing has been announced', 'The 1985 chip is the last thing to move'],
});

// ───────────────────────────── the board ─────────────────────────────
// The creator's pace for this video (2026-11-16): 170–175 words a minute. Kokoro af_heart at speed 1.0 gave 168 here
// with the pauses (174 on v3); 1.03 lands in the range.
const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 174 });
const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'full-3d',
  title: "Why AI Is Eating All the World's RAM",
  kicker: '10 minutes · one oven, ten trays, and where the world\'s memory went',
  lede: 'The world is making more memory than ever, and there is not enough to go round: a kit of RAM that cost about $100 now costs $450, and on 30 October 2026 the shortage took 28.6% off Intel, a company that quit making RAM in 1985. The story is told on one picture: a memory factory is an oven with a fixed number of trays, and AI chips need three trays for the memory an ordinary computer gets from one. It follows the trays from the makers to the AI racks, the price back to phones, consoles and PCs, and ends on Intel, where it began.',
  source: "Planned by hand on 2026-11-15 to ride the AI and chip industry-story wave, on the craft of the two hit videos the creator sent (a dated riddle in the first seconds, a flashback by 0:30, technology explained inside the story, one analogy called back, a bookend). Every figure was checked against its source that day.",
  duration,
  legend: [
    { color: '#2C54C6', label: 'Cobalt: ordinary memory, and the trays that make it' },
    { color: '#E2553A', label: 'Coral: what goes to AI (HBM and its trays), and what falls' },
    { color: '#D9B45A', label: 'Gold: money, shown as coins; and the gold of contacts and wires' },
    { color: '#30343A', label: 'Charcoal: ovens, chips and hardware' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'table', name: 'The table', means: 'one long cream table under soft light where the whole video happens, always in the same layout: at the left, 1985 (the old chip, the photograph, the line of prices); in the middle, the ovens with the rack of ten trays in front of them; at the right, the AI racks; along the front, the kit of RAM and the devices' },
    { id: 'kit', name: 'The kit of RAM', means: 'one 32 GB kit of two RAM sticks (blue boards, black chips, gold contacts) with a white flap-display price tag beside it; the object the price is shown on, from the first shot to the last', states: ['$108 · AUG 2025', '$450 · NOV 2026'] },
    { id: 'flap-tag', name: 'Flap tag', means: 'a small white flap-display tag for every price, date, percentage and count; its flaps turn over when the value changes' },
    { id: 'logo-tag', name: 'Logo tag', means: 'a small boxed tag carrying a company\'s real logo; it stands by what the company owns, and tips over flat when the company fails' },
    { id: 'wafer', name: 'Wafer', means: 'a mirror-bright 300 mm disc of silicon, the size of a vinyl record, printed with about a thousand memory chips' },
    { id: 'tray', name: 'Tray', means: 'a wafer riding on a thin charcoal tray: the unit of memory production. Cobalt when it is baked into ordinary memory, coral when it goes to HBM', states: ['blank', 'ordinary memory', 'HBM'] },
    { id: 'oven', name: 'Oven', means: 'a memory factory drawn as a long charcoal oven: slots along its side, a warm glow behind a glass door, a small dial showing how hard it is run, its maker\'s real logo. Four of them: Samsung (largest), SK Hynix, Micron, and a small CXMT at the back', states: ['dial short of full'] },
    { id: 'rack-of-ten', name: 'The rack of ten trays', means: 'one long rack holding ten trays side by side: everything the world bakes in a month. Thin lines lead from the trays to small models of what they become. Before AI: phones 4, servers 3, PCs 2, everything else 1. Now: HBM 2 (3 in 2027), servers 4, phones 2, PCs 1, everything else 1', states: ['before AI', 'now', '2027'] },
    { id: 'old-chip', name: 'The 1985 chip', means: 'an old Intel memory chip: purple ceramic, a gold lid, two rows of gold legs, the old Intel logo (the 1103 of 1970). It stands for Intel\'s memory business; it leaves the table in 1985 and comes back in the last shot' },
    { id: 'core-memory', name: 'Core memory', means: 'a panel of magnetic core memory: a woven grid of tiny rings on crossing wires, the size of a hand' },
    { id: 'print', name: 'Photograph', means: 'a real photograph lying on the paper as a print, its layers drifting slightly apart as the camera moves: Andy Grove and Gordon Moore in the 1980s; Sam Altman' },
    { id: 'price-wave', name: 'The line of prices', means: 'a long line drawn on the paper, the price of memory through the years, swinging up and down like waves; logo tags of memory makers stand along it and fall in its troughs' },
    { id: 'share-line', name: 'Share line', means: 'a thin line drawn on the paper like a share chart, with a flap tag on it', states: ['level', 'fallen: −28.6%'] },
    { id: 'buckets', name: 'Buckets', means: 'the memory cells of the Computer Memory video: tiny glass buckets on dark silicon, full of coral charge or empty, a 1 or 0 badge over each' },
    { id: 'ai-chip', name: 'AI chip', means: 'a large Nvidia processor on its package with eight towers of HBM standing round it (the Computer Memory video\'s model), 288 GB in all' },
    { id: 'hbm-tower', name: 'HBM tower', means: 'a dark base chip with twelve thin blue memory chips stacked on it, columns of fine gold wire running straight down through all of them', states: ['closed', 'lifted apart'] },
    { id: 'ai-rack', name: 'AI rack', means: 'a tall rack of AI servers at the right end of the table, 72 AI chips in each; a wall of them by the end' },
    { id: 'model', name: 'The model', means: 'a wide field of tiny tiles, each a number: an AI model\'s weights, streaming through the AI chip for every word' },
    { id: 'balance', name: 'The balance', means: 'a simple balance on the paper: one cobalt tray and its block of memory on one side, three coral trays and the same block on the other' },
    { id: 'coins', name: 'Coins', means: 'gold coins standing in stacks or rows: every amount of money in the video' },
    { id: 'contracts', name: 'Contracts', means: 'fourteen sealed contract folders, each on a small stand with a calendar running to 2029' },
    { id: 'filing', name: 'The filing', means: 'a printed page on the paper: the cover of Anthropic\'s S-1 and its RISK FACTORS page, three names underlined' },
    { id: 'devices', name: 'Devices', means: 'a laptop, a phone, a Switch 2, an Xbox and a graphics card, each opened like a model kit so its memory chips show, glowing cobalt, each with a flap price tag' },
    { id: 'shop-shelf', name: 'Shop shelf', means: 'a small shelf by the Micron oven with one boxed Crucial kit on it' },
    { id: 'gate', name: 'The gate', means: 'a gate arm across the path from the CXMT oven to the devices, half closed' },
    { id: 'new-oven', name: 'The new oven', means: 'a steel frame rising slowly on an empty plot beside the three big ovens; never finished within the video' },
    { id: 'crate', name: 'ASML crate', means: 'one long crate with the real ASML logo, arriving on a small rail line from an outline map of the Netherlands' },
  ],
  production: {
    heroShots: [
      { title: 'The paradox', text: 'more-than-ever: wafers piling up out of the oven, the pile sliding away, and the kit of RAM whose tag turns from $108 to $450.' },
      { title: 'The fall', text: 'intel-crash and the-crash: the share line going over the cliff to −28.6%, the 1985 chip beside it.' },
      { title: 'The decision', text: 'grove-and-moore: the real photograph as a print, the memory chip sliding off the table, the 386 landing in its place.' },
      { title: 'The oven', text: 'the-oven: four ovens, the rack of ten trays, lines to the phones, servers and PCs they become.' },
      { title: 'Three for one', text: 'three-for-one: the balance, one cobalt tray against three coral ones for the same block of memory.' },
      { title: 'The trays moved', text: 'the-trays-move: the Crucial box on its shelf, the logo turning face down, the conveyor swinging to the racks.' },
      { title: 'The answer', text: 'the-trays: the whole table in one picture, the trays leaving the rack, the kit bidding against the racks.' },
      { title: 'As is tradition', text: 'as-is-tradition: the dashed outline of a fifth oven with Intel\'s logo and a question mark, and the 1985 chip sliding back beside an empty tray.' },
    ],
    continuity: [
      'One table, one layout, all video: 1985 at the left, the ovens and the rack of ten trays in the middle, the AI racks at the right, the kit of RAM and the devices along the front. The camera travels between them; no instant cuts.',
      'The oven and its trays is the one analogy. It is planted in "the-oven" and called back in three-for-one, two-of-ten, who-gets-the-trays, the-trays-move, price-not-volume, they-remember and the-trays. The rack always holds ten trays.',
      'Cobalt is ordinary memory, coral is what goes to AI and what falls, gold is money. Every price, date, percentage and count is on a white flap tag.',
      'Every company appears by its real logo on a boxed tag. People appear only as real photographs lying on the paper as prints, never as drawings or caricatures.',
      'The kit of RAM and its price tag open the video, return for the price, stand beside the 1985 chip at the crash, and close the video.',
      'The dials on the ovens stay at the same cautious setting from "three-left" to "they-remember".',
      'Text on screen is names, dates and values; the only quoted words are Sam Altman\'s, exact, and "as is tradition".',
      'No chapter headings, no wordmark, no hands. Objects slide, land, lift and turn by themselves.',
      'Not a buying guide: no advice on whether to buy or wait.',
      'Narration writes numbers the way they are spoken (eleven-oh-three, D-RAM); the tags show them as figures (1103, DRAM is never shown).',
    ],
    openQuestions: [
      'Before recording, listen to the podcast at 27:48–29:40 to confirm who says each line. The "quite terrible" passage is Altman\'s (widely reported). "Intel can get back into the memory game, as is tradition" is in the captions, but they do not say which speaker; the script attributes it to nobody.',
      'The Altman quotation drops two filler words ("actually", "And"). Either keep it as written or play the original audio with credit.',
      'The split of the ten trays (4/3/2/1 before AI; 2/4/2/1/1 now) is a round picture. The verified parts are 3 : 1 and HBM taking about 20% of wafers now and nearly 30% in 2027.',
      'Round figures: "about a thousand chips" a wafer, "about three months" in the oven, "around twenty billion dollars" for a factory, 16 GB for a laptop.',
      'The $108 (August 2025) and $438–450 (October–November 2026) kit prices are the cheapest 32 GB DDR5-6000 listings in Tom\'s Hardware\'s index as reported; other trackers give $80–200 before and $430–600 now.',
      'Dell −13% and AMD −10% are as reported on the day; check the closing figures.',
      '"The big ones open between 2027 and 2029" combines Micron Idaho (mid-2027), Samsung P5 (June 2028) and SK Hynix Yongin and Cheongju (2027–2029); fab dates slip often.',
      'A line that the shortage lasts "until 2030" was reported from SK Hynix but not confirmed against a primary source, so the script says only "sold out through 2029".',
      'Samsung\'s 2019 decision is as reported by Korea Economic Daily; SK Hynix denies that Samsung\'s team moved to it (not claimed here).',
      'The early Intel chip shown is the 1103 (1970) standing for Intel\'s memory business in general; by 1985 its DRAMs were later parts.',
      'The two photographs (Grove and Moore; Altman) and the Crucial box need pictures that may be used: press-archive or openly licensed ones.',
    ],
  },
  brief: {
    topic: "Why AI is eating the world's RAM: how AI chips' demand for stacked memory (HBM) took the wafers that ordinary memory is made from, why three companies make almost all of it and will not build more quickly, how that raised the price of RAM, phones, consoles and PCs, and how it took 28.6% off Intel in one day, forty-one years after Intel quit making RAM.",
    objective: 'The viewer can explain why memory is short although more is made than ever, why AI memory costs three times the wafers, why the makers hold back, and how that reached the price of their own devices and Intel\'s shares.',
    minutes: 10, language: 'English',
    hook: { mode: 'supplied', text: "Right now, the world is making more memory than at any time in history. And there isn't enough to go around. In mid-2025, this kit of RAM cost about a hundred dollars. Today: four hundred and fifty. And one Friday in October, the same shortage erased almost twenty-nine percent of Intel in a day: its worst since 1974. Intel doesn't make RAM. It quit in 1985." },
    notes: [
      'AN INDUSTRY STORY, not a list: one chain of cause and effect from AI chips to the price of a laptop, with each piece of technology explained at the moment the story needs it, and never for more than about 50 seconds before a person, a deal or a price returns.',
      'THE HOOK is a dated paradox with numbers in the first seconds, two questions (where is the memory going; why can\'t anyone make more), and a flashback to 1985 by 0:35. The first question is answered in the last scene but one; the Intel riddle at about 7:30.',
      'ONE ANALOGY, called back by name: a memory factory is an oven with a fixed number of trays (wafers). Ten trays stand for a month of the world\'s memory; HBM needs three trays for the memory ordinary RAM gets from one.',
      'RECURRING OBJECTS: the kit of RAM with its price tag; the rack of ten trays; the 1985 Intel memory chip; the HBM tower; the ovens with their dials. The video ends on the objects it began with.',
      'PLANT AND PAY OFF: Intel quitting memory (1985) pays off at the crash and in the last line; "never build too much" pays off in "they remember".',
      'REAL THINGS: every company by its real logo; people only as real photographs shown as prints on the paper (Grove and Moore, Altman); real, dated events (Crucial, the S-1, the podcast, the price rises).',
      'THE LOOK: the Computer Memory video\'s studio look. One long cream table, soft light, detailed 3D hardware; cobalt for ordinary memory, coral for what goes to AI and what falls, gold coins for money; white flap-display tags for every price, date and percentage.',
      'READS WITH THE SOUND OFF: every number is an object or a tag on screen (coins, trays, laptops, flap tags); one event at a time.',
      'FAIRNESS: quote people exactly and in context (Altman was speaking about running AI models on home computers); attribute reports ("Korean press reported"); say that China rejects the Pentagon\'s label for CXMT. No one is cast as having broken a rule.',
      'Not a buying guide: no "buy now or wait".',
      'No chapter headings, no wordmark, no hands, no instant cuts: the camera travels along the one table.',
      'Pace: the channel\'s 152 words a minute, short sentences, a new picture every few seconds.',
    ],
    facts: [
      { statement: 'Intel was founded in 1968 to make semiconductor memory; its 1103 DRAM (1970) was its first best-selling product. It announced its exit from DRAM in October 1985 under pressure from cheaper, better Japanese chips.', source: 'Intel; NPR', status: 'checked' },
      { statement: 'Andy Grove (president) asked Gordon Moore (chairman) what a new CEO would do if the board replaced them; the answer was to get out of the memory business, and they did it themselves.', source: 'NPR transcript, 2012; Grove, Only the Paranoid Survive', status: 'checked' },
      { statement: 'Intel shares closed down 28.6% on 30 October 2026, the steepest one-day fall since 1974, after it guided fourth-quarter revenue to $15–16 billion against about $17 billion expected.', source: 'Beinsure; Yahoo Finance', status: 'checked' },
      { statement: 'Intel Q3 2026: revenue $16.5 billion; client (PC) group $8.1 billion, down 5%, which Intel attributed to industry-wide memory shortages; data centre and AI $7.3 billion, up 78%, its strongest growth in 15 years.', source: 'Intel press release and 10-Q', status: 'checked' },
      { statement: 'Intel projects the PC market shrinking 12% in 2026 and 10% in 2027, with the memory shortage pushing PC prices up; Dell fell about 13% and AMD about 10% on 30 October 2026.', source: '24/7 Wall St.', status: 'checked' },
      { statement: 'HBM consumes about three times the wafer supply of DDR5 to produce the same number of bits.', source: 'Micron; TrendForce', status: 'checked' },
      { statement: 'HBM takes about 20% of the DRAM industry\'s wafer capacity in 2026 and is expected to take nearly 30% in 2027.', source: 'Samsung, via TrendForce, 29 Sep 2026', status: 'checked' },
      { statement: "Nvidia's Rubin GPU carries 288 GB of HBM4 in eight 12-high stacks; an NVL72 rack has 72 GPUs and 20.7 TB of HBM.", source: 'Nvidia developer blog', status: 'checked' },
      { statement: 'SK Hynix Q3 2026: operating profit ₩83.3 trillion (about $62 billion) at an 80% margin; its DRAM and HBM are effectively sold out through 2029, with 14 long-term-agreement customers. It unveiled its first HBM in 2013.', source: 'TrendForce; Korea JoongAng Daily', status: 'checked' },
      { statement: 'Q3 2026 DRAM revenue rose 369% year over year to just under $200 billion, "a pricing cycle rather than a volume cycle". Shares: Samsung 38%, SK Hynix 29%, Micron 21%, CXMT 9%.', source: 'Counterpoint Research', status: 'checked' },
      { statement: "Anthropic's S-1, filed 26 October 2026, names SK Hynix, Samsung and Micron as the main makers of HBM and warns that their expansion may not supply enough, fast enough.", source: 'SEC filing; Seoul Economic Daily', status: 'checked' },
      { statement: 'Sam Altman, Cheeky Pint podcast, published 29 October 2026, at 29:22, on local AI inference: "from a global allocation perspective, actually, it\'s quite terrible to have everybody have a bunch of the world\'s limited supply of DRAM sitting in their own computer. And, being used— 5% of the time."', source: "The podcast's own captions", status: 'checked' },
      { statement: 'In the same podcast (27:48–28:55): memory makers "all remember… how many times they almost went bankrupt by making too many fabs", which makes them conservative; and Intel "can get back into the memory game, as is tradition". The captions do not name the speaker of each line.', source: "The podcast's own captions", status: 'checked' },
      { statement: 'Micron announced on 3 December 2025 that it would exit its 29-year-old Crucial consumer business, shipping until February 2026, to supply larger customers.', source: 'Axios; Micron', status: 'checked' },
      { statement: 'A 32 GB DDR5-6000 kit cost about $108 in August 2025; the cheapest cost $449.97 on 14 October 2026 and $438 on 12 November 2026.', source: "Tom's Hardware RAM price index, as reported", status: 'checked' },
      { statement: 'Nintendo raised the Switch 2 from $449.99 to $499.99 on 1 September 2026 and named the AI-driven memory shortage as the biggest factor; Microsoft raised Xbox prices by $100–150 on 1 August 2026 (Series X now $799.99).', source: 'WPXI; trackers', status: 'checked' },
      { statement: 'IDC forecasts worldwide smartphone shipments falling 16.7% in 2026, the sharpest decline on record, because of memory costs.', source: 'IDC, August 2026', status: 'checked' },
      { statement: 'Korean press reported that Samsung disbanded its HBM team in 2019, judging the market would not grow much.', source: 'Korea Economic Daily', status: 'checked' },
      { statement: "CXMT rose 466% on its Shanghai debut on 27 July 2026; it is on the Pentagon's Section 1260H list of Chinese military companies (Beijing rejects the allegation), and US lawmakers have urged adding it to the Commerce Entity List.", source: 'CNBC; Quartz', status: 'checked' },
      { statement: 'New memory fabs cost roughly $20 billion each and start up between 2027 and 2029 (Micron Idaho mid-2027, Samsung P5 June 2028, SK Hynix Yongin and Cheongju 2027–2029); their most advanced layers need EUV machines from ASML.', source: 'Korea JoongAng Daily; industry reports', status: 'checked' },
    ],
  },
  voice: { engine: 'kokoro', source: 'narration', script: '', voice: 'af_heart', speed: 1.03 },
};

await importBoard(doc, CHAPTERS, words);
