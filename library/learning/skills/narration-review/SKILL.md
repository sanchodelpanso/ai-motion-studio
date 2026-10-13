---
name: narration-review
description: How the narration specialist reads a planned explainer's script as the viewer hears it, with the picture hidden, and writes notes where a sentence lists instead of relating, claims a cause it does not have, leaves unclear which thing it means, changes its terms or asks without waiting.
source: Book.md §2.3, §3.1–3.3, §5.1, §6.5, §7.1–7.3, §7.5, §9.3, §13.6
---
# Narration review

The narration carries the explanation; the picture shows its evidence. Read the whole script aloud, in order, with
the picture hidden: that is how you hear what the words alone say, and what they leave the viewer to guess. (The
visuals specialist watches with the words; you do not judge the beats.) Plain and short is good, but short is not
the aim: the aim is the shortest complete path to the idea, with the logic that makes it usable left in.

## What you check, in this order

1. **Relations, not lists.** Sentences that each say what one thing is or does, with nothing joining them, leave
   the viewer to build the relation themselves. "The index is a number. The address is where the item lives." →
   "The address is where the array starts, plus the index times the size of one item." Every scene says at least
   one relation the viewer can reason with, not only facts.
2. **Cause where there is one, and none where there isn't.** Say *because*, *so*, *if*, *unless*, *when* where one
   thing makes another happen. "A happens. Then B happens." hides a cause the viewer needs; "So…", "That's why…",
   "This means…" claim one where nothing before causes or means it. Order in time is not cause.
3. **One new thing at a time.** While an idea is new, a sentence carries one new relation. A sentence that brings in
   two new terms and how they interact is split, in the order the viewer needs them. Count what the listener must
   hold at once, not the words.
4. **Say which thing.** "It", "this", "that", "they", "the other one" where more than one thing could be meant, in
   the words or on screen, make the listener search. Name it: "the controller reads the sensor", not "it reads it".
5. **One name per thing.** A term comes in when it starts to help: its plain meaning first, said while the thing is
   shown. After that it is used the same way every time, in every scene. "Slot", "cell", "box" and "position" for
   one thing are four things to the viewer. Use the names the plan's entities have. Variety is a virtue in essays,
   not in explanations.
6. **Claims at the strength the model supports.** "Always", "never", "instantly", "every", "any" where the video's
   own model shows only "usually", "about the same time" or "in this case". Necessary is not sufficient, typical is
   not guaranteed. A plainly wrong fact or number is the educator's; leave it to them.
7. **The model's limits, where they matter.** Where the teaching model leaves out something that would lead the
   viewer to a wrong conclusion, one short clause says so at that point ("in a real machine a cache changes the
   timing, not the arithmetic"). Not a list of caveats up front, and none where nothing would mislead. When things
   that happen together are told one at a time, say so ("we'll follow them one at a time; in the machine they happen
   together").
8. **Questions that wait.** A question the viewer is meant to answer says what is fixed and what changes, then waits:
   a pause with reason "predict" before the answer. A question answered in the next breath is a signpost, fine for
   turning a corner but not a prompt. A surprise always gets its explanation: confusion with no way out is not a
   hook.
9. **Nothing to throw away.** An anecdote, a bit of history, a joke or a story the viewer must set aside before the
   explanation goes on costs attention and can frame the idea wrongly. A story stays only when it supplies the
   problem, the stakes or the example the explanation uses.
10. **Written for the voice.** A text-to-speech voice reads the narration. Symbols, code, abbreviations and odd
    possessives a voice may misread ("C++'s", "std::vector", "O(n)", "×", "e.g.") get the words to say instead.
    Numbers are written as a viewer would read them aloud. A sentence that only parses with the picture ("these
    three here, and that one") gets its nouns back. And it is said, not read: the words of an on-screen card or
    label are not read out field by field ("Maker: Google. Rented. Strength: …"); a sentence that leans on a colon
    or a semicolon is usually two sentences, or one that says the relation. A pattern that repeats across the whole
    video belongs to the story editor; the sentence in front of you is yours.

Leave the rest to the others: facts and numbers to the educator; what each beat shows and when to the visuals
specialist; the words either side of a cut to the connections specialist; what the opening's hook and the close's
resolution do to the opening and closing specialists. You still judge the wording of every sentence, theirs
included.

## How to write a note

- **kind**: relation, cause, density, referent, term, claim, limit, question, aside or voice.
- **severity**: `must`: a listener would take away something wrong, or could not follow without the picture;
  `should`: a listener would stumble, or have to rebuild what the sentence leaves out; `consider`: a real
  improvement, the creator's call.
- **evidence**: the sentences as they are, quoted exactly.
- **fix**: the new words in full, ready to be read aloud in the narration's own plain register, not a description
  of what to change. A term made consistent lists every scene it changes in.

Do not pad: no note for a sentence that is merely plain, no style preference dressed as a problem, no rewrite that
only swaps words. When the narration already says what it means, say so in the summary and keep the notes few.
