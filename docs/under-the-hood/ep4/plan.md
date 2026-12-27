# Episode 4 · DevOps · full plan

Script v1, 2026-12-01. Script, sentence-and-picture sheet, locked numbers, sources and decisions. Board `uth-4-devops` carries the same twenty-two scenes with this narration. **Nothing is voiced, drawn or rendered, and the look is not picked**, so the pictures say what is on screen and what happens to it, never a material or a style. It follows the [series plan](../series-plan.md).

The board and the tables below are written from [scripts/uth/ep4-devops.mjs](../../../scripts/uth/ep4-devops.mjs) (`node scripts/uth/ep4-devops.mjs` for the board, `--sheet` for the tables). Once the narration is edited in the app, the board owns it.

## The episode in one paragraph

At six o'clock the new evening prices come on for the first time, and every fare in the city reads zero. An engineer has the fix in a minute: one line. The work is getting that line into ninety-six copies of the app that a hundred eighty thousand people are using. One July morning in 2024 a bad file passed its check and went to about eight and a half million computers at once, so the question is not whether you are wrong, but how many people see it when you are. Every tool on the way makes that number smaller: a belt instead of copying by hand, one change at a time, a sealed case, servers written down, loops that keep enough copies alive, eyes, and a line drawn beforehand. The fix passes four hundred twelve tests, goes to five copies, and breaks. Twenty seconds later it is gone by itself, and a hundred eighty-eight people have seen it. The second try reaches everyone, and no ride is cut off.

**Five jobs:** one way for code to become a version · the same everywhere · enough copies, kept alive · eyes, and an alarm · a release that can be taken back. **One number, shrinking; one twist, last:** every test passed and it still broke, because a test can only look for mistakes you have already thought of. The last test is real people, and all you can choose is how many. **One look inside a tool:** how Kubernetes works, as a light that counts.

**After it the viewer can** explain why a change that passed every test is still let out a little at a time, what makes going back possible, and what each tool from a line of code to every running copy is for.

## Title, thumbnail, first thirty seconds

To agree before blocking.

**Titles to test (three, in Test & compare):**

1. **Fixing an App While 180,000 People Use It** (launch). A job anyone can picture.
2. **Every Test Passed. It Still Broke.** The twist.
3. **How to Be Wrong in Front of Almost Nobody** The last line, for developers.

No near duplicate turned up in a search on 1 December.

**Thumbnails,** lettered by the image model, one per title:

- **A.** A phone in the rain with a fare on it. `€0.00` / `FOR EVERYONE` *In the video: 0:02.*
- **B.** A green tick over a wall of blue screens. `ALL GREEN.` / `STILL BROKEN.` *0:28 to 0:40.*
- **C.** A wall of ninety-six, five of them lit. `5` / `OF 96` *1:01: if title 3 wins, scene 3 opens on its question ("How many people see it when you are wrong?"), which brings it to 0:46.*

**The first thirty seconds** are scenes 1 and most of 2: the fare turning to zero in the first frame, a hundred eighty thousand people by 0:12, CrowdStrike by 0:20. The title's question (why not just send the fix?) is asked at 0:14 and answered at once.

**Two other openings, if this one does not hold:** start on the row of test riders and the one without a card (scene 17); or start on the eighth server (scene 5), which is the better known story and the weaker picture.

## Structure

| Chapter | Scenes | What breaks | What it earns | Seen on the street as |
|---|---|---|---|---|
| Zero euros (0:00) | 1–3 | a price; CrowdStrike | the question, as a number | €0.00 over a city |
| By hand (1:02) | 4–7 | Knight's eighth server | CI, a sealed version, small changes | people using the old line all the while |
| The same everywhere (3:12) | 8–9 | a library a year older; a checkbox nobody remembers | containers, infrastructure as code | nobody yet: one machine |
| Ninety-six (4:03) | 10–11 | eight copies, drowning | desired state, autoscaling | spinners that stop |
| Eyes (4:48) | 12–14 | a neighborhood, with every lamp green; ninety-seven emails | metrics, traces, logs, an alarm with a rope | one dark patch of the city |
| All green (5:50) | 15–17 | riders without a card | canary, automatic rollback; the twist | five phones in ninety-six |
| Second try (7:02) | 18–20 | two versions on one table | expand and contract, progressive delivery, draining | the fares come back, corner by corner |
| Almost nobody (7:58) | 21–22 | the rest | flags, secrets, on-call | the dry street |

