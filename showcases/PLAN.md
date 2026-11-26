# Lessons in the studio: plan

Status: agreed 2026-11-25. **Phase 1 built and checked on 2026-11-26** ("Phase 1 as built", below). **Phase 2 built on 2026-11-26:** the ten-step lesson on one stage, with every player feature below; the creator said yes to all six decisions. What it is: [photography/lesson-plan.md](photography/lesson-plan.md). Waiting on the creator: the blur choice (decision 5), judged on the board `aperture-blur-test`. The spike ([spike/FINDINGS.md](spike/FINDINGS.md)) proved a lesson runs from the studio's own parts, look and take. This plan brings lessons into the app, so the creator iterates on them the way they do on videos: watch, comment in the app, get fixes, watch again.

## Why the order changed

The first order put the Lesson page after the first full lesson. It now comes first. The creator's loop is commenting in the app; without it, every note on ten steps would go through a chat in words.

## Phases

1. **Lessons in the app.** A lesson becomes a board. A Lesson workspace plays it through the real player and takes comments on what is on screen.
2. **The photography lesson,** built in that loop: the blueprint's ten steps on one stage, with the player features below. It needs the creator's call on the decisions at the end first.
3. **Whatever proved awkward while building it.** Probably a step inspector (card text, task, feedback and hints edited in place), the lesson review loop and the export package.
4. **Logistics,** to test that the model isn't built around photography. It is mostly clips and hotspots: hotspots that fly the camera to a place, steps in any order, and a knob that moves time.

## Phase 1: what gets built

### A lesson is a board

A lesson board is a board folder like any other, plus one file:

