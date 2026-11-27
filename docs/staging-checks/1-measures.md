# Part 1. Measures at creation (app code, 3D takes)

Read [README.md](README.md) first. This part adds checks that need no model and run when a 3D take is made. It is
written for every 3D board, not only AI app v2: nothing here names that board's parts.

## A0. Files

| File | New or changed | What |
|---|---|---|
| `src/mg/own.ts` | new | the owner map: who shows in every cell of the frame, how much of each node is hidden and by whom |
| `src/mg/attention.ts` | new | the attention map: where the picture's weight sits, and each node's share of it |
| `src/mg/annotate.ts` | new | a frame with the map, the subject's box and the findings drawn on it |
| `src/mg/render3d.ts` | changed | `Renderer3D.plate()`: the world drawn with no node in it |
| `src/mg/render3d-page.ts` | changed | `Frames3DInput.own`; `Frame3D.own`; `window.__mg3d.annotate` |
| `src/mg/crossings.ts` | changed | words partly covered, words hidden while shown, who covers them |
| `src/mg/plan3d.ts` | changed | export `footprints(r)`: each node's outline on the ground |
| `src/mg/types.ts` | changed | `Sequence.focus`, `Sequence.allow`, `Instance.rel` |
| `src/mg/edit.ts`, `src/mg/validate.ts` | changed | know the three new fields; warn when `rel` names a node that is not there |
| `src/mg/sequence-prompt.ts` | changed | a few lines telling the sequence agent about `focus` and `rel` |
| `tools/motion/frames.ts` | changed | `own` passed through `drawSequenceFrames`; `DrawnFrame.own` |
| `tools/storyboard-api/motion.ts` | changed | `own` on the frames route; the new `…/compose` route |
| `tools/motion/compose.ts` | new | the measures: sampling, focus, events, findings, the report |
| `tools/motion/rules.ts` | changed | `DesignRules.limits`, `DesignRules.symbols` |
| `tools/motion/watch.ts` | changed | `craftFound` can leave out its rectangle overlap kinds |
| `tools/motion/sequence-agent.ts` | changed | 3D takes: compose findings sent back once |
| `tools/chat/review-loop.ts` | changed | `measureFaults` uses compose in place of rectangle overlaps |
| `mcp/chat-server.ts` | changed | the look tool reports composition |
| `scripts/compose.ts` | new | the command line: one take, or the whole video |
| `scripts/ai-app-v2.mjs` | changed | `check`, run by `write` |

Batch the saves under `src/` and `tools/` (each one restarts the API).

## A1. The owner map (`src/mg/own.ts`)

### What it answers

For one drawn frame: for every node, how many cells its silhouette covers drawn alone (nothing in front), how many of
those lie inside the frame, how many actually show, and which other nodes cover the rest. Exact to the cell, where the
existing `Renderer3D.nodes()` only has bounding rectangles and five sample rays (`covered()`).

### Types

```ts
/** One node in one frame, measured in cells of the owner grid. */
export interface OwnNode {
  id: string; type: string;
  /** cells its silhouette covers drawn alone, in the padded view (the frame and a margin round it) */
  full: number;
  /** of those, inside the frame */
  inFrame: number;
  /** cells of the frame where it is what shows, with everything drawn */
  seen: number;
  /** who covers it: cells of its in-frame silhouette that show another node, by that node's id */
  by: Record<string, number>;
  /** the bounds of its silhouette in frame px, [x, y, w, h]; may run past the frame */
  box: [number, number, number, number];
  /** the bounds and the middle of what shows of it, frame px; left out when nothing shows */
  seenBox?: [number, number, number, number];
  centre?: [number, number];
  /** kept in place on the frame whatever the camera does (params.top or params.hud): a status tag */
  held?: true;
  /** its share of the frame's attention, 0–1 (set by attention.ts) */
  weight?: number;
}
export interface OwnFrame {
  /** the frame in cells, [columns, rows] */
  grid: [number, number];
  /** the margin drawn round the frame, as a share of it (0.25) */
  pad: number;
  nodes: OwnNode[];
  /** the share of the frame no node shows in (paper, shadows, glows, lines) */
  free: number;
  /** meshes left out because the pass could not draw them, named once each */
  skipped?: string[];
}
/** The frame's owners kept in the page for attention.ts: 0 nothing, k the node nodes[k - 1]; rows from the top. */
export interface OwnMap { frame: OwnFrame; owner: Uint16Array }
export function ownOf(r: Renderer3D, state: FrameState, o?: { long?: number; pad?: number }): OwnMap;
```

`long` is the grid's longer side in cells (default 320, so 320 × 180 for a 16:9 frame; a vertical board's
`r.framePx` gives 180 × 320). `pad` defaults to 0.25.

### How it is drawn

`Renderer3D` already exposes what is needed: `renderer`, `scene`, `camera`, `framePx`, and `shown()` (every built node
that shows, with its root object). Call `ownOf` after the frame was drawn, so every part's `update` has run and the
camera is set.

1. **Which nodes.** From `state.layers` (walk children too), a node counts when its alpha times its parents' is at
   least 0.5 and it has started to show: the same reveal test as `Renderer3D.nodes()` (`ch.write ?? ch.draw` above
   0.001, `ch.erase` below 0.999). Map each root object from `r.shown()` to its id; a mesh belongs to the nearest
   ancestor that is a node's root (as `ownerOf` in `crossings.ts` does), so a child node owns its own meshes.
