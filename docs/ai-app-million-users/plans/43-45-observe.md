# Scenes 43–45 · the observability chapter: staging plan v1 (2026-11-26)

Take `observe@desk`, take seconds 0–102.91 (0 = 939.43 s in the video). It starts on cicd@desk's last frame: the whole
desk front-on (pitch 40, 3.9 m). Middle row (z 55): phone x −480, LOAD BALANCER −215, WHO? −12, ALLOWED? 186 with its
dial, four API SERVERS in cobalt crates on the CLOUD tray (442), the MESSAGE QUEUE belt 885, two GPU WORKERS in a
cobalt frame (1338). Behind the tray KUBERNETES (442, −215); at its right the cobalt rail with its metal carriage and
the three station tags tests / quality / build. Front row (z 430): REDIS, POSTGRESQL, OBJECT STORAGE, EMBEDDING MODEL,
VECTOR DATABASE; the CDN puck. The team's corner at the front left: three laptops, the sealed IMAGE box, Git's card.
Behind the desk at the left: four roadmap squares, three of them filled (Docker, Kubernetes, CI/CD). A paper tag
FRIDAY / 4:55 PM behind the phone. The note: USERS 800,000 / ERRORS 0.1% / HEALTHY. Request beads run from the phone
through the box and the gate and hop into the four servers.

**The creator's picture** (docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png): three **frosted
glass panels** stand at the back of the desk: METRICS (a line chart crossing a red 1% line), LOGS (rows of monospace
text), TRACES (slate bars with one terracotta slow span). The note reads USERS 1,000,000 / ERRORS 1.4% / a red dot
TRACING. This chapter ends on that picture.

## Where things go (world mm; +x right, +z toward the viewer)

- **The three panels** (new part `panel`, each 330 wide and 215 high, tipped 18° back) at the back: METRICS at −330,
  −400 (turned a little toward the middle), LOGS at 60, −410, TRACES at 720, −400 (turned a little toward the middle).
  To make room the roadmap row (its four cards complete) is cleared as the panels are announced, and the two printed
  names of the pipeline's halves are rubbed out.
- **Complaints and facts** land on the free paper behind the phone and load balancer (x −560 … 100, z −200 … −380)
  until the METRICS panel needs the sky above it; after that, on the paper below the laptops.
- **One traced request**: a white bead with a red band, larger than the others (r 19), and a thin teal line drawn on
  the paper along the fronts of the pieces it visits.
- The status note: USERS; ERRORS; STATUS (HEALTHY, then NO DATA, ALERT, TRACING, HEALTHY).

