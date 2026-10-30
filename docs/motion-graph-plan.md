**Motion graph — every scene as components on one clock**

Status: **Design, 29 October 2026, for the creator's review; status as of 30 October.** On the `motion-graph` branch (MG-17), the creator chose to build the agents before the editing. Built: phase 0 step 1 (SC01 with pixel parity). Of phase 2: the schema and validator, timing, the evaluator and flat path, the kit (`group`, `camera`, `text`, `media`, `tag`, `flow` with its arrowhead, `focus`, `placeholder`; tag, flow and focus resolve the nodes they point at), and the one engine facade for 2D: a take chosen to play is drawn from its graph wherever the video plays (src/mg/playback.ts). Of phase 3: ops checked as batches with undo and a log, hand clips as fixed points of the solver, retiming on the Motion graph workspace's timeline and on the Editor's (its Graph lane, and a Motion lane worked out from the clips), the Inspector's length, ease, params and description, and Layout drags on the stage. Of phase 4: the sequence agent, the component agent, the component check and specimen sheets, a chapter run, and the pilot (chapter "open", take `pilot`), not yet judged. In Objects, every component and every scene's nodes are drawn on their own and timed. In the Editor, the cut's edits and the Graph lane's retiming are one undo history (⌘Z). On the stage, Layout moves a node for the whole scene and Animate keys it at the playhead; the Editor's Transitions lane sets each graph scene's transition in and how long it runs. Not built: slots, thumbnails from graphs, phase 0's WebGL spike, phase 1, and phases 5–7. MG-18 decision 1 is taken: "Every Programming Language Explained" is the first video in the motion graph. Section IDs (MG-xx) are stable, so comments can refer to them. Like the other plans, it carries no time estimates; the build order is in MG-17.

It answers the five points of the request:

1. Agents write an abstract notation of components instead of JavaScript: MG-03, MG-06, MG-07.
2. One global clock, with every object connected to it: MG-08, MG-09.
3. WebGL for 3D transforms, and a VFX tab with shaders: MG-10, MG-11.
4. Voice sync (`docs/vo-sync-plan.md`) built into the timing: MG-08, MG-14.
5. One agent writes the graph, another writes each component's code in the selected look: MG-07, MG-13.

The main objective is retiming animations, cuts and transitions on the timeline without an agent. That is MG-12.

---

**MG-01 · Outcome and scope**

On the next video, the creator changes when anything happens on screen by dragging it on the timeline:

- An animation that ends too early gets its end dragged to the word where it should land.
- A card that comes in late is dropped onto its word.
- A cut gets a 0.4 s dissolve.

No model runs, no code is edited, and the frame updates at once.

What makes it possible:

- **A scene is a motion graph:** instances of components, a camera, and clips on a timeline. It is data. The sequence agent writes it. The timeline, the Inspector, the chat and the voice-sync solver edit it through the same operations.
- **Each look draws components:** one canvas function per kind of thing. The component agent writes it once, and every scene and video reuses it.
- **One clock:** the video's timeline. Every clip, ambient motion, effect and transition is evaluated from it.
- **A WebGL compositor** puts the components' pictures together. Layers can move in 3D under a camera and take shader effects, chosen in a VFX tab.
- **Voice sync is part of each clip's timing:** a clip is anchored to a word. It is no longer a table baked into code.

**Not in scope:**

- Real 3D models. Blender stays the way to make them.
- Converting V2. It keeps playing as it is (MG-14).
- A node-based compositor. Effect stacks come first.
- 9:16 re-layout. The structure allows it, but it is not planned here.
- Music sync.

---

**MG-02 · What exists today**

| Area | Today | Where |
|---|---|---|
| Drawing | A scene is `draw(c, s, d)` on a 1600 × 900 Canvas 2D. It is compiled per scene from the kit, then the style, then the scene's code (`animaticSource`). | `src/storyboard/animatic.ts` |
| What a scene's code does | It mostly calls the look's helpers at positions and feeds them 0..1 inputs from `seg` windows. SC01: `marketValueChart(c, chartX, CHART_Y, 1, { line: eio(seg(s, LINE_AT, LINE_AT + 1.2)), drop: seg(s, DROP_AT, DROP_AT + .7), … })`. Helpers take `o.in`, `o.from`/`o.state`/`o.k` and `o.t` (`HELPER_MOTION`). Every styled look defines `appear`, `vanish`, `focus`, `tag` and `flow` (`STYLE_CONTRACT`). | `animatic.ts`, `library/skills/canvas-video-code` |
| Size on V2 | The style has 277k characters, and 51 shared kits hold 795k more. Each drawing carries its kits inlined: 68 drawings, 11.3 MB in all, a median of 124k characters each. The board file is 161 MB. | the board's `looks2d` |
| Timing | Literal windows in code: about 1,270 `seg` calls in the scenes' own code (VS-02), 5,719 counting the inlined kits. 15 scenes play through a `RETIME` table. A visual clock maps voice time to drawing time; it holds before beats or slows evenly. | `src/storyboard/voice-timing.ts` |
| Continuity | A scene opens on the one before by calling its shared `sceneNN` at its end time, and the cut is checked by pixel diff. Ambient motion is offset by hand to match across a cut: scene 16's trams run on `t = s − 11.6`. | canvas-video-code §3 |
| Editor | Lanes: Scenes, Motion (frame differences sampled 4 times a second), Cues, Voice (waveform and words), Music, Effects. Snapping, ripple, an op stack and the Inspector. `doc.edit` holds the creator's intents, and `resolveProgram` turns them into one Program for the Editor, Review and the export. | `src/editor/` |
| Voice sync | Approved (VS-01–12). Steps 1–4 are built (`732766b`). The kit's `__sync` and `__warp` play any window found by its drawn `[a, b]` in a new window. `tools/look2d/events.ts` finds a drawing's events by running it. `src/storyboard/sync.ts` solves and bakes. Clips get exact words by forced alignment. The hand trial on SC01, SC27 and SC46 waits for the creator's OK. | `docs/vo-sync-plan.md`, `storyboards/sync/<board>.json` |
| Output | Canvas 2D in the page. The export renders frame by frame, encodes with WebCodecs, and the dev server muxes it. Agents' frames (`look_at`) are drawn headless. Wide city frames make 25–39k draw calls; playback stutters from about 20k. | `src/storyboard/export-video.ts`, `mcp/chat-server.ts` |
| Finish, transitions | `overlay(c, s)`, `grain()` and `texture()`. Transitions are drawn in `__frame`, over the previous scene's last frame. | `animatic.ts` |
| GPU | Three.js 0.186 is installed. `src/look-renderer` (the 4 October WebGL experiment) and the 2D animatic's "WebGL preview" exist. | `docs/webgl-look-renderer.md` |
| Earlier attempt | The scene graph (10–21 October) wrote scenes as JSON trees of primitives and expressions. It lost to canvas code on fidelity. | `docs/scene-graph.md`, `src/sg` |

What this design fixes:

1. **Timing lives in code literals.** Moving one animation is a code edit, by hand or by a model. A voice change goes through clocks that hold or slow.
2. **Nothing on screen has an identity the tools can use.** The Editor sees pixels: its Motion lane comes from frame differences, and comments anchor to areas of the frame.
3. **Continuity is manual.** It takes embedded copies, `sceneNN` calls at the end time, ambient offsets matched by hand, and pixel diffs.
4. **Code is copied, not referenced.** Kits are inlined into every drawing.
5. **Every frame redraws everything.** A wide city frame is 25–39k draw calls.
6. **3D is faked inside helpers** (`view3d`, `box3d`, `warp3d`), and effects are canvas fills.

---

**MG-03 · The core idea: data says what and when, code says how it looks**

