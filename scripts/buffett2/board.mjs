// "The Legal Loophole That Made Warren Buffett": the creator's 5-minute recut (2026-12-04) of "Why Berkshire Didn't
// Crash When Warren Buffett Died". The first cut was "super boring": a calm biography in order. This one is an
// investigation: the float first, the danger in the middle, the mill as the lesson about where to aim it, and the
// day after his death as the payoff. The narration is the creator's script; changes are listed in docs/buffett2/plan.md.
//
//     node scripts/buffett2/board.mjs --dry   timings only
//     node scripts/buffett2/board.mjs         writes storyboards/<ID>.json (with the first board's assets), read back
//                                             through the API. A board that is voiced is left alone unless --force.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from '../hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
const ID = 'buffett-legal-loophole', FROM = 'why-berkshire-didnt-crash';
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };
const CHAPTERS = [
  ['open', 'The myth', '#1F2A3C'], ['loophole', 'The loophole', '#1F8A5B'], ['catch', 'The catch', '#B8402F'],
  ['aim', 'Where to aim it', '#F2A21E'], ['slow', 'Why nobody copied him', '#4E6E58'], ['printer', 'The unkillable printer', '#1F2A3C'],
];
const clip = (asset, seconds, says) => ({ pause: `CLIP, his voice (asset ${asset}): "${says}"`, seconds });
const scenes = [];
const S = (id, title, chapter, say, see, o = {}) => scenes.push({
  id, title, short: title, chapter, say, see,
  camera: o.camera ?? ['Full screen: footage edge to edge, or one graphic on paper', 'Straight down on the paper world; footage fills the frame', 'A new picture at least every 4 s: a push, a new element or a cut', 'A cut on the beat'],
  purpose: o.purpose ?? title, establishes: o.establishes ?? [], link: o.link ?? '', onScreen: o.onScreen ?? [], composition: o.composition ?? 'One subject, central and large; nothing at an edge.', keep: o.keep ?? [],
});

// ── COLD OPEN: the myth (0:00–0:40) ──
S('myth', 'The folksy grandpa story', 'open', [
  'Forget the folksy grandpa story. Everyone thinks Warren Buffett became one of the richest men on Earth just by picking good stocks.',
  'He didn\'t. Even if he\'d picked the exact same stocks using his own money, he would\'ve never come close.',
], [
  [0, 'One-second flashes of the real man, full screen: walking an Omaha street (PBS 1985), at the 2017 meeting, on CNBC in 2010, at the 2000 meeting, his 2015 portrait.'],
  [0, 'A wall of green stock tickers rushes at the camera.', 'picking'],
  [1, 'The music cuts dead. Black.', 'didn\'t'],
  [1, 'Two price lines from one start: SAME STOCKS, HIS OWN MONEY stays low; BERKSHIRE climbs off the top.', 'exact'],
], { purpose: 'Break the myth in the first ten seconds: stock picking alone does not explain the fortune.' });
S('prediction', 'If I died tonight', 'open', [
  'Instead, he exploited a completely legal loophole that handed him a hundred and seventy-eight billion dollars of other people\'s money.',
  'And he built a machine so automatic that back in twenty seventeen, he made an insane prediction about his own death.',
  clip('clip-if-i-died-tonight-2017', 2.7, 'If I died tonight, I think the stock would go up tomorrow.'),
], [
  [0, 'A green $178B tank flashes up, full of bills, OTHER PEOPLE\'S MONEY on its side.', 'loophole'],
  [1, 'The 2017 meeting, full screen: 6 MAY 2017. A question mark over a BRK.B line.', 'prediction'],
  [2, 'His words on the slip as he says them, amber under "go up tomorrow". Silence before it; a bass thump after.'],
], { purpose: 'The promise: a loophole, $178 billion of other people\'s money, and a machine that did not need him.' });
S('the-day-after', 'An ordinary Wednesday', 'open', [
  'On December first, twenty twenty-six, Warren Buffett died at ninety-six.',
  'The next morning, his one point two trillion dollar company didn\'t crash. It dipped at the open, then closed up zero point three nine percent, on a completely ordinary Wednesday.',
  'To understand how a single guy built an unkillable empire, you have to see the money printer he found in nineteen sixty-seven.',
], [
  [0, 'A paper tear: 1 DECEMBER 2026. His photo greys to halftone.'],
  [1, 'BRK.B, 2 December: the line dips below yesterday\'s close at the open, climbs through it and stops at +0.39%; the volume bar is ordinary, 4.79M.', 'dipped'],
  [2, 'A 1.5 s flash of the float bars climbing to $178B; then the camera dives into the tank.', 'printer'],
], { purpose: 'The payoff, told first: he died and the stock rose. The question: how?' });

