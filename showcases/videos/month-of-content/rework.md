# Video A, redirected: the pilot (0–43 s) with the reference practices

2026-12-17. The client's verdict on the pilot: flat in colour, no motion graphics, no infographics, no actions on
screen. The practices behind this plan are in `../best-practices.md`. The voice, the words and the scene times stay
as recorded (`stage/timeline.json`); only the picture changes. A proposal: nothing here is built yet.

## What changes most

Madison (the SaaS explainer, 212k views) is nearly our palette, white UI and one violet, and it is lively because:
- its product is **operated**: a cursor clicks, AI text types itself, buttons are pressed in close-up;
- its **numbers move**: they count, climb and grow.

Our stations are skeleton previews that nobody uses. So the biggest change is not the colour. From S05 on, the
stations become a tool being used:
- a cursor picks an angle;
- a draft types itself, and its slop phrases get struck;
- the camera pushes in on "Schedule", then pulls back to February filling up.

The pilot below sets that up.

## Look

- **Colour fields at the turns, one per station.** The brief's palette (alabaster, hairlines, ink, slate, forest, crimson) is
  the reason it reads flat: colour only ever appears as dots and lines. Proposed: keep forest and crimson as the
  brand, but use them as backgrounds, and add two saturated working colours:
  - the pain (S01): ink `#15171C`, a desk at night;
  - the machine (S02): forest `#1F6F54`;
  - capture (S03–S04): warm cream `#F4EFE6`, with the four objects in full colour;
  - multiply / draft / queue (later scenes): sky `#3D7BFF`, ink, and LinkedIn blue / Instagram pink as real fills;
  - signal colours: tomato `#FF5A36` (pain, slop, flags), sun `#FFC53D` (numbers, payoffs).
- **Depth.** The workbench in CSS 3D: tilted 12–18° while the camera travels, flat on arrival. Shadows by height,
  a blurred foreground shape layer moving faster than the cards, grain on the fields.
- **Never still.** An ambient layer per field (drifting shapes in the station's colour), so holds breathe.

## Beat by beat

**S01 one-post, 0–10.6 s.** "3 hours and 10 minutes, for 1 LinkedIn post … 11 open tabs, a blank draft, and whole
weeks with nothing posted."
- On ink: a big stopwatch ring sweeps, its hours racing to 3:10 (0–2.5 s). On "1 LinkedIn post" a tiny post card
  drops beside the huge ring: the absurd ratio is the picture.
- "11 open tabs": tabs avalanche in from the top, stack and tilt like a pile of paper (one every ~0.15 s).
- "a blank draft": a draft card with a blinking cursor; the cursor types three words and deletes them.
- "whole weeks with nothing posted": a month calendar; week rows go grey one after another, each stamped "0" in
  tomato. Something new every ~1.2 s.

**S02 four-in, 10.6–20.4 s.** "Here's the system that replaced it. 4 real moments in, 24 posts out, in 30 minutes.
4 stations, left to right, the same every month."
- A forest-green field wipes across from the calendar (shape wipe, not a fade).
- Kinetic beat on the promise: "4" → "24" → "30 min" punch in on their words as big type, the arrow tag sliding
  between them.
- The four stations build as a machine: each drops in with its colour, a pipe draws between them, and the 30:00
  track under them is a stacked bar (5 + 8 + 12 + 5 min) that fills as each station lands.
- Each station shows its output as a quantity: 4 cards, a 4 × 3 grid, 24 drafts, a calendar with 24 dots.

**S03 capture, 20.4–35.6 s.** "Station 1: don't start from a blank prompt. Start from 4 things that really
happened … A hinge that snapped … A client's lamp, now in 40 stores … The foam models on the bench … one opinion …"
- The camera dives into station 1 through the pipe; the field turns cream.
- "a blank prompt": a grey prompt box appears and is shoved off frame by the first object.
- Each moment is an event, not a photo fading in:
  - the hinge: an open/close counter ticks to 400, then the hinge snaps with a crack and a tomato flash;
  - the lamp: one lamp, then 40 store pins pop onto a map around it (count 1 → 40);
  - the foam: 20 blocks drop into a grid, 19 slide into a bin, one stays (count 20 → 1);
  - the opinion: a speech bubble that inflates, its words bold.
- After each event its card snaps into the inputs tray, and the 0 / 4 ring fills a quarter.

**S04 real-detail, 35.6–43.1 s.** "AI posts sound fake when they start from nothing. These start from something:
every post gets a real detail to stand on."
- Left: an empty prompt emits a grey post whose words blur into filler ("unlock", "elevate"), stamped in tomato.
- Right: the hinge card feeds a post; its real details ("400 opens", "v4 adds a rib") light up in sun yellow as
  they land.
- A "sounds like you" meter swings from the left post's red to the right post's green, then the camera pulls back
  to the machine for station 2.

## Rules this keeps

- No words repeating the narration: the type on screen is numbers, names and the objects' own labels.
- No chapter headers; no hands or people (the objects act; a click shows on the UI); every shot ≥ 3 s, with
  actions inside it every 1–1.5 s.
- Readable without sound: every number said is drawn as a quantity.

## Open for the creator

1. The palette above replaces the brief's alabaster ground. Keep forest and crimson as the brand, or pick new
   brand colours for Fernhill?
2. Pilot first: rebuild 0–43 s on the existing stage code (Claude's take), then review it in the app before the
   remaining 81 s.
