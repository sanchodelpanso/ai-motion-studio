# Every Chip Is Designed by a Chip. So Who Designed the First One? (script v1, 2026-12-18)

This is the creator's pasted production plan from 2026-12-18. Its structure, shots and wording are kept. The edits fix facts that were wrong, apply the channel's standing rules, and re-time the plan to the narration. Each edit is listed under "Changes from the pasted plan".

**Runtime:** about 5:00–5:20. The narration is ~800 words, our voice speaks ~165 wpm, and the written pauses add the rest. The pasted target was 7:15–7:45, but its narration was ~890 words, never 1,150.
**Format:** a 3D engineering explainer. Objects move on their own, with no people and no hands.
**Core hook:** the bootstrap paradox, plus tactile physical craft.

## Changes from the pasted plan

**Fact fixes**
- **Calma GDS.** Calma made digitizing tables, so there was no stylus on a screen. A cursor traced the paper drawing on a digitizing table, and an 11-inch Tektronix storage-tube screen showed the shapes. The system ran on a Data General Nova 1200, which is built from integrated circuits. This is now on screen, and the story reads better for it: the pencil drawing stays and only the knife retires.
- **1971.** It is no longer "the exact year the two worlds collided" or "the moment the loop closed". The new line is "It's 1971, and the two worlds meet at Intel." That is true without claiming it happened first anywhere.
- **Layers.** The middle mask cuts holes through the insulating glass. It is not a layer of glass.
- **The shrink happens twice, not once at 500×.** A reduction camera takes the 500× artwork down to a 10× plate. The step-and-repeat camera does the last 10× while it stamps the copies. On screen: ×500 → ×10 → ×1.
- **AlphaChip.** It places parts of the floorplan, not whole chips. Google's claims are disputed, so the line stays at "parts".

**Rule fixes**
- **Camera: flat or isometric only (orthographic).** Perspective appears once, in shot 1.1, the dive out of the chip. The cable dive, the rise off the table, the low shallow-focus angles and the drop down the tower are restaged as flat or iso pans and zooms. Views change through dissolves or match cuts.
- **The 1967 IBM caveat is cut.** It was a "well, actually" detour, and it rested on an unchecked fact.
- **Narration is in present tense.** No hedges.
- **The split screen is now one event at a time on one stage.** The knife finishes the 4004 and parks. Then the digitizer cursor traces the same drawing.
- **No hard cuts inside the video.** "Cut to a towering IBM mainframe" left along with the IBM beat. Only the final cut to black remains.
- **One stage: the light table, for all five acts.** The model count drops from ~20 to ~12. The 1970s minicomputer from Act 1 comes back as the Calma computer in Act 4. The computers from Act 1 come back as rungs of the ladder in Act 5.
- **State is shown on screen, so it reads with the sound off.** Scale readouts (×500 → ×10 → ×1), year tags, transistor counts and real company logos.

---

## 1. Packaging and retention (kept as pasted)

- **Primary title:** *Every Chip Is Designed by a Chip. So Who Designed the First One?*
- **A/B title:** *The First Microchips Were Cut With a Knife*
- **Thumbnail A (the knife and the wafer):** an extreme macro of an X-Acto blade peeling a curled strip of glowing ruby-red film off a backlit table, with a blinding-white circuit trace showing underneath. A tiny silver chip sits next to the blade tip for scale. No text, or at most "CUT BY HAND."
- **Thumbnail B (the loop):** a glowing modern GPU die on the right and a giant red Rubylith sheet with a knife on the left, joined by a glowing arrow loop. Text: "WHO MADE #1?"
- **Retention engine:** a new physical problem every 60–90 seconds:
  - How do you draw smaller than a hair?
  - How do you shrink it without distortion?
  - How do you make a thousand copies?
  - When does the machine take over?

## 2. Visual bible

**No people.** Pencils glide upright, coordinatograph arms track on rails, blades score and lift the red film, and shutters fire, all on their own.

**One stage: the light table.** The whole video happens on or around one giant light table. Off, its glass is dark obsidian. On, it is backlit warm white. In Act 3 it tilts upright to become the backlit wall of the optical bench. In Act 4 it is the Calma digitizing table: the real GDS station had a large backlit digitizing table, so the same object can play that part.

**Camera.** Flat, meaning top-down plan or front elevation, or isometric, always orthographic. Framing changes are pans and zooms inside a view. A change of view is a dissolve or a match cut. Perspective appears once: shot 1.1, the dive out of the chip.

