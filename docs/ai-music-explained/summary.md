# AI music, explained (pitch, 2026-12-18)

**Approved 2026-12-18**: the creator approved this angle and these beats, and the script is in script-v1.md. It is also the first video under the remake strategy:

- Take a new channel's hit format (Kind of Burgundy's "X explained in 12 minutes").
- Pick a topic its own audience asked for.
- Fix what its comments say is missing.

## Why this topic

- **The audience asked for it.** On Kind of Burgundy's diffusion video (169k), the creator asked "what should I explain next?". The top answer: "Suno and music generation models!"
- **People care.** AI-music videos get millions of views, from big and small channels alike:

| Views | Channel | Video |
|---|---|---|
| 5.5M | yikes | "I Tricked the Internet with a Fake AI Song" |
| 4.5M | Dan Dingle | "Laughing at TERRIBLE AI Music" |
| 2.1M | Rick Beato | "This AI Song Just Went Number 1" |
| 1.9M | Steve Terreberry | "AI Music is COOKED!" |
| 1.4M | gabi belle | "AI has already ruined music" |
| 1.2M | Adam Neely | "Suno, AI Music, and the Bad Future" |
| 1.1M | Mic The Snare | "The Subtle Clues That Give Away AI Music" |
| 837k | Cleo Abram | "AI Music, Explained with Spotify CEO" |

- **Nobody explains the machine.** I checked the transcripts of the top 17 (renders/youtube-research/coverage/ai-music/ plus Neely, Abram and Mic The Snare). They are reactions, tests, opinion and industry talk. None of them says "token", "codec", "transformer" or "spectrogram". The searches "how suno works" and "how ai music models work" return tutorials and tool reviews.

## Angle (one sentence)

To a computer, a song is 48,000 numbers a second. Suno can't predict that many, so it first squeezes sound into "tokens", then writes the song the way ChatGPT writes a sentence, one token at a time.

## Title options (Kind of Burgundy's format first)

- *AI Music Explained in 12 Minutes*
- *How AI Writes a Song in 30 Seconds*
- *A Machine Wrote This Song. Here's How.*

## What we fix from Kind of Burgundy's comments

| Comment (likes) | What we do |
|---|---|
| "confuses on the fifth minute", "only if you already had prior knowledge" | Carry **one song through every step**: chopped, tokenized, predicted, decoded. Introduce no new example after minute 2. |
| "how the prompt steers the image… push it to 20 mins" (11, the top comment) | A whole beat on how the words of the prompt (style and lyrics) steer every token. |
| "image of a balloon and of a fox, but how…" | A beat on mixing styles it never heard together, e.g. "a sea shanty about Wi-Fi in 80s synthpop". |
| "credit the 8 authors" (120), the Bahdanau history correction | Name the real models and their makers with dates: OpenAI Jukebox, Google MusicLM, Meta MusicGen, Suno's Bark. |
| "Are you an AI?", "slop" on both hits | **Open risk for us**: our narration is a cloned voice, so it's the creator's call how to handle that. |

## Beats (a fixed skeleton: one mechanism, low story load)

These are offered as structure; the creator directs the story.

1. **The hook: you can't tell.** A song plays.
   - 97% of 9,000 listeners couldn't tell AI from human (Deezer/Ipsos, Nov 2025).
   - On its peak days, more than half of all new uploads to Deezer are fully AI-made: about 90,000 tracks a day (June 2026).
   - Then the question, answered at once: *how does a machine write a song in 30 seconds?*
2. **The wall: too many numbers.** A song is a wave, measured 48,000 times a second, so three minutes is over 8 million numbers. A chorus repeats a minute after it first plays. No model can guess 8 million numbers one by one and keep the tune.
3. **Trick 1: sound becomes tokens.** A neural codec, a learned MP3, cuts the wave into frames.
   - In Meta's MusicGen: 50 frames a second, each frame written as 4 tokens, each token picked from a table of 2,048 sounds.
   - The first token is the rough sound, and each next one fixes what is left over.
   - Three minutes is now about 36,000 tokens: a book, written in an alphabet of sound.
   - Suno's CEO describes the same tokenize-then-predict idea; Suno's exact numbers are unpublished.
