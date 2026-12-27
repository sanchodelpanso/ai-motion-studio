# Stage Notes: "Schedule a Month of Content in 30 Minutes" (S01–S04)

## What is built

A deterministic, library-free HTML/CSS/SVG stage (`1920 × 1080`) for scenes **S01–S04** (`one-post`, `four-in`, `capture`, `real-detail`), strictly driven by `brand.json` and `timeline.json`:

- `index.html` — `#stage` (`1920 × 1080`, `overflow: hidden`) containing `#world` (single camera-transformed container) and `#hud` (screen-space layer holding only the title, tucked header, promise chip, and 30:00 track).
- `style.css` — local `@font-face` declarations (`Inter` variable + `JetBrains Mono` 400–700), 8 px spacing scale, consistent radii (`14` cards, `10` photos, `999` pills), hairlines, tabular numbers, and architectural drafting grid (`40 px` minor hairlines + `200 px` major lines). Zero CSS transitions, zero CSS animations, zero `will-change`, zero 3D transforms.
- `time.js` — `createTimeHelpers(timeline)` implementing `T(scene, word, nth = 1)`, `TE(scene, word, nth = 1)`, and `S(scene)`. Normalizes spoken words to bare lowercase (`[a-z0-9−-]`) and throws loudly if a scene or word occurrence is missing.
- `motion.js` — single token table (`MOTION`) with entry/exit easing curves (decelerate in, accelerate out, 65% exit ratio), symmetric camera expo curves, analytic underdamped harmonic springs (`dampedSpring`), deterministic `0.53 s` caret blink, and seeded PRNG.
- `svg.js` — Lucide-style inline SVG factory (`1.75 px` stroke, round caps) for all arrows, ticks, clock hands, slot icons, and calendar hatch patterns (no `→` or `✓` glyphs in text, no emoji).
- `render-dom.js` — builds the entire DOM declaratively from `brand.json` (palette CSS vars, brand name, time chip target, 11 tabs, draft card, dynamically computed January calendar + dead weeks, 4 stations, 4 inputs with data-driven detail-phrase highlighting, and 30:00 track segments). Re-skinning is a pure `brand.json` swap.
- `app.js` — exposes `window.__stage = { duration, ready, seek(t), events() }`, supports `?t=` and `?play=1` preview params, and renders every visual element as a pure synchronous function of `t`.

## How the time helpers & camera work

- **Word-keyed choreography:** Every transition, drop, highlight, rail draw, and sound event is anchored to `T()`, `TE()`, or `S()` from `timeline.json` (e.g., `TE('one-post','minutes')`, `T('four-in','system')`, `T('four-in','4',1)`, `T('capture','start',2)`, `T('real-detail','something')`, `T('real-detail','stand')`). Replacing the estimated `timeline.json` with real voice alignments re-times every visual and SFX cue automatically.
- **Single camera transform:** Four stations sit horizontally in `#world` at `1440 × 810 px` each with `200 px` gaps (`6360 px` total span). S01 is centered on the workbench midpoint `(3180, 405)` so the S02 fold pulls straight back while tabs arc left into Station 1, the blank draft morphs directly into Station 3's bounding rect, the January calendar morphs into Station 4's two lanes, and Station 2's 3×4 matrix fades in between them.
- **Sharpness & readability at all scales:** Micro views stay within `scale(1.00–1.078)` (never exceeding `1.1`); macro views downscale to `~0.278`. Semantic zoom crossfades micro text (`>= 18.5 px`, fading out before `scale < 0.985`) against macro typography (`72–96 px`, rendering at `>= 20 px` at macro scale), ensuring zero text renders below `18 px` on any frame. At the end of `seek(t)`, a synchronous display toggle invalidates Chromium's compositor raster-scale cache on `#world` and `#hud` so random-order seeks are 100% pixel-deterministic.
- **Work-time readout:** Linearly advances `00:00 → 05:00` across S03–S04 from `T('capture','station')` to card arrival in Station 2, filling Track Segment 01 in forest `#1F6F54`.

## Verification

Verified with `record.mjs` at `1920 × 1080` using all four studio photos (`hinge.jpg`, `lamp.jpg`, `foam.jpg`, `cardboard.jpg`):

- `node record.mjs check --stage stage --out shots`: **15/15 deterministic**, **12/12 frames differ** at every 3 s sample across `0–43.069 s` (the live voice-aligned `timeline.json`, zero frozen frames), **zero text below 18 px**, and **console: clean**.
- `node record.mjs frames 2 9 16 22 30 38 46 --stage stage --out shots` and `node record.mjs strip --stage stage --out shots`: all keyframes and contact sheets visually inspected at full size (also verified on the earlier 50.751 s estimate before voice alignment replaced `timeline.json`, proving seamless word-keyed re-timing).

## Limitations / notes

- Only scenes S01–S04 are staged per the pilot brief (`duration = S('real-detail').end`). Stations 2–4 render clean macro-scale architectural frames ready to receive their micro layers in S05–S10.
- Running `record.mjs` requires binding a local HTTP loopback port (`127.0.0.1`), which needed sandbox bypass when launched from the tool harness.