**Look-dev cues from real Rubylith tables:**
1. **High-contrast backlight.** Uncut film reads as deep, translucent ruby. Peeled channels blow out to crisp white. That contrast explains the mask with no narration.
2. **Oversized table.** A dimension line across it reads "4 m". The real cutters climbed onto the tables. People are not shown; the scale says it.
3. **Colour arc:**
   - **Act 1:** cold obsidian silicon, violet and teal reflections, cyan CAD wireframes.
   - **Acts 2–3:** warm tungsten, pale blue grid paper, coloured pencils, glowing ruby film, brushed aluminium rails, darkroom amber.
   - **Act 4:** the warm table meets the green glow of the storage-tube screen.
   - **Act 5:** the room goes dark, and the lit tower rises from the table.

**Real logos and media.**
- Logos: Fairchild (1958), Intel (1971, on the 4004 package), Calma (the GDS station), Google (AlphaChip). The opening chip is an Nvidia B200.
- The 4004 layout in Act 4 is the real layout plot, used as a texture.
- Reference images: the pasted plan mentions a Rubylith light-table photo and the 4004 layout, but neither came through. Put them in `docs/first-chip-by-hand/refs/`.

### Assets (~12 models, reused across acts)
1. **Light table:** on and off, tilts upright, and doubles as the digitizing table.
2. **Modern die:** an instanced transistor array for the dive in shot 1.1.
3. **Three computers:**
   - a modern workstation
   - a 1990s tower
   - a 1970s minicomputer, the Nova 1200, reused in Act 4 with a case that turns transparent to show rows of chips
   
   All three come back as ladder rungs in Act 5.
4. **Drafting set:** a grid-paper sheet, pencils that move on their own, and 3–5 coloured layer sheets.
5. **Rubylith rig:** the film is a clear base with a peelable red top, and its strips curl. It is cut by a coordinatograph gantry on X/Y rails with a blade.
6. **Reduction camera:** bellows on rails, plus a glass plate.
7. **Step-and-repeat camera:** plus the glass master plate.
8. **Wafer:** with resist, UV exposure and etch states.
9. **1971 set:**
   - the 4004 in its white-and-gold ceramic package
   - the Calma cursor on a gantry
   - the 11-inch storage-tube screen
10. **Pattern generator:** with a tape reel.
11. **Phone:** its glass back can turn transparent.
12. **Small props:** a hair, a pencil, and an abstract AI lattice.

---

## 3. Beat by beat

Times are estimates at ~165 wpm plus the written pauses. Re-time to the voice once it is recorded. `[OK]` marks a fact checked on 2026-12-18 (see section 4).

### Act 1: The paradox (0:00–0:47)

| Time | View | Visual | Narration | Audio |
|---|---|---|---|---|
| 0:00–0:14 | **Perspective** (the one dive) | **1.1 Infinite zoom-out.** It starts inside a dense city of copper interconnects and transistors. It pulls back exponentially: transistors blur into logic blocks, then into a die lying on the dark glass of the light table, which is off. The view settles into iso. A counter ticks up to **208,000,000,000**. The B200 marking is on the package. | "Inside a modern AI chip, there are over two hundred billion transistors `[OK]`. Nobody draws that by hand. You couldn't: place one transistor every second, and it takes over six thousand years." | A sub-bass rumble builds as the zoom accelerates. Digital ticks match the counter. Hard stop to silence on "six thousand years." |
| 0:14–0:28 | Iso | **1.2 The software link.** The die sits in a modern workstation, shown as an iso cutaway. Its screen shows the layout of the next chip, in cyan wireframe. Light dots run from the chip to the screen. A year tag reads "2024". | "So we use design software to lay out every wire and switch. And that software runs on powerful computers… built out of chips. Chips designed by earlier software… running on earlier chips." | A clean 110 BPM pulse, with a soft whoosh at each link. |
| 0:28–0:47 | Iso, pan left | **1.3 The regress and the hard stop.** The camera pans left along the table's edge past older, boxier computers: the 1990s tower ("1995"), then the 1970s minicomputer ("1971"). Each one's screen shows the chip inside the next. The row ends at an empty stretch of dark table. Silence. The table lights up. A red sheet drops flat onto it, and a scalpel blade slides in from the edge on its own. | "Follow that chain backward long enough, and you hit a wall. At the very beginning, there are no computers made of chips to design the first chips. So how does anyone bootstrap the digital age from zero? With a piece of red plastic… and a knife." | Clicks descending in pitch at each computer. Abrupt silence (**music drop 1**, ~0:40). The *thwack* of film on glass, then the metallic *snick* of a fresh blade. |

