# Check-in at the Airport: the lesson as built

The languages showcase from the agency's map ("Languages & Culture"). An English school wants an online **English for Travel** course and needs a sample lesson: key vocabulary on screen, native audio for pronunciation, a dialogue with subtitles, and a pause to repeat the phrases. The point to show clients is that a language course can be engaging and practical, not just word lists.

The brief's example was ordering at a restaurant. The creator chose **check-in at the airport** instead (2026-11-26). It has more to do: a real place to look round, things to find, a bag to sort out, a security question and an announcement to catch.

It is a lesson board like the aperture one ([../photography/lesson-plan.md](../photography/lesson-plan.md)): the board `check-in-at-the-airport`, its steps in `lesson.json`, played in the Lesson workspace.

## Photos only, everything else in code

The creator's rule for this lesson (2026-11-26): **images are generated only as photos of the airport; the rest is built in code.**

- **The photos** were generated locally with Qwen-Image 2.1 Turbo through mflux, from prompts that ask for blank screens and no text (no people, except Amy, whom the creator asked for in the redesign). Each is the best of two or three seeds; [make-board.ts](make-board.ts) lists the picks. There are six:
  - the departure hall;
  - the check-in desk, seen as the traveller stands at it;
  - the suitcase on the scales, mirrored so the display sits left of the suitcase;
  - Amy, the check-in agent across the counter, the best of four seeds (her monitor and the printer the pass comes out of);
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

The second version (2026-11-26) was redesigned because the first one was "not that interesting". The creator chose:
- **the immersive glass look**: the photo fills the card, and everything floats on it as frosted glass;
- **a photo of an agent**: Amy, the lesson's one person;
- **all four kinds of engagement**: mini-games, stakes and score, a living scene, branching dialogue;
- **a live AI conversation**: Claude Haiku at low effort plays Amy.

| # | Step | Photo | The learner | Then |
|---|---|---|---|---|
| 1 | Your trip | The hall, a jet through the windows | Reads the trip: Lisbon at 10:40, boarding at 10:10, four numbered goals. The header's clock reads "Boarding in 35 min" | Continue |
| 2 | Vocabulary hunt | The desk | Hears a word and clicks that thing (passport, boarding pass, suitcase, carry-on, scales, departure board). A wrong click names the thing clicked and breaks the streak | Each find bursts a pin into view and scores points |
| 3 | Sound check | The desk | Six rounds, each "listen, then tap": the stressed syllable of departure and luggage, the silent letter in aisle, then three minimal pairs heard at random (14C or 40C, gate 13 or 30, 15 or 50 kg) | Right: the chip goes green, points rise, the next round plays. Wrong: it shakes |
| 4 | Make it polite | The hall | Builds three polite requests from word tiles, under the blunt version struck through, with tiles that don't belong among them | Built: the tiles light word by word as the line is heard |
| 5 | At the desk | Amy | Bubbles beside Amy's face, words lit as said. At each turn the learner chooses an answer (a polite or a curt one, then a seat), hears it and says it | A curt answer gets a cooler Amy (her face icon, a shorter reply) and a coach's note; a polite one scores. The seat chosen goes on the pass |
| 6 | Bag on the scales | The scales | "It's 24.6 kilos… I'm afraid": a red "+€65 fee" until the bag is light enough. Each thing tapped flies from the suitcase into its row; the display counts down | "That's within the limit now. Perfect, no fee!" |
| 7 | A security question | Amy | Three answers, each explained | The right one is said, Amy hands over the pass: it prints from her printer and flies up into the header's pass chip |
| 8 | Ask Amy (live AI) | Amy | **Types** to Amy in their own words to find out when boarding starts and how to get to the gate, with suggestion chips and a microphone (a demo that fills in a suggestion). Claude Haiku plays Amy from the lesson's facts, corrects the learner's English kindly, and ticks the tasks as they are done | Both tasks ticked: the step passes |
| 9 | Gate change! | The departure board | Hears the announcement, its words held back; picks B23, B32 or C32 | Confetti; the board flips to B32 |
| 10 | Ready to board | The gate at sunrise | Ribbon, progress, the score and the best streak, what they can now do | The boarding pass, filled in from the lesson and stamped READY TO BOARD; a jet takes off past the window; "Next lesson: At the hotel" |

Every step moves the story's clock on (09:35 to 10:06), and the header counts down to boarding: amber from ten minutes, red from three. Points rise from where they were won (half again for a step passed on the first try), and a flame counts the run of right answers.

## What the player gained for it

**The first version:**
- **lines and bubbles:** `say`, `passSay`, `speaker`, with Replay and Slow;
- **`dialogue`:** turns, with choices whose replies and facts follow;
- **`phrases` and `speak`:** phrases with a voice strip, and the speech-check demo;
- **`pack` and goals:** `pack`, and the goals `find`, `listen`, `dialogue`, `speak`, `total`, and `choice` with a fixed `answer`;
- **facts and the ticket:** `sets` and `{fact}` in a step's words, and `ticket`;
- **look and motion:** `theme`, moves that `hold`, knobs with `ms`.

