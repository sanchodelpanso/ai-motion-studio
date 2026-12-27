# Chapter 2, "The machine, whole" (0:26–1:58): staging plan

**As built (v2, 2026-12-22).** v1 below was read by four reviewers before anything was drawn; where the two differ, this section
and the code (`scripts/transformers-apart/stage/parts.js`, `scenes/ch1.js`, `scenes/ch2.js`) are right.

- **The machine is the subject, bigger and centred**: columns 128 px apart, casing x 310–1610, y 164–832, layer 1 at the bottom.
  The scoreboard and its wire are not drawn in S02–S03. The whole set (machine + scoreboard + switches, camera z 0.93) is the
  hook's view and the view S04 ends on.
- **One "list" object** (`strip`: ten shaded cells): the number columns fold into strips that rest over their tokens; the same
  ten strips enter layer 1, sit in its attention band, then its MLP band, climb all 32 layers (cells change shade, a `+` per
  layer, a layer counter at the left) and come out on top; grey copies of the starting strips stay underneath to compare.
  In S04 the last strip (yellow ring) rides the wire onto the scoreboard and stays there while the tokens are counted.
- **Attention arcs** run earlier → later only, with arrowheads; the first token receives nothing.
- **Scoreboard close-up** (camera z 1.7) from "compares" to "written": a comb of equal bars fills while the counter runs to
  `128,256 tokens`, a sweep gives each bar its own height, Paris rises to 98% (runners-up `\n 0.2%`, `, 0.1%`, `the 0.1%`
  under the chart: the real ones), the yellow Paris box flies to the sentence as the eleventh token, the machine grows an
  eleventh column and the second trip ends on `,` 90%.
- **Switches**: three, one under another below the scoreboard, in the machine's own order from the bottom: position,
  attention, MLP. They arrive on "removing", with the place dials over the tokens wired to the position switch. The hook
  shows only the middle one, unnamed.
- **S02 extras**: Llama 3 card with the Meta logo, `April 2024`, a download bar `16 GB`; ChatGPT and Gemini cards each
  holding the same small stack with one shared pulse; the camera pushes into the casing to a wall of numbers, the counter
  `8,030,261,248`, and a search field that finds `0` for `grammar` and for `Paris`.
- **Yellow is on or off**: a part that steps out is filled yellow, never outlined yellow on blue (reads olive).

**Frame review (2026-12-22, four reviewers on strips of 0:00–1:58), what changed:**

- Hook: the machine is on screen at full size from the first frame and powers up in blue (yellow is kept for the thing to
  watch); the switch has a lead into the casing and the switched-off bands go dark with a red edge; "Paris 98%" stays,
  greyed, while the red broken answer is typed under it, and comes back when the switch does; three parts are named, each
  on the thing itself (tokens, 32 layers, scores). Attention and MLP are first named in S03, inside an opened layer.
- S02: the Llama 3 plate sits over the casing (not on it), with the date and the download beside it; the count lands on
  "billion" and moves to the corner; the two searches are two rows of one panel and both results stay; the lists keep
  running and a counter climbs to 4,096; on "from here on" each list is squeezed into its strip before the camera leaves.
- S03: a ripple on "every layer"; layers squeezed above the opened one are plain slabs; `layer 1` is tagged; the climbing
  lists are bigger, with a yellow `+` per layer and a `layer N` tag; the grey originals are lifted beside what comes out.
- S04: the last list grows and its leader runs outside the casing; on the scoreboard the list is held against a stream of
  token names while the counter runs; `new line 0.2%` instead of `\n`; the comma is drawn big and is written after
  Paris; the second trip is timed on "goes through all thirty-two layers again … next token"; places are numbered badges
  (1–10) on a rail to the position switch, not dials.
- Not taken: ChatGPT and Gemini cards still arrive together on "same" (on their own names Gemini would get under 2 s);
  the model's start-of-text token is left out of the ten (a simplification); no label on the hook's switch.

---

# v1 (superseded where it differs)

Scenes S02 `eight-billion-numbers` (40.0 s), S03 `thirty-two-layers` (24.0 s), S04 `one-token-out` (28.2 s).
Look A, "Schematic screens": dark navy field with a faint grid, blue machine, yellow = the one thing to watch,
red = a fault, small dark or yellow tags with mono text for numbers and term names. One 1920 × 1080 canvas, flat, front-on.

## The machine (the one diagram of the whole video)

The narration says "the top" and "halfway up", so the machine stands upright. The hook pilot drew it lying sideways;
the hook is restaged to this layout.

| Thing | Where (x, y in px) | What a viewer sees |
|---|---|---|
| Token row | y 900–948, ten slots 92 px apart from x 492 | The sentence, a word in each slot, mono 27 px. Read left to right. |
| Place strip | y 846–886, a small dial above each slot | Ten dials, each needle turned a little further than the one before. |
| Casing | x 476–1420, y 84–832 | A tall rounded frame holding 32 thin layers, layer 1 at the bottom, layer 32 at the top. |
| A layer | 22.6 px tall, full casing width | Lower half: the attention band, a dot per token joined by one line. Upper half: the MLP band, a separate small block per token. |
| Open layer | one layer grows to 400 px, the other 31 squeeze to thin strips | The same layer, large: columns stay over their words. |
| Scoreboard | x 1540–1880, y 84–480 | A panel with a bar chart and, under it, the token the model writes. A wire runs from above the last column to it. |
| Controls | x 60–420, left of the casing | Switches with part names. In this chapter they appear only at the end of S04. |

