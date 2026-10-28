# Welch Labs story playbook

A Welch Labs video is built as an investigation the viewer takes part in. Early on it shows a concrete, checkable anomaly: a result that should work and doesn't, or one that works and shouldn't. It then shrinks the problem to a toy version small enough to compute by hand. The obvious fixes are tried and fail on screen, often with the size of the failure measured. Each failure produces the next question, so the video is a chain of locally closed gaps hanging from one spine question. History is used as a plot engine, not as background: who was stuck, what number they couldn't get. Jargon and formal names arrive only after the viewer has seen the thing work. About 28 of the 50 sampled videos are episodes in a series, so the channel's natural unit is a short episode that answers the last cliffhanger and ends on a new one. The longer standalone videos use the same shape, with two acts instead of one.

## Numbers

| Measure | Value |
|---|---|
| Length | median 10 min (middle half 7–23, range 4–41) |
| Seconds to central question | median 38 (middle half 14–70); series episodes usually ≤15 s; outliers up to ~8.5 min |
| Beats per video | median 12 |
| Seconds per beat | median 49 (short episodes ~30–40 s, long videos often 90–150 s) |
| Misconceptions per video | median 2 |
| Curiosity gaps per video | median 4 |
| Analogies per video | median 2 |
| Beat roles | mechanism 16%, complication 12%, payoff 8%, hook 7%, demonstration 7%, reveal 7%, outro 6%, setup 6%, history 6%, question 4%, other roles (intuition, misconception, generalization, sponsor, aside, recap) make up the rest |
| Ending types (of 69) | open question 32, callback 13, big picture 11, call to action 6, other 5, summary 2 |
| Visual dependence | high in 57 of 69 |

## Hooks

Measured frequencies are of 69 videos. Every hook type shows something concrete within the first 30 seconds: a graph, a number, a prop, a measurement or a quote. None opens by defining a term.

**Counterintuitive claim (11 of 69).** Steps: (1) show a result that breaks the viewer's model of how the world works; (2) escalate the stakes right away, either from quirky to dangerous or from huge success to rejection; (3) promise there is a real mechanism behind it. In serial episodes this hook often flips the previous episode's success into a red flag: "too accurate is suspicious," "it memorized, it didn't learn." Why it works: the viewer's own model is what's on trial. *Example:* Show two loaves from the same dough, one stored in the fridge and one on the counter, and reveal that the cold one went stale three times faster. Then raise the stakes: bakeries throw away tonnes of bread because of this exact instinct.

**Question (10 of 69).** In the sample this is almost always a series continuation. The episode restates the last cliffhanger as a concrete task in its first 5–15 seconds and starts working on it immediately. For a standalone video, the question has to be tied to a visible object. Why it works: it creates momentum with no preamble. *Example:* "Last time the traffic model predicted a jam with no accident in it. Today: where exactly does the first car brake?" The video then cuts straight to a 10-car ring road.

**Mystery (10 of 69).** Steps: (1) show a behaviour or artifact while withholding what it is or why it happens; (2) give it apparent agency ("it knows," "it changes its mind"), or tease it as eye candy to be explained later; (3) attach human stakes or a historical struggle. The withheld artifact is often paid off much later, at 60–90% of runtime. *Example:* A flock of starlings turns as one body with no leader. Show a single bird's flight path looping inside the swarm, and leave unexplained why that bird never collides with anything.

**Puzzle (9 of 69).** Steps: (1) pose a problem the viewer can half-answer in two seconds; (2) validate the easy answer; (3) bring in a rule or the data showing the easy answer is incomplete or wrong. Often the expected number and the actual number are put side by side, such as 2× expected against 1.4× measured. *Example:* Ask how many weighings it takes to find the one heavy coin among nine. The viewer says eight, and the video shows a scale that does it in two.

**Historical moment (8 of 69).** Steps: (1) drop into a specific place and date where a measurement or result spells trouble; (2) give the baseline number and the crisis number; (3) name the deadline or the cost. Why it works: an abstract problem becomes a ticking clock with a protagonist. *Example:* A 1900s lighthouse keeper logs that the lamp's visible range has dropped by half since the new lens was installed, and the shipping season opens in six weeks.

**Demonstration (6 of 69).** Steps: (1) run the finished system or a physical prop on screen without naming it or explaining it; (2) show what it can do with trivial inputs; (3) withhold its textbook name and its "how." *Example:* A cardboard tube with three mirrors sorts coloured beads into cups as they roll through. The video calls it "the machine every barcode scanner descends from" before saying anything about optics.

