// Episode 1, script v3: the board's scenes rebuilt from docs/statistics-for-finance/ep1/v3/script.md (one scene per "### N · id",
// one line per "| pNNNN |" row; "*pause S s*" rows are silent holds) and imported as a new cut (PUT keeps production state).
//   node scripts/sff1/v3-board.mjs          dry run: what would change
//   node scripts/sff1/v3-board.mjs apply    import it
import { readFileSync } from 'node:fs';
const API = 'http://127.0.0.1:5845', BOARD = 'sff-1-is-the-stock-market-random';
const md = readFileSync(new URL('../../docs/statistics-for-finance/ep1/v3/script.md', import.meta.url), 'utf8');

const KEEP = {
  'guess': ['The coin is 20 flips a day of ±0.2% (sigma 0.89%), the same coin as scenes 4 and 10', 'The market chart is a real 100-day Dow stretch of ordinary sigma, unlabelled until the answer', '−22.6%, from 2,246.74 to 1,738.74', 'The sphere rolls on the floor in front of the title, never on or across it'],
  'daily-returns': ['Malkiel\'s chartist is reported, not quoted; the BUY stamp is deep ink, nothing crimson', 'Real 1977–1987 Dow span (820.34 to 2,246.74)', 'Two loupes scaled in percent of the index level, so 20 points is visibly 2.5 times taller at 800 than at 2,000, with the sound off', '1,000 → 1,010 on a slip (made-up prices never sit on the real path)'],
  'coin-pile': ['Show one flip = two places before summing 20 flips a day, so both piles are daily', 'Coin days are 20 flips of ±0.2% (sigma 0.89%) on the Dow\'s own axis and half-percent bins', 'CENTRAL LIMIT THEOREM and NORMAL DISTRIBUTION on screen only, never spoken', 'INDEPENDENT is shown large once and cleared; it returns only in fat-tails'],
  'bell-curve': ['Percent ticks and a separate row of sigma ticks', 'Two-sided waits on screen: once a month, 1.5 years, 63 years, 7,000 years, 2 million years (spoken: 1σ and 3σ only)', 'A loupe on the LEFT foot (−4σ), toward the crash'],
  'the-edges': ['Counts are the Dow\'s own, 17 Oct 1977 – 16 Oct 1987: beyond 3σ 20 days (bell 6.8), beyond 4σ 8 (bell 0.16), beyond 5σ 3; within ±1σ 1,846 (bell 1,726)', 'Tail days are counted as dots at their exact returns, never as whole columns'],
  'fat-tails': ['Within ±1σ 1,846 days against the bell\'s 1,726', 'The Dow\'s own 60-day sigma, 0.51% … 1.67%, against the fixed 0.92%', '7σ wait stays 1.5 billion years; a 7% fall is 7.65σ; nine falls of 7% or more since 19 Oct 1987, counted from the Dow\'s closes to 27 Nov 2026', '"Since that Monday", not "since that October"'],
  'the-answer': ['Unbranded GLOBAL EQUITY FUND', 'Annualized volatility 15.8% bridged to ≈ 1.0% a day', 'The coin\'s worst day is computed from its ten years of coin days (−3.2%)', 'Blind spot: assumes the bell'],
};
const META = {
  'guess': { title: 'Which one is the market?', short: 'Guess the market', category: 'hook', chapter: 'hook', purpose: 'Hook: the viewer picks which of two 100-day charts is the Dow and which a coin; the coin idea is testable; one Monday will test it. Title by about 30 s.' },
  'daily-returns': { title: 'One day, one number', short: 'Daily returns', category: 'mechanism', chapter: 'mechanism', purpose: 'Malkiel\'s chartist; a fair comparison needs percentages, not prices: the daily return; ten years of the Dow become 2,528 numbers.' },
  'histogram': { title: 'Stop reading them in order', short: 'The histogram', category: 'mechanism', chapter: 'mechanism', purpose: 'The days fall into half-percent bins after the viewer guesses the shape; the pile: a tall middle, thin edges; the average day +0.04%.' },
  'coin-pile': { title: 'The same shape. Why?', short: 'The coin\'s pile', category: 'mechanism', chapter: 'mechanism', purpose: 'Coin days of 20 small pushes pile into the same shape; sums of many small independent pushes come out close to a bell; plant: independent; the bell needs a middle and a width.' },
  'standard-deviation': { title: 'How wide is a pile?', short: 'Standard deviation', category: 'formula', chapter: 'mechanism', purpose: 'The viewer invents the width: distances cancel to zero, squares fix it; sigma = 2% on five days; the Dow 0.92%, the coin 0.89%.' },
  'bell-curve': { title: 'The coin model', short: 'The bell curve', category: 'mechanism', chapter: 'mechanism', purpose: 'The Dow\'s bell from mu and sigma fits at first glance; sigma as a ruler of how often: 1σ two days in three, 3σ once in 1.5 years; the tails fall away fast; the standard model, to be tested.' },
  'the-edges': { title: 'Before I count them', short: 'The test', category: 'twist', chapter: 'twist', purpose: 'The test: beyond 3σ the bell expects ~7, the viewer guesses, the market had 20; 4σ: 8 where most decades have none; 5σ: 3, the last the Friday before the crash.' },
  'off-the-ruler': { title: 'Off the ruler', short: '19 October 1987', category: 'twist', chapter: 'twist', purpose: 'Monday 19 Oct 1987 on the same ruler: −22.6%, more than 24 sigma; 7σ a billion and a half years, 20σ 89 digits of days against the universe\'s 13; impossible; no day has come close.' },
  'fat-tails': { title: 'Where the reasoning broke', short: 'Fat tails', category: 'twist', chapter: 'twist', purpose: 'The pile warned us: taller middle, thinner shoulders, fatter edges (fat tails); the assumption that broke: independent pushes; people sell because others sell; wild days come in bunches; nine more 7% falls.' },
  'the-answer': { title: 'Random, but not a coin', short: 'The answer', category: 'close', chapter: 'close', purpose: 'Day to day a coin can pass for the market; over ten years the coin\'s worst day is −3%, the market\'s −22.6%; volatility on a fact sheet is sigma, with its blind spot; a coin has no October 1987 in it.' },
};

