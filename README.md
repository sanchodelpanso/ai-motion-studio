# CS Motion Studio

A 3D animation engine for explaining computer-science fundamentals. You describe a concept, or show a reference picture, and Claude builds the scene. Then you refine it by hand in the studio. Claude and the studio edit the same scene files, so either can take over at any point.

## Run the studio

Requires Node.js 22.12+.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. Four example scenes are included: `memory-block`, `array-insertion`, `locker-analogy` and `linked-list-insert`.

## Create animations with Claude

The project ships an MCP server (`.mcp.json` → `cs-motion`) and a Claude Code skill (`.claude/skills/cs-motion`).

**Claude Code:** start Claude Code in this folder and approve the `cs-motion` server when prompted. Then ask, for example:

- "Animate why a stack is last-in, first-out, using plates."
- "Recreate this image as a scene and animate the insertion." (attach a picture)
- "In `array-insertion`, slow the shifting down and add index labels."

Claude reads the format reference, plans the beats, writes the scene, looks at a rendered storyboard, and fixes what reads badly. If the studio is open, it switches to the scene. The prompt `/mcp__cs-motion__animate` runs the same workflow.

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
| `open_in_studio` | Switches open studios to a scene; starts a studio server if none is running |

Rendering uses headless Chrome through Playwright. It uses a running studio if it finds one; otherwise it starts its own on port 5199.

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

The model calls the same tools Claude does: it reads `scene_reference`, plans the beats, calls `write_scene`, fixes whatever the validator rejects, and ends with `open_in_studio`. Every step is printed as it happens, including the validation errors behind a refused scene.

| Flag | |
| --- | --- |
| `--model` | Any Ollama model that reports `tools`; a GLM is chosen by default, otherwise the first tool-capable one |
| `--steps` | How many turns before it gives up (default 14) |
| `--vision` | Show the rendered storyboards to the model. Only worth it for a model that can see, such as `qwen3-vl` |
| `--ctx` | Context window (default 32768) |
| `--temperature` | Sampling temperature (default 0.3) |

What to expect: a 30B local model takes a few minutes and usually needs a validation round or two, and unless it is a vision model it judges its work from the timing outline and the validator rather than the storyboard. Claude Code is still the better author; this is the free, offline one. Every rejected attempt is dropped from the history once a newer one exists, so a long repair loop cannot push the authoring guide out of the context window.

## Storyboard: plan a video, then build it shot by shot

Open http://127.0.0.1:5173/storyboard.html (or **Storyboard** in the Studio's top bar). It shows a whole video the way its storyboard artifact did: the timeline with chapters, the 2D animatic of every scene next to its timed narration, camera, visuals, motion, on-screen text and composition, every scene as a card, and the production notes. `storyboards/arrays.json` is the eight-minute arrays episode, imported from its storyboard artifact; its animatic is `src/storyboard/sketches/arrays.ts`.

Each scene can then be built as a **3D shot**: an ordinary scene file (`scenes/arrays-03-direct-access.json`) you can open and hand-edit in the Studio.

1. **Look.** Write the art direction every shot shares and add up to six look references (pick, drop or paste pictures). Every run reads them.
2. **Build a shot.** Pick a scene, optionally add direction and style references for that shot alone, choose the engine (Claude, Codex or a tool-calling Ollama model), and **Build shot**. The agent drives this project's MCP server the way Claude Code does: it reads the format, looks at the pictures, writes the scene, studies the rendered storyboard against the blocking frames and the look, and revises. Its brief is the storyboard scene itself: duration, camera, narration timed sentence by sentence, visuals, motion, on-screen text, composition and focus point, colour language, continuity rules, and the neighbouring shots (a built neighbour is read so the look carries across). The pictures are four blocking frames drawn from the animatic plus the look and shot references. The run may only write its own scene file.
3. **Compare.** The player's **Sketch / 3D / Compare** switch shows the animatic, the shot, or both split by a divider you drag, on the storyboard's own clock; **Guides** lays the thirds, title safe and the scene's focus point over either. Scenes without a shot keep showing their sketch, so the video upgrades from 2D to 3D one scene at a time.
4. **Revise.** With a shot built, say what should change and **Revise shot**; tick **Start over** to rebuild it instead. Every run is listed with its direction, engine, time and cost.
5. **Renderer backlog.** Each run ends by naming the renderer features its look needed and the scene format could not express. They show on the shot and collect under **Production notes → Renderer backlog**: the list of what to add to the renderer next.

