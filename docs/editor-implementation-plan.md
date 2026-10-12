**Editor — a timeline for the final cut**

Status: **Implementation plan, 12 October 2026; revised the same day after the creator's review.** Checked against `main` at `a0ae734`. **All eleven build steps are done** (ED-14); what was left out is noted under each step. Section IDs (ED-xx) are stable so comments can refer to them. Like the other plans, it carries no time estimates; the build order is in ED-14.

The review revision:

- adds **ElevenLabs as the production voice** (ED-16). Kokoro, Qwen and Silero stay for drafting and development. Word timings come from ElevenLabs' own alignment, which removes the need for Whisper in production (ED-05);
- adds a 5 ms raised-cosine fade at every point where audio is sliced (ED-07, ED-09);
- sets the ducking defaults to −11 dB, 150 ms attack with 50 ms look-ahead, and 350 ms release (ED-10);
- makes `ProgramPlayer` an explicit look-ahead scheduler, so fast scrubbing does not pile up audio nodes (ED-09);
- fixes the master format at 48 kHz stereo (ED-09);
- stores manual pause edits against stable silence anchors, and stores no condense output at all (ED-04);
- lowers the floor for explicit `transition` pauses (ED-07);
- resolves the six creator decisions (ED-15).

---

**ED-01 · Outcome and scope**

A new **Editor** workspace where the creator finishes the cut by hand, the way they would in Final Cut:

- **Audio.** Change each track's and each clip's volume. Move clips in time. Shorten or lengthen pauses, or cut them out. Use different music in different sections, with fades and crossfades. Lower the music automatically while the voice speaks ("ducking").
- **Video.** Change the length of a scene, or of part of a scene. When a scene gets shorter, its voice-over is tightened to fit: the pauses between sentences and between words get shorter first, the words themselves last.
- **See the detail.** Decode the audio and show its waveform, every pause and every word on the timeline. Zoom from the whole video down to a single word or a single frame.
- **Production voice.** The final video is voiced by ElevenLabs. Local engines (Kokoro, Qwen, Silero) are for drafting the cut cheaply. The Editor works the same with either, and edits carry over when the voice is switched (ED-12, ED-16).
- **AI assist.** Ask a model to sync the audio and pictures, or to make the cut fit a target length. Its suggestions come back as ordinary edits that the creator can see on the timeline and accept or reject one by one.

The cut must play the same in three places: the Editor, the Review player, and the exported MP4. Today there are three different audio mixers, so this does not hold yet (see ED-02). Making it hold is the main engineering goal of this plan.

**Not in scope:** editing objects on the canvas (roadmap §34), multicam, colour grading, video transitions beyond a hard cut, and recording a voice through a microphone.

---

**ED-02 · What exists today (the starting point)**

| Area | Today | File |
|---|---|---|
| Voice clips | One WAV per narration part (sentence), 24 kHz mono. The id is `<scene>__<part>`. `kokoro.py` already trims silence from the start and end of each clip. | `tools/voice.ts`, `tools/voice/kokoro.py`, `narration.ts` |
| Voice timing | `applyMeasuredVoice` lays scenes out from measured clip lengths: each part, plus an 0.18 s breath between sentences, plus explicit pauses (`StoryPause.seconds`), plus a 0.35 s tail. It rewrites scene `start`/`end`, moves anchored cues, and writes `visualClocks` (piecewise time maps) so existing drawings follow the new timing. | `voice-timing.ts` |
| Voice track | Mixed in Python (`kokoro.py` `mix`) by summing clips at their start times. | `tools/voice.ts` |
| ElevenLabs | Already used for **music and sound effects**: `eleven()` in `tools/sound.ts` posts with `xi-api-key` from `ELEVENLABS_API_KEY`, server-side only. It is **not** used for the voice. | `tools/sound.ts`, `tools/vite-sound.ts` |
| Music & effects | A single music asset that loops from 0. Effects are placed at scene cue times. There is one global `musicVolume` and one `effectsVolume`. | `tools/sound.ts`, `src/sound/api.ts` |
| Preview | `VoicePlayer` (one decoded track) and `SoundPlayer` (music loop and effects) both follow the board's clock through Web Audio. | `voice-state.ts`, `sound/state.ts` |
| Export | Frames are encoded with WebCodecs in the browser. ffmpeg on the server mixes voice, music and effects with `volume`/`adelay`/`amix`, then muxes. | `export-video.ts`, `tools/video-export.ts` |
| Picture time | 2D drawings are sampled through `visualTime()`, which uses the clock map. 3D scenes are sampled at `local`. Blender takes use `takeFrame(local)`. | `sketches/index.ts`, `Board.tsx`, `types.ts` |
| Timeline UI | Review has a scene bar with a scrub slider and edit-note ranges. There is no zoom, waveform or lanes. | `Board.tsx` (`review-timeline`) |

The useful parts to build on are the **measured-timing reflow** and the **clock maps**. The weak point is that **mixing happens in three different places**.

---

**ED-03 · Core idea: a non-destructive edit layer that resolves to one "Program"**

Nothing a creator edits is destroyed: clips, music files and drawings stay as they are. Edits are stored as intents in `doc.edit` (ED-04). One pure function turns the source material and the intents into an absolute, resolved timeline:

```text
resolveProgram(doc, analysis) → Program
  video:  [{ scene, start, end, clock: [[editT, sourceT]…] }]
  voice:  [{ clip, start, srcIn, srcOut, gain, fadeIn, fadeOut }]   ← a clip can be split into pieces where gaps are cut
  music:  [{ asset, start, end, srcIn, loop, gain, fadeIn, fadeOut, duck }]
  effects:[{ asset, start, srcIn, srcOut, gain }]
  buses:  { voice, music, effects, master }            ← dB
  duck:   { amount, attack, lookahead, release }        ← envelope computed from the voice pieces (ED-10)
  duration
```

Everything plays from the Program:

- the Editor and Review preview, through one `ProgramPlayer` that replaces `VoicePlayer` and `SoundPlayer`;
- the export, through one Node mixdown (ED-09) that ffmpeg then only muxes;
- picture sampling, through the per-scene `clock`;
- subtitles (`src/voice/subtitles.ts`), which are retimed from the voice pieces.

`resolveProgram` is pure and deterministic, so it gets the heaviest unit testing.