2. **Which meshes own cells.** Traverse `r.scene` once:
   - a mesh, sprite, line or points object under no node (the look's paper, its shadow catcher) is hidden for the pass;
   - sprites, `Line`, `LineSegments2` / `isLine2` and `Points` are hidden: light and drawn edges are not things;
   - a mesh whose material is transparent, writes no depth and has no canvas for a map (`map.image` is not a canvas, or
     there is no map) is hidden: a pool of light on the paper;
   - a mesh whose material's opacity is under 0.5 is hidden;
   - `userData.noOwn` hides a mesh on a look's say-so; `userData.own` keeps one in;
   - every other mesh is drawn with the id material below. A material with a map counts its alpha when the original
     is transparent or has `alphaTest`: a print owns only where it is printed.
   Remember each object's `visible` and each mesh's `material` and put both back in a `finally`.
3. **The id material.** One `THREE.ShaderMaterial` per node (and per map), made for the pass and disposed after:

   ```glsl
   // vertex: copy the include list from THREE.ShaderLib.depth.vertexShader of the installed three (0.186) so that
   // instancing, skinning and morphs are handled; keep its own uv varying out and add this one
   uniform mat3 uvT; varying vec2 vOwnUv;
   void main() {
     vOwnUv = (uvT * vec3(uv, 1.0)).xy;
     #include <skinbase_vertex>
     #include <begin_vertex>
     #include <morphtarget_vertex>
     #include <skinning_vertex>
     #include <project_vertex>      // applies instanceMatrix under USE_INSTANCING (the crowd is an InstancedMesh)
   }
   // fragment
   uniform vec3 idc; uniform sampler2D map; uniform float useMap; uniform float cut; uniform float opacity;
   varying vec2 vOwnUv;
   void main() {
     if (useMap > 0.5 && texture2D(map, vOwnUv).a * opacity < cut) discard;
     gl_FragColor = vec4(idc, 1.0);
   }
   ```

   Node k (from 1) is the colour `(k & 255, k >> 8, 0) / 255`. Copy from the original material: `side`, `depthTest`,
   `depthWrite`, `transparent`, `polygonOffset` and its two numbers; set `blending: THREE.NoBlending`. Copying
   `transparent` and `depthTest` keeps three's own draw order, which matters here: a standing label and the held status
   tag are drawn with `depthTest: false` over everything (`parts/label/label.js`, `parts/pill/pill.js`), and a print
   lies on its body by polygon offset without writing depth. `uvT` is the map's `matrix` (identity without one), `cut`
   0.5, `opacity` the original's.
4. **The view with a margin.** Target size `tw = gw·(1 + 2·pad)`, `th = gh·(1 + 2·pad)`. Widen the camera with
   `camera.setViewOffset(gw, gh, -gw·pad, -gh·pad, tw, th)` and `updateProjectionMatrix()`; it works for both the
   perspective and the orthographic camera in three 0.186. Afterwards `clearViewOffset()` (or put back the view it had)
   and update again.
5. **The target.** `new THREE.WebGLRenderTarget(tw, th, { type: UnsignedByteType, format: RGBAFormat, depthBuffer: true,
   minFilter: NearestFilter, magFilter: NearestFilter })`, no multisampling, so ids never blend.
6. **State to set and put back:** `renderer.getRenderTarget()`, the clear colour and alpha (set to `0x000000`, 0),
   `scene.background` (null for the pass), `scene.overrideMaterial` (null), `renderer.shadowMap.autoUpdate` (false for
   the pass, as the look's ink prepass does in `library/looks3d/porcelain-iso/look.js` `__inkPrepass`).
7. **The pass with everything**: `setRenderTarget(rt)`, `clear()`, `render(scene, camera)`,
   `readRenderTargetPixels(rt, 0, 0, tw, th, buf)`. Rows come bottom first; flip when indexing. Decode
   `k = buf[i] | buf[i + 1] << 8`. Fill `owner` for the frame's cells (the middle `gw × gh` of the target).
8. **One pass per node, alone**: every other node's meshes invisible (toggle per mesh, not per root, so a child node can
   be drawn without its parent's own meshes), render, read. From it: `full` (cells set), `inFrame`, `box` (the bounds,
   converted to frame px: `x_px = (x_cell − gw·pad) · FW / gw`), and for each of its in-frame cells: the owner in the
   pass with everything is itself (`seen`), another node (`by[that]`), or nothing (count it as seen).
   `seenBox` and `centre` come from the cells of the first pass it owns.
9. A node whose `full` is under 12 cells is left out of `nodes` (not on screen in any sense that can be judged).
10. `held` when the layer's `params.top` or `params.hud` is truthy.

Cost: one small draw per shown node plus one, each 480 × 270. With 40 nodes that is well under half a second.

### Check it before going on

Draw `launch@paper` at take time 5.14 (video 0:58.9) with `own: true` and read the numbers against the picture: the
crowd `friends` must be mostly hidden by `phone`; `phone`'s box must be the phone, not the whole frame. Then
`open@paper` at 34.5: each `scar-N` mostly hidden by `logo-N`. Then `launch@paper` at 78.0 (video 2:11.8): `pg` and
`bucket` must *not* cover each other.

### If the GPU pass cannot be made to work

Fallback, slower and coarser: a grid of 96 × 54 rays through the frame with `THREE.Raycaster`, each taking the first
hit that shows (reuse `shows()` from `Renderer3D.covered`), which gives `seen`; `full` from the same grid with every
other node hidden. Keep the same `OwnFrame` so nothing downstream changes. Use it only if step 3 fails on a look after
a real attempt; say so in the report.

## A2. Words covered (`src/mg/crossings.ts`)

`measurePrints()` already carries every printed word into the frame and can test whether a point of a print is behind
something solid (`hidden(p, mesh)`, line 259). It tests only a word's middle, to drop words wholly hidden. Extend it:

1. Make `hidden` return the object that covers (or null) so the finding can name the node (`ownerOf`).
2. A word whose print is drawn with `depthTest: false` is never hidden (it is drawn over everything).
3. For each word on the frame, test seven points along its middle line (at 1/14, 3/14 … 13/14 of its width).
   - All hidden by a node other than the word's own: **`hid`**: `"10 friends" (l-friends) is hidden behind phone
     (phone).` Today such a word is dropped without a word; keep dropping it from `words`, and report it.
   - Some hidden: **`cover`**: `"Object Storage" (l-s3) is partly covered by ok-s3 (status): about 2 of its 14 letters,
     at x 71%, y 88%.`
   - Covered by its own node (a print on a face turned away): not reported.
4. Both go into `crossings` (so every existing reader gets them) with stable beginnings the keys can be cut from:
   `hid|<word's node>|<covering node>` and `cover|<word's node>|<covering node>`. `crossKey()` in
   `tools/chat/review-loop.ts` makes keys from crossing lines today; make sure the two new lines key the same however
   the percentages move.

## A3. The attention map (`src/mg/attention.ts`)

### What it answers

Where the picture's visual weight sits, as a grid, and how much of it each node holds. No model: weight is what
differs from the empty world, what is coloured, what has fine detail, and what moves.

### Inputs, all in the render page

- the frame as drawn into the 2D canvas `out` (the world and the kit's 2D layers over it);
- the **plate**: the same view with no node in it. Add to `Renderer3D`:

  ```ts
  /** The world with no node in it, under the last frame's camera, drawn into a 2D canvas of the frame's size:
   *  what the picture is before anything is put in it (the attention map's ground). */
  plate(c: CanvasRenderingContext2D): void
  ```

  It sets every built root invisible, draws as `frame()` does (`compiled.render` when the look has one), copies the
  WebGL canvas into `c` at `framePx`, and puts visibility back in a `finally`. Shadows go with the nodes, so a shadow
  counts as weight, which is right.
- the frame `dt` seconds earlier (0.2), when motion is asked for;
- the `OwnMap`.

### The map

Bring each canvas down to the owner grid with `drawImage` and read it. Per cell, in CIE Lab:

| Term | Value | Notes |
|---|---|---|
| ink | `clamp(ΔE(frame, plate) / 40, 0, 1)`, and 0 under 0.09 | the grid lines and a vignette stay paper |
| colour | `clamp((chroma(frame) − chroma(plate)) / 30, 0, 1)` | accents draw the eye in a pale look |
| detail | `clamp(|∇L| / 12, 0, 1)` where ink is above 0 | type and fine drawing |
| motion | `clamp(ΔE(frame, earlier) / 25, 0, 1)` less the frame's median, not under 0 | the median takes the camera's own travel out |

`A = 0.35·ink + 0.2·colour + 0.15·detail + 0.3·motion`; without the earlier frame, `0.5·ink + 0.3·colour +
0.2·detail` (the weights the prototype in the README's evidence table used).

```ts
export interface Attention {
  /** the map for a picture or a report: [columns, rows] and its cells, 0–255, rows from the top (64 × 36) */
  cell: [number, number]; grid: number[];
  /** the sum of A over the frame before scaling: near 0 is an empty frame */
  total: number;
  /** the middle of the weight, frame px */
  centre: [number, number];
  /** the box holding the middle 90% of the weight on each axis, frame px */
  box: [number, number, number, number];
  /** the share in each third, left to right and top to bottom */
  thirds: { x: [number, number, number]; y: [number, number, number] };
  /** the share of the frame's cells with A above 0.12 */
  covered: number;
  /** the share of the weight in cells no node owns (shadows, lines, glows, the kit's 2D layers) */
  loose: number;
}
export function attentionOf(pic: HTMLCanvasElement, plate: HTMLCanvasElement, earlier: HTMLCanvasElement | null, own: OwnMap): Attention;
```

`centre`, `box`, `thirds` and `covered` leave out cells owned by a held node (the status tag is not part of the
composition). `attentionOf` also sets `weight` on every node of `own.frame.nodes`: the sum of `A` over the cells it
owns divided by the frame's total.

## A4. Through the page, the frames route and its callers

- `src/mg/render3d-page.ts`: `Frames3DInput.own?: boolean | { long?: number; pad?: number; motion?: number; foot?: boolean }`
  and `Frame3D.own?: OwnFrame & { attention?: Attention; foot?: Record<string, [number, number][]> }`. In `frames()`,
  for each time when `own` is set and no camera cut is playing (`cutPlaying`):
  1. when `motion` is set (seconds, 0.2): draw the take at `max(0, t − motion)` into a scratch canvas first;
  2. draw `t` as now; the picture, `sig`, `nodes`, `crossings`, `words` are taken as now;
  3. `r.plate(…)` into a second scratch canvas;
  4. `ownOf(r, state, …)`, then `attentionOf(out, plate, earlier, map)`;
  5. when `foot` is set: `footprints(r)` (below).
  Wrap 3–5 in a try: a failure sets `own: { grid, pad, nodes: [], free: 0, skipped: [message] }` and never loses the
  picture.
- `src/mg/plan3d.ts`: export `footprints(r: Renderer3D): Record<string, [number, number][]>`: each shown node's outline
  on the ground (world x, z), from the same `ownMeshes` and `measure` that `planOf` uses (read lines 52–105 first).
- `tools/motion/frames.ts`: `drawSequenceFrames(…, { own })` passes it in `Frames3DInput`; `DrawnFrame.own`.
- `tools/storyboard-api/motion.ts`, the frames route (line 711): accept `own` (true, or the object) and return
  `own` on each frame. Document it in the route list at the top of the file. Keep the cap of 12 times a call.
- `window.__mg3d.annotate` (A7).

## A5. Focus and relations in the take

The measures need two things a renderer cannot know: what the voice is on, and which thing a label or an arrow belongs
to. Both are data in the take.

### `src/mg/types.ts`

```ts
// in Sequence
/** What the voice is on, stretch by stretch, on the take's clock (seconds): the nodes a viewer should be looking at.
 *  The measures judge composition against it (tools/motion/compose.ts); left out, it is guessed from what moves. */
focus?: { at: [number, number]; ids: string[]; why?: string }[];
/** Findings of the measures that are meant here, by key ("hidden|crowd|gate"), each with the reason. They are listed
 *  as allowed, with the reason, and gate nothing. */
allow?: { key: string; why: string }[];

// in Instance
/** What it is to the other nodes, for the measures; a part never reads it. */
rel?: {
  /** the node it names (a label), stands for (a logo), marks (a status coin) or will become (a slot) */
  of?: string;
  /** a link's two ends (a track, a path) */
  from?: string; to?: string;
  /** what it is in the picture */
  role?: 'name' | 'logo' | 'link' | 'slot' | 'hud' | 'mark' | 'aside' | 'payload' | 'field';
  /** it stands on or in this node by design: one hiding part of the other is meant */
  on?: string;
  /** it is meant to run past the frame's edge (a crowd, a field) */
  bleed?: true;
};
```

`Instance.means` already exists ("what it stands for in the explanation"): a status coin's meaning goes there
(`means: 'verified'`), checked against the rulebook's `symbols` (A9).

### Editing and validation

- `src/mg/edit.ts` refuses a `set` on a field it does not know (see `edit.test.ts` line 62). Add `rel` to the instance
  fields and `focus`, `allow` to the sequence fields it knows. Check the take summary route
  (`GET …/motion/<key>/summary`) still fits its size limit; do not print the three fields there unless asked
  (`?node=` may show `rel`).
- `src/mg/validate.ts`: warnings (not errors) when `rel.of`, `rel.from`, `rel.to`, `rel.on` or a `focus` id names no
  node of the take, and when a focus stretch is empty or runs backwards.
- `tools/motion/project-files.ts` writes a take as "everything but its clips", so the fields persist with no change;
  confirm with one write and read.

### Who writes them

- The staging kit (part 2, C): `K.beat(t, ids)` for focus; every helper that makes a label, a logo, a link, a slot or
  a coin sets `rel`.
- The sequence agent: add to `src/mg/sequence-prompt.ts` (keep it short): each scene lists `focus` stretches, one per
  beat, naming the node the sentence is about; a label, a logo, an arrow and a marker carry `rel` (`of`, or `from` and
  `to`).
- Hand edits in the chat: the fields are ordinary graph fields.

### Guessing focus when it is not declared

In `tools/motion/compose.ts`, for a moment `t`:

1. declared: the ids of every `focus` stretch that contains `t`;
2. otherwise guessed, from the take sampled every 0.1 s (`watchTake` in `tools/motion/watch.ts`):
   - *moved*: nodes that changed in the last 1.2 s (the `changes()` test there: moved, faded, turned, a channel
     changed), leaving out the camera, held nodes and fields (a node that fills 60% of the frame or has
     `rel.role: 'field'`);
   - *named*: nodes one of whose names is said within 1.5 s before to 0.5 s after `t`. A node's names are the words of
     its id, its type, its `params.text`, `title`, `name`, `top`, `front`, `query`, and those of the node its `rel.of`
     points at; compared lower case, four letters or more, plurals folded;
   - the guess is *moved* ∪ *named*; when both are empty, the last guess, for at most 6 s.
3. A label's or coin's `rel.of` target is in focus whenever the label or coin is.

Every report line that rests on focus says which it was: `(focus declared: server)` or `(focus guessed: phone,
t-api)`. A finding that rests on a guess is never hard.

## A6. The compose measures (`tools/motion/compose.ts`)

### Entry points

```ts
export interface Finding {
  /** the same however moments and pixels move: "hidden|friends|phone", "unshown|stop-here|3" */
  key: string;
  kind: string;
  level: 'hard' | 'soft';
  /** whose it is in the review loop */
  spec: 'staging' | 'teacher' | 'art' | 'motion';
  scene: string;
  /** moments of the scene it holds at, seconds into it */
  at: number[];
  /** one line, with the numbers */
  line: string;
  /** the nodes it names */
  nodes: string[];
  /** allowed in the take, with this reason */
  allowed?: string;
}
export interface ComposeReport { key: string; findings: Finding[]; text: string; pictures: { scene: string; t: number; jpeg: string; about: string }[]; stats: { frames: number; ms: number; hard: number; soft: number } }

/** A take that is saved, by key; or a take not saved yet (the sequence agent's candidate). */
export async function composeTake(board: string, key: string, o?: ComposeOpts): Promise<ComposeReport>;
export async function composeSeq(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, defs: Record<string, ComponentDef>, o?: ComposeOpts): Promise<ComposeReport>;
/** The frame-level findings of frames already drawn with own, words and crossings (the look tool, the review gate). */
export function composeFrames(frames: MeasuredFrame[], ctx: ComposeCtx): Finding[];
export interface ComposeOpts { scenes?: string[]; from?: number; to?: number; pictures?: 'failing' | 'none'; most?: number; rel?: Record<string, Instance['rel']>; focus?: Sequence['focus'] }
```

`ComposeOpts.rel` and `.focus` lay relations and focus over a take that has none: the baseline fixture in A12 uses
them.

### Which moments are drawn

Per scene of the take, on the take's clock:

- `settledMoments(doc, seq)` and `changingMoments(doc, seq)` (`tools/motion/frames.ts`);
- each sentence's start + 0.1, middle and end + 0.3 (sentences below);
- round each candidate change (a node entering, leaving, moving, or a channel changing, from the 0.1 s samples;
  candidates within 0.5 s of each other are one group): 0.1 s before the group and 0.25 s after it, so the two frames
  can say whether a viewer sees it (events below);
- a grid every 1.5 s.

Round to 0.05, drop moments within 0.2 s of another, and when a scene has more than 24 keep the candidates' and the
sentences' first, then spread the rest. Draw at width 640 with `rects: false, crossings: true, words: true, own: { motion: 0.2,
foot: true }`, twelve a call.

Still stretches use the existing dense `sig` frames (`watchOf` with a `sigsOf` like `sigsFrom` in
`tools/chat/review-loop.ts`).

### Sentences

`voiceWords(doc, sceneId)` (`tools/motion/store.ts`) gives each narration part with its words and their times. Word
texts keep their punctuation (`"is."`, `"server,"`), so a sentence ends at a word ending in `.`, `?` or `!` (and at a
part's end). Each sentence: its text, start, end, scene, number in the scene.

### Events

One list per take, from the 0.1 s samples of `watchTake` and the owner numbers of the nearest drawn frame:

| Event | When |
|---|---|
| `enter`, `exit` | a node starts or stops being shown (`Snap.shown`, alpha 0.3) |
| `travel` | a node's place moves by more than 5% of the frame's width within a second, the camera's own travel taken off |
| `text` | the words a node prints change (`words` of two drawn frames differ for it) |
| `state` | a channel of a node changes and the picture inside the node's own cells changes by a mean ΔE of 8 or more between two drawn frames at most a second apart, at a settled camera |

Each event has the node, the time, and the node's `seen` share of the frame at its largest in the next second. A
change of glow that does not reach the ΔE limit is no event, and neither is a slow fade spread over several seconds
(the roadmap's field sinking by a third over 3 s): a viewer does not read either as something happening. The camera travelling is never an event by itself; it
counts only when, after it, the set of nodes holding 5% of the attention or more has changed.

Events of held nodes are kept apart (`held: true`). Events of nodes that are words only (type `label` or `pill`, or
`rel.role: 'name'`) are `words: true`.

### The findings

In the tables of this file a key's parts are separated by `｜` only because a plain bar would break the table: real
keys use the plain bar, `hidden|friends|phone`.

Limits are the fields of `LIMITS` in `compose.ts`, each overridable per board in the rulebook (A9). "Settled" means
the camera does not travel at that moment (`camMoves` in `watch.ts`). A frame finding must **hold**: it shows at two
drawn moments 0.4 s or more apart, or at one moment and also 0.3 s either side (the review gate's own rule in
`measureFaults`: draw the two neighbours for a lone finding).

Frame findings:

| Kind and key | Level | Measured | Limit (default) | The line |
|---|---|---|---|---|
| `hidden｜id｜by` | hard when the node is in focus or under 35% shows; else soft | `seen / inFrame` of a node that is not held, not a field, and has no `rel.on` naming the coverer | `hiddenShare` 0.6 | `friends (crowd) is 78% hidden behind phone (phone), x 44–62%, y 17–55%: move it clear, or take it out if this beat does not need it.` |
| `hid｜node｜by`, `cover｜node｜by` | hard | A2 | any | as A2 |
| `cut｜id` | hard in focus, else soft | `inFrame / full` between 0.05 and `cutShare`, settled, no `rel.bleed`, not a field | 0.97 | `tag3 (block) is cut by the frame's right edge: 38% of it is outside.` |
| `edge｜id` | soft | its silhouette within `edgeGap` of a frame edge, not cut | 0.8% of the width | `l-http (label) is pressed against the frame's bottom edge (7 px).` |
| `held｜hud｜id` | hard | a held node covers `heldCover` of another node's in-frame silhouette, or any of its words | 0.05 | `the status tag hud-friday covers the top of pg (postgres), 9% of it: frame lower, or keep the top band clear.` |
| `offcentre｜focus` | hard when declared and it holds 1 s; soft when guessed | the middle of the focus nodes' seen cells is more than `offX` of the width or `offY` of the height from the frame's middle, and the opposite half holds under `emptyHalf` of the attention; settled | 0.17, 0.2, 0.15 | `the subject (phone) sits at x 27%, y 52%; the right half of the frame holds 3% of the picture. Centre it, or bring what it acts on into the frame.` |
| `small｜focus` | soft | the focus nodes' union box is under `smallShare` of the frame's height and of its width; settled | 0.2 | `the subject (server) is 14% of the frame's height: frame closer.` |
| `stolen｜id` | hard when declared and it holds 2 s; else soft | a node not in focus and not held holds `stolenShare` of the attention or more, and more than `stolenRatio` times all focus nodes together | 0.25, 1.2 | `tag2 and tag3 (block) hold 45% of the picture while the voice is on server (12%). (focus declared)` (same type: one line) |
| `empty｜frame` | soft | the 90% box (held left out) is under `emptyBox` of the frame, or a third across holds under `emptyThird`; settled 1.5 s | 0.22, 0.03 | `everything sits in x 19–38%, y 28–73% (9% of the frame); the right two thirds are empty.` |
| `stale｜id` | soft | a node not in focus, weight `staleWeight` or more, unchanged for `staleFor` and not in focus in the next 4 s | 0.06, 8 s | `l-friends has not changed for 9 s and this beat does not use it: clear it.` |
| `tiny｜node` | soft | keep `craftFound`'s check (caps under 1.6% of the frame's height) | | as now |

