# Brief: expand Chapter 4 ("The next token") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (EnCodec at 32 kHz, 50 slices a second, 4 residual tables of 2,048 sound shapes)
→ a transformer predicting the next token → decoder back to sound → an inaudible fingerprint the decoder leaves
(Deezer's ISMIR 2025 paper). Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge
lullaby about a robot falling asleep".

It runs 10:59 now. We have budget to grow it to about 12:30–13:00, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. We go chapter by chapter; chapters 2 and 3 are already expanded.
This brief is **Chapter 4 only**.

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
- How this chapter is entered: Chapter 3 ends on our lullaby as an open book of 36,000 tokens (the ribbon of chapter 2 squeezed to "36,000 tokens", folded into a book).
- What follows it: Chapter 5 opens on "Wait—there's a catch. Nothing we've built so far has any idea we asked for a grunge lullaby."

## Chapter 4 now (5:15.7–6:21.7, 66 s, 3 scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what another
chapter already explains or will explain).

**like-chatgpt (5:15.7–5:37.6, 21.9 s)**
> And notice what just happened: the moment music turns into an alphabet, a machine can write it the exact same way ChatGPT writes a sentence. A transformer reads every token laid down so far and calculates the odds for what belongs next—not a single rigid answer, but a probability score for all 2,048 sound shapes in the table.

**pick-and-repeat (5:37.6–6:04.6, 26.9 s)**
> It picks one of the likely candidates, drops it in place, and asks again. Now, four tokens per slice would normally mean four separate guesses, one after another. With a clever little stagger, though, MusicGen predicts all four token layers at once—each layer trailing just one step behind the layer before it. That means a full second of music takes only 50 guesses, and our three-minute lullaby takes 9,000. [pause 1 s: the counter holds on 9,000]

**close-enough (6:04.6–6:21.7, 17.1 s)**
> Even better, at every single step, the transformer can look back across the whole song so far. So that chorus from a minute ago? It's no longer two and a half million numbers away. It's just 3,000 steps back—close enough for the model to spot it and bring it right back.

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
   named but not shown — e.g. what "reads every token laid down so far" looks like, what the odds are and where they come from, why it picks "one of the likely candidates" and not always the top one, what the "stagger" really is (four layers predicted in one step, each layer one step behind — today it is one sentence), why 50 guesses make a second, how the model "spots" the chorus 3,000 steps back and what "bring it right back" means mechanically). Check each against the strips. Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them, and pictures from chapters 2–3 coming back.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch (the voice runs ~4.05 syllables a
   second). Budget: the chapter may grow from 66 s to roughly 85–100 s; don't pad — every added
   second must make something clearer or more convincing. Keep the 3 scene ids; say if a scene should hold two
   visual phases.
5. **Factual checks**: flag anything in the current or proposed narration that is wrong or misleading — MusicGen: a transformer decoder over EnCodec tokens, 50 steps a second, 4 codebooks with the delay pattern, sampling (top-k 250 by default), 2,048 entries, 9,000 steps for three minutes. One thing to judge: MusicGen is trained on 30-second clips (1,500 steps), so "look back across the whole song … 3,000 steps back" is true of the idea (token models with long context, e.g. Suno-like systems) but a stretch for MusicGen itself — propose wording that stays true without a hedge or an aside.
