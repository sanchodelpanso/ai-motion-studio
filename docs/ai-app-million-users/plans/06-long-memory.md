# Scene 6 · long-memory: staging plan

**v2, built** (2026-11-19). v1 below, after review 1: 12 comments merged into 7 (renders/ai-app/reviews/06/merged.md).
The changes from v1:
1. **Memory lost, then kept.**
   - A standing card, SHORT-TERM MEMORY (maya / CYBERPUNK NOIR / photo 40%), stands beside the cube.
   - On "restarts" the cube goes dim and stays dim through "evaporates". RAM is written on "RAM". The lines rise and
     fade on "evaporates", and the cube relights empty.
   - On "postgres" the lid ticks. On "long-term" an ink line joins cube and cylinder, and the same lines ride back from
     the cylinder to the cube.
2. **Tables on their words.**
   - The lid lifts on "stores"; USERS on "user accounts", FILTERS (the phone's three styles) on "filters", PHOTOS with
     photo_url on "links", the row /p/99.jpg on "photo". The photo_url column is outlined.
   - The sheets are 300 × 196 mm and grow out of the lid.
3. **Opening.**
   - Scene 5's last frame is held to 30.6. Plot 2 draws back on "second". RELATIONAL / DATABASE are written on the
     words. The cylinder lands on "PostgreSQL".
   - The push to the cube is at 35.2–36.1; the return to the pair is at 40.2–41.3, in time for "postgres".
4. **Leftovers.** The checklist, the dashed line to the AI block and the dashed row line fade at 30.0–30.4. The logo
   card settles to 0.7.
5. **Places.** RESTART behind-left, RAM above the card, POSTGRESQL at (-440, 345), the logo in front, LONG-TERM MEMORY
   right of the cylinder.
6. **Cylinder 110 × 90 mm**, smaller than the cube, as in the style frame; this keeps the colour budget.


Board scene 6, take `launch@desk`, take seconds 29.99–50.70 (20.7 s); 0 = 53.78 s in the video.

**What the scene is for:** the database. The backend's memory is short-term (RAM is lost on a restart); PostgreSQL is
the long-term memory, keeping structured data in tables.

**Starts from (29.99), scene 5's end:**
- the camera wide, AIM(-655, 60, 80, 2380, 36);
- the sand clay cube on plot 1, with BACKEND / FRAMEWORK behind-left and its arrow, glowing softly (0.3);
- the checklist VALIDATE PHOTO / CALL AI MODEL / SEND BACK, all ticked, behind the cube at v -330..-460;
- the AI MODEL block at (900, -40), with its label and the dashed line from the cube to it;
- the phone showing the CYBERPUNK NOIR result, GENERATE filled;
- the USERS card: USERS: 10 → 1,000,000;
- plots 2 and 3 hidden (since 9.0).

**Ends on (50.70):** a terracotta clay cylinder on plot 2 (-120, 420), labelled POSTGRESQL with its logo card; an ink
line from the cube to it; three small typed paper tables lying fanned in front of it (users, filters, photos, the last
with a photo_url column). Plot 3 waits for scene 7.

## Words (take s)

second 30.22 · relational 31.08 · database 31.69 · let's 32.83 · postgresql 33.68 · backend 34.93 · code 35.39 ·
short-term 35.90 · memory 36.46 · server 37.74 · restarts 38.14 · everything 38.80 · ram 39.60 · evaporates 39.83 ·
postgres 40.79 · long-term 42.12 · memory 42.66 · stores 43.56 · structured 43.93 · data 44.50 · tables 45.18 ·
user 45.90 · accounts 46.18 · filters 47.17 · exist 47.61 · links 48.38 · photo 49.15 · created 49.86 · end 50.70

## New parts

- `cylinder`: a terracotta clay cylinder (diameter 160, height 130 mm), matte, soft edges, with a separate lid (channel
  `lid`, 0 → 1: it lifts 60 mm and tilts back).
- `table`: a small typed paper table lying on the desk, with a title, a header row and two rows, typed in by channel.

## Beats

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 29.99–34.6 | "Second, a Relational Database. Let's use PostgreSQL." | The ticked checklist fades (30.0–30.4). On "second" plot 2 re-inks on the front row with its ink 2 (30.2–30.6). On "PostgreSQL" a terracotta clay cylinder drops onto plot 2 and settles with a small bounce (33.5–33.9); the plot's drawing fades under it. POSTGRESQL is written in printed caps beside it, and the PostgreSQL logo card lands next to the word (33.7–34.3) | The second thing: a database, named Postgres | POSTGRESQL and the logo; the voice | the checklist | To the cube and plot 2: AIM(-230, 230, 60, 1750, 38) (30.0–31.4), then a slow drift |
| 2 | 34.6–40.7 | "Your backend code has short-term memory; if the server restarts, everything in RAM evaporates." | Three short typed lines appear on the cube's top face on "short-term memory": user_402 · filter: NOIR · photo: 40% (35.9–36.6), with RAM handwritten beside the cube and an arrow to them. On "restarts" the cube's glow blinks off and back on, with a handwritten RESTART and a circular arrow (38.1–38.6). On "evaporates" the three lines lift off the cube and fade upward (39.8–40.4) | Memory in the server is lost on a restart | RAM, RESTART (ink); the voice | the three lines (40.4), RESTART (40.6) | Closer on the cube: AIM(-280, 60, 110, 1350, 34) (34.6–35.6) |
| 3 | 40.7–43.3 | "Postgres is your app's long-term memory." | A solid ink line draws from the cube's front to the cylinder on "long-term" (42.1–42.6). LONG-TERM MEMORY is handwritten beside the cylinder (42.2–42.8) | The database keeps what the server forgets | LONG-TERM MEMORY; the voice | RAM note (40.8) | Back to the pair: AIM(-200, 280, 60, 1900, 38) (40.7–41.8) |
| 4 | 43.3–50.7 | "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo someone created." | The cylinder's lid lifts on "stores" (43.6–44.0). Three small typed tables slide out of it and lie fanned on the paper in front of it, each on its word: users (id · name: 402 · maya, 403 · leo) on "user accounts" (45.9), filters (id · style: 1 · NOIR, 2 · PIXEL) on "filters" (47.2), photos (id · user · photo_url: 99 · 402 · …, empty url cells) on "photo" (49.1). The lid settles back on "created" (49.9) | Postgres keeps neat tables: users, filters, photos (with a link column) | the tables' titles and headers | LONG-TERM MEMORY (45.0) | Opens to hold the cylinder and the tables: AIM(-150, 420, 50, 2100, 40) (43.3–44.8) |

**Every object, as a viewer takes it:**
- the clay cylinder (POSTGRESQL, its logo, the voice);
- three typed lines on the cube (the server's memory, named RAM);
- RESTART (ink);
- an ink line, cube to cylinder;
- LONG-TERM MEMORY (ink);
- three tables (their titles);
- the cube, the phone and the AI block (named before).

**Leftovers:**
- the checklist (30.4), the RAM lines (40.4), RESTART (40.6), RAM note (40.8), LONG-TERM MEMORY (45.0);
- the tables stay, because scene 7 writes into the photo_url column.

**Spacing:**
- The tables lie in front of the cylinder at v 680, at u -380 / -120 / 140, each 230 × 150 mm.
- Plot 3 (180, 420) is behind the third table's back edge (v 605) with 75 mm clear; check this.
- The AI block (900, -40) is outside beat 4's frame.
