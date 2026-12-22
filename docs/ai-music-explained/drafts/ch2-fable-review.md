# Chapter 2 ("The wall"): review of Gemini's proposal and the enhanced version

Gemini's reading of the strips is accurate. I checked each claim against the frames: the cards are up for under 2 s, the yellow stem at 53.0 s has no number and the `44,100 / s` pill is clipped, the blank `7,938,000` screen sits at 59.4–61.0 s, seven sample cells span the whole `CHORUS` box at 75.4–77.0 s and cover its label, and the final squeeze takes 1.6 s. One slip: the spectrogram is not "briefly flashed" at 35.4 s, it is the closing frame of chapter 1, so the viewer has already seen it.

Gemini timed in words a second. All durations below are from syllables at 4.05 a second.

## 1. Gemini's items

| Item | Verdict | Why |
| --- | --- | --- |
| A. Instruments merge into one wave, flexing eardrum | Keep, change the framing | The "why one line for a whole band" gap is real. The eardrum at the right edge breaks "nothing at an edge", so the membrane moves inward and the curve stays central. A played 2 s snippet under narration is not needed here. |
| B. Zoom `1 s` → `0.001 s`, 44 stems, stem drops into the ribbon | Keep | The best item: a true zoom that shows the detail behind `44,100 / s`, and the stem height becoming a signed number. The blank number screen goes, as Gemini says. |
| C. One note = 22,050 numbers | Keep, give it a job | Good scale anchor, but in Gemini's version it only sits beside a "~1,000 back" sliver that is never explained. It becomes the measure for the model's window. |
| C. "Drifts into no melody" (S04a) | Move | See below. |
| D. 116 billion checks a second | Change | See below. |
| D. Song stays 3:00, only the ribbon squeezes | Keep | Fixes the "they shortened the song" misreading. Drop the "stack of wide slots" at the end: it shows tokens a chapter early. The count ends on `?`. |
| Stay on the waveform, no spectrogram | Keep, with one addition | See below. |
| Split S04 in two | Keep, with different contents | See below. |
| "Now pause and imagine" removed | Keep | It breaks the no think-pause rule. |
| Factual checks 1–7 | Keep | All hold. "No AI can hold a tune across a gap that wide" is an absolute that is false (state-space and hierarchical models do process long raw audio), so it goes. |

### Is "116 billion checks a second" the right reason?

The arithmetic is true (2,646,000 × 44,100) and the objection it answers is real: a viewer knows computers hold billions of numbers, so a snapped arc looks arbitrary. It is the wrong lead reason, for three reasons.

- **It sets up S12 badly.** S12 pays off with distance: "just 3,000 steps back, close enough to spot". If chapter 2's wall is a compute bill, S12 answers a different question than the one asked. And S12 says the transformer "looks back across the whole song at every step", which is exactly what the fans show failing here.
- **It shows attention two chapters early.** Fans of look-back rays from every step are the attention picture. The brief keeps that for chapter 4.
- **It reads poorly muted.** Fans, tick blips, a racing counter and a 12-digit number are four events at once, and a general viewer has no scale for "116,688,600,000".

The true reason a general viewer can hold is the **window**. A model writing raw samples works from a short stretch of what it just wrote. WaveNet saw about 300 ms. A few thousand numbers is less than one note, and the chorus is more than 500 windows behind. The cost argument stays as one sentence answering "then make the window bigger", with one stretching band and one rounded counter (`116 billion`), not as the hero.

S12 can then reuse the same window band on the same chorus lane: at 50 steps a second the gap is 3,000 steps and the band covers it.

### Is the S04a drift true, showable, and worth a scene?

- **True:** yes. Raw-sample models produce audio that is locally convincing and wanders within a second or two.
- **Showable:** not as Gemini draws it. "Loses its rhythmic envelope and turns amber" does not read as "no melody" to a muted viewer. A waveform has no visible melody to lose.
- **Fix:** show the drift as the result of the failed reach, inside the `CHORUS AGAIN?` box. The model fills the box with a smooth wave, a ghost of the real chorus slides over it, and the two do not match. That is one cause with one visible consequence, where Gemini has two separate failures (drift, then overload).
- **The split:** worth it, at the natural seam. `one-number-at-a-time` covers what the model can see (next number, window, one note). `too-far-back` covers what it cannot (the chorus, the mismatch, the rule). Each runs 25–31 s, like the rest of the video.

