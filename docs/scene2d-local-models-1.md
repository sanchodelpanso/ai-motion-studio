# Scene 2D: local models write the held-out scene

The held-out scene "Finding Row 4271" (docs/scene2d-heldout-1.md), written as a scene graph by local models from its
plan, with `tools/scene2d/generate.ts`: the schema in brief with one-line examples of each verb, the library as a card,
one worked example from another subject (the failover scene). The reply is validated (`src/scene2d/validate.ts`), then
checked against the plan (`src/scene2d/checks.ts`: overlaps, safe area, frame use, a command at every beat, every word of
the plan on screen, what the scene follows not faded afterwards); problems go back as patches. Compare at
`/scene2d.html?scene=finding-row-4271-qwen35-9b` and `…-qwen38-27b`.

## Results

| | Qwen3.5-9B, no thinking | Qwen3.8-27B, thinking |
|---|---|---|
| Valid and passes the plan checks | yes, after 3 attempts | yes, first attempt |
| Time | 36 s | 392 s (with a cold model load) |
| Tokens | ~1.1k (768 + two patches) | 4.9k (thinking included) |
| The story | wrong: ranges for keys, a small tree, the found key not in the leaf | right: root → branch → the leaf holding 4271, the rest faded, the row revealed |
| Missing next to Claude's | most of the explanation | the tree's edges (no links), key words set small |

The same 9B writing raw canvas for held-out scenes ran 1 of 2, clean 0 of 2. As a graph, both models give scenes that
run in both looks with the look always right: the skins draw, the model only places and times.

## What the harness had to learn (each from a real failure)

1. **Constrained JSON** (`json_schema`) for scenes and patches without thinking: a stray bracket sank repairs. Not with
   thinking: constrained decoding forces JSON from the first token, and a thinking model returned nothing.
2. **Patches, not rewrites**: 150–250 tokens and ~10 s a repair instead of a 2k-token scene, and no identical repeats.
3. **Lenient patch shapes**: small models write `"replace": {"nodes": {id: {part of it}}}`; partial nodes merge.
4. **Unusable commands dropped by the harness**, the model told to add what it meant (it added fixes but never removed).
5. **Errors that name their cause**: "root ends faded by timeline[7] … remove that command" was fixed at once, after
   several rounds of the same problem stated without its command.
6. **Streaming** for slow models: a cold 27B and its thinking outlast fetch's 5-minute header wait, and the server
   keeps generating for a client that has gone.

## Next

- Checks for what both missed: the plan's words set as small notes (a key word under ~24 px), a tree drawn without its
  edges (a tree layout with no links between parent and child).
- The 9B with the plan checks met is a floor, not a bar: its story is wrong. Distillation (tonight's run) or the 27B
  for planning with the 9B for patches are the next experiments.

## The 27B plans, the 9B fixes

`--patch-model` sends repairs to a fast model. First run: the 27B's scene had two plan problems the 9B could not fix in
four patches. Both were the harness's fault: one message blamed fading for a page that never appeared (a group left
`shown: false`), the other said "outside the safe area" with no numbers. With a "never appears" check that names the
`appear` to add, and off-frame findings that give the exact `at` to write, the 9B fixed both in one 89-token patch (7 s,
resumed from the saved scene with `--resume`). Result: the right story, the query as a chip, "3 HOPS" at title size, the
path bright and the rest faded. Still missing: the tree's edges, which the edge check cannot see when the tree is built
from rows rather than `layout: tree`.

Lesson, again: a small model fixes what an error *states precisely* (the command, the position, the missing appear);
it loops on what an error only describes.

## Claude writes scene graphs (the ceiling)

`--model claude:claude-opus-5-5` (medium effort), the same harness, three held-out plans:

| Scene | Attempts | Time | Cost (API-equivalent) | Result |
|---|---|---|---|---|
| Finding Row 4271 | 5 | 97 s | ≈ $0.52 | **as good as its own raw canvas**: full tree with edges, trace, fade, record, chip, "3 HOPS" |
| Inside the CPU City | 2 | 38 s | ≈ $0.15 | valid but wrong: CPU units drawn as servers and databases, a pipeline, not a CPU die |
| The Memory Pyramid | 2 | 57 s | ≈ $0.20 | broken though it passes every check: tiers faked from chips and links |

No custom code in any of them: where the library lacked the thing (a CPU block, a pyramid tier), Claude **substituted
the nearest object or faked it from primitives**. Consequences for the corpus plan:

- Library depth comes first (Phase 1). Where the library covers a plan, Claude's graph matches its raw canvas.
- Generation needs a "missing" channel: the model declares what the plan needs and the library lacks, instead of
  substituting; those requests feed the library. Otherwise the corpus teaches faking.
- The checks cannot see depiction. A plan critic on rendered frames ("does this show a pyramid of memory tiers?") is
  needed before anything goes into the corpus.
- Off-frame advice for laid-out children now points at the layout (gap, level, scale) instead of an `at` that the
  layout overrides; that message cost the Finding Row run three of its five attempts.
