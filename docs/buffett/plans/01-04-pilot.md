# Pilot · scenes 1–4 (the opening and the mill): staging plan

**v2** (2026-12-03), after the plan review. Board `why-berkshire-didnt-crash`, 0:00–1:38 as voiced (6:33 video). The
creator asked for the pilot after the voice ("Yes, start the pilot"). It is built as a rough blocking pass and reviewed
before any later chapter is staged. v1 went to the four reviewers (Teacher, Art director, Staging, Motion, on Sonnet) and
a Sonnet merger; their eight points are folded in below and listed at the end.

## The world (shared by every scene)

- **The paper world of Statistics for Finance** (look `paper-desk`, 3D, its collage style). 1 unit = 1 px of a
  1600 × 900 page. Sheets, cards and cut-outs are real paper lying at small heights with soft shadows. The camera looks
  straight down and moves only along the paper. The video's own data and helpers go in a look tail
  (`scripts/buffett/look.tail.js`), its parts and takes in `scripts/buffett/{parts,takes}`.
- **Ground:** cream paper #F3F0E7 with a fine dot grid (dots 2.2 px, every 25 px, 18% navy), measured from the five
  sheets. Evenly lit, with no window band; short shadows fall down-left.
- **Navy** #1F2A3C: a full-bleed panel that slides over the paper when the mill is the subject (sheet 2's ground: old,
  cheap), plus caps, plates and every pencil mark.
- **Colours, one meaning each:**
  - **Amber** #F2A21E: the fact of the moment (every figure tag, positive or negative) and the marker swatch behind
    his key words.
  - **Green** #1F8A5B: the price line, money, the certificates and today's volume bar.
  - **Red** #B23A2E: only the CLOSED 1985 stamp.
  - **Grey dots:** only dying or dead.
  - **Tape:** pale tan #E3C58F at 70%, never amber.
  - Set aside means smaller and to the edge, never faded.
