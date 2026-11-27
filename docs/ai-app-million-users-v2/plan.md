# I Scaled an AI App, v2: the staging plan (all 47 scenes)

From the creator's scene-flow pictures (`refs/flow-ch02…ch06`, `refs/scene-the-experiment.png`,
`refs/scene-roadmap-wall.png`), 2026-11-27. Where a chapter has no picture (launch, docker, k8s, CI/CD, observability,
close) it is drawn in the same grammar from the object sheets.

## Grammar (every scene)

- **One sheet of paper, many pictures.** Each panel of the creator's flows is a *station*: a small isometric diagram on
  the cream grid paper, composed like its panel. Stations lie 5 m apart along the screen's right; the camera travels
  from one to the next (an eased glide of about 1.2 s, the old one sliding out left as the new one slides in). Never a
  cut. Between stations the paper is empty, so a glide reads as turning to the next picture of the storyboard.
- **Camera:** isometric (yaw 45°, pitch 35.264°, orthographic). Each station is framed by measurement (every piece
  inside with a 7% margin). While a station holds, the camera creeps closer (about 4% over the hold), so no frame is
  frozen. A beat about one piece can push in on it and pull back.
- **Colour has one meaning each:** teal = a request, healthy, allowed; coral = a bot, a fault, blocked; mustard = a note
  (the Redis sticky note). Porcelain for everything else.
- **Words on screen:** names lie on the paper in JetBrains Mono along the isometric axes, as the pictures write them
  ("PostgreSQL", "Message Queue"); a few stand up facing the camera ("SINGLE POINT OF FAILURE"). Each is typed in on the
  word that names it. A **status pill** stands at a station's top right once it holds a real value: coral for the
  problem ("STATUS · ATTACKED"), teal for the fixed state ("10K USERS · PROTECTED").
