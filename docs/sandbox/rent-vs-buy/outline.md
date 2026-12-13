# Rent vs buy: beat outline (draft 2, 2026-12-13)

An outline, not a script: what each beat says, what is on screen, and which run figure it quotes. Every number comes
from `renders/sandbox/rent-vs-buy/stage4-seed20261213/summary.json` (path given per beat) or, for the three pairs we
follow, `pack/heroes.json` of the same run. Shares are said as "N in 10".

Draft 2 follows the review of draft 1: the rules beat is cut to 35 seconds, the ending has three dial notches plus the
10%-down check and a line for someone buying today, the model-written thoughts are replaced by balance-sheet plates,
and the summed "34,000" is gone.

## The claim

**At ten years, buying against renting is a coin flip. At thirty, the renter is ahead about seven times in ten, and
the reason is not the house: it is the down payment sitting in US shares for thirty years. Put that money in a savings
account instead and the buyer wins nearly 9 in 10.**

Three things decide a pair, and they are the three autopsy beats: the year you start, whether you stay put, and what
the other money actually does.

Title: **"Renting Beat Buying 7 Times in 10. Until We Changed One Number"** (or "…Here's the Catch"). Not tested yet.

## Beats

Target about 8:30. Each beat brings one new mechanism on screen; the pair, the city and the pile recur throughout.

### 0. Cold open: same street, six years apart (0:00–0:45)

- **Says.** Detroit, March 2006: two identical households, same pay, same house; one buys, one rents next door. Run
  ten years. Then the same two households starting in 2012. Of 96 Detroit pairs that started in 2006, no buyer was
  ahead after ten years. Of 96 that started in 2012, 94 were. Same city, same rules. So the argument about renting
  and buying is mostly an argument about which years you happened to live through. We ran this pair from every month
  since 1975, in three cities, plus ten thousand reshuffled futures. Three things decide who wins, and the third is
  the one neither side mentions.
- **Screen.** The two cardboard houses close up, amber and blue windows, a card in front of each: "WORTH $176K ·
  OWES $141K" and "RENTING · SAVINGS $61K". Years tick; in 2008 the first card's two numbers cross and the amber window
  drops to a dim ember. Camera travel to the 2012 street: amber brightens. Two small piles side by side: 2006 all
  blue, 2012 nearly all amber.
- **Figures.** `stage2.side2006vs2012.detroit.cohort`: 2006 at year 10 share 0 (n 96), 2012 at year 10 share 0.979
  (n 96). Plates: `pack/heroes.json`, hero `detroit-2006` (pair `detroit-c2006-03-1`): bought at $176k, 6.32%; March
  2009 worth $127k, owes $136k.
- **Count wording.** Never a summed total. Exact history starts every month from 1975-08 (San Francisco), 1975-11
  (Dallas), 1976-05 (Detroit); reshuffled futures are 10,002 pairs; buying today is another 10,002.

### 1. The bet (0:45–1:20)

- **Says.** First, the spreadsheet everybody uses: one smooth 3–4% a year for the house, 10% for shares. Feed those
  into our model and it matches that spreadsheet to about 1%. Now swap the smooth lines for fifty years of real
  prices, rents, mortgage rates and layoffs. Two rules are all you need for now. Both households earn the same and
  lose the same jobs in the same months. The buyer puts 20% down; the renter puts that same money in an index fund on
  day one.
- **Screen.** Two smooth cardboard ramps (house, shares) under the pair; they snap into jagged cut-outs of the real
  series. Then one plate beside each house: "20% DOWN" / "SAME $ IN AN INDEX FUND".
- **Figures.** `stage1.rows`: every year-3, 10 and 20 figure of the template video reproduced within 1.2%.
  `params.downPct` 0.2.
- **Held back on purpose.** Selling costs, moves and saving habits are introduced only in 4b and 4c, where they
  matter. How many views the template video has is not in our data: check before saying a number.

### 2. The false normal: year 10 is a coin flip (1:20–2:20)

- **Says.** Run every pair ten years. Buyers ahead in 5 of 10: in the exact history, in reshuffled history, and for
  someone buying today. Whichever side you are on, half the evidence agrees with you. That is why the argument never
  ends.
- **Screen.** The year-10 pile forms on the buyer-minus-renter ruler: one hump centred on $0, blue to the left, amber
  to the right. (This shot is in the test render, with equal-width bins.)
- **Figures.** `stage2.pooled` year 10: exact 0.519, reshuffled 0.513, today 0.509.

