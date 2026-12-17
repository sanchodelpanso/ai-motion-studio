# Results, 17 December 2026 (`mc/run.py 3000 full`)

3,000 draws of the parameters. Each first replays the real war; 1,679 that came out like it were kept (USSR holds, Moscow
holds, Japan and Turkey stay out, the war ends between September 1944 and March 1946). Each kept draw then ran three wars.

| | control (no switch) | no Kiev detour, straight for Moscow in August | Moscow falls, forced, 13 Oct–24 Nov 1941 |
|---|---|---|---|
| Moscow falls | 8.7% | 7.1% | 100% |
| USSR fights on | 85.8% | 88.9% | 46.7% |
| USSR collapses / signs | 10.5 / 3.8% | 9.1 / 2.0% | 41.5 / 11.8% |
| Japan attacks | 1.7% | 0.7% | 13.7% |
| End of the war, median (10–90%) | May 1945 (May 44–Aug 45) | May 1945 | June 1945 (Feb–Sep 45) |
| Still fighting on 6 Aug 1945 | 8.6% | 9.5% | 20.6% |
| Berlin taken by the West / the USSR | 37 / 11% | 35 / 13% | 89 / 0% |
| Germany undefeated in 1948 | 0 | 1 run | 0 |
| North–south trains a day, 6 months after | (108 in the filmed run) | | 36 |

## What can be said

- **Holds over every assumption sampled:** Germany loses anyway. Losing Moscow moves the median end by about a month.
- **Holds, with a warning:** after the fall the Western Allies reach Berlin and the Soviets do not. Warning: the rule-driven
  Soviet command is weaker than the real one (11% to Berlin in the control, 60% when it follows the real orders).
- **Cannot be said:** whether the USSR would have survived. It depends on how much strain the state could take. The real war
  only shows it survived a peak of about 0.5 (summer and autumn 1942). Fights on after the fall: 0% of runs with the breaking
  point at 0.3–0.5, 6% at 0.5–0.6, 33% at 0.6–0.7, 71% at 0.7–0.8, 91% at 0.8–1.0.
  With an earlier, narrower range (top 0.72) the total was 10%, not 47%. Never quote 47% alone.
- When it breaks, it breaks at once: median 14 December 1941, 90% by 4 January 1942.

## Against the pack's check-only table

| | pack | model | |
|---|---|---|---|
| USSR fights on | 75–90% | 47% (0–91%) | below; see above |
| Armistice | 5–15% | 12% | inside |
| Collapse | 3–10% | 42% | far above, same cause |
| Japan attacks in 1942 | 10–25% | 14% (any year) | inside |
| Turkey joins | 3–10% | 2.5% | below |
| Leningrad by end 1942 | 25–45% | 15% | below |
| North–south rail | down 20–40% | down about two thirds | above: no repair on the bypass lines |
| Soviet arms output 1942 | down 10–25% | tanks down 16% | inside |
| Landing before mid-1944 | 15–30% | 41% | above; the control has 54% |
| Bomb used if still fighting | 60–85% | 96% | above |

## Where the model is wrong (`calibrate/check.py 24 --hold`)

- Front line: 17% of region-weeks on the wrong side (16–18% on held-back regions). The filmed run (seed 100, the best of 200) has
  65 of the 66 dated regions right on 1 December 1941. It misses Tikhvin (German 8 November to 9 December 1941). An earlier
  "24 of 24 key cities" was wrong: the key list in `viz/export.py` had Tikhvin as Soviet.
- Too low: Soviet losses over the war (8.7 million, real 11.4), in 1942 (2.75, real 3.26); German dead in 1943 (470,000, real 701,000).
- Too high: German losses October–December 1941 (438,000, real 280,000).
- Stalingrad never falls; Kiev falls about 6 weeks early; about 1 replay in 5 ends the war in 1943 (the filter drops those).
- Real front dates (`data/inputs/real_front.csv`) are from general knowledge: check before quoting one.

## Rules changed after the first Monte Carlo, and why

1. The breaking point's range ran to 0.72, a cap with no source just above what the real USSR survived. Now 0.3–1.0.
2. Moscow's defence lines protected a German garrison too. Now only the Soviet one.
3. The Soviet command had no objectives under rules, not even a lost Moscow. It now goes for the capital, then the largest lost regions.
4. The Allied landing always worked. It is now put off while too many Germans stand in the West.
5. A city cut off by rail could hold for ever. It now weakens.

1 and 4 change results and were made after seeing some; both directions are reported above.

## What the fall rests on (17 December 2026, corrected run `full2`)

Bug fixed in `sim/manpower.py`: after the Soviet state broke it kept calling up men and rebuilt an army of six million. The same 1,679
wars are still kept. The broken wars now end differently; figures above this section for them are from the old run.

- **August drive** (`mc/what_breaks.py august`): Moscow falls in 1941 in 0 of 1,679 kept wars, and in 28 of all 3,000 (36 with the real orders).
- **Put back** (`putback`): USSR fights on 784; trains back 921; no shock of losing the capital 1,346; leader safe 902.
- **Breaking point** (`pin`): fights on after the fall in 220 at 0.60, 947 at 0.70, 1,510 at 0.85. The real war survives in 1,151 at 0.50.
- **Piles** (`mc/piles.py`): USSR breaks 895 (697 fall apart, 198 sue for peace); holds 559; holds with a Japanese attack 220; retakes Moscow 5.
  The breaking point does the sorting; truck range does not (45% against 48%).
- **Berlin**: with real Soviet orders 1,010 of 1,679 without the fall, 0 after it. Also 0 at breaking points 0.5, 0.7, 0.85 and 1.0.
- **Germans sent west after a break** (`west`): about 35% now, and Germany loses all 895. At 50%: bomb 702, undefeated in 1948 168, West 25.
- **Normandy, wars 172 and 402 (breaking point 0.60)**: the same 1.4 million Germans in the West. `landing_odds` (1.95 and 1.16) decides; swapped, the endings swap.
- **Why no Soviet Berlin**: not the trains (put back, still 0). The German army in the East is about 1.08 million men bigger in May 1944 than in the same war with Moscow (716 of 717 wars where the USSR holds); German dead 2.2 against 3.8 million.
- **Comebacks**: the five sit anywhere on the breaking point (0.59 to 0.79) and truck range; all date from 25 March to 5 August 1945.
