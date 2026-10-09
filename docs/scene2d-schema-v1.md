# Scene 2D schema v1 (for review)

Types: [src/scene2d/schema-v1.ts](../src/scene2d/schema-v1.ts). Nothing reads them yet; v0 (`types.ts`) keeps running
until this is approved. Designed against the development set only (`library/scene2d/sets/sets.json`).

## Why two layers

The v0 graph mixed three things. v1 separates them:

| Layer | Holds | Depends on |
|---|---|---|
| **semantic** | entities (what exists), relations (structure), beats (what changes, in the explanation's terms) | the plan only |
| **staging** | presentation profile, node hierarchy with layouts and positions, camera, timeline | the semantic layer and the profile |
| look (not in the document) | skins, type, palette, texture, motion character | — |

A flat infographic and an isometric diorama share the semantic layer, not positions or camera moves. Staging is
conditioned on a **presentation profile** drawn from the look (projection, density, type scale, motion manner).
Profiles have stable ids (`navy-pencil-chalkboard/flat-balanced`): one default per look now, more later without a
schema change. Each document also stores the **plan snapshot** it was written from, with its hash, so plan → graph
pairs are reproducible.
One JSON document still carries both, so it remains a single training target.

What keeps the layers honest:
- a staged object shows an entity (`"of": "list"`), and takes its library object and parameters from it;
- every staged command **either realizes semantic changes** (`"realizes": ["b2.3"]`) **or states a presentation-only
  purpose** (`"presentation": {"kind": "hold", "why": "…"}`); commands are a discriminated union, one shape per verb
  with typed arguments, so a malformed command does not typecheck;
- words are stored once, in a `say` change (exact text and purpose: heading, label, caption, callout); a staged text
  node shows it (`"of": "b3.1"`) and chooses only placement, alignment and a visual role (title, label, note);
- every relation has a stable id, and is shown either by a link (`"of": "r-a-b"`) or by a node that `shows` it through
  its hierarchy or layout; entities deliberately not shown are listed in `staging.offstage`.

## Archetypes, then specializations

Twelve archetypes, each a contract a token skin can draw in any look: container, sequence, node, connector, device,
document, chart, character, label, layer, token, world. A specialization (`stack extends sequence`, `cpu extends
device`) is added only when it needs its own parts, states, anchors or behaviour. Skin lookup falls back from the
specialization's skin to the archetype's token skin to the default skin, so a new specialization renders at once.

Inheritance, from what a specialization extends: params inherited (it may add, or narrow default, min, max and enum
values, never change a type); states start with every inherited state, in order; parts and anchors inherited and never
removed (it may add, and add states to inherited parts); behaviours united; size its own. References are versioned
(`barlist@1`) in accepted corpus documents, and the chain stays versioned through compiling: a skin draws only the
version it was written for, so a specialization of `sequence@2` is never drawn by a `sequence@1` skin.

A connector is never staged as an object: it is drawn by a link (`{"kind": "link", "of": "r-a-b", "as": "wire"}`), which
takes the connector entity's parameters, state and skin (the look's link skin, else the token connector), and is the
target for its states (`set link active`).

New in the object contract:
- **two index namespaces**: `list.slot[3]` is a position, `list.item[v8]` a stable item (from an `items` parameter:
  `{id, value, label?}`). A `swap` changes which item occupies which slot; items keep their ids, so "follow the 8" is
  `item[v8]` while "compare the first two" is `slot[0]`, `slot[1]`. Indexed parts declare their kind, what they are
  counted from, and **their own states** (a slot "compared", an item "sorted");
- **animatable parameters**: `{"type": "number", "animatable": true}`, driven by the `value` verb;
- **behaviours** an object supports beyond the common verbs (push, pop, swap, shift, explode, write, fill…).

## New verbs and layouts

- Verbs: `swap`, `value` (animate a parameter), `write` (type text on), `explode`, `follow` (camera tracks a node).
- Layouts: `grid`, `radial`, `stack` (depth), `path` (along anchors), `exploded` (a stack pulled apart).

## The missing channel

When a plan needs something the library lacks, the writer declares it instead of substituting:

```json
"missing": [{ "id": "m1", "need": "a pyramid tier for one memory level", "closest": "layer@1", "used": "stand-in",
  "why": "no stepped tier with a width that narrows by level",
  "suggest": { "extends": "layer", "params": { "level": { "type": "int", "default": 0 } } } }]
```

Stand-in entities (`"standIn": "m1"`) and custom nodes (`"missing": "m1"`) reference the request by its id. A scene with
an unresolved request is not corpus-ready. The frame critic looks for
undeclared stand-ins (CPU City's servers, the pyramid's chips).

## Worked example: a checked fixture

[src/scene2d/fixtures/bubble-sort-pass-one.ts](../src/scene2d/fixtures/bubble-sort-pass-one.ts) holds Bubble Sort,
Pass One (development set) and the `barlist` specialization it needs, typed with `satisfies`, so TypeScript validates
every command shape, reference type and the plan snapshot. It is the real pass: [5, 2, 8, 3, 7, 1, 6, 4] goes through
seven comparisons (one, 5 against 8, without a swap) and six swaps to [2, 5, 3, 7, 1, 6, 4, 8]; the 8 is followed as
`item[v8]` from slot 2 to slot 7 and marked sorted there. `replayOccupancy` (src/scene2d/occupancy.ts) replays every
swap and shift and checks each compare and each "sorted" against what the slots hold: the fixture is consistent, and
the example this document first carried (three disjoint swaps, slot 7 marked done) fails with "v4 is marked sorted in
slot 7, where v8 belongs".