| File | What |
|---|---|
| `storyboards/<id>.json` | The board, with `"kind": "lesson"`. Its scenes are the lesson's steps, in order. A step's scene is the camera move into it; the step rests at the scene's end. |
| `storyboards/motion/<id>/project.json`, `parts/`, `takes/`, `look/` | The stage, exactly as a video keeps it. One take spans every step; the look is a 3D look (`library/looks3d/optical-daylight` for the photography lesson). |
| `storyboards/motion/<id>/lesson.json` | The lesson: its steps in order (id, title, `move`: seconds of the camera's move into it), and what the learner does: the knobs (stops, the channels each drives), the pins (hotspots on parts), and each step's layout, card, task, goal, feedback, hint and checklist. |

**`lesson.json` is where steps are added, dropped and reordered.** Each time the lesson is built, the board's scenes follow its steps (one per step, as long as its `move`), and so do the take's span, length and play map. Only what differs is written. This way the chat adds a step by editing files alone: the planner's route for adding scenes enforces a video's rules (spoken sentences, purposes, entities), which a lesson step doesn't have.

Because the stage is an ordinary take, the Objects studio, the Motion graph ("Keep this view" sets where a step's camera rests), the Look workspace, versions and the chat all work on a lesson as they do on a video.

The build refuses a take clip on a channel a knob drives: that channel belongs to the learner.

### The player moves into the app

The spike's `<lesson-player>` moves to `src/lesson/`. The app plays lessons with it, and the export bundles the same code, so what plays in the app is what ships. For the app it gains: `jump(step, knobs)` to open any step in any state, a `reduced-motion` attribute, and `describeAt(x, y)` to name what is under a point (a pill, a button, a part of the 3D picture).

The API serves a board's lesson as the player reads it (`GET /api/storyboards/<id>/lesson`) and its stage as a module (`…/lesson/stage.js`), built from the board's files when asked. `…/lesson/check` returns only the problems, for the chat.

### The Lesson workspace

- **Viewport:** the lesson, as big as the workspace allows, at its fixed 960 × 600 proportions.
- **Steps:** the scene strip above it. A click opens that step.
- **Head row icons:** comment (C); comments panel; events panel ("what your LMS would record"); problems (what the build found); restart as a new learner; reduced motion; fit or actual size (960 px, as a page would show it). A lesson that cannot play shows its problems in place of the player.
- **Comments on a state:** press C and click anything in the lesson. A small box in the middle takes the words. The comment is saved with the board's other comments, over its step's stretch of the take, with a last line like `[Lesson: step 2 “Set the f-stop” (dial), aperture f/11; at x 41%, y 63% of the lesson; on the pill “f/4”]`. Opening a comment puts the lesson back in that state. Replies, marking done, the chat's `answer_note` and the review loop work unchanged, because the format is the one every comment already has.
- **Reload in place:** when any of the board's files change (a part, the look, the take, `lesson.json`), the lesson rebuilds and reopens on the same step with the same knob values.
- **Workspaces on a lesson board:** Lesson, Plan, Motion graph, Look & style, Objects, Assets, History and Technical details. Video-only ones are hidden.

### New lesson

"New lesson" sits beside "New storyboard" on the Storyboards page. It asks for a title and makes a lesson board from a template: one step, an empty stage in the Optical Daylight look, a starter `lesson.json`. The chat or Claude Code builds from there.

### The chat

On a lesson board the chat's prompt gains a short LESSON section: what `lesson.json` holds, steps as scenes, knobs owning channels, `[Lesson: …]` comments, and `…/lesson/check`. Its guide folder gains `lesson.md` with the whole format.

### The first lesson board

`demystifying-aperture`: the spike's three steps (the f-stop scale, set f/4, the summary) moved into a board. The full ten-step lesson is phase 2, on the same board.

## Phase 1 as built (2026-11-26)

| Where | What |
|---|---|
| `src/lesson/` | The player, moved from the spike: `element.ts` (with `given`, `jump()`, `where`, `describeAt()`, the `reduced-motion` attribute), `stage.ts` (with `pickAny()`), `ui.ts` (with `describe()`), `sound.ts`, `types.ts`, `main.ts`, its type face. `build.ts`: a board's lesson as the player reads it, its problems, the steps-to-scenes rule, and the comment line written and read back. |
| `tools/storyboard-api/lesson.ts` | `GET …/<board>/lesson`, `…/lesson/stage.js`, `…/lesson/check`; `POST /api/storyboards-new/lesson` (the template). |
| `src/storyboard/LessonView.tsx`, `lesson.css` | The Lesson workspace. |
| `Navigation.tsx`, `Board.tsx`, `Storyboards.tsx`, `types.ts` | The Lesson workspace on lesson boards only, and the video-only workspaces hidden there; "New lesson"; `kind: "lesson"`. |
| `tools/chat/prompt.ts` | `LESSON_CORE` in the chat's prompt on a lesson board; `lesson.md` among its guide topics. |
| `library/looks3d/optical-daylight/` | The spike's look, as a library 3D look. |
| `storyboards/demystifying-aperture*` | The first lesson board, made once by `photography/make-board.ts`. |
| `spike/build.ts` | Now bundles the player from `src/lesson`. |

Checked in Chrome on this Mac (GPU), on the live app at 1600 × 950:

- The Lesson workspace plays the board's lesson, with no page errors. A step chip opens its step, setting the step's starting stops.
- C, then a click on the f/4 pill, opens the comment box with "Step 2 “Set the f-stop” · aperture f/1.4 · the pill “f/4”". The saved comment spans the step's scene (1.6–2.8 s) and ends with its `[Lesson: …]` line. Its marker sits on the pill, its step chip counts it, and opening it from the panel puts the lesson back in that state.
- Editing `lesson.json` on disk reloads the lesson on the same step with the same stops.
- Fit (1,055 px wide here) and actual size (960 px) switch, and so does reduced motion.
- Plan, Motion graph (the one-shot take across the three steps), Objects (the lens with its aperture slider) and Look open on the lesson board with no errors.
- "New lesson" makes a board from the template and opens it on its Lesson workspace.
- Adding a step to `lesson.json` alone gave it a scene, extended the take's span and length, and mapped it to the take, with no problems.
- The chat's prompt on the lesson board has the lesson section, and its guide gains `lesson.md`. A video board's prompt is unchanged.
- The spike still builds (274.6 KB gzip) and passes its 33 checks.

Found on the way, not changed:

- Deleting a board leaves its `storyboards/motion/<board>/` folder (true of every board). A new lesson with a deleted one's title gets a "-2" name.
- The template's empty stage shows a faint line across the floor; the lens lesson doesn't.

## The player, for the blueprint (phase 2)

The spike already covers step 2, and most of 6 and 10.

| Step | Needs |
|---|---|
| 1 | Blades breathing until touched; Continue after clicking the lens |
| 3 | A magnifying loupe you drag over the scene |
| 4 | A before/after divider: one view at two apertures |
| 5 | A live light meter in EV |
| 6 | Turning the ring itself by dragging round the barrel; the ring glows on a pass |
| 7–8 | Passing anywhere in a range; a Capture button with shutter flash and sound; a viewfinder grid; reticles that turn green when their point is sharp |
| 9 | Answer cards with feedback on each; thumbnails rendered from the stage |
| 10 | Sandbox: every control free, no goals |

Two additions to the lesson format sit under these:

- Clips that play on an event (pass, retry, capture) instead of at a time.
- A channel that a loop and a knob can share, for the breathing blades in step 1.

## Decided before phase 2 (2026-11-26: yes to all six)

1. **Stops:** full stops from f/1.4 to f/22 everywhere, with f/2 in place of f/1.8. The blueprint drops f/2 and f/4 from step 2 and uses f/1.8 in steps 3 and 7.
2. **Light meter:** ±4 EV around f/5.6. f/1.4 to f/22 is eight stops, so the blueprint's ±3 doesn't fit.
3. **Steps 3–4:** the learner turns the ring first and the card explains after. In the blueprint they only watch.
4. **One tabletop stage instead of ten screens.** The lens sits in front of one toy town (the cars, the train, pines, mountains) that serves steps 3, 4, 7 and 8, and the camera travels between them. The lens you turn is the one the photo is taken through, so one knob moves the blades and the blur together.
5. **Blur (F2):** a third option to test beside the live 3D blur: a diorama photo with a depth map, blurred pixel by pixel by depth (the blueprint's "depth-map shader"). The app already estimates depth from photos for its photo planes.
6. **Darker teal on filled buttons,** to pass the contrast rule: white on #3B9AA9 is 3.3 : 1.

Also still open from the spike: Safari and Firefox (G3), frame time on the M1 Air (F3).
