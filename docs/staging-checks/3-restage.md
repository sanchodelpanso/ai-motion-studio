# Part 3. Re-staging: the 33 comments, then the whole video

Read [README.md](README.md), [1-measures.md](1-measures.md) and [2-rulebook-kit-parts.md](2-rulebook-kit-parts.md)
first. By now the measures run, the rulebook is written, and the kit and parts of part 2 exist.

Board `i-scaled-an-ai-app-to-a-million-users-v2`. The comments are in `storyboards/<board>.json` under
`sequence.notes`; their pictures are in `scenes/refs/`. They cover the takes `open@paper` (scenes 1–3, video
0–53.778 s, `scripts/ai-app-v2/open.mjs`) and `launch@paper` (scenes 4–8, 53.778–141.629 s,
`scripts/ai-app-v2/launch.mjs`).

## E1. The comments

`n` is the comment's number in the app (26 was deleted). "Kind": **M** a measure of part 1 reports it; **K** a kit
helper carries the rule; **P** a part changes; **S** staging of that beat; **R** it has a reference picture.

| n | id | Video time | The creator's words | Kind | Carried out by |
|---|---|---|---|---|---|
| 1 | `mwzc2tn8suod` | 0:22 | remove this text ("50 TOOLS") | S | E2, scene 1 |
| 2 | `mwzc6jf43elu` | 0:05–0:06 | boxes appear in a wave, with animation principles; tool logos on the boxes, repeats spread out | P K | D2, C6 |
| 3 | `mwzc7rexpvhv` | 0:34 | fix overlaps (logo tiles, coins) | M P | D2 holes; `hidden` |
| 4 | `mwzc8kubjpig` | 0:22–0:35 | too static for so long; it is the opening | M S | E2, scene 2; `quiet` |
| 5 | `mwzc9piaat6a` | 0:35–0:40 | not the word "definitions": a list of definitions, then cross it | P S | D9 `paper` |
| 6 | `mwzca8zdelrd` | 0:40 | remove the holder on the phone's back | P | D3 `leg` |
| 7 | `mwzcbahwvwzs` | 0:40 | phone in the middle; show the buttons clicked changing the photo | M P S | D3, C9; `offcentre` |
| 8 | `mwzccfpmb9mm` | 0:51 | remove (the "10" label) | S | E2, scene 3 |
| 9 | `mwzcci7kfuev` | 0:51 | remove (the "1M" label) | S | E2, scene 3 |
| 10 | `mwzccmeyqld1` | 0:51 | what does this mean? (the teal coin by the phone) | K S | C5; E2, scene 3 |
| 11 | `mwzccs7k4v7j` | 0:51 | should cast shadows as well (a bead on a path) | P | D6, D10 |
| 12 | `mwzcepnv909q` | 0:52–0:54 | why move the camera to another phone, when one is on screen and the rest could clear | M K S | C10; `twin` |
| 13 | `mwzcfjwvkdyz` | 0:59 | revise layout; why are people behind the phone | M S | E3, scene 4; `hidden` |
| 14 | `mwzcg90e5cst` | 1:10 | framework labels float in briefly and leave, across the video; logo boxes in brand colour | K P R | C3, D1 |
| 15 | `mwzci7a8q7o2` | 1:10 | text much closer to the front of the server | M K | C1; `labelgap` |
| 16 | `mwzcju2ppgw9` | 1:14 | pink glow; no Generate button animation or moving progress bar; phone placed so the request line sits well | P S | D3, C9, C2 |
| 17 | `mwzcltkfc3sh` | 0:00–0:37 | make as on ref (the roadmap) | P S R | D2; E2, scene 1 |
| 18 | `mwzco0tigsgu` | 1:09 | API server like the ref | P R | D4 |
| 19 | `mwzcp8xjqvkh` | 1:15 | arrows touch the side of the component; now it ends below the request box | M K | C2; `linkend` |
| 20 | `mwzcpq4yx9hs` | 1:17 | no need for this text, the box already says request | M S | `twice`; E3, scene 5 |
| 21 | `mwzcryq0h6vh` | 1:21 | text closer to the GPUs; GPUs as on ref | M K P R | C1, D5; `labelgap` |
| 22 | `mwzcssfryu5v` | 1:21 | a trace like on ref (server to model) | K P R | C2 path, D6 |
| 23 | `mwzctn8qmvnl` | 1:23 | the response re-animates the arrow from server to phone in another colour, a response box with the image flying to the phone's screen | K P S | C2 `reply`, D3 `result` |
| 24 | `mwzcuyzlml8r` | 1:02 | 1, 2, 3 as dashed boxes on the paper; 2 and 3 take attention | M K P | C4, D9; `stolen` |
| 25 | `mwzcvwszu35b` | 1:25 | better animation, best animation principles (Postgres building) | K S | C6; E3, scene 6 |
| 27 | `mwzdfgryc2pu` | 1:17 | use this layout; a small image flies to hover over the server, verified when it is said | S P R | E3, scene 5; D8 |
| 28 | `mwzdlv8efo3r` | 1:49 | like on ref (object storage) | P R | D7 |
| 29 | `mwzdmcm4z2qn` | 1:56 | fix camera and placing | M K S | C7; E3, scene 7 |
| 30 | `mwzdnh6t4jj2` | 1:59 | "fast searchable rows": quickly show an animated search table in the right corner | M K P | C8, D9 `table`; `wordsonly` |
| 31 | `mwzdo72zrkup` | 2:06 | make clearer that the URL goes from the server to the DB | S | E3, scene 7 |
| 32 | `mwzdqmjc9wuy` | 2:12 | the check mark meant verification; show "clean" by a camera move and rearranging the components instead | M K S | C5; E3, scene 8; `symbol` |
| 33 | `mwzdrdthj16w` | 2:15 | the narration says 90% of projects and the screen shows nothing | M S | E3, scene 8; `unshown` |
| 34 | `mwzdv0rr6r6u` | 2:20 | Reddit: a red / orange crowd going to the app | P S R | D8; E3, scene 8 |

