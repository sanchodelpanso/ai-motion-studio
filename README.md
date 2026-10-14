# CS Motion

A system for turning computer-science ideas into explainer videos: a storyboard and 2D animatic first, then each shot built in 2D or 3D (scene JSON or Blender). The old Studio editor and the Generate page are in [archive/](archive/README.md).

## Run it

Requires Node.js 22.12+.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173 (it opens the storyboard). Four example scenes are included: `memory-block`, `array-insertion`, `locker-analogy` and `linked-list-insert`.

## Create animations with Claude

The project ships an MCP server (`.mcp.json` → `cs-motion`) and a Claude Code skill (`.claude/skills/cs-motion`).

**Claude Code:** start Claude Code in this folder and approve the `cs-motion` server when prompted. Then ask, for example:

- "Animate why a stack is last-in, first-out, using plates."
- "Recreate this image as a scene and animate the insertion." (attach a picture)
- "In `array-insertion`, slow the shifting down and add index labels."

Claude reads the format reference, plans the beats, writes the scene, looks at a rendered storyboard, and fixes what reads badly. The prompt `/mcp__cs-motion__animate` runs the same workflow.

**Claude Desktop or other MCP clients:** use absolute paths, which work from any working directory:

```json
{ "mcpServers": { "cs-motion": { "command": "/path/to/ds-learning/node_modules/.bin/tsx", "args": ["/path/to/ds-learning/mcp/server.ts"] } } }
```

| Tool | What it does |
| --- | --- |
| `scene_reference` | Authoring guide (layout math, visual language, pedagogy, reference matching) and the full scene format |
| `list_scenes`, `read_scene` | Scene files, and the timing outline of when each step runs |
| `validate_scene` | Errors with JSON paths and "did you mean" suggestions, without saving |
| `write_scene` | Validates, backs up the previous version to `scenes/.history/`, saves, and returns a storyboard image |
| `render_scene` | Storyboard or full frames at chosen times, for a saved scene or an unsaved draft |

Rendering uses headless Chrome through Playwright. It uses a running dev server if it finds one; otherwise it starts its own on port 5199.

**Without MCP**, the skill falls back to the CLI:

```sh
npm run scene -- validate array-insertion
npm run scene -- render array-insertion              # renders/array-insertion/storyboard.jpg
npm run scene -- render array-insertion --frames --times 2.5,4
npm run scene -- open array-insertion
npm run scene -- reference                           # full format reference
```

## Author scenes with a local model

The MCP tools are not only for Claude. `npm run author` connects a tool-calling model in Ollama to this project's own MCP server, so the authoring loop runs on your machine for free:

```sh
ollama pull glm-4.7-flash    # 19 GB. GLM-4.7-Flash is 30B with 3B active, MIT-licensed and tool-capable
npm run author -- "Animate why a stack is last-in, first-out, using a pile of plates"
```

The model calls the same tools Claude does: it reads `scene_reference`, plans the beats, calls `write_scene`, fixes whatever the validator rejects. Every step is printed as it happens, including the validation errors behind a refused scene.

| Flag | |
| --- | --- |
| `--model` | Any Ollama model that reports `tools`; a GLM is chosen by default, otherwise the first tool-capable one |
| `--steps` | How many turns before it gives up (default 14) |
| `--vision` | Show the rendered storyboards to the model. Only worth it for a model that can see, such as `qwen3-vl` |
| `--ctx` | Context window (default 32768) |
| `--temperature` | Sampling temperature (default 0.3) |

What to expect: a 30B local model takes a few minutes and usually needs a validation round or two, and unless it is a vision model it judges its work from the timing outline and the validator rather than the storyboard. Claude Code is still the better author; this is the free, offline one. Every rejected attempt is dropped from the history once a newer one exists, so a long repair loop cannot push the authoring guide out of the context window.

## Storyboard: plan a video, then build it shot by shot

Open http://127.0.0.1:5173/storyboard.html: every storyboard as a card with a picture of it, the ones opened lately in a Recent row first. New storyboard, Import and Delete are there too; the burger menu at the top left goes to the other sections. A storyboard opens on the tab it was last on (`?board=<id>&tab=<tab>`). It shows a whole video the way its storyboard artifact did: the timeline with chapters, the 2D animatic of every scene next to its timed narration, camera, visuals, motion, on-screen text and composition, every scene as a card, and the production notes. `storyboards/arrays.json` is the eight-minute arrays episode, imported from its storyboard artifact; its animatic is `src/storyboard/sketches/arrays.ts`. `storyboards/arrays-motion.json` is the same script restaged as a 2D motion cut (beats, SFX and After Effects notes), with its animatic, transitions included, in `src/storyboard/sketches/arrays-motion.ts`.

**The Editor** is where a storyboard opens: the player over the cut's timeline (chapters, scenes, cues, voice, music, effects and notes). **View only** plays and scrubs it: a click anywhere moves the playhead, a chapter goes to its start, ← and → step from scene to scene, and the scene strip above says where each scene stands. **Edit** changes the cut: sentences, pauses, music and effects are dragged on the timeline (heard while they move, saved when let go, undone with ⌘Z), and the Inspector shows the levels and what is selected. The choice is remembered on this computer (`src/storyboard/Board.tsx`, `src/editor/EditorTimeline.tsx`).