### Is dropping the spectrogram right?

Yes. Sample decimals bolted under a spectrogram are false, since a spectrogram column is not a sample. The chapter has just taught "the song is this wave, the wave is these numbers", and switching pictures breaks that.

Gemini missed the cost: at one-minute scale the real waveform is a near-uniform block (strip 1, 40.2 s), so the "recognisable denser chorus envelope" will not be there. The chorus needs marking another way: a **section lane** under the waveform (verse, chorus, verse, chorus again) and the chorus hook played quietly when its box lights.

## 2. What Gemini missed

1. **Composition.** The eardrum at the right edge, and the `model` cursor with an empty right half, both break "subject central, nothing at an edge, no empty third". Positions are set in the beats below.
2. **Sub-3 s beats in its own plan.** The `+1, +2, +3` tick blips and the loupe "for a brief instant" are under 3 s.
3. **Ribbon scale on zoom-out.** Gemini handles this in S04a but not at the end of S03. Cells must shrink to hairlines on every zoom-out, or seven cells again span a minute.
4. **Present tense.** No "sounded" or "played" in narration. The version below holds it.
5. **A flag for chapter 4, not for now.** MusicGen is trained on 30 s clips, which is 1,500 steps. "3,000 steps back" is true for a transformer in general and is a stretch for MusicGen itself. Worth a look when S12 comes up.

## 3. Enhanced version

Chapter 2 runs **0:35.3–2:03.3, 88 s** (was 54.5 s, +33.5 s), 355 syllables. Everything stays on the real waveform. The cue word starts each beat, and times are from the scene start.

### S03 `a-song-is-a-wave` — 32 s (129 syllables)

> First, forget sheet music and lyrics. To a computer, our lullaby—guitar, drums and voice—is one wave: the exact pattern of air pushing and pulling on your eardrum. To record it, a computer measures that pressure forty-four thousand one hundred times every second. That's so fast that a thousandth of a second still holds forty-four measurements. Each one is just a number: how far the air is pushed, or pulled. Line them all up across three minutes, and our song is a ribbon of almost eight million numbers in a row.

| Cue | Time | On screen |
| --- | --- | --- |
| "First" | 0.0–3.5 | Dissolve from chapter 1. The `SHEET MUSIC` and `LYRICS` cards sit centred and drift slowly for a full 3.5 s. |
| "our lullaby" | 3.5–7.0 | A yellow wipe clears the cards. Three thin traces (guitar, drums, voice) are drawn stacked, then fold onto one line and become the real waveform, full width. |
| "exact pattern" | 7.0–10.4 | **Zoom into the centre of the waveform** until the block opens into one smooth curve. A yellow membrane (`eardrum`) stands at about three-quarters width and bows in and out in step with the curve's tip. A zero line and the `air pressure` axis are drawn. |
| "To record it" | 10.4–16.8 | Pull back to a `1 s` bracket, centred. The membrane becomes the scanline. Sample ticks sweep in until they fuse into a solid curtain. Pill: `44,100 / s`, well inside the frame. |
| "That's so fast" | 16.8–21.5 | **Zoom into a `0.001 s` sliver** of that second. A scale pill rolls `1 s → 0.001 s`. The curtain separates into 44 countable stems with dots. |
| "Each one" | 21.5–25.2 | **Push in to about 12 stems**, centred, with `+1 / 0 / −1` on the axis. One peak stem turns yellow, `+0.86` appears beside it and drops into its cell in the ribbon below. On "pulled", a trough does the same with `−0.49`. The rest cascade down. |
| "Line them all up" | 25.2–32.0 | One continuous zoom-out: `0.001 s` → `1 s` → the whole song. The ribbon stays under the wave and its cells shrink to hairlines. `44,100 × 180 s` appears mid-screen, and the counter rolls to `7,938,000 numbers` on the ribbon. No cut to a number alone. |

