# Why "Transformers explained in 12 minutes" broke out, and how to test topics

Research 2026-12-06. Sources: YouTube Data API (search, videos, channels), TubeBuddy (outliers, tag scores), yt-video-analyzer download (transcript, frames, 233 comments).

## The video

`Pj70LdIwEpo`, Kind of Burgundy. Published 2026-11-29; **404k views in 7 days**, 5.2k likes (1.3%), 233 comments, 12:06.

- **Channel:** started October 2026, 17 videos, 3,800 subscribers now (most of them from this video). Its other long videos got **68 to 2,000 views**. The next one, "Decision models explained in 14 minutes", has 68. A Short using the same hook ("What does the T in ChatGPT stand for?") got 126. So the channel, the style and the hook were all the same, and only one video took off.
- **Hook (0:00–0:40):** "You've typed ChatGPT a thousand times. What does the T stand for?" Then the backstory: a 15-page paper from 2017, eight authors, and the conference gave it a poster instead of a talk. Then the promise: "in the next 12 minutes you'll know how it works". The hook asks a question the viewer can't answer, and it's about a product they use every day.
- **Narration:** calm, about 160 wpm, no hype. There's no definition at the start. Each idea comes in as the fix for a problem: the RNN forgets, the RNN is slow, a token has the same embedding in every sentence, attention can't add facts. One example sentence ("the animal didn't cross the street because it was too tired / wide") runs through the whole middle, and it ends on the title's backstory (Llion Jones took the phrase from the Beatles).
- **Visuals:** three colours only (cream paper, burgundy, near-black), serif display type, engraving-style illustrations for people and places, real logos, and real numbers on screen (75% / 17%, 512 dimensions, 3.5 days, 200M → 175B). The picture changes about every 3 s, and the token row is the same object all the way through.
- **Thumbnail:** an engraved portrait of Ilya Sutskever next to "Attention is all you need." set in serif. The word "Transformers" is nowhere on it, which avoids the robot-movie confusion two commenters admitted to.
- **Comments:** the top one (73 likes) says it plainly: *"In today's AI slop world… you can tell this video is created by a human."* Others: "best video on the subject" (71) and "the visual breakdown of attention" (56). The quality is what viewers noticed and praised.

### Why an "exhausted" topic still gets views

The topic is exhausted for creators, not for viewers. The demand is huge and keeps renewing. 3Blue1Brown's transformer chapter has 11.8M views, StatQuest's has 1.2M and IBM's has 860k. Every month brings people who have just started using ChatGPT and have never watched any of them. YouTube judges whether *this viewer* has seen a video like it, not whether the topic is new. Most people haven't.

What's actually rare is a **recent, short, well-made** version. Across 490 English AI-explainer uploads since 2026-08-01 (API, sorted by date, for 6 queries):

| Subscribers now | Videos | Median views | 90th percentile | Over 100k |
|---|---|---|---|---|
| under 1k | 410 | **8** | 86 | 0 |
| 1k–10k | 45 | 85 | 7.6k | 3 |
| 10k–100k | 19 | 353 | 19k | 0 |
| 100k+ | 16 | 21k | 278k | 3 |

