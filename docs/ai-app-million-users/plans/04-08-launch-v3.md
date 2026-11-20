# Scenes 4–8 · the launch chapter: staging plan v3 (to the creator's reference pictures, 2026-11-20)

Take `launch@desk`, take seconds 0–87.85 (0 = 53.78 s in the video). Supersedes plans 04–07 v2: the creator sent a
picture for nearly every beat and asked for the chapter "as close to the refs as possible", with "clean focus on the
frame so when narration speaks the viewer is steered to the main thing".

**The creator's pictures (they win over style-rules.md where they differ; §0 of style-rules.md wins over its older
sections: words lie ON the paper in perspective):**
- comment 36, scenes 4 → 5: scenes/refs/image-1795136308413.png (three numbered blueprint squares with pencil
  sketches: a wire cube, a dashed cylinder, a bucket; names in hand capitals under them), "then we animate it into
  3D": the API server as stacked clay slabs with small slots like rack units (image-1795136380823.png and the launch
  pictures), Postgres a terracotta cylinder "with 3 layers, as a DB is usually drawn on diagrams" with paper notes
  stuck on its side (image-1795136455753.png), object storage a concrete cup (image-1795136521755.png);
- docs/ai-app-million-users/targets/05-api-server-frameworks.png (scene 5): the API SERVER stack on a thin pencil
  square, its name in clean capitals underlined with a curved arrow; four framework cards stacked at its left:
  FastAPI, Express, Go, Spring Boot; Postgres at the right edge;
- targets/06-long-term-memory.png (scene 6): API SERVER, Postgres and S3 on their squares in a row, joined by double
  pencil lines; "Long-term memory" by hand with curved arrows to the cylinder;
- targets/07-not-raw-media.png (scene 7): the cylinder with "searchable text & numbers!" (arrow down) and "Not raw
  media files!" (arrow up); a cream clay tile with a picture icon and "5 MB · JPG";
