# Simulation channel: which topics are open (2026-12-13)

First pass for the "Living Simulation Sandbox" idea. Two questions from the creator: which old hits has nobody
updated in 6–12 months, and which topics are remade all the time without a real angle.

**Not a final plan.** How it was measured:
- Two runs of `node scripts/youtube-gaps.mjs` on 34 topics. The first without a sign-in (yt-dlp, loose search, dates
  for half the topics). The second on the YouTube Data API after the creator re-connected (search sorted by views,
  all time and last 12 months, full dates and channel sizes; 6,894 quota units). The API's search is stricter, so its
  counts are lower; where the two differ, both figures are given. Plus `node scripts/youtube-terms.mjs` on 60 phrases.
- TubeBuddy tag scores for 24 title phrases (section 5), read with the token from the app's storage. Its outlier
  lists were not pulled.
- Search shows the top ~50 survivors per query. Titles are not facts.
- Raw output: `renders/youtube-research/gaps-2026-12-13.json` (34 topics, API) and `…-hiring.json` (four plainer phrases).

## 1. The format works, under a question title

| Video | Channel (subs) | Views | Uploaded |
|---|---|---|---|
| Why Traffic Stops for No Reason, and How One Driver Can Fix It (7:28) | FibreandMatrix (3.3k) | 4.5M | 2026-10-13 |
| Why Do Traffic Jams Happen for No Reason? (6:35) | The Universe Disagrees (14k) | 1.0M | 2026-10-12 |
| I Simulated The Worst Driving Habits That Cause Traffic | FibreandMatrix | 83k | later |
| Why New Cars Make Traffic Jams Worse | FibreandMatrix | 1k | newest |
| Why Closing a Road Can Speed Up Traffic (Braess) | The Universe Disagrees | 10k | later |

A 3k-subscriber channel got 4.5M with a 2D traffic simulation two months ago. Its other videos sit at 400–7,600.
So the format can break out from nothing, the topic decides, and the second and third video on the same topic
fall 50× each time.

The "I Simulated 1,000 …" title is a different story. It works for fantasy worlds (zombie apocalypse 2.5M, a planet
for 4 billion years 857k; channel Simulated, 10k subs, 16k–406k a video). For economics it is already flooded and dead:
How On Earth? (10 videos, 3–9k views), Humanity Simulated 1k, Dotcrowd's traffic version 1.6k. The videos on everyday
topics that hit all carry the viewer's own question: "Why Traffic Stops for No Reason", "If Everyone's Hiring… Why
Can't You Get A Job?" (381k from 13.9k subs).

## 2. Corrections to the pasted summary

- **Traffic is not quiet in 2026.** It had its hit in October (above), plus MythBusters 1.7M in September and LEGO
  traffic 5.7M in March. The window was just used.
- **Plane boarding is not wide open.** TED-Ed (421k) and MythBusters (271k) both remade it in August 2026. Small
  remakes get about 1k.
- **Queues and checkouts have no proven hit at all**: 40 of 40 uploads this year under 10k, best ever 159k. Same for
  buses in threes (best 2k) and elevator dispatch (best 11k; the 8M elevator video is about the machine).
- Dating apps (6.7M, July 2023, nothing since) and supply/demand (Primer 4.9M, 2019, nothing since) hold up as stated.

## 3. The topics, by the creator's two tests

**A. Old hit, not updated**

| Topic | Old hit | Last 12 months | Read |
|---|---|---|---|
| Dating app maths | 6.7M, Memeable Data (277k subs), 2023-07, 41 months ago | On the maths/algorithm: 0 over 100k (API), best 17k. "Dating apps" at large: 21 over 100k, all stunts and stories (fake-profile tests 3.2M, 2.8M) | Open. The interest is there, the data video has no successor. |
| Airline overbooking | 2.6M TED-Ed 2016-12; 2.3M Wendover 2017-04; last 1M+ 87 months ago | No explainer over 100k; a 254-sub channel got 15k in December with "The Airline Offers $400 for Your Seat" | Open, and remade constantly with the same title. |
| Supply and demand, simulated | 4.9M, Primer, 2019-04; Krafer (68k subs) market simulation 1.2M, 2025-05 | 0 over 100k; 17 of 18 under 10k | Open, but abstract: needs a concrete object (tickets, rides). |
| More lanes / induced demand | 2.0M, Not Just Bikes, 2024-02 | 1 over 100k (143k) | Open, but traffic was just used. |
| Stable marriage / matching | 969k, Numberphile, 2014 | 0 | Fold into the dating video, not its own. |
| Game theory, prisoner's dilemma | 29M, Veritasium | 0 over 100k; 39 of 39 under 10k | Trap: everyone remakes it, nobody is watched. |
| Six degrees, commons, segregation, voting | 4–10M each, old | 0–1 over 100k | Textbook names; no pull this year. |