**Committing.** Applying an edit also writes the resolved times back into the scenes: `start`/`end`, `voiceTiming.parts`, anchored cue times and clock maps. This is the same thing `applyMeasuredVoice` does today. Everything downstream that reads `scene.start/end` keeps working without changes: Blender sequence frames, notes, chapters, thumbnails and the Review bar. The intents stay in `doc.edit`, so the cut can be **re-solved** after the voice is regenerated (ED-12).

---

**ED-04 · Data model**

Added to `StoryboardDoc` and versioned on its own:

```ts
interface StoryEdit {
  version: 1;
  /** dB. Left out, each bus takes the level the board plays at today (see "Migration" below). */
  buses?: { voice?: number; music?: number; effects?: number; master?: number };
  /** Per voice clip (id = <scene>__<part>). */
  clips?: Record<string, ClipEdit>;
  /** Per scene: target length and how it is reached. */
  scenes?: Record<string, SceneEdit>;
  /** Music laid out in sections; replaces the single looping track once used. */
  music?: MusicCue[];
  effects?: Record<string, { gain?: number; offset?: number; mute?: boolean }>;
  /** Defaults: on, −11 dB, attack 150 ms with 50 ms look-ahead, release 350 ms (ED-10). */
  duck?: { on: boolean; amount: number; attack: number; lookahead: number; release: number };
}

interface ClipEdit {
  gain?: number;            // dB
  offset?: number;          // s, nudge against its laid-out start
  trimIn?: number; trimOut?: number;  // s inside the clip
  fadeIn?: number; fadeOut?: number;
  /**
   * Pause lengths the creator set by hand, keyed to a silence anchor (ED-05): "<class>:<ordinal>@<centre>",
   * for example "phrase:2@1.42". Only manual edits are stored here. What condense takes out is never stored:
   * it is solved again from the scene's target length every time the Program is resolved (ED-07).
   */
  gaps?: Record<string, { keep: number /* s of silence kept */ }>;
}

interface SceneEdit {
  /** What the creator asked for; absent = natural length from audio. */
  duration?: number;
  /** How the picture fills a longer scene: hold at beats (default) or stretch evenly. */
  fill?: 'hold' | 'stretch';
  /** Retimed ranges inside the scene: source range → new length. */
  ranges?: { from: number; to: number; length: number }[];
  /** Condense limits for this scene, overriding the defaults (ED-07). */
  condense?: Partial<CondenseLimits>;
  /** Jump cuts: source ranges dropped from the scene, picture and audio together. */
  cuts?: { from: number; to: number }[];
}

interface MusicCue {
  id: string; asset: string;          // file in renders/sound/<board>/music/
  start: number; end: number;         // timeline seconds; or anchored:
  anchor?: { from: { chapter?: string; scene?: string }; to?: {...} };
  srcIn?: number; loop?: boolean;
  gain?: number; fadeIn?: number; fadeOut?: number;
  crossfade?: number;                 // with the cue before it
  duck?: boolean;                     // default true
}
```

- **Patches.** `StoryboardPatch` gains `edit?: EditOp[]`. These are small, typed operations, for example `{ op: 'clip.gain', clip, value }`, `{ op: 'gap.keep', clip, gap, keep }`, `{ op: 'scene.duration', scene, value }`, `{ op: 'music.add', cue }`. The same operation list serves the manual UI, undo/redo, the revision log and the AI proposals (ED-11). `mergeStoryboard` applies the ops and then re-commits the resolved Program (ED-03).
- **Intent, not output.** `doc.edit` holds only what the creator decided: a target length, a pause they dragged, a level they set. Anything a solver works out from those (condensed pauses, clock points, ducking curves) is recomputed by `resolveProgram`. That is what lets a cut survive a regenerated voice (ED-12): the intents stay valid, and the derived values are simply solved again on the new audio.
- **Undo history** is kept in memory for the session. The durable record of edits is the existing revision log, not a list inside the document, so the storyboard file does not grow with every drag.
- **Migration of levels.** Today's `musicVolume` (0.22 by default) and `effectsVolume` (0.75) become the music and effects bus levels in dB (−13.2 dB and −2.5 dB). An existing board therefore sounds exactly as it does now, and the plain defaults (0 dB voice, −3 dB effects, and the music level from the manifest) apply only to new boards.
- **Sound manifest.** It grows from `music?: SoundAsset` to `musicLibrary: SoundAsset[]`. When an old board is read, its single music asset becomes one `MusicCue` covering the whole video with `loop: true`, so old boards play exactly as before.
- **Upgrade.** `upgrade.ts` treats a missing `edit` as "no edits". The Program of an unedited board must be identical to today's playback. A test checks this (ED-13).

---

**ED-05 · Audio analysis: waveform, pauses and words**

A server step runs **per audio file**, is cached by content hash, and lives in `tools/audio-analysis.ts`:

1. **Decode.** WAV clips are read directly as PCM. Uploads (mp3, m4a and so on) are decoded with `ffmpeg -f f32le`, which is already a dependency of export.
2. **Peaks pyramid.** Min/max pairs at 64, 256, 1024 and 4096 samples per bucket, stored as `Int8Array` → base64. The timeline picks the level of detail that matches its zoom (ED-08). Minutes of audio fit in kilobytes.
3. **Silences.** RMS in 10 ms frames, with the threshold relative to the clip's speech level (start at −38 dBFS below its 95th percentile, with hysteresis) and a minimum length of 60 ms. Each silence gets a stable anchor from its class, its ordinal within that class in the clip, and its centre time, for example `phrase:2@1.42`, so edits survive small changes (ED-12). Each is classified:
   - `edge` — the start or end of a clip;
   - `word` — 60–250 ms;
   - `phrase` — over 250 ms, usually at commas.
   The gaps *between* clips are not analysed. They come from the layout itself: `breath`, explicit `pause`, and the scene `tail`.
4. **Words.** Each word gets a start and end inside its clip. Every word records where its timing came from (`source: 'elevenlabs' | 'estimated' | 'whisper'`), and the UI marks estimated words.
   - **ElevenLabs clips (production):** exact timings from the alignment ElevenLabs returns with the audio (ED-16). ElevenLabs gives **character** start and end times. Words are built by grouping characters between spaces; punctuation stays with the word before it. Nothing is estimated.
   - **Local engines (drafting):** the clip's known text (`speakable(...)`) is split into words and spread across the speech islands between silences, weighted by character count. This is reliable at phrase level and close at word level, which is enough for drafting the cut.
   - **Whisper (optional, last):** forced alignment with an MLX Whisper model, only for local engines. With ElevenLabs producing exact timings, this is a nice-to-have for drafts and moves to the end of the build order.
   - **Silences still come from the audio** for every engine. With ElevenLabs, the alignment improves their classes: a silence after a comma or other punctuation is a `phrase`, and one between two words is a `word`.
