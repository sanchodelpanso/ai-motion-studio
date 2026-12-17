Moscow 1941 simulation: model spec and data pack
13 Dec 2026 · @Alex
How to use this pack in Claude Code
Save this doc as Markdown at docs/SPEC.md in a new repo and tell Claude Code to treat it as the source of truth. Every number below carries a confidence label: solid, disputed (use the range), or estimated (sample widely).
moscow1941/
CLAUDE.md              # rules for the coding agent (below)
docs/SPEC.md           # this document
data/
inputs/*.csv         # one file per table here: value_low, value_high, unit, source, confidence
map/regions.geojson  # region polygons
map/rail_edges.csv   # rail links with capacity
sim/
state.py             # world state dataclasses
engine.py            # time-step loop
production.py  manpower.py  logistics.py  combat.py
politics.py          # behavior rules (state -> decision)
decisions.py         # high-command rules
weather.py  events.py
scenarios/
historical.yaml      # no switch: must reproduce real history
moscow_falls.yaml    # the switch
calibrate/checkpoints.yaml
mc/run.py              # Monte Carlo runner
viz/export.py          # per-step map state for the video
tests/
Rules to put in CLAUDE.md
• No number is hard-coded. Every parameter lives in data/inputs or a scenario file, with a range and a source.
• Every run is reproducible from a seed, and logs each event with its date and the state that triggered it.
• Political outcomes are never typed in as probabilities. They come from the behavior rules in politics.py.
• The historical scenario must pass the calibration checkpoints before the switch scenario is run.
Build order
1.  Turn each table in this doc into a CSV in data/inputs.
2.  Build a coarse map first (30 to 40 nodes), then refine to 150 to 300.
3.  Production and manpower loops; check them against the yearly totals.
4.  Rail and supply.
5.  Combat and front movement.
6.  Calibrate the historical run against the checkpoints.
7.  Add the behavior rules and high-command rules.
8.  Flip the switch and run Monte Carlo.
9.  Export per-step state for the map video.
Scenario and data roles
The model runs from 22 June 1941 until the war ends (cap: 1948). It must first reproduce real history, and only then is one thing changed: Germany takes Moscow in autumn 1941.
Two ways to flip the switch (build both)
• Causal switch (main): change a real lever and let the model decide whether Moscow falls. Levers: no Kiev diversion (the drive on Moscow starts in late August), better rail supply to Army Group Centre, a milder weather draw, no transfers from the Far East.
• Forced switch (fallback): set the Moscow region to German control on a sampled date in October to November 1941, with sampled German losses. Use this to study what follows the fall, separate from whether the fall was possible.
Three roles for every piece of data
Role
What it is
Examples
Input
Measured facts the engine starts from or reads each step
Forces, rail capacity, production, oil, Lend-Lease, weather, losses
Behavior rule
A function from world state to a decision, with uncertain parameters that Monte Carlo samples
Regime stability, Japan's attack condition, Turkey, Axis partners, high-command choices
Check-only
Historians' judgments and probability estimates. Never fed into the model; compared with its output afterwards
"The USSR fights on in 75 to 90% of cases"
Results such as "the USSR keeps fighting in X% of runs" are outputs. If the output disagrees strongly with the check-only estimates, inspect the rules; do not tune toward the estimate.
Limits of this data pack
• Many figures come from secondary sources and are marked disputed or estimated. Verify the key ones against the books named in each section before trusting a result.
• Full orders of battle, monthly German tank readiness, and rail capacity per line are not online. They are listed under data gaps.
Engine architecture
The engine is a region-graph state machine: weekly steps from June 1941 to March 1942 (the Moscow period), monthly steps after that.
World state
• Regions (150 to 300): owner, terrain, population, factories by type, resources, airfields, ports, damage.
• Rail edges: endpoints, trains per day, gauge, damage, owner.
• Formations (100 to 150 armies): region, men, tanks (on strength and operational), guns, aircraft support, experience, fatigue, supply level.
• Countries: manpower pool by cohort, production lines, stocks (fuel, ammunition, food), stability, diplomatic stance.
• Global: date, weather per zone, technology flags, shipping and Lend-Lease flows.
Each step
1.  Weather: draw mud, frost and temperature per zone.
2.  Production: factories turn resources and labor into equipment; evacuated plants are offline until they restart.
3.  Manpower: call up cohorts, return wounded, remove population in lost regions.
4.  Logistics: route supply over the rail graph from depots to formations; unmet demand lowers supply level.
5.  High-command decisions: each side sets its main axis, reserve allocation and stance per sector.
6.  Combat: per contact edge, compute strength (men, equipment, effectiveness, supply, weather, terrain, air), then losses and region control.
7.  Political rules: update stability and stances; fire events when conditions are met.
8.  Log state and events.
Monte Carlo
Each run samples four things: disputed inputs (from their ranges), behavior-rule parameters, weather, and combat noise. Run a few thousand seeds per scenario.
Outputs
• War end date and how it ends (surrender, armistice, collapse, still fighting at the cap).
• Front line per step, for the map.
• Where the armies meet in Europe.
• Frequency of each event (Leningrad falls, Japan attacks, atomic bomb used on Germany).
• Sensitivity: which parameters move the results most.
Map and regions
Use the 1939 to 1941 Soviet oblasts (about 100 in the European USSR) as the base, merged or split to reach 150 to 300 nodes. Split the oblasts the front crossed: Moscow, Kalinin, Tula, Smolensk, Leningrad. Military districts and German army-group boundaries are tags, not regions. The Far East, Central Asia and the Middle East are 10 to 20 coarse nodes.
Territory and population

| Variable | Value | Source | Confidence |
|---|---|---|---|
| USSR population in territory occupied by Nov 1941 | about 40% | Official Soviet history via GlobalSecurity | solid |
| Share of coal / pig iron / steel / aluminium / grain / rail length in that territory | 63% / 68% / 58% / 60% / 38% / 41% | same | solid |
| Prewar population of the area occupied at the peak (late 1942) | 85 to 88 million (about 45%) | Kudryashov | solid |
| Evacuated vs stayed in occupied area | about 15 million / 73 million | warhistory.org | estimated |
| Population on Soviet-held territory, 1942 | about two-thirds of prewar | Harrison 1990 | solid |
| Collective-farm workforce | 35 million (Jan 1941) to 15 million (Jan 1943) | same | solid |

Moscow city, end of 1940

| Variable | Value | Confidence |
|---|---|---|
| Industrial enterprises / industrial workers | 3,799 / about 1.2 million | disputed |
| Share of Soviet industrial output | up to 15% | disputed |
| Share of machine tools / motor vehicles / ball bearings | 26% / 49% / 98% | disputed |
| Aircraft and aero-engine plants | about 30 | disputed |

Source: Moscow city site, which gives no table reference. The wider central region made only about 5% of pig iron and steel but over 80% of textiles (Rowe).
Open map data
Dataset
Content
Caveat
CShapes 2.1 (ETH Zürich)
Country borders 1886 to 2019
No front lines or oblasts
World_Map_History
Eastern Front lines traced from German situation maps, monthly 1941 to 1944
Hobby project; check against the scans
ww2daybyday
Dated front-line keyframes, Europe and North Africa
Interpolated between keyframes
ww2-frontline-atlas
Dated front snapshots with uncertainty bands
Approximate
eastern-front-dataset
About 1.1 million Soviet soldier records
Individuals, not unit strengths
Warwick numbered-factory lists
Location and evacuation of each Soviet defence plant
PDF; manual extraction
No clean open shapefile exists for 1941 oblasts or for railways with capacity. Build both by georeferencing a 1940 to 1941 Soviet rail map and the 1939 census map over modern rail geometry.
Forces
Theatre totals are solid enough to calibrate on; unit-level orders of battle must come from books and niehorster.org.
Eastern Front field strength

| Year | Axis in the East | Soviet field forces |
|---|---|---|
| 1941 | 3,767,000 | 2,680,000 |
| 1942 | 3,720,000 | 5,313,000 |
| 1943 | 3,933,000 | 6,724,000 |
| 1944 | 3,370,000 | 6,800,000 |
| 1945 | 1,960,000 | 6,410,000 |

Source: summary of Glantz and Krivosheev; disputed.
Total armed forces, millions (Harrison 1998; solid)

| Country | 1940 | 1941 | 1942 | 1943 | 1944 | 1945 |
|---|---|---|---|---|---|---|
| USSR | 5.0 | 7.1 | 11.3 | 11.9 | 12.2 | 12.1 |
| Germany | 5.8 | 7.3 | 8.4 | 9.5 | 9.4 | 7.8 |

Battle of Moscow, start of October 1941 (overview; disputed ranges)

| Item | German (Army Group Centre) | Soviet |
|---|---|---|
| Men | 1,184,000 to 1,929,406 in 78 divisions | 1,252,591 |
| Divisions | 46 infantry, 14 panzer, 8 motorized, 6 security, 1 cavalry | 84 rifle, 9 cavalry, 13 tank brigades |
| Tanks and assault guns | 1,000 to 2,470 | 1,044 to 3,232 |
| Guns | about 14,000 | about 7,600 |
| Aircraft | 549 serviceable (1,390 in some counts) | 936, of which 545 serviceable |

Keep two tank variables per formation: on strength and operational. About 2,500 German tanks were in the whole East on 1 October including those in workshops (Zetterling).
Monthly losses in the Moscow battle

| Side | Period | Losses |
|---|---|---|
| German | Oct / Nov / Dec 1941 / Jan 1942 | 62,870 / 46,374 / 41,819 / 23,131 |
| Soviet | Defence, 30 Sep to 5 Dec | 514,338 irrecoverable + 143,941 wounded |
| Soviet | Offensive, 5 Dec to 7 Jan | 139,586 irrecoverable + 231,369 wounded |

Soviet Far East

| Variable | Value | Confidence |
|---|---|---|
| Personnel in the Far East and southern borders, 1 Dec 1941 | 1,568,000 of 5,495,000 (over 28%) | disputed |
| Division-equivalents, Dec 1941 | about 32 | disputed |
| Moved west before 22 June 1941 | 57,000 men, 1,070 tanks, 670 guns | estimated |
| Divisions moved west from eastern districts, Jun to Dec 1941 | 28 (Askey); of 25 Far East divisions, about 5 left before October and 8 to 10 in Nov to Dec (Glantz) | disputed |

The transferred divisions were replaced by new ones raised behind them, and few were Siberian (Askey). The "no Far East transfer" lever is weaker than popular accounts suggest.
Unit-level sources (books and one free site)
• niehorster.org: German and Soviet orders of battle at 22 June 1941 and other dates.
• Askey, Operation Barbarossa: the Complete Organisational and Statistical Analysis: unit strengths for 1941.
• Glantz, Stumbling Colossus and Colossus Reborn; Sharp, Red Tide / Red Swarm: Soviet formations.
• Jentz, Panzertruppen: panzer strengths and readiness.
• Bergström; Hooton: air strengths.
Logistics and rail
German supply to Army Group Centre ran below need in 1941, and this is the main brake on any earlier drive to Moscow.
German supply

| Variable | Value | Source | Confidence |
|---|---|---|---|
| Trains per day Army Group Centre needed for current use, Jul to Aug 1941 | 24 | van Creveld, Supplying War, pp. 170 to 171 | solid |
| Trains per day needed to stockpile for Moscow | 30 | same | solid |
| Trains per day received, first half of Aug 1941 | 18 or fewer (another account: 22.7) | van Creveld; Halder via Feldgrau | disputed |
| One basic load of ammunition, whole Eastern army | about 16,000 t = 32 trains | Axis History Forum | estimated |
| One fuel issue of 5,000 m³ | about 6,000 t = 12 trains | same | estimated |
| Trains to move one division | infantry 70; panzer or motorized 90 to 100 | Axis History Forum | estimated |
| Truck range from railhead (large transport fleet) | about 300 km | secondary | estimated |
| Planning capacity of a rail line, trains per day | single track 12 to 24; double track 36 to 72 | standard planning ranges | estimated |

Moscow as a rail hub
• The Moscow junction joined 10 of the 11 radial lines into the city (Great Soviet Encyclopedia).
• In late 1941 the Moscow to Ryazan line alone unloaded 7,000 to 8,000 wagons a day.
• In early 1942, network-wide daily loadings fell to 36,000 to 37,000 wagons, about one-third of prewar.
• Losing Moscow cuts both double-track lines to the north (Moscow to Leningrad and Moscow to Vologda). A dense network remains east of the city (forum analysis; estimated).
Lateral lines east of Moscow

| Line | Length | Status | Confidence |
|---|---|---|---|
| Volga lateral: Sviyazhsk, Ulyanovsk, Syzran, Saratov, Ilovlya | 978 km | Ordered 23 Jan 1942; fully accepted 1 Nov 1942 | solid (RZD history) |
| Belomorsk to Obozerskaya (Murmansk bypass) | about 352 km | First train Jan 1941; finished 1943 | solid |
| Big Moscow Ring, western half | about 290 km | Built 1941 to 1942; permanent service 1944 | solid |
| Yaroslavl to Kostroma; Gorky to Kotelnich; Ryazan to Ruzaevka | not found | Existed prewar; 1941 capacity not verified | gap |

Not found anywhere: the share of Soviet rail freight that passed through the Moscow junction in 1941. Compute it in the model: load 1940 traffic per radial line (Westwood, Soviet Railways at War) onto the rail graph and route it by shortest path with and without the Moscow node.
Economy and production
Most Soviet tank, aircraft and oil capacity sat east of the Volga or in the Caucasus, so the Moscow switch cuts capacity and rail movement but does not remove the arms base.
Munitions output, thousands (Harrison; solid)

| Item | 1940 | 1941 | 1942 | 1943 | 1944 | 1945 |
|---|---|---|---|---|---|---|
| Germany, tanks and self-propelled guns | 2.2 | 3.8 | 6.2 | 10.7 | 18.3 | 4.4 |
| USSR, tanks and self-propelled guns | 2.8 | 6.6 | 24.7 | 24.0 | 29.0 | 22.6 |
| Germany, combat aircraft | 6.6 | 8.4 | 11.6 | 19.3 | 34.1 | 7.2 |
| USSR, combat aircraft | 8.3 | 12.4 | 21.7 | 29.9 | 33.2 | 20.9 |

GDP, $ billion at 1990 prices (Harrison 1998; solid)

| Country | 1940 | 1941 | 1942 | 1943 | 1944 | 1945 |
|---|---|---|---|---|---|---|
| USSR | 417 | 359 | 274 | 305 | 362 | 343 |
| Germany | 387 | 412 | 417 | 426 | 437 | 310 |

Where Soviet arms were made (Harrison; solid)

| Plant | Product | Wartime output |
|---|---|---|
| Nizhny Tagil (plant 183) | T-34 | 27,960 |
| Gorky-Sormovo | T-34 | 11,999 |
| Stalingrad tractor plant | T-34 | 3,776 (1941 to 1942) |
| Kharkov | T-34 | 1,560 (1941 only) |
| Chelyabinsk Kirov | KV heavy tank | 3,684 |
| Plants 18 and 1 (evacuated to Kuibyshev) | Il-2 | 15,099 and 11,929 |

Six sites built 90% of tanks and eight plants built three-quarters of military aircraft. Gorky, about 400 km east of Moscow, is the production node a German advance past Moscow would threaten.
Evacuation

| Variable | Value | Confidence |
|---|---|---|
| Enterprises evacuated nationally, Jul to Nov 1941 | 1,500 to over 2,600 | disputed |
| Railcars of equipment moved east per month, second half of 1941 | about 165,000 | estimated |
| Enterprises evacuated from Moscow city and oblast | 498 | solid (Moscow archive) |
| Machine units removed from Moscow in two months | about 54,000 (about three-quarters of the city's machine tools) | solid |
| Aviation plants evacuated; removals stopped | 85%; 11 Dec 1941 | solid |
| Moscow industry still in place at capture | 25 to 50% | estimated |

German oil supply, thousand tonnes (panzerworld; solid)

| Year | Imports | Domestic crude | Occupied crude | Synthetic | From stocks |
|---|---|---|---|---|---|
| 1941 | 2,807 | 1,562 | 332 | 4,116 | 1,140 |
| 1942 | 2,359 | 1,686 | 370 | 4,920 | 134 |

Soviet oil

| Variable | Value | Confidence |
|---|---|---|
| Baku output, 1940 / 1941 / 1942 | 22.2 / 23.5 / 15.7 million t | solid |
| Baku share of Soviet oil, 1940 | 71.5% | solid |
| Soviet total, 1940 | 31 to 34.2 million t | disputed |
| Maikop output | about one-tenth of Baku | estimated |

Baku oil moved by tanker to Astrakhan and up the Volga. After the summer 1942 cuts it was rerouted via Krasnovodsk and Central Asia.
Strategic bombing: 2.77 million tons dropped on Axis Europe (US 1.46, British 1.31). Raids in June to July 1944 cut synthetic oil to 51,000 t a month. Monthly series: US Strategic Bombing Survey reports on HyperWar.
Lend-Lease
Only the North Russia route depends on rail links near Moscow, and over the whole war it carried under a quarter of the tonnage. In late 1941 it was the main route.
US shipments to the USSR by route (Drent, Northern Mariner 27)

| Route | Share of 17.5 million long tons | Depends on Moscow rail | Confidence |
|---|---|---|---|
| Pacific to the Soviet Far East | 49.6% | No | solid |
| Persian Gulf | 23.7% (4.16 to 4.2 million long tons) | No | disputed |
| North Russia (Murmansk, Arkhangelsk) | 22.6% (about 4 million tons) | Partly: the Arkhangelsk to Vologda line survives unless Yaroslavl falls | solid |

Port capacity claimed in October 1941, long tons per month (Soviet claims; disputed): Arkhangelsk 300,000; Vladivostok 140,000; Persian Gulf 60,000.
Items delivered

| Item | Quantity | Confidence |
|---|---|---|
| Jeeps and trucks | over 400,000 | solid |
| Armoured vehicles | about 12,000, of which about 7,000 tanks | solid |
| Aircraft | 11,400 from the US; about 18,200 from all Allies | solid |
| Locomotives / railcars | 1,911 / 11,225 | solid |
| British aid before Sept 1941 | 450 aircraft, 22,000 long tons of rubber, 3 million pairs of boots | solid |

Share of Soviet supply (secondary; disputed): aviation fuel about 58%, explosives about 53%, copper about 83%, vehicles 1.5 times domestic output. Overall, 4% of Soviet output on the official Soviet figure or about 10% on Harrison's.
The model needs these as a time series by protocol period and route. Drent and Weeks, Russia's Life-Saver, hold the yearly tables.
Manpower and losses
Treat Krivosheev's 1941 Soviet losses as a floor and sample up to Askey's higher estimate.
Soviet losses by quarter (Krivosheev field reports)

| Quarter | Irrecoverable | Wounded and sick |
|---|---|---|
| Q3 1941 | 2,129,677 | 687,626 |
| Q4 1941 | 1,007,996 | 648,521 |
| Q1 1942 | 675,315 | 1,179,457 |
| Q2 1942 | 842,898 | 706,647 |
| Q3 1942 | 1,224,495 | 1,283,062 |
| Q4 1942 | 515,508 | 941,896 |

Totals and disputes

| Variable | Value | Confidence |
|---|---|---|
| Soviet irrecoverable losses, whole war (operational count) | 11,444,100 | solid as a count; disputed as the true figure |
| Soviet losses, 22 Jun 1941 to 1 Mar 1942 | 4.64 million documented; up to about 7.8 million (Askey) | disputed |
| Soviet prisoners dead or missing | 1.78 million (Krivosheev) to about 4 million (Zemskov) | disputed |
| German losses vs Soviet, Q3 1941 | 551,189 vs 2,795,638 (ratio 5.07) | solid |
| German losses vs Soviet, Q4 1941 | 279,861 vs 1,598,456 (ratio 5.71) | solid |
| German manpower shortfall in the East by April 1942 | 625,000 | solid |

German military dead in the East (Overmans; solid)

| Year | Dead |
|---|---|
| 1941 | 302,000 |
| 1942 | 507,000 |
| 1943 | 701,000 |
| 1944 | 1,233,000 |

Total German military deaths in the war: 5.3 million. German prisoners held by the USSR: 2.7 to 3.1 million.
Still needed: age cohorts by birth year for each country, the return rate of wounded, and call-up totals by year. Sources: Krivosheev for the USSR; Overmans and Müller-Hillebrand for Germany.
Political behavior rules
Political outcomes are computed each step from world state by the rules below. The rule forms are design proposals; the anchors are the documented facts each rule must be consistent with. Thresholds and weights are sampled per run.

| Actor | Rule (state to decision) | Documented anchor | Sampled parameters |
|---|---|---|---|
| Soviet regime | Stability score from: share of population and industry still held, army losses over the last 6 months, food per person, whether the government seat and its rail links work, whether the leader is alive and in control. Below a threshold the regime seeks an armistice or fragments | The government was ordered to Kuibyshev on 15 Oct 1941; panic in Moscow on 16 to 17 Oct; Stalin's stay announced 17 Oct. Harrison places the real collapse risk in the civilian economy in 1942 | Weights, threshold, a shock when the capital falls, chance the leader is lost with the city |
| Soviet peace seeking | Offers talks when stability is low and the front is still moving east. Germany accepts only if its own rule allows | Claimed peace feelers in July and October 1941 rest on Sudoplatov alone (disputed) | Offer threshold; German acceptance rule |
| Japan | Attacks the Soviet Far East when Soviet ground forces there fall below one-half of the mid-1941 level and air and tank units below one-third, and Japan is not overstretched in the south | Japan's own stated condition for its 1941 plan; never met in real 1941 (forum summary; verify in Coox) | Both fractions, the southern-commitment penalty, the season (no winter start) |
| Soviet Far East command | Sends divisions west when the western front is in crisis, and raises replacements behind them | 28 divisions moved west from eastern districts in 1941; replacements were raised | Transfer rate; replacement rate and quality |
| Turkey | Joins the Axis only if German forces reach the Caucasus border region and Soviet stability is low | Neutral through the war | Distance threshold; stability threshold |
| Axis partners (Italy, Romania, Hungary, Finland) | Loyalty falls with their own losses and with Axis retreat; below a threshold they seek exit | Real exits in 1943 to 1944 | Weights and thresholds, fitted on the historical run |
| USA | At war with Germany from December 1941 unless the Pacific trigger is changed | Japan's decision to go south was already made | Kept at the historical date by default |
| Western Allies, second front | Land in France when landing craft, forces in Britain and air superiority pass thresholds; an emergency landing is considered if Soviet stability collapses | The 1942 emergency landing plan was conceived for a Soviet collapse | Thresholds; emergency trigger level |

Fitting: the Axis-partner and second-front rules can be fitted on the historical run, because the real exits and landings are known. The Soviet-regime and Japan rules cannot, since the triggering states never occurred. Their parameters stay wide, and their influence on results must be reported.
Still to research: stated conditions and limits for Finland, Spain, Sweden, Bulgaria and Vichy France.
Leadership rules and how Moscow could fall
Each high command follows simple rules with trait parameters. The historical scenario uses the real decisions as defaults, and the switch scenario changes one of them.
High-command rules

| Side | Rule | Trait parameter |
|---|---|---|
| Germany | Each phase, pick the main axis (north, centre, south) by weighing economic targets against destroying enemy forces | Weight on economic targets. Real August 1941 choice: south to Kiev |
| Germany | Hold or withdraw when a sector is outmatched | No-retreat bias. Real December 1941 choice: hold |
| Germany | Estimate of Soviet reserves | Underestimation factor for German intelligence |
| USSR | Hold or abandon an encircled sector | Refusal-to-withdraw bias, falling over time as trust in the generals grows |
| USSR | Commit reserves to defence or save them for a counteroffensive | Reserve share held back; aggression after a success |
| USSR | Leader stays in or leaves the capital | Chance to stay. Real 17 October 1941 choice: stay |

Levers for the causal switch

| Lever | Change | What the sources say |
|---|---|---|
| No Kiev diversion | The drive on Moscow starts in late August, with about six more weeks of good weather | Supporters note that supply trains to Army Group Centre had doubled from July to late August. Van Creveld argues the supply state did not allow an advance at the end of August, and the 30-train target was never reached |
| Better rail supply | Raise trains per day toward 30 | Needs faster gauge conversion and more rolling stock; no source shows this was achievable |
| Weather draw | A normal autumn and winter instead of 1941's | Early frost in 1941 shortened the mud season, so a normal year is not simply better for Germany |
| No Far East transfers | The Far East command sends nothing west | Weak lever: few of the transferred divisions fought at Moscow |
| Soviet leadership shock | The leader leaves Moscow on 16 October | Rees argues the city would then have fallen. That is an opinion, not evidence |

In mid-October 1941 Moscow was defended by fewer than 100,000 troops, so the forced switch should sample its date around that window.
After the fall: German plans called for encircling Moscow, not street fighting, and for a stop line from Arkhangelsk to Astrakhan. Check both against Hitler's directives before coding the German post-capture rule.
Technology timelines
Technology enters as dated flags that unlock production lines; the atomic bomb is a production rate from August 1945.

| Item | Value | Confidence |
|---|---|---|
| Atomic bombs available (Groves, 30 Jul 1945) | 3 in Aug 1945, rising to 5 a month in Nov and 7 a month in Dec | solid |
| Third bomb ready | about 19 to 23 Aug 1945 | solid |
| Hanford plutonium output | 4 to 6 kg a month in 1945; over 20 kg a month by Nov 1945 | solid |
| Uranium-235 output | about 69 kg a month by mid-1946 (about one gun-type bomb a month) | solid |
| IS-2 heavy tank | 102 built in 1943; 2,252 in 1944 | solid |
| T-34-85 | in production from 1944 | solid |

Still to collect: introduction dates and monthly output for the long-gun Panzer IV, Tiger, Panther, Il-2, Me 262, V-1 and V-2, and B-29 availability. Harrison's production-run tables cover the Soviet types.
Weather
Weather is a random draw per run centred on the long-run climate, with the real 1941 to 1942 winter as a cold tail case.

| Variable | 1941 | Normal | Source |
|---|---|---|---|
| Moscow-area monthly minimum, °C | Oct -8.2; Nov -17.3; Dec -28.8 | Monthly mean: Nov +1 to -3; Dec -3 to -7 | Chew, US Army CSI |
| First freezing rain near Moscow | 21 Oct | Snow from mid-Nov | same |
| Ground frozen hard | from about 15 Nov | Severe cold from late Dec | same |
| December temperature anomaly, °C | about -5 vs the 1930 to 1938 mean | 0 | seaclimate; disputed |

Effects to model: mud stops wheeled supply and slows advance; hard frost restores movement; extreme cold adds non-combat losses and lowers tank and aircraft readiness, more for the side without winter equipment.
To fill: download the daily Moscow record (GHCN-Daily station RSM00027612). Fit distributions for the mud season's start and end dates and for monthly mean temperature, and draw from them each run. The German frostbite total needs a book source (Stahel, The Battle for Moscow); the common 130,000 figure is unverified.
Combat model parameters
Combat effectiveness must change over time: a large German edge in 1941 that shrinks through 1943 to 1945. Fit the curve on the operations below.
Soviet losses by operation (Krivosheev)

| Operation | Irrecoverable | Wounded | Confidence |
|---|---|---|---|
| Smolensk 1941 | 486,171 | 273,803 | solid |
| Kiev 1941 | 616,304 | not found | to verify |
| Moscow defence | 514,338 | 143,941 | solid |
| Moscow offensive | 139,586 | 231,369 | solid |
| Rzhev (Mars), Nov to Dec 1942 | 70,373 | 145,301 | disputed (Glantz: about 100,000 and 235,000) |
| Stalingrad defence | 323,856 | not found | to verify |
| Stalingrad offensive | 154,885 | 330,892 | to verify |
| Kursk defence | 70,330 | 107,517 | to verify |
| Bagration 1944 | 180,040 | 590,848 | to verify |
| Vistula-Oder 1945 | 43,251 | 150,715 | to verify |

Effectiveness and exchange data (Dupuy Institute)

| Variable | Value | Confidence |
|---|---|---|
| German combat effectiveness relative to Soviet, Kursk 1943 | about 2.35 to 2.68 | solid |
| Soviet attacks at Kursk | average force ratio 1.42 to 1; 5.63 Soviet losses per German | solid |
| German attacks at Kursk | average force ratio 1.66 to 1; loss ratio 0.30 | solid |
| Daily loss rate when defending, Kursk | German never above 3%; Soviet above 6% in 39 cases | solid |
| Attack success, Kharkov and Kursk sample | German 79%; Soviet 25% (13 of 52) | solid |
| Soviet to German loss ratio, Q3 / Q4 1941 | 5.07 / 5.71 | solid |
| German edge falling to about 1.15 by 1943 to 1945 | forum claim | unverified; weak prior only |

Still needed: advance rates in km per day by operation, tank loss ratios by year, and urban-combat costs (Stalingrad, Sevastopol) to price a fight for Moscow. Sources: Dupuy, Numbers, Predictions and War; the Dupuy Institute Kursk database; Zetterling. Wargame databases are for cross-checks only.
Other theaters
The West, the Mediterranean and the Pacific run as external time series, shifted only by the second-front and Japan rules.

| Series | Use in the model | Source |
|---|---|---|
| Allied vs Axis output of major weapons, 1942 to 1944 | At least 5 to 2 in the Allies' favour | Harrison |
| Shipping losses and new construction by month | Limits Lend-Lease and the buildup in Britain | Roskill tables on HyperWar |
| US forces in Britain by month | Input to the second-front rule | US Army official histories on HyperWar |
| Bombing tonnage by month | Damage to German production and fuel | US Strategic Bombing Survey |
| Share of German divisions, aircraft and flak outside the East, by quarter | Sets the German force pool available to the East | not yet collected |
| North Africa and Italy timeline | Fixed dates in the historical run | standard histories |

None of these series is in this pack yet as numbers; each needs its own CSV.
Calibration checkpoints
The historical scenario must land near every row below across most seeds before the switch scenario is run.

| Checkpoint | Real values to reproduce |
|---|---|
| Oct 1941 to Jan 1942, Moscow | German monthly losses 62,870 / 46,374 / 41,819 / 23,131; Soviet losses in the defence about 658,000 |
| 31 Dec 1941 | Soviet irrecoverable losses for 1941 at least 3.14 million; German dead in the East about 302,000; front at the edge of Moscow, then pushed back 100 to 250 km |
| 1942 production | USSR 24,700 tanks and 21,700 combat aircraft; Germany 6,200 and 11,600 |
| Q3 1942 | Soviet irrecoverable losses 1.22 million in the quarter; Baku output down to 15.7 million t for the year |
| 1943 | German dead in the East 701,000; Soviet to German loss ratio at Kursk about 3.5 to 4 to 1 |
| 1944 | German dead in the East 1,233,000 |
| May 1945 | War ends; Soviet irrecoverable losses 11.44 million; German military deaths 5.3 million; Lend-Lease total 17.5 million long tons |

Also check the map: compare the model's front line with the monthly front-line datasets at the start of each month, and score the distance.
Acceptance: define tolerances before fitting (for example, yearly totals within 15% and the end date within 3 months). Hold back two checkpoints from fitting and use them only as a test.
Data gaps
Six gaps block a full-scale model, and each has a workable fill.
Gap
How to fill it
Share of rail traffic through the Moscow junction
Network flow model on the rail graph, loaded with 1940 traffic per line (Westwood)
Rail capacity per line in 1941
Classify each line as single or double track from a 1940 to 1941 rail map and apply the planning ranges
Industrial output by oblast
Allocate Harrison's sector totals to plant locations from the Warwick factory lists
Orders of battle at each checkpoint
niehorster.org for June 1941; Askey, Glantz and Sharp for later dates
German operational tanks by month
Jentz, Panzertruppen; Askey
True Soviet losses in 1941
Sample between Krivosheev (floor) and Askey (ceiling)
Smaller gaps: frostbite and winter-equipment losses, monthly Lend-Lease by route, age cohorts, external-theater series, and the stated conditions of the minor neutrals.
Check-only estimates
These ranges are reasoned priors from the research, given that Moscow falls in October to November 1941. They are never model inputs. Compare the model's output frequencies with them after the runs.

| Event | Research estimate | Basis |
|---|---|---|
| Soviet government fights on from the Volga | 75 to 90% | Government already moved; arms production mostly east of Moscow |
| Separate peace or armistice, 1941 to 1942 | 5 to 15% | Only disputed peace-feeler claims; German war aims left no acceptable terms |
| Regime collapse | 3 to 10% | No sign of elite defection after the October panic |
| Japan attacks the Soviet Far East in 1942 | 10 to 25% | Its own conditions unmet; committed south from December 1941 |
| Turkey joins the Axis by 1943 | 3 to 10% | Would need German forces in the Caucasus |
| Leningrad falls by the end of 1942 | 25 to 45% | Both Moscow lines cut; the eastern route via Vologda survives unless Yaroslavl falls |
| Soviet north to south rail capacity, first 3 to 6 months | down 20 to 40% | Recovers as the Volga lateral opens in November 1942 |
| Soviet arms output in 1942 vs real | down 10 to 25% | Remaining Moscow capacity, bearings and labor lost |
| Lend-Lease via North Russia in 1942 | down 30 to 60% | Pacific and Persian routes unaffected |
| Second front in France before mid-1944 | 15 to 30% | Landing craft limits |
| Atomic bomb used on Germany if it still fights in August 1945 | 60 to 85% | Bomb production schedule |

Historians' positions to compare against
• Moscow could have been taken: argued from the supply recovery by late August and the weather lost to the Kiev diversion.
• Moscow could not have been taken in 1941: van Creveld, on rail supply.
• Its fall would not have been decisive: Harrison's work on the Soviet economy and the geography of production.
• Books to read for the full debate: Stahel (four volumes on 1941), Glantz, Mawdsley, Zetterling and Frankson, Forczyk, Lopukhovsky, Hill.
Sources
Figures in this pack come from a research report compiled on 13 December 2026. Many of the links are secondary summaries of the books named, so check the book before relying on a number.
Economy and production
• Harrison, The Economics of World War II: overview
• Harrison, Soviet defence industry mobilisation
• Harrison 1990, the Soviet wartime economy
• German fuel statistics
• Hayward, Hitler's Quest for Oil
• Evacuation of Moscow industry, city archive
• Evacuation of the Soviet aviation industry
Forces and losses
• Battle of Moscow overview
• Soviet casualties (Krivosheev tables)
• German casualties (Overmans)
• Askey on the Siberian divisions
• Strength and loss data, Eastern Front
• Japan's 1941 plan against the USSR
Logistics and rail
• German supply train requirements
• Rail effects of losing Moscow
• Moscow Railway, Great Soviet Encyclopedia
• Volga lateral railway, RZD history
Lend-Lease
• Drent, The Trans-Pacific Lend-Lease Shuttle
• Persian Corridor
Politics, weather, combat
• Lubyanka in the Days of the Battle for Moscow, review
• The Moscow panic of October 1941
• Chew, Fighting the Russians in Winter
• Dupuy Institute, casualty effectiveness
Machine-readable data
• World_Map_History front lines
• ww2daybyday
• ww2-frontline-atlas
• eastern-front-dataset
Books that hold the data not found online
• van Creveld, Supplying War; Westwood, Soviet Railways at War
• Askey, Operation Barbarossa: the Complete Organisational and Statistical Analysis
• Krivosheev, Soviet Casualties and Combat Losses; Overmans, Deutsche militärische Verluste
• Harrison, Accounting for War; Tooze, The Wages of Destruction
• Glantz, Stumbling Colossus and Colossus Reborn; Stahel, Operation Typhoon and The Battle for Moscow
• Jentz, Panzertruppen; Dupuy, Numbers, Predictions and War