- targets/08-launch-trio-to-crisis.png (scene 8): THE LAUNCH TRIO (phone lying flat at the left, VibeLens under it;
  teal dotted line to the server; a dashed arrow server → Postgres; an arc of teal dots server → storage; faint
  pencil ghosts of the pieces at the back), FOR 90% OF PROJECTS (a big sage check, a "90%" card and an "OF PROJECTS"
  strip, "Startups / Side projects" with an arrow), THE REDDIT SPIKE (a Reddit card "12k ▲", "Monday morning! Link
  hits Reddit" with an arrow to the server, a cone of red beads from the phone into the server, red dashed arrows on);
  CRISIS BEGINS is scene 9 (next chapter).
- comment 33 (scene 3): the app is first a pencil wireframe on the paper, then a 3D phone LYING FLAT (not standing).

## The desk (world mm; the camera's yaw 0 looks toward −z, +x is the frame's right, +z toward the viewer)

One row, front-on, as in the pictures: phone (180 × 360, lying flat) at x 0, z 0 (where scene 3 drew it); API server
(three sand slabs 190 × 172 × 58, two dark slots on each front) at x 360, z 55; Postgres (three terracotta discs,
r 72, 150 high) at x 700, z 55; object storage (a concrete cup, mouth 148, 120 high) at x 1040, z 55. Each stands on a
250 × 250 square (the blueprint, later a thin pencil line). Names under each square at z 225, on one line with
"VibeLens" under the phone: printed capitals (Inter medium, 30 mm): API SERVER, POSTGRESQL, OBJECT STORAGE; the
blueprint's hand capitals turn into these as the clay rises. The status note lies pinned at the frame's top right the
whole chapter (held to that place on the paper).

Centre-to-centre 340–360 mm: about 1.8 piece widths (pictures: 1.5); edge gaps 170–200 mm.

## Scene 4 · friday-night (0–8.25) "Friday night. You build VibeLens and share the link in a group chat with ten friends. To make this work, you only need three things."

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0–2.3 | "Friday night. You build VibeLens" | The pencil wireframe of the phone (left by scene 3) lies on the paper. On "build" (1.31) its outline rises into a slim black phone lying flat (1.3–1.9, a small overshoot), the screen whitens under the same pencil UI; "VibeLens" written under it (1.63, italic sans) | the sketch becomes a real app | the screen's title VibeLens, the label | scene 3's status note slides off as the launch note falls and is pinned (USERS 10, LATENCY –, LAUNCHING) | on the phone [0,0,0, 0,50,1250] → [60,0,30, 0,46,1450] (1.3–2.4) |
| 2 | 2.3–5.1 | "and share the link in a group chat with ten friends" | The screen turns to a group chat (2.31), its title typed (3.36), the link pill vibelens.app; on "ten friends" (4.27) ten teal beads leave the phone's right edge along five dashed curves fanning right over the empty paper | the link going out to ten people | the chat title WEEKEND CREW · 10, the voice | — | back a little to hold the fan [300,0,30, 0,44,1750] (3.6–4.6) |
| 3 | 5.1–8.25 | "To make this work, you only need three things." | Beads and curves fade (5.4–5.8). The camera glides right and turns (5.6–7.0). "you only need" written at the top left, underlined (6.5–7.2). On "three" (7.11) three dashed squares draw in a ripple, each with its pencil sketch (wire cube with hidden edges dashed and light hatching; a dashed cylinder; a bucket with a handle), its number in a hand circle above it, its name in hand capitals under it (API SERVER, POSTGRESQL, OBJECT STORAGE). LATENCY 35 ms, HEALTHY (the clay drop) on "things" | the three things you need, still only drawn | numbers, names, the voice | the beads; the phone leaves the frame left | the blueprint view: target (700,0,40), yaw +22, pitch 46, dist 1800: the row runs diagonally, OBJECT STORAGE nearest (bottom right), as in the picture |

End: the three blueprints fill the frame (picture comment 36); "you only need" at the top left.

## Scene 5 · the-brain (8.25–29.99)

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 8.25–10.4 | "First, a Backend Framework" | The sketches become clay in a ripple: the server's three slabs grow up out of the cube's square one after another (8.35–9.3), then Postgres's three discs (8.75–9.6), then the cup (9.1–9.8); each sketch fades as its clay rises; the squares' dashes close into one thin pencil line; the numbers fade; each hand name becomes printed capitals; "you only need" fades | the plan made real | the names, the voice | numbers, sketches, "you only need" | orbits to the front and pushes onto the server: [430,60,60, 0,38,1350] (8.3–10.3) |
| 2 | 10.4–15.9 | "something like FastAPI in Python, Node with Express, Go, or Spring Boot" | Four paper cards drop onto the paper at the server's left, stacked in a column, each a little turned, on their words: FastAPI (11.46), Express (13.73), Go (14.48), Spring Boot (14.87); a small Python badge on the FastAPI card (12.19), a small Node.js badge on Express (13.10) | the frameworks you could write it in | each card's logo and name | — | holds (picture 05: stack centre right, cards left, Postgres cut at the right edge) |
| 3 | 15.9–18.3 | "Think of this as the brain of your app." | The cards slide together and off to the left (16.1–16.6). The stack glows warm on "brain" (17.15); "the brain of your app" by hand with a curved arrow to it | the server decides | the note, the voice | the cards | holds |
| 4 | 18.3–22.8 | "When a phone taps Generate, it sends an HTTP request to your backend code" | Camera back left to hold phone and server. The phone's screen (the app) shows a Generate pill; on "taps" (19.08) it fills, a ripple on it (no finger). On "sends" (20.34) a teal bead carrying a small photo card rolls from the phone to the server along a dotted teal line that draws behind it, ending in an arrowhead at the server; "HTTP request" by hand above the line (20.84); the bead goes into the server's front (22.1) | a request: the phone asks the server | the note, the voice | — | [190,30,40, 0,40,1500] (18.3–19.0) |
| 5 | 22.8–29.99 | "which decides what to do next: validate the photo, call an AI image model, and send the result back" | The stack glows on "decides". A short checklist written by hand behind the server, ticking on its words: validate photo (25.39), call AI model (26.7), send back (28.29). On "call" a charcoal clay block with a chip (AI MODEL, its name by hand) rises out of the paper behind and right of the server (26.7–27.2); the photo card rides a dashed line to it, the chip lights, the card comes back in noir colours; on "send the result back" the bead rolls home to the phone along the dotted line and the phone's photo turns noir (29.2) | the server's three jobs | the checklist, AI MODEL, the voice | the HTTP note (24.0); at the end the checklist and the AI block sink away (29.4–29.9) | holds; a small drift toward the AI block (26.6–28.3) and back |

## Scene 6 · long-memory (29.99–50.70)

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 30.0–34.6 | "Second, a Relational Database. Let's use PostgreSQL." | Camera onto Postgres. "Relational database" by hand above it with an arrow (31.08). On "PostgreSQL" (33.68) the cylinder hops once and the PostgreSQL logo card drops beside its name | the second thing | POSTGRESQL, the logo, the note | the dotted line and arrowhead of scene 5 fade (30.2) | [700,60,60, 0,38,1350] (30.0–31.4) |
| 2 | 34.6–40.7 | "Your backend code has short-term memory; if the server restarts, everything in RAM evaporates." | Camera left onto the server. A small typed paper card behind it: RAM (SHORT-TERM MEMORY) with three lines (maya · Cyberpunk · photo 40%), typed on "short-term memory". On "restarts" the stack goes dull grey, a circular hand arrow round its corner; on "evaporates" the card's lines rise and fade, then the stack comes back on | memory that dies with the server | RAM, the voice | the relational note and logo card (34.4) | [360,60,0, 0,40,1300] (34.6–35.6) |
| 3 | 40.7–43.4 | "Postgres is your app's long-term memory." | Camera back to the three pieces. A double pencil line draws from the server's square to Postgres's square (40.8), curving round the cylinder's foot. "Long-term memory" by hand above the cylinder with a curved arrow down to it (42.1) | Postgres keeps what the server forgets | the note | the RAM card and restart arrow (40.9) | picture 06: [700,60,60, 0,38,1650] (40.7–41.7) |
| 4 | 43.4–50.7 | "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo someone created." | Camera in on the cylinder. Typed paper slips stick to its side on their words: users (45.9: 402 maya · 403 leo), filters (47.17: Anime · Pixel · Cyberpunk), photos (48.38: photo_url /p/99.jpg, the address outlined on "photo" 49.15) | the tables inside | each slip's title | "Long-term memory" (43.6) | [700,75,60, 0,30,1050] (43.4–44.4) |

## Scene 7 · the-bucket (50.70–73.64)

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 50.7–57.6 | "Third, and beginners miss this constantly: Object Storage, like Amazon S3 or Cloudflare R2." | Camera onto the cup. "Beginners miss this!" by hand with an arrow to the cup (52.3). On "object storage" the cup hops; logo cards drop beside it on their names: AWS "Amazon S3" (55.15), Cloudflare "Cloudflare R2" (56.30) | the third thing | OBJECT STORAGE, the cards | the slips stay on the cylinder (they are its tables) | [1000,60,60, 0,38,1400] (50.8–52.0) |
| 2 | 57.6–61.6 | "You do not dump giant five-megabyte photos straight into your database." | Camera to Postgres and the space in front of it. The cards slide away (57.8). On "giant five-megabyte photos" a heavy cream clay tile (a picture icon, 5 MB · JPG on its top) drops onto the paper in front of Postgres with a thud (squash, settle). Nothing moves toward the cylinder (the voice denies it) | a photo is big and heavy | 5 MB · JPG | "Beginners miss this!" (57.8) | [800,40,180, 0,40,1350] (57.6–58.6) |
| 3 | 61.6–67.6 | "Databases are built for fast, searchable rows of text and numbers, not raw media files." | "searchable text & numbers!" by hand above the cylinder, an arrow down to its slips (63.6–64.6; the slips' lines flick once on "rows"); "Not raw media files!" by hand under, an arrow up to the cylinder (66.0–66.9) | what a database is for | the notes | — | holds (picture 07) |
| 4 | 67.6–73.64 | "So you drop the actual image file into object storage, and you only save its URL inside Postgres." | Notes fade (67.7). On "drop" (68.02) the tile lifts, swings right and drops edge-first into the cup (68.0–68.9), its top peeking over the rim. A double pencil line draws from Postgres's square to the cup's square (69.6, "object storage"). On "URL" (72.06) a small paper tag "s3://…/99.jpg" flies from the cup to the photos slip and lands over its address, outlined (72.1–72.7) | the file in storage, only its address in the database | the tag's words, the voice | the logo cards (57.8) | [870,40,90, 0,38,1500] (67.6–68.6); push to the slip on "url" [760,70,60, 0,32,1150] (71.4–72.4) |

## Scene 8 · stop-here (73.64–87.85)

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 73.6–78.5 | "Look at how clean this is. One server, one database, one storage bucket." | Camera pulls back to the whole row (THE LAUNCH TRIO). Drawn on "clean": a teal dotted line phone → server with an arrowhead; a dashed ink arrow server → Postgres; an arc of teal dots from the server over Postgres to the cup; faint pencil ghosts of a server stack, a cylinder and a bucket joined by lines at the back of the paper. Each piece hops once on its word: server (75.65), database (76.48), bucket (77.85) | three pieces, all you need | the names, the voice | scene 7's tag and the photo slip's outline stay small on the cylinder | picture 08 #1: [520,60,40, 0,38,2350] (73.7–75.0) |
| 2 | 78.5–84.6 | "And I want to be brutally honest with you: for ninety percent of side projects and early startups, you can stop right here." | The camera slides right a little. A big sage check drawn in marker at the lower right (80.78), a paper card "90%" in big hand drops beside it (81.08) with an "OF PROJECTS" strip under it (81.75); "Startups / Side projects" by hand with an arrow (82.3). USERS ticks 10 → 500 on the note | for most apps, this is enough | the card, the note | — | picture 08 #2: [640,40,140, 0,38,2250] (78.6–79.8) |
| 3 | 84.6–87.85 | "Until Monday morning, when your link hits Reddit." | Check, card, strip and note go (84.6–85.0). The camera eases left. A Reddit card drops at the top left (85.15: the Reddit logo, 12k ▲ counting up); "Monday morning! Link hits Reddit" by hand with an arrow down to the server (85.2–87.4); on "hits" (87.05) a cone of red beads pours out of the phone into the server, dashed arrows above and below it; the arrows between the pieces turn red and dashed | the spike begins | the card, the note | the teal lines turn red; the ghosts stay faint | picture 08 #3: [470,40,0, 0,38,2200] (84.7–86.0) |

Scene 9 (two-nightmares, next chapter) starts from this frame: CRISIS BEGINS.

## Every object, as a viewer takes it
phone (VibeLens, its screen); API server (API SERVER); Postgres (POSTGRESQL, the logo card, the slips' titles);
object storage (OBJECT STORAGE, the AWS / Cloudflare cards); the framework cards (logo + name); AI MODEL (by hand);
RAM card (its title); the 5 MB · JPG tile (its print); the s3 tag (its words); the checklist (its lines); Reddit card
(logo, 12k); 90% card. Beads: teal = a request, red = the spike.

## Leftovers
Each beat's notes go when its sentence ends (listed per beat). Lasting: the three pieces, their squares and names, the
phone and VibeLens, the double lines (scene 6–7), the slips (6–8).

## Denied words
"You do not dump … into your database" (57.7–61.0): nothing moves toward the cylinder before "drop".

## Built (v4, after the review: renders/ai-app/reviews/launch-v3/merged.md and frames)

What changed from v3 above, in the code (scripts/ai-app/row.mjs, friday-night.mjs, the-brain.mjs, long-memory.mjs,
the-bucket.mjs, stop-here.mjs):
- Layout: server x 440, Postgres 740 (cup 1040), squares 220, names at z 212 (20 mm capitals) with the circled numbers
  beside them (kept, each swelling on its ordinal: First / Second / Third); the phone slides to x −130 for scenes 5–7 while
  off screen and back for scene 8.
- The status note scales with the camera (one size on the screen); the frame's top right is left to it.
- Scene 4: the drawing lifts 46 mm as it becomes the phone and lands (press, hop); the note swap done by 1.05; ten small
  drawn friends at the curves' ends; 35 ms / HEALTHY at 5.0–5.8, before "three things".
- Scene 5: the camera holds (drifting up) while the clay rises from "Backend" (9.0); "Backend framework" heads the card
  column; the slots light top to bottom as the server decides; the checklist is written on its words behind the phone;
  a tick on the photo for "validate"; the AI model is a small charcoal block back in the middle ("AI image model
  (outside)"); the block, list and lines fade as the camera leaves.
- Scene 6: the discs breathe apart; a saved "maya" tag travels the double line into the cylinder and the users slip
  sticks; the discs spread on "tidy tables" and the slips stick on their words (users · maya · leo, filters · Anime ·
  Pixel, photo_url · /p/99.jpg).
- Scene 7: the tile (90 × 110) lands behind the gap between Postgres and the cup, nothing toward the cylinder; the slips
  get a highlighter sweep on "fast"; the tile lands edge-first in the cup on "into"; the address tag /p/99.jpg (one string
  with the slip) flies into the slip.
- Scene 8: one arrow a word with a hop on arrival; the 90% cluster beside the cup with the camera on the three pieces
  (the cup kept, the merge's pick to sink it not taken: the line says the three are enough); "Monday morning!" first,
  the Reddit card on "your link", red beads from "hits".
