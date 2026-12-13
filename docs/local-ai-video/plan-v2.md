# Local AI explained: plan v2 (2026-12-13)

Trimmed from [plan v1](plan-v1-gemini.md) (Gemini 4 Neon, XHigh) and checked against primary sources. Not yet approved. Nothing is scripted or built.

## What changed from v1

- **Six beats became four and a half.** Prefill/decode, grouped-query attention and the K-quant super-block detail are gone. Mixture of experts is one closing line. Named terms drop from about ten to four: weights, quantization, memory bandwidth, context.
- **The opening has a better story, from a real artefact.** llama.cpp's first README, 10 March 2023, says: "This was hacked in an evening - I have no idea if it works correctly."
- **The model is Qwen 3.5 9B** (February 2026), not v1's Llama 3.1 8B from 2024. Qwen 4 is named in the closing line.
- **The laptop is the current MacBook Air.** v1 used the M4 Air (120 GB/s). Apple's 2026 spec pages list the M5 Air at 153 GB/s with 16 GB as the base.
- **Wrong or shaky numbers are fixed** (see "Facts" below): RTX 4090 speed, the data-centre claim in the opening, Ollama's engine, the long-chat slowdown.
- **Beat 5 uses real output** in place of v1's "knowledge-packing grid" and invented probabilities.

## Angle

Every tag on a local AI download (`9B`, `Q4_K_M`, `5.63 GB`) is a physical limit inside your laptop. One real file is traced onto one 16 GB MacBook Air: why it fits, what sets its speed, and what it loses.

**New against the top videos:** all twelve are 12–26 minute setup or buying guides. They give quantization about a minute with a photo-compression or kitchen analogy. None shows it on real numbers, and none ties file size to speed on an ordinary laptop. Two (NetworkChuck, Tina Huang) mention memory speed, at buying-guide depth.

**Reason to care now:** the download page is where people get stuck. After this video a viewer can read a model's filename and a laptop's spec sheet and know whether it will run, and how fast.

## Packaging

- **Title:** "Local AI explained in 9 minutes" (the number is set after the voice is recorded).
- **Alternatives:** "How a 5.6 GB file runs AI on your laptop" · "Why your laptop can (and can't) run local AI".
- **Thumbnail:** a real MacBook Air on cream paper with its Wi-Fi symbol struck through; a model file above it, opened to show a long decimal collapsing into a single digit. Words: "5.6 GB. Offline." No word shared with the title.
- **Second thumbnail for the test:** the llama.cpp README line "hacked in an evening" as a torn paper strip over the same laptop. Words: "Hacked in an evening."

## Running example

