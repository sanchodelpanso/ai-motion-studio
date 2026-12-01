# Check-in at the Airport: the lesson as built

The languages showcase from the agency's map ("Languages & Culture"). An English school wants an online **English for Travel** course and needs a sample lesson: key vocabulary, native audio, a dialogue, and speaking practice. The point to show clients is that a language course can be engaging and practical, not just word lists.

The brief's example was ordering at a restaurant. The creator chose **check-in at the airport** instead (2026-11-26).

It is a lesson board like the aperture one ([../photography/lesson-plan.md](../photography/lesson-plan.md)): the board `check-in-at-the-airport`, its steps in `lesson.json`, played in the Lesson workspace.

## Versions

| Version | Date | What changed |
|---|---|---|
| 1 | 2026-11-26 | Ten steps on generated photos, frosted panels, native voices (commit 0cca97f0) |
| 2 | 2026-11-26 | "Not that interesting": immersive indigo glass, points and a streak, mini-games, a live AI conversation (commit 99129dfc) |
| 3 | 2026-11-26 | **The editorial look**, after the creator's four reference pictures and a step-by-step blueprint: an adult, credible product for tutors and language schools. No points, no streaks, no arcade buttons |
| 4 | 2026-11-30 | **An illustrated travel world** after the creator's six mockups ([v4/refs/](v4/refs/)) and blueprint ("Variant C"): layered illustrations, Amy as a rig of drawn states, the boarding pass as the lesson's spine. Described first, below; the sections after it are version 3's, kept for the record |

## Version 4 (2026-11-30)

The target is the creator's six mockups in [v4/refs/](v4/refs/). The card is 1440 × 810 (laptop first) and the illustration fills it.

### Files

| File | What it is |
|---|---|
| [v4/gen.sh](v4/gen.sh), [v4/prompts/](v4/prompts/) | The pictures: Higgsfield's first Nano Banana (`nano_banana`), each from a prompt and a mockup or an earlier pick as reference. Output in `.scratch/airport-v4/out` |
| [v4/prep.py](v4/prep.py) | The picks made ready: backgrounds at twice the size, sprites keyed off their magenta ground, blink patches, the scales' occluders. Writes `scenes/assets/check-in-at-the-airport/art/` |
| [v4/airport.js](v4/airport.js) | The stage part (copied into the board by make-board) |
| [v4/make-board.ts](v4/make-board.ts) | The camera views, the take, the ten steps' words, lesson.json. Supersedes `make-board.ts` |
| [v4/playthrough.mjs](v4/playthrough.mjs) | Plays all ten steps with wrong answers along the way and photographs them; [v4/look.mjs](v4/look.mjs) photographs the steps as they open |
| [../../src/lesson/editorial.ts](../../src/lesson/editorial.ts) | The chrome: pills, chapter menu, pass, bubble, the ten step kinds |

### The stage

- **Four scenes**: the desk, the scales, the concourse under the departures board, the gate. Each is a background far off with things nearer, placed by where they show from a home camera and how deep they lie, so the camera's moves and the pointer slide them against each other. A change of scene dips through paper: two pictures never show at once.
- **Nothing readable is generated.** The board's split flaps, the scales' display, the gate signs, the luggage tag, the passport's word and crest are code. The passport and the printed slip are the page's own (they lie over a card on steps 2 and 5).
- **Amy**: seven drawn states in one frame (welcome, wave, listen, check, skeptic, nod, explain). The state asked for takes the last one's place at once; she blinks (a patch of closed eyes, five of the states). **People stand still** (the creator, 2026-12-01): nobody walks, slides or breathes. The passenger ahead had been drawn facing right and slid left. Each line in make-board may name her state (`amy`).
- **Steps set stage channels themselves** (`EdHandlers.set`): her state, the board's flip, the display's unit, the thing being dragged.

### The steps

