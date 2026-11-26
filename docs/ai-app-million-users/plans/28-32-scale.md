# Scenes 28–32 · the scale chapter: staging plan v1 (2026-11-26)

Take `scale@desk`, take seconds 0–105.58 (0 = 556.98 s in the video). It starts on vector@desk's last frame: the whole
desk front-on (pitch 40, 3.17 m). Middle row (z 55): phone x −260, WHO? −12, ALLOWED? 186 with its dial, API SERVER 440
(three sand slabs, 190 wide), the MESSAGE QUEUE belt 885, two GPU WORKERS 1330. Front row (z 430): REDIS 400, POSTGRESQL
640, OBJECT STORAGE 940, EMBEDDING MODEL 1175, VECTOR DATABASE 1395; the CDN puck at 940, 730. Two paper cards under
Postgres and the hexagon, a dashed line and "beside, not instead". The note USERS 50,000 / SEARCH 18 ms / HEALTHY.

**The creator's pictures:** the final map (docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png):
between the phone and the gate a brushed-metal LOAD BALANCER box with a raised padlock, on a pencil square, its name
under it in small capitals; where the single server stood, four small sand server blocks side by side (in the map they
already sit in cobalt crates on a tray: those come in later chapters).

## The desk (world mm; +x right, +z toward the viewer)

- **Four API servers**: the one stack becomes four small sand blocks (74 wide, 92 high, two dark slots each) side by
  side on the same spot, at x 318, 402, 486, 570 (z 55): the 345 mm between the gate and the belt holds exactly four.
  Pen numbers 1–4 in front of them; the printed name becomes API SERVERS.
- **LOAD BALANCER**: the brushed-metal box (150 × 118 × 112 high, a raised padlock on its top and front) on a pencil
  square at x −215, z 55, between the phone and WHO?. To make room the phone slides left once more, from x −260 to
  −480 (it is the user, outside the backend; no backend piece moves).
- The status note: USERS; a second row API CPU (%); STATUS.