5. **Loudness.** Integrated LUFS and peak for each clip and each music asset, which "Normalize" (ED-11) uses.

- **Format:** clip audio is analysed at its own rate (24 kHz for Kokoro, 44.1 kHz or 24 kHz for ElevenLabs depending on the output format, ED-16). Times are stored in seconds, so the rate never leaks into the Program.
- **API:** `GET /api/edit/analysis/<board>` returns `{ clips: { [id]: Analysis }, music: {...}, effects: {...} }`. Entries are computed lazily, and the Editor shows a progress bar while it waits. The cache lives in `renders/voice/<board>/analysis/<clip>.<hash>.json` and is reused whenever the audio has not changed.
- **Tests:** synthetic WAVs (tones with known gaps) check silence detection, classification and stable ids, and word spreading is checked against known layouts.

---

**ED-16 · ElevenLabs as the production voice**

_Added in the review revision; placed here because the analysis above and everything after it depend on it._

Kokoro, Qwen and Silero are local, free and quick, so they stay for drafting the cut and for development. The final video is voiced by ElevenLabs. It becomes a fourth voice engine, `elevenlabs`, behind the same `VoiceSettings`, job and manifest, so the rest of the studio does not care which engine spoke a clip.

- **Engine and settings:**
  - `VoiceEngine` gains `'elevenlabs'`. For this engine, `VoiceSettings.voice` holds an ElevenLabs `voice_id`, and a new `model` field holds the model id. The default is `eleven_multilingual_v2`, which covers English and Ukrainian.
  - New optional settings: `stability`, `similarity`, `style`, `speakerBoost`, and `language` (for example `uk`). They map onto the API's `voice_settings` and `language_code`.
  - `sameVoice` compares all of these, so changing any of them marks clips as stale, exactly as changing a Kokoro voice does today.
- **Generation (`tools/voice-eleven.ts`, TypeScript, no Python):**
  - One request per clip (sentence): `POST /v1/text-to-speech/{voice_id}/with-timestamps`.
  - The body carries the speakable text, `model_id`, `voice_settings` (including `speed`), `language_code` and a fixed `seed`, so a retake is reproducible unless a new take is asked for.
  - It also carries `previous_text` and `next_text`, the neighbouring sentences in the same scene. Clips are spoken one sentence at a time, and this keeps the intonation joined up across them.
  - The reply holds `audio_base64` plus an `alignment` with each character's start and end time.
  - **Format:** `pcm_44100` where the account's tier allows it, otherwise `pcm_24000`. Raw PCM is wrapped as a WAV with no lossy step. `mp3_44100_128` is the fallback, decoded with ffmpeg.
  - **Files:** each clip is written as `clip-<id>.wav` plus `clip-<id>.align.json`. The near-silent edges are trimmed with the same rule as `kokoro.py`, and the alignment is shifted by the same amount.
  - **Requests:** two run in parallel. 429 and 5xx responses retry with exponential backoff. Stop aborts the requests in flight.
  - The API key is read from `ELEVENLABS_API_KEY` on the server, as for music and effects. It is never sent to the browser.
- **Speed:**
  - The voice speed times each sentence's own speed maps to `voice_settings.speed`. ElevenLabs accepts about 0.7–1.2; values outside that are clamped, with a warning.
  - There are **no automatic "fit" retakes** for this engine. Each retake costs credits, and the Editor's condense does the fitting instead (ED-07).
- **Credits:**
  - Only clips that changed are spoken. This reuses today's reuse rule (same text, voice, model, settings and speed).
  - Every clip spoken is also kept in a content-addressed cache, `renders/voice/<board>/cache/<hash>.wav` plus its `.align.json`. Switching back and forth between a draft engine and ElevenLabs, or undoing a reword, costs nothing.
  - **Before a run**, the panel shows the characters to be spoken and the account's remaining characters (`GET /v1/user/subscription`). It asks for confirmation only above a threshold, 1,000 characters by default (ED-15 #8). Every run is given a character budget and stops if it would go over.
- **Takes:**
  - "Speak again" on one clip makes a new take with a new seed. The earlier takes stay in the cache.
  - The Inspector lists a clip's takes so the creator can listen and pick one (`ClipEdit.take`). The last 5 are kept, plus the selected and starred takes (ED-15 #9). This is the Final Cut idea of alternate takes, and it is the main way to fix one badly read sentence without re-voicing the scene.
- **Voices:**
  - The voice picker lists the account's voices from `GET /v2/voices`, cached, with each voice's name, labels and language.
  - Each voice is auditioned from its `preview_url`, which costs no credits.
  - The existing "Preview" button speaks the preview sentence as a normal small run, and its cost is shown.
- **The track:**
  - Until the Node mixdown (ED-09) lands, the voice-only track for this engine is summed in TypeScript; `kokoro.py`'s `mix` cannot be used because a production machine may have no Python voice environment.
  - This small mixer becomes the first piece of `tools/mixdown.ts`.
- **Final review and export:**
  - Final review gets a check: "The voice is a draft voice (Kokoro). Switch to ElevenLabs before the final export."
  - The export records the engine, model and voice of every clip, which the manifest already holds per clip.
- **Desktop app:** in development the key comes from the environment. The packaged Electron app later keeps it in the OS keychain through `safeStorage`, entered once in Settings.
- **Check against the live API when building:**
  - which models support `with-timestamps` together with `previous_text`/`next_text`;
  - whether `eleven_v3` should be offered;
  - which output formats the account's tier allows;
  - the current `speed` range.
  
  The plan does not depend on any one of these answers: the model id and format are settings, and the engine probes the format once and remembers the result.

---

**ED-06 · Picture retiming (scene clocks for every renderer)**

Today only drawings that pre-date a retiming are remapped (`visualClocks`). This becomes **one scene clock** that every renderer goes through:

```text
sourceT = sceneClock(scene, editT)
  2D look / animatic / sketch → visualTime(scene, code, sourceT)  (composes with the existing per-drawing clocks)
  CS Motion 3D               → sample(compiled, sourceT)
  Blender take               → takeFrame(take, sourceT)            (frames are held or skipped; a re-render is offered)
```