<!-- diagram: boundary -->
```text
DATA: the motion graph. Written by the sequence agent, the timeline, the Inspector, the chat, the solver.
  sequence ── instances (type, params, state, transform) ── clips (verb, target, start, length, ease)
           ── camera ── transition ── effects
━━━━━━━━━━━━━━ the component interface: params · states · channels · anchors · size ━━━━━━━━━━━━━━
CODE: component implementations. Written by the component agent, one per look.
  draw(c, p, ch, x) in Canvas 2D, in the look's palette, line, type and texture
```

In V2's terms, the interface is the line between a helper (`marketValueChart`, in shared code) and the `draw(c, s, d)` body that calls it. Below the line is the code V2 already has. Above it are the call sites, the positions, the `seg` windows and the camera keys, and those become data.

**Why this is not the scene graph again.** The scene graph lost because it described the drawing itself.

| Scene graph (`src/sg`, 10–21 October) | Motion graph |
|---|---|
| Drawing as JSON primitives (`rect`, `poly`, `line`, `box`) and a small expression language. | Never describes a drawing. Its leaves are components, and canvas code draws them. |
| Each look's helpers were converted into prefabs and checked against the originals. | The helpers are the components. A look's code stays the look's code. |
| It capped what a scene could draw. | A scene can show anything a component can draw. A one-off is a component of that scene alone. |
| Motion as expressions (`"eout(seg(p,0.85,1))"`). | Typed clips (enter, state, drive, keys) and typed relations. There is no expression language. |

**The proof comes first** (MG-17, phase 0). SC01 is rebuilt as a motion graph, with its own helpers wrapped as components and nothing changed inside them. It must draw the same pixels as today's drawing at every sampled frame, because the same canvas code draws it.

---

**MG-04 · Where the ideas come from**

| From | The idea | Here |
|---|---|---|
| After Effects | Compositions and precomps. Layers with a 3D switch, under a camera. Keyframes and the graph editor. Markers. Adjustment layers and per-layer effect stacks. Essential Graphics, where a comp exposes chosen properties as a template. Parenting and nulls. | Sequences and groups (MG-06). 2.5D layers and the camera (MG-10). Keys clips. Words as markers (MG-08). VFX (MG-11). The component interface (MG-07). |
| Blender | RNA: every property is typed, ranged and addressable by a data path. F-curves. NLA strips: actions moved, scaled and repeated as strips. Drivers. The dependency graph. Operators shared by the UI and Python. Library overrides. | Schemas that drive the Inspector, validation and the agents' cards. Clips as strips that stretch. Relations. The evaluation order (MG-09). Ops shared by the timeline, the chat and agents (MG-12). |
| Figma | Components, instances, variants and component properties. Overrides that survive an update to the main component. Smart Animate, which matches layers by name between frames. Multiplayer edits that merge per property, with the server deciding. Plugins on the same document API. Tiled, cached rendering. | Component definitions and instances (MG-07). States. Instances carried across a cut by id (MG-08). Per-property merging of ops, hand over model (MG-12). Surface caching and level of detail (MG-10). |
| Final Cut Pro | The magnetic timeline: a primary storyline, with connected clips that move with the point they are attached to. | The voice is the primary storyline, and clips attach to its words (MG-08). |
| Theatre.js | Code declares objects and the props that can animate. A studio edits their keyframes, which are saved as JSON apart from the code. | Component code declares channels. The timeline edits clips, which are data. |
| Motion Canvas | Time events: the code waits for a named event, and the event's time is dragged on the editor's timeline under the audio waveform. | The drag-to-word interaction (MG-12). |
| Remotion | Frame-pure rendering. `Sequence`, `Series` and `TransitionSeries`. Springs, which the kit already borrowed. | `evaluate(t)` is pure. Transitions between sequences (MG-11). |
| Unreal Sequencer, Unity Timeline | Tracks bound to objects. Possessables carried across shots. A camera cuts track. Event markers. | Carried instances, the camera lane, markers. |
| Lottie (a warning) | After Effects exported as JSON shapes and keyframes. | This is the cap the scene graph hit: JSON at the level of primitives. It is not the model here. |

**Design patterns**

- **Bridge.** Component types and look implementations vary independently. The sequence agent picks `value-chart`; Prompt Paper and Blueprint each draw it their own way.
- **Prototype and flyweight.** One definition, many instances, each with its own params.
- **Composite.** Instances form a tree. Groups move several things as one, and slots host children: a window hosts a chat, a card hosts a chart.
- **Command, with undo.** Every change is an op, whoever makes it. That gives undo, redo and history, and one door for agents and the creator alike.
- **A pure function of time.** `evaluate(sequence, t)` returns the frame's state, so seeking is the same as playing and the preview is the same as the export.
- **Dependency graph.** Parents, attachments and camera follows are evaluated in order, as in Blender's depsgraph.
- **Constraint solving.** Clip times come from anchors and relations. This is the VO-sync solver, generalised.
- **Dirty flags and memoisation.** A component's picture is redrawn only when the hash of its inputs changes.
- **Render graph.** Effects are passes over textures.
- **Registry with schemas.** Components and effects register typed interfaces, as Blender's RNA does. One schema validates ops, builds the Inspector and writes the agent's card.
- **Adapter.** A legacy `draw(c, s, d)` scene plays as one component.
- **Facade.** One engine API serves every player: the Animatic, Review, the Editor, the export and agents' frames.
- **Strategy.** Eases, the look's verbs and the renderers (flat or GL) can be swapped.

---

**MG-05 · The architecture at a glance**

<!-- diagram: overview -->
```mermaid
flowchart TB
  subgraph AUTH["Authors"]
    direction LR
    SA["Sequence agent"]
    CA["Component agent"]
    TI["Timing: align, anchor, solve"]
    VA["VFX agent"]
    CR["Creator: timeline, canvas, Inspector"]
    CH["Chat"]
  end
  AUTH --> OPS["Ops: checked against the schemas, undoable, logged, marked hand or model"]
  OPS --> DOCS
  subgraph DOCS["Documents"]
    direction LR
    BD["Board: scenes, narration, voice, edit"]
    MG["Motion graph: one sequence per scene"]
    LB["Libraries: component definitions, each look's code, effects"]
  end
  DOCS --> TM["Time: one clock, then sequence, clip and channel; the solver turns intents into windows"]
  TM --> EV["evaluate(t) gives the FrameState: layers, transforms, channels, effects"]
  EV --> SF["Surfaces: each component drawn in Canvas 2D, only when its inputs change"]
  SF --> GL["WebGL compositor: 2.5D layers, camera, effects, transitions, look finish"]
  GL --> OUT["Preview, export, frames for agents and checks"]
  BD --> AU["Program, ProgramPlayer and mixdown, as today"]
  AU -. "its clock drives the picture while playing" .-> TM
```

From the top:

1. **Authors** never write the document directly. They send ops.
2. **Ops** are checked against the schemas, applied, logged and undoable.
3. **Documents:** the board as today, a motion graph per scene, and the libraries.
4. **Time** resolves each clip's intent (a word, another clip, or seconds) to a window on the one clock.
5. **Evaluation** turns a moment on the clock into the frame's state. It draws nothing.
6. **Surfaces** are drawn by component code, and only when their inputs change.
7. **The compositor** places them in 2D or 3D under the camera, then runs effects and transitions.
8. **Audio** is the Editor's Program, unchanged. While the video plays, the audio's clock drives the picture.

---

**MG-06 · The document**

```text
Board (exists)
 ├─ scenes[]   narration parts, beats, voice timing                     exists
 ├─ edit       the creator's audio intents (ED-04)                      exists
 └─ look  ──→  components (definitions + this look's code), effects     new, kept with the look
Beside it, as voice sync keeps storyboards/sync/<board>.json:
 storyboards/motion/<board>.json  { version: 1, sequences: { [scene id]: Sequence } }   new
```

