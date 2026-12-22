# Brief: expand Chapter 5 ("Steering with nine words") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 slices a second, 4 residual tables of 2,048 sound shapes)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs 10:59 now. We have budget to grow it to about 12:30–13:00, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. We go chapter by chapter; chapters 2 and 3 are already expanded.
This brief is **Chapter 5 only**.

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
- How this chapter is entered: Chapter 4 ends on the transformer writing the song token by token (odds bars over the next empty slot, a tape of chips, a counter at 9,000) and looking back to the chorus.
- What follows it: Chapter 6 opens on "how can it write a grunge lullaby about a robot when no such song exists?"

## Chapter 5 now (6:21.7–7:26.1, 64 s, 3 scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what another
chapter already explains or will explain).

**words-to-numbers (6:21.7–6:38.9, 17.2 s)**
> Wait—there's a catch. Nothing we've built so far has any idea we asked for a grunge lullaby. So before the music starts, our nine words go through a separate language model, which turns each word into a compact list of numbers the music model can actually understand.

**cross-attention (6:38.9–7:03.8, 24.9 s)**
> Then, at every one of those 9,000 steps, the music model glances over at those nine words and decides which ones matter right now. Researchers call this cross-attention, and it's how a handful of words can steer 36,000 tokens. When the next slice is a distorted guitar, the model leans heavily on nineties grunge. When the slow, rocking melody comes in, lullaby takes the wheel.

**the-voice (7:03.8–7:26.1, 22.3 s)**
> Now, you heard a singer in our lullaby, so you might be wondering: where does that voice come from? Turns out a voice doesn't need a separate trick at all. Suno's open speech model, Bark, shows the idea clearly: typed lyrics go in, and tokens representing a human voice saying them come out. A singing voice is just more tokens, steered by the lyrics the same way.

What's on screen now: the frame strips @strip-1.jpg @strip-2.jpg @strip-3.jpg @strip-4.jpg @strip-5.jpg (one frame every 2 s, the words said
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
   named but not shown — e.g. what "a compact list of numbers" for a word is and why numbers help (near words sit near each other), what "glances over at those nine words" is mechanically (a weight on each word, the weights changing step by step, and how a weight changes the odds bars of chapter 4), how words that are not sounds can move sound tokens, how lyrics steer a voice differently from a style prompt (words in order, in time)). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them, and pictures from chapters 2–3 coming back.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 64 s to roughly 80–95 s; don't pad — every added
   second must make something clearer or more convincing. Keep the 3 scene ids; say if a scene should hold two
   visual phases.
5. **Factual checks**: flag anything in the current or proposed narration that is wrong or misleading — MusicGen conditions on a frozen T5 text encoder through cross-attention; MusicGen itself does not sing; Bark is Suno's open text-to-audio model (text → semantic tokens → EnCodec codec tokens); "tokens representing a human voice"; "36,000 tokens" and "9,000 steps".
