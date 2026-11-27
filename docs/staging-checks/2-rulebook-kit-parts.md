# Part 2. The board's rulebook, staging kit and parts

Read [README.md](README.md) and [1-measures.md](1-measures.md) first. This part is about one board:
`i-scaled-an-ai-app-to-a-million-users-v2`. Its twelve takes are all written by chapter files
(`scripts/ai-app-v2/<chapter>.mjs`) on one shared kit (`scripts/ai-app-v2/stage.mjs`) from one set of parts
(`storyboards/motion/<board>/parts/`), in the library look `library/looks3d/porcelain-iso`. So a rule put into one
helper or one part reaches the whole video when the takes are staged again.

Each rule below names the comments it comes from (numbers are the comments' `n`; the table of all 33 is in
[3-restage.md](3-restage.md)).

## B. The rulebook

### B1. The palette, visible to the rules tooling

`paletteOf()` in `tools/motion/rules.ts` reads `motion.lookPatch.palette`, kept as `look/patch.json`
(`tools/motion/project-files.ts`, `SINGLE`). This board has none, so `rulesText` prints palette names without colours
and the parts scan has nothing to compare with. Write `storyboards/motion/<board>/look/patch.json` with a `palette`
holding the look's own `P` values unchanged (`library/looks3d/porcelain-iso/look.js`, lines 26–36): a turn that changes
nothing and makes the palette known. Draw one frame before and after and confirm they are the same.

### B2. `look/rules.json`

Write `storyboards/motion/<board>/look/rules.json`. The form is `DesignRules` (`tools/motion/rules.ts`), with the two
fields part 1 adds (`limits`, `symbols`). Draft, to adjust after the baseline run and the creator's answer:

```json
{
 "about": "An isometric technical illustration on cream grid paper: matte porcelain pieces with a thin ink line, one soft key from the front left. One sheet of paper; each panel is a station on it; the camera travels between stations and creeps while it holds. Colour is a meaning, or a company.",
 "colours": [
  {"role": "paper", "palette": "paper", "means": "the sheet everything stands on, the same in every scene", "also": ["grid"]},
  {"role": "body", "palette": "clay", "means": "every piece's porcelain", "also": ["clayDeep", "clayDark", "engrave", "engraveDeep"]},
  {"role": "ink", "palette": "ink", "means": "type and drawn lines; soft ink is also a response travelling back", "also": ["line", "inkSoft", "inkFaint"]},
  {"role": "go", "palette": "teal", "means": "a request, a pass, healthy, verified", "glows": true, "also": ["tealDeep", "tealSoft", "tealGlow"]},
  {"role": "stop", "palette": "coral", "means": "a bot, a fault, a block, refused", "glows": true, "also": ["coralDeep", "coralSoft", "coralGlow"]},
  {"role": "warn", "palette": "mustard", "means": "a warning, a note, a time limit", "also": ["mustardDeep", "note"]},
  {"role": "glass", "palette": "glass", "means": "AI and storage: frosted glass"},
  {"role": "screen", "palette": "screen", "means": "a display's face", "also": ["screenDark", "photoSky"]}
 ],
 "shapes": [
  {"kind": "name", "helper": "K.name(id, text, of, t)", "means": "a piece's name lies on the paper at the front edge of the piece, reading up to the right"},
  {"kind": "logo tag", "helper": "K.logo / K.logos", "means": "a tool's or company's real logo on a floating tile in its brand colour, its name under it; it floats in on its word and leaves within a few seconds"},
  {"kind": "route", "helper": "K.link(id, from, to, {kind: 'track'})", "means": "a solid floor arrow for a route that stays; it starts and ends on the sides of the two pieces"},
  {"kind": "message", "helper": "K.link(id, from, to, {kind: 'path'})", "means": "a dashed curved line with an open arrowhead and beads for one message; the same ends rule"},
  {"kind": "slot", "helper": "K.slot(id, n, at)", "means": "a dashed outline on the paper where a piece will stand, its number pale inside; it fades as the piece arrives"},
  {"kind": "status tag", "helper": "K.status(id, text, t0, t1)", "means": "the one held tag at the frame's top right"},
  {"kind": "aside", "helper": "K.aside(id, type, params, t0, t1)", "means": "a small picture of a claim, held under the status tag for as long as the claim is said"}
 ],
 "type": [
  {"role": "name", "means": "JetBrains Mono, lying on the paper", "min": 22},
  {"role": "status tag", "means": "Mona Sans label, one size on screen whatever the zoom", "px": 25},
  {"role": "on a piece", "means": "printed on the piece's face, fitted to it", "min": 18}
 ],
 "layout": {
  "onBoard": false,
  "rules": [
   "What the sentence is about is the largest thing in the frame and sits in its middle; the frame is drawn at the scale of the creator's panels, never fitted round everything with a margin.",
   "Nothing the sentence does not use holds more of the picture than its subject. What an earlier beat built and this one does not use is cleared with an exit, or small at an edge.",
   "No piece, name or marker is hidden behind another, unless it stands in or on it.",
   "A name lies at the front edge of what it names, within 60 px at 1080.",
   "An arrow starts and ends on the sides of the pieces it joins.",
   "The top band of the frame stays clear for the status tag: nothing passes under it.",
   "One thing, one copy: the camera never travels to a second copy of something already on screen. The scene clears round it and carries on."
  ]
 },
 "rules": [
  "Every sentence gets its picture: something that is not a word enters or changes for it. A tag or a name is not enough.",
  "The opening minute never rests: something new every three seconds at most.",
  "No word twice on screen at once: a thing printed on a piece is not also written beside it.",
  "Tools and companies appear by their real logo in their brand colour, on a floating tag that leaves; what stands for a company wears its colour (Reddit's crowd is orange-red).",
  "A piece still to come is a dashed slot on the paper, never a solid numbered block.",
  "A request goes out in teal along its line; the response comes back along the same line in soft ink, carrying what it returns.",
  "One symbol, one meaning. The teal check coin means verified and nothing else; healthy or done is the piece itself lit teal.",
  "Nothing pops: whatever appears, leaves or changes moves over several frames, eased; several of a kind arrive as a wave.",
  "A tap is shown on the screen itself (the button sinks, a ripple), never a finger.",
  "No chapter label, heading or wordmark on screen; no count written where the picture already shows it.",
  "Every solid thing casts its shadow on the paper, a floating one too."
 ],
 "symbols": [
  {"type": "status", "param": "kind", "value": "ok", "means": "verified"},
  {"type": "status", "param": "kind", "value": "fail", "means": "refused"},
  {"type": "status", "param": "kind", "value": "alert", "means": "outage"},
  {"type": "status", "param": "kind", "value": "warn", "means": "warning"}
 ],
 "limits": {}
}
```

