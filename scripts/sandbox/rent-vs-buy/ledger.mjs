// The money of one pair (sim-plan §6). Two households identical at month 0: one buys, one rents the same home.
// Each month both receive the same housing budget B = max(owner cost, renter cost); the cheaper household has the gap,
// invests investShare of it and consumes the rest. Every month the change in each household's gross wealth is checked
// against its flows (budget in, costs out, market moves) so no money is created or lost.

/** Monthly payment of a fixed-rate loan. */
export function pmt(loan, ratePct, n) {
  const r = ratePct / 1200;
  return r === 0 ? loan / n : loan * r / (1 - (1 + r) ** -n);
}

/**
 * Mortgage-interest and property-tax deduction, one month's share (sim-plan §6, simplified and marked in model.md).
 * Itemised = interest on acquisition debt up to the legal cap + property tax up to the SALT cap; the household gains
 * marginalRate × (itemised − standard deduction) when that is positive. Dollar thresholds are the law of the history
 * year the tick came from, rescaled to the path's own price level (w.scale; = 1 in exact cohorts).
 */
export function deductionBenefit(p, w, t, interest, tax, bal) {
  const yr = w.srcYear[t], sc = w.scale[t], th = p.taxHistory;
  const std = th.std(yr) * sc;
  const debtCap = (yr >= 2018 ? 750000 : yr >= 1988 ? 1000000 : Infinity) * sc;
  const deductibleInterest = bal > debtCap ? interest * debtCap / bal : interest;
  const salt = th.salt(yr) * sc;
  const itemised = 12 * (deductibleInterest + Math.min(tax, salt / 12));
  return Math.max(0, itemised - std) * p.marginalRate / 12;
}

/**
 * @param w world for this pair: { P0, R0, ratePct, H, hpiRel[0..H], stock[1..H] (monthly total-return factor),
 *          rentAt(t) → rent for month t, costBasisAt(t) → value multiple (of P0) that tax/insurance/maintenance use }
 * @param p parameters (params.values() plus metro propTaxRate); optional fixed monthly costs for stage 1
 *          { propTaxMonthly, insuranceMonthly, maintMonthly } which are then scaled by costBasisAt(t).
 * @param keep 'full' returns every monthly array; 'light' returns only what stage outputs need.
 */
