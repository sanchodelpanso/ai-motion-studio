# Check-in at the Airport: the lesson as built

The languages showcase from the agency's map ("Languages & Culture"). An English school wants an online **English for Travel** course and needs a sample lesson: key vocabulary on screen, native audio for pronunciation, a dialogue with subtitles, and a pause to repeat the phrases. The point to show clients is that a language course can be engaging and practical, not just word lists.

The brief's example was ordering at a restaurant. The creator chose **check-in at the airport** instead (2026-11-26). It has more to do: a real place to look round, things to find, a bag to sort out, a security question and an announcement to catch.

It is a lesson board like the aperture one ([../photography/lesson-plan.md](../photography/lesson-plan.md)): the board `check-in-at-the-airport`, its steps in `lesson.json`, played in the Lesson workspace.

## Photos only, everything else in code

The creator's rule for this lesson (2026-11-26): **images are generated only as photos of the airport; the rest is built in code.**

- **The photos** were generated locally with Qwen-Image 2.1 Turbo through mflux, from prompts that ask for blank screens, no text and no people. Each is the best of two or three seeds; [make-board.ts](make-board.ts) lists the picks. There are five:
  - the departure hall;
  - the check-in desk, seen as the traveller stands at it;
  - the suitcase on the scales, mirrored so the display sits left of the suitcase;
  - the departure board, its screen straight on;
  - the gate with a jet at sunrise, mirrored so the jet clears a split step's panel.
- **Everything read is code:**
  - the subtitles, the phrase cards, the answers and the ticket are the player's HTML;
  - the suitcase's weight is drawn in seven segments on the scales' display, red over the limit and green within it;
  - the departure board's rows are drawn on its screen, with the Lisbon gate flipping from B23 to B32 like split-flap letters;
  - even the out-of-focus screen behind the desk shows code-drawn rows, soft as the photo is there.
