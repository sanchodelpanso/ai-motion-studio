# Style rules: "I Scaled an AI App From 1 to 1,000,000 Users"

**Strict.** Every frame is held against the creator's references:
- `docs/ai-app-million-users/style-queue.png` (Stage 3) and `style-vector.png` (Stage 5);
- the opening frame sheet and Stage 4 caching frame (2026-11-19, in the conversation);
- the engraved clay keys example.

A rule broken is a fault, not a taste. Written 2026-11-19 after six rounds of a style test that rebuilt Stage 3 with the
board's parts (`scripts/ai-app/style-test.mjs`, take `style@test`, never played).

## 0. The creator's standing rules: check every scene against these before showing it

Collected 2026-11-20 from the creator's 32 review comments on scenes 1–2 and the chat around them. Each line was a
fix once; none should need making again. Where a later section says otherwise, this list wins.

**Staging and composition**
- No headings or titles on screen. A heading in a reference picture is not a request.
- No status card until it holds a real value: no "USERS: ?".
- No placeholder notes (the references' "Hand notes", "search result sketched above"), no question marks over things.
- Words lie on the paper in perspective, never turned to face the camera: notes, labels, tags, counts.
- Nothing overlaps text: arrows start below the words they leave, and pieces never sit on a label.
- Lines never pass under a clay piece. Route them round each piece's real (turned) footprint, or leave the line out.
- A big move is staged where it can be seen: pull the camera back first, then sweep.
- Nothing arrives early: an arrow or mark is drawn while the voice says what it shows, together with the motion it
  describes, never before it.
- Clear what has been read before the next beat. A close-up never keeps a far scene's leftovers.

**Paper**
- A form is thin, gently bent white paper, stacked:
  - an under-sheet, then the sheet;
  - fields as strips of paper laid on it, in a darker paper so they read;
  - a button as a dark green paper strip, never a rounded button.
- Cut-out words (LOGIN PAGE, SUBMIT) are painted into the sheet's colour map: the layer under it shows through, with
  a shadow along the cut edge. Never alpha holes: they vanish in Blender.
- No outlines on any paper.
- A form is held by two small dark metal pins at its top edge. A note is held by a white pushpin (wide flat head,
  narrow waist, collar), tilted.
- The surface is a fine, even pebbly tooth (make_paper.py → ai-paper-tooth.png). Never fibre strokes or specks.
- The desk paper's colour and dots never change unless asked. Its roughness is its own.
- A status note is a bent paper note lying on the desk:
  - it falls flat with its words already on it, settles, then the pin comes down;
  - its status dot is a soft clay drop that falls and spreads;
  - its rows are the name small and grey on the left, the value larger and dark on the right, with a rule between rows;
  - it uses the worn typewriter face.

**Clay**
- Hand-made forms (kit.handmade / COL.handmade) with the pressed-clay map: thumb dents, short creases, a dusty grain.
- Matte like dry pottery, almost no reflection.
- Brand colours where the brand has a strong one, muted toward grey, with the logo in white; otherwise cream, sand or
  charcoal with the logo in the brand's colour.
- Logos and names are raised (extruded), about 6 mm on a tile, with a logo-shaped shadow. Use recognisable marks
  (Redis: the classic stacked layers).

**Type**
- Printed words that aren't cut out use the hand only: capitals for labels and tags, mixed case for notes.
- The hand is drawn as felt-tip marker ink, not flat black: translucent charcoal, darker rims and pools, dry streaks.
- Typed documents (the status note, typed sheets) use the worn typewriter face, in faded ink.

**Lines**
- Every arrow is a drawn stroke (parts/ink, a drawing app's brush):
  - a hand's wander, width from speed, tapered ends;
  - ink that streaks along its length;
  - soft graphite, never black;
  - the head as two more strokes.
- In a tangle, arrows wander through the gaps between pieces and curl into loops.

**Motion** (the principles of animation, always)
- **Landing:** fall accelerating, press flat on impact, rebound with a small hop, settle in smaller swings.
- **Throwing:** wind up first (anticipation), then accelerate, with ghost trails for speed (no motion blur in the
  engine).
- **Groups:** move in a ripple (overlapping action).
- **Soft things stay soft:** a rolling ball stretches when fast, presses short when braking, overshoots a hair.
- **A trail follows what draws it:** the red line under a tag ends under its ball, never ahead of it.

**Shadows**
- Everything casts a shadow, down to the smallest bead. The soft key washes small things out, so they carry a contact
  shadow (COL.softShadow).
- A contact shadow stays on the desk when its piece lifts (COL.keepOnDesk). A shadow that rose with its piece became a
  dark sheet over everything below, and flickered.

**The final render (Blender) must match the app**
- Anything soft or cut is in a colour map's alpha, never an alpha map, which glTF does not carry.
- Fine textures are filtered with full anisotropy and eased off at low camera angles: they turn into horizontal
  streaks.
- Lines sit 0.9 mm clear of the paper (closer, they fight it for depth and flicker). No hair-thin tapers.
- New asset files are written completely before anything points at them, with a new name each time.

**The launch pictures (2026-11-20, comments 33/35/36 and the chat pictures)**
- Each beat's frame is held against its picture, and the voice's subject is the largest, most central thing in it.
- Pieces are clay that rises out of its pencil blueprint, layer by layer: the API server as stacked slabs with dark slots
  (rack units), Postgres as three terracotta discs with typed paper slips on its side (one table a disc), object
  storage as a concrete cup.
- Piece names are printed capitals (Inter, ~20 mm) on one line under the squares, a circled number beside each; hand
  capitals only on the blueprints.
- The status note keeps one size on the screen and owns the frame's top right: nothing else is staged there.
- Clay hides the paper behind it: a note, label or block placed behind a piece goes far enough back to clear its
  silhouette, or beside it, or in front.
- No slivers: a neighbour piece is either whole in the frame or out of it; a word is never cut by the edge.

**Working with the creator's comments**
- Read sequence.notes, with their pictures under scenes/refs/.
- Fix every comment, mark each done with a reply saying what changed, and read the notes again before finishing: new
  ones arrive meanwhile.
- When the creator says something is missing, look at their live app before answering.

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

## 8. Paper pieces: cut card stock, forms as layered paper

The creator, 2026-11-19, with the LOGIN PAGE card picture: "most of such papers should be like cut out, or if it's a
form with fields or buttons, like layered paper; text on a button is also cut out". This applies to every paper piece
that lies on the desk: the LOGIN PAGE card, the pinned USERS card, typed sheets (DEFINITIONS), the search card, logo
cards and tickets. It does not apply to words written straight on the desk (marker notes, arrows), which stay ink.

**Plain cards** (one sheet, only words on it, like LOGIN PAGE):
- Thick cream card stock cut out of a sheet: about 2–3 mm thick, square-cut edges, the side faces a shade darker.
- No rounding, bevel or grain on the cut.
- It sits a few mm off the paper. Its soft drop shadow falls down-right and stays close: the reference's offset is
  about 1/20 of the card's width.
- Words are printed in clean dark sans caps (Inter, medium), centred, with a little letter spacing. They are not cut.
- The colour is a warm off-white, a shade darker than the desk paper, so the card reads as a separate piece.

**Forms** (anything with fields or buttons: the login form, a search box, a settings card):
- Built as **layered paper**, each layer real thickness with its own small shadow on the layer below:
  - the base card;
  - each **field** a window cut through a top sheet, showing the darker layer under it (or a thin strip of paper laid
    on top, never a drawn outline);
  - each **button** a raised paper layer of its own.
- **Button labels are cut out**: the letters are holes through the button layer, showing the layer beneath. They are
  never printed.
- Field labels and the form's title may be printed as on a plain card.
- No pencil outlines for fields or buttons: the form's structure is the paper's layers.

**How to build them:**
- Real geometry, not a print with a fake shadow: a box mesh per layer, at the card's thickness.
- Cut-out letters and windows are holes through the layer: an alpha-cut print, or holes in the mesh, so light and
  shadow pass through them. Each layer's shadow falls on the next.
- Tilt and position like a card dropped on the desk: never perfectly square to the frame (±1–3°).
- One shared helper in the look builds every paper piece, so all of them agree ([[consistency-as-shared-kit]]).
  Parts to move onto it:
  - toolcard (LOGIN PAGE, logo cards);
  - hud (the pinned card);
  - sheet (DEFINITIONS);
  - searchcard;
  - the phone's paper tags.

## 8b. Clay details (the creator, 2026-11-19)

- **Logos and names stand up out of the clay** as raised relief ("extruded, not intruded"), their edges softened:
  kit.emboss_top(). Cutting them in (kit.engrave_top) is the old way; move each piece to relief when it is next
  touched.
- **Colours are muted, like the references.** Sage-grey, soft ochre, grey-blue; the warm key adds saturation, so each
  piece is checked in the scene, not in its Blender preview.
- **A tool takes its brand's hue, muted:** Redis brick red (#a27a72), Kafka ochre, Kubernetes grey-blue.
- **Status dots are small clay spheres**, lit by the scene's key and casting their own small shadow, never flat
  painted dots. Examples: the failure tags' dots (red, turning sage) and later the HUD's HEALTHY dot.
- **Every clay surface is hand-made:** a slightly uneven form (kit.handmade / COL.handmade) plus the pressed-clay
  normal map (make_press.py), with thumb dents, creases and a dusty grain. A flat top that carries words or a logo
  stays nearly level.

## 8c. Type and shadows (the creator, 2026-11-19)

- **Printed words (not cut out) use two faces only**, both the hand (`pen`): mixed case for notes ("Why do they
  exist?"), capitals for labels and tags ("DB MELTED"). Typed documents keep the worn typewriter (the pinned USERS
  note, typed sheets); screens keep their UI type; cut-out words are holes, not type.
- **The hand is drawn as marker ink**, not flat black: a translucent charcoal, the middle of a stroke lighter than
  its rim, darker pools where the tip rested, dry streaks, a fine grain (parts/note).
- **Everything casts a shadow, down to the smallest piece.** The soft key washes out anything smaller than its
  penumbra, so small and thin pieces carry a contact shadow (COL.softShadow): status spheres, beads, the pushpin,
  paper sheets and strips stacked on each other. A new small piece gets one too.

## 8d. Motion, logos and clay finish (the creator's comments 12–24, 2026-11-19)

- **Animation follows the core principles.** A piece that lands falls accelerating, presses flat on impact (the
  blocks' `squash`), rebounds with a small hop and settles in smaller swings. A piece that is thrown winds up first
  (anticipation), then accelerates. Groups move in a ripple (overlapping action). Nothing starts or stops linearly.
- **Speed is shown.** A fast throw trails ghosts (the blocks' `smear`, along `params.dir`), since the engine has no
  motion blur. A sweep is staged after the camera has pulled back, so it is seen.
- **Logos are raised solids** in their brand's colours (blender/models/ai-logos/make_logos.py), with a logo-shaped
  contact shadow.
- **Tile colours follow the brand where it has a strong one**: a muted tile in the brand's colour with the logo in
  white. Otherwise a cream, sand or charcoal tile with the logo in the brand's colour. Recognisable marks only (Redis:
  the classic stacked layers).
- **Clay is dry pottery clay:** fully rough, almost no reflection.
- **Lines never pass under a clay piece:** arrows are routed round every footprint, or left out.
- **Every arrow is a drawn stroke** (parts/ink, the way a drawing app makes one): resampled path, a hand's slow
  wander, width from speed (thin on straights, fuller in turns), tapered where the pen lands and lifts, ink that
  streaks and drifts along its length, a head of two more strokes.
- **Arrows are soft graphite, never pure black**, a little see-through, with feathered edges (no stair-steps), and
  they wander: through the gaps between pieces, with a loop here and there (the creator's second tangle picture).
- **Arrows are drawn while the voice names what they join**, not all at once.
- **Words lie on the paper** (hand notes, tags, +47 MORE), never turned to face the camera.

## 9. How a frame is checked

Every first frame of a beat is put side by side with the nearest reference: `scripts/palette.py` plus a contact sheet.
The Art director's review lists each rule above as pass or fail for its frames. Any fail is a comment.
