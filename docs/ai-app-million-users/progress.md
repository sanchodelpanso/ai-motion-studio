# AI app video: scene-by-scene progress (first half)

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
| 9 | two-nightmares | pirates | 141.6–167.0 | — |
| 10 | who-are-you | pirates | 167.0–194.3 | — |
| 11 | the-wristband | pirates | 194.3–208.5 | — |
| 12 | allowed | pirates | 208.5–219.6 | — |
| 13 | rate-limit | pirates | 219.6–232.7 | — |
| 14 | frozen-screen | queue | 232.7–255.0 | — |
| 15 | the-jam | queue | 255.0–266.4 | — |
| 16 | accept-vs-do | queue | 266.4–275.5 | — |
| 17 | coffee-shop | queue | 275.5–285.8 | — |
| 18 | the-ticket | queue | 285.8–305.4 | — |
| 19 | workers | queue | 305.4–326.0 | — |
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
