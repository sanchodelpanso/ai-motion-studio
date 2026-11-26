# Scenes 20–23 · the cache chapter: staging plan v1 (2026-11-26)

Take `cache@desk`, take seconds 0–113.9 (0 = 326.05 s in the video). It starts on queue@desk's last frame: a
three-quarter view (yaw −22, pitch 40, 2.4 m) of API SERVER (x 440, z 55), the MESSAGE QUEUE belt (x 885) with six
mustard tickets left on it, two GPU WORKERS at its end (x 1330), POSTGRESQL (x 640, z 430) and OBJECT STORAGE
(x 940, z 430) on the front row; off the frame's left: the gate and the phone (x −260). Pen "Absorbs the spike!" and
"Worker 1 / Worker 2"; the note USERS 10,000 / QUEUE 9,640 jobs / HEALTHY.

**The creator's pictures:** no sheet for this chapter. The final map
(docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png) fixes Redis: on the front row left of
Postgres, a white clay tray holding mustard sticky cards with writing, its name by hand under its pencil square. The
style frames' Stage 4 note (style-rules.md §7): "REDIS CACHE" on a sage swatch, a small taped sticky note "TTL: 60s",
a red strike-through on "DB CPU: 99%".

## The desk (world mm; +x right, +z toward the viewer)

Nothing that stands moves. New pieces:

- **REDIS**: a white clay tray (150 × 26 × 130) with a pad of mustard sticky notes on it, on its own pencil square at
  x 450, z 430 (front row, left of Postgres), its name printed under it. Single sticky notes (mustard paper, 70 × 70,
  a line of handwriting) are laid on the pad and lifted off it.
- **CDN**: a low concrete-grey clay puck with a raised globe (150 across, 44 high) in front of OBJECT STORAGE at
  x 940, z 690, its name printed under it; a paper world map (560 × 300, pencil continents) at its right with three
  pins.
