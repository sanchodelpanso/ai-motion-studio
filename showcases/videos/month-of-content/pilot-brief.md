# Pilot brief: the HTML stage for "Schedule a Month of Content in 30 Minutes", S01–S04 (0:00 to ~0:50)

The same brief for both builds: Claude's (`stage/`) and Gemini CLI's (`stage-gemini/`). The script is
[script-v2.md](script-v2.md); this brief turns its first four scenes into a build contract.

## What it is

The opening of an agency showcase video: a 2½-minute tutorial for a consultant who teaches founders to scale. It has
to look like a **product launch film** (think Linear, Stripe, Apple keynote UI films), not a slide deck and not a
screen recording. There is one continuous **workbench** on a light architectural grid. Four stations sit side by side,
joined by rails. The camera dives into a station so its UI fills the frame, then pulls back so the viewer sees the
work travel to the next station.

The running example is **Fernhill Studio**, a made-up three-person industrial design studio. Every word, number,
colour and photo it uses is in `brand.json`. **Never hard-code copy or colours in the stage: read them from
`brand.json`.** Re-skinning the module for another client must be a data swap.

## Files you get

| File | What |
|---|---|
| `brand.json` | the example (copy, notes, tabs, calendar, stations), palette, fonts |
| `timeline.json` | every spoken word with its time: `{source, duration, scenes: [{id, start, end, words: [[word, start, end], …]}]}`. It is an **estimate** now and will be replaced by the real voice's word times, so key every event to words and never to fixed seconds |
| `narration.json` | the narration text per scene |
| `fonts/` | Inter (variable, 100–900) and JetBrains Mono 400/500/600/700, Latin subsets. **→ and ✓ are not in them: draw arrows and ticks as inline SVG** |
| `assets/` | the four photos: `hinge.jpg`, `lamp.jpg`, `foam.jpg`, `cardboard.jpg` (4:3, no text, no people) |
| `record.mjs` | the recorder; see "Checking your work" |

## The technical contract

- `index.html`, `style.css`, `app.js` (ES modules, more modules if you like). **No build step, no network, no
  libraries** (no GSAP, no React). Plain HTML/CSS/SVG/JS. All paths relative.
- The viewport is **1920 × 1080**: a `#stage` of exactly that size with `overflow: hidden`.
- **The page is a pure function of time.** Expose:
  ```js
  window.__stage = {
    duration,        // seconds: the end of scene "real-detail" (the pilot's last scene)
    ready,           // a Promise that resolves once brand.json, timeline.json, fonts and images are loaded
    seek(t),         // sets EVERY element's state for time t, synchronously; any t in any order
    events(),        // [{t, kind, label}] kind: click | tick | snap | scratch | whoosh | type, for sound placement
  };
  ```
  - No CSS transitions, no CSS animations, no `setTimeout`, no state carried from the previous frame, no `Date`,
    no `Math.random()` (a seeded generator is fine). `seek(40)` then `seek(3)` must give the same pixels as `seek(3)` alone.
  - `?t=12.5` in the URL seeks once on load. `?play=1` plays in real time (a `requestAnimationFrame` loop calling
    `seek`), only for previewing.
- **Time helpers**, written once, used everywhere:
  - `T(scene, word, nth = 1)`: the start time of the nth spoken word in that scene whose bare lowercase form (letters,
    digits and − only) equals `word`. It throws when the word is missing, so a script edit fails loudly.
  - `TE(...)`: the same word's end time.
  - `S(scene)`: `{start, end}`.
  - A word said twice needs `nth`. In "capture", "start" is said twice: `T('capture','start',2)` is "Start from 4 things".
- **The camera is one transform** (translate and scale) on a `#world` element. The world is the workbench: four
  stations, each authored at **1440 × 810 px at 1:1**, side by side with ~200 px between them, a ~6400 × 1100 px world.
  - Micro (inside a station): scale **1.0 to 1.1**. Macro (the whole bench): about **0.28**.
  - **Never scale text above 1.1**, because Chromium blurs scaled-up text.
  - **No `will-change`, no `translateZ`, no 3D transforms** on the world or its children. A composited layer is
    rasterised once and then scaled, so it goes blurry. We screenshot frame by frame, so the page's speed does not matter.
- A **screen-space layer** (not scaled by the camera) holds only the title, the header and the 30:00 track.

## The look

