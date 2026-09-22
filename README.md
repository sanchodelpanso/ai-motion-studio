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

## Generate 3D models from a prompt

Open http://127.0.0.1:5173/generate.html (or **Generate** in the Studio's top bar). Describe an object and how it moves, and a model builds it out of shapes and animates it. Choose the engine in the top bar:

| Engine | Setup | Good for |
| --- | --- | --- |
| **Local · Ollama** | `ollama serve`, then `ollama pull qwen3-coder:30b` | Private, free, about 10-20 s per model; simple, blocky results |
| **Claude · CLI** | [Claude Code](https://claude.com/claude-code) installed and signed in (run `claude` once) | Noticeably better models and motion; about 15-30 s and a few cents per model at low effort |

For Claude, pick the model (Sonnet, Opus, Fable, Haiku) and, under Settings, the effort. It runs through your own Claude Code sign-in (plan usage or API key). The dev server starts `claude -p` in an empty temporary folder, with every tool turned off and without this project's MCP servers, skills or saved sessions, so Claude can only reply with text. Requests from other websites are refused. If `claude` is not on your `PATH`, set `CLAUDE_BIN` before `npm run dev`.

- **Live build-up:** parts appear in the preview while the model is still writing. With Claude, "Thinking" shows while it plans.
- **Refine:** "Change this model" sends the current model plus your request, so edits keep everything else.
- **Reference image:** attach a picture to model from, with Claude or an Ollama vision model (for example `qwen3-vl:8b-instruct`).
- **Versions:** every generation and change is kept in this browser. **Save to Studio** writes `scenes/<name>.json`, where you can edit it by hand or ask Claude to improve it.
- **How it was made:** the attempts, tokens, time, cost (Claude), automatic fixes and the raw reply.

Both engines share one pipeline in `src/generator/`. It exists mostly for small local models, and it also catches Claude's occasional slips:

1. **Constrained output (Ollama).** Decoding follows a JSON Schema with only groups and shapes, one branch per verb. Required fields (sizes, colors, `parent`, durations, `repeat`) can't be skipped.
2. **Teaching prompt.** Modeling rules plus part recipes: wheels on axles, limbs at joints, hinges, rotors, orbits, bounces, one root group per model.
3. **Normalizer.** Repairs what models commonly get wrong (named colors, synonyms, bad ids, a forgotten `parent`, motions queued one after another) and reports each fix.
4. **Repair loop.** Remaining validation errors go back to the model. After the last attempt, only the broken pieces are dropped.
5. **Framing.** The camera and floor are computed from the model's extent over its whole animation. Large flat props like roads don't shrink the model. A model that travels is followed by a camera that lags a little, so the movement stays visible.

The same pipeline runs from the terminal. It saves the scene and renders a storyboard:

```sh
npm run generate -- "a lighthouse with a rotating lamp" --model qwen3-coder:30b --name lighthouse
npm run generate -- "a lighthouse with a rotating lamp" --engine claude --model sonnet --effort low
```

The dev server forwards `/ollama` to `http://127.0.0.1:11434`. To use another Ollama, set `OLLAMA_HOST` before `npm run dev`, or `OLLAMA_URL` for the CLI.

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

A scene lists `objects` (block, locker, frame, text, arrow, bracket, pointer, node, shape, group) and a `timeline` of steps (to, by, set, move, swap, appear, disappear, highlight, unhighlight, pulse, shake, flip, open, close, draw, camera, orbit, caption, wait, label).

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
| `src/generator/` | Prompt-to-model generator: Ollama and Claude CLI clients, output schema and prompt, normalizer, auto-framing, repair pipeline, and the `/generate.html` page |
| `tools/claude-cli.ts`, `tools/vite-claude.ts` | Runs `claude -p` isolated and streams it to the page (`/api/claude/*`) |
| `scripts/generate.ts` | `npm run generate`: the same pipeline from the terminal |
| `tools/` | Scene files on disk, the dev-server API plugin, the headless render service, shared authoring helpers |
| `mcp/` | MCP server and the authoring guide (`guide.md`) |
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