// ── ACT 1: the loophole (0:40–1:40) ──
S('time-backwards', 'Insurance flips time', 'loophole', [
  'Most businesses have to spend money first and hope customers pay them later. Insurance flips time backwards.',
], [
  [0, 'Rush-hour traffic, full screen, time-lapse.'],
  [0, 'A crash test: two cars collide. The footage runs backwards for a beat.', 'flips'],
]);
S('national-indemnity', 'Cash today, crash later', 'loophole', [
  'In nineteen sixty-seven, Buffett bought a tiny Omaha insurer for eight point six million dollars, and fell in love with one quirk of the business.',
  'Thousands of drivers hand you cash today. The car crash? That might not happen for years.',
], [
  [0, 'National Indemnity\'s building, 1967, $8.6M on a tag.'],
  [1, 'Paper cars stream bills into a PREMIUMS vault; a timeline: $1,000 in JAN, the crash years later.', 'Thousands'],
]);
S('float', 'Float', 'loophole', [
  'In the meantime, all that cash just sits in your vault. Technically, it belongs to your customers. Legally, you get to invest it.',
  'Insurers call it float. And as long as new drivers keep paying premiums as fast as old crashes get paid out, the tank never empties.',
  clip('clip-the-float-2000', 10, 'The float in no way is limited to fixed-income securities. The float is really available for anything that we feel is the most intelligent at any given time.'),
], [
  [0, 'The vault\'s bills pour into a glass tank.'],
  [1, 'FLOAT on the tank. A tap of premiums in, a drain of claims out: IN = OUT, the level holds. A paper snap on each bill.', 'float'],
  [2, 'The 2000 meeting, full screen; his words on the slip, amber on "available for anything".'],
]);
S('paid-to-hold', 'Paid to hold it', 'loophole', [
  'Now think about how crazy this is. If a bank wants to hold your money, it has to pay you interest.',
  'Because Berkshire\'s insurers usually collect more in premiums than they pay out in claims, Buffett wasn\'t just borrowing billions for free. He was getting paid to hold it.',
], [
  [0, 'A BANK card: it pays you 4%.'],
  [1, 'Beside it, BERKSHIRE: $100 IN, $90 OUT, +$10 to keep. A stamp: PAID TO HOLD IT.', 'paid'],
]);

// ── ACT 2: the catch (1:40–2:25) ──
S('loaded-gun', 'A loaded gun', 'catch', [
  'Wait. If insurance float is basically a legal money printer, why doesn\'t every billionaire on Wall Street do this?',
  'Because insurance is a loaded gun. If you price policies too cheap just to grab cash, one bad hurricane, one catastrophic year, blows the bottom right out of the tank. Suddenly you owe billions you don\'t have.',
], [
  [0, 'The beat cuts out. A hurricane from orbit (NOAA), then a flooded street, desaturated; wind under the voice.'],
  [1, 'The float tank again: its drain blows wide open in red, the bills pour out, a red −$$$ stamp.', 'bottom'],
], { purpose: 'Real danger: the trick kills most who try it.' });
S('most-lose', 'Most of them lose', 'catch', [
  'Most insurance companies actually lose money on their policies. Their float isn\'t free. They\'re paying for it.',
], [
  [0, 'Storm wreckage, archival, full screen; then a row of insurers\' tanks, most leaking red.'],
]);
S('tank-after-tank', 'Tank after tank', 'catch', [
  'Buffett was ruthless. If the odds weren\'t in his favor, he walked away, even if it meant losing customers.',
  'Over sixty years, he stacked tank after tank, GEICO, General Re, scaling that pool of free money from nineteen million dollars to a hundred and seventy-eight billion.',
], [
  [0, 'A policy stamped DECLINED.'],
  [1, 'Tanks multiply: National Indemnity, GEICO, General Re; the bars climb from $19M to $178B. The beat slams back in.', 'tank'],
]);

