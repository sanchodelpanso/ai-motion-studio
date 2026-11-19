# Scene 3 · vibelens: staging plan

**v2, built** (2026-11-19). v1 below, after review 1: four Sonnet reviewers, 12 comments merged into 7 items
(renders/ai-app/reviews/03/merged.md). The changes from v1:
1. **The rule is shown on the paper, and the phone stays clean until LAUNCH.**
   - "die": a red ink burst on the line, with "APP DIES" handwritten under it.
   - "unlock": the plot's padlock opens and an ink arrow runs from the crash to the plot.
   - "exact backend tool": BACKEND TOOL is written into the plot.
   - "save": a sage tick lands on the note.
   - All of these fade at 52.8–53.3.
2. **One plot**, at the API's place (-250, 0), 420 × 300 mm, inked on a paper patch, with a large solid padlock.
3. **On the words.**
   - The photo on "photo", the chips on "filter", the title on "VibeLens", the USERS card on "viral", USERS: 10 on "ten".
   - The goal row "→ 1,000,000" arrives on "to one million". LAUNCH rises on "let's" and reads LIVE on "launch".
4. **Camera.**
   - Aimed at the phone's height, then one continuous pull-out to hold the phone, the burst and the plot.
   - Onto the phone on "let's launch", still moving at the cut, for scene 4.
5. **The USERS card is held at one size** (19% of the frame), with the goal as its second row.
6. **The phone.** Its screen is unlit (exact colours); the photo is 4:3 with its black lifted; the chips are in one
   column; the LAUNCH button is as wide as the screen.
7. **Line, plot and marks** are in ink (dashes 30/20 mm, a 5 mm stroke). The tick is a sage disc with a white mark.


Board `i-scaled-an-ai-app-to-a-million-users`, scene 3, 34.75–53.78 s (19.0 s), in the same take as scenes 1–2
(`open@desk`, the chapter "open"). Style: the two style frames (docs/ai-app-million-users/style-queue.png,
style-vector.png): cream dotted desk, abstract matte clay objects, the phone in black outline standing at the left,
handwritten ink notes with curved arrows, the USERS card pinned top right. No wood. No people (the photo is a dog).

**What the scene is for:** the video's promise and rule. We build one small app, VibeLens (an AI photo filter), watch it
grow from 10 to 1,000,000 users, and each time it is about to die we unlock the one backend tool that saves it.

**Starts from (34.75):** scene 2's end, a bare desk, the camera moving left, aimed at desk place (-200, 0), pitch 40,
dist 1900. **Ends on (53.78):** the phone standing at the left with VibeLens live, the USERS card top right (USERS: 10
and a pencil "→ 1,000,000"), a dashed pencil path from the phone across the desk with three dotted plots, each with a
small padlock, the first one open. Scene 4 ("Friday night… ten friends… three things") picks up from there.

Places are desk places (u, v): u to the frame's right, v toward the camera, mm (scripts/ai-app/desk.mjs). The phone
stands at (-1250, 0).

## Words on the clock (s)

so 34.81 · instead 34.97 · memorizing 35.56 · list 36.24 · definitions 36.67 · we 37.54 · build 38.50 · tiny 38.98 ·
weekend 39.28 · project 39.86 · AI 40.38 · photo 40.61 · filter 41.06 · app 41.65 · called 41.86 · VibeLens 42.21 ·
and 42.96 · watch 43.17 · viral 43.80 · from 44.41 · ten 44.75 · users 45.02 · to 45.58 · one 45.76 · million 45.99 ·
every 46.74 · time 47.05 · app 47.51 · about 47.88 · die 48.74 · unlock 49.75 · exact 50.31 · backend 50.62 · tool
51.03 · built 51.28 · save 51.82 · it 52.09 · let's 52.59 · launch 52.92 · end 53.78

## New parts

- `phone`: a phone drawn as in the style frames: a thick black rounded outline (170 × 340 mm), white screen, standing
  upright facing the camera. Its screen shows, by channel:
  - `app` (0 → 1): the title "VibeLens" and a search bar;
  - `photo` (0 → 1): the photo (a corgi portrait, black and white);
  - `chips` (0 → 3): three style chips, 90S ANIME, RETRO PIXEL, CYBERPUNK NOIR;
  - `pick` (0 none, 1 anime, 2 pixel, 3 noir): the chip that is filled, with the photo restyled to match (posterised
    warm tones; a coarse pixel grid; a magenta/cyan duotone);
  - `launch` (0 → 1): a LAUNCH button that fills, then LIVE.
  A tap shows on the UI itself (the chip fills, with a ripple), never a finger.