- **No chapter or panel headers** (the pictures' "CHAPTER 06 · …" and "01 · …" boxes are the storyboard's, not the
  video's).
- **Real logos** pop up on small porcelain keycaps beside the piece when the voice names a tool (FastAPI, Express,
  Go, Spring Boot, PostgreSQL, S3, Cloudflare, Google, RabbitMQ, Redis, Kafka, CloudFront, Qdrant, Pinecone, nginx,
  HAProxy, Docker, Kubernetes, AWS, Google Cloud, Azure, Railway, GitHub Actions, GitLab, Jenkins, Prometheus, Grafana,
  OpenTelemetry), and sink again once the next beat starts.
- **Users count follows the voice.** The pictures say 10K / 50K / 100K / 250K / 500K; the narration says "fifty
  thousand users" in the vector chapter and "one hundred fifty thousand" in the scaling chapter, so the counts on
  screen are 10K (pirates), 20K (queue), 35K (cache), 50K (vector), 150K (scale), 1M (observability).
- **Readable muted:** each beat has one thing moving and its value written beside it.
- **Leaving:** when the camera has left a station, its pieces stay there (out of frame). Inside a station, pieces from a
  beat more than ~10 s back that the next beat doesn't use sink away.

New parts for this: `logotile` (a keycap with a real logo), `photocard` (a thin porcelain card with a picture and its
file name), `wristband` (the JWT band lying on the paper, a stamped seal), `block` (a porcelain block with words
printed on its faces: the big "API Server" cube, the DENIED wall). Postgres gains `hot` (coral, overloaded).

## Open (scenes 1–3, 0–53.8 s), station `roadmap`

The roadmap picture: rings of porcelain keycaps with line icons round an empty middle, the search bar floating over
them, LOGIN PAGE in the middle. Seen straight on from the front at 57° (yaw 0), as the picture is; scene 3 swings the
camera round into the isometric view the rest of the video keeps.

**1 · roadmap-wall (0–22.3).**
- 0.1 "If you have ever searched": empty paper, the search bar alone in the middle, close (ortho ~520). "how to learn
  backend development" types itself with the voice (1.6–3.3); the caret blinks before it.
- 4.7 "seen a chart that looks like this": the keycap rings land from the outside in (4.7–7) while the camera pulls back
  to the whole field (ortho ~2100); the search bar now sits at the top of the frame.
- 6.8 "Fifty logos": a pill "50 TOOLS" under the search bar; 8.0 "Twenty categories": "· 20 CATEGORIES" beside it.
- 9.3–14.2 "Spring Boot, Docker, Kafka, Redis, Kubernetes, Vector Databases, Prometheus": each named tool's real logo
  pops up on a keycap among the inner ring as it is said (Qdrant for vector databases), seven in all, staying.
- 15.3 "a sinking feeling": the camera sinks closer and lower over the field (pitch 57 → 52), the rings press down a
  little.
- 21.2 "login page": LOGIN PAGE pops up in the empty middle; lines run in from the inner rings to it (21.3–22.3).

**2 · you-dont (22.3–34.8).**
- 22.5 "You don't.": the lines snap back out; LOGIN PAGE's SUBMIT button presses (it works without them).
- 24.1–29.7 "secret … roadmaps look intimidating": the camera pushes in toward the middle and the seven logo keycaps;
  the rest of the field starts to sink (fade 0 → .5).
- 30.6 "Every single one of them is a scar from a specific outage": a small coral alert marker pops beside each of the
  seven logos, one after another (32.6 "scar" the first, all by 33.9). The pills sink away.

**3 · vibelens (34.8–53.8).** The experiment picture, in the same place, isometric.
- 35.0 "So instead of memorizing": the field sinks away fully, the logos and markers with it; the camera swings round
  to the isometric view (35.0–37.4) onto the experiment station.
- 36.2 "a list of definitions": the DEFINITIONS card drops in at the left; 37.5 a coral stroke strikes it out.
- 38.5 "build a tiny weekend project": the title card THE EXPERIMENT / Weekend project to 1M users comes up top left.
- 40.4 "an AI photo filter app called VibeLens": the phone rises on its kickstand, selfie screen; its filter buttons
  light in turn (Anime, Pixel, Cyberpunk) on "photo filter app".
- 43.2 "watch it go viral, from ten users": ten little people stand by the phone (44.7 "ten").
- 45.8 "to one million": dashed paths run from the phone to the right with teal beads riding them; the big crowd oval
  fills from the middle out; the pill "10 → 1,000,000 USERS" (teal) comes up top right.
- 47.7 "about to die": the phone's screen goes coral (error), the beads stop; 49.8 "unlock the exact backend tool":
  it clears, a teal OK marker pops beside it.
- 52.6 "Let's launch": the camera glides on to the launch station (53.0–54.0).

## Launch (scenes 4–8, 53.8–141.6), station `launch`

No picture: drawn as one of the panels. Left: the phone lying flat (home screen, the seaside photo). Middle: the API
Server block (gear on top). Right: PostgreSQL (three discs) behind, object storage (the bucket) in front. Teal floor
tracks link phone → server → Postgres and server → bucket, run out as each piece arrives.

**4 · friday-night.** "Friday night" a pill "FRIDAY · 10 FRIENDS" (teal) top right; "share the link in a group chat
with ten friends": ten little people at the far left, a dashed path from the phone to them, beads riding out.
"you only need three things": three numbered porcelain tags 1 · 2 · 3 land where the server, Postgres and the bucket
will stand (each later replaced by its piece).

**5 · the-brain.** "a Backend Framework": tag 1 sinks, the API Server block grows in its place, "API Server" typed
under it. "FastAPI … Express, Go, or Spring Boot": four logo keycaps pop up beside it in turn. "brain of your app": its
gear turns (busy) and it warms. "When a phone taps Generate": the phone's screen glows; "sends an HTTP request": a teal
request tile runs the track phone → server ("HTTP request" typed along it). "validate the photo": a teal tick by the
server; "call an AI image model": a small GPU slab (AI MODEL) at the server's back right lights, a bead goes to it and
back; "send the result back": the request returns to the phone, whose picture turns to the filtered result.

**6 · long-memory.** "a Relational Database … PostgreSQL": tag 2 sinks, Postgres builds disc by disc, its logo;
"PostgreSQL" typed. "short-term memory": "RAM" printed by the server; "if the server restarts": the server dims and its
RAM label evaporates; it comes back. "Postgres is your app's long-term memory": Postgres warms. "user accounts, which
filters exist, and links to every photo": three short rows typed beside it, each on its words
(users · filters · photo_url).

**7 · the-bucket.** "Object Storage, like Amazon S-three or Cloudflare R-two": tag 3 sinks, the bucket grows, AWS and
Cloudflare logos. "You do not dump giant five-megabyte photos straight into your database": a photo card (5 MB) slides
toward Postgres and bounces off, flashing coral. "So you drop the actual image file into object storage": the card goes
into the bucket (its sheet rises: raw / photo.jpg / photo_url); "only save its URL inside Postgres": a small teal tile
"photo_url" travels to Postgres.

**8 · stop-here.** "Look at how clean this is": the camera pulls back to the whole panel. "One server, one database,
one storage bucket": each warms on its word. "for ninety percent of side projects … you can stop right here": the pill
turns to "90% OF PROJECTS · DONE" (teal). "Until Monday morning, when your link hits Reddit": the Reddit logo pops up
by the phone, a few figures come in at the frame's left edge; the camera glides on.

## Pirates (scenes 9–13): ref `flow-ch02`

**9 · two-nightmares → station `nightmares` (panel 01).** A crowd fills the top left (10K Users); dashed paths with teal
and coral beads run from it to the API Server at the right. "no lock on the door": the glass object-storage cube lower
right; "change a user ID in the URL": a lone coral figure by it, "?user_id=402" typed, then 402 struck to 403;
"downloading other people's private photos": photo cards slide from the cube to the figure, "private photo".
"a ten-line bot": a knot of coral bots lower left ("Bots"); "ten thousand times an hour": coral beads stream from them
to the server, "10K REQ/HR". "credit card is bleeding": the server turns coral and glows, "BLEEDING $" typed; pill
"STATUS · ATTACKED".

**10 · who-are-you, 11 · the-wristband → station `auth` (panel 02).** "Authentication, Authorization, and Rate
Limiting": three small pills Auth · Authz · Rate limit pop in a row at the top, then sink. "who are you?": the auth
gate rises ("WHO?" on its top), a teal floor track through it. "Oh-Auth, Continue with Google": the Google logo and a
small card "Continue with Google". "a Session Cookie, like a coat-check ticket the server looks up in a database": a
ticket tile with a bead to a small Postgres and back ("lookup"). "or a J-W-T": the teal JWT wristband drops on the
paper at the left. Scene 11: "signed with a secret stamp": the seal stamps onto it (a tick, "verified"). "flash that
wristband": a teal ball wearing the band rolls through the gate; the gate lights teal. "without checking the database":
the small Postgres dims, "no lookup" typed. A coral band hangs on the gate's peg (a forged one: refused).

**12 · allowed → station `authz` (panel 03).** Two long floor lanes, teal above and coral below, through a second gate
"ALLOWED?". "logged in as Alex": a teal card "Alex → Alex photo" runs the teal lane through the gate; "delete Jordan's
photos": a coral card "Alex → Jordan photo" runs the coral lane into a coral DENIED wall; "checks ownership": a padlock
pops by the gate.

**13 · rate-limit → station `ratelimit` (panel 04).** The crowd (10K Users) left, the bots below it, the Security Gate
(Auth · Authz · 5/hr) in the middle, the API Server right ("Allowed"). "a Rate Limiter: Free accounts get five AI
renders per hour": the 5/hr pill lights, the gauge beside the gate swings up. "The bots slam into a wall of four-twenty-
nine": the glowing 429 shield comes up lower right, coral beads bounce off it (flash per hit), teal beads pass to the
server. "Your wallet stops burning": the server cools; pill "10K USERS · PROTECTED" (teal).

## Queue (scenes 14–19): ref `flow-ch03`

**14 · frozen-screen, 15 · the-jam → station `freeze` (panel 01).** "generating a high-res stylized photo is slow …
eight to fifteen seconds": a GPU slab at the back, "8–15 s GPU". "our app is synchronous … clicks Apply Filter": a
teal bead travels into the API Server (sunk in its tray) and stops; "freezes that connection … twelve full seconds": the
phone at the left shows its progress bar crawling, "12 s" typed; the server warms. Scene 15 "fifty people": a crowd
at the left, many beads queue up at the top left; "every worker thread … jammed": the server turns coral, "THREADS
FULL · 12s GPU"; "twenty milliseconds": a bead "20ms home" heads in and stops; "times out": a coral TIMEOUT pill by it;
pill "STATUS · FROZEN".

**16–18 → station `ticket` (panel 02).** Phone standing at the left, API Server in the middle, the Message Queue tray
front right, object storage (glass box) at the back right. 16 "separate accepting work from doing work": "ACCEPT" typed
by the server, "DO" by an empty place at the right; "Message Queues and Background Workers": the queue tray rises with
its cards; RabbitMQ, Redis, Kafka logos. 17 "a busy coffee shop": a mug steams beside the server; "take your order":
a teal bead in; "hand you a ticket": a ticket tile back to the phone; "stick that ticket on a rail": a card slides into
the queue. 18 "uploads a selfie": the phone's selfie; "drops the raw photo into object storage": a raw photo tile goes
to the glass box; "pushes a tiny job ticket … User four-oh-two wants Cyberpunk Noir on photo ninety-nine": a ticket
"#402 · Cyberpunk · photo 99" runs into the queue; "replies in thirty milliseconds": the "30ms ACK" track runs back to
the phone, "Got it!" typed.

**19 · workers → stations `workers` (panel 03) then `dam` (panel 04).** "separate GPU Worker servers pull tickets off
that queue one by one": three tall GPU workers at the right, floor tracks split to them from the queue, tickets ride
along; "run the heavy AI model": their chips light; "notify the user when it is ready": a READY portrait card pops at
the top right. Glide on: "ten thousand people upload at the exact same second": the dam station's huge crowd (10,000
uploads) streams beads into the API Server and the queue, which fills; "the app never crashes": pill "ZERO CRASHES";
"absorbs the shock like a dam … workers chew through it at a steady pace": the GPU at the right takes tickets
steadily, the queue's front card leaving in time.