### S04a `one-number-at-a-time` (new) — 25 s (102 syllables)

> Now build an AI that writes this song one number at a time. Each new number only has to sit close to the one before it, and that part is easy: the line stays smooth. But a model writing raw numbers works from a short window of what it just wrote—a few thousand numbers. Zoom out, and a single note of the melody lasts half a second: twenty-two thousand numbers. The window doesn't even cover one note.

| Cue | Time | On screen |
| --- | --- | --- |
| "Now build" | 0.0–3.7 | **Zoom from the full ribbon down to the writing point.** The `model` cursor sits just right of centre, the written wave to its left, and dashed empty cells fill the right. |
| "Each new number" | 3.7–10.1 | One dot lands with the `✓ 1 back` arc, then a second, then a quick run of ten. Each drops its value into the ribbon. The line stays smooth. |
| "But a model" | 10.1–16.5 | Pull back slightly. A translucent yellow band opens behind the cursor and travels with it. Pill: `window · 4,800 numbers`. Wave and cells outside the band dim to grey, to show the model cannot see them. |
| "Zoom out" | 16.5–22.5 | **Zoom out to about one second of wave.** The band shrinks to a thin sliver. A bracket marks one note, `0.5 s · 22,050 numbers`, and that note is heard under the voice. |
| "The window" | 22.5–25.2, carried through the move into the next scene | The sliver slides along the note bracket and stamps its width: four and a half stamps to cross one note. |

### S04b `too-far-back` — 31 s (124 syllables)

> Now the chorus has to come back, a minute after we first hear it. By then it sits two and a half million numbers behind the model—more than five hundred windows away. So the model writes something smooth, and it's a different tune. And stretching the window that far means checking every new number against millions of old ones, forty-four thousand times a second. So before a machine writes any music, we need one thing: the song stays three minutes long, and its list of numbers gets dramatically shorter.

| Cue | Time | On screen |
| --- | --- | --- |
| "Now the chorus" | 0.0–4.0 | **Zoom out on the same waveform to about 75 s of song**, with the gap centred. A section lane sits under it: verse, `CHORUS` (lit yellow, hook heard quietly), verse, then a dashed `CHORUS AGAIN?` with `model` at its left edge. |
| "By then" | 4.0–10.4 | A measuring line runs from `model` back to the chorus. Pill: `2,646,000 numbers back`. The window, now a hair-thin sliver, hops backward and stamps as a counter runs `1 … 551 windows`. Everything behind the first stamp stays grey. |
| "So the model writes" | 10.4–13.8 | The model fills the dashed box with a smooth wave. A ghost of the real chorus slides across from the left and lies over it. The shapes do not match, the box outline turns red, and the tag reads `≠ chorus`. |
| "And stretching" | 13.8–21.7 | The window band stretches left toward the chorus. One counter, `checks per second of song`, climbs with it from `212 million` to `116 billion`. The band reddens as it reaches the chorus and falls back to a sliver. |
| "So before" | 21.7–25.4 | Zoom out to the whole song, centred: the waveform, a fixed `0:00 ━━ 3:00` bar under it, and below that the ribbon tagged `7,938,000 numbers`. |
| "the song stays" | 25.4–31.0 | Yellow brackets close on the ribbon only, over 5 s. The waveform and the `3:00` bar do not move. The count runs down and ends on `?`, which hands over to "That's the job of a helper model called a codec". |

### Truth check on the new lines

- "works from a short window … a few thousand numbers": true of the raw-sample models that were built (WaveNet about 300 ms). `4,800` is illustrative.
- "more than five hundred windows away": 2,646,000 ÷ 4,800 = 551.
- "checking every new number against millions of old ones": true of any model that looks back that far. 4,800 × 44,100 = 212 million, and 2,646,000 × 44,100 = 116.7 billion.
- "it's a different tune": true. Without the chorus in view the model can only continue locally.
