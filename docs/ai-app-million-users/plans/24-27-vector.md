# Scenes 24–27 · the vector chapter: staging plan v1 (2026-11-26)

Take `vector@desk`, take seconds 0–117.03 (0 = 439.95 s in the video). It starts on cache@desk's last frame: the whole
desk front-on (pitch 40, 2.87 m): phone (x −260), the gate with its dial, API SERVER (440, 55), the MESSAGE QUEUE belt
(885), two GPU WORKERS (1330), and on the front row REDIS (400, 430) with a sticky note on its pad, POSTGRESQL (640),
OBJECT STORAGE (940), the CDN puck in front of it (940, 730); paper labels "sticky note" and "filing cabinet"; the note
USERS 50,000 / DB CPU 8% / HEALTHY.

**The creator's pictures:** the final map (docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png):
on the front row right of S3 Storage, "Embedding" (a frosted glass prism, EMBEDDING PRISM in small caps by it) and
"Vector DB" (a hexagonal block, concrete body, lavender lid). The style frame docs/ai-app-million-users/style-vector.png
(Stage 5) for the look of the meaning map.

## The desk (world mm; +x right, +z toward the viewer)

Nothing that stands moves. New pieces, all on the front row or in front of it:

- **EMBEDDING MODEL**: a frosted glass triangular prism (130 wide, 110 high, 150 long) on a pencil square at x 1170,
  z 430, its name printed under it.
- **VECTOR DATABASE**: the hexagonal clay block with a lavender lid (164 across, 132 high) on a pencil square at
  x 1400, z 430, its name printed under it. It arrives in scene 27.
- **The map of meaning**: a sheet of squared paper (460 × 330) lying in front of the front row at x 1180, z 800:
  two pencil axes with hand names, STYLE and MOOD, a small note "+ 766 more"; photos are small clay beads on it
  (lilac, orange, grey), in clusters with hand names.
- The status note: USERS; a second row IMAGES, later SEARCH (ms); STATUS.

