# Episode 1 · Backend · script v3 (a full guide)

Draft 2026-12-04, after the creator's review of the 3D cut: *"Extremely bad quality of both visuals and explanation connection, feels just bunch of animated slides in broken 3d … I want this video be full guide on more or less industry standards in BE, so once I watch I more or less understand what it would require from me to know high level to become BE SWE."* Longer is fine. The look moves to 2D after this script is agreed, so the pictures below say **what is on screen and what happens to it**, never a material or a style.

v2 ([plan.md](plan.md)) stays as it was; the board `uth-1-backend` still carries v2's narration and voice. Nothing here is voiced or drawn.

## Why v2 didn't connect

1. **It showed metaphors, not the things.** A door, a gate, a box with four lamps, a light store, a heavy table, a tray. In 3D they became labelled slabs, and nothing on screen was what an engineer actually looks at: no request, almost no code, SQL only at the very end. The viewer saw props, and had to translate them back.
2. **It was a puzzle, not a guide.** Half its time went to one bug. Whole areas a backend engineer works in every day were missing or squeezed into fifty seconds: API design, tables and SQL, indexes, migrations, passwords and sign-in with Google, security, tests, git and CI, logs, metrics and traces.
3. **No map.** Every scene built its own set, so the viewer never saw where the new piece sits next to the last one, or how much of the whole they had seen.
4. **No takeaway.** It never said what to learn, or in what order, which is exactly what this viewer came for.

## What v3 does instead

- **Promise:** after watching, the viewer can name every part a backend engineer works with, say what breaks without it, and knows the order to learn them in.
- **Real artifacts on screen, large:** the HTTP request, the JSON, the handler's code, the SQL, the JWT, the log line, the trace. A sentence about a thing shows that thing. The street and the riders are where we come back to see what a failure *feels like*.
- **One map that grows** (the only diagram in the video). Left: the rider's phone. Middle: the company's side, empty at first with dashed outlines of what is coming. Right: the outside world (payment company, Google sign-in, push). Each chapter puts its part into its place on the map, with a small tag of what to learn: `HTTP`, `API`, `CODE`, `SQL`, `AUTH`, `SECURITY`, `CACHE`, `QUEUE`, `TRANSACTIONS`, `SCALE`, `TESTS`, `SHIP`, `OBSERVE`. At the end the tags leave the map and become the learning order.
- **A refrain:** each chapter ends with *"On the list: …"*, so the guide is audible as well as visible.
- **The story stays as the spine:** two riders, one car, Flexcoin, and the twist that the one who tapped first doesn't get the car. It is now one chapter of thirteen, its climax, instead of the whole video.
- **Code on screen is Python (FastAPI) and SQL (PostgreSQL)**, the easiest to read for someone who has not picked a language. Every snippet is valid for the named tool.

## Structure

