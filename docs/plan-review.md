# Plan review: the reviewers on a staging plan, before any code

Since 2026-11-19, every new scene gets a staging plan (`docs/<video>/plans/NN-scene.md`) that the four reviewer
specialists (Teacher, Art director, Staging, Motion; their guides are `SPECIALIST_GUIDE` in `tools/chat/prompt.ts`)
review before it is built. Each runs as its own agent with its guide, the plan, the scenes around it, and the style
frames. Each leaves at most 3 comments, most important first. The plan is revised and then staged.

## How a reviewer reads a plan (all four)

1. **Picture first, as a viewer.** Before anything else, rebuild each beat as the frame a viewer sees: shapes,
   colours, words printed on screen, and what moves. Leave out every meaning the plan gives ("stands for the server",
   "the app's whole backend", "establishes the HUD"). A plan is written by someone who knows what everything means;
   the viewer doesn't.
2. **Name every object.** For each object in each beat, write what a viewer would take it for from that picture and
   the words said at that moment. An object no one names, with no label and no action the viewer can read, is a fault
   ("a plain wooden box": what is it?). So is a readout in terms the viewer hasn't been given yet. **This is a
   comment whatever your role:** in the first test (2026-11-19) the Art director, Staging and Motion all wrote "the
   block has no name" in their picture pass and then left it to someone else; only the Teacher, whose guide carries
   the rule ("Named or gone"), filed it.
3. **Then the plan's meanings.** Read what each thing is meant to be, and judge the gap between what's meant and
   what's seen.
4. **Then your own guide:** what the scene explains, the look, the build, the motion.

The creator's standing faults weigh most:
- an object with no value to the viewer (unnamed, unlabelled, idle);
- leftovers from the explanation about 10 s back that compete with the present one;
- parts from other parts of the video showing beside the subject.

## Who reviews, and the merge (the creator's pick, 2026-11-19)

All four reviewers run on **Sonnet** (agent model `sonnet`), on the plan, before any code. In the test on scene 2's
plan v2, Sonnet's Teacher filed the same top two faults as Opus's (the bare cube, the meaningless HUD) and added
layout and legibility points. It missed what Opus's Teacher caught: a shudder acting out a denied word, and a "DB"
abbreviation. The guides now carry the first of these (Motion: "Moves that say the wrong thing").

Then a **Sonnet merger** reads the four answers and writes one list:
- **at most 8 items.** Faults that share one fix are one item. The test's uncapped merge turned 12 comments into 14;
- each item says who raised it, and who only saw it in a picture pass;
- conflicts are marked, with both options and a pick (meaning wins over polish);
- **no fix may act out a word the voice denies or negates.** The test's merge kept a bigger shudder on
  "intimidating" in a line that denies it;
- the plan's own contradictions (two sizes for one part) are listed.

The list goes into the plan as its next version. Art and Staging judge pixels again on the first frames.

## The plan's own form

The "What moves" column describes only what is visible. Meanings go in a separate column ("Meant as"). Every object
that enters gets a line saying when the voice or a label names it.