Check it reads: `GET /api/storyboards/<board>/motion/rules` returns the text, and the scan lists the parts that type
colours by hand (fix those you touch; do not start a colour pass).

Rule to comment: slots 24; logo tags 14 and 34; names at the front edge 15 and 21; arrow ends 19; no word twice 20;
one copy 12; subject central 7, 13, 29; every sentence its picture 30, 31, 33; the opening 4; response 23; one symbol
10 and 32; nothing pops, waves 2 and 25; shadows 11; counts not written 1, 8, 9.

## C. The staging kit (`scripts/ai-app-v2/stage.mjs`)

Keep every existing helper's name working while the chapters are moved over, then delete what nothing uses. Every
time in a chapter file still comes from the voice (`T(scene, word, n)`).

### C0. Ground work

- `EASE` (line 65) has `linear`, `ein`, `eout`, `eio`. Add `expo` and `bout` with the engine's own formulas
  (`src/mg/evaluate.ts`, about lines 12–18), or `valueAt` breaks the first time a key uses them.
- `X.node(o)` passes `rel` and `means` through to the instance. `put(id, type, about, at, params, o)` takes `o.rel`,
  `o.means`.
- `X.beat(t, ids, why)` collects beats; `finish()` turns them into `focus`: each beat runs to the next beat's start,
  the last to the take's end. `X.allow(key, why)` collects `allow`. `finish()` writes both.
- A size table `SIZE`: for each part type a function of its params giving its half sizes on the ground and its
  height in mm (`{hx, hz, h}`), as its code builds it: server 120 × 75 × 92 from `w`, `d`, `h`; postgres from `r` and
  `h` with the small stack at +x; bucket r 70, 112 tall and the sheet above it; gpu from `n` (slabs 78 apart); phone
  standing about 75 × 45 × 300 times its scale; block and logotile from their params; status from `r`; glasscube from
  `size`. `K.foot(id)` returns the node's rectangle on the ground from `SIZE`, its `at` (x, z, rot, sc) and gives the
  eight corners (`box()` exists, line 28). Only the types that get a name, a link or a view need an entry; a missing
  one throws with the type's name.