- **Type:**
  - Heavy condensed caps (Roboto Condensed 700) in navy, with three sizes by role: big figures 100–140 px; names and
    titles 60–90 px; tags 40–60 px.
  - His own words in Source Serif 4 on aged paper (#EAD9B8).
  - Hand notes in the hand (Caveat), navy, with a curved arrow.
  - Nothing on screen under 28 px.
- **Real pictures as halftone cut-outs** (scripts/buffett/cutouts.py → assets cut-mill, cut-mill-grey, cut-buffett,
  cut-graham):
  - a dot screen;
  - a 12 px white die-cut edge, with a short shadow down-left;
  - the mill keeps its brick colour under the dots until it dies.
- **Footage** plays in a taped paper frame (cream mat 18 px, two tan tape strips at opposite corners), never full frame.
  His words print on an aged slip beside it as he says them. The key phrase is large (72–80 px) on an amber swatch; the
  rest is 40 px.
- **On-screen words** are names, numbers, dates and terms. No sentence of the narration is a caption.

Places are page pixels (x right, y down; the page's middle is 800, 450); "at x, y" is an object's middle. Camera =
`view [cx, cy, zoom]`. Scenes join on the same picture: each take starts exactly where the one before ended.

---

## Scene 1 · the-prediction (0.00–29.76)

**For:** he said the stock would rise the day after his death; on 2 December it did, on an ordinary day; the video will
show the machine that made it so.
**Ends:** the colour mill alone at (800, 430), 640 wide, with its label, with the camera at [800, 450, 1].

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.2–1.4 | "Omaha, twenty seventeen." | A taped frame 820 × 410 at (480, 380) slides in from the left. Inside, the 2017 meeting holds on its first frame: two old men at a table, blue curtain. An amber tag lands under it on "Omaha": OMAHA · 6 MAY 2017 (44 px) | The 2017 annual meeting | tag | — | [800, 450, 1] → push to [760, 430, 1.05] by 7.4 |
| 2 | 2.6–5.2 | "A shareholder asks Warren Buffett…" | On "Warren Buffett" a navy plate slides up onto the frame's lower left, under the left man: WARREN BUFFETT (white caps 56 px) | Which one is him | plate | — | — |
| 3 | 5.5–7.4 | "…if the stock falls on the day he dies." | A graph-paper slip 440 × 280 lands at (1270, 250): BRK.B (navy caps 70 px), a flat green line. On "dies" (7.0) its end bends down in navy dashes, with a navy pencil "?" | The question | BRK.B | — | — |
| 4 | 8.01–10.74 | CLIP | The footage plays. An aged slip 640 × 300 slides up at (1250, 650). His words print in serif as he says them: "If I died tonight, I think the stock would" (40 px), then "go up tomorrow." (76 px) on an amber swatch that sweeps on behind it as he says it. On "tomorrow" the question slip's dashes turn up in green dashes | His own prediction | his words | — | eases back to [800, 450, 1] |
| 5 | 11.28–14.45 | "On the first of December, he died, at ninety-six." | The footage freezes and turns to a halftone (0.5 s). A navy panel slides over the right half from off the right (x 740 →), covering both slips. On "December" (11.9) an amber brush band lands on it: 1 DECEMBER 2026 (navy caps 88 px). On "died" (12.8) three torn newsprint strips slide in, 0.3 s apart: NPR · LEGENDARY INVESTOR WARREN BUFFETT DIES; FOX BUSINESS · WARREN BUFFETT DIES AT 96; ROLLING STONE · 'ORACLE' BILLIONAIRE DEAD AT 96 (outlet 30 px, headline 40 px heavy sans). On "ninety-six" (13.9) a tag lands on the frozen frame: AGED 96 | His death, as the papers ran it | band, strips | both slips (under the panel) | holds |
| 6 | 14.95–19.0 | "The next morning his company, worth one point two trillion dollars," | Frame and panel slide off left, and the graph-paper card 1240 × 680 at (850, 450) slides in from the right, 14.95–15.8. It reads BRK.B · 2 DECEMBER 2026 (caps 56 px) at the top left, with a price axis at the left (565–580). Over 15.9–16.6 a grey dashed line draws across at 573.72, labelled 1 DEC CLOSE. On "trillion" (17.3) a navy tag lands at the top right: $1.2 TRILLION | The next day, against the day before | title, tag | frame, panel | slow push [800, 450, 1] → [830, 440, 1.04] by 19 |
| 7 | 19.0–21.56 | "…opened lower, and by the close it was up." | On "opened" a green dot appears below the dashed line. The green line (11 px) dips on "lower" to its low, turns on "close", climbs through the dashed line and stops at the card's right on "up". An amber tag lands on its end: +0.39% (70 px). At 20.8 a small torn piece of his slip ("go up tomorrow", serif on its amber swatch) slides onto the card's upper right; a navy tick lands beside it on "up" | Fell at the open, closed up, as he said | tag, his words | the $1.2T tag steps back to 70% size at 19.0 | push to [900, 440, 1.08] on the line's end |
| 8 | 21.7–24.0 | "An ordinary day." | Under the line: SHARES TRADED (30 px). Ten grey bars grow 0.07 s apart from 21.7, all much the same height, labelled 10 DAYS BEFORE; the eleventh, green and as tall, lands on "day" (22.6), labelled 2 DEC; 4.79M over it. A dashed average runs across them | Normal trading | labels | — | eases to [850, 460, 1] |
| 9 | 23.4–26.8 | "He had spent sixty years building a machine that would not need him," | His halftone cut-out (300 high) slides in from the left to lie over the card's left edge at (190, 380), landing on "He" (23.7), with the WARREN BUFFETT plate under it. On "need him" (26.4–26.8) it lifts and slides away up-left, leaving its white die-cut outline on the paper. The green line draws on past the card's right edge onto the cream | He is gone; the price goes on | plate | his cut-out | drift [850, 460, 1] → [880, 450, 1] |
| 10 | 27.8–29.76 | "…and it began with a dying textile mill." | The card, outline and line slide off left (27.8–29.1) as the colour mill slides in from the right and lands at (800, 430), 640 wide, on "mill" (29.1). A torn white label lands on it: BERKSHIRE HATHAWAY | Where the story starts | label | card, outline, line | [800, 450, 1] |

**Spacing:** frame x 70–890, slips at x ≥ 930 (40 px clear); camera windows keep the subject 50 px off the edge.

---

## Scene 2 · cigar-butt (29.76–53.82; times from the scene's start)

**For:** price is not value: the mill cost less than what was inside it.
**Starts:** the colour mill at (800, 430).
**Ends:** the grey mill parked at the lower left, the balance at the right, CIGAR BUTT and the stub at the left, and the
+$2.75 coin.

| # | Time | Voice | What moves | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.1–3.0 | "Nineteen sixty-two. Buffett is thirty-two," | Over 0.1–1.5 the mill steps down-left and shrinks to its parked place: 330 wide at (290, 730), full colour. On "sixty-two" an amber tag lands at (560, 190): 1962. On "Buffett" a typed name card lands at (700, 340): BUFFETT, 32 (caps 90 px) | Him in 1962 (no free photo of him at 32 exists) | card | — | [800, 450, 1] |
| 2 | 3.0–6.2 | "…what his teacher, Benjamin Graham, taught him to buy:" | Graham's halftone cut-out (320 high) slides in at (1230, 360) on "Graham" (4.9), with BENJAMIN GRAHAM on a navy plate under it and the book's cover (130 × 193) at (1450, 420). On "taught" (5.5) a navy pencil arrow curves from his plate to the card | His teacher | plate | — | — |
| 3 | 6.3–7.6 | "…companies nobody wants." | Graham, the book, the arrow and the card slide off right | — | — | Graham, book, card, 1962 | — |
| 4 | 8.0–11.3 | "Berkshire Hathaway is a New England textile mill, and it is dying." | The navy panel slides over the whole page from the right (8.0–8.7). The mill comes forward onto it at (800, 440), 700 wide, still in colour; its label gains a line: NEW BEDFORD, MASS. On "dying" (11.3) the brick drains to grey dots over 0.8 s | The mill, failing | label | — | push to [800, 440, 1.05] |
| 5 | 13.1–13.8 | "Its shares cost seven dollars fifty." | An amber tag lands on the mill's upper right on "seven" (13.1): $7.50 PER SHARE (60 px) | The price of one share | tag | — | — |
| 6 | 14.47–18.6 | "But the cash and the cloth inside it come to more than ten dollars a share." | The navy panel slides off left. The grey mill parks at (290, 730), 330 wide. A paper balance stands up at (1150, 470), 520 wide. The $7.50 tag flies onto its left pan. On "cash" (14.8) a short stack of green bills drops into the right pan; on "cloth" (15.5) a rolled bolt of cloth. On "ten" (17.6) a tag lands on that pan: $10.25 PER SHARE; the right pan sinks and the left rises (17.6–18.2). In the gap between the pans an amber bracket draws, labelled $2.75, with a pencil sum under it: 10.25 − 7.50 (18.2–18.8) | Price against what is inside | the tags, bracket | navy panel | [880, 460, 1] |
| 7 | 18.9–20.3 | "Buffett called these cigar butts." | Heavy navy caps set at (560, 230) on "cigar" (19.7): CIGAR BUTT (two lines, 120 px). A paper cigar stub (440 × 130) drops at (560, 430) with a small bounce | The term | caps | — | [800, 450, 1] |
| 8 | 20.8–23.6 | "Thrown away, with one free puff left in them." | On "puff" (22.6) a curl of pencil smoke rises from the stub's end. A gold coin drops out of the bracket's gap and lands under the balance, with an amber tag by 23.0: +$2.75. It holds 1 s | The one last gain | tag | — | push to [860, 470, 1.04] |

**Spacing:** cards and the cigar keep to y ≤ 560 or x ≥ 500. The parked mill (x 125–455, y 602–858) is never under a
subject.

---

## Scene 3 · an-eighth (53.82–80.37; from the scene's start)

**For:** he bought the company in anger over an eighth of a dollar, and later called it his worst buy.
**Starts:** scene 2's end.
**Ends:** the 2010 clip frame and his slip, held.

| # | Time | Voice | What moves | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.1–2.4 | "Two years on, the mill's boss, Seabury Stanton," | The balance, coin, caps and stub slide off left; the grey mill stays parked. On "two years" an amber tag lands at (180, 120): 1964. On "Stanton" (2.2) a name card lands at (520, 170): SEABURY STANTON (caps 64 px) with PRESIDENT, BERKSHIRE HATHAWAY (30 px) | The mill's boss | card | balance, coin, caps, stub | [800, 450, 1] |
| 2 | 3.7–6.7 | "…offers to buy the shares back. They agree on eleven dollars fifty." | A paper scrap 380 × 220 lands at (1340, 270). On "eleven" (5.9) a pencil note writes itself: $11.50 a share. At 6.7 a pencil ring goes round it, with a tick | The handshake price | the note | — | — |
| 3 | 7.4–8.4 | "Then the letter arrives." | The mill slides off left. A typed letter 600 × 520 slides up to (600, 520), with a BERKSHIRE HATHAWAY letterhead, a few typed lines (28 px), and one line set at 44 px: $11 3/8 per share | The formal offer | letterhead | mill | — |
| 4 | 9.3–10.8 | "Eleven and three-eighths." | The camera goes to that line; on "three-eighths" (10.3) an amber marker rings 3/8 | The price in the letter | the line | — | push to [620, 520, 1.6] |
| 5 | 11.0–12.3 | "Twelve and a half cents less." | Pull back from 11.0. On "half cents" (11.7) an amber oval lands at (1030, 450) between the letter's line and the scrap: −12.5¢ (84 px) | The difference | the oval | — | [800, 450, 1] |
| 6 | 12.8–14.0 | "Buffett is furious." | On "Buffett" (13.2) the name card lands at (1300, 640): BUFFETT, 34. Two navy strikes go through $11 3/8 (13.5–14.0), the second on "furious" | His anger | card | — | — |
| 7 | 14.7–17.5 | "He stops selling and starts buying, until he owns the company," | The letter, scrap and oval slide off left. A paper ruler lies across the page (x 250–1350, y 640), marked 0% and 100%, with a notch at the middle: CONTROL. From "buying" (16.1), green-bordered share certificates (150 × 100) lay down one by one from the left, the stack's edge marching right. It reaches the notch on "company" (17.5), and an amber tag lands: MAY 1965 | He buys control | CONTROL, MAY 1965 | letter, scrap, oval | [800, 500, 1] |
| 8 | 18.2–18.8 | "…and fires Stanton." | Stanton's card slides off left on "fires" | Stanton out | — | Stanton's card | — |
| 9 | 19.80–26.11 | CLIP (his voice, CNBC 2010) | From 19.3 the ruler, certificates and BUFFETT card slide off left. A taped frame 760 × 520 at (470, 440) slides in with the 2010 interview playing (its right and bottom edges cropped: no broadcaster's mark). An aged slip 640 × 420 at (1220, 450) prints his words as he says them: "The, the" (40 px), then "dumbest stock I ever bought" (72 px) on an amber swatch, then "was… Berkshire Hathaway." (40 px), with a navy stroke under "Berkshire Hathaway" as it prints. A small tag under the frame: CNBC · 18 OCT 2010 | His own verdict | his words, tag | ruler, certificates, card | push [860, 450, 1] → [860, 450, 1.06] across the clip |

**Spacing:** the letter (x 300–900, y 260–780), the scrap (x 1150–1530, y 160–380) and the oval (x 910–1150,
y 385–515) do not touch. The frame (x 90–850) and the slip (x 900–1540) are 50 px apart.

---

## Scene 4 · the-mill-eats (80.37–97.69; from the scene's start)

**For:** why cheap was a mistake: the mill spent every dollar it made and gave the owner nothing; it cost him what the
same money would have earned elsewhere.
**Starts:** the clip frame and slip held.
**Ends:** the two trays, the empty OWNER tray and the full outlined one, with $200 BILLION.

| # | Time | Voice | What moves | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.1–2.0 | "Because now he owns a business that eats money." | 0.1–0.9: the navy panel slides over the page from the right, covering frame and slip, carrying the grey mill at (470, 430), 620 wide. At the right a cream card tray 520 × 180 at (1240, 420): OWNER · BUFFETT. On "eats" (1.7) a slot opens in the mill's tower roof, labelled LOOMS (30 px) | The mill as a machine; his share of it | tray label, LOOMS | frame, slip | [880, 450, 1] |
| 2 | 3.0–5.2 | "Every dollar the mill earns goes back into looms," | Gold coins come out of a chute at the mill's right (785, 620), labelled EARNINGS on "earns". They roll along a cream pencil track right to x 920, up, left along the top and down into the slot. There are four, 0.3 s apart, two of them slower | Earnings go back in | EARNINGS | — | — |
| 3 | 5.8–6.8 | "…just to stand still." | A hand note lands over the tray on "still" (6.5): to the owner: $0, with a curved arrow into the empty tray | Nothing reaches the owner | note | — | — |
| 4 | 7.1–10.1 | "He keeps it running for twenty years." | A strip of years draws under the mill (x 160–900, y 760, 1965 … 1985, cream caps 30 px); a marker runs along it, reaching 1985 on "eighty-five" (10.1). The coins keep circling | Twenty years of it | the years | — | [860, 470, .98] |
| 5 | 10.1–12.5 | "In nineteen eighty-five he shuts the looms for good." | At 1985 the coins stop; on "shuts" (11.0) a red rubber stamp lands across the mill: CLOSED 1985; on "looms" the slot closes | The end of textiles | stamp | coin track | — |
| 6 | 12.8–17.31 | "By his own count, that grudge cost two hundred billion dollars." | The camera goes to the trays. On "count" (13.4) a second tray draws itself in dashed cream pencil under the first, at (1240, 700), labelled THE SAME MONEY, INVESTED ELSEWHERE (30 px). Pencil-outlined coins pour into it 14.2–15.9 while an amber tag on it counts up to $200 BILLION (100 px), complete on "billion" (15.9). A hand note: his own count, CNBC 2010. Hold to the end | What the grudge cost: money never earned | tag, label, note | mill (slides off left as the camera arrives) | push to [1220, 560, 1.28] |

**Spacing:**
- The mill spans x 160–780 and the coin loop ends at x 920.
- The trays span x 980–1500.
- The OWNER tray spans y 330–510; the dashed tray spans y 610–790.

---

## What the review changed (v1 → v2)

1. **The closing figure** (Teacher, Art, Staging): the OWNER tray stays empty; the $200 billion is money not earned,
   in a second, outlined tray (the same money, invested elsewhere). It is no longer a red negative in his tray. The
   tray, the coins, the slot and the note are each named.
2. **The mill** (Art, Staging, Motion):
   - It sits on a navy panel when it is the subject, and is parked small at the lower left otherwise.
   - Grey dots mean dying only.
   - It lands on "mill" and steps aside in scene 2 without fading.
3. **Page fit** (Staging): the letter, scrap, oval, trays and quote slip are resized and moved; one size per thing.
4. **Scene 1's proof** (Teacher, Motion):
   - The bars are labelled and staggered.
   - His cut-out carries his name and leaves on "need him".
   - His "go up tomorrow" comes back, with a tick on "up".
   - The card's parts arrive on their words.
5. **Type** (Art): the plates, BRK.B, the headlines and the figures are set at the sheets' sizes. The key phrase is
   large on an amber swatch; the rest of his words are small.
6. **The $2.75** (Teacher): a bracket between the pans and the sum 10.25 − 7.50. The coin drops from the bracket.
7. **Colour** (Art): red is the CLOSED stamp only; the "?", the dashes and the strikes are navy pencil; the tape is
   pale tan; amber is every fact figure.
8. **Pacing** (Motion): the clips push slowly, a second stroke goes under "Berkshire Hathaway", and the arrivals are
   moved onto their words.

## Assets

- From the board: clip-if-i-died-tonight-2017, clip-the-dumbest-stock-2010, the-intelligent-investor-cover.
- Made for it: the halftone cut-outs (cut-mill, cut-mill-grey, cut-buffett, cut-graham), each with a 12 px white edge.
- Set in type by code: the headlines (as run), the letter (only its price line is read), the certificates.

## Built (2026-12-03)

Staged by hand in the paper world (look paper-desk, 3D, collage style):
- the tail is scripts/buffett/look.tail.js, after episode 2's helpers;
- one part per scene is scripts/buffett/parts/s1–s4.js, plus light.js;
- the takes are scripts/buffett/takes/01–04 (keys `<scene>@collage`);
- the command is `node --import tsx scripts/sff3d.mjs look|part|take|frames|strip why-berkshire-didnt-crash …`.

Each scene opens on the previous scene's end, using that scene's own part at its end state (an s2 node in scene 3, an
s3 node in scene 4).

Departures from the tables above:
- Scene 4 ends with the trays in the middle (x 880) and the grey mill parked small at the lower left. The camera is at
  [695, 578, 1.27], because the plan's [1220, 560, 1.28] looked past the page.
- Scene 3's 2010 frame rises from below, and his words are set larger, matching the reference panel ("The dumbest /
  stock I ever / bought", 76 px on the amber swatch).

## What the frame review changed (round 1)

The Teacher, Art director, Staging and Motion reviewers read the strips (a frame every 1.2 s) and the full-size frames.
Their must-fixes are applied:

1. **Scene 1.**
   - The date band and headlines sit inside the panel and their paper. The navy panel's edge covers the quote slip.
   - The opening starts close on the 2017 frame, with OMAHA and 6 MAY 2017 as two tags on their words, and pulls back
     for the question.
   - "go up tomorrow" comes back on "up". $1.2 TRILLION lands on "one".
   - A 60 YEARS tag lands by his cut-out on "sixty". The white silhouette he left behind is gone.
2. **Scene 2.** The navy panel covers Graham's group on "nobody wants", with no empty page between them. The parked
   mill carries no label.
3. **Scene 3.**
   - 1964, Stanton and the $11.50 scrap are large in the middle until the letter comes, then move to the top.
   - A pencil arrow runs from the agreed $11.50 to the letter's $11 3/8, with −12.5¢ (102 px) on it. That is why he is
     furious.
   - The ruler's labels are 40–44 px and it is taped down. Stanton's card is struck through on "fires" and held 0.5 s.
4. **Scene 4.**
   - $0 · TO THE OWNER lands in the owner's tray as an amber figure, drawn like $200 BILLION below it.
   - The mill parks small, still stamped, and outlined coins pour from its chute into the dashed tray. That shows where
     "the same money" comes from.
   - The count starts on "two" and reaches 200 on "billion". The stamp is bolder. The coins are larger, on a heavier
     track.

Left for later (the art director's notes): the balance, cigar and bills in scene 2 are drawn shapes. Halftone photo
cut-outs (a cigar butt, banknotes) would match the references better.


## Round 3: told the Vox way (2026-12-03)

After the creator's "learn their approach to storytelling and apply same" (plan.md, "Told the Vox way"). The app's own Review & improve loop ran over the same scenes that evening; its accepted fixes are kept (scene 1's price line ends in a dot inside the card; scene 4's mill lands on its own, CLOSED 1985 on the wall, the 1.2 s hold p0404 with a slow push; `bfStamp` solid, `bfSmoke` as a puff).

- **Narration:** scene 2 re-cut into five parts of short sentences (adds "Buy them for less than they are worth", which the red stickers now answer); scene 4 into five parts plus the hold, with the frame "A business can do two things with a dollar it earns. Put it back into itself. Or hand it to its owner." Scenes 1 and 3 keep their words. Scene 2 runs 43.8 s, scene 4 28.0 s; the video 7:10. Part ids in scene 4 are out of order on purpose (p0401, p0405, p0406, p0402, p0403, p0404): the unchanged lines keep their clips.
- **Scene 1:** opens closer on the footage; "his company" = Berkshire's logo card and $1.2 TRILLION large over the card, the plate then goes to its corner; "building a machine" = a navy panel over the chart, WHAT BERKSHIRE OWNS, seven logo cards (channels `co`, `machine`, `partsTag`, `parts`).
- **Scene 2:** closer on the 1962 group until the partnership card; stickers on "buy / less / than"; the balance holds through "had a name for", the ledger pad lands on "like this"; a slow push while the butt lies there.
- **Scene 3:** the print lands before its 1964 tag; three certificates beside Stanton on "wants those shares back" (`back`, `backOut`); Stanton's answer is a page of Buffett's 2014 letter with the highlighter on the quote, plate BUFFETT, 50 YEARS LATER (the letter's wording was checked against the 2014 letter); the clip larger.
- **Scene 4:** the mill large in the middle, then left; one dollar waits short of the fork (`S4_HOLD`) while way 1 and way 2 are named (`one`, `two`); then every dollar takes way 1; $0 over the tray; the half quarter larger with its 12.5¢ at once; the count lands on "two hundred".
- **Reviewers (four, on 1.6 s strips):** applied: the teaser cleared off the chart and labelled, the empty chart beat filled, tighter openings, the letter's year explained, the cigar hold given a push, the count on its words. Left: the six small plants (ITS PLANTS) could be larger; "the same money, in a good business" shows no growth curve; the owner's tray stays empty by design.
