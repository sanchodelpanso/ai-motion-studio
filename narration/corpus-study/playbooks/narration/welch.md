# Welch Labs narration playbook

The narration works like a patient lab partner. It says "we" and builds the explanation alongside the viewer. It shrinks every big system down to a toy small enough to compute by hand, and it attaches a real number to each step instead of leaving the idea symbolic. It lets the viewer feel a problem before giving it a name. Each section ends on a pointed question that pulls the viewer into the next one. It often walks the viewer into a plausible wrong answer or a "solution" that seems to work, then breaks it on purpose. The register is calm and precise, with small spikes of quiet wonder and dry understatement. It almost never raises its voice or hypes. It leans on the picture. Almost every video is built around animations that the narration points at instead of describing.

## Numbers

| Measure | Value |
|---|---|
| Words per minute | median 165 (sample range about 125–189) |
| Analogies per video | median 2; 4 of the 45 sampled videos use none |
| Misconceptions confronted per video | median 2 |
| Curiosity gaps per video | median 4 |
| Seconds to the central question | median 38 (middle half 14–70) |
| Humor | light in 54 of 69, none in 15 of 69 |
| Visual dependence | high in 57 of 69, medium in 9, medium-high in 2, low in 1 |

## Voice

- **Person.** "We / our / let's" is the default in about 42 of 45 sampled videos. The viewer is a co-investigator. Diagrams and examples are spoken of as shared property: "our curve", "our dataset", "our model". The other 3 are historical documentaries that stay in third person and drop into "we" only for the physics.
  - "I" appears in about 20 of the 45, mostly in sponsor reads, outros, and personal reactions ("it's remarkable to me"). It also marks the narrator's own judgment, set apart from the source's.
  - "You" appears when recalling school memories, assigning a task, or anticipating a reaction.
- **Tone.** Patient, methodical, and quietly reverent toward clever work. Enthusiasm comes through single appreciative adverbs ("remarkably", "interestingly", "importantly") placed at the start of the sentence that reports a surprising result. Exclamations are not used.
- **Sentence length.** Mostly medium-length declaratives chained with plain causal connectors ("so", "now", "since", "however", "from here"). These are broken up by:
  - **Pivot questions.** At almost every section break (about 35 of 45), a short question voices the viewer's next thought.
  - **Question stacks.** In about 8 videos, 3–5 rapid questions in a row launch a new act.
  - **Short verdicts.** Fragments of two to five words land a punchline or close a step: a flat "Done.", "Easy.", or a one-line statement of a dead end.
- **Signposting.** "Now" opens most new paragraphs. Pre-animation check-ins such as "ready?" or "here it is" appear in about 5 videos.
- **Humor.** Light and dry when present. It comes in four forms:
  - Understatement about difficulty or absurd scale.
  - Deadpan anticlimax, where a big build-up is followed by "we still don't know".
  - A mock-triumphant line before a failure.
  - Occasional modern slang applied to old history, or self-deprecation about the series' pacing.

  Humor never interrupts the core derivation. In the more technical videos it sits in transitions, sponsor reads, and anecdotes.
- **Recurring habits.**
  - Restating each result in one clean summary sentence right after deriving it.
  - Telling the viewer what each plot axis or color means before an animation runs.
  - Inserting "note that…" caveats so experts trust the simplification.
  - Explicitly parking a side topic for another day (about 6 videos).

## Sentence moves

**1. Pivot question, then answer.** End a step by asking the obvious next question in plain words, and open the next step by answering it. This is near-universal.
> *"So if the bees can't vote, how does the swarm ever agree on a single tree?"*

**2. Toy-scale shrink.** About 20 of 45 videos do this. Announce that the real system is too big to reason about, and replace it with a version small enough to hold in your head: one parameter, two inputs, a three-point grid, a friendly number like 0.9. Work there, then scale back up and say that you are scaling back up.
> *"A real warehouse has ten thousand shelves. Let's give ours three, and one robot."*

**3. Concrete number before the formula.** Plug actual values in and nudge one by a small amount so the change is felt arithmetically. Only then write the general symbolic rule. This appears in nearly all mechanism-heavy videos.
> *"If the dough starts at 200 grams and doubles, that's 400. Wait the same time again and it's 800, not 600."*

