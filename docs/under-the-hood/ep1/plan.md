# Episode 1 · Backend · full plan

Script v2, 2026-12-01 (the creator's review carried out, below). Script, sentence-and-picture sheet, locked numbers, sources and decisions. Board `uth-1-backend` carries the same twenty scenes with this narration. **Nothing is voiced, drawn or rendered, and the look is not picked**, so the pictures say what is on screen and what happens to it, never a material or a style. It follows the [series plan](../series-plan.md).

The board and the tables below are written from [scripts/uth/ep1-backend.mjs](../../../scripts/uth/ep1-backend.mjs) (`node scripts/uth/ep1-backend.mjs` for the board, `--sheet` for the tables). Once the narration is edited in the app, the board owns it.

## The episode in one paragraph

Two strangers on one wet corner ask for a ride twelve milliseconds apart, and both phones promise car 714. The same mistake closed a bitcoin bank in 2014. Following one of the two taps down through the street meets the whole backend, each piece at the moment something breaks without it: one door, because the crowd is not all riders; a gate with two questions; the code; a store that is fast and tells everyone who asks the same thing; a line, so that nobody waits. Then both riders' requests read that store in the same instant and are both told the truth, and between the reading and the writing there is a gap. Only one row in one table, where everyone has to take turns, can settle it. The rider who tapped first does not get the car.

**Five jobs:** one door · who are you, what may you do · where are the cars · nobody waits · who gets it. **One twist, last:** the fast answer is allowed to be wrong because one slow answer is not, and first to ask is not first to arrive. **One look inside a tool:** how a city becomes a sortable number.

**After it the viewer can** say what each of the five jobs is for and what breaks without it, tell 401 from 403, explain why positions and payments live in different stores, why a queue answers before the work is done, and how one locked row gives one car to exactly one person.

## Title, thumbnail, first thirty seconds

To agree before blocking.

**Titles to test (three, in Test & compare):**

1. **The Entire Backend, Explained by One Taxi Ride** (launch). Names the topic, which is what is pulling now, and promises one simple thing.
2. **This Bug Closed a Bank. Every Backend Has to Beat It.** Leads with the consequence.
3. **What Happens When Two People Tap at the Same Time?** The curiosity version.

Not "Two Riders, One Car: Who Gets It?": the same puzzle wording exists several times with next to no views ("One Driver, Two Riders. Who Gets It? | System Design" 23, "Two users buy the last item. Who gets it?" 520). The same bug sold by what it did, "Unlimited Free Boba with Computer Science", has 454k. The words make a good thumbnail instead.

**Thumbnails,** lettered by the image model, one per title:

- **A.** A block of street lifted like a hood, light and machinery under it, one cab on top. `ONE TAP` / `STARTS ALL THIS`. *In the video: the seam of light at 0:14, the hood at 0:39.*
- **B.** Many identical request cards pulling at one small stack of coins. `SAME COINS.` / `SPENT TWICE.` *0:20 to 0:32.*
- **C.** Two phones, each with 714, one cab between them. `WHO` / `GETS IT?` *0:09.*

**The first forty-five seconds** are scenes 1 and 2 and the start of 3: two riders and one car from the first frame, both promised it by 0:11, the bank by 0:15, the hood up at 0:39 and the word backend at 0:41. On the channel's own videos 33 to 55% of viewers are left at 0:45, so nothing a title or a thumbnail promises may come later than that.

**Two other openings, if this one does not hold:** start on Flexcoin's row (0:00) and reach the corner at 0:25; or start on the answer, "the one who tapped first didn't get the car", and go back.

## Structure

| Chapter | Scenes | What breaks | What it earns | Seen on the street as |
|---|---|---|---|---|
| One car (0:00) | 1–3 | one car promised twice; Flexcoin | the hood, and the question | two lines on one door, then the evening taken back |
| Who is asking (1:09) | 4–7 | bots; a typed name; a rider acting as a driver | reverse proxy, authentication, authorization, the code | a crowd that was never there goes out; a car door that does not open |
| Where the cars are (3:12) | 8–11 | 16,667 writes a second | Postgres for what lasts, Redis for what does not, geohash | every car freezes, then moves |
| Nobody waits (5:43) | 12–14 | a slow bank, 12,000 requests inside | message queue, 202, idempotency key | spinners while free cars drive past |
| Who gets it (7:26) | 15–18 | two true answers | row lock, commit, partial unique index | two faint lines on one door, then one swings away |
| What it stands on (9:56) | 19–20 | one copy of each would have drowned | containers, Kubernetes, cloud, CI/CD, observability, in one move | the cars arrive; the block closes |

1,733 words, about **11:02** at the narrator's pace (156 words a minute over all, measured on the porcelain board). It is not padded or cut toward a length.

Planted and paid off: the square rider taps first (1 → 18) · two lines on one door (1 → 15 → 17) · Flexcoin's row (2 → 15) · a crowd that reads and a row that does not change (2 → 11 → 15) · `714 · FREE` (8 → 9 → 11 → 15) · cars and rides in one table (8 → 17) · the seam of light (1 → 3) · 809 at 1,500 m (10 → 17 → 20) · the block lifts (3) and closes (20) · 8 and 96 copies (19), which is episode 4's scene.

## Numbers, locked

They agree with one another and with the [series' table](../series-plan.md#locked-numbers). All illustrative except Flexcoin's.

| What | Number |
|---|---|
| The taps | 7103 (square) 17:59:30.000 · 4821 (round) 17:59:30.012 |
| City | 180,000 riders · 50,000 cars |
| Positions | 50,000 / 3 s = 16,667 writes a second |
| Postgres | CPU 98% with the positions, 14% without |
| Nearest free cars | 714 at 1,100 m (3 min) · 809 at 1,500 m (4 min) · found in 1.2 ms |
| Taps in the worst minute | 180,000 / 60 = 3,000 a second |
| Errands in a row | 400 ms (180 ms + the bank's 220) → 3,000 × 0.4 = 1,200 inside |
| The bank slows | 180 ms + 3.8 s, 4.0 s rounded → 3,000 × 4.0 = 12,000 inside |
| With the queue | 28 ms → 3,000 × 0.028 = 84 inside |
| The ride | 9042 · €18.50 · told at 17:59:31.4 · 714 arrives 18:02:30, 809 a minute later |
| Copies | 8 at 17:58:00, 96 at 17:59:00 |
| Flexcoin | 2 March 2014 · 896 bitcoins · "thousands of simultaneous requests" |

## Said aloud, and only shown

**Said:** reverse proxy, NGINX, Envoy, Kong · token, JWT, authentication, authorization · Spring Boot, FastAPI, ASP.NET, Go · Postgres · Redis, Valkey · message queue, Kafka, RabbitMQ · race condition · container, Docker, Kubernetes, cloud.

**Shown only:** `POST /rides` · `401` `403` `429` `202` (their numbers are spoken) · `Idempotency-Key` · `SET lock:714 9042 NX` · `SELECT … FOR UPDATE` · `COMMIT` · `UNIQUE INDEX ON rides (car) WHERE active` · `duplicate key` · AWS, Google Cloud, Azure, GitHub Actions, Prometheus, Grafana.

**Real logos to collect once there is a look (21):** NGINX, Envoy, Kong, JWT, Spring Boot, FastAPI, .NET, Go, PostgreSQL, Redis, Valkey, Kafka, RabbitMQ, Docker, Kubernetes, AWS, Google Cloud, Azure, GitHub Actions, Prometheus, Grafana (and Flexcoin's, if a usable one exists).

## Narration and pictures

<!-- sheet: written by scripts/uth/ep1-backend.mjs --sheet -->

### 1 · two-taps · 0:00–0:15

The title's picture in the first seconds: two riders, one car, and both were promised it.

| Line | Words | Picture |
|---|---|---|
| p0101 | A wet Friday, just before six. Two strangers on one corner ask for a ride, twelve milliseconds apart. | *A:* From the first frame: the corner in the rain, two rider markers standing on it, a square one (7103) and a round one (4821), and far down the street a single car with its roof light on. Only the rain moves. *twelve:* A phone stands up beside each marker. The square rider's button sinks first; a breath later the round rider's. A small tag between the two presses: 12 ms. |
| p0102 | Both phones light up with the same promise: car seven-fourteen, three minutes away. | *promise:* The same card opens on both phones in the same moment: a car, 714, 3 MIN. *three:* From each phone a line runs down the street toward the car. |
| p0103 | There is only one car seven-fourteen. | *only:* Both lines reach the car and lock onto the same rear door, one on top of the other, and stay. *seven-fourteen:* Along the foot of the curb, under the two markers, a hair-thin seam of light. |

On screen: `7103` · `4821` · `12 ms` · `714 · 3 MIN`.

### 2 · flexcoin · 0:15–0:36

A real event with stakes: the same bug as the twist.

| Line | Words | Picture |
|---|---|---|
| p0201 | The same mistake once closed a bank. | *The:* The two lines on the car door fold together into one row of a ledger: BALANCE, and a small stack of coins standing on it. |
| p0202 | On the second of March, twenty fourteen, thousands of requests reached a bitcoin bank called Flexcoin at the same moment, all moving the same coins. | *second:* A plain typeset slip: FLEXCOIN · 2 MARCH 2014. *thousands:* A wall of identical request cards reaches the row in one instant, edge to edge. |
| p0203 | Each one checked the balance before the others had changed it. Eight hundred ninety-six bitcoins left through that gap, and Flexcoin closed its doors. | *checked:* Every card reads the row at once. A copy of the same coin stack lifts off with each of them; the row itself has not changed. *left:* The copies pour out to the side and pile up while a counter runs to 896 BTC. Only then does the row drop, past zero. *closed:* A shutter comes down over the ledger. |

On screen: `FLEXCOIN · 2 MARCH 2014` · `BALANCE` · `896 BTC`.

### 3 · the-question · 0:36–1:09

The promise of the title in the first forty-five seconds: one tap, the whole backend, under the street; and the question of the video with its scale.

| Line | Words | Picture |
|---|---|---|
| p0301 | What decides who gets that car is under the street. It is called a backend. | *under:* The seam of light under the curb widens. The whole block lifts at one edge, like the hood of a car. Under the street there is light, and machinery. *backend:* A glimpse along the inside, nothing named yet: a door, a box, a wall of lights, a long line, one small table at the far end. |
| p0302 | One thing wrong in it, and two strangers are promised the same car. Tonight a hundred eighty thousand people want one of fifty thousand, most of them in the same minute. | *strangers:* On the lifted street the two lines let go of the car and run back into the phones; both cards close, and both buttons stand up again: the evening is back before the taps. 17:59. *hundred:* The camera rises off the corner: the street is one of thousands. The city fills with moving car lights and standing markers; two counters settle: 180,000 RIDERS, 50,000 CARS. |
| p0303 | So how does it give one car to exactly one of them, before anyone gives up? Follow one tap all the way down. You will meet nearly everything people mean by backend, each piece at the moment something breaks without it. | *exactly:* Out of all of them the round marker stays lit, and one line from it to one car, with a question mark where the two lines met. *down:* The camera drops back to the corner, to the lifted edge, and stops with its light on the round marker's phone. |

On screen: `17:59` · `180,000 RIDERS` · `50,000 CARS` · `?`.

### 4 · the-request · 1:09–1:25

What a tap is once it leaves the phone.

| Line | Words | Picture |
|---|---|---|
| p0401 | The tap leaves the phone as a few hundred bytes: a ride, from this corner, for rider four eight two one. | *bytes:* The button on the round rider's phone sinks and turns into a small card that leaves the screen: POST /rides, and under it from: 52.517, 13.389 and rider: 4821, each line writing itself as it is said. |
| p0402 | A few milliseconds later it arrives at the company's machines, together with everything else anyone sent in that moment. | *arrives:* The card drops through the pavement into the space under the block and joins a river of other cards, all running the same way. |

On screen: `POST /rides` · `from: 52.517, 13.389` · `rider: 4821`.

### 5 · one-door · 1:25–2:03

The first job: one way in, that sorts, opens and turns away.

| Line | Words | Picture |
|---|---|---|
| p0501 | Not all of it comes from riders. A script on a rented machine is asking for thousands of rides a second, and every fake request takes a turn that a real one was waiting for. | *script:* On the corner hundreds of identical blank markers appear on the pavement until the two real ones cannot be seen. *turn:* Below, the same thing: blank cards flood the river straight into three open ports. The round card is stuck behind them. |
| p0502 | So nothing from outside reaches the servers directly. It all comes through one door, a reverse proxy: NGINX, Envoy or Kong. | *door:* One door drops across the river. The open ports behind it close. Everything now passes under it, one card at a time. *NGINX:* Three real logos float in over the door and leave: NGINX, Envoy, Kong. |
| p0503 | The door undoes the encryption, reads the address on each request, and sends rides one way and payments another. | *reads:* A sealed card opens as it passes. Its address line lights: /rides turns left, /payments turns right, /map goes on. |
| p0504 | It also counts. Ask too often and you get four twenty-nine, too many requests. Up on the street, a crowd that was never there disappears. | *counts:* A counter over the door ticks per sender. The blank sender's count runs away, and its cards bounce back marked 429. *street:* The corner: the blank markers go out row by row. The round and the square marker stand alone again. |

On screen: `/rides` · `/payments` · `/map` · `429`.

### 6 · who-are-you · 2:03–2:47

The second job, as two questions that beginners run together.

| Line | Words | Picture |
|---|---|---|
| p0601 | The next question is who is asking. The message says rider four eight two one, but anyone can type a number. | *anyone:* Two cards stop at the gate. Both say 4821. One came from the round rider; the other from a blank marker that has just written the number on itself. |
| p0602 | So when you signed in, the app was given a token, often a JWT: your number and your role, sealed with a signature only the company can make. From here on, only the sealed number counts. | *token:* The round card turns over: a token is clipped to its back, sub 4821, role rider, closed with a seal. The other card's back is empty. *counts:* On the front the typed line, rider: 4821, is struck out and falls away; sub: 4821 in the seal stays lit. |
| p0603 | No token, or a broken seal, and the answer is four-oh-one. I don't know who you are. | *four-oh-one:* The gate holds each back to a light. The empty one drops off, 401, and on the corner the blank marker goes out. |
| p0604 | Then comes a different question. A rider with a perfect seal asks to accept trips as a driver. The answer is four-oh-three. I know exactly who you are, and no. | *different:* A third card with a whole seal, role rider, asks for /driver/accept. The seal lights, and the gate stays shut: 403. *driver:* On the street the same thing: a rider's marker at a car's driver side, and the door does not open. |
| p0605 | Who you are is called authentication. What you may do is authorization. | *authentication:* The two refusals side by side: 401 under a broken seal, 403 under a whole one. |

On screen: `sub: 4821` · `role: rider` · `401` · `/driver/accept` · `403`.

### 7 · the-code · 2:47–3:12

Where the application code stands, and why its framework is a choice.

| Line | Words | Picture |
|---|---|---|
| p0701 | Both riders get through. Behind the gate sits the code that knows what a ride is. It reads the request, checks the rules, asks other systems for what it is missing, and answers. | *Both:* The round card passes the gate, and a moment later the square one. *reads:* The round card goes into a box with four lamps along its side, each with a small sign: an eye, a rulebook, an arrow out, an arrow back. They light in turn; the arrow out stays on. |
| p0702 | It can be written in Spring Boot, in FastAPI, in ASP.NET, in Go. The rider will never know which. | *Spring:* Four real logo tags take turns on the box, Spring Boot, FastAPI, .NET, Go. The four lamps do not change. |
| p0703 | Tonight it is missing one thing. Which free cars are near this corner? | *missing:* From the arrow-out lamp a line runs into the dark and ends in an empty outline of a car. |

On screen: nothing written.

### 8 · seventeen-thousand · 3:12–3:57

The crisis that earns a second store: writing, not finding.

| Line | Words | Picture |
|---|---|---|
| p0801 | Every three seconds every car reports where it is, and whether it is free. Fifty thousand cars, so almost seventeen thousand reports every second. | *reports:* One car lets a small dot fall through the road, 714 · FREE on it, and another three seconds later. Then every car on the street, then the city: a steady rain of dots, 16,667 A SECOND. |
| p0802 | The obvious home for them is the database that already keeps the riders, the cars, the rides and the payments. Say it is Postgres. | *Postgres:* The dots fall toward one heavy table with riders, cars, rides and payments already on it; the real PostgreSQL logo beside it. |
| p0803 | Finding a car is not the problem. With the right index, Postgres answers that quickly. What wears it out is the writing. | *Finding:* One lookup runs through the table like a flash and comes back with a car. Then the rain lands. |
| p0804 | Everything you give it, it promises to keep: logged to disk, indexed, safe from a crash. Seventeen thousand promises a second, and it is ninety-eight percent busy. | *logged:* Each dot is stamped three times as it lands, into the log, the index and the table. The stamps fall behind and a heap grows; a gauge climbs: CPU 98%. |
| p0805 | On the street every car freezes where it last was. And payments slow down with them, because they share the machine. | *freezes:* The corner: every car stands still in the middle of the road, and the cars on a phone's map stop with them. *payments:* Below, a payment waits under the heap. |

On screen: `EVERY 3 s` · `714 · FREE` · `16,667 A SECOND` · `riders` · `cars` · `rides` · `payments` · `CPU 98%`.

### 9 · three-seconds · 3:57–4:27

Why some data belongs in memory: it is worth nothing a moment later.

| Line | Words | Picture |
|---|---|---|
| p0901 | Now look at what it is working so hard to keep. A report is worth something for three seconds. Then the car sends another, and the old one is worth nothing. | *three:* One dot, large: 714 · FREE · 17:59:27. A ring round it runs down in three seconds and the dot greys; the next one lands on top of it, and the next. |
| p0902 | Nobody needs that kept safe from a crash. It has to be fast, and it has to be overwritten. | *safe:* Two shelves. On one a ride and a payment, heavy, bolted down; on the other a single slot that is wiped and written again. |
| p0903 | So the reports move into memory: into Redis, or its fork, Valkey. Postgres keeps what has to last, and drops to fourteen percent. | *memory:* The rain swings over to a second, lighter store with one slot a car, each slot overwritten again and again; logos Redis and Valkey. The heap on the table drains: CPU 98% → 14%. |
| p0904 | The cars move again. | *move:* The corner: the cars roll again. |

On screen: `714 · FREE · 17:59:27` · `CPU 98% → 14%`.

### 10 · quarters · 4:27–5:15

How the fast store finds one car without searching: the video's one look inside a tool.

| Line | Words | Picture |
|---|---|---|
| p1001 | Now find the nearest free car out of fifty thousand, in about a millisecond. The trick is never to look at fifty thousand. | *fifty:* The city from straight above, 50,000 cars as points of light, the round and the square marker side by side in the middle. |
| p1002 | Cut the city into four. Cut each piece into four again, and keep cutting. Every cut adds a digit, so a square's number works like an address. | *Cut:* One cut splits the city into four, numbered 0 to 3. The square with the marker splits again, and again; its digits stack up beside it: 2, 21, 213, 2130. |
| p1003 | Cars that share the first digits are in the same square. Sort the free cars by that number, and neighbors on the street mostly end up close together in the list. | *Sort:* A list at the side: every free car's number in order. The cars of one square light up on the map, and in the same moment as one short run in the list. |
| p1004 | So Redis reads one square and the eight around it, measures the few cars inside, and skips the rest of the city. | *eight:* Nine squares stay lit round the marker; the rest of the city goes dark. A handful of cars, a ruler line to each. |
| p1005 | One point two milliseconds. For both riders the nearest free car is seven-fourteen, eleven hundred meters away. The next is eight-oh-nine, at fifteen hundred. | *seven-fourteen:* Two are left: 714 · 1,100 m and 809 · 1,500 m. A small timer: 1.2 ms. |

On screen: `50,000` · `2130` · `714 · 1,100 m` · `809 · 1,500 m` · `1.2 ms`.

### 11 · everyone-reads · 5:15–5:43

The price of speed, and the plant for the race: a read holds nothing.

| Line | Words | Picture |
|---|---|---|
| p1101 | Memory has a price: it forgets. Pull the plug, and every report is gone. | *plug:* The light store goes dark; on the map every light goes out at once. |
| p1102 | Three seconds later every car has reported again, and the map is whole. For this job, forgetting is fine. | *Three:* A three-second ring fills; the dots rain in; the map is whole again. |
| p1103 | And reading takes nothing away. A thousand riders can ask about the same car in the same instant, and every one of them is told the same thing: seven-fourteen, free. | *thousand:* One slot, close: 714 · FREE. Cards come at it from every side at once, and each leaves with its own copy. The slot has not changed. |
| p1104 | Before this ride is over, that is going to matter. | *matter:* The crowd is gone. Two copies stay in the frame a moment longer, one with a round mark and one with a square one. |

On screen: `714 · FREE`.

### 12 · four-errands · 5:43–6:25

The crisis that earns the queue: waiting, counted.

| Line | Words | Picture |
|---|---|---|
| p1201 | A ride comes with errands: lock in a car, hold eighteen euros fifty on a card, tell the driver, update the prices. | *errands:* A strip of four errands in a row, each a small picture: a car with a lock, a bank card with €18.50, a steering wheel, a price tag. The round card stands at the first. |
| p1202 | Do them in a row while the phone waits, and each request takes four tenths of a second. That sounds quick, until you count the crowd. | *four:* A bar measures the strip from end to end: 400 ms. |
| p1203 | Three thousand taps a second, each one staying four tenths, means twelve hundred requests inside at any moment. | *Three:* The box opens into a hall. Cards come in at one side, 3,000 A SECOND, and leave at the other 400 ms later. The count of those inside settles: 1,200. |
| p1204 | Then the bank has a slow evening, and one hold takes almost four seconds. Nothing has crashed. But now there are twelve thousand inside, all of them waiting for a bank. | *bank:* The bank card's bar stretches to 3.8 s. Cards keep coming at the same rate and the hall fills to the walls: 12,000. |
| p1205 | On the corner, people stare at a spinner while free cars drive past. | *spinner:* The corner: every phone shows the same turning ring. A free car drives by, roof light on, and out of the frame. |

On screen: `€18.50` · `400 ms` · `3,000 A SECOND` · `1,200` · `3.8 s` · `12,000`.

### 13 · the-line · 6:25–7:02

The queue: accepting work apart from doing it.

| Line | Words | Picture |
|---|---|---|
| p1301 | The way out is to stop making people wait for the work. Check the request, write it down, put it in a line, and answer. | *down:* The strip of errands slides out of the box. The round card is stamped 9042, becomes a job slip, MATCHING, and goes out of the back of the box. |
| p1302 | The line is a message queue: Kafka, or RabbitMQ. It is kept on disk. Requests join at one end, and workers take them off the other, as fast as they can manage. | *queue:* A long tray runs away from the box, slips standing in it in order; at the far end three workers lift them out one at a time. Logos Kafka and RabbitMQ. |
| p1303 | The phone gets its answer in twenty-eight milliseconds. Two-oh-two: accepted, not finished. Matching. | *twenty-eight:* A reply card runs up to the corner: 202. On the round rider's phone the ring turns into a small car driving in place, MATCHING. A timer: 28 ms. |
| p1304 | Three thousand a second, each staying twenty-eight milliseconds, makes eighty-four inside. If the bank slows down now, the line gets longer, and the building stays almost empty. | *eighty-four:* The hall again, nearly bare: 84. The bank's bar stretches as before; the tray outside grows longer, and the count stays at 84. |

On screen: `9042 · MATCHING` · `202` · `28 ms` · `84`.

### 14 · double-tap · 7:02–7:26

Doubles from one rider are solved here, which leaves the real problem bare.

| Line | Words | Picture |
|---|---|---|
| p1401 | People in the rain don't trust a spinner. After a second, they tap again. | *again:* One street on, another rider, a plain marker with one bar of signal: a ring turns on the phone; the button sinks once more, and a second, identical card falls through the pavement. |
| p1402 | So before the phone sends a ride, it stamps a key on it, and a second tap carries the same key. The server has seen that key. Same ride, no second car. | *same:* The two cards side by side with the same key stamped on both, Idempotency-Key: b20d. The second slides onto the first and they become one. In the line there is still one slip from that phone. |
| p1403 | That stops one rider from booking two cars. It does nothing about two riders booking one. | *riders:* Back on the corner: the round marker and its line. Then the square marker lights beside it, its own line reaching for the same car. |

On screen: `Idempotency-Key: b20d`.

### 15 · both-free · 7:26–8:00

The bug, seen from inside: no one did anything wrong.

| Line | Words | Picture |
|---|---|---|
| p1501 | Which brings us back to the corner. Two workers take two rides off the line at the same moment. | *Two:* Two workers side by side; one lifts the round slip off the front of the line, the other the square slip right behind it, in the same instant. |
| p1502 | Time has passed, so each asks Redis again for the nearest free car, and each gets a true answer: seven-fourteen. If each now simply wrote that down, both phones would light up. | *seven-fourteen:* Both go to the same slot, 714 · FREE, and each comes back with its own copy of it. *phones:* On the corner above, faint: both phones with 714 · 3 MIN, and two faint lines on one door. The opening, as it would be. |
| p1503 | Nobody has lied, and nothing is broken. There is a gap between reading and writing, a few thousandths of a second wide, and a second request has stepped into it. | *gap:* The same moment as two strips, one above the other: READ … WRITE. The space between the words opens wide and lights; the second strip's READ falls inside it. Both WRITEs are still empty outlines. |
| p1504 | That is a race condition. It is what emptied Flexcoin. | *Flexcoin:* Flexcoin's row slides in under the strips: the same gap, with thousands of READs in it. |

On screen: `714 · FREE` · `714 · 3 MIN` · `READ` · `WRITE` · `3 ms`.

### 16 · smaller-gap · 8:00–8:32

The two fixes a viewer would think of, and why they leak.

| Line | Words | Picture |
|---|---|---|
| p1601 | The first thing everyone tries is to look again, just before writing. The gap gets thinner. It is still there. | *again:* The strip: READ … READ · WRITE. The lit gap is a sliver, and one thin card still slips through it. |
| p1602 | The second is to lock the car in Redis, in one step: set it only if nobody has. That works, most nights. But Redis copies itself to its standby a moment late. If it dies in that moment, the standby wakes up without the lock, and hands it out again. | *lock:* Real code at the slot: SET lock:714 9042 NX, and the answer OK. A second one, SET lock:714 9043 NX, is answered (nil). Beside it a second store, STANDBY, whose copy lags: no lock on it yet. *dies:* The first store goes dark. The standby lights up; the square slip asks it the same, SET lock:714 9043 NX, and this time the answer is OK. |
| p1603 | The final answer has to come from something that cannot forget it. | *final:* The camera leaves both and travels on to the one heavy table from before, at the far end. |

On screen: `READ` · `WRITE` · `SET lock:714 9042 NX` · `OK` · `SET lock:714 9043 NX` · `(nil)` · `STANDBY`.

### 17 · one-row · 8:32–9:24

The mechanism the video is about: one place where requests take turns.

| Line | Words | Picture |
|---|---|---|
| p1701 | So the last word goes to Postgres, slower and more careful. To Postgres, car seven-fourteen is one row in a table. | *row:* The cars, close. One row lifts out and fills the frame: 714 · free. |
| p1702 | Before a worker may change that row, it has to lock it. One worker gets the lock. The other one waits. | *lock:* The round slip and the square slip arrive, SELECT … FOR UPDATE on both. A bar closes across the row with the round slip inside it. The square slip stops outside. |
| p1703 | The first one looks: the car is free. It marks it taken, writes ride nine oh four two among the rides, and commits. Postgres does not say yes until that is on disk, so cut the power now, and the ride is still there. | *writes:* Inside the bar the row is read, free, and changed: 714 · taken. Under it, in the rides, a line is written: 9042 · car 714 · active. One mark presses both into the log strip: COMMIT. *power:* The lights go out. When they return, both lines are still there. |
| p1704 | The lock opens. The second worker finally sees the row, and now it says taken. So it asks for the next car, and gets eight-oh-nine. | *taken:* The bar opens. The square slip slides in, reads taken, backs out, and comes back from the light store with 809. On the street the faint line lets go of the door and swings, solid now, to the second car. |
| p1705 | And in case a programmer ever forgets the lock, the rides have a rule of their own: one active ride per car. A second one is simply refused. | *rule:* Along the edge of the rides, real code: UNIQUE INDEX ON rides (car) WHERE active. A stray slip without a lock tries to write 9043 · car 714 · active, and is thrown off: duplicate key. |

On screen: `714 · free` · `714 · taken` · `9042 · car 714 · active` · `SELECT … FOR UPDATE` · `COMMIT` · `809` · `UNIQUE INDEX ON rides (car) WHERE active` · `duplicate key`.

### 18 · who-tapped-first · 9:24–9:56

The answer to the title's picture, and the surprise: first to ask is not first to arrive.

| Line | Words | Picture |
|---|---|---|
| p1801 | So who got the car? Rider four eight two one. And the other one tapped first. | *tapped:* The opening again, slowly, with clocks: the square button at 17:59:30.000, the round one at 17:59:30.012. |
| p1802 | Twelve milliseconds earlier. But that message went through a crowded mast, waited at a busy server, and came into the line behind. | *crowded:* Both paths laid side by side from phone to row: the square one runs through a crowded mast and stands at a server with a crowd at its door. When it comes to the one line, the round slip is already in it; the square one goes in behind. |
| p1803 | A backend cannot know who asked first. It knows who reached the row first, because the row is where it makes everyone take turns. | *row:* The two clock times fade. What stays is the order at the row: round, square. |
| p1804 | Redis finds. Postgres decides. The fast answer is allowed to be wrong, because there is one place that is not. | *decides:* The two stores, one light and quick, one heavy. From the first, many thin lines to many cars; from the second, one thick line to one car. |

On screen: `17:59:30.000` · `17:59:30.012`.

### 19 · pull-back · 9:56–10:48

The rest of the backend roadmap in one move, each with the reason it exists, and the way into the other episodes.

| Line | Words | Picture |
|---|---|---|
| p1901 | One point four seconds after the tap, the card is held, the phone buzzes, and seven-fourteen turns around. Now pull back, because all of this has to run somewhere. | *pull:* The round rider's phone: 714 · 3 MIN, this time alone. On the street 714 turns toward the corner. Then the camera moves back, and the whole machine under the block is in one picture for the first time. |
| p1902 | Every box you saw travels in a container, usually Docker, packed with everything it needs, so it runs the same on any machine. | *container:* A case closes round each piece, one after another; Docker's logo. |
| p1903 | One copy of each would have drowned tonight. Kubernetes had eight copies of the ride code running when the rain began, and ninety-six a minute later. | *Kubernetes:* The ride code's case doubles: 8, 16, 32, 64, 96; Kubernetes' logo. |
| p1904 | They run on rented machines, in a cloud, in more than one building, because buildings burn. | *buildings:* Further back: the cases stand on the floors of a building, and a second building beside it holds the same. Logos AWS, Google Cloud, Azure. One window of the first glows for a second. |
| p1905 | New versions come in on a belt that builds each change, tests it, and lets it out a little at a time. | *belt:* A rail runs into the buildings: a small case is put together, passes under a tick, and lands in 5 of the 96 places; 5%; GitHub Actions' logo. |
| p1906 | And all of it is watched, because the first to know that something broke should not be someone standing in the rain. | *watched:* Thin lines rise from every piece to one wall of moving traces; Prometheus and Grafana. |

On screen: `714 · 3 MIN` · `8 → 96` · `5%`.

### 20 · final-answer · 10:48–11:02

The opening's picture, resolved.

| Line | Words | Picture |
|---|---|---|
| p2001 | Rider four eight two one gets in. A minute later, eight-oh-nine pulls up for the other one. | *gets:* 714 at the curb, one line on its door; the door closes and the round marker is inside. 809 comes round the corner to the square marker. |
| p2002 | And that is a backend: thousands of fast guesses a second, and one place where the answer is final. | *backend:* The block lowers like a hood. For a last moment, through the closing edge: many quick lights, and one row that stays lit. Then only the wet street. |

On screen: `714` · `809`.

<!-- /sheet -->

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| Flexcoin: 2 March 2014, 896 BTC from the hot wallet, closed; "By sending thousands of simultaneous requests, the attacker was able to 'move' coins from one user account to another until the sending account was overdrawn, before balances were updated" | The company's statement as quoted by [ESET, 5 March 2014](https://welivesecurity.com/2014/03/05/bitcoin-bank-flexcoin-shuts-down-after-attackers-loot-570000-from-hot-wallet) | Checked. The value ($570,000 to $600,000) differs by source, so it is not said |
| A place is stored as a 52-bit geohash in a sorted set; a search checks 1 + 8 areas | [Redis, GEOADD](https://redis.io/docs/latest/commands/geoadd/) | Checked. Cars sharing first digits are close; not every close pair shares them, hence "mostly" in p1003 |
| Redis replication is asynchronous by default | [Redis, replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/) | Checked |
| A lock taken in the master can be lost when it crashes before the write reaches the replica, and a second client then gets it | [Redis, distributed locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/) | Checked: its own example, step for step |
| Uniqueness among some rows is a partial unique index: `CREATE UNIQUE INDEX … WHERE …` | [PostgreSQL, partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html) | Checked |
| `SELECT … FOR UPDATE` holds the row until the transaction ends; others wait | [PostgreSQL, explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html) | Checked |
| A normal commit waits for its log records to reach permanent storage | [PostgreSQL, asynchronous commit](https://www.postgresql.org/docs/current/wal-async-commit.html) | Checked |
| 202 accepted, not completed · 401 no valid credentials · 403 understood and refused | [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) | Checked |
| Crowd inside = arrivals × time inside | Little's law; every figure in the table | Calculated |
| Postgres "wears out" on 16,667 writes a second | Illustrative. A large, tuned server can take it: the script says it is busy and shares the machine with payments, not that it cannot | Wording kept careful |

## What your review of 1 December changed

| Your point | What it is now |
|---|---|
| `UNIQUE (car)` can never fire on a table with one row a car | The lock is on the row in **cars**; the ride is written into **rides**, where the rule stands as a partial unique index: `UNIQUE INDEX ON rides (car) WHERE active`. A stray slip is refused with `duplicate key` (scene 17) |
| `0.8 s AGO` is a false plant | Dropped. Scene 11 plants the real cause, that reading takes nothing away: a thousand ask and all are told 714, free. Scene 15 is the gap between reading and writing, which is Flexcoin's bug exactly |
| `FREE` came from nowhere | Every report says where the car is **and whether it is free** (scene 8); the sorted list holds the free cars (scene 10) |
| "Hang a flag" invites "use SETNX" | It is an atomic lock now, `SET lock:714 9042 NX`, with `(nil)` for the second; what fails is the failover, as Redis describes it (scene 16) |
| One line cannot be longer for one slip | All of the delay is before the line: a crowded mast, a busy server; the square slip goes in behind (scene 18) |
| The opening is a danger told as an event | Scene 3 takes the evening back before the taps ("one thing wrong in it, and two strangers are promised the same car"), and scene 15 shows the two lines faint, as they would be |
| `rider: 4821` in the message | In scene 6 the typed line is struck out once the seal is read: "only the sealed number counts" |
| "backend" at 0:48, the hood at 0:58 | A seam of light at 0:14, the hood at 0:39, the word at 0:41; Flexcoin is shorter |
| Phonetic spellings in the subtitles | Names are written as they are read. The voice's spellings of NGINX, JWT and ASP.NET are in `RESPELL`. **FastAPI and RabbitMQ have no rule:** the same narrator has spoken both on the two VibeLens boards, and a rule would set those two recorded lines on each board aside. They sound right there |

You heard FastAPI and RabbitMQ on VibeLens and they are good, so they stay without a rule. Numbers stay in words ("car seven-fourteen", "four-oh-one"), in the subtitles too, as you decided.

Later the same day, with episode 2's review: the rider who taps twice in scene 14 is another rider, one street on (key `b20d`), since nothing on rider 4821's phone is late or sent twice.

## Decisions for you

1. **Title and thumbnail**, above. The board carries title 1.
2. **The opening.** Flexcoin is the same bug as the twist, and I found no video on it. Recommended as written.
3. **Scene 10, the squares** (47 s), is the one look inside a tool. It is the scene most likely to be cut for pace and the one a developer will remember. Recommended to keep.
4. **Euros or dollars.** €18.50 comes from the series' European city. For a mostly American audience `$18.50` is shorter to say. I kept euros.
5. **The sting.** None is planned: the lifting block does that work. Say if you want a title on screen there.

## Left out on purpose

Search and analytics stores; REST, gRPC and GraphQL compared; sharding; outbox and exactly-once delivery; partitioning riders so that they never race; any claim that a small app needs Redis or a queue.

## Shorts

Each has its subject in the middle of the frame, so a vertical camera still reads it.

1. **Who tapped first** (scenes 15, 17, 18): two true answers, one row, the one who tapped first loses.
2. **Never look at fifty thousand** (scene 10): the city cut into four, again and again.
3. **Count the crowd** (scenes 12, 13): the same hall at 12,000 and at 84.
4. **401 or 403** (scene 6): two refusals that are not the same.

## Description and tags (draft)

> Two strangers ask for a ride twelve milliseconds apart, and both phones promise the same car. Following one tap shows how a backend works: reverse proxy (NGINX, Envoy, Kong), authentication and authorization (JWT, 401 and 403), application code (Spring Boot, FastAPI, ASP.NET, Go), Redis and geohash, PostgreSQL, message queues (Kafka, RabbitMQ), race conditions and row locks, and then Docker, Kubernetes, the cloud, CI/CD and observability. The app and its numbers are made up; Flexcoin is real. Logos belong to their companies.

Tags: backend, backend explained, backend ecosystem, backend roadmap, how backend works, backend development, backend architecture, system design, race condition, row lock, database transactions, redis, postgresql, kafka, nginx, jwt, message queue, docker, kubernetes.

## Next

1. You agree the title, the first thirty seconds and this script, or rewrite it: the pace and the wording are yours.
2. You pick a look ([the frames to try it on](../look-test-frames.md)).
3. Voice, with the channel's narrator; scene times then come from the clips.
4. Per scene: a staging plan on the real clock, the four plan reviewers, then staging. The look's code is written while staging, not before.
5. **Pilot first:** scenes 1 (two taps), 10 (the squares) and 17 (one row): the street, the city and the close-up. You review them before the other seventeen are built.
