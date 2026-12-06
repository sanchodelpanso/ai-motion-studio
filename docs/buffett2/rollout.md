# The collage look, rolled out to the other 18 scenes

Approved by the creator on 2026-12-04, after the Act 1 pilot (national-indemnity, float, paid-to-hold) and the float drum
rebuilt against the reference's FLOAT POOL. The target is the four reference sheets (docs/buffett2/refs/style-1…4).
Each piece is matched side by side with its reference panel before it counts as done.

## Shared pieces first (they lift every scene at once)

1. **Dark panels.** The full-frame dark sheets that s13, s14 and s15 draw as `bfSheet(…, BF.navy)` show a grey sheen
   band. They become the flat warm black ground with its dot grid, the one `bfNavy` already uses (reference: style-1, the
   newspapers' ground).
2. **Charts on ledger paper.** The blue graph-paper cards are replaced by the reference's BRK.B panel (style-1, top
   right):
   - a cream folded sheet with a soft crease and a wide grey-brown ledger grid;
   - thick dark green lines with a white die-cut edge;
   - the value on a yellow brush block with a pen leader.
   The cards affected: the myth's two lines, 2 December 2026, the fortune by age, the price of a pound, both days, and
   the last line.
3. **Paper documents.** `bfDoc` (the policies, Stanton's letter, his letters) becomes aged, engraved paper:
   - an aged cream sheet with fibre, a double rule border on policies;
   - typewriter text in warm ink.
   Reference: style-2, bottom right.
4. **People as halftone stickers.** Stanton, Greg Abel, Howard Buffett and Charlie Munger's still are printed like
   Buffett's cut-out: a subject mask, a halftone print, a white die-cut edge and a name on black tape. Reference: style-3,
   Buffett and Munger.
5. **The two ways.** The diagram BACK INTO THE BUSINESS / TO THE OWNER is drawn with thin white lines. It becomes flat
   green pipes with white edges and yellow number discs. Reference: style-4, bottom left; style-2, bottom left.

## Scene by scene

| Scene | What changes | Reference |
|---|---|---|
| myth | Footage flashes and the ticker wall stay. The two lines move onto ledger paper: BERKSHIRE on tape and a thick green line; SAME STOCKS · HIS OWN MONEY a thinner ink line | style-1 BRK.B |
| prediction | The $178B tank becomes the rebuilt drum: coins pour onto a heap, OTHER PEOPLE'S / MONEY on two tapes, $178B on a yellow block with a pen arrow. WHAT BERKSHIRE OWNS becomes die-cut product stickers (the bottle, the See's box, the train, GEICO) on the dark ground. His 2017 clip keeps its BRK.B card, restyled | style-2 FLOAT POOL, circuit stickers |
| the-day-after | The 1 December headlines become newsprint clippings on the dark ground, the date ringed in yellow marker. The 2 December chart moves onto ledger paper. The closing tank is the rebuilt drum | style-1 newspapers, BRK.B |
| time-backwards | Footage only: unchanged | — |
| loaded-gun | The tank is the rebuilt drum. The policies are engraved paper. The bottom blows out as a torn hole in the drum with bills falling out; −$$$ stays a red stamp | style-2 policy |
| most-lose | The row of drums is drawn in the new style; the four that lose drip red. The fifth is ringed in yellow marker, BERKSHIRE on tape | style-2 FLOAT POOL |
| tank-after-tank | DECLINED goes onto engraved policies. Three drums carry their logos; the float's decades become paper bars with the last one yellow | style-2, style-4 |
| half-the-trick | The tank is the rebuilt drum. The cannon is a flat green pipe; the targets are torn kraft scraps with a marker "?" | style-2 |
| spite | Stanton becomes a halftone sticker with his name on tape. The offer letter is aged paper, $11 3/8 ringed in yellow marker. The share certificates stay | style-3 mill and tag |
| black-hole | The two ways become green pipes. The mill, LOOMS and CLOSED 1985 stay. The $200 BILLION block stays | style-4 pipes |
| munger | The cigar butt is a halftone sticker on cream with yellow coins (style-1). CHEAP & DYING / WONDERFUL & FAIRLY PRICED becomes the reference's split cream panel: a halftone factory, the bottle and the See's box with a green edge | style-1 cigar, style-3 split panel |
| sees | The two ways become pipes. The price of a pound moves onto ledger paper. The balance and the footage stay | style-4 |
| the-circuit | Restaged as style-2's circuit: a FLOAT block, thick green and yellow arrows branching to die-cut stickers of the bottle (1988), the train (2010) and Apple (2016); the cash loops back along the bottom | style-2 circuit |
| in-public | His letters become aged paper with a yellow highlighter swipe on the float line; the year on a yellow block | style-3 letter |
| slow | The fortune by age moves onto ledger paper: a thick ink line with a white edge; <1%, 3% and 97% on yellow blocks | style-1 BRK.B |
| the-panic | The dark chart sits on the flat dark ground: a cream line with the fall in red; −5.1% on a red-edged block. The 3× volume bar stays | style-1 dark |
| the-keys | The timeline becomes style-4's: a thick green line, green dots, years on yellow blocks. Abel and Howard are halftone stickers. The 392 dots stay. The three businesses' drums are rebuilt | style-4 timeline and handover |
| autopilot | Both days on the flat dark ground. The circuit as in the-circuit. The float's bars as paper. The last line on ledger paper, the cut-out lifting away | style-1, style-2 |