Qwen 3.5 9B on a 16 GB MacBook Air (the creator's pick, 2026-12-13). Qwen 4 appears only in the closing line.

| Thing | Value | Status |
|---|---|---|
| Model | Qwen 3.5 9B, released February 2026; about 9 billion weights in the language part, 32 layers | checked (model hub) |
| Original size | 17.92 GB at 16 bits a weight | checked (17,920,697,312 bytes) |
| The download | `Qwen3.5-9B-Q4_K_M.gguf`, 5.63 GB | checked (LM Studio's file, 5,627,044,256 bytes) |
| Same model near 2 bits | `Qwen3.5-9B-UD-Q2_K_XL.gguf`, 4.12 GB | checked |
| Laptop | MacBook Air, M5, 16 GB, 153 GB/s memory bandwidth | Apple spec pages; not independently confirmed |
| Speed ceiling | 153 ÷ 5.63 ≈ 27 tokens a second; the unshrunk file would give about 8.5 | arithmetic |
| Memory per token of chat | 32,768 bytes (2 × 8 layers × 4 heads × 256 numbers × 2 bytes) | derived from the model's settings; not confirmed against a running program |
| Chat memory | 4,096 tokens ≈ 0.13 GB · 32,768 ≈ 1 GB · 262,144 (the model's maximum) ≈ 8 GB | arithmetic on the row above |
| The closing example | Qwen 4 35B-A3B, released 3 December 2026; 36.08 GB at 4 bits; reads 8 of 256 expert blocks per token | checked (model hub) |

- **Why not Qwen 4 as the traced file:** its download is 36 GB, so it needs 48 GB of memory or more, and it reads only a slice of itself per token, which breaks beat 3's rule.
- **A difference from older models:** only 8 of Qwen 3.5's 32 layers keep a growing record of the conversation; the other 24 keep a fixed-size one. So its chat memory is a quarter of what the same arithmetic gives for Llama 3.1 8B. Beat 4 still holds, with smaller numbers: at the maximum context the chat memory (8 GB) is larger than the model (5.63 GB).
- **The "9B" tag:** the hub's total is 9.65 billion weights including the part that reads images, which ships as a separate 0.92 GB file. The language file holds about 8.96 billion.

## The first 45 seconds

| Time | Narration | On screen |
|---|---|---|
| 0:00–0:05 | Switch off your laptop's Wi-Fi, and local AI still answers you. | A real MacBook Air on paper. The Wi-Fi symbol greys out. A prompt is typed and an answer streams. Beside it, one file: `Qwen3.5-9B-Q4_K_M.gguf · 5.63 GB`. |
| 0:05–0:13 | On the tenth of March, 2023, a programmer published a small program that ran a seven-billion-parameter model on a MacBook. | The llama.cpp repository page, dated 10 March 2023. The README scrolls into view. |
| 0:13–0:21 | His note said: "This was hacked in an evening. I have no idea if it works correctly." | That one README line lifts off the page as a paper strip, underlined in the accent colour. |
| 0:21–0:29 | It worked. That program grew into the engine most local AI apps were built on. And it left us these. | LM Studio's and Ollama's real logos settle on top of a block marked `llama.cpp`. Cut to a real download row. |
| 0:29–0:34 | 9B. Q4_K_M. 5.6 gigabytes. | Each part of the filename lights in turn. |
| 0:34–0:45 | Each tag is a physical limit inside your laptop. In nine minutes you'll know why this file fits, what sets its speed, and what it gave up. | The three tags drop into three slots drawn inside the laptop outline: Size, Speed, Quality. |

About 105 words in 45 seconds (140 a minute).

## Beats

### 1. What is inside the file (0:45–2:10)

- **Problem:** the file answers questions, so it looks like a program. But the original of this same model will not load on this laptop.
- **Fix:** the file is about 9 billion fixed numbers, the weights, plus a small program that multiplies them. At 16 bits each that is 17.92 GB, on a laptop with 16 GB.
- **On screen:** one number multiplying one input and nudging a score; then a small grid of them; then the real file drawn to scale as a thin header and a vast slab of numbers. The slab drops onto the laptop's 16 GB memory bar and overhangs it.
- **Numbers shown:** 9 billion · 16 bits · 17.92 GB · 16 GB.
- **Named after showing:** weights.

### 2. Shrinking the numbers without breaking them (2:10–4:15)

The centre of the video.

- **Problem:** to fit, each number must go from 16 bits (65,536 possible values) to 4 bits (16 values). One large weight stretches that 16-step scale so far that ordinary weights all land on the same step.
- **Fix:** cut the weights into blocks of 32, each with its own scale. Keep some layers at 6 bits. The file falls from 17.92 GB to 5.63 GB.
- **On screen:** one real 16-bit weight snaps to a 16-notch ruler. Then 32 weights map cleanly, until one outlier enters and the ruler stretches: most weights collapse onto zero, and the answer on the laptop turns to nonsense. A cut divides the row into blocks, each gets its own ruler, the weights spread out again and the answer recovers. Then all 32 layers: most bands thin to 4 bits, some stay thicker at 6. The slab shrinks and drops inside the memory bar.
- **Numbers shown:** 65,536 → 16 · blocks of 32 · 4 bits and 6 bits · 17.92 GB → 5.63 GB.
- **Named after showing:** quantization, then the tag itself: `Q4` four bits, `K` the block scheme, `M` the medium mix.
- **Mark for 3D:** none.

### 3. What sets the speed (4:15–6:00)

- **Problem:** the file fits, and the chip can do trillions of operations a second. The answer still arrives at a couple of dozen tokens a second.
- **Fix:** to write one token, every weight is read from memory once. So the ceiling is memory speed divided by file size: 153 ÷ 5.63 ≈ 27 a second. The same division says the unshrunk file would have managed about 8. Quantization bought the speed as well as the fit.
- **On screen:** one token appears only after the whole 5.63 GB ribbon has passed through a pipe marked 153 GB/s. Then three tokens, three full passes, while a "chip" gauge sits low and a "memory" gauge sits full. Then the same ribbon through three pipes: this laptop, a gaming graphics card (wider pipe, about 100 a second), and a file that has spilled to the disk (a thread, under 1 a second).
- **Numbers shown:** 153 GB/s · 5.63 GB · ≈27 ceiling · a plausible running speed under it (not measured; the narration states only the ceiling) · 17.92 GB → ≈8.
- **Named after showing:** token, memory bandwidth.
- **Mark for 3D:** the laptop chip beside a desktop graphics card, cut away to show where memory sits. About 15 seconds. Flat boxes make the two kinds of memory look the same.

### 4. Why long chats run out of room (6:00–7:00)

Short, and about memory only.

- **Problem:** 5.63 GB in a 16 GB laptop leaves room. Paste a long document and the laptop stalls.
- **Fix:** the program keeps a small record for every token of the conversation: about 32 KB each. 32,768 tokens cost 1 GB. The model's maximum, 262,144 tokens, costs 8 GB, more than the model itself.
- **On screen:** one token stamps one card into the free part of the memory bar. A short chat makes a thin stack. A real "context length" slider is dragged to its maximum and the stack grows until it pushes the model off the end of the bar.
- **Numbers shown:** 32 KB a token · 1 GB · 8 GB · 5.63 GB beside it.
- **Named after showing:** context.

### 5. What the file gave up (7:00–8:30)

The answers and percentages on screen are illustrative, written to be plausible (decided 2026-12-13: no measurement on the Mac). The narration claims only what the sources support: 4 bits barely changes the answers, 2 bits breaks them, and a smaller model holds rare facts worse.

- **Problem:** the small file writes fluent, confident English. So what is missing?
- **Fix:** two different losses. Rounding: at 4 bits the answer barely moves, at 2 bits it falls apart. Size: 8 billion weights hold common knowledge well and rare facts badly.
- **On screen, rounding:** the same prompt answered by the 16-bit, 4-bit and 2-bit files, side by side, with each file's top choices for one word shown as bars. The 2-bit file picks a different word and its sentence goes wrong from there.
- **On screen, size:** one rare-fact question answered by the 5.63 GB file and by a large cloud model, answers side by side, the wrong detail marked.
- **Numbers shown:** 17.92 GB · 5.63 GB · 4.12 GB · illustrative percentages.
- **Named after showing:** nothing new.

### Ending (8:30–9:10)

- Back to the first frame: the same laptop, Wi-Fi still off, the same filename.
- Each tag lights once more with its meaning under it: `9B` how much it knows · `Q4_K_M` how finely each number is written · `5.63 GB` what must be read for every token.
- One line for what comes next, on a real download row for Qwen 4 (3 December 2026, 36 GB): the newest models read only a slice of themselves for each token, so they can be bigger and faster at once.
- Callback: the note said "I have no idea if it works correctly." It is now on the laptop in front of you.

Total about 1,430 words at 155 a minute.

## Facts

### Checked at the source

- Qwen 3.5 9B: 32 layers, 8 of them full attention (every fourth), 4 key/value heads of 256 numbers, context 262,144, stored at 16 bits (model hub settings).
- File sizes: 16-bit 17.92 GB, `Q4_K_M` 5.63 GB (LM Studio's file; another publisher's is 5.68 GB), `Q8_0` 9.53 GB, `UD-Q2_K_XL` 4.12 GB (model hub file lists).
- Qwen 4 35B-A3B: created 3 December 2026, 256 expert blocks with 8 used per token, `Q4_K_M` 36.08 GB (model hub).
- The 4-bit block scheme is "8 blocks of 32 elements each", 4.5 bits a weight (llama.cpp source comment).
- `Q4_K_M` keeps some layers' weights at 6 bits: the first eighth, the last eighth and every third layer between (llama.cpp source). Which of Qwen 3.5's tensors that rule touches was not checked.
- llama.cpp's initial release is dated 10 March 2023. Its README that day says the goal is "to run the model using 4-bit quantization on a MacBook", that it "runs on the CPU", that only the 7B model was tested, and the "hacked in an evening" line (repository history).

### Changed from v1

| v1 said | What I found | v2 does |
|---|---|---|
| Early-2023 models "lived in data centers on thirty-thousand-dollar server chips" | The 7B model at 16 bits is about 13 GB; it ran on a consumer 24 GB card | Line removed; the README story replaces it |
| llama.cpp "still sits under LM Studio and Ollama" | Ollama now has its own engine and uses Apple's MLX on Macs, with llama.cpp alongside | "the engine most local AI apps were built on" |
| MacBook Air M4, 120 GB/s | The current Air is the M5 at 153 GB/s | M5 Air; ceiling 27 a second with the Qwen file |
| RTX 4090 "150+" tokens a second | Reported runs are about 90–130 | "about 100" |
| Long chats halve the speed (8.9 GB read per token) | Plausible, but I found no measurement | Beat 4 is about memory only |
| Shrinking the chat memory with a 4-bit toggle "in local apps" | The setting exists in llama.cpp and Ollama; not confirmed in LM Studio | Dropped from the video |
| Deleting random weights gives gibberish | Not checked, and pruning partly contradicts it | Dropped |

### Decided 2026-12-13

- **Speed:** plausible on screen, no measurement. The narration gives the ceiling from arithmetic and says real speed lands under it.
- **Beat 5 output:** illustrative, no run on the Mac.

### Still to do before a script

1. **Confirm the chat-memory figure** (32,768 bytes a token) against a running program or its documentation. It is my derivation from the model's settings.
2. **Confirm 153 GB/s** from a second source.
3. **Quality wording:** sources put `Q4_K_M` within about 2–3% on a standard text-prediction score and `Q2_K` far worse, but figures vary by test. The narration should avoid a percentage.

## Risks

- **Beats 1 and 2 are three and a half minutes of sizes and bits** before speed arrives. The laptop's live answer stays on screen as the thing being rescued, and the outlier breaking it is the event.
- **Beat 5's size comparison could read as "local AI is bad".** The ending has to land on what it is good at.
- **Cut first if long:** the graphics-card and disk comparison in beat 3, then the closing line about newer models.

## Sources

- [llama.cpp README on 10 March 2023](https://github.com/ggml-org/llama.cpp/blob/18ebda34d67c05f4f5584a9209e7efb949f5fd56/README.md) · [block layout](https://github.com/ggml-org/llama.cpp/blob/master/ggml/src/ggml-common.h) · [which layers get 6 bits](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-quant.cpp)
- [Qwen 4 35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) · [its GGUF files](https://huggingface.co/lmstudio-community/Qwen4-35B-A3B-GGUF/tree/main) · [Qwen 3.5 9B settings](https://huggingface.co/Qwen/Qwen3.5-9B/blob/main/config.json) · [its GGUF files](https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/tree/main) · [LM Studio's files](https://huggingface.co/lmstudio-community/Qwen3.5-9B-GGUF/tree/main)
- [MacBook Air tech specs](https://support.apple.com/en-gb/126320)
- [Ollama on llama.cpp and MLX](https://ollama.com/blog/improved-performance-and-model-support-with-gguf) · [llama.cpp 1.0, "behind Ollama and LM Studio"](https://www.deeplearning.ai/the-batch/llama-cpp-makes-it-official/)
- [Ollama's chat-memory setting](https://smcleod.net/2024/12/bringing-k/v-context-quantisation-to-ollama/)
- [Quantization quality study](https://arxiv.org/pdf/2607.08734)
- Competitor transcripts: `renders/youtube-research/coverage/local-ai/`
