# Scenes 33–35 · the Docker chapter: staging plan v1 (2026-11-26)

Take `docker@desk`, take seconds 0–77.95 (0 = 662.56 s in the video). It starts on scale@desk's last frame: the whole
desk front-on (pitch 40, 3.56 m). Middle row (z 55): phone x −480, LOAD BALANCER −215, WHO? −12, ALLOWED? 186 with its
dial, four API SERVERS at 325, 403, 481, 559 (62 wide, 83 high, numbered 1–4), the MESSAGE QUEUE belt 885, two GPU
WORKERS 1330. Front row (z 430): REDIS 400, POSTGRESQL 640, OBJECT STORAGE 940, EMBEDDING MODEL 1175, VECTOR DATABASE
1395; the CDN puck at 940, 730. Behind the desk at the left: a pencil line (z −330), "traffic & data" this side of it,
four empty pencil squares beyond it (x −430, −230, −30, 170; z −462) and the pen word "people". The note: USERS
150,000 / API CPU 28% / HEALTHY. Request beads run from the phone through the box and the gate to the four servers.

**The creator's pictures:** the final map (docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png):
the four servers each stand in a **cobalt crate** with a pale label on its front; the GPU workers stand in a **cobalt
open frame**. Both arrive in this chapter (the CLOUD tray under the crates and KUBERNETES arrive in the next one).

## Where things go (world mm; +x right, +z toward the viewer)

- **The team's corner** is the open paper at the front left (x −560…230, z 300…880), outside the backend:
  three small open laptops (150 wide, charcoal clay, a pale screen, nobody at them) at x −440, −250, −60, z 400. A
  paper tag under each (z 530).
- **The shipping analogy** plays below the laptops (z 720): a long low concrete-grey clay slab, printed SHIP
  (340 × 120, at x −330), a shorter slab with a small cab block, printed TRUCK (at x 20); three loose cargo pieces
  (a sand block, a terracotta cylinder, an ochre rounded sack); three cobalt crates (90 wide, open at the top, the same
  crate the servers get).
- **The four roadmap squares** behind the line: square 1 takes Docker's logo card when the voice names Docker.
- **Crates** (73 wide, 43 high) rise round servers 1–4; the **cobalt frame** (250 × 430 × 205 high) lands round the
  two GPU workers.
- The status note: USERS; the second row becomes SETUP (hours, then seconds); STATUS.

