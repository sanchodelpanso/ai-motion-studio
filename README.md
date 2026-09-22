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
| `tools/` | Scene files on disk, the dev-server API plugin, the headless render service, shared authoring helpers |
| `mcp/` | MCP server and the authoring guide (`guide.md`) |
| `scripts/scene.ts` | CLI; `npm run gen` regenerates the schema and the skill reference |
| `scenes/` | Scene files: the shared source of truth |
| `src/array2d/`, `array-2d.html` | The earlier 2D SVG array lesson, now at `/array-2d.html` |

To add a primitive, add its properties to `PRIMITIVES` in `registry.ts` and a class to `src/render/primitives.ts`. To add a verb, add it to `VERBS` and expand it into property operations in `compile()`. Then run `npm run gen`.

## Checks

```sh
npm test               # engine, MCP server over stdio (renders with Chrome), 2D model
npm run test:browser   # studio and 2D app in Chrome
npm run build
```

Set `CS_MOTION_SKIP_RENDER=1` to skip the render test where Chrome is not available.