Reference pictures (all under `scenes/refs/`):

| File | Comment | What it shows |
|---|---|---|
| `image-1795806129088.png` | 17 | the roadmap close: large keycaps round a clear middle, a large LOGIN PAGE card with a teal SUBMIT, many thin ink and coral arrows running in to the card's edges |
| `image-1795807691971.png` | 14 | four logo tiles standing in an arc behind the server, each with its name on the paper under it |
| `image-1795806235995.png` | 18 | the API server: a pillow block, a small gear printed flat on its top |
| `image-1795806417531.png` | 21 | three GPU slabs, a chip with pins on each broad face toward the viewer |
| `image-1795806456600.png` | 22 | dashed curved lines, one dark and one teal, an open arrowhead, glossy beads with shadows |
| `image-1795807460625.png` | 27 | the layout for "the brain": phone standing at the left; a photo tile riding a dashed path to the server in the middle, "HTTP request" along it; "API Server" at the server's front; a check coin; a dashed path with glowing beads to the tall AI model at the back right, "inference" along it, "AI model" at its foot; pale 2 and 3 slots; the status tag at the top right |
| `image-1795807516051.png` | 27 | the same, closer: the photo tile hovering over the server, tilted, its rim glowing teal, a check badge on its corner |
| `image-1795807793819.png` | 28 | object storage: the frosted glass cube beside the pail with its sheet |
| `image-1795808206304.png` | 34 | Reddit: a card with the logo and "12k ▲", a phone, orange-red dots streaming into it between two dashed arrows |

Not drawn from the references, by standing rules (README, decisions D4–D6): the "CHAPTER 01 · MVP" card, the
"VibeLens" plate in front of the phone, the kickstand.

## E2. `open@paper`, beat by beat

Narration with video times. Write `X.beat(t, ids)` at every line below. Keep the two camera styles the take has: the
roadmap seen straight on at 57° (`road()`), then the isometric view.

### Scene 1, `roadmap-wall` (0–22.3)