## Done (2026-12-04)

Every scene in the table above is restaged. Where the build differs from the plan, or adds to it:

- **Charts.** All six cards follow the one chart rule (`cgLedger`, `cgPlot`, `cgDot`, `cgCallout`).
- **People.** Stanton, Abel, Howard and Munger are halftone cut-outs made by `scripts/buffett2/cutouts2.py`. Munger's
  still stays his 2017 footage, full screen.
- **Products.** The bottle, the train, the See's box and the cigar are die-cut prints, also from `cutouts2.py`. The
  cigar is a black halftone; its roll's shading is added because the leaf has almost no tonal range.
- **prediction.** WHAT BERKSHIRE OWNS is die-cut stickers and logos on the dark ground.
- **loaded-gun.** The OPM drum's coins pour in from the left. The cannon is a green pipe; the targets are kraft scraps
  with a marker "?". The bottom tears open in steps. $178B is a callout. Each policy carries its premium and claims as
  two coin stacks.
- **most-lose.** Five large drums. The fifth is ringed in yellow, with BERKSHIRE on tape; the four that leak drip red.
- **tank-after-tank.** The names are on the drums' bodies: NATIONAL INDEMNITY on tape, GEICO and Gen Re cut from
  their logos. Coins fall from each tap.
- **munger.**
  - The cigar is a halftone sticker on cream paper, under THE "CIGAR BUTT" with a yellow swipe. Its smoke is a dot
    screen, and the last puff's coins tumble out. It is struck out.
  - The two cards are one split panel on the same paper:
    - CHEAP & DYING: the grey mill smoking, with ink specks; its $7.50 on a kraft tag, ringed.
    - a ruled line down the middle;
    - WONDERFUL & FAIRLY PRICED: the bottle and the See's box die-cut together inside a green and yellow edge.
- **the-circuit.**
  - The FLOAT drum sits on paper. A green fan (a trunk, then three branches) and a yellow fan over it run to the bottle
    (1988), the train (2010) and Apple (2016), each year on a yellow block.
  - Coins ride the yellow arrows out. Then each sticker's cash flies home along a dashed pen arc into the drum's
    mouth, and the level rises.
  - The panel BACK INTO THE BUSINESS / TO THE OWNER is framed on the diagram, as in sees.
- **autopilot.** The circuit comes back with Buffett's cut-out beside the drum and a valve wheel on its tap. On
  "autopilot" he lifts away and the wheel keeps turning.
