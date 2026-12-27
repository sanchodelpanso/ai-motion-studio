#!/usr/bin/env node
// Living Simulation Sandbox, episode 1: the AI job market.
// 1,000 job seekers, 50 companies. Headless and deterministic (seeded): it
// writes a tick log a replay renderer can draw, and prints what happened.
//
//   node scripts/sandbox/job-market.mjs                 all worlds, summary table
//   node scripts/sandbox/job-market.mjs --world both    one world
//   node scripts/sandbox/job-market.mjs --seeds 20      average over 20 seeds
//   node scripts/sandbox/job-market.mjs --log           also write renders/sandbox/job-market/<world>.json
//
// The numbers are illustrative: they set a plausible world, they are not measured.

import { mkdirSync, writeFileSync } from 'node:fs'

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`)
  return i < 0 ? d : process.argv[i + 1] ?? true
}

// ── rules ───────────────────────────────────────────────────────────────────
// A world is a set of switches. Nobody is told to spam or to filter: seekers
// send more when it costs them nothing and they hear nothing back, and a
// company only reads as many resumes as a person can.
const WORLDS = {
  // Resumes written by hand: an application costs an evening, so few are sent.
  hand: { label: 'By hand', aiApply: false, aiScreen: false },
  // Seekers get an AI that writes and sends applications.
  apply: { label: 'Seekers use AI', aiApply: true, aiScreen: false },
  // Companies answer with an AI screener.
  both: { label: 'Both use AI', aiApply: true, aiScreen: true },
  // Fix 1: the job board caps everyone at 2 applications a week.
  cap: { label: 'Fix: 2 a week', aiApply: true, aiScreen: true, cap: 2 },
  // Fix 2: companies stop reading the pile and hire through people they know.
  refer: { label: 'Fix: referrals', aiApply: true, aiScreen: true, referrals: true },
}

const P = {
  seekers: 1000,
  companies: 50,
  weeks: 52,
  hireEvery: 10, // each company opens one job every 10 weeks, staggered: 260 jobs a year for 1,000 people
  fields: 5, // trades; a seeker and a company each belong to one
  offField: 1.5, // how much worse someone from another trade does the job (in σ)
  readLimit: 100, // resumes one recruiter reads per opening
  interviews: 5,
  handApps: 0.4, // by hand: the chance a person writes one application in a week
  aiApps: 1, // with AI: one a week to start with
  maxApps: 50, // with AI: up to every company
  growth: 1.6, // with AI: a week of silence → 1.6× as many next week
  // How much of a person's skill shows through each signal (the rest is noise).
  handResume: 0.8, // a resume written by its owner, for this job
  aiResume: 0.3, // every AI resume reads the same
  screener: 0.15, // keyword match, against resumes tuned to match keywords
  interview: 0.9,
  friends: 8, // referrals: each seeker knows a few people
}

// ── seeded random ───────────────────────────────────────────────────────────
function rng(seed) {
  let a = seed >>> 0
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u())
  const int = (k) => Math.floor(u() * k)
  const shuffle = (xs) => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = int(i + 1)
      ;[xs[i], xs[j]] = [xs[j], xs[i]]
    }
    return xs
  }
  return { u, n, int, shuffle }
}

// A reading of skill through a signal that carries `w` of it (variance 1).
const read = (R, skill, w) => w * skill + Math.sqrt(1 - w * w) * R.n()
const topBy = (xs, key, k) => xs.sort((a, b) => key(b) - key(a)).slice(0, k)

// ── one run ─────────────────────────────────────────────────────────────────
export function run(worldName, seed = 1) {
  const W = WORLDS[worldName]
  const R = rng(seed * 7919 + 13)
  const seekers = Array.from({ length: P.seekers }, (_, id) => ({
    id,
    skill: R.n(),
    field: id % P.fields,
    rate: W.aiApply ? P.aiApps : P.handApps, // applications this week
    sent: 0,
    hiredWeek: null,
    company: null,
    friends: [],
  }))
  // Friends: people of the same trade and similar standing, plus a few from anywhere.
  const bySkill = [...seekers].sort((a, b) => a.skill - b.skill)
  for (let f = 0; f < P.fields; f++) {
    const trade = bySkill.filter((s) => s.field === f)
    trade.forEach((s, i) => {
      for (let k = 0; k < P.friends; k++) {
        const near = trade[Math.max(0, Math.min(trade.length - 1, i + R.int(21) - 10))]
        const friend = R.u() < 0.8 ? near : seekers[R.int(P.seekers)]
        if (friend !== s) s.friends.push(friend)
      }
    })
  }
  const companies = Array.from({ length: P.companies }, (_, id) => ({ id, staff: [], offset: id % P.hireEvery, field: Math.floor(id / P.hireEvery) % P.fields }))
  // What a person is worth in a given job: their skill, less if it is not their trade.
  const val = (s, c) => s.skill - (s.field === c.field ? 0 : P.offField)

  const ticks = []
  for (let week = 0; week < P.weeks; week++) {
    const open = companies.filter((c) => week % P.hireEvery === c.offset)
    const looking = seekers.filter((s) => s.hiredWeek === null)
    const piles = new Map(open.map((c) => [c.id, []]))
    let applications = 0

    // Seekers apply.
    for (const s of looking) {
      // Own trade first; an AI with applications to spare sends them to every other trade too.
      const own = R.shuffle(open.filter((c) => c.field === s.field))
      const order = W.aiApply ? [...own, ...R.shuffle(open.filter((c) => c.field !== s.field))] : own
      let k = Math.floor(s.rate) + (R.u() < s.rate % 1 ? 1 : 0)
      if (W.cap) k = Math.min(k, W.cap)
      for (const c of order.slice(0, k)) {
        piles.get(c.id).push(s)
        s.sent++
        applications++
      }
    }

    // Companies choose.
    const hires = []
    const taken = new Set()
    const pileSize = []
    for (const c of R.shuffle([...open])) {
      const pile = piles.get(c.id).filter((s) => !taken.has(s.id))
      pileSize.push(piles.get(c.id).length)
      const resumeW = W.aiApply ? P.aiResume : P.handResume
      let shortlist
      if (W.referrals && c.staff.length) {
        // Staff put forward friends who are looking; the pile is not opened.
        const known = new Set()
        for (const m of c.staff) for (const f of m.friends) if (f.hiredWeek === null && !taken.has(f.id)) known.add(f)
        shortlist = topBy([...known], (s) => read(R, val(s, c), P.handResume), P.interviews)
        if (!shortlist.length) shortlist = topBy(R.shuffle([...pile]).slice(0, P.readLimit), (s) => read(R, val(s, c), resumeW), P.interviews)
      } else {
        // Too many to read: a screener ranks them, or the recruiter reads the first hundred.
        let readable = pile
        if (pile.length > P.readLimit) {
          readable = W.aiScreen
            ? topBy([...pile], (s) => read(R, val(s, c), P.screener), P.readLimit)
            : R.shuffle([...pile]).slice(0, P.readLimit)
        }
        shortlist = topBy([...readable], (s) => read(R, val(s, c), resumeW), P.interviews)
      }
      if (!shortlist.length) continue
      const [pick] = topBy(shortlist, (s) => read(R, val(s, c), P.interview), 1)
      pick.hiredWeek = week
      pick.company = c.id
      taken.add(pick.id)
      c.staff.push(pick)
      pick.value = val(pick, c)
      pick.own = pick.field === c.field
      hires.push({ seeker: pick.id, company: c.id, skill: +pick.skill.toFixed(3), own: pick.own })
    }

    // Silence teaches: with AI, an unanswered week costs nothing to answer with more.
    for (const s of looking) {
      if (s.hiredWeek === null && W.aiApply) s.rate = Math.min(P.maxApps, s.rate * P.growth)
    }
    ticks.push({
      week,
      looking: looking.length,
      applications,
      pile: pileSize.length ? Math.round(pileSize.reduce((a, b) => a + b, 0) / pileSize.length) : 0,
      hires,
    })
  }

  // ── what happened ─────────────────────────────────────────────────────────
  const hired = seekers.filter((s) => s.hiredWeek !== null)
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
  const rank = new Map(bySkill.map((s, i) => [s.id, i / (P.seekers - 1)])) // 0 worst … 1 best
  const top10 = seekers.filter((s) => rank.get(s.id) >= 0.9)
  const waitOf = (s) => (s.hiredWeek === null ? P.weeks : s.hiredWeek + 1)
  // Share of all hires that went to the top quarter by skill (25% = pure lottery).
  const topQuarterShare = hired.filter((s) => rank.get(s.id) >= 0.75).length / hired.length
  const perCompany = companies.map((c) => mean(c.staff.map((s) => rank.get(s.id))))
  return {
    world: worldName,
    label: W.label,
    seed,
    hires: hired.length,
    hireValue: mean(hired.map((s) => s.value)), // how good the hires are at the job they got, in σ (0 = an average person in the trade)
    wrongTrade: (hired.filter((s) => !s.own).length / hired.length) * 100,
    topQuarterShare: topQuarterShare * 100,
    top10StillLooking: (top10.filter((s) => s.hiredWeek === null).length / top10.length) * 100,
    top10Wait: mean(top10.map(waitOf)),
    appsPerHire: mean(hired.map((s) => s.sent)),
    appsPerSeeker: mean(seekers.map((s) => s.sent)),
    peakPile: Math.max(...ticks.map((t) => t.pile)),
    companySpread: Math.max(...perCompany) * 100 - Math.min(...perCompany) * 100,
    ticks,
    seekers: seekers.map((s) => ({ id: s.id, skill: +s.skill.toFixed(3), hiredWeek: s.hiredWeek, company: s.company, sent: s.sent })),
  }
}

// ── command line ────────────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const names = arg('world') ? [arg('world')] : Object.keys(WORLDS)
  const seeds = +arg('seeds', 10)
  const keys = ['hires', 'hireValue', 'wrongTrade', 'topQuarterShare', 'top10StillLooking', 'top10Wait', 'appsPerSeeker', 'peakPile']
  const head = ['world', 'hires', 'hire value σ', 'wrong trade %', 'top-quarter share %', 'top 10% still looking %', 'top 10% wait (wk)', 'apps per seeker', 'peak pile']
  const rows = []
  for (const name of names) {
    const runs = Array.from({ length: seeds }, (_, i) => run(name, i + 1))
    rows.push([WORLDS[name].label, ...keys.map((k) => (runs.reduce((a, r) => a + r[k], 0) / seeds).toFixed(k === 'hires' || k === 'peakPile' || k === 'appsPerSeeker' ? 0 : k === 'hireValue' ? 2 : 1))])
    if (arg('log')) {
      const dir = 'renders/sandbox/job-market'
      mkdirSync(dir, { recursive: true })
      writeFileSync(`${dir}/${name}.json`, JSON.stringify({ params: P, ...runs[0] }))
    }
  }
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ')
  console.log(line(head))
  for (const r of rows) console.log(line(r))
  if (names.length === 1) {
    const r = run(names[0], 1)
    console.log('\nweek  looking  applications  pile  hires')
    for (const t of r.ticks.filter((t) => t.week < 12 || t.week % 8 === 0))
      console.log(`${String(t.week + 1).padStart(4)}  ${String(t.looking).padStart(7)}  ${String(t.applications).padStart(12)}  ${String(t.pile).padStart(4)}  ${String(t.hires.length).padStart(5)}`)
  }
}
