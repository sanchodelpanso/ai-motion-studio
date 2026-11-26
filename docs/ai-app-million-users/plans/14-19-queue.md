# Scenes 14–19 · the queue chapter: staging plan v1 (2026-11-26)

Take `queue@desk`, take seconds 0–93.37 (0 = 232.68 s in the video). It starts on pirates@desk's last frame: the whole
row front-on (yaw 0, pitch 38, 2.85 m): phone at x −260, the gate (WHO? −12, ALLOWED? 186, the dial in front), API
SERVER 440, POSTGRESQL 740, OBJECT STORAGE 1040 (all z 55), AI MODEL one lane back (x 602, z −300); the note USERS 500 /
AI BILL $2,840 / SECURED.

**The creator's pictures (they win):** docs/ai-app-million-users/targets/18-message-queue-stage3.png (and
18-queue-gpu-workers.png): the API server, the MESSAGE QUEUE belt (sand clay, round ends, mustard tickets with typed
lines) running right from it, two charcoal GPU WORKERS at its end taking tickets, POSTGRESQL and OBJECT STORAGE in front
of the server and belt, pen notes with arrows ("Absorbs traffic spike here!", "Heavy AI image generation (12s)",
"Client gets 30ms response"), "Worker 1 / Worker 2" on a sage swatch, the note USERS 3,000. The final map
(44-45-observability-kubernetes-map.png) keeps this: queue and GPUs on the middle row right of the servers, Postgres
and storage on the front row.

## The desk (world mm, front-on: +x right, +z toward the viewer)

The row as it stands, until scene 16. In scene 16, on "separate accepting work from doing work", three pieces move in
view of a wide camera, each with its pencil square and printed name:

- POSTGRESQL steps forward to the front row: x 740, z 55 → x 640, z 430;
- OBJECT STORAGE steps forward: x 1040, z 55 → x 940, z 430;
- AI MODEL slides out to the row's right end: x 602, z −300 → x 1330, z 40.

That leaves a long empty stretch between the server and AI MODEL (x 600–1170, z 55): a dotted pencil outline is drawn
there, the queue's place. In scene 18 the belt (540 × 138 × 50) rises on it at x 885, MESSAGE QUEUE raised on its side
and printed under it. In scene 19 a second charcoal cube rises beside AI MODEL (x 1345, z 185) and the name over them
becomes GPU WORKERS.