<!-- diagram: model -->
```mermaid
classDiagram
  direction LR
  class Sequence {
    scene
    carry
    transition
    effects
  }
  class Instance {
    id
    type
    params
    state
    at
    space
    parent
  }
  class Clip {
    id
    target
    verb
    channel
    start
    length
    ease
    moment
    by
  }
  class ComponentDef {
    type
    about
    size
    params
    states
    channels
    anchors
  }
  class ComponentCode {
    look
    version
    draw()
    anchors()
  }
  class Word {
    part
    index
    said
  }
  Sequence "1" *-- "many" Instance
  Sequence "1" *-- "many" Clip
  Clip --> Instance : target
  Clip ..> Word : anchored to
  Instance --> ComponentDef : type
  ComponentDef "1" <-- "one per look" ComponentCode
```

```ts
interface Sequence {
  scene: string;                   // the storyboard scene it pictures
  carry?: Carry;                   // what continues from the sequence before (MG-08)
  instances: Instance[];           // everything on screen, a tree through parent and slot
  clips: Clip[];                   // everything that happens, on the sequence's time
  transition?: TransitionUse;      // how it comes in (MG-11)
  effects?: EffectUse[];           // adjustment effects over the frame (MG-11)
}

interface Instance {
  id: string;                      // stable within the board: "chart", "share", "site"
  type: string;                    // a component type ("value-chart"), or "local:crash-to-chip" for a one-off
  params?: Record<string, Value>;  // static props: text, numbers, asset ids, colour roles, choices
  state?: string;                  // the state it rests in
  at: Transform;                   // its place when the sequence starts
  space?: 'world' | 'screen';      // world: under the camera (default); screen: fixed to the frame
  parent?: string; slot?: string;  // inside another instance, or in one of its slots
  layer?: number;                  // order among its siblings
  effects?: EffectUse[];           // its own effects: glow, blur, shadow
  means?: string;                  // what it stands for in the explanation
}

interface Transform {
  x: number; y: number;            // frame px at the reference camera
  sc?: number; rot?: number; a?: number;
  z?: number; rx?: number; ry?: number;   // a 3D layer (MG-10)
  pivot?: [number, number];
}

type Verb =
  | 'enter' | 'exit'               // drive `in` up or down, with the look's ease and pace
  | 'state'                        // from one state to another (drives `k`)
  | 'drive'                        // one of the component's own channels ("drop", "line"), from → to
  | 'keys'                         // keyframes on a property: "at.x", "view", "fx.glow.strength"
  | 'emphasize'                    // the look's focus on it (the kit's `focus`, MG-07)
  | 'ambient';                     // its ambient time: hold, run or speed

interface Clip {
  id: string;
  target: string;                  // an instance id, or "camera"
  verb: Verb;
  channel?: string;                // for drive and keys
  from?: Value; to?: Value;        // drive: 0 → 1 by default; state: states. `from` left out: the value at the clip's start
  keys?: [number, Value, Ease?][]; // keys at fractions of the clip's length, so stretching keeps their shape
  start: TimeRef;                  // when it starts: the intent
  length?: number | TimeRef;       // seconds, or an end on a word; left out, the look's pace for the verb
  ease?: Ease;                     // a name ("eio", "bout", "spring:snappy") or a bezier; left out, the look's
  moment?: string;                 // clips that move and stretch together (VS-04's moments)
  by: 'hand' | 'model';            // who set its timing; the solver never moves a hand clip
  beat?: number;                   // the plan beat it pictures
  sfx?: string[];                  // sound effects that start with it, and so move with it
}

type TimeRef =
  | { part: string; word: number; said: string; edge?: 'start' | 'end'; lead?: number } // a word (VS-05)
  | { after: string; gap?: number }       // after another clip ends
  | { with: string; offset?: number }     // with another clip's start
  | { at: number };                       // seconds into the sequence
```

**Intent, not output** (ED-04 applied to the picture). The graph stores what was decided: a word, a relation, a length. The windows the solver works out are derived. They are recomputed whenever a clip, the voice or the edit changes, and cached by the hash of those inputs. They are never saved as if they were the intent.

**A channel's value** at a time comes from the clips that drive it, taken in start order:

- Before the first clip, the channel has that clip's `from`.
- Inside a clip, it is the eased value between `from` and `to`.
- After a clip, it holds `to` until the next clip starts.
- A clip whose `from` is left out starts from wherever the channel is, so nothing jumps.
- `in` is 1 when no clip enters the instance, as helpers default today, and 0 before an `enter`.

**SC01's opening as data.** The times and words are the drawing's own; the numbers are the code's.

```json
{
  "scene": "nvidia-drop",
  "instances": [
    { "id": "chart", "type": "value-chart", "at": { "x": 800, "y": 400 },
      "params": { "amount": "−$590B", "date": "27 Jan 2025", "logo": "nvidia-logo" }, "means": "Nvidia's market value" },
    { "id": "share", "type": "market-share-card", "at": { "x": 1300, "y": 400 } },
    { "id": "site", "type": "territory", "at": { "x": 1460, "y": 860 }, "params": { "kind": "blank" } }
  ],
  "clips": [
    { "id": "pick", "target": "chart", "verb": "drive", "channel": "pick", "start": { "at": 0.5 }, "length": 0.4, "ease": "eout", "by": "model" },
    { "id": "line", "target": "chart", "verb": "drive", "channel": "line", "start": { "part": "ppjf0z3", "word": 6, "said": "line", "lead": 0.15 }, "length": 1.2, "ease": "eio", "by": "model" },
    { "id": "drop", "target": "chart", "verb": "drive", "channel": "drop", "start": { "part": "ppjf0z3", "word": 12, "said": "snapped.", "lead": 0.15 }, "length": 0.7, "moment": "the-drop", "by": "model" },
    { "id": "after", "target": "chart", "verb": "drive", "channel": "after", "start": { "after": "drop" }, "length": 0.5, "moment": "the-drop", "by": "model" },
    { "id": "slide", "target": "chart", "verb": "keys", "channel": "at.x", "keys": [[0, 800], [1, 580, "eio"]], "start": { "at": 11.0 }, "length": 1, "by": "model" },
    { "id": "share-in", "target": "share", "verb": "enter", "start": { "with": "slide", "offset": 0.3 }, "length": 0.6, "by": "model" },
    { "id": "pull-back", "target": "camera", "verb": "keys", "channel": "view", "keys": [[0, [800, 450, 1]], [1, [840, 542, 0.8], "eio"]], "start": { "at": 15.0 }, "length": 1.1, "by": "model" }
  ]
}
```

---

**MG-07 · Components**

A component has two halves: its definition, which is the vocabulary and the same in every look, and its code, which is written once per look.

```ts
interface ComponentDef {
  type: string;                          // "value-chart"
  about: string;                         // "A company's market value falling in a day"
  size: [number, number];                // its box at sc 1, in frame px: [960, 540]
  params: Record<string, ParamSpec>;     // { amount: { kind: 'text', default: '−$590B' }, logo: { kind: 'asset' }, … }
  states?: string[];                     // the states it rests in or changes between
  channels: Record<string, ChannelSpec>; // in, k, t, and its own: pick, line, drop, after, gap, pill, foot
  anchors?: string[];                    // points others attach to: "peak", "low", "pill"
  slots?: string[];                      // where children go: a window's "screen", a card's "body"
  view?: 'placed' | 'own';               // who applies the camera (below)
}
interface ChannelSpec { kind: 'progress' | 'number' | 'seconds'; default: number; about: string }
```

