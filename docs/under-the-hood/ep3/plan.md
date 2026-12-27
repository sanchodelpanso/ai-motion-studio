# Episode 3 · Cloud · full plan

Script v2, 2026-12-01 (the review carried out, below). Script, sentence-and-picture sheet, locked numbers, sources and decisions. Board `uth-3-cloud` carries the same eighteen scenes with this narration. **Nothing is voiced, drawn or rendered, and the look is not picked**, so the pictures say what is on screen and what happens to it, never a material or a style. It follows the [series plan](../series-plan.md).

The board and the tables below are written from [scripts/uth/ep3-cloud.mjs](../../../scripts/uth/ep3-cloud.mjs) (`node scripts/uth/ep3-cloud.mjs` for the board, `--sheet` for the tables). Once the narration is edited in the app, the board owns it.

## The episode in one paragraph

In March 2021 a data center in Strasbourg burned down. One game lost twenty-five servers and was back eleven hours later, a thousand kilometers away; its players' progress was gone, because every copy of it stood on the same site. Tonight it is ours: the building a ride runs in is on fire, and the car keeps going. Every piece of a cloud turns out to be somebody's answer to one question, *what if this one is gone*: a slice of a machine you can ask for again, a wall with one front, a badge that runs out, copies near the rider and a whole region for a city of its own, and everything twice in two buildings, with a third site to say which of them is gone. One thing cannot be in two places, the database that decides. It was in the building that burned. Agreeing that it is gone and moving it takes sixty-eight seconds, in which nothing can be made final. No server turns anyone away: the new rides stand in a line, behind the wall.

**Five jobs:** a machine you can ask for again · a wall, and one front · permission that runs out · near the rider: copies and regions · two buildings and a vote. **One question, every chapter; one twist, last:** zero downtime was sixty-eight seconds, spent standing in a line. **One look inside a tool:** what a failover does in its minute, and why it takes three to decide.

**After it the viewer can** say what a virtual machine, a private network, a role, a CDN, a region and an availability zone each protect against, and why a failover is a wait that something has to hold.

## Title, thumbnail, first thirty seconds

To agree before blocking.

**Titles to test (three, in Test & compare):**

1. **The Data Center Burned Down. Your Ride Kept Going.** (launch). An event and a contradiction.
2. **What If This One Is Gone? How the Cloud Really Works** The episode's question, with the topic in it.
3. **Zero Downtime Took 68 Seconds** The twist, as a contradiction. (It was "The 68 Seconds Nobody Saw", which is not true: a phone gives up after thirty.)

A near duplicate exists with 27 views ("What Really Happens in the Cloud (When a Data Center Burned Down)"); the wording of title 1 stays clear of it.

**Thumbnails,** lettered by the image model, one per title:

- **A.** A cab driving past a building with one floor glowing, in rain. `IT BURNED.` / `THE RIDE WENT ON.` *In the video: 0:00 and 0:42.*
- **B.** One machine, and beside it its own empty outline. `WHAT IF` / `THIS IS GONE?` *0:29, and the question is asked there.*
- **C.** A clock at 68 over a quiet wet street. `68 SECONDS OF` / `ZERO DOWNTIME` *0:43.*

**The first forty-five seconds** are scenes 1 and 2 and the start of 3: the fire in the first frame and the date in the first sentence, the game that came back and the progress that did not, the question by 0:34, and our own fire at 0:42. No other episode opens on the event itself.

**Two other openings, if this one does not hold:** start with our car and the glowing floor (scene 3) and let Strasbourg be the proof; or start on the sixty-eight seconds (scene 16) and go back.

## Structure

| Chapter | Scenes | What breaks | What it earns | Seen on the street as |
|---|---|---|---|---|
| The fire (0:00) | 1–3 | a building; copies on the same site | the question, asked by the true event | a car driving past a glowing floor |
| A slice (0:56) | 4 | twelve times the crowd in one minute | virtual machines, by the second | a crowd × 12 |
| The wall (1:29) | 5–8 | an open database; a key on a public page | private network, load balancer, roles | probes along a wall; a page in the street |
| The cable (3:13) | 9–11 | 235 ms, three times: 705 ms | CDN, then a region | a phone in Tokyo: the map is there, the tap is slow |
| Two buildings (4:38) | 12–13 | Zone A | availability zones, a third site with a vote, health checks | wipers, back and forth, and nothing else |
| Sixty-eight seconds (5:43) | 14–16 | the one that decides | standby, a majority, failover, a queue that holds | phones that say MATCHING, a few that give up; a car whose route is already loaded |
| Where is it (7:29) | 17–18 | the rest | object storage, functions, managed services | the rider gets out, and never knows |

