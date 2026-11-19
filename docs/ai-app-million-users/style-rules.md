# Style rules: "I Scaled an AI App From 1 to 1,000,000 Users"

**Strict.** Every frame is held against the creator's references:
- `docs/ai-app-million-users/style-queue.png` (Stage 3) and `style-vector.png` (Stage 5);
- the opening frame sheet and Stage 4 caching frame (2026-11-19, in the conversation);
- the engraved clay keys example.

A rule broken is a fault, not a taste. Written 2026-11-19 after six rounds of a style test that rebuilt Stage 3 with the
board's parts (`scripts/ai-app/style-test.mjs`, take `style@test`, never played).

## 1. The frame is a diagram

- A settled frame reads like the references: the pieces of the current stage laid out in reading order (phone at the
  left, then the server, then what it talks to), all named, notes and arrows between them.
- **Scale.**
  - The piece the voice is about is 10–16% of the frame's width.
  - Neighbouring pieces stand 0.8–1.5 piece-widths apart. The reference spacing, not the old desk map's 300–600 mm.
- **Coverage.**
  - No more than about a third of a settled frame is empty paper.
  - A frame with one small piece in a field of paper is wrong unless the beat is about absence ("the void").
- **Close-ups** on one piece last at most 2–3 s, then the camera returns to the diagram.
- **Camera.** Yaw -30 (the three-quarter of the references), pitch 35–40, distance 2200–3000 mm for a settled diagram;
  lens 20°.

## 2. Pieces: abstract matte clay

- **Matte clay, never wood**, with no texture or grain. Rounded edges: a bevel of 10–12% of the piece's size.
- **Faces step with the light:** the top lightest, the left face middle, the right face darkest. Self-glow (emissive) is
  at most 0.12; more flattens the faces.
- **Palette** (look P):
  - sand `#e0d4bf` (servers, the belt);
  - terracotta `#a85d48` (Postgres);
  - concrete `#c7c6c1` (buckets, the CDN);
  - charcoal `#3a3a3d` (GPU workers, chips);
  - sage `#a7b796` (Redis, healthy);
  - mustard `#e1aa3c` (queued tickets, Kafka);
  - slate `#7d8ea3` (Kubernetes);
  - lilac `#b9a6d6` (the AI layer);
  - teal `#5fa3b8` (request beads);
  - red marker `#c7432e` (faults only).
- **Sizes** (mm):

  | Piece | Size |
  |---|---|
  | server cube | 160 |
  | Postgres | r 55, h 100 |
  | bucket | r 62, h 82, flared, a thick rim |
  | GPU worker | 160, with a dark chip and pins |
  | phone | 180 × 360, standing, black outline, white unlit screen |

- **Tools named in the outage frames are clay tiles in their colour**, with the logo on top: Redis sage, Kafka mustard,
  Kubernetes slate. They are not paper cards.

## 3. Words: three kinds, never lying flat

1. **Engraved names.** A clay piece with a flat top carries its name and a line icon pressed into the top: `block`
   params label and icon (server, db, bucket, chip, globe), or a logo; the cylinder carries them on its lid. In Inter.
   This is the first choice for naming a clay piece.
2. **Floating names.** For pieces without a flat top (the phone, the bucket, a group):
   - Inter caps, about 20 mm letters, standing up facing the camera (desk.mjs `stand(ROT, 52°)`);
   - directly above or below the piece, within one piece-height;
   - an optional second line in brackets, smaller: "(RAM)", "(DATABASE)".
3. **Notes.**
   - The `pen` font (Patrick Hand): an upright, rounded marker hand, mixed case, 26–30 mm letters, ink `#2a2622`,
     standing facing the camera.
   - At most about five words a line. **Always with a thin curved arrow** to what the note explains.

**Never:**
- text lying flat on the desk (the perspective slants and squashes it);
- Caveat or Permanent Marker;
- the typewriter face for names (it is for typed paper: tables, tickets, the USERS card);
- a word wider than its print area (check that nothing is clipped).

Use plain ASCII quotes and "->" in notes: the pen font has no curly quotes, "→" or "…".

## 4. Lines

- **Arrows:** thin ink, 2.4 mm, curved through three points, a small open head.
- **Dashes:** requests dashed 10/7 mm; data flows dotted 3/6 mm. A connector may end in small filled dots
  (`ink` dots: 1).
- **Never** thick grey straight dashes, or straight rules across the desk.

## 5. The USERS card

- A cream paper card pinned top right: one line, typewriter type, a slight tilt, a soft drop shadow down-right, a beige
  pushpin.
- About 13–14% of the frame's width, with margins of 3% at the side and 4.5% at the top.
- Extra rows only while the voice is on them, then they fold away.
- (The engraved-keys example shows it as a clay pill: open question.)

## 6. Light and paper

- **Key:** high and soft (keyPitch 64, shadowSoft 18, penumbra 8, shadowDark 0.72, room 0.7). The result is short soft
  shadows just under each piece, toward the bottom right; never long dark streaks.
- **Paper:** `#f6f5f1` lit, `#eeede8` shaded, a fine grey dot grid; vignette 0.07; no warm wash.
- **Budget:** mean saturation about .08–.11, strong colour under 2.5% (logos and photos excepted). Measure with
  scripts/palette.py.

## 7. Emphasis, from the references

- A soft marker swatch in a meaning colour behind a key name: sage behind "Worker 1–3" and "REDIS CACHE", lilac behind
  "VECTOR DATABASE".
- A red marker strike-through on a value that is no longer true ("DB CPU: 99%").
- A small taped sticky note for a small fact ("TTL: 60s").
- Washi-tape strips may hold paper pieces down.
- No chapter captions on screen.

## 8. How a frame is checked

Every first frame of a beat is put side by side with the nearest reference: `scripts/palette.py` plus a contact sheet.
The Art director's review lists each rule above as pass or fail for its frames. Any fail is a comment.