### C1. Names: `K.name(id, text, of, t, o)` (comments 15, 21)

Replaces `label()` for anything that names a piece. It places the label itself:

- default side `+x`: the label runs along z (`rot: Math.PI / 2`, reading up to the right on screen) and lies in front
  of the piece's +x face: `x = cx + ext + gap + h / 2`, `z = cz`, where `ext` is the piece's reach along x with its
  turn (`|hx·cos r| + |hz·sin r|`), `gap = 0.45 × px` and `h = 2.2 × px` is the label's depth (`parts/label/label.js`);
- `o.side: '+z'`: along x, in front of the +z face;
- `o.shift` slides it along the edge; `o.px` defaults to `lp(O)` for the view it is read in;
- `rel: { role: 'name', of }`; typed from `t` as now.

`K.word(id, text, at, t, o)` is for words that name no piece (a value, a count); it needs `o.role` (`'aside'`, or
`'name'` with `o.of`). After the move no chapter calls `label()`.

The measure `labelgap` checks the result in the picture, so the size table only has to be nearly right.

### C2. Links: `K.link(id, from, to, o)` (comments 19, 22)

Replaces the local `tr()` helpers and hand-typed `path` points.

- `o.kind`: `'track'` (default: a route that stays) or `'path'` (one message: dashed, beads).
- The two ends are found, not typed: the line from the middle of `from` to the first of `o.via` (or to the middle of
  `to`) is cut where it leaves `from`'s rectangle on the ground, plus 4 mm; likewise at `to`.
- A track's arrowhead reaches `0.6 × w` past its last point (`parts/track/track.js`: the line is drawn to
  `L − 0.6·hl` and the head adds `hl = 1.5·w`), so the last point is set `0.6 × w` short of `to`'s edge and the tip
  touches it. A path's head ends at its last point: set that on the edge.
- `o.via` (points between), `o.color`, `o.w`, `o.beads`.
- `rel: { role: 'link', from, to }`. `K.run(id, t, dur)` draws it out.
- `K.reply(id, linkId, t, o)` (comment 23): the response. A second node of the same kind along the link's points
  reversed, in `P_.inkSoft`, drawn from `to`'s end with its head at `from`; the request's line fades as it draws.
  `o.payload` (a node id) rides it and, with `o.into`, flies into that piece at the end (C6 `fly`).

### C3. Logo tags: `K.logo(id, asset, name, of, t, o)` and `K.logos(list, of, o)` (comments 14, 34)

- A `logotile` standing, facing the camera (`stand: 1`, `tilt: PITCH`, node `rot: FACE`), lifted 16 mm so its shadow
  shows it floats, in its brand colour with the logo knocked out in cream; the tool's name on the paper under it
  (D1).
- `K.logos([[asset, name, word] …], of, o)` lays several in an arc behind and above `of`, 26° apart, each entering on
  its word.