**Paradox (6 of 69).** Steps: (1) show visual or empirical proof that something should fail; (2) back the doubt with an authority or a theoretical argument; (3) put it against the undeniable fact that it works, or the opposite. The strongest versions build a "solution by construction" proving the system should succeed, then show it doesn't. *Example:* A taller wind turbine should catch more wind, yet the 120 m prototype produced less power than the 80 m one. Show both power curves.

**Stakes (4 of 69).** Name a silent, costly failure mode, one that doesn't crash and quietly ruins results, so the solution is an urgent need. *Example:* A miscalibrated pharmacy scale doesn't beep. It shorts every dose by 4% for months.

**Cold open scene, recap and other (5 of 69 combined, rare).** A cold open drops in on real dialogue asking the stakes question aloud. Recap and "other" are serial bridges that state the episode's coding or building goal straight away.

## From hook to question

The central question arrives at a median of 38 seconds (middle half 14–70). The gap is filled in one of three ways:

1. **Escalation (most common in standalone videos).** The hook's anomaly is pushed one step further: a bigger version, a second example, or a theorem that says it can't be so. The question then crystallises the tension. Sometimes it is stated as a set of 2–3 explicit sub-questions that act as a roadmap; the sample has about 6 clear cases.
2. **Clearing false leads.** The obvious excuse (bad initialisation, slow code, a bad sample) is ruled out in a beat, so what remains is a genuine mystery.
3. **Immediate action (series episodes).** The question is the hook. It is restated in 5–15 seconds and the first setup beat starts.

Long gaps of more than 2 minutes happen when a long mechanical walkthrough of an old system comes first; the longest is ~8.5 min. The beat maps flag this as a weakness.

The question must contain:
- the specific anomaly shown, not the general topic;
- a "why" or "how," never a "what is";
- in about half the cases, two layers, a mechanism layer and a meaning or consequence layer, which later become the two acts.

## Arcs

**Arc A: Debugging investigation** (series episodes and toy-model videos; about 20 of 50 in the sample)
1. Hook: failure or puzzle carried over (~5–10%)
2. Setup: shrink to a toy and simplify the data (~10%)
3. Naive attempt, then visible failure, with the failure quantified (~15–20%)
4. Diagnose: question, then mechanism (~20%)
5. Second attempt. It either fails again (a "double failure") or works (~20%)
6. Payoff or reveal, with jargon named after the fact (~10–15%)
7. Outro: a new gap opened by the result (~5–10%)

Used when the subject is a method or a rule. The predict-formalise-test loop is often run twice in a row on parallel sub-problems, so the viewer learns the method.

**Arc B: Historical crisis and workaround** (about 10 of 50)
1. Hook: dated moment with an anomalous number (~5–10%)
2. Complication: the obvious path is closed (~10%)
3. Mechanism: the clever workaround, explained through the inventor (~20%)
4. Complication: the workaround creates a list of new bottlenecks (~10%)
5. Mechanism × 2–3: one bottleneck cleared per beat, each with a gritty operational detail (~30%)
6. Payoff: the historical event that confirms it (~10%)
7. Big picture or human scene (~5–10%)

Used when the subject has a protagonist and a deadline. A frequent variant puts the protagonist's near-success at its peak, then knocks it down in one sentence as a cliffhanger.

**Arc C: Two-act mystery** (long standalone videos over ~18 min; about 10 of 50)
1. Hook with a withheld artifact or quote (~5%)
2. Question or roadmap; sponsor usually here (~5–10%)
3. Mechanism build in a toy or a structurally identical substitute domain (~25%)
4. Main reveal near the midpoint (40–55%)
5. Second-act anomaly: a side effect of the solution that makes no sense yet (~5%)
6. Mechanism and complication: a false summit, then the real test (~20%)
7. Payoff: the hook artifact explained, often re-run on the same test case (~10%)
8. Generalization: the scale-up to the real system or a historical parallel (~5–10%)
9. Outro (~5%)

## Reveals and payoffs

