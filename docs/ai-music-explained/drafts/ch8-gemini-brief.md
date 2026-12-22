# Brief: expand Chapter 8 ("The invisible signature") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 slices a second, 4 residual tables of 2,048 sound shapes)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs 10:59 now. We have budget to grow it to about 12:30–13:00, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. We go chapter by chapter; chapters 2 and 3 are already expanded.
This brief is **Chapter 8 only**.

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
- How this chapter is entered: Chapter 7 ends on "once the compressed song is ready, a decoder still has to stretch it back into sound" — a decoder at the end of both ways of writing (token model and diffusion).
- What follows it: The video ends with the recipe line ("nine words, 9,000 guesses, 36,000 tokens—and one decoder quietly signing every second of it") and a 6 s end card; both stay.

## Chapter 8 now (9:33.9–10:58.7, 85 s, 3 scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what another
chapter already explains or will explain).

**the-mark (9:33.9–9:55.3, 21.4 s)**
> And that stretching step is what gives the whole game away. In 2025, researchers at Deezer showed that every stretching layer inside a decoder leaves behind tiny, evenly spaced spikes across the song's frequencies—almost like the teeth of a comb. They're far too quiet for any human ear to hear, yet the spacing repeats every single time.

**the-check (9:55.3–10:33.0, 37.7 s)**
> A simple check looking only for those spikes catches AI tracks more than 99 times out of 100—including songs from Suno and Oodio. And platforms need it. In June 2025, a band called The Velvet Sundown climbed to almost a million monthly listeners on Spotify while its bio literally swore, "We Never Use AI." Then it admitted every track came from Suno. On its busiest days, more than half the new music arriving at Deezer is AI-made—and with checks like this, Deezer now tags those albums, The Velvet Sundown's included, as AI-generated.

**the-close (10:33.0–10:58.7, 25.7 s)**
> Our ears may miss 97 out of 100, and the technology is only getting sharper. Yet behind the curtain, a three-minute song from a token model still comes down to the same recipe: nine words, 9,000 guesses, 36,000 tokens—and one decoder quietly signing every second of it. [pause 6 s: End card: 0.6 s into the song, 2 s "Thanks for watching" + subscribe, 3 s clear for YouTube cards]

What's on screen now: the frame strips @strip-1.jpg @strip-2.jpg @strip-3.jpg @strip-4.jpg @strip-5.jpg @strip-6.jpg (one frame every 2 s, the words said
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
   named but not shown — e.g. WHY stretching leaves evenly spaced spikes (inserting points at a fixed step repeats the same pattern at a fixed rhythm, and a fixed rhythm in time is a spike at a fixed frequency — every layer adds its own set of teeth), where they sit in the frequencies and how small they are against the music, how "a simple check" works (average the spectrum over the song, the music averages out, the comb stays; then look only at the known positions), why a human song has none). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them, and pictures from chapters 2–3 coming back.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 85 s to roughly 92–104 s; don't pad — every added
   second must make something clearer or more convincing. Keep the 3 scene ids; say if a scene should hold two
   visual phases.
5. **Factual checks**: flag anything in the current or proposed narration that is wrong or misleading — Deezer's ISMIR 2025 paper (Afchar et al., "AI-generated music detection and its challenges" / the follow-up on decoder artifacts): peaks from the decoder's upsampling (transposed-convolution) layers, a linear check on them over 99%; the paper's own caveat that such detectors break under re-encoding or pitch-shift is NOT said in the video — judge whether one clause of honesty helps or whether it breaks the channel's "no can-we-trust-it asides" rule; The Velvet Sundown (June 2025, about a million monthly listeners, "We Never Use AI" bio, later admitted Suno), Deezer's share of AI uploads and its tagging — creator's research, do not rewrite, only flag what you are sure is wrong. The last 6 s are an end card and stay.
