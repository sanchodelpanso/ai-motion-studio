# "Take Moscow away": video plan (17 December 2026, waiting for the creator's yes)

> The plan for the whole film is now `full-plan.md` (updated 17 Dec with the storytelling/visual polish pass and 3-scene Act 1: `take-moscow-away`, `the-history-test`, `three-thousand-worlds`). This file keeps earlier notes from the first two-scene draft; its chapter table and narration lines below are historical archive.

Simulation: `scripts/sandbox/moscow1941` (how to run: `CLAUDE.md`; numbers: `RESULTS.md`). Every figure below is from there.

## The angle in one sentence

Take Moscow out of the 1941 war and watch what actually breaks: not the front line first but the railways, and the question
stops being "does Germany win" and becomes "who gets to Berlin".

**Why it is new.** There are many "What if Germany took Moscow" videos (best found: 151k views); they tell one story. Two
recent ones sell "500,000 simulations" (Front Line Odds; RealityMargin, 314k views), and both say their odds per turning
point are their own estimates. Ours types in no outcome: armies, trains, factories and rules run week by week, live on
screen, and any set of rules that would have broken the real Soviet Union is thrown out first.

**What the viewer leaves with.** A capital is a railway junction. Losing it hurts for a reason you can see. And one honest
"nobody can know", shown as a dial instead of hidden in a percentage.

Working title: *We Took Moscow Out of WW2. Germany Still Loses.* (this gives the result away; alternative: *What Actually Breaks If
Moscow Falls?*). Length: 8–9 minutes.

## The one world

A cardboard war table seen from the front and above (constant angle, only pans and zooms). Regions are cut card: brick red
= Soviet, slate = German; the colour sweeps across a region from the side it is attacked. Counters = 100,000 men each. Four
small tanks = the four panzer groups. Railways are lines with lit trains. Moscow is the only city with a skyline. A date
plate stands at the front edge. No people, no hands: pieces move themselves.

## Chapters (a new mechanism in each)

| # | Chapter | What the viewer watches | What it rests on |
|---|---|---|---|
| 1 | Take Moscow away | The real 1941 plays; the front stops at Moscow. Then the city lifts out of the map and the trains stop at the hole. | filmed run, seed 100 |
| 2 | Is the machine any good? | The run beside the real front line, city by city; a bad set of rules is thrown off the table. | 65 of 66 dated regions right on 1 Dec 1941; 1,321 of 3,000 draws thrown out |
| 3 | Could they have taken it? | No Kiev detour. The trucks stretch from the railhead like elastic until nothing arrives. | city falls in 7% of those wars, 9% with no change |
| 4 | The hole | Moscow gone for good. North–south trains squeeze through one bypass. | 108 trains a day → 36 |
| 5 | Does the country break? | A strain gauge with five weights. The breaking point is a pin we can slide, because nobody knows it. | fights on 0% → 91% as the pin moves; if it breaks, mid-December 1941 |
| 6 | If it holds | The front sits far east; the West lands, and drives alone. | end May 1945, the same as without the switch; Berlin to the West in 779 of 784 |
| 7 | If it breaks | Germany's army goes west, some landings are put off, August 1945 arrives. | still fighting in August in 36%; the war ends by atomic bomb in 189 of 895 |
| 8 | Who got to Berlin | Two maps of Europe side by side: the real 1945 line, and ours without a Soviet zone. | Soviets in Berlin: 0 of 1,679 after the fall |

Said out loud in chapter 8 or earlier: our rule-driven Soviet command is weaker than the real one, so "never" is the
model's word, not history's.

Spoken numbers, whole film: three thousand wars, half the trains… (about seven; the rest are live counters).

## Scene 1, the test: "Take Moscow away" (about 30 s)

| Words | What happens on screen |
|---|---|
| "Autumn, nineteen forty-one. City after city falls, and the German army closes in on Moscow. Then it stops." | The date plate runs June → 1 December. Slate sweeps over the red regions in the order the run took them; the four tanks roll; counters follow. On "stops", everything stands one region short of Moscow's lit skyline. |
| "So what if it hadn't? We rebuilt that war as a machine. Every army, every factory, every railway. And look where the railways meet." | Closer. "Army": the counters hop in a wave. "Factory": chimneys rise and stay. "Railway": the lines light up, trains flow. "Meet": the nine lines into Moscow brighten. |
| "Now we reach in, and take Moscow away." | Push in, finished before "take". The whole region with its skyline rises out of the map and leaves a hole. |
| "We ran what happens next more than sixteen hundred times. The first thing to break isn't the army. It's the trains. And in the end, it changes who gets to Berlin." | "Ran": the skyline goes dark. "Trains": the rest of the table dims, trains stand in queues round the hole. Then one pull back west, to Berlin. |