At 156 words a minute (the narrator's measured pace with pauses), 2,578 words come to about **16.5 minutes**. Not padded or cut toward a length.

| # | Chapter | Starts | What it adds to the map | On the list |
|---|---|---|---|---|
| 0 | Two taps, one car | 0:00 | the empty map, outlines only | |
| 1 | The request | 0:36 | the line from phone to server | HTTP, DNS, HTTPS |
| 2 | The API | 1:28 | the server's endpoints | REST, OpenAPI, versions |
| 3 | The code | 2:30 | the handler inside the server | one language, one framework, layers |
| 4 | The database | 3:35 | Postgres, object storage | SQL, tables, indexes, migrations |
| 5 | Who are you | 5:07 | sign-in, tokens, Google on the right | authentication, authorization, OAuth |
| 6 | Never trust input | 6:17 | the front door (reverse proxy), a vault | OWASP Top Ten, validation, secrets, rate limits |
| 7 | Fast answers | 7:02 | Redis | caching, expiry |
| 8 | Nobody waits | 8:26 | the queue, workers, the payment company | queues, webhooks, retries, idempotency, timeouts |
| 9 | Who gets the car | 9:58 | the lock on one row | transactions, locks, concurrency |
| 10 | More than one server | 12:01 | load balancer, copies, a replica | stateless design, replicas, when to split |
| 11 | Proving it works | 13:07 | a test bench beside the map | unit and integration tests |
| 12 | Shipping it | 13:42 | the pipeline into the cloud | git, CI/CD, Docker, cloud, Kubernetes |
| 13 | Watching it | 14:46 | the wall of signals | logs, metrics, traces, alerts |
| 14 | The whole map | 15:31 | everything lit | the order to learn it in |

(Start times from word counts; they move once voiced. The last chapter ends at about 16:32.)

**The first thirty seconds** carry the title's picture (two riders, one car, both promised it) by 0:07, Flexcoin at 0:13, the map's outline at 0:19, and the promise of a full guide by 0:34.

**Planted and paid off:** both phones say 714 (0 → 9, as it would be without the lock; the opening rewinds before chapter 1) · Flexcoin (0 → 9) · "a thousand riders read the same car and are all told free" (7 → 9) · `Idempotency-Key` for payments (8) is the same idea as one rider tapping twice · the square rider taps first (0 → 9) · the layers of the code (3 → 11, tests) · eight copies at 17:58, ninety-six at 17:59 (10 → 12) · the slow payment (8 → 13, it is the long bar in the trace) · the map's outlines (0 → 14).

## Numbers, locked

Illustrative except Flexcoin's. They agree with the [series' clock](../series-plan.md#locked-numbers).

| What | Number |
|---|---|
| The taps | 7103 (square) 17:59:30.000 · 4821 (round) 17:59:30.012 |
| City | 50,000 cars |
| Positions | 50,000 every 3 s = about 16,667 writes a second · Postgres CPU 98% with them, 14% without |
| Nearest free cars | 714 at 1,100 m · 809 at 1,500 m · about 1 ms |
| Rides table | 200 million rows · rider's history 18 s without an index, 0.3 ms with |
| The answer | 202 in 28 ms · 4821 told at 17:59:31.4: car 714, 3 min · 7103 gets 809 |
| The ride | 9042 · €18.50 · the card hold 300 ms on a good evening, 3.8 s on a bad one |
| Inside the building | 3,000 taps a second × 0.4 s = 1,200 · × 4.0 s = 12,000 · with the queue × 0.028 s = 84 |
| Copies | 8 at 17:58:00, 96 at 17:59:00 · new versions to 5% first |
| Flexcoin | 2 March 2014 · 896 bitcoins · "thousands of simultaneous requests" |
| Hosts | `api.rides.example` · `198.51.100.42` (both reserved for documentation) |

## Narration and pictures

*Italics* name the word a picture lands on. Backticks are what is written on screen. Numbers are said in words.

### 0 · Two taps, one car · 0:00–0:36

| Line | Words | Picture |
|---|---|---|
| c0001 | A wet Friday, just before six. Two strangers on one corner ask for a ride, twelve milliseconds apart. | *Friday:* the corner in the rain, two rider markers on it, a square one `7103` and a round one `4821`; far down the street one car, roof light on. *twelve:* a phone beside each; the square one's button sinks, then the round one's. `12 ms` between them. |
| c0002 | Both phones say the same thing: car seven-fourteen, three minutes away. There is one car seven-fourteen. | *same:* the same card on both phones, `714 · 3 MIN`. *one:* a line from each phone down the street; both end on the same car door. |
| c0003 | In twenty fourteen, the same mistake emptied a bitcoin bank called Flexcoin, and closed it. | *Flexcoin:* the bank's real statement, the words "thousands of simultaneous requests" highlighted; `896 BTC`; `2 MARCH 2014`. |
| c0004 | Stopping it is a backend engineer's job. So is everything else between that tap and that car. | *everything:* the street lifts away; below it, the map: the phone on the left, an empty middle of dashed outlines, the outside world on the right. Each outline flickers once with its tag, `HTTP` to `OBSERVE`. |
| c0005 | So rewind to the tap, and follow it: every part a backend engineer works with, why each one exists, and at the end, what to learn first. | *rewind:* back on the corner both cards close, the lines pull back into the phones, the buttons stand up again: `17:59:30`. *follow:* the round rider's button sinks, alone. |

### 1 · The request · 0:36–1:28

| Line | Words | Picture |
|---|---|---|
| c0101 | Everything you see in the app lives on the phone. That's the frontend. Everything it knows lives on the company's computers. That's the backend. | *phone:* the phone, large: a map, a car, a button. *computers:* the map; the middle's first outline fills: one plain box, `server`. |
| c0102 | First, the phone needs to find them. It asks for a name, and gets back an address. That's DNS. | *name:* `api.rides.example` → `198.51.100.42`, the arrow drawing itself. |
| c0103 | Then it opens an encrypted connection, so nobody on the same wifi can read what's inside. That's the S in HTTPS. | *encrypted:* the line from phone to server closes into a sealed pipe; a café's open wifi beside it sees only noise. |
| c0104 | And then it sends a few hundred bytes of plain text. This is the whole request. | *text:* the real request, large, written line by line: `POST /v1/rides HTTP/1.1` · `Host: api.rides.example` · `Authorization: Bearer eyJhbGciOi…` · `Content-Type: application/json` · a blank line · `{"pickup": [52.517, 13.389], "payment": "card_42"}` |
| c0105 | A verb, an address, some headers, and a body in JSON. Every request a backend handles has this shape. | *verb:* `POST` lights; *address:* `/v1/rides`; *headers:* the two header lines; *body:* the JSON. |
| c0106 | And every answer starts with a number. Two hundreds mean it worked, four hundreds mean the request was wrong, five hundreds mean the server was. | *number:* the reply, `HTTP/1.1 202 Accepted`. *Two:* a strip of three bands fills under it: `2xx` · `4xx` · `5xx`, with `200 OK`, `404 Not Found`, `500 Internal Server Error` as one example each. |
| c0107 | On the list: how the web really talks. HTTP, DNS and HTTPS. | *list:* on the map, the line from phone to server gets its tag, `HTTP`. |

### 2 · The API · 1:28–2:30

| Line | Words | Picture |
|---|---|---|
| c0201 | The phone can only ask for what the backend offers. That menu is the API. | *menu:* the server's face toward the phone opens into a column of slots. |
| c0202 | For a ride app: start a ride, look at it, cancel it, pay for it, rate the driver. In the REST style, each is a verb on a noun. | *start:* the list writes itself, one line per word: `POST /v1/rides` · `GET /v1/rides/9042` · `DELETE /v1/rides/9042` · `POST /v1/rides/9042/payment` · `POST /v1/rides/9042/rating`. *verb:* the verbs light as a column; *noun:* `rides`, in every line. |
| c0203 | The list is written down as a contract, usually in OpenAPI, so the app team and the backend team can build at the same time without guessing. | *contract:* a page of OpenAPI between two desks, `paths: /v1/rides: post: …`; each desk builds against the same page. |
| c0204 | That v-one is there for a reason. Millions of phones still run last year's app. You never change what they call; you add a v-two beside it. | *v-one:* `/v1` lights in every line. *Millions:* a crowd of phones, old ones calling `/v1`, new ones `/v2`; both slots stay open. |
| c0205 | Some APIs use GraphQL instead, where the app asks for exactly the fields it wants. Inside the company, services often call each other with gRPC, which is faster. | *GraphQL:* a query `{ ride(id: 9042) { car eta } }` and its two-field answer. *gRPC:* between two boxes in the middle of the map, a short line with a compact message on it. |
| c0206 | And when the backend has news first, the car is two minutes away, it pushes it: over a WebSocket, or as a push notification. | *pushes:* an arrow, for once, from server to phone: `714 · 2 MIN` lands on the lock screen. |
| c0207 | On the list: API design. Resources, status codes, a written contract, versions. | *list:* the slots get their tag, `API`. |

### 3 · The code · 2:30–3:35

| Line | Words | Picture |
|---|---|---|
| c0301 | Behind every endpoint is a function. This is the one that starts a ride. | *function:* the map zooms into the server box; inside it, real code, large: |
| | | `@app.post("/v1/rides", status_code=202)` · `async def start_ride(body: RideIn, rider: Rider = Depends(signed_in)):` · `    if await rides.active_for(rider.id):` · `        raise HTTPException(409, "You already have a ride")` · `    ride = await rides.create(rider.id, body.pickup)` · `    await queue.publish("match", ride.id)` · `    return {"id": ride.id, "status": "matching"}` |
| c0302 | Almost every handler does the same four things. Check the input and reject what's wrong. Apply the rules. Load or save data. Answer. | *input:* `body: RideIn` lights (the type that rejects a missing pickup with `422`). *rules:* the `if` and `raise`. *save:* `rides.create`. *Answer:* `return`. |
| c0303 | The rules are what the company actually cares about. One active ride per rider. No ride without a way to pay. That's business logic, and it's most of the job. | *rules:* two plain sentences pinned beside the code; the `if` line ties to the first. |
| c0304 | Real projects keep it in layers: a thin one for HTTP, one for the rules, one for the database, so each can change and be tested on its own. | *layers:* the code splits into three stacked bands: `routes` · `services` · `repositories`. |
| c0305 | You'll write it in one language and its framework. Java with Spring Boot. C sharp with ASP.NET. Go. Python with FastAPI or Django. TypeScript on Node. | *Java:* the same handler, five times side by side, each in its own language, each with its real logo; *TypeScript:* the fifth. |
| c0306 | Banks and big companies often run Java or C sharp; a lot of infrastructure is Go. Pick one and learn it deeply. The four steps look the same in all of them. | *same:* the four steps light as four bands across all five columns at once. |
| c0307 | On the list: one language, one framework, and how to structure the code. | *list:* the server box gets its tag, `CODE`. |

### 4 · The database · 3:35–5:07

| Line | Words | Picture |
|---|---|---|
| c0401 | The handler said: create the ride. Where does it go? Into a database, almost always a relational one. Postgres, or MySQL. | *database:* on the map a heavy store fills its outline, the PostgreSQL logo on it. |
| c0402 | Data lives in tables of rows and columns, and tables point at each other. A ride points at its rider, and at its car. | *tables:* four small tables: `riders`, `cars`, `rides`, `payments`, a few rows each. *points:* in `rides`, row `9042`; arrows from its `rider_id` and `car_id` to their rows. |
| c0403 | You ask it questions in SQL. Here: rider four-eight-two-one's last twenty rides. | *SQL:* `SELECT id, status, created_at FROM rides WHERE rider_id = 4821 ORDER BY created_at DESC LIMIT 20;` |
| c0404 | With two hundred million rides in the table, Postgres would read every one of them to answer. Unless there's an index. | *every:* a long strip of rows sweeps past a reading head; a clock runs to `18 s`. |
| c0405 | An index is a sorted copy of one column, so the database can jump straight to rider four-eight-two-one, like a phone book. Eighteen seconds become a fraction of a millisecond. | *index:* `CREATE INDEX ON rides (rider_id);` a sorted column beside the strip; one jump, three steps down a tree, lands on the rider's rows. `0.3 ms`. |
| c0406 | Tables change as the app grows. Each change is a migration: a small file kept with the code and run in order on every database, so the test copy and the real one never drift apart. | *migration:* a stack of numbered files, `0046_…`, `0047_add_tip.sql`: `ALTER TABLE rides ADD COLUMN tip_cents integer;` The same stack runs on two databases, `staging` and `production`. |
| c0407 | Most code doesn't write SQL by hand. A library called an ORM writes it for you. That's fine, until a loop quietly sends one query per ride, and one page of twenty rides costs twenty-one queries. | *ORM:* `rides.create(…)` in the handler turns into the SQL it sends. *loop:* a log fills with twenty-one near-identical lines, `SELECT … FROM cars WHERE id = …`. |
| c0408 | Files, like driver photos and receipts, don't go in the database at all. They go to object storage, like Amazon S3, and the table keeps only the address. | *Files:* a receipt PDF drops into a bucket beside the store; in `rides` a column holds `s3://receipts/9042.pdf`. |
| c0409 | You'll meet other kinds of database too: documents, key-value stores, search engines. But rides and money go where rules can be enforced. | *other:* three small icons pass along the map's edge and leave; the relational store stays. |
| c0410 | On the list: SQL, designing tables, indexes and migrations. | *list:* the store gets its tag, `SQL`. |

### 5 · Who are you · 5:07–6:17

| Line | Words | Picture |
|---|---|---|
| c0501 | The handler trusted that this is rider four-eight-two-one. Why should it? Anyone can type a number. | *Anyone:* two identical requests at the server, both `rider 4821`; one came from the round rider, the other from a blank marker that has just written the number on itself. |
| c0502 | So the backend has to know who is asking. That's authentication, and it starts at sign-in. | *sign-in:* the round rider's phone, a sign-in screen. |
| c0503 | Passwords are never stored. Only a slow, salted hash of them, made with bcrypt or Argon2, so a stolen table is useless to the thief. | *hash:* a password turns into `$argon2id$v=19$m=65536…`; the `riders` table has only that column; a copy of the table carried off shows only hashes. |
| c0504 | Or the rider taps "Sign in with Google". Google confirms who they are, through a standard called OpenID Connect, which is built on OAuth. | *Google:* on the map's right side Google's tile lights; the phone goes to it and back with a one-time code, which the server swaps for the rider's identity. |
| c0505 | Either way, the backend gives the phone a token, often a JWT: who you are and when it expires, signed with a key only the backend has. Every request after that carries it. | *JWT:* the token from the request header unfolds into its three parts; the middle one decoded: `{"sub": "4821", "role": "rider", "exp": 1796407200}`; the third, the signature, seals it. |
| c0506 | No token, or a forged one: four-oh-one. I don't know who you are. | *four-oh-one:* the blank marker's request has no valid seal; it bounces: `401 Unauthorized`. On the street the blank marker goes out. |
| c0507 | The second question is different: what are you allowed to do? Rider four-eight-two-one can see ride nine-oh-four-two, because it's theirs. Change the number to nine-oh-four-three, and they must get nothing. | *allowed:* `GET /v1/rides/9042` → the ride. *nine-oh-four-three:* one digit changes, `GET /v1/rides/9043`, someone else's ride; the server checks the owner: `403 Forbidden`. |
| c0508 | That's authorization. Forgetting that one check is the first entry on OWASP's list of the worst web security risks. | *OWASP:* the real list, its first entry "Broken Access Control" highlighted. |
| c0509 | On the list: authentication, authorization, tokens, and OAuth. | *list:* the server's edge gets its tag, `AUTH`. |

### 6 · Never trust input · 6:17–7:02

| Line | Words | Picture |
|---|---|---|
| c0601 | Everything in a request was typed by someone, and some of them are attackers. | *attackers:* the river of requests into the server; a few are marked. |
| c0602 | Paste their text into SQL, and a note for the driver can become a command. | *Paste:* `db.execute(f"SELECT * FROM rides WHERE note = '{note}'")`; *command:* the note is `'; DROP TABLE rides; --` and the `rides` table empties. |
| c0603 | Send it separately, as a parameter, and it's only ever text. | *parameter:* `db.execute("SELECT * FROM rides WHERE note = %s", (note,))`; the same note sits harmlessly in a cell. |
| c0604 | Secrets, like the database password or the payment key, never go in the code. They live in a secret manager, and the program gets them when it starts. | *Secrets:* a key in a code diff, struck out. *manager:* a vault on the map's edge; a line from it to the server at start-up. |
| c0605 | And at the front, before any of your code runs, a reverse proxy like NGINX counts the requests from each sender. A script asking for thousands of rides a second gets four-two-nine. Too many requests. | *front:* a gate drops in front of the server on the map. *counts:* a counter per sender; one runs away and its requests bounce: `429`. On the street, a crowd of blank markers that was never there goes out. |
| c0606 | On the list: the OWASP Top Ten, validating input, keeping secrets, limiting rates. | *list:* the gate and the vault get their tag, `SECURITY`. |

### 7 · Fast answers · 7:02–8:26

| Line | Words | Picture |
|---|---|---|
| c0701 | To find a car, the backend has to know where the cars are. Every three seconds, every car reports where it is, and whether it's free. | *reports:* car 714 drops a small dot through the street, `714 · FREE`, and three seconds later another. |
| c0702 | Fifty thousand cars: almost seventeen thousand writes a second. Put them in Postgres, and it is ninety-eight percent busy. | *Fifty:* every car at once, a rain of dots into the heavy store; a gauge climbs to `CPU 98%`; on the street the cars freeze. |
| c0703 | Postgres promises to keep everything safe from a crash. But a car's position is worth nothing three seconds later. | *worth:* one dot, large, a ring round it running down three seconds; it greys, the next lands on top. |
| c0704 | So positions go to memory instead: to Redis, or its fork, Valkey. One entry per car, overwritten each time. Postgres drops back to fourteen percent. | *Redis:* a light store fills its outline on the map; the rain swings over to it; `CPU 98% → 14%`; the cars move again. |
| c0705 | Redis can even search by distance. Free cars within two kilometers of this corner, nearest first, in about a millisecond. | *search:* `GEOSEARCH cars:free FROMLONLAT 13.389 52.517 BYRADIUS 2 km ASC WITHDIST` → `714 · 1.1 km` · `809 · 1.5 km`. |
| c0706 | The same trick protects the database everywhere. The prices for a zone barely change, so the first request loads them from Postgres and keeps a copy in Redis for five minutes. That's a cache. | *first:* a request misses in Redis, goes on to Postgres, and leaves a copy behind with a timer, `TTL 300 s`; *copy:* the next ten requests stop at Redis. |
| c0707 | The hard part is the copy going stale. Change a price, and for five minutes some riders see the old one. Every cache is a decision about how wrong you're allowed to be, and for how long. | *stale:* the price changes in Postgres; the copy in Redis still shows the old one while its timer runs out. |
| c0708 | And keep this in mind for later: a thousand riders can read the same car in the same instant, and every one of them is told the same thing. Seven-fourteen, free. | *thousand:* the slot `714 · FREE`; requests come at it from every side and each leaves with its own copy; the slot has not changed. |
| c0709 | On the list: caching, Redis, and expiry. | *list:* the light store gets its tag, `CACHE`. |

### 8 · Nobody waits · 8:26–9:58

| Line | Words | Picture |
|---|---|---|
| c0801 | Starting a ride means errands: match a car, hold eighteen euros fifty on a card, tell the driver, send a receipt. | *errands:* a strip of four small pictures: a car with a lock, a card with `€18.50`, a steering wheel, a receipt. |
| c0802 | The card isn't yours to charge. That's a call over the internet to a payment company like Stripe or Adyen, and it takes three hundred milliseconds on a good evening, and nearly four seconds on a bad one. | *payment:* on the map's right a payment tile lights. *three:* a bar `300 ms`; *four:* the same bar stretches to `3.8 s`. |
| c0803 | If the phone waited for all of that, then at three thousand taps a second, twelve thousand requests would be stuck inside on a bad evening, each holding on to the server. | *If:* the server opens into a hall; requests come in at `3,000 A SECOND` and wait; the count inside climbs past `1,200` to `12,000`. |
| c0804 | So the handler does almost nothing. It saves the ride, puts a job on a queue, and answers straight away: two-oh-two, accepted, still working. | *queue:* in the handler, `queue.publish("match", ride.id)` lights, then `status_code=202`. The reply runs up to the phone in `28 ms`: `MATCHING`. The hall is nearly empty: `84`. |
| c0805 | A queue, RabbitMQ or Kafka, or Amazon's SQS, keeps the jobs safe on disk. Workers take them off at their own pace. If the bank slows down, the line gets longer, and the app stays fast. | *queue:* a long tray beside the server, slips standing in it; three workers at its far end lift them out. *slows:* the payment bar stretches; the tray grows; the hall stays at `84`. |
| c0806 | When the payment company is done, it calls you back. That's a webhook: a request from them, to an endpoint of yours. | *webhook:* an arrow from the payment tile into the server: `POST /v1/webhooks/payments` `{"event": "payment.authorized", "ride": 9042}`. |
| c0807 | Networks fail halfway. Did that charge go through, or not? So you try again, and every try carries the same idempotency key, so the card is charged once, however many times you ask. | *halfway:* the call to the payment tile breaks mid-line. *again:* three tries, each with `Idempotency-Key: 9042-hold`; the payment tile shows one charge. |
| c0808 | And every call to the outside gets a timeout. Without one, a single slow partner can hold all of your workers forever. | *timeout:* a worker's call gets a clock, `timeout 5 s`; without it, three workers stand frozen at the payment tile. |
| c0809 | On the list: queues, background workers, webhooks, retries with idempotency keys, and timeouts. | *list:* the tray and its workers get their tag, `QUEUE`. |

### 9 · Who gets the car · 9:58–12:01

| Line | Words | Picture |
|---|---|---|
| c0901 | Now back to the corner. Two workers take two jobs off the queue at the same moment, one for each rider. | *Two:* two workers side by side; one lifts the round rider's slip off the front, the other the square rider's right behind it, in the same instant. |
| c0902 | Each asks Redis for the nearest free car, and each gets a true answer: seven-fourteen. | *seven-fourteen:* both go to the slot `714 · FREE` and each comes back with its copy. |
| c0903 | If each now simply wrote it down, both phones would light up. That's the opening. | *both:* the corner, faint: both phones `714 · 3 MIN`, two lines on one door. |
| c0904 | Nobody lied and nothing crashed. Between reading and writing there's a gap, a few milliseconds wide, and a second request stepped into it. That's called a race condition. | *gap:* two strips, one above the other: `READ … WRITE`. The space between the words opens and lights; the second strip's `READ` falls inside it. `3 ms`. |
| c0905 | It's exactly what emptied Flexcoin: thousands of requests read the same balance before any of them changed it. | *Flexcoin:* the statement again, under the strips: the same gap with thousands of `READ`s in it. |
| c0906 | Checking again just before writing makes the gap thinner. It's still there. Locking the car in Redis works most nights, but Redis copies to its standby a moment late, and if it dies in that moment, the standby gives the car away again. | *thinner:* `READ … READ · WRITE`, a sliver of light, one card through it. *Redis:* `SET lock:714 9042 NX` → `OK` on the main store; its `STANDBY` lags; the main goes dark; the standby answers `SET lock:714 9043 NX` with `OK`. |
| c0907 | So the last word goes to the database, inside a transaction. | *transaction:* the heavy store, close; real SQL writes itself: `BEGIN;` · `SELECT status FROM cars WHERE id = 714 FOR UPDATE;` · `UPDATE cars SET status = 'taken', ride_id = 9042 WHERE id = 714;` · `COMMIT;` |
| c0908 | For update locks that one row. One worker gets the lock; the other waits. | *locks:* the row `714 · free` with a bar across it; the round rider's worker inside, the square rider's outside. |
| c0909 | The first sees free, takes the car, and commits. Committed means it's on disk: pull the plug now, and the ride is still there. | *commits:* `714 · taken`; `COMMIT` presses into a log strip. *plug:* everything goes dark; when it comes back, `714 · taken` is still there. |
| c0910 | The lock opens. The second worker reads taken, and asks for the next car: eight-oh-nine. | *opens:* the bar lifts; the square rider's worker reads `taken`, backs out, and comes back with `809`. On the street, the faint second line swings off 714's door to 809. |
| c0911 | All or nothing, one at a time, and kept after a crash. That's what a transaction promises, and it's why rides and money live in Postgres, not in a cache. | *All:* the four lines of SQL light together. |
| c0912 | And as a last guard, the table has a rule of its own: one active ride per car. If some code ever forgets the lock, the second ride is simply refused. | *rule:* `CREATE UNIQUE INDEX ON rides (car_id) WHERE status = 'active';` A stray insert for car 714 is thrown back: `duplicate key value violates unique constraint`. |
| c0913 | So who got the car? Rider four-eight-two-one. The other one tapped first, twelve milliseconds earlier. But that message went through a crowded mast, and joined the queue second. | *who:* the opening, slowly, with clocks: square `17:59:30.000`, round `17:59:30.012`. *mast:* both paths side by side from phone to queue: the square one runs through a crowded mast; the round slip is already in the queue when it arrives. |
| c0914 | A backend can't know who asked first. Only who arrived first, at the one place where everyone takes turns. On the list: transactions, locks, and concurrency. | *turns:* the clock times fade; the order at the row stays: round, square. *list:* the row gets its tag, `TRANSACTIONS`. |

### 10 · More than one server · 12:01–13:07

| Line | Words | Picture |
|---|---|---|
| c1001 | So far there's been one copy of the code. At six on a wet Friday, it gets twelve times its usual traffic. | *one:* the map, the single server box. *twelve:* the stream into it thickens twelvefold. |
| c1002 | So you run many identical copies, with a load balancer in front that spreads the requests between them. | *copies:* the box becomes a stack: `8`, then `96`; a load balancer in front fans requests across them. |
| c1003 | That only works if the copies remember nothing themselves. Every ride and every sign-in lives in Postgres or Redis, so any copy can answer any request. That's a stateless server. | *remember:* one copy goes dark mid-request; the next request goes to a neighbour, which reads the same ride from the store. |
| c1004 | The database is harder to copy. Reads can go to replicas, copies that follow a moment behind. Writes still go to one. When even that is too much, the data is split, say by city. That's sharding, and it's a last resort. | *replicas:* two lighter copies of the heavy store follow it; reads go to them, writes to the main. *split:* the store divides into three, one per city. |
| c1005 | And the whole backend usually starts as one program, a monolith. That's not a mistake. Once fifty engineers keep getting in each other's way, matching and payments become separate services, each with its own database, talking through APIs and queues. That's microservices. | *one:* the stack of copies, one program. *fifty:* it splits into three services, `rides`, `matching`, `payments`, each with its own small store, lines between them. |
| c1006 | On the list: load balancing, stateless servers, replicas, and knowing when to split. Together, that's called system design. | *list:* the load balancer and the copies get their tag, `SCALE`. |

### 11 · Proving it works · 13:07–13:42

| Line | Words | Picture |
|---|---|---|
| c1101 | Every rule so far can break the next time someone changes a line. So every rule is also written as a test. | *test:* a bench slides in beside the map. |
| c1102 | Unit tests check one piece alone, in milliseconds. The fare for a six-kilometer ride in the rain. | *Unit:* `def test_rain_fare():` · `    assert fare(km=6.2, surge=1.4) == Decimal("18.50")` → a green tick, `3 ms`. |
| c1103 | Integration tests start a real Postgres in a container and check the handler and the SQL together. | *Integration:* a small Postgres starts on the bench; the handler runs against it; a ride appears in its table. |
| c1104 | And the race gets a test of its own: two riders, one car, at the same instant, a hundred times. Exactly one may win, every time. | *race:* `await asyncio.gather(book(car=714), book(car=714))` in a loop; a counter: `100 / 100` with one winner each. |
| c1105 | On the list: unit tests and integration tests. | *list:* the bench gets its tag, `TESTS`. |

### 12 · Shipping it · 13:42–14:46

| Line | Words | Picture |
|---|---|---|
| c1201 | A change starts as a branch in git, and becomes a pull request, which another engineer reads before it goes in. | *branch:* a line splits off a main line; *pull:* a page of changed lines with a reviewer's comment, then a merge back. |
| c1202 | Then a pipeline, like GitHub Actions or GitLab, runs every test and packs the program into a container image with Docker: the code and everything it needs, so it runs the same on a laptop and in production. | *pipeline:* a belt: `test` ✓ → `build` → a sealed case with the Docker logo. |
| c1203 | The image goes to a cloud, AWS, Google Cloud or Azure, onto Kubernetes, which keeps the right number of copies running, replaces any that die, and went from eight copies to ninety-six in the first minute of rain. | *cloud:* the case lands among many identical cases on a grid; *eight:* `17:58 · 8` → `17:59 · 96`; one case goes dark and is replaced. |
| c1204 | New versions go out a little at a time. Five percent of traffic first; if errors rise, it rolls back on its own. | *Five:* five of the cases change colour, `5%`; an error line rises; the five turn back. |
| c1205 | Even the servers, databases and queues are written as code, with tools like Terraform, so a whole copy can be built from files. Changes go to that copy, staging, before production. | *code:* `resource "aws_db_instance" "rides" { … }`; *staging:* two identical maps, small, `staging` and `production`; a change lights in the first, then the second. |
| c1206 | On the list: git, a CI pipeline, Docker, one cloud, and the basics of Kubernetes. | *list:* the belt gets its tag, `SHIP`. |

### 13 · Watching it · 14:46–15:31

| Line | Words | Picture |
|---|---|---|
| c1301 | Three minutes later, another rider writes in: "My ride vanished." Where do you look? | *vanished:* a support message on a screen, from a plain marker one street on. |
| c1302 | In the logs. Every line carries the request's ID, so one tap can be found among millions. | *logs:* a wall of log lines, each `{"request_id": "a71f…", "route": "/v1/rides", "status": …}`; a filter on one ID leaves six lines. |
| c1303 | In the metrics: how many requests, how many failed, how slow the slowest one percent were. Prometheus collects them; Grafana draws them. | *metrics:* three graphs, `requests/s`, `errors %`, `p99 latency`; the last one bumps at 18:02. |
| c1304 | And in a trace: one tap's whole path through every service, with the time it spent at each. The standard for that is OpenTelemetry. | *trace:* a waterfall of bars: `proxy 2 ms` · `rides 6 ms` · `redis 1 ms` · `postgres 9 ms` · `queue 3 ms` · `payment 3.8 s`, the last one long and lit. |
| c1305 | When a number crosses a line, an alert wakes the engineer on call. First the fix, then a write-up of why it happened, one that blames nobody, so it doesn't happen twice. | *alert:* the p99 graph crosses a red line; a phone on a night table lights. *write-up:* a short page: `What happened · Why · What we changed`. |
| c1306 | On the list: logs, metrics, traces and alerts. | *list:* the wall gets its tag, `OBSERVE`. |

### 14 · The whole map · 15:31–16:32

| Line | Words | Picture |
|---|---|---|
| c1401 | Back on the corner, one point four seconds after the tap, the phone buzzes: seven-fourteen, three minutes. | *buzzes:* the round rider's phone, alone this time: `714 · 3 MIN`; `17:59:31.4`. |
| c1402 | Pull back, and that's the whole backend. | *Pull:* the map, every part filled and tagged, the tap's path drawn through it from phone to row and back. |
| c1403 | If you want to do this for a living, here's the order. | *order:* the tags lift off the map and line up in four rows. |
| c1404 | First: one language and its framework, HTTP and APIs, SQL with one relational database, and git. That's enough to build a small service from end to end. | *First:* row one: `CODE` · `HTTP` · `API` · `SQL` · `git`. |
| c1405 | Then: authentication, tests, Docker, and the security basics. | *Then:* row two: `AUTH` · `TESTS` · `Docker` · `SECURITY`. |
| c1406 | Then the parts that matter once there's traffic: caching, queues, transactions. | *traffic:* row three: `CACHE` · `QUEUE` · `TRANSACTIONS`. |
| c1407 | And over the years: the cloud, Kubernetes, observability, and system design, which is deciding which of these parts a product needs at all. | *years:* row four: `cloud` · `Kubernetes` · `OBSERVE` · `SCALE`. |
| c1408 | Because most apps don't need half of this on day one. A small app is one server and one Postgres. The skill is knowing which part to add, when something starts breaking without it. | *small:* the map shrinks back to two boxes, a server and a store, and the outlines of the rest wait around them. |
| c1409 | Seven-fourteen pulls up, and rider four-eight-two-one gets in. A minute later, eight-oh-nine comes for the one who tapped first. | *pulls:* 714 at the curb, one line on its door; the round marker is inside. *eight-oh-nine:* 809 turns the corner to the square marker. |

## Checks run on this script

- **The mechanism works on the very thing drawn:** the lock is on the `cars` row, the rule is a partial unique index on `rides` (it can fire); `GEOSEARCH … FROMLONLAT lon lat BYRADIUS 2 km ASC WITHDIST` is valid Redis syntax; the FastAPI handler, the parameterised query and the test are valid Python; "just use SET NX" is pre-empted by the failover (c0906), as in v2.
- **Plants are the real cause:** the race's cause, "a read takes nothing away", is planted in c0708; the slow payment (c0802) is the long bar in the trace (c1304); 8 → 96 copies is said in 10 and seen in 12.
- **What goes wrong happens on another phone, or as an *if*:** both phones on 714 is the opening rewound (c0005) and "if each simply wrote it down" (c0903); the waiting hall is an *if* (c0803); the forged request is a blank marker; the vanished ride is another rider (c1301).
- **Title and thumbnail promises by 0:45:** two riders, one car, both told 714 by 0:07; Flexcoin at 0:13; the whole backend promised at 0:19–0:34.
- **Only true substitutes share a swap:** Kafka · RabbitMQ · SQS; Stripe · Adyen; AWS · Google Cloud · Azure; the five languages. JWT and OpenID Connect are shown as two different steps, not a choice.
- **No app name;** hosts are documentation addresses. Numbers are in words in the narration.
- **Claims kept to what the sources say:** Broken Access Control is the first entry of the OWASP Top Ten (2021 edition; check the newest edition before voicing); Stripe and Adyen take an idempotency key on requests; Redis replication is asynchronous by default and its own docs give the lost-lock failover; a PostgreSQL commit waits for its log to reach disk; `FOR UPDATE` holds the row until the transaction ends.

## Decisions for you

1. **Length.** About 16½ minutes, against 10 for v2. The channel's videos lose a third to a half of viewers by 0:45, so the first thirty seconds stay tight and every chapter opens on something happening, not on a definition. If it feels long, chapter 10 (scale) and 12 (shipping) are the two that could become a short "you'll also need" montage.
2. **Code language on screen:** Python with FastAPI, for readability. Java with Spring Boot is the other natural pick for "industry standard".
3. **The series.** v3 covers the cloud, DevOps and observability at the overview level, which episodes 3 and 4 were going to own. They would become the deep dives. Two series rules no longer hold for this episode: "four to five jobs an episode" (it has thirteen), and "the block lifts like a hood" (the map replaces it; that suits 2D better).
4. **Euros or dollars:** still €18.50.

## Left out on purpose

GraphQL and gRPC beyond one line each · NoSQL beyond one line · message ordering and exactly-once delivery · event sourcing · service mesh · CDN · Linux and networking in depth · data structures and algorithms interviews · career advice beyond the order to learn things in.

## Next

1. You read this and rewrite what you want: the order, the wording, what is in or out.
2. Then the 2D art direction: references, one look, and a pilot of three moments (the request, c0104; the map growing; the race, c0904–c0910) before the rest.
3. A new board for v3 (v2's board keeps its voice), voiced once the script is agreed.