- **Palette (from `brand.json`):**
  - Ground: alabaster `#F7F6F2`, with a fine architectural grid: 40 px hairlines at about 45% opacity, and a stronger
    line every 200 px.
  - Cards: white, a 1 px hairline `#E5E3DC`, radius 14, a soft two-layer shadow
    (`0 1px 2px rgba(20,20,19,.06), 0 12px 32px -8px rgba(20,20,19,.10)`).
  - Ink `#141413`; slate `#68665F` for secondary text.
  - Muted `#A3A199` for decoration and lines only, **never for text** (it fails contrast).
  - **Forest `#1F6F54` only for active, lit, approved and done** (the rails when lit, the active track segment,
    highlights on the real details).
  - **Crimson `#C93B3B` only for slop and flags** (not used until S07; the struck blank prompt in S03 is slate, not crimson).
  - LinkedIn and Instagram only as tiny channel dots.
- **Type:**
  - Inter for content: 500–600 for titles, 400–450 for body, `letter-spacing: -0.01em` on large sizes.
  - JetBrains Mono for labels, stamps, counters and the track, in small caps style: uppercase with
    `letter-spacing: 0.06em`.
  - **Every changing number uses `font-variant-numeric: tabular-nums`.**
  - Line height 1.35 for body and 1.1 for display.
- **Icons:** inline SVG with Lucide-like 1.75 px strokes and round caps. **No emoji as icons.**
- **No OS chrome:** no fake macOS windows, no traffic lights, no browser frame. The "tabs" are pills on the grid, not a browser.
- **No hands and no people.** A cursor may appear: a clean arrow that glides on a spring, where a click is a ripple
  plus the state change it causes.

## The beats (S01–S04)

The times are words: `T(scene, word)`. The scene ids are those in `timeline.json`.

### S01 `one-post`: one post, three hours

Narration: "3 hours and 10 minutes, for 1 LinkedIn post. That was this design studio's founder last month: 11 open
tabs, a blank draft, and whole weeks with nothing posted."

- **Frame one must already be strong** (it is the thumbnail moment). A large **time chip** sits in the centre-left:
  - a clock icon, and **3h 10m** in big mono (about 120 px);
  - its digits roll up from 0h 00m to 3h 10m between t = 0 and `TE('one-post','minutes')`;
  - on `T('one-post','post')`, an SVG arrow and **1 post** land beside it.
- **The founder's mess builds around it**, as UI fragments floating on the grid, slightly overlapping, tilted at most
  ±2°. They are chaotic but clean, not a mess of shapes:
  - On `tabs`: 11 tab pills pile in from `brand.before.tabs`, staggered 40 ms apart, with a mono "11 tabs" counter.
    The front ones must be readable.
  - On `blank`: an empty draft card ("Untitled post", LinkedIn dot), with a caret that blinks as a function of t
    (0.53 s on, 0.53 s off).
  - On `weeks`: a January 2027 calendar card. Its weeks of Jan 11 and Jan 18 grey out row by row (hatched), each with
    a mono "0 posts" beside it. Jan 6 and Jan 28 carry a small dot (posted).
- **Composition:** the time chip is the subject, big and near the centre. The tabs sit left, the draft in the middle
  below, the calendar right. The camera breathes in a slow push, scale 1.00 → 1.03.

### S02 `four-in`: four in, twenty-four out

Narration: "Here's the system that replaced it. 4 real moments in, 24 posts out, in 30 minutes. 4 stations, left to
right, the same every month."

- **On `system`: the fold** (about 1.3 s). This is the signature transition, from chaos to order.
  - The fragments straighten (rotation → 0).
  - The 11 tab pills shrink and slide into **station 1's four empty dashed slots**.
  - The draft card morphs into **station 3's frame**.
  - The calendar morphs into **station 4's frame**, two empty lanes.
  - Station 2's empty 3×4 grid fades in.
  - At the same time the camera pulls back to macro, so the whole bench is in frame.
- **On the first `4`:** the title "Schedule a Month of Content in 30 Minutes" locks in screen space above the bench
  (Inter 600, about 64 px). Under it is a promise chip, "4 inputs → 24 posts", with an SVG arrow.
  - The title holds at least 3 s.
  - On `stations` it tucks into a small top-left header.
- **On `30`:** the **30:00 track** locks along the top of the frame, screen space, ≥ 32 px from the top edge.
  - It is a slim bar in four segments sized 5 : 8 : 12 : 5, labelled 01–04, with marks at 5:00, 13:00, 25:00 and 30:00.
  - It has an elapsed readout, "00:00 / 30:00", in tabular mono.