- The status note: USERS; a second row DB CPU (%); STATUS.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 20** | | | |
| 0–3.4 | "Fixing one bottleneck almost always reveals the next one." | The last tickets ride into the workers and the belt runs empty; "Absorbs the spike!" and "Worker 1 / Worker 2" are rubbed out; the note's QUEUE falls to 0. The camera starts travelling left along the row. | The queue problem is closed. |
| 3.7–13.3 | "Because users now wait ten seconds for their AI portrait to finish, they spend those ten seconds scrolling your public "Trending Creations" gallery." | The camera arrives on the phone and the gate. The phone shows "Generating… check back in a moment", then on "scrolling" a gallery slides up over it: the title TRENDING CREATIONS and a grid of small styled portraits that scrolls by itself. The note's USERS rolls to 15,000. | What the waiting user does. |
| 13.7–24.2 | "Suddenly, fifteen thousand people are asking PostgreSQL the exact same question every second: "Give me the top twenty filters and the fifty most popular portraits."" | The camera moves to hold the server, Postgres and storage (the phone and gate out of frame at the left). On "asking" identical small paper slips leave the server one after another and slide down the paper to Postgres, each typed SELECT … LIMIT 50; they keep coming faster. On "Give me" a paper callout lands above the stream and types the question in two lines: top 20 filters / top 50 portraits; a pen note "the same question" with an arrow to the stream. The note's second row becomes DB CPU and climbs from 30%. | One query, repeated by everyone. |
| 24.5–31.7 | "Every single time, Postgres digs through disk storage, sorts rows, joins tables, and hands back the exact same answer." | The camera pushes a little toward Postgres. Its three discs lift apart ("digs"), a small paper table beside it re-orders its rows ("sorts"), a second table slides against it ("joins"); the discs close and an answer card comes out toward the server: TOP 20 · TOP 50. Then the same again, quicker, and a third time: three identical answer cards fan on the paper. | The same work for the same answer, every time. |
| 32.1–37.6 | "Your database CPU pins at ninety-nine percent, and everything slows to a crawl." | The note's DB CPU hits 99% in red; status red, CRAWLING. Two red marker rings are drawn round Postgres, one after the other. The slips slow down and bunch up before Postgres. | The database is the new bottleneck. |
| **Scene 21** | | | |
| 37.7–41.0 | "This is why Caching exists, most famously with Redis." | The answer cards, tables and callout slide off. On "Redis" the white tray with its pad lands on a pencil square left of Postgres (thud, hop); its real logo card lands beside it; REDIS printed under the square, and pen "cache" on a sage marker swatch. | The new piece, named. |
| 41.3–50.9 | "Unlike Postgres, which prioritizes safe, permanent storage on disk, Redis keeps data directly in RAM: memory that is orders of magnitude faster." | Two paper tags land, one under each piece's name: DISK · safe, permanent · 5 ms under Postgres (on "disk"); RAM · 0.05 ms under Redis (on "RAM"). On "faster" a pen "100x faster" with an arrow to the RAM tag. | Why one is fast and the other safe. |
| 51.3–55.9 | "Now, when a request asks for the Trending Gallery, the backend checks Redis first." | The tags go. A slip leaves the server and, on "Redis first", goes to the tray, not to Postgres; a pen "1. ask Redis" with an arrow along its path. | The new order of asking. |
| 56.2–62.9 | "If the data is there, a cache hit, Redis hands it back in under a millisecond, and Postgres never even wakes up." | A sticky note lies on the pad: "top 20 · top 50". On "hit" it hops and a pale answer card flies straight back to the server; a sage strip lands: CACHE HIT · 0.3 ms. Postgres stays still and its clay goes a shade dull (asleep), a pen "zzz" over it on "never even wakes up". | A hit never touches the database. |
| 63.3–74.4 | "If it isn't there, a cache miss, the backend fetches it from Postgres once, copies it into Redis with a TTL, a "time to live" expiration timer of, say, sixty seconds," | The sticky note is lifted away; the pad is bare. A new slip reaches the tray, stops; a grey strip: CACHE MISS. On "fetches" a dashed line continues from the tray to Postgres, which wakes (its colour back, a hop), the answer card comes out to the server ("once": a pen "1x"); on "copies" a twin of the answer flies to the pad and becomes a sticky note; on "TTL" a small taped paper timer beside the tray: TTL 60 s, counting down 60, 59, 58. | The miss path, and the copy that makes the next hit. |
| 74.6–78.2 | "and serves the next ten thousand users from memory." | Slips pour from the server to the tray and bounce straight back as pale answers; a count card under the tray runs up: FROM MEMORY 10,000. The note's DB CPU falls to 8% in plain ink; status sage, HEALTHY; Postgres rests. | The database is spared. |
| **Scene 22** | | | |
| 78.3–85.8 | "At the same time, you put a CDN, a Content Delivery Network like Cloudflare or CloudFront, in front of your Object Storage," | The cache pieces' cards clear. The camera travels right and forward to OBJECT STORAGE. On "CDN" the grey puck with its globe lands in front of the cup; CDN printed under it; pen "Content Delivery Network" with an arrow; logo cards Cloudflare and Amazon CloudFront land on their names. A dashed pencil line joins the cup and the puck. | A second kind of cache, for files. |
| 86.0–95.0 | "so the actual JPEG files are cached on edge servers physically close to your users in Tokyo, Warsaw, or New York." | A paper world map slides in at the puck's right. On "JPEG" a small photo print leaves the cup, passes the puck and on "edge servers" three copies land on the map as pins drop on Tokyo, Warsaw, New York (each on its name). A strip under the map: 180 ms → 20 ms. | Copies near the users. |
| **Scene 23** | | | |
| 95.1–102.9 | "One quick myth-buster before we move on: beginners often ask, "If Redis is so fast, why not ditch Postgres completely?"" | The map, cards and line slide off; the camera returns to Redis and Postgres. On "why not" a pen "Redis only?" with a question mark between them. (Nothing is crossed out: it is a question.) | The tempting shortcut. |
| 103.3–105.6 | "Because RAM is volatile and expensive." | Two paper price tags land: RAM $3 / GB under Redis, DISK $0.08 / GB under Postgres. | The cost. |
| 105.9–109.9 | "If Redis reboots or runs out of memory, cached data can vanish." | On "reboots" the tray gives a start and its sticky note is blown off the desk; the pad is bare; a pen "gone" with an arrow to the bare pad. Postgres does not move; a small paper table stands by it, all rows there. | The volatility. |
| 110.3–113.9 | "A cache is a sticky note on the counter, never the filing cabinet." | A fresh sticky note lands on the pad; pen "sticky note" with an arrow to the tray, pen "filing cabinet" with an arrow to Postgres; "Redis only?" is rubbed out. The note's USERS rolls to 50,000. | Both stay, each for its job. |

## Notes for the reviewers

- No headings, no people, no hands; pen notes two to four words with an arrow; printed names under squares.
- Numbers are illustrative (5 ms disk, 0.05 ms RAM, 0.3 ms hit).
- The camera never shows a neighbour piece cut: views are chosen between the gate (ends x 270) and the workers
  (begin x 1250).