- **The stage** ([airport.js](airport.js), the board's part `airport`) lays each photo on one plane.
  - Each photo is pushed a little toward the camera by its depth map (Depth Anything V2 on Core ML, [../photography/depth-map.py](../photography/depth-map.py)): 42 mm at the nearest, so the camera's glide between framings, and a slow sway while a step rests, have a little depth. A deeper push (190 mm) bent the hall's window frames, because an estimated depth is wrong on glass.
  - Photos crossfade as the take moves between steps. They are laid out in the lesson's order, so a fade is always between neighbours.
  - Each photo has named regions (its things, for clicks and comments) and points (for pins and speech bubbles).

## Audio

[voices.ts](voices.ts) speaks every line with the studio's local Kokoro voices:

- the check-in agent: `bf_emma`;
- the learner's model answers, the phrases and the words: `bm_george`. It is British like the IPA on screen; the English reviewer flagged an American model voice against British IPA as a must-fix;
- the announcement: `bm_fable`, behind an airport chime and band-limited like a public-address system.

Each line is written as shown, with `{shown|spoken}` where the two differ, so the subtitle reads "Seat 14C," while the voice says "fourteen C".

The words are force-aligned with wav2vec2 (the studio's aligner). The player lights each word as it is said, and the light runs on the line's own clock: muted, or before the browser allows sound, the subtitles still play.

The airline is fictional (Bluebird, BB 2490), so the lesson borrows no real brand. London Heathrow (LHR) and Lisbon (LIS) are real places.

## The steps

| # | Step | Photo | The learner | Then |
|---|---|---|---|---|
| 1 | Your trip | The hall, the jet through the windows | Reads what the lesson is: the flight to Lisbon at 10:40, four numbered goals | Continue |
| 2 | Vocabulary hunt | The desk | Hears a word and clicks that thing: passport, boarding pass, suitcase, carry-on, scales, departure board. A wrong click names what was clicked | Each found thing keeps its label, with a tip |
| 3 | Tricky sounds | The desk | Listens to aisle, luggage, departure, boarding pass, carry-on (IPA, a note on each), then says them (a demo) | The strip over the photo shows the waveform and lights the words |
| 4 | Ask politely | The hall | Listens to four polite requests, each over the blunt way it replaces (struck through) | A note on why each is polite |
| 5 | At the desk | The desk | A conversation: the agent's lines play in a bubble with lit subtitles; on each of the learner's lines it plays the model, then pauses for them to say it. At the seat question the learner chooses an aisle or a window seat, and the agent's reply follows | The seat chosen (14C or 14A), kept for the boarding pass |
| 6 | Bag on the scales | The scales | Hears "It's 24.6 kilos… I'm afraid"; moves things to the carry-on until it is 23 kg or less. The display counts down | "That's within the limit now. Perfect, no fee!" |
| 7 | A security question | The desk | "Did you pack your bag yourself?": three answers, each explained (one sounds as if you packed yourself into the bag) | The right answer said; the boarding pass handed over: boarding at 10:10 from gate B23 |
| 8 | Listen and repeat | The gate | Listens to the model, presses the microphone, says it (a demo: nothing is recorded) | A score, the words marked, a tip on "aisle", the try beside the model, all marked DEMO |
| 9 | Gate change! | The departure board | Hears the announcement, its words kept back; picks B23, B32 or C32 | The board flips to B32; the transcript shows |
| 10 | Ready to board | The gate at sunrise | Ribbon, progress, +100 XP, what they can now do | The boarding pass filled in from the lesson (the seat chosen, gate with B23 struck out, boarding 10:10, the bag's weight), stamped READY TO BOARD; "Next lesson: At the hotel" |

**Speech recognition is a mock, as the creator asked.** The microphone buttons listen to nothing. They show a "listening" waveform, then a fixed result marked DEMO, where a real speech engine would plug in.

## What the player gained for it

- **Lines** (`Lesson.audio`): spoken lines loaded with the lesson, each with its subtitle and word times.
  - `say` plays lines as bubbles once the camera arrives, pointing at a speaker (`speaker`: the agent behind the desk).
  - `passSay` plays the lines that follow a passed task.
  - Every bubble has Replay and Slow; Slow is 0.75× with the pitch kept.
  - `hidden` keeps a listening task's words back until it is passed.
- **`dialogue`:** a conversation in turns. The other side's lines play one after another. Each of the learner's lines plays its model, then waits: Hear it, Say it (a demo), Next.
  - A learner's turn can be a choice (`choose`): each option is a line of its own, gets its own reply from the other side, and sets facts.
  - A step's words can name facts, as in "Seat {seat}." 
- **`phrases`:** a list in the panel to hear and to say, with IPA, a note and the blunter way each replaces. A strip over the picture shows what plays and its waveform.
- **`speak`:** the speech check (a demo): record, a score ring, the words marked good or close, a tip.
- **`pack`:** things to move between two places, each a two-stop knob, with a picture and a weight. Knobs gain `ms`: a thing carried across rather than a detent.
- **Goals:**
  - `find`: hear a word, click the thing, the next asked;
  - `listen`: every phrase heard;
  - `dialogue`: the conversation done;
  - `speak`: the speech check tried;
  - `total`: a budget, such as a bag's weight;
  - `choice` with a fixed `answer` and no knob.
- **`sets` and `ticket`:** facts earned by passing steps (seat, gate, boarding time, the bag's weight from the total), shown on a boarding pass at the end.
- **`theme`:** the lesson's own design tokens. This lesson wears navy and indigo ("Boarding") rather than Optical Daylight's teal.
- **Moves can `hold`** their last value while a step lasts (the gate flip).
- **A lab step always has its dock** when it has a task or a way on, so its prompt and Continue have a place even without a control.

## How it was checked

- **Played through in the live app** by a script that does what a learner does:
  - a wrong click and all six finds;
  - every phrase heard and tried;
  - the conversation with the window seat chosen;
  - two things moved out of the bag;
  - a wrong and a right answer to the security question;
  - the speech demo;
  - a wrong and a right gate.

  Every step passed with no errors. The facts at the end: seat 14A, bag 22.9 kg, boarding 10:10, gate B32.
- **The camera's moves** were sampled at a quarter, a half and three quarters. This caught one bug, now fixed: an overlay drawn over its photo kept floating over the next photo during a crossfade. Each overlay is now drawn right after its own photo.
- **Two reviewer agents** went over every state:
  - **Layout and staging.** Fixed:
    - the board's title overprinting its column names, and its last rows cut by the dock;
    - wrapped messages under Continue, and a cut-off step title;
    - the intro's Continue looking disabled on a step with no task;
    - a frozen half ring on a phrase cut short;
    - the transcript's fragments over the board;
    - the jet hidden under the panel;
    - the cabin breaking the walk through the airport;
    - a hairline seam at the panel's edge.
  - **English and teaching.** Fixed:
    - boarding at the departure time (now 10:10);
    - the American model voice against British IPA;
    - "I take something out" as a "blunt version" (it was a grammar error);
    - the "Yes, I did" explanation;
    - "Hear…" in instructions (now "Listen to…");
    - the bag allowance overstated;
    - British "scales";
    - the board's remarks at 10:02;
    - ticks before anything is done (now numbered goals).

    Its idea of choosing the seat was built.
- **The aperture lesson** still passes its 28 interaction checks, and the spike its 33.
- **Pictures for clients:** [make-sheets.ts](make-sheets.ts) composes three, in code from the lesson's own frames (no generated UI), into [sheets/](sheets/).