Views are measured (scripts/ai-app/frame-fit.mjs): the whole desk including the team's corner and the roadmap squares.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 33** | | | |
| 0–3.9 | "VibeLens is making real money now, so you hire three more engineers," | USERS rolls to 250,000. Three laptops drop onto the open paper at the front left, one after another on "three more engineers" (three thuds). | The team grows. |
| 4.3–10.5 | "and within a week you hear the six most cursed words in software engineering: Weird. It works on my machine." | A dashed pencil path is drawn from the laptops to the servers. An ochre bead (a change) leaves laptop 2 along it; a sage tick lands on laptop 2. On "Weird" the bead reaches server 2: it goes grey, a red marker cross on its top. A paper card lands before laptop 2 with the words in pen, in quotes: "it works on my machine". Status: red, MISMATCH. | It ran here and broke there. |
| 10.6–16.4 | "One engineer runs macOS with Python 3.12. Another runs Windows." | The quote card leaves. A paper tag lands under laptop 1: the Apple logo, macOS · Python 3.12. Under laptop 2: the Windows logo, Windows. Under laptop 3: the Python logo, Python 3.9. | Every machine is different. |
| 16.7–19.4 | "Your production API servers run Ubuntu Linux." | A paper tag lands behind the four servers: the Ubuntu logo, Ubuntu 22.04. The four servers hop once. | Production is different again. |
| 19.9–25.6 | "And your AI workers need a razor-specific version of image-processing libraries and GPU drivers." | A paper tag lands behind the belt beside the workers, two lines: libvips 8.15.2 / CUDA 12.4, the NVIDIA logo. The two workers hop once. | And the workers again. |
| 26.0–34.3 | "Every time someone adds a feature or spins up a new server, spending three hours configuring dependencies by hand turns into a minefield." | A second ochre bead leaves laptop 1 and stops halfway along the path. A checklist is written in ink at the right of the team's corner, four lines ticked slowly one by one (install Python 3.12 / build libvips 8.15.2 / match the CUDA driver / set env vars); the note's second row becomes SETUP and counts to 3 h, red. On "minefield" three small red crosses are drawn along the path ahead of the stopped bead. | Hand set-up is slow and breaks. |
| **Scene 34** | | | |
| 34.3–37.3 | "You just unlocked containers. Specifically, Docker." | The checklist, the crosses, the stopped bead and server 2's cross clear (server 2 back to sand). A cobalt crate drops into the middle of the team's corner on "containers". On "Docker" a card with Docker's logo drops into the first roadmap square behind the line. | The first of the four tools. |
| 37.5–46.4 | "Before the shipping container arrived in the 1950s, loading a cargo ship meant hand-packing loose crates, barrels and sacks of different shapes." | The crate slides aside. A paper tag 1950s lands. The SHIP slab rises. A sand block, a terracotta cylinder and an ochre sack drop onto it on "crates", "barrels", "sacks": a crooked pile; the cylinder rolls off the deck and is put back. | Every load a different shape, packed by hand. |
| 46.5–54.7 | "Containers changed global trade because cranes didn't care what was inside. Every box fit every ship and every truck." | The three pieces line up on the deck; three identical cobalt crates drop over them, one each. Each crate in turn lifts straight up and is set down again (the lift, with no crane drawn): identical boxes, different things inside. The TRUCK slab rises; crate 3 hops from the ship to the truck and fits. | One box shape, anything inside, fits everything. |
| **Scene 35** | | | |
| 54.8–57.3 | "Docker does the exact same thing for your backend." | Ship, truck, the 1950s tag and two crates sink away; one crate (emptied) slides to the middle of the corner. | The same idea, for software. |
| 57.5–60.0 | "You write a short recipe called a Dockerfile" | A paper code card lands left of the crate, titled Dockerfile, three lines typed: FROM python:3.12 / RUN apt install libvips / COPY . /app. | The recipe. |
| 60.4–65.2 | "that bundles your code, the exact language runtime, and every picky system library" | Three paper chips leave the card one at a time and drop into the crate, which hops for each: your code, Python 3.12, libvips 8.15.2. | What goes in the box. |
| 65.4–68.5 | "into one sealed, immutable package called an image." | The open crate closes: it becomes a sealed cobalt box with Docker's whale raised on its lid (a press and a hop). IMAGE is printed under it. | Sealed: nothing inside can change. |
| 68.7–71.6 | "If that container runs on your laptop in Warsaw," | A small copy of the sealed box hops from the image to laptop 1 and sits on its deck; the laptop's tag is rewritten Warsaw, a sage tick beside it. | It runs here. |
| 71.7–77.95 | "it will run the exact same way on server one, server four, and every GPU worker in the cloud." | Copies arc from the image to server 1 ("one") and server 4 ("four"): a cobalt crate rises round each; servers 2 and 3 follow at once. Copies arc to the workers and the cobalt frame lands round them. The Ubuntu, CUDA, Windows and Python tags leave as each gets its copy. The note: SETUP 40 s in plain ink; status sage, HEALTHY. The desk holds for the last second with the beads running. | The same box everywhere. |

## Notes for the reviewers

- No people and no hands: the engineers are their laptops.
- The crates and the frame are the creator's final map; they stay to the end of the video.
- The laptops stay too (the CI/CD chapter pushes from them).
- "in the cloud": the CLOUD tray arrives in the Kubernetes chapter, which is about the cloud.
- The chapter plays on the whole desk: measured, no closer view keeps the pieces in play whole without cutting a
  neighbour (the team's corner is 900 mm from the workers that get the last copy).