(Subscriber counts are today's, so channels that broke out have already moved up a row. The real chance for a tiny channel is a little better than the first row suggests, but the median really is single digits.)

The small channels that broke out this year on the same topic all look premium and hand-made: Visual AI 193k, The Architecture Layer 192k, Silicon Up Close 250k and Kind of Burgundy 404k. The many that didn't break out use stock-looking or AI-slideshow visuals and generic titles.

TubeBuddy (VisuPlain, volume/competition out of 100): "transformers explained" 29/84, "what is a transformer" 81/94, "how chatgpt works" 88/92, "large language models explained" 89/80. Every phrase people actually search is highly competitive. Like our earlier videos, these hits come from Browse and Suggested (next to 3b1b and IBM), not from search.

**Takeaway:** pick topics with huge, evergreen demand, even if they've been done. Make the clearly best-looking, freshest short version of one, and package it around a famous artefact or person instead of the category word.

## The launch experiment: 3–5 videos on the same day?

As a test, no. Here's why:

1. **One video per topic can't separate signal from luck.** Views follow a power law: for small channels the median is 8 and the top is hundreds of thousands. Kind of Burgundy is the proof, with the same style and hook giving 68 views on one video and 404k on another. Five videos is five lottery tickets, not a measurement.
2. **Same-day uploads aren't independent.** YouTube says it judges each video on its own performance, and there's no daily cap on recommendations. But videos on one channel are first shown to the same viewers, and the Home feed spreads out how many videos from one channel a person sees. The videos would take test viewers from each other, so their results would affect one another.
3. **Notifications are capped at 3 a day per channel.** That doesn't matter at 32 subscribers.
4. **Same topic on one channel is the worst version.** You'd measure how the videos cannibalise each other, not which is better. Re-uploading the same content to several channels counts as repetitive content under YouTube's spam policy.

### What to run instead (about 2 weeks)

**A topic sprint:** 4 short videos (5–7 min). Keep everything the same except the topic: the same look (the editorial paper style that already works for us), the same narration voice and the same thumbnail grammar. Post **one every 3 days**, so each video gets its own clean first-72-hour test window on Home.

Measure each one with the Analytics API (the sign-in already works) and compare **on the same surface**:

- engagedViews from `what-to-watch` (Home) in hours 0–72. Raw views don't work because they count autoplay ([[v3-launch-numbers]]).
- Whether Home views **grow on days 3–5 or stop.** A small channel's video gets a 4–5 day Home test. Growing means it passed.
- Average percentage viewed and the retention at 30 s.
- Which videos feed it Suggested traffic (`insightTrafficSourceDetail`). This tells us whose neighbourhood YouTube placed it in.

Pick topics like this one: evergreen with mass demand, a recent small-channel breakout as proof, and a check of the failed uploads too, sorted by date and not by views.

**Packaging tests run inside a video,** with Studio's Test & compare (2 thumbnails, not 3: the CPU video showed about 8.5k impressions are needed per variant). That's the only clean A/B test YouTube offers.

**Shorts are not a test for long-form topics.** Kind of Burgundy's Short with the exact same hook got 126 views while the long video got 404k.

## Sprint topics (picked 2026-12-06)

I screened 24 candidate topics with the API. For each one I counted proven hits (views-sorted, last 12 months) and the failures (date-sorted, small channels since mid-September). Then I checked TubeBuddy. Four topics have huge evergreen demand, few recent good versions, and suit our 2D editorial look.

| # | Topic | Proof of demand | Recent small uploads (median / best) | TubeBuddy (vol/comp) | Hook artefact for the thumbnail |
|---|---|---|---|---|---|
| 1 | **How AI actually learns** (training, backprop) | Anthropic/ARC 3.7M, Science Simplified 2.4M, Silicon Up Close 250k (20k subs), The Gradient Descent 100k (11k) | 12 / 499 | how does ai learn 86/80, how neural networks learn 0/7 | Hinton (2024 Nobel). Hook: "Nobody taught ChatGPT English." |
| 2 | **How AI makes images** (diffusion) | 3b1b/Welch Labs 2.3M; no good small-channel version found, since the top results are all tool tutorials | 14 / 305 | how does ai generate images 34/31 (Very Good), diffusion models explained 48/57 | One image half pure static, half picture. Hook: "Every AI image starts as noise." |
| 3 | **Why AI runs on GPUs** (CPU vs GPU) | Tradeoff Layer 2.5M (17k subs), Bits & Bytes Unpacked 954k (8k subs, 10 videos), Branch 3.4M | 38 / 3k | cpu vs gpu 67/81, why ai uses gpus 31/57 | A gaming card next to a data-centre rack. Reuses the CPU/RAM video models. |
| 4 | **How compression works** (zip, JPEG) | 3b1b compression video 1.9M (out 2026-11-17, still rising), Tastemaker Design 620k (28k), Every File Format 276k | 25 / 7.5k | zip bomb 26/73, how jpeg works 39/66 | 42.zip: "42 KB → 4.5 PB". The zip-bomb video (Dinjik) already sent 45 of the CPU video's 77 Suggested views. |

Order: 4 → 3 → 1 → 2. Compression goes first to ride the new 3b1b video while it's still rising. GPUs reuse models we already have. The two AI topics come last.

**Rejected:**
- "What happens when you type a URL": no hit above 44k, median 8.
- "How the internet works": a 3D version got 747k on 2026-11-13, so it's too fresh.
- HTTPS/public-key: hits are only 150–184k, and passkey videos dominate.
- GPS, Bitcoin, money creation, search engines, Fourier, embeddings: no small-channel hit, or results flooded with product and tutorial videos.
- Transformers itself: Kind of Burgundy just made the definitive recent version.

## What VisuPlain's own numbers say (Analytics, through 2026-12-05)

| Video | Views | Engaged | Likes / engaged | Home engaged rate | Retention vs similar videos at 5% / 10% / 50% |
|---|---|---|---|---|---|
| Is the Stock Market Random? (10 min) | 108 | 41 | 4.9% | 21/85 = 25% | 0.39 / 0.55 / 0.17 |
| What Actually Happens When You Tap Like (16 min) | 594 | 252 | 4.8% | 63/362 = 17% | 0.37 / 0.51 / 0.61 |
| Why AI Is Eating All the World's RAM (9 min) | 202 | 54 | 1.9% | 29/164 = 18% | 0.30 / 0.29 / 0.36 |
| Every AI Model Explained (24 min) | 334 | 149 | 14% | 70/245 = 29% | 0.56 / 0.60 / 0.38 |

"Retention vs similar videos" is relativeRetentionPerformance, where 0.5 means average. "Home engaged rate" is engaged views ÷ views on the Home feed.

- **The people who watch do like it.** Likes per engaged viewer run 2–5%. Kind of Burgundy's runs about 1.3% of all views. There are no comments because a few hundred viewers rarely leave any.
- **The loss is in the first minute and on Home.** Only 17–29% of Home views become engaged views. In the first 5–10% of each video, retention is below similar videos (0.3–0.55). Viewers who get past that stay: the CPU video is at 0.61 at the halfway point. Earlier finding: that video states its title's claim only at 0:28.
- **What this rules out:** the story and the look are not failing the viewers who stay. The opening, the packaging and the length (16 and 24 min with no audience yet) are what's losing people.

## The plan: four videos, four approaches

A full style change on gut feeling would be one more guess. Instead, the sprint tests **different approaches** in one go. Each topic comes from the vetted list above, so the demand behind them is comparable. Each video uses a different format. They're judged on **per-viewer rates**, which are meaningful with a few hundred viewers, not on view counts, which are luck.

| Order | Topic | Approach | What it borrows |
|---|---|---|---|
| 1 | How compression works | **Editorial explainer:** 2D paper, three colours, one running example, real numbers on screen | Kind of Burgundy |
| 2 | Why AI runs on GPUs | **Industry story:** a dated paradox in the first 5 s, each technology arrives as the fix to a crisis, real photos/footage and logos | Tradeoff Layer (2.5M) |
| 3 | How AI actually learns | **Live experiment:** one tiny network trained on screen, its numbers changing while you watch, one → few → all | 3b1b and our "things, not charts" rule |
| 4 | How AI makes images | **Our current 3D look** with the new opening rules (the control) | VisuPlain v3 |

**The same in all four:** 8–10 minutes, the same voice, and the title's claim shown and said in the first 5 s with no preamble. The thumbnail shows one famous artefact plus 2–4 words, and gets a two-thumbnail Test & compare.

**Measured at 72 h and 7 days:** relative retention at 30 s and 60 s, Home engaged rate, likes per engaged view, and whether Home views grow on days 3–5.

**Cadence:** one video every 3–4 days, so about two weeks in all.

**Decision:** the approach with the best 30-second retention and Home engaged rate becomes the channel's format for the next four videos. Those four then test the next variable, which is the voice. If no approach beats today's 0.3–0.55 at the opening, the problem is packaging and topic reach, not format, and we go back to thumbnails and titles.

## Sources

- Data: scratch scripts (API search with failure counts, TubeBuddy), yt-video-analyzer `downloads/Pj70LdIwEpo/`
- [YouTube's recommendation system](https://support.google.com/youtube/answer/16533387)
- [Upload schedule tips](https://support.google.com/youtube/answer/13616979)
- [YouTube performance FAQ](https://support.google.com/youtube/answer/141805)
- [Social Media Today: YouTube answers questions on distribution](https://www.socialmediatoday.com/news/youtube-answers-common-questions-on-video-discovery-and-distribution/588415/)

## Copies of Cloud X Berry's Backend video (checked 2026-12-06)

The original was "I Bet Nobody Has Ever Explained the Backend Ecosystem Like This Before", 651k views from 111k subscribers. It is itself a redo of an older format: SuperSimpleDev's "Backend web development – a complete overview" (2021) has 3.05M views.

| Copy | Subscribers | Views | Look |
|---|---|---|---|
| The Coding Gopher (same title) | 93.6k | 14.7k | dark diagram UI |
| Swag Professor ("…in 5 Minutes") | 9.4k | 10.8k | dark, bright cards |
| Lifetechfacts | 4.1k | 9.5k | face cam + dark cards |
| Velum Theory ("the only backend video…") | 2.6k | 8.0k | white flat diagram |
| UNPACKD | 3 | 65 | navy blueprint, polished |
| Tequarious | 35 | 34 | full 3D renders |
| Sharan Labs | 659 | 28 | white/orange, real code, a learning order |

Storyboard frames of all of them: renders/youtube-research/backend-copies-2026-12-06.jpg.

- **Production quality did not decide the views.** The best-looking copies (3D, blueprint) got 34–65 views. Even a 94k-subscriber channel got only 14.7k. Views followed subscribers and the title, not the visuals.
- **Viewers notice copies.** "Copying Cloud X Berry?", "So this your content or cloud x berry?". A copied title template is a liability.
- **What viewers praise in the originals:** problem → tool, one step at a time ("then scale, then solve the next problem with the next tool"). Terms put into context. "Questions I was afraid to ask." No second wasted.
- **Gaps viewers named on the 651k hit (our opening):**
  - Failure cases: "if the message queue fails after the order is placed, is the user told?"
  - Choices: "which is the best choice and when".
  - Missing pieces: CDN, API gateway, REST vs gRPC, rate limiting.
  - The request going through each layer.
  - One project built with all of it.
  - Factual slips (hosting).
  - One "this is an AI voice" complaint.

## The four sprint topics: what others did (checked 2026-12-06)

**Method.**
- **Sample:** 16 API searches (4 per topic, by views and by relevance since 2025) gave 1,256 videos. From those I kept on-topic English long-form explainers and took the top 32 per topic (128 in all).
- **Style labels:** I labelled each video's style from three frames at 25/50/75% of its length. The sheets are in renders/youtube-research/styles-*.jpg, one row per video, coded c/g/l/d + rank.
- **Close reading:** for 23 leaders I read the top 200 comments and the first 30 s of the transcript.
- **Metric:** views ÷ channel subscribers, meaning how far a video travelled beyond its own audience.
- **Caveats:**
  - Small samples (n = 1–17 per cell).
  - The style labels are mine.
  - Search results only show survivors.
  - The ratio favours small channels.

  Read the numbers as direction, not proof.

### Style vs reach (128 videos; median views ÷ subscribers)

| Style | All | Channels < 100k subs | Where it wins |
|---|---|---|---|
| Simulation / live experiment ("AI learns to…", a real file exploding) | 10.8 (n 9) | 104 (n 3) | AI learns, compression |
| Illustrated / cartoon (Tradeoff Layer, Crayon Capital, CGP Grey) | 11.8 (n 11) | 20 (n 6) | GPUs |
| Screen / code / paper | 5.7 (n 8) | 7.1 (n 5) | building from scratch |
| 3D rendered hardware (Branch, Silicon Up Close) | 4.3 (n 6) | 5.9 (n 3) | GPUs |
| 2D diagram animation (3b1b style) | 1.0 (n 37) | 4.1 (n 10) | diffusion |
| Footage / news collage (CNBC, Vox) | 0.6 (n 9) | 0.8 (n 3) | big channels only |
| Host / face-led (lectures, talking heads) | 0.4 (n 48) | 1.7 (n 13) | big channels only |

- Host-led and news-collage videos travel only when the channel is already big.
- **Something happening on screen** (a simulation, a story with characters, a real thing being built) reached the most new viewers.
- For small channels, a 3b1b-style diagram sits in the middle.

### How the leaders hold the first 30 s
The leaders open by pointing at the actual thing, with a number, in sentence 1:
- **Dinjik (4.7M, 45k subs):** "This file weighs 42 kilobytes… you would get four and a half petabytes." Then he opens it live.
- **Branch, JPEG:** "46 megabytes… same image 4.1 megabytes. Can you see the difference?" Then a zoom.
- **3Blue1Brown:** "This is a 3." Also "This animation is previewing an algorithm… I promise we'll build up to it." The end state is shown first.
- **Welch Labs:** "This is the loss landscape of Meta's Llama 3.2."
- **Emergent Garden:** "You are currently watching a neural network learn."
- **Branch, GPU:** "How many calculations a second? 100 million? That's Mario 64… 100 billion? Minecraft." The guesses escalate.
- **Tradeoff Layer (2.5M, 17k subs):** "For 10 years Google built a chip it never sold." Then a dated paradox, then 2013.

The weak openings define a term ("Machine learning is a branch of AI…") or think aloud ("generating images using diffusion, what is that?").

### What comments say is missing, by topic
- **Compression:**
  - How variable-length codes know where one symbol ends (people get stuck).
  - Who decided what JPEG throws away.
  - How a zip bomb is made without petabytes of disk, and what happens if you only look inside.
  - "Can you see the difference? No, the video is compressed too": show it zoomed.
  - JentGent (387k) was "too fast; goals not written on screen" (178 likes).
  - Viewers also want modern formats (HEIC/AVIF/JPEG XL).
  - The compression ↔ intelligence link fascinates them.
- **GPUs:**
  - Tradeoff Layer's top comments attack the voice ("can barely understand", "the voice cut is the problem"), despite its 2.5M views.
  - Factual slips get called out ("GPU showed up in the era of AI???", crypto left out).
  - Viewers want the CUDA/software moat, the matrix multiply shown for real (Fireship's 6:16 got 141 likes), and "how did we get here".
  - Branch: "didn't fully understand but couldn't stop watching".
- **How AI learns:**
  - The demand is for seeing it happen: "AI learns to X" videos are the top performers.
  - Viewers ask what the inputs are, how fitness or error is scored, and why it gets stuck (Welch's misconception video).
  - Many leave with "didn't understand 90% but loved it", so there's room for a version they actually understand.
  - Critics flag misleading 2D projections of the loss landscape.
- **Diffusion:**
  - The biggest gap is how the text prompt steers the image (three of Computerphile's top questions: 200 / 145 / 105 likes).
  - Then video and temporal coherence (156 likes on Welch/3b1b), and why "remove noise, then add some back".
  - "How can a 3.2 GB model make endless images?"
  - The math-heavy ones lose people ("enjoyed at 0.5× speed, didn't understand").

### What this suggests per video
- **Compression:** a live demo, not a static diagram. A real file on screen with real byte counters, and the algorithm run step by step on real text. A zip bomb unpacking as the hook. Write the goals on screen, and pace for the prefix-code question.
- **GPUs:** illustrated story characters or 3D hardware. The desk/news collage is the weakest style here. Get the voice clean and the facts right (crypto, CUDA).
- **How AI learns:** a watchable simulation. Something learns a task on screen with its numbers visible. This matches the sprint's "live experiment" plan. A drafting-sheet still can be the look, but the core must move.
- **Diffusion:** 2D or minimal animation of the image coming out of noise, with the prompt's steering as the centre. That's the gap viewers keep asking about.
