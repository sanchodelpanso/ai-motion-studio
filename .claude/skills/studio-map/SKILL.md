---
name: studio-map
description: Where things live in AI Motion Studio and which tool edits each kind of thing, including how a new board is made from a script and how its voice-over is recorded. Load first for any work on a video board (creating one, its scenes, parts, look, takes, frames, comments, models, voice, export), before searching the repo, so you go straight to the right file and command.
---

# AI Motion Studio: where things are, what edits them

The repo is large (boards for ~40 videos, many one-off scripts). Do not grep the whole tree: start here.

## A video board

| What | Where | Edit with |
|---|---|---|
| The board (scenes, narration, voice, comments `sequence.notes`) | `storyboards/<board>.json`, served by the API | `PATCH /api/storyboards/<board>` (JSON), e.g. `{"notes":{"change":{"<id>":{"done":{"at","reply"}}}}}` |
| Its motion graph, **the source of truth** for drawing | `storyboards/motion/<board>/` | the files below, in place |
| · project (takes, which take plays each scene) | `…/project.json` (`sequences`, `play`, `look`, `lookPatch`) | `readGraph`/`writeGraph` in `tools/motion/project-files.ts` |
| · the board's own look code (kit functions) | `…/look/patch.json` (code as JSON) | a per-board edit script: `node --import tsx scripts/zip/look-edit.mjs <edits.mjs>` (exports `edits = [[old, new], …]`, each old found once). Copy it for another board (change `B`). |
| · a part's drawing code | `…/parts/<id>/<id>.js` (+ `part.json`) | Edit tool, in place. A copy in `scripts/<board-dir>/parts/` may exist: copy the board's file over it after editing. |
| · a take (timing, channels) | `…/takes/<key>/take.json`, `clips.jsonl` | per-board take scripts (`scripts/<dir>/take-edit.mjs`) or by hand |
| Reference pictures, comment pictures, proofs | `scenes/refs/` (a comment's `images: ["refs/…"]`) | — |
| Models the app plays | `scenes/models/<name>-<stamp>.glb` (+ `.json` sidecar), served as `/scenes/models/…` | sculta for the shape (skill `sculta-3d`), Blender for light/sim/polish (skill `blender-3d`) |
| Plans and logs per video | `docs/<video>/plan.md` | Edit |

Which scripts belong to which board: the `TAILS` and `OWN` maps at the top of `scripts/sff3d.mjs` (paper-desk boards),
and the memory index (`MEMORY.md`) names each video's board and folder. `scripts/<dir>/look.tail.js` files can be
**stale** once a board's folder became the source (the compression video's is). Check the board's plan doc before
editing a script copy.

## Seeing a frame

- Paper-desk/3D boards: `node --import tsx scripts/sff3d.mjs frames <board> <take-key> <t> [t…]` →
  `renders/sff3d/<board>/<take_key with @→_>/<ttt.tt>.jpg` (1600 × 900; `WIDTH=` env to change). Times are on the
  take's clock and go as separate arguments, never comma-separated. A contact sheet with the words said:
  `… strip <board> <key> [step] [t0] [t1]`.
- Any take, by API: `POST /api/storyboards/<board>/motion/<key>/frames {times, width ≤ 1600}` → JPEG data URLs.
- A comment's moment: scene = the one whose `[start, end)` holds the note's `start`; take time = `start − scene.start`
  (plus the scene's offset in a take that spans several scenes: `momentOf` in `tools/note-proof.ts`).
- Judge at full size: crop with ffmpeg (`crop=w:h:x:y,scale=iw*2:-1:flags=lanczos`) and Read the crop. A downscaled
  frame hides seams, pinches and banding.

## Checking a take (no browser: never open the app or the Browser pane to check frames)

**An HTML stage (`doc.stage`, a page like `scripts/<video>/<stage>/index.html`):** after every change to the page, run
`node scripts/stage-check.mjs <board>`. It loads each stage take through the studio's dev server (the app's origin) and
fails when the page never starts (`window.__stage` missing or `ready` rejected), a file comes back as HTML (a wrong path,
hidden by the SPA fallback), or frames repeat. A stage tested only on a plain file server can work there and be
invisible in the app: Vite rewrites `new URL('.', import.meta.url)` to the folder without its trailing slash, so resolve a
stage's data files from `document.baseURI`. The app shows a failed stage as a red "Stage did not start" tag on its frame.
When the creator says it is not in the app, look at their open page: `node scripts/live-app.mjs [--shot <png>]` (which
board and view it shows, whether the stage started; it opens and closes the Electron inspector).

