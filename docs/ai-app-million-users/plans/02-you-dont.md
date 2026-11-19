# Scene 2 · you-dont: staging plan (before code)

Board `i-scaled-an-ai-app-to-a-million-users`, scene 2 of 47, 22.32–34.75 s in the video (12.4 s). Same take as scene 1
(`open@desk` grows to span `roadmap-wall` + `you-dont`), so the chart clears on camera, no cut.

**What the scene is for:** the promise. Every tool exists because of a specific outage. Establishes the bare desk with
its one wooden cube (the app's whole backend at 1 user) and the HUD card that stays to the end.

**Where scene 1 leaves us (22.32 s):** camera straight down, close on the LOGIN PAGE card (3× size, lifted 70 mm,
ringed red) at desk (470, 318); the roadmap chart 2000 × 1125 mm and 50 logo cards around it.

**Where scene 3 picks up (34.75 s):** a phone slides in at the left of the desk; the cube left of centre; empty plots
drawn to the right. So scene 2 must end on the bare desk: cube + HUD only.

## Words on the clock (seconds into the video)

you 22.34 · don't 22.54 · [pause 1.2 s "The chart clears"] · here 24.10 · secret 24.78 · beginners 25.91 · none 26.82 ·
tools 27.53 · invented 28.10 · roadmaps 28.96 · intimidating 29.68 · every 30.64 · single 31.00 · them 32.03 ·
scar 32.64 · specific 33.37 · outage 33.92 · end 34.75

## New parts

- `block`: a sand-coloured wooden cube, 90 mm, soft bevel, end grain on top (the style frames' wood blocks). Stands for
  "the app's server: one box". No label yet (scene 4 names it).
- `hud`: the HUD card, a cream paper card 300 × 150 mm with a pushpin: rows `USERS: 1`, `LATENCY: 35 ms`, `● HEALTHY`
  (sage dot). Channels: `rows` (rows typed, 0 → 3), `users`, `latency`, `state`. It lies on the desk at the back right
  (desk coords (560, -330)), so the desk view frames it top right. The engine has no frame-fixed overlay: it's a world
  card, and later scenes keep it in frame or move it with the camera (open question below).
- `tag`: a small cream paper strip, 110 × 26 mm, typed red text (red = a fault, the bible's meaning). Channel `typed`.
- `toolcard` gets a channel `scar` (0 → 1: a red stitched marker cut drawn across the card's face).

## Beats

| # | Time | Voice | The one thing explained | On screen / what moves | Enters | Leaves (cleared) | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 22.34–22.9 | "You don't." | No: you don't have to memorise it | On "don't" the LOGIN PAGE card drops back down; every card flips face down in one ripple running out from the login card (0.03 s per 100 mm from it, each flip 0.35 s, a 25 mm lift while flipping so nothing passes through the chart) | — | logos turn face down (all 50 + login) | Holds close (straight down), starts pulling back on "don't" |
| 2 | 22.9–24.1 | (pause: "The chart clears") | The slate wiped clean | The chart slides off the desk to the left in one throw (0.7 s, eased in), the face-down cards riding on it like a tablecloth pulled away; then the wooden cube drops onto the bare desk at (0, 0) with a small settle (23.55–23.9) | cube | the chart and every card, off the desk and out of frame by 23.6 | Lifts from straight down (pitch 90, dist 1380) to the desk view (pitch 35, yaw 0, dist 2300, centred on the cube) over 22.6–24.0, eased |
| 3 | 24.1–26.8 | "Here is the secret nobody tells beginners:" | The secret is coming (set-up) | Cube alone, central and small on the wide desk; the HUD card slides in from the right edge and settles at the back right on "here" (24.1–24.6), then types its rows: `USERS: 1` on "secret", `LATENCY: 35 ms` on "nobody", `● HEALTHY` on "beginners" | HUD | — | Slow drift in, dist 2300 → 2150 |
| 4 | 26.8–30.6 | "none of these tools were invented to make roadmaps look intimidating." | These tools weren't made to scare you | Three cards come back face up round the cube on "tools": Redis (left, (-260, 40)), Kafka (back, (0, -230)), Kubernetes (right, (260, 40)), sliding in from the desk's edges on their way down and settling at 1.4× size, staggered 0.15 s. The cube stays the centre | 3 tool cards | — | Pushes in to frame cube + cards (dist 2150 → 1500) over 27.3–28.6 |
| 5 | 30.6–34.75 | "Every single one of them is a scar from a specific outage." | Each tool is a scar from one outage | On "scar" a red stitched cut is drawn across each card, staggered 0.2 s (Redis 32.6, Kafka 32.8, Kubernetes 33.0), and a red-typed tag settles under each: DB MELTED (Redis), SITE FROZE (Kafka), 3 AM SPIKE (Kubernetes); each tag lands on "specific"/"outage". The three cards and tags then lift and fade (34.0–34.6) | 3 scar cuts, 3 tags | the three cards and their tags, gone by 34.6 | Holds with a slow drift in (1500 → 1440), then eases back to 1900 over 33.9–34.75, ready for scene 3's pan |

**End state (34.75):** the bare desk, the cube at the centre, the HUD at the back right, nothing else.

## Focus check, per beat

1. LOGIN PAGE stays the biggest thing until it flips; the flip ripple carries the eye outward to the whole chart.
2. Nothing but motion clearing the frame; the cube lands as the only object.
3. Cube + HUD only. The HUD is the moving thing (rows typing) while the voice sets up.
4. Cube + three cards. No chart, no other logos.
5. Cards and tags are the subject; they're gone before scene 3 so they never compete with the phone.

## Spacing

Only the cube, the HUD and (beats 4–5) three cards are on the desk. The HUD stands 650 mm from the cube, so at the
close framing (dist 1500, about 940 × 530 mm visible) it's out of frame. Nothing from later chapters exists yet.

## Open questions

- HUD as a world card (now) vs a frame-fixed overlay (needs engine work): a world card leaves frame whenever the camera
  goes close; is that acceptable?
- The bible's "lamp dips for a moment" on "You don't": left out (a light dip reads as a fault/flicker in frames). Add?
- Which outage per tool: Redis = DB melted (scene's cache chapter), Kafka = site froze (queue chapter), Kubernetes =
  3 AM spike (scaling chapter). Matches the board's chapters.