```js
// value-chart in Prompt Paper: today's marketValueChart body, its inputs named.
// p: params. ch: the channels now ({ in, pick, line, drop, … }). x: { P, LOOK, t, asset(id), slot(name), lod }
export function draw(c, p, ch, x) {
  card(c, 0, 0, 960, 540, { in: ch.in, draw: (c, w, h) => { /* … as drawn today … */ } });
}
// Optional, pure, draws nothing: the points others attach to, in its own px.
export const anchors = (p, ch) => ({ peak: [215, -64], pill: [298, 0] });
```

**The contract.** It is checked whenever a component's code is saved.

1. **Pure.** The same params, state and channels draw the same pixels. The code never reads the sequence's time, `Date`, `Math.random` or globals. For noise it uses `hash()`.
2. **Every timed motion is a channel.** A component never runs its own windows on scene seconds, because then the timeline could not see or move them. Motion it owns runs on `x.t`, the ambient seconds the clock gives it.
3. **0 and 1 are rest states.** At `in = 0` nothing is drawn, and at 1 the thing is whole. Each of its own channels draws "before" at 0 and "after" at 1.
4. **It draws in its own box,** centred on its origin, at sc 1 in frame px. It declares any overflow, such as a shadow or a glow.
5. **The look's standards apply:** P, LOOK, and the style's standard objects (`winDots`, `appTitle`, `chip`). The canvas-video-code rules carry over.

**The component check** draws a specimen sheet: every state, and every channel at 0, ½ and 1. The component agent and the creator look at that sheet, as the Objects page shows groups today. The check also:

- draws each specimen twice and compares the pixels, to prove purity;
- draws it again on a different clock with the channels held, to prove it does not read time;
- times each draw and flags slow components for caching or level of detail.

**Where components live**, as in Figma's libraries:

- **Kit** (every look, provided by the engine): `text`, `media` (a picture or a clip, for real logos and footage), `tag`, `flow`, `focus`, `arrow`, `group`, `camera`, `placeholder`.
- **Look:** the look's own vocabulary, such as Prompt Paper's card, chip, app window, phone, engine card, token block and city.
- **Board:** what this video needs (`value-chart`, `china-map`).
- **Local:** a one-off inside one sequence (`local:crash-to-chip`). It follows the same contract, but no other scene can use it until it is promoted.

A thing moves up a tier when a second scene or video needs it. A scene cannot paste drawing code, only place instances, so copies that drift apart cannot happen. Today the objects scan exists to find them after the fact.

**Versions.** A component's code has versions, keyed by hash. Instances follow the newest version unless a sequence pins one. Caches key on the version.

**Restyling** a video means writing the same components in another look. The graph does not change. Any component the new look lacks is listed, and the component agent writes it.

**Slots and groups.** A component can host children in named slots: an app window's `screen` hosts a chat thread. The child is drawn into the slot's rectangle and clip. The kit's `group` is a plain container with a transform, for moving several instances as one, like a null with children in After Effects.

**Things that point at other things.** `tag` attaches to another instance's anchor (`params.to = "chart.peak"`). `flow` runs from one anchor to another. `focus` frames an instance's bounds. Each follows its target because evaluation resolves the target first (MG-09).

**Who applies the camera** (`view`):

- **`placed`** (the default): the component draws in its own space, and the compositor places it under the camera. A pan or a zoom moves its picture without redrawing it.
- **`own`**: the component draws a world under the camera itself. The city, a map and a stage with faked 3D work this way. It is given the camera, fills the frame, and redraws when the camera moves. It reports its anchors in frame px under that camera, so pins, tags and cards can stand on its places, as V2 places things on the city today.

---

**MG-08 · Time: one clock**

<!-- diagram: time -->
```mermaid
flowchart LR
  PC["Program clock: video seconds"] --> ST["Sequence time: t minus the scene's start"]
  ST --> WN["Clip window: solved start and end"]
  WN --> CV["Channel value: eased, 0 to 1"]
  CV --> DR["The component draws"]
  PC --> AM["Ambient time x.t: the program clock itself"]
  AM --> DR
  WD["Aligned words, VS-03"] --> SO["Solver, VS-07 generalised"]
  IN["Clip intents: a word, after, with, seconds"] --> SO
  HD["Hand clips: fixed points"] --> SO
  SO --> WN
```

**The clock.**

- There is one clock for the video: seconds on the Program's timeline, which `resolveProgram` already lays out.
- While the video plays, the audio scheduler's clock is the master, as `ProgramPlayer` already is. Scrubbing and the export set the clock directly.
- **Sequence time** is program time minus the sequence's start. A sequence has no visual clock. Its timing is solved from the voice, not mapped onto it, as VS-07 already decided for synced scenes.
- **Ambient time** (`x.t`) is the program time itself by default. Ambient motion never jumps at a cut: trams, pulses and flowing packets carry across with no offsets to match. An `ambient` clip can hold it still, change its speed or give it a local origin.
- Any time can be evaluated. The preview runs at the display's rate and the export at its fps. Times are stored to the millisecond, as now.

**From intent to window.**

- A clip's start is a `TimeRef`: a word (less a lead), after or with another clip, or seconds. Its length is seconds, or an end on a word.
- The solver is VS-07's, generalised:
  1. It resolves relations in order. Clips form a directed acyclic graph, and the validator rejects cycles.
  2. It places anchored moments on their words and keeps the drawing's order (the weighted longest increasing subsequence).
  3. It fits lengths within 0.6–1.6× inside each moment.
  4. When a still stretch over 1 s remains, it cuts voice pauses through condense, never below the floors. When a moment cannot fit even at 0.6×, it first drops the weaker anchor, and only then makes the voice wait.
- **Hand clips are fixed points.** The solver fits the model's clips around them and never moves them.
- The page solves at once for the preview, as the Editor's condense draws its ghost. The saved sequence carries intents only.