export function simulatePair(w, p) {
  const { P0, H } = w;
  const down = p.downAbs ?? p.downPct * P0;
  const closing = p.closingAbs ?? p.closingPct * P0;
  const S0 = down + closing;
  const L0 = P0 - down;
  const r = w.ratePct / 1200;
  const pay = pmt(L0, w.ratePct, p.termMonths);
  const pmiOn = down / P0 < 0.2;

  const n = H + 1;
  const b = { nw: new Float64Array(n), gross: new Float64Array(n), equity: new Float64Array(n), port: new Float64Array(n), bal: new Float64Array(n), cost: new Float64Array(n) };
  const rr = { nw: new Float64Array(n), gross: new Float64Array(n), port: new Float64Array(n), cost: new Float64Array(n) };

  let bal = L0, portB = 0, basisB = 0, portR = S0, basisR = S0;
  const liqPort = (v, basis) => v - p.cgTaxRate * Math.max(0, v - basis);
  const homeTax = V => p.homeGainTaxRate * Math.max(0, V * (1 - p.sellPct) - P0 - p.homeExclusion);
  const writeMonth = (t, V) => {
    b.bal[t] = bal; b.port[t] = portB; b.equity[t] = V - bal;
    b.gross[t] = V - bal + portB;
    b.nw[t] = V * (1 - p.sellPct) - bal - homeTax(V) + liqPort(portB, basisB);
    rr.port[t] = portR; rr.gross[t] = portR; rr.nw[t] = liqPort(portR, basisR);
  };
  writeMonth(0, P0);

  let maxResid = 0;
  const tot = { budget: 0, ownerCost: 0, renterCost: 0, interest: 0, invB: 0, invR: 0, consumedB: 0, consumedR: 0 };
  for (let t = 1; t <= H; t++) {
    const Vp = P0 * w.hpiRel[t - 1], V = P0 * w.hpiRel[t];
    const interest = bal > 0 ? bal * r : 0;
    const principal = bal > 0 ? Math.min(bal, pay - interest) : 0;
    const cb = w.costBasisAt(t);
    const tax = p.propTaxMonthly != null ? p.propTaxMonthly * cb : p.propTaxRate * P0 * cb / 12;
    const ins = p.insuranceMonthly != null ? p.insuranceMonthly * cb : p.insurancePct * P0 * cb / 12;
    const maint = p.maintMonthly != null ? p.maintMonthly * cb : p.maintPct * P0 * cb / 12;
    const pmi = pmiOn && bal / P0 > p.pmiDropLtv ? p.pmiPct * bal / 12 : 0;
    const ownerCost = interest + principal + tax + ins + maint + pmi;
    const benefit = p.taxHistory && w.srcYear ? deductionBenefit(p, w, t, interest, tax, bal) : 0;
    const ownerNet = ownerCost - benefit;
    const rent = w.rentAt(t);
    const renterCost = rent * (1 + p.renterInsPct);
    const B = Math.max(ownerNet, renterCost);

    const gapB = B - ownerNet, gapR = B - renterCost;
    const invB = gapB * p.investShare, invR = gapR * p.investShare;
    const g = w.stock[t];
    const feeB = portB * g * p.expenseRatio / 12, feeR = portR * g * p.expenseRatio / 12;
    const growB = portB * (g - 1), growR = portR * (g - 1);

    const prevGrossB = b.gross[t - 1], prevGrossR = rr.gross[t - 1];
    portB = portB * g - feeB + invB; basisB += invB;
    portR = portR * g - feeR + invR; basisR += invR;
    bal -= principal; if (bal < 1e-6) bal = 0;
    writeMonth(t, V);
    b.cost[t] = ownerCost; rr.cost[t] = renterCost;

    // Reconciliation: Δgross = market moves + budget − spending (non-equity costs) − consumption.
    const expB = prevGrossB + (V - Vp) + growB - feeB + B - (ownerCost - principal - benefit) - (gapB - invB);
    const expR = prevGrossR + growR - feeR + B - renterCost - (gapR - invR);
    maxResid = Math.max(maxResid, Math.abs(expB - b.gross[t]), Math.abs(expR - rr.gross[t]));
    tot.budget += B; tot.ownerCost += ownerCost; tot.taxBenefit = (tot.taxBenefit || 0) + benefit; tot.renterCost += renterCost; tot.interest += interest;
    tot.invB += invB; tot.invR += invR; tot.consumedB += gapB - invB; tot.consumedR += gapR - invR;
  }
  return { S0, L0, pay, down, closing, buyer: b, renter: rr, maxResid, tot };
}

// ======================================================================================================
// Stages 3–4: lives. The pair now has an income, job-loss spells, moves, splits, big repairs, non-renewals,
// refinancing (with cash-out), cash shortfalls, missed payments, forced sales, foreclosure and buying again.
// Every flow is checked month by month: Δ gross wealth = market moves + money in − spending.
// gross = home value (if owned) − mortgage − arrears + cash + portfolio − unsecured debt.
// Budget (p.budgetRule): 'income' = a fixed share of each household's own income for housing and saving (audit
// 2026-12-13); 'equalOutlay' = stage 2's rule, both get the larger of the two housing costs.
// State codes: 0 dark (lost the home to missed payments, until it owns again; a renter evicted, until it has a job),
// 1 owner, 2 renter twin, 4 the buyer renting after selling to move or on a split, until it buys again.
// ======================================================================================================
import { textbook as TEXTBOOK } from './decide.mjs';