**One command, after every change to a take:**
`node --import tsx scripts/check-take.ts <board> <take-key> [--every 1.5] [--from s] [--to s] [--width 1280] [--skip over,onto]`
→ `renders/checks/<board>/<take_key>/`: `report.md`, `strip-N.jpg` (2 columns, 8 frames each, the time and **the words
said** under each frame: Read these, and give them to reviewer agents), `overlap-<t>.jpg`, `jumps.jpg`. About 30 s for a
60 s scene. It runs the same measures as the in-app chat's `look_at` and the review loop:

| Section of report.md | What it catches | Source |
|---|---|---|
| Parts drawn with their last good code | a part with a syntax error silently draws its old code | frames route `warnings` |
| Craft | things overlapping, hanging over a board's edge, pressed to the frame's edge, words onto things, words too small for a phone | `tools/motion/watch.ts` `craftOf` |
| Words | lines through words, words over words, words cut by the edge | `src/mg/crossings.ts` |
| Overlap view | what hides what (pink), what the frame edge cuts (orange), as a picture and in words | `src/mg/overlap-view.ts` |
| Composition | hidden or cut subjects while the voice is on them, tiny words, endings too short, a question without a hold | `tools/motion/compose.ts` |
| Jumps + camera cuts | a pop within one frame, a value snapping, **HARD camera cuts** (keys out of order, two keys at one time) | `motion/<key>/jumps` |
| Frame by frame | repeated frames (12 frames 1/30 s apart must all differ) | md5 of frames |
| Watched with the voice | a number or name said that nothing on screen shows, holds after the last word, still stretches, the cut in | `watch.ts` `watchOf` |

- The measures are a floor: "0 findings" is not quality. Look at the strips at full size too.
- "Said and shown" only sees words the look reports, so a word printed in a texture can count as not shown.
- **A cue word said twice:** in take scripts, `T('word')` is the *first* time it is said. A cue meant for a later
  "some"/"happened"/"over" lands seconds early and shows up as a HARD camera cut in the report. Use `T('word', n)`.
- The building blocks, for one-off questions: `POST /api/storyboards/<board>/motion/<key>/frames` takes
  `{times, width, rects, words, crossings, view: 'overlap'|'focus', sig, plan, area: [x,y,w,h], own}` (all documented at the
  top of `tools/storyboard-api/motion.ts`); `…/compose {from, to, pictures: 'none'}`; `…/jumps {scene?}`.
- Smooth playback: frame uniqueness above covers a held clock or dropped frames. Real-time speed in the app is only
  measurable in the live page (memory `gpu-load`: a Playwright count of GL draws). Don't use the Browser pane for it:
  a hidden or covered pane throttles to 1 fps and its numbers mean nothing.

## Services

- API `tools/api-server.ts` on `:5845`. **Saving any `tools/`, `src/`, `mcp/` `.ts` file restarts it and kills running
  jobs**: check nothing is running first.
- Studio page: vite. Port 5173 may belong to another project; this project's preview config is `.claude/launch.json`.
- Electron app: `npm run app`. Exports run in its hidden jobs window.

## Which tool for which job

| Job | Tool |
|---|---|
| YouTube research: topic demand, a competitor channel or video, TubeBuddy scores, our analytics | load the `youtube-research` skill (scripts `youtube-terms`, `tubebuddy-score`, `youtube-coverage`, `youtube-every-x`, `youtube-boosted`; notes in `docs/youtube-research/`) |
| A physical 3D thing (a roll, a twisted strip, a curl, a fold, a device), a simulation (cloth, paper, rigid bodies) | Shape: **sculta** (skill `sculta-3d`). Simulation, light, polish: **Blender, headless** (skill `blender-3d`). Never paint a 3D form in canvas code. |
| How a 3D board draws (canvas layers on planes vs real meshes), why a bend looks wrong | skill `paper-desk-stage` |
| Check a take after a change: overlaps, overflow, cut words, tiny text, jumps, camera cuts, repeated frames, sync with the voice; contact sheets with the words | `scripts/check-take.ts` (section "Checking a take"); never the browser |
| Check an HTML stage (`doc.stage`) plays in the app; see what the creator's open app shows | `scripts/stage-check.mjs <board>`; `scripts/live-app.mjs` |
| A creator's comment in the app | skill `board-comments` |
| Photos / generic props (paper, maps, objects) | `tools/imagegen.ts` (Qwen, local); real logos/people/products: search online |
| A complex found or generated model (cars, characters) | Higgsfield CLI (`~/.local/bin`), image → 3D via Tripo; found CC models first |
| A new board from a script, or its voice-over | sections "Making a board by hand" and "Voice-over" below |
| Video export | `npm run export:video` (in the app: the jobs window). Don't export per change: check frames. |
| Shorts (9:16) | `npm run shorts` |
| The in-app chat | skill `app-chat`; app UI: skill `app-ui` |
| Colour against references | `scripts/palette.py` |

