---
name: narration
description: Write or review voice-over narration for an explainer video: hooks, the central question, beat structure, analogies, misconceptions, voice and endings, distilled from ~200 analysed pop-science videos (3Blue1Brown, Veritasium, Welch Labs, How Money Works). Use when drafting a script or chapter narration, choosing an opening, restructuring a storyboard's story, or critiquing narration that drags or opens weakly.
---

# Narration

How good explainer narration works, measured across about 200 beat-mapped videos from four channels.
This file is the shared core and the workflow. Each channel's full playbook (hook recipes with frequencies,
arcs with runtime shares, voice, pitfalls, rules) is in `reference/`:

| Style | Read | Best when |
|---|---|---|
| **Build-it-yourself** (3Blue1Brown) | [reference/3b1b.md](reference/3b1b.md) | A mechanism the viewer can reconstruct step by step: an algorithm, a proof, a system. Visuals carry the argument. |
| **Investigation** (Veritasium) | [reference/veritasium.md](reference/veritasium.md) | A real anomaly, a discovery story, or "how is this even possible" engineering. People and history give the stakes. |
| **Lab notebook** (Welch Labs) | [reference/welch.md](reference/welch.md) | One running toy example with small checkable numbers, worked through as "we"; series episodes. Median 8 min, so the closest match to short animated pieces. |
| **Follow the incentive** (How Money Works) | [reference/how-money-works.md](reference/how-money-works.md) | Systems, economics, "why is X happening" topics, or any piece whose visuals are simple and the narration must carry it alone. |

Pick one style per video and read its playbook before drafting. Mixing is fine at the level of single moves
(a How Money Works number habit inside a 3Blue1Brown arc), not at the level of arcs.

## The shared core

All four channels do these; treat them as defaults.

1. **Open on something concrete and strange, never on a definition.** A claim that sounds wrong, a phenomenon
   with one odd detail pointed out, a dated scene at its moment of crisis, a contradiction between two numbers,
   or a puzzle the viewer must commit to. Not a definition, not a table of contents, not a correction of terms
   ("X is not really Y").
2. **Ask the central question early and say it out loud.** Medians: 33–53 s, about 6–8% of runtime in the
   long videos; Welch Labs' 4–10 minute episodes mostly state it within 30 s. Phrase it as *how* or *why*, with the contradiction inside it ("how can X, even though Y?").
   Restate it in nearly the same words at each major turn.
3. **Kill the obvious answer before giving the real one.** Name the explanation the viewer is reaching for, or
   the naive method, and show exactly what it costs or where it fails. The real mechanism then has a target.
4. **Need before tool, picture before name.** Each new idea arrives right after a visible failure it fixes.
   The technical term comes last, as a label for something the viewer already understands.
5. **Smallest case first.** Teach on tiny numbers, two objects, one dimension; reuse the same toy case at the end
   to check the general result.
6. **Plant and confront wrong intuitions.** About 3 per video (range 2–5): state each in the viewer's own words,
   fairly, then break it with a concrete case, a test or a toy calculation, never an assertion. Replace any
   analogy you knock down.
7. **Run curiosity gaps on purpose.** About 4 per video: one master gap open until the final fifth, 2–3 local
   gaps opened and closed within a minute or two, a new one opened as each closes. Close every gap you open.
8. **2–3 everyday analogies.** From kitchens, sport, traffic, money — not from another technical field. Extend
   one across stages rather than introducing new ones.
9. **No naked big numbers.** Every large number gets a comparison: per person, human timescale, a familiar
   object, or a baseline from decades ago. Small round numbers teach; big real numbers only carry stakes.
10. **Plant early, pay off late.** Mention one odd detail in the first act, tell the viewer to hold it, and make
    it the key to the final act.
11. **End on the hook.** Return to the opening image or question, now explained, then one line: a wider meaning,
    or one honest open question. No recap list, no stacked finales.

### Numbers to aim for

| | 3Blue1Brown | Veritasium | Welch Labs | How Money Works |
|---|---|---|---|---|
| Speaking rate | ~180 wpm | ~160 wpm | ~165 wpm | ~200 wpm |
| Typical length | ~17–22 min | ~26 min | ~8 min | ~14 min |
| Central question (median) | ~40–70 s | ~45 s | ~33 s | ~53 s |
| Seconds per beat | ~75–85 | ~100 | ~40 (short), ~100 (long) | ~65 |
| Analogies / misconceptions / gaps | 3 / 3 / 4 | 3 / 4 / 5 | 2 / 2 / 4 | 2 / 3 / 4 |
| Visual dependence | high | high | high | low |
| Usual ending | big picture, open question | big picture, callback | open question, callback | new question that points onward |

**For short animated pieces (3–8 min), keep the ratios, not the seconds** (Welch Labs' short episodes are the
nearest model): central question by ~25–40 s,
a beat every 30–45 s, 2 analogies, 2–3 misconceptions, 3 gaps, one planted detail. At ~160–180 wpm a minute
is roughly 170 words; count before you time anything.

## Workflow

1. **Find the anomaly.** Before any structure, list what is genuinely surprising about the topic: a number
   that shouldn't be possible, a result that contradicts intuition, a real event with stakes, a failure of the
   obvious approach. Drama comes only from documented facts. Never invent motives, quotes or events.
2. **Draft two or three openings of different kinds** (e.g. a counterintuitive claim, a dated real event, a
   puzzle). Judge each by one test: does it give a reason to stay that the climax will pay off? Offer the best
   two as A/B versions rather than settling on one.
3. **Write the central question** in one sentence, how/why, contradiction built in. Then the obvious answer
   you will kill, in one sentence.
4. **Pick the style and its arc** from the table above; read that playbook's *Arcs* section and lay out beats
   with rough runtime shares.
5. **Place the teaching devices on the beat list before writing lines:** where each misconception is planted
   and broken, where each analogy enters, which gap opens and closes where, the early plant and its payoff.
6. **Write the narration** in the chosen voice. Say aloud everything the argument depends on; use "watch" or
   "notice" to point at the screen, but put the meaning in words. Leave silence only where a visual reveal
   should land, and tell the viewer what to watch for just before it.
7. **Review against the checklist** below, then read it aloud at speaking pace and time it.

## Review checklist

- [ ] First line is concrete and surprising — no definition, no term correction, no agenda.
- [ ] Central question is spoken by ~8% of runtime and restated at each turn.
- [ ] The obvious answer or naive method is named and broken before the real one.
- [ ] No term or symbol appears before the viewer has seen what it labels.
- [ ] Each misconception is stated fairly and broken with a case, not a claim.
- [ ] Every gap opened is closed (or deliberately left open at the very end, and said so).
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
- Rushing the final generalisation after a careful build.
- Endings that stack several finales or let housekeeping deflate the payoff.

## How this was made

`narration/corpus-study/` holds the pipeline: captions cleaned to transcripts, a beat map per video (paraphrased
technique, at most three short quoted lines), statistics in `stats.py`, and the playbooks written from up to 40
beat maps per channel. Re-run `synthesize.py` after adding videos to refresh `reference/`.
