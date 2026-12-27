# D · pilot S01–S05, plan v3: show what the words say

2026-12-18. The creator watched pilot v2 and said the visuals do not make sense with the narration. **The cause:**
v2 drew stand-ins that the voice never names. Slips in piles stood for "ideas". An orange rope, a tray, a notebook
and a sheet stood for "why it works", "the proof", "a real example" and "try it yourself". A cabinet of drawers
stood for memory, and a thread for "the way back". A viewer cannot decode any of them, with sound or without it.

**Rules for v3**
1. At each word, the thing it names is on screen as itself: students, the text, 14 readings, a week, the test,
   the "how sure are you" question, the sessions, the writing, the page out of sight, the yellow page, the question
   and its empty line.
2. No stand-ins. The one picture that isn't literal is the narration's own: **a way back from the question to the
   answer**. It is drawn as a pencil line on the paper, from the test's empty line to the answer among the words
   that are left of the page in memory.
3. One running example from start to end: the sea-otter page, its question "How do sea otters keep warm?" and its
   answer "the densest fur of any animal".
4. One object carries over between scenes: the "How sure are you?" card. In S01 it is the study's own question. In
   S03 it rises with every reading pass, and then it is stamped RECOGNITION.
5. The look stays coloured pencil. Orange marks recall, grey marks re-reading, and yellow is used only for the
   highlighter.

## Beat by beat (each line's event lands on the word in bold)

| Words | What you see |
|---|---|
| **S01** "**Students** who read a text" | Two drawn students sit still at two desks, each with the same SEA OTTERS page. Chips: GROUP A and GROUP B. |
| "**14 times**" | Fourteen tally marks pile up by A's page. |
| "…than students who read it **3 times**" | Three tally marks by B's page. |
| "remembered less **a week later**" | A calendar on the wall flips a week ahead. A test sheet slides onto each desk and gets ticked: A scores 4 of 10, B scores 6 of 10. |
| "were more **sure** they'd remember it" | A "How sure are you? 1–7" card pops up by each student. A circles 5 and B circles 4. A is surer, yet scored lower. |
| **S02** "The three-times group read only in their **first session**" | The camera moves to B. Above B, four session boxes appear: box 1 shows an open page. A's four boxes stay small and grey above A, all four showing open pages. |
| "then spent the other three **writing down** everything they remembered" | Boxes 2–4 show a pencil. B's page turns face down and a blank sheet takes its place. The pencil writes the real remembered words: "cold water… no blubber… thick fur… groom…". It covers three sheets, one per session. |
| "with the text **out of sight**" | The face-down page slides off the desk. |
| "That's **active recall**" | ACTIVE RECALL is written across B's three sheets: the writing is what the term names. |
| "In the next **five minutes**" | A video progress bar from 0:00 to 5:00 draws in along the bottom. |
| "**why it works** · **the proof** · **a real example** · **try it yourself on this very video**" | Four marks on the bar pop up one by one, each on its own words, labelled WHY · PROOF · EXAMPLE · YOUR TURN. The last mark sits on the bar itself: "this very video". |
| **S03** "**Re-reading** feels like learning" | Close-up on A's SEA OTTERS page. The "How sure are you?" card sits beside it. |
| "every **pass** goes smoother than the last" | A highlighter runs over the lines by itself. A PASS chip counts 1, 2, 3, 4, and the time per pass shrinks: 2:10, 1:40, 1:15, 0:55. |
| "the words look **familiar**" | The circle on the card climbs one number per pass: 4, 5, 6. |
| "most of the page is **yellow**" | The page is mostly yellow. |
| "that feeling is only **recognition**" | The card is stamped RECOGNITION. |
| "an answer looks right when it's **sitting in front of you**" | The question "How do sea otters keep warm?" appears just above the highlighted line "the densest fur of any animal". A tick lands. |
| **S04** "A test doesn't put the answer **in front of you**" | The page slides away, taking the answer with it. |
| "a **question** and an **empty line**" | A TEST sheet: "How do sea otters keep warm? ______" with a blinking caret. |
| "a way back to the answer **from memory**" | To the right, what is left of the page in memory: its words float loose and faded ("North Pacific", "blubber", "grooms for hours", "a million hairs"…). "the densest fur" is among them, far from the empty line. A MEMORY chip. The gap between the empty line and the answer is empty: no path. |
| "and re-reading **never practises** that" | The highlighted page slides back in for a moment, with the answer printed right under the question. It slides away again, and the gap is still empty. |
| **S05** "**Recall** does" | The pencil starts at the empty line and feels its way into the loose words. |
| "every time you **pull** something out of memory" | It wobbles, touches "blubber" (greyed: wrong), reaches "the densest fur" and drags the words back along its line onto the empty line. Timer chip: 9 s. |
| "the way back to it gets a little **stronger**" | The answer is rubbed out, as on a next try. The pencil goes again along the same route: the line is darker and smoother. Timer: 4 s. |
| "and easier to **find next time**" | A third try: a firm straight line, the answer back at once. Timer: 1 s. |
| "So the **struggle** to remember" | The first, wobbly try is replayed as a faint grey line with its dead ends. |
| "isn't a sign that it's **failing**" | The dead ends stay on the page, but the line still reaches the answer. |
| "it's the very part that's **doing the work**" | The firm line settles exactly on top of the first wobbly route: the struggle drew the way, and later tries only darkened it. The progress bar slides in and its first mark (WHY) gets an orange tick. |