## Making a board by hand (script → storyboard)

No searching needed: copy `scripts/local-ai-board.mjs` (the smallest complete example, 2026-12-13).

1. **The plan first**, in `docs/<video>/plan*.md`: angle, running example, facts with sources. The angle is approved by the creator before any script.
2. **The board script** `scripts/<name>-board.mjs` imports `buildScenes` and `importBoard` from `scripts/hand-board.mjs`.
   - A scene: `{id, title, short, chapter, hero?, camera: [shot, angle, move, transition], say: [sentence | {pause, seconds}], see: [[part index, what happens, word it lands on?]], onScreen, composition?, purpose, assumes, establishes, link, keep}`.
   - `say` is one string per narration part (a sentence or two, under 300 characters). It holds names as they are read; subtitles are made from it. Digits are fine (`voice.numbers: true` reads them).
   - `see` describes what happens and what must be readable; the word is the one in that part the event lands on (the script fails if the word is not there).
   - The doc: `{version: 1, id, title, kicker, lede, source, duration, legend, categories, chapters, scenes, voice}`. `brief`, `entities`, `production` are optional (a `brief` is final from the first import: the server refuses a changed one).
   - Voice settings used on every current board: `{engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: ''}`.
3. `node scripts/<name>-board.mjs --dry` prints scene timings at the estimate pace; without `--dry` it `PUT`s `/api/storyboards/<id>`. Check the opening: hook, promise and title end by about 0:30–0:45 and content starts there.
4. Script rules to run before importing: memories `script-logic-checks`, `video-openings-hooks`, `rhetorical-questions-only`, `no-words-repeating-narration`.

## Voice-over

One engine, in the project: VoxCPM2 (`tools/voice/`, engine id `voicestudio`). The API must be up on `:5845`.

- **Is anything running / is it ready:** `GET /api/voice/status?board=<board>` → `{ready, problems, job, last, manifest}`. One job at a time.
- **Speak a board:** `POST /api/voice/generate {"board":"<board>"}` → a job (`total` clips). Poll the status route's `job.done`; `job` is null when finished and `last` holds the result. About 8–10 s a clip.
- **Only some clips:** `{board, only: [clip ids]}` (`[]` re-times and rebuilds the track). **A new take of a rushed line:** `{board, newTake: [clip ids]}`. Clip ids are `<scene id>__<part id>`, e.g. `wifi-off__p0101`.
- **Files:** `renders/voice/<board>/` (one WAV per clip, the whole track, `manifest.json`). The board's scene times are re-laid from the real audio.
- **Stop:** `POST /api/voice/cancel`.
- **Do not save any `tools/`, `src/` or `mcp/` `.ts` file while a job runs:** the API restarts and the job dies.
- **After it finishes, check:** pace per clip in syllables a second (median about 4.05; re-take anything at 5.0 or more, never time-stretch), noise (`GET /api/voice/noise?board=`; `POST /api/voice/noise/clean`), and names the voice may misread. Phonetic spellings go in `RESPELL` (`src/voice/script.ts`): it is global, so search `renders/voice/*/manifest.json` for the word first.
- **After a voice change on a board that already has takes:** memory `after-a-voice-change` (pin the takes, music cues, cut check).
- More: memories `voicestudio-voxcpm2-facts`, `voice-pace`.

## Working rules that save iterations

- Commit straight to `main`, only your own files (other sessions edit this tree: no stash, no reset, stage hunks).
- No tests in this project: verify with one real run and the frames.
- When a reference picture is shot from another camera or layout than the board's, say so at once and offer a choice
  (a marked-up frame of our shot, two or three variants side by side, a cut-out), instead of tuning towards it.