- **Placement.** In standalone videos the first major reveal lands at 35–65% of runtime and closes the "how." A second question opens within one beat. The hook's own payoff lands at 60–90%. In short episodes the reveal sits at 60–85%, followed by one generalization beat.
- **Setup.** Reveals are almost always preceded by a visible failure or a false summit. The viewer sees the exact error the reveal will remove. After the reveal, the same test case is re-run for a before-and-after comparison; this happens in about 12 of 50.
- **One recurring test case.** A single concrete input (one sentence, one date, one 9-pixel patch) carried from early setup to final payoff appears in about 15 of 50. Each new method is benchmarked on it.
- **Planted early, paid late:**
  - a withheld artifact or clipped quote shown in the first 30 s and replayed in full at the end (about 6 of 50);
  - a "hold onto this pattern" fact cashed in 1–2 minutes later;
  - an anomaly in early data, such as the one pairing that behaves differently, that the late proof explains;
  - a physical prop whose units reappear when the real system is described as a multiple of it.
- **Bringing the opening back.** Callback endings occur in 13 of 69. The methods are the opening metaphor made literal as a visual, the opening quote heard again now that the viewer understands it, or the opening line echoed as the verdict. In the sample this is twice cited as broken: a hook artifact never returned to, and a title word never explained.

## Wrong intuitions as turning points

Median of 2 per video. They sit in four slots, and each one sets up something specific:

1. **Hook slot (0–15%).** The obvious answer is stated, validated as reasonable, and immediately disproved by data or a named rule. *Sets up:* the central question.
2. **Naive-fix slot (15–50%).** The viewer's likeliest fix (more data, faster code, tune one variable at a time) is actually run, and its failure is measured, for example "still takes two weeks" or "off by up to 70%." *Sets up:* the real mechanism, because the failure shows which part of the model to keep and which to change. Recurs in about 20 of 50.
3. **False-summit slot (55–75%).** A plausible result appears to work, then a second check breaks it. *Sets up:* the true reveal, which then feels earned. About 6 of 50 use a double failure, where two reasonable methods fail in a row before the real one.
4. **Myth slot (75–90%).** A popular or textbook misbelief is corrected only after the mechanism is understood, so the viewer can see why it is wrong. *Sets up:* the generalization or big picture.

Wrong intuitions are often voiced by a historical expert or an imagined heckler, or the narrator admits to having believed them. That keeps the viewer from feeling foolish.

## Curiosity gaps

- **Count and structure.** Median of 4 per video: one spine gap opened by the hook, 2–4 local gaps, and usually one closing gap left open.
- **How many open at once.** Typically two, the spine plus the current local gap. Long videos sometimes run three, adding a withheld artifact.
- **How long they stay open:**
  - Local gaps: 10–90 seconds, often closed in the very next beat.
  - Spine gap: most of the runtime. It is frequently answered in stages, a partial answer around 30–50% and the full answer at 70–90%.
  - Withheld artifacts or quotes: from the opening to the final 10%.
  - Closing gap: left open in 32 of 69 endings.
- **Replacement rule.** When a gap closes, a new one opens within the same or the next beat. This is often triggered by the solution itself (a "before we celebrate" check), by an edge case that breaks it, or by a side effect. Gaps are planted just before interruptions such as a sponsor read, so the viewer stays through them.
- **Planting technique.** Gaps take the form of concrete, answerable targets: a number to predict, which of two curves wins, where the missing roots are. In about 8 of 50, a gap is a direct prediction task: pause, choose an answer, then see it revealed.

## Pacing

- **Beat length.** Median 49 s. Short episodes run 30–40 s per beat. Long videos let mechanism beats stretch to 2–3 minutes.
- **History:**
  - In Arc B it is the spine.
  - Elsewhere it appears as one or two beats. In short videos it comes early, to normalise confusion ("experts were stuck too"). In long videos it comes in the final third, as "why it took so long."
  - History beats over ~20% of a short video are flagged as drag.
- **Asides** are rare: humour breaks after dense stretches, or bonus material after the narrative has ended.
- **Sponsors** in long videos usually come 1–3 minutes in, right after the hook. They are flagged as a momentum killer in at least 6 of 50.
- **Recaps** appear only at series ends or after a long middle stretch, and never as the opening of a standalone video.
- **Complications** are spread evenly: one roughly every 3–4 beats, usually right after a success.
- **Pace curve:**
  - Fast hook.
  - Slower, step-by-step toy arithmetic in the first third: constants set to 1, one step computed by hand.
  - Faster "same pattern again" repetitions in the middle, where the second pass is explicitly shorter.
  - The fastest stretch comes after the reveal, scaling up to the real system in one or two beats.
  - A brief zoom-out to finish.

