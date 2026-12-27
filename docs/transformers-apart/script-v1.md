# I Took an AI Apart, One Piece at a Time (script v1, 2026-12-22)

The creator approved the angle and the nine beats on 2026-12-22 (pitch: summary.md). This draft is written inside those beats. **Board: `transformers-apart`**, built by `scripts/transformers-apart-board.mjs`, which reads the scenes from this file (imported 2026-12-22; **voiced the same day: 8:22**, the hook and promise done by 0:26, median pace 4.06 syllables a second, one rushed clip re-taken (S07 p0701), 24 noisy clips cleaned). Re-running the board script re-imports with estimated times: after this, change narration by PATCH and voice only the changed clips.

**How to read the scenes**
- Each `say` is one narration part, under 300 characters, in the present tense, holding names as they are read.
- Each `see` line names the part it belongs to and the word the event lands on. It says what happens and what must be readable, not how it is drawn.
- On-screen text is limited to the model's real output, numbers, token text and term names.
- Every output and percentage is real: Llama 3 8B on this Mac (results.md, scripts/transformers-apart/).

**The running example:** one sentence from the first second to the last: *The Eiffel Tower is in the city of*. Eight words, ten tokens (Eiffel is three: " E", "iff", "el").

**The one diagram ("the machine"):** it is on screen in every scene and every cut is made on it.
- Left: the ten tokens in a row.
- Middle: 32 layers, each with two bands: attention and MLP.
- Right: the scoreboard (the model's top guesses as bars with percentages) and the answer line (what the model writes).
- A part that is switched off turns grey with a switch mark, and the answer line retypes the real output. Red is not used for a switched-off part.
- Views are flat, front-on. The camera only pans and zooms on the machine.

**Look:** not chosen. Suggested: the AI music video's dark instrument screens on cream paper.

**Runtime:** 1,446 words, **8:22 as voiced** (the voice runs near 174 words a minute, faster than the 155 this draft was estimated at). No holds on the broken answers yet: a pause part added later renumbers the clips after it in that scene. The heading times below are the voiced ones.

---

## Hook (0:00–0:26)

### S01 `one-part-out` · The same eight words, one part missing
- say 1: This is a real AI, running on our own computer. We give it eight words, "The Eiffel Tower is in the city of", and it answers Paris, ninety-eight percent sure.
- say 2: Now we switch off one part inside it and give it the same eight words, and it answers "the, the, to the".
- say 3: So we take this AI apart, one part at a time, and the way it breaks each time shows what that part is for.
- see 1 · "eight": The sentence is typed on the answer line. The machine lights up left to right.
- see 1 · "Paris": "Paris" is typed after the sentence. The scoreboard shows one tall bar: Paris 98%.
- see 2 · "switch": Inside the machine, one band in every layer turns grey, all 32 at once.
- see 2 · "answers": The answer line clears and retypes: "the. The to the. The to". The Paris bar is gone.
- see 3 · "apart": The machine's parts lift out in a row, one after another (tokens, the place stamp, attention, MLP, the layers, the scoreboard), and settle back.
- on screen: the sentence · Paris 98% · the. The to the. The to

## The machine, whole (0:26–1:58)

### S02 `eight-billion-numbers` · What is in the file
- say 1: The AI is Llama 3, which Meta releases in April 2024 for anyone to download, and it's built from the same handful of parts as ChatGPT and Gemini.
- say 2: All of it is eight billion numbers. There are no grammar rules in there and no list of facts about Paris.
- say 3: Before the model sees our sentence, the sentence is cut into pieces called tokens. Most words are one token, but Eiffel is split into three, so our eight words become ten tokens.
- say 4: Then each token is swapped for a list of 4,096 numbers, which is the model's own description of that piece, and from here on the model works only with those lists.
- see 1 · "Llama": The Meta logo and the name Llama 3, with its release date. The ChatGPT and Gemini logos sit small beside the same machine outline.
- see 2 · "eight": A counter rolls to 8,030,000,000. A zoom into the model: a wall of real weights, a few readable (0.0124, −0.0071).
- see 3 · "cut": The sentence splits into ten token chips. "Eiffel" breaks into " E" · "iff" · "el" under one bracket.
- see 4 · "4,096": Under each chip a tall column of numbers unrolls. The chips' text fades and the columns stay.
- on screen: Meta Llama 3 · 8,030,000,000 · the ten tokens · 4,096

### S03 `thirty-two-layers` · Two parts, thirty-two times
- say 1: The ten lists now pass through thirty-two layers, and every layer has the same two parts. First comes attention, where the tokens exchange information, and then a block called the MLP, where each token is worked on alone.
- say 2: Each layer adds a little to every list and hands them on to the next, so what comes out of the top is the same ten lists, rewritten thirty-two times.
- see 1 · "thirty-two": The ten columns enter the first layer. The camera pulls back until all 32 layers are in frame.
- see 1 · "attention": In one layer, thin lines run between the columns in the attention band.
- see 1 · "alone": In the MLP band below it, each column passes through its own small block with no lines between them.
- see 2 · "adds": A pulse runs up the layers. At each layer a small "+" lands on every column.
- on screen: 32 layers · attention · MLP

### S04 `one-token-out` · One trip, one token
- say 1: At the top, only the last list matters, the list for the word "of". The model compares it with every token it knows, all 128,256 of them, and gives each one a score.
- say 2: Paris gets ninety-eight percent, so Paris is written down. Then the whole sentence, with Paris on the end, goes through all thirty-two layers again for the next token.
- say 3: That is everything this machine does, so now we start removing things.
- see 3 · "removing": A small switch appears beside every part of the machine, all of them on.
- see 1 · "last": The last column lifts out of the top layer. The other nine dim.
- see 1 · "128,256": The scoreboard fills with a long field of tiny bars. A counter reads 128,256.
- see 2 · "Paris": One bar stands far above the field: Paris 98%. The runners-up show under 1% each.
- see 2 · "again": "Paris" joins the token row as an eleventh chip and the pulse runs up the layers a second time. ", France" follows.
- on screen: 128,256 · Paris 98%

## Cut 1: attention (1:58–3:15)

### S05 `attention-off` · Every token alone
- say 1: We start with the part from the opening, which is called attention. In all thirty-two layers we switch it off, and we leave everything else running.
- say 2: The answer is "the, the, to the" again, and here is the strange part: any sentence that ends in the word "of" now gets exactly this answer.
- say 3: That's because without attention every token is alone. The last token is "of", and it has no way to find out that a tower is mentioned five tokens earlier, so the model is finishing a sentence that is only the word "of".
- see 1 · "off": The attention band turns grey in all 32 layers. The lines between the columns vanish.
- see 2 · "answer": The answer line retypes "the. The to the. The to".
- see 2 · "any": Two other sentences ending in "of" run through beside it ("A cup of", "The capital of") and get the same output.
- see 3 · "alone": Nine columns dim. Only the "of" column climbs the layers, with nothing reaching it from the side.
- on screen: the. The to the. The to (three times)

### S06 `looking-back` · What attention does
- say 1: So here is what attention does when it's on. In every layer, each token looks back over the tokens before it and scores how useful each one is to it right now, and then it copies in a blend of their lists, weighted by those scores.
- say 2: It only ever looks back, never ahead, because while the model is writing, the tokens ahead don't exist yet.
- say 3: And this doesn't happen once in a layer. It happens thirty-two times side by side, in separate units called heads, so this model has 1,024 heads, and each one is free to look for something different.
- say 4: One head in the first layer has one small job, which is to put Eiffel back together: the token "el" gives ninety-eight percent of its attention to the "iff" right before it.
- see 1 · "looks": Attention comes back on. From the "of" column, lines fan back to the nine earlier tokens, each with a real percentage.
- see 1 · "blend": Numbers flow along the lines into the "of" column, thicker along the stronger lines.
- see 2 · "back": A token to the right of "of" appears as an empty outline. A line tries to reach it and stops.
- see 3 · "heads": The attention band of one layer opens into 32 small panels, each with its own pattern of lines. A counter: 32 × 32 = 1,024.
- see 4 · "Eiffel": One panel grows: layer 1. A single thick line from "el" to "iff", marked 98%. The three chips click together.
- on screen: the real percentages · 1,024 heads · el → iff 98%

## Cut 2: one link (3:15–3:51)

### S07 `hide-eiffel` · A tower, somewhere
- say 1: Now a much smaller cut. Attention stays on everywhere, but we hide the three Eiffel tokens, so that no later token is allowed to look at them.
- say 2: The model still reads "tower", and it still reads "in the city of", so it still answers with a city. But its ninety-eight percent is gone and no city gets even two percent, and the one it picks is Girona, in Spain.
- say 3: So attention is the wiring of the machine. The name of the tower sits at the start of the sentence and the answer is needed at the end, and attention is the only part that can carry anything from one token to another.
- see 1 · "hide": A grey screen drops over the " E" · "iff" · "el" chips. Every line that reached them from the right is cut.
- see 2 · "city": The scoreboard changes: the tall Paris bar falls and a flat field of city names rises (Prague, London, and others), none above 2%.
- see 2 · "Girona": The answer line types "Girona". Its bar reads 1.6%.
- see 3 · "wiring": The screen lifts. One path lights from the Eiffel chips, token to token, to the "of" column, and Paris 98% returns.
- on screen: Paris 98% → no city above 2% · Girona

## Cut 3: word order (3:51–4:29)

### S08 `order-off` · All ten in the same place
- say 1: There's a detail hiding inside attention. When a token scores the others, it scores them by what they are and not by where they are, and that's a problem, because "dog bites man" and "man bites dog" are the same three words.
- say 2: So the model stamps every token with its place in the sentence. Llama does it by turning the numbers that attention compares, by an angle that grows with the token's position, and that stamp is the next thing we switch off.
- say 3: Every token is still there and attention is still on, but now all ten claim to stand in the same place, and the model writes "the States, States, States".
- see 1 · "dog": Three chips, "dog" "bites" "man", swap into "man" "bites" "dog". The attention scores between them stay the same.
- see 2 · "stamps": Back on our sentence: each token gets a small dial. The dials turn a step further for each position, 1 to 10.
- see 3 · "same": All ten dials snap back to the same angle. The ten chips slide on top of one another into one stack.
- see 3 · "writes": The answer line retypes "the States States States States".
- on screen: positions 1–10 · the States States States States

## Cut 4: the MLP blocks (4:29–5:39)

### S09 `mlp-off` · Seven numbers out of ten
- say 1: That leaves the second half of every layer, the MLP block, where each token is worked on alone. It looks like the dull half, but it holds seven out of every ten numbers in the model.
- say 2: With every MLP block off and attention back on, the model writes "two oh two, two oh two, two oh two", and every sentence we try ends up the same way.
- say 3: Attention can only move around what is already in the sentence, and the word Paris is not in our sentence. It has to come out of the model's own numbers, and this cut is too big to show us where.
- see 1 · "seven": The machine's eight billion numbers pour into two piles: attention 1.3 billion, MLP 5.6 billion. The MLP band swells to its true share.
- see 2 · "off": The MLP band turns grey in all 32 layers. The attention lines stay live.
- see 2 · "writes": The answer line retypes "202202202202202".
- see 3 · "Paris": The ten token chips are searched one by one. None of them is Paris. A "Paris" chip hangs outside the sentence, unconnected.
- on screen: MLP 5.6 billion · attention 1.3 billion · 202202202202

### S10 `where-paris-lives` · Four tokens, eight layers
- say 1: So we cut smaller. We switch the MLP blocks off in just the first eight layers, and only on the four tokens that spell Eiffel Tower. Every other token keeps all of its blocks.
- say 2: Paris drops from ninety-eight percent to one. Then we put those back, and switch off the same four tokens' blocks in the last sixteen layers instead, and Paris stays at ninety-eight.
- say 3: So the fact is fetched early, and it's fetched right on the words Eiffel Tower. In the first layers the MLP blocks load those four tokens with what the model knows about the tower, and attention then carries it to the end of the sentence.
- see 1 · "first": Everything is on again. A small grey patch covers 4 columns × 8 layers in the bottom-left corner of the machine: 32 blocks out of 320.
- see 2 · "drops": The Paris bar falls from 98% to 1%.
- see 2 · "instead": The patch moves to the same four columns in layers 17–32, twice as large. The Paris bar climbs back to 98%.
- see 3 · "load": The patch lifts. In the low layers the four Eiffel Tower columns brighten, block by block. Then the path from S07 lights again and carries the glow to "of".
- on screen: Paris 98% → 1% → 98%

## Cut 5: the layers (5:39–6:55)

### S11 `stop-early` · The answer arrives late
- say 1: Now the layers themselves. Every layer only adds to the lists, so we can stop the model after any layer and ask what it would answer if that layer were the top.
- say 2: After layer sixteen, halfway up, its answer is gibberish, and Paris isn't among its guesses. At layer eighteen Paris shows up with two percent. At layer twenty it has sixteen, and one layer later it has seventy-one.
- say 3: By the last layer it's ninety-eight. So for more than half of the machine the answer doesn't exist yet, and then it arrives within four layers.
- see 1 · "stop": A marker slides up the layers. At each stop the scoreboard shows that layer's real top guess.
- see 2 · "sixteen": The marker rests at layer 16. Top guesses: fragments of code and broken word pieces.
- see 2 · "eighteen": Layer 18: a small Paris bar, 2%. Layer 20: 16%. Layer 21: 71%. The bar grows as the marker climbs.
- see 3 · "ninety-eight": The marker reaches layer 32: 98%. A line graph of Paris across all 32 layers stays: flat at zero, then a cliff between 18 and 21.
- on screen: layer number · Paris 2% · 16% · 71% · 98%

### S12 `spare-parts` · Which layers can go
- say 1: So what happens when we pull a layer out? We remove layer twelve and let layer eleven feed straight into thirteen, and it answers Paris, with ninety-five percent.
- say 2: In fact we can remove any single layer except the first two, and it still answers Paris. We can even remove eight in a row, layers nine to sixteen, and it writes "Paris, France".
- say 3: But remove layer one alone, or layer two alone, and Paris falls to zero. The first layers are where Eiffel Tower gets loaded with what the model knows, and nothing later can repair that.
- say 4: The heads have the same slack. With half of all 1,024 switched off at random it still answers Paris, and it only breaks when three quarters of them are gone.
- see 1 · "twelve": Layer 12 slides out of the stack and the gap closes. The scoreboard: Paris 95%.
- see 2 · "any": The gap runs along the stack, one layer at a time, from 3 to 32. The Paris bar wobbles and stays tall (72–99%).
- see 2 · "eight": Layers 9–16 slide out together. The answer line: "Paris, France".
- see 3 · "one": Everything returns, then layer 1 alone slides out. Paris 0%. The same for layer 2.
- see 4 · "half": The 1,024 head panels appear as a grid. Half go grey at random: "Paris". Three quarters go grey: the answer breaks.
- on screen: layer 12 out: Paris 95% · layers 9–16 out: Paris, France · layer 1 out: 0% · 512 heads off: Paris

## Nobody wrote the parts (6:55–7:34)

### S13 `nobody-wrote-it` · Learned, not designed
- say 1: Nobody designs any of this. No engineer writes a head that puts Eiffel back together, or decides that Paris should appear at layer eighteen.
- say 2: The eight billion numbers start out random. The model is shown more than fifteen trillion tokens of text and asked to guess each next one, and after every wrong guess all of its numbers are nudged a tiny bit toward the right answer.
- say 3: Only the frame is designed, attention and MLP blocks stacked in layers. It comes from a 2017 paper by eight researchers at Google, built on an attention idea that Dzmitry Bahdanau publishes three years earlier.
- see 1 · "Nobody": The el → iff head and the layer-18 marker glow on the machine, with no hand or author near them.
- see 2 · "random": The wall of weights from S02 turns to noise. The answer line types gibberish.
- see 2 · "nudged": Text streams in. With each pass the noise settles a little and the answer improves, until the wall is the one from S02. A counter: 15,000,000,000,000 tokens.
- see 3 · "2017": The first page of the real paper, with its eight authors' names readable. Beside it, the 2014 paper's first page with Bahdanau's name.
- on screen: 15 trillion tokens · the two papers' title pages and authors

## Back together (7:34–8:22)

### S14 `back-together` · The sentence, one last time
- say 1: So we put everything back and follow our sentence through one last time. Eight words are cut into ten tokens, and each token becomes 4,096 numbers, stamped with its place.
- say 2: In the first layers, attention puts Eiffel back together and the MLP blocks load it with what the model knows. Then attention carries that along the sentence, token to token, to the word "of".
- say 3: And around layer eighteen, that last list turns into something that matches one token out of 128,256 better than all the others. Paris, ninety-eight percent.
- see 1 · "back": Every grey part of the machine lights again, in the order of the video. Tokens, columns, dials.
- see 2 · "first": The low layers: the el → iff line, then the glow on the four Eiffel Tower columns.
- see 2 · "carries": The path lights from the tower columns to the "of" column.
- see 3 · "eighteen": The marker from S11 passes layer 18 and the Paris bar climbs to 98%. The answer line types "Paris".
- on screen: Paris 98%

### S15 `the-close` · One trip per word
- say 1: ChatGPT and Gemini are built from these same parts, only more of them. Every word they write is one more trip through the machine, and now you know what each part is doing on the way.
- see 1 · "same": The machine shrinks and larger copies rise behind it, with the ChatGPT and Gemini logos.
- see 1 · "trip": On our machine the answer keeps going, one token a trip: "Paris, France. It is one of the most".
- on screen: the real continuation

---

## Other hooks (same body)

- **B, the layer that does nothing.** "This AI has thirty-two layers. We pull one out of the middle, and it still answers Paris. We pull out the first one, and it can't finish a sentence." It opens on the video's biggest surprise, but the viewer doesn't yet know what a layer is.
- **C, Girona.** "Ask this AI where the Eiffel Tower is, and it says Paris. Now we cut one wire inside it, and it says Girona, Spain." One concrete wrong answer, easy to put on a thumbnail. It needs "hide the word from the later words" explained in five seconds.

S01 as written (A) is the recommendation: the break is the most complete and needs no terms.

## Production notes

- **Look (2026-12-22):** A, "Schematic screens", picked by the creator after a two-look pilot of the hook (B, "Pencil drawing", is deleted). The video is an HTML stage, `scripts/transformers-apart/stage/` (shared drawings in `parts.js`, scenes in `scenes/chN.js`, timed on the words). The machine stands upright (the narration says "the top", "halfway up"). Scenes 1–6 are built (chapter 3 on 2026-12-22, plan and reviews in plans/ch3-attention.md); chapter plans are in `docs/transformers-apart/plans/`. Built chapter by chapter, each reviewed before the next.

- **Reading the broken answers.** In S01, S05, S08 and S09 the voice reads the output. If the voice trips on them, the line can say "it answers this" and the screen carries the output.
- **Names as voiced (checked by machine transcript, not by ear):** MLP is read as letters, Llama as "lama", "el" as the letter L, "iff" as "if", Girona as "gerona". Bahdanau comes out close to "badanal": listen to S13 part 3. No RESPELL rule was added.
- **The two sentences in S05** ("A cup of", "The capital of") are run: both give exactly the Eiffel sentence's output (results.md), as does "I am thinking of".
- **Girona's continuation differs with the cut** ("Girona, Spain" or "Girona, in the autonomous community"). The script only uses the city.
- **Kind of Burgundy's "it" example is not used.** S06 states the look-back rule directly.
- **Scripts:** `scripts/transformers-apart/` (`open_llama.py`, `cuts.py`, `scenes.py`, `where.py`), each under a minute. They need a Python with torch and transformers; the runs used a venv in another session's scratchpad, which won't last.

## Facts

**Measured on this Mac, 2026-12-22 (results.md):**
- Whole model: Paris 97.9%. Continuation: "Paris, France. It is one of the most".
- All attention off: "the. The to the. The to". Position off: "the States States States". All MLP off: "202202202".
- Eiffel hidden from later tokens: top guess 1.6% (the first token of Girona), written answer Girona.
- MLP off on the four Eiffel Tower tokens: layers 1–8, Paris 1.4%; layers 17–32, 98.4%.
- Later tokens blocked from seeing Eiffel Tower in all layers: Paris 0.4%.
- Stopped early: layer 18, 2%; 20, 16%; 21, 71%; 32, 98%.
- One layer removed: layers 1 and 2, 0%; layer 12, 95%; layers 3–32, 72–99%. Layers 9–16 removed: "Paris, France".
- Heads: 16 of 32 kept in every layer, "Paris"; 8 of 32 kept, broken.
- "el" → "iff": 98% in one head of layer 1.
- Sizes from the model's config: 32 layers, 32 heads a layer, 4,096 numbers a token, 128,256 tokens, 8.03 billion numbers; MLP blocks 5.64 billion (70%), attention 1.34 billion.

**Checked online, 2026-12-22:**
- Llama 3 is released on 2024-04-18 in 8B and 70B sizes, trained on over 15 trillion tokens; Meta calls it a decoder-only transformer.
- "Attention Is All You Need" (2017) has eight authors, all at Google at the time, and builds on Bahdanau, Cho and Bengio's 2014 attention.
- Google's Gemini report says Gemini builds on Transformer decoders. GPT stands for Generative Pre-trained Transformer.

**Still open:**
- The model here is the Instruct version, run without its chat format. The base version is not on this Mac (about 16 GB to download). The script says "Llama 3" and names no version.
- What the Llama 3 licence asks of a video that shows its output. The script names Meta Llama 3 on screen in S02.
- S10's wording "load those tokens with what the model knows" is my reading of the cuts, in line with published research on where models keep facts (Meng et al., 2022). The cuts show where the model breaks, not what the lists mean.
- Claude is left out of S15: Anthropic publishes little about its design.

Sources:
- Meta, Introducing Meta Llama 3: https://ai.meta.com/blog/meta-llama-3/
- The Llama 3 Herd of Models: https://arxiv.org/pdf/2407.21783
- Attention Is All You Need: https://arxiv.org/abs/1706.03762
- NeurIPS 2017 page for the paper: https://neurips.cc/virtual/2017/poster/9372
- Wikipedia, Attention Is All You Need: https://en.wikipedia.org/wiki/Attention_Is_All_You_Need
- Gemini: A Family of Highly Capable Multimodal Models: https://arxiv.org/pdf/2312.11805.pdf