// ── ACT 3: where to aim it (2:25–3:30) ──
S('half-the-trick', 'Where to aim it', 'aim', [
  'Having a hundred and seventy-eight billion dollars is only half the trick. You still have to know where to aim it. And Buffett learned that lesson the hardest way possible.',
], [
  [0, 'The tank\'s pipe swings like a cannon looking for a target.'],
  [0, 'Clacking looms, full screen, 1960s.', 'hardest'],
]);
S('spite', 'Out of pure spite', 'aim', [
  'Back in nineteen sixty-four, he owned shares in a dying New England textile mill called Berkshire Hathaway.',
  'The boss promised to buy him out at eleven fifty, then lowballed him in the mail by twelve and a half cents.',
  'Out of pure spite, Buffett bought the whole company, just to fire him.',
  clip('clip-the-dumbest-stock-2010', 6.3, 'The dumbest stock I ever bought was, drum roll here, Berkshire Hathaway.'),
], [
  [0, 'The mill cut-out on navy; Seabury Stanton\'s print.'],
  [1, 'The letter: $11.50 promised, $11 3/8 typed; −12.5¢ ringed in amber.', 'lowballed'],
  [2, 'Share certificates stack up to CONTROL; Stanton\'s print is stamped FIRED.', 'spite'],
  [3, 'Music drops out. CNBC 2010, full screen, his words on the slip.'],
]);
S('black-hole', 'A black hole', 'aim', [
  'That mill was a black hole. Every dollar it earned had to go straight back into new looms just to survive, leaving zero for the owner.',
  'Buffett estimated that twelve-cent grudge cost him two hundred billion dollars.',
], [
  [0, 'The mill as a machine: coins go in, the owner\'s tray stays at $0. CLOSED 1985 lands with a metallic thud.'],
  [1, '12.5¢ → $200 BILLION.', 'two'],
]);
S('munger', 'Wonderful businesses', 'aim', [
  'His partner, Charlie Munger, finally talked him out of buying cheap, dying companies. Stop hunting for bargains, Munger said. Buy wonderful businesses at a fair price.',
], [
  [0, 'Munger\'s cut-out. Two cards: CHEAP & DYING dims; WONDERFUL & FAIRLY PRICED pops.'],
]);
S('sees', 'See\'s Candies', 'aim', [
  'In nineteen seventy-two, they tested it on See\'s Candies, paying twenty-five million dollars, three times what it was worth on paper.',
  'Unlike the mill, See\'s needed almost no cash to grow. It just raised prices a little every year, and dumped over two billion dollars straight into Buffett\'s lap.',
], [
  [0, 'Chocolates on a factory line, full screen; then the scale: $25M against $8M ON PAPER.'],
  [1, 'The price climbs each year; NEW MONEY PUT IN stays flat; $2 BILLION+ to the owner.', 'raised'],
]);
S('the-circuit', 'The final circuit', 'aim', [
  'That was the final circuit. Aim a hundred and seventy-eight billion dollars of free insurance float at businesses that print cash: Coca-Cola, the BNSF railroad, Apple.',
  'Never pay a dividend. Loop every single dollar right back in.',
], [
  [0, 'One-second flashes: a Coca-Cola bottling line, a BNSF freight train, Apple.', 'Coca-Cola'],
  [1, 'The green float pipe feeds Coca-Cola (1988), BNSF (2010) and Apple (2016); their earnings loop back into the tank.'],
]);

// ── ACT 4: why nobody copied him (3:30–4:20) ──
S('in-public', 'He told everyone', 'slow', [
  'Here\'s the strangest part. Buffett didn\'t hide this loophole. He explained it in public letters, every single year. So why didn\'t Wall Street just copy him?',
  clip('clip-facts-not-stimulation-1985', 11.5, 'Unlike Wall Street, you\'ll notice we don\'t have fifty people coming up and whispering in our ear… I like the lack of stimulation. We get facts, not stimulation here.'),
], [
  [0, 'The letters stack up, one a year, the float paragraph highlighted in each.'],
  [0, 'The trading floor, 1958, full screen: shouting, ticker noise.', 'Wall'],
  [1, 'Hard cut to quiet: Omaha, 1985, walking; his words on the slip.'],
]);
S('slow', 'Painfully slow', 'slow', [
  'Because the loophole had one brutal requirement Wall Street hates: it was painfully slow.',
  'Growing at twenty percent a year looks boring for decades. At age fifty, Buffett had less than one percent of the fortune he\'d end with. At sixty-five, still just three percent.',
  'Ninety-seven percent of his wealth showed up after most people retire. Wall Street wants a win this quarter. Buffett just refused to interrupt the math.',
], [
  [0, 'A heartbeat pulse. The curve: ×1.2 A YEAR, flat for decades.'],
  [1, '<1% at 50, 3% at 65.', 'fifty'],
  [2, 'Whip-zoom up the wall of the curve: 97% AFTER 65.', 'Ninety-seven'],
]);