### Act 2: The impossible scale (0:47–1:22)

| Time | View | Visual | Narration | Audio |
|---|---|---|---|---|
| 0:47–1:02 | Flat, top-down | **2.1 Scale.** A single hair lies on the lit glass. An orthographic zoom goes in to macro. Next to the hair, early IC traces glow into view and fit inside its width. Readouts: hair "70 µm", trace "10 µm". | "To see why that's so hard, look at the scale. Even the earliest microchips pack transistors and metal pathways narrower than a human hair. You're wiring a miniature city onto a speck of silicon smaller than your fingernail." | A tense marimba motif enters. A soft air-drop as the hair lands. |
| 1:02–1:22 | Flat, front elevation | **2.2 The failed attempt.** A graphite pencil tip lowers toward the chip. At this scale it is a jagged boulder that dwarfs the whole chip. The chip fades out, leaving a black void. | "You have no CAD software. No laser printer. No ruler with markings that small. Even the sharpest pencil tip on Earth looks like a boulder next to a transistor. You physically cannot draw a chip at real size. So the engineers do the only thing they can: they flip the problem upside down." | A gritty stone-scrape as the tip grazes the frame. The music pauses on a suspended chord. |

### Act 3: The trick: work giant, then shrink (1:22–3:21)

| Time | View | Visual | Narration | Audio |
|---|---|---|---|---|
| 1:22–1:47 | Flat top-down, then a dissolve to iso | **3.1 The giant grid.** Pale-blue grid paper unrolls across the whole table. Readouts "×50 … ×200 … ×500". Coloured pencils glide on their own, drawing rectilinear blocks: blue for metal, red for diffusion, green for gates. A dissolve to iso: the drawing separates into translucent layers that lift in order into an exploded stack, with nothing passing through anything else. | "If you can't draw small, draw huge. Engineers map out early chips on giant sheets of grid paper at fifty, two hundred, even five hundred times their real size `[OK]`. A chip isn't one flat picture. It's a stack of layers, each drawn in its own color: one for the silicon pathways, one for the holes through the insulating glass, one for the metal wires on top." | A warm, methodical rhythm: a ticking compass and paper rustle. Pencil scratches synced to each line. |
| 1:47–2:20 | Flat elevation (cutaway), then flat top-down | **3.2 Rubylith and the coordinatograph.** A match cut from one layer onto Rubylith on the lit table. A 3-second side cutaway shows the clear polyester base and the thin red film on top. A dimension line "4 m" runs across the table. A coordinatograph gantry slides along its X/Y rails. Its blade scores a crisp rectangle, a corner lifts by itself, and a long red ribbon curls away. White light bursts through the channel. | "Once the drawing is checked, every layer has to become a physical stencil. For that, they use Rubylith: a clear plastic sheet coated with a peelable layer of deep red film. The sheets are so big that the cutters climb onto the light tables to reach the middle `[OK]`. Guided by a precision sliding arm called a coordinatograph, a blade traces every shape, slicing only through the red top layer, never the clear backing. Then, piece by piece, the red film peels away." | The tactile peak of the video: heavy sliding bearings, a crisp *ziiip* of the scoring blade, an adhesive *peel*, the hum of the table's tubes. **Music drop 2** on the first peel (~2:15). |
| 2:20–2:43 | Flat, side elevation | **3.3 The first shrink.** The light table tilts upright (the object moves, the camera does not) and becomes the backlit wall at one end of the optical bench. A bellows reduction camera sits on steel rails in front of it. Light passes only through the clear cut-outs, converges through the lens, and lands on a small glass plate. Readout "×500 → ×10". | "Why red? Because the photographic film in the next step is blind to red light. To the camera, red is pure black, and peeled plastic is pure white. Stand that giant red stencil in front of a reduction camera, open the shutter, and optics do what no hand can: they shrink the wall-sized drawing onto a small plate of glass." | A shutter *clunk*, then a shimmering harmonic swell as the light converges. |
| 2:43–3:21 | Iso, then flat top-down on the plate, then iso | **3.4 Step-and-repeat to silicon.** The small plate slides into a step-and-repeat camera, with the Fairchild logo and the tag "1958". Readout "×10 → ×1". Flash, step, flash, step: a checkerboard of identical dies fills a glass master plate. The tag changes to "1961" as the machine speeds up on its own. A dissolve to iso: the master hovers over a wafer with resist. A UV flash, an etch, and the chip pattern gleams on the wafer. | "That small plate holds one chip, and it's still ten times too big. To make hundreds at once, you need copies at real size. In 1958 at Fairchild Semiconductor, Robert Noyce and Jay Last rig up a step-and-repeat camera `[OK]`: it shrinks that one pattern the last ten times and stamps it across a glass master plate, over and over, in a grid. By 1961, dedicated photo-repeaters automate the march across the glass. Shine ultraviolet light through the finished mask onto a light-sensitive silicon wafer, etch away the exposed areas, repeat for every layer, and a hand-cut sheet of red plastic turns into working silicon." | A rhythmic *click-flash, click-flash*. A UV hum and a short liquid hiss on the etch, resolving into a crystalline chime. |

