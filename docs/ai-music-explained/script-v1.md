# AI Music Explained (script v1, 2026-12-18)

The creator approved the angle and the nine beats on 2026-12-18 (pitch: summary.md). This draft is written inside those beats. **Board: `ai-music-explained`**, built by `scripts/ai-music-board.mjs` (imported 2026-12-19; **voiced the same day: 6:57**, the promise done by 0:37, median pace 4.14 syllables a second, S05 p0502 and S06 p0601 re-taken for pace, 12 noisy clips cleaned; renders/voice/ai-music-explained/). Edit the script here and in the board script together, then re-run `node scripts/ai-music-board.mjs`. The board adds two pauses where the song plays (8 s in S04, 3 s in S21), and calls S08's table of 2,048 a tray and S24's tiles a floor, to match their iso shots.

**How to read the scenes**
- Each `say` is one narration part, under 300 characters, holding names as they are read.
- Each `see` line names the part it belongs to and the word the event lands on. It says what happens and what must be readable, not how it is drawn.
- On-screen text is limited to numbers, names, real documents and term names.
- Each scene's `camera` line says flat (front-on) or iso, and why.

**Look and camera (decided 2026-12-19):** the channel's pencil system, lane ai (sage), one bright colour a frame. The world is 3D, so the camera is not stuck front-on: the creator asked for isometric where it is needed.
- **Flat (front-on):** the outside world (real pages, documents, logos), anything read as a line (waves, spectra, the arc over the ribbon), and line weights that must be compared.
- **Iso:** the machine's inside, where depth carries meaning: the table of 2,048 tiles, the four stacked tables, the encoder–decoder loop, the book of tokens, the decoder's layers, and big collections (the crowd, the sea of songs, the style map, the wall of tracks).
- 11 of 25 scenes have an iso shot, mostly in runs (S08–S11, S13, S21–S22), so the switch is an event, not a flicker.
- A switch happens at a scene's start or on a dissolve or match cut (S12's bars → S13's pillars), never a camera swing. Inside a shot the camera only pans and zooms. No perspective moves.
- The same 3D forms (chips, the tray, the decoder) are used in both views, so a callback is the same object.

**The running example:** one song, carried through every scene. The prompt is nine words: *an eighties synthpop sea shanty about losing the Wi-Fi*. The song is three minutes long.

**Runtime:** ~1,100 words, about 6:40 of speech at our voice's ~165 wpm, plus ~12 s of the song playing: about 7 minutes. The title follows the real length: *AI Music Explained in 7 Minutes*. The heading times below are estimates.

---

## Hook (0:00–0:38)

### S01 `the-band` · The band that swore it was real
- camera: flat: a real web page is read front-on.
- say 1: In June 2025, a band called The Velvet Sundown climbs to almost a million monthly listeners on Spotify, while its bio swears it never uses AI.
- say 2: Then it admits that every one of its songs comes from an app called Suno.
- see 1 · "listeners": The band's real Spotify artist page. The monthly-listener count ticks up toward 1,000,000.
- see 1 · "swears": Their real bio line appears beside it: "Yes, We Are A Real Band & We Never Use AI #NeverAI".
- see 2 · "Suno": A line strikes through the bio, and the Suno logo arrives beside the page.
- on screen: The Velvet Sundown · the listener count · the bio line · the Suno logo

### S02 `nobody-can-tell` · 97 out of 100
- camera: iso: 9,000 figures read as a field only from above; the 97 out of 100 who turn to "?" show as an area of it.
- say 1: And almost nobody can hear it, because in a blind test with 9,000 listeners, 97 out of 100 can't tell which songs are made by AI.
- see 1 · "9,000": A crowd of 9,000 small figures, standing still.
- see 1 · "97": 97 of every 100 figures turn to a "?". Three stay lit.
- on screen: 9,000 · 97%

