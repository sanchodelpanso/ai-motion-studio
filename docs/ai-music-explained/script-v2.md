# AI Music Explained (script v2, the creator's revised script, 2026-12-20)

The creator pasted this revised script on 2026-12-20. It is kept below exactly as pasted; script-v1.md is the history it replaces.
**Board: `ai-music-explained-sim`** (Sim look). It was rebuilt to these 23 scenes through the board's hand-revision route, and the whole narration was voiced again. The backup from before is in renders/backups/ai-music-sim-before-script-v2-2026-12-20/.

Scene ids on the board (old ids are kept, so each scene keeps its Sim still):

| # | Scene | Board id | From v1 |
|---|---|---|---|
| 01 | The demo | `our-song` | S04 |
| 02 | The promise | `the-promise` | S02 + S03 (the crowd still `nobody-can-tell` is no longer attached to a scene) |
| 03 | Almost eight million numbers | `a-song-is-a-wave` | S05 |
| 04 | Why you can't write it directly | `too-far-back` | S06 |
| 05 | A self-taught MP3 | `the-codec` | S07 |
| 06 | 640 numbers, one token | `one-slice` | S08 |
| 07 | Four tokens, each fixing the last | `leftovers` | S09 |
| 08 | How it learns (and the decoder) | `how-it-learns` | S10 |
| 09 | A short book of sound | `a-book-of-sound` | S11 |
| 10 | Odds for the next chip | `like-chatgpt` | S12 |
| 11 | 9,000 guesses | `pick-and-repeat` | S13 |
| 12 | The wall, solved | `close-enough` | S14 |
| 13 | Translating the prompt | `words-to-numbers` | S15 |
| 14 | Cross-attention | `cross-attention` | S16 |
| 15 | Where the voice comes from | `the-voice` | S17 |
| 16 | A song that never existed | `never-heard` | S18 |
| 17 | Tens of millions of recordings | `all-the-music` | S19 |
| 18 | Sued, then licensed | `the-labels` | S20 |
| 19 | The decoder stretches it back | `back-to-sound` | S21 |
| 20 | One honest confession | `the-other-way` | S22 |
| 21 | The comb in the frequencies | `the-mark` | S23 |
| 22 | 99 out of 100—and The Velvet Sundown | `the-check` | S24 + S01 (scene `the-band` is gone; its take `the-band@sim` and its still stay in the motion folder) |
| 23 | Signed in every second | `the-close` | S25 |

---

AI Music Explained in 7 Minutes (Revised Script)
Target runtime: ~6:50 (1,050 spoken words at ~155 WPM + ~10 s of music/pauses)

Key structural shifts: Opens directly on the 9-word shanty demo at 0:00 (explanation begins by 0:28), fixes every audio-only blind spot, and moves The Velvet Sundown to Chapter 8 as the real-world payoff for the fingerprint.

Chapter 1 · Nine words in, three minutes out
Scene 01 · The demo (0:00–0:14)
Type nine words into a box: an eighties synthpop sea shanty about losing the Wi-Fi. Wait about a minute, and a computer hands you this.

[Music pause · 4.5 s · our shanty plays, no narration over it]

Visual cue: Prompt types in with words numbered 1–9; waveform draws straight out of the box and scrolls while playing.

Scene 02 · The promise (0:14–0:28)
Pretty convincing, right? In a blind test of 9,000 people, 97 out of 100 couldn't tell AI-made songs from human ones.

So how does a machine conjure a three-minute track from nine words? It comes down to 9,000 tiny guesses—and a hidden fingerprint baked into every second that no human ear can catch. Let's trace how both happen.

Visual cue: 9,000-person crowd flips 97% to ? → row of chips pours out a wave → faint comb glints along the wave and disappears.

Chapter 2 · The wall
Scene 03 · Almost eight million numbers (0:28–0:49)
First, forget sheet music and lyrics. To a computer, our sea shanty is just a wave—the exact pattern of air pushing on your eardrum. To record it, a computer measures that pressure 44,100 times every single second.

Each measurement is just one number. Multiply that across three minutes, and our song is a ribbon of almost eight million numbers in a row.

Visual cue: Zoom into the shanty's waveform until individual sample dots appear (44,100 / s), then pull out to the long ribbon (7,938,000).

Scene 04 · Why you can't write it directly (0:49–1:12)
Now pause and imagine trying to build an AI that writes a song one number at a time. Every new number has to match the one right before it—fine.

But what about the chorus? If it needs to come back a minute later, the model has to reach back across two and a half million numbers just to remember its own melody. No AI can hold a tune across a gap that wide.

So if we want a machine to compose music, we hit an immediate rule: before it writes anything, the music has to get dramatically shorter.

Visual cue: Cursor lays dots one by one; arc reaches back 2,646,000 numbers to the first chorus, frays, and snaps. Ribbon gets gripped at both ends.

