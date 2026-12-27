# Under the Hood: series plan

Status: 2026-12-01. **All five episodes have a full plan and a storyboard in the app,** with complete narration and a picture for every line. Backend is the first video. **The look is not picked**: the creator is researching it, and everything here is written without one. Nothing is voiced, drawn or rendered.

**Decided by the creator (2026-12-01):** the app is ride-hailing (not an e-commerce order) · VibeLens stays unpublished · Backend opens the series, because that topic is the more popular one now · the look is theirs to choose, from research or generated images · full storyboards for all episodes.

**Still open:** the look ([frames to try it on](look-test-frames.md)) · the titles (three to test for each, in its plan) · whether [episode 5](ep5/plan.md) as scripted is the fifth video.

## What the series is

Five stand-alone videos, each following the same ride-hailing app through the same ten minutes of rain, from one layer of the software under it. A tool arrives only when something breaks without it.

| # | Layer | Working title | Plan · board | Scenes · length |
|---|---|---|---|---|
| 1 | Backend | The Entire Backend, Explained by One Taxi Ride | [plan](ep1/plan.md) · `uth-1-backend` | 20 · 11:02 |
| 2 | Frontend | The Car on Your Screen Isn't Really There | [plan](ep2/plan.md) · `uth-2-frontend` | 19 · 9:06 |
| 3 | Cloud | The Data Center Burned Down. Your Ride Kept Going. | [plan](ep3/plan.md) · `uth-3-cloud` | 18 · 8:21 |
| 4 | DevOps | Fixing an App While 180,000 People Use It | [plan](ep4/plan.md) · `uth-4-devops` | 22 · 8:35 |
| 5 | Full-Stack | Every Part Worked. The Ride Still Vanished. | [plan](ep5/plan.md) · `uth-5-fullstack` | 19 · 6:56 |

Lengths are estimates at the narrator's pace; none is padded or cut toward a target. Together 98 scenes and about 44 minutes.

**Viewer.** A self-taught developer, a CS student or a junior engineer who has seen the forty-logo roadmaps and wants to see how the pieces behave together.

**Level.** Knows what a web request and a database are, nothing more. Ends each episode on a real intuition: a row lock against a stale read, a predicted car, a failover that takes a minute, a release that expects to be wrong, a promise without an end.

**Why this series** (YouTube, checked 2026-12-01):

- The request comes from viewers: the second most liked comment (198) under Cloud X Berry's backend video asks for exactly this playlist.
- **Backend is the stronger topic now,** as the creator thinks. That video has 634k views since 5 October, and "Most Easiest Explanation Of Backend Fundamentals", from a channel of 3,110 subscribers, has 98k from the same day. The frontend copies I found have 1,357 and 496.
- **A ride app pulls.** "The Genius System Behind the Uber App's Real-Time Map" (1 January) has 608k. It also tells part of [episode 2's last chapter](ep2/plan.md#overlap-to-know-about).
- **The title template has cooled.** Ten copies on other channels since 5 October: median about 530 views, best 14.5k. Cloud X Berry's own fell from 705k in mid-October to 21k to 26k in November. So no "Ecosystem Explained", no "in N Minutes".
- **Home carries the channel, not search** (243 of 328 views against 11, research of 27 November). Titles and thumbnails are for Home; descriptions and tags carry the search words (backend, frontend, cloud, DevOps, full stack, roadmap, ecosystem).
- **The opening decides.** On the channel's own three videos 33, 45 and 55% of viewers are left at 0:45, and 14, 23 and 29% at the midpoint.

## Rules for every episode

1. **Stands alone.** Its own opening, title and thumbnail. No "Part N", no episode number, no series banner, no minutes in the title; the narration never mentions another episode.
2. **The title's picture is on screen in the first five seconds,** and what any of the three titles and thumbnails promises is seen or said before 0:45 (each plan gives the time). Then a real event, documented, that is the same bug as the twist (episode 2's is its neighbor, and the narration says the difference). No wall of logos, and no two openings of one shape.
3. **The twist comes last,** it bends the tool the episode has just taught, and what plants it is its real cause.
4. **Street and machine are one thing.** The machine is under the street: the block lifts like the hood of a car, and the camera travels down and back. Every failure is seen on the street too. One subject a frame, never two panels.
5. **Four to five jobs an episode.** What does not fit is named in passing or left out. Each job gets a picture the episode has not used, and one tool is looked into.
6. **Reads with the sound off.** Values, states and real code on screen; words never repeat the voice, quotations included. One event at a time; what the sentence does not use is gone.
7. **Only true substitutes share a swap** (Kafka · RabbitMQ; React · Vue · Svelte · Angular). Parts of one thing (subnets and a VPC) and different jobs (Vite and Next.js, JWT and OAuth) are never shown as a choice. Real logos, on tags that come on their word and leave.
8. **Numbers agree.** The clock and the table below hold for every episode. They are illustrative, except named events, which are checked before scripting. What is lost, late or refused never happens on the phone of a rider whose times are in the clock. A failure that contradicts what the same phone shows later is marked: an earlier build, another evening, an *if*, or the evening visibly goes back.
9. **Nobody's hand, nobody walking.** A tap is the button sinking on its own screen; riders are markers that stand still. The camera travels; nothing cuts.
10. **Names are written as they are read** (NGINX, JWT, EC2): subtitles come from the narration, and the voice's spellings are in `RESPELL` (`src/voice/script.ts`). Numbers are in words.
11. **No app name.** Phones show a car and a button. Hosts are `api.rides.example` and `198.51.100.42`, both reserved for documentation. (`ride.app` is a live product, and CityCab is a Singapore taxi company.)