### Act 4: The loop closes (3:21–4:28)

| Time | View | Visual | Narration | Audio |
|---|---|---|---|---|
| 3:21–3:35 | Flat top-down | **4.1 The bottleneck.** Back on the flat table, now lit. The 4004-era layout fills it, rectangles multiplying. A readout ticks "12 → 2,300". A pan across the clutter. The blade slips: one cut runs past its line, and a red flaw flashes. | "For early chips with a dozen transistors, a knife and red film work. But chips keep doubling in complexity. One slip of the blade can ruin weeks of work." | The tempo tightens, with anxious ticking percussion and a sharp scrape on the slip. |
| 3:35–4:08 | Flat top-down, then a dissolve to iso | **4.2 1971: the handover.** The tag reads "1971", with the Intel logo. The last pieces of the 4004's red film peel away, and the knife lifts and parks at the table's edge. The red sheet slides off. The pencil drawing slides on, and a Calma cursor (Calma logo) on its gantry traces the same shapes. A dissolve to iso: beside the table, the green storage-tube screen draws each shape as it is traced. The 1970s minicomputer from Act 1 turns transparent, showing rows of chips pulsing with light. The 4004 lies finished in its package. | "It's 1971, and the two worlds meet at Intel. The 4004, the first commercial microprocessor, packs two thousand three hundred transistors, and its layers are still cut by hand in Rubylith `[OK]`. Then, late that same year, a new machine rolls through Intel's doors: Calma's first GDS chip-layout system `[OK]`. Instead of a knife, a cursor traces the pencil drawing on a digitizing table, and the software writes the mask instructions itself. And what powers that system? A minicomputer built from integrated circuits `[OK]`." | Blade-and-peel foley stops when the knife parks. A CRT power-up whine and a beep as each shape lands. A warm chord change when the case turns transparent. |
| 4:08–4:28 | Iso | **4.3 The ring closes.** On the table, the parts form one ring, with light dots running round it: a hand-cut chip goes into the minicomputer, the minicomputer writes a tape, the tape feeds a pattern generator that flashes a glass mask directly with no knife or film, and a denser chip comes out and goes into the next computer. The parked knife and red sheet dim into shadow. | "And that closes the bootstrap loop. Chips made by hand build computers made of chips, and those computers now design the next generation of chips. The knife doesn't vanish overnight; Rubylith hangs on for years. But the paradox is solved. The ladder stands on its own." | The table hum fades out, replaced by a clean ascending arpeggio. |

### Act 5: The ladder and the payoff (4:28–5:20)

| Time | View | Visual | Narration | Audio |
|---|---|---|---|---|
| 4:28–4:52 | Flat front elevation, pan up | **5.1 The ladder.** A tower rises from the table, one rung per generation, each with a year tag: the red sheet, the 4004, the 1970s minicomputer, the 1990s tower, the modern workstation, and then the B200. At the top, the AI lattice places floorplan blocks on its own, with the Google logo. The view pans up as the tower grows, faster each rung. | "From here, every generation stands on the shoulders of the last. The chips of the seventies run the CAD tools that lay out the processors of the eighties. Those processors run the simulators behind the million-transistor chips of the nineties. Today the loop has spun so far that AI systems like Google's AlphaChip `[OK]` place parts of the floorplan for the very chips that train the next AI." | A rising score. Each rung triggers a chime a step up the scale, speeding up without getting chaotic. |
| 4:52–5:20 | Flat, a fast pan down, then top-down | **5.2 Full circle.** The camera pans fast back down the whole tower; it travels, with no cut. It lands on the table: a phone lying face-down, its glass back turning transparent to reveal the processor. Beside it on the glass lie a single peeled strip of red film and the knife. Hold 2 seconds, then cut to black. | "Two hundred billion transistors, arranged by software that runs on silicon, designed by algorithms that run on silicon. It feels like magic out of nowhere. But trace the family tree of the chip in your pocket all the way back to the root, and everything sits on a drafting table, a sheet of red film, and a steady hand with a knife." | The score strips back to one warm note (**music drop 3**, ~5:15). A faint, crisp *snick* of the blade before the black. |

