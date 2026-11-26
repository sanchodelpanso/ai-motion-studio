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
| 20 | same-question | cache | 326.0–363.7 | built (cache@desk, 2026-11-26) |
| 21 | redis | cache | 363.7–404.3 | built (cache@desk) |
| 22 | cdn | cache | 404.3–421.1 | built (cache@desk) |
| 23 | sticky-note | cache | 421.1–439.9 | built (cache@desk) |
| 24 | zero-results | vector | 439.9–475.4 | built (vector@desk, 2026-11-26) |
| 25 | meaning-map | vector | 475.4–509.9 | built (vector@desk) |
| 26 | nearest | vector | 509.9–539.6 | built (vector@desk) |
| 27 | beside-postgres | vector | 539.6–557.0 | built (vector@desk) |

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

**State at the end of the run (2026-11-26, about 12:00): every scene of the video, 1–47, is built** and plays as
twelve takes joined frame to frame (open, launch, pirates, queue, cache, vector, scale, docker, k8s, cicd, observe,
close). Everything is committed chapter by chapter. The run was cut off once by the usage limit (about 10:20, during
the Kubernetes plan review) and went on at 11:19 from the note left here.

**The final pass** (after the last chapter):
- **A contact sheet of all 47 scenes**, one frame from the middle of each: renders/ai-app/reviews/final/all-47-scenes.jpg.
- **Every join checked**: the last frame of each take against the first frame of the next (SSIM, 1 = identical):
  0.9976–0.9998 from pirates on; launch → pirates 0.989 (pirates begins rubbing out scene 8's pen note in its first
  frame); open → launch 0.953 (the creator's two app-edited takes, the same picture to the eye). The numbers are in
  renders/ai-app/reviews/final/joins.txt.
- **Pirates and queue re-framed by measure** (the audit further down): PATH, WHOCAM, ALLOW, LEFTQ and the bot-flood
  view BOT are `view()` results now (26–30 px clear). PATH also keeps the cards that lie in front of the row (to
  z 420), which puts it at 2.69 m instead of 2.2 m: nothing is cut any more, the pieces are about a fifth smaller, and
  frames with no card in front have an empty lower third. The turned three-quarter views of scenes 18–19 (yaw −22) are
  gone: those beats play on the whole desk front-on (3.08 m, with the workers' squares and labels), so the status note
  no longer runs off the frame. The wristband close-up (scene 11) looks down more steeply (50°, it showed the row
  behind along the top, under the status note) and its stamp comes in low from the front (waiting above the band it
  stood under the note). pirates@desk, queue@desk and cache@desk were rewritten. One visual reviewer went over the new
  framing (renders/ai-app/reviews/refit-pirates/visual.md): its findings on the views above are applied; the ones it
  drew mid-move between two views are not faults of a view; left as they were: the café close-up (scene 17: a mug's
  rail touches the status note's corner, Postgres shows at the right edge) and LEFTQ's 26 px.
- **Scenes 7 and 8 held against their sheets** (launch@desk, the creator's app-edited take: not rewritten). Scene 7 has
  the S3 and R2 cards, the 5 MB · JPG block, "searchable text & numbers!", "Not raw media files!", the block dropped
  into the cup and photo_url on Postgres; against sheet 07 it lacks panel 2's rejection (the block bouncing off
  Postgres with a red cross and "Too big for database!") and panel 4's long pen sentence. Scene 8 has the trio with the
  dotted path, 90% OF PROJECTS with its tick, the Reddit card and the red flood; sheet 08's fourth panel (a red cross,
  OVERLOADED, ABUSE DETECTED, at the scene's last half second) is not there: scene 9 opens on the leak instead. These
  are differences, not broken frames; they were left for the creator to decide because the take carries their edits.

**What is open, for the creator:**
- No chapter was reviewed a second time after its review's fixes went in (each row below says so).
- No export and no Blender render was started (the brief's limit). The takes play in the app.
- The measured whole-desk views (2.9–4.25 m as the desk grows) make the pieces and the printed names small from the
  cache chapter on; every plan review asked for a closer camera and every time the measure showed none that keeps the
  pieces in play whole. If a cut neighbour at the frame's edge is acceptable in close-ups, the chapters could be
  re-framed closer: say so and it is one `view()` list per chapter.
- Decisions taken alone are listed under "Decisions made alone" and in each chapter's section.

| # | Scenes | Chapter | Take | Status |
|---|---|---|---|---|
| 9–13 | two-nightmares … rate-limit | pirates | pirates@desk | built, plan + visual reviews applied, committed 760ebae0 |
| 14–19 | frozen-screen … workers | queue | queue@desk | built, plan + visual reviews applied, committed 501fd7b9. Not re-reviewed after the fixes; the last 28 mm camera nudge in scene 16 (to clear a sliver of the gate) was written but not looked at |
| 20–23 | same-question … sticky-note | cache | cache@desk | built; plan + visual reviews applied; views measured clean (29–31 px); committed c1b81ea6. Not re-reviewed after the fixes |
| 24–27 | zero-results … beside-postgres | vector | vector@desk | built; plan + visual reviews applied; views measured clean (29–31 px); committed with this note. Not re-reviewed after the fixes |
| 28–32 | freezes-again … the-line | scale | scale@desk | built; plan + visual reviews applied (renders/ai-app/reviews/scale/); views measured clean (29 px); committed with this note. Not re-reviewed after the fixes |
| 33–35 | my-machine … one-image | docker | docker@desk | built; plan + visual reviews applied (renders/ai-app/reviews/docker/); view measured clean (30 px); committed with this note. Not re-reviewed after the fixes |
| 36–39 | three-am … reality-check | k8s | k8s@desk | built; plan + visual reviews applied (renders/ai-app/reviews/k8s/); view measured clean (30 px); committed with this note. Not re-reviewed after the fixes |
| 40–42 | the-typo … canary | cicd | cicd@desk | built; plan + visual reviews applied (renders/ai-app/reviews/cicd/); view measured clean (30 px); committed with this note. Not re-reviewed after the fixes |
| 43–45 | all-green … the-trace | observe | observe@desk | built; plan + visual reviews applied (renders/ai-app/reviews/observe/); view measured clean (29 px, 4.04 m); committed with this note. Not re-reviewed after the fixes |
| 46–47 | whole-picture, back-to-one | close | close@desk | built; plan reviews (the four roles written by two agents), their merge and one visual review applied (renders/ai-app/reviews/close/); view measured clean (30 px, 4.25 m); committed with this note. Not re-reviewed after the fixes |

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

### The desk as it stands after the vector chapter (world mm; x right, z toward the viewer)

Middle row (z 55): phone −260 · WHO? −12 · ALLOWED? 186 (dial in front at 148, 178) · API SERVER 440 · MESSAGE QUEUE belt
885 (its name behind it, z −113) · GPU WORKERS 1330, 40 and 1345, 215 (their name behind, z −290).
Front row (z 430): REDIS 400 · POSTGRESQL 640 · OBJECT STORAGE 940 · EMBEDDING MODEL (glass prism) 1175 · VECTOR DATABASE
(hexagon) 1395; names at z 587 (the two new ones on two lines at z 602). In front: the CDN puck at 940, 730.
Still to place, from the creator's final map: the load balancer between phone and gate (the phone must move left again),
the four servers in cobalt crates on a CLOUD tray where the single server stands, a cobalt frame round the workers,
KUBERNETES behind the tray with its rail, three glass panels at the back. Models for all of these are built
(blender/models/ai-lb, ai-crate, ai-server-mini, ai-tray, ai-cage, ai-k8s, ai-rail, ai-carriage, ai-laptop, ai-image);
the glass panels are not (a code part is needed, like parts/glass).

### What the scale chapter changed on the desk (after scene 32)

- The phone lies at x −480 (it moved once more, in scene 30, to make room). LOAD BALANCER (blender/models/ai-lb, drawn
  as metal: clay param `finish: 'metal'`) stands at x −215, z 55 on its pencil square, its name in front (z 222).
- The one API server is gone; four small servers stand at x 325, 403, 481, 559 (z 55), each 62 wide and 83 high
  (ai-server-mini, rebuilt taller after the visual review: at 70 × 73 they read as dice), a paper number on each top
  (y 84), the name API SERVERS in front (442, 216), four dashed pencil lanes from the gate to them.
- They are 62 wide so that four crates fit the 345 mm between the gate and the belt: ai-crate was rebuilt thinner-walled
  (104 for an 88 server), so a crate round a 62 server is 73 wide with 5 mm between crates. The CLOUD tray under them
  can be about 324 wide.
- Scene 32 left a pencil line across the paper at z −330, "traffic & data" on its near side at the left (−330, −258),
  four empty pencil squares beyond it (x −430, −230, −30, 170 at z −462, 144 mm) and "people" at (440, −462). The four
  squares are the four tools to come (Docker, Kubernetes, CI/CD, observability).
- The note reads USERS 150,000 / API CPU 28% / HEALTHY. The stream of request beads keeps running to the take's end.
- The plan review asked for a closer view in scenes 28–31; measured, none exists (−28 … −77 px), so the chapter plays on
  the whole desk (3.16 m, then 3.53–3.56 m once the phone has moved and the line is drawn).
- New in the kit: `ink` takes `y` (a stroke on top of a piece: the red crosses on the dead server and on server 3);
  clay takes `dimCol` (a dead piece goes properly grey) and `finish: 'metal'`.

### What the Docker chapter changed on the desk (after scene 35)

- **The team's corner** is the open paper at the front left. Three laptops (blender/models/ai-laptop, 180 wide) at
  x −460, −250, −40, z 480, each with a small copy of the image on its deck; a tag Warsaw under laptop 1 (z 634); a
  dashed pencil path `way` from the laptops' front (z 566) round to the servers (300, 178): where a change is sent.
  IMAGE, the sealed cobalt box with Docker's whale on a pale label (ai-image, 152 wide), at −30, 794, its name at z 908.
- A cobalt crate (ai-crate, 73 wide) stands round each of the four servers; the cobalt frame (ai-cage, 250 × 430 × 205)
  round the two GPU workers at 1338, 128; the workers' printed name moved back to z −412 to clear it.
- Docker's logo card lies in the first roadmap square (−430, −462). The other three squares are for Kubernetes, CI/CD
  and observability.
- The note reads USERS 250,000 / SETUP 40 s / HEALTHY. A sage tick lies before server 2 (128 mm in front): fade it as
  the next take opens.
- LOAD BALANCER's printed name is on one line now (scale@desk rewritten): on two lines the laptops' lids hid half.
- The plan review asked for a closer view on the corner for the shipping analogy and the Dockerfile. Measured, none
  exists (every view cuts a laptop, Redis or the phone: −31 … −106 px), so the chapter plays on the whole desk
  (3.83 m) with the corner's pieces built large (crates 130, cargo ~95, Dockerfile card 440 × 214).
- The status note's values are drawn a little smaller (hud.js, 1.04 → 0.95 of the row): every visual review said the
  rows ran into each other. This changes the note in every take alike (it is the part's code).
- New on the board: logos Apple, NVIDIA (Simple Icons) and Windows (four squares, written by hand).

### What the Kubernetes chapter changed on the desk (after scene 39)

- Scene 32's pencil line and its two pen words are gone; the four roadmap squares stay (Docker, Kubernetes in the
  first two). Warsaw's tag is gone.
- **CLOUD tray** (blender/models/ai-tray, rebuilt 330 × 22 × 180, tinted warm concrete) at 442, 78 under the four
  crates; servers, crates and their number cards stand 22 mm up on it; CLOUD printed on its lip. The four pencil lanes
  are gone: each request bead hops from the gate (262, 55) into its server from above.
- **KUBERNETES** (ai-k8s, rebuilt 188 high with a 50 mm cap and a 90 mm wheel: about 345 with the wheel) at 442, −215;
  its name printed on the paper at its left (232, −226).
- The workers' printed name stands at z −456. The belt is empty. The laptops' screens are lit.
- Places used and free again: the back strip right of Kubernetes (logo cards at x 662, 836, 1010, z −286; chips at
  z −184), the free paper behind the phone and load balancer (`BOOK`, −230, −284: the rulebook, REALITY CHECK), the
  back field (x 300 … 880, z −330 … −610: the hundred GPU cubes, part `farm`).
- Still lying there as the take ends: the ticked checklist "dozens of services / custom GPU workloads / massive
  traffic swings" (node `shines`, at −230, −292): the next take slides it off in its first second.
- The note reads USERS 600,000 / API CPU 46% / HEALTHY.
- Scaling out is shown by stacking (a second tier of crated servers `s2-*`, `c2-*`; a GPU cube `gx-*` on each
  worker); everything Kubernetes does starts as a white bead from it (`kb`).
- New on the board: logos Railway (Simple Icons) and Azure (devicon).

### What the CI/CD chapter changed on the desk (after scene 42)

- **The pipeline**: the cobalt rail (blender/models/ai-rail, 560 long) at 826, −222, at the right of Kubernetes behind
  the belt, as in the creator's final map; the metal carriage (ai-carriage, 104 wide, `car`) on it, at its left end
  (x 582) as the take ends. Three station tags lie in front of the rail (z −161): tests (x 1000), quality (826), build
  (652), each with its sage tick. Printed: CONTINUOUS INTEGRATION behind the rail (826, −404), CONTINUOUS DEPLOYMENT
  left of Kubernetes (150, −300).
- The dashed pencil path from the laptops to the servers (`way`) is gone: a change goes laptop → Git → carriage.
  Git's card lies in the team's corner at 176, 770.
- The third roadmap square holds the CI/CD card (−30, −462). One square is left, for observability.
- A paper tag FRIDAY / 4:55 PM lies behind the phone (−440, −262): clear it as the next take opens.
- The note reads USERS 800,000 / ERRORS 0.1% / HEALTHY.
- A new version running is a crate tinted green (clay `tint`, tintTo #58ad84); a broken container is the crate red
  with a cream cross on its top.

### What the observability chapter changed on the desk (after scene 45)

- **Three glass panels** stand at the back (new part `panel`): METRICS at −345, −400 (400 × 250), LOGS at 62, −440
  (330 × 215), TRACES at 736, −400 (400 × 250), as in the creator's final map. METRICS shows its whole line (calm, over
  the red 1% line, back to zero); LOGS its eight rows; TRACES its five bars.
- The roadmap row is gone (its four cards were complete: Docker, Kubernetes, CI/CD, Observability); so are the
  pipeline's two printed names.
- Left on the desk from the trace: five teal pins on the pieces the traced request visited (`pin-0` … `pin-4`), a paper
  tag gpu-12 on the front worker (`tag-gpu12`). A clay mug stands beside the laptops (138, 524).
- The note reads USERS 1,000,000 / ERRORS 0.0% / HEALTHY (the creator's picture shows the moment before: ERRORS 1.4%,
  a red dot, TRACING: that is this take at about 92 s).
- The status note can show words instead of a number (hud.js: a metric's sixth field), used for ERRORS — —.
- New on the board: logo X (Simple Icons).

### How the video ends (scene 47)

- The camera pulls back to 4.25 m so that bare paper in front of the desk is in the frame. A roadmap sheet lands there
  and is struck through; the two questions are written large on two pencil rules, as spoken: "What problem breaks
  without this tool?" / "Do I actually have that problem yet?".
- As the second is written every clay piece that came after launch day turns almost to the paper's colour (clay
  `dim` with dimCol #e6dfd0), back to front; the phone, API server 1 in its crate, POSTGRESQL and the storage cup keep
  their colour; USERS rolls down to 1. The board's own note for this scene asked for the pieces to leave one by one with
  their scar tags and a push in on the trio: in fifteen seconds that did not fit the two questions, so the pieces stay
  and go pale (decided alone).
- Printed names, the glass prism, the panels and the paper cards keep their ink (not faded).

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
- **Vector chapter:** the map of meaning is a corner of squared paper with LOW walls (72 mm) lying in front of the
  front row: at the style frame's height the walls hid the prism, the hexagon and their names from the camera. The
  rainy-neon cluster is slate, the one picture we follow ("Friday Night") lilac, the search phrase a white bead. The
  hexagon rises when the voice first asks the vector database (scene 26), not in scene 27. The plan review's places for
  the two pieces (x 1120, 1330) ran into the storage cup's square, so they stand at 1175 and 1395.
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
