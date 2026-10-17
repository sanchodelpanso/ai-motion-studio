**Machines: explaining a thing by building it as a working machine**

Status: **Design proposal, 17 October 2026. Nothing is implemented.** Checked against the working tree at `2320669`, with its uncommitted changes. Prompted by [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy), a Claude skill that "explains an idea by building it as a real, working object". 2D only, on the scene graph path (`src/sg/`). 3D and Blender are out of scope.

Plans carry no engineering time estimates. Section IDs are stable, so comments can refer to them.

**M-00 · Decisions**

The creator decided these on 17 October 2026:

- **Name.** The entity is a **machine**. Files and code follow: `library/machines/`, `src/machine/`, `tools/machine-job.ts`, prefabs named `machine:<id>`.
- **Spike.** The Engine chapter of *Every AI Model, Explained V2* (`storyboards/every-ai-model-explained-2.json`): five scenes, 35–110 s. It is built on a working copy of the board, never on the board itself (M-12).
- **Gate.** *With the sound off, does the chapter's first scene make me want to know what the machine does?*
- **Looks.** Only looks with a scene graph version. The spike uses three: `two-ink-riso-v1` (already a look tried on this board), `white-blue-isomentrics-v1` (isometric) and `futuristic-v2-v2` (technical ink).
- **Who chooses.** Only the creator puts a machine in a video. The visual director never proposes one.
- **Size.** 30–60 parts. A repeat (12 slugs, 48 dials) counts as one part.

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

1. **Truth.** Write the facts, vars, inputs, `step` and tests. The sources are the storyboard's narration and on-screen numbers, which must agree; the creator's note; real tools run once (a tokenizer, a small open model) when the facts are their outputs; and the web, only when asked. Run the tests in the sandbox, and repair until they pass. This step is text only, so it is cheap.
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
