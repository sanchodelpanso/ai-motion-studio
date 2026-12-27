# VisuPlain quarter plan: 2026-12-10 to 2027-03-10

Written 2026-12-09, revised 2026-12-11: the channel look is picked (Pencil drawing v2, below), and the zip and telescope videos are dropped for good, not set aside (the zip one is past its moment). Twelve videos from 23 December, one every 6–7 days. Evidence: [breakouts and launch test](youtube-research/2026-12-06-breakouts-and-launch-test.md), [new topics](youtube-research/2026-12-06-new-topics.md), [boosted in 48 h](youtube-research/2026-12-08-boosted-48h.md), [Every X topics](youtube-research/2026-12-09-every-x-topics.md).

## Direction

CodistCS's space (computer science, developer systems, AI), with better pictures and a simulation running on screen in every video. Three lanes, so the quarter also tells us which one the channel should become:

| Lane | What it is | Why |
|---|---|---|
| **A. AI mechanisms** | One mechanism of AI, trained or run on screen | Most small-channel hits in the last year (545k, 202k, 198k, 160k from channels under 13k subscribers) |
| **B. System maps** | How the parts of one real app fit together | 493k from 12k subscribers; 203k for a copy of CodistCS's DevOps video; CodistCS's own API and DevOps hits |
| **C. Every X, simulated** | A list where every item runs on the same stage with the same input | "20 Sorting Algorithms Visualized" 424k from 8k subscribers; CodistCS's data structures 563k |

One slot a month can be swapped for a news-pegged explainer when a story fits our mechanisms.

## The look

Every video is drawn in **Pencil drawing v2** (the "Penil Drawing" look, `library/looks/penil-drawing.json`, version v2), the creator's pick on 2026-12-11 after the art-direction rounds in `renders/art-direction/`. It is coloured pencil and graphite on warm paper. Shapes are chunky rounded boxes with dot eyes, closed by a thin wobbly outline, and stand on one hand-ruled ground line over a hatched smudge. Frames are sparse and centred. Labels are mono text on near-black chips.

All of that is the same in every video. **Only the main colour changes, and it tells the lane.** Everything else in a frame stays graphite and putty grey, so one colour carries what to watch:

| Lane | Main colour (creator, 2026-12-11) |
|---|---|
| A. AI mechanisms | sage green |
| B. System maps | cobalt blue |
| C. Every X, simulated | the look's own orange |

The look is built once, 11–18 Dec, as one shared kit that every scene uses: paper, ground line, smudge, block, column, chip, the box character, and the lane colour as one setting. Video 1 is the first to use it.

## Slate

| # | Publish | Working title | Lane | Starts from |
|---|---|---|---|---|
| | 11–18 Dec | **Build the look:** Pencil drawing v2 as one shared kit, with the lane colour as a setting | | Picked 11 Dec |
| 1 | Wed 23 Dec | Every sorting algorithm, raced on the same data | C | New. Cheapest build; the first video in the shared look. Keyframes started in renders/art-direction/sorting-pencil |
| 2 | Wed 30 Dec | The entire backend, explained by one taxi ride | B | Script v3 awaits your review. The stills made so far are in other looks and are not reused. If the review isn't in by 18 Dec, video 3 moves up |
| 3 | Wed 6 Jan | Nobody taught ChatGPT English (how AI learns) | A | New. One tiny network trained on screen |
| | **Fri 8 Jan** | **Gate 1:** read videos 1–3 | | |
| 4 | Wed 13 Jan | Every data structure, with the same ten values | C | New, on video 1's stage |
| 5 | Wed 20 Jan | Every AI image starts as noise (diffusion) | A | New. The noise clears step by step on screen |
| 6 | Wed 27 Jan | How Docker, Kubernetes and a queue fit in one app | B | Under the Hood DevOps storyboard (22 scenes), retitled to stand alone |
| 7 | Wed 3 Feb | Why AI runs on GPUs | A | New |
| 8 | Wed 10 Feb | Every graphics setting, on one frame | C | New, the largest build; its scene is prepared from mid-January |
| | **Fri 12 Feb** | **Gate 2:** read videos 4–7 | | |
| 9 | Wed 17 Feb | Why AI gets worse the longer you talk | A | New (context window, KV cache) |
| 10 | Wed 24 Feb | This game starts before Windows does (kernel anti-cheat) | B | Script v1 exists; drawn in the shared look |
| 11 | Wed 3 Mar | Best lane after gate 2 | — | Candidates below |
| 12 | Wed 10 Mar | Best lane after gate 2 | — | Candidates below |

