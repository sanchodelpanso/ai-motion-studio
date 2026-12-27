// Hero pairs for the film (review 2026-12-13: no model-written thoughts; follow a few crowd-run pairs and put their
// real balance sheet on plates beside the house). Each hero is the pair at the median outcome of its story, picked by
// rule from the finished run and re-run with the crowd rules, so every number on a plate is the run's own.
// Writes pack/heroes.json: monthly home value, mortgage owed, savings, net worth, state and brightness for both twins.
import fs from 'node:fs';
import path from 'node:path';
import { metroFutures, pairInputs } from './stage2.mjs';
import { simulateLives } from './ledger.mjs';
import { pickCast } from './cast.mjs';

const lost = x => x.b.flags.saleReason === 'cash' || x.b.flags.foreclosure;
export const HEROES = [
  { key: 'detroit-2006', label: 'Detroit, bought in 2006, lost the house', at: 10,
    of: x => x.q.metro === 'detroit' && x.q.mode === 'cohort' && x.q.startYear === 2006,
    pick: x => x.q.metro === 'detroit' && x.q.mode === 'cohort' && x.q.startYear === 2006 && lost(x) },
  { key: 'sf-2012', label: 'San Francisco, bought in 2012, never sold', at: 10,
    of: x => x.q.metro === 'sf' && x.q.mode === 'cohort' && x.q.startYear === 2012,
    pick: x => x.q.metro === 'sf' && x.q.mode === 'cohort' && x.q.startYear === 2012 && !x.b.flags.forcedSale },
  // cut 3 (beats-v3.md): the rewind. The Detroit pair that started in March 2012, the month of the opening pair six
  // years on, at the median of those that never sold (the same story as sf-2012).
  { key: 'detroit-2012', label: 'Detroit, bought in March 2012, never sold', at: 10,
    of: x => x.q.metro === 'detroit' && x.q.mode === 'cohort' && x.q.startDate === '2012-03',
    pick: x => x.q.metro === 'detroit' && x.q.mode === 'cohort' && x.q.startDate === '2012-03' && !x.b.flags.forcedSale },
  { key: 'dallas-today', label: 'Dallas, buying today: ahead at year 10, behind at year 30', at: 30,
    of: x => x.q.metro === 'dallas' && x.q.mode === 'today',
    pick: x => x.q.metro === 'dallas' && x.q.mode === 'today' && x.b.nwAt[10] > x.r.nwAt[10] && x.b.nwAt[30] < x.r.nwAt[30] },
];

export function writeHeroes(dir, p) {
  const hhFile = JSON.parse(fs.readFileSync(path.join(dir, 'households.json'), 'utf8'));
  const picks = pickCast(hhFile, HEROES.map(h => ({ ...h, key: h.key }))), caches = {}, round = a => Array.from(a, v => Math.round(v));
  const heroes = picks.map(c => {
    caches[c.metro] ??= metroFutures(c.metro, p);
    const inp = pairInputs(p, c.metro, c.pairId, caches[c.metro]), res = simulateLives(inp.f, inp.pp, inp.life, inp.traits), f = inp.f;
    const bright = (nw, s, t) => { if (s === 0) return 0; const r = nw / f.cpiRel[t] / res.S0; return r <= 0 ? 1 : Math.max(1, Math.min(255, Math.round(255 * (Math.log2(r) - p.brightLogMin) / (p.brightLogMax - p.brightLogMin)))); };
    const side = hh => ({ netWorth: round(hh.nw), homeValue: round(hh.value), owed: round(hh.owed), savings: round(hh.portS), state: Array.from(hh.state), bright: Array.from(hh.nw, (v, t) => bright(v, hh.state[t], t)), events: hh.events, flags: hh.flags });
    return { key: c.story, label: c.label, pairId: c.pairId, metro: c.metro, mode: c.mode, startDate: c.startDate, groupSize: c.groupSize, of: c.of, horizon: f.H,
      price0: Math.round(f.P0), rent0: Math.round(f.R0), ratePct: +f.ratePct.toFixed(2), startSavings: Math.round(res.S0), income0: Math.round(res.I0),
      dates: Array.from(f.src, j => inp.h.dates[j]), datesAreHistory: c.mode === 'cohort', cpiRel: Array.from(f.cpiRel, v => +v.toFixed(4)),
      lot: { buy: c.buy.lot, rent: c.rent.lot }, jobLossSpells: inp.life.spells, buy: side(res.buyer), rent: side(res.renter) };
  });
  const out = path.join(dir, 'pack'); fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, 'heroes.json');
  fs.writeFileSync(file, JSON.stringify({ note: 'Crowd-rule pairs at the median of their story. Dollars are nominal (the month\'s own dollars); dates are real history for exact-history pairs, and the drawn history month for buying-today pairs (show "year N" there, not the date). groupSize of "of": how many pairs of that city and start fit the story.', stateCodes: { 0: 'dark', 1: 'owner', 2: 'renter', 4: 'buyer renting between homes' }, heroes }));
  return { size: fs.statSync(file).size, heroes };
}