1,314 words, about **8:21** at the narrator's pace. It is not padded or cut toward a length.

Planted and paid off: the copy on the same site (2 → 18) · the empty outline (3 → every chapter → 18) · the key that is sent twice (16) · the round marker aboard (3 → 13 → 18) · the block lifts (3) and closes (18).

## Numbers, locked

They agree with one another and with the [series' table](../series-plan.md#locked-numbers). Strasbourg, Rust, Unit 42 and the failover range are documented; the rest is illustrative.

| What | Number |
|---|---|
| Strasbourg | 10 March 2021 · 3.6 million websites, by Netcraft's count |
| Rust | 25 servers · back after 11 hours · about 1,000 km away |
| The open databases | 80 · 511 minutes to the first break-in on average · 77 of 80 (96%) by one attacker in 30 s |
| A leaked key | used within 5 minutes |
| Tokyo to Frankfurt and back | 235 ms; straight line 93 ms; a first tap, three times: 705 ms; a copy nearby, 11 ms |
| Zones | up to about 100 km apart, a few milliseconds |
| Copies | 48 + 48 = 96; after the fire 96 in Zone B alone; Zone C runs none |
| The vote | 2 of 3; two members tolerate no loss, three tolerate one |
| The failover | 18:04:00 + 68 s = 18:05:08; documented range 60 to 120 s |
| The rider | out at 18:24 |

## Said aloud, and only shown

**Said:** EC2, Compute Engine, virtual machines · private network, load balancer · badge (a role) · Cloudflare, CloudFront, Fastly · region, availability zone · database, twin, queue, Redis · functions, managed databases.

**Shown only:** `2 OF 3` · `198.51.100.42` · `api.rides.example` · `AWS_SECRET_ACCESS_KEY=…` · `db.internal` · `60–120 s` · Amazon S3, Google Cloud Storage, Cloudflare R2, AWS Lambda, Google Cloud Run, Amazon RDS, Google Cloud SQL.

**Real logos to collect once there is a look (18):** OVHcloud, Rust, Amazon EC2, Google Compute Engine, Azure, Unit 42, Cloudflare, CloudFront, Fastly, AWS, Amazon S3, Google Cloud Storage, Cloudflare R2, AWS Lambda, Google Cloud Run, Amazon RDS, Google Cloud SQL, Redis.

**One picture to find:** a licensed photograph of the Strasbourg fire. Without one, the print is a typeset slip.

## Narration and pictures

<!-- sheet: written by scripts/uth/ep3-cloud.mjs --sheet -->

### 1 · the-fire · 0:00–0:10

The title's picture from the first frame, and a real event told at once.

| Line | Words | Picture |
|---|---|---|
| p0101 | On the tenth of March, twenty twenty-one, a data center in Strasbourg burned down. | *On:* From the first frame: a building at night with one floor glowing, then two, then all of it; on the road in front a car drives on through the light. *Strasbourg:* A real, licensed photograph of the Strasbourg fire as a print: 10 MARCH 2021. The real OVHcloud logo. |
| p0102 | Three point six million websites went dark. Banks, shops, news, government pages. | *went:* From the building thin lines run out over the land to thousands of small lights. They go out in waves; a count runs: 3,600,000. |

On screen: `10 MARCH 2021` · `3,600,000`.

### 2 · two-outcomes · 0:10–0:34

The same fire with two outcomes: the bug and the answer in one true story.

| Line | Words | Picture |
|---|---|---|
| p0201 | One of the things inside was a video game called Rust. Eleven hours later its twenty-five servers were running again, a thousand kilometers away. | *Rust:* The game's real logo on one light; the light goes out, and a clock runs 11 h while twenty-five small machines light up far to the east: 1,000 km. |
| p0202 | The players' progress was gone for good. It had been backed up, on the same site. | *progress:* Beside the burned building, close enough to touch it, a second small box with a copy in it. The smoke takes both. |
| p0203 | Same fire, same game. The difference was one question that somebody had asked, or had not. What if this one is gone? | *question:* Two copies on one map: one far away and lit, one beside the fire and dark; then, where the dark one stood, its empty outline. |

On screen: `25` · `11 h` · `1,000 km`.

### 3 · tonight · 0:34–0:56

Our own fire, and the question the episode keeps asking.

| Line | Words | Picture |
|---|---|---|
| p0301 | Tonight it is ours. Four minutes past six, in the rain, with a rider halfway home, the building their ride runs in is on fire. For sixty-eight seconds nothing in it can be made final, and the car keeps going. | *fire:* 18:04:00. Car 714 on the wet road with the round marker aboard. The block beside it lifts like a hood: under it stands a building, and one floor of it glows. *sixty-eight:* A clock over the road, 68 s, starts to run; under it the car drives on, and nothing on the street changes. |
| p0302 | Why does it keep going? Because every piece of a cloud is somebody's answer to that question. | *question:* The pieces of the machine on its floors, one after another, each with an empty outline of itself beside it. |

On screen: `18:04:00` · `68 s`.

### 4 · a-slice · 0:56–1:29

The first answer: a machine you can ask for again.

| Line | Words | Picture |
|---|---|---|
| p0401 | Start six minutes earlier. At two minutes to six, twelve times the usual crowd arrives in one minute. Nobody can buy a server in one minute. | *twelve:* 17:58:00. On the street the crowd, × 12; below, eight small machines with their lamps at the top. |
| p0402 | So nobody does. The building is full of machines that software has cut into slices. A slice is yours less than a minute after you ask for it: EC2 at Amazon, Compute Engine at Google, virtual machines at Azure. | *slices:* One machine in a rack is cut across like a loaf; a slice lights and slides out, ours. Then another, and another. Real logos Amazon EC2, Google Compute Engine, Azure. |
| p0403 | You pay for it by the second. If it dies, you ask for another. When the rain stops, you give it back. | *dies:* A meter by the second beside a slice. The slice goes dark; its outline beside it fills. The rain stops, and the slices slide back in. |

On screen: `17:58:00` · `× 12`.

### 5 · someone-is-looking · 1:29–1:57

Why a public address is a problem, with a real experiment.

| Line | Words | Picture |
|---|---|---|
| p0501 | But a machine with an address on the internet can be found by anyone on the internet, and someone is always looking. | *found:* A heavy table standing in the open, 198.51.100.42 on it. Small probes come past, try the handle, and go on. Another. Another. |
| p0502 | In twenty twenty-one, researchers at Unit 42 left eighty Postgres databases open on purpose, with weak passwords, and waited. On average, the first break-in came after eight and a half hours. One attacker went through seventy-seven of the eighty in thirty seconds. | *eighty:* Eighty such tables on a dark plain. A clock runs to 511 min, and the first one opens. Then, in one sweep, a light goes down the rows: 77 OF 80 · 30 s. Unit 42's real logo. |
| p0503 | Ours holds every rider, every trip and every payment. | *Ours:* Back to the one: its drawers, riders, trips, payments, unlocked. |

On screen: `198.51.100.42` · `511 MIN` · `77 OF 80 · 30 s`.

### 6 · the-wall · 1:57–2:28

The second answer: nothing that matters can be reached.

| Line | Words | Picture |
|---|---|---|
| p0601 | So before anything is switched on, you draw a wall. Inside it is a private network. The machines can talk to each other, and none of them has an address outside. | *wall:* A line is drawn on the ground round an empty yard and rises into a wall. Inside, machines light and join; their outside numbers fade. |
| p0602 | The database goes in. The code goes in. Redis, the queue, all of it. | *database:* The heavy table is set inside, at the back; the ride code, the light store (logo Redis, on its word) and the line in front of it. |
| p0603 | One thing stands in front, a load balancer, with the only public address. It can pass requests in to the code, and that is all it can do. | *balancer:* One piece in the wall's single opening, with the number on it and the name api.rides.example. From it one way runs in, through the door, to the ride code, and to nothing else. |
| p0604 | The probes keep coming. They find a wall. | *probes:* The probes come, touch the wall, go along it, and go away. |

On screen: `198.51.100.42` · `api.rides.example`.

### 7 · five-minutes · 2:28–2:50

A key that lasts is a key that leaks.

| Line | Words | Picture |
|---|---|---|
| p0701 | A wall is no use if the key is lying in the street. Someone is testing something late at night, writes a key into a file, and the file goes up to a public page with the rest of the code. | *key:* A file with one line lit, AWS_SECRET_ACCESS_KEY=…, and the page it is on sliding out under the wall into the street. |
| p0702 | Unit 42 tried that too, in twenty twenty-three. A stranger was using the key within five minutes. | *stranger:* A clock beside the page; before it reaches 5 MIN the line is lifted off, and somewhere a row of rented machines lights up for somebody else. |

On screen: `AWS_SECRET_ACCESS_KEY=…` · `5 MIN`.

### 8 · badges · 2:50–3:13

The third answer: permission that runs out by itself.

| Line | Words | Picture |
|---|---|---|
| p0801 | So the machines do not carry keys. Each one is handed a badge when it starts: this job, these doors, the next hour. Before the hour is up it gets a new one, and nobody has to touch it. | *badge:* Each machine, as it lights, gets a badge: a job, two doors, a ring that runs down. Near the end of the ring a fresh badge drops into place. |
| p0802 | Steal the badge, and you have part of an hour in one room. What if this one is gone? It runs out. | *Steal:* One badge is carried off; only one door opens for it, and in the next moment its ring runs out and it greys. Its empty outline is already filled. |

On screen: `1 h`.

### 9 · tokyo · 3:13–3:42

What distance costs.

| Line | Words | Picture |
|---|---|---|
| p0901 | Now someone taps in Tokyo. The question goes to Frankfurt, and the answer is back two hundred thirty-five milliseconds later. | *Tokyo:* A bright point leaves Tokyo, runs a long way round to Frankfurt and back: 235 ms. |
| p0902 | Some of that is physics. Even in a straight line, light in glass would need ninety-three. And cables do not run straight. They go around continents. | *straight:* A ruler laid straight across the map: 93 ms. The cable beside it bends round coasts and continents. |
| p0903 | And one tap is not one trip. Say hello, agree on a secret, and only then ask: three round trips, seven tenths of a second, before the first answer. | *three:* The same cable, three times there and back: the marks hello, a lock, a question; the timer ends at 705 ms. |

On screen: `235 ms` · `93 ms` · `705 ms`.

### 10 · copies-nearby · 3:42–4:08

Half the answer, and where it stops.

| Line | Words | Picture |
|---|---|---|
| p1001 | For things that do not change, there is an easy way out. Keep copies nearby. The pictures, the map, the app's own code wait on shelves in cities all over the world: Cloudflare, CloudFront, Fastly. Eleven milliseconds. | *copies:* From one shelf in Frankfurt copies go out to shelves in a hundred cities; one is round the corner from the phone in Tokyo: 11 ms. Real logos Cloudflare, CloudFront, Fastly. |
| p1002 | The map is there at once. Then the rider taps, and it is slow again. A ride is not a file. Nobody can keep a copy of something that has not happened yet. | *taps:* The phone's map is there. The button sinks, and a point sets out along the whole long cable, three times there and back: 705 ms. *happened:* On the shelf by the phone an empty place, with nothing to put in it. |

On screen: `11 ms` · `705 ms`.

### 11 · a-city-of-its-own · 4:08–4:38

The fourth answer, and the insight that makes rides easy.

| Line | Words | Picture |
|---|---|---|
| p1101 | So the work has to move too. A region is a group of buildings in one part of the world, and in Tokyo you can rent exactly what you rent in Frankfurt. | *region:* A second yard rises in Tokyo, wall and all, the same pieces in the same places. The point from the phone turns in there: 11 ms. |
| p1102 | Usually that is where the trouble starts, because two regions have to agree on the same data. Rides are the lucky case. Nobody in Shibuya will ever take a car in Berlin. Each city keeps its own cars and its own trips, and never has to ask the other. | *Shibuya:* The cable between the two yards goes quiet. Shibuya: a crossing, riders and cars. Berlin: a wet street, riders and cars. Not one line joins them. |

On screen: `TOKYO` · `FRANKFURT`.

### 12 · two-buildings · 4:38–5:21

The fifth answer: everything, twice, apart, and a third to say which.

| Line | Words | Picture |
|---|---|---|
| p1201 | Back to Frankfurt, and the fire. A region is not one building. It is several sites, called availability zones, each of one building or more, up to a hundred kilometers apart. Far enough that one fire stays one fire, and close enough to answer each other in a few milliseconds. | *zones:* Two buildings in the rain, far apart, a quick light passing between them; a ruler: UP TO 100 km. |
| p1202 | So everything runs twice. Forty-eight copies of the ride code in Zone A, forty-eight in Zone B. The load balancer deals to both, and every few seconds it asks each one, are you well? | *twice:* The same floors in both: 48 and 48. At the front one piece deals cards left and right; every few seconds a small lamp blinks on every copy, and each blinks back. |
| p1203 | A third site, Zone C, holds very little: one more copy of the queue, and a vote. Two can never agree on which of them is gone. Three can. | *third:* Behind them, smaller, a third site with one short line of slips and one lamp; a thin thread from each site to the two others. *Two:* The thread between the two large ones goes dark for a moment; each of their lamps points at the other, and stays so. The third lamp points at one of them. |

On screen: `ZONE A` · `ZONE B` · `ZONE C` · `UP TO 100 km` · `48` · `48`.

### 13 · half-of-them-stop · 5:21–5:43

The fire, survived, so far.

| Line | Words | Picture |
|---|---|---|
| p1301 | At four minutes past six, half of them stop answering. Two missed answers in a row, and nothing more is sent there. | *half:* 18:04:00. Zone A's lamps stop blinking back; one beat, two; and nothing more is dealt to that side. |
| p1302 | The other forty-eight take it all, and more are already starting. Redis has a copy in the other building, too. | *forty-eight:* Zone B's floors brighten; more copies light above them, 48 → 96. The light store's twin is already full. |
| p1303 | On the street, the wipers go back and forth, and that is all that happens. | *wipers:* Through a windscreen: rain, wipers, a wet road, the round marker beside the wheel. Nothing else. |

On screen: `18:04:00` · `48 → 96`.

### 14 · the-one-that-cannot · 5:43–6:10

Why one place must be the one that decides, and what that costs.

| Line | Words | Picture |
|---|---|---|
| p1401 | But one thing here cannot simply run twice. The database. | *database:* On the lowest floor of each building, a heavy table: the only piece with a mark on it. |
| p1402 | It has a twin in Zone B, with every row, written at the same moment. And the twin is only allowed to listen. If both could write, both could give away the same car, and there would be nobody to say which of them was right. | *twin:* Each row pressed into the one appears in the other in the same beat. A slip tries to write on the twin, and cannot. For a moment, as it must not be: both write 714, for two riders. |
| p1403 | So one of them is the real one. It was in the building that is burning. | *burning:* The mark, REAL, is on the table in Zone A. The glow has reached its floor. |

On screen: `714` · `ZONE A` · `ZONE B`.

### 15 · sixty-eight · 6:10–6:46

What a failover is: a vote, and a wait.

| Line | Words | Picture |
|---|---|---|
| p1501 | Something has to decide that it is dead, and not just slow. From Zone B, a burned building and a cut cable look the same. So Zone C is asked as well, and two out of three agree. | *same:* From Zone B along its thread toward A, twice, one over the other: at the end of the one a burned building, at the end of the other a cut cable. From where B stands the dark is the same. *agree:* Zone C's lamp looks the same way, finds the same dark, and lights beside B's: 2 OF 3. |
| p1502 | The twin finishes what it was told, and becomes the real one. Then everyone who knew the old one by name is sent to the new one. | *twin:* The twin presses its last rows. The mark lifts off the one and travels to the other; a name, db.internal, lets go of the one and finds the other. |
| p1503 | Amazon's own documents say to expect sixty to a hundred twenty seconds. Tonight it takes sixty-eight. | *sixty:* A slip with 60–120 s and the Amazon RDS logo; beside it our clock, at 68. |
| p1504 | For sixty-eight seconds, nothing in the whole system can be made final. | *final:* The log strip under both tables: blank, running, blank. |

On screen: `2 OF 3` · `db.internal` · `60–120 s` · `68 s`.

### 16 · the-line-holds · 6:46–7:29

The twist: the outage happened; it was held in a line, behind the wall.

| Line | Words | Picture |
|---|---|---|
| p1601 | A hundred eighty thousand people are using it, and every second thousands more tap. Some phones will give up waiting. The servers refuse nobody. | *phones:* Phones that have just tapped, all over the city: MATCHING. On a few a ring runs out. *refuse:* Under them every slip goes into the line, in Zone B and in the small third site in the same beat, and the line grows out of the frame. |
| p1602 | The new rides stand in the queue, on disk, in the two sites that are not burning. The rides already under way do not need the database at all. The driver has the route, and the positions are in memory. | *route:* Car 714 on the road: its route a line ahead of it, its dots falling into the light store. The heavy table is not joined to any of it. |
| p1603 | At five minutes and eight seconds past six the twin starts to write, and the line runs down. Anything that was sent twice carries the same key, and is written once. | *twin:* 18:05:08. The twin presses a row, and another, and the line shortens from the front. Two slips with the same key come up together; one is written. |
| p1604 | People call that zero downtime. The downtime was sixty-eight seconds. It was spent standing in a line, behind the wall. | *zero:* The whole minute as one strip: the rides under way above, unbroken; under it sixty-eight seconds of line, inside the wall. |

On screen: `MATCHING` · `2 OF 3` · `18:05:08` · `68 s`.

### 17 · also-for-rent · 7:29–7:56

The rest of the cloud roadmap in passing.

| Line | Words | Picture |
|---|---|---|
| p1701 | The same buildings rent out a great deal more. Shelves for files, for photos and receipts, that grow without anyone buying a disk. | *Shelves:* A floor of shelves that lengthen as boxes are put on them; logos Amazon S3, Google Cloud Storage, Cloudflare R2. |
| p1702 | Functions that exist only while they run, for the receipt at the end of the ride. | *Functions:* An empty floor; a small machine appears, prints one receipt, and is gone; logos AWS Lambda, Google Cloud Run. |
| p1703 | Even that database and its twin, and the queue, are rented whole. Someone else repairs them at three in the morning. | *database:* The floor with the heavy table: it is taken apart and put back at 03:00 with nobody of ours there, while its twin holds the mark; logo Amazon RDS, again, and Google Cloud SQL. |
| p1704 | All of it rented, and all of it standing somewhere. | *somewhere:* All the floors at once, and the sites standing in the rain. |

On screen: `03:00`.

### 18 · where-is-it · 7:56–8:21

The opening's question, left with the viewer.

| Line | Words | Picture |
|---|---|---|
| p1801 | Twenty-four minutes past six. The rider gets out, and never knows. | *rider:* 18:24. Car 714 at a curb; its door opens and the round marker stands on the pavement. Behind it, far off, one building is dark and one is lit. |
| p1802 | In Strasbourg the game came back, because there was room for it a thousand kilometers away. The progress did not, because every copy of it was on the same site. | *Strasbourg:* The two copies again, the far one lit and the near one dark. |
| p1803 | That is the cloud. It is always somebody's building. So of everything you keep there, ask: what if this one is gone? | *building:* The lit building, and beside it, for the first time, its own empty outline. The block lowers like a hood. |

On screen: `18:24`.

<!-- /sheet -->

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| OVHcloud, Strasbourg, 10 March 2021; 3.6 million websites across 464,000 domains | [Netcraft](https://www.netcraft.com/blog/ovh-fire) · [The Register](https://www.theregister.com/2022/03/22/ovhcloud_fire_datacenter_report/) · [Data Center Dynamics](https://datacenterdynamics.com/en/news/fire-destroys-ovhclouds-sbg2-data-center-strasbourg) | Checked. Start time and number of servers differ between sources: neither is said |
| Rust: 25 servers, back within 11 hours at OVH Poland, about 1,000 km away; progress not backed up offsite | [PC Gamer](https://www.pcgamer.com/uk/how-rust-got-back-online-after-its-servers-literally-caught-fire/) | Checked |
| 80 Postgres databases with weak passwords on purpose: 511 minutes on average, 96% by one actor in 30 s | [Unit 42, 2021](https://unit42.paloaltonetworks.com/exposed-services-public-clouds/) · [Security Affairs](https://securityaffairs.com/wordpress/124959/hacking/vulnerable-honeypot-exposure-analysis.html) | Checked |
| A key exposed on GitHub was used within five minutes | [Unit 42, 2023](https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking) | Checked |
| Zones up to 60 miles (100 km) apart, single-digit milliseconds | [AWS Fault Isolation Boundaries](https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/availability-zones.html) | Checked |
| Failover typically 60 to 120 s; it changes the DNS record to point to the standby | [Amazon RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.Failover.html) | Checked |
| Two members tolerate no failure, three tolerate one; a queue on two nodes is not tolerant to a partition, on three it is | [etcd, FAQ](https://etcd.io/docs/v3.5/faq/) · [RabbitMQ, quorum queues](https://www.rabbitmq.com/docs/quorum-queues) | Checked |
| Tokyo to Frankfurt and back, measured | [economize.cloud](https://www.economize.cloud/resources/aws/latency/ap-northeast-1-vs-eu-central-1/) | Checked: 229 to 235 ms |
| 93 ms, 705 ms, 48 + 48, 18:05:08 | Every figure in the table | Calculated |

## What the review of 1 December changed

| Point | What it is now |
|---|---|
| Two zones cannot break a tie, and a replicated queue stops without a majority | **Zone C**, a small third site with one more copy of the queue and a vote (scene 12): "Two can never agree on which of them is gone. Three can." In scene 15 a burned building and a cut cable look the same from Zone B, and two out of three agree. The queue stands in "the two sites that are not burning" |
| "Nobody could see" is not true after thirty seconds | "Some phones will give up waiting. The servers refuse nobody." and "standing in a line, behind the wall". Title 3 and its thumbnail changed; the lede and the check question, too |
| A first tap costs 705 ms, not 235 | 705 ms in scene 10 |
| Amazon RDS as "something else" | "Even that database and its twin, and the queue, are rented whole." Its logo is on the 60 to 120 s as well |
| Load balancer and door | A note in scene 6: the seal (TLS) is opened at the door behind the load balancer, as in episode 1. The way out (NAT) is left out on purpose, and listed |
| 48 to 96 | Shown and locked in scene 13: Zone B alone is back at 96 |

Episode 5 follows: "one of its buildings burned", "its twin in another", and the third lamp agrees.

## Decisions for you

1. **Title and thumbnail**, above. The board carries title 1.
2. **A real fire with a real company.** Everybody was safe ([the company's founder, that day](https://www.theregister.com/2021/03/10/ovh_strasbourg_fire/)), and only documented facts are said; the company is shown by its logo and not named aloud. Leave the logo off if you would rather not.
3. **"Some phones will give up waiting. The servers refuse nobody."** (scene 16) Both are true, and nothing says any more that nobody noticed. Why the phone gives up is the subject of episode 5; this video only says that it does.
4. **AWS's range on screen** (60 to 120 s) beside our 68: it is what makes the number believable. Recommended to keep.

## Left out on purpose

Prices; provider comparisons; Kubernetes in the cloud; databases spread over regions; serverless beyond one line; DNS beyond the name that moves in scene 15; the way out (a NAT gateway), though the workers inside still call the bank.

## Shorts

1. **The one that cannot** (scenes 14, 15): why a database cannot simply run twice.
2. **Seventy-seven of eighty** (scene 5): thirty seconds.
3. **Nobody in Shibuya** (scene 11): the lucky case.
4. **Sixty-eight seconds** (scene 16): the strip, unbroken above, a line below.

## Description and tags (draft)

> A data center burns down with a rider aboard, and the ride goes on. Every piece of a cloud is an answer to one question, what if this one is gone: virtual machines (Amazon EC2, Google Compute Engine, Azure), private networks and load balancers, roles, CDNs (Cloudflare, CloudFront, Fastly), regions and availability zones, database standby and failover, and the queue that holds sixty-eight seconds. The app and its numbers are made up; the Strasbourg fire of 2021, Rust's servers, Unit 42's experiments and the AWS failover times are real. Logos belong to their companies.

Tags: cloud, cloud explained, cloud computing, cloud ecosystem, cloud roadmap, aws, google cloud, azure, availability zone, region, vpc, load balancer, iam role, cdn, failover, high availability, data center fire, ovh fire, system design.

## Next

1. Episodes 1 and 2 are out ([order and gates](../series-plan.md#order-and-gates)).
2. You agree the title, the first thirty seconds and this script, or rewrite it.
3. Voice; scene times then come from the clips.
4. Per scene: a staging plan on the real clock, the four plan reviewers, then staging.
5. **Pilot:** scenes 3 (the glow and the car), 6 (the wall) and 15 (the travelling mark): the street with the building under it, the yard from above, and the close-up that barely moves.