export function simulateLives(w, p, L, traits, D = TEXTBOOK) {
  const { P0, H } = w, T = H + 1, incomeRule = (p.budgetRule ?? 'income') === 'income';
  const down0 = p.downPct * P0, closing0 = p.closingPct * P0, L0 = P0 - down0;
  const prop13 = (p.prop13 === 'on' || p.prop13 === true) && w.metro === 'sf', pmiOn = p.downPct < 0.2;
  const taxRate0 = prop13 ? p.prop13Rate : p.propTaxRate;
  // Income from the first month's principal, interest, tax, insurance and PMI (front-end ratio, maintenance excluded).
  const pay0 = pmt(L0, w.ratePct, p.termMonths);
  const I0 = (pay0 + (taxRate0 + p.insurancePct) * P0 / 12 + (pmiOn ? p.pmiPct * L0 / 12 : 0)) / p.frontEndRatio;
  const own0 = pay0 + (taxRate0 + p.insurancePct + p.maintPct) * P0 / 12 + (pmiOn ? p.pmiPct * L0 / 12 : 0);
  const budShare = Math.max(own0, w.R0 * (1 + p.renterInsPct)) / I0;      // housing-and-saving share of income
  const buf = traits.bufferMonths ?? p.bufferMonths ?? 0, cash0 = buf * I0, S0 = down0 + closing0 + cash0;
  const maintRoutine = p.maintPct * (1 - p.lumpyShare);
  const saved = p.downPaymentIn === 'savings', nest = own => own ? 0 : S0 - cash0;      // the renter's would-be down payment
  const mk = own => ({
    own, buyer: own, bal: own ? L0 : 0, ratePct: w.ratePct, pay: own ? pay0 : 0, remaining: own ? p.termMonths : 0,
    price: own ? P0 : 0, assessed: own ? P0 : 0, size: 1, inc: 1, earners: p.earners, split: false,
    cash: cash0 + (saved ? nest(own) : 0), port: saved ? 0 : nest(own), basis: saved ? 0 : nest(own), debt: 0, arrears: 0, drawnPort: 0, out: false, backAt: 0, outCash: 0,
    roll: 0, missed: 0, darkUntilJob: false, darkUntilOwn: false, darkMonth: -1, waitRebuy: false, lockUntil: 0, traits,
    flags: { forcedSale: false, saleReason: null, saleMonth: null, foreclosure: false, negEquityLoss: 0, moves: 0, refinances: 0, cashOut: 0, panicSales: 0, monthsOut: 0, evictions: 0, monthsUnemployed: 0, monthsDelinquent: 0, rebuys: 0, monthsOwned: 0, paidOffMonth: null, split: false },
    events: [], nw: new Float64Array(T), value: new Float64Array(T), owed: new Float64Array(T), equity: new Float64Array(T), portS: new Float64Array(T), state: new Uint8Array(T), delinq: new Uint8Array(T),
  });
  const B = mk(true), R = mk(false), both = [B, R];
  const val = (hh, V) => hh.own ? hh.size * V : 0;                            // the household's home is size × the equivalent home
  const excl = hh => p.homeExclusion * (hh.split ? 0.5 : 1);
  const homeTax = (hh, V) => p.homeGainTaxRate * Math.max(0, val(hh, V) * (1 - p.sellPct) - hh.price - excl(hh));
  const gross = (hh, V) => val(hh, V) - (hh.own ? hh.bal : 0) - hh.arrears + hh.cash + hh.port - hh.debt;
  const liq = (hh, V) => (hh.own ? val(hh, V) * (1 - p.sellPct) - hh.bal - homeTax(hh, V) : 0) - hh.arrears + hh.cash + hh.port - p.cgTaxRate * Math.max(0, hh.port - hh.basis) - hh.debt;
  const stateOf = (hh, t) => (hh.darkUntilJob || hh.darkUntilOwn || hh.darkMonth === t) ? 0 : hh.own ? 1 : hh.buyer ? 4 : 2;
  const write = (hh, t, V) => { hh.nw[t] = liq(hh, V); hh.value[t] = val(hh, V); hh.owed[t] = hh.own ? hh.bal + hh.arrears : 0; hh.equity[t] = hh.own ? val(hh, V) - hh.bal : 0; hh.portS[t] = hh.port + hh.cash; hh.state[t] = stateOf(hh, t); hh.delinq[t] = hh.arrears > 1e-6 ? 1 : 0; };
  const invest = (hh, x) => { if (x <= 0) return; if (hh.out) { hh.cash += x; hh.outCash += x; } else { hh.port += x; hh.basis += x; } };
  for (const hh of both) write(hh, 0, P0);

  let maxResid = 0, spellMonth = 0, idx = 1, peak = 1, armed = true;
  for (let t = 1; t <= H; t++) {
    const Vp = P0 * w.hpiRel[t - 1], V = P0 * w.hpiRel[t];
    const Ibase = I0 * w.cpiRel[t] * (1 + p.realIncomeGrowth) ** (t / 12);
    const un = L.unemployed[t] === 1; spellMonth = un ? spellMonth + 1 : 0;
    const g = w.stock[t], rentFull = w.rentAt(t);
    idx *= g; if (idx >= peak) { peak = idx; armed = true; }
    const drawdown = 1 - idx / peak;
    const acc = new Map(), costs = new Map();
    const sellPort = (hh, amount, a, track = true) => {
      if (hh.port <= 0 || amount <= 0) return 0;
      const gainFrac = Math.max(0, 1 - hh.basis / hh.port), net = 1 - p.cgTaxRate * gainFrac;
      const grossSold = Math.min(hh.port, amount / net), tax = grossSold * p.cgTaxRate * gainFrac;
      hh.basis -= grossSold * (hh.basis / hh.port); hh.port -= grossSold; a.spend += tax; if (track) hh.drawnPort += grossSold;
      return grossSold - tax;
    };
    const cover = (hh, amount, a, allowArrears = true) => {
      const c = Math.min(hh.cash, amount); hh.cash -= c; amount -= c;
      amount -= sellPort(hh, amount, a);
      const room = Math.max(0, p.creditMonths * Ibase * hh.inc - hh.debt), x = Math.min(room, amount); hh.debt += x; amount -= x;
      if (amount > 1e-9 && allowArrears) { hh.arrears += amount; return amount; }
      return allowArrears ? 0 : amount;
    };
    for (const hh of both) {
      const a = { G0: gross(hh, Vp), market: 0, ext: 0, spend: 0, unpaid: 0 }; acc.set(hh, a);
      const ci = hh.cash * w.tb3[t] / 1200; hh.cash += ci; a.market += ci;
      const gr = hh.port * (g - 1), fee = hh.port * g * p.expenseRatio / 12;
      hh.port = hh.port * g - fee; a.market += gr; a.spend += fee;
      const dd = hh.port > 0 ? D.drawdown?.(hh, { drawdown, armed, t, I: Ibase * hh.inc, value: val(hh, V), un }) : null;
      if (dd?.sellAll && hh.port > 0) {
        const tax = p.cgTaxRate * Math.max(0, hh.port - hh.basis); a.spend += tax;
        hh.cash += hh.port - tax; hh.outCash = hh.port - tax; hh.events.push([t, 'panicSell', Math.round(hh.port)]); hh.port = 0; hh.basis = 0;
        hh.out = true; hh.backAt = t + (dd.stayOut ?? hh.traits.stayOut); hh.flags.panicSales++;
      }
      if (hh.out) { hh.flags.monthsOut++; if (t >= hh.backAt) { const x0 = Math.max(0, hh.cash - buf * Ibase * hh.inc), x = saved ? Math.min(x0, hh.outCash) : x0; hh.cash -= x; hh.out = false; invest(hh, x); hh.events.push([t, 'buyBack', Math.round(x)]); } }
      if (hh.own) a.market += hh.size * (V - Vp);
      const di = hh.debt * p.creditRate / 12; hh.debt += di; a.spend += di;
      if (hh.own) {
        hh.flags.monthsOwned++;
        const r = hh.ratePct / 1200, Vstart = hh.size * P0 * w.costBasisAt(t);
        const interest = hh.bal > 0 ? hh.bal * r : 0, principal = hh.bal > 0 ? Math.min(hh.bal, hh.pay - interest) : 0;
        if (prop13) hh.assessed *= Math.min(1.02 ** (1 / 12), Math.max(1, w.cpiRel[t] / w.cpiRel[t - 1]));
        const tax = prop13 ? p.prop13Rate * Math.min(hh.assessed, Vstart) / 12 : p.propTaxRate * Vstart / 12;
        const ins = p.insurancePct * Vstart / 12, maint = maintRoutine * Vstart / 12;
        const pmi = pmiOn && hh.bal / hh.price > p.pmiDropLtv ? p.pmiPct * hh.bal / 12 : 0;
        const benefit = p.taxHistory && w.srcYear ? deductionBenefit(p, w, t, interest, tax, hh.bal) : 0;
        costs.set(hh, { cost: interest + principal + tax + ins + maint + pmi - benefit, principal });
      } else costs.set(hh, { cost: hh.size * rentFull * (1 + p.renterInsPct), principal: 0 });
    }
    if (traits.panic && drawdown >= traits.panicDrop) armed = false;   // one panic per drawdown, re-armed at a new peak
    const owed = hh => hh.arrears + hh.debt + Math.max(0, buf * Ibase * hh.inc - hh.cash) + hh.drawnPort;
    // equalOutlay only: rebuilding counts as housing cost, so the twin invests the same amount.
    for (const hh of both) { const c = costs.get(hh); c.refill = un ? 0 : Math.min(owed(hh), p.repayShare * Ibase * hh.inc); }
    const Bud = Math.max(costs.get(B).cost + costs.get(B).refill, costs.get(R).cost + costs.get(R).refill);
    const BudNormal = Math.max(costs.get(B).cost, costs.get(R).cost);
    for (const hh of both) {
      const a = acc.get(hh), { cost, principal, refill } = costs.get(hh), I = Ibase * hh.inc;
      a.spend += cost - principal; const paidDown = principal; hh.bal = Math.max(0, hh.bal - principal);
      if (hh.own && hh.bal > 0) hh.remaining--;
      if (hh.own && paidDown > 0 && hh.bal <= 1e-6 && hh.flags.paidOffMonth == null) { hh.bal = 0; hh.flags.paidOffMonth = t; hh.events.push([t, 'paidOff', 0]); }
      const budget = incomeRule ? budShare * I : null;
      if (!un) {
        let avail, z;
        if (incomeRule) {
          // The budget pays housing; anything owed back gets repayShare of income on top (other spending cut);
          // housing above the budget is paid by cutting other spending up to the severe-burden line.
          const over = Math.max(0, cost - budget), squeeze = Math.min(over, Math.max(0, p.severeBurden - budShare) * I);
          const extra = Math.min(owed(hh), p.repayShare * I);
          a.ext += budget + squeeze + extra; avail = budget + squeeze + extra - cost; z = Math.min(Math.max(0, avail), owed(hh));
        } else { a.ext += Bud; avail = Bud - cost; z = Math.min(refill, Math.max(0, avail)); }
        if (avail < 0) { a.unpaid += cover(hh, -avail, a); avail = 0; z = 0; }
        let gap = avail - z, x;
        x = Math.min(z, hh.arrears); hh.arrears -= x; z -= x;
        x = Math.min(z, hh.debt); hh.debt -= x; z -= x;
        x = Math.min(z, Math.max(0, buf * I - hh.cash)); hh.cash += x; z -= x;
        x = Math.min(z, hh.drawnPort); hh.drawnPort -= x; invest(hh, x); z -= x;
        gap += z;
        x = Math.min(gap, hh.arrears); hh.arrears -= x; gap -= x;
        x = Math.min(gap, hh.debt); hh.debt -= x; gap -= x;
        if (hh.arrears <= 1e-9) { hh.arrears = 0; hh.missed = 0; }
        const inv = D.gap(hh, { gap, t, I, unemployed: false }).invest; invest(hh, inv); a.spend += gap - inv;
      } else {
        hh.flags.monthsUnemployed++;
        if (spellMonth === 1) hh.cut = D.jobLoss?.(hh, { t, I, cost, value: val(hh, V) })?.cut;   // a cast member may choose its own cut
        const base = incomeRule ? budget : BudNormal;
        const lost = I / hh.earners, ui = spellMonth <= p.uiMonths ? p.uiReplacement * lost : 0;
        const avail = base - lost + ui + (hh.cut ?? p.consumptionCut) * Math.max(0, I - base);
        a.ext += avail; const net = avail - cost;
        if (net >= 0) { const inv = D.gap(hh, { gap: net, t, I, unemployed: true }).invest; invest(hh, inv); a.spend += net - inv; }
        else a.unpaid += cover(hh, -net, a);
      }
      if (hh.own && L.repair[t] > 0) { const amt = L.repair[t] * val(hh, V); a.spend += amt; a.unpaid += cover(hh, amt, a); hh.events.push([t, 'repair', Math.round(amt)]); }
      if (a.unpaid > 1e-9) hh.missed++;
      if (hh.arrears > 1e-6) hh.flags.monthsDelinquent++;
    }
    const rentNow = hh => hh.size * rentFull;
    const moveCost = (hh, a) => { const mc = p.moveCostMonths * rentNow(hh); a.spend += mc; cover(hh, mc, a); hh.flags.moves++; };
    const sale = (hh, a, reason) => {
      const Vh = val(hh, V), sell = p.sellPct * Vh, ht = homeTax(hh, V); a.spend += sell + ht;
      let proceeds = Vh - sell - ht - hh.bal - hh.arrears, foreclosed = false, loss = 0;
      if (proceeds < 0) {
        loss = -proceeds;
        const left = reason === 'cash' ? -proceeds : cover(hh, -proceeds, a, false);
        if (left > 1e-9) { foreclosed = true; a.ext += left; }        // deficit forgiven (non-recourse simplification)
        proceeds = 0;
      }
      invest(hh, proceeds); hh.roll = reason === 'cash' || foreclosed ? 0 : proceeds;   // equity a mover takes to the next home
      hh.own = false; hh.bal = 0; hh.arrears = 0; hh.missed = 0; hh.pay = 0;
      if (!hh.flags.saleReason || reason === 'cash') Object.assign(hh.flags, { forcedSale: true, saleReason: reason === 'cash' ? 'cash' : (hh.flags.saleReason ?? reason), saleMonth: hh.flags.saleMonth ?? t });
      if (foreclosed) hh.flags.foreclosure = true;
      hh.flags.negEquityLoss += loss;
      if (reason === 'cash' || foreclosed) { hh.darkUntilOwn = true; hh.lockUntil = t + (foreclosed ? p.lockoutForeclosureMonths : p.lockoutDistressMonths); }
      else hh.lockUntil = t;
      hh.darkMonth = t; hh.waitRebuy = true;
      hh.events.push([t, foreclosed ? 'foreclosure' : `sale:${reason}`, Math.round(foreclosed ? -loss : proceeds)]);
      moveCost(hh, a);
    };
    // Buy again: the same equivalent home (× size) at this month's price and mortgage rate. The down payment is the
    // equity from the sale (rolled forward, as movers do), at least downPct; closing costs on top. Paid from cash above
    // the fund, then shares, then the fund; only with a job, no arrears and no credit debt.
    const rebuy = (hh, a, I) => {
      const price = hh.size * V, closing = p.closingPct * price, keep = buf * I;
      const liquidAfterTax = hh.cash + hh.port - p.cgTaxRate * Math.max(0, hh.port - hh.basis);
      const down = Math.min(price, Math.max(p.downPct * price, Math.min(hh.roll, liquidAfterTax - closing - keep * 0.5))), need = down + closing;
      if (un || hh.arrears > 0 || hh.debt > 1 || liquidAfterTax - need < keep * 0.5) return false;
      if (D.rebuy && !D.rebuy(hh, { t, I, price, down, closing, marketRate: w.mort[t] })) return false;
      let left = need; const c1 = Math.min(left, Math.max(0, hh.cash - keep)); hh.cash -= c1; left -= c1;
      left -= sellPort(hh, left, a, false); const c2 = Math.min(left, hh.cash); hh.cash -= c2; left -= c2;
      if (left > 1e-6) { hh.cash += need - left; return false; }
      a.spend += closing;
      hh.own = true; hh.price = price; hh.assessed = price; hh.bal = price - down; hh.ratePct = w.mort[t]; hh.remaining = p.termMonths;
      hh.pay = hh.bal > 0 ? pmt(hh.bal, hh.ratePct, p.termMonths) : 0; hh.roll = 0; hh.waitRebuy = false; hh.darkUntilOwn = false; hh.flags.rebuys++; hh.flags.paidOffMonth = null;
      hh.events.push([t, 'rebuy', Math.round(price)]);
      return true;
    };
    for (const hh of both) {
      const a = acc.get(hh), I = Ibase * hh.inc;
      if (L.move[t]) { if (hh.own) sale(hh, a, 'move'); else { moveCost(hh, a); hh.events.push([t, 'move', 0]); } }
      if (L.split[t] && !hh.split) {
        // Split: follow one partner. The home is sold; everything is halved (the other half leaves the ledger),
        // income halves, one earner, and the next home (or rental) is half the size.
        if (hh.own) sale(hh, a, 'split'); else { moveCost(hh, a); hh.events.push([t, 'split', 0]); }
        const G = gross(hh, V); a.spend += G / 2;
        for (const k of ['cash', 'port', 'basis', 'debt', 'arrears', 'drawnPort', 'outCash']) hh[k] /= 2;
        hh.inc = 0.5; hh.size = 0.5; hh.earners = 1; hh.split = true; hh.flags.split = true;
      }
      if (!hh.own && L.nonRenew[t] && !L.move[t] && !L.split[t]) { moveCost(hh, a); hh.events.push([t, 'nonRenew', 0]); }
      if (hh.own && hh.missed >= p.missedForSale) sale(hh, a, 'cash');
      if (!hh.own && hh.missed >= p.missedForSale) {
        hh.debt += hh.arrears; hh.arrears = 0; hh.missed = 0; hh.flags.evictions++; hh.darkUntilJob = un; hh.darkMonth = t;
        hh.events.push([t, 'eviction', 0]); moveCost(hh, a);
      }
      if (hh.buyer && !hh.own && hh.waitRebuy && p.rebuyRule === 'rebuy' && t >= hh.lockUntil) rebuy(hh, a, I);
      const rf = hh.own ? D.refinance(hh, { unemployed: un, marketRate: w.mort[t], value: val(hh, V), t, I }, p) : null;
      if (rf?.refinance) {
        // Cash-out: borrow up to cashOutLtv of the value; Fed 2002 uses: 11% invested, 26% pays debts, the rest is spent.
        const room = Math.max(0, p.cashOutLtv * val(hh, V) - hh.bal);
        const take = rf.cashOut != null ? Math.min(room, Math.max(0, rf.cashOut)) : hh.traits.cashOut ? room : 0;
        if (take > 0) {
          hh.bal += take; hh.flags.cashOut += take; hh.events.push([t, 'cashOut', Math.round(take)]);
          const inv = take * p.cashOutInvest, dp = Math.min(take * p.cashOutDebt, hh.debt); hh.debt -= dp;
          invest(hh, inv); a.spend += take - inv - dp;
        }
        const c = p.refiCostPct * hh.bal; hh.bal += c; a.spend += c; hh.ratePct = w.mort[t]; hh.pay = pmt(hh.bal, hh.ratePct, hh.remaining);
        hh.flags.refinances++; hh.events.push([t, 'refinance', +hh.ratePct.toFixed(2)]);
      }
      if (hh.darkUntilJob && !un && t > hh.darkMonth) hh.darkUntilJob = false;
      write(hh, t, V);
      maxResid = Math.max(maxResid, Math.abs(a.G0 + a.market + a.ext - a.spend - gross(hh, V)));
    }
  }
  return { S0, I0, buyer: B, renter: R, maxResid };
}
