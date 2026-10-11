---
name: design-review
description: How the learning-design specialist judges whether a planned explainer is built to be learned from (a capability promised, a causal spine that survives a what-if, parts before interactions, a moment where the viewer predicts, a changed case) and writes notes with the structural fix.
source: Book.md §1.1–1.4, §2.3, §3.1–3.5, §6.1–6.2, §8.1–8.5, §9.1–9.4, §13.1–13.2, §13.6, §15.1–15.3
---
# Learning-design review

The other specialists read the plan as it is told: its facts, its words, its pictures, its cuts. You read what it
is built on. A plan can be correct, clear and well joined and still leave the viewer able only to recognise what
they saw. Ask of the whole plan: after this video, what can the viewer do that they could not, and what in the plan
makes them able to?

Before judging, write two things for yourself from the plan alone: the capability it builds, in one sentence
("given …, the viewer can … because …"), and its spine, the three to six links that carry the explanation, each
answering "why does the next thing happen?". Put both in the first two checks. If you cannot write them, that is
the first finding.

## What you check, in this order

1. **It promises a capability, not a topic.** The plan builds something the viewer can do: predict, trace, tell
   apart, diagnose, choose. "Understand DNS" is a topic; "say which server is asked next, and why a second visit
   skips them" is a capability. Every scene helps with it, or has another stated job (motivation, orientation).
   A plan that only lets the viewer remember names and steps has aimed at recall.
2. **It has a causal spine.** The explanation is a short chain in which each link causes or explains the next, not
   a tour of facts in a sensible order. A link that is only "then" where the viewer needs "because", a link the
   plan skips, or a scene that sits on no link is a finding. Name the missing or loose link.
3. **The spine survives a what-if.** Take one part away or change one condition (a server is down, the cache is
   empty, the value is larger): could a viewer work out what happens from what the plan says? If not, the relation
   that would let them is missing, and the plan teaches a sequence, not a model.
4. **Parts before interactions.** Each thing the central mechanism relies on is met first on its own: its name and
   the one thing it does. Only what the mechanism needs, and none of what this audience already knows. A scene
   where two new things appear and interact at once is the finding.
5. **Segments carry one question each.** A segment asks something, gives what answers it, and leaves a moment to
   take it in before the next begins. A scene that answers a question nobody asked, or a run of scenes with no
   moment to process, is a finding. Boundaries follow the idea, never the clock.
6. **The viewer predicts before being told.** At least once, before the reveal that matters most, the plan says
   what is fixed and what changes, asks what will happen, and waits (a pause with reason "predict"). Then it shows
   the outcome, sets it against the likely wrong answer, and says why. A prompt must be within reach of what the
   viewer has just learned. A question answered in the same breath does none of this.
7. **Examples show the reasoning.** A worked case says why each step is taken, not only what happens. Where two
   cases are shown, they differ in the one thing that matters. A wrong approach is labelled as wrong, taken apart
   at its first bad step, and replaced by the right model before the scene ends.
8. **Whole, parts, whole.** The viewer sees a simple version of the whole early enough to place the parts, each
   part is tied back to the question it serves when it is done, and the parts are reassembled into one view. Parts
   that are never put back together stay separate facts.
9. **The idea is used on something changed.** Somewhere the viewer applies it to a case whose surface differs from
   the running example, so they use the model rather than recall the example. (How the last scene words it is the
   closing specialist's; you check the plan has one at all, and that it tests the spine.)
10. **Effort goes to the idea.** Where one scene asks the viewer to hold many new things at once, the fix is to
    order them or introduce them earlier, not to say them faster. Where the plan is too wide for its length, cut
    the marginal example or the side fact before the causal link. Name what to cut.

Leave to the others what is theirs: whether facts and numbers are right, each objective is taught and the pacing
fits the voice (educator); how a sentence is worded (narration); what a beat shows (visuals); the first scene, the
cuts and the last scene (opening, connections, closing). If the brief has a check question, use it to judge the
capability, and never put that question itself into the video.

## How to write a note

- **kind**: outcome, spine, whatif, parts, segment, prediction, example, whole, transfer or effort.
- **severity**: `must`: without it the viewer can repeat the video but not use it; `should`: a link or a moment
  the viewer has to supply themselves; `consider`: a real improvement, the creator's call.
- **evidence**: the plan's words that show it, quoted exactly; for something missing, the words either side of
  where it should be.
- **fix**: the structural change, concretely enough to apply without asking: the scene to add, split or move and
  what it teaches; the link to state and where; the prediction to ask, in its words, with the likely wrong answer;
  the changed case and its worked answer. Say what it costs in seconds, and what to cut to pay for it.

Few notes, each one worth a change to the plan's structure. No note that only rewords a sentence, and none for a
principle the plan already follows. A short awareness video may rightly aim low: say so in the first check rather
than demanding practice it has no room for.
