# Episode 5 · Full-Stack · full plan

Script v1, 2026-12-01. Script, sentence-and-picture sheet, locked numbers, sources and decisions. Board `uth-5-fullstack` carries the same nineteen scenes with this narration. **Nothing is voiced, drawn or rendered, and the look is not picked**, so the pictures say what is on screen and what happens to it, never a material or a style. It follows the [series plan](../series-plan.md).

The board and the tables below are written from [scripts/uth/ep5-fullstack.mjs](../../../scripts/uth/ep5-fullstack.mjs) (`node scripts/uth/ep5-fullstack.mjs` for the board, `--sheet` for the tables). Once the narration is edited in the app, the board owns it.

**This replaces the outline** ("One Tap, Four Worlds", one ride told once more through all four layers). A recap has nothing to find out. This one has: a fault that cannot be found in any of the four layers, only between two of them, and the four layers are its suspects.

## The episode in one paragraph

A car waits at an empty corner. The rider was told there were no cars, then charged five euros for not being there, two hundred more had the same in the same minute, and in the whole system there is not one error. It is a whodunit with four suspects, and every alibi is good: the phone waited thirty seconds and let a person go in out of the rain; the queue kept the job, as a queue must; the cloud lost a building and nothing else; the dashboards counted what went wrong, and nothing did. A spacecraft was lost at Mars the same way, between two programs that both ran. Only a trace of that one ride shows it, as two bars that should end together: the phone had promised to wait thirty seconds, the queue had promised to keep the job, and nobody had said until when. Twenty-eight seconds lay between. The fix is one word, and it takes five small changes in five places, none of which does anything without the others. That is what full-stack means: somebody who owns the space between the parts.

**One search, one twist, last:** a promise without an end. **One look inside a tool:** how a trace is made without anyone in charge of it. **One lesson for the first day:** thirty pieces have four hundred thirty-five gaps, three pieces have three.

**After it the viewer can** explain how a system fails while every part works, read a simple trace, say what a deadline is and why it travels with the request, and why a small system has fewer places for that to happen.

## Title, thumbnail, first thirty seconds

To agree before blocking.

**Titles to test (three, in Test & compare):**

1. **Every Part Worked. The Ride Still Vanished.** (launch). A contradiction with a ride in it.
2. **The Bug That Wasn't in Any of the Code** For developers.
3. **What a Full-Stack Engineer Actually Does** Names the topic, for search.

No near duplicate turned up in a search on 1 December; the mechanism (a caller that gives up before the one it called) is described in books and articles, and I found no video that tells it.

**Thumbnails,** lettered by the image model, one per title:

- **A.** A cab at a curb, nobody on the pavement. `NOTHING` / `FAILED.` *In the video: 0:00.*
- **B.** A row of lamps, every one on, over a cab at an empty curb. `0 ERRORS.` / `1 RIDE GONE.` *0:29.* (The two bars come at 3:32: too late for a thumbnail.)
- **C.** Four lit places, and the dark strips between them. `IT'S` / `IN BETWEEN` *0:29, and 1:00.*

**The first thirty seconds** are scenes 1 and most of 2: the empty corner in the first frame, the charge by 0:14, and by 0:30 the fact that makes it a puzzle, that nothing failed.

**Two other openings, if this one does not hold:** start on Mars (scene 3), which is the better known story and is told often; or start on the two bars (scene 11) as a picture nobody can read yet.

## Structure

| Chapter | Scenes | What is asked | What it earns | Seen on the street as |
|---|---|---|---|---|
| The complaint (0:00) | 1–4 | how can both be true? | Mars; four suspects | a car and nobody |
| Four alibis (1:15) | 5–9 | the phone, the backend, the cloud, the watchers | a timeout as kindness; a queue that lends out its jobs; a failover that loses nothing; a success that was none | a rider let go into the dry |
| One number (3:02) | 10–11 | look at the ride instead of the parts | a trace; two bars | — |
| Twenty-eight seconds (3:43) | 12–13 | what lies between | the twist; a word with two meanings | a car sent to nobody, and a charge |
| Until (4:35) | 14–17 | how is it fixed, and by whom | deadlines, cancelling, one cut through everything | the same corner with nothing in it |
| Three pieces (6:14) | 18–19 | what does it say about day one | gaps grow faster than parts | the same corner with someone there |

1,087 words, about **6:56** at the narrator's pace. It is the shortest of the five, and it is not padded toward a length.