Views are measured (scripts/ai-app/frame-fit.mjs): the phone beats on the phone and the gate (1.18 m), everything else
on the whole desk, since no closer view leaves the neighbours whole or out.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 24** | | | |
| 0–5.2 | "At fifty thousand users, VibeLens has two million stylized images in the community gallery." | The cache labels ("sticky note", "filing cabinet") slide off. Small prints rain into OBJECT STORAGE until it is heaped; a paper tag lands beside it: 2,000,000 IMAGES, counting up. The note's second row becomes IMAGES 2,000,000. | The gallery is big now. |
| 5.6–13.9 | "Users want to explore. Someone types "moody rainy anime city," or taps a photo they love and clicks "Find Similar Vibes."" | The camera travels to the phone and the gate. The phone shows a search bar; the words type themselves: moody rainy anime city. On "taps" a photo under it gets a ripple; on "Find Similar Vibes" a button with those words fills. Pen note "search by vibe" with an arrow. | What the user asks for. |
| 14.3–16.8 | "And PostgreSQL completely whiffs." | The camera returns to the whole desk. A typed slip goes from the server to Postgres: WHERE title LIKE '%moody rainy%'. Postgres gives back an empty answer card: 0 rows. | The database has no way to answer. |
| 17.0–25.5 | "Traditional relational databases are brilliant at exact matches: finding user ID four-oh-two, or photos posted after Tuesday." | The empty card slides off. Two slips go in turn and come back with a sage tick: user_id = 402 → 1 row; posted > Tuesday → 318 rows. Pen "exact match" with an arrow. | What it is good at. |
| 25.8–27.2 | "They are terrible at meaning." | Pen "meaning?" is written beside Postgres… as plain words, no question mark: "no idea of meaning". | The limit. |
| 27.4–35.5 | "If a creator titled their rainy neon portrait "Friday Night," a keyword search for "moody anime city" returns zero results." | A small paper table lands left of Redis: three titles (Night Walk #4, Friday Night, Test 2), each with a tiny print; on "Friday Night" its row is outlined and its print shown larger: a rainy neon portrait. On "moody anime city" a slip with those words is laid against the table: no row matches; a grey strip lands: 0 RESULTS. Status: red, NO RESULTS. | The words differ though the picture is right. |
| **Scene 25** | | | |
| 35.6–46.3 | "This is where modern AI backends branch away from the classic roadmap, and why you keep hearing about Embeddings and Vector Databases like Quadrant, Pinecone, or P-G-vector." | The table and strips clear. Two dashed pencil squares are drawn on the front row right of OBJECT STORAGE; on "Embeddings" pen "Embeddings" in the first, on "Vector Databases" pen "Vector database" in the second. Three logo cards land in front of them as named: Qdrant, Pinecone, pgvector. | Two new pieces are coming. |
| 46.5–50.2 | "Here is how it actually works, minus the math-textbook jargon." | The logo cards slide off. Nothing new: the camera holds the desk. | A breath. |
| 50.6–55.3 | "When a photo finishes rendering, one of our background workers runs it through an embedding model." | A worker's chip glows and a finished print comes out of it. On "embedding model" the glass prism rises on the first square (the pen word goes; EMBEDDING MODEL is printed under it); the print slides from the worker into the prism. | Where the new step sits. |
| 55.5–63.9 | "That model converts the visual vibe of the image, its colors, lighting, brushwork, mood, into a long list of numbers called a vector." | Four small pen words appear round the print in turn (colors, lighting, brushwork, mood). On "list of numbers" a paper strip comes out of the prism's front and grows, typed: [0.82, −0.14, 0.91, 0.07, …]; pen "a vector" with an arrow to it. | A picture becomes numbers. |
| 64.4–69.9 | "Think of that vector as GPS coordinates in a giant multi-dimensional map of meaning." | The squared-paper map slides in at the front right; its two axes are drawn and named STYLE and MOOD, with "+ 766 more". The strip of numbers rolls up into one lilac clay bead, which drops onto the map at its place. | Numbers are a position. |
| **Scene 26** | | | |
| 70.0–79.8 | "Photos with a similar aesthetic land right next to each other on that map. Rainy neon Tokyo shots cluster in one neighborhood; pastel watercolors cluster in another." | Beads drop onto the map one after another and gather: on "rainy neon" a lilac cluster with the hand name RAINY NEON; on "pastel watercolors" an orange cluster, PASTEL WATERCOLOR; a few grey beads elsewhere. | Similar pictures are neighbours. |
| 80.1–86.5 | "When a user types "moody rainy anime city," we convert their search phrase into coordinates on the exact same map," | A paper strip with the phrase leaves the phone, runs along the front of the desk into the prism; out comes one white bead, which lands on the map inside the lilac cluster, a dotted pencil line behind it. | The words get a position too. |
| 86.8–92.2 | "and ask our Vector Database: "Which twenty images are geographically closest to this point?"" | A pencil ring is drawn round the white bead and its nearest lilac beads; pen NEAREST 20 with an arrow. | The search is a distance. |
| 92.5–99.7 | "In milliseconds, it pulls back the exact aesthetic the user meant, even if none of those words appeared in the title." | A paper strip lands by the map: 18 ms. The ringed beads hop; small prints of rainy neon portraits fan out beside the map, the first with the paper label "Friday Night". The note's second row becomes SEARCH 18 ms; status sage, HEALTHY. | The picture is found though its title never said so. |
| **Scene 27** | | | |
| 99.8–103.9 | "Notice the pattern here? A Vector Database does not replace Postgres." | The prints and strips clear. On "Vector Database" the map lifts, shrinks and settles into the hexagonal block that rises on the second square; VECTOR DATABASE is printed under it. Postgres stays where it is; a pen "stays" with an arrow to it on "does not replace Postgres". | The new piece is added, nothing is taken away. |
| 104.2–110.2 | "Postgres holds the source of truth: who owns the photo, how many likes it has, whether it's public." | A paper card lands by Postgres, typed line by line: owner alex / likes 1,204 / public yes. | What only Postgres knows. |
| 110.4–117.0 | "The Vector Database is a specialized search engine sitting beside it, built purely for similarity and AI retrieval." | A paper card lands by the hexagon: similar to… / nearest 20. A dashed pencil line joins Postgres and the hexagon along the front; pen "beside, not instead". The desk holds still for the last second and a half. | Two databases, two jobs. |

## Notes for the reviewers

- No headings, no people, no hands; words lie on the paper; pen notes two to four words with an arrow; no question
  marks over things.
- The meaning map is flat squared paper with two named axes (the board's plan had a three-walled wire corner): it has
  to read from above at 2.9 m.
- Lilac is the AI layer's colour (the look's palette); orange and grey beads are other styles of picture.