**New storyboard…** plans one from a **brief**: what the video explains, the audience (a profile from `library/learning/audiences`, adjusted for the video: what they know and what is new to them), and optionally the objective, misconceptions to correct, facts the plan must agree with, what to leave out, the hook, earlier videos it builds on, and a check question that is never shown to the planner. **Start from** loads an example brief (`library/learning/briefs`). The planner's instructions (`STORYBOARD_SYSTEM` and `planningSystem` in `src/storyboard/generate.ts`) carry the active evidence cards and the planning procedure from `library/learning` (see its README), read fresh for every plan; the board keeps the brief and a `guidance` stamp: the prompt version and a hash of the cards and skill it was written with. The plan (planning v5) is the explanation, not the picture: the **entities** it talks about and the states they pass through; for every scene its purpose, what it assumes and establishes, and its **link** into the next; the narration as **parts** (one sentence or one pause to a part, a pause with its reason and seconds); and **beats** and type cues anchored to the part they land with, their times worked out from the narration (an estimate until the voice is measured). Composition, camera and focus are left to the visual direction; the form's optional **Produce in** (Canvas 2D or Blender 3D) and the art direction are kept on the board, not sent to the planner. Every scene also lists what any picture of it must keep true (`keep`: counts, order, values, the words that must read, the states to tell apart). Each part has an id that stays with it through edits; boards from before get ids from position as they are read (`src/storyboard/upgrade.ts`), the same ones on every read until a write saves them.

As soon as it is saved, its mock is **sketched**: a cheap model (Claude Sonnet at low effort) writes each scene as a small plan of objects (boxes, rows of cells, labels, numbers, arrows, groups, icons, plots) and timed steps (show, hide, move, highlight, set, point, count), six scenes to a call; each plan is checked, sent back once with what was wrong, and compiled into the canvas code an animatic scene is. Every thing in a plan says what it stands for (`means`), and words, numbers, signs and shapes keep clear space of their own unless one sits `on` another by design: the check replays the scene and measures them at every settled moment (something passing through is motion; something that stays where another thing is, is an overlap). Overlaps are sent back once; any that stay are kept as the scene's issues, marked ⚠ in the 2D animatic tab with a button to sketch those scenes again (`src/storyboard/mock-plan.ts`, `tools/mock-job.ts`), so the player, keyframes, look tests, a restyle and the Blender runs take it like any mock. The **2D animatic** tab sketches every scene or one again with a direction, shows each scene's mock plan as JSON to fix by hand, and puts back the previous one.

**Reviewing the plan.** **Edit scene**, beside the player, edits the scene in it: title, length, purpose and link, narration one part to a row, beats and on-screen type by the part each lands with, sound cues, motion and composition. Rewording a part keeps its id, so what lands with it stays with it; deleting a part a beat lands with is refused until the beat is anchored elsewhere; cues on the same part are spaced across it in order, and move with it when the words or the length change. Beats and type cues are the source of truth (the `visuals` and `onScreen` lists that repeat them are worked out on save), a length change moves every later scene, and unanchored cues past a shortened scene's end are refused rather than clipped (`src/storyboard/edit.ts`). **Rewrite this scene** asks the engine that planned it, with the same guidance, to rewrite the scene from a note; nothing is saved until you keep it. Every save is a revision: `storyboards/revisions/<board>.json` keeps the plan as written and each change field by field, and a save made on an older revision is refused instead of overwriting a newer one; the changed scene is sketched again. The **Plan** tab shows the brief, the check question and the guidance stamp, the **Explanation** (the entities, and each scene's purpose, assumptions, what it establishes and its link; a plan from before v5 gets them from **Prepare for review**, one call whose proposal is kept as one revision or discarded, `src/storyboard/prepare.ts`), the findings (factual, misconception, note; an open factual finding blocks acceptance, and each misconception in the brief needs a finding), acceptance, and the revision log (`tools/plan-review.ts`).

**Producing it in a look, in 2D or 3D.** **Look & style** tries looks both ways. **In 2D**, a look (one from the library, or the storyboard's own art direction) is tried on the scenes you pick, the way the library shows a look on its showcase: a style is written in the look for this video (with the library's own 2D style for that look as its reference), then each scene is redrawn in it from the mock, keeping the mock plan's blocking and the frames the page sends (`tools/look2d-job.ts`). **Staged anew** (the default), the mock only says what each scene shows: the look decides once how it depicts the video's things (listed on the try as *Depicts…*: a row of cells as lockers, a balancer as a mascot), and stages each scene with its own camera and composition and the transition it opens on from the scene before (a cut unless a dissolve, slide, wipe, clock wipe, iris, whip, punch or fade says something about how the two relate), keeping the beats, what each beat makes visible, the words on screen and the scene's `keep`. **The mock's layout** redraws the mock as it is, in the look. Tries sit side by side and play on hover; **Produce the 2D in this look** makes one the look the 2D is produced in (a library look also becomes the art direction). The **2D animatic** tab then draws it scene by scene (**Draw scene 02 in the look**) or every scene left at once, and **Connect the scenes** redraws each scene's opening to carry on from the one before it, from the last frame of one and the first of the next. The player's **Look** view plays it; scenes not drawn in the look yet play their mock in the look's colours, and the export draws the 2D in its look. The mock is never changed by any of this: it stays the blocking for every look tried and for the 3D. **In 3D**, a look is tested as Blender stills (below), then built under the player or as one Blender sequence.

