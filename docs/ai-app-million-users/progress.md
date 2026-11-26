# AI app video: scene-by-scene progress

The creator's plan (2026-11-19): every scene goes plan → review → render, through scene 27 (beside-postgres, the end of
the vector chapter, 9:17). Then the creator reviews and the reviewers run on the frames.

- Review: docs/plan-review.md (four Sonnet reviewers, then a Sonnet merge of at most 8 items).
- Plans: docs/ai-app-million-users/plans/NN-<scene>.md.
- Reviews: renders/ai-app/reviews/NN/ (role.md, merged.md).
- One take per chapter. Chapter takes join frame to frame: a take starts with the camera and every desk piece exactly
  where the last one ended (scripts/ai-app/desk.mjs holds every piece's fixed place).
- Rules: abstract matte clay, never wood ([[abstract-clay-not-wood]]); every object named as the viewer takes it; a
  tool arrives when the voice names it, with its ink label; handwritten ink notes with curved arrows; leftovers from
  ~10 s back cleared; room between parts; no move acting out a denied word.

| # | Scene | Chapter | Time (s) | Status |
|---|---|---|---|---|
| 1 | roadmap-wall | open | 0.0–22.3 | done (open@desk) |
| 2 | you-dont | open | 22.3–34.8 | done (open@desk) |
| 3 | vibelens | open | 34.8–53.8 | done (open@desk; comments 33/35, 2026-11-20) |
| 4 | friday-night | launch | 53.8–62.0 | done (launch@desk; plan 04-08 v3 + review, 2026-11-20) |
| 5 | the-brain | launch | 62.0–83.8 | done (launch@desk; plan 04-08 v3 + review) |
| 6 | long-memory | launch | 83.8–104.5 | done (launch@desk; plan 04-08 v3 + review) |
| 7 | the-bucket | launch | 104.5–127.4 | done (launch@desk; plan 04-08 v3 + review) |
| 8 | stop-here | launch | 127.4–141.6 | done (launch@desk; plan 04-08 v3 + review) |
| 9 | two-nightmares | pirates | 141.6–167.0 | built (pirates@desk; plan 09-13 + reviews, 2026-11-26) |
| 10 | who-are-you | pirates | 167.0–194.3 | built (pirates@desk) |
| 11 | the-wristband | pirates | 194.3–208.5 | built (pirates@desk) |
| 12 | allowed | pirates | 208.5–219.6 | built (pirates@desk) |
| 13 | rate-limit | pirates | 219.6–232.7 | built (pirates@desk) |
| 14 | frozen-screen | queue | 232.7–255.0 | built (queue@desk, 2026-11-26) |
| 15 | the-jam | queue | 255.0–266.4 | built (queue@desk) |
| 16 | accept-vs-do | queue | 266.4–275.5 | built (queue@desk) |
| 17 | coffee-shop | queue | 275.5–285.8 | built (queue@desk) |
| 18 | the-ticket | queue | 285.8–305.4 | built (queue@desk) |
| 19 | workers | queue | 305.4–326.0 | built (queue@desk) |
| 20 | same-question | cache | 326.0–363.7 | — |
| 21 | redis | cache | 363.7–404.3 | — |
| 22 | cdn | cache | 404.3–421.1 | — |
| 23 | sticky-note | cache | 421.1–439.9 | — |
| 24 | zero-results | vector | 439.9–475.4 | — |
| 25 | meaning-map | vector | 475.4–509.9 | — |
| 26 | nearest | vector | 509.9–539.6 | — |
| 27 | beside-postgres | vector | 539.6–557.0 | — |

## Restage to style-rules.md (2026-11-19, the creator: chapters 1–2 to ~90% of the references)

Done first: style-rules.md, the Blender clay set (blender/models/ai-*, clay part, USERS pill), the pen font.
- [x] desk.mjs compact: W() maps old desk places ×0.55 (u −60); AIM() scales distance (×0.6 + 300)
- [x] words: every note stands facing the camera (FACE), 'hand' → 'pen', printed caps → Inter
- [x] thin lines: dashline 2.4 mm ink dashes 10/7; ink arrows default thin
- [x] clay: cube → clay model (ai-backend engraved "Backend" for scene 5 on), Postgres → ai-postgres, AI block → ai-gpu,
      bucket → ai-bucket; floating labels the engraving replaces go
- [x] USERS card → clay pill, one row
- [x] phone photo → the illustrated selfie (vibelens-selfie)
- [x] scene 2: tools → clay tiles (ai-tile-*), outage tags → pen notes above with arrows, stitches drawn on the tiles
- [ ] frames per chapter beside the references (opening sheet #1–#9, Stage 3/4/5) → fix → commit
- [ ] then scene 7 (merged review parked) and 8

## Chapter 2 (launch) rebuilt to the creator's pictures (2026-11-20)

The creator's comments 33/35/36 and five more pictures (targets/05–08, 18). Plan
docs/ai-app-million-users/plans/04-08-launch-v3.md, four Sonnet reviews and the merge in renders/ai-app/reviews/launch-v3/.
- Scene 3: the app is a pencil wireframe drawn on the paper word by word (parts/phone: channels sketch, solid); the crash
  corner as the picture (parts/mark burst, parts/plot centred); the faint piece outlines gone.
- Scene 4: the drawing peels up into a phone lying flat on "build"; the link to ten small drawn friends; the blueprint view
  (yaw 22) with three numbered squares, pencil sketches and hand names.
- Scenes 5–8: the clay rises out of the blueprints layer by layer (parts/clay channel rise; Blender models ai-server-stack,
  ai-pg-stack, ai-cup); the launch desk is one row front-on in world mm (scripts/ai-app/row.mjs: phone 0, server 440,
  Postgres 740, cup 1040, 220 mm squares, names at z 212); the phone slides to x −130 for scenes 5–7 while off screen.
- New parts: wrap (paper slips round Postgres), card (paper cards: frameworks, logos, Reddit, 90%). The status note now
  keeps one size on the screen (holdToDesk scale).
- Not built: scene 9 on (CRISIS BEGINS starts from scene 8's last frame).

## The scheduled run of 2026-11-26 (06:03): scenes 9–47, the creator away

The creator's brief (01:29): finish every scene, as close as possible to the reference set saved that night
(targets/README.md, "The creator's reference set of 2026-11-26"), Blender for the models. Scenes 28–47 are tracked here
too (the table above stops at 27; the rows below continue it).

**Resume here if the run stops:** the last row below that says "built" is done; the next chapter starts from the
steps under "How a chapter is built". Everything is committed chapter by chapter.

| # | Scenes | Chapter | Take | Status |
|---|---|---|---|---|
| 9–13 | two-nightmares … rate-limit | pirates | pirates@desk | built, plan + visual reviews applied, committed 760ebae0 |
| 14–19 | frozen-screen … workers | queue | queue@desk | built, plan + visual reviews applied, committed 501fd7b9. Not re-reviewed after the fixes; the last 28 mm camera nudge in scene 16 (to clear a sliver of the gate) was written but not looked at |
| 20–23 | same-question … sticky-note | cache | cache@desk | built; plan + visual reviews applied; views measured clean (29–31 px). Not re-reviewed after the fixes |
| 24–27 | zero-results … beside-postgres | vector | vector@desk | plan written (plans/24-27-vector.md); plan review and build next |
| 28–32 | freezes-again … the-line | scale | scale@desk | — |
| 33–35 | my-machine … one-image | docker | docker@desk | — |
| 36–39 | three-am … reality-check | k8s | k8s@desk | — |
| 40–42 | the-typo … canary | cicd | cicd@desk | — |
| 43–45 | all-green … the-trace | observe | observe@desk | — |
| 46–47 | whole-picture, back-to-one | close | close@desk | — |

### How a chapter is built (the tools of this run)

- **Check every write.** A failed `write` leaves the old take on the board, and frames drawn after it look fine but
  show the old staging. Patch, write and draw as one chain that stops at the first failure (the run's helper did:
  `python patch && write && frames`), and read the write's summary line before looking at a frame.
- `scripts/ai-app/<chapter>.mjs` builds one take; `node --import tsx scripts/ai-app-takes.mjs write <take>` writes it
  (it refuses open@desk and launch@desk: see below), `frames <take> t…` draws frames.
- `scripts/ai-app/stage.mjs`: `carryFrom(X, '<take before>')` starts a take on the last frame of the take before it,
  read from the board as it is on disk; `holdNote` keeps the status note in its slot; `kit2` has the repeated moves
  (land, leave, card, thud, send, say, ring, hud, status). The status note is `NOTE(metrics, states)`: USERS, one
  metric row whose name can change, STATUS.
- New clay is modelled in Blender: `blender/models/ai-<name>/build.py` on `blender/models/ai-clay/kit.py`, built with
  `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/model-trip/blender_model.py
  -- blender/models/ai-<name> --samples 32`; registered in `scripts/ai-app/desk.mjs` CLAY.
- Plan → four Sonnet reviewers → Sonnet merge (renders/ai-app/reviews/<chapter>/) → build → contact sheets
  (a frame every 1.5 s) → two Sonnet visual reviewers → fixes → commit.

### Decisions made alone (for the creator to overrule)

- **open@desk and launch@desk are never rewritten from their scripts.** Both were changed in the app after their
  scripts ran (the status note's SERVED row, review comments 40–42), so `write` refuses them and every later take reads
  their end state from disk.
- **The gate needs room: the phone moves.** The phone slides from x 0 to −260 as scene 10 begins ("You just
  unlocked"), before WHO? lands where it lay. The board's rule "nothing is moved to make room" could not hold with the
  creator's pictures (the gate between phone and server). The phone is the user, outside the backend; no backend piece
  has moved.
- **AI MODEL stands one lane behind the gap between the server and Postgres** (x 602, z −335), not beside the server as
  in sheet 09 #3: Postgres stands there. The plan review picked "beside the server" (x 640, z −150); on frames the
  cube was half hidden behind the server and Postgres, so it went one lane back and the red stream runs in the gap.
- **Still to come (queue chapter, scene 16):** Postgres and the cup step forward to the front row and AI MODEL moves to
  the row's right end, on "separate accepting work from doing work", because the creator's Stage 3 picture and the
  final map have the queue where Postgres stands now.
- **Done in the queue chapter (scene 16, on "separate"):** Postgres steps to the front row (x 640, z 430), the cup too
  (x 940, z 430), AI MODEL slides to the row's right end (x 1330, z 40); the belt rises between at x 885. Scene 19 adds
  the second worker at x 1345, z 215.
- The belt shots (scenes 18–19) use one three-quarter view (yaw −22) that holds server, belt, workers, Postgres and cup
  whole: closer views always cut a neighbour.
- The café (scene 17) is clay pieces and paper slips at the front left (z 760), cream mugs (new model ai-mug) so they
  are not taken for OBJECT STORAGE; the pen note says "order taken", nothing shows the denied waiting.
- The rate limiter's dial stands on the paper in front of ALLOWED?'s near leg (the final map has it on a leg); shown
  on the path view with its count on a paper card, no close-up (every close-up there cut the server or the phone).
- The arches are terracotta in this chapter (sheet 10) and can turn the final map's grey later (parts/clay channel
  tint).

### Framing is measured now, and the first two chapters fail the measure (2026-11-26 ~07:35)

`scripts/ai-app/frame-fit.mjs` projects every piece through the camera (`project`, `margin`) and finds the closest
view that keeps a list of pieces whole, another list wholly out, and the status note's corner free (`view`). cache.mjs
computes its cameras with it at build time and prints each view's margin; a negative one prints "CUTS SOMETHING".

- **Cache (scenes 20–23): measured clean**, 29–31 px on all four views. What the measure found: no view keeps the gate,
  server, belt and front row whole with the phone and the workers out, and no close view of the CDN beat exists
  either, so scenes 20, 21, 22 and 23 play on the whole desk (2.87–2.98 m) and only the gallery beat is close (phone
  and gate, 1.18 m). Props were enlarged for that distance.
- **Pirates and queue were framed by eye and are committed with faults the measure shows** (audit of their main views;
  negative = something cut by an edge or lying under the status note):
  pirates PATH −69 px, WHOCAM −34 px, WIDE +87, NINE +144; queue PATH −20, LEFTQ −20, RIGHT +2, QWIDE −192 (the
  three-quarter belt view: the front row's names fall outside it). The reviewers saw some of these on frames; my own
  "clean" calls from small tiles were wrong more than once.
  **To do in the final pass:** replace those constants with `view(...)` as cache.mjs does, re-render, re-review.
- **Also seen on frames (queue, scene 19, the three-quarter view):** the status note runs off the frame's right edge
  there (its last letters are clipped) and Postgres's name falls below the frame. Same final-pass fix: a measured
  front-on view, or the note's hold corrected for a turned camera.
- **Fixed while doing cache:** the belt's printed name MESSAGE QUEUE had lain half hidden behind the storage cup since
  scene 16 (the cup stepped in front of it); it is printed behind the belt now (queue.mjs, queue@desk rewritten).