Chapter 3 · Sound becomes an alphabet
Scene 05 · A self-taught MP3 (1:12–1:44)
That's the job of a helper model called a codec—basically an MP3 that taught itself how to compress.

Now, big apps like Suno keep their exact architecture under lock and key. But the core recipe traces back to OpenAI's Jukebox in 2020, Google's MusicLM, and Meta's MusicGen in 2023. Because MusicGen's insides are completely open, let's pop the hood on that one.

Instead of 44,100, MusicGen listens at a slightly lighter 32,000 numbers a second, and chops every second into 50 tiny slices.

Visual cue: Ribbon enters codec box → three cards (Jukebox 2020, MusicLM 2023, MusicGen 2023) → MusicGen opens into the workspace (32,000 / s → 50 slices).

Scene 06 · 640 numbers, one token (1:44–2:01)
Grab just one of those slices. It's 640 numbers long.

The codec boils that slice down to a compact summary, then scans a reference table of 2,048 tiny sound shapes to find the closest match. Instead of storing all 640 numbers, it only keeps that entry's ID—say, tile number 1,409.

That single ID is a token.

Visual cue: 640 dots squeeze into a short bar → sweeps tray of 2,048 tiles → tile 1,409 lights up and drops out as a chip.

Scene 07 · Four tokens, each fixing the last (2:01–2:20)
Of course, one rough shape from a fixed table won't sound great on its own—it misses the texture and detail.

So the codec compares the rough match against the real slice, measures whatever sound was left behind, and looks that leftover up in a second table. Then it does it a third time, and a fourth.

Each slice becomes four tokens: one broad brushstroke, plus three layers of fine-tuning, each fixing the mistake of the one before it.

Visual cue: Rough shape overlays original slice; glowing gap goes to tray 2, then 3, then 4; four chips stack into a column (1–4).

Scene 08 · How it learns (and the decoder) (2:20–2:38)
And nobody sits around designing those 2,048 sound shapes by hand. The codec teaches itself.

It squeezes millions of real audio clips into tokens, hands them to its other half—called the decoder—to rebuild the wave, and compares the copy to the original. Whenever it sounds off, it nudges its tables and tries again. Keep that decoder in mind; it comes back at the end.

Visual cue: Loop showing encoder → tokens → decoder → rebuilt wave compared to original, error shrinking.

Scene 09 · A short book of sound (2:38–2:51)
Look at what that buys us. One second of music drops from 32,000 raw numbers down to just 200 tokens.

Our whole three-minute sea shanty? 36,000 tokens. Roughly the length of a short book—written in an alphabet of sound.

Visual cue: 32,000 / s flips to 200 / s; ribbon folds into tidy lines of chips like pages of text (36,000).

Chapter 4 · The next token
Scene 10 · Odds for the next chip (2:51–3:09)
And notice what just happened: the moment music turns into an alphabet, a machine can write it the exact same way ChatGPT writes a sentence.

A transformer reads every token laid down so far and calculates the odds for what belongs next—not a single rigid answer, but a probability score for all 2,048 sound shapes in the table.

Visual cue: ChatGPT sentence turns into chips; above the next empty slot, 2,048 thin probability bars rise.

Scene 11 · 9,000 guesses (3:09–3:31)
It picks one of the likely candidates, drops it in place, and asks again.

Now, four tokens per slice would normally mean four separate guesses, one after another. With a clever little stagger, though, MusicGen predicts all four token layers at once—each layer trailing just one step behind the layer before it.

That means a full second of music takes only 50 guesses, and our three-minute shanty takes 9,000.

[Visual pause · 1 s · counter holds on 9,000]

Visual cue: Tall pillar wins and drops chip → four rows fill simultaneously on a staggered diagonal → step counter hits 9,000.

Scene 12 · The wall, solved (3:31–3:45)
Even better, at every single step, the transformer can look back across the whole song so far.

So that chorus from a minute ago? It's no longer two and a half million numbers away. It's just 3,000 steps back—close enough for the model to spot it and bring it right back.

Visual cue: Snapped 2,646,000 arc shrinks into a solid 3,000 arc; first chorus lights up and repeats in the new section.

Chapter 5 · Steering with nine words
Scene 13 · Translating the prompt (3:45–3:59)
Wait—there's a catch. Nothing we've built so far has any idea we asked for a sea shanty.

So before the music starts, our nine words go through a separate language model, which turns each word into a compact list of numbers the music model can actually understand.

Visual cue: Chip row pauses; the nine prompt words pass through a box and emerge as nine short columns of numbers.

Scene 14 · Cross-attention (3:59–4:22)
Then, at every one of those 9,000 steps, the music model glances over at those nine words and decides which ones matter right now.

Researchers call this cross-attention, and it's how a handful of words can steer 36,000 tokens. When the next slice is a drum hit, the model leans heavily on eighties synthpop. When the swaying melody kicks in, sea shanty takes the wheel.

Visual cue: Connecting lines stretch from active slot to the 9 word columns; lines to eighties synthpop thicken on drum hits, lines to sea shanty thicken on melody.

