---
name: cs-motion
description: Create or change 3D animations that teach computer-science ideas (data structures, algorithms, memory) as CS Motion scenes, from a prompt or a reference image. Use when the user asks to animate, visualize or storyboard a CS concept, to recreate a reference picture as a scene, or to edit anything in scenes/*.json.
---

# CS Motion scenes

A scene is one JSON file in `scenes/` (objects + a timeline of steps), rendered in 3D by the CS Motion Studio (`npm run dev`, then http://127.0.0.1:5173). The user hand-edits the same files in the studio, so always read a scene before changing it.

## Before writing anything

Read [reference.md](reference.md) once per session. It is the authoring guide (layout math, visual language, pedagogy, reference-image recipe) followed by the complete generated format reference. The `cs-motion` MCP server's `scene_reference` tool returns the same text.

## Workflow

1. **Plan the beats in prose first.** Name the one idea, the everyday analogy, and 3-6 beats (set up → act → hold → caption). For a reference image, list what it contains: objects, counts, colors, camera angle, proportions.
2. **Write the scene.**
   - With MCP connected: `write_scene` (validates, saves with a backup, returns the timing outline and a storyboard image).
   - Without MCP: write `scenes/<name>.json` (start with `"$schema": "./scene.schema.json"`), then run `npm run scene -- validate <name>`.
3. **Look at it.** The storyboard from `write_scene` or `render_scene`, or `npm run scene -- render <name>` followed by reading `renders/<name>/storyboard.jpg`. For one moment, use `render_scene` with `layout: "frames"` and `times`, or `npm run scene -- render <name> --frames --times 2.5`.
4. **Critique honestly, then fix.** Check that nothing overlaps or leaves the frame, text is readable, and the order of events matches the explanation (insertion shifts right-to-left, a direct read never scans). A caption must not cover the action, and each key moment needs a hold. For reference matching, compare side by side and fix proportions, spacing, colors and camera. Repeat steps 2-4 until a viewer could follow it with the sound off.
5. **Hand over.** Call `open_in_studio` (or `npm run scene -- open <name>`). Tell the user the scene name and the beats. Also say what they might tweak by hand, such as timing on the timeline and positions in Setup mode.

## Rules that matter most

- Start from the bundled examples when they fit: `memory-block`, `array-insertion`, `locker-analogy`, `linked-list-insert`, and `procedural-modeling` for anything you have to model (machines, characters, props).
- Objects that enter later get an `appear` step; never fake it with opacity 0.
- Index above the value (block `label`), value inside, address below (`sublabel`). When values move, indices stay on fixed slot blocks.
- One accent color meaning per beat, always paired with a second signal (pointer, bracket, caption).
- The camera's look-at is `lookAt`; step `target` is always object ids.
- If you change the scene format itself (`src/engine/registry.ts`), run `npm run scene -- gen` to regenerate the schema and reference.

## Working on the app itself (MVP stage)

- **Write no tests for now, and spend no time on them.** CS Motion is being built as an MVP: when you add or change a feature (studio, storyboard, Blender pipeline, MCP tools), don't add or update `*.test.ts`/Playwright specs and don't run the test suite to prove the change. Check it with `npx tsc --noEmit` and by trying it in the running app (`npm run dev`) instead. Leave existing tests alone unless the user asks. This rule holds until the user says the MVP stage is over.
