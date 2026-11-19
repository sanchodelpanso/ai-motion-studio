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

## The plan's own form

The "What moves" column describes only what is visible. Meanings go in a separate column ("Meant as"). Every object
that enters gets a line saying when the voice or a label names it.
