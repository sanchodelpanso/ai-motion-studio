**Array Studio — product, learning, and implementation design brief**

Working title; a proposal for discussion, not a final brand. This document specifies a web app for making data-structure videos and later delivering interactive lessons. No application code is included.

The initial audience is an adult or teenage beginner who can follow everyday arithmetic but has no computer-science background. The first release serves a creator recording a desktop presentation. The visual model and lesson structure should also support a learner on a phone. English is the initial content language; text remains separate from illustrations to support translation later.

**1. Build a visual explanation that can become an experiment.**

The product promise is: “See where information lives, predict what changes, and discover why some operations need more work.”

A successful array lesson teaches a causal chain: equal-size elements occupy consecutive addresses; a known index therefore identifies an address directly; finding an unknown value requires a different operation; preserving order during insertion can require copying several elements.

Use one underlying simulation with different presentations:

| Experience | Primary user action | What the interface provides |
| --- | --- | --- |
| Present | Explain and record | Clean stage, chapter cues, deliberate pacing, repeatable scenes, presenter controls |
| Learn | Watch, predict, explain | Short guided scenes, optional hints, questions at meaningful pauses |
| Explore | Change an input and inspect | Operation controls, examples, undo, memory detail, comparison counts |
| Challenge | Achieve a goal under constraints | A starting state, permitted actions, feedback, a meaningful success condition |

These are product capabilities, not four equally prominent tabs in the first release. Initially expose Present and a limited Explore view. Later, learners arrive at a lesson with “Start lesson” and “Try it yourself”; authoring controls belong in a separate workspace.

The design principle is continuity: the locker a viewer recognizes becomes the array cell a learner manipulates, and the same memory relationship remains visible.

**2. Define what the learner should be able to do.**

After the foundation lesson, a learner should be able to:

1. Distinguish an element's value from its index.
2. Identify valid indices for a given length in this zero-based model.
3. Explain that an array element may occupy several bytes.
4. Calculate an element's starting address when given the base address and element size.
5. Explain why reading a known index differs from searching for a value.
6. Predict which values change after a read or a replacement.

After the operations extension, the learner should also distinguish length from capacity, predict shifts during an ordered insertion or removal, and explain why a dynamic array sometimes allocates a larger block.

Do not make binary arithmetic, programming syntax, or Big-O notation prerequisites. Introduce the everyday explanation first, the visual mechanism second, and the technical name third. Advanced details should answer curiosity without interrupting the beginner path.

