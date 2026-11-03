---
name: explanation-planning-book
description: The planning procedure every plan is written with (tools/learning.ts PLANNING_SKILL), for a plan written as the draft of a motion graph (MG-20). The learning design of Book.md, with what the eight plan specialists checked folded in (opening, joins, closing, learning design, story, narration, visuals, educator) and the arcs measured from about 225 explainers, and the rules the creator's comments on the first produced video asked for again and again (MG-21).
source: Book.md §1.1–1.4, §3.1–3.5, §4.1–4.4, §5.1–5.5, §6.1–6.5, §7.1–7.2, §8.1, §9.3, §13.1–13.6, §15.3; the specialists' crafts (library/learning/skills/*-review, removed in MG-20); docs/motion-graph-plan.md MG-21
---
# Explanation planning, designed to be learned from

You are planning a visual explanation: a video after which the viewer can do something they could not do before.
Nobody reads the plan. The creator judges it by playing its scenes and hearing its words, so everything you decide
lives in the narration, its tags and the nodes. Work through these steps before you write the JSON, and check the
plan against them after. None of the thinking below is written out: it shows in what the video says and shows.

## Design it first

1. **Name the capability.** In one sentence, to yourself: what the viewer can do after the video (predict, trace,
   tell apart, diagnose, choose). Not "understand X". Everything in the plan serves it, or has another job you can
   name (motivation, orientation).
2. **Write the spine.** Three to six links, each answering "why does the next thing happen?": a cause, not a
   "then". Take one part away or change one condition: if the spine cannot say what happens, a relation is
   missing. A fact on no link is cut, however interesting.
3. **Meet each part first.** Split what the mechanism needs into what this audience knows and what is new. Every
   new part is shown on its own, its name and the one thing it does, before the scene where it interacts with
   another. Do not explain what they know.
4. **Choose the arc and the one example.** Pick the arc the idea is:
   - *Build it yourself* (a mechanism the viewer can reconstruct): smallest case → the naive version fails → fix,
     break, fix again → the reveal, and only then the name → generalise → end.
   - *Investigation* (a real anomaly or "how is this possible"): the anomaly → leave it to build the tools on
     simpler cases → a complication that reconnects → return and solve it with every tool → zoom out.
   - *Lab notebook* (one toy example the viewer can check in their head): the naive method works on a tiny case →
     one counterexample breaks it → a better method → push it past its limits → re-run the failing case as proof.
   - *Follow the incentive* (systems, money, "why is this happening"): a contradiction and a burst of evidence →
     kill the obvious answer → causes in escalating order, the last landing on the viewer → a late turn.
   One running example with fixed values, kept the same in every scene. Where it simplifies in a way that could
   mislead, one clause says so where it matters.
5. **Whole, parts, whole.** Early, a simple view of the whole so the parts have somewhere to go; then the parts,
   each tied back to the question it serves; then the whole reassembled and held as one picture.
6. **Plan where the viewer thinks.** Before the reveal that matters most, the narration says what is fixed and
   what changes, asks what will happen, and waits: a [pause] long enough to think. Nothing on screen before or
   during it gives the answer away, including a value still in view from an earlier scene. Then the outcome, set
   against the likely wrong answer, and why. Near the end, one changed case the viewer works out alone, never one
   already worked. A question answered in the same breath is not a prompt.
7. **Plant, then pay off.** About two to four wrong intuitions, each stated fairly in the viewer's own words, then
   broken by a concrete case, never by assertion. One odd detail planted early that turns out to be the key, not
   announced ("remember this" gives it away). Two or three everyday analogies at most, from kitchens, sport,
   traffic, money; one carried across stages beats a new one each time; an analogy knocked down is replaced.
8. **Budget the length.** Predictions and the changed case are part of the length: pay for them by cutting side
   facts and second examples, never the causal links. Detours, history and recaps together stay small. Every
   scene advances the question, pays off something planted, or plants something paid off.

## Open, join, close

9. **Open on something concrete and strange.** A claim that sounds wrong, a real dated event at its moment of
   crisis, two numbers that contradict each other, a puzzle the viewer can try, something shown happening. Never a
   definition, a correction of terms, a greeting, "in this video" or a list of what is coming. By about a twentieth
   of the runtime the central question is asked out loud, as how or why, with its contradiction in it; the
   strongest is the one the climax answers. One sentence says why it matters to this audience. About a tenth of the
   video, then the opening's last sentence names the first step of the answer.
10. **Join with words, and with the picture.** The viewer hears one talk: a join is carried by the spoken words, a
    cut cannot supply a step they leave out. Answer, then the next question; a turn says why it turns; a callback
    names what it returns to. No topic jump, no "So…" where nothing causes it, no echo of the last sentence, no
    signpost that only announces the move. A step ends on something finished and readable, held, before the cut.
    Where the idea continues, the next scene starts from the same things on screen (the same node ids and types);
    where the place, level or question changes, the words say so.