The zip and Roman telescope videos are dropped (creator, 2026-12-11): every video from now on is made in one design language, and the zip one is past its moment. Their boards stay on disk but are not scheduled.

Candidates for 11, 12 and news swaps:
- **A:** what happens when AI trains on its own output; why AI benchmarks mislead; how an AI agent deleted a production database.
- **B:** the cloud and frontend episodes of Under the Hood (storyboarded); every networking term on one request.
- **C:** every sensor in your phone; every type of computer memory (board exists, 34 scenes).

Not this quarter: Every Screen Type (display lists are saturated; it needs a new angle), the VibeLens story (you asked to keep it unpublished), plain lists of databases or system design concepts (no small-channel proof).

## Rules for every video

1. **The title names a thing or makes a claim.** No "Part 2", no trend jargon.
2. **The title's claim is on screen and spoken in the first 5 seconds.**
3. **A simulation carries the middle:** one stage, one input, one meter, and only the mechanism changes.
4. **8–12 minutes.** Longer only after a lane has an audience.
5. **"Every X" only for a topic new to the format, or with one older hit.**
6. **Two thumbnails in Studio's Test & compare,** not three.
7. **The last line leads into another video of the same lane.** No outro.

## A six-day cycle

| Day | Work |
|---|---|
| 1 | Demand check, script, title and thumbnail idea |
| 2 | Voice; the stage and the simulation |
| 3–4 | Scenes |
| 5 | Review frames, fixes, two thumbnails |
| 6 | Export, upload, one Short cut from the render |

This pace has not been held yet. Videos 2, 6 and 10 start from existing scripts or storyboards; everything is redrawn in the shared look, so the first two videos carry the cost of building it. If a video slips, the slate moves down one slot; nothing is rushed out to keep a date.

## Gates

Read each video at 72 hours and 7 days, on the same surface:

| Measure | Today | Target |
|---|---|---|
| Retention against similar videos at 30 s and 60 s | 0.3–0.55 | 0.5 or more |
| Home engaged rate (engaged views ÷ Home views) | 17–29% | 30% or more |
| Likes per engaged view | 2–5% | hold |
| Home views on days 3–5 | stop | still growing |

- **Gate 1 (8 Jan):** if the openings are still below 0.5 in every lane, the next block changes openings and packaging before topics.
- **Gate 2 (12 Feb):** the lane with the best rates gets slots 11 and 12 and most of the next quarter. A lane with nothing above today's numbers after three videos is dropped.

View counts are not a gate. On a channel this size they are mostly luck.

## Needed from you

- **Done 11 Dec:** the look, Pencil drawing v2.
- **Done 11 Dec:** the lane colours: AI green, systems blue, Every X orange.
- **By 14 Dec:** whether the box character keeps orange in every lane or takes the lane colour, and whether every video opens on a phone that the camera zooms into (your idea from 10 Dec).
- **By 18 Dec:** review of the backend script v3 (video 2).
- **Each video:** the thumbnail pick.

## Outside this plan

- The statistics channel, agency tutorials and lesson boards are not scheduled here. Work on them comes out of the same days.
- The interactive website is a later priority. The simulations for videos 1, 4 and 8 are written as self-contained code so they can be reused there.
