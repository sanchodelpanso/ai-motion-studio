# Stage (rework): notes

The pilot, S01–S04 (0–43.07 s), rebuilt as [rework.md](../rework.md) describes. It answers the creator's verdict on
the first build: "flat in colours, not motion graphics, no infographics, no actions on screen". The first build is
kept as it was in `../stage/`, and Gemini's in `../stage-gemini/`. All three play in the app: the board's
`stage.takes` lists Rework first, so it is the default, and "Stage take" at the frame's bottom right switches takes.

## Three grounds, two transitions

| Scene | Ground | What happens on screen |
|---|---|---|
| S01 one post | ink, night desk | A stopwatch counts 0 → 3h 10m in four laps, and the last 10 minutes go tomato. An arrow points to a single post, which gets 3 likes. The camera pulls back from ×2 to the mess: 11 browser tabs with a badge counter, a composer that types "Excited to share that" and then deletes it, and a January calendar whose empty weeks are hatched and stamped 0 |
| S02 the machine | forest | A sun disc opens an iris on "Here's". The machine draws itself, and its four chambers are sized by their minutes (5/8/12/5). "4" sends the photos into the inlet, "24" pours out the posts, and a timer counts to 30 min. A pulse runs the stations while the bar fills 0:00 → 30:00. The month flaps FEB → MAR → APR, and each re-run sends a wave over the tiles. On "Station" the camera dives into chamber 1 |
| S03 capture | cream, bench | The blank prompt is struck out and shoved off. A January axis stamps four date tags. Four panels flip in, and each acts: the hinge counts to 400 and snaps (flash, crack ring, a piece falls), the lamp's map pins count 1 → 40, 19 of 20 foam blocks jump into the bin, and the opinion bubble inflates while the replies pop. A 0 / 4 tally ring fills |
| S04 real detail | cream | Panels 2–4 drop away, and the hinge shrinks to a thumbnail. On "fake" the slop post's filler words get tomato underlines and a "Sounds like Fernhill" needle swings left, and "0 real details" is stamped. The real post types itself while the hinge's two details fly in as highlights, the needle swings right and the reactions go 0 → 128. "400 opens" becomes the plinth the post stands on, and the slop post droops |

A clock in the top right (00:00 → 05:00 / 30:00) runs through S03–S04, so the 30-minute promise stays on screen.

## How it works

- `app.js` is one module, as in `../stage/`:
  - `keys()` turns spoken words into times (`T`/`TE` from `timeline.json`);
  - `build()` makes the DOM from `brand.json`;
  - `seek(t)` writes every element's state for time `t`.
  There are no transitions, timers or carried state.
- **Layers.** Each ground is a `layer()` with its own `.world`. `camera()` sets that world's translate and scale, plus
  a rotateX on `.tilt` for the 10° bump in S01's pull-back. Focus helpers lift the active object, veil the others and
  drift the camera 7–16 % toward it.
- **Look.** The colours are in `brand.json` → `look`: ink, forest, cream, sky, tomato and sun, plus LinkedIn blue and
  Instagram pink. Soft colour blobs drift behind each ground, and a 30 fps grain sits over everything (an SVG noise
  tile, overlay blend).
- **Photos** are the four from the first build (`assets/`), used as photos inside the panels and posts.

## Real platforms (platforms.js)

Every platform on screen is drawn as it really looks, so a viewer knows it at a glance. The parts were measured on the
live sites on 2026-12-17 and drawn about 1.6 times their own size, so that no word is under 18 px:

- **LinkedIn feed post (S04, and the feed tab in S01).** This is the 2026 layout:
  - the page's square logo, the name, "1h •" and the globe, "+ Follow" and the menu;
  - the text, then a full-width picture;
  - the action bar: like, comment, repost and send, with counts beside them and the reaction stack (like, celebrate,
    love) at the right.

  The icon paths are LinkedIn's own, and the type is the system font, as linkedin.com uses. A count shows only once it is
  above 0, and the stack fills as reactions come in.
- **LinkedIn "Start a post" box (S01):**
  - the logo, the name with its caret, and the "Post to Anyone" pill;
  - the "Share your thoughts ..." placeholder;
  - the emoji, bold, image and plus tools;
  - the clock (schedule) button, and Post, which is grey and turns LinkedIn blue once text is typed.
- **Chrome, light theme (S01):**
  - the tab strip, where each tab carries its site's favicon and title ("… - Google Search", "Feed | LinkedIn",
    "Brand voice (draft) - Google Docs");
  - back, forward and reload;
  - the address bar, with the domain in dark and the path in grey.

  Tabs start at Chrome's widest (240 px) and squeeze as they pile up.
- **Google results page:** the coloured wordmark, the search pill, the All / Images / Videos / News / Forums tabs, and
  three results. Each result has a favicon circle, the site, the cite, a #1A0DAB title and a snippet.
- **Google Doc (the last tab):** the title, the menus, Share, the toolbar pill and a page with an unfinished line.
- **S02's 24 posts:** LinkedIn "in" tiles and Instagram glyph tiles on Instagram's gradient, half each.

## Checks (record.mjs, Playwright; no MP4)

- **Strips.** Contact sheets of every 0.9–1.5 s were read for all four scenes. The fixes they led to:
  - frame 0 was empty;
  - the plate's path crossed the readout;
  - the composer was hidden under the calendar;
  - the month flap showed random glyphs;
  - the header was cramped;
  - the stamp covered text;
  - the right half of S04 was empty before "These" (now a dashed slot);
  - small labels stayed on the thumbnail.
- **`check`, every 2.5 s.** 12 frames 1/30 s apart all differ everywhere. The console is clean.
  - Some times print "NOT DETERMINISTIC". The same frames rendered in other seek orders match pixel for pixel (the
    largest difference measured was 13/255 on a handful of pixels). The cause is Chrome re-rasterising scaled layers
    right after a jump, not the scene's state.
  - The text-size warnings that are left are labels at 18 px that render a fraction under 18 when their card is scaled
    below 1.
- **In the app.** At 1600 × 950 in the 2D animatic, the Rework take plays when nothing is stored, the switch reads
  "Stage take: Rework", and Space moves the stage with the clock.
- **In the video export.** Export draws the take picked in "Stage take" (Rework when none is picked). The API photographs
  the stage page frame by frame (`tools/stage-frames.ts`, `src/storyboard/stage-frames.ts`). A 45 s test export ran at
  about 28 frames a second. Shorts don't include the stage yet.

## Open

- **Brand colours on the grounds.** rework.md asked whether to keep forest and crimson as the brand on colour fields.
  This build assumes yes: forest for S02, and tomato for the warnings.
- **S02 around 12–15 s.** Until the timer lands on "30", the frame holds only the machine and the two numerals.
