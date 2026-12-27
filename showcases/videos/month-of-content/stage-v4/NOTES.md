# Stage v4: notes

The whole video, all 10 scenes (0–112.2 s), drawn for [script-v4.md](../script-v4.md): Okafor & Lind Accounting
plans February in four steps, with Gmail, Google Sheets, ChatGPT and Buffer drawn as they look. The board
`month-of-content` lists all ten scenes in `stage.scenes`, and the app plays this take ("v4") over them. The older
takes (`../stage/`, `../stage-gemini/`, `../stage-rework/`) were drawn to v2's voice and stay as they were.

## Scenes

| Scene | Ground | What happens on screen |
|---|---|---|
| 1 an-hour | ink | The day card, the stopwatch running over to 1h 05m for one post, January's empty weeks stamped 0 |
| 2 a-month | forest | An iris on "Here's": Buffer's February fills with 24 posts, the 28-of-30 timer, the company card |
| 3 the-steps | forest | The firm's LinkedIn card, the four steps as a track, sized by their minutes |
| 4 ideas | cream | A dive into step 1: the blank page crossed out, Gmail's Sent folder, the client questions lift out as cards |
| 5 twelve | cream | Stories and reminders join the tips: three columns, 4 of each, the 12 ring |
| 6 calendar | cream | The camera pulls back and the columns turn out to be a Google Sheet: each day's header types itself on its word, and the cards become cells with dates. "12 days" and the February tab check |
| 7 writing | cream | The 12 cells copied (marching ants), a "12 ideas" chip carries them into ChatGPT, the saved prompt, the answer streams, then the Drafts list counts to 24 with "1 min" |
| 8 fixes | cream | The café draft lifts out as a LinkedIn draft. A 0:30 ring runs while the hype is struck and crumples, the vague claim is struck and "$9,000" typed, then the espresso-machine detail. "Ready", and every draft ticks |
| 9 scheduling | forest | A second iris into an empty Buffer: the posting schedule (Tue, Wed, Thu on their words, 9:00 AM, every week), Create Post, Add to Queue, and the posts drop into the next free slots in calendar order |
| 10 next-month | forest | 28 of 30 min, "Scheduled", the posts go out; then the monthly template: each "Set" row lights as it is named, February 24 / March 0, and four "?" question cards for next month |

The clock pill and the step bar at the top run the whole way: 0 → 8 → 11 → 12 → 16 → 23 → 28 minutes, a check per
step (`K.clockPts`, `K.chkAt`).

## How it works

- `app.js` is one module: `keys()` turns spoken words into times (`T`/`TE` from `timeline.json`), `build()` makes the
  DOM from `brand.json`, `seek(t)` writes every element's state for `t`. Layers L1 (ink), L2 (forest), L3 (cream) and
  L4 (forest again, after the second iris) each have their own camera.
- `platforms.js` draws the real UIs (Buffer, Gmail, LinkedIn, Sheets and ChatGPT logos, lucide icons).
- `make-timeline.mjs` rebuilds `timeline.json` from the board's voice; run it after any voice change.

## Sound

- **Music:** "The Measured Pace", made 2026-12-18 in the Gemini app (Create music, Standard length, Instrumental), signed in
  as the creator in Chrome: 113.97 s, MP3 ("Audio only" download), −12.3 LUFS. It comes in around 0:10, lifts at about
  1:20–1:35 and fades from 1:40. It is the board's track at music volume 0.11 (about 10 LU under the voice; −31.5 vs
  −21.2 LUFS). A first prompt with timestamps per section failed in the app ("couldn't complete"); the same arc in
  plain words worked, so its changes don't land exactly on the scene cuts. The local Stable Audio track (−15.1 LUFS,
  was at 0.15) stays in the library: switch back in the Sound panel, and set music volume to 0.15 again.
- **Gemini API (Lyria):** `lyria-music.mjs` asks Lyria 4 for a track whose sections follow the scenes, timed to the
  second. It needs a Gemini API key with billing: `GEMINI_API_KEY`, or the keychain item `gemini-api-key`. `--dry`
  prints the prompt. The Gemini CLI's sign-in no longer works and Antigravity has no music model.
- **Effects:** `make-sound.mjs` turns the stage's events (`window.__stage.events()`, 79 of them) into each scene's
  sound cues and uploads the palette sound of each kind from `sfx/` (tick, snap, whoosh, chime, click, pop, send,
  strike, type, lock: made once with the local Stable Audio 3 SFX model, cut to one hit, levelled per kind). Re-run it
  after re-importing the board: an import drops `sfx`.

## Checks

- `node showcases/videos/month-of-content/record.mjs check --stage showcases/videos/month-of-content/stage-v4`: console
  clean, nothing frozen. "Not deterministic" frames differ only in hidden layers or by raster noise (same DOM).
  Small text left: the LinkedIn "O&L" logo (16 px) and Buffer's calendar chips (15–18 px), both real UI sizes.
- Four reviewers (Teacher, Art director, Staging, Motion) on strips of scenes 6–10, 2026-12-17. Applied: the hype
  crumples in place instead of crossing the header, the copy chip from Sheets to ChatGPT, the queue off the grid with
  the first posts slow, the posting schedule opens on "Buffer" and larger, the template rows light as named, solid
  question cards, the 28 ring on "28", a 1.25 s hold at the end. Not applied: a bigger ChatGPT window (its type is
  22 px) and a cream-to-green bridge (there is one: the iris).
