# I Scaled an AI App, v2: the isometric porcelain redraw

Started 2026-11-27 from the creator's three object sheets and three scene pictures (`refs/`). The scene flow comes next,
from the creator's next pictures; this pass builds the look and every object, for review in the Objects tab.

## The board

- `storyboards/i-scaled-an-ai-app-to-a-million-users-v2.json`, title "I Scaled an AI App From 1 to 1,000,000 Users (v2)".
  It is a copy of v1: same script, chapters, scenes and their timing, assets (logos, photos), voice settings.
- Not copied: v1's takes, parts, look and its 45 timeline comments. v1 is untouched and keeps them.
- Voice: `renders/voice/<v2>` is an APFS clone of v1's (no extra disk). Its manifest still names v1's track file, which
  sits in the same folder (the v3 Frosted copy works the same way).
- Motion: `storyboards/motion/i-scaled-an-ai-app-to-a-million-users-v2/`: no scene plays a take yet.
- New asset `vibelens-portrait`: the selfie on the phone, a generated illustration (Qwen-Image, fictional person),
  candidate gen-831504 picked of three.
- New asset `vibelens-home-photo`: the photo on the phone's home screen, a generated photograph of a rocky seashore
  (Qwen-Image), candidate gen-744658 picked of three; the phone's `photo` param defaults to it.

## The look: `library/looks3d/porcelain-iso`

An isometric technical illustration, measured against the sheets:

- Paper `#f3f1e3`, unlit so it prints exactly, ruled with an isometric grid (`TUNE.gridCell` 30 mm, lines one pixel at
  any distance). No tone mapping, so the paper never drifts.
- Porcelain `P.clay #e6e2d7`, matte. Light: one soft key from the front left (`keyYaw -24, keyPitch 44`), so tops are
  brightest, front faces a little darker, right faces in a warm shade; soft VSM shadows to the back right; GTAO contact
  shading.
- Ink: a pass draws silhouettes and creases from depth and normals (`TUNE.ink, inkW, inkN, inkD`), and the rounded
  shapes carry drawn edges (fat lines at the middle of their top edge and up their corners, `TUNE.lineW`), as the sheets
  draw a rounded box.
- Colour only on accents, one meaning each: teal `P.teal` a request, a pass, healthy; coral `P.coral` a bot, a fault, a
  block; mustard `P.mustard` a warning, a note; frosted glass for AI and storage; glows are soft halos that tint the
  paper.