Scene 15 · Where the voice comes from (4:22–4:41)
Now, you heard a singer in our shanty, so you might be wondering: where does that voice come from?

Turns out a voice doesn't need a separate trick at all. Suno's open speech model, Bark, shows the idea clearly: typed lyrics go in, and tokens representing a human voice saying them come out. A singing voice is just more tokens, steered by the lyrics the same way.

Visual cue: Bark + Suno logo; typed lyrics turn into voice chips; a sung phrase sits word-by-word over its chips.

Scene 16 · A song that never existed (4:41–5:04)
Which brings up the coolest puzzle of all: how can it write an eighties synthpop sea shanty when no such song exists?

Because it isn't looking up songs to copy—it learned what each word pulls the sound toward. Shanty tugs toward a rolling folk melody and swaying rhythm; synthpop tugs toward bright synths and echoing drums. Ask for both, and every single guess gets pulled both ways at once, landing somewhere brand new.

Visual cue: Style map with sea shanty and 80s synthpop far apart; two arrows pull the next chip straight into the empty space between them.

Chapter 6 · Where it learned
Scene 17 · Tens of millions of recordings (5:04–5:20)
Of course, a model only learns what those words do by listening to an enormous amount of music.

In a 2024 court filing, Suno put it plainly: its model was trained on tens of millions of recordings—essentially all the music files of reasonable quality on the open internet.

Visual cue: Sea of song tiles pours into the model → August 2024 court filing quote appears on screen.

Scene 18 · Sued, then licensed (5:20–5:42)
Unsurprisingly, the labels that own much of that catalog—Universal, Sony, and Warner—sued both Suno and its rival Udio in June 2024.

Since then, the map has split. Warner settled, and in September 2026 Suno launched version 6—trained on licensed music from Warner, BMG, and Believe—and retired its older models, while Universal and Sony are still fighting it out in court.

Visual cue: Three label logos face Suno and Udio (Jun 2024) → Warner crosses over with BMG and Believe (Sep 2026, v6), old version cards fade, Universal and Sony stay opposing.

Chapter 7 · Back to sound
Scene 19 · The decoder stretches it back (5:42–6:00)
Alright, back to our shanty. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens.

So we hand them to that decoder from earlier. Layer by layer, it stretches those 50 slices a second back out into 32,000 numbers a second—until it's a real wave that can move your speakers.

[Music pause · 3 s · our shanty plays again]

Visual cue: Token rows enter the decoder; wave stretches coarser-to-finer (50 / s → 32,000 / s), then plays.

Scene 20 · One honest confession (6:00–6:19)
Now, I owe you one honest confession. Not every AI music model writes left to right like this—and the one that actually made our shanty doesn't.

A rival family called diffusion—used by Google's Lyria, the model inside Gemini—starts with a full three-minute block of pure static and cleans the whole song out of the noise all at once, much like an AI image generator. Yet even there, once the compressed song is ready, a decoder still has to stretch it back into sound.

Visual cue: Our shanty waveform beside Gemini (Lyria); full-length noise block clears into structure simultaneously → feeds into the same decoder stretch.

Chapter 8 · The invisible signature
Scene 21 · The comb in the frequencies (6:19–6:36)
And that stretching step is what gives the whole game away.

In 2025, researchers at Deezer showed that every stretching layer inside a decoder leaves behind tiny, evenly spaced spikes across the song's frequencies—almost like the teeth of a comb. They're far too quiet for any human ear to hear, yet the spacing repeats every single time.

Visual cue: Waveform flips into a frequency spectrum; faint comb of evenly spaced spikes rises out; ruler confirms equal spacing (Deezer · A Fourier Explanation of AI-music Artifacts).

Scene 22 · 99 out of 100—and The Velvet Sundown (6:36–7:02)
A simple check looking only for those spikes catches AI tracks more than 99 times out of 100—including songs from Suno and Udio.

And platforms need it. In June 2025, a band called The Velvet Sundown climbed to almost a million monthly listeners on Spotify while its bio literally swore, "We Never Use AI." Then it admitted every track came from Suno.

On its busiest days, more than half the new music arriving at Deezer is AI-made—and with checks like this, Deezer now tags those albums, The Velvet Sundown's included, as AI-generated.

Visual cue: Scan flags 99% of AI tiles (Suno, Udio) → Velvet Sundown Spotify page + #NeverAI bio struck through with Suno logo → 50% Deezer upload counter + AI-generated tag on Velvet Sundown's page.

Scene 23 · Signed in every second (7:02–7:15)
Our ears may miss 97 out of 100, and the technology is only getting sharper.

Yet behind the curtain, a three-minute song from a token model still comes down to the same recipe: nine words, 9,000 guesses, 36,000 tokens—and one decoder quietly signing every second of it.

Visual cue: Final callback: 97% ? crowd fades into the chip row pouring out our shanty's wave, the faint comb glinting along its entire length (9 · 9,000 · 36,000).