4. **Trick 2: next-token prediction.** The engine behind ChatGPT (a callback to Kind of Burgundy's transformer video). It guesses the next sound-token from everything before it, picks one, and repeats, 50 steps a second.
5. **How the prompt steers it.** The style text and the lyrics sit at the front of the sequence, so every guess looks back at them. Singing is just more tokens: the lyrics line up with the vocal tokens.
6. **Mixing what it never heard together.** Styles become directions it has learned, so it can blend them.
7. **Learning from millions of songs.**
   - Whose songs? The major labels sued Suno and Udio in June 2024.
   - Warner settled with Suno in November 2025, and licensed models are to replace the current ones in 2026.
   - Universal settled with Udio, while Universal and Sony fight on against Suno (status in 2026 to check).
   - This is told as a story beat, not a fairness debate.
8. **Back to sound.** The codec's decoder turns the tokens back into a wave. Then, briefly, the other family of models: diffusion, which starts from noise (Stable Audio). This is a callback to the diffusion video.
9. **The payoff: now you can hear it.** The giveaways of AI music come from the token squeeze: smeared cymbals, a shimmer in the high end, mushy reverb tails. *(To verify; Mic The Snare's "subtle clues" video got 1.1M.)* The video ends on the cases:
   - The Velvet Sundown: about 1M monthly Spotify listeners, admitted it was Suno.
   - "Walk My Walk": No. 1 on Billboard's Country Digital Song Sales, from roughly 2,500–3,000 downloads, Nov 2025.

## Visual core (readable with the sound off)

One waveform of one song stays on screen all video. It is cut into frames. Each frame turns into a stack of 4 coloured chips. The chips line up like letters in a sentence. The model adds chips one at a time, with a prompt card at the front of the row. The chips melt back into a wave. On screen: a counter for numbers per second (48,000 → 200 tokens), the token count, and a sample rate readout.

The look is open: our channel look (pencil drawing v2 / 3D) or Kind of Burgundy-style flat editorial. Our v3 look is already close to theirs.

## Facts

**Sourced**
- Suno's approach: tokenize, then predict with transformers, which Suno prefers over diffusion. Bark used EnCodec tokens. (Latent Space interview with Mikey Shulman, 2024)
- MusicGen numbers: 32 kHz, 4 codebooks, 50 Hz, 2,048 entries, delayed codebooks so there are 50 steps a second. (Meta audiocraft docs, arXiv 2306.05284)
- Deezer: 90k AI tracks a day in June 2026, over 50% of uploads on peak days, only ~0.5% of streams. The 97% figure is from the Ipsos survey (9,000 people, 8 countries).
- The Velvet Sundown: reports put its peak at 900k–1M monthly listeners; it admitted using Suno.
- "Walk My Walk": No. 1 on Country Digital Song Sales, from ~2,500–3,000 downloads. That chart counts downloads only.
- WMG settled with Suno and with Udio; UMG settled with Udio; UMG and Sony continue against Suno (all late 2025).

**To verify before a script**
- Whether codec artifacts cause the AI giveaways.
- The status of the label cases in 2026, and whether Suno's licensed models have launched.
- Release dates for Jukebox, MusicLM and Bark.
- Suno's current scale (users, songs a day).

Sources: [Latent Space: Making Transformers Sing](https://www.latent.space/p/suno) · [Meta MusicGen docs](https://github.com/facebookresearch/audiocraft/blob/main/docs/MUSICGEN.md) · [MusicGen paper](https://arxiv.org/pdf/2306.05284v1) · [TechCrunch: Deezer over 50%](https://techcrunch.com/2026/07/21/music-streamer-deezer-says-more-than-50-of-daily-uploads-are-ai-generated/) · [MBW: 90,000 AI tracks a day](https://www.musicbusinessworldwide.com/90000-ai-tracks-flood-deezer-daily-passing-half-of-new-music-uploads-for-the-first-time/) · [MBW: 97% can't tell](https://www.musicbusinessworldwide.com/50000-ai-tracks-flood-deezer-daily-as-study-shows-97-of-listeners-cant-tell-the-difference-between-human-made-vs-fully-ai-generated-music/) · [Rolling Stone: Velvet Sundown confirm AI](https://www.rollingstone.com/music/music-features/ai-band-the-velvet-sundown-confirm-ai-1235379354/) · [ABC: Walk My Walk](https://abcnews.com/culture/story/ai-generated-country-song-topping-billboards-country-digital-127445549) · [Billboard: Suno–Warner deal](https://billboard.com/pro/suno-warner-music-sign-ai-licensing-deal-settle-lawsuit/) · [Hollywood Reporter: Warner–Udio](https://www.hollywoodreporter.com/music/music-industry-news/warner-music-group-settles-lawsuit-udio-1236431207/)