**The magnetic timeline** (Final Cut Pro's idea). The voice is the primary storyline, and the clips anchored to its words are connected clips:

- When the voice is spoken again, a sentence is reworded or a pause is edited, the words move, the clips follow, and the solver fits them again.
- A reworded sentence finds each anchor's word again by `said`, as VS-08 says.
- An anchor that cannot find its word keeps its last solved time and is listed as lost.

<!-- diagram: magnetic -->
```text
voice    … a  single  line  on  the  US  stock  market  snapped.
                       │                                  │
clips                 [line ━━━━━━━━━━]                  [drop ━━][after ━]
                       word 6 − 0.15 s                    word 12 − 0.15 s

spoken again, slower: the words move and the clips go with them
voice    … a   single   line   on   the   US   stock   market   snapped.
                         │                                         │
clips                   [line ━━━━━━━━━━━━]                       [drop ━━][after ━]
```

**Moments.** Clips that share a `moment` move together and stretch together about the moment's start (VS-07 step 4). On the timeline a moment is one bar with its clips inside, like an NLA strip.

**Across a cut: carried instances.**

```ts
interface Carry { from: string; ids: string[]; camera?: boolean }   // from: the sequence before
```

- A carried instance continues. Its params, state, transform and channels at the end of the sequence before are where it starts here. What is carried is the same at the cut by construction, with no `sceneNN` at the end time. The pixel diff stays, but only as a guard.
- The camera is carried unless the sequence comes in on a cut.
- A `morph` transition (Figma's Smart Animate) moves carried instances from their end state to their place in the new sequence over the transition's length.
- A clip belongs to its sequence. A carried instance's clips can be dragged into the next sequence.

**Rules the validator enforces.** A clip's target must exist. A clip on a channel the component does not declare is an error. Two clips on one channel overlap only if the later one starts from the channel's value (`from` left out). A clip past the sequence's end is reported.

---

**MG-09 · Evaluation: a pure function of time**

```ts
function evaluate(seq: Sequence, t: number, env: Env): FrameState;

interface FrameState { t: number; camera: CameraState; layers: LayerState[] }   // layers in draw order
interface LayerState {
  id: string;
  code: string;                         // "value-chart@3f9a" in the board's look
  params: Record<string, Value>; state?: string;
  ch: Record<string, number>;           // every channel's value at t
  world: number[];                      // its resolved transform: parents, then the camera for world space
  a: number; space: 'world' | 'screen' | '3d';
  effects: { effect: string; params: Record<string, number> }[];
  key: string;                          // hash of everything its picture depends on
  bounds: [number, number, number, number];   // in frame px: for picking, comments, framing
}
```

The steps:

1. **Alive:** the instances that exist at t, from the carry, their first clip and their last exit.
2. **Channels:** values from the solved clips, sampled from a cached piecewise function per clip.
3. **Dependencies,** in topological order: parents before children, anchors (each component's `anchors(p, ch)`) before what attaches to them (`tag`, `flow`, `focus`), and camera targets before the camera that follows them. The validator rejects cycles.
4. **Camera:** its keys give its state. World instances go under it; screen instances do not.
5. **Effects:** their parameters at t.
6. **Keys** for the cache.

**Why it matters.**

- `evaluate` keeps no state between calls, so seeking is playing, and the export is the preview.
- It draws nothing, so it costs microseconds per instance and can run in a worker.
- The FrameState is also what the timeline's Motion lane, the still-stretch check ("paused animation should never pause"), picking on the canvas and comments read. A new scene needs no frame differencing.

---

**MG-10 · Rendering: surfaces, then a WebGL composite**

<!-- diagram: render -->
```mermaid
flowchart LR
  FS["FrameState"] --> KC{"Has the layer's key changed?"}
  KC -- "yes" --> RD["Redraw its surface: component code, Canvas 2D"]
  KC -- "no" --> RU["Reuse the cached surface"]
  RD --> TX["Texture"]
  RU --> TX
  TX --> LE["Layer effects"]
  LE --> PL["Placed in 2D or 3D under the camera"]
  PL --> CO["Composite: order, blend, mattes"]
  CO --> AD["Adjustment effects"]
  AD --> TR["Transition with the sequence before"]
  TR --> FI["Look finish: grain, paper, vignette"]
  FI --> OUT["Preview, export, frames"]
  FS -. "no GPU, or a check" .-> FL["Flat path: every surface drawn into one Canvas 2D"]
```

**Surfaces.**

- A layer whose key changed is redrawn by its component's code into its own `OffscreenCanvas`, at its render scale: the frame's scale × the camera's zoom × the device ratio. The scale is rounded up to a step (1, 1.5, 2, 3, 4), so a slow zoom does not redraw every frame and the picture stays sharp.
- A layer whose key has not changed is not redrawn. That is most layers on most frames: a card that has entered stays still until its next clip. Today every frame redraws everything.
- Big components, like the city, draw in tiles with levels of detail, as Figma does. Only the tiles under the camera are drawn, at its scale. The open "city-wide level of detail" job becomes something the component does with `x.lod`.
- A group can be flattened into one surface, with its children drawn into it, or kept as separate layers. It has to stay separate when its children sit at different depths or take their own effects.
- Text stays canvas text inside components, with the same fonts and the same rasterisation. Zooming in redraws it at the next scale step, so it stays sharp. `docs/webgl-look-renderer.md` §4 warned that SDF text changes glyphs.

**The composite** (WebGL2).

- Each surface is a texture on a quad.
- **At the reference camera, a world layer at sc 1 lands on exact frame pixels:** an orthographic camera at one unit per frame px, as `docs/webgl-look-renderer.md` §7.1 fixed. A flat scene therefore composites to the same pixels as drawing straight into one canvas, and a test checks it.
- **2.5D:** a layer with `z`, `rx` or `ry` is a plane in 3D. The camera is perspective (with a field of view) or orthographic, with a position, a target and a roll. Layers at different depths give parallax under a moving camera. Layers sort by depth, then by their order. These are After Effects' 3D layers.
- **Blending:** premultiplied alpha, with Canvas's `source-over` as the default. Multiply, screen and overlay per layer. A layer can be the alpha matte of the layer above it, like an After Effects track matte.
- **Colour:** sRGB values pass through untouched, with no tone mapping and no colour management, so flat layers match Canvas 2D. The October WebGL experiment learned this (`docs/webgl-look-renderer.md` §4).
- **Library:** Three.js 0.186, already installed, as the GL layer. It gives cameras, render targets and shader materials now, and geometry for GL components later (phase 7). It is set up for pixel parity: colour management off, no tone mapping, exact pixel placement. Phase 0 makes the final choice, with raw WebGL2 as the alternative. WebGPU stays a later backend; the pass graph keeps effects swappable.

**What WebGL does and does not make easy.** Cards that tilt, screens that turn, parallax, and camera moves round flat layers all become a few keys. The faked 3D inside a component, like the city's buildings, stays canvas projection until it is rebuilt as a GL component with real geometry (phase 7).

**Where it renders.**

- **Preview:** in real time. While scrubbing, surfaces are drafted at a lower scale and refined when the playhead rests.
- **Export:** the same evaluator and compositor, at full scale, frame by frame into WebCodecs. `export-video.ts`'s encoder and mux are unchanged, because they take a canvas.
- **Frames for agents and checks** (`look_at`, still checks, the object trace, the cut check): the same page, headless.
- **The flat path** draws every surface straight into one Canvas 2D with 2D transforms. It skips 3D layers and shader effects, and lists what it skipped. It is the reference for the parity tests, and the fallback where there is no GPU.

**Budgets,** shown in the Dev monitor: surfaces redrawn per frame, draw calls per surface, texture memory, and composite time. The 20k draw-call stutter line becomes a budget per surface, and a still surface costs nothing per frame. Measured on this Mac and on the M1 Air builds.

**Legacy scenes** are one full-frame surface, drawn by `draw(c, s, d)` every frame as now and composited like any layer. V2 plays unchanged, and can still take effects and transitions.

---

**MG-11 · VFX: effects, transitions and the look's finish**

Effects live in a library, one folder each: `library/effects/<id>/effect.json` and `shader.frag`.

```json
{
  "id": "glow", "kind": "layer", "about": "A soft halo in the layer's own colours",
  "params": {
    "radius": { "kind": "number", "min": 0, "max": 80, "default": 18, "unit": "px" },
    "strength": { "kind": "number", "min": 0, "max": 2, "default": 0.6 }
  },
  "passes": ["blur-x", "blur-y", "add"], "cost": "medium"
}
```

The shader is GLSL ES 3.0 with a fixed header (`uSrc`, `uSize`, `uTime`, `uProgress`), and its params become uniforms.

**Kinds of effect.**

- **Layer effects,** on one instance's surface: blur, glow, drop shadow, outline, chromatic shift, wobble, dissolve by noise, posterise.
- **Adjustment effects,** on everything below them over a stretch of time, like an After Effects adjustment layer: grade or LUT, vignette, grain, halftone, bloom, lens distortion, light leak, and depth of field from the layers' depth.
- **Transitions,** with two inputs (the sequence before and this one) and a progress: cut, dissolve, wipe, iris, clock, slide, whip (with a directional blur), punch, morph (carried instances, MG-08), and new shader transitions such as an ink bleed or a noise dissolve.
- **Generators,** which draw from nothing (particles, light rays, noise fields), are GL components and come later.

**Cuts on the timeline.**

- A transition is an item on the Transitions lane, with its type and length. Drag its edges to change the length. Pick its type in the Inspector.
- The picture's cut can lead or lag the voice's scene boundary (a J or L cut) by dragging the transition.
- While a transition plays, the sequence before either holds its last frame, as V2 does today, or plays on (`overlap: 'hold' | 'play'`).

**The look's finish.** `overlay` and `grain` become the look's default adjustment stack (paper grain, vignette), run on the GPU every frame at little cost. A sequence can switch it off or change its parameters.

**Animated.** Any effect parameter can be keyed on the timeline: a clip on `chart`, channel `fx.glow.strength`. Effects that change with time read the clock (`uTime` is program time).

**The VFX tab.**

- It shows the library, with live previews on the selected layer at the playhead.
- Drag an effect onto a layer, or onto the Adjustment lane.
- Its parameters show in the Inspector.
- Presets (named sets of parameters) are kept per look.

**Who writes effects.** Agents pick presets and parameters; they do not write a shader per scene (ROADMAP §31). When the library lacks an effect, the VFX agent writes it into the library, and it is checked before any scene may use it:

- it compiles on WebGL2;
- it runs within its cost class on a 1600 × 900 frame;
- it renders a specimen sheet across its parameters;
- the creator accepts it.

**The order in a frame:** surface → layer effects, in stack order → placement in 3D → composite → adjustment effects, in lane order → transition → look finish → output.

---

**MG-12 · Editing: ops, the timeline, the canvas**

**Every change is an op**, from whoever makes it:

```ts
type Op =
  | { op: 'add'; seq: string; instance: Instance }
  | { op: 'remove'; seq: string; id: string }
  | { op: 'set'; seq: string; path: string; value: Value }   // "instances.chart.params.amount", "clips.drop.length"
  | { op: 'clip'; seq: string; clip: Clip }                  // add or replace
  | { op: 'unclip'; seq: string; id: string }
  | { op: 'carry'; seq: string; carry: Carry }
  | { op: 'code'; look: string; type: string; code: string }; // a component's code, as a new version
```

- **Checked** against the schemas before it applies. A rejected op comes back with the JSON path and the reason, as the mock plan's check does.
- **Undoable:** each op has an inverse, and a batch is one undo step. The Editor already debounces its op stack into a patch. Ops are kept in the revision log, so History shows who changed what.
- **Provenance:** every timed thing says `by`, and hand beats model, as VS-06 rules. A model's op on a value set by hand is refused, unless the creator asks for "back to the model's".
- **Merging:** the server applies ops in order. Edits merge per property, as in Figma: the last writer of a property wins, and edits to different properties never conflict. Pages are sent the changed sequence, not the 161 MB board (the lesson of the board save bursts).

**The timeline** extends the Editor (ED-08). It is one timeline, not a second one.

<!-- diagram: timeline -->
```text
┌ toolbar   [Select|Blade|Range]   Snap ◉   Words ◉   Ripple ◉    zoom ━━●━━   [Fit]                 ┐
├ ruler       0:00        0:02        0:04        0:06        0:08        0:10       0:12           ┤
├ Scenes      [01 The 590 billion dollar day ......................................................][02 ┤
├ Transitions                                                                               ⟨dissolve 0.4⟩┤
├ Camera      ◆─────────────────────────────────────────────────────────◆━━━━◆                     ┤
├ ▾ chart     [pick]   [line ━━━━━━━━]  [the-drop: drop ━━ after ━]                [slide ━━━]      ┤
│     channels  pick ▬   line ▬▬▬▬▬     drop ▬▬  after ▬                            at.x ◆━━◆        │
├ ▸ share                                                                            [enter ━━]     ┤
├ ▸ site                                                                                   [enter]  ┤
├ Adjustment  [paper grain ........................................................................] ┤
├ Cues        ◆ the calendar picks      ◆ the line snaps            ◆ the gap is bracketed         ┤
├ Voice       ▁▃▅▇▅▃ On January 27th, 2025, a single line on the US stock market snapped. ▂▅▇     ┤
└ Music · Effects (as today)                                                                        ┘
```

- **Object lanes:** one per instance, in the outliner's order. Folded, a lane shows its clips. Unfolded, it shows its channels with keys as diamonds, like After Effects' twirl-down.
- **Drag a clip** to move it. It snaps to word starts (less the lead), clip edges, cues and the playhead.
  - Dropped on a word, its start becomes that word, set by hand.
  - Dropped between words, it stays tied to the nearest word at the offset it was dragged to, so it still follows the voice when the voice is spoken again.
  - With ⌥ held, it drags to free seconds.
- **Drag an edge** to change the length. The end snaps to words too. On a moment, the whole moment stretches, each clip scaled about the moment's start.
- **Ripple** (on by default): clips tied by `after` or `with` move along. With it off, only the dragged clip moves.
- **Double-click a clip** for its ease: the look's eases or a custom bezier. A graph editor comes later.
- **Each anchored clip** draws a thin line from its start to its word under the waveform. These are VS-09's tags, on the timeline.
- **The Motion lane** for new scenes is worked out from the clips and the ambient motion, not from frame differences. Still stretches are exact, and one over 1 s is marked.
- **Cuts:** drag a scene's edge to change its length (condense, as today), or a transition's edges to change its length.

**The canvas.**

- A click selects the instance under the cursor, from the FrameState's bounds, refined by the draw trace. The outliner shows the tree. A double-click enters a group or a slot.
- Gizmos move, scale and rotate. **The mode is always shown**, which `docs/3d-editor-review.md` found missing in the old 3D editor:
  - **Layout** changes the instance's place for the whole sequence.
  - **Animate** adds or changes a key at the playhead.
- The Inspector shows the selection's params (built from the schema), state, transform and effects, and the selected clip's timing: its start (word, relation or seconds), length, ease, moment and `by`.
- **A typo in a label is a param edit,** not a code edit.

**One drag, start to finish:**

<!-- diagram: edit -->
```mermaid
sequenceDiagram
  actor C as Creator
  participant TL as Timeline
  participant API as Board API
  participant SV as Solver
  participant EN as Engine
  C->>TL: drags the end of drop onto the word snapped
  TL->>SV: solves at once for the preview, hand clips fixed
  SV-->>EN: new windows
  EN->>EN: evaluate at the playhead, only the chart's key changed
  EN-->>C: the chart's surface redrawn and the frame composited
  TL->>API: op set clips.drop.length to word 12 end, by hand
  API->>API: check against the schema, apply, log
  API-->>TL: the saved sequence
```

---

**MG-13 · Agents: who writes what**

| Agent | Reads | Writes | Never sees |
|---|---|---|---|
| Planner (exists) | The brief and the sources | Scenes, narration, beats, visuals | Code |
| **Sequence agent** | The scene's plan (its narration with every word numbered, beats, visuals, the chapter's theme); the vocabulary as cards; the look's RECIPE; what the sequence before carries | The sequence: instances, layout, camera, clips anchored to words, transition, effect presets. One JSON, checked, and sent back once with what was wrong. Plus component requests for what the vocabulary lacks. | Drawing code, and the 277k style |
| **Component agent** | One component request (about, params, channels, anchors, size, reference pictures); the look's style and recipe; two or three similar components in the look | The component's code. It renders the specimen sheet, looks at it and revises. | The graph, the narration |
| Timing | Aligned words (VS-03) and the clips | Solved windows (no model). Anchors for legacy scenes only (VS-06), since the sequence agent anchors new scenes itself. | Code |
| VFX agent | The sequence, the look's finish, the effect library | Effect uses and their parameters. A new effect, on request, through the library (MG-11). | |
| Reviewers, chat | Frames (`look_at`), the sequence as an outline, comments | Ops when the change is what or when; a component's code when it is how it looks | |

A vocabulary card, as the sequence agent sees it:

```text
value-chart — a company's market value falling in a day (960 × 540)
  params    amount (text, "−$590B") · date (text) · logo (asset) · series (numbers) · label (text)
  channels  in · pick: the calendar picks the day · line: the value line draws on · drop: it snaps down
            · after · gap: the gap is bracketed · pill · foot
  anchors   peak · pill
  [its picture with every channel at 1]
```

<!-- diagram: agents -->
```mermaid
flowchart LR
  PLN["Plan: narration, beats, visuals"] --> SQA["Sequence agent: instances, camera, clips on words"]
  VOC["Vocabulary cards"] --> SQA
  SQA -- "a thing it lacks" --> REQ["Component request: about, params, channels, anchors, size"]
  REQ --> CMA["Component agent: canvas code in the look"]
  STY["The look: style, recipe, examples"] --> CMA
  CMA --> CHK["Component check: specimens, purity, cost"]
  CHK --> LIB["The look's components"]
  LIB --> VOC
  SQA --> GRA["Motion graph"]
  GRA --> PHD["Plays at once, with placeholders"]
  LIB --> ART["Plays with the art"]
  GRA --> SLV["Solver: windows on the words"]
  SLV --> TLN["Creator on the timeline"]
  TLN -- "ops" --> GRA
  RVW["Reviewers, chat"] -- "ops or code edits" --> GRA
```

**Placeholders first.** The sequence agent can run before any component is drawn. The kit draws an unwritten component as a labelled box at its size, with its channels shown as bars, like the mock. So the timing and the staging can be reviewed and dragged before the art exists. The component agent then fills the components in, and the sequence does not change. This is the app's mock-then-produce split, made once per component instead of once per scene.

**Order.** Sequences are written in order, because a sequence needs to know what the one before carries. That can be one session per scene, or per chapter, as today's agent runs allow. Component requests run in parallel.

**Cost.**

- The sequence agent's prompt holds cards, not the style.
- The style is sent once per new component (in the cached system prompt), not once per scene.
- A fix is usually an op with no code, not a redraw.

**Chat parity** (as the app's chat is now): the chat gets the same tools. It can read a sequence as an outline, apply ops, request or edit a component, `look_at` and solve. Board decisions keep their place in its prompt.

---

**MG-14 · Legacy boards and migration**

- **V2 and every board drawn so far keep playing** in the engine they were drawn in, as they play today. *Decided by the creator (30 October):* the two are never mixed. New videos are made only as motion graphs, so there is no `legacy-scene` component and no video plays old scenes inside a graph.
- **Phase 1, the bridge:** the timeline shows a legacy scene's events (VS-04's extractor, `tools/look2d/events.ts`) as clips on one object lane. Dragging or trimming one writes a hand window into its `__sync` table, which the kit's `__warp` already plays. So V2 gets drag-to-retime before the new engine exists. The limits:
  - an event in a loop or with computed windows shows once per distinct window;
  - hand-written time math (6 terms on V2) is "unmanaged", as in VS-04, and cannot be dragged.
- **The lift** is optional, per scene, and later. A legacy `draw` body is already shaped like instances: a lift tool turns its helper calls into instances and its `seg` windows into clips, and wraps the helpers as components. Their option objects become params, and their 0..1 options become channels. The test is the same pixels as the legacy scene. It is not planned for V2, which is finishing.
- **New boards start in the motion graph.** The pilot is "Every Programming Language Explained", which has 66 scenes planned and none drawn. Chapter 1 goes first.
- **The look library** gains components (definitions and code). Prompt Paper's standard objects and V2's shared kits are the first candidates, already grouped by the objects scan.

---

**MG-15 · Storage**

- **`storyboards/motion/<board>.json`:** the graph as JSON, tens of kilobytes per scene. It is kept beside the board, as voice sync keeps `storyboards/sync/<board>.json`. A page fetches one sequence at a time, never the 161 MB board for it.
- **Component code** lives with the look, one record per component with its versions. It is never inlined into scenes; on V2, the inlined kits are most of the 11.3 MB. Pages fetch code on demand by `type@version`, as `look2d/earlier` fetches old drawings, and the board sent to pages carries none.
- **Effects** live in `library/effects`.
- **Revisions** log ops, not copies of the whole board.
- **Caches** (solved windows, surface rasters for thumbnails) are derived and never saved in the board.

---

**MG-16 · Risks, and how each is checked**

| Risk | Check, or what lowers it |
|---|---|
| Fidelity drops, as with the scene graph | Phase 0: SC01 as a graph, drawn by its own helpers, must match the legacy pixels at sampled frames (0.00% at 1:1). Component art stays canvas code. |
| The two halves drift apart: the sequence agent asks for channels the look never draws | The component check rejects code that does not draw every declared channel at 0, ½ and 1. The validator rejects clips on channels a component does not declare. |
| Components are too coarse, so inner motion cannot be retimed, or too fine, so the graph turns into primitives | A channel for every motion a word could land on. A scene aims at 5–15 instances and 20–60 clips (VS-04's event counts). The component check flags code that reads time. |
| Agents write worse graphs than code | The sequence check with one repair round, as mock plans have. Placeholders let timing be reviewed early. The pilot chapter is compared with the pipeline. |
| Copying canvases into textures is slow | Phase 0 measures it on V2's heaviest frames, on this Mac and the M1 Air. Surfaces are cached by key. Big components use tiles and levels of detail. |
| Text blurs under zoom | It is redrawn at the next scale step. Checked on the city's labels. |
| WebGL pixels differ from Canvas pixels | A flat-path parity test per kind of frame. Colours pass through. Placement is to exact pixels. |
| Two engines during the change | One player facade (drawSketch): a scene plays its drawing or its graph, never both in one video, since new videos are made only as graphs. |
| An agent and the creator edit at once | Per-property merging. Hand beats model. Every op is logged. |
| Building restarts the API mid-run | New code in new folders, behind a board flag, edited when no job runs. |
| Voice sync built twice | One solver (`src/storyboard/sync.ts`) and one alignment. The motion graph calls them. |

---

**MG-17 · Build order**

<!-- diagram: phases -->
```mermaid
flowchart LR
  P0["0. Prove it: SC01 lifted with pixel parity, WebGL spike"] --> S0{{"Stop: the creator's OK"}}
  S0 --> P1["1. Drag on today's code: V2 events, hand windows"]
  S0 --> P2["2. Core: schema, ops, evaluate, flat path, kit"]
  P2 --> P3["3. Editing: object lanes, snapping, Inspector, canvas"]
  P3 --> P4["4. Agents and the pilot: chapter 1 of the next video"]
  P4 --> S4{{"Stop: the creator's judgement"}}
  P2 --> P5["5. WebGL compositor: surfaces, 2.5D, level of detail, export"]
  P5 --> P6["6. VFX: effects, transitions, the tab"]
  S4 --> P7["7. Later: GL components, nodes, 9:16"]
  P6 --> P7
```

0. **Prove it.** Nothing that plays changes.
   1. Lift SC01 (`nvidia-drop`) by hand: its sequence as JSON, its helpers wrapped as components with nothing changed inside, a minimal evaluator and the flat path. Pixel-diff it against the legacy drawing at 20 frames. It must be 0.00% at 1:1.
      - *Built (29 October):* `src/mg` (the document, timing through `solveSync`, `evaluate`, the flat path), SC01 in `storyboards/motion/every-ai-model-explained-2.json` with its components beside it, and `npm run mg:parity`.
      - *Timing:* the 25 clips, from their layout and their words, solve to the 25 windows baked into the drawing, to the millisecond.
      - *Pixels:* 19 of the 20 frames are identical, 0 px. The 20th (16.14 s) differs because the drawing has a bug the graph does not: under voice sync the kit's `camera()` lets the hold after the pull-back start at its drawn time (16.1 s), so V2's camera jumps to the end of the pull-back at 16.1 s instead of easing on to 17.023 s. They match again from 17.02 s, as the ease settles. V2 is left as it plays.
      - *Found:* the shared `value-chart` kit calls `calendarMonth`, which only SC01's own code defines, so the component carries it. `crashToChip` ran five windows on the scene's time; they are channels now, and only its head changed.
   2. A compositor spike: SC01's layers as surfaces composited in WebGL2, and V2's heaviest wide city frame as one legacy layer. Measure redraws, copies to the GPU and composite time on this Mac and on the M1 Air build. Tilt one card in 3D. Choose Three.js or raw WebGL2.
      - *Built (30 October):* `src/mg/compositor.ts`, raw WebGL2 (textured quads, a matrix each). Each top-level node is drawn into a surface at the scale it is seen at (in 25% steps) and drawn again only when its content changes (params, channels, what is inside it); moving, scaling, fading and the camera cost no repaint. A group's children are the surfaces. The look's background and finish are whole-frame surfaces, drawn again only when they change with time. In Objects, "Measure with the GPU compositor" times it beside the 2D path, with a 3D tilt to see. Not yet: transitions in, and components that move on the ambient clock.
      - *This Mac (M4 Max, headless Chrome on Metal), ms a frame, median (p95):* pilot SC01 2D 6.4 (7.5), GPU 1.4 (6.9); SC02 12.2 (15.7) → 2.5 (6.6); SC04 10.4 (12.2) → 1.5 (5.8); V2 SC01 7.2 (8.4) → 0.5 (1.4). 0.5–3.3 surfaces repainted a frame; it differs from the 2D frame on at most 0.8% of pixels (filtering, and drawing past a node's box cut at its margin). The p95 is the frames that repaint an expensive node.
      - *Waiting:* the same measurement on the M1 Air. Raw WebGL2 was enough for compositing; Three.js is needed only when GL components (real geometry) come (MG-18 decision 4).
   3. **Stop for the creator's OK.**
1. **Drag on today's code** (V2). It builds on VS-11 steps 1–4, built in `732766b`.
   - A legacy scene's events show on an object lane.
   - Dragging or trimming one writes a hand window to `__sync`, and the solver keeps hand windows.
2. **The core:**
   - schemas and the validator;
   - ops, undo and the log;
   - the evaluator and the flat path;
   - the component registry and loading code on demand;
   - the kit (`text`, `media`, `tag`, `flow`, `focus`, `group`, `camera`, `placeholder`);
   - one engine facade for the Animatic, Review, the Editor, the export and agents' frames.
3. **Editing:**
   - object lanes, word snapping, moments and ripple;
   - the Inspector built from the schemas;
   - selection and gizmos on the canvas, and the outliner;
   - the worked-out Motion lane, and the Transitions lane.
   - *Built first in the Motion graph workspace (29 October),* until graphs play in the Editor: `src/mg/ops.ts` (ops checked as a batch, their inverses, a model refused on what was set by hand), `src/mg/edit.ts` (a drag as ops: onto a word, tied to the nearest at its offset, or ⌥ free seconds; an end stretching the moment about its start), POST `…/motion/ops` with `storyboards/motion/<board>.ops.jsonl`, and fixed moments in `solveSync`. Ripple is always on, through `after` and `with`.
4. **Agents and the pilot:**
   - *The pilot (29 October):* `npm run mg:chapter` wrote chapter "open" as take `pilot` (scene 1 is `silicon-truth@agent-2`), each scene carrying on from how the one before ends and making its new types the board's: 5 graphs and 17 types, every one passing its specimen check, about $9 in all. Scenes 2–5 had no word alignment; aligned, every anchor finds its word.
   - the sequence agent, the component agent, the component check and specimen sheets;
   - the chat's tools;
   - the pilot: chapter 1 of "Every Programming Language Explained", placeholders first, then the art.
   - **Stop for the creator's judgement** against the pipeline.
5. **The WebGL compositor** in every player: the surface cache, 2.5D layers and the camera, tiles and levels of detail, the export and headless frames through it. It depends only on phase 2, so it can run beside phases 3 and 4.
6. **VFX:**
   - the effect format and the pass graph;
   - a first set of effects and shader transitions;
   - the look's finish on the GPU;
   - the Adjustment lane, the VFX tab and the VFX agent.
7. **Later:** GL components (real geometry, particles), a node compositor, a graph editor for eases, 9:16 re-layout.

Edits under `src/` and `tools/` restart the API, so they are made when no job is running.

---

**MG-19 · 3D worlds**

*Asked for by the creator (30 October):* scenes built as real 3D worlds through the same pipeline as production (a still, the graph, the code), with a reference picture of farmland seen from the air as a circuit board.

- **The graph is the same graph.** A sequence marked `dim: "3d"` places its nodes in world units (x across, y up, z towards the camera's side; `rot` turns a node about the vertical, `rx` and `rz` tip it) and its camera is a 3D view (`view3d`: eye, target, lens), keyed like any channel. Timing, moments, words, ops, the Editor and undo are unchanged.
- **3D components** are Three.js code in the 3D look: `build(p, x)` makes a node's object once from its params, `update(obj, p, ch, x)` sets it from its channels every frame (what shows, how far it has risen, drawn on or grown). The contract is 2D's: pure, rest states at 0 and 1, every timed motion a channel. The engine places, turns, scales and fades the whole object from the node's transform.
- **3D looks** live in `library/looks3d/<id>/`: `look.json` (name, notes), `look.js` (palette, materials, sun and sky, the helpers components build with) and `examples/` (its own components and an example scene, as a 2D look has its showcase). A motion graph names one as `{ library, version, dim: "3d" }`. The first is Circuit Fields, made by hand from the reference.
- **The renderer** (`src/mg/render3d.ts`) draws with soft sun shadows and filmic tone, deterministically. The look's example scene (88 nodes) draws in 4–9 ms a frame on the M4 Max.
- **The agents:** the sequence agent gets a 3D brief (world units, the 3D camera, the look's recipe); the component agent gets the 3D contract, the whole look and two of its examples, and its code is checked on a 3D specimen sheet (each node at rest and every channel at 0, ½ and 1, from three-quarters, with the purity and clock checks).
- **Where it shows:** the players draw a 3D take that plays in the video (its own canvas laid into the frame); the Motion graph workspace's Render draws it and its Wireframe shows the world from above (footprints, paths, the camera); in Objects its stills, its live view (where the free camera orbits the 3D camera) and its Nodes by scene play in 3D.
- **Not yet:** labels and the 2D kit (text, tags, flows) in a 3D world; picking and dragging nodes on the 3D picture; 3D transitions beyond a fade; a 3D look made by an agent from reference pictures.
- *The proof:* a lab storyboard, `circuit-fields-lab`, one scene describing the reference, written by the agents: the graph (15 nodes, 20 clips, 9 types, $0.24), then the code of its 9 types.

---

**MG-18 · Decisions for the creator**

1. **The first video.** "Every Programming Language Explained" in the motion graph from its first scene *(recommended)*, or drawn as canvas scenes as before, with the phase 1 bridge only.
2. **Continuity.** A document per sequence with carried instances *(recommended)*, or one long composition per chapter.
3. **A dragged clip.** It stays tied to the nearest word at its offset *(recommended)*, or becomes free seconds.
4. **The GL layer.** Three.js *(recommended: already a dependency, and GL components will need it)*, or raw WebGL2. Phase 0's spike settles it.
5. **New effects.** Written into the library and accepted by the creator *(recommended)*, or written by agents per scene.
6. **The phase 1 bridge on V2.** Build it with voice sync, if V2 still needs timing fixes *(recommended)*, or skip it.
7. **The name.** "Motion graph" (MG-xx), or another.
