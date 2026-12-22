# Brief: expand Chapter 2 ("The wall") of "AI Music Explained"

## The video
A YouTube explainer (channel VisuPlain) on how AI music generators work, using Meta's open MusicGen as the model
we open up: audio → codec tokens (4 residual codebooks of 2,048 entries, 50 frames/s) → a transformer predicting
the next token → decoder back to sound → an inaudible fingerprint the decoder leaves (Deezer's ISMIR 2025 paper).
Our example song is "our lullaby", made from a nine-word prompt: "a nineties grunge lullaby about a robot falling asleep".

It runs 9:19 now. We have budget to grow it to about 12–13 minutes, and that extra time goes to **better visual
explanation**: slowing down where a viewer gets lost, zooming into a part of the screen to show the detail behind
it, showing the mechanism instead of naming it. Chapter 1 (the demo + promise, 0:00–0:35) stays as it is. We go
chapter by chapter; this brief is **Chapter 2 only**.

The look: dark "instrument screens" (navy, faint grid), the real song drawn as waveform / spectrogram, slate-blue
signal, yellow = the active thing, red = a fault, small dark mono pill tags. It's an HTML canvas animation driven by
the narration's word times, so anything that can be drawn in 2D canvas is possible (zooms, camera moves, counters,
split screens, magnifier loupes, real sample values, playheads).

## Chapter 2 now (0:35.3–1:29.8, 54.5 s, two scenes)
Full narration of the whole video with times: `narration.md` (read it, so you don't propose what a later chapter
already explains — e.g. the codec, tokens, 50 slices, attention and "3,000 steps back" all come later).

**S03 a-song-is-a-wave (35.3–60.3 s)**
> First, forget sheet music and lyrics. To a computer, our lullaby is just a wave—the exact pattern of air pushing
> on your eardrum. To record it, a computer measures that pressure forty-four thousand one hundred times every single
> second. Each measurement is just one number. Multiply that across three minutes, and our song is a ribbon of almost
> eight million numbers in a row.

**S04 too-far-back (60.3–89.8 s)**
> Now pause and imagine trying to build an AI that writes a song one number at a time. Every new number has to match
> the one right before it—fine. But what about the chorus? If it needs to come back a minute later, the model has to
> reach back across two and a half million numbers just to remember its own melody. No AI can hold a tune across a
> gap that wide. So if we want a machine to compose music, we hit an immediate rule: before it writes anything, the
> music has to get dramatically shorter.

What's on screen now: the frame strips @strip-1.jpg @strip-2.jpg @strip-3.jpg @strip-4.jpg @strip-5.jpg
(one frame every 1.6 s, the words said at that moment under each frame).

## Rules the channel holds (keep to them)
- **Readable without sound**: a muted viewer must follow; one big event on screen at a time; state lives on screen.
- **Things, not charts**: concrete objects that move and react, 3Blue1Brown-style one → few → all.
- On-screen words never restate the narration; numbers, labels and term names may stay.
- Nothing on screen shorter than 3 s; no frozen holds; no hard cuts (travel, zoom, match cut or dissolve).
- No chapter titles or chapter labels on screen.
- Narration: present tense, connected speech a person would say (not bullet points read aloud), no hedging, no
  "can we trust this" asides; questions only if answered at once (no "pause and think").
- Numbers on screen only need to be plausible (illustrative), but the mechanism must be true.
- The song is real audio: we can show its real waveform, real sample values, a real spectrogram, play short bits.

## What I want from you
Answer in your reply (no files). Be concrete and specific to this chapter.

1. **Where a viewer gets lost or under-convinced** in this chapter today (concept gaps, too-fast jumps, things
   named but not shown). Rank them.
2. **What to expand** — for each item: the idea it explains, the new or changed narration (draft the actual
   sentences, in the channel's voice), and the visual beat second by second (what appears, where the camera goes,
   what we zoom into and what detail the zoom reveals, what moves). Prefer zoom-ins into parts of the existing
   screens that reveal the detail behind them.
3. **What to leave alone** in this chapter, and why.
4. A **new running time** for the chapter and a scene-by-scene timing sketch. Budget: the chapter may grow from
   54.5 s to roughly 75–90 s; don't pad — every added second must make something clearer or more convincing.
5. Factual checks: flag anything in the current or proposed narration that is wrong or misleading (e.g. about
   sample rate, why long-range memory over raw samples is hard, what "a number" is).