- **The clock is built from anchors.** Anchored beats and type cues (`CueAnchor`) tie the picture to narration parts. When the audio for a part moves, the clock gains a point there, so **the picture follows the words**. This is the same principle as `applyMeasuredVoice`, generalised.
- **Longer scene:**
  - `fill: 'hold'` (default) adds holds just before beats, so gestures keep their speed. This matches the existing comment in `visualTime`.
  - `fill: 'stretch'` slows the scene evenly.
- **Shorter scene:** first the holds between beats are compressed, then the beats themselves are time-compressed. The clock never runs backwards (it stays monotone).
- **Part of a scene:** `ranges` sets a new length for a source range. It is shown on the Video lane as a range with speed handles, like Final Cut's retime bar.
- **Blender takes:** a retimed take plays with frames held or dropped. A badge says "retimed — re-render for smooth motion", and the existing Blender sequence render is passed the new frame ranges.
- **Tests:** the clock is monotone, its endpoints are fixed, anchors are respected, and an unedited scene has an identity clock.

---

**ED-07 · Condense: making the voice fit a shorter scene**

When a scene's target length is shorter than its natural length, a solver takes the time out of **silence first, and only out of speech as a last resort**. It is a greedy proportional fill, in this priority order:

| Order | What is shortened | Default floor |
|---|---|---|
| 1 | Explicit pauses (`StoryPause.seconds`) | 0.20 s for a `transition` pause; 0.40 s for `read`, `predict`, `compare` and `observe` pauses, since the plan asked for time to think there |
| 2 | Scene tail (0.35 s) | 0.12 s |
| 3 | Breaths between sentences (0.18 s) | 0.08 s |
| 4 | `phrase` silences inside clips | 0.12 s |
| 5 | `word` silences inside clips | 0.04 s |
| 6 | Speed of the speech itself (pitch-preserving `atempo`/WSOLA) | up to 1.08×, **off by default** |

- Within each tier, the time is taken from every candidate in proportion to how much it can give. That keeps the rhythm natural rather than removing one pause entirely.
- If the target cannot be reached even at the floors, the solver says how far it got ("−2.1 s of −3.0 s; 0.9 s would need faster speech or cutting a sentence") and offers the next option. It never silently cuts words.
- **Lengthening** does the reverse: it adds to pauses and the tail, up to a ceiling, and the picture holds.
- **Output:** clip piece boundaries and pause lengths in the resolved Program. They are derived, not stored (ED-04), so a regenerated voice is condensed again from the same target length.
- **No clicks.** Every slice boundary, whether a cut silence, a trim or a jump cut, is placed at the nearest zero crossing within ±2 ms and gets a **5 ms raised-cosine fade** out and in. Web Audio and the Node mixdown apply the same fade curve from the same function (ED-09); neither ever hard-cuts a voice buffer.
- **The picture follows.** The new part times feed the scene clock (ED-06), which keeps it monotone: Δsource/Δedit ≥ 0, so a drawing or 3D shot never plays backwards.
- **Preview before applying.** The scene's Inspector shows the plan ("6 pauses −1.8 s · 9 word gaps −0.4 s · tail −0.2 s"). One click applies it as normal edit ops, which can be undone.
- **Whole video:** "Fit to N:NN" runs the solver across scenes, weighted by the slack each scene has.
- **Tests:** the solver never goes below a floor, the result sums to the target within one sample, and it is idempotent.

---

**ED-08 · The timeline UI**

```text
┌ toolbar: [Select|Blade|Range]  Snap ◉  Ripple ◉   −  zoom ━━●━━  +  [Fit] [Selection]   ⓘ ┐
├ Player (shared with Review)                                     │ Inspector (SidePanel) ┤
├ ruler      0:00      0:05      0:10  … adapts: minutes → seconds → frames             ┤
├ Scenes     [01 Question     ][02 Layout          ][03 Jump    ]   ← drag edges = scene length
├ Beats      ◆        ◆   ◆         ◆                               ← anchored cues, snap targets
├ Voice      ▁▃▅▇▅▃ ░░ ▂▅▇▅▂ ▒▒▒ ▃▆▇▆▃   words under it when zoomed in
│            ░ word gap   ▒ pause (with its length)   edges = trim, body = nudge
├ Music      [── Intro bed ──╲╱── Main theme ─────────╲]  fades, crossfade, volume line
├ Effects    ▮  ▮      ▮                                              ← per-effect gain/offset
└ Notes      ⟦note 3⟧                                                ← existing edit notes
```

- **Zoom** runs from fitting the whole video to frame level: the minimum is the width ÷ duration, and the maximum is about 60 px per frame at the export fps.
  - ⌘/Ctrl + scroll and pinch zoom around the cursor. `+`/`−` zoom around the playhead. `Z` fits the whole video. `⇧Z` zooms to the selection.
  - Plain scroll moves sideways, and Shift + scroll is mapped to sideways too.
  - The ruler picks its tick step to suit the zoom: 1 min, 10 s, 1 s, 0.1 s, then single frames.
  - Words appear once the zoom is above about 60 px/s. Above about 400 px/s every word gap shows its length in ms.
- **Rendering:**
  - The waveform, ruler, pause hatching and word labels are drawn on `<canvas>`, virtualised to the visible range, using the peaks level that suits the zoom.
  - Regions and handles are DOM elements with roles, so they are keyboard- and screen-reader-accessible.
  - Drawing happens on demand on a `requestAnimationFrame` that sleeps when idle. Review's loop already works this way.
- **Editing:**
  - Drag a scene edge to change its length; this runs the condense solver live as a ghost preview.
  - Drag a pause's edge or press `[`/`]` to lengthen or shorten it; double-click the pause to type a value.
  - Drag a clip edge to trim it, drag its body to nudge it, and drag the gain line in its middle to change its volume.
  - Music regions have the same handles plus fade triangles at their corners and a crossfade wherever two overlap.
  - Snapping catches words, beats, scene edges and the playhead, and shows a snap guide.
  - Ripple (on by default) keeps what follows attached. Off, an edit leaves a gap, filled with silence and a held picture.
- **Keyboard (Final Cut-like):**
  - `Space` play, `J/K/L` shuttle, `←/→` one frame, `⇧←/→` one second, `↑/↓` previous/next edit point.
  - `I/O` in/out points, `B` blade, `⌫` ripple-delete selection, `,`/`.` nudge, `⌘Z/⇧⌘Z` undo/redo.