| Voice | What happens |
|---|---|
| 0.0–6.6 "If you have ever searched 'how to learn backend development,' you have probably seen a chart that looks like this." | The search bar types the query, as now. On "a chart that looks like this" the caps land as a ripple from the outside in (D2 wave) while the camera pulls back. |
| 6.8–9.2 "Fifty logos. Twenty categories." | No "50 TOOLS" text (comment 1). On "fifty logos" the logos print onto the caps in a second ripple (comment 2). On "twenty categories" the field shows its groups: the rings open into wedges by a few mm and close again, or the wedges tint for a moment; pick one and make it an event of the whole field. |
| 9.3–22.0 "Spring Boot, Docker, Kafka, Redis, Kubernetes, Vector Databases, Prometheus, and a sinking feeling that you are supposed to memorize all of them before you are allowed to build a login page." | Each named tool's cap, standing in a hole of its own (D2), lifts and turns to its brand colour on its word (D1, lying). "A sinking feeling": the camera sinks closer, as now. "Memorize all of them": the arrows run in from the caps (D2 `pull`). "A login page": the LOGIN PAGE card pops in the middle, about a quarter of the frame's width, the arrows ending on its edges: frame it as `image-1795806129088.png`. |

Focus: the search bar; then the field; each named cap on its word; the card.

### Scene 2, `you-dont` (22.3–34.8). Comment 4: this is the opening, and it stood nearly still