- **the-keys.**
  - The timeline: a thick green line with a white edge, big green dots, ink month ticks. MAY 2025 and DEC 2026 are on
    yellow blocks.
  - The dots panel's labels are cream brush blocks, not white pills.
  - The businesses: the train and the See's box are die-cut, GEICO is the drum with its logo cut out, and the towns
    are on black tape.
- **in-public.** The camera holds the whole letter: the first letter sits at the top of its future stack.
- **The See's quote slip.** Already gone. No take keys a word slip any more ([[clips-heard-not-subtitled]]).

## Reviewers' round (2026-12-04)

The four specialists watched every restaged scene on 1.6 s strips. The art director's scores: munger 8; myth,
prediction, half-the-trick, black-hole and the-circuit 7; most-lose, spite, sees, slow, the-keys and autopilot 6;
the-day-after, tank-after-tank and the-panic 5; loaded-gun and in-public 4. Each claim was checked on a full-size frame
before acting.

Fixed:
- **The drum's name tapes** are drawn over the falling coins, which hid "OTHER PEOPLE'S" in loaded-gun and
  half-the-trick (`bfTank`, so every drum).
- **half-the-trick.** The $178B block fades out whole; it used to leave an empty yellow block as the cannon grew.
- **the-circuit.**
  - $178B sits on a yellow block over the FLOAT drum while the figure is said, and goes under the Coca-Cola footage.
  - The train moved right and the middle yellow arrow is shorter, so its tip is clear of the train.
- **the-panic and autopilot.**
  - −5.1% is a red brush block, not a white pill.
  - In the-panic, the ring is tighter round the fall; −5.1% and 3× moved clear of it (3× now sits on the red bar).
- **the-keys.**
  - The timeline is inset, and the first camera is wider, so MAY 2025 and DEC 2026 stay off the edges.
  - The line starts already begun.
  - The Omaha disc moved to the top right: it read as the source of GEICO's tap pipe.
- **autopilot.**
  - The circuit's paper slides in over the dark chart, replacing a hard cut.
  - Buffett's cut-out stands further from the left edge.
- **slow.** 97% AFTER 65 moved clear of the 3% block.
- **the-day-after.** Yesterday's close is drawn as the company and $1.2T move aside, never under them.
- **munger.** The ring round $7.50 is smaller, clear of the divider.
- **black-hole.** The camera is centred on the diagram, so the mill is off the left edge.
- **sees.** NEW MONEY PUT IN sits higher above its dashed line.
- **prediction.** The camera is centred on WHAT BERKSHIRE OWNS.

Second round: two reviewers checked the twelve fixed scenes, and both confirmed the fixes above. Then fixed:
- **sees.**
  - It went to an empty dark frame on "on paper, unlike". $8M ON PAPER now holds through "on paper".
  - The diagram rides in on its dark panel, as in autopilot and the-circuit.
- **slow.**
  - On 97% the camera pulls out to the whole card, and the line shoots up while the number is said (it rose too
    late, so the arrow pointed at empty grid).
  - The last camera holds the whole card.
- **the-circuit.** The camera centres on the drum and its fan until the stickers arrive.
- **loaded-gun.** The push on the policies stops about 8% wider.
- **12.5¢ (black-hole, spite).** It sits on a kraft tag ringed in yellow marker, like style-3 and munger's $7.50,
  not on a yellow oval (shared helper `cgPriceTag`).
- **Figures leave whole.** `bfFigure` and `cgCallout` take `a`, so a block fades out with its text. Driving k down
  had left empty yellow blocks: the-keys' 392,400, slow's $56,000, the-day-after's +0.39%.
- **the-keys.** 392,400 lands on "four hundred thousand", above the grid's top right.
- **black-hole.** The camera widens as the owner's card arrives.
- **munger.** The close-up on the mill is wider, so the mill is off the bottom edge.
- **the-panic.** −5.1% moved further right, clear of the ring.

