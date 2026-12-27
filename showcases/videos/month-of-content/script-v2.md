# Schedule a Month of Content in 30 Minutes: script v2 (2026-12-17)

**Why v2:** your blank-slate review of v1 (2026-12-17). v1 was a good lesson but a weak agency showcase:
- The workflow was 2023 clerical plumbing: ideas, a sheet, dragged files, a CSV, column mapping.
- A bakery is off-target for a scaling consultant's buyers.
- Five hand-drawn app windows were a large build with a "fake app" risk.
- It had no signature moment.

v2 is the blank-slate build, as written in the review. [script-v1.md](script-v1.md) stays as the record and is superseded.

**The brief (map row 2, Marketing and business dev, P0):** a consultant who teaches entrepreneurs how to scale wants a module on social media automation. What to notice: a complex process turned into clear, repeatable steps.

**The promise:** 4 inputs → 24 posts in 30 minutes.

**Length:** 10 scenes, about 355 words: 2:15 of speech, so roughly 2:25 to 2:45 with the beats.

## The example

- **The brand: Fernhill Studio,** a three-person industrial design studio (made up). They design products for small hardware brands. Mara, the founder, is named but never shown. They post on LinkedIn and Instagram: entrepreneurial and B2B, still visual, still warm.
- **The month is February 2027.** It starts on a Monday and is exactly four weeks long.
  - LinkedIn posts go out Tuesday, Wednesday and Thursday.
  - Instagram posts go out Monday, Wednesday and Friday.
  - That makes 12 posts on each channel, **24 in all**, with no empty slots.
- **The four raw moments** are the founder's notes from the month. Every number in the posts comes from them:
  1. **A prototype fail:** a photo of a cracked 3D-printed hinge. "v3 hinge snapped at 400 opens. Wall too thin. v4 adds a rib."
  2. **A client win:** a photo of the client's desk lamp on a shop shelf. "Desk lamp now in 40 stores. We merged 2 housing parts into 1: tooling cost −30%."
  3. **A process shot:** a photo of foam models on the bench. "Every product starts as ~20 foam blocks. 19 go in the bin."
  4. **An opinion:** a photo of a rough cardboard-and-tape prototype on the bench. "Design workshops are theatre. Build the ugly prototype on day 2."
- **The photos are generated** (local Qwen, `tools/imagegen.ts`), with no text and no people. On Instagram, **Proof** uses the outcome shot, **Process** uses a bench/detail crop, and **Point of view** uses a bold typographic studio card (pure CSS), so the 12 Instagram slots vary visually instead of repeating four photos three times.

## The machine: one workbench, four stations

There are no app windows, no side rail and no ring outside the picture. There is one continuous horizontal workbench on a light architectural grid. Four stations sit side by side, joined by live data rails:

`[ 01 · Raw inputs ] ──→ [ 02 · 3×4 matrix ] ──→ [ 03 · Draft & sharpen ] ──→ [ 04 · Live queue ]`

| Station | Minutes | What happens |
|---|---|---|
| 01 Capture | 5 | Four real moments go in, not a blank prompt |
| 02 Multiply | 8 | Each moment × three angles: **Proof · Process · Point of view** = 12 angles |
| 03 Draft & sharpen | 12 | Each angle drafted twice, once per channel (24 drafts), then the "Slop → Sharp" pass on each: three edits, about 30 s a draft |
| 04 Queue & pre-flight | 5 | Draft → Approved, and the post snaps onto the month's queue. A pre-flight check catches the two classic mistakes |

- **The 30:00 track** is a slim bar built into the workbench's top edge. It is marked at 5:00, 13:00, 25:00 and 30:00, and the work stops at 28:40.
- **Macro → micro → macro.** The camera dives into a station so its UI fills the frame: the cursor, and micro-zooms on typed text. When the station's artifact is done, it pulls back for about 1.5 s. On the macro map you watch the cards travel along the rail into the next station and fill it. Your spatial memory is the progress indicator.
- **The cursor** glides on a spring, and a click is a ripple plus the state change it causes. There are no hands.
- **Type:** `Inter` with `JetBrains Mono` (both already bundled locally in the repo — `src/lesson/assets/fonts/inter-latin-wght-normal.woff2` and `@fontsource/jetbrains-mono` — so offline headless recording needs no downloads; `Geist` + `Geist Mono` can be dropped into `stage/fonts/` later as a swap). Crisp, product-film hierarchy, with no fake OS chrome.
- **Palette (in `brand.json`):** warm alabaster ground (`#F7F6F2`), fine hairlines (`#E5E3DC`), deep ink (`#141413`), muted slate (`#68665F`), forest accent (`#1F6F54`) for approved/sharp states, crimson (`#C93B3B`) strictly for Slop redlines and Pre-Flight flags, and tiny channel dots for LinkedIn (`#0A66C2`) and Instagram (`#D94F5C`).

