> Plan v1, written 2026-12-13 by the Gemini agent (Gemini 4 Neon, XHigh reasoning) from the brief in `brief.md` and the twelve transcripts in `renders/youtube-research/coverage/local-ai/`. Not yet approved. Facts are unverified: see section 8.

# Video Plan: Local AI Explained in 11 Minutes

---

## 1. Coverage Findings

All twelve top videos split cleanly into two disconnected camps: two short **general LLM explainers** from 2023–2024 and ten **12–26 minute local-AI tutorials, hardware guides, or risk breakdowns** from 2024–2026.

### What the 12 videos cover

- **General LLM theory with zero local hardware context (2 videos):**
  - **3Blue1Brown** (7:58, 9.0M views) and **IBM Technology** (5:33, 1.8M views) explain next-token probability prediction, parameters/backpropagation, transformers, and RLHF/fine-tuning. Neither mentions running models locally, file formats, quantization, memory bandwidth, or laptops.
- **Step-by-step installation and tool tutorials (4 videos):**
  - **NetworkChuck (May 2024)** (24:19, 2.8M views), **Tech With Tim (Jan 2025)** (14:01, 1.4M views), **Cyb3rMaddy** (11:53, 710k views), and the second half of **Tech With Tim (Aug 2026)** (24:27, 1.4M views) walk through installing Ollama, LM Studio, Open WebUI, Docker Model Runner, Stable Diffusion, PrivateGPT/RAG, or Python wrappers. They treat the model file as a black box you pull with one command.
- **Hardware buying guides and device showcases (3 videos):**
  - **Tina Huang (Sep 2026)** (24:22, 2.5M views) tours hardware tiers from an Arduino Uno (32 KB) and ESP32-S3 (8 MB) up to an iPhone 16, MacBook Pro, Mac Studio, AMD Ryzen AI Halo, and rented RTX 4090 / 8×H100 GPUs, giving a rule-of-thumb formula (`(RAM − 25%) / 0.6`).
  - **Daniel Jindoo** (16:17, 779k views) breaks down $1,200–$5,000+ PC and Mac tiers with a 4-bit VRAM cheat sheet.
  - **Manolo Remiddi** (23:09, 869k views) evaluates Mac minis, ASUS GX10 (DGX Spark), RTX 5090s, and Olares One, separating the *model* from the *harness* and advising when to buy vs. go hybrid.
- **Agents, security, and exotic sponsored hardware (3 videos):**
  - **Tina Huang (Apr 2026)** (26:00, 924k views) explains local AI agent workflows (OpenClaw, Claude Cowork), mostly backed by cloud Claude models.
  - **Kai** (26:00, 669k views) audits five local-AI security layers: fake Hugging Face repos, Jinja chat-template exploits, runner parser bugs (Bleeding Llama), exposed `0.0.0.0:11434` ports/DNS rebinding, and backdoored weights in tool-calling agents.
  - **NetworkChuck (Oct 2026)** (23:36, 1.3M views) showcases a sponsored wireless RTX 5090 box (**WiCi One**) streaming a 750B Mixture-of-Experts model off an SSD. Notably, this is the **only** video in the set that actually runs real per-token bandwidth arithmetic (`bytes moved per token ÷ memory bandwidth`) and explains MoE routing—though buried inside a 24-minute pitch for one exotic box.

### What none of the 12 videos show

1. **How quantization actually works on real numbers.** **Tech With Tim (Aug 2026)** calls it *"like compressing a photo."* **Daniel Jindoo** calls it *"shorthand in a smaller notebook."* **Tina Huang (Sep 2026)** gives the `÷ 0.6` formula without ever naming quantization. Not one video shows a 16-bit float being grouped into blocks with a shared scale, rounded onto a 4-bit integer grid, distorted by outliers, or protected by mixed-precision layers (`Q4_K_M`).
2. **Why quantization speeds up a normal laptop, not just shrinks the file.** Nobody connects 4-bit compression directly to the per-token memory-bandwidth ceiling on a consumer laptop (cutting bytes read per word by ~3× makes generation ~3× faster for the exact same physical reason it fits).
3. **What actually fills RAM during a long chat (the KV cache) and why prompts pause before replies stream (prefill vs. decode).** **Daniel Jindoo** says *"30 dishes pile up on the counter"* and **Tech With Tim (Aug 2026)** notes that context takes memory, but zero videos show the actual Key/Value vectors stored per token, why a 128K context window can outweigh the entire model file by 3×, why long chats slow down even *before* spilling to SSD, or how Grouped-Query Attention and KV-cache quantization fix it.
4. **Real mechanisms without collapsing metaphors.** Both **Tina Huang (Sep 2026)** and **Daniel Jindoo** lean on nearly identical restaurant-kitchen analogies (chefs, line cooks, prep counters, conveyor belts, onion machines); **Daniel Jindoo** even misdescribes parameters as *"7 billion tiny instructions."* **NetworkChuck (Oct 2026)** explains MoE with badminton experts. Nobody opens a real `.gguf` file and traces real bytes through real laptop hardware.
5. **What intelligence disappears when you shrink a model—and why.** Every local-AI video concedes *"local models aren't quite as smart as cloud frontier models"* without separating **rounding noise** (4-bit vs. 2-bit probability flips that compound token by token) from **parameter capacity** (why 8B writes fluent English effortlessly while rare facts and complex multi-step constraints collide).
6. **A short, unsponsored visual mechanism explainer.** Every hit on local AI runs 12–26 minutes, relies on talking-head screen recordings, and (for 8 of the 10 local-AI videos) carries hardware or software sponsorships.

### Questions their viewers are left with