- Timing: it pops in with an overshoot, bobs gently while shown (the part's `float` channel), and leaves `o.stay`
  seconds later (3.2), or when the group's last one has had 1.4 s, never later than the rulebook's `logoStay`.
- `rel: { role: 'logo', of }`.
- Brand colours: `scripts/ai-app-v2/brands.json`, `{ "<asset id>": { "hex": "#…", "ink": "#f7f3ea" } }`. All but one
  logo asset come from simple-icons (the asset's `description` has the icon's URL), whose data lists each brand's hex:
  take them from the same version's data file if `node_modules/simple-icons` is present or the file can be fetched
  once; otherwise set them by hand. Starter values to verify, not to trust: FastAPI `#009688`, Node.js `#5FA04E`,
  Go `#00ADD8`, Spring Boot `#6DB33F`, Docker `#2496ED`, Redis `#FF4438`, Kubernetes `#326CE5`, Qdrant `#DC244C`,
  Prometheus `#E6522C`, PostgreSQL `#4169E1`, Cloudflare `#F38020`, Reddit `#FF4500`, Amazon Web Services `#FF9900`.
  A brand that is nearly black or white (Express, Kafka) gets a pale tile with the logo in ink (decision D7).
- This overturns the first staging's "logos printed in one ink"; say so in the board's README.

### C4. Slots: `K.slot(id, n, at, o)` and `K.fill(slotId, pieceId, t)` (comment 24)

A new part `slot` (D9): a dashed rounded outline on the paper the size of the piece to come (`o.w`, `o.d` from
`SIZE`), its number pale inside. It draws itself round (`in`), and `K.fill` fades it (`fill`) while the piece grows
in its place. `rel: { role: 'slot', of: pieceId }`. Replaces the solid numbered `block` tags wherever a block marks a
place for a coming piece (grep each chapter for `'block'` with a `top:` that is a number).

### C5. Markers: `K.verified`, `K.refused`, `K.healthy` (comments 10, 32)

- `K.verified(id, of, t, o)`: the teal check coin, `means: 'verified'`, set at the piece's front corner where it
  covers neither the piece's name nor another piece; it leaves after 2.5 s unless `o.keep`.
- `K.refused(id, of, t, o)`: the coral cross, `means: 'refused'`.
- `K.healthy(ids, t, o)`: no coin. A teal pool of light under each piece (new part `halo`, D9), the piece's own
  `glow` raised, and a small nudge (C6), each on its time. This is what "works", "healthy" and "done" look like.
- After the move no chapter puts a `status` node directly; the `symbol` finding guards it.

### C6. Motion: one vocabulary (comments 2, 25)

The creator asked twice for animation principles. They live here, so every chapter gets them.

| Helper | What it does | Principle |
|---|---|---|
| `K.pop(id, t, o)` | scale from nothing to 1 with `bout` over 0.38 s, starting 10 mm high | overshoot and settle, for small solid things |
| `K.grow(id, t, o)` (exists) | overshoot by size: 1.08 for small, 1.03 for big; 0.35–0.6 s by size | weight |
| `K.drop(id, t, o)` (exists) | keep the fall and bounce | weight |
| `K.gone(id, t, o)` (exists) | swell to 1.06 for 0.08 s, then shrink with `ein` | anticipation |
| `K.wave(ids, t, o)` | entrances one after another, ordered by distance from `o.from` or as given, `o.step` 0.07 s apart, each by `o.how` (`pop`) | overlapping action |
| `K.clear(ids, t, o)` | the same for exits, in reverse | overlapping action |
| `K.send(id, pts, t, dur, o)` (exists) | add `o.into`: the receiver takes it with `K.nudge`; `o.lift`: an arc in the air; without `dur`, 380 mm a second | arcs, follow through |
| `K.fly(id, from, to, t, dur, o)` | through the air on an arc of height `o.h` to a place or a hover height, tilting to the camera | arcs |
| `K.bob(id, t0, t1, o)` | a hovering thing floats, 4 mm, every 1.8 s | secondary action |
| `K.nudge(id, t)` | 1 → 1.035 → 1 over 0.22 s and a blink of its glow | secondary action |
| `K.push(t0, t1, ids, k)` | the camera eases in on the subject by 6–10% while it is explained | staging |

Eases: `bout` or `eout` in, `ein` out, `eio` for travel, `linear` only for typing, drawing, flowing, walking and the
camera's creep. The motion findings of part 1 (`pops`, `linear`, `together`) hold the chapters to it.

### C7. Views that centre the subject: `K.view(ids, o)` (comments 7, 13, 29)

`fit()` (line 40) centres the box of every point it is given. Add:

```js
/** The closest isometric view with the subject in the middle: centred on the box of `ids` (their footprints and
 *  heights from SIZE), wide enough that every node of `o.also` and every name, link end and marker whose rel points
 *  at one of `ids` is inside with `o.pad`, and never so wide that the subject falls under `o.least` of the frame's
 *  height (0.22): then it warns with what pushed it. `o.top` keeps the status tag's band clear (0.13 when a tag
 *  shows). `o.bias` [du, dv] shifts the middle by at most 12% toward where the action goes. */
K.view(ids, o)
```

Because it reads `rel`, a logo, a name or a coin added later is in the view without being listed. Chapters stop
calling `fit()` with hand-made lists.

### C8. Asides: `K.aside(id, type, params, t0, t1, o)` (comment 30)

A small standing picture held in a corner of the frame while a claim is said. `settle()` (line 175) already keys the
status tags to the camera at every camera key; make that loop serve every held thing: a list of
`{ id, t0, t1, corner, w, dy }`, with `corner` `'tr'` (under the status tag) by default and `w` the share of the
frame's width (0.24). The node stands facing the camera (`stand`, `tilt: PITCH`, `rot: FACE`) and draws over
everything (`top: 1`, as the pill does). `rel: { role: 'aside' }`.

### C9. Taps: `K.tap(phoneId, what, t)` (comments 7, 16)

Drives the phone's own channels (D3): the button sinks for 0.12 s and a ring spreads from it for 0.4 s. `what` is
`'generate'` on the home screen or a filter number on the selfie screen.

### C10. One phone across the join (comment 12)

`open@paper` ends and `launch@paper` begins on the same phone in the same place, with no camera trip between them.
Put the join in one place both chapters import: `export const JOIN = { phone: { at, rot, sc, params, ch }, view }` in
`stage.mjs`. `open` ends there (phone and camera exactly so, everything else cleared with `K.clear`); `launch` puts
the same phone with the same params, place and channel values at time 0 and starts on `JOIN.view`. `launch` is then
staged round where the phone stands, on the `roadmap` station's ground: keep `'launch'` in `STATIONS` (line 19) so
the later stations keep their places, and let the hop to `nightmares` at the end of `launch` cross the gap.
Check the join by drawing `open@paper`'s last frame and `launch@paper`'s first and comparing them; they must match.

## D. Parts

After changing a part: add its new params and channels to `TYPES` in `scripts/ai-app-v2/types.mjs`, then
`node --import tsx scripts/ai-app-v2.mjs parts <type> --force` (first check `git diff` shows that part's `part.json`
was not edited in the app), then `sheet` and frames of `objects@sheet`, then a contact sheet of every chapter that
places it. Hold each changed part beside its reference crop (`scripts/ai-app-v2/compare.py`, `refgrid.py`). The nine
pictures attached to comments are in `scenes/refs/`; part 3's table says which is which.

### D1. `logotile` (comments 14, 34, 3)

- `stand` (0 or 1), `tilt`, `lift` (16): standing, the cap turned to face +z as `pill` does it, leaning back by
  `tilt`, floating `lift` above the paper; it casts a shadow.
- `color`: the body's colour (the brand's); `ink`: the logo's (cream by default on a brand tile). `mono` stays 1 (the
  logo printed in one ink) and 0 prints the asset's own colours on a pale tile.