### 3. The break: year 30 (2:20–3:50)

- **Says.** Keep going. By year 30 the buyer is ahead in 3 of 10. Buying today, 2 in 10. And the cities split: in San
  Francisco's real history buyers still won 6 in 10; in Detroit's, 1 in 100. Detroit shows what happens on the way:
  by 2010 almost a third of its owners owed more than the house was worth, and of the buyers who started in 2007,
  one in seven lost the house to the bank. Our pair from the opening held on until 2016, then had to sell.
- **Screen.** The pile slides left as the plate runs YEAR 10 → 30. Then the three tables, each with its own year-30
  pile. Then Detroit on the calendar: in the 2005–2008 districts the amber windows fall to ember (owes more than the
  house is worth), some houses go grey and unlit. Back to the opening pair: "HOME LOST".
- **Figures.** `stage2.pooled` year 30: exact 0.288, reshuffled 0.304, today 0.223. `stage2.pooled.perMetro`, exact
  history year 30: sf 0.624, dallas 0.218, detroit 0.012. `stage3.calendar.metros.detroit[2010].underwater` 0.317.
  `stage3.distressByStartYear.detroit[2007]`: foreclosure 0.146 (n 96). Hero `detroit-2006`: sold in distress in month
  120 (March 2016); the median of the 11 Detroit-2006 buyers in 96 who lost the home.
- **Honest limit to say.** The model's owners fall behind far less often than real ones did (0.3–0.5% of Detroit
  owner-months in 2009–11 against about 10% at banks), so the dark houses are an undercount.

### 4. Autopsy (3:50–6:20)

**4a. The year you start.** Shown in the cold open; one line to name it, with San Francisco as the mirror image. 2006
buyers: 0 in 10 ahead after five years. 2012 buyers: 10 in 10.
- **Screen.** Hero `sf-2012` (pair `sf-c2012-11-0`): card runs from "WORTH $552K · OWES $442K" to "WORTH $1,052K ·
  OWES $340K" ten years on; the window brightens.
- **Figures.** `stage2.side2006vs2012.sf.cohort`: 0 and 0.99 at year 5.

**4b. Whether you stay put.** More than half of buyers sell at some point in thirty years, a quarter within ten.
Every sale costs 6% of the house, every purchase 3% more, and the loan starts again from month one. Buyers who never
sold ended ahead 34 times in 100. Buyers who moved and bought again, same household, same pay: 27 in 100, and with
about a tenth less wealth at the end.
- **Screen.** New mechanism: a house lifts off its lot, a toll plate drops where it stood, the household waits in a
  blue-lit house with an amber door, then lands on a new lot. Count the toll plates per street over 30 years.
- **Figures.** `stage3.pooled.boot`: `buyerSoldAny` 0.564, `buyerSoldWithinYears[10]` 0.266. `params.sellPct` 0.06,
  `closingPct` 0.03. `stage3.forcedSplit.boot`: "never sold" ahead at year 30: 0.341, wealth 7.8× start savings;
  "moved and sold, never split" (18% of buyers, 2.2 purchases on average): 0.270, wealth 6.9×.
- **Now clean.** Splits are their own row ("split": 32% of buyers, ahead 0.247), so this beat no longer mixes a move
  with a household breaking in two. The effect of moving alone is smaller than draft 1 implied: 7 points, not 8, and
  the renter twin moves too.

**4c. What the other money really does.** The spreadsheet renter invests every spare dollar for thirty years.
Surveyed households do not: 44 in 100 invest none of the monthly surplus. With real habits instead of the
spreadsheet's, today's buyer goes from ahead 4 in 10 to 5 in 10 at year ten. And habits decide who gets hurt:
households that invest nothing are forced out of their home four times as often as those that invest most.
- **Screen.** New mechanism: each month a coin leaves the house; it either drops into a glass jar that fills, or rolls
  off the table. Split the city by habit: jars row, no-jars row.
- **Figures.** `stage2.sweep.textbook.today[10]` 0.402 against `stage2.pooled.today[10]` 0.509.
  `stage4.groups.boot`: "invests none of the surplus" share 0.437, distress 0.102; "invests three quarters or more"
  distress 0.025.
- **But.** At year 30 habits barely move the answer: even if nobody invests a dollar of the surplus, the renter still
  wins 7 in 10 (`stage2.sweep.stress[0].invest0`: 0.316 / 0.295 / 0.276). So the monthly surplus is not what wins it
  for the renter. Which leaves one thing.