Columns never move sideways, so a token's word is always directly under its column.

## S02 `eight-billion-numbers` (0:25.9–1:05.9)

Words on the scene's clock: Llama 1.0 · Meta 2.4 · April 3.5 · same 7.7 · ChatGPT 9.3 · Gemini 10.3 · eight 12.3 ·
grammar 14.9 · Paris 17.5 · cut 21.0 · tokens 22.3 · Eiffel 25.4 · three 26.4 · ten 28.4 · swapped 30.8 ·
4,096 32.0 · description 35.0 · lists 38.9.

| Time | Said | The one thing shown | Enters / moves | Leaves |
|---|---|---|---|---|
| 0.0–6.5 | "The AI is Llama 3, which Meta releases in April 2024 for anyone to download" | The machine has a name and a maker | Machine whole and idle, centre. On "Llama" a white card lands left of the casing: the real Meta logo, "Llama 3" in heavy type. On "April" a tag under it: `April 2024`. | The hook's switch and part names are already gone. |
| 6.8–11.0 | "built from the same handful of parts as ChatGPT and Gemini" | Other AIs are the same stack | On "same" two more white cards land under the Llama card: the OpenAI mark with "ChatGPT", the Google logo with "Gemini". Each of the three cards carries the same small drawing: a short stack of two-band layers. On "ChatGPT" and "Gemini" its card's stack lights. | — |
| 11.0–13.9 | "All of it is eight billion numbers." | The whole machine is a file of numbers | The three cards slide off left (0.5 s). The camera pushes into the middle of the casing (z 1 → 5 over 1.6 s). The layers' blocks resolve into a wall of small mono numbers (0.0124, −0.0071 …) filling the frame. A large counter rolls up, centre: `8,030,261,248`. | Cards. |
| 14.4–18.3 | "There are no grammar rules in there and no list of facts about Paris." | You can search it and find no words | The wall drifts slowly upward. A search field sits over it, upper centre. It types `grammar` → the wall flickers through, a tag beside the field reads `0 found`. On "facts" it retypes `Paris` → `0 found`. The counter shrinks to a small tag at top right at 14.2. | — |
| 18.4–22.9 | "Before the model sees our sentence, the sentence is cut into pieces called tokens." | The sentence is cut up | Search field fades (0.4 s). The camera pulls back out and travels down to the token row (ends z 1.9, centred on the row, x 952, y 960). The sentence is there as one strip, words over their slots. On "cut" seven short vertical cuts flash between the words and the strip becomes eight chips with gaps. | Wall of numbers, counter tag (gone by 19.6). |
| 23.5–29.3 | "Most words are one token, but Eiffel is split into three, so our eight words become ten tokens." | Eiffel is three pieces; the count is ten | On "Eiffel" the wide Eiffel chip turns yellow; on "split" it breaks into ` E` · `iff` · `el`, a yellow bracket under the three. On "ten" small index numbers 1–10 tick on above the chips, left to right, 0.08 s apart. | Bracket and yellow fade at 29.0. |
| 29.8–36.4 | "Then each token is swapped for a list of 4,096 numbers, which is the model's own description of that piece" | A token becomes a long list of numbers | On "swapped" a column of small numbers unrolls downward from every chip (0.9 s, left to right 0.05 s apart), 15 rows shown, then `⋮`. The camera eases down 110 px to hold chips and lists. On "4,096" a yellow dimension line runs down beside the first list with the tag `4,096`. On "description" the `iff` list and the `el` list brighten one after the other, so two tokens visibly hold different numbers. | Index numbers 1–10 fade at 30.0. |
| 36.6–40.0 | "and from here on the model works only with those lists" | The lists are what goes in | The lists roll back up into their chips (0.8 s). Each chip keeps its word, dimmer, and gains a fine tick texture and a brighter edge: it is now a list. The camera starts pulling back toward the whole machine (z 1.9 → 1.45 by the scene's end, continuing in S03). | Dimension line and tag at 36.4. |

End state: ten list-chips with their words, the machine above them, idle. Nothing else on screen.

## S03 `thirty-two-layers` (1:05.9–1:29.9)

Words: thirty-two 1.9 · same 4.6 · two 5.0 · attention 6.7 · exchange 8.3 · MLP 11.0 · alone 13.5 · adds 15.1 ·
next 17.6 · top 19.3 · rewritten 21.6 · thirty-two (2nd) 22.3.

| Time | Said | The one thing shown | Enters / moves | Leaves |
|---|---|---|---|---|
| 0.0–3.2 | "The ten lists now pass through thirty-two layers" | There are 32 layers | The camera finishes pulling back to the whole machine (z 1 by 1.6). On "thirty-two" a yellow dimension line runs up the casing's left side, bottom to top (0.7 s), with the tag `32 layers`. A faint glow rises from the ten chips into layer 1. | — |
| 3.4–5.6 | "and every layer has the same two parts" | One layer, opened | On "same" layer 1 opens: it grows to 400 px tall while the 31 above squeeze into thin strips at the top of the casing (0.9 s). Inside it: ten columns over their words; lower band and upper band, both dim blue. | Dimension line and `32 layers` tag at 3.3. |
| 6.2–9.6 | "First comes attention, where the tokens exchange information" | In attention, tokens are linked to each other | On "attention" the lower band's edge turns yellow and the tag `attention` sits at its left end, outside the casing. On "exchange" curved lines draw between the columns (each to two or three others), and bright dots travel along them from column to column, continuously. | — |
| 9.7–14.0 | "and then a block called the MLP, where each token is worked on alone" | In the MLP, each token has its own block, no links | The attention band dims (lines stay, faint; dots stop). On "MLP" the upper band's edge turns yellow, tag `MLP` at its left end. Ten separate blocks, one per column. A bright dash runs up through each block, one column after another; nothing crosses between columns. | Attention's yellow edge at 9.7. |
| 14.2–18.2 | "Each layer adds a little to every list and hands them on to the next" | Every layer does the same small step | Layer 1 closes (0.8 s), tags `attention` and `MLP` fade. A pulse starts up the layers. As it passes a layer, a small `+` flashes on each of the ten columns of that layer. A counter tag rides at the casing's left edge, level with the pulse: `1`, `2`, `3` … | Both yellow edges at 14.2. |
| 18.4–24.0 | "so what comes out of the top is the same ten lists, rewritten thirty-two times" | Ten lists come out, 32 steps later | The pulse reaches the top on "rewritten" (21.6); the counter reads `32` and holds. Ten short list bars rise out of the casing's top edge, one over each column, bright. | Counter tag at 23.6. |

End state: machine lit, ten list bars standing on its top edge.

## S04 `one-token-out` (1:29.9–1:58.1)

Words: last 1.5 · "of" 4.5 · compares 5.7 · 128,256 8.7–10.9 · score 13.5 · Paris 14.3 · ninety-eight 15.0 ·
written 16.8 · sentence 18.4 · again 22.4 · everything 24.8 · removing 27.0.

| Time | Said | The one thing shown | Enters / moves | Leaves |
|---|---|---|---|---|
| 0.0–4.9 | "At the top, only the last list matters, the list for the word 'of'." | Only the last column's list is used | On "last" nine of the ten list bars dim to grey; the tenth turns yellow. On "of" the `of` chip at the bottom of the same column turns yellow too, and a thin yellow line briefly joins them down the column (0.8 s). | — |
| 5.2–13.9 | "The model compares it with every token it knows, all 128,256 of them, and gives each one a score." | One list in, a score for every token out | On "compares" the yellow list bar travels along the wire into the scoreboard panel (0.8 s). The nine grey bars fade. The panel fills left to right with a field of very thin low bars (2.4 s). A counter tag on the panel rolls to `128,256` as the voice says the number. | Nine grey list bars at 6.5. |
| 14.3–17.5 | "Paris gets ninety-eight percent, so Paris is written down." | One score wins | On "Paris" one bar rises far above the field (1.0 s); a big `98%` stands over it and the panel's line under the chart types `Paris` in yellow. On "written" a yellow chip `Paris` leaves the panel and lands as an eleventh chip at the right end of the token row; the casing grows one column wider to take it (0.6 s). | — |
| 17.9–23.9 | "Then the whole sentence, with Paris on the end, goes through all thirty-two layers again for the next token." | The loop | The scoreboard's bars drop to nothing (0.5 s). On "goes" a pulse runs up all 32 layers, eleven columns wide (2.3 s). A new field fills, one bar rises, and the panel's line reads `Paris,` with the comma yellow. | `98%` at 18.0. |
| 24.3–28.2 | "That is everything this machine does, so now we start removing things." | The machine has switches | The eleventh chip and column retract (0.6 s) and the scoreboard clears. On "removing" a column of three switches lands left of the casing, each with a small drawing of its part and its name: `position`, `attention`, `MLP`. All three show ON. | Eleventh chip, panel text. |

End state: the machine, ten tokens, idle; three switches at the left, all ON. S05 starts here and flips `attention`.

## Camera, transitions, motion

- One camera, never cut. S02 push-in and pull-out are travels over ~1.6 s; S02 → S03 and S03 → S04 are continuous (no dissolve, the same drawing carries over).
- S01 → S02: the hook ends on the whole machine; its switch and part names fade in the hook's last 0.6 s.
- A slow drift (a few px) whenever nothing else moves, so no frame repeats.
- Sizes on screen: token words 27 px at z 1, 51 px at z 1.9; tags 26 px; the counter 120 px; list numbers 15 px × 1.9 = 28 px.

## Open points

- The exact parameter count shown: 8,030,261,248.
- The wall of numbers and the lists show plausible values, not the file's real ones.
- The second pass in S04 writes "," (the real next token), not "France".