- **Selection and Inspector:** one SidePanel shows the properties of whatever is selected. This follows the workspace pattern from the earlier UI pass: toolbar ⓘ, side panels, and a scene strip with each scene's status.
  - **Clip:** gain dB, fade in/out, offset, trim.
  - **Pause:** length, and "reset to natural".
  - **Scene:** target length, fill mode, the condense plan, condense limits.
  - **Music cue:** asset, gain, fades, crossfade, ducking, loop, and "generate/replace for this section".
  - **Buses:** voice, music, effects and master faders with a peak meter.
- **Undo/redo:** a local op stack, debounced into `onPatch({ edit: ops })`. The server keeps them in the revision log, so History can show them later.
- **Shared player:** the Review frame and its render loop are extracted from `Board.tsx` into a `StoryPlayer` component. Review and Editor both use it, so there is one renderer and one clock. This refactor is the first step (ED-14).

---

**ED-09 · One mixer: `ProgramPlayer` for preview, Node mixdown for export**

- **Preview (`ProgramPlayer`, Web Audio):**
  - Decoded buffers are cached by URL.
  - Each Program piece is scheduled as `AudioBufferSourceNode.start(when, srcIn, dur)` into a per-piece gain, then a bus gain, then the master gain.
  - Fades and the ducking envelope are written as `setValueCurveAtTime`/`linearRampToValueAtTime` automation from the same envelope function the mixdown uses.
  - **A look-ahead scheduler, not the whole video at once.** A 25 ms timer schedules only the pieces that start within the next 100 ms of the audio clock. A seek, an edit or a scrub stops the nodes that are playing and resets the cursor. Rapid scrubbing therefore never builds up dozens of queued nodes, and edits are heard immediately.
  - Every piece boundary gets the 5 ms raised-cosine fade from ED-07.
  - It replaces `VoicePlayer` and `SoundPlayer` in Review too, and the Audio track menu keeps working as bus mutes.
- **Export (Node `tools/mixdown.ts`):**
  - **Master format: 48 kHz stereo float32.** Sources arrive at 24 kHz (Kokoro, ElevenLabs PCM), 44.1 kHz (ElevenLabs, music, effects) and 48 kHz. Each is decoded and resampled once with ffmpeg's SoX resampler (`-ar 48000 -ac 2 -af aresample=resampler=soxr`) and cached. This is faster and better than resampling in JavaScript; ffmpeg is already required for export. Mono voice is centred.
  - The Program is then mixed sample by sample in Node.
  - Gains, fades and ducking are applied, and the result is limited to −1 dBTP.
  - It writes one WAV, which `video-export.ts` muxes as its only audio input. The ffmpeg `volume/adelay/amix` graph is removed.
  - The voice-only track (`<board>.wav`, used for "Download WAV") is rendered from the same Program with the music and effects buses muted, so `kokoro.py` no longer needs its `mix` step.
- **Parity:** one shared function `gainAt(program, track, t)` computes every envelope. A test renders a short Program with the Node mixdown and with `OfflineAudioContext` (in Playwright) and compares RMS per 10 ms window within a tolerance.
- **Subtitles:** cues are generated from the voice pieces, and words when they are known, so they follow every gap edit.

---

**ED-10 · Music in sections**

- **Library:** every generated or uploaded track is kept, not replaced. The Sound workspace becomes the library and generator. The Editor's Music lane places the tracks on the timeline.
- **Sections:**
  - "Add music to chapter / selection" creates a `MusicCue` anchored to chapter or scene bounds, so it moves when the cut moves. A cue can also be unanchored, with free times.
  - Two adjacent cues get a crossfade, 2 s by default, that can be edited. A cue longer than its asset loops, with a short crossfade at the loop point.
- **Generate for a section:** the music prompt is filled in from the chapter's purpose and mood. The section's length is passed to Stable Audio or ElevenLabs as `seconds`, rounded up to cover the fades.
- **Ducking:** an analytic envelope computed from the voice pieces, not a compressor reacting to the signal.
  - The music starts going down **50 ms before** each voice piece (look-ahead). It ramps linearly to **−11 dB** over **150 ms**. After the piece ends, it recovers exponentially over **350 ms**.
  - Gaps between voice pieces shorter than the release are bridged, so the music does not pump between words.
  - The amount can be set globally and switched per cue.
  - The same array of gains is scheduled with `setValueCurveAtTime` in Web Audio and multiplied sample by sample in the Node mixdown, so preview and export cannot drift. Real-time compressors (`sidechaincompress`, `DynamicsCompressorNode`) depend on the signal and behave differently on each platform, which is why they are not used.
- **Fades:** in and out on every cue, with an equal-power curve. There is also a "fade out over the end card" preset for the last cue.

---

**ED-11 · AI assist: proposals as edits**

Two kinds of help, both producing **the same `EditOp[]`** that a person would make. A proposal shows as ghost regions on the timeline with a list in the Inspector, where each item can be accepted or rejected, or all accepted at once.

1. **Deterministic tools (no model call, instant):**
   - **Fit to length:** the condense solver (ED-07) for a scene, a selection or the whole video.
   - **Tighten pauses:** caps every `phrase`/`word` silence at a chosen limit.
   - **Normalize voice:** sets per-clip gain to reach target LUFS.
   - **Auto-duck:** turns ducking on and sets a sensible amount.
   - **Snap beats to words:** moves each anchored beat onto the onset of the nearest matching word, using the word timings.
   - **Music to chapters:** proposes a cue for each chapter using library assets or "generate" placeholders.
2. **Model proposals ("Sync with AI"):**
   - Uses the existing engine and job infrastructure (`useEngine`, a server job in the style of `tools/*-job.ts`).
   - The prompt contains a compact Program summary with per-scene words (and times), pauses, beats and their text, music cues, the target length if one was set, and any open edit notes in range.
   - The model returns JSON ops validated against a zod schema of `EditOp`, each with a short reason. Invalid ops are dropped and reported, never applied.
   - Typical asks:
     - "Make the pauses breathe where the picture needs time to read and tighten them elsewhere."
     - "Fit this to 60 s."
     - "Start the music swell on the reveal in scene 3."
     - "Fix note 4."
   - Cost and engine follow the existing choice in the top bar, and the run shows in Technical details like every other job.
3. **Safety:** nothing is applied until it is accepted, an accepted proposal is a single undo step, and the proposal records which Program version it was made against. If the cut has changed since, the UI warns before applying (the same version-check pattern as S1-10).

---

**ED-12 · Keeping edits through regeneration**