- `sheet`: a typed paper sheet, "DEFINITIONS" with four lines (API: an interface between… / CACHE: a store of… /
  QUEUE: a line of… / CONTAINER: a package of…), lying on the desk.
- `plot`: a dotted pencil rectangle on the paper (a place a tool will land), with a small ink padlock beside it.
  Channels `draw` (0 → 1) and `open` (0 → 1: the shackle springs open, a sage tick).
- `path`: the `ink` part, dashed, pencil grey: the line from the phone across the desk.
- `hud`: the HUD card from scene 2's parts, held top right, but showing only the USERS row, and a pencil
  "→ 1,000,000" written beside it (a new channel `goal`, 0 → 1).

## Beats

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 34.75–38.4 | "So instead of memorizing a list of definitions," | A typed paper sheet slides in from the right onto the desk at (-900, 40) and settles by "list" (36.2); its four lines type themselves in by "definitions" (36.9) | The thing you'd memorise | DEFINITIONS (typed on it) and the voice | — | Carries on left from scene 2, settling on (-1000, 0), pitch 35, dist 1500 by 36.2 |
| 2 | 38.4–43.0 | "we are going to build a tiny weekend project: an AI photo filter app called VibeLens." | On "build" the sheet is swept off to the right (38.5–38.9), and a black-outline phone slides in from the left and stands up at (-1250, 0) (38.5–39.3). Its screen fills as the words come: the title VibeLens and a search bar on "app" (41.6); the photo on "photo" (40.6); the three chips on "VibeLens" (42.2, 0.12 s apart) | The app we'll build | the screen's title, VibeLens; the voice | the definitions sheet | Onto the phone, low enough to see its face: aim (-1250, -40), pitch 22, dist 1250 (38.6–39.6), then a slow push to 1150 |
| 3 | 43.0–46.5 | "And watch it go viral, from ten users to one million." | On "watch" the CYBERPUNK NOIR chip fills with a ripple and the photo turns neon duotone (43.2); then RETRO PIXEL (43.8) and 90S ANIME (44.3) take turns, each fill and restyle 0.3 s. The USERS card slides in top right on "from" (44.4) and types USERS: 10 on "ten" (44.75); on "one million" a pencil writes "→ 1,000,000" beside it (45.8–46.3) | The app works; it will grow from 10 to a million users | the chips' words; USERS on the card; the voice | — | Eases back to see the phone and the card's corner: aim (-1050, 0), pitch 30, dist 1700 (44.0–45.5) |
| 4 | 46.5–52.5 | "Every time the app is about to die, we are going to unlock the exact backend tool built to save it." | A dashed pencil line draws from the phone's foot to the right across the desk (46.7–48.0). Three dotted rectangles with small padlocks ink in along it, at (-250, 0), (300, -40) and (900, -40), as the line reaches each. On "die" the phone's screen flashes red for a moment with a small "!" (48.7–49.0), then recovers. On "unlock" the first plot's padlock springs open (49.75) and a sage tick appears; on "save" the phone's screen shows a small sage "OK" (51.8) | Each crash unlocks the one tool that saves the app; these are the places they will land | the padlocks and "unlock"; the line (the app's path) | — | Pulls back wide along the line: aim (-150, 0), pitch 35, dist 2600 (46.6–48.2), then a slow drift to 2500 |
| 5 | 52.5–53.78 | "Let's launch." | The phone's LAUNCH button fills on "launch" (52.9) and turns LIVE | The app goes live | LAUNCH / LIVE on the screen | — | Toward the phone and the first plots for scene 4: aim (-700, 0), dist 2100, still moving at the cut |

**Every object, as a viewer takes it:**
- a typed sheet headed DEFINITIONS (named by its heading and the voice);
- a phone running an app titled VibeLens (named by its screen and the voice), its photo and three named style chips;
- a card reading USERS: 10 → 1,000,000 (named by its words and the voice);
- a dashed pencil line, and three dotted rectangles with padlocks (named by "unlock": the places to be unlocked).

**Leftovers:** the sheet leaves on "build". The phone, the USERS card, the line and the plots stay, because scene 4
uses them all.

**Spacing:** in beat 4 the frame is about 1630 mm wide at dist 2600. The phone (u -1250) and the last plot (u 900) fit
inside u -1300..900 with margins only if the aim is u -200: check this in review.

## Open questions

- The photo is black and white (the local generator's photo kind gives that). The styles add the colour. Fine for a
  filter app?
- The board planned scene 3's pan "settles on the clay cube". It doesn't here: the cube arrives where it is named.
