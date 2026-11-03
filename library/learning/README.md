# Learning guidance

What the storyboard planner knows about explaining, kept apart from the code so it can be read, checked and
changed on its own. Every new plan reads it fresh: an edit here changes the next plan, never one already made
(each board keeps a `guidance` stamp: the prompt version and a hash of the cards and skill it was written with).

```
library/learning/principles/<id>.json            # evidence cards: what a source supports, and the rule we take from it
library/learning/skills/explanation-planning-book/  # the planning procedure every plan is written with (SKILL.md): a plan
                                                 #   written as the draft of a motion graph (MG-20), with the plan
                                                 #   specialists' crafts folded in
library/learning/skills/explanation-planning-v7/ # the procedure plans in prose were written with, for revising those boards
library/learning/skills/explanation-planning/    # the earlier planning procedure, kept for comparison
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

## Specialists (removed in MG-20)

Eight specialists once reviewed a written plan, each through one lens. Their notes overlapped and changed little, and
the creator judged plans by watching and listening, not by reading reviews. What each knew that the planner did not
(the opening, the joins, the close, the learning design, the story, the narration, the picture, the educator's
checks) and the arcs measured from about 225 explainers are folded into `explanation-planning-book`, the one skill the
planner reads. How a video is shown is now an approach (`library/approaches`), read by the planner and both agents.

## Audience profiles

`id`, `name`, `knows`, `newTo` and `notes`: what briefs before MG-20 started from. New briefs say who the video is
for in a note to the planner, when it matters; the profiles are kept for reference.

## Briefs

The fields of the New storyboard form, as JSON (see `ExplanationBrief` in `src/storyboard/types.ts`): the topic, the
minutes, the language and the notes to the planner (older briefs' lists are read as notes). They are
starting points, not records: a board keeps its own copy of the brief it was written from.

## Guidance snapshots

Every planning or rewriting call preserves its assembled system instructions once under `snapshots/<hash>.json`, with the prompt version, card rules and skill. These are part of the research record: commit them with the boards and revisions that reference them. A hash alone cannot recover an earlier uncommitted prompt.

Rewriting uses **current guidance**, which may differ from the original plan. The proposal displays its hash and source revision; accepting it records that provenance, including the original rewrite note, even when the creator edits the proposal first. Missing guidance files fail explicitly rather than silently running an unguided planner.