**4. Plausible fix, then demolish it.** About 13 videos. Offer a sensible-sounding workaround, or run an experiment that appears to succeed, and give it a brief moment of credit. Then run the second check that breaks it.
> *"Clamp the thermostat high and the room warms. So we've found the dial for comfort? Let's check what else that dial turns on."*

**5. Voice the skeptic.** About 16 videos. State the objection the viewer is forming in their own register, sometimes casually and sometimes through an invented heckler. Then answer it.
> *"You might reasonably say: just ask the customers what they want. Here's why that doesn't work."*

**6. Same problem, two ways.** Solve the identical example with the painful old method and then with the new one, so the improvement is felt rather than asserted.
> *"Here's the route planned by hand: forty minutes of crossing out. Here's the same route with the grid trick: about six seconds."*

**7. Explicit no-op callout.** After the trick works, name the hard operation that never happened.
> *"Notice we never weighed a single grain."*

**8. Parking-lot deferral.** Name an adjacent rabbit hole, say it is real, and defer it in one sentence so rigor is kept without losing pace.
> *"There's a lovely argument for why this always terminates, but we'll save it for another day."*

**9. Name only after the effect.** About 15 videos. Let the viewer watch a mechanism work. Then mention almost in passing that it has a formal name, as a reward rather than a prerequisite.
> *"This pattern, where each route gets cheaper the more ants walk it, has a name: positive feedback."*

## Explaining a mechanism

- **Intuition first, formality after.** The order is a felt problem, then a small worked case, then the pattern spotted in that case, then the general rule, then the name. Formal notation is delayed. One video keeps an unwieldy expression on screen for the whole runtime so the property stays visible, and introduces no shorthand.
- **Naming the term.** In about 15 of 45 videos the term arrives at or after the payoff, sometimes in the final 30 seconds. Before that, the thing is described by what it does.
- **Small cases and steps.**
  - Narrate one concrete input traveling through the whole system, often with exact real sizes and indices.
  - Change one thing at a time.
  - Climb dimension or difficulty as a ladder: one, then two, then three, then "and in general".
  - Narrate algebra as physical actions ("drop the exponent down", "combine the constants").
  - Flag convenient cancellations before they happen so the viewer doesn't stall.
  - Translate each symbolic step back into plain physical meaning with a phrase like "roughly, this says…".
- **Running specimen.** About 12 videos keep a single example or benchmark across the whole runtime. Each new method is tested on that same case so the comparison is apples to apples.
- **Announcing complications.** Complications are announced as admissions that undercut the narration's own previous step: "the problem with our example so far is…", "this would be great news if it were true", "here's where it gets interesting". The pattern is solve, celebrate briefly, expose the gap. In longer videos it repeats as a chain of "we tried X, it failed because Y, so Z".
- **Flagging difficulty.** Difficulty is flagged ahead of time ("this is the hardest piece of math we'll meet"). When a derivation is skipped, the narration says so and puts it on screen rather than pretending.

## Analogies

- **How many.** A median of 2 per video. In this channel, though, the main analogy is often not a figure of speech. It is usually one of three things:
  - **A toy model** that literally has the same structure, such as a tiny dataset or a two-switch box.
  - **A historical parallel**, where an earlier episode or technology faced the same situation (about 6 videos).
  - **A physical stand-in** that is kept and reused, such as dials for parameters or terrain for error.
- **When they arrive.** Mostly after the puzzle has been posed, as the tool that resolves it rather than decoration up front. The exception is a framing image placed in the first sentence and returned to in the last line (about 5 videos).
- **How they are worded.**
  - Plainly and briefly, with the mapping stated once.
  - The analogy's vocabulary then becomes the working language. Once parameters are called "dials", they stay dials even deep in the calculus.
  - Abstract magnitudes are converted into a human-scale physical comparison, such as a thickness at arm's length, a number of cars driving for years, or an energy in household terms (about 7 videos).