| Voice | What happens |
|---|---|
| 0.0–0.5 "You don't." | The arrows snap back out and the SUBMIT button presses, as now. |
| 0.5–1.7 (a silent beat the script calls "The chart clears.") | It does: every cap but the seven named ones sinks away in a wave from the middle out (`K.clear` on the field's own channel), leaving the seven and the card. Today the field only fades by half. |
| 1.7–8.1 "Here is the secret nobody tells beginners: none of these tools were invented to make roadmaps look intimidating." | Something new at least every second and a half: the seven caps leave their ring places one after another and line up in an arc before the card, each settling with a nudge; the card leaves on "roadmaps". The camera eases in on the row. |
| 8.2–12.1 "Every single one of them is a scar from a specific outage." | On "every single one", a coral alert coin (`means: 'outage'`) pops above each cap in a wave, clear of the cap and of its neighbours (comment 3: nothing hidden), and each cap takes a coral rim. On "outage" the row shakes once. |

### Scene 3, `vibelens` (34.8–53.8)

| Voice | What happens |
|---|---|
| 0.0–8.0 "So instead of memorizing a list of definitions, we are going to build a tiny weekend project: an AI photo filter app called VibeLens." | The caps and coins clear in a wave while the camera swings round into the isometric view, as now. "A list of definitions": the definitions sheet (D9) lands in the middle of the frame, its lines struck through one after another, then one coral stroke; it is swept off (comment 5). "A tiny weekend project": the phone, without its kickstand (comment 6), grows **in the middle of the frame**, large (comment 7). "An AI photo filter app": each filter button is tapped in turn (`K.tap`): it sinks, a ring spreads, and the portrait changes look with a wipe (Anime, Pixel, Cyberpunk). Give each look at least 0.7 s. "Called VibeLens": back to the plain portrait. |
| 8.2–11.8 "And watch it go viral, from ten users to one million." | The camera eases back and to the side so the phone sits left of the middle with room at the right. Ten figures step in near the phone (two fives, as now); the dashed paths run out; the crowd fills. No "10" and no "1M" on the paper (comments 8, 9): the status tag says it. The path beads sit on the paper and cast shadows (comment 11). |
| 11.9–17.6 "Every time the app is about to die, we are going to unlock the exact backend tool built to save it." | "About to die": the screen goes coral and the beads stop, as now. "Unlock the exact backend tool": not a teal coin (comment 10). One of the named caps (Redis, in its brand colour) flies in on an arc and docks at the phone's side with a short link; the screen clears and the phone takes a teal pool of light (`K.healthy`); the beads run again. |
| 17.7–18.7 "Let's launch." | No trip to another phone (comment 12). Everything but the phone leaves in a wave (`K.clear`: the cap and its link, the paths, the ten, the crowd, the status tag), the phone's screen wipes from the selfie to the home screen (`next`), and the camera eases to `JOIN.view`. The take ends exactly on `JOIN` (C10). |

Views: `K.view(['phone'])` for the filter demo; `K.view(['phone'], { also: ['crowd', 'ten-a', 'ten-b'] })` for going
viral, with `rel.bleed` on the crowd if it is meant to run off the frame.

## E3. `launch@paper`, beat by beat

The take starts on `JOIN`: the same phone, the home screen, nothing else. It is staged round where the phone stands
(C10). The layout from "the brain" on is `image-1795807460625.png`: the phone at the left front, the server in the
middle, the AI model behind at the right, slots 2 and 3 to the right front. Hold your frames beside the two reference
frames (`compare.py`) and match the pieces' sizes in the frame.

### Scene 4, `friday-night` (53.8–62.0)

| Voice | What happens |
|---|---|
| 0.0–4.9 "Friday night. You build VibeLens and share the link in a group chat with ten friends." | The status tag "FRIDAY · 10 FRIENDS". Ten figures step in as a wave **in front of and beside the phone, all in view** (comment 13), in two rows a viewer can count. A dashed path runs from the phone's side to them and a bead rides it on "share the link". No "10 friends" label: the tag says it. `K.view(['phone', 'friends'])`. |
| 5.1–7.9 "To make this work, you only need three things." | The friends and the path clear. Three dashed slots draw themselves on the paper, 1 then 2 then 3, where the three pieces will stand (comment 24), while the camera eases to the panel view with the phone at the left. |

### Scene 5, `the-brain` (62.0–83.8)

| Voice | What happens |
|---|---|
| 0.0–7.5 "First, a Backend Framework: something like FastAPI in Python, Node with Express, Go, or Spring Boot." | Slot 1 fills: the server (D4) grows in its place. `K.name('l-api', 'API Server', 'server', …)` at its front edge (comment 15). On each word a logo tag floats in behind the server, in its brand colour, its name under it, the four in an arc (`K.logos`, comment 14); all gone by the next sentence's first second. The focus is the server throughout, so slots 2 and 3 must stay quiet: `stolen` checks it. |
| 7.7–9.8 "Think of this as the brain of your app." | The gear turns, the server warms and takes a nudge; the camera eases in on it (`K.push`). |
| 10.0–21.4 "When a phone taps 'Generate,' it sends an HTTP request to your backend code, which decides what to do next: validate the photo, call an AI image model, and send the result back." | **"taps Generate"**: `K.tap('phone', 'generate')`; the progress bar starts and runs until the result (comment 16; no coral halo). **"sends an HTTP request"**: a dashed path from the phone's side to the server's side (`K.link`, kind path, comment 19 by construction) draws out, and a photo tile with a teal rim (D8) rides it; "HTTP request" lies along the path once (comment 20: the tile carries no word). **"decides what to do next"**: the gear spins up. **"validate the photo"**: the tile flies up to hover over the server, tilted to the camera, its rim glowing; a check badge stamps onto its corner (`badge`; comment 27, second reference). **"call an AI image model"**: the AI model (D5, `n: 1`, `text: 'AI'`) rises at the back right with its name at its foot (comment 21); a dashed path with glowing beads runs server to model, "inference" along it (comment 22). **"send the result back"**: the beads come back, the hovering tile takes its new look (`noir`), then `K.reply`: the line redraws from the server to the phone in soft ink and the tile rides it and flies into the phone's screen, whose photo becomes the result as the progress bar completes (comment 23). |

Views: the panel view centred on the server with the phone and the model inside (`K.view(['server'], { also:
['phone', 'aimodel'] })`); a closer one on the server for "validate" that still holds the phone whole.

### Scene 6, `long-memory` (83.8–104.5)

| Voice | What happens |
|---|---|
| 0.0–4.4 "Second, a Relational Database. Let's use PostgreSQL." | The AI model, its path and the tile clear. Slot 2 fills: Postgres builds with weight (comment 25): each disc drops in turn 0.16 s apart with an overshoot and a settle, the rings slide in after their discs, the small stack pops last, the slot fades. Its name at its front edge; a PostgreSQL logo tag floats in on the word and leaves. A track from the server to Postgres draws, touching both. |
| 4.6–10.6 "Your backend code has short-term memory; if the server restarts, everything in RAM evaporates." | Shown, not labelled: three small value chips hover over the server (a user, a filter, a photo number). "Restarts": the server goes dark and comes back (`dim`), its gear whirling. "Evaporates": the chips drift up and fade, one after another. |
| 10.7–13.2 "Postgres is your app's long-term memory." | The same three chips come back and slide down into Postgres, which warms and takes a nudge. |
| 13.3–20.4 "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo someone created." | Three small tables (`table`, D9) rise above Postgres on their words, each with its header (users, filters, photos) and a few rows typing in. They replace the three text labels of the first staging. |

### Scene 7, `the-bucket` (104.5–127.4)

| Voice | What happens |
|---|---|
| 0.0–6.8 "Third, and beginners miss this constantly: Object Storage, like Amazon S-three or Cloudflare R-two." | The tables clear. Slot 3 fills: the glass cube and the pail grow side by side (`K.storage`, comment 28), one name "Object Storage" at the front. Logo tags for Amazon Web Services and Cloudflare float in on their words and leave. A track from the server to the storage draws. |
| 7.0–10.8 "You do not dump giant five-megabyte photos straight into your database." | `K.view(['server', 'pg', 'bucket'])`: the three in the middle of the frame (comment 29). A large photo card "5 MB" leaves the server along the Postgres track, on a lane that crosses nothing, reaches Postgres's side and is refused: Postgres flashes coral and the card recoils and turns coral (`blocked`). No coin laid over the card. |
| 10.9–16.7 "Databases are built for fast, searchable rows of text and numbers, not raw media files." | `K.aside('rows', 'table', …)` under the status tag (comment 30): rows type in, a teal bar runs down and stops on one (fast). On "not raw media files" a last row tries to take the photo and turns coral (`bad`). |
| 16.9–22.6 "So you drop the actual image file into object storage, and you only save its URL inside Postgres." | The card travels to the pail and drops in on an arc; the pail takes it with a nudge and its sheet rises. Then the URL, made plain (comment 31): a small teal tile "photo_url" comes out of the storage, rides the track **back to the server**, then along the server's track **into Postgres**; as it arrives the aside's table gains a row with the URL (`add`) and Postgres warms. |

### Scene 8, `stop-here` (127.4–141.6)

| Voice | What happens |
|---|---|
| 0.0–4.7 "Look at how clean this is. One server, one database, one storage bucket." | No check coins (comment 32). The aside leaves; the three pieces glide into one level row with equal gaps, their tracks straightening with them, while the camera pulls back and centres the row. On "one server", "one database", "one storage bucket" each takes a teal pool of light and a nudge (`K.healthy`). The next take begins at its own station, so nothing has to be put back. |
| 4.9–10.9 "And I want to be brutally honest with you: for ninety percent of side projects and early startups, you can stop right here." | Shown (comment 33): ten small project cards pop in a row in front, as a wave; nine light teal one after another and one stays pale; "90%" stands large beside them, once (the status tag no longer says it). They clear before the next line. |
| 11.1–13.9 "Until Monday morning, when your link hits Reddit." | The status tag changes to Monday. A Reddit tag in its orange (`K.logo`, with "12k ▲" under it, as the reference) lands beside the phone, and an orange-red crowd of dots streams from it into the phone between two dashed lines (`crowd` `kind: 'dots'`, `stream`; comment 34). The phone has not moved since the take began. Then the hop to the next station. |

### After staging the two takes

1. `node --import tsx scripts/ai-app-v2.mjs write open@paper launch@paper` (the checks run by themselves); fix until no
   hard finding is left. Every `allow` needs its reason.
2. Compare with the baseline: `scripts/compose.ts <board> open@paper launch@paper --against baseline`. Every key of
   the acceptance table (part 1, A12) must be gone.
3. The join: draw `open@paper`'s last frame and `launch@paper`'s first; they must be the same picture.
4. Contact sheets (`strip <take> 1.2`), and look at each commented moment full size against its comment and, where it
   has one, its reference.
5. Reviewers (E5), then fix what they find.
6. Close the comments (E6). Checkpoint: tell the creator the pilot is in the app.

## E4. The sweep: the other ten takes

`pirates`, `queue`, `cache`, `vector`, `scale`, `docker`, `k8s`, `cicd`, `observe`, `close` (scenes 9–47,
2:21.6–18:03). No comment was left on them; the creator expects the same rules there. Work one take at a time, in the
video's order, and finish each before the next.

For each take:

1. **Read its chapter file and its part of `docs/ai-app-million-users-v2/plan.md`**, and the creator's flow picture
   for it where there is one (`docs/ai-app-million-users-v2/refs/flow-ch02…06`): those panels stay the target for
   layout and scale.
2. **Baseline**: its block of the whole-video report made in part 1 (A12).
3. **Move it onto the kit**, rule by rule:

   | Rule | Find in the chapter file | Change to |
   |---|---|---|
   | names at the front edge | every `label(` | `K.name(…, of, …)`, or `K.word(…)` with a role; delete a label that repeats what a piece prints |
   | arrows end on sides | every `'track'` and `'path'` put by hand, local `tr()` helpers | `K.link(id, from, to, …)` |
   | logo tags | every `logo(` | `K.logo` / `K.logos` with `of`; brand colours; they leave |
   | slots | a `'block'` with a number on top standing for a piece to come | `K.slot`, `K.fill` |
   | one symbol | every `'status'` put directly (`kind: 'ok'` most of all) | `K.verified` only where something is verified; `K.healthy` for working, done, recovered; `K.refused`; alerts keep `means: 'outage'` |
   | subject central | every `fit(` and `panel(…).view(` | `K.view(ids, …)` for beats without a panel; a panel's own framing stays, checked by the measures |
   | beats | none today | `X.beat(t, ids)` at every sentence's subject |
   | motion | `show(` followed by a bare ramp; `'linear'` on `in` or `at.sc`; several of a kind entering together | `K.pop`, `K.wave`, `K.clear`, `into:` on sends |
   | response | a result sent back along a request's line | `K.reply` |
   | every sentence its picture | each `unshown` and `wordsonly` line of the report | stage an event for that sentence; `K.aside` for a claim |
   | one copy | each `twin` line | keep the thing, clear round it |
   | object storage | every `'bucket'` | `K.storage` |

4. **Write, check, fix** until no hard finding is left. Then read the soft ones and fix what is real.
5. **Sheet and reviewers** (E5).
6. **Fill in its row**:

   | Take | Scenes | Hard before | Hard after | Soft after | Allowed (with reasons) | Sentences staged anew | Left for the creator |
   |---|---|---|---|---|---|---|---|
   | pirates@paper | 9–13 | 11 | 0 | 76 | the lane under the gate's arch; two requests rolling through its opening | the JWT wristband comes up large while it is described | — |
   | queue@paper | 14–19 | 28 | 0 | 104 | — | "Check back in a moment" (the phone waits glowing, the job's card blinks); READY comes out of a worker | — |
   | cache@paper | 20–23 | 23 | 0 | 88 | — | Postgres vs Redis (each lights on its word; one request crawls to Postgres while three race to Redis); the Trending request card into the server | — |
   | vector@paper | 24–27 | 19 | 0 | 97 | the photo pile (cards lie on one another by design) | — | — |
   | scale@paper | 28–32 | 14 | 0 | 78 | the requests running into the server as it grows into the big cube | "queued", "flying" ticks and words made large | — |
   | docker@paper | 33–35 | 11 | 0 | 59 | — | — | the engineers now stand beside their laptops, not behind them |
   | k8s@paper | 36–39 | 12 | 0 | 102 | — | the GPU hall (two rows of racks) shrinks to what is needed and the back row spins up and down; "bankrupt" flashes the racks coral; the rented GPUs are the GPU's own extra slab | the hall replaces the single row of racks |
   | cicd@paper | 40–42 | 12 | 0 | 70 | — | "what takes VibeLens down next?" (the row and the phone flicker coral); "manually touching production" (the laptop flashes coral); the canary lifts and grows; "not about shipping faster" (a FASTER card struck through); "boring" (every copy glows a calm teal, a big mug) | — |
   | observe@paper | 43–45 | 13 | 0 | 83 | — | the three questions (engine-X lifts and dims, the GPU workers flash, the prism); "the final piece of the puzzle" (a tile drops in); the trace's span bar starts on "GPS tracker"; the fix goes through a pipeline where the trace stood | — |
   | close@paper | 46–47 | 13 | 0 | 62 | — | "without memorizing a single textbook chapter" (a TEXTBOOK card struck through, a teal light across the whole system); "the mindset shift" (the names leave one after another) | — |

   Also across the video (2026-11-28): kit-wide motion from the pilot's review (the camera creeps between moves,
   entrances over several frames, exits that swell first, landings with a bounce, smooth pushes); the open and launch
   re-staged on the four reviews. Whole video: 222 hard findings before, 0 after; 12 allowed, each with its reason.

   A second review round (2026-11-28: the pilot re-checked, three reviewers over the other ten takes) fixed what the
   measures can't see: the ticks used for "healthy" or "running" became teal pools under the pieces (a tick means
   verified), crashes became alerts; a V of two tracks that read as a giant check mark became the request waiting in
   front of the four copies; the first nightmare in close with photos flying out of the box; the three security words
   as three pieces that bunch and split; the cache hit and miss drawn as requests and responses between the pieces'
   sides; the myth-buster cleared down to Redis beside Postgres; the vector database beside Postgres, not behind it;
   the trace panel's "resolved" only after the fix; names moved off pieces and tracks across the video. Left as
   suggestions for the creator: a close-up on the engineer's laptop for the typo, the roadmap query struck through on
   "stop asking", the outage coins each with their own glyph, the observability chapter's ending.
   The soft findings left are listed per take in `renders/compose/<board>/<take>.json` (quiet stretches, a word on
   screen twice, small type): worth a look, none gating.