## Cache (scenes 20–23): ref `flow-ch04`

**20 · same-question → `storm` (panel 01).** The crowd at the left (35K Users), the small API Server, PostgreSQL at the
right. "scrolling your public Trending Creations gallery": a TRENDING card at the phone's place; "fifteen thousand
people are asking PostgreSQL the exact same question every second": beads stream from the crowd past the server to
Postgres, "SAME FEED QUERY · 15K/SEC"; "Give me the top twenty filters and the fifty most popular portraits": the query
typed by the stream; "digs through disk storage, sorts rows, joins tables": three STRESS tags stack on Postgres one per
verb; "CPU pins at ninety-nine percent": Postgres coral and glowing, "99% CPU"; "slows to a crawl": the beads slow;
pill "STATUS · DB MELTING".

**21 · redis → `redis` (panel 02).** API Server top left, the Redis board in the middle, Postgres right. "most famously
with Redis": the board rises, Redis logo; "safe, permanent storage on disk": "DISK" under Postgres; "in RAM": "RAM"
under Redis; "checks Redis first": a bead server → Redis; "a cache hit": Redis flashes teal, the bead returns along the
"1ms CACHE HIT" track; "Postgres never even wakes up": Postgres stays dim. "a cache miss": a bead to Redis flashes
coral and goes on to Postgres; "copies it into Redis with a T-T-L … sixty seconds": the yellow "60s TTL" sticky note
lands on the board; "serves the next ten thousand users from memory": a quick stream of beads hits Redis and returns.