A run happens in the dev server, so it keeps going if the page is closed; one runs at a time. Its outcome is recorded in the storyboard file (`shot.scene`, `shot.gaps`, `shot.runs`), next to the plan.

**Importing a storyboard.** **Import storyboard…** takes a storyboard JSON file (see `StoryboardDoc` in `src/storyboard/types.ts`, and `storyboards/arrays.json` for a complete one). Importing a newer cut of a storyboard with the same `id` keeps the look and the shots of every scene still in it, matched by scene id. A storyboard without an animatic of its own (`sketch`) draws each scene as a text card.

## The finish: depth of field, occlusion, soft shadows

What turns a clean diagram into a filmed-looking shot, all off by default and each 0-1:

| Setting | What it does |
| --- | --- |
| `camera.aperture` | Depth of field. `camera.focus` is what stays sharp: a point, or an object id it follows as that moves (the lookAt point when left out). The `camera` step animates both, so a focus pull is one step. |
| `stage.ao` | Ambient occlusion: surfaces darken where they meet, and things sit on what is under them. |
| `stage.shadowSoftness` | Blurs cast shadows, as from a large soft light. Point lights cast no shadow while it is on. |
| `stage.vignette`, `stage.grain` | Darkened frame edges and film grain. |

They are edited under **Finish** in the Studio's scene settings, documented in the scene reference and authoring guide agents read, and rendered the same everywhere: the Studio's scene camera, the storyboard page, the storyboards agents review, and video export. The Studio's free view leaves them out so editing stays fast.

## Generate 3D models from a prompt

Open http://127.0.0.1:5173/generate.html (or **Generate** in the Studio's top bar). A scene is made in three steps, each of which can run with either connector, and then lit in a fourth:

| Step | Shapes | Blender |
| --- | --- | --- |
| **1 · Scene** | The model writes the scene as parts (shapes, extrusions, lathes, tubes) in groups at their pivots. No animation yet. | The model builds a still model in Blender through MCP and exports a GLB. |
| **2 · Edit** | Changes the parts. An existing animation is kept. On a Blender model, the file stays as it is and Shapes adds, moves or recolors parts around it. | Opens the current model in Blender (a Shapes scene is exported to a GLB first, groups becoming empties) and changes it there. |
| **3 · Animate** | Writes or rewrites only the timeline; every object stays fixed. On a Blender model it moves the model's groups and plays its clips. | Opens the model in Blender and keyframes its parts as clips, which the scene then plays. |
| **4 · Lighting** | Sets the stage lighting and places lights around the scene, animated in time with its motion. Parts, model files and motion stay exactly as they are. | Not a Blender step: the lights belong to the scene, so they work the same around a Blender model. |

Pick the connector with the **Shapes / Blender** switch in each step's heading, mix them freely (build with Shapes, refine the shape in Blender, animate with Shapes), and repeat steps 2 and 3 as often as you like. Every result is a version in the list, so you can go back to any of them and continue from there. **Start from · A picture** is the separate TRELLIS.2 workflow below.

The engine in the top bar drives both connectors:

