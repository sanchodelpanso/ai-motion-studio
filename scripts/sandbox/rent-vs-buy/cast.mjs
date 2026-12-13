#!/usr/bin/env node
// Stage 5: the cast (sim-plan §10, cut to five pairs after the audit of 2026-12-13). Five pairs are picked from the
// stage 4 crowd by rule, each the typical member of its story. Their world, life events and starting traits stay
// fixed; only their decisions at a few turning points are remade by a local language model, which also writes the
// one-line thought shown on screen. Every prompt and reply goes to cast.json; --cast replay reads the decisions back
// and calls no model. The cast never enters the headline numbers: each member is reported beside its rule-driven self.
//
//   node scripts/sandbox/rent-vs-buy/cast.mjs [--seed N] [--cast live|replay] [--model rvb-llama3-8b]
//   (also: run.mjs --stage 5)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { values } from './params.mjs';
import { metroFutures, pairInputs } from './stage2.mjs';
import { simulateLives } from './ledger.mjs';
import { rules } from './decide.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const OLLAMA = 'http://127.0.0.1:11434';
const MAX_ASKS = 10;              // decisions per household; beyond this the crowd rule decides (logged)
const CRASH = 0.2;                // drawdown that counts as a crash for the cast (same as the crowd's panic line)
const REFI_GAP = 0.75;            // rate drop that opens the refinance question (crowd: 1.0–1.4 points)

// ---------------------------------------------------------------------------------------------------------------
// Picking the cast: five stories, each the pair closest to its group's median outcome, so nobody is a cherry-pick.
// ---------------------------------------------------------------------------------------------------------------
export const STORIES = [
  { key: 'A', label: 'Detroit, bought in 2006, lost the house', at: 10,
    pick: x => x.q.metro === 'detroit' && x.q.mode === 'cohort' && x.q.startYear === 2006 && (x.b.flags.saleReason === 'cash' || x.b.flags.foreclosure) },
  { key: 'B', label: 'San Francisco, bought in 2012, never sold', at: 10,
    pick: x => x.q.metro === 'sf' && x.q.mode === 'cohort' && x.q.startYear === 2012 && !x.b.flags.forcedSale },
  { key: 'C', label: 'Dallas, buying today', at: 30,
    pick: x => x.q.metro === 'dallas' && x.q.mode === 'today' },
  { key: 'D', label: 'Dallas, never put a dollar in shares', at: 30,
    pick: x => x.q.metro === 'dallas' && x.q.mode === 'cohort' && x.b.traits.investShare === 0 && x.b.nwAt[30] != null && !x.b.flags.forcedSale },
  { key: 'E', label: 'San Francisco, refinanced and cashed out', at: 30,
    pick: x => x.q.metro === 'sf' && x.q.mode === 'cohort' && x.b.flags.refinances >= 2 && x.b.flags.cashOut > 0 && x.b.nwAt[30] != null },
];