## What each episode hangs on

| # | The question it keeps asking | Real event (the same bug, except in 2) | Twist |
|---|---|---|---|
| 1 | Who gets the car? | Flexcoin, 2 March 2014 | The fast answer may be wrong because one slow answer is not; first to ask is not first to arrive |
| 2 | What does it show before it knows? | Uber's phantom cabs, 2015 (a neighbor of the bug: cars nobody had booked, and the script says so); inside, Facebook's unread 1 | It is told how wrong it was twenty times a minute, and hides it |
| 3 | What if this one is gone? | The Strasbourg fire, 10 March 2021 | Zero downtime was sixty-eight seconds, spent standing in a line |
| 4 | How many people see it when you are wrong? | CrowdStrike, 19 July 2024 (and Knight, 2012) | Every test passed and it still broke; the last test is real people |
| 5 | Which part is to blame? | Mars Climate Orbiter, 23 September 1999 | None: a promise without an end, and nobody owned the gap |

## The storm, second by second

The same table is in [scripts/uth/series.mjs](../../scripts/uth/series.mjs). No episode may contradict it.

| Clock | What happens | Seen in |
|---|---|---|
| 17:58:00 | It starts to rain. Twelve times the usual load reaches 8 copies of the ride code | Cloud, DevOps, Backend |
| 17:59:00 | 96 copies are running | DevOps, Backend |
| 17:59:30.000 | Rider 7103 (square) taps | Backend |
| 17:59:30.012 | Rider 4821 (round) taps. Each is answered 202 in 28 ms | Backend, Frontend |
| 17:59:31.4 | 4821 is told: car 714, 3 minutes. 7103 is given car 809 | Backend, Frontend |
| 18:00:00 | The new evening prices come on for the first time, and every new fare is €0.00 | DevOps |
| 18:02:00 | v2.4.1 goes to 5 of the 96 copies; pulled back at 18:02:20 | DevOps |
| 18:02:30 | Car 714 arrives, ride 9042 begins. Car 809 arrives a minute later | Backend, Frontend |
| 18:04:00 | Zone A burns, with the rider aboard | Cloud, Full-Stack |
| 18:04:10 | Rider 3360 (triangle) taps at another corner; accepted in 28 ms | Full-Stack |
| 18:04:40 | That phone has waited 30 s and gives up | Full-Stack |
| 18:05:08 | Writes are back, 68 seconds later | Cloud, Full-Stack |
| 18:05:12 | Ride 9107 is taken off the line and given car 551 | Full-Stack |
| 18:07:15 | v2.4.2 goes to 5 copies, then half, then all | DevOps |
| 18:08:00 | v2.4.2 runs everywhere; the rain stops | DevOps, Full-Stack |
| 18:09:12 | Car 551 at an empty corner; the fee at 18:11:12 | Full-Stack |
| 18:24 | Ride 9042 ends; the receipt is sent | Cloud |