// ── ACT 5: the unkillable printer (4:20–5:00) ──
S('the-panic', 'The panic came early', 'printer', [
  'Which brings us back to why the market didn\'t panic when he died. The panic had already happened, nineteen months earlier.',
  'When Buffett announced he was stepping down as CEO in May twenty twenty-five, the stock dropped five percent on triple the normal volume.',
], [
  [0, 'The 2025 meeting arena, full screen: 3 MAY 2025.'],
  [1, 'Monday 5 May: −5.1% on a volume bar three times the rest.', 'dropped'],
]);
S('the-keys', 'The keys', 'printer', [
  'Then he handed the keys to Greg Abel, and walked away. Nearly four hundred thousand people work for Berkshire. Its Omaha headquarters has about twenty-five.',
  'The trains, the insurers, the candy shops: none of them needed him in the building.',
], [
  [0, 'GREG ABEL · CEO. A field of 387,800 dots; the 25 at head office.'],
  [1, 'BNSF, GEICO and See\'s, still running.', 'trains'],
]);
S('autopilot', 'On autopilot', 'printer', [
  'So by December twenty twenty-six, there was nothing left to break. The loophole was on autopilot.',
  clip('clip-i-really-like-teaching-2017', 4.6, 'I really like teaching. […] If somebody thought that I did a decent job of teaching, I\'d feel very good about that.'),
  'He spent sixty years building the greatest financial loophole in history, and then engineered it so well that the day he finally left was just an ordinary Wednesday.',
], [
  [0, 'Two days side by side: −5.1% (5 May 2025), +0.39% (2 Dec 2026).'],
  [1, 'The 2017 meeting, full screen; his words on the slip. A warm piano chord.'],
  [2, 'His white outline on the graph paper; the green +0.39% line glides past it to the edge. Hold, then black.'],
], { link: 'The end.' });

const built = buildScenes(scenes, { wpm: 170 });
const old = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${FROM}.json`), 'utf8'));
const doc = {
  version: 1, id: ID, title: 'The Legal Loophole That Made Warren Buffett',
  kicker: 'The 5-minute recut · an investigation into a financial cheat code',
  lede: 'Everyone thinks Warren Buffett got rich picking stocks. He got rich on insurance float: $178 billion of other people\'s money he was paid to hold, aimed at businesses that print cash, left to compound for sixty years. He built it so well that when he died on 1 December 2026, the stock went up.',
  source: `The creator's script and blueprint (2026-12-04), recutting ${FROM}. Source: scripts/buffett2/board.mjs; plan docs/buffett2/plan.md.`,
  duration: built.duration, legend: old.legend,
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built.scenes, entities: old.entities,
  production: { heroShots: [], continuity: [
    'Pace: no graphic holds unchanged longer than 4 s: a push, a new element, or a cut to footage.',
    'Real footage plays full screen, edge to edge. Cuts land on the beat; they are meant (the creator\'s blueprint).',
    'Silence is a tool: the music drops dead before the 2017 clip, before the 2010 clip, and from the trading floor to Omaha.',
    'Words on screen are figures, dates, names and his own words; no caption repeats the narrator.',
  ] },
  brief: { ...old.brief, topic: 'How insurance float, aimed at businesses that print cash and left to compound, made Warren Buffett, and why the machine did not need him when he died.', hook: { mode: 'supplied', text: scenes[0].say.join(' ') }, minutes: 5,
    notes: ['THE CREATOR\'S SCRIPT (2026-12-04): an investigation, not a biography. Cold open on the myth; the loophole by 0:40; the catch; where to aim it; why nobody copied him; the printer that did not need him.', ...old.brief.notes.filter(n => n.startsWith('READS WITH') || n.startsWith('QUESTIONS'))] },
  voice: VOICE, assetFolders: old.assetFolders,
  // the first board's assets, files and all (copied below)
  assets: old.assets.map(a => a.file ? { ...a, file: { ...a.file, src: a.file.src.replace(`scenes/assets/${FROM}/`, `scenes/assets/${ID}/`) } } : a),
};

for (const s of built.scenes) console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(0).padStart(3)} s  ${s.chapter.padEnd(8)} ${s.id}`);
console.log(`\n${built.scenes.length} scenes · ${built.words} words · ${mm(built.duration)}`);
if (!process.argv.includes('--dry')) {
  const file = path.join(ROOT, 'storyboards', `${ID}.json`);
  if (existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).scenes.some(s => s.voiceTiming) && !process.argv.includes('--force')) { console.log(`${ID} is voiced: left alone.`); process.exit(0); }
  // the first board's asset files, as APFS clones (no extra space)
  const dst = path.join(ROOT, 'scenes/assets', ID);
  if (!existsSync(dst)) execFileSync('cp', ['-Rc', path.join(ROOT, 'scenes/assets', FROM), dst]);
  const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${ID}`), body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${ID} does not pass the app's check: ${body.error ?? res.status}`);
  console.log(`Written ${ID}: ${(body.doc ?? body).scenes.length} scenes, ${mm((body.doc ?? body).duration)}.`);
}