- **Voice regenerated (same text):** clip analysis is recomputed, and gap edits are carried over by the order of each silence class and the nearest centre time. Edits that cannot be matched are dropped and listed in the Inspector ("2 pause edits in scene 3 no longer match; the sentence was spoken differently").
- **Switching engine (Kokoro draft → ElevenLabs final):** this is a regeneration of every clip with the same text. Scene target lengths, levels, fades, music cues and ducking carry over unchanged, and condense re-solves on the new audio. Manual pause edits are carried over by anchor. The Inspector lists any that no longer match. The recommended workflow is to rough-cut on a local voice and do the fine word-level pause work after switching to ElevenLabs.
- **Sentence reworded:** the edits for that clip are cleared. The scene target length stays, and condense re-solves it.
- **Scene added or removed:** its `SceneEdit` is added or removed with it, and music cue anchors re-resolve.
- **Drawing regenerated:** the new drawing is made at the edited timing, so its clock is the identity. Existing clocks compose, as today.
- **Export guard:** export already refuses a voice track that does not match the board (`voiceTrackMatches`). It now checks the resolved Program hash instead.

---

**ED-13 · Testing**

- **Unit (`node --test`):**
  - `resolveProgram`, including identity for unedited boards on every stored storyboard;
  - the condense solver's floors, totals and idempotence;
  - the scene clock is monotone and respects anchors;
  - silence detection on synthetic WAVs;
  - word spreading;
  - `EditOp` merge, undo and redo;
  - mapping gap edits across regeneration;
  - the music manifest migration;
  - the envelope function.
- **ElevenLabs (ED-16), with the HTTP API mocked:** the with-timestamps reply is parsed into a WAV and word timings; character alignment groups into words correctly, including punctuation and Cyrillic; edge trimming shifts the alignment by the same amount; unchanged clips make no request; a 429 response retries with backoff; the run stops before spending when the confirmed character budget would be exceeded; the key never reaches the browser.
- **Mixdown:** golden-file RMS windows, and Node vs `OfflineAudioContext` parity.
- **Browser (Playwright):**
  - Editor zoom keeps the time under the cursor in place;
  - dragging a pause changes the scene length and the Review bar;
  - undo restores it;
  - the keyboard map works;
  - accepting an AI proposal from a mocked job route applies it in one undo step.
- **Regression:** the existing Review, export and voice tests must pass unchanged on boards with no edits.

---

**ED-14 · Build order**

Each step ends usable and keeps unedited boards byte-identical in playback.

1. **Shared player + Editor shell.** _Done._
   - Share the player between Review and the Editor. _As built:_ rather than moving the player into its own component in one step, Review's stage (frame, render loop, controls) is one container shown in both workspaces, so there is still one renderer and one clock; each workspace adds its own timeline under it. Moving it into a `StoryPlayer` component can happen when a third place needs it.
   - Add the `editor` workspace to the rail, with its toolbar, scene strip and Inspector side panel.
   - Add `StoryEdit` types and the upgrade, including the migration of levels.
   - Add `resolveProgram` for the identity case, with tests. _As built:_ `src/editor/program.ts` also applies clip gain, offset, trims and fades, bus levels, effect edits and music cues, since they need no analysis; scene lengths and pause edits follow with steps 3 and 7. An unedited board keeps ducking off, so it plays exactly as before; the first edit turns on the ED-15 defaults.
   - _As built:_ the Editor shows the Program as lanes (Scenes, Voice, Music, Effects) over the whole video, with click-and-drag seeking, and an Inspector with the cut's levels.
2. **ElevenLabs voice engine** (ED-16): clips with alignment, the credit check and budget, the content-addressed cache, takes, the voice picker, and the TypeScript track sum. This comes early because production word timings depend on it, and every later step can be checked against real production audio.
   _Done, tested against a mocked API:_ `tools/voice-eleven.ts` (requests with character timings, retries, the format probe from 44.1 kHz down to 24 kHz PCM and then MP3, the cache, the budget and pruning to the last 5 takes), `tools/wav.ts` (WAV in and out, edge trimming, the track sum), `src/voice/alignment.ts` (characters to words) and the panel in `src/storyboard/ElevenVoice.tsx`. The server refuses an ElevenLabs run that does not say its budget. The Inspector's take picker and starring followed in step 6, and the draft-voice check in Final review in step 8. _Still to do:_ the check of `eleven_v3` against a real account.
3. **Audio analysis service** (ED-05): peaks, silences with anchors, and words from ElevenLabs alignment or estimated for local engines, with the API, the cache and tests.
   _Done:_ `tools/audio-analysis.ts` behind `GET /api/edit/analysis/<board>` (files analysed in the background, the page polling while any are pending), the Inspector's summary of pauses, words and loudness, and tests on synthetic audio. _As built:_
   - Estimated words are placed by matching each pause to a word boundary (a phrase pause prefers one after punctuation), then sharing each run's time by letters. A pause that lands exactly between two estimated words is classed by the word before it, as with ElevenLabs timings.
   - Checked on real speech (espeak-ng): every pause of 60 ms or more was found, and the estimated words fell between the pauses they were spoken between.
   - Loudness uses libebur128's derivation of the BS.1770 filter for any sample rate; a full-scale 1 kHz tone reads −3.01 LUFS at 24, 44.1 and 48 kHz.
   - _Found on the way:_ a voice run saved unanchored cues as `[time, text, null]`, after which the storyboard could not be opened. Fixed where it was written (`applyMeasuredVoice`), and boards already saved that way are repaired when read.
