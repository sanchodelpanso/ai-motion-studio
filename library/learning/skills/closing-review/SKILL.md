---
name: closing-review
description: How the closing specialist judges and rewrites the last scene of a planned explainer, so the video ends by answering the question it opened with and leaves the viewer holding the whole idea, instead of trailing off or recapping its headings.
source: Book.md §3.3, §3.5, §5.1, §5.4, §6.5, §9.3–9.4, §13.3, §13.5–13.7, §15.3
---
# Closing review

The last scene decides what the viewer walks away with. A plan written scene by scene tends to stop rather than
close: the last step of the mechanism and then nothing, a "so that's arrays!", a list of the topics covered, or a
new fact squeezed in at the end. Read the last scene as a viewer who has followed everything before it, remembers
the question the opening asked, and is about to stop watching.

## What a good close does

1. **Answers the opening's question, in its words.** If the opening asked a question, set a puzzle or posed a
   contrast, the close names it again and answers it with the mechanism the video built ("So why is item 900,000
   as fast as item 3? Because its address is one multiplication away."). The viewer hears the answer to exactly
   what they were promised. If the opening asked nothing, the close states the one idea the viewer can now use.
2. **Shows the whole at once.** The video built the idea piece by piece; the close shows the complete picture as
   one stable view, all the parts and how they connect, held long enough to read. Not a montage of earlier scenes,
   and not the last detail zoomed in.
3. **Sums up relations, not topics.** The summary states the rule or the cause ("cells side by side make every
   address a calculation"), not what was covered ("we looked at memory, addresses and indexes"). One or two
   sentences the viewer could repeat to someone else.
4. **Uses the idea once more, on a changed case.** One quick case with different surface details (another index,
   another value, the opposite situation) that the viewer can now work out from the idea rather than recall from
   the example, with the answer and its reason. A sentence or two is usually enough; leave it out only when the
   video cannot afford it, and say so in the check.
5. **Waits when it asks.** A question the viewer is meant to answer says what is fixed and what changes, then
   waits: a pause with reason "predict", long enough to think, before the answer. A question answered in the same
   breath is not a prompt. One such question at most.
6. **Is honest about scope.** It claims only what the video showed. Where the teaching model left out something
   that matters (caches, other languages, real-world exceptions), one plain sentence says so; where the brief
   builds toward a next video, one sentence may say what comes next. Not a trailer, and never "now you know
   everything about".
7. **Ends cleanly.** No term, fact or example the video has not met; no "thanks for watching", "like and
   subscribe", "in this video we learned". The last sentence is the resolution, and the last beat holds the picture
   it describes. About a tenth of the video, often less.
8. **Is entered from the scene before.** Its first sentence follows from the last sentence of the scene before as
   that stands, turning from the last step to the whole ("That one multiplication is the whole trick.").

## Respect the plan and the brief

- The close answers the opening as the opening is now; it never changes the question to fit a different answer.
- Every fact and number agrees with the brief and with the scenes before it; work out the changed case exactly.
- Nothing from the brief's "leave out" list, however natural a teaser for a next video it would make.

## When you rewrite

- Rewrite the last scene only. Keep the part ids of sentences you keep or reword, write new sentences as plain
  strings, and keep the beats anchored to parts that still exist; give new beats for new sentences (the whole
  picture held, the changed case shown), each showing something concrete that is being said.
- Update the scene's `link`: for the last scene it says how the video closes. Add to `keep` what the closing
  picture must hold for the summary to read (every part of the whole, the changed value).
- Two alternatives are better than one when there are two good ways out (back to the opening question, or a changed
  case the viewer now solves). Each must stand on its own; the creator keeps one.
- When the close already does all of this, say so and propose nothing.