---

## 4. Fact gate (checked 2026-12-18)

| Fact | Result | Source |
|---|---|---|
| A modern AI chip has over 200 billion transistors | **OK.** The B200 has 208B on two dies of 104B each, presented as one GPU | AnandTech, IEEE Spectrum, Nvidia |
| Over six thousand years at one transistor a second | **OK.** 208e9 s ≈ 6,600 years | arithmetic |
| Drawn at 50 to 500 times real size | **OK** as a range. No 4004-specific scale was found, so the script never names one | Asianometry "History of the Semiconductor Photomask" |
| Cutters climb onto the tables | **OK.** "Cutters … climbed all over the tables. Fresh socks were considered essential." | Asianometry transcript |
| Red film reads as black to the next film | **OK.** Rubylith blocks the light the photo film is sensitive to | Wikipedia Rubylith, CHM |
| The shrink happens twice (500× art → 10× plate → step-and-repeat to 1×) | **OK** | Asianometry transcript |
| Noyce and Last build a step-and-repeat camera at Fairchild in 1958; photo-repeaters by 1961 | **OK** | CHM Silicon Engine; David Mann history (summary sources) |
| The 4004's layers were cut by hand in Rubylith | **OK.** Shima helped check the 4004 layout and its Rubylith artwork; Intel's first microprocessor layouts were cut by hand | IEEE Spectrum Chip Hall of Fame, Wikipedia Rubylith, Technologizer |
| The 4004 has 2,300 transistors and is the first commercial microprocessor | **OK.** "Commercial" matters: the F-14's CADC was military | Wikipedia Intel 4004 |
| Calma's first GDS ships to Intel late in 1971 | **OK** | EE Journal EDA history part 2, Wikipedia Calma |
| GDS input was a digitizer; display an 11-inch Tektronix storage tube; computer a Data General Nova 1200 | **OK** (from secondary accounts) | Wikipedia Calma, shapr3d history of CAD |
| The Nova is built from integrated circuits | **OK.** It used MSI TTL chips (Nova released in 1969) | Wikipedia Data General Nova |
| AlphaChip places parts of the floorplan for Google's TPUs | **OK** as worded: TPU v5e, v5p and Trillium, a growing share of blocks. Google's claims are disputed, so never say "designs the chip" | DeepMind blog, Tom's Hardware |
| Fairchild CAD on an IBM machine in 1967 | **Dropped** from the script | — |

## 5. Audio and pacing (kept as pasted, re-timed)

- **Voiceover:** conversational authority, never lecture-hall dry. Slow down on the tactile verbs ("slicing only through the red top layer… the red film peels away"). Speed up slightly up the ladder in Act 5.
- **Foley first:** in Acts 2 and 3, push the physical sounds forward in the mix: paper, rails, the blade, the peel, the shutter. Renders with no people feel real when the textures sound heavy.
- **Music:** drop the score completely at three points:
  - the paradox wall (~0:40)
  - the first Rubylith peel (~2:15)
  - the final line (~5:15)

Sources: [Asianometry, History of the Semiconductor Photomask](https://www.youtube.com/results?search_query=asianometry+history+of+the+semiconductor+photomask) · [CHM Rubylith operators](https://www.computerhistory.org/revolution/digital-logic/12/287) · [Wikipedia Rubylith](https://en.wikipedia.org/wiki/Rubylith) · [Wikipedia Calma](https://en.wikipedia.org/wiki/Calma) · [EE Journal EDA history part 2](https://eejournal.com/article/a-brief-and-personal-history-of-eda-part-2-calma-applicon-computervision-and-the-cad-era) · [shapr3d: Calma](https://www.shapr3d.com/history-of-cad/calma) · [Wikipedia Data General Nova](https://en.wikipedia.org/wiki/Data_General_Nova) · [IEEE Spectrum Chip Hall of Fame: 4004](https://spectrum.ieee.org/chip-hall-of-fame-intel-4004-microprocessor) · [Technologizer on the 4004](https://www.technologizer.com/2011/11/15/intel-4004/5/) · [AnandTech Blackwell](https://www3.anandtech.com/show/21310/nvidia-blackwell-architecture-and-b200b100-accelerators-announced-going-bigger-with-smaller-data) · [DeepMind AlphaChip](https://deepmind.google/discover/blog/how-alphachip-transformed-computer-chip-design) · [Calma GDS II Product Specification](https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/calma/GDS_II_Product_Specification_Apr79.pdf)