**Corrected on 1 December:** the fares fail at 18:00:00, not with the rain at 17:58, since the ride of 17:59:30 holds €18.50. The cause is the evening prices coming on, not the surge passing three, because a fare that is paid by the second can round to zero and a surge cannot. The canary moved to 18:02:00: thirty seconds are too few to find a bug, fix it and test it. The second try moved to 18:07:15, so that nothing is shipped between the fire and the minutes after it.

## Locked numbers

| What | Value | Check |
|---|---|---|
| Cars, and their positions | 50,000 cars, one position every 3 s | 50,000 / 3 = 16,667 writes a second |
| Riders at the peak | 15,000 → 180,000 (12 ×) | 8 copies × 12 = 96 |
| Taps in the worst minute | 180,000 | 3,000 a second |
| The ride | 9042 · rider 4821 · car 714 · €18.50 (rider 7103 is 9043; a ride's number is shown by its last four digits) | 714 at 1,100 m (3 min), 809 at 1,500 m (4 min) |
| Another rider, one street on | a plain marker, one bar of signal, key `b20d` | Backend's second tap, Frontend's lost try: what is lost or late never happens on the round rider's phone |
| The lost ride | 9107 · rider 3360 · car 551 · €5.00 fee | 18:04:10, 18:04:40, 18:05:12, 18:09:12, 18:11:12 |
| Reports in Postgres, then in Redis | CPU 98% → 14%; nearest free car in 1.2 ms | a report is a place and whether the car is free; Postgres finds quickly, the writing wears it out |
| The reply to a tap | 202 in 28 ms, then told at 1.4 s | the row is locked after the reply, by a worker |
| Errands in a row | 400 ms, of which the bank 220 ms | 3,000 × 0.4 = 1,200 inside; a 3.8 s bank, 12,000; with the queue, 84 |
| Asking every second | 2 of 3 answers empty | at most 50,000 riders have a car to watch: 33,333 empty a second |
| The app's code | 3.8 MB and 5.4 s of white → 92 KB and 0.6 s | types add nothing to it |
| Between two dots | 3 s = 180 frames | 48 km/h × 3 s = 40 m past a red light |
| Wires between pieces, gaps between parts | 18 → 153; 30 → 435; 3 → 3 | n × (n − 1) / 2 |
| Tokyo to Frankfurt and back | 235 ms; a first tap three times, 705 ms; 11 ms to a copy nearby | the straight line is 9,300 km, about 93 ms: the cable goes a longer way |
| An open database | 511 minutes on average to the first break-in; one attacker took 77 of 80 in 30 s | Unit 42, 2021. The databases had weak passwords on purpose |
| A leaked key | found and used within 5 minutes | Unit 42, 2023 |
| Moving the database | 68 s | AWS documents 60 to 120 s; agreed by 2 of 3 sites |
| Sites | Zone A and Zone B, 48 copies each; Zone C, a vote and a copy of the queue | after the fire Zone B alone is back at 96 |
| Adding copies | 8 → 16 → 32 → 64 → 96 in 60 s | the default allows doubling every 15 s |
| The zero fare | 18:00:00 to 18:08:00 | 0.0148 × 1250 = 18.5; rounded first, 0 |
| A canary | 5 of 96 copies, pulled back after 20 s | 5.2%; 2% of 180,000 = 3,600 riders without a card; × 5/96 = 188 |
| A phone's patience | 30 s | 18:04:40, 28 s before the twin writes; 206 cars came to nobody |

96 is the copies and nothing else.

## Staging, in any look

- **The corner** is above: rider markers (round 4821, square 7103, triangle 3360), cars with a roof light that is on when they are free, phones with one button.
- **The machine** is under the block, in one long row, each place framed at its own scale and met one at a time. Episode 1's order: door, gate, ride code, light store, line, workers, heavy table. The others show the same places again whenever they meet them: the line and the heavy table in 3 and 5, the grid of 96 in 4, the phone in 2 and 5.
- **Four roles of colour,** whatever the palette: *go* (a live request, a valid answer, a lock that is held), *stop* (a fault, a refusal, a race), *passing* (in memory, a moment old), *final* (written down). Passing and final also differ in weight; round, square and triangle also differ in shape.
- **One sign per episode** that carries its question through: two lines on one door (1), faint and solid (2), the empty outline (3), the number with the eye (4), the dark strips (5).
- **The lifting block** opens and closes every episode. It is the series' signature, and there is no sting besides.
- **A tag for a value** (the clock, a CPU, a count) stands by the thing it belongs to and goes when its value is no longer used. No permanent counters.

## The look

Not picked. [look-test-frames.md](look-test-frames.md) has six moments of episode 1 to lay side by side in each candidate, the moments of the other four that ask for something more, what any look has to carry, and what was already tried. Once picked, its code is written while the pilot scenes are staged, not in a step of its own.

`porcelain-iso` is one option, not the default. If it is chosen: the look brings no parts. The 43 parts live on the VibeLens v2 board, the script that writes them is tied to that board (`scripts/ai-app-v2.mjs`), so they are copied over; the phone draws VibeLens, and nothing there shows a street, a car, 96 copies, a wall round a network or a world map.

## The episodes

### 1. Backend

[Plan](ep1/plan.md). Five jobs: one door; who are you, what may you do; where are the cars; nobody waits; who gets it. Opening: two riders promised one car, then Flexcoin, which thousands of simultaneous requests emptied of 896 bitcoins. It ends on one long pull-back through containers, Kubernetes, the cloud, CI/CD and observability: viewers replayed that part of the reference video most (0.56 against 0.47 for the application chapters).

### 2. Frontend

[Plan](ep2/plan.md). In the rider's order: the white screen (bundler), the button that answers first (optimistic update, the phone's copy) and NaN minutes (a contract), three answers on one screen (one state), ask or be told (push), and last the 180 frames between two dots. Opening: the car on the screen has turned the corner and the car on the street has not; then Uber's "phantom cabs", with Uber's denial at the same size. It is the app in a browser.