**B. Remade constantly, in demand, never as a mechanism you can watch**

| Topic | This year's hits | What they all are | Read |
|---|---|---|---|
| Hiring and AI | "ai hiring": 17 over 100k, 7 of them from channels under 50k subs, all since October: "I Sent an AI to My Job Interview. So Did the Company." 7.3M (42k subs), "I Tried to Fail an AI Job Interview…" 2.8M (7k subs), "AI Hiring Has Completely Backfired For Companies" 2.1M (12k subs). "job market broken": 21 over 100k. | Stunts, commentary, news | Strongest demand of all 34, and small channels are getting it. No simulation exists. It is a wave about two months old, so it rewards being early. |
| Dynamic pricing | 12 over 100k (API): 2.1M (2026-01), 1.7M (2026-11), 1.2M (2026-06); none under 10k in the top list | Journalism, big channels | Open for a simulation; no small channel has broken through yet. |
| Gig pay (Uber) | 8 over 100k: 1.6M, 1.4M (2026-08); 5 small channels over 50k, all driver tips | Investigations | Open; overlaps pricing. |
| Housing and rent | 5 over 100k: 1.5M and 908k (2026-09), 405k | Essays by 600k+ channels | Open; political. |
| Tipping | 11 of 30 over 100k | Rants | Demand yes; the mechanism is thin. |
| Concert tickets | 3 over 100k: 251k, 195k, 133k | Rants | Open: scalper bots are a natural simulation. |
| Crowd crush | braintruffle 1.3M (2026-03), a physics treatment | Already done well this year | Taken. |
| Wealth inequality, simulated | 4 over 100k, none of them the "everyone starts with $100" kind | The simulation versions are the dead clones | Avoid. |

## 4. Proposed order (for the creator's yes or no; nothing is scripted)

1. **Hiring.** The demand is the largest and every video blames the companies' AI. The rough model in
   `scripts/sandbox/job-market.mjs` points the other way: hiring gets worse the moment seekers' AI makes applying
   free (the pile goes from 80 to 980 resumes in five weeks, the best tenth wait 14 → 24 weeks), the screener
   *helps*, and a cap of two applications a week nearly repairs it. That is a claim the top videos don't make.
   It rests on weights I chose, so it needs real figures before it is a script. Title as a question, not "I Simulated".
2. **Dynamic pricing**: two sellers' pricing bots that learn to keep prices high without ever talking.
3. **Dating apps**: the 2023 hit's numbers, then the app tuned for revenue instead of matches.
4. **Airline overbooking**: why selling a seat twice is the cheaper mistake.
5. **Concert tickets** or **rent control**.

Hold: traffic (until a new angle; "self-driving cars in traffic" shows no demand yet, 2 over 100k, neither a
simulation), elevators, checkouts, buses, game theory, wealth simulations.

## 5. TubeBuddy: title words (volume / competition / score, each 0–100, for VisuPlain)

| Topic | Phrase | Volume | Competition | Score |
|---|---|---|---|---|
| Hiring | job market 2026 | 75 | 50 | 83 Excellent |
| | why can't i get a job | 36 | 46 | 57 Good |
| | ai resume | 89 | 72 | 43 Good |
| | why you can't get a job | 20 | 53 | 42 Good |
| | ai hiring | 70 | 74 | 37 Fair |
| | job market | 86 | 83 | 35 Fair |
| | ai job interview | 83 | 86 | 21 Fair |
| | ghost jobs | 23 | 96 | 6 Poor |
| Dating | why men get no matches | 30 | 32 | 66 Very good |
| | tinder algorithm | 30 | 49 | 51 Good |
| | dating app algorithm | 13 | 33 | 34 Fair |
| | dating apps | 100 | 90 | 19 Poor |
| Pricing | surveillance pricing | 23 | 55 | 36 Fair |
| | dynamic pricing | 66 | 90 | 16 Poor |
| | surge pricing | 45 | 96 | 8 Poor |
| Tickets | why concert tickets are so expensive | 33 | 45 | 56 Good |
| | ticketmaster | 89 | 80 | 37 Fair |
| Airlines | overbooked flight | 29 | 80 | 22 Fair |
| | why airlines overbook | 9 | 67 | 10 Poor |
| Housing | rent control | 74 | 90 | 16 Poor |
| | housing crisis | 55 | 90 | 15 Poor |
| Traffic | why traffic jams happen | 11 | 23 | 30 Fair |
| Format | simulation | 94 | 94 | 15 Poor |
| | i simulated | 89 | 96 | 12 Poor |