export function pickCast(hhFile, stories = STORIES) {
  const H = new Map(hhFile.households.map(h => [h.id, h]));
  const all = hhFile.pairs.map(q => ({ q, b: H.get(`${q.id}-buy`), r: H.get(`${q.id}-rent`) }));
  return stories.map(st => {
    const xs = all.filter(st.pick).filter(x => x.b.nwAt[st.at] != null).map(x => ({ x, g: x.b.nwAt[st.at] - x.r.nwAt[st.at] })).sort((a, b) => a.g - b.g || (a.x.q.id < b.x.q.id ? -1 : 1));
    if (!xs.length) throw new Error(`story ${st.key}: no pair`);
    const m = xs[(xs.length - 1) >> 1].x;
    return { story: st.key, label: st.label, groupSize: xs.length, of: st.of ? all.filter(st.of).length : null, pairId: m.q.id, metro: m.q.metro, mode: m.q.mode, startDate: m.q.startDate, buy: m.b, rent: m.r };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Personas: two lines from the household's own data and its crowd traits. No names, no calendar dates (the model must
// not know what history comes next).
// ---------------------------------------------------------------------------------------------------------------
const CITY = { sf: 'a big coastal city with expensive homes', dallas: 'a large, fast-growing southern city', detroit: 'an old industrial city in the Midwest' };
function persona(c, tenure, tr) {
  const who = `You are a couple in your ${Math.floor(tr.startAge / 10) * 10}s living in ${CITY[c.metro]}, earning about $${Math.round(tr.income0 / 100) * 100} a month together.`;
  const how = tenure === 'buy'
    ? 'You have just bought a house with 20% down and a 30-year fixed mortgage.'
    : 'You have just signed a lease on a house and invested the money a down payment would have taken.';
  const d = [];
  d.push(tr.investShare === 0 ? 'You have never put money in the stock market and it makes you uneasy.'
    : tr.investShare < 0.3 ? 'You save a little when you remember to.'
    : tr.investShare < 0.7 ? 'You usually save about half of what is left over each month.'
    : 'You invest nearly everything left over, on autopilot.');
  if (tr.bufferMonths < 2) d.push('You keep very little cash on hand.'); else if (tr.bufferMonths > 4) d.push('You like a thick cash cushion.');
  if (tr.panic) d.push('Falling markets make you very nervous.');
  if (tenure === 'buy' && (tr.refiDrop === 'never' || tr.refiDrop === Infinity)) d.push('Paperwork puts you off; you rarely revisit your mortgage.');
  if (tenure === 'buy' && tr.cashOut) d.push('You think of home equity as money you can use.');
  return `${who} ${how}\n${d.join(' ')}`;
}

// ---------------------------------------------------------------------------------------------------------------
// The decider: the ledger's hooks (decide.mjs interface) for one pass. A decision already in the log is applied; the
// first one missing is reported as pending and the crowd rule stands in until it is filled.
// ---------------------------------------------------------------------------------------------------------------
const $ = x => `$${Math.round(x / 100) * 100}`;
const ACTIONS = {
  start: { actions: ['invest_all', 'invest_half', 'invest_little', 'invest_none'], amount: null },
  jobLoss: { actions: ['keep_investing', 'pause_investing'], amount: [0, 50], amountText: 'amount = how much you cut your other spending, in percent (0 to 50)' },
  crash: { actions: ['hold', 'sell_all'], amount: [6, 60], amountText: 'amount = if you sell, how many months you stay out of the market (6 to 60); if you hold, null' },
  refinance: { actions: ['refinance', 'wait'], amount: [0, null], amountText: 'amount = if you refinance, extra dollars to borrow against the house (0 up to the limit above); if you wait, null' },
  rebuy: { actions: ['buy_again', 'keep_renting'], amount: null },
};
const SHARE = { invest_all: 1, invest_half: 0.5, invest_little: 0.15, invest_none: 0 };

function makeDecider(log, w, p, onPending) {
  const side = hh => (hh.buyer ? 'buy' : 'rent');
  const ask = (hh, type, t, facts, rule) => {
    const key = `${side(hh)}:${type}:${t}`;
    hh.castAsks = (hh.castAsks ?? 0) + 1;
    if (hh.castAsks > MAX_ASKS) return { ...rule, source: 'rule-cap' };
    const d = log.get(key);
    if (d) return d.applied;
    onPending({ key, side: side(hh), type, t, facts });
    return { ...rule, source: 'pending' };
  };
  const sheet = (hh, s) => ({ income: s.I, cash: hh.cash, shares: hh.port, debt: hh.debt, arrears: hh.arrears, own: hh.own, value: s.value ?? 0, mortgage: hh.own ? hh.bal : 0, ratePct: hh.own ? hh.ratePct : null, earners: hh.earners });
  return {
    gap: (hh, s) => {
      if (hh.castShare == null) {
        const r = ask(hh, 'start', s.t, { ...sheet(hh, { I: s.I }), gap: s.gap }, { share: hh.traits.investShare });
        hh.castShare = r.share;
      }
      if (s.unemployed && hh.castPause) return { invest: 0 };
      return { invest: s.gap * hh.castShare };
    },
    jobLoss: (hh, s) => {
      hh.castSpells = (hh.castSpells ?? 0) + 1;
      if (hh.castSpells > 2) return { cut: hh.castCut };        // later spells repeat the last choice
      const r = ask(hh, 'jobLoss', s.t, { ...sheet(hh, s), cost: s.cost, lost: s.I / hh.earners, ui: p.uiReplacement * s.I / hh.earners, uiMonths: p.uiMonths }, { cut: p.consumptionCut, pause: false });
      hh.castCut = r.cut; hh.castPause = r.pause;
      return { cut: r.cut };
    },
    drawdown: (hh, s) => {
      if (s.drawdown === 0) hh.castEpisode = false;
      if (hh.castEpisode || hh.out || s.drawdown < CRASH || hh.port < s.I) return { sellAll: false };
      hh.castEpisode = true;
      const r = ask(hh, 'crash', s.t, { ...sheet(hh, s), drawdown: s.drawdown }, rules.drawdown(hh, s));
      return { sellAll: !!r.sellAll, stayOut: r.stayOut };
    },
    refinance: (hh, s) => {
      const rule = rules.refinance(hh, s, p);
      const open = hh.own && hh.bal > 0 && !s.unemployed && hh.remaining >= 60 && hh.bal / s.value <= p.refiMaxLtv && s.marketRate <= hh.ratePct - REFI_GAP;
      if (!open) return { refinance: false };
      if (hh.castRefiT != null && s.t - hh.castRefiT < 24 && s.marketRate > hh.castRefiRate - 0.5) return { refinance: false };
      hh.castRefiT = s.t; hh.castRefiRate = s.marketRate;
      const room = Math.max(0, p.cashOutLtv * s.value - hh.bal);
      const r = ask(hh, 'refinance', s.t, { ...sheet(hh, s), marketRate: s.marketRate, room, costPct: p.refiCostPct }, { refinance: rule.refinance, cashOut: null });
      return { refinance: !!r.refinance, cashOut: r.cashOut };
    },
    rebuy: (hh, s) => {
      if (hh.castRebuyT != null && s.t - hh.castRebuyT < 36) return false;
      hh.castRebuyT = s.t;
      const r = ask(hh, 'rebuy', s.t, { ...sheet(hh, { I: s.I, value: 0 }), price: s.price, down: s.down, closing: s.closing, marketRate: s.marketRate }, { rebuy: true });
      if (r.rebuy) hh.castRebuyT = null;
      return !!r.rebuy;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Prompts and replies
// ---------------------------------------------------------------------------------------------------------------
const SYSTEM = `You play one household in a simulation about renting versus buying a home. At each turning point you get the household's real money situation and choose one of the allowed actions, as this household plausibly would, given who they are.
Reply only with a JSON object: {"thought": "...", "action": "...", "amount": number or null}.
The thought is shown on screen: first person, one or two short sentences, at most 20 words, about how you feel about this moment and why you choose this. Make it specific to what just happened, not general.
In the thought: no numbers or digits, no names of people, companies, banks, funds, products, places or events, and no advice to anyone else.`;

function eventText(type, f) {
  const y = Math.floor((f.t - 1) / 12) + 1, m = ((f.t - 1) % 12) + 1;
  const lines = [`Time: year ${y}, month ${m} of the story.`, 'Your money this month:', `- income: ${$(f.income)} a month (${f.earners === 1 ? 'one earner' : 'two earners'})`];
  if (f.own) lines.push(`- home worth about ${$(f.value)}, mortgage owed ${$(f.mortgage)} at ${f.ratePct.toFixed(2)}%`);
  lines.push(`- cash savings: ${$(f.cash)}`, `- shares: ${$(f.shares)}`);
  if (f.debt > 50) lines.push(`- credit card debt: ${$(f.debt)}`);
  if (f.arrears > 50) lines.push(`- unpaid housing bills: ${$(f.arrears)}`);
  const ev = {
    start: () => `What happened: you have just moved in. After paying for housing, about ${$(f.gap)} a month is left in the budget you set aside for home and savings. Whatever you do not invest gets spent.\nChoose one action: invest_all (invest all of it in a stock index fund), invest_half, invest_little (about a sixth), invest_none (spend it).\namount: null`,
    jobLoss: () => `What happened: ${f.earners === 1 ? 'you lost your job' : 'one of you lost a job'}. Income drops by ${$(f.lost)} a month; unemployment pay of about ${$(f.ui)} a month lasts ${f.uiMonths} months. Housing costs ${$(f.cost)} a month.\nChoose one action: keep_investing (keep investing whatever is left over), pause_investing (stop investing until the job comes back).\n${ACTIONS.jobLoss.amountText}`,
    crash: () => `What happened: the stock market has crashed. Your shares are ${Math.round(f.drawdown * 100)}% below their peak and nobody knows when they will recover.\nChoose one action: hold (keep the shares), sell_all (sell everything and keep it in cash for a while).\n${ACTIONS.crash.amountText}`,
    refinance: () => `What happened: mortgage rates have fallen to ${f.marketRate.toFixed(2)}%, below your ${f.ratePct.toFixed(2)}%. Refinancing costs about ${(f.costPct * 100).toFixed(1)}% of the loan. You could also borrow up to ${$(f.room)} extra against the house.\nChoose one action: refinance, wait.\n${ACTIONS.refinance.amountText}`,
    rebuy: () => `What happened: you sold your house when you had to move (or split up), and you are renting for now. You now have enough saved to buy a home like your old one: price ${$(f.price)}, down payment ${$(f.down)} plus ${$(f.closing)} in fees, mortgage rate ${f.marketRate.toFixed(2)}%.\nChoose one action: buy_again (buy that home now), keep_renting (stay a renter and keep the savings invested).\namount: null`,
  }[type]();
  return `${lines.join('\n')}\n${ev}`;
}

const BANNED = /\b(you should|you must|i recommend|my advice|everyone should|s&p|dow|nasdaq|vanguard|fidelity|schwab|robinhood|zillow|redfin|fannie|freddie|fed|lehman|covid|bitcoin)\b/i;
function validate(type, raw, f) {
  let o; try { o = JSON.parse(raw); } catch { return { error: 'not JSON' }; }
  const spec = ACTIONS[type];
  if (!spec.actions.includes(o.action)) return { error: `action must be one of ${spec.actions.join(', ')}` };
  const th = typeof o.thought === 'string' ? o.thought.trim() : '';
  const words = th.split(/\s+/).filter(Boolean).length;
  if (words < 3 || words > 32) return { error: 'thought must be 3 to 30 words' };
  if (/\d/.test(th)) return { error: 'no digits in the thought' };
  if (BANNED.test(th)) return { error: 'no advice and no names in the thought' };
  const caps = th.split(/(?<=[.!?])\s+/).flatMap(s => s.split(/\s+/).slice(1)).map(wd => wd.replace(/[^A-Za-z']/g, '')).filter(wd => /^[A-Z][a-z]/.test(wd) && !/^I('|$)/.test(wd));
  if (caps.length) return { error: `no names in the thought (${caps.join(' ')})` };
  if (th.split(/[.!?]+/).filter(s => s.trim()).length > 2) return { error: 'one or two sentences' };
  let amount = o.amount == null || o.amount === '' ? null : Number(o.amount);
  if (amount != null && !Number.isFinite(amount)) return { error: 'amount must be a number or null' };
  let clamped = false;
  if (spec.amount && amount != null) {
    const [lo, hi0] = spec.amount, hi = hi0 ?? f.room, c = Math.min(hi, Math.max(lo, amount));
    if (c !== amount) { clamped = amount; amount = c; }       // out of range: kept at the nearest allowed value, logged
  }
  return { thought: th, action: o.action, amount, clamped };
}

function apply(type, v) {
  switch (type) {
    case 'start': return { share: SHARE[v.action] };
    case 'jobLoss': return { cut: (v.amount ?? 20) / 100, pause: v.action === 'pause_investing' };
    case 'crash': return v.action === 'sell_all' ? { sellAll: true, stayOut: Math.round(v.amount ?? 12) } : { sellAll: false };
    case 'refinance': return v.action === 'refinance' ? { refinance: true, cashOut: v.amount ?? 0 } : { refinance: false };
    case 'rebuy': return { rebuy: v.action === 'buy_again' };
  }
}

async function chat(model, messages, type) {
  const schema = { type: 'object', properties: { thought: { type: 'string' }, action: { type: 'string', enum: ACTIONS[type].actions }, amount: { type: ['number', 'null'] } }, required: ['thought', 'action', 'amount'] };
  const res = await fetch(`${OLLAMA}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, format: schema, stream: false, options: { temperature: 0, seed: 20261213, num_predict: 320, num_ctx: 4096 } }) });
  const j = await res.json(); if (j.error) throw new Error(j.error);
  return j.message.content;
}

const recall = d => {
  const y = Math.floor((d.month - 1) / 12) + 1;
  if (d.fallback) return null;
  const what = { start: { invest_all: 'decided to invest all of the monthly surplus', invest_half: 'decided to invest half of the monthly surplus', invest_little: 'decided to invest a little of the monthly surplus', invest_none: 'decided to spend the monthly surplus' }[d.action],
    jobLoss: `lost a job; ${d.action === 'pause_investing' ? 'paused investing' : 'kept investing'} and cut other spending by ${Math.round(d.amount ?? 20)}%`,
    crash: d.action === 'sell_all' ? `sold all shares in a crash and stayed out ${Math.round(d.amount ?? 12)} months` : 'held the shares through a crash',
    refinance: d.action === 'refinance' ? `refinanced${d.amount ? `, borrowing ${$(d.amount)} extra` : ''}` : 'did not refinance when rates fell',
    rebuy: d.action === 'buy_again' ? 'bought a home again after moving' : 'kept renting after moving' }[d.type];
  return `- year ${y}: you ${what}`;
};

async function decide(model, personaText, pend, earlier = []) {
  const past = earlier.map(recall).filter(Boolean).slice(-5);
  const user = `Who you are:\n${personaText}\n\n${past.length ? `Your earlier choices:\n${past.join('\n')}\n\n` : ''}${eventText(pend.type, pend.facts)}`;
  const messages = [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }];
  const tries = [];
  for (let k = 0; k < 2; k++) {
    const raw = await chat(model, messages, pend.type);
    const v = validate(pend.type, raw, pend.facts); tries.push({ raw, error: v.error ?? null });
    if (!v.error) return { prompt: { system: SYSTEM, user }, tries, thought: v.thought, action: v.action, amount: v.amount, clamped: v.clamped, applied: { ...apply(pend.type, v), source: 'model' }, fallback: false };
    messages.push({ role: 'assistant', content: raw }, { role: 'user', content: `That reply broke a rule: ${v.error}. Reply again with the JSON only.` });
  }
  return { prompt: { system: SYSTEM, user }, tries, thought: null, action: null, amount: null, applied: null, fallback: true };
}

// ---------------------------------------------------------------------------------------------------------------
// Running one household pair to the end, asking as it goes
// ---------------------------------------------------------------------------------------------------------------
function ruleFor(type, hh, facts, p) {
  // What the crowd rule would have done at this point (used for fallbacks and the comparison).
  switch (type) {
    case 'start': return { share: hh.traits.investShare };
    case 'jobLoss': return { cut: p.consumptionCut, pause: false };
    case 'crash': return { sellAll: false };
    case 'refinance': return { refinance: facts.marketRate <= facts.ratePct - hh.traits.refiDrop, cashOut: null };
    case 'rebuy': return { rebuy: true };
  }
}

async function runPair(c, inp, p, mode, model, oldLog) {
  const { f, life, traits, pp } = inp;
  const log = new Map(), entries = [];
  const persona_ = { buy: persona(c, 'buy', c.buy.traits), rent: persona(c, 'rent', c.rent.traits) };
  const replayed = mode === 'replay' ? new Map(oldLog.map(d => [d.key, d])) : null;
  for (let pass = 0; pass < 200; pass++) {
    let pending = null;
    const D = makeDecider(log, f, pp, x => { if (!pending) pending = x; });
    const res = simulateLives(f, pp, life, traits, D);
    if (!pending) return { res, entries, persona: persona_ };
    let d;
    if (replayed) { d = replayed.get(pending.key); if (!d) throw new Error(`replay: no decision ${pending.key} for ${c.pairId}`); }
    else {
      d = await decide(model, persona_[pending.side], pending, entries.filter(e => e.side === pending.side));
      d = { key: pending.key, side: pending.side, type: pending.type, month: pending.t, facts: pending.facts, ...d };
      if (d.fallback) d.applied = { ...ruleFor(pending.type, { traits }, pending.facts, pp), source: 'rule-fallback' };
      process.stdout.write(`  ${c.story} ${pending.side} ${pending.type} m${pending.t}: ${d.action ?? 'FALLBACK'}${d.amount != null ? ` ${Math.round(d.amount)}` : ''} — ${d.thought ?? ''}\n`);
    }
    log.set(pending.key, d); entries.push(d);
  }
  throw new Error('too many passes');
}

const sha = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const round = a => Array.from(a, v => Math.round(v));

export async function runCast({ seed, castMode = 'live', model = 'rvb-llama3-8b' } = {}) {
  const p = values({ stage: 4, ...(seed ? { seed } : {}) });
  const fromDir = path.join(repo, 'renders/sandbox/rent-vs-buy', `stage4-seed${p.seed}`);
  const outDir = path.join(repo, 'renders/sandbox/rent-vs-buy', `stage5-seed${p.seed}`);
  fs.mkdirSync(outDir, { recursive: true });
  const castPath = path.join(outDir, 'cast.json');
  const old = castMode === 'replay' ? JSON.parse(fs.readFileSync(castPath, 'utf8')) : null;
  const hhFile = JSON.parse(fs.readFileSync(path.join(fromDir, 'households.json'), 'utf8'));
  const cast = pickCast(hhFile);
  let modelInfo = old?.model ?? null;
  if (castMode === 'live') {
    const tags = await (await fetch(`${OLLAMA}/api/tags`)).json(), m = tags.models.find(x => x.name.startsWith(model));
    if (!m) throw new Error(`model ${model} not in Ollama`);
    modelInfo = { name: m.name, digest: m.digest, family: m.details?.family ?? 'llama', parameterSize: m.details?.parameter_size || '8B', quantization: m.details?.quantization_level, temperature: 0, seed: 20261213, source: 'meta-llama/Meta-Llama-3-8B-Instruct (local Hugging Face cache) imported into Ollama, int4' };
  }
  const caches = {}, out = [];
  for (const c of cast) {
    caches[c.metro] ??= metroFutures(c.metro, p);
    const inp = pairInputs(p, c.metro, c.pairId, caches[c.metro]);
    const ruleRes = simulateLives(inp.f, inp.pp, inp.life, inp.traits);
    console.log(`${c.story} ${c.label}: ${c.pairId} (median of ${c.groupSize})`);
    const prior = old?.pairs.find(x => x.pairId === c.pairId)?.decisions ?? [];
    const { res, entries, persona: pers } = await runPair(c, inp, p, castMode, model, prior);
    const lotOf = side => c[side].lot, real = (nw, t) => nw[t] / inp.f.cpiRel[t];
    const series = (r, side) => ({ nw: round(r[side === 'buy' ? 'buyer' : 'renter'].nw), equity: round(r[side === 'buy' ? 'buyer' : 'renter'].equity), portS: round(r[side === 'buy' ? 'buyer' : 'renter'].portS), state: Array.from(r[side === 'buy' ? 'buyer' : 'renter'].state) });
    const H = inp.f.H, Y = [5, 10, 20, 30].filter(y => y * 12 <= H);
    out.push({
      story: c.story, label: c.label, pairId: c.pairId, metro: c.metro, mode: c.mode, startDate: c.startDate, groupSize: c.groupSize, horizon: H,
      srcDates: inp.f.src ? Array.from(inp.f.src, j => inp.h.dates[j]) : null,
      persona: pers, traits: { buy: c.buy.traits, rent: c.rent.traits }, lot: { buy: lotOf('buy'), rent: lotOf('rent') },
      decisions: entries.map(d => ({ ...d, lot: lotOf(d.side), date: inp.f.src ? inp.h.dates[inp.f.src[d.month]] : null })),
      result: Object.fromEntries(['buy', 'rent'].map(side => { const k = side === 'buy' ? 'buyer' : 'renter'; return [side, { cast: Object.fromEntries(Y.map(y => [y, Math.round(real(res[k].nw, y * 12))])), rule: Object.fromEntries(Y.map(y => [y, Math.round(real(ruleRes[k].nw, y * 12))])) }]; })),
      series: { cast: { buy: series(res, 'buy'), rent: series(res, 'rent') }, rule: { buy: series(ruleRes, 'buy'), rent: series(ruleRes, 'rent') } },
      maxResid: res.maxResid,
    });
  }
  const seriesHash = sha(out.map(x => x.series.cast));
  if (castMode === 'replay') {
    const same = seriesHash === old.seriesHash;
    console.log(`Replay without the model: cast series ${same ? 'IDENTICAL to' : 'DIFFER from'} the live run (${seriesHash} vs ${old.seriesHash})`);
    fs.writeFileSync(path.join(outDir, 'replay-check.json'), JSON.stringify({ when: new Date().toISOString(), seriesHash, liveHash: old.seriesHash, identical: same }, null, 1));
    return { same };
  }
  const body = { run: `stage5-seed${p.seed}`, seed: p.seed, from: `stage4-seed${p.seed}`, created: new Date().toISOString(), model: modelInfo, rules: { maxAsks: MAX_ASKS, crash: CRASH, refiGap: REFI_GAP, actions: ACTIONS }, seriesHash, note: 'The cast never enters the headline numbers. result.*.cast vs result.*.rule: net worth in real start-year dollars, the model\'s decisions vs the crowd rules, same world and life events. srcDates: the history month behind each month of the future.', pairs: out };
  fs.writeFileSync(castPath, JSON.stringify(body));
  fs.writeFileSync(path.join(outDir, 'cast.md'), castReport(body));
  console.log(`Wrote ${path.relative(repo, castPath)} (${(fs.statSync(castPath).size / 1e6).toFixed(2)} MB) and cast.md; worst residual ${Math.max(...out.map(x => x.maxResid)).toExponential(1)}`);
  return body;
}

function castReport(b) {
  const k$ = x => (x < 0 ? '−' : '') + `$${Math.round(Math.abs(x) / 1000)}k`;
  const L = [`# Stage 5: the cast (run ${b.run})`, '', `Model: ${b.model.name} (${b.model.parameterSize}, ${b.model.quantization}), temperature 0, seed ${b.model.seed}. Picked from ${b.from}: in each story, the pair at the median of its group. Same world and life events as the crowd run; only the decisions below are the model's. The cast is not part of any headline number.`, ''];
  const all = b.pairs.flatMap(x => x.decisions), fb = all.filter(d => d.fallback).length, retried = all.filter(d => d.tries.length > 1).length;
  L.push(`${all.length} decisions, ${retried} needed a retry, ${fb} fell back to the crowd rule.`, '');
  for (const x of b.pairs) {
    L.push(`## ${x.story}. ${x.label}`, '', `Pair ${x.pairId} (${x.mode}, start ${x.startDate}; median of ${x.groupSize}).`, '');
    L.push('| Household | Year | Net worth, model decides | Net worth, crowd rules | Difference |', '|---|---|---|---|---|');
    for (const side of ['buy', 'rent']) for (const [y, v] of Object.entries(x.result[side].cast)) L.push(`| ${side === 'buy' ? 'buyer' : 'renter'} | ${y} | ${k$(v)} | ${k$(x.result[side].rule[y])} | ${k$(v - x.result[side].rule[y])} |`);
    L.push('', '| Month | Household | Turning point | Choice | Thought |', '|---|---|---|---|---|');
    for (const d of x.decisions) L.push(`| ${d.month}${d.date ? ` (${d.date})` : ''} | ${d.side === 'buy' ? 'buyer' : 'renter'} | ${d.type} | ${d.fallback ? 'crowd rule (fallback)' : `${d.action}${d.amount != null ? ` ${Math.round(d.amount)}` : ''}`} | ${d.thought ?? '–'} |`);
    L.push('');
  }
  return L.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), arg = (n, d) => { const i = a.indexOf(`--${n}`); return i < 0 ? d : a[i + 1]; };
  runCast({ seed: arg('seed') ? Number(arg('seed')) : undefined, castMode: arg('cast', 'live'), model: arg('model', 'rvb-llama3-8b') }).catch(e => { console.error(e); process.exit(1); });
}