- Type: the design system's theme `vibelens` (font `mona`): JetBrains Mono for names and values (`write(..., {face:
  'code'})`), Mona Sans bold for titles (`face: 'strong'`), as baked outlines.
- Camera: isometric, orbit `[x, y, z, 45, 35.264, d, lens, ortho]`.
- Builders: `slab`, `disc`, `prism`, `plate`, `lathe`, `tube`, `ball`, `rod`; prints `decal`, `decalFront`, `redecal`;
  `write`, `writeOutline`, `emboss`; `icon` (30 line icons); `glow`, `pool`; `noInk`, `noShadow`. The recipe at the top
  of `look.js` lists them.

## The objects (36 components)

| Sheet | Component | What |
|---|---|---|
| 01 | `phone` | VibeLens phone; poses home (the sheet), selfie (standing, portrait, Anime · Pixel · Cyberpunk), error (glows coral) |
| 01 | `balancer` | Load Balancer: rounded cube, padlock on its front |
| 01 | `gate` | Auth Gate with the JWT wristband; pose security: the rate-limit picture's Security Gate with Auth · Authz · 5/hr |
| 01 | `gauge`, `shield` | the rate limiter: the 5/hr dial and the glowing 429 shield |
| 01 | `server` | API Server: pillow block, raised gear |
| 01 | `postgres` | three discs, teal and coral rings, the small stack beside |
| 01 | `glasscube`, `bucket` | object storage: the frosted cube, the pail with raw / photo.jpg / photo_url |
| 01 | `token` | traffic tokens: request tile, bot cube, bead |
| 01 | `track` | floor tracks: flat arrows along any path |
| 02 | `queue` | message queue: tray of coral and teal cards |
| 02 | `gpu` | GPU workers: thin slabs, a chip on each right face |
| 02 | `redis` | Redis board with the 60s TTL sticky note |
| 02 | `cdn` | CDN edge node: dome with globe lines |
| 02 | `embed` | embedding model: glass prism, picture card in, numbers out |
| 02 | `vectordb` | hexagonal column, teal · coral · teal bands |
| 02 | `cluster` | vector cluster: pins, the query crystal and its links |
| 02 | `scaleset` | horizontal scale: cubes 1–4, gear and number |
| 02 | `status` | status markers: ok, warn, fail, alert |
| 03 | `laptop` | dev laptops: mac, win, linux |
| 03 | `container` | Docker image: ribbed container, teal-banded doors, the whale |
| 03 | `k8s` | Kubernetes: tower with the ship's wheel |
| 03 | `cloud` | cloud platform: tray, CLOUD raised on two sides |
| 03 | `pipeline` | CI/CD: rail, Build · Test · Canary, check tiles, git sign |
| 03 | `panel` | metrics, logs and traces slabs (poses) |
| 03 | `pill`, `mug` | HUD and story props (with `status` and `phone` error) |
| pictures | `label` | words lying on the paper or standing (10K Users, Bots, 1M) |
| pictures | `title` | the title card (THE EXPERIMENT / Weekend project to 1M users) |
| pictures | `crowd` | people (ink) or bots (coral), hundreds, instanced |
| pictures | `path` | dashed flow lines with beads |
| pictures | `paper` | the DEFINITIONS card, struck out |
| pictures | `search`, `uicard`, `tiles` | the roadmap picture: search bar, LOGIN PAGE card, rings of icon tiles |

Each part's channels (glow, pass, deny, count, draw, flow, …) are in its `part.json` and move on the Objects tab's rig.

## Reviewing

- Objects tab → Studio: every component on its own, its channels on the rig, poses where it has them.
- The take `objects@sheet` lays them out as the sheets do, one sheet a second: 0.5 sheet 01, 1.5 sheet 02, 2.5 sheet 03,
  3.5 the scene pictures' things, 4.5 the roadmap field. It plays on no scene.
- The sheets are laid out on the refs' own grid and zoom (`sheet.mjs`: their 1376 px are 2200 mm; names 430 px apart
  across and 210 px down), each with its header card and PART tag, so a render sits beside its ref piece for piece.
  Where a ref draws a piece bigger than the others on its sheet, the placement scales it (`sc`), not the part.
  The roadmap field is seen as its picture is: straight on, 57° down, in perspective, the search bar floating over it.

## Second pass (2026-11-27): matched to the refs

Every piece compared beside its ref crop (solo close-ups and whole sheets) and changed where it differed:

- Sheet 01: the gauge a deep puck, a thick rim round a recessed dial, bold "5/hr"; the 429 shield frosted coral glass lit
  from inside, coral edges instead of ink, pale cut digits; padlock and gear pale; Postgres rings plain teal and coral;
  the bucket's sheet big and facing out, its bail hanging lower; tokens smaller and spread, printed request / bot; floor
  tracks wider, `heads: 'both'` for the coral one, laid out as the sheet's five arrows; the phone thicker, its screen
  inset in a cream bezel and unlit (a display), the selfie with viewfinder corners and raised Anime · Pixel · Cyberpunk
  buttons (`phone-filter-1…3`).
- Sheet 02: the queue a moulded tray (one rim round a sunk floor), its cards leaning back so their faces catch the light;
  Redis a thicker module, its marks printed, the note bigger with its far corner curling up; the CDN dome with six great
  circles and three parallels on a stepped base; the embedding prism pale blue glass, its numbers a 3 × 4 matrix facing
  +z; the vector DB with a flat face to +z (turn it π/4 to face the camera) and a hair of porcelain between its bands;
  cluster pins taller, the query crystal floating; scale cubes with bold raised digits; status coins thicker, their
  symbols rimmed.
- Sheet 03: laptops with cream bezels (thin parts drawn by their silhouettes only); the container stubby (165 long),
  its corrugation drawn as fine lines, castings at its corners, banded doors; Kubernetes' buttresses out toward the
  corners, a grey-teal wheel; the cloud two tiers (a base with CLOUD on its sides, a deck with clusters on it); the
  slabs' charts raised off the screen (rounded bars) and their names big on the back rim; the pipeline's check plates
  flat on round feet.
- Scene pieces: people stick figures standing apart (a jittered lattice), bots chunky clay robots (no ink: it clogs them
  at crowd size); the security gate's pills big across its opening, at its front; the title card's `face` (`numeral`
  for the condensed heads) and `anchor: 'left'`; the pill and the search bar can stand facing the camera (`stand`,
  `tilt`) as header tags and floating bars; tiles thicker, turned only part of the way to their rings (`turn`).

## Scene flows (2026-11-27): the whole video staged

From the creator's flow pictures (`refs/flow-ch02…06`, the experiment and roadmap pictures); chapters without a
picture (launch, docker, Kubernetes, CI/CD, observability, close) are drawn in the same grammar from the object sheets.
Plan `plan.md` (v1, then v2 after four Sonnet reviews and a merge: `renders/ai-app-v2/reviews/plan/`).

- **One sheet of paper, one station per panel.** Every panel is a small isometric diagram on the paper, 5 m apart
  along the screen's right (`scripts/ai-app-v2/stage.mjs` `STATIONS`); the camera glides from one to the next (about
  1 s, never a cut) and creeps closer while a station holds. Each view is measured (`fit`: every piece and every
  label's two ends inside with a margin, the top kept clear for the status tag).
- **Twelve takes, one a chapter:** `open@paper` … `close@paper`, each playing on its scenes. A take ends on the next
  station's entry view (empty paper) and the next one starts there, so the joins are seamless without carrying pieces.
- **The status tag** ("STATUS · ATTACKED", "10K … ZERO DOWNTIME") is held to the frame's top right at one size
  (`kit.status`, keyed to the camera by `settle()`), coral for a fault, teal when fixed; it changes by cross-fading.
- **Words:** names lie on the paper in JetBrains Mono along the isometric axes (as the pictures write them), a few
  stand facing the camera; caps at least 26 px at 1080p; each typed on the word that names it.
- **Decisions taken alone (open for the creator):** user counts follow the voice, not the pictures (the narration
  says 50K for the vector chapter and 150K for scaling; the pictures said 250K / 500K; unspoken counts dropped); no
  THE EXPERIMENT heading (a heading in a reference is not a request); object storage is the bucket everywhere; logos
  printed in one ink; scene 19 one station (workers and the dam together); scenes 30–31 one station (the load balancer
  and the failover); the finale is a new station where the whole architecture stands lit name by name.
- New parts: `logotile`, `photocard`, `wristband`, `block`; Postgres and the container gained `hot`; paths can drop
  their head; the log slab's coral rows are its error and warning.

Commands: `node --import tsx scripts/ai-app-v2.mjs write <take…>` stages takes from `scripts/ai-app-v2/<chapter>.mjs`
and plays them; `strip <take> [step]` draws a contact sheet (a frame every step seconds, with the words said). The
visual reviews and their fixes: `renders/ai-app-v2/reviews/build1…3`.

### Second staging pass (2026-11-27, "review and make it much better")

A side-by-side of every flow panel against our frame of the same beat showed the first pass framed 2–3× too wide.
Now every station with a picture is laid out **on its panel's own pixels at about 1 mm a pixel** (`stage.mjs`
`panel(name, H)`: `R(px, py)` is the paper under that panel pixel) and framed as the panel is (`PANEL_O` 385 mm of
height, ×1.08): pieces as big as the panel draws them, crowds running off the edges, requests as big balls, names
at the panel's size, words printed on the pieces (`server` `text`, `gate` `text`). Stations are 2.4 m apart and the
camera **hops** between them (`kit.hop`: pulls back as it travels, settles in on the next). The chapters without a
picture draw their pieces 22% closer. Tools: `scripts/ai-app-v2/compare.py` (panels beside our frames),
`refgrid.py` (a panel with a pixel grid, to read positions). Reviews: `renders/ai-app-v2/reviews/build4`.

## Staging checks (2026-11-27): the creator's 33 comments, applied video-wide

The plan is in `docs/staging-checks/` (README, parts 1–3). What it left in place:

- **The rulebook**: `storyboards/motion/<board>/look/rules.json` (colour roles, symbols and what each means, names,
  links, logo tags, slots, framing, motion), read by chats, fixers and reviewers. `look/patch.json` holds the
  palette the look uses.
- **The measures** (no model): every take written by the staging script is drawn at its sample moments with an owner
  map (which node owns each pixel, `src/mg/own.ts`) and an attention map (ink, colour, detail and motion against the
  bare paper, `src/mg/attention.ts`), then judged against the beats it declares (`X.beat(t, ids)`, saved as the
  take's `focus`): hidden or covered pieces and words, cuts by the frame, the subject off-centre, small or outweighed,
  names far from what they name, arrows ending short of a side, a sentence with nothing shown, pops, frozen holds, one
  thing shown twice, and more (`tools/motion/compose.ts`). Hard findings stop `write`; a meant one is allowed with its
  reason (`X.allow(key, why)`). The chat's look tool, the take-writing agent and the review loop all get the same
  findings and an annotated picture.
- **The staging kit** (`scripts/ai-app-v2/stage.mjs`): `name` (a name at a piece's front edge), `word`, `link` (an
  arrow from side to side), `reply` (the response drawn back in soft ink, the payload riding it into the piece),
  `logo`/`logos` (real logos on brand-coloured tags floating in an arc above the piece, leaving after a moment),
  `slot`/`fill` (dashed places on the paper), `healthy`/`verified`/`refused` (one symbol, one meaning), `storage`
  (the frosted cube left of the pail), `aside` (a small picture under the status tag), `view` (the closest view
  holding a subject), `rel` (what a piece is to the others, for the measures).
- **Motion, kit-wide** (from the pilot's motion review): the camera never stands still (stretches of one view creep
  in, about 1% a second; a take's first and last views stay exact so the joins hold); parts that ease their own
  entrance (`in` with an overshoot) are keyed linearly so the growth spans several frames; exits swell a touch before
  they shrink; flights land with a small bounce; a push eases in from wherever the camera is.
- **Parts changed**: the server crisper with a pressed-in gear and its name on its face; Postgres's discs fade in as
  they fall; tables size their type to their cells and can light a new row (`lit`); the definitions card has a slab
  and heavy coral strikes; the roadmap's repeats stay three caps apart; the alert "!" reads upright; the phone's
  filter chips are plain clay; Reddit's dots keep their orange.
- **Two decisions overturned** by the comments: logos are no longer printed in one ink on plain tags (comment 14:
  brand colours, floating briefly); object storage is no longer the pail alone (comment 28: the cube beside it).

Run the measures on a take: `node --import tsx scripts/ai-app-v2.mjs check <take>` (or `write <take>`, which checks);
the whole video: `node --import tsx scripts/compose.ts <board> --save <name>` and `--against <name>` to compare.
Reports land in `renders/compose/<board>/`, pictures of the worst moments in `renders/ai-app-v2/compose/`.

## Commands

`scripts/ai-app-v2.mjs` (`node --import tsx scripts/ai-app-v2.mjs …`):

- `parts [type…] [--force]` writes each `part.json` from `scripts/ai-app-v2/types.mjs` (new ones only; after that the
  board owns them).
- `sheet` writes `objects@sheet` from the types' `on` places (`scripts/ai-app-v2/sheet.mjs`).
- `solo <type> [params] [ortho] [channels]` draws one object close up, isometric (a scratch take, removed after;
  `ROT=rad` turns it).
- `frames <take> t…` draws moments into `renders/ai-app-v2/<take>/`.
- `write <take…> [--soft] [--no-check]` writes takes from their chapter files and measures each; `check <take…>
  [--scene id]` measures without writing; `strip <take> [step]` draws a contact sheet with the words said.

## Things learned building it

- With VSM shadows three.js also draws shadow *receivers* into the shadow map, so a standing print (a label) threw a
  faint shadow. Prints, drawn edges, glows and pools wear a depth material that writes nothing (`noShadow`).
- GTAO renders sprites and flat panes as surfaces: glows made grey boxes. The look keeps sprites, `noAO` things and
  prints (all but the paper) out of its pass.
- A sweep's winding can't be judged from its first quad: in the arch the first quad sits in a fillet folded by the
  bevel's inset, and every wall came out inside-out. The winding follows from the outline running clockwise.
- Small raised letters drown in the ink pass: `emboss` is ink-free (`o.ink` to ink it), and the cloud draws a thin rim
  round each letter with `writeOutline` instead.
- Thin parts (a laptop's lid, door rods, crowds of small figures) clog into black at sheet size: their drawn edges and
  the ink pass's creases stack up within a few pixels. Draw them by silhouette only (`edges: false`, `noInk`).
- A sharp turn in a mitred strip throws a spike; a chart line is better built from rounded bars whose round ends
  overlap at the turns.
- A face that points away from the key (a phone standing turned to +x) falls into shade; a screen is a print that is
  unlit (`lit: false`), as a display is.
- Logos missing from every render (tags and caps blank, photos fine) meant the API's headless render page was still
  bound to the app's dev server after the app had closed: new pictures could not load. A restart of the API process
  re-attaches it to a server of its own.
- A logo tag behind a tall piece needs to stand clear of the piece's top on screen, with room for its name lying in
  front of it: `behindOf` measures the piece's height for that, so every piece needs its real height in `SIZE`.