Use short segments, put explanations beside the relevant object, and coordinate narration with the visible action. These choices follow the signaling, segmenting, and spatial/temporal coordination principles discussed by Mayer and Moreno; their effectiveness in this particular product still needs learner testing. [Mayer and Moreno, 2003](https://faculty.washington.edu/farkas/TC510-Fall2011/MayerMoreno9WaysToReduceCognitiveLoad.pdf)

**3. Use numbered lockers as the opening analogy.**

Opening narration: “Imagine five identical lockers in a row. Each contains a number. If I tell you which locker to open, you can choose it directly. If I only tell you the number to find, you may have to open several.”

Start with values 18, 7, 42, 11, and 26. Initially describe the first, second, and third positions in ordinary language. Then reveal indices 0–4 and explain that this numbering measures the number of element-width steps from the start. Do not present zero-based numbering as a law followed by every programming language.

| Familiar object or action | Computing concept | Boundary of the analogy |
| --- | --- | --- |
| A connected row of equal-size lockers | A fixed-size array | The visual represents an address layout, not the geometry of a RAM chip |
| A position label | Index | An index is relative to this array |
| The number inside a locker | Value | In the first lesson, values are fixed-width integers |
| The address of the row's first locker | Base address | Addresses and indices are different numbers |
| Equal locker widths | Fixed element size | A value such as 7 occupies the same space as 42 in the chosen type |
| Open a specified locker | Read by index | No character walks past earlier lockers; that would suggest a sequential search |
| Inspect contents until a match appears | Search by value | The initial search assumes an unsorted array and no additional lookup structure |
| Copy contents into later slots | Ordered insertion into an array-backed list | Slot positions stay fixed; the stored values change |

The visual transformation should preserve positions and values: locker details disappear, leaving simple cells; an address ruler appears below; each cell reveals four byte subdivisions. Avoid an unrelated cut to a new diagram that makes the learner rebuild the mapping.

Stop using the analogy when it starts to mislead. Do not explain CPU timing through a person walking, storage through differently sized objects, or physical memory through a literal warehouse floor plan.

**4. Make the memory model explicit and consistent.**

For the foundation, choose a contiguous array of five signed 32-bit integers, with four bytes per element. Use illustrative decimal addresses beginning at 1000. These are simulated teaching addresses, not addresses read from the user's device.

| Index | Value | Starting address | Byte addresses occupied |
| --- | --- | --- | --- |
| 0 | 18 | 1000 | 1000–1003 |
| 1 | 7 | 1004 | 1004–1007 |
| 2 | 42 | 1008 | 1008–1011 |
| 3 | 11 | 1012 | 1012–1015 |
| 4 | 26 | 1016 | 1016–1019 |

The element storage occupies 20 bytes. That figure excludes any runtime metadata or allocator overhead. A byte contains eight bits; introduce that fact briefly, but keep bit patterns out of the default view.

The key relationship is **element address = base address + index × bytes per element**. For index 2: **1000 + 2 × 4 = 1008**. The result is an address; the value stored there is 42. This layout matches the basic contiguous-array model taught in computer-systems courses. [CMU: array allocation and access](https://www.cs.cmu.edu/afs/cs/academic/class/18213-f22/www/lectures/07-machine-data.pdf)

Reveal the relationship in stages: select index 2; bracket two element widths; show an eight-byte offset; resolve the expression to 1008; read 42. The bracket explains distance without implying that the CPU checks preceding values.

Use a small label, “Simplified memory view.” An optional explanation can clarify that on systems using virtual memory, consecutive program addresses need not occupy adjacent physical RAM pages. [Microsoft: virtual address spaces](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/virtual-address-spaces)

Keep three concepts visually separate: index above the cell, value inside it, and address below it. The byte subdivisions are a magnified view of the same storage, not a second copy of the array. Label that relationship explicitly.

When explaining a read, keep the source value visible and show a copy in a small result card. When explaining replacement, change the value without moving the slot or changing its address.

Implementation language is separate from the model being taught. JavaScript's ordinary arrays have engine-specific representations; the app must not imply that its simulated four-byte cells describe all JavaScript arrays. A later language-specific appendix can discuss typed arrays and their binary buffers. [V8: array element representations](https://v8.dev/blog/elements-kinds), [MDN: typed arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Typed_arrays)

**5. Sequence the first video as a nine-minute foundation lesson.**

This is a timing hypothesis for a narrated edit, not an enforced pace for interactive learning.

| Time | Story beat and visible action | Core narration or question | Future interaction |
| --- | --- | --- | --- |
| 0:00–0:30 | Two requests appear: “Open the fifth locker” and “Find 26” | “These can produce the same answer, but how much work do they require?” | Predict which needs more information |
| 0:30–1:20 | Five lockers reveal their numbered contents | “A collection has both positions and values.” | Select the third item |
| 1:20–2:10 | Position labels become indices 0–4 | “Zero means no steps away from the start.” | Match ordinary position to index |
| 2:10–3:20 | Lockers become cells; a four-byte detail appears | “Equal-size elements give every position a predictable address.” | Identify one element versus one byte |
| 3:20–4:20 | Build 1000 + 2 × 4; resolve to 1008 | “We can calculate where index 2 begins.” | Calculate another starting address |
| 4:20–5:20 | Read index 4 directly; then search for 26 from the start | “Knowing where and knowing what are different requests.” | Predict five comparisons in this example |
| 5:20–6:10 | Replace 42 with 99; other values remain fixed | “Changing the contents does not change the position.” | Predict which labels remain unchanged |
| 6:10–7:10 | Attempt index 5 on a five-element array | “Length is a count; the last index is one less.” | Choose a valid index and explain it |
| 7:10–8:15 | Compare direct reads on a small and larger array | “The address calculation follows the same rule as the collection grows.” | Explain the difference from search; optionally reveal O(1) and O(n) |
| 8:15–9:00 | Three recap questions; preview a new item arriving | “What happens when we want to put something in the middle?” | Transfer check and invitation to the operations lesson |

Use brief narration pauses before reveals. In the app, these become explicit prediction states that wait for an answer or a “Show me” action. A viewer may watch the full lesson; an interactive learner controls the pace.

Each independently selectable chapter needs its own starting snapshot. For example, the replacement chapter changes 42 to 99, but jumping back to address calculation restores the chapter's intended values. Do not let a previous demonstration silently corrupt a later one.

Keep full narration in a transcript and caption track. On the stage, use one short takeaway at a time. Captions remain available even when narration repeats visible words.

**6. Treat insertion, removal, and growth as a clearly labeled extension.**

Introduce a new model: an ordered list using an array as its storage. Start with length 5 and capacity 8. The underlying allocation contains eight slots; the list currently uses the first five. Capacity slots are reserved storage, not free memory available to unrelated objects.

Unused capacity uses a hatched surface and the label “Unused.” Never use the number 0 to mean empty: zero is a valid value. An implementation may leave old bits in an unused slot; the learning diagram should distinguish logical membership from raw contents.

The main insertion example begins with [18, 7, 42, 11, 26], length 5, capacity 8. Insert 99 at index 2:

1. Mark index 2 as the insertion position and slot 5 as the available destination.
2. Copy 26 from index 4 to index 5.
3. Copy 11 from index 3 to index 4.
4. Copy 42 from index 2 to index 3.
5. Write 99 at index 2 and update the logical length to 6.

The resulting list is [18, 7, 99, 42, 11, 26]. Report **3 element shifts + 1 insertion write**. Do not call this four CPU instructions. Show copying from right to left so an unread source is not overwritten. In detailed memory view, a copied source persists until a subsequent write changes it; animation must not suggest that reading erases data.

For removal, delete index 2 from that result, copy the three later elements one position left, and reduce length to 5. The previously last logical slot, index 5, becomes unused. Do not imply that deleting an item always releases the allocation or immediately overwrites its bytes. Ordered shifting is the array-based-list behavior illustrated by OpenDSA. [OpenDSA: array-based lists](https://opendsa-server.cs.vt.edu/ODSA/Books/eu_book/html/ListArray.html)

Growth is a separate scene: fill an eight-slot allocation, request one more item, allocate a new sixteen-slot block at a clearly different illustrative base address, copy eight elements, update the list's backing-storage reference, then show the previous block released in the simulation. Write the new item at index 8 and update the length to 9; capacity is now 16. State that doubling is the policy chosen for this example. Some implementations can extend storage in place or use other growth rules.

Do not show ordinary insertion changing slot addresses. Only the explicit reallocation scene changes the backing block's base address.

| Operation in the specified model | Work to visualize | Complexity introduced after the example |
| --- | --- | --- |
| Read or replace a known valid index | Calculate its address and access one element | O(1) |
| Search an unsorted array | Compare values until found or exhausted | O(n) worst case |
| Append with available capacity | Write one element; increase length | O(1) |
| Insert at index i with available capacity | Shift n − i elements, then write | O(n) worst case |
| Remove index i while preserving order | Shift n − i − 1 elements, then reduce length | O(n) worst case |
| Append when growth copies the storage | Copy n elements, then append | O(n) for that append |
| Repeated appends with geometric growth | Many cheap appends, occasional larger copies | O(1) amortized per append |

The complexity model assumes bounded-size elements and counts abstract work as n grows. It is not a wall-clock benchmark. Fixed arrays do not themselves acquire a resize operation; a dynamic container manages replacement backing storage. [Open Data Structures: array-based lists](https://opendatastructures.org/newhtml/ods/latex/arrays.html)

A separate learning beat should explain amortization using a history of append costs. Avoid introducing an unexplained “amortized” badge during the first lesson.

**7. Give the visualization the largest, calmest part of the screen.**

The visual direction is a precise illustrated textbook: warm paper, strong typography, clearly drawn objects, and a small set of functional accents. The creator workspace can have dark graphite controls surrounding the light stage. The recording captures the stage alone.

Authoring layout at wide desktop sizes:

```text
Lesson title                                     Preview / Present
┌──────────────────┬───────────────────────────────┬──────────────────┐
│ Chapters         │ Question / learning objective │ Scene properties │
│                  │                               │                  │
│ Lockers          │        ARRAY / ANALOGY        │ Values           │
│ Indices          │                               │ Selected index   │
│ Memory           │     Linked memory detail      │ Visible layers   │
│ Read vs search   │                               │ Narration cue    │
│ ...              │       One-line takeaway       │ Timing / holds   │
├──────────────────┴───────────────────────────────┴──────────────────┤
│ Previous beat   Play / pause   Next beat   Timeline   Speed  Reset  │
└───────────────────────────────────────────────────────────────────┘
```

At roughly 1600 pixels and wider, start with a 220-pixel chapter rail and a 280-pixel inspector; allocate the remaining width to the stage. At smaller desktop widths, collapse the inspector into a drawer before making stage text too small. Treat these as starting layout values to validate with real content.

The clean 1920 × 1080 stage has four stable regions: a short question near the top, the array in the middle, an optional memory explanation immediately below, and a takeaway above the reserved caption area. Keep essential content about 96 pixels from the left/right edges and 72 pixels from the top. Reserve approximately 140 pixels at the bottom for captions or playback overlays. These are internal composition guides, not platform guarantees.

A foundation memory scene should read approximately as follows:

```text
Where does index 2 begin?

Index                 0       1       2       3       4
Value               [18]    [ 7]    [42]    [11]    [26]
Start address       1000    1004    1008    1012    1016
                                    ↑
                         1000 + 2 × 4 = 1008

Each element uses 4 bytes. The value at index 2 is 42.
```

The final UI should use drawn cells and aligned labels rather than this text sketch. Byte-level detail appears only for the selected element or in a dedicated zoom. Do not show a full byte grid, formula, operation trace, code panel, and analogy simultaneously.

Learner layout is simpler: progress and the current question above the stage; playback and step controls below; explanation and optional details underneath. In Explore, add one operation panel with an operation selector, index/value inputs when relevant, and one primary action. An advanced memory toggle should not reset the simulation.

For phones, place controls below the visualization and show the memory explanation as a focused detail panel. Preserve array order. If the full array does not fit at a readable size, use a horizontal viewport with explicit “Earlier indices” and “Later indices” controls and a range label, such as “Indices 0–4 of 12.” Do not wrap a one-dimensional array into an unexplained two-dimensional grid. Video framing and responsive lesson framing are separate layouts over the same scene state.

**8. Establish a small semantic design system.**

The following are proposed tokens. Verify actual color pairings, sizes, and focus states during design review; this document does not claim a completed accessibility audit.

| Role | Starting token | Use |
| --- | --- | --- |
| Stage background | #F7F5EF | Warm, quiet canvas |
| Raised surface | #FFFFFF | Cells and compact explanation cards |
| Primary ink | #17212B | Values, primary labels, main text |
| Secondary ink | #536171 | Supporting labels and instructions |
| Structural outline | #7A8796 | Meaningful cell boundaries |
| Active/read | #2355D6 | Selected index, read target, primary action |
| Written/complete | #087E76 | A completed write or successful result |
| Copy in progress | #975C08 | Copy path and pending destination |
| Invalid | #B43F42 | Bounds marker and actionable error explanation |
| Memory annotation | #7245B5 | Address formula or selected address relationship |

Every semantic color needs a second signal: a label, arrow, outline, icon, or pattern. A read target has a strong outline and a “Read” label; an unused slot is hatched; an invalid index shows a boundary marker and text. Avoid rainbow coloring by index or value. Selection is independent of transient operation state: a selected cell can remain outlined while a copy path is amber.

Use a readable sans-serif family for narration and UI, with tabular numerals or a monospace companion for values, indices, addresses, and formulas. Final font selection should follow a sample with 0/O, 1/l, negative numbers, and multi-digit addresses. Self-host the chosen assets for predictable recording.

| Element | Interactive interface starting size | 1080p stage starting size |
| --- | --- | --- |
| Scene question | 28–36 px | 52–64 px |
| Array value | 28–40 px | 64–80 px |
| Index | 16–20 px | 36–40 px |
| Address / formula | 16–20 px | 36–44 px |
| Explanation | 18–20 px | 36–44 px |
| Secondary editor label | 14–16 px | Excluded from recording |

Use a spacing scale of 4, 8, 12, 16, 24, 32, 48, and 64 pixels. Start with a 10-pixel cell radius and 16-pixel panel radius. Use restrained shadows only where they clarify an overlay. Keep array cells equal in width regardless of value length. If labels no longer fit, adjust the viewport or zoom; never make larger values look as if they occupy more bytes.

The component inventory should remain small: array slot, value token, index label, address label, byte detail, base-address marker, copy connector, comparison marker, length/capacity bracket, work counter, takeaway, prediction card, scene timeline, and playback controls.

Specify each component's default, focused, selected, active, completed, disabled, and invalid states where applicable. Provide full textual operation feedback in addition to the stage graphics.

**9. Make motion explain a state change.**

Use a consistent sequence: establish the starting state, identify the target, ask for a prediction when appropriate, perform one meaningful action, hold the result, and explain what changed.

| Event | Motion rule |
| --- | --- |
| Read by index | Highlight the target directly; reveal a result copy without traversing earlier cells |
| Search by value | Advance one comparison marker at a time; increment the comparison count at the matching beat |
| Replace | Hold slot and address still; change only the stored value and write annotation |
| Ordered insertion | Animate the affected copies from right to left; maintain fixed slot geometry |
| Ordered removal | Animate copies from left to right into the gap; update logical length |
| Growth | Show two allocations long enough to compare them; copy, switch the reference, then release the old block in the simulation |
| Layer reveal | Keep cell alignment stable so the analogy and memory stay connected |

Starting timing values: 120–180 ms for ordinary UI feedback, 250–400 ms for a highlight, 500–800 ms for a teaching copy, and 600–1200 ms for a result hold. Narration timing takes priority over these defaults. Provide 0.5×, 1×, 1.5×, and 2× speed settings, plus stepping through meaningful beats.

Avoid bouncing, constant ambient animation, rapidly flashing errors, and decorative camera travel. Reduced-motion mode uses static before/after states, arrows, and textual steps while preserving the lesson. Respect the system preference and offer an explicit control. [W3C: animation from interactions](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions)

Pause must freeze the displayed operation; replay and seeking must restore the intended state. An animation is presentation, not the authority on which values exist.

**10. Specify interaction behavior before implementation.**

| Situation | Expected behavior |
| --- | --- |
| Learner selects a cell | Show its index and value; show its address when memory detail is enabled |
| User requests an invalid index | Explain the valid range and preserve the array |
| User submits an invalid value | Keep the input editable and explain the chosen integer model's restriction |
| Another operation is requested during playback | Pause for an explicit new action or disable conflicting controls with a reason; never silently overlap mutations |
| User goes back one beat | Reconstruct that beat, including highlights and counters |
| User edits a previous state | Start a new operation history from that point; do not append to an incompatible future |
| User resets | Restore the current example; do not erase unrelated learning progress |
| User enables memory detail | Reveal another representation of the current state without rerunning the operation |
| Value is absent during search | Finish with “Not found after 5 comparisons” for the five-element example |
| Duplicate values exist | Select by slot/index and track element identity internally; do not merge matching values |
| Length is zero | Show an empty-state explanation and valid next actions; do not invent a valid index |

Read, replace, and remove use indices 0 through length − 1. Insertion allows positions 0 through length, including the end. Fixed-array and array-backed-list scenes must clearly expose their different permitted operations.

Prefer verbs such as “Read index,” “Find value,” “Replace,” and “Insert here.” A beginner should not need to know that an operation might be called get, set, or splice in a language API.

**11. Design games around reasoning, then add progression.**

The learning loop is observe → predict → act → inspect the consequence → explain → retry a changed example. Worked examples should gradually give way to independent attempts.

| Challenge | Example goal | What it measures | Feedback |
| --- | --- | --- | --- |
| Find the position | Select index 3 without confusing it with value 3 | Index versus value | Identify the selected slot and its contents |
| Address detective | Base 2000, four bytes per element: locate index 3 | Transfer of the address relationship | Show three element widths leading to 2012 |
| Search budget | Find 26 in the original five-element sequence; predict comparisons | Direct access versus unsorted search | Reveal the five comparisons in order |
| Make room | Insert 99 at index 2 without losing a value | Copy order and preservation | Explain which source a premature write would overwrite |
| Capacity planner | Predict what the ninth append needs after eight slots are filled | Length, capacity, and growth | Separate the allocation/copy work from the insertion write |
| Explain the tradeoff | Choose between workloads dominated by indexed reads or middle insertions | Causal explanation | Connect the choice to the operations just observed |

For the insertion puzzle, reward preservation of the original values and the correct shift sequence. Do not equate faster clicking with better understanding. Optional efficiency scores may count element copies once the learner understands the rules.

A hint ladder should become progressively more concrete: restate the goal; highlight the threatened source; demonstrate one copy; offer a full worked solution. A supported success and an independent success can be recorded separately without shaming the learner.

Use feedback such as “That is the third position; its index is 2” or “Writing there now would overwrite 42. First make a copy to the right.” Avoid “Wrong!” without a mechanism to inspect.

Progress is based on demonstrated concepts. A useful mastery signal is success on a changed example plus a correct explanation. Completing an animation alone does not show understanding. Accounts, streaks, competitive leaderboards, and social features are outside the first build.

**12. Prefer 2D; require a teaching purpose for 3D.**

This is a design recommendation based on the information being explained, not a claim that 2D always produces better learning outcomes.

| View | Strength | Cost or ambiguity | Recommendation |
| --- | --- | --- | --- |
| Flat 2D | Keeps positions, addresses, formulas, and shifts aligned; supports readable labels | Less cinematic by itself | Default for arrays and most operation explanations |
| Shallow depth drawn in 2D | Can make the locker-to-cell reveal visually memorable | Can make front and back faces compete with labels | Optional illustration treatment; keep the working view flat |
| Interactive 3D | Useful when spatial relationships are part of the subject | Occlusion, camera control, smaller labels, harder mobile input, additional accessibility work | Separate later experiment |

Good later candidates for 3D are voxel arrays, three-dimensional grids, or a lesson that explicitly connects tensor coordinates to a linear offset. A two-dimensional matrix normally starts with a flat grid and a flattened memory row. Trees and graphs do not automatically benefit from a third dimension.

An optional depth reveal must return to a consistent reading orientation before calculation begins. If a later 3D renderer is justified, an orthographic camera can keep apparent object size constant with depth; it does not solve occlusion or labeling. [Three.js: OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html)

Evaluate any 3D prototype on the same learning question as its 2D alternative. Ask whether beginners answer more accurately, explain the mapping more clearly, and can operate the view without help. Do not make a 3D engine a prerequisite for the array MVP.

**13. Separate simulation, lesson, and rendering in the future implementation.**

D3 is a good candidate for the visualization layer because it works with SVG and Canvas and can be combined with an application framework. Start with SVG for the small, carefully labeled teaching scenes. Use ordinary HTML for controls, forms, explanations, and the accessible alternative view. [D3: what is D3?](https://d3js.org/what-is-d3)

Proposed stack: TypeScript for explicit domain data; a small React application for the workspace and lesson interface; SVG with selected D3 layout/interpolation utilities for the stage. The framework choice is secondary to the state boundaries. There is no existing application architecture in this workspace that needs to be preserved.

The planned layers are:

1. **Domain state:** allocation identity, element size, illustrative base address, slots, logical length where relevant, capacity, and model type. Keep this independent of pixels, playback speed, and narration.
2. **Operation trace:** meaningful events such as select target, read, compare, copy, write, update length, allocate, and change backing storage. Record enough state to reconstruct every instructional beat.
3. **Lesson definition:** initial snapshot, scene objectives, visible layers, narration, holds, questions, hints, and allowed actions. Store content as data rather than a chain of click handlers.
4. **Playback controller:** current lesson time, selected beat, speed, pause state, and seek behavior. It maps a trace to a visible frame.
5. **Renderer:** draws the current state and annotations. SVG is the first renderer; a later 3D view would consume the same domain state where appropriate.
6. **Interaction and assessment:** converts learner intent into permitted operations, checks predictions, and associates errors with concepts.

Assign stable identities to allocations, slots, and values as needed. A slot belongs to an allocation and has a fixed index/address relationship; a tracked value may be copied to another slot. Repeated numeric values must not become rendering keys.

Use a single ownership model for SVG elements. If React owns the elements, D3 supplies calculations and interpolated properties; do not let both independently mutate the same nodes.

Ordinary D3 transitions animate changes over time, but a recordable lesson also needs reproducible backward seeking. Derive each frame from lesson time and stored state instead of making chained transition completion callbacks the simulation's source of truth. This is an architectural recommendation, beyond D3's basic transition facility. [D3: transitions](https://d3js.org/d3-transition)

Keep all input, undo, and capture behavior tied to the same trace. A wrong answer must not silently mutate the correct state unless the activity explicitly permits experimentation with incorrect steps.

**14. Treat video capture as a first-class workflow.**

The creator selects a chapter, loads its deterministic starting state, checks the narration cue, enters clean presentation, and records. They can hold at a beat, restart a take, or return to a named point without rebuilding the scene.

The first recording workflow uses a browser presentation surface and external capture. Provide full-stage presentation, automatic cursor hiding after inactivity, keyboard playback/step controls, stable type, and an exact scene reset. If recording requires separate notes, an optional presenter view should remain outside the captured surface.

Use a 1920 × 1080 design coordinate system that can scale to other capture resolutions. Load fonts before showing a recording-ready state. Avoid network-dependent assets, unpredictable randomness, and layout changes during a take. Keep random examples seeded and separately selectable from the scripted examples.

Later export can use fixed-time frame rendering with separately synchronized audio and captions. A deterministic simulation helps make this possible, but direct video export is its own engineering task involving frame capture, encoding, and audio timing. Do not imply that selecting D3 provides an export pipeline.

Plan 9:16 content as a separate composition: fewer simultaneous cells, larger labels, and focused memory detail. Cropping the widescreen lesson will not preserve all the information.

**15. Include accessibility and comprehension in the foundation.**

Target WCAG 2.2 AA for the application. At minimum, verify 4.5:1 contrast for normal text, 3:1 for qualifying large text, and the appropriate non-text contrast for essential controls/graphics. Use a product target of at least 44 × 44 CSS pixels for primary interactive controls; that is larger than the general AA minimum target-size requirement. Every drag interaction also needs an alternative that works without dragging. [W3C: WCAG 2.2](https://www.w3.org/TR/WCAG22/)

Provide a keyboard path through operations and prediction choices; visible focus; text labels for icon controls; and no essential information available only on hover. Prevent playback shortcuts from interfering with typing in an input. Avoid moving keyboard focus just because an animation advances.

Offer a semantic text/table view of index, value, and address, with a short operation summary. Announce meaningful completed changes, such as “Index 2 changed from 42 to 99,” instead of flooding a screen reader with every animation frame. Make prediction and feedback text accessible independently of the graphic.

Always provide pause and step controls, captions, a transcript, and reduced-motion presentation. Applicable automatic motion also needs a pause/stop mechanism. [W3C: Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)

Keep complexity notation and code optional. Define unfamiliar terms on first use: “contiguous” means consecutive with no gaps between these elements; “capacity” means the number of element slots reserved for the list.

**16. Implement in small releases with explicit exit criteria.**

These are planning ranges for one experienced frontend developer with timely design/content review. They are not delivery commitments; animation polish and learner feedback are the largest uncertainties.

| Phase | Deliverable | Exit criterion | Indicative effort |
| --- | --- | --- | --- |
| 0 — Teaching and visual prototype | Final foundation script, 6–8 key frames, sample narration, token/component specifications | A small beginner review can distinguish index, value, and address; major misconceptions are documented | 3–5 working days |
| 1 — One complete scene | Fixed-array model, read-by-index trace, memory view, pause/step/reset/seek | The same chosen beat always produces the same state; address calculation and boundaries are correct | 4–6 days |
| 2 — Recording MVP | Locker reveal, index/address lessons, read/search/replace/bounds, chapter presets, clean stage | A full foundation video can be recorded without editing app internals between takes | 6–10 days |
| 3 — Operations extension | Array-backed list, ordered insertion/removal, capacity and growth | Traces preserve values and order; counts match the examples; model changes are clear | 5–8 days |
| 4 — Interactive learning | Predictions, hint ladder, responsive lesson layout, accessible text view, local progress | Beginners complete representative tasks without facilitator control; keyboard and reduced-motion paths work | 5–8 days |
| 5 — Challenges | A small mission set, concept-level assessment, replay and retry | Changed examples distinguish independent understanding from memorized clicking | 5–8 days |

Basic keyboard controls, semantic labels, and reduced-motion support start in Phase 1; Phase 4 expands and validates them across the learner experience. Phase 0 should include a short recorded prototype viewed at typical phone playback size.

Phase 2 is the first useful release. It can serve the YouTube workflow before insertion challenges or an account system exist. Automated export and 3D exploration are later proposals with separate scope decisions.

Acceptance checks should cover real failure modes: incorrect address stride; confusing length with last index; out-of-range access; duplicate values; an insertion that overwrites unread data; logical deletion versus released storage; wrong comparison counts; inconsistent state after repeated seeking; and geometry that becomes unreadable in capture.

For implementation, use unit checks for domain operations and trace invariants, a few end-to-end scenarios for playback/seek/reset, and visual inspection of named teaching frames. Include empty and one-element lists, full capacity, first/last insertion positions, not-found searches, and negative/duplicate values. Do not use animation smoothness alone as evidence of correctness.

As performance targets, aim for stable animation at 60 frames per second on the agreed recording machine and responsive input for teaching scenes with roughly 5–12 visible elements. Demonstrations of much larger n should use grouping and an explicitly explained overview instead of thousands of tiny labels. Measure actual performance before claiming those targets are met.

**17. Evaluate understanding before expanding the catalog.**

Recruit approximately five representative beginners for an initial qualitative round. Ask them to think aloud through: selecting index 2; explaining why it is the third position; finding its address; comparing a known-index read with a search; and predicting the first copy in an insertion.

Record misconceptions, requests for help, first-attempt outcomes, and whether explanations mention the actual mechanism. Use changed values and addresses for transfer checks. A second short session can test whether the explanation persists after a delay. This small pilot is diagnostic, not statistical proof of educational impact.

Suggested internal gate: at least four of five participants complete the core index/address tasks without a facilitator correcting the model, and no repeated critical misconception remains unresolved. Treat this as a product decision rule, not a research finding. Revise and retest if the memory view is interpreted as extra storage, if direct access looks sequential, or if animation hides destructive overwrites.

Only after the shared scene model and array lessons work should the app add linked lists, stacks, queues, trees, or sorting. Preserve the visual meaning of read, write, compare, copy, and address across modules. Avoid building a universal data-structure editor before the first learning story is clear.

The recommended first prototype is a 60–90 second sequence: **lockers → indices → four-byte memory layout → read index 2 → contrast with finding 42**. Its review should resolve visual tone, analogy clarity, mobile video readability, and whether viewers understand the reason direct access works. That is the smallest meaningful proof of the product's direction.