| Engine | Setup | Good for |
| --- | --- | --- |
| **Local · Ollama** | `ollama serve`, then `ollama pull qwen3-coder:30b` | Private and free; best with a 30B+ coder/instruct model and the default review pass |
| **Claude · CLI** | [Claude Code](https://claude.com/claude-code) installed and signed in (run `claude` once) | Noticeably better models and motion; about 15-30 s and a few cents per model at low effort |
| **Codex · CLI** | [Codex CLI](https://developers.openai.com/codex/cli/) installed and signed in (`codex login`) | Strong modeling and animation through your existing ChatGPT or API login; structured JSON output |

For Claude, pick the model (Sonnet, Opus, Opus 5.5, Fable, Haiku) and, under Settings, the effort. It runs through your own Claude Code sign-in (plan usage or API key). The dev server starts `claude -p` in an empty temporary folder, with every tool turned off and without this project's MCP servers, skills or saved sessions, so Claude can only reply with text. Requests from other websites are refused. If `claude` is not on your `PATH`, set `CLAUDE_BIN` before `npm run dev`.

For Codex, choose **Codex default** to use the current CLI default, or select a specific model. The effort setting supports low, medium, high and xhigh. The server starts `codex exec --json` in a fresh temporary directory with a strict copy of the scene JSON Schema, an ephemeral session and a read-only sandbox. User/project config, rules, skills and MCP servers are disabled for the generation run. If `codex` is not on your `PATH`, set `CODEX_BIN` before `npm run dev`.

- **Live build-up:** parts appear in the preview while a streaming model is writing. Claude and Codex show "Thinking" while they plan.
- **Edit (Shapes):** sends the current objects plus your request; the reply's schema has no timeline, the existing one is kept, and steps whose objects were removed are dropped.
- **Animate (Shapes):** the model receives the current objects (read-only) and timeline, but its schema allows only a replacement timeline; the pipeline restores the original objects and mesh asset before validation.
- **Lighting:** a separate prompt ("night, lit by one flickering lamp") for the stage lighting (preset, ambient, key light, exposure, background), up to a handful of point, spot and directional lights, and the steps that switch, dim, recolor, blink or sweep them, plus a glow on the part a light comes from. The model sees every group pivot and part box in world units and writes lights the same way, aiming spots at a point; the pipeline turns that into positions inside the group each light rides in (a headlight given the car's group travels with it) and into rotations. Its steps are pinned to the second they start, so they run alongside the motion. A spot or directional light placed inside a part is slid out along its aim; a point light inside one, a spot with no aim or one shining straight into its own mount is sent back to the model. The step can't touch the model or its motion, and the other steps can't touch the lighting: Edit and Animate never see it and carry it over (a light whose group an edit removes goes with it), and a Blender step keeps it around a kept model. Relighting replaces it as a whole. The floor only catches shadows, so light shows on the model, not the ground.
- **Reference pictures:** every step takes up to six (pick several at once, drop them on the step, or paste them into its prompt), with either connector. The scene step models from them, an edit shows how the changed parts should look, an animation shows the poses to aim for, and lighting shows the light to match. Large pictures are scaled down to 1568 px first. They need Claude, Codex or an Ollama vision model (for example `qwen3-vl:8b-instruct`); Blender steps hand them to the model through the `blender_references` tool.
- **Quality review:** after a valid draft, the same engine receives a six-frame storyboard and timed motion report, then returns a revised scene. Vision models see the storyboard; text-only models receive its timing and geometry inventory. Set **Quality reviews** to 0-2 under Settings.
- **Advanced geometry:** every engine can combine standard shapes with extruded silhouettes, lathed profiles, curved tubes, low-poly meshes, bones and skinned parts. The same vocabulary works in web generation, the terminal generator and MCP-authored scenes.
- **Versions:** every step's result is kept in this browser, labelled Shapes, Blender or TRELLIS. **Save to Studio** writes `scenes/<name>.json`, where you can edit it by hand or ask Claude to improve it.
- **How it was made:** the attempts, tokens, time, cost (Claude), automatic fixes and the raw reply.

All engines share one pipeline in `src/generator/`. It exists mostly for small local models, and it also catches occasional CLI-model slips:

1. **Constrained output (Ollama and Codex).** Decoding follows a JSON Schema for groups, shapes, extrusions, lathes, tubes, meshes, bones and motion, with one branch per type and verb. Codex receives a strict, nullable copy through `--output-schema`. Required geometry, material and timing fields cannot be skipped.
2. **Teaching prompt.** Modeling rules, geometry selection guidance and part recipes: wheels on axles, limbs at joints, hinges, rotors, orbits, bounces, connected parts and one root group per model.
3. **Normalizer.** Repairs what models commonly get wrong (named colors, synonyms, bad ids, a forgotten `parent`, motions queued one after another) and reports each fix.
4. **Repair loop.** Remaining validation errors and weak-result checks go back to the model. After the last attempt, only the broken pieces are dropped.
5. **Review loop.** A valid draft is framed and inspected at six animation moments. The report and, for vision engines, the storyboard image go back to the selected engine for one final revision by default.
6. **Framing.** The camera and floor are computed from the model's extent over its whole animation. Large flat props like roads don't shrink the model. A model that travels is followed by a camera that lags a little, so the movement stays visible.

The same pipeline runs from the terminal. It saves the scene and renders a storyboard:

```sh
npm run generate -- "a lighthouse with a rotating lamp" --model qwen3-coder:30b --name lighthouse
npm run generate -- "a lighthouse with a rotating lamp" --engine claude --model sonnet --effort low
npm run generate -- "a lighthouse with a rotating lamp" --engine codex --model default --effort medium
npm run generate -- "a curved dragon with a bending tail" --model qwen3-coder:30b --ctx 65536 --reviews 2
```

The CLI defaults to one quality review and a 32K Ollama context, matching the web UI. Use `--reviews 0` to make a single provider call, or `--reviews 2` for another inspect-and-revise pass.

The dev server forwards `/ollama` to `http://127.0.0.1:11434`. To use another Ollama, set `OLLAMA_HOST` before `npm run dev`, or `OLLAMA_URL` for the CLI.

## Build a mesh from a picture (TRELLIS.2)

The generator can also start from a photo instead of shapes: [TRELLIS.2](https://huggingface.co/microsoft/TRELLIS.2-4B) turns one picture into a textured mesh, and Claude, Codex or a local model animates it. TRELLIS.2 only builds static models, so the motion is rigid: the mesh travels, turns, tilts, hops, squashes and stretches as one piece, never bending or spinning its own parts.

It runs on this Mac through [trellis2mlx](https://github.com/lyonsno/trellis2mlx), which needs Apple Silicon:

```sh
npm run trellis:setup     # clones it next to this project, installs it, downloads ~26 GB total
```

The last step needs a Hugging Face account, because Meta gates DINOv3, the image encoder: request access on [its model page](https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m), run `../trellis2mlx/.venv/bin/hf auth login`, then run the setup again. Set `TRELLIS2_MLX_DIR` if you keep the checkout somewhere else. The Generate page lists whatever is still missing, with the command that fixes it.

On the Generate page, switch **Start from** to **A picture · TRELLIS.2**:

1. **Mesh from a picture.** Choose a picture of a single object, say what it is, pick a quality, and build. On an M4 Max a draft takes about a minute, high quality about ten. The build runs in the dev server and keeps going if you leave the page; the progress shows which pipeline stage it is in (sparse structure, shape latent, decode, mesh extraction, texture).
2. **Library.** Finished meshes live in `scenes/models/` next to the picture they came from. **Import GLB…** adds a model you already have, which works without TRELLIS.2 installed.
3. **Animate.** Set how large the model should be (longest side, in metres) and turn it if its front is not facing you, then describe the motion. The engine in the top bar writes the timeline; a vision model also sees the source picture.

The mesh is placed in three nested pivots so motions combine instead of fighting: `stage` travels, `base` (on the ground under the model) turns, tilts and squashes, `body` (its centre) hops and flips. The file and size are fixed for the language model: it may move, turn and scale the model, never replace it. Replies that name the model differently, drop it, add a second one, leave the model under the floor, or start every action at once are repaired or sent back with the problem.

**Save to Studio** writes an ordinary scene that points at the GLB, so you can keep editing it by hand or with Claude:

```json
{ "id": "robot", "type": "model", "parent": "body", "src": "models/a-toy-robot-mucx0odd.glb", "size": [1.221, 2, 0.579], "position": [0, 0, 0] }
```

The same from the terminal:

```sh
npm run mesh -- photo.png --label "a toy robot" --quality draft   # build a mesh
npm run mesh -- --import model.glb --label "a toy robot"          # add one you already have
npm run mesh -- --list
npm run generate -- "hops in from the left, looks around, then spins" --mesh a-toy-robot-mucx0odd --engine claude
```

Claude Code sees the library through the `list_meshes` MCP tool and can place a mesh in any scene it writes. A TRELLIS.2 mesh is a few megabytes, so think before committing a library full of them.

## Build a model in Blender (MCP)

TRELLIS.2 turns a picture into one rigid lump. Blender builds a model with **moving parts**: jointed limbs,
turning wheels, a lid that opens. The model you pick in the top bar drives a Blender through MCP tools —
it writes Python, looks at renders of what it built, fixes what reads badly, and exports a GLB.

```sh
brew install --cask blender     # Blender 4.0+; 5.2 LTS is what this was built against
```

On the Generate page, switch any step to **Blender** in its heading. The engine and model in the top bar
are the ones that talk to MCP, exactly as for Shapes. A Blender step runs in the dev server and keeps
going if you leave or reload the page (the page picks it back up); the right-hand panel shows each tool
call as it happens. The **Blender** bar above the steps (shown once a step uses Blender) chooses a headless
Blender or your open one.

A scene step builds a still model with a pivot for every part that could move. An edit or animate step
starts a fresh Blender, opens the current model with `blender_open`, changes or animates it, and exports
it as a new file. A Shapes scene is exported to a GLB first, so Blender can open it too. After an animate
step the scene plays the model's clips in order; animate again with Shapes to stage them.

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
and `repeat` loops it. The clip is posed from `clipTime` alone, so scrubbing backward in the studio is
exact, and a clip can run *while* the model travels or turns by giving the later step `"at": "<"`.

The animator is told which clips a file has and can only name one that exists; leaving them unplayed is a
quality problem worth another turn. A file with no clips is animated the old way, as one rigid piece on the
three-pivot rig. The turntable preview plays the first clip, so a dead or misnamed one is obvious at once.

Claude Code reaches the same tools through the `cs-motion-blender` MCP server in `.mcp.json`.

## Edit by hand in the studio

- **Setup / Animate** (`M`). Setup edits where objects start. Objects that appear later show as ghosts so you can still select them. In Animate, a drag or inspector change becomes a keyframe step that ends at the playhead.
- **Scene cam / Free cam** (`V`). The scene camera is what gets exported. The free camera orbits for inspection; frame a shot there, then press "Use free-view camera" in scene settings. That sets the starting camera in Setup mode, or adds a camera keyframe in Animate mode.
- **Viewport:** click to select; `W` `E` `R` switch the gizmo between move, rotate and scale.
- **Timeline:** drag a bar to retime a step; drag its right edge to change its duration. Click a row to edit the step's fields or raw JSON.
- **Undo/redo** (`⌘Z` / `⇧⌘Z`) also covers changes that arrive from disk, such as Claude's edits.
- **Export:** WebM video at 1080p (recorded in real time), a PNG of the current frame, or the scene JSON.
- **Reference overlay:** set `meta.reference` (a path inside `scenes/`, such as `refs/memory.png`) to overlay an image on the viewport.

Changes save automatically to `scenes/<name>.json` when the scene is valid. Invalid edits stay unsaved, and the inspector lists what to fix.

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
| `src/studio/` | React editor: viewport, timeline, inspector, history, autosave, live reload, export |
| `src/generator/` | Prompt-to-model generator: Ollama, Claude CLI and Codex CLI clients, output schema and prompt, normalizer, auto-framing, repair pipeline, and the `/generate.html` page |
| `src/generator/mesh.ts`, `MeshPanel.tsx` | Animating a finished mesh: the rig, the animator's prompt and schema, the fix-ups that keep the model fixed, and the mesh panel |
| `src/generator/scene.ts` | Scene and edit steps with Shapes: still-scene prompt and schema, keeps the timeline and any model file |
| `src/generator/sequence.ts` | Animate step with Shapes: sequence-only prompt and schema; locks the objects while replacing the timeline |
| `src/generator/steps.ts`, `blender-step.ts`, `export-glb.ts` | The steps and connectors: what each step does to a version, running a step in Blender, and exporting a Shapes scene to GLB for it |
| `src/generator/review.ts`, `tools/generator-review.ts` | Shared web/CLI draft inspection: timed moment report and optional rendered storyboard |
| `src/generator/trellis.ts`, `glb.ts` | The mesh API the page talks to, and reading a GLB's bounds and triangle count without decoding it |
| `src/render/model.ts` | The `model` primitive: loads a GLB, fits it to its `size` box, tints it, plays its baked clips, and reports when it is ready to capture |
| `tools/claude-cli.ts`, `tools/vite-claude.ts` | Runs `claude -p` isolated and streams it to the page (`/api/claude/*`) |
| `tools/codex-cli.ts`, `tools/vite-codex.ts` | Runs `codex exec` isolated with structured output and streams it to the page (`/api/codex/*`) |
| `scripts/generate.ts` | `npm run generate`: the same pipeline from the terminal, with `--mesh` for a library mesh |
| `scripts/mesh.ts`, `setup-trellis.sh` | `npm run mesh` (build, import, list) and `npm run trellis:setup` |
| `tools/` | Scene files on disk, the dev-server API plugins, the headless render service, shared authoring helpers |
| `tools/trellis.ts`, `mesh-store.ts` | Runs trellis2mlx as one background job at a time; the mesh library in `scenes/models/` |
| `mcp/` | MCP servers and their authoring guides (`guide.md`, `blender-guide.md`) |
| `mcp/blender-server.ts` | The Blender MCP tools: reference, reset, script, scene, render, export |
| `tools/blender.ts`, `tools/blender/bridge.py` | One headless Blender held open, and the script that serves requests inside it |
| `tools/blender-agent.ts`, `cli-agent.ts` | A prompt built into a model: the tool loop for Ollama, and Claude/Codex holding their own with one MCP server |
| `tools/blender-job.ts`, `vite-blender.ts` | One build at a time in the dev server, and `/api/blender/*` |
| `scripts/model.ts` | `npm run model`: the same build from the terminal |
| `tools/mcp-agent.ts`, `scripts/author.ts` | `npm run author`: a local model drives the MCP tools (tool loop, history pruning, retries) |
| `scripts/scene.ts` | CLI; `npm run gen` regenerates the schema and the skill reference |
| `scenes/` | Scene files: the shared source of truth |
| `src/array2d/`, `array-2d.html` | The earlier 2D SVG array lesson, now at `/array-2d.html` |

To add a primitive, add its properties to `PRIMITIVES` in `registry.ts` and a class to `src/render/primitives.ts`. To add a verb, add it to `VERBS` and expand it into property operations in `compile()`. Then run `npm run gen`.

## Checks

```sh
npm test               # engine, generator pipeline, Claude CLI runner (fake CLI), MCP server over stdio (renders with Chrome), 2D model
npm run test:browser   # studio, generator (Ollama and Claude mocked) and 2D app in Chrome
npm run build
```

Set `CS_MOTION_SKIP_RENDER=1` to skip the render test where Chrome is not available.