Left: autopilot's float bars start small on a mostly empty dark ground. The camera now starts close on the first
bars and pulls back as they grow. The emptiness is the point: decades of almost nothing, then the jump.

Checked and left:
- **spite.** At 8.2 the card is empty because $11.50 is written on "eleven". At 11.4 the quarter is whole because it is
  sawn on "half".
- **black-hole.** $183B is the count-up to $200B.
- **myth.** The black is the planned drop on "He didn't."
- **the-panic.** The blank tape at 8.2 is the CEO tape mid-landing.
- **slow.** The snowball stays: it is the scene's payoff on "refused to interrupt the math", not a chart marker.
- **in-public.** The dashed filler lines stay: real lines would invent quotes.
- **the-keys.** The dive into one dot stays.
- **autopilot.** The outline motif stays: it is the creator's ending.

## Rules carried over

- His clips play with their own sound, with only a date tag ([[clips-heard-not-subtitled]]).
- Captions never restate the narration; labels, numbers and names may stay.
- Strong colour stays on 2–8% of a frame. Coral and red only for losses.
- After each act: 1.6 s strips, four reviewers, fixes, then the next act.

## Plan review (four specialists, 2026-12-04)

Taken:
- **One chart rule, for all six cards.** Each line is one thick, flat deep-green line with a white die-cut edge; a second
  series is a thinner ink line. Area fills, white pills and the white ball go. Every value goes on a yellow brush block
  with a pen leader, and the end dot is a yellow marker ring. The paper carries the grey-brown ledger grid, a dark axis
  frame, a crease and specks. Lines draw on left to right; each block lands as its number is said.
- **loaded-gun shows why cheap is dangerous.** Each policy carries two stacks: the premium (a short stack of coins) and
  the expected claims (a taller stack edged in red). Then the storm, then the drum's bottom tears open.
- **The circuit pays back.** Coins come out of each sticker (the bottle, the train, Apple) and return along an arc into
  the drum, whose level rises. The whole circuit is centred, the stickers are 1.5× larger, and the arrows fan to the
  right half as in style-2.
- **Autopilot is not a re-run.** The circuit comes back as a callback, but Buffett's cut-out leaves its valve and the
  loop keeps running without him.
- **Drums at a readable size.** most-lose's drums stand at least 40% of the frame's height, the fifth larger. Each
  chapter's drum gets its own scale and camera.
- **Physical entrances.** Pipes unroll from source to target with coins inside, stickers press down and tape lands
  after them, and the hole tears open in steps.

Not taken:
- **Footage inset as small clip cards.** The creator approved full-screen B-roll, and his clips play full screen with
  their own sound.

## Footage sound (2026-12-05)