- **Extending and breaking.** Uncommon, about 5 videos, but distinctive. The analogy is pushed until it shows a property the original lacked, as in "the drop doesn't just sit still, it wobbles". Or it is broken on purpose to carry the lesson, as in "the haystack doesn't hold one needle, it holds several".
- **Borrowed analogies.** Sometimes taken from the original thinker and credited to them, so the analogy doubles as a primary source.

## Voicing wrong intuitions

- **State it fairly first.** The wrong intuition is given as reasonable, often with explicit validation that the viewer is in good company, sometimes that a famous expert held it. Then it is tested, not merely contradicted. Median 2 per video.
- **The four common wordings:**
  1. **Bait and elevate.** Ask a question the viewer answers instantly, confirm the answer, then reveal that it covers only part of the truth.
  2. **Seems-to-work trap.** Run the naive method on screen. Let it look like success for a sentence, sometimes with mock-enthusiastic praise. Then show the check it fails.
  3. **Elimination.** Go through each obvious explanation in turn ("maybe it's hidden in the text… maybe it's just memorizing…") and close each one with a quick test. The real mechanism then feels necessary.
  4. **Absurd consequence.** Translate the flawed model's output into a plain-language claim that is obviously silly.
- **How the correction is worded.** Concrete: a small counterexample, often a minimally inverted pair (one case that works beside its mirror that fails), or one test number plugged in. The correction ends with a restatement of the right picture in one sentence.
- **Never through a definitional correction.** Never open, or correct, by policing what a word means.

> Invented example: *"Most people's first guess is that the left checkout line is slow because it's longest. That's a sensible guess. Let's count. Twelve carts on the left, five on the right. Now watch how long each cart takes…"*

## Numbers and evidence

- **Precise numbers, read aloud.** Exact, unrounded figures are spoken directly, including dimensions, counts, dates, and percentages to one or two decimals (about 10+ videos). This creates laboratory precision.
- **Clean toy numbers for teaching.** Doubling, halving, small integers, and simple fractions make the pattern jump out. Then the real, slightly messy measurements are shown so the viewer spots the ideal law inside the noise.
- **Every big number gets a scale.** A comparison to the era's baseline, a human-scale object, a cost or hardware count, or a "that's X times more than…" line. When a number sounds unimpressive, it is reframed against what came before it.
- **Counterintuitive totals are inverted.** A big numerator is given first, then the big denominator that flips the intuition.
- **Interactive estimates.** Rare, about 2 videos. The viewer is asked to guess or pick an option before the figure is revealed.
- **Sources as characters.** Named people, papers, dates, and archival documents are introduced at the moment their contribution is needed ("in a 1998 paper, she noticed…"), not in a bibliography dump.
- **Quotes and recorded voices.** Primary-source quotes, footage, or interviews appear in about 17 videos, used three ways:
  - **Borrowed reactions** convey magnitude ("his colleagues' response was…") instead of the narrator asserting importance.
  - **Founder caveats** let the originator warn against over-reading their own idea.
  - **Interview clips** are followed by a narrator translation that unpacks the jargon.
- **Honest limits.** The narration openly says when a theory misses the data by a stated factor, or when a bound is loose in practice. It separates the source's finding from its own view with "here's my take".

## Working with visuals

- **Pointing.** The narration points rather than describes: "like this", "this curve", "notice that…", "on our plot".
- **Legend first.** Before each new visualization, it says in words what the axes, height, or color encode. When the visual encoding changes (arrows become color, 3D becomes a flat tiling), it says so and says why.
- **What the picture carries.** Long symbol strings, table contents, and specific values are often left to the screen, with the voice describing relationships instead. In some videos this goes far enough that the audio alone is incomplete. This appears as a weakness in about 6 videos.
- **What the voice always keeps.** The takeaway. Even when the picture carries the steps, the narration states the conclusion out loud.
- **Silence.** Brief silences are deliberate. The narration sets up an animation ("watch the leaves"), steps back while it plays, then interprets. One sampled video holds a roughly 34-second unvoiced stretch; most pauses are a few seconds.
- **Layered reveals.** Overlays are turned on one at a time, with a prediction asked before each.
- **Media limits as beats.** The limits of the medium become teaching moments: "the colors are too close to read, so let's draw a line", "I can't render any more of these".

## Opening and closing lines

