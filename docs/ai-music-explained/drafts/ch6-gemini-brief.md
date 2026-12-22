# Brief: expand Chapter 6 ("Where it learned") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 slices a second, 4 residual tables of 2,048 sound shapes)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs 10:59 now. We have budget to grow it to about 12:30–13:00, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. We go chapter by chapter; chapters 2 and 3 are already expanded.
This brief is **Chapter 6 only**.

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
- How this chapter is entered: Chapter 5 ends on the lyrics steering a singing voice: "A singing voice is just more tokens, steered by the lyrics the same way."
- What follows it: Chapter 7 opens on "Alright, back to our lullaby. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens."

## Chapter 6 now (7:26.1–8:39.6, 73 s, 3 scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what another
chapter already explains or will explain).

**never-heard (7:26.1–7:54.1, 28.0 s)**
> Which brings up the coolest puzzle of all: how can it write a grunge lullaby about a robot when no such song exists? Because it isn't looking up songs to copy—it learned what each word pulls the sound toward. Lullaby tugs toward a slow, rocking melody and a hushed voice; grunge tugs toward distorted guitars and heavy drums. Ask for both, and every single guess gets pulled both ways at once, landing somewhere brand new.

**all-the-music (7:54.1–8:11.2, 17.1 s)**
> Of course, a model only learns what those words do by listening to an enormous amount of music. In a 2024 court filing, Suno put it plainly: its model was trained on tens of millions of recordings—essentially all the music files of reasonable quality on the open internet.

**the-labels (8:11.2–8:39.6, 28.4 s)**
> Unsurprisingly, the labels that own much of that catalog—Universal, Sony, and Warner—sued both Suno and its rival Oodio in June 2024. Since then, the map has split. Warner settled, and in September 2026 Suno launched version 6—trained on licensed music from Warner, BMG, and Believe—and retired its older models, while Universal and Sony are still fighting it out in court.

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
   named but not shown — e.g. HOW it "learned what each word pulls the sound toward" — the training loop is never shown (a real recording with its caption, the next token hidden, the model guesses, the miss nudges the weights, repeated over tens of millions of recordings — the same shape as the codec's own training in chapter 3, which the viewer has seen); what "pulled both ways at once" is in terms of the odds bars of chapter 4; why that lands on something new and not a copy; the scale of "tens of millions of recordings"). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them, and pictures from chapters 2–3 coming back.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 73 s to roughly 85–98 s; don't pad — every added
   second must make something clearer or more convincing. Keep the 3 scene ids; say if a scene should hold two
   visual phases.
5. **Factual checks**: flag anything in the current or proposed narration that is wrong or misleading — the legal section is the creator's own research (the June 2024 lawsuits by Universal, Sony and Warner against Suno and Udio; Suno's 2024 court filing "tens of millions of recordings"; Warner settling; Suno's licensed model in 2026; Universal and Sony still in court). Do NOT rewrite those facts or add new legal claims; only flag anything you are sure is wrong. The voice says "Oodio" (a respelling of Udio for the voice engine).