| # | Step | The learner does | What changes |
|---|---|---|---|
| 1 | Check-in Queue | Steps up to the counter | The queue post goes; the passenger ahead, who stands still, is gone by step 2 |
| 2 | Counter Essentials | Says "I'm flying to Lisbon. Here is my passport." A word tapped is heard alone; the props say their words | Words light as a voice is heard; "Your voice" plays the recording back |
| 3 | Gate & Audio Check | Compares BA502 / BA520 and 14 / 40, taps the flight's row, picks the gate | The row lights, its gate flips in |
| 4 | Polite Requests | Builds three requests, says them; may try the blunt one on Amy | The Direct → Polite meter; the embedded question bracketed |
| 5 | At the Desk | Asks for the window (or types it) | 14B struck out, 14A printed |
| 6 | Bag on the Scales | Asks to repack (step 4's second request), then drags or taps things; kg / lb | Vocabulary lights with the weight; the fee tag falls; the 500 ml bottle is flagged and remembered |
| 7 | Security Question | Chooses a reply and says it | Amy remembers the bottle if it went in the carry-on |
| 8 | Ask Amy | Asks three questions aloud, whole or from keywords, or types their own (live) | The map's pins and ways drop in |
| 9 | Final Boarding Call | Catches three things; scrubs the waveform | The transcript lit and greyed; Lyon's gate flips; the last goal |
| 10 | Ready to Board | Hears the phrases back, saves five, downloads the pass | CLEARED TO BOARD stamped |

Any step opens from the chapter menu (`Lesson.free`): what the steps before it earn is credited, what it and those after it earn is not.

### Sound

- A looping terminal murmur (`audio/terminal.m4a`, Stable Audio 3 Small SFX on this Mac, its ends crossfaded), tied to the sound pill.
- The announcements go through a band-pass and a hall's long echo; Amy stays dry and close.
- Made on the spot (`sound.ts`): the ticket printer, split flaps, the stamp, a zip, a thud.
- 22 new lines, from the same three VoxCPM2 profiles.

### What is a demo

The microphone records on the learner's device only, to hear back beside the model. The words light as a voice is heard; what is said is **not** analysed, and the pass says so under the button. Real word-level accuracy needs a recogniser with a server behind it.

### Reviewed

Two reviewer agents (the look against the mockups; an EFL teacher). Acted on: the scales now use step 4's request, board and clock agree at 10:10, the gate's sign no longer gives step 3's answer away, "not scored" said where the learner speaks, notes reworded, overlaps and small type. The creator then chose "Change seat" over the mockups' "Upgrade Seat" (an upgrade is a paid class change). Left as the creator specified: the "at the moment" gloss ("softens bad news"), "Spoken performance & retention recap".

## The look (version 3)

The player's `chrome: "editorial"` ([../../src/lesson/editorial.ts](../../src/lesson/editorial.ts)). The aperture and logistics lessons keep their own frames.

- **A 16:9 card**, 960 × 540, as the references are. The other lessons stay 960 × 600.
- **The palette** was sampled from the references:
  - warm ivory: the bar `#F4F1E9`, the pass `#F5F1E7`;
  - slate-teal: the step pill `#7E9AA0`, Send `#709096`;
  - warm sand: the countdown `#DBC39A`, task cards `#F1EADA`;
  - sage: phrase boxes and confirmations `#BFCDBB`, highlights `#D3EDDB`, the stamp's ink `#6D8A72`;
  - deep navy: the microphone `#102C43`, buttons `#133245`, the learner's own line `#192F44`;
  - coral, only for warnings: the excess fee, the 100 ml rule.
- **The type** is DM Sans, the nearest open face to the references' Google Sans. It ships with the player (`src/lesson/assets/fonts`).
- **The top bar** is the same on every step:
  - the step pill ("Step 05 · At the Desk");
  - LHR → LIS as a dotted flight path, with a plane at the learner's step. The steps are stops along it: a stop already reached opens that step;
  - the boarding countdown ("Boarding in 28 min"), counted from each step's story clock to 10:10. At 10:10 it turns sage: "Gate 14 · Boarding Now";
  - the seat, once it is the learner's;
  - sound on and off.
- **The boarding pass** is one paper pass for the whole lesson. Each step places it: the top right corner cut by the frame's edge, large on the left, or not shown. It changes in place:
  - 14B struck out for 14A when the window seat is won;
  - 10:10 stamped when Amy says the boarding time;
  - "Ask Amy to unlock" until she gives the way to the gate, then "Gate 14 · Left past security";
  - CLEARED TO BOARD stamped at the end.
- **Moving between steps:** the last step's cards fade out in 150 ms, then the new ones come in one after another, each 55 ms after the last. Nothing from a step stays on screen in the next.
- **Speaking comes first.** The navy microphone is the main control on every speaking task. "Type instead" and "Skip" are quiet links. Speech recognition is a demo: the button listens for a moment, then says "Got it", marked DEMO.

## Photos only, everything else in code

The creator's rule: **images are generated only as photos of the airport; every word, number and screen is code.**

- **The photos** were generated locally with Qwen-Image 2.1 Turbo through mflux. [make-board.ts](make-board.ts) lists the picks. There are six:
  - the departure hall;
  - the check-in desk, as the traveller stands at it;
  - the departure board, its screen straight on;
  - the gate at sunrise, mirrored;
  - **Amy, over the traveller's shoulder**, re-shot for version 3 (`.scratch/airport-v3/agent/gen_seed_505`): warm morning light, a camel coat out of focus at the left edge, bokeh travellers behind. This matches the references;
  - **the bag drop**, re-shot for version 3 (`scale/gen_seed_11`): a steel pole with a black display box, a silver suitcase and a navy carry-on on the belt. As it is copied in, it is moved 70 px right and drawn in to 0.88, so that the display clears the repack panel and the whole carry-on fits the 16:9 frame. The margin this leaves is a blurred copy of the photo.
- **Drawn in code over the photos** ([airport.js](airport.js), the board's part `airport`):
  - the scales' LED weight, red over 23 kg and green within it;
  - the departure board at 10:05 (step 9): Lisbon goes to gate 14, and once the learner has caught the change, Lyon's gate flips from 22 to 40 like split-flap letters;
  - the passport's cover, the printed boarding pass, the bag tag on the counter, and Amy's badge.
- **Beside the photos, in the player:** the hanging "£60 Excess Fee" and "Limit: 23.0 kg" tags, the carry-on's dashed outline, and Amy's round portrait. They follow points of the photo each frame.

## Audio

The voices are **VoxCPM2 through VoiceStudio** (re-voiced 2026-11-26, after Kokoro). VoxCPM2 can design a voice from a written description. A designed voice drifts from line to line, though, so each voice was designed once and then cloned for every line:

- **The cast** ([cast-voices.py](cast-voices.py), recorded in [voice-cast.json](voice-cast.json)). Each role's description was read in character with four seeds. Every take was heard back with faster-whisper and measured for pitch and pace, and the chosen one was saved as a VoiceStudio profile:
  - **Amy** (profile "Airport lesson · Amy (check-in agent)"): "a friendly British woman in her thirties, an airline check-in agent…", seed 33. Pitch 251 Hz, 3.7 syllables a second.
  - **the traveller**, the learner's model lines and words ("Airport lesson · Traveller (model lines)"): "a young British man in his twenties…", seed 33. 129 Hz.
  - **the announcer** ("Airport lesson · Announcer"): "a calm middle-aged British man, an airport public address announcer…", seed 22. 132 Hz. His lines get the airport chime first and a public-address sound, as before.
- **The lines** ([voices.ts](voices.ts)) are cloned from their voice's profile. Each has its own seed, so a run gives the same audio and one line can be spoken again alone. Spoken lines are kept in `renders/voice/airport-lesson/`.
- **The learner's model phrases** ("Could I possibly have a window seat?", "Could I move a few things…", "Could you tell me what time boarding starts?") carry the direction "slow". It is the one direction VoxCPM2 reliably follows, and plain takes ran at 5.8–6.2 syllables a second, brisk for A2–B1 learners to repeat.
- **Checked** by [check-voices.py](check-voices.py): every line heard back with faster-whisper (small.en, offline), its words compared with numbers normalised ("ten past ten" = "10 past 10"), and its pace measured. A line that misses a word or runs too fast is re-rolled with [reroll-voices.py](reroll-voices.py): several seeds tried, the best take kept. A take is kept only if every word is right, its pace is nearest the target, and its pitch is within 12% of the voice's own.
- **Silence trimmed**: VoxCPM2 can leave most of a second before the first word, so each take's ends are cut to a breath (0.08 s before, 0.2 s after) before it is encoded and aligned.
- **Words still light as they are said**: every line is aligned word by word with wav2vec2, as before. Lines are written `{shown|spoken}` where the two differ: "BA502" is said "B A five oh two", and "10:10" in the gate update is said "ten past ten".
- **Amy's live replies** in step 8 are still spoken by the browser's own voice, so they sound different from the recorded Amy.

The flight is BA502, as in the creator's blueprint. Version 2 used a fictional airline.

## The steps (version 3, after the blueprint)

| # | Step | Photo | What the learner does | What changes |
|---|---|---|---|---|
| 1 | Arrival & Briefing | The hall, a jet through the windows | Reads the mission: check in, a better seat, no baggage fee, catch boarding. Then "Start check-in" | The plane sits at 10% of the flight path. "Boarding in 32 min" |
| 2 | Counter Essentials | The desk | Amy asks for five things in context ("Morning! Passport first, please."). The learner taps each one on the photo, hears its word and says it (or skips). A wrong tap is named: "That's the suitcase. Amy asked for the passport." | Each thing gets its label: passport, boarding pass, suitcase, carry-on, luggage tag |
| 3 | Gate & Audio Check | The check-in hall (no board in sight, so nothing can be read off it) | Hears the announcement, its words held back, and catches three facts: BA502 or BA520, 10:40 or 10:14, gate 14 or 40 | The answers fold into three sage chips, and the transcript appears with what mattered lit |
| 4 | Polite Requests | The desk | Builds three polite requests from tiles under the blunt version struck out: "Could I possibly have a window seat?", "Could I move a few things to my carry-on?", "Could you tell me what time boarding starts?" (with "does" as the trap). Hears each, then says it | Each note says when the request will be used |
| 5 | At the Desk | Amy | Amy: "You're in seat 14B at the moment. That's a middle seat." The learner says "Could I possibly have a window seat?", or types it instead. A blunt typed request ("I want…", "Give me…", even with "please") still works, but Amy is brisk and the coach says so | The pass: 14B struck out, 14A (Window) is yours. "Seat 14A" joins the bar |
| 6 | Bag on the Scales | The bag drop | 24.6 kg on the red display, a £60 fee. The learner first asks "Could I move a few things to my carry-on?", then moves trainers and a book to the carry-on, wears the jacket, and finds the 500 ml water bottle blocked ("Careful: nothing over 100 ml…") | The display counts down and turns green, the fee tag falls, and the weight bar fills. The list folds into what moved |
| 7 | Security Question | Amy | "Did you pack your bag yourself? And are you carrying any liquids over 100 ml?" The learner taps a reply and says it. Amy answers what was said: "Yes, I packed myself." gets "Inside the suitcase? I hope not!" and a grammar note. "My friend packed it" means more questions; the note says it is good English, to answer honestly, and that in this story the learner packed their own bag | The right answer: "Your bag's all checked in." |
| 8 | Ask Amy (live AI) | Amy | The pass says what to ask: "Ask Amy" for the boarding time, "Ask Amy to unlock" for the gate. The learner asks in their own words, by voice (demo) or typing. Keyword chips start a sentence ("Way to gate", "Bonus: Coffee") or give a hint. Amy answers live (Claude Haiku 5.5, low effort), with an instant filler ("Let me check…") while she thinks. Her facts say time is short | A polite line gets "Polite phrasing · from Step 04". A slip gets "More natural: …" with the missing word lit, and the rule under it. The pass is stamped 10:10 and gets the way to gate 14. If the turns run out first, the step passes anyway |
| 9 | Gate Update | The departure board at 10:05 | A chime and a gate change, for BA520 to Lyon. Is the gate change for your flight? "Ten past ten" means…? After security, gate 14 is on the…? | Once all three are caught, Lyon flips to 40 and GATE CHANGE on the board (the reveal) |
| 10 | Ready to Board | The gate, the jet outside | Reads the recap | The pass is stamped CLEARED TO BOARD. Chips: "Window seat secured", "£60 excess fee saved". The recap card shows:<ul><li>the key phrases, in the learner's own words, ticked only when they were said politely (a phrase not said politely is shown as "Practise this one");</li><li>a coaching tip from the learner's own slip (the live conversation's, else the security answer's). With no slip, it shows a common one, labelled as such;</li><li>the spoken turns.</li></ul>Then Practise Again and Next Lesson |

The story's clock runs from 09:38 to 10:10, and the bar counts down 32, 31, 30, 29, 28, 21, 18, 15, 5 minutes, then Boarding Now.

## What the player gained (version 3)

- **`chrome: "editorial"`** ([editorial.ts](../../src/lesson/editorial.ts)): the 16:9 card, its bar (`TopBar`), its pass (`Pass`), and a step's cards (`EdStep`).
- **`Step.ed`**: an editorial step's layout and task by `kind`: `brief`, `spot`, `pa`, `build`, `request`, `repack`, `reply`, `ask` and `recap`, with their content (lines with marked, lit or warned words; things; questions; sentences; replies; keywords). Typed in [types.ts](../../src/lesson/types.ts) `Ed`.
- **`goal: { kind: "flow" }`**: the step's own task (a spot, an announcement, a build, a request) run to its end. The bag step uses the old `total` goal, the security step `choice`, and Ask Amy `talk`.
- **`Lesson.editorial`**: the route's ends, the agent's name, her face for the portrait, and the pass's title, seats, lock and stamp.
- **Live conversation tasks** may be a `bonus` (not needed to pass), carry `sets` (facts for the pass) and a `model` line (what the microphone's demo "hears").
- **Facts** the recap reads: what the learner said for each request (`said-window`, `said-move`, `said-gate`), the live slip (`tip-said`, `tip-better`), the security slip (`slip-said`, `slip-better`), and the spoken turns (`State.spoken`).
- **The player's hooks for it** ([element.ts](../../src/lesson/element.ts), [ui.ts](../../src/lesson/ui.ts)):
  - an editorial step takes clicks on the photo first, says what is tappable, and is told each frame and when the camera has arrived;
  - facts changing reach the bar and the pass;
  - the canvas waits for DM Sans as it waits for Plus Jakarta.

## The reviewers' pass

Two reviewer agents went over 33 frames of the play-through: one for the look against the creator's four pictures, one as an EFL teacher. Their findings were fixed.

The look:
- LHR and the flight path no longer move as the pills change, so the plane only goes forward.
- Nothing overflows: the repack panel, the announcement card once answered, the recap's buttons, the typed line in the input.
- The £60 tag clears the panel. The built sentence turns green without its red border. Your line on step 8 no longer touches the pass. Continue sits in Amy's card, not the input bar.
- The labels and the pass's title are semibold, as in the references, and more of the pass's perforated stub shows.
- Hyphenated words ("carry-on") no longer break across lines.

The English and the teaching:
- The recap no longer invents a slip or ticks a phrase the learner did not say politely.
- Step 7 no longer coaches changing an honest answer.
- Spelling: "Practise Again", "hardback".
- Amy's step 5 line, and "within" (not "under") the limit at exactly 23.0 kg.
- Step 3's answers are no longer on screen (the board was there), and step 9's board reveals the change only once it is caught.
- "Ten past ten" is asked as language.
- "I want…" stays blunt even with "please".
- Amy's facts say time is short, and the British "hand luggage" is taught beside "carry-on".

## How it was checked

**Played through in the live app at 2×** by [playthrough.mjs](playthrough.mjs). Every step was played by clicks and typing, with wrong answers along the way: a wrong thing tapped, a wrong number, a wrong tile order, the bottle blocked, the security slip, a slip in the live conversation, and the gate change. No errors.

At the end:
- the facts: seat 14A, fee saved, boarding 10:10, gate 14 (left past security), cleared;
- 11 spoken turns;
- the coaching tip from the live conversation: "When boarding start?" became "When does boarding start?", as in the reference.

The typed blunt request (step 5) was checked on its own.

The lesson check (`…/lesson/check`) finds no problems.

## Open

- Speech is still a demo. Real recognition would need a server of its own on the website, as the live conversation does.
- The live conversation on a website needs an API key on its own server ([tools/lesson-talk.ts](../../tools/lesson-talk.ts) uses the Claude Code CLI on this Mac when there is none).
- The client sheets in [sheets/](sheets/) still show version 2. [make-sheets.ts](make-sheets.ts) makes them again from new frames.