"Changes who gets to Berlin" rests on West 37% / USSR 11% without the switch against 89% / 0% with it (RESULTS.md, with its warning).

On-screen text: the date plate, MOSCOW, and four more city names. No caption repeats the voice.
Honest limits for this scene: rails are the model's main lines, not every line; a region changes hands whole, the sweep
inside it is drawn; the trains are drawn, their stop is the model's rule (a line through a lost city is cut).

### Assets and motion, second pass (17 December 2026)

- Models in Blender, `blender/models/m41-*` on one kit (`m41-kit/kit.py`): Moscow before the war (Kremlin, St Basil's,
  bell tower, blocks), Brandenburg Gate, tank with a turning turret, steam goods train, factory, German and Soviet helmets
  (one helmet = one army), pine. `takes.mjs` reads each `latest.json`.
- `video/look-table.js` is the scene's finish over Cardboard. Its smooth edges are drawn 1.6 times larger and scaled down:
  4x MSAA here dropped about one frame in nine from captures.
- Map: snow from October (a tint, so the two sides still read), forests, rivers, railways with sleepers, a stepped pit.
- Motion: armies and tanks travel their recorded routes; the region strains, tears loose with dust, then hangs; the city goes
  dark west to east; trains brake one behind another into red queues.
- Drawn, not simulated: smoke, dust, snow, forest places, tanks and armies nudged apart. At most 14 of Moscow's armies show.

## Scene 2: "Can we trust it?" (built 2026-12-17, 59.8 s)

Words, events and their cue words: `scripts/sandbox/moscow1941/video/board.mjs`. Staging: `takes.mjs` (`can-we-trust-it`), parts `check.js` (cord, pins, tally, sliders) and `wars.js` (3,000 cards).

Every card is a real run playing its own map (`viz/wars.py`). 3,000 run, 1,679 kept, 1,321 thrown out: USSR broke 659, Japan attacked 148 more, ended outside the window 483 more (nearly all too early), Turkey only 31 (falls with them, not named in the voice). The three tagged cards are seeds 1425 (USSR collapsed Aug 1942), 1427 (Japan in, May 1943) and 1430 (over Nov 1943). The sliders show the real 76 numbers of runs 1-5. Tikhvin is the one miss of 66. "One place in six" is the whole-war map error (15.3% for this run, about 17% mean).

Scene 1 says "more than sixteen hundred times" (was "three thousand"): only the 1,679 kept wars were run on without Moscow.

## The finish pass (17 December 2026, from the creator's two reviews)

- Scene 1 is 32.8 s, scene 2 57.5 s. Six lines re-voiced with delivery tags (`[emotion:slow] [seed:N]` in `board.mjs`).
- Light: low amber in September, steel by December (`season`), far tilt-shift blur (`lens`, `near`), snow with depth, vignette .14.
- Under Moscow: a machined socket with pins, meshing gears and lamps (`sculta/models/m41-socket`); signals fall to red along the cut
  lines (`sculta/models/m41-signal`).
- End of scene 1: red and green arrows run at Berlin and neither arrives. A question, never a result: the runs do not settle it.
- "One place in six": the date runs to April 1945 and the run's real misses ring red each month (55 of 66 right at the end;
  `misses` in `wars-data.js`, seed 100 against the dated table).
- The map shrinks to a card, is redrawn as a flat card west to east (`wipe`), and becomes 3,000.
- Sound: `video/sound.mjs` (cues, effects, music, place, mix). One local bed at 0 dB under ducking, silent while Moscow is pulled out;
  21 effects on the words. Moving a word or re-voicing: run `cues`, `effects`, `place` again.

## Sources to check before the full script

The pack's tables (Harrison, Krivosheev, the planners' conditions) carry their own confidence column. Front dates in
`real_front.csv` are from general knowledge. The map's borders are hand-drawn, to about a third of a degree.

## Needs the creator

1. The angle, and whether the title may give the result away. 2. The look (painted war table), judged on scene 1.