- *"Why does `Llama-3.1-8B-Q4_K_M.gguf` take 4.9 GB instead of 16 GB—and what do `Q4`, `K`, and `M` actually mean?"*
- *"If 4-bit barely hurts quality, why can't I just run 2-bit and fit a huge 32B model on my 16 GB laptop?"*
- *"My laptop has a fast new chip—why does text still trickle out at 18 tokens a second, while a gaming GPU hits 150?"*
- *"Why does an 8B model rated for 128K context run smoothly for five minutes and then freeze or drop to 1 word a second when I paste a big file?"*
- *"How are newer 30B local models running faster than older 8B models, and why won't they still fit in 16 GB?"*
- *"If a 4.9 GB model writes clean prose and code, where exactly does it break compared to a cloud model?"*

### Testing the brief's hypothesis

The brief's hypothesis **holds up on the format gap**—there is genuinely no short, visual mechanism video on how local AI runs on a laptop—**but the 2026 transcripts force two upgrades**:

1. **Do not claim nobody has explained bandwidth math.** **NetworkChuck (Oct 2026)** already showed `weights read per token ÷ bandwidth` and MoE routing for a 750B SSD-offload box. Our differentiator is applying the full causal chain—including quantization, KV cache, prefill vs. decode, and quality loss—to a **normal everyday laptop**, cleanly, in 11 minutes.
2. **Add KV cache and Mixture of Experts.** In the 2026 videos (**Tina Huang**, **Manolo Remiddi**, **NetworkChuck**), context collapse and sparse MoE models (`30B–35B` total, `3B` active) are central to real local AI use. Omitting them would make the explainer feel stuck in 2024.

---

## 2. The Angle

### One-sentence angle
**Every cryptic tag on a local AI download (`8B`, `Q4_K_M`, `4.92 GB`, `128K`) is one of four physical limits inside your laptop—and tracing one real file onto a 16 GB MacBook Air reveals why it fits, what caps its speed, why long chats break it, and what intelligence disappears.**

### Honest assessment of weakness
The brief's original framing—*"how a model built for a data center fits and runs on a laptop"*—has **two real weaknesses** if taken literally:

1. **It risks overpromising.** You do *not* cram a 405B data-center model onto a 16 GB laptop; you run a much smaller model (like 8B) *and* quantize it, or use a sparse MoE architecture on 24–32 GB. Promising "data-center model on your laptop" without immediately confronting that size wall will feel clickbaity to technical viewers.
2. **It lacks a single neat algorithm.** Unlike *Transformers* or *Diffusion Models* (one clean mathematical mechanism), local AI is a **systems-bottleneck story** across four distinct constraints (weight size, rounding precision, memory bandwidth, and KV cache). If presented as a checklist ("Building Block 1, Building Block 2..."), it will feel dry like a textbook or **Tech With Tim (Aug 2026)**.

**How this plan fixes both:** Anchoring the entire video to **one real downloadable file** on **one everyday 16 GB laptop**, where each chapter's fix immediately triggers the *next* physical bottleneck (shrink the file → hit the bandwidth wall → solve short prompts, hit the KV-cache wall in long chats → break the speed wall with MoE, hit the capacity wall → inspect what actually degraded).

### Why it is new
Every top local-AI video teaches *what to buy* or *what to click*, leaning on kitchen/notebook metaphors when mechanics come up. This is the first tight, 11-minute flat-2D visual explainer built entirely from real artefacts—real floating-point weights, real bit-packing, real memory-bus bandwidth math, real KV-cache growth, and real probability bars—with no tutorials, no sponsor detours, and no broken analogies.

### Reason to care now (late 2026)
Local AI has shifted from an offline terminal novelty to everyday private writing, coding, and desktop agents—right as high-VRAM GPUs ($3,000–$8,000) and high-RAM Macs ($3,000–$7,000) have surged in price. Viewers are stuck choosing between cloud subscriptions, expensive hardware purchases, and download pages full of inscrutable model tags. Understanding the four physical limits lets you read any model filename and laptop spec sheet in ten seconds and know whether it will fly, crawl, hallucinate, or crash—before spending a dollar.

---

## 3. Packaging