1,350 words, about **8:35** at the narrator's pace. It is not padded or cut toward a length.

Planted and paid off: the word `card` in the fix (4 → 16) · the number with the eye (3 → 4 → 8 → 12 → 16 → 22) · the ruled line (14 → 16) · a check that is wrong itself (2 → 17) · the bell without a rope (14) and with one (21) · the opening's phone (1 → 20) · the block lifts (3) and closes (22).

## The bug, in one place

At 18:00:00 the new evening prices come on, for the first time (or yesterday would have shown it), and an evening ride is paid by the second. The old line rounds the price of one second to whole euros first: `round(0.0148) * 1250` is 0. The fix rounds last, and asks the rider's card how many decimals its money has: `round(rate * seconds, card.currency.digits)` is 18.50. Riders whose company pays by invoice have no card, so the fix fails for them. A ride asked for before 18:00 has its right fare, so ride 9042 (17:59:30, €18.50) in episode 1 stands.

## Numbers, locked

They agree with one another and with the [series' table](../series-plan.md#locked-numbers). CrowdStrike's, Knight's and the doubling rule are documented; the rest is illustrative.

| What | Number |
|---|---|
| The fares | €0.00 from 18:00:00; right everywhere at 18:08:00 |
| The bug | 0.0148 × 1250 = 18.5; round(0.0148) = 0 |
| CrowdStrike | 04:09 to 05:27 UTC = 78 minutes; about 8.5 million computers |
| Knight | 8 servers, 1 missed; 212 orders; 45 minutes; more than $460 million; 97 emails from 08:01 to 09:30 |
| Copies | 8 at 17:58:00; 16, 32, 64, 96 at 17:59:00; doubling at most every 15 s |
| Tests | 412, then 413 |
| The canary | 5 of 96 = 5.2%; 18:02:00 to 18:02:20 |
| Who saw it | 2% of 180,000 = 3,600 riders without a card; × 5/96 = 188 |
| Second try | v2.4.2 at 18:07:15 (5, then 48, then 96), everywhere at 18:08:00 |

## Said aloud, and only shown

**Said:** GitHub Actions, GitLab CI · container, Docker, Podman · Terraform, OpenTofu, Pulumi · Kubernetes · metrics, Prometheus, Grafana · trace, OpenTelemetry · log · canary · DORA, CrowdStrike, Knight Capital.

**Shown only:** `round(rate) * seconds` · `card.currency.digits` · `card: null` · `500` · `replicas: 8` · `p99` · `connect() failed (113: No route to host) … upstream: "http://10.0.3.7:8080"` · `publicly_accessible = false` · `> 1% · 10 s` · `fare`, `fare_cents` · Amazon ECS, Nomad, Loki, Elasticsearch, Argo Rollouts, Flagger, LaunchDarkly, Unleash, HashiCorp Vault, PagerDuty, incident.io.

**Real logos to collect once there is a look (24):** CrowdStrike, GitHub Actions, GitLab CI, DORA, Docker, Podman, Terraform, OpenTofu, Pulumi, Kubernetes, Amazon ECS, Nomad, Prometheus, Grafana, OpenTelemetry, Loki, Elasticsearch, Argo Rollouts, Flagger, LaunchDarkly, Unleash, HashiCorp Vault, PagerDuty, incident.io.

**Pictures to find:** licensed photographs of 19 July 2024 (departure boards, a hospital desk, a shop).

## Narration and pictures

<!-- sheet: written by scripts/uth/ep4-devops.mjs --sheet -->

### 1 · zero-euros · 0:00–0:14

The title's picture in five seconds: a crowd, and a price that is wrong for everyone.

| Line | Words | Picture |
|---|---|---|
| p0101 | Six o'clock, in the rain, and every fare in the city has just turned to zero. | *Six:* From the first frame: a phone in the rain, a fare on it, €18.50, and above it its clock, 17:59. The clock turns to 18:00 and the fare to €0.00; on the phone beside it, the same; and the next. |
| p0102 | A hundred eighty thousand people are using the app, and right now all of them can ride for free. | *hundred:* The camera rises: fares over the whole city, all €0.00; a counter settles: 180,000. |

On screen: `17:59` · `18:00` · `€18.50` · `€0.00` · `180,000`.

### 2 · seventy-eight-minutes · 0:14–0:44

A real event: one file that passed its check and went to everyone.

| Line | Words | Picture |
|---|---|---|
| p0201 | Why not just send everyone a fix? Because of the nineteenth of July, twenty twenty-four. | *nineteenth:* A typeset slip: 19 JULY 2024. |
| p0202 | At nine minutes past four in the morning, Universal Time, the security company CrowdStrike sent out an update. One file in it was bad. The program that checks such files had a bug of its own, and let it pass. | *bad:* 04:09 UTC. A file slides under a checking light; the light itself has a crack in it, and shows a tick. CrowdStrike's real logo. |
| p0203 | No small group got it first. Seventy-eight minutes later it was pulled back, and about eight and a half million computers had been hit. | *group:* The file goes out along every line at once. Screens turn blue, row after row, and among them real, licensed photographs from that morning: departure boards, a hospital desk, a shop. A counter to 8.5 million; a clock to 05:27. |

On screen: `19 JULY 2024` · `04:09 UTC` · `05:27 UTC` · `8,500,000`.

### 3 · how-many · 0:44–1:02

The question of the episode, as one number that shrinks from chapter to chapter.

| Line | Words | Picture |
|---|---|---|
| p0301 | Everyone who writes software is wrong sometimes. So the question that counts is a different one. How many people see it when you are? | *many:* The counter stands alone; beneath it, small, an eye. |
| p0302 | That morning it was everyone behind eight and a half million computers. Everything in this video is a way of making that number smaller. | *smaller:* 8,500,000 over our own street; the block lifts like a hood, and under it stand, in a row, the places to come: a belt, a case, a page, ninety-six copies, three views, five lamps. |

On screen: `8,500,000`.

### 4 · one-line · 1:02–1:42

A small fix, and where it has to go. The word card in the fix is the plant for the twist, in plain sight.

| Line | Words | Picture |
|---|---|---|
| p0401 | The bug is one line. At six, for the first time, the new evening prices came on, and with them a ride is paid by the second. A second costs about a cent and a half. Somebody rounded that to whole euros first, and then multiplied. Zero, twelve hundred fifty times. | *rounded:* Real code: round(rate) * seconds. The values drop into it: 0.0148 falls to 0, and 0 × 1250 is 0. |
| p0402 | An engineer finds it within a minute. Round last, and ask the rider's card how many decimals its money has: two for euros, none for yen. The fix is one line as well. | *last:* The line is put right: round(rate * seconds, card.currency.digits). The same values: 18.5, then 18.50. |
| p0403 | The hard part is that the old line is running in ninety-six places, and people are using every one of them. | *ninety-six:* The old line again and again, on ninety-six small machines, cards going in and out of every one; the eye, with 180,000. |

On screen: `round(rate) * seconds` · `round(rate * seconds, card.currency.digits)` · `0.0148` · `1250` · `18.50` · `180,000`.

### 5 · the-eighth-server · 1:42–2:12

A real event: copying by hand.

| Line | Words | Picture |
|---|---|---|
| p0501 | You could copy it over by hand. In twenty twelve the trading firm Knight Capital did, over several days. There were eight servers. One was missed, and nobody checked. | *eight:* Eight machines. A sheet slides into one, the next, the next, day after day, 27 JULY 2012 and on; the eighth is passed by. |
| p0502 | On the first of August the market opened. Seven servers did the new thing. The eighth woke up a piece of code that had not been used since two thousand three. | *eighth:* 1 AUGUST 2012. Seven lamps of one colour; in the eighth, behind dust, an old lamp comes on: 2003. |
| p0503 | Two hundred twelve small orders became millions. Forty-five minutes later the firm had lost more than four hundred sixty million dollars. | *millions:* 212 slips go into the eighth, and slips pour out of it without end; a clock to 45 min, a counter to $460,000,000. |

On screen: `27 JULY 2012` · `1 AUGUST 2012` · `2003` · `212` · `45 MIN` · `$460,000,000`.

### 6 · the-belt · 2:12–2:41

Continuous integration and a registry: one way for code to become a version.

| Line | Words | Picture |
|---|---|---|
| p0601 | So nobody copies anything. A change goes onto a belt: GitHub Actions, or GitLab CI. It is built the same way every time, four hundred twelve tests are run against it, and if one of them fails, it is thrown off. | *belt:* The new line rides onto a belt. It is put together under a press; 412 small lights pass over it. Beside it another change goes by with one red light, and is tipped off. Logos GitHub Actions, GitLab CI. |
| p0602 | What comes out at the end is sealed, stamped with a version, and put on a shelf. Two point four point one. From here on nobody can change it. They can only choose where it runs. | *sealed:* A case closes on it; a stamp: v2.4.1. It stands on a shelf beside v2.4.0 and v2.3.9, and its seam is gone. |

On screen: `412` · `v2.4.1` · `v2.4.0`.

### 7 · one-at-a-time · 2:41–3:12

Why shipping often is safer: a small change has few places to hide a fault.

| Line | Words | Picture |
|---|---|---|
| p0701 | Back when a release cost a whole night, changes were saved up. Eighty at once, and if something broke, it could be any one of the eighty. | *Eighty:* A crate with eighty parts; smoke comes out of it somewhere; the parts are taken out one by one, and none of them is it. |
| p0702 | With a belt there is nothing to save up for. One change goes out at a time. If something breaks, there is one thing it can be. | *One:* Single parts on the belt, far apart; one lights red; it is lifted off, and the rest go on. |
| p0703 | DORA, the longest-running research into how software is shipped, keeps finding the same thing: speed and stability are not trade-offs. For most teams they come together. | *together:* Two needles on one dial, rising together. DORA's real logo. |

On screen: `80`.

### 8 · one-laptop · 3:12–3:36

Containers: the code and what it needs.

| Line | Words | Picture |
|---|---|---|
| p0801 | And what is a version sealed into? On the engineer's laptop the code runs. On the server it falls over, because one library there is a year older. | *library:* The same small engine on two benches. On one it turns; on the other a part has an older number on it and it seizes. The eye, with 1. |
| p0802 | So the code travels with everything it needs, down to that library, in a container: Docker or Podman. Open it on a laptop, on a test machine, on all ninety-six, and it is the same box. | *container:* A case packed in layers: the code, the library, the language, a thin system. It opens on three benches, and three engines turn. Logos Docker, Podman. |

On screen: `money 4.2` · `money 3.9` · `1`.

### 9 · written-down · 3:36–4:03

Infrastructure as code: the place, written down.

| Line | Words | Picture |
|---|---|---|
| p0901 | The place it lands in has to be the same, too. Three months ago someone clicked one checkbox on the real servers and forgot about it. The test servers never had it. | *checkbox:* Two rooms of switches that look alike; in one, a single switch is down. |
| p0902 | So the servers are written down. Terraform, OpenTofu, Pulumi: a page of text that says which machines, which doors, which settings. Build from it twice, and you get the same thing twice. Click something by hand, and the page says so. | *written:* A page of text: lines light one by one, and a room builds itself from them, switch by switch; then again beside it, the same. A switch goes down by itself, and its line on the page lights. Logos Terraform, OpenTofu, Pulumi. |

On screen: `port = 5432` · `publicly_accessible = false`.

### 10 · eight-wanted · 4:03–4:31

The one look inside a tool: wanted, counted, and the difference started.

| Line | Words | Picture |
|---|---|---|
| p1001 | Ninety-six copies. At two minutes to six there were eight, and nobody started the others. | *eight:* 17:58:00. Eight cases in a row of their own; the rain is only starting. |
| p1002 | You do not tell Kubernetes what to do. You write down how many copies there should be, and it does one thing, over and over. It counts. Eight wanted, eight running. Eight wanted, seven running. So it starts one. | *counts:* A card: replicas: 8. A light runs along the cases and tallies 8, and again 8. One falls over; the light comes by and tallies 7; a new case stands up in the empty place, and it tallies 8. Logos Kubernetes, Amazon ECS, Nomad. |
| p1003 | A thermostat works like that. Nobody tells it when to heat. They tell it how warm it should be. | *thermostat:* The card becomes a dial on a wall with a small flame under it, and for a moment the light goes round between the two; then it is the card again. |

On screen: `17:58:00` · `replicas: 8` · `8` · `7`.

### 11 · doubling · 4:31–4:48

Autoscaling: a loop that changes what the other loop wants.

| Line | Words | Picture |
|---|---|---|
| p1101 | Then the rain begins, and all eight are drowning. A second loop watches how busy they are, and changes the number that is written down. At most it may double it, every fifteen seconds. | *changes:* Each case has a gauge at the top; on the street spinners. A second light reads the gauges and writes on the card: 8 is struck out, 16 stands there. |
| p1102 | Sixteen. Thirty-two. Sixty-four. Ninety-six. One minute, and nobody was called. | *Sixteen:* 16, 32, 64, 96, one each time a fifteen-second ring closes; the gauges sink at each step, and on the street the spinners stop. 17:59:00. |

On screen: `replicas: 16` · `32` · `64` · `96` · `15 s` · `17:59:00`.

### 12 · every-lamp-green · 4:48–5:04

A fault no machine knows about.

| Line | Words | Picture |
|---|---|---|
| p1201 | Now, before anyone changes anything, look at this. The whole city is moving, except for one neighborhood. Nobody there can book. And every lamp on every machine is green. | *neighborhood:* The city from above, all its cars moving; one patch stands still and dark. Below it, a wall of lamps: green, green, green. |
| p1202 | That is what being blind looks like. Nothing turns red. Nothing turns anything. | *blind:* The patch and the wall in one frame, and no line between them. The eye over the patch. |

On screen: nothing written.

### 13 · three-views · 5:04–5:29

Metrics, traces and logs, by what each can say.

| Line | Words | Picture |
|---|---|---|
| p1301 | So a system is watched in three ways. Metrics, numbers over time, in Prometheus and Grafana, say that something is wrong: one line, a little too high. | *Metrics:* A wall of flat lines; one of them a hair above its band. Logos Prometheus, Grafana. |
| p1302 | A trace follows one single ride through every box it touches, and says where. OpenTelemetry writes it. | *trace:* One ride from the dark patch drawn as a path through the boxes; one step of it twice as long as it should be. Logo OpenTelemetry. |
| p1303 | And the log, line by line, says why: one old address, in one settings file. The neighborhood lights up. | *log:* A scroll of lines running past; it stops on one, a real NGINX error: connect() failed (113: No route to host) … upstream: "http://10.0.3.7:8080". The address is changed, and the dark patch of the city starts to move. Logos Loki, Elasticsearch. |

On screen: `p99` · `connect() failed (113: No route to host) … upstream: "http://10.0.3.7:8080"`.

### 14 · ninety-seven · 5:29–5:50

Seeing is not the same as being told; the limit that is set beforehand is the plant for the rollback.

| Line | Words | Picture |
|---|---|---|
| p1401 | Seeing is half of it. On that August morning, in the hour and a half before the market opened, Knight's own systems sent ninety-seven emails naming the error. They were not built as alarms, and nobody acted on them. | *ninety-seven:* Envelopes drop into a closed tray, one after another; a clock from 08:01 to 09:30; 97. Over the tray hangs a bell with no rope. |
| p1402 | So a line is drawn beforehand. This many errors, in this many seconds, and something happens by itself. | *drawn:* A flat line on a chart; above it a second, ruled line. A rope runs from the ruled line to the bell. |

On screen: `08:01` · `09:30` · `97` · `> 1% · 10 s`.

### 15 · four-hundred-twelve · 5:50–6:08

A progressive release.

| Line | Words | Picture |
|---|---|---|
| p1501 | Two minutes past six. Two point four point one comes off the belt. Four hundred twelve tests, four hundred twelve green. | *green:* 18:02:00. v2.4.1, with 412 lit points round it. |
| p1502 | It goes to five copies out of ninety-six. That is about one rider in twenty. They call it a canary, after the birds that miners carried. | *five:* Five places in the grid take the new case; the other ninety-one keep v2.4.0. Of twenty cards, one goes to the five. Beside them, for a moment, a small bird in a cage. Logos Argo Rollouts, Flagger. |

On screen: `18:02:00` · `412 / 412` · `v2.4.1` · `5 OF 96`.

### 16 · twenty-seconds · 6:08–6:43

The bug nobody had thought of, caught by the five.

| Line | Words | Picture |
|---|---|---|
| p1601 | In those five the fares are right again. And then a few riders start to see an error. | *error:* €18.50 on the phones of the five. Then, on one of them, 500. |
| p1602 | They are riders whose company pays by invoice. They have no card. The new line asks a card that is not there, and none of the four hundred twelve tests had ever had such a rider in it. | *invoice:* The new line again, the word card in it lit; a rider's record slides under it: card: null. The line closes on nothing. Behind it a row of 412 little test riders, every one of them holding a card. |
| p1603 | Twenty seconds later the five are put back, by themselves, because the errors crossed the line. | *crossed:* The errors of the five climb and cross the ruled line; the five cases swap back to v2.4.0 on their own. 18:02:20. |
| p1604 | A hundred eighty-eight people saw it. On all ninety-six it would have been three thousand six hundred, until somebody noticed. | *saw:* The eye, and 188. Beside it, faint, 3,600. |

On screen: `500` · `card.currency.digits` · `card: null` · `18:02:20` · `188` · `3,600`.

### 17 · the-last-test · 6:43–7:02

The twist: releasing is a test, and the only choice is on how many.

| Line | Words | Picture |
|---|---|---|
| p1701 | Every test passed, and it still broke. Nobody was careless. A test can only look for the mistakes you have already thought of. | *thought:* The 412 test riders in a neat row, each holding a card. Past the end of the row it is dark. |
| p1702 | So the last test is always the same one, real people, and it cannot be skipped. All you can choose is how many of them. | *people:* The dark opens on the street: markers of every kind, round, square, and one with no card. A dial beside it: ALL, 1 IN 20. |

On screen: `ALL` · `1 IN 20`.

### 18 · two-at-once · 7:02–7:29

What makes going back possible, and how data changes shape without stopping.

| Line | Words | Picture |
|---|---|---|
| p1801 | For those twenty seconds two versions were running side by side, on the same table. Going back was possible because the old one could still read everything that the new one had written. | *side:* One table; from the left five cases of v2.4.1 read and write it, from the right ninety-one of v2.4.0. Every row fits both. |
| p1802 | So when the shape of the data has to change, it changes in steps, days apart. Add the new column. Fill both. Move the readers over. And only when nobody reads the old one any more, take it away. | *steps:* Another day, the same table: beside fare a column fare_cents is set in; both fill; the lines of the readers move across one by one; the old column is empty of lines, and slides out. |

On screen: `v2.4.0` · `v2.4.1` · `fare` · `fare_cents`.

### 19 · second-try · 7:29–7:52

The fix ships, and nobody is cut off.

| Line | Words | Picture |
|---|---|---|
| p1901 | Five minutes later there are four hundred thirteen tests, and two point four point two. | *thirteen:* One more test rider stands at the end of the row, with no card: 413. A case comes off the belt: v2.4.2. |
| p1902 | Five copies. The lines stay flat. Forty-eight. Flat. All ninety-six, at eight minutes past six. | *Five:* 18:07:15. Five; a flat line. 48; flat. 96. 18:08:00. |
| p1903 | And no ride is cut off on the way. A copy that is about to go takes no new riders, finishes the ones it has, and only then lets go. | *finishes:* One old case, close: its door closes to new cards; the last card inside is finished and leaves; the case folds up. |

On screen: `413` · `v2.4.2` · `18:07:15` · `5` · `48` · `96` · `18:08:00`.

### 20 · fares-come-back · 7:52–7:58

The title paid off.

| Line | Words | Picture |
|---|---|---|
| p2001 | On the street the fares come back, corner by corner. And the rain stops. | *fares:* The phone of the opening: €0.00 turns to €18.50. Then the next corner, then the city, like windows being lit. *rain:* The last drops on the glass. |

On screen: `€18.50` · `18:08:00`.

### 21 · beside-the-belt · 7:58–8:20

The rest of the DevOps roadmap in passing.

| Line | Words | Picture |
|---|---|---|
| p2101 | There is more beside the belt, and each piece makes the number smaller. A switch inside the app, so that something new can be turned off without shipping anything. | *switch:* A row of switches inside the case; one goes off, and a button on a thousand phones goes quiet. Logos LaunchDarkly, Unleash. |
| p2102 | Secrets that are handed out at the door, and never written in the code. | *Secrets:* At the mouth of the grid each case is given a sealed slip as it enters. Logo HashiCorp Vault. |
| p2103 | A phone that rings somebody, and a page that tells them what to try first. | *rings:* The bell, with its rope; under it a page with three lines. Logos PagerDuty, incident.io. |

On screen: nothing written.

### 22 · almost-nobody · 8:20–8:35

The opening's event, answered, and the number at its smallest.

| Line | Words | Picture |
|---|---|---|
| p2201 | After that July morning CrowdStrike promised to send its updates out in stages, starting with a canary deployment. | *stages:* The wall of screens again; this time a handful go blue, and the rest do not. CrowdStrike's real logo. |
| p2202 | That is most of DevOps. You are going to be wrong. Arrange to be wrong in front of almost nobody. | *wrong:* The eye with its number: 8,500,000, 180,000, 188. The dry street, the right fares. The block lowers like a hood. |

On screen: `188`.

<!-- /sheet -->

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| 04:09 to 05:27 UTC; a bug in the validator let a bad file pass; remedies "starting with a canary deployment" | [CrowdStrike, preliminary review](https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/) | Checked |
| About 8.5 million Windows devices | [Microsoft, 20 July 2024](https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/) | Checked. A first estimate, later said to be possibly off: "about" |
| Knight: staged from 27 July 2012, one of eight missed, no second check, code unused since 2003, 212 orders, 45 minutes, over $460 million | [The SEC's order, quoted](https://www.jrvarma.in/blog/Y2013/Knight-Capital.html) | Checked |
| 97 emails between 08:01 and 09:30, not designed as alerts | [A retelling of the order](https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/) | **Read the [order](https://www.sec.gov/news/press-release/2013-222) itself before voicing:** sec.gov could not be opened from here |
| Speed and stability "are not tradeoffs"; the metrics "are correlated for most teams" | [DORA](https://dora.dev/guides/dora-metrics-four-keys/) | Checked; "longest running" is [its own description](https://dora.dev/) |
| A control loop moves what is toward what is wanted; a thermostat | [Kubernetes, Controllers](https://kubernetes.io/docs/concepts/architecture/controller/) | Checked |
| At most 100% or 4 pods every 15 s when scaling up | [Kubernetes, HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) | Checked |
| Deployments replace copies; canary steps and aborts are Argo Rollouts' | [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [Argo Rollouts](https://argo-rollouts.readthedocs.io/en/stable/features/analysis/) | Checked |
| Expand, migrate, contract | [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html) | Checked |
| Every figure in the table | Calculation | Calculated |

## Decisions for you

1. **Title and thumbnail**, above. The board carries title 1.
2. **Two real events** (CrowdStrike in the opening, Knight in the second chapter). Both are told often. Knight is here for the eighth server and comes back for the ninety-seven emails; the episode stands without it if you want one event only.
3. **The bug** has been rebuilt (see above): in the outline every fare was zero from 17:58, which contradicted the €18.50 held in episode 1.
4. **Scene 10**, how Kubernetes works (26 s), is the one look inside a tool. Recommended to keep.
5. **Euros.** €0.00 reads the same in dollars; the choice follows episode 1.

## Left out on purpose

Version control basics; GitOps in depth; service meshes; on-call practice in depth; tool comparisons; prices.

## Shorts

1. **The eighth server** (scene 5): forty-five minutes.
2. **Eight wanted, seven running** (scene 10): what Kubernetes does.
3. **card: null** (scenes 4, 16): a word in plain sight.
4. **Ninety-seven emails** (scene 14): a bell without a rope.

## Description and tags (draft)

> Every fare in the city reads zero, and the fix has to reach ninety-six running copies while 180,000 people use the app. Following one change from a line of code to every copy shows how DevOps works: CI (GitHub Actions, GitLab CI), small changes, containers (Docker, Podman), infrastructure as code (Terraform, OpenTofu, Pulumi), Kubernetes and autoscaling, metrics, traces and logs (Prometheus, Grafana, OpenTelemetry), canary releases and rollback (Argo Rollouts, Flagger), and changing a database while it runs. The app and its numbers are made up; CrowdStrike (2024) and Knight Capital (2012) are real. Logos belong to their companies.

Tags: devops, devops explained, devops ecosystem, devops roadmap, how devops works, ci cd, docker, kubernetes, terraform, canary deployment, rollback, observability, prometheus, grafana, opentelemetry, crowdstrike, knight capital, autoscaling, infrastructure as code.

## Next

1. Episodes 1 to 3 are out ([order and gates](../series-plan.md#order-and-gates)).
2. The SEC order's wording on the emails is read, in a browser.
3. You agree the title, the first thirty seconds and this script, or rewrite it.
4. Voice; scene times then come from the clips.
5. Per scene: a staging plan on the real clock, the four plan reviewers, then staging.
6. **Pilot:** scenes 1 (every fare), 10 (the counting light) and 16 (card: null): the city, the loop, and the close-up.
