# Learning guidance

What the storyboard planner knows about explaining, kept apart from the code so it can be read, checked and
changed on its own. Every new plan reads it fresh: an edit here changes the next plan, never one already made
(each board keeps a `guidance` stamp: the prompt version and a hash of the cards and skill it was written with).

```
library/learning/principles/<id>.json            # evidence cards: what a source supports, and the rule we take from it
library/learning/skills/explanation-planning/    # the planning procedure the prompt includes (SKILL.md)
library/learning/skills/opening-review/          # the opening specialist's craft (SKILL.md)
library/learning/skills/connection-review/       # the connections specialist's craft (SKILL.md)
library/learning/audiences/<id>.json             # audience profiles: who a video is for, and what they already know
library/learning/briefs/<id>.json                # example briefs the New storyboard form can start from
```

These are not `library/skills`: everything there is listed to every Blender run. The planner reads these
itself; Blender runs never see them.

## Evidence cards

One JSON file per principle. Only cards with `"status": "active"` reach the prompt, and only their `rule` and
`boundary`; the rest of the card is the record behind them.

| Field | What it holds |
| --- | --- |
| `id`, `version`, `title`, `status` | `active` cards go into the prompt; `deferred` ones are kept for later. Bump `version` when the rule changes. |
| `claim` | What the source supports, in our words. Only what the source says, not what we make of it. |
| `evidence` | The kind of source: meta-analysis, review, research synthesis… |
| `source` | Authors, year, title, URL, the passage it rests on (`locator`) and how much of it was read (`access`: `full-text`, `excerpt` or `abstract`). |
| `rule` | Our authoring rule: what the planner does because of it. |
| `boundary` | Where the rule stops: what it does not license. |
| `example`, `counterexample` | The rule applied, and the rule misapplied. |
| `reviewQuestion` | What to ask of a plan when reviewing it. |
| `review.claimChecked` | When someone checked `claim` against the source itself (a date), or `null`. |
| `review.approved` | When the creator approved `rule` for the channel (a date), or `null`. |

Checking a claim and approving a rule are separate: a source can say exactly what the card says and the rule
still not suit the channel. A card with `approved: null` still reaches the prompt; approve it (or change it,
or set it `deferred`) before relying on plans written with it.

## Specialists

Once a plan is written, two specialists review it (src/storyboard/specialists.ts, tools/specialist-review.ts),
side by side, on the engine that planned it (Claude or Codex; either can be chosen when run again from the Plan
tab):

- **Opening** reads the whole plan and judges the first scene as a viewer meets it: does it start where the viewer
  already stands, ask the question the video answers, and hand over to the second scene? It proposes up to two
  alternative rewrites of the first scene.
- **Connections** reads the end of each scene and the start of the next as one spoken passage, rates every join
  smooth, weak or broken, and proposes the smallest spoken bridge for each weak or broken one (the first join
  belongs to the opening).

Each specialist gets the active evidence cards and its own `SKILL.md`, read fresh and snapshotted like the
planning guidance. Proposals wait in `renders/review/<board>/specialists.json` (a review run again is added beside
the last). Keeping one is one plan revision with author `review`, refused once a scene it edits has changed.

## Audience profiles

`id`, `name`, `knows` (what a viewer can be assumed to know), `newTo` (what is usually new to them) and
`notes`. The New storyboard form starts from one and adjusts it per video; **Save as profile** writes a new one.
`tech-viewers` is the default.

## Briefs

The fields of the New storyboard form, as JSON (see `ExplanationBrief` in `src/storyboard/types.ts`). They are
starting points, not records: a board keeps its own copy of the brief it was written from.

## Guidance snapshots

Every planning or rewriting call preserves its assembled system instructions once under `snapshots/<hash>.json`, with the prompt version, card rules and skill. These are part of the research record: commit them with the boards and revisions that reference them. A hash alone cannot recover an earlier uncommitted prompt.

Rewriting uses **current guidance**, which may differ from the original plan. The proposal displays its hash and source revision; accepting it records that provenance, including the original rewrite note, even when the creator edits the proposal first. Missing guidance files fail explicitly rather than silently running an unguided planner.