Reading: these are search scores, and the hits on these topics come from Home and Suggested, so they choose title
words, not topics. Hiring is the only topic with a phrase that has both volume and room ("job market 2026"; a 2027
version will exist in weeks). Dating has a clean low-competition question ("why men get no matches"). Pricing,
housing and overbooking have no searchable phrase with room: they would live on recommendations alone.
"why traffic jams happen" scores volume 11, and that video got 4.5M: low search volume does not rule a topic out.

## 6. The creator's three corrections (same day) and the re-rank

1. **Browse, not search.** Our own videos get most of their views from Home and Suggested. The tag scores in
   section 5 stay as title-word hints only; they no longer rank topics.
2. **A static remake does not close a topic.** TED-Ed's boarding video is still-image explanation; the target here is
   high-fidelity visuals with a live simulation. So "taken" now means a recent hit that is itself a live simulation:
   traffic (FibreandMatrix, 2026-10) and crowd crush (braintruffle, 2026-03). Plane boarding is open again.
3. **Aim at the best-paid topics.** YouTube pays by the advertiser, and the advertisers who pay most buy money
   topics: investing, mortgages and real estate, insurance, credit, tax, retirement, then careers and business
   software. Everyday curiosities (traffic, boarding, elevators, queues) sit in the low bracket, dating in the middle.
   This is general knowledge of ad rates, not measured: other channels' revenue is not readable, and ours is too
   small to tell.

Scan of nine money topics (API, `renders/youtube-research/gaps-2026-12-13-money.json`; the daily search quota ran
out at the tenth):

| Topic | Last 12 months | Small channels (<50k subs) over 50k | Best small-channel hits |
|---|---|---|---|
| Rent vs buy | 21 over 100k | 9 | "Renting Vs Buying a Home - The Real Math" 2.4M (32k subs, 2026-07); "…After 60 — The Real Math" 2.2M (33k subs, 2026-10) |
| Compound interest / retirement | 11 over 100k | 7 | "The EXACT Moment You No Longer Need To Invest For Retirement" 461k (32k subs); "We Were Wrong About Compound Interest" 243k (37k subs) |
| Day trading | 16 over 100k | 5 | "Your Life at Every Level of a Day Trader" 784k (15k subs) |
| Mortgages | 8 over 100k | 4 | "Your Life at Every Level of a Reverse Mortgage" 145k (2k subs) |
| Tax brackets | 5 over 100k | 2 | yearly IRS news, 1.2M (37k subs) |
| Index funds vs picking | 20 over 100k | 2 | mostly giants' beginner guides |
| Credit scores | 9 over 100k | 1 | "Your Credit Score Drops Even When You Pay On Time" 1.3M (68k subs) |
| Insurance | 2 over 100k | 0 | interviews; no explainer |
| Salary negotiation | 0 over 100k | 0 | last hit 23 months ago |

Money topics are where small channels reach viewers most often of everything scanned today, and they are the
best-paid. They are not stale: "X vs Y — the real math" is a live format (also "Leasing Vs Buying A Car" 835k).
Whether those videos are spreadsheets on screen or real simulations is not checked yet; that decides the angle.

**Re-ranked candidates** (pay bracket × Home reach for small channels × no live simulation yet):

1. **Rent vs buy, simulated**: thousands of households live 30 years both ways. Top bracket, 9 small-channel hits.
2. **Hiring and AI**: high bracket (careers, recruiting software), the two-month wave, the model already drafted.
3. **Retirement / compounding**: the same households, sequence of returns. Top bracket, 7 small-channel hits.
   Statistics for Finance episodes 1–3 (fat tails, the coin game) belong here as simulations.
4. **Day trading**: 1,000 traders with no edge; who looks like a genius after a year. Top bracket.
5. **Dating apps**: middle bracket, but the 6.7M hit has no successor.
6. **Plane boarding with the airline's revenue**: low bracket, large old hit, only static remakes.

## 7. Still to do


- For the pick: `node scripts/youtube-coverage.mjs` on its top ten videos, and a frame sheet of each, to see what
  they say and whether any is a live simulation.
- Tomorrow (quota): inflation, plus car lease vs buy, insurance pricing, pay rises vs job hopping.
- TubeBuddy outlier lists (FibreandMatrix, Simulated, Primer, Memeable Data, Silicon Money), if wanted: their
  channel pages already show the same picture (one hit, the rest 50–1,000× lower).