### S03 `the-promise` · Guesses and a fingerprint
- camera: flat: a row and the wave pouring out of it, read left to right.
- say 1: So how does a machine write a song in thirty seconds? It guesses, thousands of times in a row, and every song it makes carries a fingerprint that no listener can hear. Here's how both of those work.
- see 1 · "guesses": A row of small chips is laid down fast, one at a time, and a sound wave pours out of the end of the row.
- see 1 · "fingerprint": For one moment a faint comb of evenly spaced spikes glints along the wave, then hides.
- on screen: none

## One song (0:38–0:57)

### S04 `our-song` · Nine words in, three minutes out
- camera: flat: the prompt box and the waveform.
- say 1: Let's follow one song all the way through. We type nine words: an eighties synthpop sea shanty about losing the Wi-Fi.
- say 2: Seconds later, this is what comes out.
- see 1 · "nine": The prompt is typed into a box. Small numbers 1–9 mark the words.
- see 2 · "comes": **The song plays for 8 seconds, with no words over it.** Its three-minute waveform scrolls by.
- on screen: the prompt · 3:00

## The wall (0:57–1:37)

### S05 `a-song-is-a-wave` · Almost eight million numbers
- camera: flat: a wave and its dots are a line.
- say 1: To a computer, this song isn't notes or words. It's a wave, the shape of the air pushing on your ear, and the computer measures that shape 44,100 times every second.
- say 2: Each measurement is a single number, so our three-minute shanty is almost eight million numbers in a row.
- see 1 · "wave": A zoom into our song's waveform until the single measurements show as dots on thin stems.
- see 1 · "44,100": A readout appears beside the dots: 44,100 / s.
- see 2 · "eight": A pull-out: the dots run together into one long ribbon. A counter rolls to 7,938,000.
- on screen: 44,100 / s · 7,938,000

### S06 `too-far-back` · A minute is 2.6 million numbers
- camera: flat: the ribbon and the arc over it.
- say 1: Now try writing that one number at a time. Every number has to fit the one before it, and the chorus has to come back a minute later, more than two and a half million numbers back.
- say 2: No model keeps a tune across a gap that long, so before a machine can write music, the music has to get much shorter.
- see 1 · "one": A cursor at the end of the ribbon adds dots one by one.
- see 1 · "chorus": An arc springs from the cursor back to the first chorus, far to the left. It reads 2,646,000.
- see 2 · "gap": The arc frays and snaps.
- see 2 · "shorter": The ribbon is gripped at both ends, ready to be squeezed.
- on screen: 2,646,000

## Sound becomes tokens (1:37–2:59)

### S07 `the-codec` · An MP3 that taught itself
- camera: flat: the codec box, the three model cards, the wave cut into 50 slices.
- say 1: That job belongs to a helper model called a codec, which works like an MP3 that taught itself how to compress.
- say 2: Suno keeps its exact model secret, but the idea goes back to OpenAI's Jukebox in 2020, then Google's MusicLM and Meta's MusicGen in 2023, and MusicGen's insides are public, so let's open it.
- say 3: It listens at a slightly coarser 32,000 numbers a second and cuts every second into 50 thin slices.
- see 1 · "codec": A box labelled codec. The ribbon runs into it.
- see 2 · "Jukebox": Three cards arrive in a row: OpenAI Jukebox 2020, Google MusicLM 2023, Meta MusicGen 2023, each with its logo.
- see 2 · "open": The MusicGen card opens, and its inside becomes the stage for the next scenes.
- see 3 · "32,000": The readout changes to 32,000 / s as the wave enters.
- see 3 · "50": One second of the wave is cut by 50 thin lines into slices.
- on screen: codec · the three model cards with years · 32,000 / s · 50

