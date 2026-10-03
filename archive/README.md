# Archive

Code that is out of the current plan (storyboard → 2D animatic → 2D/3D shots), kept for reference.
It is outside `tsconfig.json`'s `include`, so it is not type-checked or built, and its imports still
point at the old paths. Moved on 2026-10-03; `git log --follow <file>` shows each file's history.

Pieces that were shared with the live app stayed live and moved:

| Was | Now |
| --- | --- |
| `src/generator/{agent-events,claude,codex,ollama,blender}.ts` | `src/agents/` |
| `src/generator/glb.ts`, `MeshFile` from `trellis.ts` | `src/mesh/glb.ts`, `src/mesh/mesh-file.ts` |
| `src/studio/api.ts` | `src/storyboard/scenes-api.ts` |
| `src/studio/exporter.ts` | `src/render/exporter.ts` |
| `src/studio/studio.css` | `src/app.css` (a copy stays in `studio/src-studio/`) |

## generate/

The Generate page (`generate.html`): a prompt → Shapes/Blender scene in steps (scene, edit, animate,
light), and TRELLIS.2 picture → mesh → animated scene. Likely to come back for image-to-3D.

- `src/generator/`: the page, the repair pipeline, prompts/schemas, mesh animation, TRELLIS browser API
- `tools/`: `trellis.ts` (trellis2mlx job), `vite-meshes.ts` (`/api/meshes/*`), `vite-blender.ts` +
  `blender-job.ts` (`/api/blender/*`), `generator-review.ts` + `vite-generator-review.ts`
- `scripts/`: `npm run generate`, `npm run mesh`, `npm run trellis:setup`
- `tests/`: the page, mesh and TRELLIS tests

To bring it back: move the files to their old paths, point the imports at `src/agents/` and `src/mesh/`,
re-add the plugins (`blenderApi`, `meshesApi`, `generatorReviewApi`) and the `generate` input in
`vite.config.ts`, and the npm scripts. The mesh library itself (`tools/mesh-store.ts`, `list_meshes`,
Blender exports into `scenes/models/`) never left.

## studio/

The old scene editor (`index.html`, `src-studio/`), to be reworked differently. Worth mining:

- `doc.ts`: undoable scene-document edits (move objects, retime steps, keyframe from a drag)
- `Timeline.tsx`, `AnimationEditor.tsx`: step bars with drag-to-retime and duration handles
- `Viewport.tsx`: Three.js viewport with transform gizmos, ghosts for later objects, free/scene camera
- `Inspector.tsx`, `fields.tsx`: property fields generated from the engine registry
- `templates.ts`, `NewSceneDialog.tsx`: starter scenes

The MCP `open_in_studio` tool, `npm run scene -- open` and the `/api/open` route were removed with it.

---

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
## Blender steps on the Generate page

On the Generate page, switch any step to **Blender** in its heading. The engine and model in the top bar
are the ones that talk to MCP, exactly as for Shapes. A Blender step runs in the dev server and keeps
going if you leave or reload the page (the page picks it back up); the right-hand panel shows each tool
call as it happens. The **Blender** bar above the steps (shown once a step uses Blender) chooses a headless
Blender or your open one.

A scene step builds a still model with a pivot for every part that could move. An edit or animate step
starts a fresh Blender, opens the current model with `blender_open`, changes or animates it, and exports
it as a new file. A Shapes scene is exported to a GLB first, so Blender can open it too. After an animate
step the scene plays the model's clips in order; animate again with Shapes to stage them.


## Edit by hand in the studio

- **Setup / Animate** (`M`). Setup edits where objects start. Objects that appear later show as ghosts so you can still select them. In Animate, a drag or inspector change becomes a keyframe step that ends at the playhead.
- **Scene cam / Free cam** (`V`). The scene camera is what gets exported. The free camera orbits for inspection; frame a shot there, then press "Use free-view camera" in scene settings. That sets the starting camera in Setup mode, or adds a camera keyframe in Animate mode.
- **Viewport:** click to select; `W` `E` `R` switch the gizmo between move, rotate and scale.
- **Timeline:** drag a bar to retime a step; drag its right edge to change its duration. Click a row to edit the step's fields or raw JSON.
- **Undo/redo** (`⌘Z` / `⇧⌘Z`) also covers changes that arrive from disk, such as Claude's edits.
- **Export:** WebM video at 1080p (recorded in real time), a PNG of the current frame, or the scene JSON.
- **Reference overlay:** set `meta.reference` (a path inside `scenes/`, such as `refs/memory.png`) to overlay an image on the viewport.

Changes save automatically to `scenes/<name>.json` when the scene is valid. Invalid edits stay unsaved, and the inspector lists what to fix.

### Old file-map rows

| Path | Role |
| --- | --- |
| `src/studio/` | React editor: viewport, timeline, inspector, history, autosave, live reload, export |
| `src/generator/` | Prompt-to-model generator: Ollama, Claude CLI and Codex CLI clients, output schema and prompt, normalizer, auto-framing, repair pipeline, and the `/generate.html` page |
| `src/generator/mesh.ts`, `MeshPanel.tsx` | Animating a finished mesh: the rig, the animator's prompt and schema, the fix-ups that keep the model fixed, and the mesh panel |
| `src/generator/scene.ts` | Scene and edit steps with Shapes: still-scene prompt and schema, keeps the timeline and any model file |
| `src/generator/sequence.ts` | Animate step with Shapes: sequence-only prompt and schema; locks the objects while replacing the timeline |
| `src/generator/steps.ts`, `blender-step.ts`, `export-glb.ts` | The steps and connectors: what each step does to a version, running a step in Blender, and exporting a Shapes scene to GLB for it |
| `src/generator/review.ts`, `tools/generator-review.ts` | Shared web/CLI draft inspection: timed moment report and optional rendered storyboard |
| `src/generator/trellis.ts`, `glb.ts` | The mesh API the page talks to, and reading a GLB's bounds and triangle count without decoding it |
| `scripts/generate.ts` | `npm run generate`: the same pipeline from the terminal, with `--mesh` for a library mesh |
| `scripts/mesh.ts`, `setup-trellis.sh` | `npm run mesh` (build, import, list) and `npm run trellis:setup` |
| `tools/blender-job.ts`, `vite-blender.ts` | One build at a time in the dev server, and `/api/blender/*` |