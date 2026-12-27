# Stage (Claude's take): notes

The pilot, S01–S04, built to [pilot-brief.md](../pilot-brief.md). Gemini CLI's take of the same brief is in
`../stage-gemini/`.

## How it works

- **`app.js`:** one module.
  - `build()` makes the DOM once from `brand.json`.
  - `keys()` turns spoken words into times (`T`, `TE` and `S` read `timeline.json`).
  - `seek(t)` writes every element's state for time `t`.
  - There are no CSS transitions, timers or carried state, so any frame can be rendered alone and in any order.
    `record.mjs check` confirms that.
- **Camera:** one transform on `#world`.
  - The shots are `desk` (S01, a slow push), `macro` (the whole bench, S02), `st1` (inside station 1, scale 1.06)
    and `st12` (stations 1 and 2, the medium shot the cards travel in).
  - A move between shots is a pure zoom about the world point both shots show at the same screen point (`zoomMix`).
    Diving into station 1 pivots on the frame's left edge instead of swinging across the bench.
  - The world is never scaled above 1.06, so text stays sharp.
- **The grid** is in screen space. It follows the camera's offset and scale through CSS variables, so its hairlines
  stay 1 px at every zoom.
- **Text inside a station** (`.ftxt`) fades out when the camera is far enough that it would render under about 10 px,
  so the map shows structure, not noise.
- **Motion tokens:** one set (`M`) for the whole film: enter 0.42 s, exit 0.28 s, moves 1.3–1.5 s, stagger 0.04 s.
  Arrivals ease out, departures ease in, the readout is linear, and the drops are damped springs.
- **`events()`** lists every sound cue (tick, snap, whoosh, type) at its time, for the sound pass.

## Choices beyond the brief

- **The 3h 10m chip becomes the readout.** At the fold, the spent time flies to the top right and lands as
  "00:00 / 30:00", so the hook's number turns into the system's clock.
- **The chip opens alone and large** (×1.45), then settles as January arrives on "last month". The calendar comes in
  on "month", not on "weeks", so it holds more than 3 s; its dead weeks grey out on "weeks".
- **Stations are 300 px apart, not 200.** At 200, the next station showed a 40 px sliver at the frame edge in the
  micro shot.
- **S04 pulls back to stations 1 and 2, not the whole map.** The full map is a thin band across the middle of a 16:9
  frame. It holds in S02, where the title and the promise fill the frame, but alone it leaves two thirds empty.
- **The track** shows station names under the bar and the cumulative marks (5:00, 13:00, 25:00, 30:00) above it.
  Under the bar, each mark collided with the next station's label.
- **The prompt box** appears as the camera arrives in station 1 (so it holds 3 s or more). It is struck on "blank"
  and leaves on "things", when the four slots come back.

## Brought over from Gemini's take (2026-12-17)

- **Station previews.** Every station shows what it will hold as skeleton lines, readable on the map: angle lines in
  the matrix, drafts with their channel's dot (Instagram's with a picture), and February's lanes tinted by channel.
- **Counting footers.** Each station's foot says what it turns out, counted up as the station lights: 4 moments →
  12 angles → 24 drafts → 24 posts (from the inputs, angles and channels). The minutes moved to the heads.
- **Station 1's foot bar:** the studio ("Fernhill Studio · Industrial design studio · 3 people") and a counter, a pip per
  input, "0 / 4 inputs" filling as the cards land.
- **A label above the opening number:** "Fernhill Studio · January 2027".

## In the app

The board `month-of-content` carries `stage` (the scenes this stage draws and both takes), so the 2D animatic's frame
plays it on the video's clock with the voice. "Stage take" at the frame's bottom right switches between Claude's and
Gemini's builds.

## Not done in the pilot

- **S05–S10.** Station 2 onwards are only drawn as structure: empty matrix cells, ghost drafts, February's lanes.
- **Sound.** `events()` is ready; the Stable Audio bed and the effects are step 5 of the plan's checklist.