Views are measured (scripts/ai-app/frame-fit.mjs): the whole desk with the panels' tops, 3.96 m.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 43** | | | |
| 0–2.9 | "Congratulations! You hit one million users." | The FRIDAY tag leaves. USERS rolls to 1,000,000; the phone hops. | The goal. |
| 3.3–6.3 | "Every server shows green. Nothing has crashed." | A sage tick lands on each of the four servers, on both GPU workers and on the load balancer, one after another. | All lights green. |
| 6.7–8.6 | "Yet Twitter is filling up with complaints:" | Three small paper cards with X's logo drop in a loose pile on the free paper behind the load balancer: "blank screen again", "where is my selfie", "10 min. nothing." | Users say otherwise. |
| 8.9–12.0 | "I uploaded my selfie ten minutes ago and got a blank screen." | A larger card lands on the pile with the sentence in pen, in quotes. The phone's screen goes blank. | One user's words. |
| 12.3–19.5 | "Because your system is now distributed across dozens of containers, a queue, a vector database, and GPU workers," | The four crates hop in a ripple ("containers"), the belt ("queue"), the hexagon ("vector database"), the two workers. | Many places it could be. |
| 19.8–22.2 | "you have no idea where the failure is hiding." | A red request bead leaves the phone, passes the box and the gate, hops toward the servers and is gone in the air. | A request lost somewhere. |
| 22.6–28.2 | "Did NGINX drop the request? Did the GPU worker time out? Did the embedding model crash?" | A pencil ring is drawn round the load balancer, then round the workers' frame, then round the glass prism, each on its sentence; all three stay. | Three suspects, no evidence. |
| 28.4–32.4 | "You are flying a passenger jet through fog with no instruments." | The sage ticks fade. The note's second row reads ERRORS — — and its status NO DATA in grey. | Nothing to read. |
| **Scene 44** | | | |
| 32.6–36.5 | "You unlock the final piece of the backend puzzle: observability," | The rings are rubbed out, the complaint cards leave. An Observability card (Grafana's logo) drops into the fourth roadmap square; the four cards hop in a ripple. | The fourth and last tool. |
| 36.7–37.9 | "built on three pillars," | The roadmap row lifts off (cards and squares). Three pencil outlines are drawn at the back where the panels will stand. | Three parts. |
| 38.0–41.9 | "using tools like Prometheus, Grafana, and OpenTelemetry." | Three logo cards land on the free paper behind the load balancer on their names, and leave together. | Real tools. |
| 42.1–52.9 | "Metrics, like Prometheus visualized in Grafana, are your dashboard gauges: requests per second, error percentages, GPU queue depth, and memory usage." | The METRICS panel rises on its outline; its line starts to draw, calm, under a red 1% line. Four paper chips land in a row before it on their words: req / s, error %, queue depth, memory. The note's row reads ERRORS 0.3% again. | Numbers over time. |
| 53.3–60.9 | "You set automated alerts so your phone buzzes the second error rates cross one percent, long before users complain online." | The chips leave. The line climbs and crosses the red line (red above it); at that moment a red bead arcs from the panel to the laptops, which shake; a paper tag lands below them: ALERT · errors over 1%. The note: ERRORS 1.4%, red; status ALERT. | Told by the system, not by users. |
| 61.2–67.7 | "Logs are the black-box flight recorder: timestamped records of exactly what went wrong inside a specific container." | The LOGS panel rises; its rows type in, with times at their left; on "went wrong" one row turns red (gpu-12 ERROR unsupported HEIC). On "specific container" a red marker ring is drawn round the workers' frame. | What happened, and where. |
| **Scene 45** | | | |
| 67.8–71.9 | "Distributed traces are the GPS tracker for a single user request." | The pipeline's two printed names are rubbed out; the TRACES panel rises at the right of Kubernetes. A white request bead with a red band leaves the phone. | One request, followed. |
| 72.3–82.2 | "They stitch together that request's entire journey: from NGINX, to API server four, to the message queue, to GPU worker twelve, to the vector database," | The bead reaches each piece on its name (box, server 4, belt, the workers, the hexagon), each hopping as it arrives; a thin teal line is drawn behind it along the pieces' fronts; in the panel a bar is drawn for each hop, a waterfall. | The whole path in one picture. |
| 82.6–86.6 | "showing you to the exact millisecond which hop slowed down or failed." | The fourth bar (gpu-12) turns red, with 2,340 ms on it. | The slow hop. |
| 87.0–90.2 | "Within three minutes, your trace lights up in red:" | The note's status: red dot, TRACING. The ring round the workers pulses once. | Found in minutes. |
| 90.3–95.0 | "a third-party image resize library is choking specifically on iPhone HEIC files." | A paper card lands below the laptops, two lines: image resize library / fails on iPhone .HEIC (the second in red). | The cause. |
| 95.5–98.0 | "You push a fix through your CI/CD pipeline," | A change chip (fix) goes laptop → Git → carriage; the three ticks blink in turn; the image reaches Kubernetes; a white bead from it to the workers; the red ring is rubbed out. | Fixed through the line built last chapter. |
| 98.3–100.4 | "watch the Grafana error line drop back to zero," | The METRICS line falls to zero. The note: ERRORS 0.0%, status HEALTHY. The red rows on LOGS and TRACES stay as records. | Confirmed by the same panel. |
| 101.0–102.9 | "and finally pour yourself a coffee." | A clay mug drops beside the laptops. | Done. |

## Notes for the reviewers

- The panels stay to the end of the video.
- No question marks are drawn: each "did …" is a pencil ring round the suspect.
- The panels' small type is texture at this distance, as in the creator's picture; every fact a viewer must read is
  also a tag on the paper or in the status note.
- The chapter plays on the whole desk: no closer view keeps the pieces in play whole (measured in the chapters before
  this one).