Views are measured (scripts/ai-app/frame-fit.mjs): the whole desk, wider at the left for the phone's new place and, in
scene 32, deeper at the back.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 28** | | | |
| 0–6.0 | "Our database is cached. Our heavy AI jobs are queued. Our semantic search is flying." | The vector chapter's two cards, line and note clear. A sage tick disc lands by REDIS on "cached", by the belt on "queued", by the hexagon on "flying". | Three problems closed. |
| 6.4–10.8 | "And yet, at one hundred fifty thousand users, the app freezes again." | The note's USERS rolls to 150,000. A thick stream of request beads pours from the phone through the gate into the server. On "freezes" the server's six slots go red and the stream backs up along the path; the three ticks stay. Status: red, FROZEN. | Everything else is fine; something still stops. |
| 11.1–16.8 | "Why? Because all one hundred fifty thousand phones are still talking to one API server." | A red marker ring is drawn round the server; pen "one server" with an arrow to it. The second row of the note becomes API CPU and climbs. | The one piece everything passes through. |
| 17.0–27.6 | "Even handling light tasks, checking J-W-Ts, reading from Redis, pushing tickets to the queue, eventually maxes out a single machine's CPU and network card." | Three small paper tags land by the server as named: check JWT, read Redis, push ticket; each gets a short pencil line to the gate, to Redis, to the belt. API CPU reaches 100% in red on "maxes out". | Light work, but all of it on one machine. |
| **Scene 29** | | | |
| 27.7–33.2 | "At first, you try vertical scaling: renting a beefier server with more cores and more RAM." | The tags and lines clear. The server grows in two steps (a wind-up, then bigger: 1.25×, 1.5×); a paper tag beside it counts 4 CPU → 32 CPU → 128 CPU; pen "vertical scaling" with an arrow. API CPU falls to 70%. | A bigger machine. |
| 33.4–37.4 | "That buys you a week. Eventually, you hit the largest machine you can afford," | A paper tag lands: + 1 WEEK. A price tag lands on "afford": $9,000 / month, in red. API CPU climbs back to 100%. | It only delays the problem. |
| 37.6–41.8 | "and worse, if that single machine dies, your entire app goes dark." | On "dies" the big server goes dull grey and a red marker cross is drawn over it; every bead on the path stops and fades; the phone's screen goes dark. Status: red, DOWN. | One machine is one point of failure. |
| **Scene 30** | | | |
| 41.9–50.6 | "So you switch to horizontal scaling. Instead of one giant server, you run four identical copies of your API server side by side." | The cross, tags and note clear; the server shrinks back to its size and colour, the phone lights again. On "four identical copies" the stack sinks into the paper and four small sand blocks rise in its place one after another, left to right, each with a pen number 1, 2, 3, 4; the name is retyped API SERVERS; pen "horizontal scaling" with an arrow. | Many small machines instead of one big one. |
| 50.9–56.9 | "Now you have a new problem: when a user types vibelens dot app, which of the four servers gets the request?" | A request bead with a paper flag vibelens.app leaves the phone, passes the gate and stops before the four. Four dashed pencil lines are drawn from it, one to each server, one after another, and none is taken. | The request has four places to go and nothing decides. |
| 57.3–63.6 | "Enter the Reverse Proxy and Load Balancer: tools like engine-X, H-A-Proxy, or cloud load balancers." | The camera view widens to the left; the phone slides left to make room. On "Load Balancer" the metal box drops onto a pencil square between the phone and the gate (thud, hop); LOAD BALANCER printed under it. Logo cards NGINX and HAProxy land in front of it on their names. | The new piece, at the front. |
| 63.9–67.0 | "It sits at the very front door of your architecture." | The logo cards slide off. The waiting bead is taken back to the phone and sent again: now it goes through the box first, then the gate, then to server 1. The four dashed lines are rubbed out but for the one taken. | Everything enters through it. |
| **Scene 31** | | | |
| 67.1–69.9 | "Every request hits the load balancer first." | Beads leave the phone steadily; every one passes through the box. | One door. |
| 70.1–79.9 | "It handles SSL encryption for HTTPS, blocks malformed traffic, checks which backend servers are healthy, and deals requests out evenly like a card dealer." | Four small paper tags land in front of the box, one on each phrase: HTTPS (a tiny padlock), blocks bad traffic (a red bead bounces off the box and is gone), health checks (a sage dot blinks on each server in turn), deals evenly (the beads now go to servers 1, 2, 3, 4, 1, 2… on four pencil lanes). | Its four jobs, each shown once. |
| 80.2–86.6 | "If server three crashes, the load balancer stops sending it traffic instantly, and users never even notice." | Server 3 goes dull grey with a red marker cross; its lane is rubbed out; the beads go on to 1, 2 and 4 without a break. The note: API CPU 28% in plain ink; status sage, HEALTHY. | A failure the users do not see. |
| **Scene 32** | | | |
| 86.6–90.0 | "Now pause right here, because we just crossed an invisible line." | The tags clear; the beads keep flowing, slower. The view deepens to show the bare paper behind the desk. A long pencil line rules itself across the paper behind the row, left to right. | A boundary in the story. |
| 90.2–96.4 | "Up to one hundred fifty thousand users, every single tool we added existed to handle traffic and data." | Pen "traffic & data" is written on the near side of the line. Every piece built so far hops once in turn, from the phone to the hexagon. | Everything so far served requests. |
| 96.7–101.4 | "The next four tools on the backend roadmap have almost nothing to do with user requests." | Four empty dashed squares are drawn in a row behind the line, one after another, numbered 1–4 in pencil. | Four more to come, of another kind. |
| 101.7–105.6 | "They exist because humans are about to start breaking your system." | Pen "people" is written behind the line, above the four squares. The desk holds still for the last second and a half. | The second half is about the team. |

## Notes for the reviewers

- Three earlier chapters each moved the phone once to make room at the front (gate, now the load balancer): it is the
  one piece that is not part of the backend.
- The crash in scene 29 is conditional ("if that single machine dies"): it is shown and taken back as scene 30 opens.
- No question marks: "which of the four" is four lines drawn and none taken.
- The crates and the cloud tray of the final map belong to the Docker and Kubernetes chapters.