**22 · cdn → `cdn` (panel 03).** Object storage at the back right; three CDN domes on their bases down the left,
Tokyo · Warsaw · New York, a few people by each. "a CDN … Cloudflare or CloudFront": logos; "in front of your Object
Storage": tracks run from storage to the domes; "JPEG files are cached on edge servers": photo cards ride to each dome
and stay; "Tokyo, Warsaw, or New York": each dome glows and its name types on its word; "15ms EDGE".

**23 · sticky-note → `reads` (panel 04).** Everything together: the crowd top left streams beads into the Redis board
(60s TTL), Postgres and object storage behind, two CDN nodes in front; "1ms CACHE", "15ms EDGE". "why not ditch
Postgres completely?": Postgres lifts slightly with a coral ? beside it; "RAM is volatile and expensive":
"VOLATILE" by Redis; "If Redis reboots … cached data can vanish": the sticky note fades away, the board dims; "A cache
is a sticky note on the counter": the note lands again; "never the filing cabinet": Postgres glows, "filing cabinet"
typed; pill "35K USERS · 1MS".

## Vector (scenes 24–27): ref `flow-ch05`

**24 · zero-results → `keyword` (panel 01).** "At fifty thousand users … two million stylized images": the crowd lower
left (50K Users), a stack of photo cards, "2M images". "Someone types moody rainy anime city": the search bar (lying,
turned like the picture's) types it; "Find Similar Vibes": a teal button on a photo card. "PostgreSQL completely
whiffs": a bead from the bar to Postgres; question marks stand up over the crowd. "exact matches: finding user ID
four-oh-two, or photos posted after Tuesday": two teal ticks with "id = 402" and "date > Tue" by Postgres. "terrible at
meaning … titled their rainy neon portrait Friday Night": the photo card "neon_night.jpg" by Postgres titled "Friday
Night"; "returns zero results": "0 EXACT MATCHES" coral, pill "STATUS · 0 RESULTS".

**25 · meaning-map → `prism` (panel 02).** Photo card left, the glass Embedding prism middle, the Vector Database
(hexagon) right, a teal track between. "Embeddings and Vector Databases like Quadrant, Pinecone, or P-G-vector": the
hexagon rises with three logos (Qdrant, Pinecone, PostgreSQL for pgvector). "runs it through an embedding model": the
photo slides into the prism, it glows; "its colors, lighting, brushwork, mood": four words light round the prism;
"a long list of numbers called a vector": "[0.82, -0.41, 0.95, …]" comes out on a slab ("embedding_vec"); "GPS
coordinates in a giant multi-dimensional map of meaning": the slab rides the track into the Vector Database.

**26 · nearest → `simmap` (panel 03).** Two axes drawn on the paper (Moody / Neon, Warm / Pastel), "similarity space".
"Photos with a similar aesthetic land right next to each other": pins rise; "Rainy neon Tokyo shots cluster in one
neighborhood": the teal group lights, its axis name typed; "pastel watercolors cluster in another": the coral group;
"we convert their search phrase into coordinates": the teal query crystal comes, "moody rainy city" over it; "Which
twenty images are geographically closest": lines run to the nearest; "pulls back the exact aesthetic": they glow.

**27 · beside-postgres → `topk` (panel 04).** The crowd top left → the API Server → a strip of three result photos →
"Top-K IDs" → Vector DB → Postgres Metadata → "Matches with image data" → the phone at the lower left. "A Vector
Database does not replace Postgres": the two stand side by side; "who owns the photo, how many likes it has, whether
it's public": three rows typed by Postgres (owner · likes · public); "a specialized search engine sitting beside it":
a bead runs the loop (server → vector DB → Postgres → photos → phone), the strip's photos light; pill
"50K USERS · TOP-K MATCH".

## Scale (scenes 28–32): ref `flow-ch06`

**28 · freezes-again, 29 · one-box → `ceiling` (panel 01).** "Our database is cached. Our heavy AI jobs are queued.
Our semantic search is flying": three small teal OK markers with cache · queue · search pop at the top and sink.
"at one hundred fifty thousand users, the app freezes again": the crowd surrounds the big API Server cube (150K Users);
"all one hundred fifty thousand phones are still talking to one API server": dashed paths from all sides converge on
it, beads riding. "checking J-W-Ts, reading from Redis, pushing tickets to the queue": three small words circle it;
"maxes out a single machine's CPU": "99% CPU" on its top, it glows coral; pill "STATUS · MAXED OUT". 29 "vertical
scaling … more cores and more RAM": the cube grows; "buys you a week": "+1 WEEK"; "the largest machine you can afford":
it stops growing against a dashed ceiling line; "if that single machine dies, your entire app goes dark": it dims,
the alert marker, "SINGLE POINT OF FAILURE" stands up beside it.

**30 · four-copies → `replicas` (panel 02), then `balancer` (panels 03–04).** "horizontal scaling … four identical
copies": cubes 1–4 rise one by one along the track's branches, "STATELESS · CLONEABLE"; "which of the four servers gets
the request?": a bead "vibelens.app" stops at the fork with a "?". Glide on: "Reverse Proxy and Load Balancer": the LB
cube (padlock) lands on its plate, "LB"; nginx and HAProxy logos; "the very front door": the crowds' tracks run into it.
**31 · front-door.** "Every request hits the load balancer first": beads into the LB; "SSL encryption for HTTPS": the
padlock locks, "SSL"; "blocks malformed traffic": a coral bead bounces off; "checks which backend servers are healthy":
an OK marker on each replica; "deals requests out evenly like a card dealer": beads go to 1, 2, 3, 4 in turn;
"If server three crashes": replica 3 turns coral with a fail marker, "OFFLINE"; "stops sending it traffic instantly":
its track fades, the beads go to the other three; "users never even notice": "ZERO DROPPED TRAFFIC", pill
"150K USERS · ZERO DOWNTIME".

**32 · the-line → `line`.** "we just crossed an invisible line": a long coral dashed line draws across the paper; on
its near side small copies of the traffic tools sit in a row (server, Postgres, bucket, queue, Redis, CDN, vector DB,
LB). "every single tool we added existed to handle traffic and data": they light in a ripple, "TRAFFIC & DATA". "The
next four tools": four empty dashed keycap places beyond the line, "?"; "humans are about to start breaking your
system": three little people stand beyond the line, "PEOPLE".

## Docker (scenes 33–35)

**33 · my-machine → `machine`.** "you hire three more engineers": the three laptops (mac, win, linux) open in a row
at the left; "it works on my machine": "works on my machine" typed over them. "macOS with Python three point twelve":
the mac shows a tick, "Python 3.12"; "Another runs Windows": the win laptop; "production API servers run Ubuntu
Linux": two API Servers at the right with "Ubuntu"; "AI workers need a razor-specific version … GPU drivers": the GPU
worker with "CUDA 12.4". "configuring dependencies by hand turns into a minefield": crosses pop on the screens and the
servers in turn, coral.

**34 · containers → `shipping`.** "loading a cargo ship meant hand-packing loose crates, barrels, and sacks": a long
porcelain deck with odd shapes (cubes, drums, balls) jumbled on it. "Containers changed global trade": the jumble
sinks; containers drop onto the deck in a neat row; "every box fit every ship and every truck": one more container
slides from the deck onto a smaller truck block.

**35 · one-image → `image`.** "a Dockerfile": a paper card "Dockerfile" with three lines; "your code, the exact language
runtime, and every picky system library": three tiles (code · runtime · libs) slide into the container; "one sealed,
immutable package called an image": its doors close, "image" typed; Docker logo. "runs on your laptop in Warsaw …
server one, server four, and every GPU worker in the cloud": copies of the container go to a laptop, two servers and a
GPU worker, a tick by each on its word.

## Kubernetes (scenes 36–39)

**36 · three-am → `spike`.** "Three-fourteen in the morning": "3:14 AM" stands up, the paper darkens a little (night);
"A massive creator posts their VibeLens portrait to ten million followers": the portrait phone and a huge crowd;
"traffic multiplies tenfold": beads flood in; "Two of your API containers run out of memory and crash": two of four
containers turn coral with crosses; "fifty thousand AI image jobs pile up": the queue fills, "50,000 jobs";
"waiting twenty minutes": pill "STATUS · 20 MIN WAIT".

**37 · cant-leave-on → `gpus`.** "a hundred expensive GPU servers running twenty-four hours a day": rows of GPU slabs,
"100 GPUs · 24/7", "$" ticking; "bankrupt by Thursday": coral. "automatically heal crashed containers": the crossed ones
turn teal; "spin up dozens of extra API and GPU workers when the queue spikes": more rise; "shut them back down at six
AM": they sink. "Container Orchestration … Kubernetes, running on a Cloud Provider like AWS, Google Cloud, or Azure":
the Kubernetes tower lands, its logo, then the three cloud logos.

**38 · port-captain → `captain`.** The cloud platform tray ("CLOUD"): "the ocean of rentable hardware: CPUs, GPUs,
storage, and networking": its blocks rise as named; "pay for by the second": "$ / second". "Kubernetes is the
automated port captain": the tower on the tray, its wheel turning. "a rulebook": a card with three rules typed as said
("min 4 API", "CPU > 70% → more", "queue > 500 → GPU"); containers rise and fall with each rule.

**39 · reality-check → `managed`.** "most small teams … do not actually need raw Kubernetes": the tower greys a little.
"Cloud Run, E-C-S, or Railway": three logo keycaps on a small tray, "auto-scaling containers". "dozens of services,
custom GPU workloads, and massive traffic swings, like right now": the tower lights again with many containers round it.

## CI/CD (scenes 40–42)

**40 · the-typo → `typo`.** "Not hackers. Not traffic. A typo.": "a typo" typed coral. "Friday at four fifty-five PM":
pill "FRI 4:55 PM"; "a tired engineer tweaks a prompt template": a laptop with a mug; "manually builds a Docker image
on their laptop": a container appears by it; "skips a test": a test card struck out; "pushes it straight to
production": the container slides to the row of production containers; "Every single container restarts with broken
code": they all flash coral; "VibeLens goes completely dark": they dim, the phone's screen errors.

**41 · assembly-line, 42 · canary → `belt`.** The pipeline (git sign, Build · Test · Canary). "C-I C-D Pipelines …
GitHub Actions, GitLab C-I, or Jenkins": logos; "every time an engineer pushes code to Git": the sign lights; "runs
your test suite, checks code quality, and builds a clean Docker image": Build passes, a container comes off it; "If a
single test fails, the belt stops cold": Test breaks (coral cross), the belt stops. 42 "If everything passes": Test
passes; "updates just one container first, sends five percent of real users to it": one of four containers at the
rail's end turns teal, "5%" on its track; "If errors spike … rolls back": it flashes coral and returns; "making Friday
afternoon deploys completely boring": the mug, pill "FRIDAY DEPLOY · BORING".

## Observability (scenes 43–45)

**43 · all-green → `green`.** "you hit one million users": pill "1M USERS"; "Every server shows green": OK markers on
every piece of a compact system (LB, servers, queue, GPU, vector DB); "Twitter is filling up with complaints": the X
logo and two little cards "blank screen"; "Did engine-X drop the request? Did the GPU worker time out? Did the
embedding model crash?": a coral ? stands over each as named; "flying a passenger jet through fog with no
instruments": the pieces fade into a pale haze (they sink, ghosted).

**44 · three-pillars → `pillars`.** The three slabs: Metrics, Logs, Traces. "Prometheus, Grafana, and OpenTelemetry":
logos. "Metrics … dashboard gauges: requests per second, error percentages, GPU queue depth, and memory usage": the
metrics chart draws, four small labels; "your phone buzzes the second error rates cross one percent": the phone glows
coral, "ERRORS > 1%". "Logs are the black-box flight recorder": the logs slab scrolls, its coral row lights.

**45 · the-trace → `trace`.** "Distributed Traces": the traces slab; "from engine-X, to API server four, to the message
queue, to GPU worker twelve, to the Vector Database": five hops in a row (LB, server 4, queue, GPU 12, vector DB), a
bead travelling them, each hop's time typed; "your trace lights up in red: a third-party image resize library is
choking specifically on iPhone H-E-I-C files": the GPU hop turns coral, "resize · HEIC" typed; "push a fix through your
C-I C-D pipeline": a small pipeline passes; "watch the Grafana error line drop back to zero": the metrics slab;
"pour yourself a coffee": the mug steams.

## Close (scenes 46–47)

**46 · whole-picture → `whole`.** "Zoom all the way out": the camera pulls far back onto an empty patch; "you just
built the entire modern backend ecosystem": the whole architecture assembles as one diagram, each piece landing on its
name: Frameworks (API servers) · Relational Databases (Postgres) · Object Storage · Auth and Rate Limiting (the gate) ·
Message Queues · Redis Caching · CDNs · Embeddings and Vector Databases · Reverse Proxies (LB) · Docker (containers) ·
Kubernetes · Cloud Infrastructure (the tray under it all) · C-I C-D (pipeline) · Observability (the three slabs),
tracks linking them as they arrive; the phone and crowd at the front.

**47 · back-to-one → `back`.** "The next time you open a backend roadmap": the keycap rings land round the empty
middle again, the search bar above; "How do I learn all fifty of these?": typed in the bar, then struck. "What problem
breaks without this tool?" and "Do I actually have that problem yet?": two standing pills, teal, in the middle where
LOGIN PAGE was.

## Version 2 (after the four reviews, renders/ai-app-v2/reviews/plan/merged.md)

Taken from the merge (item numbers):
- **Finale (1):** at "Zoom all the way out" the camera pulls back from the trace station and glides to the `whole`
  station, where the complete architecture rises in a quick ripple during the glide, so "look at what is on the
  screen" and "you just built" show it whole; each tool then lights (and its name types) on its word; tracks drawn in
  one pass at the end; held whole with a slow creep. 47: the keycap rings return round it; the two questions are two
  large teal pills in a clear middle.
- **Payoffs on their setup words (2, 3):** every timing in the merge's items 2–3 is used as given; glides 1.0 s,
  never while a payoff is under 1 s old, the next station's first piece rising as the camera arrives. Nothing menacing
  on "intimidating" (denied).
- **At most four named pieces in frame (4):** a beat's subject largest and central; what the next beat doesn't use
  sinks as it starts. Scene 19 is one station (queue centre, three workers right, the 10,000 uploads a bead flood from
  the left edge). Scene 9: the ID-swap first and sunk before the bots. 32: ink line, "TRAFFIC & DATA" and "PEOPLE",
  four tools as keycaps, one dashed card "4 tools ?". 34: the jumble sinks before the first container; a container is
  lifted onto the truck for "cranes didn't care".
- **One identity per object (5):** object storage is the bucket everywhere ("Object Storage" typed at its first sight
  in each station); the API Server is the pillow block until 29, where on "more cores and more RAM" it grows into the
  cube; replicas are cubes with digits; the phone always stands on its kickstand; the pirates' gates are one gate
  piece (WHO? → ALLOWED?), and the security gate's Auth · Authz pills light first ("right beside that bouncer").
  "image" on the sealed package, "container" on each running copy.
- **Colour (6):** logos printed in one ink (real shapes, no brand colours); dim means idle only; dead replicas coral
  with a fail coin; mustard also means waiting (queued beads); the scene 32 line is ink; scene 26's clusters: the
  neon group teal, the pastel group porcelain, no axis names; no night tint in 36 (a standing "3:14 AM" instead).
- **Legibility (7):** no THE EXPERIMENT card (a heading in a reference is not a request). Status pills are held to the
  frame's top right at one size (cap ≥ 30 px at 1080p), cross-fading on change. Labels' caps ≥ 26 px at 1080p.
- **Words (8):** no "20 CATEGORIES"; only spoken user counts (10 friends, 50K, 150K, 1M); "4 identical copies" for
  "stateless · cloneable"; one of ZERO DROPPED TRAFFIC / ZERO DOWNTIME; "moody rainy anime city" verbatim; clusters
  named "rainy neon Tokyo" and "pastel watercolours", with "similar = close".
- **Sticky note (9):** it is the cached copy: it lands on the miss with "60s" on it; 23 uses the same note; the note
  never becomes Postgres. 21: the Redis board largest and central.
- **Scene 7 (10):** the 5 MB card stops short of Postgres (never enters it): "text & numbers" by Postgres, a small
  coral no-mark, then it goes to the bucket.
- **Pipeline (11):** Test, Build, Deploy; CI bracket over the first two, CD over the last; a failed test stops the
  belt before any image exists. 44–45: slabs enter on their words; Traces arrives on 45's first word.
- **Metaphors (12):** "cashier" and "rail" typed on the server and the queue; ship deck and truck named; the cloud tray
  "rentable hardware" with CPU / GPU / STORAGE / NETWORK typed one at a time; "port captain" on the tower; the "$"
  is a small typed counter that stops; two crossed containers heal in 37.
