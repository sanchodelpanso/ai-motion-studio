// "Why Berkshire Didn't Crash When Warren Buffett Died": the storyboard, written by hand (2026-12-03) from
// docs/buffett/plan.md, opening A (the 2017 prediction). Buffett died on 1 December 2026.
//
//     node scripts/buffett-board.mjs --dry      timings only
//     node scripts/buffett-board.mjs            writes the board (storyboards/<ID>.json), read back through the API
//     node scripts/buffett-board.mjs --sheet    writes the narration-and-pictures tables to docs/buffett/script.md
//
// A board the creator has touched in the app (narration edited, voiced, commented on, a look tried) is theirs: it is left
// alone unless --force. What was last written is kept in scripts/buffett/written.json, to tell.
// Numbers in the narration are written as they are said; the tags on screen show figures. His own voice is a pause part
// (a clip plays; the narrator is silent).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, mm } from './hand-board.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
const ID = 'why-berkshire-didnt-crash';
/** The channel's narrator and pace (as scripts/uth/series.mjs: 165 with the builder's gaps comes out near 156 over all). */
const WPM = 165;
const VOICE = { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' };

const CHAPTERS = [
  ['open', 'The prediction', '#1F2A3C'], ['mill', 'The mill', '#8A7A5C'], ['pivot', 'Wonderful businesses', '#F2A21E'],
  ['float', 'Float', '#1F8A5B'], ['time', 'Time', '#4E6E58'], ['exit', 'Three exits', '#6C727D'], ['close', 'The teacher', '#1F2A3C'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }
const DESK = 'Top-down with a slight tilt, long lens: the paper stays flat, the pieces stand a little above it';

// ───────────────────────────── THE PREDICTION (hook, promise, title: before 0:30) ─────────────────────────────
S('the-prediction', 'If I died tonight', 'The prediction', 'open', {
  hero: true,
  camera: ['A taped film frame on cream dot-grid paper, a slip of aged paper beside it', DESK, 'A slow push toward the frame; on the date it slides right, to the chart card', 'The video opens on the frame'],
  say: [
    'Omaha, twenty seventeen. A shareholder asks Warren Buffett what happens if the stock falls on the day he dies.',
    { pause: 'CLIP, his voice (asset clip-if-i-died-tonight-2017, 6 May 2017): "If I died tonight, I think the stock would go up tomorrow."', seconds: 2.7 },
    'On the first of December, he died, at ninety-six.',
    'The next morning his company, worth one point two trillion dollars, opened lower, and by the close it was up.',
    'An ordinary day. He had spent sixty years building a machine that would not need him, and it began with a dying textile mill.',
  ],
  see: [
    [0, 'From the first frame: the 2017 meeting footage playing inside a taped paper frame. Buffett, 86, at the long table, Munger beside him. A small amber tag under it: OMAHA · 6 MAY 2017.'],
    [1, 'He says it. His words are set in a serif on the aged slip beside the frame, a few at a time as he speaks; an amber marker stroke sweeps under "go up tomorrow".'],
    [2, 'The footage freezes into a black-and-white halftone. A calendar leaf tears off to 1 DECEMBER 2026. Three real headline strips slide in under it, one above the other.', 'December'],
    [3, 'A graph-paper card slides in beside the headlines: BRK.B, 2 DECEMBER. A dashed line marks yesterday\'s close, 573.72. The green line starts below it at 569.74 and sinks to 567.13.', 'opened'],
    [3, 'The green line turns, climbs through the dashed line and stops at 575.96. An amber tag flips onto its end: +0.39%.', 'close'],
    [4, 'Under the line, ten grey volume bars for the ten days before, and today\'s bar in green, the same height: 4.79M beside a dashed average.', 'ordinary'],
    [4, 'His halftone cut-out lies beside the card, 60 YEARS on an amber tag. The machine, ahead of its telling: a navy panel covers the chart and seven white cards with real logos land on it under a tag, WHAT BERKSHIRE OWNS, one a company (See\'s Candies, GEICO, Coca-Cola, BNSF, Apple, Dairy Queen, Duracell). His cut-out lifts away; the cards stay.', 'machine'],
    [4, 'A halftone of a red-brick mill slides in at the far right edge of the card; the paper begins to move toward it.', 'mill'],
  ],
  onScreen: ['OMAHA · 6 MAY 2017', '"If I died tonight, I think the stock would go up tomorrow."', '1 DECEMBER 2026', 'BRK.B', '573.72', '569.74', '567.13', '575.96', '+0.39%', '4.79M'],
  composition: 'The frame and the quote slip share the centre; then the chart card takes the centre and the frame shrinks to its left. Nothing touches an edge.',
  purpose: 'The hook, the promise and the title in thirty seconds: he predicted the stock would rise the day after his death; it did, on an ordinary day; the video shows the machine that made it so.',
  establishes: ['The 2017 prediction', '2 December 2026: +0.39% on ordinary volume', 'A machine that does not need him', 'The mill'],
  link: 'It began with a dying textile mill.',
  keep: ['The price line of 2 December is the video\'s hero: it returns in the-day-after and closes the video', 'If the clip cannot be used: his 2017 photo in the frame, and the narrator reads the line'],
});

// ───────────────────────────── THE MILL ─────────────────────────────
S('cigar-butt', 'A dollar for seventy-five cents', 'The cigar butt', 'mill', {
  camera: ['The mill cut-out, then a paper scale beside it', DESK, 'Travels along the paper from the chart to the mill; settles on the scale', 'The paper moves: no cut'],
  say: [
    'Nineteen sixty-two. Buffett is thirty-two. He runs a small investment partnership out of Omaha.',
    'And he invests the way his teacher, Benjamin Graham, taught him. Find the companies nobody wants. Buy them for less than they are worth.',
    'One of them is Berkshire Hathaway. A textile mill in New England that keeps closing its plants. Its shares cost seven dollars fifty.',
    'But count what is inside it. The cash. The unsold cloth. The bills its customers still owe. It adds up to more than ten dollars a share.',
    'Buffett had a name for stocks like this. Cigar butts. You find one on the street. It is ugly, and soggy. But it has one free puff left in it.',
  ],
  see: [
    [0, '1962 on an amber marker swash; a name card, BUFFETT, 32; his house in Omaha as a taped halftone print; a business card, BUFFETT PARTNERSHIP, LTD.', 'sixty-two'],
    [1, 'Graham\'s halftone cut-out slides in with The Intelligent Investor and his name plate; a pencil arrow to Buffett\'s card: his professor at Columbia. Three share certificates land under them; on "buy them for less" each gets a red discount sticker, and a pencil line: priced below what they own.', 'teacher'],
    [2, 'An amber ring picks the Berkshire certificate. The navy panel brings the red-brick mill in, large, with its torn label: BERKSHIRE HATHAWAY · NEW BEDFORD, MASS. Six small mills, its plants, are crossed out in red one after another. An amber figure: $7.50 PER SHARE.', 'Berkshire'],
    [3, 'On cream paper a brass balance (a photograph cut into stand, beam and pans). The $7.50 figure flies into the left pan, THE PRICE. From the mill into the right pan, WHAT IS INSIDE, fly dollar bills, a bolt of cloth and unpaid invoices, and that pan sinks. $10.25 PER SHARE.', 'count'],
    [4, 'A ledger page with CIGAR BUTTS in heavy caps; a real cigar butt is thrown down on it; a curl of smoke; a tag, +$2.75, and the pencil sum 10.25 - 7.50. The balance stays, small, beside it.', 'Cigar'],
  ],
  onScreen: ['1962', 'BUFFETT, 32', 'BUFFETT PARTNERSHIP, LTD.', 'OMAHA, NEBRASKA', 'BENJAMIN GRAHAM', 'BERKSHIRE HATHAWAY · NEW BEDFORD, MASS.', 'ITS PLANTS', '$7.50 PER SHARE', 'THE PRICE', 'WHAT IS INSIDE', '$10.25 PER SHARE', 'CIGAR BUTTS', '+$2.75'],
  composition: 'One subject at a time, large: Buffett in 1962 with the Omaha print, Graham, the mill on its navy panel, the brass balance, the cigar butt on its ledger page. The mill steps to the left for the balance and leaves for the cigar butt',
  purpose: 'Price is not value: the mill cost less than what was inside it, and that is why he bought it.',
  assumes: ['The mill'],
  establishes: ['Graham\'s rule', 'The scale: price on one pan, worth on the other', 'Cigar butt'],
  link: 'Two years on.',
  keep: ['The scale returns once, in sees, tipped the other way', 'The mill keeps its place on the left through the chapter'],
});
S('an-eighth', 'He chiseled me for an eighth', 'The eighth', 'mill', {
  hero: true,
  camera: ['A typed letter on the paper, the mill behind it to the left', DESK, 'Pushes in on the price in the letter; pulls back for the clip frame', 'Continues on the same paper'],
  say: [
    'Two years on, the mill\'s boss, Seabury Stanton, wants those shares back, and asks Buffett his price. Eleven dollars fifty. Stanton says: fine, we have a deal.',
    'Then the offer arrives in the mail. Eleven and three-eighths.',
    'Twelve and a half cents short. Buffett is furious. He does not sell a single share. He starts buying, and he keeps buying, until he controls the company, and fires Stanton.',
    { pause: 'CLIP, his voice (asset clip-the-dumbest-stock-2010, CNBC, 18 October 2010): "The dumbest stock I ever bought was, drum roll here, Berkshire Hathaway."', seconds: 6.3 },
  ],
  see: [
    [0, 'Stanton\'s photograph as a taped halftone print, his name plate and office under it; a 1964 tag. A notepad sheet: Buffett\'s price: $11.50 a share, ringed in amber. Three share certificates beside him with a pencil arrow: the shares he wants back. Then the evidence: a page of Buffett\'s own 2014 letter to the shareholders, one line in serif, I answered $11.50, and he said, "Fine, we have a deal."; an amber highlighter runs over Stanton\'s words as they are said; a navy plate: BUFFETT, 50 YEARS LATER.', 'Stanton'],
    [1, 'A typed letter on Berkshire Hathaway letterhead, May 6, 1964, comes up over them; the camera goes to one line: $11 3/8 per share. An amber marker rings the fraction.', 'offer'],
    [2, 'Beside the letter a pencil note, agreed: $11.50, and a silver quarter sawn in half; an amber oval: −12.5¢.', 'Twelve'],
    [2, 'The price line is struck in red; a red stamp: REFUSED. A name card: BUFFETT, 34. Share certificates stack along a ruler until they pass CONTROL. Tag: MAY 1965.', 'buying'],
    [2, 'A red cross over Stanton\'s print; it drops off the page.', 'fires'],
    [3, 'The 2010 interview plays in a taped frame. His words set in serif on an aged slip beside it; the amber marker sweeps "the dumbest stock I ever bought".'],
  ],
  onScreen: ['1964', 'SEABURY STANTON · PRESIDENT, BERKSHIRE HATHAWAY', '$11.50 a share', '"Fine, we have a deal."', '$11 3/8 per share', '−12.5¢', 'REFUSED', 'BUFFETT, 34', 'CONTROL', 'MAY 1965', '"The dumbest stock I ever bought"'],
  composition: 'Stanton\'s print large in the centre, then at the left; the letter in the centre for its one line; the sawn quarter beside it; the certificates build to the right. The frame and the quote replace them for the clip',
  purpose: 'A company worth more than a trillion dollars was bought over an eighth of a dollar, in anger.',
  assumes: ['The mill, bought cheap'],
  establishes: ['The 12.5 cents', 'He controls Berkshire from May 1965', 'His own verdict: the dumbest stock'],
  link: 'Because now he owns a business that eats money.',
  keep: ['Stanton is a name card, not a face, unless a free photo is found', 'No hands: the letter slides, the marker draws itself'],
});
S('the-mill-eats', 'A business that eats money', 'The mill eats', 'mill', {
  camera: ['The mill as a machine with a coin slot', DESK, 'Holds on the mill; drifts right as the years run', 'Continues on the same paper'],
  say: [
    'Because now he owns a business that eats money.',
    'A business can do two things with a dollar it earns. Put it back into itself. Or hand it to its owner.',
    'The mill needs every dollar, for new looms, just to stand still. Nothing comes out for the owner.',
    'He keeps it running for twenty years. In nineteen eighty-five, he finally shuts the looms for good.',
    'By his own count, that twelve-and-a-half-cent grudge cost two hundred billion dollars.',
    { pause: 'Hold on the $200 BILLION card so the number lands before the cut.', seconds: 1.2 },
  ],
  see: [
    [0, 'The navy panel; the mill lands large in the middle. A photograph of a weave room, LOOMS, taped over it.', 'eats'],
    [1, 'The frame the video comes back to. The mill steps left; one dollar bill comes out of a chute marked EARNINGS and waits. A chalk track runs from it up into the looms: an amber 1, BACK INTO THE BUSINESS. A dashed branch runs on to a tray, OWNER · BUFFETT: an amber 2, TO THE OWNER.', 'two'],
    [2, 'The waiting dollar takes way 1, and a stream of bills follows it into the looms. Way 2 carries nothing. An amber figure over the tray: $0 TO THE OWNER.', 'every'],
    [3, 'A strip of years under the mill, 1965 to 1985, an amber marker running along it. The bills stop, the mill turns to grey dots, a red stamp lands: CLOSED 1985.', 'twenty'],
    [4, 'Half a silver quarter, alone on the navy panel; an amber oval: 12.5¢. A chalk arrow and a note, the same money, in a good business, to an amber figure counting up: $200 BILLION. In chalk: Buffett on CNBC, 2010.', 'grudge'],
    [5, 'The $200 BILLION card holds; the camera pushes slowly in.'],
  ],
  onScreen: ['LOOMS', 'EARNINGS', '1 BACK INTO THE BUSINESS', '2 TO THE OWNER', 'OWNER · BUFFETT', '$0 TO THE OWNER', '1965', '1985', 'CLOSED 1985', '12.5¢', '$200 BILLION', 'Buffett on CNBC, 2010'],
  composition: 'The mill large in the middle, then at the left with the looms print over it; the dollar and its two numbered ways between the mill and the tray; the empty tray and its $0 at the right; the strip of years under the mill. Then the half quarter in the centre, stepping left for the figure',
  purpose: 'Why cheap was a mistake: the mill took every dollar it made and gave the owner nothing.',
  assumes: ['He owns the mill'],
  establishes: ['One dollar, two ways: 1 back into the business, 2 to the owner (the frame later chapters return to)', 'A business that takes cash', 'The empty owner\'s tray', 'The mill closes in 1985'],
  link: 'The man who talks him out of cigar butts.',
  keep: ['The mill-machine comes back once, small, beside the candy box in sees'],
});

// ───────────────────────────── WONDERFUL BUSINESSES ─────────────────────────────
S('munger', 'Charlie Munger\'s rule', 'Munger', 'pivot', {
  camera: ['Two men cut out, then two cards', DESK, 'Travels right, off the mill, to clean paper', 'The paper moves: the mill leaves to the left'],
  say: [
    'The man who talks him out of cigar butts is a lawyer from the same town, Charlie Munger.',
    'Munger\'s rule turns Graham\'s around. Stop buying bad businesses because they are cheap. Buy wonderful ones, and pay a fair price.',
  ],
  see: [
    [0, 'Munger\'s halftone cut-out slides in beside Buffett\'s. A map pin between them: OMAHA.', 'Munger'],
    [1, 'Two cards under them. Left, navy: CHEAP & DYING, with a small grey mill. It slides back and dims.', 'Stop'],
    [1, 'Right, cream with an amber edge: WONDERFUL & FAIRLY PRICED. It comes forward to the centre. Under it, in serif on an aged slip, the 1989 letter: "…a wonderful company at a fair price…".', 'wonderful'],
  ],
  onScreen: ['OMAHA', 'CHEAP & DYING', 'WONDERFUL & FAIRLY PRICED', '"It\'s far better to buy a wonderful company at a fair price than a fair company at a wonderful price." 1989'],
  composition: 'The two men above, the two cards below; the card being spoken of is in the centre and larger.',
  purpose: 'The pivot: from cheap businesses to good ones.',
  assumes: ['Cigar butts', 'The mill\'s lesson'],
  establishes: ['Munger', 'Wonderful and fairly priced'],
  link: 'In nineteen seventy-two they try it.',
  keep: ['The two cards are terms, not narration: they stay as the reference frames show them'],
});
S('sees', 'A box of chocolates', 'See\'s', 'pivot', {
  hero: true,
  camera: ['A box of See\'s chocolates, the scale beside it; then the box and the small mill side by side', DESK, 'Pushes in on the box; pulls back to hold both machines', 'Continues on the same paper'],
  say: [
    'In nineteen seventy-two they try it. See\'s Candies, a California chocolate maker, for twenty-five million dollars: three times what its shops and kitchens were worth on paper.',
    'But people love the chocolate. So See\'s can raise its price a little every year, and it needs almost no new money to do it.',
    'The mill took cash. The candy shop hands it over: more than two billion dollars since.',
    'That is the first part of the machine. Businesses that throw off cash, kept forever.',
  ],
  see: [
    [0, 'A real box of See\'s chocolates, cut out, with the See\'s logo. A tag: 1972 · $25,000,000.', 'Candies'],
    [0, 'The scale from the mill stands up beside it, tipped the other way this time: the price pan is the heavy one, three weights to one.', 'three'],
    [1, 'The scale leaves. On the box\'s own price sticker the number ticks up once for each year on a small strip of years; with every tick a coin rolls out of the box. Nothing goes in.', 'raise'],
    [2, 'The mill-machine slides in small on the left, coins still rolling back into its slot, its OWNER tray empty. On the right the candy box fills its OWNER tray, coin after coin.', 'mill'],
    [2, 'The mill-machine leaves. A tag flips on the full tray: $2,000,000,000+.', 'two'],
    [3, 'The tray\'s coins run along a groove in the paper to the right. Real logos of businesses Berkshire owns outright arrive along the groove, each adding its own coins: GEICO, BNSF, Dairy Queen, Duracell.', 'Businesses'],
  ],
  onScreen: ['See\'s Candies logo', '1972 · $25,000,000', 'OWNER', '$2,000,000,000+', 'GEICO, BNSF, Dairy Queen, Duracell logos'],
  composition: 'The box in the centre. For the comparison the mill is small on the left and the box large on the right, a tray under each.',
  purpose: 'Two machines side by side: one needs coins fed in, one pays coins out. The first part of the machine.',
  assumes: ['The mill-machine and its empty tray', 'The scale'],
  establishes: ['See\'s Candies', 'A business that pays its owner', 'Part one: businesses that throw off cash'],
  link: 'The second part is where the money to buy them came from.',
  keep: ['The groove of coins leads to the next chapter\'s station', 'The candy box returns small in the-handover and teacher'],
});

// ───────────────────────────── FLOAT ─────────────────────────────
S('paid-first', 'An insurer is paid first', 'Paid first', 'float', {
  camera: ['A small insurer\'s card; then a crowd of small cars and houses and a glass tank', DESK, 'Travels right along the groove of coins to the tank', 'The paper moves: no cut'],
  say: [
    'The second part is where the money to buy them came from. In nineteen sixty-seven he buys a small Omaha insurer, National Indemnity, for eight point six million dollars.',
    'An insurer is paid first. Thousands of drivers send in their premiums today.',
    'One driver pays a thousand dollars this January. The crash, if it ever comes, may be years away.',
  ],
  see: [
    [0, 'A logo card: National Indemnity Company. A tag: 1967 · $8.6M.', 'Indemnity'],
    [1, 'Rows of small cut-out cars and houses fill the left of the paper. From each a green bill lifts off and they stream, a few a second, into a tap over an empty glass tank. The level begins to rise.', 'premiums'],
    [2, 'One car in the crowd is ringed in amber; its bill carries a tag, $1,000 · JAN, and drops into the tank.', 'driver'],
    [2, 'A calendar strip lies between the tap and a drain at the tank\'s foot. Its leaves turn, year after year; then the ringed car tips over, and a single bill leaves by the drain toward it.', 'crash'],
  ],
  onScreen: ['National Indemnity Company logo', '1967 · $8.6M', '$1,000 · JAN'],
  composition: 'The crowd on the left third, the tank in the centre and the largest thing in frame, the drain and its calendar to the lower right.',
  purpose: 'The order of events in insurance: the money comes in long before it goes out.',
  assumes: ['Businesses that need buying'],
  establishes: ['National Indemnity', 'The tank: a tap in, a drain out', 'Premiums now, claims later'],
  link: 'In between, the money sits there.',
  keep: ['The bills are green; coins are what a business earns. Never mixed'],
});
S('the-tank', 'Float', 'The tank', 'float', {
  hero: true,
  camera: ['The tank, close', DESK, 'A slow push in on the level; pulls back for the clip frame', 'Continues on the same paper'],
  say: [
    'In between, the money sits in the insurer\'s hands. It belongs to the customers, but he gets to invest it. The industry calls it float.',
    'And as long as new premiums arrive as fast as claims go out, the tank never empties.',
    { pause: 'CLIP, his voice (asset clip-the-float-2000, 2000 annual meeting): "The float in no way is limited to fixed-income securities. The float is really available for anything that we feel is the most intelligent at any given time."', seconds: 10 },
    'It gets better. A bank pays interest on the money it holds. When Berkshire\'s insurers take in more premiums than they pay out in claims, they are paid to hold it.',
  ],
  see: [
    [0, 'The level in the tank holds. A marker line on the glass with a tag: $19M · 1967. A label is printed on the tank as the word is said: FLOAT.', 'float'],
    [1, 'One bill drops in at the tap exactly as one leaves by the drain, again and again; the level does not move.', 'never'],
    [2, 'The 2000 meeting plays in a taped frame to the left of the tank; the tank keeps its slow in-and-out beside it.'],
    [3, 'Beside the tank a small bank card: a coin leaves the bank toward its depositor, an arrow marked INTEREST.', 'bank'],
    [3, 'At Berkshire\'s tank the tap runs a little faster than the drain. The extra bill does not raise the level: it drops into a tray marked OWNER.', 'paid'],
  ],
  onScreen: ['$19M · 1967', 'FLOAT', 'INTEREST', 'OWNER'],
  composition: 'The tank fills the centre; the tap top left, the drain bottom right, the owner\'s tray under the tap.',
  purpose: 'What float is: other people\'s money that he holds and invests, that never runs out while premiums keep coming, and that he is paid to hold.',
  assumes: ['The tank, the tap, the drain'],
  establishes: ['Float', 'A level that holds', 'Paid to hold it'],
  link: 'So he adds more tanks.',
  keep: ['The level must visibly hold while bills pass through: that is the whole idea', 'FLOAT is a term label: it comes on its word and stays on the tank'],
});
S('the-pipe', 'A pipe to everything he buys', 'The pipe', 'float', {
  camera: ['Three tanks joined, a gauge, then a pipe running right', DESK, 'Pulls back to hold the tanks; then follows the pipe to the right', 'Continues on the same paper'],
  say: [
    'So he adds more tanks. GEICO. Reinsurance. The level climbs from nineteen million dollars to a hundred and seventy-eight billion.',
    'And a pipe runs from the tank to everything he buys: Coca-Cola in nineteen eighty-eight, the BNSF railroad in twenty ten, Apple in twenty sixteen.',
    'Free money, arriving every day, pointed at wonderful businesses. One part is left, and it is the slowest.',
  ],
  see: [
    [0, 'Two more tanks join the first by short pipes, each under its real logo: GEICO, General Re. A gauge beside them climbs; its tag flips from $19M to $178.5B · SEPT 2026.', 'tanks'],
    [1, 'A green pipe leaves the tanks to the right. Along it three stops light on their words: a Coca-Cola bottle cut-out, 1988; a halftone BNSF freight train, 2010; the Apple logo, 2016.', 'pipe'],
    [2, 'The view pulls back: crowd, tap, tanks, pipe and the three stops in one line, bills moving through all of it. Then the pipe\'s far end runs on to bare paper, toward a slope.', 'Free'],
  ],
  onScreen: ['GEICO logo', 'General Re logo', '$19M', '$178.5B · SEPT 2026', 'Coca-Cola 1988', 'BNSF 2010', 'Apple 2016'],
  composition: 'The tanks left of centre, the pipe carrying the eye right; each stop is central as it is named.',
  purpose: 'The scale of the float, and what it paid for. The second part of the machine.',
  assumes: ['Float', 'Wonderful businesses'],
  establishes: ['$19 million to $178.5 billion', 'The pipe from the float to what he buys', 'Part two: money that costs nothing'],
  link: 'One part is left, and it is the slowest.',
  keep: ['The tank returns small in the-handover and teacher, still running'],
});

// ───────────────────────────── TIME ─────────────────────────────
S('three-shares', 'Three shares at eleven', 'Three shares', 'time', {
  camera: ['A share certificate with a small pencilled chart on it', DESK, 'Travels right, off the pipe; pushes in on the certificate', 'The paper moves: no cut'],
  say: [
    'He learned it at eleven. In nineteen forty-two he bought his first three shares, Cities Service, at thirty-eight dollars.',
    'The price fell to twenty-seven. When it crawled back to forty, he sold, relieved.',
    'Then it went to two hundred and two.',
  ],
  see: [
    [0, 'A photo of Buffett as a boy, cut out, beside an old share certificate: CITIES SERVICE. A tag: 1942 · 3 SHARES · $38.', 'three'],
    [1, 'A pencil line draws itself across the certificate: from 38 down to 27, back up to 40. A red stamp at 40: SOLD.', 'fell'],
    [2, 'The pencil line keeps going after the stamp, up and off the top of the certificate onto the paper above, to a tag far over the stamp: $202.', 'two'],
  ],
  onScreen: ['CITIES SERVICE', '1942 · 3 SHARES · $38', '27', '40', 'SOLD', '$202'],
  composition: 'The certificate in the centre; the line leaving it upward is the event, so there is clear paper above.',
  purpose: 'The cost of not waiting, learned on his first trade.',
  assumes: ['Buffett the investor'],
  establishes: ['Selling too early', 'Patience as the lesson'],
  link: 'So he stays out of the noise.',
  keep: ['The boy\'s photo only if a free one is found; otherwise the certificate alone'],
});
S('omaha', 'Out of the noise', 'Omaha', 'time', {
  camera: ['A taped film frame; then two photos side by side', DESK, 'Holds on the frame; slides to the two photos', 'Continues on the same paper'],
  say: [
    { pause: 'CLIP, his voice (asset clip-facts-not-stimulation-1985, PBS, 1985): "Unlike Wall Street, you\'ll notice we don\'t have fifty people coming up and whispering in our ear that we should be doing this or that this afternoon." (Interviewer: "You appreciate the lack of stimulation here?") "I like the lack of stimulation. We get facts, not stimulation here."', seconds: 11.5 },
    'So he stays out of the noise. The same house in Omaha since nineteen fifty-eight. The same office. He reads, and he waits.',
  ],
  see: [
    [0, 'The 1985 footage plays in a taped frame: Buffett at 54, walking along an Omaha street beside the interviewer as he talks. A tag under it: OMAHA · 1985.'],
    [1, 'Two photos. Left, a halftone of a packed trading floor, tag NEW YORK. Right, his Omaha house in soft colour, an amber marker frame around it, tag OMAHA · SINCE 1958.', 'house'],
    [1, 'The trading floor photo slides off. A stack of annual reports settles beside the house, its top page turning slowly.', 'reads'],
  ],
  onScreen: ['OMAHA · 1985', 'NEW YORK', 'OMAHA · SINCE 1958'],
  composition: 'The frame central for the clip; then the two photos equal in size, and the house alone in the centre.',
  purpose: 'How he made himself able to wait: by living away from the market.',
  assumes: ['Patience as the lesson'],
  establishes: ['Omaha, the same house since 1958'],
  link: 'He called it a snowball.',
  keep: ['The house photo is the only colour photograph in the video'],
});
S('the-snowball', 'A really long hill', 'The snowball', 'time', {
  hero: true,
  camera: ['A long paper slope marked in ages, a snowball rolling down it', 'From the side, level with the slope, the paper as the backdrop', 'Follows the ball down the hill; at the foot pulls far back to hold the whole hill', 'The house photo slides up and off; the slope is drawn under it'],
  say: [
    'He called it a snowball. You need wet snow, and a really long hill.',
    'Berkshire grew at about twenty percent a year. For the first twenty years, that looks like almost nothing.',
    'At fifty, he has less than one percent of the fortune he will end with. At sixty-five, still only a few percent.',
    'Everything else arrives after most people have retired.',
    'Sixty years at that rate turns one dollar into more than fifty thousand.',
  ],
  see: [
    [0, 'A long hill of torn white paper runs from the top left to the bottom right, age marks along it: 11, 35, 50, 65, 96. At the top, a paper snowball the size of a coin.', 'snowball'],
    [1, 'The ball rolls from 35 to 50, picking up a thin layer each turn; it is barely bigger. A small tag rides above it: ×1.2 A YEAR.', 'twenty'],
    [2, 'The ball passes the 50 mark: a ring on it shows how much of the final ball it is, a sliver, tag 1%. It passes 65: the ring is a thin wedge.', 'fifty'],
    [3, 'From 65 to 96 the ball swells with every turn until it stands taller than the hill behind it. The view pulls back to fit it.', 'Everything'],
    [3, 'A green line draws itself through the path the ball\'s top took: flat, then nearly straight up. A tag at the bend: 99% AFTER 50.', 'retired'],
    [4, 'At the foot of the hill a single dollar bill, and beside it a stack as tall as the ball. Tag: $1 → $55,000 · 1965–2024.', 'dollar'],
  ],
  onScreen: ['11', '35', '50', '65', '96', '×1.2 A YEAR', '1%', '99% AFTER 50', '$1 → $55,000 · 1965–2024'],
  composition: 'The ball is always the subject and central; the hill carries the ages. The last frame holds the small ball\'s start and the huge ball in one picture.',
  purpose: 'Compounding seen as a thing: almost nothing for decades, then nearly all of it at the end. The third part of the machine.',
  assumes: ['He waits'],
  establishes: ['About 20% a year', '99% of the fortune after 50', 'Part three: a very long time'],
  link: 'Which leaves the builder.',
  keep: ['The curve comes only after the ball has shown it', 'The snowball returns small in teacher'],
});

// ───────────────────────────── THREE EXITS ─────────────────────────────
S('the-fright', 'The fright', 'The fright', 'exit', {
  camera: ['A long timeline with three pins; the first pin\'s chart card', DESK, 'Travels right from the hill to the timeline; pushes in on the first pin', 'The paper moves: no cut'],
  say: [
    'Which leaves the builder. On the third of May, twenty twenty-five, at ninety-four, he tells the annual meeting he will step down as chief executive.',
    'On Monday the stock falls five percent, on three times the usual trading. That was the fright.',
  ],
  see: [
    [0, 'A black line across the paper with three empty pins. A halftone of the packed Omaha arena over the first pin. Tag: 3 MAY 2025.', 'May'],
    [1, 'A graph-paper card under the first pin, drawn as the opening\'s card was: BRK.B, 5 MAY 2025. The green line drops from 539.80 to 512.15. A navy tag: −5.1%.', 'falls'],
    [1, 'Its volume bar rises under it, three times the height of the grey bars beside it: 16.4M.', 'three'],
  ],
  onScreen: ['3 MAY 2025', 'BRK.B', '5 MAY 2025', '539.80', '512.15', '−5.1%', '16.4M'],
  composition: 'The timeline runs across the lower third; the pin being told has its card above it in the centre.',
  purpose: 'The honest part: the market did take fright at losing him, nineteen months before he died.',
  assumes: ['The opening\'s chart card and its volume bars'],
  establishes: ['Three exits on one line', 'Exit one: −5.1% on three times the volume'],
  link: 'Then he does it slowly.',
  keep: ['Every exit\'s card is drawn the same way as the opening\'s, so they can be compared at a glance'],
});
S('the-handover', 'Then he does it slowly', 'The hand-over', 'exit', {
  camera: ['The second pin; then a field of dots', DESK, 'Slides along the timeline to the second pin; pulls back for the field of dots', 'Continues on the same paper'],
  say: [
    'Then he does it slowly. In January, Greg Abel, who ran the energy businesses for years, becomes chief executive.',
    'In September, Buffett hands the chair to his son Howard, and goes home. His friend says he spent the evenings on YouTube, watching nineteen-fifties commercials.',
    'And nothing stops. Nearly four hundred thousand people work for Berkshire. Its head office has about twenty-five.',
    'The railroad, the insurers and the candy shops were never run from Omaha. The float still arrives. The businesses still earn.',
  ],
  see: [
    [0, 'Greg Abel\'s halftone cut-out over the line between the first and second pins. Tag: 1 JAN 2026 · CEO.', 'Abel'],
    [1, 'Howard Buffett\'s cut-out over the second pin. Tag: 18 SEP 2026 · CHAIR.', 'Howard'],
    [1, 'A small tablet on the paper beside the pin, a black-and-white 1950s commercial playing on it under the YouTube logo.', 'YouTube'],
    [2, 'The cut-outs and the tablet leave. A field of small dots pours onto the paper and settles into blocks, each block under a real logo: BNSF, GEICO, See\'s, Dairy Queen, Duracell. Tag: 387,800.', 'thousand'],
    [2, 'One tiny cluster of dots is ringed in amber at the edge of the field. Tag: 25.', 'office'],
    [3, 'The amber ring fades out, and every block keeps moving. Among the blocks, small: the tank, its tap still running, and the candy box, still dropping coins into its tray.', 'float'],
  ],
  onScreen: ['1 JAN 2026 · CEO', '18 SEP 2026 · CHAIR', 'YouTube logo', 'BNSF, GEICO, See\'s, Dairy Queen, Duracell logos', '387,800', '25'],
  composition: 'The pin being told is central. The field of dots then fills the frame edge to edge inside a margin, the ringed 25 near its lower right.',
  purpose: 'Why nothing had to change: the hand-over was finished, and the businesses were never run from the head office.',
  assumes: ['The timeline', 'The tank', 'The candy box'],
  establishes: ['Abel is chief executive', 'Howard Buffett holds the chair', '387,800 people, a head office of about 25'],
  link: 'So when the day came.',
  keep: ['Abel is CEO; the chair went to Howard Buffett: never the other way round', 'The YouTube line can go if the script runs long'],
});
S('the-day-after', 'An ordinary Wednesday', 'The day after', 'exit', {
  hero: true,
  camera: ['The whole timeline with its three cards', DESK, 'Pulls back to hold all three pins; pushes in on the third', 'Continues on the same paper'],
  say: [
    'So when the day came, there was nothing left to change. Minus five percent the day he said he would go. Plus zero point three nine the day after he was gone.',
    'In twenty seventeen he guessed it would rise because Wall Street would start dreaming of breaking the company up. It did rise. But on a day this ordinary, there was nothing to explain.',
    'Even his own shares will leave slowly. Ninety-nine and a half percent of the fortune, about a hundred and fifty-eight billion dollars, goes to a trust run by his three children.',
    'They have until the end of twenty thirty-four to give it away, through four family foundations.',
  ],
  see: [
    [0, 'The third pin gets its date: 1 DEC 2026. The opening\'s chart card settles above it, the same card as in the first scene. The three pins in one frame: the tall bar and −5.1%, the second pin with only its date, the level bar and +0.39%.', 'Minus'],
    [1, 'The aged slip with his 2017 line slides in over the third card, "go up tomorrow" still marked in amber. Under it the day\'s grey bars and the green one, the same height.', 'seventeen'],
    [2, 'The cards lift away. A green block marked 99.5% · $158B. Three halftone cut-outs over it: Susie, Howard and Peter Buffett. Three keys under them turn together.', 'trust'],
    [3, 'From the block four pipes run down to four green columns, each named: Susan Thompson Buffett Foundation, Sherwood, Howard G. Buffett, NoVo. The block drains into them slowly along a strip of years that ends at a calendar leaf: 31 DEC 2034.', 'thirty-four'],
  ],
  onScreen: ['1 DEC 2026', '−5.1%', '+0.39%', '"…go up tomorrow."', '99.5% · $158B', 'Susan Thompson Buffett Foundation', 'Sherwood Foundation', 'Howard G. Buffett Foundation', 'NoVo Foundation', '31 DEC 2034'],
  composition: 'All three pins evenly across the frame, then the third in the centre. The trust block central, the four columns evenly under it.',
  purpose: 'The payoff of the opening: three exits, a smaller move each time, and the last one an ordinary day. Then the shares, leaving just as slowly.',
  assumes: ['The 2017 prediction', 'The opening\'s chart card', 'Exit one'],
  establishes: ['+0.39% explained', 'The trust, the three children, the four foundations, 2034'],
  link: 'At that same meeting in twenty seventeen.',
  keep: ['His reason in 2017 was a break-up, and the video says so', 'The September pin shows no price move'],
});

// ───────────────────────────── THE TEACHER ─────────────────────────────
S('teacher', 'I really like teaching', 'The teacher', 'close', {
  hero: true,
  camera: ['The opening\'s film frame again; then four small objects in a row and the price line', DESK, 'Travels back left to the frame; a slow pull back to the row; holds', 'The paper moves: no cut'],
  say: [
    'At that same meeting in twenty seventeen, someone asked how he wanted to be remembered.',
    { pause: 'CLIP, his voice (asset clip-i-really-like-teaching-2017, 6 May 2017): "I really like teaching. […] If somebody thought that I did a decent job of teaching, I\'d feel very good about that."', seconds: 4.6 },
    'The lesson was the machine. Buy what is wonderful. Pay for it with money that costs nothing. Give it a very long time.',
    'Then build it so well that the day you leave is an ordinary day.',
    { pause: 'The 2 December line runs on to the right, flat and green, past the white outline where his cut-out stood.', seconds: 2.5 },
  ],
  see: [
    [0, 'The opening\'s taped frame, the 2017 meeting again. Tag: OMAHA · 6 MAY 2017.', 'meeting'],
    [1, 'He says it, in the frame. On the aged slip beside it, one word of his is marked in amber: teaching.'],
    [2, 'Three small objects come to rest in a row under the frame, each on its phrase: the candy box, dropping a coin; the tank, its level holding; the snowball on a short piece of hill.', 'wonderful'],
    [3, 'The fourth place in the row is the price line of 2 December with its tag, +0.39%.', 'ordinary'],
    [4, 'The frame fades to the white die-cut outline of his cut-out. The green line runs on past it to the right edge, and holds.'],
  ],
  onScreen: ['OMAHA · 6 MAY 2017', '"teaching"', '+0.39%'],
  composition: 'The frame above, the four objects in an even row below; the last frame is the outline and the line, centred, with nothing else on the paper.',
  purpose: 'The opening returns, explained: the three parts of the machine, and the ordinary day they made.',
  assumes: ['The candy box', 'The tank', 'The snowball', 'The 2 December line'],
  establishes: ['The lesson is the machine'],
  link: 'The video ends on the line.',
  keep: ['Nothing new is introduced here', 'The last picture is the first scene\'s line and outline'],
});

// ───────────────────────────── THE BOARD ─────────────────────────────
const FACTS = [
  { statement: 'Warren Buffett died on Tuesday 1 December 2026, aged 96, at home in Omaha; Berkshire Hathaway announced it after the market closed.', source: 'NPR, Fox Business, Deadline, Forbes, 1–2 December 2026', status: 'checked' },
  { statement: 'BRK.B closed at $573.72 on 1 December 2026. On 2 December it opened at $569.74, touched $567.13 and closed at $575.96 (+0.39%) on 4.79 million shares; the average of the ten sessions before was about 4.76 million.', source: 'Daily bars, NYSE:BRK.B (TradingView), read 2026-12-03; Forbes 2 December', status: 'checked' },
  { statement: 'At the annual meeting of 6 May 2017 Buffett, answering a question on buybacks if the stock fell after his death, said: "If I died tonight, I think the stock would go up tomorrow", because there would be speculation about break-ups.', source: 'Bloomberg 6 May 2017; Fortune 8 May 2017; Fox Business live coverage', status: 'checked' },
  { statement: 'Berkshire\'s market value was about $1.22 trillion on 1 December 2026.', source: 'StockAnalysis, CompaniesMarketCap', status: 'checked' },
  { statement: 'Buffett began buying Berkshire Hathaway in December 1962 at about $7.50 a share, against working capital of $10.25 and book value of $20.20 a share.', source: 'Berkshire Hathaway 2014 annual letter ("Berkshire: Past, Present and Future"); not re-read on 2026-12-03, check before voicing; checked 2026-12-03 against the 2014 letter as quoted by AP and others, and the $11.50/$11⅜ story in it', status: 'checked' },
  { statement: 'In 1964 Buffett told Seabury Stanton he would tender at $11.50; the offer letter said 11 3/8. "He chiseled me for an eighth." He bought control (May 1965) and Stanton left. "The dumbest stock I ever bought was, drum roll here, Berkshire Hathaway." He put the cost at $200 billion.', source: 'CNBC transcript, 18 October 2010 (cnbc.com/id/39724884), read 2026-12-03', status: 'checked' },
  { statement: 'Berkshire closed its textile operations in 1985.', source: 'Berkshire Hathaway 1985 annual letter; not re-read', status: 'supplied' },
  { statement: '"It\'s far better to buy a wonderful company at a fair price than a fair company at a wonderful price."', source: 'Berkshire Hathaway 1989 annual letter; not re-read', status: 'supplied' },
  { statement: 'See\'s Candies was bought in 1972 for $25 million, about three times its net tangible assets (about $8 million); it has earned more than $2 billion before tax since.', source: 'PBS NewsHour / AP, May 2025 ($25 million); the asset and earnings figures from the 2007 and 2019 letters, not re-read; checked 2026-12-03: "well over $2 billion" pre-tax is Buffett at the 2019 meeting ($1.35B in the 2007 letter, $1.9B in 2015)', status: 'checked' },
  { statement: 'National Indemnity was bought in 1967 for $8.6 million; Berkshire\'s float was $19 million that year.', source: 'Berkshire Hathaway 2021 annual letter ($19 million to $147 billion); PBS NewsHour / AP ($8.6 million; other sources give $8.4–8.5 million)', status: 'checked' },
  { statement: 'Float was about $178.5 billion on 30 September 2026, and its average cost was negative in the first nine months of 2026 and 2025 (the insurers made an underwriting profit).', source: 'Berkshire Hathaway news release, 7 November 2026', status: 'checked' },
  { statement: 'Coca-Cola shares bought from 1988; BNSF bought outright in 2010; Apple shares bought from 2016; GEICO owned outright since 1996, General Re since 1998.', source: 'General knowledge, Berkshire annual reports; not re-read', status: 'supplied' },
  { statement: 'In 1942, aged 11, Buffett bought three shares of Cities Service preferred at about $38; it fell to $27; he sold at $40; it later reached $202.', source: 'Alice Schroeder, The Snowball; not re-read; checked 2026-12-03 (Time, CNBC 2019: $38.25 × 3 = $114.75; fell to $27, sold at $40, later $202)', status: 'checked' },
  { statement: 'He bought his Omaha house in 1958 and lived there until his death.', source: 'General knowledge; obituaries, December 2026', status: 'supplied' },
  { statement: 'Of the $84.5 billion Buffett was worth in 2020, $84.2 billion came after his 50th birthday and $81.5 billion after his mid-sixties.', source: 'Morgan Housel, The Psychology of Money (2020); not re-read, the search of 2026-12-03 did not find the page; checked 2026-12-03 against the book as quoted (the $81.5B is "after he qualified for Social Security, in his mid-60s")', status: 'checked' },
  { statement: 'Berkshire\'s per-share market value compounded at 19.9% a year from 1965 to 2024, an overall gain of 5,502,284%.', source: 'Berkshire Hathaway 2024 annual report; not re-read', status: 'supplied' },
  { statement: 'On Saturday 3 May 2025 Buffett said he would step down as CEO at the end of the year. On Monday 5 May BRK.B fell from $539.80 to $512.15 (−5.1%) on 16.4 million shares.', source: 'Morningstar; daily bars, NYSE:BRK.B (TradingView), read 2026-12-03', status: 'checked' },
  { statement: 'Greg Abel became CEO on 1 January 2026. On 18 September 2026 Buffett gave the chair to his son Howard and became chairman emeritus.', source: 'CNBC and Fortune, 18 September 2026', status: 'checked' },
  { statement: 'Berkshire had about 387,800 employees at the end of 2025; its corporate headquarters had 25 (2013 and 2015 10-K filings; the latest filing is not checked). Sharon Osberg told the Wall Street Journal that Buffett spent retirement evenings watching YouTube, 1950s commercials among other things.', source: '10-K filings; Moneywise and Benzinga reporting the Wall Street Journal', status: 'checked' },
  { statement: '99.5% of his remaining fortune (reported at $156–160 billion) goes to a charitable trust run by Susie, Howard and Peter Buffett, who must agree unanimously, and reaches four family foundations (Susan Thompson Buffett, Sherwood, Howard G. Buffett, NoVo) by 31 December 2034. At the 2017 meeting he said: "I really like teaching… if somebody thought that I did a decent job at teaching, I\'d feel very good about that."', source: 'CNBC 3 December 2026; Al Jazeera 2 December 2026; CNBC 9 May 2017, read 2026-12-03', status: 'checked' },
];
const HOOK = scenes[0].say.filter(p => typeof p === 'string').join(' ');
const built = buildScenes(scenes, { wpm: WPM });
const doc = {
  version: 1, id: ID,
  title: 'Why Berkshire Didn\'t Crash When Warren Buffett Died',
  kicker: `Full plan · about ${Math.round(built.duration / 30) / 2} min · a prediction from 2017, and the machine that made it come true`,
  lede: 'In 2017 Warren Buffett said that if he died tonight, the stock would go up tomorrow. On 2 December 2026, the day after he died, it closed up 0.39% on an ordinary day\'s trading. The video shows the machine that made that day ordinary: businesses that hand cash to their owner, bought after a dying textile mill taught him what a bad one costs; insurance float, other people\'s money that he was paid to hold; a very long time; and a hand-over finished before he left.',
  source: 'Full plan written by hand on 2026-12-03 from docs/buffett/plan.md (opening A, the creator\'s pick). The sheet is docs/buffett/script.md; the source of this board is scripts/buffett-board.mjs. Scene times are estimates at the narrator\'s pace. Nothing voiced, drawn or rendered.',
  duration: built.duration,
  legend: [
    { color: '#F4F1E6', label: 'Cream dot-grid paper: the ground of every frame' },
    { color: '#1F2A3C', label: 'Navy: dark panels, heavy type, a fall' },
    { color: '#F2A21E', label: 'Amber marker: the one fact of the moment (a date, a figure, his key words)' },
    { color: '#1F8A5B', label: 'Green: money and growth (bills, price lines, the float, the foundations)' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built.scenes,
  entities: [
    { id: 'paper', name: 'The paper', means: 'one long sheet of cream dot-grid paper the camera travels along; every scene is a station on it, and nothing is cut' },
    { id: 'frame', name: 'The film frame', means: 'a taped paper frame in which his real footage plays; it never fills the screen, and something beside it reacts to what he says' },
    { id: 'slip', name: 'The quote slip', means: 'aged paper with his own words in a serif, one amber marker stroke on the key words' },
    { id: 'tag', name: 'Tag', means: 'a small amber or navy tag with a figure or a date in heavy condensed capitals; it flips on, it never repeats a sentence' },
    { id: 'chart-card', name: 'The chart card', means: 'a graph-paper card with one green price line, a dashed previous close and volume bars under it; drawn the same way each of the three times it appears', states: ['2 Dec 2026: +0.39%', '5 May 2025: −5.1%'] },
    { id: 'cut-out', name: 'Photo cut-out', means: 'a real black-and-white halftone photo with a white die-cut edge: people, the mill, the train, the arena', states: ['there', 'outline only'] },
    { id: 'scale', name: 'The scale', means: 'price on one pan, what the thing is worth on the other', states: ['worth heavier (the mill)', 'price heavier (See\'s)'] },
    { id: 'mill-machine', name: 'The mill', means: 'Berkshire Hathaway\'s textile mill as a machine: coins go in, cloth comes out, the owner\'s tray stays empty', states: ['running', 'closed 1985'] },
    { id: 'candy-box', name: 'The candy box', means: 'See\'s Candies: a box that pays a coin into the owner\'s tray every year and takes none' },
    { id: 'tank', name: 'The tank', means: 'insurance float: a tap of premiums in, a drain of claims out, a level that holds', states: ['filling', 'holding', 'three tanks'] },
    { id: 'pipe', name: 'The pipe', means: 'from the float to what he buys' },
    { id: 'snowball', name: 'The snowball', means: 'the fortune on a long hill marked in ages: small until 50, enormous by 96', states: ['coin-sized', 'taller than the hill'] },
    { id: 'timeline', name: 'The three exits', means: 'one line with three pins: 3 May 2025, 18 September 2026, 1 December 2026', states: ['one pin', 'three pins'] },
    { id: 'dots', name: 'The field of dots', means: 'the 387,800 people who work for Berkshire, in blocks under their companies\' logos, and the 25 at head office' },
    { id: 'columns', name: 'The four columns', means: 'the four family foundations the fortune reaches by the end of 2034' },
  ],
  production: {
    heroShots: [
      { title: 'The day after', text: 'the-prediction: his 2017 line in the frame, then the 2 December line dipping and closing up 0.39% on a level volume bar.' },
      { title: 'An eighth', text: 'an-eighth: the typed 11 3/8 ringed in amber against the pencilled 11.50.' },
      { title: 'Two machines', text: 'sees: the mill swallowing its own coins beside the candy box filling the owner\'s tray.' },
      { title: 'The tank', text: 'the-tank: bills in at the tap, out at the drain, the level holding.' },
      { title: 'The snowball', text: 'the-snowball: the coin-sized ball at the top and the ball taller than the hill in one frame.' },
      { title: 'Three exits', text: 'the-day-after: three pins, three cards drawn alike: −5.1%, a date, +0.39%.' },
    ],
    continuity: [
      'One hero: the price line of 2 December 2026. It opens the video, returns in the-day-after explained, and is the last picture.',
      'Each chapter adds one part of the machine with a mechanism not used before: the scale and the mill, the candy box, the tank, the snowball, the three exits. An earlier object is on screen again only when the line is about it.',
      'One long sheet of paper; the camera travels between stations. No cuts, no chapter titles, no wordmark.',
      'The look is the creator\'s five reference sheets (docs/buffett/refs): cream dot-grid paper, navy panels, amber marker, green money, black-and-white halftone cut-outs with a white edge, torn headline strips, tape, small handwritten notes with a curved arrow. The sheets\' lettering, faces and captions are generated and are not copied.',
      'Real people are real photos and real footage, never drawn or generated. Every company is its real logo.',
      'His footage plays in a taped frame beside something that reacts to it; it never fills the screen.',
      'Words on screen are figures, dates, names, terms and his own quoted words. No caption repeats the narrator.',
      'Coins are what a business earns; green bills are insurance money. They are never mixed.',
      'No hands and no fingers: letters slide, markers draw themselves, stamps land. People are still photos.',
      'Abel is chief executive (1 January 2026); the chair went to Howard Buffett (18 September 2026).',
      'Narration writes numbers as they are said; tags show figures.',
    ],
    openQuestions: [
      'TITLES for the three-title test: "Why Berkshire Didn\'t Crash When Warren Buffett Died" · "Warren Buffett Predicted What His Death Would Do to the Stock" · "How a Dying Textile Mill Became a $1 Trillion Machine".',
      'CLIPS: five of his own voice, 35 seconds in all, cut on his words (scripts/buffett/clips.py; picture as frame-sheet assets in the Clips folder, sound as renders/buffett/clips/<clip>.wav, not yet placed on the soundtrack). They belong to Berkshire/CNBC, PBS and an archive channel; a claim on the upload is possible. Each scene says what replaces its clip.',
      'TO CHECK BEFORE VOICING (marked "supplied" in the facts): the 1962 share figures ($7.50, $10.25); See\'s assets and earnings; the Cities Service prices; "less than one percent at fifty" (Housel); the head office count (25 in the 2015 filing).',
      'PHOTOS to find with free licences: Buffett young, as a boy, at 54 and at 86; Munger; Graham; Abel; Howard, Susie and Peter Buffett; the New Bedford mill; the Omaha house; the Omaha arena; a trading floor; a BNSF train. Stanton and the boy are fallbacks without a face.',
      'The 18 September pin shows no price move: the announcement\'s time of day is not checked.',
      'The YouTube line in the-handover is optional.',
      'Whether a paper-world take can play a video clip inside a frame has not been tried on this app.',
    ],
  },
  brief: {
    topic: 'Why Berkshire Hathaway\'s stock had an ordinary day after Warren Buffett died on 1 December 2026: his 2017 prediction that it would rise; the dying textile mill he bought cheap and in anger; Charlie Munger and See\'s Candies turning him to wonderful businesses; insurance float; compounding over sixty years; and the three steps by which he left (CEO, chair, death), each with its real move in the share price.',
    objective: 'The viewer can say what float is and why it is nearly free, why a business that hands cash to its owner beats a cheap one, why almost all of his fortune came late, and why the stock did not fall when he died.',
    minutes: Math.round(built.duration / 60), language: 'English',
    audience: { profile: 'beginners-interested-in-finance-world', name: 'Beginners interested in finance world', knows: ['What a share and a share price are', 'Who Warren Buffett was, roughly', 'That insurance means paying premiums'], newTo: ['Price against value', 'Insurance float', 'A business that needs no new capital', 'Compounding over decades', 'Succession and why markets price it early'], notes: 'People who saw the news of his death and want to understand what he actually built.' },
    hook: { mode: 'supplied', text: HOOK },
    notes: [
      'THE FULL SHEET is docs/buffett/script.md; the plan and the checked facts are docs/buffett/plan.md. This board carries the same scenes.',
      'OPENING A, the creator\'s pick (2026-12-03): the 2017 prediction, then the price line of the day after. Hook, promise and title end by 0:30; every title\'s promise (didn\'t crash, the prediction, the mill, a trillion dollars) is seen or said before 0:45.',
      'THE ANSWER IS PLANTED IN ORDER: businesses that pay their owner (pivot), float (float), time (time), a finished hand-over (exit). The close names them and nothing new.',
      'HONEST ABOUT THE MARKET: the stock fell 5.1% when he said he would retire, and his own reason for the 2017 prediction was a break-up. Both are said.',
      'THE LOOK: the creator\'s five reference sheets, built as a paper world with depth. No look is written yet; it is written while staging.',
      'READS WITH THE SOUND OFF: every figure is a tag, every mechanism shows its state (the empty tray, the level that holds, the size of the ball).',
      'QUESTIONS are rhetorical and answered at once; nothing asks the viewer to guess.',
      'DO NOT STAGE all of it at once: pilot the-prediction and the mill chapter, review, then one chapter at a time.',
    ],
    facts: FACTS,
    leaveOut: ['His politics and his views on taxes', 'Individual stock picks beyond the four named', 'Salomon Brothers, the 2008 deals', 'His private life', 'Advice on what to buy'],
    check: { question: 'The stock fell 5% when he said he would retire and rose 0.39% the day after he died. What had changed in between, and what had not?' },
  },
  voice: VOICE,
};
if (FACTS.length > 20) throw new Error(`the brief holds at most 20 facts, this has ${FACTS.length}`);
for (const s of built.scenes) { const seen = new Set(s.beats.map(b => b[2].part)); for (const p of s.narration) if (!seen.has(p.id)) throw new Error(`${s.id}: ${p.id} has no picture`); }

// the creator's five reference sheets, as the board's own assets
function assets() {
  const dir = path.join(ROOT, 'scenes/assets', ID); mkdirSync(dir, { recursive: true });
  const WHAT = ['the opening: headlines and the date, the flat BRK.B line, Omaha footage beside a map, the cigar butt', 'the mill and 12.5¢, the "dumbest stock" clip beside its quote, Buffett and Munger, cheap & dying against wonderful & fairly priced', 'float: policyholders and premiums, the clip beside the float pool, the branching pipe, free capital to invest', 'time: the 1985 clip and the 10-K stack, the noise and the calm, the flat early curve, 99% after age 50', 'the exit: the 2025–2026 timeline, the hand-over, the wealth pool and four columns, "just a teacher"'];
  return WHAT.map((what, i) => {
    const id = `ref-sheet-${i + 1}`, file = path.join(dir, `${id}.png`), src = `scenes/assets/${ID}/${id}.png`;
    if (!existsSync(file)) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(ROOT, `docs/buffett/refs/sheet-${i + 1}.webp`), file]);
    const png = readFileSync(file), at = Date.now();
    return { id, name: `Reference sheet ${i + 1}`, kind: 'illustration', description: `The creator's reference sheet ${i + 1} (2026-12-03), four panels: ${what}. The look to match; its lettering and faces are generated and are not to be copied.`, scenes: [], format: 'png', query: `Reference sheet ${i + 1}`, status: 'accepted', by: 'creator', at,
      file: { src, mime: 'image/png', width: png.readUInt32BE(16), height: png.readUInt32BE(20), bytes: statSync(file).size, how: 'upload', at } };
  });
}

const tick = s => s.replace(/\|/g, '\\|');
function sheet() {
  const out = [`# ${doc.title}: the script against its pictures`, '', `Written by \`node scripts/buffett-board.mjs --sheet\` from the board's source; change the source, not this file. ${doc.scenes.length} scenes, ${built.words} narrated words, about ${mm(doc.duration)} with ${doc.scenes.flatMap(s => s.narration).filter(p => p.pause?.startsWith('CLIP')).length} clips of his own voice. Times are estimates until it is voiced.`, ''];
  let chapter = '';
  doc.scenes.forEach((s, i) => {
    if (s.chapter !== chapter) { chapter = s.chapter; out.push(`## ${CHAPTERS.find(c => c[0] === chapter)[1]}`, ''); }
    out.push(`### ${i + 1} · ${s.title} · ${mm(s.start)}–${mm(s.end)}`, '', s.purpose, '', '| Line | Words | Picture |', '|---|---|---|');
    for (const p of s.narration) {
      const seen = s.beats.filter(b => b[2].part === p.id).map(b => b[1].replace(/^On "([^"]+)": /, (_, w) => `*${w}:* `)).join(' ');
      out.push(`| ${p.id} | ${tick(p.say ?? `*(${p.seconds} s)* ${p.pause}`)} | ${tick(seen)} |`);
    }
    out.push('', `On screen: ${s.onScreen.map(x => `\`${x}\``).join(' · ')}.`, '');
  });
  writeFileSync(path.join(ROOT, 'docs/buffett/script.md'), `${out.join('\n')}\n`);
  console.log(`docs/buffett/script.md written: ${doc.scenes.length} scenes, ${built.words} words, ${mm(doc.duration)}`);
}

const narrated = d => d.scenes.flatMap(s => s.narration.map(n => [s.id, n.id, n.say ?? `(pause ${n.seconds})`]));
async function write() {
  const file = path.join(ROOT, 'storyboards', `${ID}.json`), kept = path.join(ROOT, 'scripts/buffett/written.json');
  let next = { ...doc, assets: assets() }, was = null;
  if (existsSync(file)) {
    was = readFileSync(file, 'utf8');
    const cur = JSON.parse(was), last = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : [];
    const touched = cur.scenes.some(s => s.voiceTiming) ? 'voiced' : cur.sequence?.notes?.length ? 'commented on' : cur.looks2d?.length || cur.stills ? 'a look tried' : cur.review ? 'reviewed' : JSON.stringify(narrated(cur)) !== JSON.stringify(last) ? 'its narration edited in the app' : '';
    if (touched && !process.argv.includes('--force')) { console.log(`\n${ID} is left alone: ${touched}.`); return; }
    next = { ...next, ...(cur.voice && { voice: cur.voice }), ...(cur.youtube && { youtube: cur.youtube }), ...(cur.assets && { assets: cur.assets }), ...(cur.assetFolders && { assetFolders: cur.assetFolders }) };
  }
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`); renameSync(tmp, file);
  const res = await fetch(`${API}/api/storyboards/${ID}`), body = await res.json().catch(() => ({}));
  if (!res.ok) { if (was) writeFileSync(file, was); throw new Error(`${ID} does not pass the app's check${was ? ' (the board is as it was)' : ''}: ${body.error ?? res.status}`); }
  mkdirSync(path.dirname(kept), { recursive: true }); writeFileSync(kept, `${JSON.stringify(narrated(doc), null, 1)}\n`);
  console.log(`\nWritten ${ID}: ${body.scenes.length} scenes, ${mm(body.duration)}.`);
}

if (process.argv.includes('--sheet')) sheet();
else {
  let chapter = '';
  for (const s of built.scenes) {
    if (s.chapter !== chapter) { chapter = s.chapter; console.log(`\n${mm(s.start)}  ${CHAPTERS.find(c => c[0] === chapter)[1].toUpperCase()}`); }
    console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(0).padStart(3)} s  ${s.id}`);
  }
  console.log(`\n${built.scenes.length} scenes · ${built.words} words · ${mm(built.duration)}`);
  if (!process.argv.includes('--dry')) await write();
}
