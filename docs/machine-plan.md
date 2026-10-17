**Machines: explaining a thing by building it as a working machine**

Status: **Paused on 17 October 2026, at the phase 2 gate.** Phase 0, phase 1, M-14 and phase 2 are built (Progress, below). Prompted by [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy), a Claude skill that "explains an idea by building it as a real, working object". 2D only, on the scene graph path (`src/sg/`). 3D and Blender are out of scope.

Plans carry no engineering time estimates. Section IDs are stable, so comments can refer to them.

**Resume here**

- **Where it stands.**
  - **The token engine.** It is hand-built in the machine format and plays the Engine chapter of the spike board in four looks, with a camera that turns.
  - **The authoring run.** It builds machines from a line. Its first, the relay lamp board for Mixture of Experts, is at v2 and passes every check. Total cost: $4.80.
  - **Nothing is committed.** The machine work sits beside other uncommitted work in the tree; it shares none of its files.
- **Open decisions** (the creator's):
  1. The phase 2 gate: keep the lamp board v2 as the run's first machine, or ask more of it?
  2. Which next step:
     - stage the video's three Mixture of Experts scenes (`dense-cost`, `moe`, `eighteen-tiles`) with the lamp board on the spike board, as the Engine chapter was staged (recommended: it shows whether a machine the run built holds up on screen);
     - phase 3: the director and production placing machines themselves;
     - a detail round in the run, for richer parts.
- **Known gaps:**
  - the `lathe` and `tube` shapes;
  - the line-end and crowding checks;
  - cylinders turning about x and y;
  - the theme converter writing tones (re-running it drops the hand-added tones and outlines, and the pencil theme is hand-written);
  - a WebGL backend for the orbit camera;
  - the Machines page counting parts without their pieces ("28 parts" beside the audit's 59).
- **See it.**
  - The machines: the Looks page (`/looks.html`), Machines, at the bottom.
  - The Engine chapter: `/storyboard.html?board=every-ai-model-explained-2-machine`, the 2D view, scenes 03–07. To change the look, choose a "· token engine" look in the 2D tab and press **Switch without drawing**.
  - Pictures: `renders/machines/<id>/<version>/` and `renders/machine-spike/<look>/`.
- **Rebuild the spike.** Run these in order, the last two with `node --import tsx`:
  - `scripts/machine-spike/token-engine.mjs`
  - `engine-scenes.mjs`
  - `board.ts`
  - `sheets.ts`
- **Run a machine** from the terminal: `node --import tsx tools/machine/run.ts <id> invent|truth|build [--note "…"]`.
- **Tests:** `tests/sg-machine.test.ts`, `tests/machine.test.ts` and `tests/machine-run.test.ts` (21 tests).
- **Mind:**
  - An edit under `tools/` or `src/` restarts the API. A machine run survives it; the app's own runs do not.
  - The numbers in machines are illustrative (M-00).

**Progress, 17 October 2026 (later the same day): phase 1 and M-14 are built, and the chapter plays in four looks with a camera that turns. The phase 0 gate is still the creator's.**

- **Watch it.** Open the board *Every AI Model, Explained V2 · machine spike* (`storyboards/every-ai-model-explained-2-machine.json`) and play the Engine chapter (scenes 03–07) in the **2D** view. The original board is untouched.
  - **Four looks.** The chapter is on the board in four scene graph looks, each with the same machine and scenes: *Two-Ink Riso*, *White/Blue Isomentrics*, *Futuristic V2* and *Penil Drawing · token engine*. Only the callout differs, because each look draws its own.
  - **Switching.** In the 2D tab, choose one of these looks and press **Switch without drawing**. A scene graph look cannot be one scene's own look (`sceneLookOf`), so the switch is the whole video's. Scenes outside the chapter play as their sketch.
  - **The camera turns (M-14).** Scene 03 opens front-on on the app, flat as an app's tile, and turns to isometric as it opens. Scene 04 turns front-on to the cutter, so the strip reads as a line of text, then back to isometric for the paragraph. Scene 06 turns front-on to the wall of dials while it trains, then back to isometric and up as the weights lift out. Scene 07 ends wide on the three apps, turning slowly about them as a lens's perspective comes in.
  - **Sheets.** Every scene at its beats, per look, is in `renders/machine-spike/<look>/`.
- **Rebuild it.** The sources are in `scripts/machine-spike/`. Run them in this order; the last two run with `node --import tsx`.
  - `token-engine.mjs` writes the machine in the format (`library/machines/token-engine.json`).
  - `engine-scenes.mjs` writes the scenes for every look.
  - `board.ts` compiles the machine and puts it and the scenes on the spike board. It keeps whichever look the video is in.
  - `sheets.ts` draws the sheets through the dev server.
- **Phase 2: the authoring run** (built the same day; its gate is a run the creator keeps).
  - **The run** (`tools/machine/run.ts`) is a process of its own, so it carries on through the API's restarts. Its state is in `renders/machines/<id>/run.json`; its pictures are in `renders/machines/<id>/<version>/`.
  - **invent** writes the model of what happens (checked by running its tests; a model that fails goes back) and three machines to choose from, then waits for the creator's pick.
  - **build** writes the machine picked. The audit and the scene graph check it, the model repairs what they find with patches, and then it is drawn plainly from several cameras and looked at. This repeats until it passes, or the rounds or the cap (default $8) run out. The machine is then drawn in three looks.
  - **A note** on a built machine makes its next version from a patch, and the version before stays as it was.
  - **Every call is one system prompt and one message.** The system prompt is the guide and the token engine as a worked example (`tools/machine/prompts.ts`), cached across calls. The message is the machine as it is now and what to do, with only that round's picture.
  - **The API** (`tools/vite-machines.ts`, under `/api/library/machines`) creates, picks, revises, stops and deletes. **The Machines section** on the Looks page (`src/looks/MachinesSection.tsx`) shows each machine's run, its proposals to pick from, its pictures, its audit and its parts, and takes a note.
  - **The gate run.** The idea: "Mixture of Experts: a small gate switches on only a few expert blocks of weights for each token…", for the video's scenes `dense-cost`, `moe` and `eighteen-tiles`.
    - invent proposed three machines: a relay lamp board, a pipe organ and a press line. The creator picked the lamp board.
    - Its first model failed its tests, and a repair made it worse. The fixes: a reply that fails more is not taken, a model nested a level down is read, and a model-only step (`truth`) writes it again with the proposals standing. That step passed first time, for $0.22.
    - **The build:** $2.34 in 6 calls. The first draft had 65 parts with many findings, and one repair made it pass every check. The look round then changed it, and four repairs did not bring it back to zero, so it was saved with one drawing-order finding (two tiles, seen from behind at a low angle). Since then, the run keeps the last version that passed when later rounds end worse.
    - **What it made:** a recognisable lamp board in all three looks. It has a card reader (the gate), a wall of 18 lamp tiles, a row of relays, and a meter cabinet with the tile count and an ammeter. The dense test lights the whole wall, and the doubled wall lights twice as much. It is plainer than the hand-built token engine, it sits small in the frame, and its "all 18 / half / just one" readout floats at the top of the frame rather than on the machine.
    - **v2 from a note** ("make the lamp wall bigger, the centre of attention; put the all 18 / half 9 / just one readout on the meter cabinet, not floating above the machine; make the card reader a clear gate in front of the wall"): $1.54 in 6 calls.
      - The patch's first check found one budget problem, and one repair made it pass.
      - The first look broke it (30 overlaps), and two repairs brought it back to passing. A second look changed it again, and it still passed.
      - Every part of the note landed: the wall dominates, the readout is three plates on the cabinet (the "just one" plate lights), and the gate stands in front of the wall. v1 is kept as it was.
    - **In all, $4.80:** $0.70 invent, $0.22 model, $2.34 build, $1.54 revise. Whether this passes the gate is the creator's call.
  - **Tests** (`tests/machine-run.test.ts`) use a scripted model. invent sends a failing model back and waits for a pick; build repairs what the audit finds and saves; a note makes the next version; patches replace, add and remove.
- **Phase 1: format, compiler, audit** (`src/machine/`).
  - **The format** (`types.ts`) as built differs from the M-04 sketch in a few ways:
    - A part has `pieces`, drawn with it and moving with it: a column's token, a panel's dials, a hopper's mouth.
    - A part has a `face` for a mark or a word that lies on it, and `litAs` to light several parts as one.
    - A machine has an `enclosure` (the app's housing, drawn over the parts) and `displays` (readouts that face the camera).
    - The truth is the scene graph's own model, with its sources and tests.
  - **The compiler** (`compile.ts`) makes a prefab whose parts are a sorted group. Each tone becomes a material, lit when the instance's `lit` names the part. Marks get `facing`, words get `lay`, and `explode` moves each part along its way out.
  - **The audit** (`audit.ts`) runs the compiled machine through the scene graph. It checks the machine at rest and at the end of every truth test, from 24 camera angles (eight yaws at three pitches). It checks the budget, the map, mounts, overlaps, drawing order (a ray from the camera decides which of two overlapping solids is in front) and truth.
  - **What the audit caught.** The token engine passes. Getting there, the audit found real faults:
    - tokens sinking into the bed as they fell off the conveyor;
    - conveyor tokens overlapping, because their eased motion bunched them;
    - finished tokens kept as invisible geometry;
    - two flaws in the first sorting rule (below).
  - **Not done yet:** the `lathe` and `tube` shapes (the token engine needs neither), the line-end and crowding checks, and the theme converter writing tones. Phase 2's authoring run and phase 3's director and production card are also still to come.
- **M-14: the camera that turns** (`src/sg/`).
  - **The pieces as built:**
    - an `orbit` projection with yaw, pitch, a field of view and a target, all animatable;
    - `turn` on solids;
    - boxes painted from any angle by the way each face points, with a material `outline`;
    - `sort`ed groups and `facing` marks;
    - text `lay`ed in a face's plane.
  - **How the sort works.** It compares solids, not whole parts. Where two solids' boxes are apart along an axis, the camera's side of the gap is in front. Where axes disagree, the two cannot overlap on the frame. `on` is only a tie-break for solids touching all round.
  - **What the audit showed about the first sort.** It treated `on` as a hard rule, which drew a blade hanging between two posts over the front post. And one box round a whole part (a cartridge with a hopper overhanging it) was too coarse to separate it from what stands in front.
  - **Tests.** `tests/sg-machine.test.ts` covers the camera, turns, sorting (including the case where middles fail), faces, laid text and layered paints. `tests/machine.test.ts` covers the compiler, and the audit passing the token engine and catching each fault it is for.
- **Looks.**
  - The riso, white-blue and futuristic themes have `tones` with an `outline`. Without the outline, a look's ink line was lost from any angle but isometric.
  - **The pencil look** (`library/sg/looks/penil-drawing-v1/theme.json`) is written by hand from the look's own style. Its faces are laid in with pencil hatching over the paper (layered face paints), lit from the upper left, with a graphite outline that wanders (the theme's `line`: a wobble every 26 px). It adds the paper's fibres and specks, a boiling grain, and its own pencilled callout.
  - Re-running the theme converter would drop the tones.
- **Numbers.** The engine's numbers are illustrative: "Paris" clearly first among the candidates (50.4%), "." and "," nearly tied after it, and billions of weights. The token splits and the raw and chat answers are the script's. (A first pass measured them on a local open model and labelled the cartridge with its name; that was dropped, see M-00.)
- **Found by the spike.**
  - **Scene graph.** An `if` whose expression gives text counts as false, because `num` turns a string into 0; compare with `!= ''`.
  - **App.** The player's "not sketched yet" badge sits at the bottom left, because the spike board has no sketch mock for these scenes. Captions are kept above it.
- **Test suite.** 381 of 388 pass. The 7 failures come from other work, not from this change:
  - the v1 board's Editor edits;
  - planning-prompt word counts and plan validation;
  - the art-direction prompt;
  - two `look2d-run` tests that fail by timing: a temp-folder race, and a pause test that passes on a rerun with no change.

  The spike board passes the stored-storyboard check.

**M-00 · Decisions**

The creator decided these on 17 October 2026:

- **Name.** The entity is a **machine**. Files and code follow: `library/machines/`, `src/machine/`, `tools/machine-job.ts`, prefabs named `machine:<id>`.
- **Spike.** The Engine chapter of *Every AI Model, Explained V2* (`storyboards/every-ai-model-explained-2.json`): five scenes, 35–110 s. It is built on a working copy of the board, never on the board itself (M-12).
- **Gate.** *With the sound off, does the chapter's first scene make me want to know what the machine does?*
- **Looks.** Only looks with a scene graph version. The spike uses three: `two-ink-riso-v1` (already a look tried on this board), `white-blue-isomentrics-v1` (isometric) and `futuristic-v2-v2` (technical ink).
- **Who chooses.** Only the creator puts a machine in a video. The visual director never proposes one.
- **Size.** 30–60 parts. A repeat (12 slugs, 48 dials) counts as one part.
- **Numbers are illustrative** (decided later the same day). The videos teach; they are not proof. A machine's numbers must be plausible, agree with the script, and stay the same from scene to scene. They are not measured: no model or tool is run to find them, and the machine is not labelled with where a number came from.

**M-01 · The question, and the short answer**

The question: looks are the most complex entity in the library. Could the system hold something richer, closer to what anatomy does? Would the look system cover it?

- **A look cannot cover it, because it answers a different question.** A look says how things appear: palette, line, shading, camera and type. Through the visual director it also gives each thing one sentence saying what it is pictured as, plus a helper that draws it in each state. Anatomy says what a thing is made of and how it works. It has three pieces: a parts list where every part stands on another; a model whose numbers drive both the moving parts and the readout; and an audit that proves the assembly is physically sound. None of these exists for a thing in a look today. The model in an explainer is drawn as whatever its depiction says, and the scores on screen are literals that the model typed into the scene.
- **We do not need a "design system" entity.** The scene graph theme already is one: palette, fonts, materials, shadow styles, background, overlay, corner radius, kit settings and a prefab library (`Theme` in `src/sg/types.ts`), with a shared kit under it (`library/sg/kit.json`). Wrapping it in another entity would rename it, not add anything.
- **What is missing is an entity for a thing with internal working.** This plan calls it a **machine**: an object whose working maps onto a concept, built from parts and driven by a model of the real numbers. It belongs to no look; a look skins it.
- **Where it pays.** It pays wherever an explainer says "this is what happens inside": the Engine chapter (tokens, prediction, weights), Mixture of Experts and the context window in the same video, and the system-design weeks of the content plan (22 cache, 29 hashing, 33 load balancers, 47 message queues).
- **The spike decides whether we build it** (M-12, phase 0). If the Engine chapter does not clearly read better as a machine, stop there.

**M-02 · Anatomy, piece by piece, against what we have**

| Anatomy | What we have | Gap |
|---|---|---|
| **Invent the object**: a machine whose working maps one-to-one onto the concept (a cache key as a pin-tumbler lock). No boxes, arrows or labels. | The visual director's vocabulary (`DirectedThing` in `src/storyboard/direction.ts`): one sentence per entity, and how each state shows. | A depiction is an appearance. Nothing maps the concept's *behaviour* onto moving parts. |
| **Truth first**: real numbers in a small pure model (`step(state, dt)`) that drives the parts, the readout and the caption. | Beats and type cues are timed text. Numbers are literals in scene code or in mock `set`/`count` steps. | No model. Nothing checks that "Paris" really scores highest, or that the sentence really is five tokens. |
| **Parts list**: 40–150 solids in groups (base, structure, mechanism, controls, subject). Every part sits on another. | Prefabs with parameters, anchors (`pedestal.top`), `repeat` and child entities. Library objects (`canvas-objects.ts`) are single functions. | No assembly: no "stands on", no groups, no tone role per part, no parts budget. |
| **Kit**: isometric camera, solids, `lathe` (turned parts), `tube` (pipes with fillets), `depthOf`. | `src/sg/`: flat, iso and perspective projections; `box` and `cylinder` with per-face materials; `ellipse` with front and back halves; `path` and `line`; expressions with springs. | No lathe, tube or bevel. No tone ramp. The projection is fixed by the look (M-06). |
| **Craft rules**: four tones per surface; the base darkest and the subject brightest; one lit part; every line ends on something; detail belongs to a part. | The look spec's prose (`shading`, `signatures`, `avoid`, `meanings`). | The rules are prose, not checks. The tone hierarchy is not data. |
| **Audit**: no interpenetration, ends on mounts, overlaps depth-ordered, no line ending in mid-air, all replayed over every frame of the motion. | The mock plan's check: words, numbers and shapes keep clear space at every settled moment (`layoutProblems` in `mock-plan.ts`). Specimen sheets for prefabs. | No geometric or assembly audit. |
| **Verify like a critic**: captures, motion frames, 4× close-ups in both themes. | Sheets and specimens through `sg-render.html` (`tools/sg/frames.ts`, `tools/sg/sheets.ts`), and review in the Rewrite workspace. | Close enough. In video, a push-in replaces the 4× crop. |
| A card with a live readout, interactivity, WebGL shaders, a 3D turn mode, React output. | Video, not a web page. | Mostly not needed (M-10). |

**M-03 · The core idea: truth, structure and skin, kept apart**

Anatomy fuses three things into one figure in one style. This library has about forty looks, so it gains most by keeping the three apart:

```
TRUTH (per subject)          STRUCTURE (per subject)         SKIN (per look)
facts, vars, inputs,   -->   parts, mounts, groups,    -->   a material for each tone,
step(state, input, dt),      tone roles, motion bound        line, palette, shadows,
tests with expected          to vars, ports, states,         type, the lit treatment
values                       explode directions
         \                          |                          /
          '-----------> compiled to one sg prefab per look <--'
```

- **Truth** is subject knowledge. The token engine's facts (real tokenizer splits, real next-token scores) serve any video about language models.
- **Structure** is the invented machine. It takes the projection into account but not the look: each part carries a tone role (`lo`, `mid`, `hi`, `faint`), never a colour.
- **Skin** is a look's theme. It says what `lo`, `mid`, `hi`, `faint` and `lit` are as materials.

So one machine plays in every look that has a scene graph version. Anatomy cannot do this: its figures have one style.

**M-04 · The format**

A machine lives in `library/machines/<id>.json` and has versions, like a library look. The draft rule is the same too: a version changes in place until it is built, and after that a change makes a new version.

```ts
interface Machine { id: string; name: string; at: number; current?: string; versions: MachineVersion[] }

interface MachineVersion {
  id: string; at: number; from?: string; ask?: string;
  /** The idea it explains, in a sentence. */
  explains: string;
  /** How its working maps onto the idea, one row per part. Checked: every part with a `means` is in a row. */
  maps: { concept: string; part: string; how: string }[];
  truth: Truth;
  /** 30–60 parts; a repeat counts as one. */
  parts: Part[];
  /** Named points where things enter and leave, and where labels attach: "intake.in", "tray.slot". */
  ports: Record<string, [number, number, number]>;
  /** Named poses a director can ask for, as var values: "untrained", "chat". */
  states: Record<string, { means: string; set: Record<string, number> }>;
  /** The default view: azimuth and elevation in degrees (45, 30), or `front` for flat looks. */
  view: { azimuth: number; elevation: number; front?: boolean };
  audit?: AuditReport;
  /** Renders of the rest pose, each test and each skin: renders/machines/<id>/<version>/. */
  sheets?: Record<string, string>;
  engine?: string; model?: string; cost?: number;
}

interface Truth {
  /** The real numbers and outputs it is built on, each with where it came from. */
  facts: { claim: string; value: number | string | (number | string)[]; unit?: string; source: string }[];
  /** Its state. A var is a number or a fixed-length list of numbers (the scores of 6 candidates). */
  vars: Record<string, { init: number | number[]; unit?: string; min?: number; max?: number; means: string }>;
  /** What a scene drives it with: events at a time ("predict"), or levers moved over a span ("train"). */
  inputs: Record<string, { kind: 'event' | 'lever'; means: string; args?: string[] }>;
  /** `function step(state, inputs, dt, facts, rand)`, returning the next state. Pure: no globals, no clock, and randomness only from `rand` (seeded). */
  step: string;
  /** Drives with values the model must reach. The model is accepted only when every test passes. */
  tests: { name: string; drive: Drive; expect: { t: number; v: string; value: number; tol?: number }[] }[];
}

/** [seconds, input, args]: the same shape as a cue. */
type Drive = [number, string, Record<string, number | string>?][];

interface Part {
  id: string;
  group: 'base' | 'structure' | 'mechanism' | 'controls' | 'subject';
  tone: 'lo' | 'mid' | 'hi' | 'faint';
  /** What it stands for in the idea. Only the parts that stand for something have one. */
  means?: string;
  /** An sg shape, or one of two new ones: lathe (a turned part from a half-section of [s, r] knots) and tube (a filleted pipe through points). */
  shape: Shape;
  at: [number, number, number];
  rotate?: number;
  /** The part it stands on. Every part but the base plate has one. */
  on?: string;
  /** Parts it passes through by design: a rod in its bushing, a slug in its tray. */
  through?: string[];
  /** Its motion, as expressions over the model's vars (`m.scores[0]`), the time `t` and the instance's props. */
  moves?: Partial<Record<'x' | 'y' | 'z' | 'rotate' | 'scale' | 'p', string>>;
  repeat?: { count: number; as: string };
  /** The direction its assembly moves out in an exploded view, in machine units. */
  explode?: [number, number, number];
  /** Craft detail generated on it in the look's tones: a bevel, corner screws, a groove, ruler ticks, a label plate. */
  detail?: ('bevel' | 'screws' | 'groove' | 'ticks' | 'label')[];
}
```

Units follow anatomy: about one unit per pixel of the real thing at the default size, with z up and the base plate at z = 0.

**M-05 · The model, as a pure function of time**

In the scene graph, a frame is a pure function of `t`, so seeking is the same as playing. Anatomy's model instead integrates over `dt`. A bake reconciles the two:

1. A scene drives an instance with a `drive` timeline (M-06).
2. The engine runs `step` from t = 0 at a fixed rate of 60 steps a second over the scene's duration, seeded from the scene id, and keeps every var at every step.
3. The bake is cached by machine version, drive, duration and seed. Evaluating the tree at any `t` reads the vars there: numbers are interpolated, and discrete vars are held.
4. `m.<var>` is in scope for the instance's expressions. A readout prefab (a counter drum, a dial or a label plate) shows a var formatted with its unit, so every number on screen comes from the model.

A model can be mostly facts. The token engine's tokenizer is a lookup of real splits, and its scores are real probabilities. `step` only moves between them: it advances the tray, picks the winner, and blends the scores as training progresses.

`step` is code, so it runs where scene code already runs safely: the sandbox in which the dev server checks animatic code (`tools/animatic-check.ts`), with a step budget and no I/O. Keeping it out of scenes preserves the scene graph's rule that no scene contains code.

Open choice: a model simple enough to be closed-form (a spring, a fill level) could be written in the expression language instead and skip the bake. Start by baking every model, so there is one path to test.

**M-06 · Compiling into a look**

A machine and a theme compile to one prefab, `machine:<id>`. It goes in the board's `GraphLook.objects`, like any other object made for a video.

- **Tones.** `Theme` gains `tones?: Record<'lo' | 'mid' | 'hi' | 'lit' | 'faint' | 'cavity', Material>`. A theme without them gets a default ramp from its palette: paper and ink, with four face shades a few percent of luminance apart. The theme converter (`tools/sg/theme.ts`) learns to write tones from the look's spec. `lit` comes from the look's own treatment of its active or highlighted meaning when it has one (`exploded-ink-axonometric` already has `active: the one marker-coloured layer, mustard with a red stripe`), and otherwise from its accent.
- **Parts become entities.** Each takes the material of its tone, its `moves` as expressions and its `repeat`. Detail generators expand into child entities in the part's tones.
- **Painter's order is fixed at compile time.** The scene graph sorts only top-level entities; inside a prefab it paints in tree order. So the compiler orders the parts back to front at rest: the base first, then by the depth of each part's centre. Parts that wrap others are split into back and front halves; the evaluator's ellipse already has `part: 'back' | 'front'`. The audit then proves that the order still holds on every baked frame. This is anatomy's own approach: bound the motion so the order never changes.
- **Every machine gets these props, with no work from the author:**
  - `lit`: the one part drawn in the `lit` tone. A beat's `CueAnchor.attend` (the entity the eye goes to) can set it, so emphasis follows the narration without the scene asking for it.
  - `explode` (0–1): each assembly moves along its `explode` direction until its silhouette clears its neighbours.
  - `cut` (0–1): a cutaway plane that hides the front of chosen groups. The app's housing opening in the Engine chapter is this prop.
  - `state`: one of the named states.
  - `drive`: the input timeline. This is a new scene graph component, which the bake reads.
- **Projection.** The default view is the look's camera: iso looks get the azimuth and elevation, and flat looks get the `front` view. For the front view, the compiler maps parts straight on (x across, z up) and paints them far to near.

**The projection is fixed by the look today.** `evaluate.ts` builds the projection from the theme's camera alone (`projection(theme.camera, camera)`, line 425). A scene's camera entity can pan and zoom, but it cannot turn a flat look isometric. Two of the spike's three looks are flat (`two-ink-riso-v1`, `futuristic-v2-v2`), and the board's brief asks for a canvas that switches "from 2D to isometric 2.5D" with no clear break. So:

1. **For the spike:** a scene's camera may set its own projection.
2. **Later:** an orthographic camera with an azimuth and elevation that can animate, so a scene can turn from front-on to isometric while it plays. Today iso knows only a box's left, right and top faces, so this also needs a box's visible faces worked out for any angle.

The new scene graph pieces this needs are only these:

- `Theme.tones`
- the `drive` component and the bake
- a scene camera's own projection
- the `lathe` and `tube` shapes in `evaluate.ts` and `paint.ts`
- list vars that expressions can read by index (`expr.ts`)

Anatomy is MIT-licensed, so its lathe, tube and audit geometry can be ported with attribution rather than written from scratch.

**M-07 · The audit**

The audit is deterministic and uses no model. It runs after every change to geometry or motion, over every baked frame of every test drive.

| Check | Fails when |
|---|---|
| Mounts | A part other than the base has no `on`, or does not touch the part it stands on, at rest or in any frame. |
| Interpenetration | Two parts' solids overlap in world space, except pairs declared in `through`. |
| Depth order | Two parts overlap on screen and the one painted later is the farther one, in any frame. |
| Line ends | A line, leader or tube end touches nothing: no face, no line and no terminal dot. A label plate's rules may be marked free. |
| Crowding | A gap between parts is under 2 frame pixels at the default framing, so it reads as touching. |
| Maps | A row of `maps` names a missing part, or a part with `means` is in no row. |
| Truth | A test misses an expected value. Later (M-09), this also fails when a number on screen or in the narration disagrees with the bake. |
| Budget | Fewer than 30 parts or more than 60, with a repeat counted once. |

The thresholds start from anatomy's, scaled to the 1600 × 900 frame. The report (`AuditReport`) names each failure with its part ids and frame times, so a repair turn can answer with a patch.

**M-08 · The authoring run**

The run is `tools/machine-job.ts`, with the same job shape as the look runs (`LookJob`: phases, todo, done, failed, cost and cancel). Each step is checked before the next one starts.

1. **Truth.** Write the facts, vars, inputs, `step` and tests from the storyboard's narration and on-screen numbers and the creator's note. The numbers are illustrative: plausible, in agreement with the script, and nothing is measured (M-00). Run the tests in the sandbox, and repair until they pass. This step is text only, so it is cheap.
2. **Invent.** Propose three machines, each with its `maps` table and a sentence on its silhouette. The rules come from anatomy: a real object that could be built, no boxes or arrows, and never a copy of a reference. **The creator picks one**, or asks for three more. This step decides whether the result is good, so it is a human choice, and it costs cents.
3. **Parts list.** Ids, groups, tones, mounts and meanings, 30–60 parts. The mounts and maps are checked before any geometry is written.
4. **Geometry.** Shapes and positions. They are compiled, drawn at rest in a neutral monochrome theme (the default tone ramp), audited, and repaired with patches until the audit passes, as `tools/sg/format.ts` patches scenes. The run looks at the sheet every round.
5. **Motion.** `moves` are bound to vars. Every test is baked and audited frame by frame, and sheets at each expected time show the readouts.
6. **Skins.** The rest pose and one test are drawn in up to three graph looks: the board's own and two others. The run lists what clashes, and the creator reviews.

A run has a hard cost cap, as a look test does. The cap is set after the spike. A failed or stopped run takes its version back, as look runs do.

**Review UI.** A Machines section on the Looks page, beside looks and objects. It shows:

- the rest pose
- the parts list, where hovering over a part lights it
- each test playing with its readouts
- the audit report
- the skins side by side
- **Revise with a note**, which makes the next version, as objects are revised (`ReviseRequest` in `canvas-objects.ts`)

**M-09 · In a storyboard**

- **Choosing it: only the creator.** A machine stands for one or more of the board's entities (`Entity`: id, name, means, states). On the Things panel (`LookThings.tsx`), an entity gets two actions. **Build as a machine** starts the run with that entity, its states and the scenes it appears in. **Use a library machine** picks one that already exists. The visual director never proposes a machine: it is told which things are machines, and it stages them.
- **Direction.** `DirectedThing` gains `machine?: { id: string; version: string }`, and its states map to the machine's states.
- **Production.** `tools/sg/produce.ts` adds the compiled prefab to the board's objects, and a card to the system prompt: the machine's props, inputs, ports, vars and states, with one example instance. A scene places the machine and drives it, timing its `drive` cues with the beats. Labels and tokens move to its ports.
- **Truth across the video.** After a scene is produced, two kinds of number are compared with the bake at that time: every number the scene shows, and every number in its narration part that names a var. A mismatch is a scene issue, marked ⚠ as layout issues are now, and the scene goes back once.
- **State across scenes is chosen, not automatic.** A scene's bake can start from where the scene before ended (through the scene direction's `carries`), or from a named state. The Engine chapter needs both: `next-token` starts trained, and `weights` goes back to show how the model got there, so it starts from `untrained`.
- **Staging that comes free.** The exploded view, the cutaway and the lit part are props. A director can write "opens the housing at beat 2; lifts the weights out at beat 3", and the scene only animates numbers.

**M-10 · What we leave out**

- Interactivity (pointer, keyboard, hover readouts). The output is video, though the review page could use it later.
- WebGL shader layers (fire, water, light). The WebGL renderer is a separate experiment (`docs/webgl-look-renderer.md`).
- Anatomy's 3D turn mode, and anything in Blender: the work is 2D only for now.
- SVG files and React components as outputs.
- The 4× close-up as a way of reading a figure. In video, a camera push-in does that job, and because the scene graph paints vectors, a push-in stays sharp.

**M-11 · Risks and open questions**

- **Most looks cannot wear a machine yet.** Only five looks have a scene graph version (`library/sg/looks/`); the rest are canvas code. By decision (M-00), machines go only in those five until the rewrite program reaches the others. A bridge for canvas looks stays possible later (the scene graph already paints into a canvas context, `graphScene` in `src/sg/look.ts`), but the machine would lose the look's hand-made manner.
- **Two converted looks are poor fits, and the spike skips them.** `navy-pencil-chalkboard-v1` is sketched, and the scene graph has no line manner yet. Wobble, overshoot and weight variation are described in `docs/scene-graph.md` but are not in `Theme`, so a precise machine would look too clean there. `clay-mascots-lavender-pistachio-v1` draws things as characters, and a machine would clash with its signatures.
- **The camera turn.** The brief's flat-to-isometric switch needs the animated orthographic camera (M-06, item 2). The spike first shows whether the per-scene projection is enough.
- **Detail versus a moving frame.** Anatomy's density is meant to reward a long look at a still page, while a video scene holds for a few seconds and plays on phones. The budget is 30–60 parts (M-00), with the detail placed where the camera pushes in.
- **Geometry written by a model is hard.** Placing 40 parts precisely is the weak point, and only the audit loop makes it feasible. Runs will cost dollars rather than cents. Every scene and every video on the subject reuses the machine, so the cost is spread.
- **The model sandbox.** `step` is code. It needs the same sandbox and budget as animatic code, plus a determinism check: two bakes must give the same result.
- **The script may be wrong.** If a real tokenizer does not split "The capital of France is" into exactly five tokens, or "tokenization" into two, the scene's `keep` is wrong, not the machine. The truth step reports it to the creator; it never bends the facts to fit.

**Alternatives considered**

| Option | For | Against |
|---|---|---|
| Richer depictions in looks (longer depiction text, more states per helper) | No new entity, and cheap | No truth and no audit. Every look redraws the same machine its own way. |
| A design-system entity over looks (tokens, components, rules) | A familiar idea | The scene graph theme and kit already are this. |
| Render anatomy's own figures and import them as pictures | Fast for one still | One fixed style, not timed to beats, not editable by our runs, not in our looks. |
| **Machines on the scene graph** | Truth and structure are written once, skinned by any graph look and checked by an audit. | A new format and engine work, and it depends on the scene graph rewrite. |

**M-12 · Build order**

Nothing starts while a run is going: any `.ts` edit under `src/` or `tools/` restarts the dev server's API and kills running jobs. The spike works on a copy of the board (`every-ai-model-explained-2-machine`), because looks are still being tried on the board itself.

- **Phase 0: the Engine chapter, by hand.** No run and no UI.
  1. **Facts.** Run a real tokenizer on the chapter's three texts, and a small open model once for the candidates after "The capital of France is". Each fact keeps the tool, its version and the output. The ¾-word rule keeps the source the scene already cites (OpenAI). The weight count comes from a named open model's published size.
  2. **The token engine** (M-13), written by hand as JSON, with its tests.
  3. **The least engine work that draws it:** `Theme.tones` with the default ramp, the `drive` component and the bake, a scene camera's own projection, and a tree ordered by hand (no compiler yet).
  4. **Sheets.** The rest pose and every test in `two-ink-riso-v1`, `white-blue-isomentrics-v1` and `futuristic-v2-v2`.
  5. **The five scenes**, written by hand as scene graphs in the board copy's Two-Ink Riso graph look. One camera travels across the machine with no clear break, as the brief asks.

  **Gate:** *With the sound off, does the chapter's first scene make me want to know what the machine does?* Compare `app-not-model` with the board's Two-Ink Riso try, which is the only Engine scene drawn in a look so far. If the answer is no, stop.
- **Phase 1: format, compiler, bake and audit.** `src/machine/` (types, compile, bake, audit); `lathe` and `tube` in the scene graph; tones written by the theme converter; and tests for each audit check on small fixtures. The token engine is rewritten in the format and must compile to the same frames as phase 0.
- **Phase 2: library and authoring run.** `library/machines/`, the API routes, the run (M-08) and the review section. **Gate:** from a one-line request, the run builds a machine the creator would keep for another idea in the same video: Mixture of Experts (`moe`, `eighteen-tiles`) or the context window (`context-window`, `million-tokens`).
- **Phase 3: storyboard.** The Things panel actions, the director's staging of machines, the production card, the truth check, and state chosen across scenes. **Gate:** the Engine chapter is produced through the app with no hand edits, and shown beside the hand-made one from phase 0.
- **Phase 4: reach.** The animated orthographic camera, a line manner for sketched looks, more detail generators, the canvas bridge if it is still wanted, and the system-design weeks (a load balancer for week 33).

**M-13 · Worked example: the token engine**

The chapter teaches five things, one per scene:

1. The app is not the model: the model is the engine inside.
2. The engine cuts text into tokens.
3. It predicts the next token, one at a time.
4. Training on chips tunes the weights that set those scores.
5. Extra training turns a raw model into a chat model.

The narration already says "the app is the car, and the model is the engine". The machine is that engine.

**The machine.** A long bed, read left to right:

- **Intake.** Rollers feed in a strip of type, the text.
- **Cutter.** A guillotine cuts the strip into slugs, one per token.
- **Tray.** The slugs slide into a tray, which ends in an empty slot.
- **Scoring bank.** Above the slot, six columns rise, each topped by a candidate slug. A column's height is its score.
- **Picker.** An arm lifts the tallest column's slug into the slot, and the tray moves on one slot.
- **Weight cartridge.** Behind the columns, a cartridge of small dials is linked to them by rods.
- **Hopper.** Training material goes in at the top.
- **Chips.** They sit under the bed.
- **Housing.** A hinged shell, the app, closes over everything.

| Concept | Part | How |
|---|---|---|
| App | Housing | A hinged shell with the app's name plate. It opens (`cut`) to show the engine. |
| Model | The engine | Everything under the housing. Its own plate says GPT. |
| Your text | Type strip | Fed in by the intake rollers. |
| Tokenizer | Cutter | Cuts the strip at token boundaries, in the middle of a word when the word is two tokens ("token \| ization"). |
| Token | Slug | A block with its text on top. |
| The text so far | Slugs in the tray | The row the scoring bank reads. It is finite, which the context-window scenes can use later. |
| Scoring every token | Scoring columns | One per candidate. A column's height is its score, with a readout under it. |
| The next token | Picker arm | Lifts the winner's slug into the empty slot. |
| One token at a time | The tray moving on | One slot per prediction, and then the columns score again. |
| Weights | Dial cartridge | Dials linked by rods to the columns: the dials set the heights. |
| Training | Hopper and turning dials | Documents go in, the dials turn, and the "Paris" column climbs. |
| AI chips | Chips under the bed | Lit while training runs. |
| Whoever holds the weights | The cartridge lifting out | The cartridge becomes one object, which the Border chapter later locks in a vault or downloads. |
| Raw model to chat model | Q&A cards in the hopper | A few dials move a little, and the same prompt comes out answered. |

The mapping does the explaining. "The scores come from training" is the same column bank climbing as its dials turn, and it needs no label.

**Truth.**

- **Facts:** the real tokenizer's splits of "The capital of France is", "tokenization" and the paragraph; the top six candidates after the sentence with their real probabilities, from a named open model; the ¾-word rule (OpenAI); a named model's weight count; and the raw and chat outputs to the leaky-tap prompt, as the script gives them.
- **Vars:** `tray` (the token indices in the tray), `slot` (0–1), `scores[6]`, `train` (0–1), `chat` (0–1), `dials[48]`, `chips` (0–1), `cutter` (its stroke), `chars` and `tokens`.
- **Inputs:** `feed` (an event naming a text), `predict` (an event), `train` (a lever), `finetune` (a lever) and `lift` (an event).
- **Step:** feeding reads the facts' splits. The scores blend from near-uniform when untrained (`train` = 0) to the real probabilities when trained (`train` = 1). Each `predict` appends the top candidate. Each dial turns with `train` by its own seeded amount, and `chat` moves a few of them a little.
- **Tests:** feeding the sentence gives `tokens` = 5, and feeding "tokenization" gives 2. When trained, "Paris" is the top candidate at its real score; when untrained, no candidate stands clearly above the rest. The paragraph's characters per token come close to the fact.

**Parts** (about 40, a repeat counted once):

- Base: a bed plate, feet (repeat), a groove, corner screws (repeat) and a label plate.
- Structure: 2 side frames, a gantry beam, a tray rail, the column frame, 2 cartridge rails, a hopper bracket, and the housing (shell, hinge and name plate).
- Mechanism: 2 intake rollers, the cutter blade and its guide, the tray, the slugs (repeat), the slot, the columns (repeat), the picker (carriage, arm and gripper), the cartridge frame, the dials (repeat), the rods (repeat) and the hopper.
- Controls: readout plates for tokens, characters per token and the weight count.
- Subject: the chips (repeat) and their cables (tube). The lit part moves between the slot, the winning column, the dials and the cartridge.

**Scene by scene, with one camera across one machine:**

| Scene | What the machine does | Camera |
|---|---|---|
| `app-not-model` | The housing, labelled ChatGPT, opens to show the GPT engine and becomes a car. A Copilot car is driven by the same engine. Claude and Gemini housings open on engines with their own names, then the cars fall away. | Wide on the whole machine. |
| `tokens` | The sentence feeds in and is cut into 5 slugs; "tokenization" is cut into 2; a paragraph is cut beside the characters-per-token readout. | Pushes in on the intake. |
| `next-token` | The slot opens, the columns rise with the real scores, and the picker drops "Paris" in. The loop runs twice more. | Pans along the tray to the columns. |
| `weights` | Documents go into the hopper, the chips light, the dials turn and "Paris" climbs. The cartridge then lifts out. Starts from `untrained`. | Tilts down to the chips, then up to the cartridge. |
| `raw-to-chat` | The leaky-tap prompt gives the raw output, Q&A cards go in, and the same prompt is answered. Three housings with different tools stand on the amber line, the same engine in each. | Pulls back to wide. |

**M-14 · A camera that turns: the director in 3D**

Decided 17 October 2026: the director can turn the camera and the solids, so a scene can go from front-on 2D to isometric, to a plan view or to perspective, with no clear break. This is what the board's brief asks for.

- **In the format, not in a renderer.** The director and the production card write the camera in the scene graph. The Canvas renderer draws it now; the WebGL renderer can draw the same scenes later (`docs/scene-graph.md`). Neither the director nor a scene names the renderer.
- **The camera.** `projection: 'orbit'` with `yaw` and `pitch` in degrees, `fov` (0 is orthographic; above 0 is perspective) and `target`, the point it turns about. All four can be animated, like `at` and `zoom`.
  - Yaw 45 and pitch 35.26 is exactly the looks' isometric view, so isometric scenes carry on unchanged and can turn from there.
  - Yaw 0 and pitch 0 is front-on, flat 2D. Pitch 90 is a plan view.
  - `ground` placements keep meaning the isometric frame pixel, so a layout does not slide as the camera turns.
- **Solids turn.** An entity's `turn` (degrees about x, y and z) turns its box and its children in 3D. Cylinders turn about z only for now.
- **Faces decide their paint.** Under an orbit camera, a box paints the faces turned toward the camera. Each takes the look's top, light-side or dark-side paint by the way it points. So a look's shading holds at any angle, lit from the upper left of the frame as the looks are. A material's `outline` strokes the visible faces.
- **Parts sort every frame.** A group with `sort` draws its children back to front for the current camera. A child's `on` (the part it stands on) always draws first. The machine's parts list gives that order.
- **Words and dials stay on their faces.** An entity's `facing` (its face's normal) hides it when that face turns away. A text's `lay` (the direction it runs) draws it in the face's own plane.
- **What can turn.** Only solids: machines, boxes, cylinders and world-space polygons. Captions, tags and screen graphics keep facing the camera. Most converted look prefabs are flat drawings of solids; they stay drawings until they are rebuilt as solids.
- **The audit** (M-07) checks the drawing order across a sweep of camera angles, not only at the default view.
- **Pulled forward from phase 4 with it:** a line manner for sketched looks (`Theme.line`: wobble along every stroke) and layered face paints. Together they draw the machine in a pencil look ("Penil Drawing").