- `label` (1): the tool's `name` printed on the paper in front of the tile, in mono, appearing once the tile is mostly
  in; reference `image-1795807691971.png` ("FastAPI", "Express", "Go", "Spring Boot" under their tiles).
- Channels: `in` (pop with overshoot, as now), `glow`, `float` (loops: a 3 mm rise and fall).
- Lying (`stand: 0`) it is the named cap on the roadmap: the same brand colour, the same size as the caps round it.

### D2. `tiles` (comments 2, 3, 17)

- **Wave**: `in` lands the caps as a ripple, not ring by ring at a constant rate: each cap has its own delay (its ring
  from the outside in, plus its angle round the ring) and comes down from 18 mm with an overshoot and a small turn
  that settles.
- **Logos on the caps**: `logos`, a list of the board's logo assets (59 of them), printed one a cap in one soft ink.
  Spread repeats as far apart as they go: shuffle the list with the part's seed for each pass, and refuse a logo that
  is already on one of the last six caps of the ring or on the three nearest caps of the ring inside. The seven tools
  the voice names never appear on an ordinary cap.
- **Holes**: `holes`, a list of `[ring, index]` where no cap is drawn, so a named logo cap stands in a place of its
  own and overlaps nothing (comment 3).
- **Arrows in** (`pull`): thin lines from the inner caps to the middle, ink and coral by turns as in
  `image-1795806129088.png`, running parallel as they near the card, each ending in an arrowhead on the card's edge
  (not at its middle).
- **Scale**: at the "login page" beat the card is about a quarter of the frame's width and the inner ring's caps
  about a sixth of it, as the reference draws them. That is the view's and the card's size (`uicard` `w`, `d`), plus
  larger caps (`cap` param) if the reference's ratio needs it.

### D3. `phone` (comments 6, 7, 16, 23)

- `leg` (false): the kickstand is drawn only when asked. The phone still leans back 14°.
- The halo is coral only for `error`; `glow` lights the screen warm white with a faint teal halo (today both use the
  coral halo: the "pink glow" of comment 16).
