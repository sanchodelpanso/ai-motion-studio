---
name: narration
description: Write or review an explainer video's story (hook, central question, arcs, reveals, gaps, pacing, endings) and its narration (voice, sentence moves, analogies, numbers, hand-offs to visuals), from 553 analysed pop-science videos (3Blue1Brown, Veritasium, Welch Labs, How Money Works). Use when drafting a script, choosing an opening, restructuring a storyboard's story, or critiquing narration.
---

# Narration

How good explainers are built and said, measured across 553 beat-mapped videos from four channels. This file is
the shared core and the workflow. The full playbooks are in `reference/`, in two kinds:

- **Story** (`reference/story/`): the shape of a video. Hook recipes with frequencies, the path to the central
  question, arcs with runtime shares, reveals and payoffs, where wrong intuitions sit, curiosity gaps, pacing,
  endings, and how to scale it down to 3–8 minutes.
- **Narration** (`reference/narration/`): how it is said. Voice, sentence moves, explaining a mechanism,
  analogies, voicing wrong intuitions, numbers and evidence, hand-offs to visuals, first and last lines.

Each kind has a `general.md` (what all four share, where they differ, which approach fits which topic, moves that
combine or clash, targets for short pieces) and one file per channel:

| Style | Story | Narration | Best when |
|---|---|---|---|
| **Build-it-yourself** (3Blue1Brown, 128 videos) | [story/3b1b.md](reference/story/3b1b.md) | [narration/3b1b.md](reference/narration/3b1b.md) | A rule or structure the viewer can rebuild and verify: an algorithm, a proof, a system. The picture carries the proof. |
| **Investigation** (Veritasium, 147) | [story/veritasium.md](reference/story/veritasium.md) | [narration/veritasium.md](reference/narration/veritasium.md) | A physical or everyday effect that looks impossible, a discovery story, a real event with a hidden cause. A demo or a scene gives the stakes. |
| **Lab notebook** (Welch Labs, 69) | [story/welch.md](reference/story/welch.md) | [narration/welch.md](reference/narration/welch.md) | A method or machine that fails, then works: one running toy example debugged as "we". Median 10 min and 49 s per beat, the closest match to short animated pieces. |
| **Follow the incentive** (How Money Works, 209) | [story/how-money-works.md](reference/story/how-money-works.md) | [narration/how-money-works.md](reference/narration/how-money-works.md) | Systems, economics, a trend blamed on the wrong cause, or any piece whose visuals are simple and the narration must work as audio alone. |

Read both general playbooks once, then pick one style per video and read its story and narration playbooks
before drafting. Mixing is fine at the level of single moves (a How Money Works per-head number inside a
3Blue1Brown arc); the general playbooks list which moves combine and which clash. Do not mix arcs or voices.

## The shared core: story

All four channels do these; treat them as defaults.

1. **Open on something concrete and checkable, never on a definition.** A claim that sounds wrong, a phenomenon
   with one odd detail pointed out, a dated scene at its moment of crisis, a contradiction between two numbers,
   or a puzzle the viewer must commit to. Not a definition, not a table of contents, not a correction of terms
   ("X is not really Y"): no channel's hooks include a definition, and term corrections are 1 of 553.
2. **Ask the central question inside the first minute, and say it out loud.** Medians are 38 s (Welch Labs),
   40 s (Veritasium), 58 s (3Blue1Brown) and 60 s (How Money Works). Phrase it as *how* or *why* about the hook's
   own object, not the field, with the contradiction inside it. Restate it at each major turn.
3. **Let the obvious answer pull, then break it.** About 3 wrong intuitions per video (2 at Welch Labs). The
   first sits in or right after the hook; grant it as reasonable, run it, then break it with a case, a test or a
   toy calculation, never an assertion.
4. **The middle is a chain of setbacks.** Mechanism is the largest beat role on every channel (16–20%) and
   complication is in the top three (8–14%). Each fix or reason answers the flaw the previous beat exposed.
5. **Hold about four curiosity gaps, two or three open at once.** One master gap stays open until the final
   fifth; close a local gap by opening the next one in the same beat. Close every gap you open.
6. **One main reveal in the back half, built only from pieces already shown.** At about 55–85% of runtime; reveal
   beats are 6–8% of beats everywhere. How Money Works alone splits it into an early reversal and a late knockout.
7. **Plant early, pay off late.** Mention one odd detail or number in the first act and make the payoff hit it
   exactly. After the reveal, rerun the opening scene or test case.
8. **Fast, slow, fast.** A dense hook, a slower cumulative middle, faster beats from the reveal on, a short close.
9. **End wide, not on a summary.** Summary endings are 2–5% on every channel. Return to the hook, then widen to a
   principle or name one precise next question. Answer the central question first.

## The shared core: narration

1. **Show the thing first, name it last.** Explain in plain verbs; the technical term arrives as a label for
   something the viewer already understands.
2. **Say the viewer's wrong guess kindly, in their words,** then break it on screen or in the arithmetic, and say
   why it felt right. Voice the strongest objection or shortcut before the answer.
3. **Work the mechanism on one toy case with checkable numbers,** carry it the whole way, and say when you scale
   back up.
4. **No naked numbers.** Every number is translated in the same breath: an image for physical scale, a per-person
   division for totals, a "times more than" for progress. Small round numbers teach; big real ones carry stakes.
5. **Turn each section on the plain question the viewer is about to ask,** and open the next by answering it.
6. **Two or three analogies, from everyday life, not another technical field.** Map each once, keep its
   vocabulary, extend one across stages, and say where it breaks.