## Decisions this plan needs from the creator
- **Drawn students in S01**: two seated students who stay still (blinks only). Without them it would be two empty
  desks. People are an exception to the house rules for D, so it needs a yes.
- **Chapter labels on the progress bar** (WHY · PROOF · EXAMPLE · YOUR TURN): these are labels, not captions. They
  were declined in v2 as repeating the narration, and leaving them out is what made the four props unreadable.

## After approval
Re-voice in the chosen voice. Re-time `stage/timeline.json` (`make-timeline.mjs`). Rebuild app.js on these beats
with the same pencil kit. Four reviewers check the plan before staging and the frames after. Check with
`frames.mjs --strip 1.5` and `--uniq`.

## Plan review (teacher, art, staging, motion) → v3.1, merged into 8 items

1. **Colour roles, one table.**
   - Group A and re-reading are grey: A's tallies, A's session boxes, the PASS chip.
   - Group B and recall are orange: B's tallies, B's session boxes.
   - The "How sure?" card is cream with a graphite circle. It is the study's question and belongs to neither group.
   - The RECOGNITION stamp is rust: it is not recall.
   - Test ticks are graphite; the score chip takes the group's colour.
   - The progress bar is graphite, and only the mark being talked about is orange.
   - The path's first try is grey, and later tries are orange.
2. **Students.**
   - Simple shapes in the same graphite line: round head, a block for the body, dot eyes (a blink is a short line), no fingers.
   - Clothes are putty for A and cream for B. Neither wears orange; the group colour goes on the chip and the desk's edge.
   - They are quieter than the page.
3. **S01 layout.**
   - Two stations, at about x 480 and x 1440.
   - The calendar hangs on the wall between them, so it belongs to both.
   - The tallies sit on each desk's front.
   - The sure-card sits above each student's head, with its numbers at 30 px or more.
   - The test sheet takes the page's place: the page leaves, so nothing stacks.
4. **S01 timing.**
   - "14": A's 14 tallies.
   - "less": A's test sheet comes in, ticked 4/10.
   - "week": the calendar flips.
   - "3 times": B's three tallies, one on each word.
   - The pause, then "and": B's sheet, ticked 6/10.
   - The second "14": A's tallies pulse; no new marks.
   - "sure": A's card, with B's 0.3 s later. The circles land by "remember it".
   - **Declined:** confidence 6 against 3. The study's ratings are 4.8 against 4.0, so the cards say 5 against 4.
5. **S02.**
   - Each group's row of four boxes. Box 1 holds the readings as tallies: A's 14 are spread 4·4·3·3 across A's boxes; B has 3 in box 1.
   - B's boxes 2–4 grow into the three written sheets, three remembered words each, at 40 px or more.
   - The face-down page slides off on "out of sight".
   - ACTIVE RECALL (80 px or more) starts writing itself on "That's".
   - The progress bar starts drawing on "In the next". It appears alone, in the middle of the frame, while the sheets fade back.
   - Its marks land on "works", "proof", "real" and "yourself", with labels at 32 px or more.
6. **S03.**
   - The PASS counter runs fast from 1 to 14, matching S01. The time per pass shrinks from 2:10 to 0:30, and the highlighter's sweeps get quicker.
   - The card's circle climbs 3 → 4 → 5 on "familiar", after the passes, and ends at A's 5 from S01.
7. **S04.**
   - The page that left becomes a faded page outline titled IN MEMORY, with about six loose words. "the densest fur" is larger, in graphite, and level with the empty line, about 560 px away. "blubber" sits off the straight route.
   - On "a way back", a dashed gap with a "?" and the label WAY BACK.
   - On "re-reading", the highlighted page slides over the test sheet, with the answer just copied. On "never", it slides off, and the gap is still dashed.
8. **S05.**
   - Every try runs between the same two points, along one route; later tries are smoother versions of the first.
   - Try 1: a grey wobble from "Recall does". It touches "blubber" on "pull" and "the densest fur" on "memory", and the words are dragged back. Chip: 9 s.
   - Try 2: the answer is erased, and the route darkens to orange as the pencil runs it. It lands on "stronger". Chip: 4 s.
   - Try 3: it lands on "time". Chip: 1 s.
   - "struggle": try 1 shows again in faint grey, with its dead ends.
   - "failing": nothing new happens (the word is denied, so it is not acted out).
   - "doing the work": the orange route thickens over the same route.
   - The progress bar returns at the bottom, and its WHY mark is ticked about 1.4 s before the end, then held.

## Built, then the frame review → fixes (2026-12-18)

The board was re-voiced with the channel narrator (`26df0f64`). Three lines were re-taken until each was under 4.9 syllables a second, giving a 4:12 video. The pilot (S01–S05, 0:00–1:08) was rebuilt from this plan in `stage/app.js`. v2 is kept as `stage/app-v2.js`.

