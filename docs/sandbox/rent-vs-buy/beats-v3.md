# Rent vs buy, cut 3: a live simulation run (2026-12-14)

Why cut 2 failed (creator, 12-14: "most boring video so far"; outside review pasted the same day):
- two pictures (a pair of houses, a pile on a ruler) for 5 minutes, front-on, beige on beige;
- a stream of ~20 spoken ratios, with the verdict given by 0:45, so nothing is left to find out;
- the story was told while the drawing stood still (cards frozen while "ten years" passed);
- the one living mechanic (the ruler sorting, the dial pushing the pile) came too late and too small.

## Rules for this cut

1. **Something happens every 3 seconds or less**: a counter ticks, a light goes off, a thing drops, the camera
   changes grammar. No shot holds still for over 3 s while the voice talks.
2. **A dramatic change every 20–30 s at most**: a crash, a sale, a rewind, a switch thrown, a new stage.
3. **We run the simulation on screen, we do not report it.** The outcome is unknown until the clock gets there. The
   verdict ("renters win 7 in 10") arrives at 3:30, not at 0:45.
4. **About seven spoken numbers in the whole film**: 50/50 at year 10, 3 in 10 at year 30, 9% to sell and buy again,
   still 7 in 10 when renters spend the surplus, 6 in 10, 9 in 10, 2 in 10 today. Every other figure is on a live
   counter, never read aloud.
5. **Each chapter has its own stage** (light, table colour, camera grammar), after the reference sheet of 12-14:
   dark spotlight studio, cream paper, cool blue-grey, warm tan, a split warm/cool table, dark navy city.
   Three camera grammars: street-level macro on one pair, high-angle sweep over a city, clean front elevation for the
   ruler and the switches.
6. **One persistent scoreboard, physical**: a tug-of-war rope between an amber house and a blue house over a 0–100
   rail, plus a flip-clock date drum. It stands raised behind the subject, never on the floor among houses.
7. **Sound follows the sim**: a clock tick that speeds up with the sim, a thud and an electrical click when a light goes out,
   wooden clacks as houses drop into ruler bins, a tape rewind, one second of silence before switch 1. Music
   changes with the chapter: dread in 2008, warmth in 2012, tension under the switches.
8. **Money on screen is the run's own** (summary.json, pack/heroes.json, the run's households, data.mjs re-runs).
   The reference sheet's dollar figures were only examples.
9. Length: about 8½ minutes (the creator: five minutes is too short for this topic).

Voice fixes: years as words in `say` ("nineteen seventy-five"); no number glued to the next sentence (the
"27… 7" clip).

## Chapter 1 · One pair, two starts (0:00–2:05) · dark spotlight studio, street-level macro

Heroes: `detroit-2006` (pack/heroes.json: underwater from month 28, job loss months 90–124, repair $5,170 at month 3
and $3,980 at month 108, forced sale month 120 for cash) and a new hero `detroit-2012` (the Detroit 2012 cohort pair at the
median of those ahead at year 10, picked by the same rule in heroes.mjs).

| # | Scene | Seconds | What happens (each line ≤ 3 s apart) |
|---|---|---|---|
| 1 | cold-open | 0–20 | Black. A spotlight snaps on (click). Two cardboard houses drop onto the table, one after the other (thud, thud). Flip clock reads MARCH 2006. Buyer's window warms amber, renter's goes blue. The rope between them sits dead centre, 50 / 50. |
| 2 | press-play | 20–50 | PLAY: the clock drum rolls month by month (tick). WORTH, OWES and SAVINGS plates count live. Month 3: a small repair brick drops on the buyer's roof (−$5,170). 2008: the studio cools, the city behind dims block by block. Month 28: OWES passes WORTH, the WORTH plate flips red: UNDERWATER. |
| 3 | job-loss | 50–80 | 2013: the buyer's house tilts on its shelf; the glass coin tube (savings) drains coin by coin. Four months behind. Month 120: the light clicks off, a red flag drops on the roof: FORCED SALE. Rope swings hard blue. |
| 4 | rewind | 80–105 | Tape rewind: the clock spins back, the flag lifts, the light comes back on, the brick flies up. MARCH 2012. PLAY at 4×: the studio warms, WORTH climbs past OWES, the rope swings amber. |
| 5 | the-question | 105–125 | The two runs side by side on the table (dark house, lit house). "Same house, same rules. Only the start month changed." Then the camera lifts off the pair, and behind it the table goes on: thousands of houses. The promise: we run ten thousand futures; three things decide who wins, and the third is the one nobody argues about. |