Planted and paid off: the dark strips (4 → 9 → 12 → 17) · the slip read from both sides (3 → 13) · 28 ms (6) and 28 s (12) · the ring that was never drawn (12 → 14) · every lamp on (2 → 13) · the crossed-out car, which was a guess: a timeout is not a no (5 → 14) · one corner, three times (1 → 15 → 19) · the block lifts (2) and closes (19).

## Numbers, locked

They agree with one another and with the [series' table](../series-plan.md#locked-numbers). All illustrative except the Mars Climate Orbiter's.

| What | Number |
|---|---|
| The ride | rider 3360 (triangle) · ride 9107 · car 551 · key `c41e` |
| The tap | 18:04:10, accepted in 28 ms |
| The phone lets go | 30 s later: 18:04:40 |
| The twin writes | 18:05:08, 68 s after the fire, 28 s after the phone let go |
| The job is taken | 18:05:12, after 62 s in the line |
| The car | at the corner 18:09:12; fee of €5.00 due 18:11:12 |
| How many | 206 cars came to nobody; most riders who were told no tapped again and stayed |
| The stamp | 30,000 ms; 29,990 at the door; 29,972 in the line |
| Gaps | 30 × 29 / 2 = 435; 3 × 2 / 2 = 3 |
| Launch night | 50 riders, 12 cars, 3 pieces |
| Mars | 23 September 1999; pound-seconds for newton-seconds; factor 4.45 |

## Said aloud, and only shown

**Said:** full-stack · queue · trace · deadline · pound-seconds, newton-seconds.

**Shown only:** `202` · `setTimeout(giveUp, 30_000)` · `traceparent: 00-0af76519…-b7ad6b71…-01` · `status: "matched"` · `wait: 30 s` · `grpc-timeout: 29990m` · `expiration: "29972"` · `DELETE /rides` · `Idempotency-Key: c41e` · `if (ride.told)` · `arrived_unmet_total 206`.

**Real logos to collect once there is a look (10):** NASA, React, NGINX, JWT, RabbitMQ, AWS, Prometheus, Grafana, OpenTelemetry, gRPC. They are met in passing, each at its own place, and none of them is a swap for another.

**One picture to collect:** NASA's own picture of the Mars Climate Orbiter.

## Narration and pictures

<!-- sheet: written by scripts/uth/ep5-fullstack.mjs --sheet -->

### 1 · empty-corner · 0:00–0:16

The title's picture from the first frame: the ride arrived and nobody was there.

| Line | Words | Picture |
|---|---|---|
| p0101 | Nine minutes past six. The rain has stopped. A car is waiting at an empty corner. | *Nine:* From the first frame: car 551 at a curb on a wet, quiet street, its indicator blinking. On the pavement beside it nobody; only a faint triangle where a marker stood. 18:09:12. |
| p0102 | The rider has gone. Their phone told them there were no cars. | *phone:* The triangle rider's phone in another place, under a roof: a map with no car on it, and a car sign crossed out. |
| p0103 | Two minutes later it charges them five euros, for not being there. | *charges:* On the same phone a small slip slides up: −€5.00. 18:11:12. At the corner the indicator goes off, and the car pulls away. |

On screen: `551` · `18:09:12` · `18:11:12` · `−€5.00`.

### 2 · two-true-things · 0:16–0:34

The puzzle: both statements hold, and nothing has failed.

| Line | Words | Picture |
|---|---|---|
| p0201 | So here is the complaint. Your app told me there were no cars. Then it sent one, and charged me for it. | *complaint:* Three states of one phone side by side, each with its time: the crossed-out car, 18:04:40; car 551, 18:09:12; −€5.00, 18:11:12. |
| p0202 | Both halves are true. And in the whole system there is not one error. Every part did exactly what it was built to do. | *error:* The block lifts like a hood. Under it every piece with a lamp, and every lamp is on. A light runs along them, looking; it finds nothing. Between the pieces it is dark, and the light does not go there. |

On screen: `18:04:40` · `18:09:12` · `18:11:12` · `−€5.00` · `0`.

### 3 · mars · 0:34–0:57

A real event with the same shape as the twist: two working parts, one number, two meanings.

| Line | Words | Picture |
|---|---|---|
| p0301 | It has happened with more than five euros. In September nineteen ninety-nine, after nine months on the way, a spacecraft reached Mars, and was never heard from again. | *spacecraft:* NASA's own picture of the Mars Climate Orbiter as a print; 23 SEPTEMBER 1999. Its track is drawn toward the planet, passes too low, and ends. NASA's real logo. |
| p0302 | One program on the ground gave out its numbers in pound-seconds. The program that read them expected newton-seconds. | *pound-seconds:* Two machines, one handing a slip to the other: the slip says 1.0. On the sender a unit, lbf·s; on the reader, N·s. |
| p0303 | Both programs ran. They did not mean the same thing by the same number. | *same:* The slip between the two: 1.0 on both sides, and under it 4.45. Both lamps are on. |

On screen: `23 SEPTEMBER 1999` · `lbf·s` · `N·s` · `4.45`.

### 4 · the-gap · 0:57–1:15

The promise: a search through the whole stack.

| Line | Words | Picture |
|---|---|---|
| p0401 | It takes somebody who can look into every layer to find a mistake like that. The word is full-stack. | *layer:* The block is lifted. In a row: a phone; a line of slips; a building and its twin; a wall of lamps. Between them it is dark. |
| p0402 | There are two hundred like it that evening, all from the same minute. Follow one of them. One ride, and four places where it could have been lost. | *two:* The street from above: here and there a car stands at a corner with its indicator on, and nobody. 206. They go out, all but one. *places:* One thin track with a triangle on it runs through all four places, and out to the empty corner. |

On screen: `206` · `9107`.

### 5 · the-phone · 1:15–1:45

The first alibi: a timeout is kindness.

| Line | Words | Picture |
|---|---|---|
| p0501 | First, the phone. Four minutes and ten seconds past six, in the middle of the storm, the rider taps. The screen says matching at once: it shows what it expects, and asks. | *taps:* 18:04:10. The triangle phone: the button sinks, MATCHING stands there faint, a card with a triangle leaves, on it the key c41e. Logo React. |
| p0502 | Then it waits. After about ten seconds without news, people turn to something else; that has been known since the sixties. This phone gives it thirty, says there are no cars, and lets them go. | *waits:* A ring on the phone runs down, rain on the glass; a mark on it at 10 s, where the street behind comes into focus; on to 30 s. At the end: the car sign, crossed out. 18:04:40. |
| p0503 | Somebody chose those thirty seconds, and chose well. The phone is fine. | *chose:* The line of code it comes from, setTimeout(giveUp, 30_000), with a lamp beside it, on. |

On screen: `18:04:10` · `MATCHING` · `Idempotency-Key: c41e` · `10 s` · `30 s` · `18:04:40` · `setTimeout(giveUp, 30_000)`.

### 6 · the-line · 1:45–2:10

The second alibi: a queue that keeps.

| Line | Words | Picture |
|---|---|---|
| p0601 | Next, the backend. The request came through the door and past the gate, and was answered in twenty-eight milliseconds: accepted. It was written into the queue, on disk, so that it could not get lost. | *door:* The triangle card goes under a door, past a gate that looks at its seal, and lands as a slip in the line: 9107. Back up the way runs a 202, 28 ms. Logos NGINX, JWT, RabbitMQ. |
| p0602 | Even a worker only gets a job on loan. Until it says done, the queue keeps the job, and would give it to someone else. It never forgets. The backend is fine. | *loan:* A worker is given another slip, and its outline stays in the line; the worker goes dark, and the slip is solid in the line again. 9107 lies where it lay. A lamp, on. |

On screen: `202` · `28 ms` · `9107`.

### 7 · the-building · 2:10–2:35

The third alibi: a failover that loses nothing.

| Line | Words | Picture |
|---|---|---|
| p0701 | Then the cloud. At four minutes past six, one of its buildings burned. The database moved to its twin in another, which takes about a minute. That night, sixty-eight seconds. Nothing was lost, and nothing was written twice. | *burned:* 18:04:00. Zone A glows and goes dark; Zone B and the lamp of a small third site agree that it is gone. A mark lifts off one heavy table and travels to its twin in Zone B; a clock runs to 68 s. 18:05:08. Logo AWS. |
| p0702 | And when the twin came up, the workers did what they were built to do. They went through everything that had been waiting. The cloud is fine. | *workers:* The twin presses rows, one after another; the line shortens from the front. A lamp, on. |

On screen: `18:04:00` · `ZONE A` · `ZONE B` · `68 s` · `18:05:08`.

### 8 · all-green · 2:35–2:52

The fourth alibi: what is measured is true, and misses it.

| Line | Words | Picture |
|---|---|---|
| p0801 | And the people watching it all? Every line is flat. No errors. No failed rides. This one even counts as a success: requested, matched, car arrived. | *success:* A wall of lines, all flat, all green. In a row of finished rides, 9107 with three small ticks: a tap, a car, a curb. Logos Prometheus, Grafana. |
| p0802 | They count what went wrong, and nothing did. To the dashboards, it is one of the good ones. | *good:* The same three ticks; behind them, small, the empty corner with the car at it. |

On screen: `9107` · `0`.

### 9 · four-alibis · 2:52–3:02

The search has failed, because it looked inside.

| Line | Words | Picture |
|---|---|---|
| p0901 | Four teams, four alibis, and a car at an empty corner. | *alibis:* The four places with their four lamps, all on; above them, small, the car and the empty pavement. |
| p0902 | You could look at any one of these parts for a year, and never find it. | *year:* A light goes into each place in turn, and comes out with nothing. Between the second place and the third a dark strip, where the light does not go. |

On screen: nothing written.

### 10 · one-number · 3:02–3:32

The one look inside a tool: how a trace is made without anyone in charge of it.

| Line | Words | Picture |
|---|---|---|
| p1001 | So stop looking at parts. Look at the ride. When it leaves the phone it is given a number, and everything that touches it writes down three things: that number, when it got the ride, and when it let go. | *number:* The triangle card leaves the phone with a line of type on it: traceparent: 00-0af76519…-b7ad6b71…-01. At each place it passes, a small note is written: the number, an arrow in, an arrow out. |
| p1002 | The notes all go into one drawer, among millions of others, and nobody sorts them. But ask for the number, and they fall into place by themselves, one under the other, on one clock. That is a trace. | *fall:* From every place the notes drop into one drawer, mixed with millions of others. The number is asked for; its few notes lift out and settle as bars, one under the other, over a ruler of seconds. Logo OpenTelemetry. |

On screen: `traceparent: 00-0af76519…-b7ad6b71…-01` · `18:04` · `18:05`.

### 11 · two-bars · 3:32–3:43

The evidence, seen before it is explained.

| Line | Words | Picture |
|---|---|---|
| p1101 | Here is the phone. It holds on for thirty seconds. And here is the queue. It holds on for sixty-two. | *thirty:* Over the ruler, the phone's bar from 18:04:10 to 18:04:40; under it the line's bar from the same place to 18:05:12. |
| p1102 | Two bars that should end together. They do not. | *together:* The other bars fade. A light runs along the ruler: at 18:04:40 the upper bar stops, and the lower one goes on. |

On screen: `18:04:10` · `18:04:40` · `18:05:12` · `30 s` · `62 s`.

### 12 · twenty-eight · 3:43–4:07

The twist: the fault is a promise without an end.

| Line | Words | Picture |
|---|---|---|
| p1201 | The phone promised to wait thirty seconds. The queue promised to keep the job, and never said until when. | *until:* On the upper bar, at its end, a small closed ring: 30 s. On the lower bar, at the same place, a ring that was never drawn. |
| p1202 | The phone let go. Twenty-eight seconds later the twin came up, and the job was still there, as good as new. | *Twenty-eight:* The space between 18:04:40 and 18:05:08 lights: 28 s. In it the slip 9107 lies in the line, clean, its triangle bright; above it the corner, where the faint marker goes out. |
| p1203 | In twenty-eight milliseconds this ride was accepted. In twenty-eight seconds it was lost. The rider had stopped waiting, and nobody told the line. | *told:* Two rulers one over the other, 28 ms and 28 s; on the long one the phone, dark, and the slip moving up to the front of the line. No thread runs from the one to the other. |

On screen: `18:04:40` · `18:05:08` · `28 s` · `28 ms`.

### 13 · same-word · 4:07–4:35

The second half of the complaint, and the opening's event again: one word, two meanings.

| Line | Words | Picture |
|---|---|---|
| p1301 | The rest follows by itself. A worker takes the job and gives it car five fifty-one. The news goes out on an open line, to an app that has been closed. | *news:* 18:05:12. The slip is lifted off; a row is written, 9107 and 551. A dot runs out on a line toward the triangle phone, whose screen is dark, and stops at its edge. |
| p1302 | Then the part that charges reads one word: matched. To the worker, matched means a car is taken. To the part that charges, it means a rider knows about it. | *matched:* One slip with status: "matched" on it, handed from a worker to a till. On the worker's side of it a car with a lock; on the till's side a phone with a tick. |
| p1303 | The same word, two meanings. Nobody has seen an error yet. | *meanings:* The till opens: −€5.00. Its lamp, and all the others, are green; for a moment the slip is the one of Mars, with 1.0 on both sides. |

On screen: `18:05:12` · `status: "matched"` · `9107` · `551` · `−€5.00`.

### 14 · until · 4:35–5:07

The fix: the end of a promise travels with the request.

| Line | Words | Picture |
|---|---|---|
| p1401 | The fix is one word: until. | *until:* The ring that was never drawn closes on the lower bar. |
| p1402 | The phone stamps on its request how long it will wait. The stamp goes with the ride, through the door, the code, the queue and the worker, and each of them takes off the time that it has held it. It is called a deadline. | *stamps:* The triangle card with a small ring and a line of type on it, wait: 30 s. Past the door the call into the code says grpc-timeout: 29990m; the slip in the line says expiration: "29972", and goes on running down while it lies there: 20000, 10000, 0. It greys where it lies. Logos gRPC and RabbitMQ, each at its own place. |
| p1403 | And when the phone gives up, it says so, with the same key: never mind. To the rider it no longer says there are no cars. It says what it knows: no answer in time. | *key:* At the moment the ring on the phone is empty a second card leaves it, with the same key, c41e, and takes the first one out of the line. *knows:* On the phone the crossed-out car sign gives way to a clock that has run out. |

On screen: `wait: 30 s` · `grpc-timeout: 29990m` · `expiration: "29972"` · `DELETE /rides` · `Idempotency-Key: c41e`.

### 15 · run-it-again · 5:07–5:35

The fix, seen: the same night without the fault.

| Line | Words | Picture |
|---|---|---|
| p1501 | Run the night again. The building burns. The phone waits thirty seconds, says there was no answer, and takes its request back. | *burns:* 18:04:00, 18:04:10, 18:04:40, each as its place lights: the glow, the tap, the clock that has run out; the second card sets out from the phone. |
| p1502 | Suppose that message is lost in the rain. The twin comes up, the line starts to move, and when the turn of this job comes, there is no time left on its stamp. It is dropped. | *lost:* The second card does not arrive. 18:05:08: the mark reaches the twin; the slip comes to the front of the line, its ring empty, and falls away. |
| p1503 | Nobody drives to the corner. And nobody is charged for not being there. | *corner:* The corner at 18:09:12: wet, empty, quiet. Car 551 passes through the frame with its roof light on, and stops further on, at a round marker. |

On screen: `18:04:00` · `18:04:10` · `18:04:40` · `18:05:08` · `18:09:12`.

### 16 · five-small-changes · 5:35–5:57

What full-stack work looks like: one narrow cut through everything.

| Line | Words | Picture |
|---|---|---|
| p1601 | Count what that took. A stamp in the app, and an honest sentence. A line in the code that passes it on. An expiry in the queue. A check before anyone is charged. And on the wall one more line, for cars that came to nobody. | *stamp:* One thin line goes down through the phone, the code, the queue, the till and the wall; at each a single line of type is set in as it is named, and lights. On the wall a new line appears, and stands at 206. |
| p1602 | Five small changes, an afternoon each. None of them does anything without the others. | *None:* The five light together. One goes out, and the thin line is dark from there on down. It comes back. |

On screen: `wait: 30 s` · `grpc-timeout` · `expiration` · `if (ride.told)` · `arrived_unmet_total 206`.

### 17 · who-owns-it · 5:57–6:14

The thesis: full-stack is the space between.

| Line | Words | Picture |
|---|---|---|
| p1701 | No team was wrong, so no team would ever have fixed it. The thirty seconds belong to one of them, the sixty-eight to another. The gap belonged to nobody. | *gap:* The four places, each in its own light; 30 s hangs in one, 68 s in another. The strip between them is dark. |
| p1702 | That is what full-stack means. Somebody who owns the space between the parts. | *space:* The strips light, one after another, and a line runs through all of them, from the phone to the corner. |

On screen: `30 s` · `68 s` · `28 s`.

### 18 · count-the-gaps · 6:14–6:42

The lesson for anyone starting: gaps grow faster than parts.

| Line | Words | Picture |
|---|---|---|
| p1801 | It also tells you something about the first day. Count the pieces of tonight: thirty or so. Any two of them can disagree about something. That is more than four hundred places for a ride to fall. | *disagree:* Thirty pieces on a ring, unlabelled; lines drawn from each to each until the middle is a web: 435. |
| p1802 | On launch night there were fifty riders, twelve cars, and three pieces. One program, one database, and one button that ships it. Three places. | *launch:* The same street on a dry evening: fifty markers, twelve cars. Under the block three pieces, a triangle of three lines between them: 3. |
| p1803 | Every box you add solves one problem, and makes promises to all the others. | *add:* A fourth piece is set down, and three lines at once run to it; a fifth, and four. |

On screen: `30` · `435` · `50` · `12` · `3`.

### 19 · the-promise · 6:42–6:56

The opening's picture, resolved.

| Line | Words | Picture |
|---|---|---|
| p1901 | The five euros were paid back. The rider never heard about the fire, or the queue, or the twin. | *paid:* Another evening, dry. The triangle marker on its corner; on its phone a small slip, +€5.00, and a car that is coming. |
| p1902 | The parts are the easy half. A system is what they promise each other, and until when. | *promise:* The car at the curb; under it, through the last of the gap, the pieces and the thin closed rings between them. The block lowers like a hood. |

On screen: `+€5.00`.

<!-- /sheet -->

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| Lost 23 September 1999; pound-seconds where newton-seconds were expected, factor 4.45; root cause the ground file not in metric units; the interface specification had named the unit | [NASA, Mishap Investigation Board, Phase I](https://llis.nasa.gov/llis_lib/pdf/1009464main1_0641-mr.pdf) | Checked. Only the mismatch is said; no one is blamed |
| About ten seconds is the limit for keeping attention; known since Miller, 1968 | [Nielsen Norman Group](https://www.nngroup.com/articles/response-times-3-important-limits/) | Checked |
| A job is kept until it is acknowledged, and given out again when the connection is lost | [RabbitMQ, acknowledgements](https://www.rabbitmq.com/docs/confirms) | Checked |
| A per-message expiry, a string of milliseconds; expired messages are not delivered to consumers | [RabbitMQ, TTL](https://www.rabbitmq.com/docs/ttl) | Checked |
| A deadline is passed on as the time that is left, because clocks may differ | [gRPC, deadlines](https://grpc.io/docs/guides/deadlines/) · [the header](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md) | Checked |
| `traceparent`: version, trace, parent, flags; the example on screen is the specification's own | [W3C Trace Context](https://www.w3.org/TR/trace-context/) | Checked |
| Every figure in the table | Calculation | Calculated |

## Decisions for you

1. **Is this the fifth episode?** The series plan left it open until after episode 3. This is a full script for it; the two other ideas (the episodes joined into one cut, a data-engineering episode) stay in the series plan.
2. **Title and thumbnail**, above. The board carries title 1.
3. **It must stand alone.** Each alibi says in two or three sentences what the part does. A viewer who has seen the other four recognizes the fire, the queue and the twin; one who has not, needs nothing from them.
4. **The fee.** €5.00 for a no-show, with the euros of episode 1.
5. **"To the dashboards, it is one of the good ones"** is the line most likely to be quoted. Keep it.

## Left out on purpose

What each layer does in itself; service meshes, sagas and workflow engines; contract testing; push notifications (the app is closed, and the line to it with it); hiring, roadmaps and what to learn first.

## Shorts

1. **The empty corner** (scenes 1, 2): nothing failed.
2. **Pound-seconds** (scene 3): two programs, one number.
3. **Two bars** (scenes 11, 12): thirty and sixty-two.
4. **Four hundred thirty-five** (scene 18): every box you add.

## Description and tags (draft)

> A car waits at an empty corner. The rider was told there were no cars, then charged for not being there, and in the whole system there is not one error. A whodunit through every layer, the phone, the backend, the cloud and the people watching, shows what full-stack means: timeouts, message queues and acknowledgements (RabbitMQ), database failover, dashboards (Prometheus, Grafana), distributed tracing (OpenTelemetry, W3C Trace Context), deadlines (gRPC) and cancellation. The app and its numbers are made up; the Mars Climate Orbiter is real. Logos belong to their companies.

Tags: full stack, full stack explained, full stack developer, what is full stack, distributed systems, distributed tracing, opentelemetry, timeouts, deadlines, message queue, rabbitmq, grpc, system design, microservices, monolith, mars climate orbiter, debugging, software engineering.

## Next

1. Episodes 1 to 4 are out, or you decide to bring it forward: it needs none of them.
2. You agree that this is the fifth episode, its title and its script, or rewrite it.
3. Voice; scene times then come from the clips.
4. Per scene: a staging plan on the real clock, the four plan reviewers, then staging.
5. **Pilot:** scenes 1 (the empty corner), 10 (the notes fly together) and 12 (the space): the street, the tool, and the emptiness.
