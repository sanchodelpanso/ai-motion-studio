# "Every X Explained": which topics are still open (2026-12-09)

The question: if VisuPlain copies CodistCS's format with better visuals and on-screen simulations, which topics should come first?

## Method

`node scripts/youtube-every-x.mjs` (the app's YouTube sign-in, read-only, about 5,400 quota units). For each of 26 topics it runs two searches for "every … explained": the most-viewed uploads of the last 24 months, and the newest uploads of the last 120 days. Each video gets its channel's subscriber count. Titles are matched to the topic by a keyword pattern; `--show <n>` prints the videos behind topic n. Raw results: `renders/youtube-research/every-x/`.

## What the genre looks like

- **It is crowded.** About fifteen channels publish this title pattern every week or two: Byte Sized Explainer (195k subscribers), explainerguy01 (92k), Explainer Chris (76k), Mr. Byte (60k), Just Explained (57k), Tech in a Teacup (50k), Bit by Bit Explained (27k), Prime Explained (26k), Socket-X (25k), Techs Explained (25k), PC Explainer (22k), Norman Explains (14k) and more.
- **There are two lanes.** PC hardware for buyers (RAM sizes, monitors, ports, operating systems) is where most of those channels work, and every plain noun has four to ten list videos. Developer maps (data structures, APIs, networking) is CodistCS's lane, with far fewer list videos and almost no small-channel hits.
- **The window after a first hit is short.** "Every Illegal Operating System" went 400k (February, 8.9k subscribers) → 2.10M (July) → 644k (August) → 4k–6k (November). "Every Game Engine" went 194k (March) → 5.2k from a 60k-subscriber channel (November). The fourth copy gets a few thousand views at best.
- **Small channels break out with a new sub-angle of a proven noun,** not with the noun itself: Every Audio Port (915 subscribers, 289k), Every Screen of Death (1.5k, 395k), Every Smartphone Screen Refresh Rate (715, 249k), Every Engine Sensor (6.5k, 516k).
- **The hardware lane rewards buying advice over mechanism.** Every RAM Size / Timing / DDR: 400k–1.4M. "Every Type of Computer Memory Explained" (how each works): 16k on a 25k-subscriber channel.

## The 26 topics

| Topic | Best list-style video | Recent copies from small channels | Reading |
|---|---|---|---|
| Graphics settings | Every Graphics Setting, 557k (Explainer Chris, 76k subs, 2026-03). The only list video; per-game settings guides get 100k–1M each | none | **One hit, nine months old. Best fit for simulation** |
| Phone sensors | None. One video exists: 113 views, 3 subs. Nearby: Every Engine Sensor 516k (6.5k subs, 2026-06) | none | **Empty. Demand for the phone version is unproven** |
| Data structures | CodistCS, 563k (2026-04). The only list hit in 24 months | median 51 views | **Open. Developer audience, no small-channel hit** |
| Sorting algorithms | All the Sorting Algorithms, 80k (Boot dev, 2025-04). Stand-up Maths' sorting video: 2.75M (2026-09) | 7.9k (798 subs, 2026-08) | **Open, cheapest to build** |
| Cyber attacks | Most Dangerous Computer Viruses, 6.21M (68k subs, 2026-02); Every Type of Computer Virus, 981k | news-driven this autumn; 201k (2.7k subs) on a news story | Largest demand in the scan; "every attack on one login" not made |
| Network protocols | Every Hardware Protocol 677k (2026-03); Every Network Protocol 400k (2026-05); "give me 22 minutes…" 827k (28k subs, 2026-11) | best 758 | Strong, crowding fast |
| Memory and storage | Every DDR RAM, 1.42M (2025-12); 35 list videos | 21k (200 subs), 11k (906 subs) in November | Saturated, but lifted by the RAM shortage; buyers' topic |
| Databases | None above 100k as a list | best 2.0k | Open, unproven |
| Machine learning algorithms | 542k (2025-02), 411k (2026-03), CodistCS 264k (2026-11) | best 1.2k | A fresh hit two weeks ago; wait |
| Display types | Every Screen Resolution, 1.99M (2026-01); 68 list videos | 1.3k (115 subs) and 2.1k (50k subs) in November | Saturated |
| Ports and cables | Every USB Port Color, 993k (2026-07); 50 list videos | Every Audio Port 289k (September); 1.3k in November | Saturated; sub-angles taken |
| Operating systems | 2.35M (2025-03); Every Illegal OS 2.10M (2026-07) | 4k–6k in November | Flooded |
| File and image formats | Every Image Format, 666k (14k subs, 2026-07) | 1.2k, 1.5k | Window closed |
| Game engines | 194k (2026-03) | 5.2k (60k subs), 1.1k, 177 in November | Window closed |
| Batteries | 177k (Techs Explained, 2026-10) | 2.7k | Just taken; outside our lane |
| Internet connections | 185k–351k (Prime Explained, 2025) | 1k–1.5k | Weak |
| Wireless | Every Wi-Fi Generation, 169k (2026-01) | 8.4k from a 50k-sub channel | Weak |
| Types of computer | Byte Sized Explainer owns "Every Computer …" (636k–1.26M) | — | Taken |
| Linux distros | 38 list videos, median 706 views | — | Flooded |
| Encryption | 6.5k (Prime Explained, 26k subs, 2026-10) | best 1.7k | Dead as a list |
| Compression | None; 3Blue1Brown's series owns the topic | — | Not a list topic |
| Neural networks | None | median 16 | Dead as a list |
| Probability distributions | None as a list; "All of Statistics in 1 Hour" 923k | median 37 | For the statistics channel |
| Video codecs | 52k | — | Weak |
| Logic gates | None (school lessons only) | best 290 | Dead |
| Programming paradigms | Nothing above 100k | — | Dead |

## Shortlist

1. **Every graphics setting, on one frame.** The same 3D scene, with one setting switched at a time: resolution, anti-aliasing, shadows, ambient occlusion, reflections, ray tracing, upscaling, frame generation, V-sync, motion blur. Every one of these can really run in our WebGL code, so the video is a simulation from start to end, and the same code is the first page of an interactive site. The audience is every PC and console player. Risk: one list video is the only proof in this form.
2. **Every sensor in your phone.** The phone tilts and the reading moves. Nobody has made it; the car version did 516k from a 6.5k-subscriber channel. Risk: nobody has shown the phone version is wanted.
3. **Every data structure, with the same ten values.** CodistCS's second-biggest video and still the only list hit. One stage, one input, a step counter. Risk: a developer and student audience only, and no small channel has broken out here.
4. **Every sorting algorithm, raced.** The cheapest pilot: one stage, one set of bars. Same risk as data structures.

Held for later: cyber attacks (needs a news-free week and care to explain, never instruct), network protocols (four hits in three months), databases (after data structures, if that lane works).

## Correction: the developer lane does produce small-channel hits

The table above searched only the exact "every … explained" titles, where big channels fill the top 50. A second pass searched twelve developer topics by views over the last 12 months (4–20 minute videos) and kept channels under 30k subscribers with 50k+ views. It found them in most topics:

| Lane | Small-channel hits (views, subscribers today) |
|---|---|
| How AI / LLMs work | Kind of Burgundy 545k (5k, started November); The Architecture Layer 202k (3k, started September); Visual AI 198k (13k); The Gradient Descent 160k and 102k (11k); Xplained with MUSHROOMS 627k (2k); Dan Grib 1.84M and No Hype AI 1.18M on a claim title |
| How the pieces fit together (backend, DevOps) | akashcodeofficial "How Docker, Kubernetes, Redis, Kafka & Prometheus Fit Together in One Application" 493k (12k); Byte Lab "Every Major DevOps Tool Explained" 203k (9k), a copy of CodistCS's hit 16 months later; AgentStax backend fundamentals 99k (3k); Code Wrap 74k and 60k (4k, 17 videos) |
| Algorithms as a simulation | CompilerStuck "20 Sorting Algorithms Visualized (50,000 Elements)" 424k (8k) |
| Networking | Explainify why "Every Networking Term Explained" 151k (3k, 8 videos); DevPsyche 136k (18k); Techs Explained 677k (25k) |
| Graphics APIs | Pfyre Explainer "Every Graphics API Explained" 195k (1k) |
| General computer science | Simplex Academy "Computer Science Finally Explained for Complete Beginners" 400k (23k, started June) |

Thin in this pass: data structures, databases and system design as plain lists. The only hits there came from larger channels (CodistCS 563k, Visualcoders' API design patterns 285k from 14k).

So the developer lane is open to a small channel. The strongest evidence is for AI mechanisms, "how the pieces fit together" maps and simulations of algorithms.

## What this means for boards we already have

- **"Every Screen Type Explained" should not ship under that title.** Display lists are saturated, and November's plain copies got 1k–2k views, one of them from a 50k-subscriber channel. It needs a sub-angle nobody has listed.
- **The compression video stays a single-topic video.** There is no list demand for compression.

## Limits

- A search returns at most 50 results, so each topic is a sample. The keyword match lets some off-topic videos through; the table was read by hand from `--show`.
- Hits are from the last 24 months only. Older classics are not counted.
- Subscriber counts are today's, so a channel that broke out has already grown.
- No TubeBuddy scores and no Google Trends in this pass.
- None of this predicts a hit. It removes taken and dead topics.
