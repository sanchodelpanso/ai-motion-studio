---
name: studio-map
description: Where things live in AI Motion Studio and which tool edits each kind of thing. Load first for any work on a video board (its scenes, parts, look, takes, frames, comments, models, voice, export), before searching the repo, so you go straight to the right file and command.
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
| Models the app plays | `scenes/models/<name>-<stamp>.glb` (+ `.json` sidecar), served as `/scenes/models/…` | Blender (skill `blender-3d`) |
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

## Services

- API `tools/api-server.ts` on `:5845`. **Saving any `tools/`, `src/`, `mcp/` `.ts` file restarts it and kills running
  jobs**: check nothing is running first.
- Studio page: vite. Port 5173 may belong to another project; this project's preview config is `.claude/launch.json`.
- Electron app: `npm run app`. Exports run in its hidden jobs window.

## Which tool for which job

| Job | Tool |
|---|---|
| A physical 3D thing (a roll, a twisted strip, a curl, a fold, a device), a simulation (cloth, paper, rigid bodies) | **Blender, headless**: skill `blender-3d`. Never paint a 3D form in canvas code. |
| How a 3D board draws (canvas layers on planes vs real meshes), why a bend looks wrong | skill `paper-desk-stage` |
| A creator's comment in the app | skill `board-comments` |
| Photos / generic props (paper, maps, objects) | `tools/imagegen.ts` (Qwen, local); real logos/people/products: search online |
| A complex found or generated model (cars, characters) | Higgsfield CLI (`~/.local/bin`), image → 3D via Tripo; found CC models first |
| Voice | VoiceStudio on `:3900`; `npm run voice`, `npm run voice:noise`; never time-stretch narration |
| Video export | `npm run export:video` (in the app: the jobs window). Don't export per change: check frames. |
| Shorts (9:16) | `npm run shorts` |
| The in-app chat | skill `app-chat`; app UI: skill `app-ui` |
| Colour against references | `scripts/palette.py` |

## Working rules that save iterations

- Commit straight to `main`, only your own files (other sessions edit this tree: no stash, no reset, stage hunks).
- No tests in this project: verify with one real run and the frames.
- When a reference picture is shot from another camera or layout than the board's, say so at once and offer a choice
  (a marked-up frame of our shot, two or three variants side by side, a cut-out), instead of tuning towards it.