**Openings.**
- They reach the central question fast, with a median of 38 seconds.
- **Short form.** About 15 serialized episodes open by restating last episode's unresolved question in one sentence, then pose the immediate task.
- **Standalone form.** Usually the first line makes a pointed claim about a specific object or result and withholds the why. Or it contrasts a visible success with a dismissal, or shows a picture that seems to contradict a named rule.
- **Then a question.** The opening often ends on one sharp question, or a stack of 3–5 that serves as an implicit roadmap.
- **Never** a definition or a correction of a term.

> Invented opening: *"Every winter, the same stretch of one mountain road ices over first, a full day before the rest. The road crew has a map of exactly where it happens. What they didn't have, for forty years, was a reason."*

**Closings.**
- Open question is the most common ending (32 of 69), followed by callback (13 of 69) and big picture (11 of 69).
- **Serialized close.** Restate exactly which question is still unanswered, sometimes as a homework task with real data, and say plainly that the next episode starts there.
- **Callback close.** Rework the opening claim so it lands with new meaning, without repeating it verbatim. The callback is not reuse; the earlier quote or claim now means something new.
- **Big-picture close.** Zoom from the narrow trick to what it quietly made possible.
- **Tone.** Endings stay calm. An unsolved question is framed as an invitation, not an apology.

> Invented closing: *"So the ice isn't caused by the shade, or the altitude, but by the bridge underneath it, cooling from both sides. What the road crew still can't predict is which bridge will crack next, and that turns out to be a much stranger problem."*

## Pitfalls

- **Reading dense notation aloud.** Subscripts, multi-digit indices, chained derivative symbols, or several variable swaps in quick succession appear in about 8 videos. Say the role of a symbol, not its spelling.
- **Letting the screen hold the only copy of the key numbers.** About 6 videos leave the audio unable to follow on its own. Speak at least the one number the argument turns on.
- **Rushing the last complication.** The first mechanism gets careful scaffolding, while the late step or the general case is compressed into one sentence (about 7 videos). Either give it room or defer it explicitly.
- **Hand-waving at the climax.** A video that has derived everything step by step should not end on "trust me, it works out" (2 videos).
- **Repeating a quote or thesis sentence verbatim** two or three times (about 4 videos). A callback must add meaning.
- **Long recaps of basics before the central puzzle returns.** Several minutes of recap before the question comes back (about 3 videos).
- **Assuming the previous episode.** Episodes that rely on prior parts sometimes skip a one-line recap of what the running example even is (about 6 videos).
- **Abrupt tonal breaks**, such as an ad or plea landing right on the strongest cliffhanger (about 4 videos).

## Rules

1. Say "we" and "our" for the investigation. Save "I" for personal reactions and your own judgment, and say "you" only to the viewer directly.
2. End every section with a short pivot question in the viewer's words, and open the next section by answering it.
3. Shrink every big system to a toy you can compute by hand. Work there, then say out loud that you are scaling back up.
4. Plug in a concrete number and nudge it before writing any general formula. Read the formula's meaning, not its symbols.
5. Let the viewer see a mechanism work before you name it. Introduce the term as a reward, ideally after the payoff.
6. Offer the plausible fix or the naive experiment, give it one sentence of credit, then show the check that breaks it.
7. Voice the viewer's strongest objection plainly before answering it, and answer it with a test, not an assertion.
8. Keep one running example or benchmark throughout, and test every new method on that same case.
9. Give every big number a scale: an era baseline, a human-scale object, or a "times more than" comparison. Read exact figures when precision is the point.
10. Introduce people and papers at the moment their idea is needed. Let quoted reactions convey magnitude instead of saying "this was huge".
11. Before each animation, say what its axes and colors mean. Then point with "notice" and "this", and pause while it plays.
12. Always say the takeaway aloud, even when the screen carries the steps.
13. Make humor dry and rare: understatement, deadpan anticlimax, mock triumph before a failure. Never put a joke inside a derivation.
14. Open on a specific claim, picture, or contradiction that withholds the why, and reach the question within about 40 seconds. Never open on a definition or on correcting a term.
15. Close by naming exactly what is still unknown, or by giving the opening claim new meaning. Don't summarize and don't repeat earlier lines verbatim.
