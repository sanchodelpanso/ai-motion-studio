# Brief: expand Chapter 3 ("Sound becomes an alphabet") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 frames a second, 4 residual codebooks of 2,048 entries)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs about 10 minutes now. We have budget to grow it to about 12–13 minutes, and that extra time goes to
**better visual explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show
the detail behind it, showing the mechanism instead of naming it. We go chapter by chapter; this brief is
**Chapter 3 only** (the core mechanism of the video, so it may grow more than others).

The look: dark "instrument screens" (navy, faint grid), the real song drawn as waveform / spectrogram, slate-blue
signal, yellow = the active thing, red = a fault, grey = retired, small dark mono pill tags. It's an HTML canvas
animation driven by the narration's word times, so anything that can be drawn in 2D canvas is possible (zooms,
camera moves, counters, split screens, magnifier loupes, real sample values, playheads, short audio excerpts).

## How chapter 2 now ends (it was just expanded; chapter 3 must pick up from it)
Chapter 2 teaches: a song is one wave; a computer measures it 44,100 times a second (a thousandth of a second
holds 44 measurements); each measurement is a signed number; three minutes is a ribbon of almost eight million
numbers. A model writing raw numbers sees only a short window (a few thousand numbers, shorter than one note of
22,000 numbers); the chorus a minute back is 551 windows away, so it writes a different tune. It ends: "the song
stays three minutes long, and its list of numbers gets dramatically shorter" — a fixed 0:00–3:00 bar over the
song while yellow brackets squeeze only the number ribbon beneath it, its count running down to "?".

## Chapter 3 now (2:08.0–4:20.1, 132 s, five scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what a later chapter
already explains — e.g. the next-token transformer, 9,000 guesses, the stagger, cross-attention, the decoder
stretching tokens back to sound in chapter 7, and the fingerprint in chapter 8).

**the-codec (2:08.0–2:43.9, 35.9 s)**
> That's the job of a helper model called a codec—basically an MP3 that taught itself how to compress. Now, big apps like Suno keep their exact architecture under lock and key. But the core recipe traces back to OpenAI's Jukebox in two thousand twenty, Google's Music L-M, and Meta's Music-Gen in two thousand twenty-three. Because Music-Gen's insides are completely open, let's pop the hood on that one. Instead of forty-four thousand one hundred, Music-Gen listens at a slightly lighter thirty-two thousand numbers a second, and chops every second into 50 tiny slices.

**one-slice (2:43.9–3:08.5, 24.6 s)**
> Grab just one of those slices. It's 640 numbers long. The codec boils that slice down to a compact summary, then scans a reference table of two thousand forty-eight tiny sound shapes to find the closest match. Instead of storing all 640 numbers, it only keeps that entry's ID—say, tile number one thousand four hundred nine. That single ID is a token.

**leftovers (3:08.5–3:38.7, 30.2 s)**
> Of course, one rough shape from a fixed table won't sound great on its own—it misses the texture and detail. So the codec compares the rough match against the real slice, measures whatever sound was left behind, and looks that leftover up in a second table. Then it does it a third time, and a fourth. Each slice becomes four tokens: one broad brushstroke, plus three layers of fine-tuning, each fixing the mistake of the one before it.

**how-it-learns (3:38.7–4:03.7, 25.0 s)**
> And nobody sits around designing those two thousand forty-eight sound shapes by hand. The codec teaches itself. It squeezes millions of real audio clips into tokens, hands them to its other half—called the decoder—to rebuild the wave, and compares the copy to the original. Whenever it sounds off, it nudges its tables and tries again. Keep that decoder in mind; it comes back at the end.

**a-book-of-sound (4:03.7–4:20.0, 16.4 s)**
> Look at what that buys us. One second of music drops from thirty-two thousand raw numbers down to just 200 tokens. Our whole three-minute lullaby? thirty-six thousand tokens. Roughly the length of a short book—written in an alphabet of sound.

What's on screen now: the frame strips @strip-1.jpg @strip-2.jpg @strip-3.jpg @strip-4.jpg @strip-5.jpg
@strip-6.jpg @strip-7.jpg @strip-8.jpg @strip-9.jpg (one frame every 2 s, the words said at that moment under each).

## Rules the channel holds (keep to them)
- **Readable without sound**: a muted viewer must follow; one big event on screen at a time; state lives on screen.
- **Things, not charts**: concrete objects that move and react, 3Blue1Brown-style one → few → all.
- Each frame: the subject central and largest, nothing jammed at an edge, no empty third.
- On-screen words never restate the narration; numbers, labels and term names may stay.
- Nothing on screen shorter than 3 s; no frozen holds; no hard cuts (travel, zoom, match cut or dissolve).
- No chapter titles or chapter labels on screen.
- Narration: present tense, connected speech a person would say (not bullet points read aloud), no hedging, no
  "can we trust this" asides; questions only if answered at once (no "pause and think").
- Numbers on screen only need to be plausible (illustrative), but the mechanism must be true.
- The song is real audio: we can show its real waveform, real sample values, a real spectrogram, play short bits
  (e.g. what one codebook alone sounds like vs all four).

## What I want from you
Answer in your reply (no files). Be concrete and specific to this chapter.

1. **Where a viewer gets lost or under-convinced** in this chapter today (concept gaps, too-fast jumps, things
   named but not shown, e.g. what "a compact summary" is, how "closest match" is found, what a "sound shape" in
   the table really is, why leftovers shrink, how the codec "teaches itself"). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 132 s to roughly 165–195 s; don't pad — every added second must make
   something clearer or more convincing. Keep the five scene ids; say if a scene should hold two visual phases.
5. Factual checks: flag anything in the current or proposed narration that is wrong or misleading about EnCodec /
   MusicGen (32 kHz, 640 numbers a slice, 50 slices a second, 2,048 entries, 4 residual codebooks, 200 tokens a
   second, 36,000 tokens for three minutes, how the codec is trained, "MP3 that taught itself", the dates and
   names Jukebox 2020 / MusicLM / MusicGen 2023).