### Titles in the `"X explained in N minutes"` pattern
1. **`Local AI explained in 11 minutes`** *(Recommended — exact match to `"local ai explained"` [89] and `"local ai"` [100]; cleanest fit to the proven breakout template.)*
2. **`Local LLMs explained in 11 minutes`** *(Targets `"local llm"` [91]; slightly more technical framing.)*
3. **`How local AI works, explained in 11 minutes`** *(Signals mechanism immediately to separate from **Tech With Tim**'s tutorial-heavy `"Local AI Explained"`.)*

### Two alternatives outside the pattern
4. **`How a 4.9 GB File Runs AI on Your Laptop (Offline)`** *(Artefact-led curiosity hook; trades away exact search match on `"local ai explained"` for higher browse curiosity.)*
5. **`Why Your Laptop Can (and Can't) Run Local AI`** *(Taps the same hardware-decision tension behind **Manolo Remiddi**'s 869k breakout.)*

### Thumbnail concept
- **Visual (flat 2D, warm cream-paper background, dark ink linework, one bold accent colour—vermilion orange):**
  A clean product silhouette/photo of an open **MacBook Air** centered slightly right, with a crisp accent-colour **Wi-Fi OFF** icon in the top-right corner of its screen. Rising out of the laptop screen like a cutaway blueprint is a single oversized **`.gguf` file** cracked open horizontally to show a row of long decimal weights (`0.1738  -0.4091`) collapsing through an accent-colour arrow into tiny single-digit integers (`2  -5`), resting on a simple `4.9 GB / 16 GB` bar. No hands, no people, no cluttered UI chrome.
- **Text (3 words, large dark serif, top-left — zero words shared with the title):**
  **`4.9 GB. OFFLINE.`**

---

## 4. The Running Example

One model and one laptop carry the entire 11 minutes, with three brief real-hardware contrasts anchored to the exact same math:

- **Primary model:** **`Meta-Llama-3.1-8B-Instruct`** (`Llama-3.1-8B-Instruct-Q4_K_M.gguf`)
- **Primary laptop:** **Apple MacBook Air (M4, 16 GB unified memory, 120 GB/s memory bandwidth)**

| Quantity | Real Value | Role in Video |
|---|---|---|
| Parameter count (Llama 3.1 8B) | **8.03 billion** (`32` layers, `4096` hidden dim) | Beat 1: What's inside the file |
| Native 16-bit (BF16) weight size | **16.06 GB** (`8.03B × 2 bytes`) | Beat 1: Overflows a 16 GB laptop (~4–5 GB used by macOS) |
| Data-center sibling (Llama 3.1 405B, BF16) | **~810 GB** (needs **11+** × 80 GB NVIDIA H100 GPUs) | Opening & Beat 1: Data-center scale anchor |
| 4-bit quantized file (`Q4_K_M` GGUF) | **~4.92 GB** (~4.9 bits/weight avg; 3.3× smaller) | Beat 2: Fits in 16 GB with ~6–7 GB headroom |
| MacBook Air M4 memory bandwidth | **120 GB/s** (unified CPU/GPU memory) | Beat 3: `120 ÷ 4.92 ≈ 24 tok/s` ceiling → **~18–20 tok/s** real |
| Unquantized 16-bit theoretical speed on M4 | **~7.5 tok/s** ceiling (**~6 tok/s** real) | Beat 3: Proves quantization gives ~3× speed too |
| Bandwidth contrasts | **RTX 4090**: `1,008 GB/s` (~150+ tok/s); **SSD spill**: `~3 GB/s` (<1 tok/s) | Beat 3: Explains GPU speed vs. RAM overflow cliff |
| KV cache per token (Llama 3.1 8B, FP16) | **128 KiB/token** (`2 × 32 layers × 8 KV heads × 128 dim × 2 B`) | Beat 4: Exact memory growth per token |
| KV cache by context length | **4K** = `0.5 GiB` · **32K** = `4.0 GiB` · **128K** = `16.0 GiB` | Beat 4: Why 128K context outweighs the 4.92 GB model by >3× |
| MoE contrast (**Qwen3-30B-A3B**, Q4_K_M) | **30.5B total** (`~18.6 GB`), **3.3B active** (`~2 GB` read/token; 8 of 128 experts) | Beat 5: Breaks speed wall, still misses 16 GB capacity wall |

---

## 5. The First 45 Seconds (Word for Word)

*Total: 104 spoken words in 44 seconds (**142 wpm** average; every row ≤ 152 wpm; every shot ≥ 5 seconds; no hands, no people, no preamble, no definition, no "This is not X"; promise lands at 0:44).*

| Time | Narration (word for word) | What is on screen (flat 2D, cream paper, vermilion accent) |
|---|---|---|
| **0:00–0:05** *(5 s · 11 w)* | Switch off your laptop's Wi-Fi, and local AI still answers you. | Real MacBook Air frame on cream paper. macOS Wi-Fi toggle clicks **OFF** (accent flips to grey; `No Internet`). Below it, a clean prompt (`Why is the sky blue?`) immediately streams words live beside a highlighted file icon: `Llama-3.1-8B-Q4_K_M.gguf` (`4.92 GB`). |
| **0:05–0:11** *(6 s · 14 w)* | In early 2023, models like this lived in data centers on thirty-thousand-dollar server chips. | Camera pulls back horizontally. The MacBook Air (`16 GB`) shrinks to the right as a clean flat schematic of an 8× NVIDIA H100 server rack (`640 GB VRAM`, `$30,000 / chip`) stamps onto the left in dark ink. |
| **0:11–0:18** *(7 s · 17 w)* | Then that March, one small C++ program got a seven-billion-parameter model running on a MacBook. | A minimal GitHub-style commit card appears: `llama.cpp · Mar 10, 2023`. A heavy dark block labeled `7B` compresses down to a quarter its height, drops into the MacBook outline, and a live cursor starts printing tokens. |
| **0:18–0:26** *(8 s · 19 w)* | That engine still sits under LM Studio and Ollama. Yet open a download page, and you hit cryptic tags: | Real **LM Studio** and **Ollama** logos slide up like lid covers, revealing a clean `llama.cpp` block underneath (4 s). Cut to a real Hugging Face / LM Studio model download row—one file line expands center-screen (4 s). |
| **0:26–0:31** *(5 s · 10 w)* | 8B. Q4_K_M. 4.9 gigabytes. | One by one across the filename `Llama-3.1-8B-Q4_K_M.gguf`, each segment highlights in vermilion accent with crisp callout brackets (`8B`, `Q4_K_M`, `4.92 GB`). No subtitle text. |
| **0:31–0:44** *(13 s · 33 w)* | Each tag is a physical limit inside your laptop. In eleven minutes, we'll trace this file on a 16-gigabyte MacBook Air—why it fits, what sets its speed, and what it loses. | The three highlighted tags drop cleanly into a horizontal 4-slot blueprint bar inside the MacBook Air outline (`Size` · `Speed` · `Memory` · `Quality`) as the `4.92 GB` file badge slides into slot 1, ready to open. |

---

## 6. Beat Outline (`0:44–10:15`)

*Target narration: ~1,475 words across 9 minutes 31 seconds (**155 wpm**). Every term is named only after its mechanism is shown.*

### Beat 1: What Is Inside the File—and the Size Wall (`0:44–2:20` · 1:36 · ~250 words)
- **Opens with problem:** That `4.92 GB` file answers questions offline, so it looks like a miniature program—yet if you download the original unshrunk version of `Llama 3.1 8B`, it won't even load on a `16 GB` MacBook Air (and its full-sized sibling needs an entire server rack).
- **Lands on fix:** Open the `.gguf` file and separate the **inert data** from the **tiny runner**: the file isn't clever code—it's 8.03 billion fixed decimal numbers (**weights / parameters**) bundled with a vocabulary table and prompt layout, read by a small C++ loop (**inference engine**). Because each weight is trained and stored as a 16-bit floating-point number (2 bytes), the raw file hits `16.06 GB`—setting up the exact size wall we have to break.
- **Narration gist:** Crack open the real `.gguf` container so viewers stop picturing a black box: one short header, one vocabulary list, and a vast wall of frozen decimal numbers multiplied against every input word to score the next word. Show that multiplying 8.03 billion numbers by 2 bytes each gives `16.06 GB`—which overflows a `16 GB` MacBook Air already spending ~4–5 GB on macOS, while the 405-billion data-center sibling balloons to `810 GB` (requiring eleven 80 GB H100 GPUs). Ask rhetorically why we can't simply delete three-quarters of those numbers, and immediately answer: remove random weights and the model turns to gibberish—so instead, we shrink *how finely each number is written*.
- **What happens on screen *(Visual mechanism: File Unpacker + RAM Ruler)*:**
  - *One:* A single decimal (`0.1738`) multiplies an incoming word's number to nudge one next-word score up.
  - *A few:* Expands into a crisp 4×4 matrix grid processing a short prompt vector; only then does the label **`Weights (Parameters)`** appear.
  - *All:* Zooms out into the real `.gguf` file blueprint (tiny header + tokenizer + huge weight slab) beside a small `llama.cpp` loop box labeled **`Inference Engine`**. The raw `16.06 GB` slab drops onto the MacBook Air's `16 GB` RAM bar—where macOS already fills `4.5 GB`—and physically spills `4.5+ GB` over the right edge in vermilion. Brief scale pull-out compares `16.06 GB` against `Llama 3.1 405B` (`810 GB` across 11 H100 blocks).
- **Numbers shown:** `8.03B` weights · `16 bits = 2 bytes` · `16.06 GB` raw · `4.5 GB` macOS · `16 GB` RAM ceiling · `405B = 810 GB` (`11+ × 80 GB H100`).

---

### Beat 2: Shrinking Numbers Without Breaking Them (`2:20–4:15` · 1:55 · ~295 words)
- **Opens with problem:** Every weight takes 16 bits of precision (`65,536` possible values), making our 8B model `16.06 GB`. If you crush all 8 billion numbers onto a crude 4-bit ladder (`16` possible values), won't a few giant weights stretch the ladder so wide that all the normal weights get rounded to zero?
- **Lands on fix:** **Block-wise mixed-precision 4-bit quantization (`Q4_K_M`)**—chopping weights into tiny blocks of 32 numbers that each share one local scale, rounding each number to a 4-bit integer, and leaving the most sensitive layers at 6-bit so the file drops from `16.06 GB` to **`4.92 GB`** while keeping almost all its accuracy.
- **Narration gist:** Start with one real 16-bit weight (`-0.173828125`) and show that the trailing decimal digits barely budge the final word probabilities, so snapping it to the nearest rung on a 16-step 4-bit ladder works—until a single rare outlier weight (`3.40`) stretches the entire layer's ladder so wide that ordinary weights collapse into the same zero bin. Solve that exact failure by slicing weights into tiny groups of 32, each with its own shared scale multiplier, and keeping sensitive attention and output layers at 6-bit (`64` rungs). Only after the whole `16.06 GB` slab physically shrinks to `4.92 GB` and locks cleanly into the MacBook Air's RAM bar do we name the technique (**quantization**) and decode **`Q4_K_M`** (`4`-bit, `K`-quant super-blocks, `M`edium mix with 6-bit protection).
- **What happens on screen *(Visual mechanism: 16-Bit Tape → 16-Rung Block Ladder)*:**
  - *One:* A single 16-bit binary bar (`-0.173828125`, 16 bit-cells) snaps onto a clean 16-notch ruler (`−8` to `+7`), shrinking into 4 bit-cells (`-3`).
  - *A few:* A row of 32 weights maps onto the 16-notch ruler cleanly—then **one** tall outlier weight (`+3.40`) enters, stretching the ruler until 25 smaller weights smash into notch `0` (highlighted in vermilion error). A clean divider cuts the weights into small 32-weight blocks, each getting its own local `scale` tag; the small weights immediately spread back out accurately across the 16 rungs.
  - *All:* Zoom out to all 32 transformer layers: most bands compress to `4-bit`, selected sensitive bands stay slightly thicker at `6-bit`, and the full slab smoothly collapses from `16.06 GB` → **`4.92 GB`**, dropping inside the `16 GB` MacBook Air bar with **`~6.5 GB`** free. Label **`Quantization · Q4_K_M`** locks in.
- **Numbers shown:** `16 bits` (`65,536` steps) → `4 bits` (`16` steps) · `32` weights/block · `6 bits` (`64` steps) on sensitive layers · `~4.9 bits/weight` average · `16.06 GB → 4.92 GB` (`3.3×` smaller).

---

### Beat 3: The Speed Wall—Why Bandwidth Beats Compute (`4:15–6:05` · 1:50 · ~285 words)
- **Opens with problem:** Our `4.92 GB` model fits comfortably on the M4 MacBook Air—a chip capable of trillions of math operations a second. Yet it writes at only **~19 tokens a second** (and if a bigger model spills onto the SSD, speed collapses to under 1 word a second). What is making a fast processor wait?
- **Lands on fix:** Generating **one single word** requires streaming the **entire `4.92 GB` file** from memory to the compute cores, doing one quick multiply per weight, and throwing the weight away until the next word. So speed is governed by **memory bandwidth ÷ file size**—which also explains two huge surprises: (1) 4-bit quantization made the model **3× faster** too, and (2) why a Mac's unified memory and an NVIDIA GPU's private VRAM trade capacity against pipe width.
- **Narration gist:** Follow a single output word (`"Rayleigh"`) being born: to compute it, the chip must haul every single byte of all 32 layers—`4.92 GB`—across the laptop's `120 GB/s` memory bus, taking at least `41 milliseconds` before the next word can even start (`~18–20 tok/s` in practice). Because the math cores finish almost instantly and sit idle waiting for the next batch of weights, raw chip speed barely moves the needle; widening the pipe (`1,008 GB/s` on an RTX 4090) multiplies speed to `150+ tok/s`, while spilling even part of the file onto a `~3 GB/s` SSD bottlenecks the entire chain to `< 1 tok/s`. Crucially, point out that even if the 16-bit `16.06 GB` file *had* fit, moving 3.3× more bytes per word would have crippled the same laptop to `~6 tok/s`—so quantization solved size and speed in one stroke.
- **What happens on screen *(Visual mechanism: Live Byte-Bus Pipeline + Hardware Cutaway)*:**
  - *One:* One output token pops out only after a continuous `4.92 GB` ribbon of weight blocks finishes streaming through a `120 GB/s` bus pipe (`41 ms` stopwatch).
  - *A few:* Three tokens tick out rhythmically (`19 tok/s`), each triggering a fresh full pass of the `4.92 GB` ribbon—while a tiny `Compute Cores` gauge stays mostly idle (`~15%`) and the `Memory Bus` gauge pins at `100%` in vermilion. Only then does the term **`Memory Bandwidth`** appear.
  - *All (3-way speed comparison):* Side-by-side wire widths moving the same `4.92 GB` ribbon: M4 MacBook Air (`120 GB/s` → `~19 tok/s`), RTX 4090 (`1,008 GB/s` → `~150+ tok/s`), and SSD overflow (`~3 GB/s` → `< 1 tok/s`), plus the `16.06 GB` unquantized ribbon crawling on the `120 GB/s` bus (`~6 tok/s`).
- **[3D OBJECT CANDIDATE #1 — Unified Memory vs. Discrete GPU Cutaway, ~20 s inside Beat 3]:**
  - *Why 3D is clearly better than flat 2D here:* Flat 2D box diagrams make "VRAM", "system RAM", and "unified memory" look like interchangeable rectangles, which is why beginners keep buying 64 GB of PC RAM expecting a 12 GB GPU to run 40 GB models. A single clean isometric 3D hardware cutaway—**Apple M4 chip** (GPU cores sitting millimetres from shared `16 GB` memory packages on one wide bus) next to a **PC motherboard** (GPU + tiny ultra-wide `24 GB` VRAM stack separated by a long, narrow PCIe bridge from `64 GB` system RAM)—makes the physical distance, private capacity limit, and spill penalty visually undeniable in five seconds.
- **Numbers shown:** `4.92 GB / token` · `120 GB/s ÷ 4.92 GB ≈ 24 tok/s` max → `~19 tok/s` real · `16.06 GB` → `~6 tok/s` · RTX 4090 `1,008 GB/s` (`~150+ tok/s`) · SSD `~3 GB/s` (`< 1 tok/s`).

---

### Beat 4: The Hidden Memory Bomb—Prefill, Decode, and the KV Cache (`6:05–7:45` · 1:40 · ~255 words)
- **Opens with problem:** Everything works smoothly on short prompts. Then you paste a 50-page document—first the laptop pauses dead silent for several seconds, and later, as the chat grows long, generation slows to half speed and finally freezes or crashes—even though the model file is still `4.92 GB`. What just ate the remaining `6.5 GB` of RAM?
- **Lands on fix:** First distinguish **prefill** (reading all prompt tokens in one parallel batch—why pasting pauses while saturating the math cores) from **decode** (writing one word at a time). Then show the real RAM hog: to avoid recomputing attention over every earlier word on every step, the runner saves two small vectors per token—its **Key** and **Value** (`128 KiB/token` in Llama 3.1 8B)—creating the **KV cache**, which grows to **`16 GB` at 128K context** (over 3× heavier than the model itself!). Close with the two fixes built into modern models and runners: **Grouped-Query Attention** (already cut it 4×) and **KV-cache quantization** (the `Q8`/`Q4` cache toggle in local apps).
- **Narration gist:** When you paste a long prompt, the chip processes all input tokens together in one big matrix pass, reusing each weight across hundreds of words—so compute cores finally hit 100% (that brief pause before word one is **prefill**). Once replies start one word at a time (**decode**), every new word has to attend to every previous word; rather than recalculating the whole conversation every time, the engine caches each token's Key and Value vectors (`128 KB` per token) right in RAM. Show the exact math: `4,096` tokens cost just `0.5 GB`, `32,768` tokens cost `4.0 GB` (nearly doubling what the memory bus must haul per word, cutting speed in half), and dragging the slider to the advertised `128K` max demands `16 GB` for conversation memory alone—pushing weights onto the SSD unless you shrink the cache itself with 8-bit or 4-bit KV quantization.
- **What happens on screen *(Visual mechanism: Token-Card Rail Filling the RAM Bar)*:**
  - *One:* First, a quick 12-second split shows 500 prompt tokens hitting one weight pass together (`Compute 100%` → **`Prefill`**) before switching to 1 token per pass (`Bus 100%` → **`Decode`**). Then **one** processed token stamps two neat cards (`K` + `V` = `128 KB`) onto the open `6.5 GB` space beside `4.92 GB` in the MacBook Air's RAM bar.
  - *A few:* A `4,096`-token chat stacks into a modest `0.5 GB` tray (`~18 tok/s`); a `32,768`-token document swells it to `4.0 GB` (notice the bus now hauls `4.92 + 4.0 = 8.9 GB/token`, dropping the speed counter toward `~11 tok/s`). Only now does the label **`KV Cache`** appear.
  - *All:* A real LM Studio-style `Context Length` slider drags to `128K`: the KV-cache tray rockets to **`16.0 GB`**, physically shoving the `4.92 GB` model off the right edge of RAM onto `SSD Swap` as speed crashes to `< 1 tok/s`. Flipping a real `KV Cache Quant: Q4` toggle snaps the `16 GB` tray down by ~3.5× (`~4.5 GB`) so it fits back inside RAM.
- **Numbers shown:** `128 KiB / token` (`32 layers × 8 KV heads`) · `4K = 0.5 GiB` · `32K = 4.0 GiB` (`~8.9 GB` read/token) · `128K = 16.0 GiB` (>3× model size) · `4×` saved by GQA (`512 → 128 KiB`) · `Q4` KV cache (`~4.5 GiB`).

---

### Beat 5: Bending the Speed Wall—Mixture of Experts (`7:45–9:00` · 1:15 · ~195 words)
- **Opens with problem:** Even with 4-bit weights and KV control, our dense model faces an ugly law: double the parameters for a smarter model, and you cut generation speed in half because every word drags twice as many gigabytes across the memory wire. How are newer local models getting smarter *and* faster at the same time?
- **Lands on fix:** **Mixture of Experts (MoE)**—splitting each layer into many small specialist sub-networks (e.g., `128`) and letting a tiny router activate only a handful (e.g., `8`) per token. On a real model like `Qwen3-30B-A3B`, you store `30.5B` parameters in RAM (`~18.6 GB` at Q4) but read only **`3.3B` (`~2 GB`) per word**—breaking the speed wall while exposing the catch: it still needs all `18.6 GB` sitting in memory, so it doesn't break the capacity wall on a `16 GB` laptop.
- **Narration gist:** Show that a dense model forces every single weight to participate in every single word—even weights specialized in Python syntax while you're asking a history question. The architectural fix divides each layer into 128 small blocks behind a lightweight switch that picks just the 8 best-matching blocks for each token, leaving over 90% of the model untouched in RAM so only `~2 GB` crosses the memory bus per word. Point out the honest catch that trips up hardware buyers: because you never know which 8 blocks the *next* word will call, all 128 blocks (`~18.6 GB` for `Qwen3-30B-A3B`) still have to live in RAM—which is why a `32 GB` laptop flies through it while our `16 GB` MacBook Air still hits the capacity wall.
- **What happens on screen *(Visual mechanism: 128-Tile Router Switch)*:**
  - *One:* Token 1 (`"SELECT"`) enters a small router switch; vermilion traces fire into just **8** tiles out of a clean `16×8` (`128`-tile) layer grid while `120` tiles stay pale grey and motionless.
  - *A few:* Token 2 (`"FROM"`) and Token 3 (`"users"`) each light up a *different* set of 8 tiles; below, a live byte meter shows only `~2.0 GB` crossing the bus per token instead of `18.6 GB`. Label **`Mixture of Experts (MoE)`** appears.
  - *All:* Side-by-side comparison on RAM bars: `Llama 3.1 8B` (`4.92 GB` stored / `4.92 GB` moved per word) vs. `Qwen3-30B-A3B` (`18.6 GB` stored / `~2.0 GB` moved per word)—showing the `18.6 GB` block fitting inside a `32 GB` laptop (fast!) but still poking `2.6+ GB` past our `16 GB` MacBook Air's ceiling.
- **[3D OBJECT CANDIDATE #2 — Multi-Layer Sparse Routing Volume, ~15 s inside Beat 5]:**
  - *Why 3D is clearly better than flat 2D here:* Showing MoE on a single flat 2D grid makes viewers wonder why you can't just load the 8 active blocks. A translucent 3D stack of transformer layers (a solid rectangular volume representing `18.6 GB` of RAM) with a thin vermilion filament threading through only 8 tiny lit cubes per layer—while 90%+ of the 3D volume remains dark glass—communicates *simultaneously* that the whole volume must sit in memory while only a razor-thin sliver travels down the wire.
- **Numbers shown:** `128` experts/layer · `8` active/token · `Qwen3-30B-A3B`: `30.5B` total (`~18.6 GB` Q4) · `3.3B` active (`~2.0 GB` read/token).

---

### Beat 6: What Actually Disappears When You Shrink a Model (`9:00–10:15` · 1:15 · ~195 words)
- **Opens with problem:** Our `4.92 GB` model writes smooth, confident English at `19 tok/s`—yet every heavy user hits the same wall: on obscure facts or gnarly multi-step coding tasks, it slips where a giant cloud model holds firm. If grammar looks untouched, what intelligence actually vanished?
- **Lands on fix:** Separate **two completely different losses** viewers mix up: (1) **precision loss** (rounding noise nudging next-token probabilities—barely noticeable at `Q4_K_M`, catastrophic at `Q2_K` where one flipped token snowballs into nonsense), and (2) **parameter-capacity loss** (common grammar repeats millions of times in training and compresses easily into `8B` weights, while long-tail facts and simultaneous multi-step constraints run out of room and collide into plausible-sounding hallucinations).
- **Narration gist:** First isolate quantization by watching live next-token probability bars on a tight coding decision: at `16-bit`, the right token leads `54%` to `41%`; at `Q4_K_M`, tiny rounding error nudges it to `52%` vs. `43%` (still right); at `2-bit` (only 4 rungs!), rounding error swamps the margin (`44%` vs. `49%`), flipping one wrong token that derails every token after it. Then isolate parameter count (`405B` vs. `8B` at the same precision): grammar and common concepts appear so often during training that `8B` masters them completely—which is why small local models *sound* just as articulate—but rare trivia and juggling six constraints across a long codebase compete for too few weights, causing details to blur together. That explains exactly where local AI shines (private drafting, summarizing, routine code) and where giant models still earn their server racks.
- **What happens on screen *(Visual mechanism: Live Probability Bars + Knowledge-Packing Grid)*:**
  - *One:* One next-token bar chart for a tricky code line (`return n - 1` vs `return n`) shifts smoothly across three precision switches: `FP16` (`54% / 41%`, clean win) → `Q4_K_M` (`52% / 43%`, slight jitter, still wins) → `Q2_K` (`44% / 49%`, vermilion flip!)—immediately cascading into a visibly broken follow-up line.
  - *A few:* Transition to two dot-packing grids representing weight capacity: a large `405B` sheet where common grammar patterns (large sharp blocks) *and* rare specific facts (small crisp pins) sit well separated.
  - *All:* Compress those items onto an `8B` sheet: the big high-frequency grammar/logic blocks stay razor-sharp in dark ink, while the small rare-fact pins overlap and blur into vermilion interference rings (`Confident Guess`).
- **Numbers shown:** `FP16` (`65,536` rungs) vs. `Q4_K_M` (`16` rungs, ~1–2% benchmark drop) vs. `Q2_K` (`4` rungs, sharp collapse) · `405B` vs. `8B` (`50×` fewer parameters).

---

## 7. Ending: Recap & Callback (`10:15–11:00` · 0:45 · ~115 words)

- **Callback to opening:** Cut straight back to the exact `0:00` frame—the `16 GB` MacBook Air on cream paper, **Wi-Fi still switched OFF**, live prompt finished, and the same file row (`Llama-3.1-8B-Q4_K_M.gguf` · `4.92 GB`) centered on screen.
- **Visual recap (decoding the filename in 25 seconds):** As each piece of the filename and laptop spec lights up one last time in vermilion, its mechanical meaning clicks into place underneath (labels only, no narration captions):
  - **`8B`** → 8.03 billion weights (fluent prose & daily work; thin on rare facts & deep multi-step chains).
  - **`Q4_K_M`** → 32-weight block quantization to 4-bit integers with 6-bit protection (`16.06 GB → 4.92 GB`, 3.3× smaller *and* faster).
  - **`120 GB/s`** → Memory bus ceiling (`~19 tok/s` while weights + growing `128 KB/token` **KV cache** stay inside `16 GB` RAM—unless **MoE** reads a smaller slice).
- **Closing beat (gist, ~2 sentences):** Next time you stare at a download page—or a four-thousand-dollar hardware spec sheet—those cryptic tags aren't jargon anymore. Four physical numbers tell you, before you download a single byte, whether your laptop will fly, crawl, or run out of room.

---

## 8. Facts to Verify

| # | Claim / Number in Plan | Confidence | What to verify before locking script |
|---|---|---|---|
| 1 | `Llama 3.1 8B` has `8.03B` parameters, `32` layers, `4096` hidden dim, `32` query heads, `8` KV heads (`head_dim = 128`), `128K` (`131,072`) context, native `BF16` (`16.06 GB` decimal). | **sure** | Confirm `config.json` on Hugging Face (`meta-llama/Llama-3.1-8B-Instruct`); stay consistent on decimal GB (`10⁹`) vs. GiB (`2³⁰`) in on-screen math. |
| 2 | `Llama 3.1 8B` FP16 KV cache is exactly `128 KiB/token` (`0.5 GiB` at 4K, `4.0 GiB` at 32K, `16.0 GiB` at 128K), 4× smaller than without GQA (`512 KiB/token`). | **sure** | Exact arithmetic (`2 × 32 × 8 × 128 × 2 B = 131,072 B`). Double-check `Q4_0` KV-cache overhead in `llama.cpp` (`~4.5 GiB` vs. `4.0 GiB` at 128K). |
| 3 | `Llama-3.1-8B-Instruct-Q4_K_M.gguf` file size is `4.92 GB` (~4.9 bits/weight avg) and uses 256-weight super-blocks (8 sub-blocks of 32) with `Q6_K` on selected sensitive tensors. | **likely** | Check exact Hugging Face byte size on Bartowski/Unsloth `Q4_K_M` release (4.92 GB decimal vs. 4.58 GiB) and verify exact tensors promoted to `Q6_K` in current `llama.cpp` `quantize.cpp`. |
| 4 | `Llama 3.1 405B` in native 16-bit (`BF16`) is `~810 GB` of weights, requiring at least `11` NVIDIA H100 (`80 GB` VRAM) GPUs at native precision. | **sure** | Verify exact param count (`405.9B` → `811.8 GB`) and note in fact-check doc that 8×H100 (640 GB) servers run it in `FP8`, not `BF16`. |
| 5 | NVIDIA H100 server GPUs cost roughly `$30,000` each. | **likely** | Confirm typical 2023–2024 market price range (`$25k–$40k` depending on PCIe vs. SXM5) so `"thirty-thousand-dollar server chips"` is unimpeachable. |
| 6 | Georgi Gerganov released `llama.cpp` on March 10, 2023, running 4-bit quantized LLaMA-7B on an Apple Silicon MacBook. | **sure** | Check exact MacBook model used in the March 10, 2023 commit/demo (M2 Max MacBook Pro vs. base MacBook) — keep narration to `"on a MacBook"` so it stays strictly accurate. |
| 7 | `llama.cpp` sits underneath LM Studio and Ollama. | **likely** | **Important 2026 check:** Verify how much of Ollama's 2026 runtime still uses `llama.cpp` vs. Ollama's newer custom Go/`ggml` engine (adjust narration to `"that engine—or the format it created—still sits under..."` if Ollama fully migrated Llama 3.1 off `llama.cpp`). |
| 8 | Apple MacBook Air (M4) ships with `16 GB` unified memory at `120 GB/s` bandwidth, ~4–5 GB used by macOS, leaving ~10–12 GB usable for Metal/GPU allocation. | **likely** | Confirm macOS default wired-GPU cap (`iogpu.wired_limit_mb`, ~66–75% of RAM) on a real 16 GB M4 MacBook Air. |
| 9 | Real decode speed of `Llama-3.1-8B-Q4_K_M` on an M4 MacBook Air (`120 GB/s`) is `~18–20 tok/s` at short context, dropping toward `~11 tok/s` at 32K context, and `< 1 tok/s` if spilling to SSD (`~3 GB/s`). | **likely** | Run `llama-bench` once on a 16 GB M4 Air (and check exact M4 Air 256 GB vs. 512 GB SSD sequential/random read speeds) to quote measured numbers verbatim. |
| 10 | NVIDIA RTX 4090 has `24 GB` VRAM and `1,008 GB/s` bandwidth (~150+ tok/s on 8B Q4); RTX 5090 has `32 GB` and `1,792 GB/s`. | **sure** | Verify exact measured `llama.cpp` tok/s of `Llama-3.1-8B-Q4_K_M` on an RTX 4090 (typically ~145–165 tok/s). |
| 11 | `Qwen3-30B-A3B` has `30.5B` total parameters, `3.3B` active per token (`128` experts/layer, `8` active), and a `~18.6 GB` `Q4_K_M` GGUF file (`~2.0 GB` active bytes read per token). | **likely** | Confirm exact `Q4_K_M` file size on Hugging Face and check whether a newer late-2026 sibling (e.g., `Qwen3.5-35B-A3B` mentioned in coverage) is more recognizable—or keep `Qwen3-30B-A3B` for verified numbers. |
| 12 | `Q4_K_M` loses only ~1–2% on standard benchmarks relative to `FP16` on 8B models, while `Q2_K` degrades sharply; smaller models retain grammar/fluency well while losing long-tail factual storage and multi-step constraint reliability. | **likely** | Pull exact `llama-perplexity` / MMLU / HumanEval scores for `Llama-3.1-8B-Instruct` (`FP16` vs. `Q4_K_M` vs. `Q2_K`) and cite Allen-Zhu & Li (2024) knowledge-capacity scaling in production notes. |
| 13 | Beat 6's probability numbers (`54% / 41%` → `52% / 43%` → `44% / 49%`) are illustrative on-screen numbers, not a claimed benchmark average. | **unsure** | Either capture a *real* logits log from `Llama-3.1-8B` at `FP16`, `Q4_K_M`, and `Q2_K` on one real prompt (best—keeps "real artefact" rule 100% pure!) or state clearly in narration that it's one real/typical tight decision. |

---

## 9. Risks & What to Cut First

### Where this plan could bore
- **Beat 1 + Beat 2 back-to-back arithmetic (`0:44–4:15`):** Nearly 3.5 minutes on file sizes, bits, and rounding blocks before the laptop ever *generates a word*. **Mitigation:** Keep the live ticking token output visible as the goal, and make the outlier-weight collapse in Beat 2 dramatic (watch 25 weights smash visibly into zero and break an actual output sentence before block-scaling rescues it).
- **Beat 3 + Beat 4 hardware pacing (`4:15–7:45`):** Memory bandwidth and KV cache are both "RAM bottlenecks." If both use the exact same RAM-bar graphic, viewers will feel like the video is repeating itself. **Mitigation:** Strictly enforce two distinct visual mechanisms—Beat 3 is a **moving pipe/conveyor of bytes + 3D chip cutaway**, while Beat 4 is a **growing stack of Key/Value cards pushing the model off the shelf**.

### Where this plan could confuse
- **Prefill vs. Decode squeezed inside Beat 4:** Beat 4 already introduces KV cache, GQA, and KV quantization. Trying to teach batched matrix-multiply parallelism (prefill) in full detail in the same 100 seconds risks cognitive overload. **Mitigation:** Keep prefill to one crisp 12-second visual contrast (*"500 words hit one weight pass together → fast compute pause; 1 reply word per pass → slow wire wait"*) and give 85% of Beat 4 to the KV-cache rail.
- **Switching from `Llama 3.1 8B` to `Qwen3-30B-A3B` in Beat 5:** Introducing a second named model at minute 8 could break the single-running-example spell. **Mitigation:** Keep our `16 GB` MacBook Air as the constant stage, and introduce `Qwen3-30B-A3B` strictly as *"what happens when you try to beat the 8B speed limit on this exact same laptop."*
- **GB vs. GiB mismatch:** `16.06 GB` (decimal) vs. `16 GiB` (binary) causes nitpick comments in technical audiences. **Mitigation:** Pick one convention (decimal GB on screen, or round cleanly to `16 GB` / `4.9 GB` / `16 GB`) and never mix decimal and binary figures in the same equation.

### Where this plan could mislead
- **Oversimplifying `Q4_K_M`:** Showing only a flat 32-weight block with one scale actually describes `Q4_0`, not `Q4_K_M`. **Mitigation:** Show the 32-weight block + scale as the core mechanism, then add one clear 10-second visual step showing `Q4_K_M`'s mixed 6-bit protection on sensitive layers—true without drowning in super-block bitfields.
- **Implying quantization has zero hidden cost at `Q4_K_M`:** On code, math, and long-context needle-in-a-haystack tests, 4-bit *does* degrade slightly more than plain prose perplexity suggests. **Mitigation:** In Beat 6, explicitly say *"tiny rounding error—rarely fatal at 4-bit, occasionally visible on tight code or math, catastrophic at 2-bit."*
- **Ignoring active-weight vs. KV-cache bandwidth in Beat 4:** Saying *only* "it runs out of RAM and crashes" hides why long chats get slower *before* crashing. **Mitigation:** Show the bus meter ticking from `4.9 GB/token` up to `8.9 GB/token` at 32K context.

### What to cut first if it runs long
1. **Cut #1 — Prefill vs. Decode mini-sequence in Beat 4 (~20 s / ~50 words saved):** Go straight from *"Why do long chats stall?"* into the KV-cache cards piling up in RAM. The video loses the answer to *"why is there a pause before word 1?"*, which is nice-to-have, while keeping the entire RAM/speed/crash arc intact.
2. **Cut #2 — Grouped-Query Attention (GQA) backstory in Beat 4 (~15 s / ~40 words saved):** State `128 KB/token` as the real Llama 3.1 8B KV cost and show `KV Cache Quantization` as the fix, skipping the historical comparison to older `512 KB/token` multi-head attention models.
3. **Cut #3 — Compress Beat 5 (Mixture of Experts) from 1:15 down to a 35-second coda (~40 s / ~100 words saved):** If pacing still feels tight, trim the named `Qwen3-30B-A3B` comparison down to a brisk conceptual preview (*"newer models even split each layer into 128 blocks and read only 8 per word—faster, though all 128 still need RAM"*), keeping the full 10-minute spotlight locked onto `Llama 3.1 8B` on the `16 GB` MacBook Air.