### 3. Cloud

[Plan](ep3/plan.md). A rented slice; the wall, and the eight and a half hours an open database lasted; badges that expire; the cable, and why a ride is easy to keep in its own city; two buildings and a vote; and the sixty-eight seconds. Opening: Strasbourg at once, and the game that came back without its players' progress.

### 4. DevOps

[Plan](ep4/plan.md). The eighth server and the belt that replaces it, one change at a time; the same everywhere; how Kubernetes counts, and doubling every fifteen seconds; eyes, and an alarm with a rope; five copies of ninety-six, and back; two versions on one table; then the fix reaches everyone. Opening: every fare reads €0.00. The bug is a price rounded before it is multiplied; the fix asks a rider's card for its currency, and riders who pay by invoice have none.

### 5. Full-Stack

[Plan](ep5/plan.md). A whodunit: a car waits at an empty corner, the rider was told there were no cars and then charged, and there is not one error. Four alibis (phone, backend, cloud, dashboards), one trace, twenty-eight seconds, and the fix, *until*. It replaces the outline "One Tap, Four Worlds", which retold the ride through all four layers and had nothing to find out. It needs none of the other episodes.

**Kept as alternatives:** the four episodes joined into one full-length cut; a data-engineering episode (*Why Did the Price Just Double?*, positions turned into surge prices; the most liked addition under that comment asks for data engineering).

## Order and gates

1. **Backend first.** Title, thumbnail and the first thirty seconds are agreed; the script is the creator's to rewrite; then the look, the voice, and a pilot of three scenes (1, 10, 17) before the other seventeen.
2. **Per episode:** agree the title and opening, and the script → voice → per scene a staging plan, the four plan reviewers, staging → the creator's review. The sentence-and-picture sheets exist for all five.
3. **Gate after Backend has been out seven days,** against the channel's own numbers, since 165 to 313 views a video is too few for fixed targets: more than 56% left at 0:30 (the best so far) and at least 35% at the midpoint (the best so far is 29%), and whether Home is still showing it. Titles are tested with the three-title test, not swapped by hand after a day.
4. **Then one at a time.** Frontend, Cloud, DevOps, Full-Stack is the planned order; none depends on another, so the gate may change it. Scripts 2 to 5 are first drafts until then: what Backend's retention shows is carried into them before they are voiced.

## Publishing