- **On `stations`:** the **rails draw** left to right between the stations (SVG stroke, dash offset as a function of
  t). Each station's header (number, name, minutes) lights in turn, about 0.25 s apart.
  - At macro scale the station headers must read: author them big, so that they render at 20 px or more.
- **The camera holds macro to the end of S02,** with a slow drift.

### S03 `capture`: start from what happened

Narration: "Station 1: don't start from a blank prompt. Start from 4 things that really happened this month. A hinge
that snapped in testing. A client's lamp, now in 40 stores. The foam models on the bench. And one opinion the founder
can't stop arguing about."

- **On `T('capture','station')`:** the camera dives into station 1 (1.4 s, expo in-out) to micro scale ≈ 1.05.
  - Track segment 01 turns active (forest).
  - The elapsed readout runs linearly from 00:00 to 05:00 across S03 and S04. This is work time, not video time.
- **On `blank`:** a prompt box with a caret appears, holding `brand.blankPrompt`.
- **On `T('capture','start',2)`:** the prompt box is struck through in slate and dims away. Four empty dashed slots
  appear, labelled with the input kinds (Prototype fail · Client win · Process · Opinion).
- **On `hinge`, `lamp`, `foam` and `opinion`:** each card drops into its slot on a damped spring (a slight overshoot,
  about 0.5 s), with a `tick` event.
  - A card holds the photo (4:3, rounded 10), the kind (mono caps), the date stamp (mono, from `brand.json`) and the
    note (Inter about 26 px, ink).
  - The note must be readable at the camera's scale: 24 px or more rendered.
- **Composition:** four cards in a row fill station 1, centred, with ≥ 80 px from the frame's edges.

### S04 `real-detail`: why it sounds like a person

Narration: "AI posts sound fake when they start from nothing. These start from something: every post gets a real
detail to stand on."

- **On `something`:** each note's real details (`inputs[].details[].text`) light up in turn, about 0.35 s apart.
  - A forest highlight sweeps under the phrase from left to right, clean, not a marker scribble.
  - A small forest chip with `details[].chip` pops above the card: 400 opens, 40 stores, −30%, 19 of 20, day 2.
- **On `stand`:** the camera pulls back to macro (1.5 s), with a `whoosh` event.
  - The four cards shrink to thumbnails and travel **along the rail** into station 2's four row slots.
  - Station 1 is left showing an SVG tick and "4 inputs".
  - The readout reaches **05:00** as the cards arrive, and segment 01 is filled.
- **Hold macro to the end** of the scene with a slow drift.

## Craft rules (from the UI/UX Pro Max skill and the studio's rules)

- **Motion means something:** cause → effect, and data flows along the rails. Nothing moves just to move.
- **Easing:**
  - Decelerate when arriving and accelerate when leaving.
  - Linear only for steady progress (the track, the readout).
  - Damped springs for drops and for the cursor.
  - Exits about 65% of the length of entries.
  - Staggers 30–50 ms for list items.
  - One set of motion tokens (durations and curves), used everywhere.
- **Holds:** nothing stays on screen less than 3 s.
- **No frozen frames:** every frame differs from the one before. Use a slow camera drift, a caret, a ticking readout.
  There are no hard cuts: the camera always travels.
- **Readable without sound:** the state is on screen (counts, the readout, labels). There are no captions repeating the
  narration.
- **Text size:** nothing meant to be read renders under 18 px. Body copy renders at 24 px or more.
- **Contrast:** 4.5:1 or better for all text.
- **Composition:** the subject is central and largest. Nothing within 64 px of the frame edge except the screen-space
  track. No empty third of the frame.
- **Polish:**
  - Consistent radii (14 cards, 10 photos, 999 pills).
  - A 1 px hairline on every card.
  - Optical alignment of icons with their text.
  - Spacing on an 8 px scale.

## Checking your work

`node record.mjs frames 2 9 16 22 30 38 46 --stage stage --out shots` writes full-size PNGs. Look at them, fix,
repeat. `node record.mjs check --stage stage --out shots` reports:
- non-determinism;
- frozen frames;
- console errors;
- text below 18 px.

`node record.mjs strip --stage stage --out shots` writes contact sheets with the words said under each frame.

## Deliver

The stage folder, working, plus a short `NOTES.md` in it: what is built, how the time helpers and camera work, and
anything you could not do.
