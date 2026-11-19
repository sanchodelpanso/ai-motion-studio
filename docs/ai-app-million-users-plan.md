# "I Scaled an AI App From 1 to 1,000,000 Users": video plan

2026-11-19. Board `i-scaled-an-ai-app-to-a-million-users` (47 scenes, 12 chapters, 2,825 words, planning estimate
17:28, about 16 min of voice at 174 wpm), planned by hand in `scripts/ai-app-board.mjs` from the creator's script and
production bible. Edit the scene list there and re-run it (`--dry` prints timings). The server refuses a changed
`brief`; later facts go in `production`. Nothing in `storyboards/motion/` exists yet: no voice, look or takes.

## The story in one line

VibeLens goes from ten friends to a million users on one desk. Every time it is about to die, the tool built to save
it snaps onto the map. At the end everything leaves again, and three pieces remain.

## The look: the two style frames, not the dark slate

The written bible asks for a matte slate canvas with neon packets. The two frames the creator attached are something
else, and they are the target:

- [style-queue.png](ai-app-million-users/style-queue.png) (Stage 3)
- [style-vector.png](ai-app-million-users/style-vector.png) (Stage 5)

What they show, and this plan keeps:

| Element | In the frames |
|---|---|
| Ground | Cream paper with a fine dot grid, soft warm key from the left, soft contact shadows |
| API server | Sand-coloured wooden cube |
| PostgreSQL | Terracotta clay cylinder |
| Object storage | Grey concrete bucket |
| Message queue | Rounded wooden conveyor running diagonally, carrying mustard tickets with typed lines |
| GPU workers | Charcoal cubes with a chip on top |
| Embedding model | Wooden triangular prism |
| Vector DB | Wooden hexagon with a lilac painted label |
| Vector space | Wireframe corner of three grid walls, clusters of clay balls (lilac, orange, grey), taped polaroids |
| Phone | Black outline phone standing at the left |
| Notes | Handwritten ink notes with curved arrows; thin dashed ink paths |
| HUD | A pinned paper card, top right, typewriter type ("USERS: 3,000") |

Measured with `scripts/palette.py`: mean saturation .10 and .08, strongly coloured pixels 2.4% and 0.5%. Renders
are held to that, except for logos.

Left out of the frames: the "Stage 3: Message Queue" caption (no chapter labels), and the long handwritten sentences
(notes are two to four words, never the narration).

Kept from the bible: the colour meanings (as muted tones on cream), round beads for live requests and rectangular
tickets for jobs, a map that never rearranges, the HUD's three rows, and the three sound motifs.