- **Playlist:** "Under the Hood". Titles do not carry it.
- **Shorts:** four an episode are named in its plan, through the Shorts workspace. The subject stays in the middle of the frame so a vertical camera still reads it.
- **Description:** what happens in the video in the search words, the line that the app and its numbers are made up and which event is real, "Logos belong to their companies."
- **Voice:** the channel's narrator (VoiceStudio VoxCPM2), as spoken, no stretching.

## Left out on purpose

Language comparisons, framework rankings, prices, certifications, "which should I learn". Backend: search and analytics stores, REST against gRPC against GraphQL, sharding. Frontend: styling, testing, native apps. Cloud: serverless, provider comparisons. DevOps: version control basics, GitOps in depth, service meshes. Full-Stack: sagas and workflow engines, contract testing.

## Sources

Each plan lists its own facts with links. The events and the figures that carry an episode:

| Event or fact | Source |
|---|---|
| Flexcoin | [ESET, 5 March 2014](https://welivesecurity.com/2014/03/05/bitcoin-bank-flexcoin-shuts-down-after-attackers-loot-570000-from-hot-wallet) (quotes the company) |
| Uber's phantom cabs | [Vice Motherboard, 2015](https://www.vice.com/en/article/ubers-phantom-cabs/) |
| Uber's polling, 80% | [Uber Engineering](https://www.uber.com/us/en/blog/real-time-push-platform/) |
| Facebook's phantom message | [InfoQ, May 2014](https://www.infoq.com/news/2014/05/facebook-mvc-flux) · [Flux](https://facebookarchive.github.io/flux/docs/in-depth-overview/) |
| Strasbourg fire | [Netcraft](https://www.netcraft.com/blog/ovh-fire) · [The Register](https://www.theregister.com/2022/03/22/ovhcloud_fire_datacenter_report/) |
| Rust's servers | [PC Gamer](https://www.pcgamer.com/uk/how-rust-got-back-online-after-its-servers-literally-caught-fire/) |
| Open databases | [Unit 42, 2021](https://unit42.paloaltonetworks.com/exposed-services-public-clouds/) · [511 minutes](https://securityaffairs.com/wordpress/124959/hacking/vulnerable-honeypot-exposure-analysis.html) |
| Leaked keys | [Unit 42, 2023](https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking) |
| Failover time | [AWS RDS](https://docs.aws.amazon.com/en_en/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.Failover.html) |
| CrowdStrike | [its preliminary review](https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/) · [8.5 million, Microsoft's first estimate](https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/) |
| Knight Capital | [the SEC's order, quoted](https://www.jrvarma.in/blog/Y2013/Knight-Capital.html) · [retold](https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/) |
| Autoscaling and rollouts | [HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) · [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| Speed and stability | [DORA](https://dora.dev/guides/dora-metrics-four-keys/) |
| Mars Climate Orbiter | [NASA, Mishap Investigation Board](https://llis.nasa.gov/llis_lib/pdf/1009464main1_0641-mr.pdf) |
| Deadlines | [gRPC](https://grpc.io/docs/guides/deadlines/) · [RabbitMQ](https://www.rabbitmq.com/docs/ttl) · [W3C Trace Context](https://www.w3.org/TR/trace-context/) |

All read on 1 December, with one exception: the SEC's own pages on Knight could not be opened from here, so the wording about the 97 emails follows a retelling and is to be read at the source before episode 4 is voiced.

## Files

- Boards: `storyboards/uth-*.json`, in the series `storyboards/series/under-the-hood.json`.
- Their sources: [scripts/uth/](../../scripts/uth/) has one file an episode (`ep1-backend.mjs` to `ep5-fullstack.mjs`) and [series.mjs](../../scripts/uth/series.mjs), which holds the clock, the shared rules and the writer. `node scripts/uth/ep<N>-<name>.mjs` writes a board, `--dry` prints timings, `--sheet` writes the tables into that episode's plan.
- **A board you have edited, voiced or commented on is yours:** the writer compares it with what it last wrote (`scripts/uth/written/`) and leaves it alone.
- Plans: [ep1](ep1/plan.md) · [ep2](ep2/plan.md) · [ep3](ep3/plan.md) · [ep4](ep4/plan.md) · [ep5](ep5/plan.md) · [frames for the look](look-test-frames.md).