**A new look from the plan.** Under **Look & style**, **Make a look from this storyboard's plan** writes a new look for the library made for this video: one text call reads what it explains and to whom, the things it talks about, its scenes (what happens in each and what each must keep true) and what its colours mean, and writes the look's name, art direction, parts and five applications taken from the video's scenes. Say in the box beside it what colours and style you would like (*warm pastels with one coral accent; chalk on a dark board*): the look is built on them, keeping every meaning of the colour language, and your words stay at the top of the art direction every drawing reads. Leave it empty and the model chooses for the subject and audience. The look becomes this storyboard's look as soon as it is written; open it in the library to draw its showcase in 2D or 3D like any look, or change it first. The **Looks** page makes one for any storyboard (**Make a look from a storyboard's plan…**), and any look's showcase can be proposed from a storyboard's scenes. A run that fails or is stopped takes the look back (`src/looks/BoardLook.tsx`, `boardSystem` in `src/looks/propose.ts`, `startBoardLook` in `tools/look-library-job.ts`).

The motion kit can draw in any look a style sets, for producing the 2D in an art direction: `LOOK` sets drop shadows (soft, none, or a hard offset like a misregistered ink), corner radius, an ink outline on every shape and the faces (Archivo, DM Sans, Source Serif 4, Roboto Condensed, JetBrains Mono, DM Mono); `overlay(c, s)` paints a finish over every frame; `texture()` gives grain, halftone and hatch patterns to fill shapes with, and `grain()` boils grain over the whole frame. The animatic job can already restyle in the art direction and keep the blocking (`AnimaticRequest.restyle`: the style alone, checked to still run every scene, or the style and every scene revised from its code; a hand-made `sketch` is restyled from frames the page sends). Its motion: `spring(s, t, o)` is a physical spring (damping, stiffness and mass, or the presets `smooth`, `snappy`, `bouncy`, `heavy`), the same as Remotion's, that can be fitted to land exactly by a time so a hold stays still; scene graph expressions and the 3D eases (`springSmooth`, `springSnappy`, `springBouncy`) have it too (`src/engine/spring.ts`). A scene's transition in (camera notes saying cut, fade, dissolve, slide, clock wipe, wipe, iris, whip or punch-in) plays on from the scene before: the player and the export show the previous scene's last frame where the new one has not arrived yet, so a dissolve mixes the two and a slide pushes one out with the other.

**Delete storyboard…** removes a storyboard and everything made for it: the shots named after it (scene files, Blender projects, renders), its look tests, voice-over and Blender sequence. Exported videos in `renders/video` and scene backups in `scenes/.history` stay. It refuses while a run, render or voice-over is working on that storyboard.

Each scene can then be built as a **3D shot**: an ordinary scene file (`scenes/arrays-03-direct-access.json`) you can open and hand-edit.

1. **Look.** Write the art direction every shot shares and add up to six look references (pick, drop or paste pictures). Every run reads them.
2. **Build a shot.** Pick a scene, optionally add direction and style references for that shot alone, choose the engine (Claude, Codex or a tool-calling Ollama model), and **Build shot**. The agent drives this project's MCP server the way Claude Code does: it reads the format, looks at the pictures, writes the scene, studies the rendered storyboard against the blocking frames and the look, and revises. Its brief is the storyboard scene itself: duration, camera, narration timed sentence by sentence, visuals, motion, on-screen text, composition and focus point, colour language, continuity rules, and the neighbouring shots (a built neighbour is read so the look carries across). The pictures are four blocking frames drawn from the animatic plus the look and shot references. The run may only write its own scene file.
3. **Compare.** The player's **2D / 3D / Compare** switch shows the animatic, the shot, or both split by a divider you drag, on the storyboard's own clock; **Guides** lays the thirds, title safe and the scene's focus point over either. Scenes without a shot keep showing their sketch, so the video upgrades from 2D to 3D one scene at a time.
4. **Revise.** With a shot built, say what should change and **Revise shot**; tick **Start over** to rebuild it instead. Every run is listed with its direction, engine, time and cost.
5. **Renderer backlog.** Each run ends by naming the renderer features its look needed and the scene format could not express. They show on the shot and collect under **Production notes → Renderer backlog**: the list of what to add to the renderer next.

A run happens in the dev server, so it keeps going if the page is closed; one runs at a time. Its outcome is recorded in the storyboard file (`shot.scene`, `shot.gaps`, `shot.runs`), next to the plan.

### Testing the look

Before anything is animated, **Test the look** (under Art direction and Look references) shows what the words and pictures produce. A Blender run builds a few moments of the video as still frames, one frame each, in a file of its own (`blender/looks/<board>/<test>/look.blend`). The frames are the hero shots and scenes spread across the video at their card moments, or any frame you add from the playhead, up to six. Nothing moves, so a test costs a fraction of a shot. The run reads a lean reference (modeling, materials, light, lens and type; no animation, physics or export), builds the shared look once and reuses it in every still, looks at the stills about twice, and a Claude run stops at $1 plus $1 per still, $6 at most. The dev server then renders the stills with EEVEE (seconds) or Cycles (like the final video) to `renders/looks/<board>/<test>/`, which spends no tokens.

Each test keeps the art direction and references it was given, its stills (each with the animatic of its moment inset for comparison), and what the art direction left open that the run had to decide: the list of things to write into it next. **Use this art direction** puts a test's words back into the field; **+ Look reference** makes a still a reference every later run sees. A new test of the same frames can restyle the last one's file instead of building the sets again, cheaper still; the earlier test stays as it was. The newest twelve tests are kept (`lookTests` in the storyboard file).

**Other art directions to try.** **Write 3 art directions** (2 to 5) has the model above write distinct looks for this video from its storyboard, colour language, the art direction so far and the look references (sent as pictures), optionally steered ("warmer and more tactile"). It is one text-only call, cents rather than dollars, and it can run while Blender is busy. Each art direction can be tested on the frames picked above; **Test the N untested** tests several in a row on one set of stills, the first building them and every next one restyling the first one's file, so the sets are built once. **Apply** makes an art direction the one every run reads (the Art direction field); a test card's **Apply this look** does the same. The newest 24 are kept (`lookVariants` in the storyboard file).

### The whole video in Blender

Under the player, **Whole video in Blender** builds every scene as a shot of **one** Blender project, `blender/sequences/<board>/sequence.blend`, instead of one file per scene. Its timeline is the whole video at 30 fps: each scene is a frame range with a marker (`03 direct-access`) on its first frame, placed again on every open so a re-timed storyboard reaches the file. A camera bound to a marker cuts to it on that frame; one camera bound to two markers travels across the cut. Because it is one file, a set, a material or a recurring prop is built once and carries from shot to shot.

1. **Pick shots, or none.** The shot chips choose what a run works on and what a render renders; none picked is all of them. A run sees the whole storyboard either way (a shot map, the look, the continuity rules), with the picked shots in full: narration, beats, sound cues and type timed in frames of the timeline, and their animatic, which the agent looks at a shot at a time (`blender_references` with a shot number). The other shots are context it keeps continuity with.
2. **Build or revise.** Write a direction for the whole video ("unify the lighting across chapter 2", "travel between the lockers and the shelf instead of cutting") and **Build** or **Revise**; **Start over** rebuilds it. A Claude run may spend $10 per shot it works on, at most $40. A run that stops can be continued, and every run leaves a version of the file to go back to.
3. **Render.** A render goes shot by shot: each scene's frame range becomes a take of that scene, recorded as soon as it is done, so the player, the cards and the video export play it like any other Blender take, and a cancelled render keeps the shots it finished. A run that changed the file renders a draft of the shots it worked on.

**Open in Blender** opens the same file in your Blender: runs then build in that window, where you can watch them or edit by hand.

**Edit notes.** While watching the video, mark a range and say what to change there: drag along the lane under the timeline (from anywhere on it, an existing note included), or press **I** and **O** (or **In** and **Out** under the player) at the playhead, then write the note and **Add note** (⌘↩). Notes show as numbered bands on the lane, overlapping ones stacked, and under the voice-over line while the playhead is inside them. The next run on the whole video addresses every open note: it gets each one's range as frames of the timeline and the shots it touches, works on those shots (plus any picked), and answers per note ("Note 3: …"). A run that answered and changed the file marks its notes addressed with that reply; **Reopen** gives one back to the next run, **Done** settles one by hand. Notes are kept in the storyboard file (`sequence.notes`), numbered once and never renumbered.

**Importing a storyboard.** **Import storyboard…** takes a storyboard JSON file (see `StoryboardDoc` in `src/storyboard/types.ts`, and `storyboards/arrays.json` for a complete one). Importing a newer cut of a storyboard with the same `id` keeps the look and the shots of every scene still in it, matched by scene id. A storyboard without an animatic of its own (`sketch`) draws each scene as a text card, in the page and in an exported video; to animate it, add a sketch to `src/storyboard/sketches/` (the artifact's canvas code, one draw function per scene) and name it in `sketch`.

### Sharing a storyboard to review

**Share**, in the storyboard's top bar, makes invite links: each opens that one storyboard to watch and to comment on, nothing else. Whoever opens one is asked for a name (kept on their device: there are no accounts yet) and gets the review page: the whole video in its look, with its voice-over, music and effects; a timeline of chapters and scenes with how many comments each has; and the scene at the playhead, its narration sentence by sentence and what viewers see item by item, each with a comment button. Everyone with a link sees everyone's comments and can reply. Comments are the plan's own, anchored to the sentence or visual, so they show in the Plan tab with the writer's name and can be applied there like any other. The dialog says who each link was for, how often it was opened and how many comments it brought, and revokes it (its comments stay). **See what reviewers see** opens the same page for the owner (`/review.html?board=<id>`).

The studio listens on this computer only; to reach it from elsewhere, run a tunnel to it, such as a Cloudflare quick tunnel (`cloudflared tunnel --url http://localhost:5173`; `*.trycloudflare.com` hosts are allowed, others through `CS_MOTION_HOSTS`), and put its address in **Public address**. A quick tunnel gets a new address each time it starts: update it there and copy the links again; they keep working. Everything that comes through a tunnel or from another machine passes a gate first (`tools/share-gate.ts`): without a link it is turned away; an invite reaches only the review page, the code it runs, its storyboard's pictures and sound and the share API, so nothing that runs a model, renders, exports or changes the storyboard. **Your own full-access link**, in the same dialog, opens the whole studio through the tunnel for you on another device: do not share it. The links' secrets are kept in `renders/share/shares.json`, out of the project (`src/review/`, `src/storyboard/SharePanel.tsx`, `share.ts`, `tools/vite-share.ts`, `tools/share-store.ts`).

### Assets: the real logos and photos a video shows

Some things a video names should be shown as they really are: a company's logo, a real person's face, a product's screen. The **Assets** workspace takes them from the script to files in the project, in three steps.

1. **Propose from the script.** One call reads every scene's narration, visuals and type (and the creator's note, *only the labs' logos; also the founders' faces*) and proposes the assets the video needs: each with its kind (logo, photo, icon, screenshot, illustration), what it must show, what it is of (as its Wikipedia article is called), its website, what to search for, the form it should end in (an SVG or transparent PNG for logos and icons, a photo for photos) and the scenes it is meant for. Things the look draws itself (boxes, arrows, diagrams, generic icons) are never assets. Each proposal is **accepted** or **rejected** (or edited first); a rejected one is not proposed again, and an asset can be added by hand.
2. **Find the pictures.** For every accepted asset the free sources that suit it are searched at once, without keys: Simple Icons (brand marks as one-colour SVGs, kept in the brand's colour), Wikipedia's page image (a company's logo, a person's portrait), Wikimedia Commons and Openverse (openly licensed photos). With Claude, the web is searched too when asked (or when the sources found nothing). The model chosen in the top bar looks at what came back and keeps the one picture that is exactly the asset, or none when none is right; a model that cannot see pictures keeps the likeliest by source and format. The others stay as candidates to pick instead, each with its source and licence, and a picture can be uploaded. Every file keeps where it came from for the credits.
3. **Finish and use.** A logo found as a picture on a background is finished here: **Cut out background** clears the background's colour from the edges in (or everywhere, for the inside of letters) and trims it, on the page; **Redraw as SVG** has a model trace it as a vector. Files are kept in `scenes/assets/<board>/` (SVGs made safe: no scripts, handlers or outside references), the replaced ones a few deep to go back to, and are removed with their asset or storyboard.

Ready assets are what the 2D drawings show where the video names their subject: the motion kit's `pic(c, id, x, y, w, h, {fit, tint, r, a, sc})` draws one fitted in a box (a one-colour logo in any colour of the palette), and every scene and thumbnail drawn from then on is told which pictures the video has and which are meant for that scene. The page loads them before it draws and the export waits for them; where one is missing, a labelled frame stands in. 3D shot agents find them with `list_images` (`src/storyboard/assets.ts`, `AssetsPanel.tsx`, `tools/asset-job.ts`, `tools/asset-sources.ts`).

## Pictures: photos, textures and mosaics

A scene can show pictures from `scenes/` (PNG, JPEG or WebP). References uploaded on the storyboard page land in `scenes/refs/`, so a shot can use the very photo it was given.

| Object or property | What it does |
| --- | --- |
| `image` | The picture on a plane, sized from its own proportions. `lit: false` shows its exact colors (a photo backdrop, a screen); `fit` decides how it fills a plane of a given size. |
| `texture` (on shapes, extrudes, lathes, tubes) | The picture wrapped onto a part, repeated by `textureRepeat`. |
| `mosaic` | The picture sampled into `cols` × `rows` tiles colored like its pixels: an image as the grid of numbers a computer stores. `pixelate` animates from the smooth picture to raised tiles, `tone: "grey"` and `values` print each pixel's brightness, `hidden` leaves cells empty for blocks to lift out, `dim` pushes it back. |
| `crop` (on image and mosaic) | The part of the picture to use, so a mosaic can turn just the painting in a gallery photo into tiles, exactly in place. |

Agents find the pictures with `list_images`, a scene naming a missing one is warned about when it is written, and the shot brief lists the attached references by path.

## The finish: depth of field, occlusion, soft shadows

What turns a clean diagram into a filmed-looking shot, all off by default and each 0-1:

| Setting | What it does |
| --- | --- |
| `camera.aperture` | Depth of field. `camera.focus` is what stays sharp: a point, or an object id it follows as that moves (the lookAt point when left out). The `camera` step animates both, so a focus pull is one step. |
| `stage.ao` | Ambient occlusion: surfaces darken where they meet, and things sit on what is under them. |
| `stage.shadowSoftness` | Blurs cast shadows, as from a large soft light. Point lights cast no shadow while it is on. |
| `stage.vignette`, `stage.grain` | Darkened frame edges and film grain. |

They are set under `finish` in the scene JSON, documented in the scene reference and authoring guide agents read, and rendered the same everywhere: the storyboard page, the storyboards agents review, and video export.


## Voice-over (Kokoro and Qwen3-TTS)

### On the storyboard page

The **Voice-over** workspace speaks the storyboard's narration:

1. **Edit a section.** Each scene has editable spoken parts and visual pauses, including on planned boards. **Save narration** records the change in the revision log. **Rewrite narration with a prompt** proposes new wording for that section; review it before saving. IDs, pause durations and visual instructions are preserved by a prompt rewrite.
2. **Generate section audio** (or **Save & generate section audio**) records just that section. **Generate voice-over** records the whole board. Each spoken part has a scene-qualified WAV filename, so repeated part IDs cannot overwrite other scenes. The tool measures the recordings, preserves explicit pauses, adds a short breath between adjacent spoken parts, and lays out scenes end to end from those durations. Audio goes to `renders/voice/<board>/`.
3. **Listen.** **Play section** plays only that scene, including its pauses. The clip table also lets you audition and regenerate individual spoken parts. Choosing a scene in the left navigator stays in the Voice-over workspace. Changed text, voice or speed is marked as needing new audio.
4. **Synchronize.** Measured sentence starts drive narration highlighting, cue times and subtitle timing. Existing generated 2D drawings have a per-drawing timing map: longer speech adds holds, shorter speech compresses the interval between cues. New drawings use the measured timing directly. Existing rendered Blender takes need rebuilding against the new scene timing. Incomplete or outdated tracks cannot be used for synchronized preview or narrated export.
5. **Voice and delivery.** Choose **Kokoro** or **Qwen3-TTS** under **Voice engine**, select a narrator, then **Preview** to hear a short sample without regenerating narration. Qwen offers nine preset voices (Ryan and Aiden are native English voices) and a **Delivery instructions** field, for example “Warm and conversational; build curiosity.” Samples are cached by engine, voice, pace and delivery. Changing these settings marks existing narration as needing new audio. Qwen's playback pace uses ffmpeg to change duration while preserving pitch; final scene timing follows measured audio. Kokoro has no explicit emotion or intonation instruction parameter. Rewrite prompts change the words; delivery instructions guide Qwen's performance. Visual pauses are edited in seconds.

6. **Music and effects.** The **Sound** workspace makes an instrumental background bed and the effects already timed in each scene's `sfx` cues. Choose **Local · Stable Audio 3** for offline Apple Silicon generation, or **ElevenLabs** for its hosted Music and Sound Effects APIs; the choice is made for each take, and any generated take can be replaced by an uploaded audio file. Install the official Stable Audio 3 MLX runtime with `npm run sound:setup`. For ElevenLabs, paste your API key under **Settings (⚙) → API keys**; it is saved in the app's data folder (`~/Library/Application Support/Explanation Motion Studio/auth/keys/` on macOS), never in the repository. An `ELEVENLABS_API_KEY` environment variable, when set, takes precedence. Music and effects follow the storyboard playhead and are optional tracks in Export.

Install Qwen locally with `npm run voice:setup:qwen`. This uses the MLX 6-bit Qwen3-TTS 1.7B CustomVoice model in the same Python environment as Kokoro. The first preview for a new delivery can take a few seconds; **Cancel voice preview** stops it. Cached previews live in `renders/voice-previews/`.

Alternatively choose **A script** to paste or load TTS clip blocks (`--- CLIP 01 · Cold open · starts at 00:00.0 ---`) or a timestamped script. This mode retains manually authored start times and the optional speed-up-to-fit setting. **Copy into a script…** exports narration timings at millisecond precision. Changing the storyboard does not replace an already exported MP4; export a new video after regenerating its audio.

**Export video** renders the storyboard frame by frame in the page: the 3D shot where a scene has one, the animatic elsewhere. Frames are encoded to H.264 on the GPU (WebCodecs, so Chrome or Edge) and streamed to the dev server, where ffmpeg (`brew install ffmpeg`) mixes the voice-over, background music and timed effects as AAC, adds the script as a subtitle track, and writes `renders/video/<board>-<date>.mp4` with an `.srt` next to it. Pick size (720p to 4K), frame rate, quality, the whole video or the current scene, shot captions, sound tracks, and **motion blur**: each frame averages 8 moments over a 180° shutter, so fast moves smear as on film (the 2D and the 3D scenes; Blender renders keep their own), at about 8× the export time. Nothing plays in real time, so nothing drops: the eight-minute arrays board takes under a minute at 1080p30.

### From the terminal

`npm run voice` reads narration out loud with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), an open-weights (Apache-2.0) text-to-speech model, running on this Mac through [mlx-audio](https://github.com/Blaizzy/mlx-audio). It speaks every clip of a script and writes one WAV per clip, plus the whole track with each clip placed at its start time, ready to drop into the edit.

```sh
npm run voice:setup   # a Python env in ../voice-tts, the model and 54 voices (~700 MB)
npm run voice -- narration/arrays-voiceover-tts.txt --runtime 8:00
```

The script is plain text: a title line, then one block per clip.

```
--- CLIP 12a · At scale · starts at 03:54.0 ---
With six items, that's four moves. No big deal. …
```

Output goes to `renders/voice/<script name>/`: `clip-01.wav` …, `<script name>.wav` (24 kHz mono) and `manifest.json` with each clip's start, slot and spoken length. Each clip's slot runs until the next clip starts; the last one runs to `--runtime`, or to a `Runtime 8:00` line in the header. Every line of output shows how long the clip runs against its slot and marks a clip that runs into the next one.

| Flag | |
| --- | --- |
| `--voice af_heart` | Any voice from `npm run voice -- --voices`: `af_`/`am_` American female/male, `bf_`/`bm_` British |
| `--speed 1` | Kokoro reads about 180 words a minute at 1; 0.85 is closer to a 140 wpm script |
| `--fit 1.05` | A clip that overruns its slot is spoken again, faster, up to this speed |
| `--only 03,12b` | Speak just these clips again; the full track is rebuilt from every clip on disk |
| `--out dir` | Somewhere other than `renders/voice/<script name>/` |

Write numbers the way they should be spoken where it matters: Kokoro reads "1000" as "one thousand" and "1,024" correctly, but spelling out addresses keeps the reading exact. Set `VOICE_TTS_DIR` to keep the environment elsewhere; espeak-ng, which Kokoro uses for unusual words, refuses a data path of 160 characters or more, so keep that folder short.

## Build a model in Blender (MCP)

Blender builds a model with **moving parts**: jointed limbs,
turning wheels, a lid that opens. The model you pick in the top bar drives a Blender through MCP tools —
it writes Python, looks at renders of what it built, fixes what reads badly, and exports a GLB.

```sh
brew install --cask blender     # Blender 4.0+; 5.2 LTS is what this was built against
```

| Tool | What the model does with it |
| --- | --- |
| `blender_reference` | The coordinate system, bpy recipes, modifiers, materials, armatures, the export checklist |
| `blender_reset` | Start from an empty metric scene |
| `blender_open` | Import a GLB from the library, with its parts and clips, to change or animate it |
| `blender_references` | The reference pictures attached to the request, as images the model can look at |
| `blender_script` | Run Python against the live scene. The namespace persists, so helpers stay callable |
| `blender_scene` | Every object with its real dimensions, the bounding box, and the actions that become clips |
| `blender_render` | Render from chosen angles at a chosen frame, and look at the result |
| `blender_export` | Export a GLB into `scenes/models/`, clips and all |

One headless Blender is held open for the whole session (`tools/blender/bridge.py` serves JSON requests on
its stdin), so the model builds a body, looks at it, and adds the arms to the *same* scene rather than
re-running one enormous script.

**Two Blenders to choose from**, with the same tools either way. *Headless* is the default: the server
starts a Blender in the background, owns it, and no window opens. *Your open Blender* drives one you
already have open, through Blender Lab's own **MCP add-on** (Preferences > Add-ons > "MCP", Blender 5.1+;
start its server from the sidebar panel). That add-on exposes a socket that runs Python, which is all the
bridge needs, so `tools/blender/bridge.py` is loaded into your session and the model gets exactly the eight
tools above — no third-party server involved. Set `BLENDER_MCP_PORT` if it is not on 9876.

Every request starts from a cleared workspace: the server clears Blender before the model's first tool
call, whether or not the model asks. In a headless Blender that is an empty file. In a Blender you have
open, your work is never touched:

- The model works in a scene of its own named **CS Motion**, and the window switches to it so you can
  watch. The next request replaces that scene (and whatever only it used) with a fresh, empty one.
- Your own scenes in the same file are left alone, and so is any object that is also linked into them.
- `blender_export` writes the CS Motion scene. Between requests you can inspect or edit what was built there.

The same from the terminal:

```sh
npm run model -- "a treasure chest whose lid opens" --engine claude --model sonnet
npm run model -- "a windmill with turning blades" --engine ollama --model qwen3-coder:30b --vision
npm run model -- "a desk lamp that swings its arm down" --live     # your own open Blender
```

Set `BLENDER_BIN` if Blender is not in `/Applications` or on your `PATH`.

### Animation the scene can play

A GLB built here carries its own animation. Every Blender **action** becomes a glTF **clip**, and a scene
runs one with a `play` step:

```json
{ "do": "play", "target": "windmill", "clip": "RotorSpin", "duration": 2, "repeat": 4 }
```

`duration` is how long the clip runs in scene seconds — give it the clip's own length for natural speed —
and `repeat` loops it. The clip is posed from `clipTime` alone, so scrubbing backward is
exact, and a clip can run *while* the model travels or turns by giving the later step `"at": "<"`.

The animator is told which clips a file has and can only name one that exists; leaving them unplayed is a
quality problem worth another turn. A file with no clips is animated the old way, as one rigid piece on the
three-pivot rig. The turntable preview plays the first clip, so a dead or misnamed one is obvious at once.

Claude Code reaches the same tools through the `cs-motion-blender` MCP server in `.mcp.json`.


## Scene format

A scene lists `objects` (teaching primitives block, locker, frame, text, code, arrow, bracket, pointer, node; modeling parts shape, extrude, lathe, tube, mesh; and group) and a `timeline` of steps (to, by, set, move, swap, appear, disappear, highlight, unhighlight, pulse, shake, flip, open, close, draw, play, camera, orbit, caption, wait, label).

```json
{
  "$schema": "./scene.schema.json",
  "version": 1,
  "title": "Swap two values",
  "camera": { "position": [0, 1.5, 9], "lookAt": [0, 0, 0] },
  "objects": [
    { "id": "a", "type": "block", "text": "7", "position": [-0.6, 0, 0] },
    { "id": "b", "type": "block", "text": "3", "position": [0.6, 0, 0] }
  ],
  "timeline": [
    { "do": "appear", "target": ["a", "b"], "stagger": 0.1 },
    { "do": "caption", "text": "Swap them." },
    { "do": "swap", "target": ["a", "b"] }
  ]
}
```

Steps run one after another unless `at` says otherwise (`"<"` = with the previous step, `">+0.3"` = after a pause, `3.2` = absolute time, `"label+0.5"`). Every frame is computed from time alone, so scrubbing backward always shows the right state. The complete reference is in `.claude/skills/cs-motion/reference.md`. Editors that support JSON Schema validate and autocomplete scene files through `scenes/scene.schema.json`.

## How it fits together

| Path | Role |
| --- | --- |
| `src/engine/registry.ts` | Single source of truth: primitives, properties, verbs. Validation, inspector fields, JSON Schema and docs are generated from it |
| `src/engine/timeline.ts` | Compiles a timeline into per-property segments; `sample(t)` returns the exact frame at any time |
| `src/engine/validate.ts` | Errors and warnings with paths and suggestions |
| `src/render/` | Three.js renderer, primitive library, caption layer, and the headless render page |
| `src/agents/` | Engine clients shared by every agent run: Ollama, Claude CLI and Codex CLI chat clients, agent progress events, Blender build types |
| `src/mesh/` | The mesh library's `MeshFile` type and reading a GLB's bounds, triangle count and clips without decoding it |
| `src/render/model.ts` | The `model` primitive: loads a GLB, fits it to its `size` box, tints it, plays its baked clips, and reports when it is ready to capture |
| `tools/claude-cli.ts`, `tools/vite-claude.ts` | Runs `claude -p` isolated and streams it to the page (`/api/claude/*`) |
| `tools/codex-cli.ts`, `tools/vite-codex.ts` | Runs `codex exec` isolated with structured output and streams it to the page (`/api/codex/*`) |
| `tools/` | Scene files on disk, the dev-server API plugins, the headless render service, shared authoring helpers |
| `src/voice/script.ts`, `src/voice/engines.ts`, `tools/voice.ts`, `tools/voice/kokoro.py` | Voice-over: parsing a clip script, running Kokoro or Qwen in `../voice-tts`, and the Python side that speaks and mixes |
| `scripts/voice.ts`, `setup-voice.sh` | `npm run voice` and `npm run voice:setup` |
| `src/storyboard/LookTestPanel.tsx`, `tools/look-test.ts`, `mcp/blender-look-guide.md`, `src/storyboard/look-variants.ts`, `tools/look-variants-job.ts` | Testing the art direction as stills: the panel, the run and its brief (`lookTestBrief` in `prompt.ts`), the render of the stills, writing other art directions to try, and the server routes (`/api/looks/*`) |
| `src/storyboard/SequencePanel.tsx`, `run-state.tsx`, `tools/shot-job.ts`, `blender-shot-*.ts`, `mcp/blender-sequence-guide.md` | The whole video as one Blender sequence: the panel, the run (`/api/shots/sequence`), its brief (`blenderSequenceBrief` in `prompt.ts`), its versions and its shot-by-shot render into each scene's takes (`/api/blender-sequences/*`, `/api/blender-renders/sequence`) |
| `library/learning/`, `tools/learning.ts`, `src/storyboard/generate.ts` | Planning from a brief: the evidence cards, the planning skill, audience profiles and example briefs, loaded and hashed for every plan; the planner's instructions (`/api/storyboards-new/*`) |
| `tools/share-gate.ts`, `tools/share-store.ts`, `tools/vite-share.ts`, `src/review/`, `src/storyboard/SharePanel.tsx`, `share.ts` | Sharing to review: the gate every request from elsewhere passes, the invites and the owner's key, the share API (`/api/share/*`), the review page an invite opens and the Share dialog |
| `src/storyboard/assets.ts`, `AssetsPanel.tsx`, `asset-image.ts`, `asset-images.ts`, `tools/asset-job.ts`, `tools/asset-sources.ts` | Assets: proposing them from the script, the free sources searched for each, the model's choice, cutting a logo out of its background (on the page) and redrawing it as an SVG, the files in `scenes/assets/<board>/`, and loading them for the kit's `pic()` (`/api/storyboards/<board>/assets/*`) |
| `src/storyboard/mock-plan.ts`, `tools/mock-job.ts`, `AnimaticPanel.tsx` | The sketch mock: the plan format, its checks, the compiler into animatic code, the cheap model's prompt and the job (`/api/storyboards/<board>/sketch*`) |
| `src/storyboard/edit.ts`, `SceneEditor.tsx`, `PlanPanel.tsx`, `tools/plan-review.ts` | Reviewing a plan: scene edits and rewrites, findings, acceptance and the revision log (`/api/storyboards/<board>/{edit,rewrite,findings,accept,revisions}`) |
| `src/storyboard/VoicePanel.tsx`, `narration.ts`, `voice-state.ts`, `tools/vite-voice.ts` | The storyboard's voice-over: its clips from the scenes' narration or a script, the settings, the job in the dev server (`/api/voice/*`), and playing it with the board |
| `src/storyboard/ExportPanel.tsx`, `export-video.ts`, `tools/video-export.ts`, `vite-video.ts` | Exporting a storyboard: frames rendered and H.264-encoded in the page, muxed by ffmpeg with the voice-over and subtitles (`/api/video/*`) |
| `tools/mesh-store.ts` | The mesh library in `scenes/models/` |
| `mcp/` | MCP servers and their authoring guides (`guide.md`, `blender-guide.md`) |
| `mcp/blender-server.ts` | The Blender MCP tools: reference, reset, script, scene, render, export |
| `tools/blender.ts`, `tools/blender/bridge.py` | One headless Blender held open, and the script that serves requests inside it |
| `tools/blender-agent.ts`, `cli-agent.ts` | A prompt built into a model: the tool loop for Ollama, and Claude/Codex holding their own with one MCP server |
| `scripts/model.ts` | `npm run model`: the same build from the terminal |
| `tools/mcp-agent.ts`, `scripts/author.ts` | `npm run author`: a local model drives the MCP tools (tool loop, history pruning, retries) |
| `scripts/scene.ts` | CLI; `npm run gen` regenerates the schema and the skill reference |
| `scenes/` | Scene files: the shared source of truth |
| `src/array2d/`, `array-2d.html` | The earlier 2D SVG array lesson, now at `/array-2d.html` |

To add a primitive, add its properties to `PRIMITIVES` in `registry.ts` and a class to `src/render/primitives.ts`. To add a verb, add it to `VERBS` and expand it into property operations in `compile()`. Then run `npm run gen`.

## Checks

```sh
npm test               # engine, Claude/Codex CLI runners (fake CLI), MCP server over stdio (renders with Chrome), 2D model
npm run test:browser   # storyboard, idle drawing, pictures and 2D app in Chrome
npm run build
```

Set `CS_MOTION_SKIP_RENDER=1` to skip the render test where Chrome is not available.

### Session 0 review integrity

The prototype established feasibility; the roadmap defines the new authoring workflow. The renderer and art directions remain reusable foundations. See [the working plan](docs/weekly-plan-2026-10-03.md) and [manual verification](docs/session-0-verification-2026-10-04.md).

Rewrites use current guidance and are bound to their original board, scene and revision. Each accepted rewrite records its guidance and request; exact guidance snapshots live in `library/learning/snapshots/`. Imported cuts record scene order and board-level explanation changes as well as scene edits, and cannot replace the original brief or local review. New factual blockers clear acceptance.

Hand fixes to mock JSON reject stale saves and keep before/after history in `mockPlan.corrections`, visible in the Plan tab. The history survives re-sketching. A hand fix clears acceptance so its visual effect can be reviewed. Canvas generation preserves the accepted events, words and holds, including static background and overlay finishes.