| Meaning | Bible | Here |
|---|---|---|
| Live HTTP request | Cyan dot | Teal clay bead `#5FA3B8` on a dashed ink path |
| Queued job | Amber ticket | Mustard ticket `#E3B23C` (as in the frame) |
| AI / vector | Violet | Lilac `#B9A6D6` (as in the frame) |
| DevOps | Cobalt wireframe | Cobalt steel shells, beams, belt `#3D6FB6` |
| Healthy / hit | Emerald | Sage `#9DB58F` (the frame's "Worker" highlight) |
| Fault | Crimson + shake | Red marker rings, crosses, cracks; heat shimmer |

## The desk map

One desk, seen from the front about 35° down. Each piece has a fixed plot from the first frame (dotted pencil
rectangles that ink in when the piece lands). The bible's five columns are adapted to the frames, which put Postgres
and the bucket on the front row:

```
 BACK     [CDN + world map]  [laptops]      [K8s tower]      ════ CI/CD belt ════▶
          ┌──────────────────────── cloud tray (from ch. 9) ────────────────────────┐
 MIDDLE   phone ─▶ [load balancer] ─▶ [gate] ─▶ [API ×1→×4] ══ queue belt ══▶ [GPU workers]
          │                                         ↘                                 │
 FRONT    │                     [Redis pad]  [Postgres]  [bucket]  [prism]  [vector DB] │
          └─────────────────────────────────────────────────────────────────────────────┘
 EDGES    observability glass panels (from ch. 11)                       HUD card: frame top right
```

## Chapters: crisis → tool → HUD

| # | Chapter | Crisis on the desk | Tool that lands | HUD |
|---|---|---|---|---|
| 1 | The roadmap trap | 50 logo cards crowd the frame | One wooden cube | 1 · 35 ms |
| 2 | Weekend launch | — | API, Postgres, bucket (JPEG bounces off Postgres) | 10 · 45 ms |
| 3 | Free-credit pirates | `/user_12 → /user_89`; red bot swarm | Gate: WHO? / ALLOWED? + wristband (JWT) + 5/HOUR gauge | 500 · $420/hr → $12/hr |
| 4 | Frozen upload screen | 8 thread slots jam on 12 s jobs | Café diorama → queue belt + 2 GPU workers | 3,000 · 14,200 → 32 ms |
| 5 | Gallery meltdown | SELECT slips cook Postgres | Redis sticky-note pad (hit/miss/TTL), CDN dome + 3 pins | 15,000 · DB 99% → 8% |
| 6 | Photos with this vibe | `LIKE '%…%'` → 0 RESULTS | Prism → map of meaning → vector DB hexagon | 50,000 · 18 ms |
| 7 | One server hits the wall | Only the cube shakes; grows, cracks | 4 cubes + load balancer; server 3 dies harmlessly | 150,000 · 100% → 28% |
| 8 | Works on my machine | Red error slips from 4 laptops | Dockerfile → cobalt image → shells everywhere | 200,000 · 4 devs |
| 9 | The 3 AM spike | Night blue; belt overflows; 2 OOM | Cloud tray + Kubernetes tower, rulebook, 12 workers, dawn | 500,000 · queue 48,000 → 120 |
| 10 | Friday deploy | Red ring greys the whole map | CI/CD belt: tests reject, canary 5%, rollback | 750,000 · v2.4 live |
| 11 | Flying blind | All green, 6 complaint cards, fog | Metrics / logs / traces panels; HEIC fix; coffee | 1,000,000 · 6% → 0.0% |
| 12 | The complete picture | — | Everything leaves in reverse with its scar tag | 1,000,000 → 1 |

## What changed from the script and bible

- **No host.** The seven A-roll moments play over the desk.
- **No people or hands.** The café has machines and slips, not baristas. The JWT stamp moves by itself. Laptops have
  no one at them, and at 3 AM a phone lies face down. Taps show on the phone's own UI. The only people are in real
  archival shipping photographs.
- **No cuts.** The bible's "cut to" and "full-screen transition" moves become camera travel, pushes, or dioramas and
  prints sliding onto the front of the desk while the map softens behind.
- **Narration fixes** (otherwise word for word):
  - five servers → four, to match the map
  - "standardized in the 1950s" → "arrived in the nineteen-fifties"
  - "orders placed after Tuesday" → "photos posted after Tuesday"
  - "pastel oil paintings" → "pastel watercolors", the frame's cluster
  - the Prometheus/Grafana aside moved into its sentence
- **Spoken forms.** The narration is stored as the voice should say it: engine-X, Quadrant, Oh-Auth, H-E-I-C, C-I C-D,
  J-W-T, S-three. Check these on the first voice run.
- **The end-screen CTA lower third** is left off the picture. It can go in the YouTube end screen.
- **The trace.** The red hop is the GPU worker (the HEIC resize), matching the narration. The bible's 10B named the
  embedding worker.

## Next

1. Voice: `POST /api/voice/generate {"board":"i-scaled-an-ai-app-to-a-million-users"}`, then measure wpm.
2. No separate look step: the look (cream dotted desk, key light, the block kit) is written in code while staging
   the first scenes, held to the two frames side by side and to `palette.py`. Scene 1 is scheduled for 07:30.
3. Block out the whole desk with every plot, so later chapters only ever add pieces.
4. Pilot: chapter 4 (the queue). It is the style-queue frame, so it can be checked against it directly. Then review,
   then the chapters in order.
5. Generated props (Qwen, locally): the selfie and its three styles, the neon, watercolour and pixel polaroids, the
   café, and the complaint cards. Fetched: real logos and the two archival shipping photographs.
