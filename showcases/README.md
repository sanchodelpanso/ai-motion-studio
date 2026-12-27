# Showcases

Five or six showcases for an e-learning agency, made with the studio. Some are videos; some are interactive lessons that run on a web page. Everything for the project lives in this folder. It sits outside `src/` and `tools/`, so editing it does not restart the studio's API.

## What is here

| Path | What |
|---|---|
| [showcase-map.csv](showcase-map.csv) | The agency's list of 13 showcase ideas, with priorities |
| [PLAN.md](PLAN.md) | Lessons in the studio: the phases from here, phase 1 as built and checked, and the decisions open before the full photography lesson |
| [photography/make-board.ts](photography/make-board.ts) | Made the `demystifying-aperture` lesson board once, from the spike's three steps |
| [photography/lesson-plan.md](photography/lesson-plan.md) | The ten-step aperture lesson as built (phase 2): the stage, the steps, what the player gained |
| [photography/v2/](photography/v2/README.md) | Version 2 of the aperture lesson: the golden-hour toy diorama built and light-baked in Blender (diorama.py), its models' sources, the camera chrome, and scripts to check it |
| [photography/stage.ts](photography/stage.ts) | Laid the ten steps out on the board: the camera's views and arcs, the optics, lesson.json (run while tuning) |
| [photography/make-blur-test.ts](photography/make-blur-test.ts), [photoprint.js](photography/photoprint.js), [depth-map.py](photography/depth-map.py) | The blur test (decision 5): the board `aperture-blur-test`, a generated toy-town photo blurred by its estimated depth beside the live 3D blur |
| [english/lesson-plan.md](english/lesson-plan.md) | The languages showcase as built: "Check-in at the Airport", an English for Travel sample lesson on the board `check-in-at-the-airport`. Its photos are generated, every word and number on them is code |
| [english/make-board.ts](english/make-board.ts), [airport.js](english/airport.js), [voices.ts](english/voices.ts) | Made and laid out the airport board (photos copied in with depth maps, camera framings, lesson.json); its stage part (photos on a plane, the scale's display and the departure board drawn in code); its spoken lines (Kokoro, word-aligned) |
| [spike/PLAN.md](spike/PLAN.md) | Plan for the first technical proof: one knob, one step, one standalone page |
| [spike/FINDINGS.md](spike/FINDINGS.md) | What the spike showed: every check's result, the decisions it closed, follow-ups, how to run it |
| [spike/](spike/) | The spike itself: a lens and a blur-lab lesson, the build and the check run. Its player now lives in the app, `src/lesson/` |
| [photography/lesson-blueprint.md](photography/lesson-blueprint.md) | The ten-step aperture lesson as written by the agency |
| [photography/design-system.md](photography/design-system.md) | The lesson's design system, "Optical Daylight": tokens, type, layout, controls, motion, accessibility |
| [logistics/PLAN.md](logistics/PLAN.md) | Plan for the logistics showcase: an explorable East Coast network map with a followed shipment, for a fictional carrier; the style reference is [logistics/reference-style.png](logistics/reference-style.png) |
| [logistics/PLAN-v2.md](logistics/PLAN-v2.md) | Varden Freight v2, the photoreal rework after the creator's four concept screens and spec ([logistics/concepts-v2/](logistics/concepts-v2/)): board `varden-freight`, look `alabaster`, terrain from NOAA elevation data (`logistics/v2/`) |
| `library/looks3d/blueprint-coast/`, board `east-coast-network` | The logistics look and its pilot board (phase 1 of [logistics/PLAN.md](logistics/PLAN.md)) |
| photography/Gemini_Generated_Image_….jpeg (3) | Reference pictures for the design system: colours and type, components, layout. Their hex values differ from the markdown's; the spike follows the markdown |
| [photography/reference-lesson-plan.png](photography/reference-lesson-plan.png) | Reference picture for the lesson. Mood only: its labels are garbled |
| [videos/PLAN.md](videos/PLAN.md) | The four tutorial videos (map rows 2, 6, 9 and 10): formats, how they are built, the screencast kit A and B share, and seven decisions. One script draft per video in `videos/<slug>/script-v1.md` |

## Status

| Date | What |
|---|---|
| 2026-11-25 | Approach agreed. Code read: the runtime separates cleanly from the studio. Spike planned, not started |
| 2026-11-25 | Spike built and checked: go. 33 checks pass. Open: live blur or stills (F2), Safari and Firefox (G3), frame time on the M1 Air (F3) |
| 2026-11-26 | Phase 1 of [PLAN.md](PLAN.md) built and checked: lessons are boards (`kind: "lesson"`), the Lesson workspace plays them and takes comments on a state, "New lesson", the chat knows lessons. First lesson board: `demystifying-aperture` (the spike's three steps). Next: the creator's call on PLAN.md's open decisions, then the ten-step lesson |
| 2026-11-26 | Phase 2: yes to all six decisions; the ten-step lesson built on `demystifying-aperture` (one toy-town stage, live depth-aware blur, every blueprint interaction), played through by hand in the app (28 checks), reviewed by two reviewer agents. Blur test on `aperture-blur-test` for the creator to judge |
| 2026-11-26 | Logistics showcase planned ([logistics/PLAN.md](logistics/PLAN.md)): not a lesson but a sample interactive map for a carrier's site. Nothing built; six decisions wait on the creator |
| 2026-11-26 | Logistics: yes to all six decisions. Phase 1 built: the look `blueprint-coast` (three flat tones, cobalt ink the same width at any zoom, ground shadows, detail that fades) and the board `east-coast-network` with the Charlotte cross-dock and the reference picture's district. Waiting on the creator's yes on the look |
| 2026-11-26 | Logistics, phases 2–6 built and restyled after the creator's four concept sheets: the explore player, the map (white land, cobalt sea, road atlas, shields, counters and cargo chips, the month timeline), Look inside for Savannah, Charlotte, Newark and Brooklyn, and Follow VF-48213 over seven stops (a new one on I-95's Susquehanna bridge) to "Route complete — delivered!". Life at every stop while one rests there. The export (`showcases/logistics/export.ts`) plays alone in Chrome, WebKit and Firefox. Open: the reviewer agents' pass (stopped by the account's usage limit), site sounds, frame time on the M1 Air |
| 2026-11-26 | Logistics v2 (the creator's four concept screens and spec, "this level of fidelity"): [PLAN-v2.md](logistics/PLAN-v2.md) written, phase 1 built: the network map on real NOAA relief and sea floor, glowing amber routes, upright markers, and the player's new `atlas` chrome (frosted top bar, dark-glass KPI panel and chips, an area-chart month scrubber). The blue-line board stays as a second style. |
| 2026-11-26 | Logistics v2, phases 2–6 ("finish all"): the Charlotte cross-dock and the Savannah port as Blender-built, Cycles-baked dioramas the camera dives into from the map; the fleet studio (reefer cutaway, container chassis, car hauler) on a draggable turntable with callouts; the Offices region round New York harbour with office pins and people; three case studies with a moving shipment; the guided tour, the quote form, deep links. Two reviewer passes applied. See [PLAN-v2.md](logistics/PLAN-v2.md#phases-26-as-built-2026-11-26) |
| 2026-11-26 | Languages: "Check-in at the Airport" (the creator's pick over the brief's restaurant), an English for Travel sample lesson on `check-in-at-the-airport`. The creator's rule: images are only generated photos of the airport, the rest is built in code. Ten steps (find the words, sounds, polite requests, a dialogue that pauses to repeat, a bag to bring under 23 kg, a security question, a speech check, a gate announcement, a boarding pass), native voices aligned word by word, speech recognition a marked demo. Played through in the app and reviewed by two reviewer agents |
| 2026-11-26 | Languages, redesigned ("not that interesting"): an immersive glass look over full-screen photos, Amy the check-in agent, a boarding countdown, points and a streak, sound games and sentence building, branching answers, things flying, the pass printing, a jet taking off, and a live AI conversation with Amy (Claude Haiku 5.5 at low effort, `tools/lesson-talk.ts`). Played through at 2× (playthrough.mjs), two reviewer agents again, every finding fixed |
| 2026-11-26 | Languages, version 3 (the creator's four reference pictures and step-by-step blueprint, "this level of fidelity"): the player's `editorial` chrome, a 16:9 card with an ivory bar (step pill, LHR → LIS flight path as the rail, boarding countdown, seat), warm cards over full photos, and one paper boarding pass that changes in place (14B → 14A, 10:10 stamped, the way to gate 14, CLEARED TO BOARD). No points or streaks; speaking first everywhere. Amy and the bag drop re-shot over the traveller's shoulder; 30 new British lines. Ten steps after the blueprint ([english/lesson-plan.md](english/lesson-plan.md)), played through at 2× with wrong answers and the live AI |
| 2026-12-07 | Four tutorial videos planned ([videos/PLAN.md](videos/PLAN.md)), with a script draft for each: Schedule a Month of Content in 30 Minutes (a screencast), Automate Your Email Replies with AI (a screencast with live tests), Screens at Home (character animation, one evening played twice) and Active Recall (a five-minute lesson whose exercise recalls the lesson itself). Nothing built yet; seven decisions wait on the creator |
| 2026-12-17 | Tutorial videos: the creator's script review applied to all four scripts (logic, facts, hooks, pacing); each script lists its changes at the top, and [videos/PLAN.md](videos/PLAN.md) has the summary. Decisions 1 to 7 still open |
| 2026-12-17 | Tutorial video A rewritten as [videos/month-of-content/script-v2.md](videos/month-of-content/script-v2.md) from the creator's blank-slate review: one four-station workbench (4 real moments → 24 posts), an HTML/CSS stage with `brand.json`, 2:20 to 2:40 |
| 2026-12-17 | Video A's pilot (the first 43 s) built as an HTML stage twice, by Claude and by Gemini CLI, voiced and recorded; see [videos/PLAN.md](videos/PLAN.md) |

## Decisions so far

- **Delivery:** a page on a website, running in the browser as a demo. Desktop first. Phone is low priority. No LMS packaging for now.
- **Same authoring as video:** parts, look as code, takes. A lesson adds steps, goals and controls.
- **The model:** steps hold, clips play between them, knobs are live within them. Photography is mostly knobs; the logistics map is mostly clips.
- **Text and controls are HTML** over the 3D canvas, not drawn on it.
- **Voice:** one or two sentences when a step opens, never over the interaction. Any input cuts it. Everything is readable muted. Feedback is text and sound effects.
- **Events:** the player reports steps started, attempts and passes. A panel beside the demo can show them as "what your LMS would record".
- **The app:** the Lesson workspace came first (2026-11-25), before the full lesson: the creator's loop is commenting in the app. A lesson is a board whose scenes are its steps; `lesson.json` in its folder is where steps are added, and the board's scenes and the stage's take follow it.
- **Settled by the spike:** a knob owns its channel for the whole lesson, and the build refuses a take that drives it too. One take carries every step, each resting at its own time. Stages ship as built modules, so pages that forbid eval run them. The lesson is a fixed 960 × 600 card scaled to its width. The player draws only when something moves.
- **Still open:** the lesson's blur. Live 3D (since 2026-11-26 a depth-aware gather in the Optical Daylight look, without BokehPass's fringe; the camera can travel), or a generated photo blurred by its estimated depth map (photographic, but a still per view). Judge both on the board `aperture-blur-test`.

## Notes on the photography blueprint

To settle before building the lesson, not in the spike:

- The lesson is aperture, where the showcase map's photography row says "The Rule of Thirds in 90 Seconds". Aperture is the better interactive case.
- The stops are inconsistent: the step 2 scale leaves out f/2 and f/4, step 6 asks for f/4, and steps 3 and 7 use f/1.8, which is not on the full-stop scale.
- Step 5 shows ±3 EV, but f/1.4 to f/22 is eight stops.
- Steps 3 and 4 are passive. Letting the learner turn the ring before the card explains would fit the learn-by-doing aim better.
- Ten separate screens could be one stage (lens and viewfinder) with ten tasks.

## Which showcases are interactive

Interactive: photography and languages (lessons), logistics (an interactive 3D marketing demo) and modular homes (Fieldhouse). Videos: marketing, AI, parenting and the five-minute lesson ([videos/PLAN.md](videos/PLAN.md)).
