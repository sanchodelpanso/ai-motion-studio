# The Legal Loophole That Made Warren Buffett: the recut

Board `buffett-legal-loophole`, 21 scenes, 5:54. Built 2026-12-04 from the creator's blueprint and script, after the
first cut (`why-berkshire-didnt-crash`, docs/buffett/plan.md) was "super boring": a calm biography in order. This cut
is an investigation into a financial cheat code. It opens on the $178B loophole, puts the danger in the middle,
treats the mill as the lesson about where to aim the money, and pays off with the day after his death.

## Acts

| Act | Scenes | Time | What it does |
|---|---|---|---|
| Cold open: the myth | myth, prediction, the-day-after | 0:00–0:54 | One-second flashes of the man; the ticker wall; black on "He didn't"; the $178B tank; his 2017 prediction; 1 December 2026, +0.39% |
| 1: the loophole | time-backwards, national-indemnity, float, paid-to-hold | 0:54–1:58 | Traffic and a crash test; National Indemnity; premiums into the safe; the float tank, IN = OUT; his 2000 clip; a bank pays you, Berkshire gets paid |
| 2: the catch | loaded-gun, most-lose, tank-after-tank | 1:58–2:42 | Wall Street; Hurricane Francine, Houston 2017; policies too cheap; the tank's bottom blows out, −$$$; most lose; DECLINED; tank after tank, $19M → $178B |
| 3: the $200B mistake and the pivot | half-the-trick, spite, black-hole, munger, sees, the-circuit | 2:42–4:13 | The mill on film; Stanton, $11.50 vs $11 3/8, REFUSED; his 2010 clip; the looms eat every dollar, CLOSED 1985, $200B; Munger; See's, the price of a pound, $2B+; the pipe to Coke, BNSF, Apple, the loop |
| 4: why nobody copied him | in-public, slow | 4:13–5:00 | A letter a year; the trading floor; his 1985 clip; the fortune by age, the whip to 97% after 65 |
| 5: the unkillable printer | the-panic, the-keys, autopilot | 5:00–5:54 | 2017 to 2025, −5.1% on triple volume; Greg Abel; 392 dots vs 25 at head office; both days; the loop on autopilot; his teaching clip; the line runs on past his outline; black |

Length is the creator's script spoken at 1×, with the clips (5:00 was the blueprint's estimate). The narration is
the creator's script with three changes, all made so the words and the picture agree:

- "It didn't even flinch" became "It dipped at the open, then closed up…", because the chart shows the dip.
- "They're paying interest on their float without realizing it" became "Their float isn't free. They're paying for it."
- Two long sentences are split in two (prediction, the-circuit).

## Picture

- **Code.** Everything is in `scripts/buffett2`: `parts/` and `takes/01…21`, plus `kit2.mjs`.
  - `reel()` cuts the B-roll shot by shot.
  - `words()` puts his words on the slip.
  - `pauseAt` and `LEAD` place his clips.
- **Look and play.** The look is the paper desk's (`look.tail.js`), and every scene plays its `@collage` take:
  `node --import tsx scripts/sff3d.mjs take buffett-legal-loophole all --collage`, then `… play buffett-legal-loophole collage`.
- **His clips.** Five clips play full screen, each on a pause in the voice. The pause is the clip plus 0.9 s, so it
  starts 0.45 s in and leaves a breath either side. They are heard, not subtitled: no slip of his words over them,
  only a small date tag (the creator, 2026-12-04: a subtitle-like slip over real footage "kills feel").
- **After a re-voice.** Re-place the clips with `BOARD=buffett-legal-loophole npx tsx scripts/buffett/place-clips.ts`.
- **New graphics.**
  - The tank's bottom blowing out in red, with −$$$ (loaded-gun).
  - The policies stamped DECLINED (tank-after-tank).
  - The price of a pound of See's, a step a year, against a flat NEW MONEY PUT IN (sees, on "raised prices a little
    every year", in place of a second chocolate shot).

## The look: collage (2026-12-04, after the first watch)

The creator, after watching the recut: the story is "much more coherent", but the infographics look "like made in
PowerPoint in 5 minutes". Their four reference sheets (`docs/buffett2/refs/style-1…4.webp`; the frame they called poor is
`before-paid-to-hold.webp`) are the target. What the references do that the flat version did not:

- **Things are photographs, not icons.** Every car, safe, person, coin, bank and paper is a halftone photo print with a
  white die-cut edge and a soft shadow, as if cut out and stuck on.
