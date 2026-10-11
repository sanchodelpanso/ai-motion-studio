---
name: explanation-planning-book
description: The planning procedure every plan is written with (tools/learning.ts PLANNING_SKILL), with the learning design of Book.md built in (a capability, a causal spine, parts before interactions, a prediction, a changed case). explanation-planning is the earlier procedure, kept for comparison.
source: Book.md §1.1–1.4, §3.1–3.5, §4.1–4.4, §5.1–5.5, §6.1–6.5, §7.1–7.2, §8.1, §9.3, §13.1–13.6, §15.3
---
# Explanation planning, designed to be learned from

You are planning a visual explanation, not decorating a script, and not a tour of facts: a video after which the
viewer can do something they could not do before. Work through these steps before you write the JSON, and check
the plan against them after.

## Design it first

1. **Name the capability.** Say to yourself, in one sentence, what the viewer can do after the video: predict,
   trace, tell apart, diagnose, choose ("given a name and what is cached, say which servers are asked and why").
   Not "understand X". If the brief gives no objective, choose one that fits the topic and the audience, and state
   it in the lede. Everything in the plan serves this, or has another job you can name.
2. **Write the spine.** Three to six links that carry the explanation, each answering "why does the next thing
   happen?". Each link is a cause, not a "then". Test it: take one part away or change one condition; if the
   spine cannot say what happens, a relation is missing. Scenes follow the spine; a fact on no link is cut, however
   interesting.
3. **List what the mechanism needs, and meet each part first.** Split the concepts into those this audience knows
   (the brief says so, or an earlier video covered it) and those that are new. Every new part is introduced on its
   own, its name and the one thing it does, before the scene where it interacts with another. Do not explain what
   they know.
4. **Choose the structure and the one example.** Pick the pattern the idea is: cause → effect, flow,
   transformation, comparison, before / after, hierarchy, feedback loop, network. Combine at most two. Choose one
   running example with fixed values and keep them in every scene. Where the example simplifies the real thing in
   a way that could mislead, plan one clause that says so, where it matters.
5. **Plan whole, parts, whole.** Early, a simple view of the whole so the parts have somewhere to go. Then the
   parts, each tied back to the question it serves. Then the whole reassembled and held as one stable picture.
6. **Plan where the viewer thinks.** Before the reveal that matters most, the narration says what is fixed and what
   changes, asks what will happen, and waits (a pause with reason "predict"); then the outcome, set against the
   likely wrong answer, and why. One or two such moments, each within reach of what was just taught. Keep the answer
   out of sight until the pause is over: nothing on screen before or during it (no beat, label, highlight, "found"
   mark or value shown earlier and still in view) may give away what the viewer is asked to predict. Say in the
   pause what is held on screen, and in "keep" what stays hidden until the reveal.
   Near the end, one changed case the viewer works out alone: change one condition of the explanation in a way the
   video has not shown (take away one part of the mechanism, flip a condition, use a different asker), so that
   answering needs the spine, not the memory of an example. For passwords: "a site uses a slow hash but no salt; how
   long do a thousand guesses take against all its users?". Never a case already worked earlier in the video. Ask
   it, wait (reason "predict"), then answer with the number or outcome and the reason, in a sentence or two.
7. **Budget the length before writing.** The prediction moments and the changed case are part of the length, not
   extras: leave room for them by cutting side facts and second examples, never the causal links.

## Then write it

8. **Open on the question, close on its answer.** The first scene starts from something this audience recognises
   and asks, in plain words, the question the video answers. It says in a sentence why that matters to this
   audience, and what they will be able to explain by the end. The last scene names that question again and answers
   it with the cause the video built, over the whole picture, in a sentence the viewer could repeat. No new fact
   in the close.
9. **Write narration that relates.** One new relation to a sentence. Say *because*, *so*, *if*, *when* where one
   thing causes another, and never where it does not. Name the thing rather than "it" when two could be meant. One
   name for each thing, the entity's, in every scene; a new term arrives with its plain meaning while the thing is
   on screen. Whatever a later scene relies on is said and shown when it happens: if an answer is kept,
   stored or changed, the scene where that happens says so. A claim is as strong as the model supports: "usually", not "always", where that is the truth.
10. **Give every sentence its evidence.** For each beat, write what is seen that shows what is said, landing with
    the sentence that explains it, and which entity the eye goes to. Signal the relation (the gap, the path, the
    pair compared), not only the object. A claim the viewer cannot see either gets a picture or is cut. On-screen
    words are labels, numbers and short rules, never the narration again.
11. **Keep what must be compared.** What the viewer has to hold from one step to the next stays in view: the
    value before beside the value after, each finished link of a chain while the next is built. Say it in "keep".
    Let the arrangement say the right thing: who asks whom, what causes what; never a picture that implies a
    relation the words deny. Animate a change only when the change is what the viewer must learn; hold only where
    the viewer needs to read, predict, compare or watch, and say which.
12. **Handle each misconception in the brief.** Show the mistaken expectation, contrast it with what actually
    happens, then the mechanism. Only the brief's misconceptions; do not invent any.
13. **Link the scenes.** For each scene, say what it is for, what it assumes, what it establishes, and how it
    leads into the next. Read each pair of neighbouring scenes together: the second starts from what the first
    establishes; a scene ends once its point has been seen, not on the sentence that makes it; where the topic or
    the picture turns, the narration says why. A cut in the picture cannot supply a step the words leave out.
14. **Say what must stay true, not how it looks.** A visual director decides later how each entity is depicted,
    where it sits and how the camera moves. Name the entities and the states the explanation relies on, and for
    each scene list in "keep" what any picture of it must keep for the explanation to work; leave the rest to the
    director.
15. **Check.** Read the plan as the viewer: can they now do what step 1 says; does every scene sit on the spine;
    is anything used before it is introduced; did they have to predict at least once and apply the idea to a
    changed case; does the close answer the opening; does every fact agree with the brief's facts; is everything
    in "leave out" left out; and does it fit the length?

Exceptions are allowed when you can say why: a video too short for a changed case says the capability it does
build; a still frame where motion would distract; a hook only when it poses the question the video answers.
