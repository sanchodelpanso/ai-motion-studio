// SC 01 (guess@sff), the creator's five timeline notes of 2026-11-30, carried out on the board-owned take:
//   1 the question marks stand under their charts (they were pale, behind the price lines)
//   2 HEADS · UP / TAILS · DOWN are gone: a green arrow up on "heads", a red arrow down on "tails", beside the coin
//   3 the caption under the heading is gone (the voice says it)
//   4 the odds slip's type has a hierarchy: small caps title, a small label and one large figure per fall
//   5 THE ANSWER tag on the market's card is gone (the voice says "the one on the right", the card marks it)
// The drawing is in the take's own files (takes/guess@sff/twocharts.js, coin.js, coinodds.js); this patches the take's nodes,
// channels and clips to match. Safe to run again.
//   node --import tsx scripts/sff1/guess-notes.mjs
import path from 'node:path';
import { BOARD, ROOT } from './kit.mjs';
import { readGraph, writeGraph } from '../../tools/motion/project-files.ts';

const API = process.env.API ?? 'http://127.0.0.1:5845', KEY = 'guess@sff', DIR = path.join(ROOT, 'storyboards/motion');
const motion = readGraph(DIR, BOARD), g = motion.sequences[KEY];
const clip = id => g.clips.find(c => c.id === id);
// 2: the two labels' keys become the coin's arrows
for (const [from, ch, id] of [['heads-in-k5', 'up', 'coin-up'], ['tails-in-k6', 'down', 'coin-down']]) {
  const c = clip(from); if (!c) { if (!clip(id)) throw new Error(`neither ${from} nor ${id} in the take`); continue; }
  g.clips.push({ ...c, id, target: 'coin', channel: ch });
}
g.clips = g.clips.filter(c => !['heads', 'tails'].includes(c.target));
g.instances = g.instances.filter(i => !['heads', 'tails'].includes(i.id));
const coin = g.components.coin;
coin.channels.up = { kind: 'progress', default: 0, about: 'a green card arrow pointing up beside the coin: heads, the price ticks up' };
coin.channels.down = { kind: 'progress', default: 0, about: 'a red card arrow pointing down beside it: tails, the price ticks down' };
coin.about = String(coin.about).replace(/ Beside it[^]*$/, '') + ' Beside it, on its channels, a green arrow up (heads) and a red arrow down (tails).';
const inst = id => g.instances.find(i => i.id === id);
inst('coin').at.x = 700;   // the coin and its two arrows together sit over the middle of the frame
inst('monday').params = { ...inst('monday').params, w: 700 };   // the Monday card as wide as the market's card over it
inst('coin').about = 'The nickel coin above the charts, turning over as it is tossed: heads on "heads" with a green arrow up beside it, tails on "tails" with a red arrow down. No words.';
inst('charts').about = 'On the sunlit page: two unlabelled 100-day price lines in the same ink; WHICH ONE IS THE MARKET? over them and a question mark under each chart; on the answer the market\'s chart is lifted onto a card and both are named: Coin, 20 flips a day · heads up, tails down (left); Market, The Dow · 100 ordinary days (right). The coin\'s line laid dashed over the market\'s while the voice wonders. The block stands in the middle of the frame until "testable claim", then glides up so the two slips land under it.';
inst('odds').about = 'What a coin day predicts, exactly, on a slip under the coin\'s chart: A COIN DAY PREDICTS in small caps, then three falls side by side, each a small label (DOWN 1% OR MORE) over one large figure (1 in 8 days, 1 in 48, 1 in 5,000).';
g.components.coinodds.about = 'A card 640 × 190 drawn about its centre: A COIN DAY PREDICTS in small caps, then three columns computed exactly for twenty flips of ±0.2%, each a small caps label over one large figure: DOWN 1% OR MORE · 1 in 8 days; DOWN 2% OR MORE · 1 in 48 days; DOWN 3% OR MORE · 1 in 5,000 days.';
g.components.coinodds.channels.rows.about = 'how many of the three columns are shown';
g.components.twocharts.channels.ask.about = 'a large question mark under each chart, until the names come';
g.made = { ...g.made, at: Date.now(), notes: `${String(g.made?.notes ?? '').replace(/ The creator's five notes.*$/, '')} The creator's five notes of 2026-11-30 carried out (scripts/sff1/guess-notes.mjs).` };
writeGraph(DIR, BOARD, motion);
const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/play`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ scene: 'guess', key: KEY }) });
console.log(`${KEY}: ${g.instances.length} nodes · ${g.clips.length} clips; plays: ${r.status}`);