// parse the script
const scenes = []; let cur = null;
for (const line of md.split('\n')) {
  const h = line.match(/^### (\d+) · ([a-z0-9-]+)/); if (h) { cur = { id: h[2], rows: [] }; scenes.push(cur); continue; }
  const r = line.match(/^\| (p\d{4}) \| (.*?) \|(.*)\|\s*$/); if (!r || !cur) continue; r[3] = r[3].trim();
  const pause = r[2].match(/^\*pause ([\d.]+) s\*$/);
  cur.rows.push(pause ? { id: r[1], pause: r[3] || 'A silent hold: the picture does the work.', seconds: +pause[1] } : { id: r[1], say: r[2].trim(), picture: r[3].trim() });
}
if (scenes.length !== 10) throw new Error(`expected 10 scenes, got ${scenes.length}`);

const call = async (p, method = 'GET', body) => { const r = await fetch(API + p, { method, headers: { 'content-type': 'application/json', origin: API }, ...(body !== undefined && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${method} ${p}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t); };
const doc = await call(`/api/storyboards/${BOARD}`);
const words = s => s.rows.filter(r => r.say).reduce((n, r) => n + r.say.split(/\s+/).filter(Boolean).length, 0) / 2.8 + s.rows.filter(r => r.pause).reduce((n, r) => n + r.seconds, 0);
let t = 0;
const next = scenes.map((s, i) => {
  const m = META[s.id]; if (!m) throw new Error(`no meta for ${s.id}`);
  const old = doc.scenes.find(o => o.id === s.id), len = +words(s).toFixed(2), start = +t.toFixed(3); t += len;
  return {
    id: s.id, title: m.title, short: m.short, start, end: +t.toFixed(3), category: m.category, chapter: m.chapter,
    camera: { shot: 'Straight on the sunlit alabaster ground (obsidian only for "the model breaks").', angle: 'Flat, straight on', move: 'Creeps in slowly; holds where the picture explains.', transition: i === 0 ? 'Opens on the two charts.' : 'Carries the previous scene\'s end state; no hard cut.' },
    narration: s.rows.map(r => r.say ? { id: r.id, say: r.say } : { id: r.id, pause: r.pause, seconds: r.seconds }),
    purpose: m.purpose,
    visuals: s.rows.filter(r => r.say && r.picture).map(r => `On "${r.say.split(/\s+/).slice(0, 4).join(' ')}…": ${r.picture}`),
    motion: [], onScreen: [], keep: KEEP[s.id] ?? old?.keep ?? [],
    composition: 'One subject at the centre, largest; earlier objects cleared or stepped back.',
    link: i < 9 ? `Hands its end state to ${scenes[i + 1].id}.` : 'Ends the episode.',
    thumb: old?.thumb ?? .45,
  };
});
const out = { ...doc, scenes: next, duration: +t.toFixed(3) };
delete out.review;
console.log(next.map(s => `${s.id.padEnd(20)} ${s.narration.length} lines  ~${(s.end - s.start).toFixed(0)} s  ${s.narration.map(n => n.id + (n.pause ? '(' + n.seconds + 's)' : '')).join(' ')}`).join('\n'));
console.log(`total ~${t.toFixed(0)} s; removed: ${doc.scenes.filter(o => !next.some(n => n.id === o.id)).map(o => o.id).join(', ') || 'none'}`);
if (process.argv[2] === 'apply') { const r = await call(`/api/storyboards/${BOARD}`, 'PUT', out); console.log('imported:', JSON.stringify(r).slice(0, 300)); }