Relation findings (they need `rel`; the footprints come from `own.foot`, the tips from the take's own data):

| Kind and key | Level | Measured | Limit | The line |
|---|---|---|---|---|
| `labelgap｜label` | hard | a node with `rel.role: 'name'` and `rel.of`: the least distance in frame px between the cells it owns and its target's silhouette | `labelGap` 5.5% of the frame's height (60 px at 1080) | `"API Server" (l-api) lies 134 px from server, which it names: set it at the server's front edge (within 60 px).` |
| `labelside｜label` | soft | the same label lies behind its target (its middle higher on the screen than the target's box) | | `… lies behind what it names: put it in front.` |
| `linkend｜link｜to` and `…｜from` | hard | a node with `rel.from` / `rel.to`: the distance on the ground (world units) from its tip, or its start, to the target's footprint; short by more than `linkShort`, or inside by more than `linkDeep` | 8 mm, 14 mm | `t-api's arrowhead ends 52 mm short of server: an arrow ends on the side of the piece it reaches.` |
| `twice｜word` | soft | the same word or run of words (four letters or more, no number) printed by two nodes of different types at one time for a second or more, or by a label and the node its `rel.of` names | | `"request" is on screen twice (req, l-http): say it once.` |
| `symbol｜id` | hard | graph only: a node matching a rulebook symbol whose `means` is not the symbol's (A9) | | `ok-srv uses the check coin for "this piece works"; the rulebook keeps it for "verified".` |
| `logostay｜id` | soft | a node with `rel.role: 'logo'` shown longer than `logoStay` | 4.5 s | `lg8 (Reddit) stays 14 s: a logo tag floats in, is read, and leaves.` |
| `unnamed｜label` | soft | graph only: a `label` node with neither `rel.of` nor a `rel.role` | | `l-rows names nothing: give it of:, or a role.` |
| `twin｜type` | soft | the camera leaves a view where a node of type T holds 10% or more, travels more than a frame's width, and within 3 s shows another node of the same type and params; also across two takes that follow each other in `play` | | `the camera leaves phone for another phone: the first could stay and the rest clear round it.` |

A track's tip is the last of its `params.points` (relative to the node), turned and placed by the node's `at`; a
path's likewise. The start is the first point.

Voice findings (events and sentences):

| Kind and key | Level | Measured | Limit | The line |
|---|---|---|---|---|
| `unshown｜scene｜n` | hard | a sentence of 1.5 s or more with no event that is neither held nor words, of `shownArea` of the frame or more, from 0.3 s before it to 0.3 s after, and no words event either | 1% | `"…for ninety percent of side projects and early startups, you can stop right here." (2:12.3–2:18.4): nothing in the picture changes but hud-90, a held tag. Show what the sentence says.` |
| `wordsonly｜scene｜n` | soft | the same, but a words event of 0.5% or more happens | | `"Databases are built for fast, searchable rows…" (1:55.4–2:01.2): only words appear (l-rows). Show the thing.` |
| `quiet｜scene｜t0` | hard inside the opening; else soft | a stretch while the voice speaks with no event that is neither held nor words, of `shownArea` or more | `quietOpening` 3 s inside the first `opening` 60 s of the video; `quiet` 6 s after | `0:22.3–0:34.8 (12.5 s): nothing new enters the picture; the camera only drifts. This is the opening.` |
| `still｜scene｜t0` | hard | the existing still stretches (`watchScenes`, by `sig`) | `stillOpening` 1 s inside the opening; `still` 2 s soft, 3 s hard | as now |
| `sync｜…`, `ending｜…`, `cut｜…` | soft | the existing said-and-shown, endings and across-the-cuts lines of `watchScenes`, passed through with keys | | as now |

Motion findings (graph only, from the solved clips):

| Kind and key | Level | Measured | The line |
|---|---|---|---|
| `pops｜id` | hard | a node's `at.a` goes 0 → 1 within a frame while no reveal channel of its part (`in`, `at.sc`, `count`, `rise`, `draw`, `write`, `type`, `photo`) is under 0.5 and rising in the next 0.2 s | `logo-3 appears in one frame: bring it in over several.` |
| `linear｜id` | soft | an entrance or exit on `in` or `at.sc` keyed `linear` (typing, drawing, flowing, walking and the camera's creep are meant to be linear: leave `write`, `draw`, `type`, `flow`, `walk`, `rise`, `orbit` out) | `tag2 scales in at a constant rate: ease it (out for an entrance, in for an exit).` |
| `together｜type｜t` | soft | four or more nodes of one type enter within a frame of each other | `7 logotile enter in the same frame: stagger them as a wave (0.06–0.12 s apart).` |
| `nobeats｜take` | soft | a take with no `focus` at all | `this take declares no beats: the composition is judged on guesses.` |

### Allowed findings

A finding whose key is in the take's `allow` keeps its line, gains `allowed: <why>`, counts in neither total, and is
printed under "Allowed, with the reason" so a reviewer can disagree. `allow` is for what is meant (a crowd that hides
the gate's foot); it is not a way to pass the gate. The staging script prints how many are allowed after every write.

### Leaving the rectangle checks behind

`craftFound()` in `tools/motion/watch.ts` gets an option to leave out kinds: `craftFound(frames, frame, drawn,
onBoard, { skip: ['over', 'onto'] })`. Callers that have owner numbers skip those two (rectangle overlaps of objects,
words onto things) and keep `hang`, `edge`, `bedge`, `offboard`, `tiny`. 2D takes and callers without `own` are
unchanged.

## A7. The report and the picture

### Text

Short, in the tone of the existing measures: what, where, how much, what to do. One block per scene; hard first.
`most` (24) findings in all, then a count of the rest. Times are video time (`clockOf`).

```
launch@paper · friday-night (0:53.8–1:02.0) · 3 hard, 1 soft · focus declared
HARD hidden|friends|phone      0:58.2–1:01.6  friends (crowd) is 78% hidden behind phone (phone), x 44–62%, y 17–55%: move it clear, or take it out if this beat does not need it.
HARD hid|l-friends|phone       0:58.4–1:01.6  "10 friends" (l-friends) is hidden behind phone (phone).
HARD offcentre|focus           0:54.4–0:58.0  the subject (phone) sits at x 27%, y 52%; the right half of the frame holds 3% of the picture. Centre it, or bring what it acts on into the frame.
soft small|focus               0:54.4         the subject (phone) is 18% of the frame's width: frame closer.
Allowed, with the reason: none.
```

Then one line of numbers per scene for an agent that wants them: `attention: phone 61%, hud-friday (held) 14%,
friends 3%, loose 22% · centre x 31% y 50% · thirds 71 / 26 / 3`.

### Picture

`window.__mg3d.annotate(input)` in `src/mg/render3d-page.ts`, drawn with a 2D canvas in `src/mg/annotate.ts`:

```ts
export interface AnnotateInput {
  jpeg: string; frame: [number, number];
  heat?: { cell: [number, number]; grid: number[] };
  boxes?: { rect: [number, number, number, number]; label: string; style: 'focus' | 'rival' | 'hidden' | 'word' }[];
  centre?: [number, number];
  caption?: string;
}
```

The frame; the map over it in one warm colour, its alpha the cell's value (at most 0.5); thin lines at the thirds; a
cross at the weight's middle; the focus nodes' boxes solid white with a dark edge and their ids; what steals attention
dashed; what is hidden as its whole silhouette box in coral, dashed; a caption strip under the frame with the time,
the words said there (`saidAt` in `review-loop.ts`) and the finding's key. 960 px wide JPEG.

`composeTake` draws one for the worst hard finding of each scene, at most three a report (`pictures: 'failing'`).

## A8. The route, the command line, the kept report

- `POST /api/storyboards/<board>/motion/<key>/compose` with `{scenes?, from?, to?, pictures?, most?}`: the report.
  Unknown fields are refused with a message that lists the known ones (the chat's tool cuts long replies: keep `text`
  under about 6,000 characters; `pictures` at most three).
- Each report is also written to `renders/compose/<board>/<take>.json` (findings and stats, no pictures), so a panel in
  the app can show it later and so two runs can be compared.
- `scripts/compose.ts`:

  ```
  node --import tsx scripts/compose.ts <board> [take…] [--scene id] [--json] [--pictures dir]
                                               [--fixture file.json] [--save name] [--against name]
  ```

  No take: every take in `play`, in the video's order, and the `twin` check across them. `--fixture` lays `rel` and
  `focus` over takes that have none (`{ "<take>": { rel: { "<node>": {…} }, focus: [ … ] } }`). `--save` keeps the
  findings' keys under `renders/compose/<board>/<name>.json`; `--against` prints what is new, what is gone and what
  stayed. It calls the API (the render page is the API's), so the API must be up. It ends with a table: take, scenes,
  hard, soft, allowed, and exits 1 when a hard finding is left.

## A9. Limits and symbols in the rulebook (`tools/motion/rules.ts`)

```ts
// in DesignRules
/** Limits of the composition measures for this video, over tools/motion/compose.ts LIMITS (same names). */
limits?: Partial<Record<string, number>>;
/** One meaning per symbol: a node of `type` whose params[`param`] is `value` must carry `means`. */
symbols?: { type: string; param?: string; value?: Value; means: string }[];
```

`rulesText()` prints the symbols under a heading "SYMBOLS, one meaning each" and leaves the limits out (they are for
the measures, not for a writer). `compose.ts` reads the rules once per report.

## A10. Wiring

1. **The staging script** (`scripts/ai-app-v2.mjs`): a command `check <take…>` that posts to the compose route and
   prints the text, saving pictures under `renders/ai-app-v2/compose/`. `write` runs it after writing each take and
   exits 1 on a hard finding unless `--soft` is given, so `write … && strip …` stops. Print the allowed count.
2. **The lint path.** `src/mg/lint.ts` stays pure (no drawing). Where its result is used for a 3D take, the compose
   report follows it: in `tools/motion/sequence-agent.ts` after `lintOf` (about line 270), for a take whose every type
   has code (a 3D frame cannot draw a type with no code; when one is missing, log that the composition was not checked
   and why), call `composeSeq` on the candidate, and when it has findings push one message with the hard lines, at most
   eight soft ones and the pictures, in the form the lint message uses ("Fix each one where it is wrong; leave one that
   is right as it is. Reply with only the changes, as one JSON object of ops"), then `applyReply(reply, 'the
   composition checks')`. Once, like the lint.
3. **A take written by hand in the chat** (`writeTakeByHand`, the end of the same file): add the compose findings to
   the warnings it returns.
4. **The look tool** (`mcp/chat-server.ts`, about line 551): for a 3D take and no close-up, ask the frames route for
   `own: true` too, pass `{ skip: ['over', 'onto'] }` to `craftOf`, and add a paragraph "Its composition, measured"
   with `composeFrames` lines and one numbers line per frame. No sentence-level findings here.
5. **The review loop** (`tools/chat/review-loop.ts` `measureFaults`): add `own: true` to its frames calls, replace the
   rectangle kinds as in 4, and add the compose findings as faults with key `compose|<finding key>`, their `spec` from
   the finding. Keep its rule that a lone finding must hold 0.3 s either side. The reviewers' tasks get the scene's
   compose block where they get the watch text now (`watchText`), each specialist its own kinds: staging the frame and
   relation findings, the teacher the voice findings, motion the motion findings, the art director `symbol`, `twice`,
   `logostay`. The comment cap (two a specialist a scene) stays.
6. **The rules in prompts** (`tools/chat/prompt.ts`, about line 202): nothing to change; the symbols print through
   `rulesText`.

## A11. What the measures cannot see

Say this in the report's footer, once: they do not judge whether a part looks like its reference, whether motion is
good, whether a symbol is understood, or a shadow falling where it should not. Those stay with reviewers and the
creator. Of the 33 comments, twelve are in reach of the measures (A12); six are "make it like the reference"; the rest
are taste, content and motion.

## A12. Tuning and acceptance

Do this at the end of phase 2, on the takes as they are (before any fix), with the fixture
[baseline-fixture.json](baseline-fixture.json): it declares `rel` and approximate `focus` for `open@paper` and
`launch@paper`, which were staged before these fields existed. Its focus times are rough; read the word times
(`renders/voice/<board>/analysis/`) and correct them first.

```
node --import tsx scripts/compose.ts i-scaled-an-ai-app-to-a-million-users-v2 open@paper launch@paper \
  --fixture docs/staging-checks/baseline-fixture.json --pictures renders/ai-app-v2/compose/baseline --save baseline
```

The measures pass when all of these are reported, at the times given (video time):

| Comment | Time | Must be reported |
|---|---|---|
| 3 | 0:34–0:35 | `hidden｜scar-N｜logo-N` for at least five of the seven |
| 4 | 0:22–0:35 | `quiet｜you-dont｜…` (hard: it is the opening) |
| 7 | 0:38–0:44 | `offcentre｜focus` naming phone, or `empty｜frame` |
| 13 | 0:57–1:01 | `hidden｜friends｜phone` and `hid｜l-friends｜phone` |
| 15 | 1:09–1:13 | `labelgap｜l-api` |
| 19 | 1:14–1:17 | `linkend｜t-api｜to` |
| 20 | 1:15–1:18 | `twice｜request` |
| 21 | 1:20–1:23 | `labelgap｜l-ai` |
| 24 | 1:03–1:20 | `stolen｜tag2` (with tag3) while the focus is server |
| 29 | 1:53–1:58 | at least one hard finding naming big, server or pg |
| 30 | 1:55–2:02 | `wordsonly｜the-bucket｜3` |
| 32 | 2:10–2:14 | `cover｜l-s3｜ok-s3`, `held｜hud-friday｜pg`, and `symbol｜ok-srv` (once the rulebook's symbol is in) |
| 33 | 2:12–2:19 | `unshown｜stop-here｜3` (its third sentence) |
| (none) | 1:13–1:17 | `cut｜tag3` or the words "2", "3" cut by the edge |

And these must **not** be reported: Postgres and the bucket covering each other at 2:11; the logo tiles covering the
server at 1:09; a check coin standing on its piece reported as hiding that piece.

Budget: over the two takes (141.6 s) at most 40 hard findings, and when you open each one's frame full size, at least
17 in 20 are real. If a kind fails that, change its limit, demote it to soft, or drop it, and write which in the
report to the creator. Then run the whole video once (`--save baseline-all`) and keep the table: it is the "before" of
the final report.