**The redesign** (`src/lesson/chrome.ts`, `games.ts`, `talk.ts`):
- **`chrome: "immersive"`:** the picture fills the 960 × 600 card. The header, panels, dock, bubbles, strip and ticket are frosted glass with an indigo glow. The aperture and logistics lessons keep their card.
- **The header:** `deadline` plus each step's `clock` gives a countdown chip. A points chip (each step's `points`, and points for finds, rounds, sentences, polite choices and tasks), a flame for the streak, and the pass chip, which fills as the pass prints and the gate changes.
- **Effects:**
  - points rising from where they were won;
  - confetti (`confetti`);
  - a pin bursting into view;
  - a thing's picture flying between the photo and its row (`pack.at`);
  - a boarding pass printed out of the speaker's printer (a line's `fx: "print"`).
- **Games:** `rounds` (hear a line, one of several at random, then tap the right chip) and `build` (polite sentences from tiles). They pass with the goals `rounds` and `build`.
- **Branching:**
  - a choice can carry `mood` (Amy's face icon), `note` (a coach's word), `points` and `reply`;
  - a curt choice breaks the streak;
  - `speaker.side: "left"` puts the bubble beside a face, not over it.
- **`talk`:** a live conversation with a character, passed with the goal `talk`.
  - The lesson gives the persona, situation, facts, tasks, opening line, suggestions and a turn cap.
  - `POST /api/storyboards/<board>/lesson/talk` sends `{step, history, input}`; the character and its facts come from lesson.json, never from the page.
  - [tools/lesson-talk.ts](../../tools/lesson-talk.ts) answers with `claude-haiku-5-5` at `effort: "low"`. With an API key it uses the Anthropic SDK: a cached system prompt and structured output (zod). Without one, as on this Mac, it uses the Claude Code CLI on the creator's sign-in.
  - The reply carries `{reply, mood, correction, better, met, done}`.
  - Capped at the step's `maxTurns` and 60 lines a board in ten minutes; logged to `renders/claude-usage.jsonl`.
  - Measured: about 3.5 s a reply, about $0.0003 to $0.0004 a turn.
  - Amy's words are spoken by the browser's own voice (a British one where it has one), lit word by word.
- **The stage** gained Amy's photo and a jet sprite that climbs across the gate's window (`sky`, channel `takeoff`).

## How it was checked

**The first version** (2026-11-26, commit 0cca97f0):
- It was played through in the app by a script.
- Two reviewer agents went over it, one for layout and one for English and teaching.
- Their fixes included boarding at the departure time and an American model voice against British IPA.

**The redesign** was checked the same way.

**Played through in the live app at 2×** by [playthrough.mjs](playthrough.mjs), whose steps are the learner's own clicks and typing. It did:
- a wrong click and six finds;
- a wrong chip and six rounds;
- three sentences built, one with a wrong tile first;
- the curt answers, then polite ones and a window seat;
- two things moved;
- a wrong and a right security answer, with the pass printing;
- two typed lines to the live Amy;
- a wrong and a right gate.

Every step passed with no errors. At the end: 465 points, a best run of 11, seat 14A, bag 22.9 kg, boarding 10:10, gate B32.

**The live agent alone:**
- **Through the API route:** the reply came in about 3.5 s at about $0.0004.
- **Its corrections** name the rule without repeating the sentence.
- **A question outside its facts** ("do I need a visa?") gets "I'm not sure, please ask at the information desk".

**Two reviewer agents** went over every state again.

The visual reviewer's fixes:
- Bubbles no longer cover Amy's face: they sit beside her, or under her chin when there is no room.
- Amy's words no longer hide the scales' weight: they sit at the scales' base.
- The announcement sits in the board's empty foot, clear of the flights.
- The hunt's "departure board" was only a strip under the header; it is now the check-in desk.
- The header's chips have fixed slots, so nothing shifts when the streak comes or goes.
- The bag total no longer wraps, and panels are as tall as what they hold.
- Next is hidden while a choice waits, and the live chat's Send turns off when the tasks are done.
- A thing flies to its row whole, and the jet stays inside one pane of the window.
- A score of 0 is never shown.
- Code now draws the passport's cover, the boarding pass on the counter and Amy's name badge.
- The sound game gained the round's word large over the photo: the stressed part bounces green, a silent letter is struck through in red.

The English reviewer's fixes:
- "aisle" has two silent letters, so the round now asks which *part* is silent.
- The fee is in pounds.
- The stress notes for 14/40 and 15/50 are now about length, which the recordings carry.
- "LUG-idge".
- A fairer note on the short "Lisbon." answer, and a brisk Amy rather than a cool one.
- The suggestion chips no longer give away the tasks.
- Amy's facts now say to go through security now.
- The live prompt gained these rules:
  - say "not sure" outside the facts;
  - stay calm about jokes on weapons;
  - stay professional;
  - count a task only when the learner asks in English;
  - name the rule without quoting.
- Ask Amy opens with the recorded line.

**The other lessons:** the aperture lesson still passes its 28 interaction checks, the spike its 33 checks, and the logistics map loads without errors.

**Pictures for clients:** [make-sheets.ts](make-sheets.ts) composes three of them in code from the lesson's own frames (no generated UI) into [sheets/](sheets/).
