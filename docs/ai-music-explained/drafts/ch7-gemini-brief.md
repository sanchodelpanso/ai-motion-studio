# Brief: expand Chapter 7 ("Back to sound") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 slices a second, 4 residual tables of 2,048 sound shapes)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs 10:59 now. We have budget to grow it to about 12:30–13:00, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. We go chapter by chapter; chapters 2 and 3 are already expanded.
This brief is **Chapter 7 only**.

The look: full-frame dark "instrument screens" (navy, faint grid), the real song drawn as waveform / spectrogram,
slate-blue signal, yellow = the active thing, red = a fault only, grey = retired, small dark mono pill tags. It is
an HTML canvas animation driven by the narration's word times, so anything that can be drawn in 2D canvas is
possible (zooms, camera moves, counters, split screens, magnifier loupes, real sample values, playheads, short
audio excerpts of the real song).

## What the viewer already knows when this chapter starts (chapters 2–3 as rebuilt)
- A song is one wave; a computer measures it 44,100 times a second; each measurement is a signed number; three
  minutes is a ribbon of almost eight million numbers. A model writing raw numbers sees only a short window, the
  chorus a minute back is more than 500 windows away, so it writes a different tune.
- The codec (MusicGen's, opened up): 32,000 numbers a second, cut into 50 slices of 640 numbers. One slice is
  squeezed by the encoder into a short summary; the summary is looked up in a table of 2,048 sound shapes; the
  closest shape's number ("1,409") is a token. The leftover (summary minus the rough match) is looked up in a
  second table, then a third and a fourth: four tokens a slice, shown as four chips stacked in a column. The viewer
  heard the real lullaby from table 1 only, then from all four. The tables are learned: clip → encoder → tables →
  decoder → compare copy with original → nudge. 200 tokens a second, 36,000 for the song, "a short book".
- Pictures that exist and can be called back: the number ribbon, the 50 slices, the token chip (a small dark pill
  with a number), the column of four chips, the table of 2,048 shapes as a grid of small wave tiles, the decoder
  as a dark funnel with a yellow outline, the book of 36,000 tokens.
- How this chapter is entered: Chapter 6 ends on the labels' lawsuits and licences (a map of labels: Warner settled, Universal and Sony in court).
- What follows it: Chapter 8 opens on "And that stretching step is what gives the whole game away." — the stretching picture of this chapter must be the one chapter 8 points back at.

## Chapter 7 now (8:39.6–9:33.9, 54 s, 2 scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what another
chapter already explains or will explain).

**back-to-sound (8:39.6–9:02.3, 22.7 s)**
> Alright, back to our lullaby. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens. So we hand them to that decoder from earlier. Layer by layer, it stretches those 50 slices a second back out into 32,000 numbers a second—until it's a real wave that can move your speakers. [pause 3 s: our lullaby plays again, with no words over it]

**the-other-way (9:02.3–9:33.9, 31.6 s)**
> Now, I owe you one honest confession. Not every AI music model writes left to right like this—and the one that actually made our lullaby doesn't. A rival family called diffusion—used by Google's Lyria, the model inside Gemini—starts with a full three-minute block of pure static and cleans the whole song out of the noise all at once, much like an AI image generator. [pause 2.2 s: static cleans into a second of melody] Yet even there, once the compressed song is ready, a decoder still has to stretch it back into sound.

What's on screen now: the frame strips @strip-1.jpg @strip-2.jpg @strip-3.jpg @strip-4.jpg (one frame every 2 s, the words said
at that moment under each).

## Rules the channel holds (keep to them)
- **Readable without sound**: a muted viewer must follow; one big event on screen at a time; state lives on screen.
- **Things, not charts**: concrete objects that move and react, 3Blue1Brown-style one → few → all.
- Each frame: the subject central and largest, nothing jammed at an edge, no empty third.
- On-screen words never restate the narration, and no label that only names what is already drawn; numbers and
  term names may stay.
- Nothing on screen shorter than 3 s; no frozen holds; no hard cuts (travel, zoom, match cut or dissolve).
- No chapter titles or chapter labels on screen. No hands, no people drawn.
- Narration: present tense, connected speech a person would say (not bullet points read aloud), no hedging, no
  "can we trust this" asides; questions only if answered at once (no "pause and think").
- Numbers on screen only need to be plausible (illustrative), but the mechanism must be true.
- The song is real audio: we can show its real waveform, real spectrogram, real codec tokens (we have run the song
  through the real EnCodec), and play short bits of it.

## What I want from you
Answer in your reply (no files). Be concrete and specific to this chapter.

1. **Where a viewer gets lost or under-convinced** in this chapter today (concept gaps, too-fast jumps, things
   named but not shown — e.g. what "layer by layer, it stretches" is (a token → its table shape → each layer multiplying the number of points and smoothing: 50 a second → … → 32,000 a second; this is the set-up for chapter 8's fingerprint, so the viewer must SEE the stretching insert new points between old ones at a fixed step), how four tokens of a slice add back together (chapter 3 showed them subtracted apart), what diffusion "cleans the whole song out of the noise" looks like step by step and why it is a different way to write, why a decoder is still needed there). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them, and pictures from chapters 2–3 coming back.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 54 s to roughly 70–85 s; don't pad — every added
   second must make something clearer or more convincing. Keep the 2 scene ids; say if a scene should hold two
   visual phases.
5. **Factual checks**: flag anything in the current or proposed narration that is wrong or misleading — EnCodec's decoder upsamples with transposed convolutions (strides 8·5·4·2 = 640 per frame at 32 kHz); the residual codebooks sum; Google's Lyria / Gemini as a diffusion model and "the one that actually made our lullaby" (our song was made in the Gemini app); latent diffusion needing a decoder; "much like an AI image generator".