4. **Read-only timeline:** zoomable ruler, Scenes, Voice (waveform, pauses, words), Beats and Notes lanes, playhead sync and click-to-seek.
   _Done:_ `src/editor/EditorTimeline.tsx` with the arithmetic in `src/editor/timeline-math.ts`. Lanes: Scenes, Cues (beats and on-screen type), Voice (waveform, pauses shaded and timed, the layout's breaths, written pauses and cuts between clips, words when zoomed in, sentences not yet spoken), Music, Effects and Notes. Zoom with ⌘/Ctrl-scroll or pinch around the pointer, the slider, `+`/`−` around the playhead, `Z` to fit and `⇧Z` for the scene; ←/→ step a frame, ⇧←/→ a second, ↑/↓ go to the cuts. The view follows the playhead while playing, and each board's zoom and scroll are remembered.
5. **`ProgramPlayer`** with the look-ahead scheduler replaces `VoicePlayer`/`SoundPlayer` in Review and Editor. Bus faders.
   _Done:_ `src/editor/ProgramPlayer.ts` plays every voice clip, music cue and effect of the Program; the fades and the ducking come from `src/editor/envelope.ts`, which the mixdown will share (step 8). Edits are small operations (`src/editor/ops.ts`) sent to `POST /api/edit/ops/<board>`; the Inspector's faders for the four buses and the ducking are heard while they move and saved when let go. _As built:_
   - The scheduler runs on the page's frame loop rather than a separate 25 ms timer, looking 150 ms ahead of the audio clock. While sound plays, **the picture follows the audio clock**, not the frame clock: a slow frame (a 3D scene loading, a large waveform drawn) used to pull the two apart and restart the sound. A seek or scrub starts the sound again from the new place; an audio clock that stands still for 0.3 s is no longer followed.
   - A level changed while pieces play (a bus, a clip's gain, the ducking) changes under them; anything else about the cut starts them again from the playhead.
   - The first edit of a board writes the ducking defaults into the edit layer, so the Inspector shows them and they can be turned off (ED-15 #5).
6. **Voice editing:** clip gain, nudge, trim, fades, takes, pause lengths with micro-fades, undo/redo, persistence via `EditOp` patches, and commit back to the scenes.
   _Done:_ `src/editor/cut.ts` cuts a clip by its trims and pause edits (a shorter pause loses its middle, a longer one gains silence there; the speech is never cut) and lists the layout's silences; `applyMeasuredVoice` lays the cut out from it, and `src/editor/layout.ts` places the clips. On the timeline a sentence is dragged along (the silence before it changes and what follows moves; Alt slips it alone) and trimmed at its edges; a pause or a silence of the layout is dragged at its end, or changed with `[`/`]`, and Delete puts it back. The Inspector shows the selection: a sentence's level, fades, trims, slip, its pauses and its ElevenLabs takes (listen, star, use, speak again); a pause's or a silence's length. Undo and redo (⌘Z, ⇧⌘Z) replay whole edit layers. _As built:_
   - **Committing** (`tools/edit-commit.ts`): an edit that moves the voice is saved with the layout it makes: the scenes laid out again, the clips placed, a picked take copied in from the cache, and the voice track mixed again in Node from the Program (`tools/mixdown.ts`, the first piece of the ED-09 mixdown). The clips keep the pauses the analysis found in them (`SpokenClip.silences`), so the page, the player and the server cut a clip identically without loading the analysis. Commits run one at a time per board, never during a voice run; a voice run on an edited board ends by laying the edits out on the new audio, within the job.
   - Pause edits are found again in re-spoken audio by their class and number when the exact anchor is gone; those that cannot be are listed in the sentence's Inspector (ED-12).
   - Dragging is drawn and heard at once: the page lays the draft out with the server's own function. A level changed while playing changes under the sound; a cut changed starts it again.
   - The voice plays **clip by clip** where it still lines up: a reworded sentence drops out with its scene until it is spoken again, rather than silencing the whole voice-over.
   - The manifest's `built` now moves only when clip files change; `mixed` marks a track mixed again from the cut, so editing never makes the page fetch and decode every clip again.
   - In the Editor the Inspector sits beside the timeline on wide screens rather than over it.
   - _Left for step 7_, as planned: a scene retimed by an edit (as by a voice run) still shows its drawing as out of date; Final review already tells retiming from editing, and that check is to be shared. (Done in step 7.)
7. **Scene length and condense:** the solver, scene clocks for every renderer, part-of-scene ranges, and "Fit to length".
   _Done:_ `src/editor/condense.ts` solves a scene given a length (and parts of it given one) from its silences, tier by tier to the ED-07 floors, in proportion within a tier; longer adds to the written pauses, then the breaths, then the tail. Its result is never stored: `applyMeasuredVoice` and `resolveProgram` both solve it again, so the layout, the player and the track agree and a re-spoken voice is fitted again. A voiced scene's end is dragged on the Scenes lane (or `[`/`]` with it selected); its Inspector shows the length, how short its pauses allow, where the time came from and what is missing, "hold at beats" or "slow evenly", and the parts of the scene given a length. The whole cut's Inspector fits the video to a length, each scene giving in proportion to its room. _As built:_
   - Silences set by hand are kept as they are; the solver works with the rest. A scene asked to be shorter than its floors allow is as short as they allow, and says by how much it missed; one asked to be longer always reaches it (the picture holds at the end). The 2 s minimum applies only to a scene without a length asked of it.
   - **One clock per picture**: besides 2D drawings, the scene's CS Motion 3D shot (by the run that built it) and each Blender take (by when it was rendered) get a clock when the scene is retimed after them, so they play through it in Review; a take plays at the clock's rate and holds where it holds. "Slow evenly" makes those clocks linear instead of holding before beats.
   - **Retimed is not edited**: `src/storyboard/staleness.ts` undoes a picture's clock before comparing the scene with what it was made for. The Review tag, the sketch and 2D panels, the looks and the 2D job's list of scenes to draw all use it (Final review already did), so a scene fitted to a length, or retimed by the voice, no longer asks for its drawings to be made again. Legacy beats read from `visuals` are not undone, since the layout never moved them.
   - Part-of-scene ranges are held by narration items (from, to), not by times, so they survive the voice being spoken again.
8. **Node mixdown + export** from the Program at 48 kHz stereo. Remove the ffmpeg mix graph and the `kokoro.py` mix step. Retime subtitles. Add the draft-voice check to Final review.
   _Done:_ `tools/mixdown.ts` mixes the Program at 48 kHz stereo (every source resampled once by ffmpeg's SoX resampler), with the envelopes the page uses, the bus and master levels, and a look-ahead limiter at −1 dBFS. The export (`tools/video-export.ts`) muxes that one mix; the `volume/adelay/amix` graph is gone. The voice track of every engine is summed in TypeScript, and `kokoro.py` no longer mixes. Subtitles are timed from the cut as it plays (by the words where the analysis has them). Final review warns of a draft voice and reads each line's length as the cut plays it. _As built:_
   - **Parity** (`tests/mix-parity.spec.ts`): the page's player renders a cut offline (an `OfflineAudioContext` given to `ProgramPlayer`) and the mixdown mixes it in Node; over 10 ms windows they agree to hundredths of a decibel.
   - A mono source plays in both channels at its full level, as Web Audio upmixes it; ffmpeg's own upmix is 3 dB down, so the mixdown copies mono itself.
   - The export checks the cut by a hash of its resolved Program (`tools/cut-program.ts`), taken when it starts, rather than by the voice and sound versions (ED-12).
   - A sound effect now belongs to its cue while the cue says the same thing, and plays where the cue is now: retiming a scene used to drop its effects until they were made again.
9. **Music sections:** library, cues, fades, crossfades, analytic ducking, generate-for-section. Effects lane gain and offset.
   _Done:_ every music track made or uploaded is kept in the board's library (`SoundManifest.library`, each under a name of its own); the newest is the board's track, which an unedited board loops as before, and another can be picked or removed in Sound. In the Editor a track is placed over a section (the whole video, a chapter or a scene) from the Inspector, or made for it (its length asked of the generator); a cue placed over a section follows it when the cut moves (`MusicCue.anchor`). On the Music lane a cue is dragged (free of its section from then on), its ends are dragged, and its fades by its top corners; its Inspector has the track, the section, level, fades, crossfade with the cue before, loop, ducking, and a fade over the last scene. Effects are dragged along their lane; their Inspector has level, offset and mute. _As built:_
   - A crossfade makes the later cue come in half of it early and the earlier run half of it on, both on equal-power fades; placing a cue against music already playing gives it 2 s.
   - Placing the first cue replaces the board's looping track, and the Inspector says so.
   - A cue of a track no longer in the library is left out of the cut rather than failing to load.
   - _Not done:_ a crossfade at a loop point inside one cue (a loop restarts its track as it is; generated beds are asked for a clean edit point).
10. **AI assist:** the deterministic tools first, then "Sync with AI" proposals.
   _Done:_ `src/editor/assist.ts` proposes, at once, Tighten pauses, Normalize the voice (each sentence to −18 LUFS), Auto-duck (the music about 15 dB under the voice while it speaks) and Music to chapters; Fit to length stays where it was, in the cut's Inspector. "Sync with AI" (`tools/edit-assist.ts`, `POST /api/edit/propose/<board>`) sends the model chosen in the top bar the cut as it reads it (`cutForModel`: each scene's sentences with their timing and the pauses in them by anchor, the silences between them by key, its beats, the music and library, the levels, the open notes) and the creator's ask; it answers with edit operations, each with its reason. Every one is checked against a zod schema and by applying it; what fails is listed as not used, never applied. A proposal is heard and drawn on the timeline while it is looked at, each edit ticked to keep, and kept as one step that one undo takes back; one made against a cut that has changed since asks first. The request shows in the activity menu like other model calls. _As built:_
   - The model may change only timing and levels: pauses, silences, scene lengths and their fill, sentence levels and fades, buses, ducking, music cues and effects. Never words, beats or pictures.
   - _Not done:_ "Snap beats to words". An anchored beat lands with its sentence (`CueAnchor`); landing on one of its words needs a word in the anchor, a change to the storyboard's cues rather than to the cut.
11. **Polish:** the full keyboard map (including `Alt`-drag to slip without ripple), markers, snapping guides, meters, performance on 10-minute boards, a History view of edit ops, and optional MLX Whisper alignment for local draft voices.
   _Done:_ the timeline makes elements only of what is near the view, and none of a pause too narrow to grab (the canvas still draws everything), so a 10-minute board of 60 scenes and 180 sentences drags as lightly as a short one; a drag is laid out and resolved in about 7 ms. A dragged edge snaps to the scene cuts, beats, cues, effects, the playhead and, zoomed in to words, the words, with a guide line where it lands (N or Snap turns snapping off; Shift drags freely). J, K and L shuttle: each press of L or J plays twice as fast, up to 4×, and J plays backwards, silently. M sets a marker at the playhead; ↑ and ↓ stop at it, it is dragged along the ruler and named in its Inspector. I and O mark a range (X clears it) that ⇧Z zooms to. `,` and `.` nudge whatever is selected by a frame. A meter beside the clock shows the master's peak as the cut plays, red above −1 dBFS; the toolbar's key hint lists every key. The History, at the foot of the cut's Inspector, lists the steps saved from the Editor in a few words (`tools/edit-history.ts`, `storyboards/revisions/<board>.edits.json`, the newest 100) and goes back to any of them, as a step of its own that undo takes back. _As built:_
   - Markers are kept in the edit layer (`StoryEdit.markers`) but change nothing that plays: a cut with only markers is still unedited, and a layer they begin has no ducking written in.
   - The History is the Editor's own log beside the plan's revision log, not entries in it. The plan's log numbers the revisions of what the plan says, which the reviews refer to; a drag is not one of them. Each step keeps the edit layer it left; the layer it was made on is written only where the cut changed elsewhere in between.
   - _Not done:_ MLX Whisper alignment for the local draft voices. Their words are still placed by estimate (ElevenLabs times them exactly). Pauses are found in the audio either way, so condensing does not depend on it.

---

**ED-15 · Decisions for the creator**

Resolved in the creator's review:

| # | Decision | Resolution |
|---|---|---|
| 1 | Longer scenes | **Hold the picture at beats** by default. Slowing everything evenly spoils easing, bounces and kinetic type. `stretch` stays available per scene. |
| 2 | Faster speech in condense | **Off by default.** Opt-in up to 1.08×; artefacts become audible above about 1.10×. Silence is always used up first. |
| 3 | Word timing | **ElevenLabs alignment in production**; estimated words for local draft voices. Whisper is optional and last. |
| 4 | Committing edits | **Write resolved times back** into `scene.start/end`, as a materialised view of `doc.edit`, so Blender frames, notes, thumbnails and the Review bar work unchanged. |
| 5 | Music ducking | **On by default at −11 dB**, 150 ms attack with 50 ms look-ahead, 350 ms release. |
| 6 | Ripple | **On by default.** `Alt`/`Option`-drag moves an item without moving what follows. |

Resolved after the follow-up:

| # | Decision | Resolution |
|---|---|---|
| 7 | ElevenLabs model | **`eleven_multilingual_v2`** for production. Build step 2 checks `eleven_v3` against the account (`GET /v1/models` and one timed request). If it returns timings and accepts neighbouring text, it becomes a choice in the voice panel. |
| 8 | Credit confirmation | **Ask only above a threshold**, 1,000 characters by default and set by the creator. Smaller runs start at once and show their cost in the job status. A running total is shown per session. Every run still gets a hard budget it cannot exceed. |
| 9 | Takes kept per sentence | **The last 5**, plus the selected take and any starred takes, which are never removed. Takes of reworded sentences are kept 30 days so an undo costs nothing. "Remove unused takes" in Technical details. |