## The script

The pace is about 4 syllables a second. Times are estimates.

### Opening: chaos collapse

**S01 · One post, three hours · 0:00–0:12**
> Three hours and ten minutes, for one LinkedIn post. That was this design studio's founder last month: eleven open tabs, a blank draft, and whole weeks with nothing posted.

- The founder's real pain, on one desk:
  - scattered browser tabs ("hook formulas", "what to post on LinkedIn", "best time to post 2027" …);
  - an empty document whose cursor blinks;
  - a January calendar with two dead weeks, greyed out;
  - a time chip reading **3h 10m → 1 post**.

**S02 · Four in, twenty-four out · 0:12–0:24**
> Here's the system that replaced it. Four real moments in, twenty-four posts out, in thirty minutes. Four stations, left to right, the same every month.

- On one crisp beat, the chaos folds itself into the workbench:
  - the tabs flatten into station 1's input slots;
  - the blank document becomes station 3;
  - the dead calendar becomes station 4's queue.
- The title **"Schedule a Month of Content in 30 Minutes"** locks cleanly above the workbench for ≥3 s, then tucks into the top-left header beside the 30:00 track.
- The rails draw between the stations. The 30:00 track locks along the top edge and starts.
- You see the whole system as one object before step one begins.

### Station 1: capture (5 min)

**S03 · Start from what happened · 0:24–0:43**
> Station one: don't start from a blank prompt. Start from four things that really happened this month. A hinge that snapped in testing. A client's lamp, now in forty stores. The foam models on the bench. And one opinion the founder can't stop arguing about.

- The camera dives into station 1. The four input cards drop in as each is named: photo and note together, with the founder's short note text readable and a mono date stamp.

**S04 · Why it sounds like a person · 0:43–0:52**
> AI posts sound fake when they start from nothing. These start from something: every post gets a real detail to stand on.

- The real details in the notes light up in turn: **400 opens**, **40 stores**, **−30%**, **19 of 20**, **day 2**.
- Pull-back: the four cards travel along the rail into station 2. The track reads 5:00.

### Station 2: multiply (8 min)

**S05 · Three angles each · 0:52–1:12**
> Station two multiplies them. Each moment gets three angles: proof, what it shows you can do; process, how you did it; and point of view, what you believe because of it. Four moments, three angles: twelve distinct pieces, before a single word is written.

- The 3×4 matrix: the four input thumbnails are the rows, and **Proof · Process · Point of view** are the columns.
- The lamp's row fills first, close and readable:
  - Proof: "40 stores, one part fewer"
  - Process: "How two housing parts became one"
  - Point of view: "Fewer parts beats prettier parts"
- The other nine cells fill in a quick run, and a counter reads **12**.
- Pull-back: the twelve angles travel the rail into station 3. The track reads 13:00.

### Station 3: draft and sharpen (12 min)

**S06 · One idea, two channels · 1:12–1:26**
> Station three drafts each angle twice, once for each channel. A LinkedIn post leads with its words. An Instagram caption sits under a photo, and says less. Same idea, never the same copy.

- Each angle splits into two draft cards:
  - a LinkedIn card: text-led, short paragraphs;
  - an Instagram card: the photo first, then a short caption.
- 24 cards stack into the station.

**S07 · Slop → Sharp · 1:26–1:52**
> Then the part that matters most: three edits on every draft. The AI opened with hype; cut it. It said "significantly reduced costs"; swap in the real number from the notes, thirty percent. And add one detail only you know: two parts became one. Thirty seconds a draft.

This is the signature beat: one LinkedIn draft, full frame, the AI draft on the left and the sharp one building on the right. Exact before/after text so the transforms stay verbatim:

- **Before (AI slop):**
  > 🚀 Excited to share some incredible news! Through smart design thinking, we significantly reduced manufacturing costs on our client's desk lamp. Now it's in 40 stores.
- **Three edits, in order:**
  1. Redline strikes `🚀 Excited to share some incredible news!` with a crisp scratch.
  2. `significantly reduced manufacturing costs` is struck. A thin rail flicks from the lamp note's `−30%` in station 1 to the edit, and `cut tooling cost by 30%` writes in.
  3. `Through smart design thinking,` is struck and `We merged two housing parts into one and` writes in from station 1's note.
- **After (sharp):**
  > We merged two housing parts into one and cut tooling cost by 30% on our client's desk lamp. Now it's in 40 stores.
- The other drafts run through the same pass in a fast stack. The track reads 25:00.

### Station 4: queue and pre-flight (5 min)