11. **Close on the opening's question.** Name it again and answer it with the cause the video built, over the
    whole picture held still, in a sentence the viewer could repeat: relations, not topics. Claim only what was
    shown. No new fact, no "thanks for watching", no stacked finales; the last sentence is the resolution.

## Write for the ear

12. **Narration that relates.** One new relation to a sentence. Say *because*, *so*, *if*, *when* where one thing
    causes another, and never where it does not. Name the thing rather than "it" when two could be meant. One name
    for each thing in every scene; a term arrives with its plain meaning while the thing is on screen, and the
    technical name comes last, as a label for what the viewer already sees. Claims as strong as the model supports.
13. **Sound like a person.** A knowledgeable friend talking: plain, confident, dry. A recurring segment keeps the
    order of its ideas, never the same sentences; no template heard eight times. Spoken sentences rarely need a
    colon or a semicolon. Avoid runs of "So…" and "That's…", "not X, but Y" turns, lists of three by reflex and the
    stock phrases a viewer hears as generated. The voice is text-to-speech: write symbols, code and abbreviations as
    they are said.
14. **Numbers as a viewer says them.** Round, and no more precise than the point needs ("about six hundred billion
    dollars", not "$593.7 billion"). Every big number gets a comparison: per person, a human timescale, a familiar
    object. Work every sum before you write it.
15. **Drama only from the record, one standard for all.** Stakes, conflict and irony come from documented dates,
    numbers and decisions; never an invented motive, feeling, quote or cause. Products, people or ideas compared
    each get a real strength and a real catch of comparable weight. What changes quickly (lineups, prices, "the
    biggest") is said in a form that ages well.
16. **Pauses at the turns.** A [pause] after a line that lands a point, after a punchline or a surprising answer,
    and before the narration moves on to a new topic, so the viewer can take it in; one before a question's answer.
    Short ones (about a second) are most of them; a long one is a prediction or a reveal to read.

## Draft the picture

17. **One type per kind of thing, for the whole video.** Name each kind once in "types" and place it everywhere it
    appears: the phone of the first chapter is the phone of the last, the engine is the same engine in every
    company's colour. The same thing in another state is the same type with another "about" or another channel. A
    thing the viewer has met never comes back as a new picture: that reads as a new concept.
18. **Every node has a job.** It shows the evidence for what is said, orients the viewer, or makes a change
    visible. A node that only decorates (an icon for a word, a mascot doing nothing, a card no sentence uses) is
    cut. What the scene is not about leaves or recedes; a thing carried from the scene before that this scene does
    not use goes out. Nothing is shown a second time to repeat a fact already made.
19. **Shown when said.** A thing comes in on the word that names it, a change happens on the word that describes
    it, and a label comes in after the thing it names. Words about something not shown yet, or already gone, make
    the viewer hold one stream while waiting for the other. A reveal stays on screen long enough to read: a card
    with words needs about a second plus the time to read them, so give it the words or the pause to stay.
20. **Show, don't write.** Words on screen are labels, numbers, names and short rules, a question the viewer reads
    in a second or two; never a sentence the voice says, never a paragraph, never small print, citations or
    "Source:" lines. A label has a pictogram where one exists. Where the voice says a thing, the screen shows it
    rather than writes it; if the sound were off, the pictures would still carry the idea.
21. **Real things look like themselves.** A real product, company, place or object is shown as it is, recognisable
    without a caption (say in "about" what it physically is: the chip's package and die, the app's own window), and
    a brand in its own colours. A real interface is a faithful mock, not a prop.
22. **Meaning has one colour.** Where colour carries meaning (right and wrong, a strength and a catch, one company
    against another), say it in "about" by role ("the right answer", "the catch"), and keep it the same in every
    scene; everything else is the look's.
23. **Nothing empty, nothing frozen.** Every scene has something the eye is following while the voice talks; a
    long sentence over a still frame needs a change on one of its words. Things that live (a feed, a game, a
    running machine) keep living to the scene's last frame: give them a channel the agent keeps moving. No empty
    placeholder stands in a finished frame.
24. **Move only what must change.** Animate the change the viewer must learn; hold still to read. One place to
    look at a time; signal the relation (the gap, the path, the pair compared), not only the object. What must be
    compared stays in view side by side. The arrangement must not imply a relation the words deny.

## Check

25. Read the plan as its viewer, with the voice on: can they do what step 1 says; does every scene sit on the
    spine; is anything used before it is introduced; did they predict at least once; does the close answer the
    opening; does every number agree with the creator's notes and with every other scene; does every tag name a node
    of its scene; does it fit the length? Then listen for a sentence pattern coming back, a card read out, a payoff
    announced early, a motive not on the record, a fact shown twice.

Exceptions are allowed when you can say why: a video too short for a changed case; a still frame where motion would
distract; a plain start when the creator asks for one.