### S08 `one-slice` · 640 numbers, one token
- camera: flat, then iso at "2,048" (dissolve): the 640 dots are a line; the table of 2,048 tiles lies on the floor as a 64 × 32 tray, and the search sweeps across it.
- say 1: Take one slice, 640 numbers long. The codec squeezes it into a short description, then finds the closest match in a table of 2,048 little sound shapes, and keeps only that entry's number.
- say 2: That number is a token.
- see 1 · "640": One slice lifts out, and its 640 dots spread across the frame.
- see 1 · "squeezes": The dots press down into a short bar of a few values.
- see 1 · "2,048": A rack of 2,048 tiles. A search sweeps it, and one tile lights.
- see 2 · "token": A single chip drops out, carrying that tile's number (for example 1,409).
- on screen: 640 · 2,048 · the chip's number

### S09 `leftovers` · Four tokens, each fixing the last
- camera: iso: four trays stand one behind another, and the four chips stack into a column you can see is four high.
- say 1: One token gets the rough shape but misses the detail, so the codec measures what's left over and looks that up in a second table, then a third, then a fourth.
- say 2: That makes four tokens per slice, and each one fixes the mistake of the one before it.
- see 1 · "left": The slice and the token's rough shape are laid over each other. The gap between them glows.
- see 1 · "second": The glowing leftover goes to a second rack, which gives a second chip. Then a third and a fourth follow, each leftover smaller.
- see 2 · "four": The four chips stack into one column, read top to bottom 1–4 like a table's rows, the biggest correction on top (so S13's "each one just a step behind the last" holds).
- on screen: 1 · 2 · 3 · 4 on the racks

### S10 `how-it-learns` · Squeeze, rebuild, compare
- camera: iso: the encoder, the tokens and the decoder sit on the floor as one loop; the two waves compared on a card that faces the camera.
- say 1: Nobody writes those tables by hand. The codec learns them by squeezing millions of clips into tokens, rebuilding each clip from the tokens with its other half, the decoder, and adjusting itself whenever the copy comes out wrong.
- see 1 · "squeezing": A loop: a clip goes in, tokens come out, and a rebuilt clip comes back.
- see 1 · "decoder": The half that rebuilds is labelled decoder; it is the same box that returns in S21.
- see 1 · "wrong": The rebuilt wave is laid over the original. The red difference between them shrinks with each turn of the loop.
- on screen: encoder · decoder

### S11 `a-book-of-sound` · 36,000 tokens
- camera: iso: the rows of chips fold onto pages lying open like a book.
- say 1: So one second of music becomes 200 tokens instead of 32,000 numbers, and our whole shanty becomes 36,000 tokens, which is as long as a short book written in an alphabet of sound.
- see 1 · "200": The readout changes from 32,000 / s to 200 / s.
- see 1 · "36,000": The ribbon folds into rows of chips like lines of text on pages, and the counter shows 36,000.
- on screen: 200 / s · 36,000

## Next-token prediction (2:59–3:42)

### S12 `like-chatgpt` · Odds for the next chip
- camera: flat: the ChatGPT sentence and the odds over the slot read as a bar chart.
- say 1: And once music is written in an alphabet, a machine can write it the way ChatGPT writes a sentence.
- say 2: A transformer reads every token so far and gives odds for what comes next, not one answer but a score for all 2,048 entries.
- see 1 · "ChatGPT": The ChatGPT logo. A sentence grows word by word, and its words turn into a row of chips.
- see 2 · "odds": Above the next empty slot, 2,048 thin bars rise. A few are tall.
- on screen: the ChatGPT logo · transformer · 2,048