**S08 · Approve, and it's queued · 1:52–2:07**
> Station four. Mark a draft approved, and it lands in the month's queue by itself: LinkedIn on Tuesdays, Wednesdays and Thursdays, Instagram on Mondays, Wednesdays and Fridays. No exports, no uploads.

- Status pills flip from Draft to Approved down the column.
- The cards fly along the rail and snap onto February's queue, which has two lanes, LinkedIn and Instagram. A counter reads **24**.

**S09 · Pre-flight · 2:07–2:27**
> Before anything goes live, an automated pre-flight catches what slipped past a fast edit: an Instagram caption still mirroring its LinkedIn post, and a LinkedIn first line that hides the hook below "see more".

- The pre-flight panel scans the queue and raises two flags (budget a ~2 s visual beat on each fix so both stay readable ≥3 s):
  1. **Wed 10 Feb** (where both channels post): the Instagram caption is a 100% match of its LinkedIn post. It is redrafted short for Instagram, and gets a ✓.
  2. **Thu 18 Feb:** a LinkedIn post whose warm-up throat-clearing fills the space above the dashed `… see more` fold ("At Fernhill we spend a lot of time thinking about early-stage physical prototyping…"). The real number moves above the fold: **"19 of our 20 foam models go in the bin. That's the point."** Then a ✓.
- Schedule all. The track stops at **28:40** (hold 1.5 s).

### The reusable system

**S10 · Next month · 2:27–2:42**
> Twenty-eight minutes and forty seconds, for twenty-four posts. Next month, stations two to four are already set up. Only the first needs anything new: four things that happened.

- A pull-back all the way out to the whole machine. Fine threads run from the four inputs on the far left to the 24 live posts on the far right.
- Stations 2 to 4 lock with **Saved system · Reusable**. Station 1 clears to **Drop next month's 4 notes**.
- A one-page **Blueprint card** folds in: the four stations with their minutes. It is the course's downloadable template, which shows a prospect how the video hands off to a worksheet. End.

## Sound

- **The bed:** a warm, minimal rhythmic bed.
- **Micro-effects on every UI event:**
  - a soft click for the cursor;
  - small mechanical ticks as cards fill a station;
  - a gentle snap as posts lock onto the queue;
  - a crisp redline scratch on each cut in S07;
  - a soft air-whoosh on every macro glide.
- **How they are made and placed:**
  - All made locally with Stable Audio, as the Buffett effects were.
  - Each is placed from the stage's own list of events, so every sound lands on its event.

## How it is built: real HTML/CSS, pure `seek(t)` stage

- **The stage:** `showcases/videos/month-of-content/stage/` (`index.html`, `style.css`, `app.ts`, `timeline.ts`), served by the studio's Vite dev server. Every visual element is a pure deterministic function of time `t` exposed via `window.__stage.seek(t)` — no `setTimeout`, no CSS transitions, no wall clock. That makes any frame scrubbable in milliseconds for spot checks and contact strips without playing from `0:00`.
- **Camera & zoom sharpness (important Chromium rule):** never design small and CSS-scale up to `400%` (Chromium rasterizes promoted/perspective layers at 1× and blurs scaled-up text). Instead, author every station at **1:1 micro resolution** (`1440 × 810` logical px inside a `1920 × 1080` viewport, making the 4-station workbench ~`6400 × 900` px). Diving into a station sits at `scale(1.0–1.1)` (native sharpness); pulling out to macro **downscales** to `scale(~0.28)` (always crisp).
- **Text:** real HTML/CSS/SVG layout (`Inter` + `JetBrains Mono` bundled locally), so wrapping, badges, diff redlines and grids come for free.
- **`brand.json`** holds the example: name, logo, palette, the four notes and photos, the matrix, the posts, and the days. For a pitch: "swap your logo, your tool's labels and your niche, and we re-render the module." That turns the code-driven build into a visible agency differentiator.
- **Voice, alignment & board:** still import a normal board (`scripts/month-of-content-board.mjs` → board `month-of-content`) so in-project VoxCPM2 (`tools/voice/speak.py`), noise checking/cleaning (`GET /api/voice/noise`), pace checks, word alignment (`renders/voice/month-of-content/manifest.json` + `clip-*.align.json`), and `.srt`/`.vtt` export all work out of the box. A small script converts the voice manifest + alignments into `stage/timeline.json` (`T(scene, word, nth)`).
- **Recording (`showcases/videos/month-of-content/record.ts`):** `tools/lesson-video.ts` only records `kind: "lesson"` boards, so A uses a small standalone Playwright + CDP + ffmpeg script borrowing its exact `Page.captureScreenshot` → `image2pipe` pattern (no edits to `src/` or `tools/`, so the API never restarts). Supports:
  - full export at `1920 × 1080` or `2560 × 1440` (`deviceScaleFactor: 2`), 30 or 60 fps;
  - `--frames t1,t2,…` and `--strip` for instant contact sheets with spoken words under each frame (the HTML-stage equivalent of `scripts/check-take.ts`);
  - offline audio mixing via ffmpeg from `window.__stage.events()` (voice + Stable Audio bed ducked under speech + micro-SFX on exact event timestamps, normalized to consistent LUFS), plus a clean poster PNG.