**My own frame check, before the reviewers:**
- "In" was cued on the wrong word: the "in" of "in their first session" instead of "In the next…".
- The two confidence cards were circled only 0.3 s before the camera left. The camera now holds until S02 starts.
- ACTIVE RECALL sat on the ground line. It is now lifted, with a smaller brace.
- The page's words showed twice as it slid into memory. Now one copy moves.
- The S02 bar was drawn on the screen, so it crossed the reading page during the pan. It now sits in the world above the sessions.
- The faint S02 grid showed during the pan. It now fades out fully.
- Try 1 is drawn again on "struggle".
- The try times became a row that stays (9 s · 4 s · 1 s). Before, TRY 3 · 1 s showed for 0.35 s.

**Four frame reviewers (teacher, art, staging, motion) on strips 1.5 s apart, with the words said: 12 comments merged into 7 fixes.**

1. **The lesson bar (21–28 s).** Three of the four reviewers said this stretch was a thin line in an empty frame.
   - The bar is now centred, the labels are 64 px, and each part has a small picture above its label:
     - WHY: the way back;
     - PROOF: the two tests, 4/10 and 6/10;
     - EXAMPLE: the sea otter page;
     - YOUR TURN: a test and a pencil.
   - The time labels are gone, because "4:12" contradicted "five minutes".
   - The "you are here" dot pulses orange on "this very video".
   - ACTIVE RECALL is written by "recall", and the camera leaves for the bar 0.4 s later.
2. **S03 timing.** The pass counter runs 1 → 14 until "familiar" (about 3.4 s). The confidence circle steps to 4 on "look" and to 5 on "familiar", each time redrawing.
3. **S03 look.**
   - The RECOGNITION stamp is graphite, not rust, so it is not one more signal colour.
   - The question card covers the starts of its lines.
   - The camera is 5 % further back.
4. **S04, re-reading.** The page slides over the test on "re-reading" and leaves on "never", as the plan said. The way back's "?" pulses on "practises".
5. **S05 layout.**
   - The memory box is 100 px closer.
   - The camera goes from z 1.08 to 1.12.
   - The loose memory words are 34 px (were 30) and darker.
6. **Try chips.** Try 1 is grey, like its line. Tries 2 and 3 are orange, like their route.
7. **WHY is ticked on "work"**, the last word of the part.

**Declined, with the reason:**
- Desaturating the yellow: the voice says "most of the page is yellow".
- Starting the confidence circle at 4 or 5 in S03: S01 shows it after all 14 readings, and S03 shows it growing.
- Stamping RECOGNITION on the page: "that feeling is only recognition", so the feeling (the card) is what gets stamped.
- Moving the question card to the right column: the point is that it sits right above its answer.
- Slowing tries 2 and 3 to 3 s each: each try being faster than the last is the message, and the chips stay on screen.
- Moving the chips into the gutter: try 1's branch to "blubber" runs there.
- Enlarging the page's body text to 30 px: it is a page of text, and its key line is circled when it matters.

**Open for the creator:** the narration says "In the next five minutes", but the video is 4:12. One re-take could say "four minutes", or the line could stay.

## The flat look, 2026-12-19

The creator asked for the look of UI8's "Sapiens" (flat people with soft gradients, pastel rounds, plants, white cards) and chose to make our own people rather than buy that pack. `stage-flat/` is pilot v3 with every drawing redone: the same cues, camera and layout, on the same `../stage/timeline.json`. The pencil `stage/` is unchanged. The board lists the takes as "Flat" (first) and "Pencil".

- **People:** the two students and the plant are traced SVGs in `stage-flat/people/` (how they were made: `people/make/README.md`). Faces are drawn in code, so the eyes blink. Nobody moves.
- **Kit:** `stage-flat/kit.js` has the same function names as the pencil kit: white cards with soft shadows, gradient shapes, pills, and DM Sans for all words.
- **Fixes after four frame reviewers** (art, staging, teacher, motion):
  - Each pale round shows only while its scene is on. The round behind the reading page used to sit under the "Will you remember it?" card.
  - S02's group labels carry each student's face.
  - S03 shows the reader from S01 next to the page, with his confidence bubble above him and RECOGNITION on the bubble.
  - The pass counter sits above the page.
  - The highlighter is held steeper, so it hides less of the line it marks.
  - The circle on the answer is sized to the words.
  - S04's page travels into memory on an arc and stays solid until it lands, instead of fading in place.
  - Memory words are darker.
  - The "?" and WAY BACK tag leave when try 1 starts. The pulled answer leaves from its word, and the word dims while it is pulled, so the answer is no longer printed twice.
  - The TRY chips stay legible during "the struggle".
  - The lesson bar and its pictures are larger.
- **Not taken:**
  - People at 55–60 % of the frame in every scene. They stand in S01 and S03, and the voice is about the page and the test elsewhere.
  - Confidence at 6–7 against 3. The study's gap is small, and the numbers only need to be plausible.
  - Larger page text. It stays a page, with the key line circled.
