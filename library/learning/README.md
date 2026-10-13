# Learning guidance

What the storyboard planner knows about explaining, kept apart from the code so it can be read, checked and
changed on its own. Every new plan reads it fresh: an edit here changes the next plan, never one already made
(each board keeps a `guidance` stamp: the prompt version and a hash of the cards and skill it was written with).

```
library/learning/principles/<id>.json            # evidence cards: what a source supports, and the rule we take from it
library/learning/skills/explanation-planning-book/  # the planning procedure every plan is written with (SKILL.md)
library/learning/skills/explanation-planning/    # the earlier planning procedure, kept for comparison
library/learning/skills/opening-review/          # the opening specialist's craft (SKILL.md)
library/learning/skills/connection-review/       # the connections specialist's craft (SKILL.md)
library/learning/skills/closing-review/          # the closing specialist's craft (SKILL.md)
library/learning/skills/story-review/            # the story editor's craft (SKILL.md)
library/learning/skills/design-review/           # the learning-design specialist's craft (SKILL.md)
library/learning/skills/narration-review/        # the narration specialist's craft (SKILL.md)
library/learning/skills/visual-review/           # the visuals specialist's craft (SKILL.md)
library/learning/skills/educator-review/         # the educator's craft (SKILL.md)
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

Once a plan is written, eight specialists can review it (src/storyboard/specialists.ts, tools/specialist-review.ts),
each only when the creator asks, side by side, on the engine that planned it (Claude or Codex; either can be chosen
when run again from the Plan tab). They split the work so that their output never collides.

Three own a part of the video and propose edits to it. Keeping a proposal is one plan revision with author
`review`, refused once a scene it edits has changed, so each owns scenes the other two never edit:

- **Opening** judges the first scene as a viewer meets it: does it start where the viewer already stands, ask the
  question the video answers, say what the viewer will be able to do, and hand over to the second scene? It
  proposes up to two alternative rewrites of the first scene.
- **Connections** reads the end of each scene and the start of the next as one passage, in the words and in what
  the beats and links say the picture leaves and starts on. It rates every join smooth, weak or broken and proposes
  the smallest bridge for each weak or broken one. The first join belongs to the opening and the last to the
  closing.
- **Closing** judges the last scene as a viewer meets it after everything before: does it answer the opening's
  question, show the whole idea at once, sum up relations rather than topics, use the idea once more on a changed
  case, and claim no more than the video taught? It proposes up to two alternative rewrites of the last scene.

Five read the whole plan, each through one lens, and write notes with a fix. The creator accepts or rejects each;
the accepted ones, from the newest review of each, are applied together by regenerating the plan, so two notes
about the same scene never undo each other. Accepting a note changes nothing by itself: until the plan is
regenerated from it and the result kept, the plan, and any voice-over made from it, are as they were:

- **Learning design** judges what the plan is built on, not how it is told: a capability rather than a topic, a
  causal spine that survives a what-if, parts met before they interact, a moment where the viewer predicts before
  being told, examples that show their reasoning, and the idea used on a changed case. Its fixes are structural:
  a scene to add, split or move.
- **Story** watches the whole video as its viewer, in one sitting: whether the opening is a reason to stay, whether
  it builds and pays off what it promised without giving the payoff away, whether it sounds like a person or a
  template (a sentence pattern repeated across segments, an on-screen card read out), whether its drama is on the
  record, whether every subject compared gets the same standard, and whether it is the video the brief asked for
  (its sections' time, its devices, its length). It reads the planner's open questions, the trades it says it made.
- **Narration** listens to the script with the picture hidden: relations rather than lists, causes stated and none
  invented, one new thing at a time, which thing "it" is, one name per thing, claims at the strength the model
  supports, the model's limits where they matter, questions that wait, asides, words for the voice.
- **Visuals** watches the picture against the words: every beat has a job, lands with the sentence it shows and
  puts the eye on what the words are about; on-screen words are labels; what must be compared stays in view; parts
  come before the whole; layout and colour mean one thing; only what must change moves. It says what must be seen,
  never how it is drawn: that is the visual director's.
- **Educator** checks facts and numbers, the brief's misconceptions, the objectives and the check question, scope,
  pitch, structure, pacing against the voice (the whole video's length retimed to the voice, short as well as long),
  and continuity of examples.

The educator and the story editor can check facts on the web (Claude): when the brief asks for research, or when the
creator ticks it for a run. The planner, regenerated plans and versions research when the brief asks.

Each specialist gets the active evidence cards and its own `SKILL.md`, read fresh and snapshotted like the
planning guidance. The closing, learning-design, narration and visuals crafts, and what the opening and connections crafts gained
alongside them, are drawn from `Book.md` at the repository root (a handbook adapted from a compressed *Cambridge
Handbook of Multimedia Learning*); each of those names the sections it rests on in its frontmatter `source`, which is
stripped before the model reads the craft. Reviews wait in
`renders/review/<board>/specialists.json` (a review run again is added beside the last).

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