### 5. The twist: it was the down payment (6:20–8:30)

- **Says.** The renter's edge at thirty years is the down payment, in US shares, from 1975 to 2026: one of the best
  half-centuries any stock market has had. Three notches on one dial.
  1. As history ran: renter ahead 7 in 10.
  2. A cautious 60/40 mix: about even. Shares 2% a year worse: buyer ahead 5 to 6 in 10. Both: 6 in 10 or more.
  3. The down payment in a savings account instead of shares: buyer ahead nearly 9 in 10.
- **Says (second angle, 20 s).** Halve the lump instead. With 10% down, the way most first-time buyers actually buy,
  the renter starts with half as much in shares, and the buyer's year-30 score goes from 3 in 10 to nearly 5 in 10.
- **Says (buying today).** For someone buying this year the bar is higher: 2 in 10 as history ran, 4 in 10 if shares
  do 2% a year worse or the renter holds 60/40, and past even only if both. The rule to take home: buying beats
  renting when you would not have left that down payment in shares for thirty years anyway. Most people would not.
- **Says (what this does not count, 15 s).** Net worth is all we measured. Nobody can raise your rent or ask you to
  leave, the school stays the same, the walls are yours to knock down, and at sixty-five the housing bill is mostly
  gone. Those are real and they are not in the pile.
- **Screen.** A cardboard dial on the table with three marked notches. Each click, the year-30 pile slides across the
  $0 mark: left, centre, far right. Then a second, smaller dial "DOWN PAYMENT 20% → 10%". Hero `dallas-today` on its
  card: ahead at year 10, behind at year 30. End on the two houses of the cold open, both windows lit.
- **Figures.** `stage2.sweep.stress`, year 30 buyer ahead, exact / reshuffled / today: as in history
  0.288 / 0.304 / 0.223; shares 2% a year worse 0.588 / 0.527 / 0.444; 60/40 0.457 / 0.504 / 0.401; both
  0.631 / 0.656 / 0.572; renter keeps the down payment in a savings account 0.857 / 0.867 / 0.793.
  `stage2.sweep.sensitivity[downPct].lo` (10% down), year 30: 0.473 / 0.459 / 0.368.
  Hero `dallas-today` (pair `dallas-t00581`): buys at $401k, 6.67%; in today's dollars the buyer is $65k ahead at
  year 10 and $333k behind at year 30.
- **The catch to keep in the script.** Notch 3 is for households as surveyed. A renter who keeps the down payment in
  savings but invests every spare dollar of the surplus holds the buyer to 6 in 10, and to 4 in 10 if buying today
  (`stress[4].invest1`: 0.620 / 0.664 / 0.427). So the honest sentence is "the down payment, for people who save the
  way people really save", not "the down payment, full stop".

## The pairs we follow

No model-written thoughts on screen (the test run repeated two sentences about twenty times, and the Detroit pair
stopped losing its house once the model decided for it). Instead three pairs from the crowd run, each the median of
its story, with their balance sheet on a card by the house: `pack/heroes.json`.

| Hero | Pair | Picked as | Used in |
|---|---|---|---|
| `detroit-2006` | `detroit-c2006-03-1` | median of the 11 in 96 Detroit-2006 buyers who lost the home | 0, 3 |
| `sf-2012` | `sf-c2012-11-0` | median of the 60 in 96 San Francisco-2012 buyers who never sold | 4a |
| `dallas-today` | `dallas-t00581` | median of the 1,128 in 3,334 Dallas buying-today pairs ahead at year 10 and behind at year 30 | 5 |

Card dollars are the month's own dollars for the two history pairs. The Dallas pair lives in a reshuffled future, so
its card must show today's dollars (divide by `cpiRel`) and "YEAR N", never a date.

## Before the script

1. **Piles that are not exported yet.** Beat 5 needs year-30 piles for each dial notch and for 10% down; the pack
   holds only the as-history piles.
2. **Toll plates and coins (4b, 4c).** Sale and re-buy events are in `ticks/` for every household; monthly
   invested-or-spent amounts are kept for sampled households only. Enough for a street, not for a whole city.
3. **Title and thumbnail** test once the channel is chosen. The opening close-up of the pair is the thumbnail
   candidate.
4. **Read-through against the script rules:** promise before 0:45 (beat 0), each question answered at once, nothing on
   a plate that the voice also says, one event on screen at a time.