### S13 `pick-and-repeat` · 9,000 guesses
- camera: iso (match cut from S12's bars): the odds rise as pillars on S08's tray, so all 2,048 entries are on screen; the four rows' stagger shows as a staircase at the row's end. Still: renders/art-direction/ai-music/next-chip.iso.jpg.
- say 1: It picks one, adds it to the row, and asks again. With a clever stagger, MusicGen predicts all four token layers at once, each one just a step behind the last, so a second of music takes only 50 guesses, and a three-minute song like ours takes 9,000.
- see 1 · "picks": A tall bar wins, its chip drops into the slot, and new bars rise over the next slot.
- see 1 · "four": Four rows fill together on a staggered diagonal, each one step behind the row above.
- see 1 · "9,000": A step counter runs to 9,000.
- on screen: 50 / s · 9,000

### S14 `close-enough` · A minute is 3,000 steps
- camera: flat: S06's arc returns in S06's view.
- say 1: And the transformer looks back over the whole row at every step, so the chorus from a minute ago isn't two and a half million numbers away anymore. It's 3,000 steps back, close enough to remember.
- see 1 · "two": The snapped arc from S06 reappears, labelled 2,646,000.
- see 1 · "3,000": The arc shrinks and holds solid, now labelled 3,000.
- see 1 · "remember": The first chorus's chips light, and the new chorus's chips are laid in the same pattern.
- on screen: 2,646,000 → 3,000

## How the prompt steers it (3:42–4:55)

### S15 `words-to-numbers` · The prompt becomes numbers
- camera: flat: words in, columns of numbers out.
- say 1: Nothing so far tells it to write a sea shanty. That's the prompt's job, so our nine words go through a language model of their own and come out as rows of numbers the music model can read.
- see 1 · "shanty": The row of chips stops, waiting.
- see 1 · "numbers": The nine words from S04 pass through a box, and each comes out as a short column of numbers.
- on screen: the nine words

### S16 `cross-attention` · Which words matter right now
- camera: flat: the weight is each line's thickness, which reads only front-on.
- say 1: At every one of the 9,000 steps, the music model looks across at those words and weighs which ones matter right now. That look across is called cross-attention, and it's how nine words steer 36,000 tokens.
- say 2: When the next slice is a drum hit, eighties synthpop weighs most, and when it's the swaying melody, sea shanty takes over.
- see 1 · "across": Lines run from the slot being written across to the nine word columns. Each line's thickness is the weight.
- see 1 · "cross-attention": The term appears once, small, at the lines.
- see 2 · "drum": On a drum-hit slot, the lines to "eighties synthpop" turn thick.
- see 2 · "melody": On a melody slot, the lines to "sea shanty" turn thick.
- on screen: cross-attention · the nine words

### S17 `the-voice` · A voice is more tokens
- camera: flat: a typed line in, voice chips out.
- say 1: Our shanty has no singer, but Suno's songs do, and their lyrics steer the model the same way. Suno's open speech model, Bark, shows the idea: typed words go in, and the tokens of a voice saying them come out.
- say 2: So a singing voice is just more tokens, steered by the words.
- see 1 · "Bark": The Bark name with the Suno logo. A typed line goes in, and a row of voice chips comes out.
- see 2 · "singing": A sung line sits above its voice chips, word by word (not ours: our shanty is instrumental).
- on screen: Bark · the sung line

### S18 `never-heard` · A song that doesn't exist yet
- camera: iso: the map of styles lies on the floor, the two styles stand as far-apart markers, and the chip is pulled between them.
- say 1: So how does it write an eighties synthpop sea shanty when no such song exists? It never needs one, because from millions of songs it learns what each word does to the sound.
- say 2: Shanty pulls toward a swaying beat and a rolling folk tune, synthpop toward bright synths and big echoing drums, and asking for both pulls every step both ways at once.
- see 1 · "exists": A map of styles: "sea shanty" and "80s synthpop" are two far-apart points, with nothing between them.
- see 2 · "both": Two arrows pull the next chip toward each point.
- see 2 · "once": The chip lands between them, and the next one is pulled the same two ways.
- on screen: the style names on the map

## Where it learned (4:55–5:29)

### S19 `all-the-music` · Tens of millions of recordings
- camera: iso, then flat at "essentially" (dissolve): the sea of song tiles pours into the model; the court line is a document.
- say 1: All of that is learned from music, and a lot of it. In court in 2024, Suno says its model is trained on tens of millions of recordings, essentially all the music files of reasonable quality on the open internet.
- see 1 · "tens": A sea of song tiles pours into the model.
- see 1 · "essentially": The real line from Suno's August 2024 answer, with the court caption readable.
- on screen: the quoted line from the filing · Aug 2024

### S20 `the-labels` · Sued, then licensed
- camera: flat: logos and documents facing each other.
- say 1: The labels that own much of that music, Universal, Sony and Warner, sue Suno and its rival Udio in June 2024.
- say 2: Warner settles, and in September 2026 Suno releases version 6, trained on music licensed from Warner, BMG and Believe, and retires its older models, while Universal and Sony fight on in court.
- see 1 · "sue": Three label logos and the complaint's first page, facing the Suno and Udio logos.
- see 2 · "licensed": The Warner logo moves to Suno's side, and the BMG and Believe logos join it.
- see 2 · "retires": Cards for the older Suno versions fade out.
- see 2 · "fight": Universal and Sony stay facing Suno.
- on screen: Jun 2024 · Sep 2026 · v6 · the logos

## Back to sound (5:29–6:00)

### S21 `back-to-sound` · The decoder stretches it back
- camera: iso: S10's decoder, its layers as stages one behind another, the wave longer and finer after each.
- say 1: Back to our song: once the 9,000th guess is done, the decoder takes the 36,000 tokens and stretches them back into a wave, from 50 slices a second to 32,000 numbers a second, layer by layer, until the speakers can move the air.
- see 1 · "decoder": The chip rows feed into the decoder from S10.
- see 1 · "stretches": The wave grows in stages, each layer stretching it longer and finer.
- see 1 · "32,000": A readout climbs from 50 / s to 32,000 / s.
- see 1 · "air": The song plays for 3 seconds.
- on screen: 50 / s → 32,000 / s

### S22 `the-other-way` · Diffusion, the other family
- camera: iso: a slab of noise the song's length clears everywhere at once, then the same decoder as S21.
- say 1: Not every model writes left to right, and the one that made our shanty doesn't. A rival model, Stable Audio, starts from pure noise and cleans the whole song at once, step by step, the trick image generators use, and then a decoder stretches the result back into sound.
- see 1 · "shanty": Our song's waveform from S04, with the Stable Audio name beside it.
- see 1 · "noise": A block of noise the length of the song clears into structure everywhere at once.
- see 1 · "decoder": The same decoder stretch as in S21.
- on screen: Stable Audio

## The fingerprint (6:00–6:48)

### S23 `the-mark` · Evenly spaced spikes
- camera: flat: a spectrum, the comb and a ruler are lines; the paper's title page.
- say 1: And the codec's stretch leaves a mark. In 2025, researchers at Deezer show that each of its stretching layers adds tiny, evenly spaced spikes across the sound's pitches, like the teeth of a comb, far too quiet for anyone to hear.
- see 1 · "mark": The wave turns into its spectrum, low to high frequencies, left to right.
- see 1 · "spikes": A comb of tiny, evenly spaced spikes rises out of the spectrum.
- see 1 · "teeth": A ruler shows the gaps are all equal.
- on screen: the Deezer logo · the paper's title, "A Fourier Explanation of AI-music Artifacts"

### S24 `the-check` · 99 out of 100
- camera: iso: a floor of song tiles, a scan sweeps across it, and the AI-made ones flag up.
- say 1: A simple check that looks only for those spikes catches AI-made tracks more than 99 times out of 100 in their tests, and the spikes show up in songs from Suno and Udio too.
- see 1 · "99": A scan passes over a wall of song tiles, and the AI-made ones flag.
- see 1 · "Udio": The comb lights on tracks under the Suno and Udio logos.
- on screen: 99%

### S25 `the-close` · Signed in every second
- camera: flat: the callbacks (the crowd, the band page, the song with its comb) seen front-on, as an ending.
- say 1: So 97 out of 100 listeners can't hear the difference, while on its busiest days more than half the new music arriving at Deezer is made by AI, and Deezer marks those albums, The Velvet Sundown's included, as AI-generated.
- say 2: And behind the scenes, a three-minute song from a token model comes down to the same recipe: nine words, 9,000 guesses, 36,000 tokens, and one decoder that signs every second of it.
- see 1 · "half": The crowd from S02 (97% "?") beside a Deezer daily-upload counter passing 50%.
- see 1 · "marks": The Velvet Sundown page from S01, now with an AI-generated tag.
- see 2 · "signs": S13's row of chips pours out its wave, with the comb glinting along its whole length. Readouts: 9 · 9,000 · 36,000.
- on screen: 50% · AI-generated · 9 · 9,000 · 36,000

---

## Production notes
- **The song (decided 2026-12-19): Stable Audio 3 Medium, on our laptop, instrumental.** `scripts/ai-music/song-gen.mjs` makes three-minute takes in about 11 s each (renders/sound/ai-music/gen/). The "exact" takes use only the nine words, so S04's "we type nine words" stays true; the "rich" takes add instruments and form, and are a fallback. The creator picked **take 3** (`exact-3`, seed 3) by ear from renders/sound/ai-music/audition.mp3; it is saved as renders/sound/ai-music/shanty.wav (3:00, 44.1 kHz stereo, about 129 BPM, no clipping) with a loudness-matched shanty.mp3. renders/ is not in git, so keep that file: the same seed may not remake it exactly.
- **What that changed in the script:** Stable Audio is diffusion, not tokens, so the script no longer says our shanty was written in 9,000 guesses. S13 now says "a song like ours", S22 says our shanty was made the other way, S23 says the mark comes from the codec's stretch, and S25's close is about a song from a token model. The Deezer paper tests only token codecs (EnCodec, DAC) and Suno/Udio output, never Stable Audio, so the script never says our shanty carries the mark. The vocal lines changed too: S16 uses "the swaying melody", S17 says our shanty has no singer but Suno's songs do, and S18 uses "a rolling folk tune"
- **Clips are heard, not subtitled:** the song plays for 8 s in S04 and 3 s in S21.
- **Real documents and logos:** The Velvet Sundown's Spotify page and bio line; Suno's August 2024 court answer; the label complaint; the Deezer paper's title page; logos for OpenAI, Google, Meta, ChatGPT, Suno, Udio, Stable Audio, Universal, Sony, Warner, BMG, Believe and Deezer.
- **RESPELL before voicing (checked 2026-12-19):** Suno, OpenAI, ChatGPT and Wi-Fi are already spoken on voiced boards with no rule, so leave them. MusicLM, MusicGen, BMG and Udio have never been voiced, so rules for them set nothing aside. Added to `RESPELL` in `src/voice/script.ts` on 2026-12-19, before the first voicing: MusicLM → "Music L-M", MusicGen → "Music-Gen", BMG → "B-M-G", Udio → "Yoo-dee-oh". Deezer, Velvet Sundown, Spotify, Jukebox, Bark and Stable Audio read as written.
- **The look: pencil (decided 2026-12-19),** flat and iso as above. The look stills are in renders/art-direction/ai-music/ (next-chip.pencil, next-chip.iso; next-chip.editorial was the rejected option); their code is in scripts/ai-music/stills/.

## Facts and sources (checked 2026-12-18)

| Claim | Source |
|---|---|
| The Velvet Sundown: ~900k–1M+ monthly listeners (June–July 2025); its X bio said "Yes, We Are A Real Band & We Never Use AI"; it admitted using Suno | [Rolling Stone](https://www.rollingstone.com/music/music-features/ai-band-the-velvet-sundown-confirm-ai-1235379354/), [Digital Music News](https://www.digitalmusicnews.com/2025/06/27/velvet-sundown-spotify-monthly-listeners/) |
| 97% of 9,000 people in 8 countries couldn't tell (Ipsos for Deezer, Nov 2025) | [MBW](https://www.musicbusinessworldwide.com/50000-ai-tracks-flood-deezer-daily-as-study-shows-97-of-listeners-cant-tell-the-difference-between-human-made-vs-fully-ai-generated-music/) |
| Over 50% of new uploads to Deezer are fully AI-made on peak days (~90k a day, June 2026); Deezer tags these, The Velvet Sundown included | [TechCrunch](https://techcrunch.com/2026/07/21/music-streamer-deezer-says-more-than-50-of-daily-uploads-are-ai-generated/), [MBW](https://www.musicbusinessworldwide.com/90000-ai-tracks-flood-deezer-daily-passing-half-of-new-music-uploads-for-the-first-time/) |
| Our shanty: 44,100 samples a second for 3:00 = 7,938,000 per channel; a minute = 2,646,000 (Stable Audio 3 Medium's output rate) | renders/sound/ai-music/shanty.wav |
| 48 kHz audio, "48,000 tokens a second" before compression; Suno tokenizes then predicts with transformers | [Latent Space: Mikey Shulman](https://www.latent.space/p/suno) |
| MusicGen: 32 kHz EnCodec, 4 codebooks, 50 Hz, 2,048 entries each, a delay pattern for 50 steps a second; text steers it through a text encoder and cross-attention | [audiocraft MUSICGEN.md](https://github.com/facebookresearch/audiocraft/blob/main/docs/MUSICGEN.md), [arXiv 2306.05284](https://arxiv.org/pdf/2306.05284v1) |
| 640 samples per slice (32,000 / 50); 200 tokens a second; 36,000 tokens and 9,000 steps for 3 minutes; 2,646,000 samples in a minute at 44.1 kHz (our shanty) | arithmetic from the rows above |
| Jukebox (OpenAI, 2020); MusicLM (Google, Jan 2023); MusicGen (Meta, June 2023) | [OpenAI](https://openai.com/index/jukebox/), [TechCrunch](https://techcrunch.com/2023/01/27/google-created-an-ai-that-can-generate-music-from-text-descriptions-but-wont-release-it) |
| Bark (Suno's open model): GPT-style, text in, EnCodec tokens out | [Latent Space](https://latent.space/reading/suno-transformers-sing/) |
| Suno's Aug 2024 answer: "tens of millions of recordings", "essentially all music files of reasonable quality that are accessible on the open Internet" | [TechCrunch](https://techcrunch.com/2024/08/01/ai-music-startup-suno-response-riaa-lawsuit), [404 Media](https://www.404media.co/ai-music-generator-suno-admits-it-was-trained-on-essentially-all-music-files-on-the-internet/) |
| The labels sued in June 2024; Warner settled with Suno (Nov 2025); Suno v6 launched 2026-09-09 on licensed Warner, BMG and Believe material and retires its older models; UMG and Sony still suing | [Billboard](https://billboard.com/pro/suno-warner-music-sign-ai-licensing-deal-settle-lawsuit/), [MBW](https://musicbusinessworldwide.com/suno-v6-ai-music-models-launch-in-partnership-with-wmg-bmg-and-believe), [Axios](https://axios.com/2026/09/09/suno-v6-ai-music-warner-bmg) |
| Stable Audio: latent diffusion, decoded by an autoencoder | Stability AI, "Fast Timing-Conditioned Latent Audio Diffusion" (2024) |
| Deezer Research (ISMIR 2025): deconvolution (upsampling) layers add systematic spectral peaks; a simple check reaches over 99% in their tests; the peaks show in Suno and Udio output | [arXiv 2506.19108](https://arxiv.org/html/2506.19108v1), [ISMIR 2025](https://ismir2025program.ismir.net/poster_229.html) |

**Left out on purpose:** a 2026 follow-up finds that the detectors fail when a track's speed or pitch is changed. That is a caveat, and our narration has no caveats.

**Changed from the pitch:** beat 9's "you can hear it" claim (smeared cymbals) found no source. The checked fact is the opposite, and stronger: you can't hear the mark, but a simple check finds it.