The status note: USERS; a second row LATENCY (ms), later QUEUE; STATUS.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 14** | | | |
| 0–5.9 | "Here is the brutal reality of AI apps: generating a high-res stylized photo is slow." | The note's USERS rolls 500 → 3,000. The camera travels in to the phone (left end of the row). On "generating" the phone's screen dims the portrait under a turning spinner ring with a timer under it counting 00:01 … On "slow" the note's second row becomes LATENCY and climbs to 12,000 ms in red; status: red drop, SLOW. | The user's side of a slow render. |
| 6.4–10.0 | "It takes anywhere from eight to fifteen seconds of heavy GPU math." | The camera travels along the row to the server and AI MODEL. The cube's chip lights and pulses. Pen note "8-15 s per image" with an arrow to the cube. | Where the time goes. |
| 10.5–12.5 | "Right now, our app is synchronous." | The camera holds server and AI MODEL. Pen note "worker threads" with an arrow to the six small slots on the server's front; a typed strip under the server: SYNCHRONOUS = one request holds one thread. | The slots are the server's hands. |
| 12.8–22.3 | "When a user clicks "Apply Filter," the backend server freezes that connection and sits there staring at the AI model for twelve full seconds before sending a reply." | The camera widens to phone … AI MODEL. On "clicks" a request bead (with its band) leaves the phone, passes the gate, enters the server; one slot turns red. On "freezes" a taut pencil line is drawn from the server through the gap to AI MODEL; a small paper clock tag on the line counts 1 s … 12 s; the chip glows; the phone's timer counts with it. On "sending a reply" the tag reads 12 s, a pale reply bead runs back to the phone, the slot goes dark, the line is rubbed out. | One request holds one thread for twelve seconds. |
| **Scene 15** | | | |
| 22.4–26.9 | "With fifty people doing that at once, every worker thread on your server gets jammed." | Requests stream from the phone through the gate; the six slots turn red one after another (a count card under the server: THREADS BUSY 1/6 … 6/6); six pencil lines fan from the server to AI MODEL; later beads have no slot and pile up on the path before the server. | Every hand is busy waiting. |
| 27.1–33.7 | "New users try to load the homepage, something that should take twenty milliseconds, and the entire site times out." | A small request bead with a typed flag GET / · 20 ms leaves the phone, reaches the end of the pile and stops. Its own little clock card counts 1 s, 5 s, 30 s. On "times out" a red strip lands on it: 504 TIMEOUT, and the bead crumbles. Status: TIMEOUTS. | A fast request starves behind slow ones. |
| **Scene 16** | | | |
| 33.8–36.4 | "You need to separate accepting work from doing work." | The pile, lines and cards clear; the slots go dark. The camera pulls back to the whole desk. On "separate": Postgres and the cup step forward to the front row, then AI MODEL slides out to the right end of the row (wind-up, slide, settle). On "accepting" pen ACCEPT is written above the server; on "doing" pen DO above AI MODEL. A long dotted outline is drawn between them. | Two jobs, pulled apart; room for what goes between. |
| 36.6–42.8 | "Enter Message Queues and Background Workers: tools like RabbitMQ, Redis Streams, or Apache Kafka." | On "Message Queues" pen "Message queue" is written inside the dotted outline; on "Background Workers" pen "Background worker" with an arrow to AI MODEL. On each tool's name its logo card lands in the outline: RabbitMQ, Redis, Apache Kafka. | The tool that goes between, and three real ones. |
| **Scene 17** | | | |
| 42.9–44.8 | "Think of it like a busy coffee shop." | The logo cards slide off. The camera travels to the free paper at the front left. A small clay café lands there piece by piece: a sand counter, a charcoal register on it, behind it a rail on two posts, three small cups. Three order slips (latte, mocha, flat white) wait in a line before the register. | A second picture of the same idea. |
| 44.9–48.2 | "The cashier doesn't make you stand at the register while they steam the milk." | Nothing waits: the first slip slides up to the register, a pen note "no waiting at the register" with an arrow. (No slip is shown stuck: the voice denies it.) | The denial stays a denial. |
| 48.3–53.1 | "They take your order, hand you a ticket, and stick that ticket on a rail for the baristas." | On "take" the first slip goes into the register; on "hand you a ticket" a mustard ticket #41 pops out to the front; on "stick" its twin hops onto the rail; on "baristas" the first cup under the rail steams (a wisp of pencil curls) and the next slips are taken at once: #42, #43 onto the rail. | Take the order fast, do the work behind. |
| **Scene 18** | | | |
| 53.1–59.6 | "In VibeLens, when a user uploads a selfie, our API server drops the raw photo into object storage," | The café slides off the front. The camera returns to the whole desk. A request bead carrying a small photo print leaves the phone, passes the gate, reaches the server; on "drops" the print flies from the server down to the cup and drops in. | The file is put away first. |
| 60.1–63.5 | "pushes a tiny job ticket onto a Message Queue," | The pen words in the outline go; the belt rises out of the outline (ACCEPT and DO stay), MESSAGE QUEUE printed under it. On "ticket" a mustard ticket slides out of the server onto the belt and rides a little way. | The queue is built where the plot was. |
| 63.7–68.2 | "saying "User four-oh-two wants Cyberpunk Noir on photo ninety-nine,"" | The camera moves in on the belt. A paper callout above the ticket types line by line: USER 402 / CYBERPUNK NOIR / PHOTO 99, an arrow to the ticket. | What a ticket is: a few words. |
| 68.4–72.7 | "and replies in thirty milliseconds: "Got it! Check back in a moment."" | The camera widens. A pale reply bead runs from the server back through the gate to the phone; the phone shows "Got it!" over "Generating… check back in a moment". Pen note "30 ms" with an arrow on the path. The note's LATENCY falls to 32 ms in plain ink; status: sage, HEALTHY. | The user is answered at once. |
| **Scene 19** | | | |
| 72.8–82.6 | "Behind the scenes, separate GPU Worker servers pull tickets off that queue one by one, run the heavy AI model, save the finished image, and notify the user when it is ready." | The camera moves to the belt's end. A second cube rises beside AI MODEL; the name becomes GPU WORKERS. The ticket rides to the belt's end and slides into worker 1 ("pull"); its chip glows ("run"); a finished print in neon colours flies from the worker to the cup ("save"); a pale bead runs from the worker along the front to the phone, whose screen turns into the finished portrait ("notify"). | The slow work happens away from the user. |
| 82.8–87.6 | "Even if ten thousand people upload at the exact same second, the app never crashes." | The camera widens to the whole desk. Requests pour from the phone; tickets pour out of the server onto the belt until it is packed end to end. The note's second row becomes QUEUE and climbs to 9,800; LATENCY was 32 ms and the status stays HEALTHY; the server's slots stay dark. | The spike lands on the belt, not on the server. |
| 88.0–93.4 | "The queue simply absorbs the shock like a dam, and the workers chew through it at a steady pace." | Pen note "Absorbs the spike!" with an arrow to the belt. The two workers take one ticket each in turn, glow, finish, take the next, at an even beat; QUEUE counts down slowly. Pen "Worker 1 / Worker 2" on a sage marker swatch beside them. | Steady work behind a buffer. |

## Notes for the reviewers

- Three backend pieces move in scene 16 (the board's old rule was "nothing moves to make room"): the creator's own
  pictures put the queue where Postgres stands now. The move is staged wide, on the word "separate".
- No people and no hands: the café is clay pieces and paper slips; things move by themselves.
- The 12 s wait is shown at about three times speed (a counting clock), never a real twelve-second hold.