7. **Give I, we and you each a fixed job,** and keep one voice stance: fellow thinker, skeptic's ally, curious
   witness or lab partner.
8. **Say the logic aloud even when the picture carries it:** the rule, the one number the argument turns on, the
   takeaway. Say what to watch just before a visual payoff, then go quiet for it.
9. **Admit simplifications in one sentence, at the moment.** Name sources inside the sentence, when they matter.
10. **Humour is dry understatement in the transitions,** never inside the key step.

### Numbers by channel

Medians over every beat map.

| | 3Blue1Brown | Veritasium | Welch Labs | How Money Works |
|---|---|---|---|---|
| Typical length | 17 min | 24 min | 10 min | 13 min |
| Speaking rate | 176 wpm | 163 wpm | 165 wpm | 201 wpm |
| Central question | 58 s | 40 s | 38 s | 60 s |
| Beats / seconds per beat | 14 / 79 s | 17 / 92 s | 12 / 49 s | 13 / 64 s |
| Analogies / misconceptions / gaps | 2 / 3 / 4 | 3 / 3 / 4 | 2 / 2 / 4 | 2 / 3 / 4 |
| Visual dependence | high (119 of 128) | high (116 of 147) | high (57 of 69) | low (177 of 209) |
| Usual ending | big picture, open question | big picture, callback | open question, callback | call to action (167 of 209) |

**For short animated pieces (3–8 min), keep the ratios, not the seconds:**

| Length | Central question | Beats | Analogies | Wrong intuitions | Curiosity gaps |
|---|---|---|---|---|---|
| 3 min | by 10–25 s | 4–6, 30–45 s each | 1 | 1 | 2 |
| 5 min | by 20–30 s | ~8, 30–45 s each | 2 | 2 | 3 |
| 8 min | by 30–40 s | 8–12, 35–50 s each | 2 | 2 | 3, at most 2 open |

When the picture carries the proof, write about 160–175 wpm (roughly 500 words at 3 minutes, 850 at 5, 1,300 at
8) and cut 10–15% more for silent payoffs; count words before you time anything. Drop history detours, sponsor
and outro beats, stacked asides, mid-video recaps and numbered lists longer than three. `story/general.md` has a
5-minute beat template.

## Workflow

1. **Find the anomaly.** Before any structure, list what is genuinely surprising about the topic: a number
   that shouldn't be possible, a result that contradicts intuition, a real event with stakes, a failure of the
   obvious approach. Drama comes only from documented facts. Never invent motives, quotes or events.
2. **Pick the style** from the table above (or `story/general.md`, *Choosing an approach*), and with it the
   explanatory engine: change of representation, who benefits, a setback loop, or a toy being debugged.
3. **Draft two or three openings of different kinds** from that style's story playbook (*Hooks*), e.g. a
   counterintuitive claim, a dated real event, a puzzle. Judge each by one test: does it give a reason to stay
   that the climax will pay off? Offer the best two as A/B versions rather than settling on one.
4. **Write the central question** in one sentence, how/why, contradiction built in. Then the obvious answer
   you will kill, in one sentence.
5. **Lay out the beats** from the story playbook's *Arcs* and *Scaling down*, with rough runtime shares.
6. **Place the devices on the beat list before writing lines:** where each wrong intuition is planted and broken,
   where each analogy enters, which gap opens and closes where, the early plant and its payoff, the reveal.
7. **Write the narration** in the chosen voice, from that style's narration playbook. Say aloud everything the
   argument depends on; use "watch" or "notice" to point at the screen, but put the meaning in words. Leave
   silence only where a visual reveal should land, and tell the viewer what to watch for just before it.
8. **Review against the checklist** below, then read it aloud at speaking pace and time it.

## Review checklist

- [ ] First line is concrete and surprising — no definition, no term correction, no agenda.
- [ ] Central question is spoken within the target above and restated at each turn.
- [ ] The obvious answer or naive method is named and broken before the real one.
- [ ] No term or symbol appears before the viewer has seen what it labels.
- [ ] Each wrong intuition is stated fairly and broken with a case, not a claim.
- [ ] Every gap opened is closed (or deliberately left open at the very end, and said so).
- [ ] One main reveal, in the back half, built from pieces already shown.
- [ ] Every big number has a comparison.
- [ ] The early plant pays off in the final act.
- [ ] No stretch of more than ~two beats of pure explanation without returning to the question or the stakes.
- [ ] Nothing the argument needs lives only on screen.
- [ ] The ending returns to the hook and stops; no recap list, no second finale.
- [ ] No line, catchphrase, sign-off or signature structure is lifted from any channel. Learn the moves, invent the words.

## Pitfalls that recur across all four channels

- Front-loaded setup: long recaps, montages or backstory before the question.
- Steps that exist only on screen: formulas not read aloud, "this term here" pointers with no meaning attached.
- Promising a count ("three reasons") and losing track of it.
- Planting a hook claim and dropping it, or paying off a standalone video's question only in a sequel.
- Jargon spikes: more than one new term per beat.
- Tangents that do not feed the master question.
- A register flip: a joke or a cynical aside inside the beat the viewer has to follow.
- Rushing the final generalisation after a careful build.
- Endings that stack several finales or let housekeeping deflate the payoff.

## How this was made

`narration/corpus-study/` holds the pipeline: captions cleaned to transcripts, a beat map per video (paraphrased
technique, at most three short quoted lines), statistics in `stats.py`, and `synthesize.py`, which writes the
story and narration playbooks per channel from 45–50 beat maps each (counts and medians over all of them) and
the general ones from those four. Re-run `synthesize.py all` after adding videos and copy `playbooks/` into
`reference/`.