The B-roll played silent: broll.py cut it as picture-only frame sheets and no sound was ever placed for it. His five
pauses already played his voice (the "His voice" effects). Now every B-roll shot has sound, placed by sfx.mjs at the
scene times its take plays the shot (read from the reel's `shot`/`st` keys, so a retimed take only needs a rerun):

- **Their own track** (`python3 -I scripts/buffett2/broll.py sound` cuts it with the picture's pieces): the BNSF
  freight train (its horn lands on the-circuit's train), the Coast Guard boat in Harvey, the Queen Street looms
  (half-the-trick, black-hole; the generated looms there are gone).
- **A narrator on their track**, so the sound of what the picture shows instead: the crash test (a made crash on the
  impact frame, st 1.95, in time-backwards and national-indemnity), the 1948 mill (the Queen Street looms under it),
  the Coca-Cola line (made bottle clinks), the 1955 newsreel storm (wind-91, louder over its shot), the Big Board's
  floor (floor-101; in-public and slow keep their hand-placed floor).
- **Mute**: traffic (made 1950s traffic), the chocolate line (a made wrapping line), Francine (the storm wind already
  runs under it).
- His own clips under the narration (myth's montage, tank-after-tank, the-panic) stay quiet: his voice would talk
  over ours.

Levels, measured in the export's mix (effects are not ducked): a bed 8–10 dB under the voice over its stretch, the
crash ~5. The made sounds are sound-gen.mjs's traffic-222, crash-231, bottles-241, wrapper-251.

## The creator's 32 comments (2026-12-06)

Applied video-wide where the comment named a pattern:
- **Coins stay in the pool** (every drum, `bfTank`): the heap and the pour sit inside the drum's walls. Its shadows are softer.
- **Footage never stops before a cut** (prediction, float): their sheets run past the line.
- **the-day-after.** The layer slides back, the paper bend is gone, the torn edge is thin and white, and the cut to the
  next scene is a camera push, not a dive.
- **national-indemnity.** More drivers and cars: an older man, a young man, a pickup and a wagon (generated, halftone).
- **float.** A better way in, and the pool with its drain as in the reference.
- **paid-to-hold.** Leftover cards slide away before the letter.
- **loaded-gun.** The burst: the drum tears along a jagged line near its foot, the base falls away, money gushes out
  and scraps, coins and bills are flung.
- **tank-after-tank.** No tap pictures, no valve.
- **Arrows as the reference** (`cgRoutes`): broad green bands with a white die-cut edge, rounded corners and a head
  that leads the band as it grows (half-the-trick's three targets, black-hole's two ways, the-circuit).
- **black-hole.** LOOMS sits top-centre on the print, clear of its tapes. The two ways are bands: way 1 from the
  mill's wall up into the looms, way 2 pale to the owner.
- **Price tags** (`cgPriceTag`: spite's −12.5¢, black-hole's 12.5¢, munger's $7.50): a kraft shipping tag with cut
  corners, a reinforced hole, a wire tie and a yellow marker ring.
- **munger.** The cigar is reprinted from a sharper source, dark like style-1's. A red X crosses its body (not a line
  along its middle), and the coins puff from the burning end.
- **sees.**
  - The balance is printed in ink dots with die-cut edges, like every other object (`cg-bal-*`).
  - $8M and ON PAPER are each on a tape strip.
  - In the frame (`bfWays`), the money leaves the business's own foot. One pipe splits at the fork: way 1 goes back
    up into the business, way 2 into the owner's tray. The mill's bills leave with the mill.
- **the-circuit.** Restructured: the FLOAT drum, the green fan, the yellow bands to the footage cards, the
  shareholders' $0 and the return loop. Footage plays on cards, not full screen.
- **in-public.** The letter stack no longer jumps. Each letter drops in opaque from above, every letter carries its
  float line, and the year and FLOAT tag change as a letter lands.

No sequence under three seconds (the earlier rule, checked again with the reel spans):
- **Cut:**
  - sees' chocolates (the scene opens on the shop);
  - black-hole's looms (half-the-trick has just shown them);
  - national-indemnity's crash flash;
  - the-keys' train;
  - slow's closing floor (the card holds, the camera moving in and out).
- **Held three seconds or more:**
  - half-the-trick's looms;
  - time-backwards' crash;
  - loaded-gun's floor, Francine, the policies and Houston (one shot to the burst);
  - tank-after-tank's portrait;
  - in-public's floor and its cut-in under his sentence;
  - sees' shop, balance and shelves.
- **Left:** myth's cold-open montage (six flashes, 0.4–1.4 s), a deliberate hook; it is the creator's call.
- **Sound:** sfx.mjs reran, so the cues follow the new cuts.

### The reviewers' round on the 32 changes (2026-12-06)

Four reviewers (Teacher, Art director, Staging, Motion) watched 1.6 s strips of the 18 changed scenes. Each claim was
checked on a full-size frame first. Fixed:
- **Under three seconds, missed by the footage-only audit** (diagrams and cut-outs count too):
  - spite's 12.5¢ gap is now up from "twelve" to "Buffett" (the close view holds through "out of pure spite", and
    REFUSED lands on "pure");
  - sees drops the mill's 1 s turn in the frame (See's is there from "unlike"), and its price chart is drawn by
    "every year";
  - black-hole drops the CLOSED 1985 stamp (up 1 s, never said; the grey carries it), and $200 BILLION is up from
    "grudge";
  - prediction's WHAT BERKSHIRE OWNS holds 3.1 s (in on "money", out on "twenty");
  - autopilot's circuit callback comes in on "break";
  - slow's ticker wall is gone (1.2 s), so the line crawls from "Wall Street";
  - the-keys: Buffett stands on SEP 2026 from "handed";
  - national-indemnity: the wreck and CLAIM? land on "the car crash?".
- **Jump cuts inside one film:** time-backwards' traffic is one shot, and spite's 1948 mill is two shots cut on "New".
  in-public's floor starts after the film's own cut at 2.55 s. most-lose plays the newsreel's longest uncut piece
  (the flooded street, 11.17–14.38 s) at 0.85×. Each film was scanned for its own cuts by frame difference.
- **Frame faults:**
  - in-public's floor footage now fills the frame (a stale camera key pulled out to 0.95 inside the clip);
  - paid-to-hold shows both cards whole;
  - the dark panel is wide enough for a close camera on the left;
  - black-hole's LOOMS print is 40 px lower, so its tapes are no longer cut by the frame;
  - sees' 1972/CALIFORNIA tags sit in the sky, off the sign;
  - TODAY sits beside PREMIUMS, clear of the safe.
- **Drawing:**
  - the half quarter is cut round its rim, with a white die-cut edge along the rim and the saw cut (`bfQuarter`);
  - the price tags' wire is tied to the coin they price (`cgPriceTag` `to`);
  - autopilot's outline is a die-cut hole: white cut edge, a darker sheet below, the lip's shadow (`bfOutline`);
  - the float bars show every decade's slot from the start (dashed chalk, at its final height), THE FLOAT is on tape,
    the mini tanks are larger, and the leader stops at the $19M tag;
  - the-circuit's cash comes home from all three companies: the yellow band rises from behind Apple, behind BNSF and
    Coca-Cola.
- **Sound:** REFUSED's stamp moved to "pure", and the steel door and slow's tickers are gone (34 cues).

Left as they are:
- the-circuit's top and bottom green arrows end on bare paper because the creator's reference draws them that way.
- Float's flying yellow strip is the designed move: the premium-claim gap rising into the drum.
- Still open, and not raised by the creator:
  - in-public's letter body is greyed text;
  - the-circuit's endpoints are footage cards and Apple's logo, not halftone stickers;
  - autopilot's mint BRK.B line on black;
  - the-keys' flat dots;
  - spite's flat certificates;
  - BNSF's full livery in prediction;
  - loaded-gun's drum reads OTHER PEOPLE'S MONEY between two FLOAT drums;
  - paid-to-hold's Berkshire card has no depositor.

### The regression round (2026-12-06)

A second pass of reviewers watched the scenes after the round above. Their findings were checked on full-size frames,
then fixed:
- **Mid-line `//` comments hid keys.** Five takes had a `// (…)` comment in the middle of a line, which commented out
  the code after it on that line. That silently dropped:
  - spite's name plates;
  - black-hole's dim;
  - slow's age keys and two camera keys;
  - national-indemnity's gap;
  - in-public's last camera key.

  Those comments are now `/* … */`. Takes put a comment only at the very end of a line.
- **TODAY** starts beside PREMIUMS and travels down to the strip's start, where it stays.
- **prediction:** the navy panel used to be drawn only inside the price card's block, so it popped in on "money".
  It is now drawn on its own (`s1Machine`) and slides over the tank. The camera travels under it instead of
  cutting.
- **paid-to-hold:** the highlighter waits for the second "hold" (the first "hold" is at 3.1 s).
- **black-hole:** the $200 BILLION block is smaller.
- **sees:** the balance sits 80 px lower, under its tags, and the price chart holds until "two".
- **slow:** the line and its dots now move together, and the push on "a quarter" is milder.
- **the-circuit:** the framing at "never" is wider, so all three companies stay in frame.

### "not what i asked": the float pool's drain (2026-12-06)

The creator's note 33 is on the drain at the float drum's lower right, where note 10 had asked "should be like on ref".
Its picture is cropped from style-2's FLOAT POOL panel: found by matching the crop against the four style references.
Fixed:
- **The drain is one die-cut piece with the drum** (`bfTank`).
  - It used to be a separate band, with an inner white line, laid over the drum.
  - It now has its own tight cut just over the drum, clipped at the wall. Drum and drain share one white edge, one green
    and one print, with no seam at the mouth.
  - It leaves the wall just above the drum's foot, runs right and turns down.
  - Claims leave from the drain's open end.
  - Why a separate tight cut: a cut clears the ink under its whole rectangle. One wide cut for drum and drain erased the
    ledger grid beside the drum.
- **The heap is style-2's tall mound against the wall.**
  - `cgHeap` takes `dx`/`dy`: rows 1·2·2·3·3·4 now, packed tighter into a peak (an Art director pass asked for it
    narrower and taller).
  - Coins are opaque as they land, so no ghost coin fades in.
- **TODAY no longer lingers behind the drain.**
  - Once it sits on the strip, it leaves with the strip, downwards.
  - It used to slide right with the safe, which parked it behind the drain for the whole float scene.

### "still not fully matching": the drain, measured (2026-12-06)

Note 34 is on the same spot: where the drain leaves the drum. The drain is now measured off style-2's FLOAT POOL
(`scratchpad refs/pool-hi.png`), against the drum's width, and rebuilt in `bfTank` to those sizes:

| | reference | before | now |
|---|---|---|---|
| pipe thickness | 3.9% | 7.4% | 4.4% (with its outline) |
| outer edge, out from the wall | 24.5% | 20.5% | 24.4% |
| leg, down past the pipe | 10.2% | 7.7% | 10.0% |
| outer bend radius | ~3.5% | ~2.2% | ~3% (and the leg's inner corner softly round, as the reference's) |
| the pipe's middle above the foot | 4.9% | ~8% | 4.9% |

- **One cut for drum and drain.** The drain's own cut threw its shade back over the drum's wall: a dark band
  (45·76·52 against the body's 46·90·63) at the mouth. Now drum and pipe are one piece, with one shadow.
  - `kxCut`'s `outline` covers the ink under the sticker's own shape (silhouette + white edge), not a rectangle. This
    is why one wide cut now works (it used to erase the ledger grid beside the drum). The ledger's lines also run
    right up to the drum's white edge at its top corners.
- **Flat green.** The reference is one flat green (47·95·64) across the drum, its edge and the pipe. The drum's
  stipple no longer gets heavier at the sides. The pipe carries on the drum's stipple on the same lattice.
- **Claims bills** out of the leg are scaled to the pipe (`max(64, dr·7)` wide, was 132).
- Every drum changed (prediction, float, paid-to-hold's insurer tank, tank-after-tank's linked tanks); all checked.
- An Art director pass on the matched pair: one piece, no seam, same tone and shadow. Its leg and bend notes were
  measured and applied. Its "white edge 10% heavier" was measured and does not hold up: 1.36% against the reference's 1.37%.

### Notes 35–40, five seconds more, and the ending (2026-12-06)

The creator: six notes, then "make video 5 seconds longer with like subscribe (without words)", and, since he died on
1 December 2026, end the video by marking it, with music.

- **35, float: "remove grid, it does not add any value".** The ledger grid behind the tank is gone (s8, so also
  paid-to-hold's insurer page).
- **36, tank-after-tank into half-the-trick: "too artificial".** "$178 billion" was said twice in a row across the cut.
  The line was reworded and re-voiced (`speak-clips.mjs`, 4.29 syllables a second), the tail a touch longer.
- **37, half-the-trick: the ways out of the drum, "same fidelity as the pipe".** The three ways are now drawn by
  `bfTank` itself (`ways`), in the drain's passes: white edge, green-deep outline, flat green, the drum's stipple, one
  cut with the drum. The old `cgRoutes` block in v2 is gone.
- **38, slow: "this ball is not clear".** The rider is the video's coin while it is small (under age 65), the snowball
  only once it grows.
- **39, the-keys: "yellow on white almost invisible", the circle a bad picture of a head office.** The dot circle is a
  crowd of head-and-shoulders figures (392,400 PEOPLE); on "headquarters" they dim and a die-cut tower rises, its 25
  windows lighting one by one, a person in each (HEAD OFFICE · 25). The businesses page's small HQ disc is the same
  tower now.
- **40, autopilot: "fix" on the return pipe.** The return route runs over the top (`S9_RET`) and the logos sit where
  each print leaves room (Coca-Cola's no longer on the photo's face).

**The ending** (`scripts/buffett2/ending.mjs`, shared by the take and the music and effects scripts). The autopilot
scene's tail went from 2.2 s to 7.2 s; after "Wednesday":

- the line finishes and holds (0.85 s); its ink stops at the dark sheet's edge as the sheet slides over it;
- **in memory**: a dark sheet slides over it; his real 2015 photo lands as a taped print; WARREN BUFFETT on cream tape;
  1930 – 2026 (about 4 s on screen, 2 s complete);
- **like and subscribe, no words**: down the same dark sheet (the tribute rises out of the top as the buttons come
  up). Three paper stickers: the thumb, YouTube's red (printed, matte) with its play mark, the bell. Each is pressed in
  turn with no finger: it presses flat, a dot, a cream ripple. The thumb inks in as halftone dots with a pop. Subscribe
  goes grey, keeps its mark, and gets a yellow tick badge. The bell inks in and rings. A soft paper click on each
  (sfx.mjs);
- a fade to black over half a second, after the bell has rung (in s16: the reel's black is a sheet, on or off).

The first build put the buttons on a bright cream sheet as extruded app-style pills. Two reviewers (Art director;
Staging and motion) caught that the tribute held only 1.6 s, that the bright sheet jarred after it, that the buttons
read as a UI kit, and that a plain grey tick stopped saying "subscribed". All four are fixed as above.

Music: the chord on "Wednesday" rings until the dark sheet. The warm piano comes back, soft, from where it would have
been (end-72 at 16.6 s), under the tribute and the buttons, and fades out into the black (`m-end-3`).

### Notes 41–42: the-circuit's drum (2026-12-06)

- **41, "still did not fixed"**, where the green bands leave the FLOAT drum. They were still separate `cgRoutes`
  stickers butted onto the drum's side: a seam, no shared white edge, another finish. Now they are drawn by `bfTank`
  as its `ways` (`s9Ways`), as half-the-trick's are:
  - one die-cut piece with the drum, with the drain's white edge, outline, flat green and print;
  - the three start closer (436 / 510 / 584), and the drum starts fuller (0.76), so all three leave from the money;
  - the yellow S-curves are drawn before the drum, so they come out from under its middle band.
  - The autopilot callback uses the same part, so it changed too.
- **42, "should drop coins in pool".** The coins coming home used to vanish under the drum's rim. Now (`s9Cash`):
  - one coin every 190 px rides the yellow band at 400 px/s;
  - out of the band's end it falls into the pool, onto the drum's heap at its lower right;
  - the heap grows as they land (3 + landed, at most 10), and the level rises a little;
  - FLOAT sits left of centre (`plateX: -72`), as in style-2's FLOAT POOL, and the band's down-leg moved to x 365, so
    the falling coins pass beside the label.
- The coins riding the bands used to fade in mid-band, half transparent, like ghosts. They now pop out at full ink, from
  the drum's wall (and the yellow ones from where they leave the green), small to full size.