When a sentence has no picture and you stage one, keep it in the chapter's own mechanism (the creator's rule: every
chapter a new mechanism, every sentence its picture) and keep numbers plausible. Where a fix would change what the
creator's panel shows, do the smallest thing that satisfies the rule and list it under "left for the creator".

After the last take: the whole-video report (`scripts/compose.ts <board> --against baseline-all`), one contact sheet
across every scene (three moments a scene), and the joins between all twelve takes drawn and compared.

## E5. Reviewers

After each take's checks pass, as the creator's standing instruction asks:

1. A contact sheet per changed scene: a frame every 1.2–1.5 s with its time and the words said there (`strip`).
2. Four reviewer agents in parallel, each with the sheets, the scene's narration with word times, the rulebook's
   text, the take's compose report, and for the commented scenes the comment and its reference picture:
   - **Teacher**: does each sentence's picture explain it, with the sound off?
   - **Staging**: overflow, camera aim against the words, overlaps, leftovers from earlier beats, cramped edges, empty
     thirds; and whether each finding the take *allows* is really meant.
   - **Art director**: against the references and the rulebook: colour meanings, logo tags, names, slots, shadows.
   - **Motion**: pops, things arriving together, dead holds, exits without anticipation.
3. Their tiles are small. Before acting on "cut" or "unreadable", look at that frame full size or as a close-up
   (`area` on the frames route); about half of such calls have been wrong before.
4. Fix the must-fix findings, write, check, and look again at what you changed.

## E6. Closing comments and writing it down

- Mark each comment done with what was changed, in a sentence the creator can check in the app:

  ```
  PATCH http://127.0.0.1:5845/api/storyboards/i-scaled-an-ai-app-to-a-million-users-v2
  { "notes": { "change": { "<id>": { "done": { "at": <ms since epoch>, "reply": "<what changed>" } } } } }
  ```

  A comment you did not carry out is declined with the reason instead:
  `{ "declined": { "at": <ms>, "reason": "…" } }`. Re-read `sequence.notes` before finishing: new comments arrive while
  you work, and they come first.
- Update `docs/ai-app-million-users-v2/README.md`: the rulebook, the kit's new helpers, the parts changed, the measures
  and how to run them, and the two decisions overturned (logos in one ink; the bucket alone).
- Commit after each phase and each take, only your own files, to `main`.
- The report to the creator at the end, short: what was built; the before and after table; the decisions taken on
  defaults (README, D1–D8) so they can overrule any; what is left for them. No frame paths.