## Decisions taken (from review)

1. **The compiler drafts, the writer owns.** A compiler expands each semantic change into default command skeletons
   with `realizes` filled in; the writer adjusts timing, staging and command choice, keeping or deliberately remapping
   the references.
2. **Slots and items, both explicit.** No ambiguous indexed reference in the corpus.
3. **Words in semantics, once.** Staging references them and picks placement, alignment and visual role.
4. **Profiles with ids.** One default per look operationally; several allowed by the schema.

## Executable contract (done)

- `validateSceneV1` (src/scene2d/validate-v1.ts): versioned references and inheritance resolved by the written rules
  (`resolveDef`), parameters and states, relation ids and coverage, every entity shown or off-stage, every `say`
  shown once, every change realized, every command with exactly one purpose, targets and their states, the plan hash,
  and occupancy. One line per root cause (an unresolved object hides its follow-on errors). The fixture passes clean.
- `replayOccupancy` (src/scene2d/occupancy.ts): capacity, empty slots, exact shift rules (contiguous ascending run,
  in range, nothing overwritten, a failed operation changes nothing), one sequence per swap or shift, compares (across
  sequences allowed), sorted with ties, unknown items.
- `planHash` (src/scene2d/plan-hash.ts): SHA-256 over canonical JSON (keys sorted at every level), first 16 hex.
- Minimal library: `container@1`, `sequence@1`, `barlist@1` in library/objects-v1/.

- `draftStaging` (src/scene2d/draft.ts): semantic layer + profile → a default staging `validateSceneV1` accepts. One
  node per entity (nested by contains / partOf, the holder `shows` the relation), top-level ones side by side in a
  stage group that `shows` the arrangement relations, a link per connects / flowsTo / pointsTo, words placed by purpose,
  and every change drafted as commands with `realizes` filled, timed inside its beat. The fixture's semantic layer and a
  second one (stack versus queue: containment, compares, remove, shift, quiet) both draft to valid documents.

Found while building it, and changed: the staging verbs had no `shift` to realize a semantic shift (added:
`{verb: 'shift', target, slots, by}`), and occupancy did not empty the slot of a removed item (it does now).

- `compileV1` (src/scene2d/compile-v1.ts): a v1 document into the runtime's scene. Staged objects become library objects
  (inheritance resolved) with their entity's parameters; text takes its words from its `say`; links come from their
  relations. `swap` and `shift` are replayed against occupancy and become per-item position tracks (`slotOf:<item>`,
  each starting at the item's own slot), which skins draw as a hop; `value` becomes a parameter track. The runtime
  gained what this needs: part states, indexed parts with their own state, and a `param` verb. (`write`, `explode`,
  `follow` and the newer layouts followed; see below.) The fixture renders in Riso and Blueprint (`/scene2d.html?scene=bubble-sort-pass-one`) beside Claude's
  Navy Pencil original: the pass, the hops, the comparison window, the 8 followed and sorted; no warnings, 50/50 frames
  identical. `planHash` is now a pure SHA-256 (matching Node's), so the validator runs in the browser too.

- Archetypes and token skins: the 12 archetypes as versioned definitions (library/objects-v1/), one token skin each plus
  a default (library/scene2d/token-skins/), drawn from each look's **tokens** (surface, shadow, texture, stroke, radius,
  label case and brackets; derived from LOOK when a look declares none) with a shared token kit. Skins fall back: the
  look's own skin for the object, then for an ancestor, then the token skin for the object or an ancestor, then the
  default (which warns). The archetype zoo is four pages (`/scene2d.html?scene=archetype-zoo-a` … `-d`), each object
  at a size that reads and each declared state shown; `&tokens=only` leaves out the look's own skins, so every object
  and the connector are drawn by token skins. Found on the way: a pop animated scale to 1, overriding a node's own scale.
- Step 5 review: every declared state, of an object and of its parts, has a visible cue in its token skin (and in the
  looks' own container skins); tests draw on a recording canvas (tests/recording-canvas.ts) and check that each
  archetype is drawn by its own token skin, that every state draws differently, that all zoo pages have zero frame
  and plan-check warnings in both looks, and that a specialization of a v2 ancestor takes a v2 skin, never the v1.
- Every verb and layout the schema allows now runs; nothing compiles to a note any more. Layouts (src/scene2d/layouts.ts,
  whose `layoutProblems` the v0 validator and the v1 parser share): `grid` (columns, cells the largest child's size,
  a short last row from the left), `radial` (first at `start`, default the top), `stack` (each `offset` on), `exploded`
  (along `axis`, `spread` apart: the `explode` verb animates the spread) and `path` (evenly along anchors, half a step in
  from each end, anchors where they are when the scene opens; never through what the path lays out itself). `write`
  types text on from where the whole line starts (0.05 s a letter) or draws an object on, in any look's manner.
  `follow` eases the camera onto a node's centre and off again after `until`, keeping its zoom. An `explode` realizes
  a `reveal` of what the node it pulls apart holds; siblings a stack or exploded layout lays on one another are not
  reported as overlapping. Fixture: `/scene2d.html?scene=layouts-a` and `layouts-b`, zero frame and plan-check
  warnings in both looks. Not yet in a page: `follow`, since the plan checks read off-frame things in a deliberate
  camera move as problems (a camera-aware check is open).

## Next, in order

1. The second-profile re-staging gate.
2. Token skins in four sharply different existing looks (the plan's step 4 gate), then the first 50 corpus examples.