- **The ground is paper.** Cream (#ECE6D4) with a dot grid, grain, specks thick toward the edges, a few folds. A dark
  variant (warm black #272622 with light dots) replaces the navy panels.
- **Words are cut or painted.** Heavy condensed caps (Archivo at its narrowest width, weight 800). They are cream on a strip
  of torn black tape (places, names, plates), or black on a ragged yellow brush block (numbers, dates, the one thing to
  read).
- **The marker is acid yellow (#F2EF19).** Loose rings, swipes and highlighter, with a darker trace under it so it
  shows on cream. Pen arrows are black.
- **Money is deep green (#305F42).** The float tank is the references' FLOAT POOL: a green drum on a ledger grid, cream
  inside above the money, a scalloped surface, coins falling in. Bills are the 1957 dollar printed as green halftone.
  After the creator's second note ("a level below" the reference's FLOAT POOL), the drum was rebuilt against it:
  - nearly full (level .93), four or five deep scallops, flat green with a fine even stipple, no highlight stripe;
  - coins drawn in code (`cgCoinSprite`): gold face #F4DC44 with an olive 45° dot screen, a milled edge band, an ink
    outline and a die-cut white edge; their gold measures within a few points of the reference's;
  - `bfTank` o.pour: coins tumble from above the frame, loose and turning, onto `cgHeap` at the drum's lower right,
    which grows as they land (o.heap: the coins already there);
  - plates take a '\n' for one tape a line (CUSTOMERS' / MONEY, like FLOAT / POOL); pipes are flat.
  - In the float scene Buffett steps out at "float" and the camera pushes in, so the drum fills the page like the
    reference panel; IN = OUT is a yellow block with a pen arrow to the level.
- **Colour budget, measured.** The references sit at mean saturation .11–.16, with strong colour on 2–8% of the frame.
  The pilot frames sit at .12–.15 and 1–6%. The paper renders #EAE5D2 against the reference's #ECE6D4.

How it is built:

- **The look tail** (`scripts/buffett2/look.tail.js`) sets the palette and redefines the shared helpers: `bfT`, `bfTag`,
  `bfPlate`, `bfFigure`, `bfSafe`, `bfIcon`, `bfBill`, `bfCoin`, `bfTank`, `bfNavy` and `pdWorld`. Every scene picks the
  look up from them.
- **New helpers in the tail:**
  - `cgTape`: the tape label.
  - `cgHi`: the yellow brush block.
  - `cgRing`, `cgUnder`, `cgArrow`: the marker and pen marks.
  - `cgSticker`, `cgLand`: placing a sticker.
  - `cgCoin`: a coin.
  - `cgCaps`: the caps type.
  - `cgPaperCanvas`, `cgPaperInto`: the ground, for full-frame paper sheets.
- **The props:**
  - Generic things are generated on this Mac by `scripts/buffett2/props-gen.mjs`, a few seeds each, then cut out. Black
    and white photos use the macOS subject mask, because the colour key drops black tyres.
  - `scripts/buffett2/halftone.py` prints each one as a sticker: ink, yellow, green, paper, or a map for the ground.
    Dark things take `tone` above 1.
  - `scripts/buffett2/stickers.mjs` puts them on the board as `cg-*` assets in the folder Collage.
  - Real people, logos and the dollar stay found pictures. The bills and Buffett's cut-out are printed the same way.
- **Pilot: Act 1.** National Indemnity, the float and paid to hold are restaged on the references' panels. The drivers
  stand beside their cars. Premiums fly into the safe under PREMIUMS. The float tank sits on its grid. A bank and the
  insurers are on paper cards on the dark ground. The letter lies on a ledger and kraft paper with coins.
- **Roll-out (approved 2026-12-04).** The other 18 scenes are restaged in the same look. The scene-by-scene record is in
  docs/buffett2/rollout.md.

## B-roll (the eleven films approved 2026-12-04)

`scripts/buffett2/broll.py` cuts each film into frame sheets, and `broll-upload.mjs` puts them on the board. Each
shot's source line shows small on screen. The video's description needs these credit lines:

| Shot | Source | Licence |
|---|---|---|
| Traffic | Internet Archive CEP483 (Prelinger Archives) | public domain |
| Crash test | "Safety Through Seat Belts", UC Institute of Transportation and Traffic Engineering, Internet Archive | public domain |
| Hurricane Francine | NOAA NESDIS, "Hurricane Francine Slams Northern Gulf Coast", Wikimedia Commons | public domain |
| Houston flood | U.S. Coast Guard, DVIDS 546166, Wikimedia Commons | public domain |
| Storm, 1955 | Universal-International News, "Storm Havoc", 15 August 1955, Internet Archive | public domain |
| Looms | Victuallers, "Room of steam powered looms in Queen Street Mill", Wikimedia Commons | **CC BY-SA 3.0** (colour muted and warmed) |
| Mill, 1948 | General Electric, "How Textile Mills Are Modernizing", Internet Archive | public domain |
| Chocolates | Deror avi, "Elite Factory in Nazareth Illit", Wikimedia Commons | **CC BY-SA 4.0** |
| Coca-Cola bottling | Studio Misr, Coca-Cola film, Internet Archive | public domain |
| BNSF train | CRSWW RAIL FAN RXR, "BNSF freight train w snow on trees & ground part 2", Wikimedia Commons | **CC BY 3.0** |
| Trading floor | "The Big Board" (On Film, Inc.), Internet Archive | public domain |

The photographs carried over from the first cut keep that cut's credit lines (docs/buffett/plan.md, "Credits").

## Sound

All the sound is made locally with Stable Audio 3 (`scripts/buffett2/sound-gen.mjs`, into
`renders/sound/buffett-legal-loophole/gen/`). It is placed from the board's word times, so after a re-voice run the
two scripts again.

**Music: `scripts/buffett2/music-cues.mjs --write`.** There is a bed per act, levelled per stretch to about −20 LUFS.
The music bus is −4 dB and it ducks −5 dB under the voice.

| Stretch | Bed |
|---|---|
| Cold open | A tense pulse. It dies dead on "never", returns with the $178B tank, stops dead before his 2017 clip, and starts again on the cut to 1 December |
| Act 1 | A driving plucked groove, dipped 10.5 dB under his 2000 clip, cut out on "Wait" |
| Act 2 | A dark cello drone until "$178 billion". There the groove slams back in and runs through the mill, then stops dead before his 2010 clip |
| The black hole | The drone, 3 dB lower |
| Munger and See's | A bright beat |
| The pipe | The groove again, dead on the cut to Omaha (1985 clip) |
| Act 4 | After the 1985 clip, a heartbeat build |
| Act 5 | A grounded pulse, then warm piano from "autopilot", 6 dB lower under his teaching clip |
| The end | One piano chord on "Wednesday", held 1.9 s into the black. Everything stops with the black |

Measured on the mix: voice over music median 13.6 dB, whole mix −15.2 LUFS, peak −0.9 dBFS.

**Effects: `node --import tsx scripts/buffett2/sfx.mjs --write`.** There are 29 effects, each cut from its take
where the sound is clean and levelled by its loudest moment:

- A riser into "never", and tickers on the ticker wall.
- A sub drop as the tank lands, and a bass thump with a paper tear on 1 December.
- Paper snaps as bills land.
- Storm wind under the hurricanes, and the tank's bottom bursting.
- A stamp per DECLINED and on REFUSED.
- Looms on the mill and the hall of looms, and a steel door on CLOSED 1985.
- A thump as the pipe lights up.
- The floor's roar leading its picture, with tickers, cut dead on Omaha, then room tone under him.
- Wall Street again in "slow", and a sub drop on −5.1%.

The scene cues are written "SFX: …"; his clips' cues ("His voice: …") are left alone.

## Review

**The collage pilot (Act 1), 2026-12-04.** Four specialists (Teacher, Art director, Staging, Motion) read 1.6 s strips of
national-indemnity, float and paid-to-hold beside the reference sheets. The art director scored the match 6/10 before
the fixes ("palette and tape type close; scale and layering too timid"). What was changed:

- **National Indemnity.**
  - The name gets INSURANCE COMPANY under it, so the building reads as an insurer before the safe appears.
  - The driver's $1,000 is labelled PREMIUM, and the wreck CLAIM?. These set up the words the float scene uses.
  - The closing frame is larger and more central: the ringed driver ×1.22, the safe 330 wide, a heavier strip of
    years with 54 px year caps, and the camera recentred (`NI_CAM` y 456).
  - The opening print sits in the middle until the price arrives.
  - The piles of other drivers' photos, meant as "thousands", read as clones and are gone.
  - The bills in flight are larger.
- **Float.**
  - Coins stacked into a column because the stream wrapped onto itself. They now fall one every 170 px, from the
    moment the pipes are on.
  - CLAIMS sits beside its drain.
- **Paid to hold.**
  - The insurer's +$10 reads IT GETS PAID, the mirror of the bank's IT PAYS 4%.
  - $90 OUT is clear of the card's edge.
  - The letter lies on the engraved policy and a ledger, with a heap of coins.

Not taken:
- A shot that moves money from the safe to the tank (a restaging, for after the creator's look at the pilot).
- An INVESTMENTS beat in the float scene (the-circuit shows where the float goes).
- Cream ground for the bank cards (the references have a black sheet variant).
- Recolouring the Berkshire logo (it is the real logo).

**The float drum against the reference (second round).** Four reviewers looked at the rebuilt drum; the art director
scored its fidelity 5.5/10 before these fixes.
- Taken:
  - The group is centred (drum x 820). IN = OUT and PREMIUMS are pulled in from the frame's edges, and Buffett is 1.2× larger.
  - Claims are visible: the drain sits higher on the drum's side, and 132 px bills fall from its spout beside CLAIMS.
  - The coins are hand-stippled: a coarser screen, each dot off the grid and its own size.
  - The plate turns before Buffett steps out and the camera pushes in. These were one pile-up of events.
- Not taken:
  - "The clip is frozen". It is a talking head in low-res footage; its frames differ.
  - An investing beat with a spout to a business (the-circuit shows where the float goes).
  - A 1.5× push. It would cut IN = OUT and CLAIMS at the frame's edges.

## Open