- Home screen: the teal button reads as Generate (the word under it, small). Channels `press` (the button sinks and
  darkens) and `ripple` (a ring spreads from it). `progress` already exists; the staging runs it from the tap to the
  result.
- Selfie screen: `press` and `ripple` on the filter picked, and the picture changes with it. `fx` (0–3, with a 0.3 s
  wipe down the picture when it changes): Anime (flat colour bands, stronger colour, a soft outline), Pixel (the
  picture drawn 24 px wide and scaled up without smoothing), Cyberpunk (a magenta to cyan colour wash, deeper darks,
  scan lines). All with 2D canvas calls on the portrait asset; keep the three results in canvases made once.
- `next` (a second screen, `home` or `selfie`) and the channel `next` (0 → 1 wipes to it), so one phone can go from
  the selfie to the home screen across the join (C10).
- `result` (0 → 1): the home screen's photo is replaced by the returned picture.

### D4. `server` (comment 18)

As `image-1795806235995.png`: the gear is a flat print on the top (the look's `icon(c, 'gear', …)` in
`P.engraveDeep` on a decal), small, not a raised mesh; the block a little lower (`h` 78) with a softer top edge.
`busy` turns the print. The dark smudge on its top-left in the current frames looks like the phone's shadow falling on
it (hide the phone in one frame to confirm): the new layout stands the phone clear of it (part 3).

### D5. `gpu` (comments 21, 22)

As `image-1795806417531.png`: slabs about 62 wide, 96 deep, 150 tall, corners rounder (12); the chip with its pins
drawn on the broad face that looks at the camera (+z), in the middle of it; each slab right of and in front of the
last so they overlap a little on screen as the reference's do. `text` ('AI' for the image model) inside the chip.

### D6. `path` (comments 11, 22)

As `image-1795806456600.png`: beads sit on the paper, not half in it (`y = r + 1.5`), so each has its shadow; a
little gloss; `glow` (a soft teal halo); the arrowhead an open V about 22 mm long; the line 2.2 px.

### D7. Object storage: `glasscube` beside `bucket` (comment 28)

`image-1795807793819.png` is sheet 01's pair: the frosted cube at the left, the pail at the right with its sheet
(raw / photo.jpg / photo_url). Object storage is drawn as both, wherever it appears, with one name. A kit helper
`K.storage(id, at, o)` puts the two (`<id>-glass`, `<id>`), sets `rel.on` so they are one group to the measures, and
`SIZE` gives the pair's footprint. This overturns the first staging's "the bucket everywhere"; say so in the README.

### D8. `crowd` (comments 13, 34) and `photocard` (comment 27)

- `crowd`: `kind: 'dots'`: small balls (radius 6–9) in the given `color` with a few percent of lightness either way;
  channel `stream` (loops): they flow from the oval toward `to` (a point given as a param), narrowing as a funnel,
  each ball starting again at the source when it arrives. With Reddit's `#FF4500` it is
  `image-1795808206304.png`.
- `photocard`: `rim` (a colour: a teal rim makes it a request carrying the photo); channel `badge` (0 → 1): a check
  badge stamps onto its top-right corner (verified), as `image-1795807516051.png`.

### D9. New parts

- `slot`: a dashed rounded outline lying on the paper (`w`, `d`, `r`), a number in `P.inkFaint` in its middle
  (`n`); `in` draws the dashes round, `fill` fades it. Flat prints only; it casts no shadow.
- `halo`: a pool of teal light on the paper (`size`), `in` 0 → 1. The look's `pool()` does the drawing.
- `table`: a small porcelain card standing or lying, a header row and rows of short mono text and numbers (`cols`,
  `rows`), `top` (drawn over everything, for an aside). Channels: `in`; `write` (the rows type in); `scan` (a teal
  bar runs down the rows and stops on `hit`); `add` (a new last row slides in, `last` its text); `bad` (the last row
  turns coral: it does not fit).
- `paper` grows into the definitions sheet (comment 5): `lines`, a list of terms each followed by a grey rule
  standing for its definition ("API", "Cache", "Queue", "JWT", "CDN"); `strike` runs through the lines one after
  another, then one coral stroke across the sheet.

### D10. Shadows (comment 11)

The comment marks a bead on a path. Beyond D6: on the Objects sheet and one frame of each chapter, look for a solid
thing with no shadow (anything built with `noShadow`, anything marked `flat` that is not a print) and give it one
unless it is a print, a line or a light.