## Chapter 2 · Ten thousand futures (2:05–3:40) · cool blue-grey table, high-angle sweep

| 6 | the-machine | 15 s | Two smooth ramps (house, shares) drawn by a spreadsheet; our model matches it (plate: WITHIN 1%); then the ramps shatter into 50 years of real prices, rates and layoffs. |
| 7 | three-cities-run | 30 s | San Francisco, Dallas, Detroit side by side. The calendar runs from 1975 (fast tick). Lights spread through new districts year by year; 2008 rolls a wave of dark through Detroit. The rope moves between the real checkpoints (years 5, 10, 20, 30 of the run; it shows its number only at a checkpoint). |
| 8 | pause-at-ten | 15 s | PAUSE at year 10: the rope sits at 50 / 50. "Half the evidence agrees with you, whichever side you're on. That is why the argument never ends." |
| 9 | resume-to-thirty | 30 s | RESUME at 10×: the tide turns blue. At year 30 the houses lift off the cities and pour onto the BUYER − RENTER ruler (clacks), sorting themselves: 3 in 10 buyers ahead. San Francisco's houses land mostly amber, Detroit's nearly all blue (counters only). |

## Chapter 3 · Switch on real life (3:40–5:50) · a new stage per beat, warm macro

Each beat is one real household of the run (heroes, or new heroes picked by rule), one event, one stage.

| 10 | the-spreadsheet-lie | 10 s | The textbook pair walks a straight cardboard road; nothing ever goes wrong. |
| 11 | buffer | 20 s | Dark stage, spotlight (ref 1): JOB LOSS. The emergency-fund tube drains; the gauge reads months of buffer left. |
| 12 | repair | 15 s | Cream stage (ref 2): a red brick with the real repair cost smashes the roof (dallas-today, year 4, $12,792). |
| 13 | moving-day | 15 s | Pale blue stage (ref 3): the landlord does not renew; the renter's house slides along a path to a new lot, boxes falling off (cost: a month's rent). |
| 14 | refinance | 20 s | Warm tan stage (ref 4): two lanes; a gate opens for the buyer when rates fall: REFINANCED 4.07% (dallas-today, year 4, with $49,974 cash out). |
| 15 | selling-costs | 20 s | Split warm/cool stage (ref 5): a house tears in half across the line as it is sold: −6% SELLING, then −3% BUYING again. Spoken: 9% to sell and buy again. Counter: more than half of buyers sell at some point. |
| 16 | forced-sales | 20 s | Navy city (ref 6): red flags pop up on forced-sale houses; the ones that saved nothing go dark four times as often (counter: 10% vs 2.5%). |
| 17 | back-to-the-pile | 15 s | Pull back to the year-30 ruler: with real life on, the pile hardly moves. Renters still ahead 7 in 10. |

## Chapter 4 · The control board (5:50–7:45) · dark studio, clean front elevation

The year-30 pile on its ruler with three big cardboard switches in front (all from data.mjs re-runs).

| 18 | the-board | 15 s | Three switches, all off. "Three numbers. Watch which one moves the pile." |
| 19 | switch-1 | 25 s | RENTERS SPEND THE SURPLUS. Build it up: surely this saves the buyer. One second of silence. Flip: the pile barely shifts. Still 7 in 10. |
| 20 | switch-2 | 25 s | SHARES 2% A YEAR WORSE. Flip: the amber wave surges across zero: 6 in 10 buyers. |
| 21 | switch-3 | 25 s | DOWN PAYMENT IN SAVINGS. Flip: the pile floods amber: close to 9 in 10. "It was never the monthly savings. It was the down payment." |
| 22 | buying-today | 30 s | Reset to real history, then a final live run from August 2026 at 6.67%: dallas-today pair, its repairs, its refinance, its pay-off. The rope ends at 2 in 10. |

## Chapter 5 · The rule, and what the pile cannot see (7:45–8:30) · warm studio

| 23 | the-rule | 20 s | The down payment as a single cardboard brick moved between two piles: buy when you would not have kept it in shares for 30 years anyway. |
| 24 | not-in-the-pile | 25 s | Props pop up one per reason (a lock: nobody can make you leave; a school; walls you can paint; a paid-off deed at 65), then the camera pulls back over the whole lit city. |

## Build order

1. Pilot: chapter 1 (scenes 1–5): new parts (scoreboard rope + flip clock, live plates, coin tube, repair brick,
   flag, spotlight studio, rewind), voice for chapter 1, frame strips, four reviews plus a fifth check: "every 3 s
   something changes" measured from the strips. Creator looks at it before chapter 2 is built.
2. Then chapters 2–5, one at a time, the same way.