## Endings

- **Open question (32 of 69).** The result is restated, then the next unanswered question is named exactly. Occasionally the viewer is set a task: predict the next numbers, or decide what input to try. In standalone videos it is a frontier question about the field or the future.
- **Callback (13 of 69).** The opening artifact, quote, metaphor or line returns, now resolved, often as the literal visual form of the opening metaphor.
- **Big picture (11 of 69).** Zoom out to a historical parallel or to the field's other uses, sometimes with a sobering human note.
- **Call to action (6 of 69).** A short reflection, then a product pitch that reuses the video's visuals.
- **Other (5) and summary (2).** Multi-part closings or brisk wrap-ups. Both are rare.

## Scaling down

The shortest videos, 4–8 minutes, run 8–11 beats at ~30–40 s each. Their question arrives by ~15 s, they use one mechanism pass, one complication and one reveal, and they mostly end on an open question. For a standalone 3–8 minute explainer:

- **Keep:** a hook with a concrete anomaly (0–20 s); the question by ~30 s; a toy setup; one naive attempt that fails, with the failure measured; the mechanism; the reveal at ~60–75%; one generalization or scale-up beat; an ending that calls back to the hook.
- **Merge:** history into the hook (one dated sentence of stakes); the misconception into the naive-attempt beat; recap and outro into one line.
- **Drop:** the sponsor, the second act, the mid-video false summit (keep it only at 6+ minutes), asides, and the myth-correction slot.
- **Unlike the series episodes,** pay off the central question inside the video. The beat maps flag episodes that only diagnose a problem as unsatisfying. A small forward gap at the end is fine.

A template for 5 minutes: hook (0:00–0:20), question (0:20–0:30), toy setup (0:30–1:00), naive attempt fails (1:00–1:40), diagnosis (1:40–2:30), mechanism (2:30–3:20), reveal (3:20–3:50), scale-up (3:50–4:30), callback close (4:30–5:00).

## Pitfalls

- Don't put a sponsor or other interruption straight after the hook, at the moment of highest curiosity. This is flagged in at least 6 of 50.
- Don't open a hook that is never paid off, such as an artifact, a title word or a teased shape. This happened in 2 of 50.
- Don't spend the whole runtime diagnosing a failure and defer every answer to the next video. About 6 bridge episodes are flagged for this.
- Don't depend on earlier episodes without a ten-second re-anchoring of what the toy is. About 8 of 50 are flagged.
- Don't let a historical detour or anecdote take more than ~20% of a short video, or delay the central question past ~2 minutes in a long one.
- Don't hand-wave the step right at the climax. Two maps flag a "trust me" at the reveal.
- Don't replay the same clip or rerun the same derivation without new information.
- Don't let the middle accumulate notation or variable swaps for several minutes without a visual payoff or a new gap.
- Don't let the title's promise land only in the last two minutes after twelve minutes arguing the opposite.
- Don't run a product segment longer than ~5% of runtime after the conclusion has landed.

## Rules

1. Open on a concrete, checkable anomaly (a number, a graph, a prop, a dated measurement), never on a definition or a corrected term.
2. State the central question by ~40 seconds, as a "why" or "how" about that specific anomaly.
3. Shrink the problem to a toy you can compute on screen, and carry one test case through the whole video.
4. State the obvious answer, call it reasonable, then let data break it. Quantify how wrong it was.
5. Run the viewer's likeliest fix on screen and let it fail before you introduce the real mechanism.
6. Keep two gaps open at most, the spine plus one local gap. Whenever one closes, open the next within a beat.
7. Name jargon, formulas and theorems only after the viewer has seen the mechanism work.
8. Place a false summit, an apparent success broken by a second check, just before the main reveal.
9. Put the main reveal at 60–75% in a short video, or near the midpoint of a long one followed by a second-act anomaly.
10. Re-run the original test case after the reveal for a direct before-and-after.
11. Correct popular myths only after the mechanism is understood, in the last quarter.
12. Use history as a plot engine (who was stuck, on what number, by when), at most ~20% of runtime.
13. Plant something in the first 30 seconds that returns, resolved, at the end.
14. End on a callback or a precisely named next question, but answer the central question within the video.
15. Never put an interruption between the hook and the first payoff.