- **Hybrid 3D** (a modelled phone beside the UI, with real depth of field): not in the first build. It can be added later on a 3D look such as `ledger`.

## Dev checklist (order to build)

1. Generate the 4 studio photos in `showcases/videos/month-of-content/assets/` via `tools/imagegen.ts` (zero text, zero people).
2. Create `scripts/month-of-content-board.mjs` (`say` keeps digits with `voice.numbers: true` so `.srt` stays clean), audition/pick the coach voice in `tools/voice/profiles/`, generate voice-over, check pace (< 5.0 syll/s) and clean noise (`GET /api/voice/noise`). Check `"LinkedIn"` pronunciation on the first run.
3. Emit `stage/timeline.json` from the voice manifest + word alignments, and lock `brand.json`.
4. Build the pilot (S01–S04, first ~50 s) in `stage/`, verify with `record.ts --strip` (full-size crops, zero overlaps, ≥3 s holds, zero blurry text on zooms), then review before staging S05–S10.
5. Generate the Stable Audio bed + 5 micro-SFX, run full `record.ts` export (MP4 + `.srt`/`.vtt` + poster PNG), and attach to the board for in-app review.

## Flags

These are built as you wrote them, with these points to know:

1. **A new build path.** Every studio video so far is a board drawn on canvas, and "same authoring as video" is how the showcases were set up. The HTML stage loses two things that come with a board:
   - **The in-app comment loop.** Recommended fix: each recording goes onto a board as a clip, so you can comment on it in the app.
   - **The kit's word-sync hook.** Recommended fix: the stage reads the voice's word times from a JSON and keys its events to them.
2. **B no longer shares a kit with A.** The plan had A and B on one canvas screencast kit. My suggestion, second to yours: build B on this same HTML stage, with its own stations: trigger, sort, route, draft and test. Then both screencasts still share one kit and one `brand.json` idea. That is decision 8 in the plan.
3. **The brand is the industrial design studio,** because the review's four raw moments (a prototype fail, a client win, a process shot, an opinion) fit it best. The specialty coffee roaster was the review's other example. Swapping is a `brand.json` change.
4. **The workspace is made up.** The connected workspace that queues on approval is a made-up tool that works like the real category. Decision 1 (real or made-up tools) still applies.
5. **The numbers are illustrative.** Fernhill's numbers are made up but consistent: every number in a post is in a note.

## Checks done on this draft

- **The hook** ends at 0:12, and the title + promise end at 0:24 (all before 0:30).
- **Minutes:** 5 + 8 + 12 + 5 = 30. 24 drafts × 30 s = 12 minutes for station 3. The work stops at 28:40.
- **Posts:**
  - 4 moments × 3 angles = 12 angles, and 12 × 2 channels = 24 posts.
  - All 4 moments now carry a real visual asset (including a rough day-2 cardboard prototype for moment 4), and Point-of-view Instagram slots use pure-CSS typographic studio cards so the 12 Instagram posts don't repeat four photos identically.
  - February 2027 has exactly four of each weekday, so three days a week fill 12 slots on each channel.
  - Wed 10 Feb (shared channel day) and Thu 18 Feb (LinkedIn day) are real slot days.
- **Sources & verbatim edits:** every number in S07's Slop → Sharp edit and S09's pre-flight fix (30%, two parts into one, 40 stores, 19 of 20) comes verbatim from a station 1 note, and S07's three strikes/inserts transform the exact before-string into the exact after-string.
- **S07 → S09 continuity:** S09 explicitly frames its two flags as what slipped past a fast 30-second-per-draft pass, and tests a distinct second skill (hook above the `"… see more"` fold) rather than repeating S07's hype cut.
- **No people:** the photos have none, and the founder is named, never shown.
- **Questions:** none are asked of the viewer. "see more" is the platform's label.
- **Engineering verified:** pure `seek(t)` stage + 1:1 micro / downscale-for-macro camera avoids Chromium CSS scale-up blur; local bundled `Inter` + `JetBrains Mono` avoid offline font issues; standalone `record.ts` avoids `tools/lesson-video.ts`'s `kind: "lesson"` constraint and leaves `src/`/`tools/` untouched.
