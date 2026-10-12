**Editor — a timeline for the final cut**

Status: **Implementation plan, 12 October 2026.** Checked against `main` at `a0ae734`. Nothing here is built yet. Section IDs (ED-xx) are stable so comments can refer to them. Like the other plans, it carries no time estimates; the build order is in ED-14.

---

**ED-01 · Outcome and scope**

A new **Editor** workspace where the creator finishes the cut by hand, the way they would in Final Cut:

- **Audio.** Change each track's and each clip's volume. Move clips in time. Shorten or lengthen pauses, or cut them out. Use different music in different sections, with fades and crossfades. Lower the music automatically while the voice speaks ("ducking").
- **Video.** Change the length of a scene, or of part of a scene. When a scene gets shorter, its voice-over is tightened to fit: the pauses between sentences and between words get shorter first, the words themselves last.
- **See the detail.** Decode the audio and show its waveform, every pause and every word on the timeline. Zoom from the whole video down to a single word or a single frame.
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
  duck:   { amount, attack, release }                   ← envelope computed from the voice pieces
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
  buses?: { voice?: number; music?: number; effects?: number; master?: number }; // dB, default 0
  /** Per voice clip (id = <scene>__<part>). */
  clips?: Record<string, ClipEdit>;
  /** Per scene: target length and how it is reached. */
  scenes?: Record<string, SceneEdit>;
  /** Music laid out in sections; replaces the single looping track once used. */
  music?: MusicCue[];
  effects?: Record<string, { gain?: number; offset?: number; mute?: boolean }>;
  duck?: { on: boolean; amount: number /* dB */; attack: number; release: number };
}

interface ClipEdit {
  gain?: number;            // dB
  offset?: number;          // s, nudge against its laid-out start
  trimIn?: number; trimOut?: number;  // s inside the clip
  fadeIn?: number; fadeOut?: number;
  /** Pause edits inside the clip, keyed to detected silences (ED-05). */
  gaps?: Record<string, { keep: number /* s kept of the silence */ }>;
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
- **Sound manifest.** It grows from `music?: SoundAsset` to `musicLibrary: SoundAsset[]`. When an old board is read, its single music asset becomes one `MusicCue` covering the whole video with `loop: true`, so old boards play exactly as before.
- **Upgrade.** `upgrade.ts` treats a missing `edit` as "no edits". The Program of an unedited board must be identical to today's playback. A test checks this (ED-13).

---

**ED-05 · Audio analysis: waveform, pauses and words**

A server step runs **per audio file**, is cached by content hash, and lives in `tools/audio-analysis.ts`:

1. **Decode.** WAV clips are read directly as PCM. Uploads (mp3, m4a and so on) are decoded with `ffmpeg -f f32le`, which is already a dependency of export.
2. **Peaks pyramid.** Min/max pairs at 64, 256, 1024 and 4096 samples per bucket, stored as `Int8Array` → base64. The timeline picks the level of detail that matches its zoom (ED-08). Minutes of audio fit in kilobytes.
3. **Silences.** RMS in 10 ms frames, with the threshold relative to the clip's speech level (start at −38 dBFS below its 95th percentile, with hysteresis) and a minimum length of 60 ms. Each silence gets a stable id from its rank and centre time, for example `g3@1.42`, so edits survive small changes. Each is classified:
   - `edge` — the start or end of a clip;
   - `word` — 60–250 ms;
   - `phrase` — over 250 ms, usually at commas.
   The gaps *between* clips are not analysed. They come from the layout itself: `breath`, explicit `pause`, and the scene `tail`.
4. **Words.** Each word gets a start and end inside its clip:
   - **v1 (no new dependency):** the clip's known text (`speakable(...)`) is split into words and spread across the speech islands between silences, weighted by character count. This is reliable at phrase level and close at word level. It is labelled "estimated" in the UI.
   - **v2 (optional, ED-14 step 9):** forced alignment with an MLX Whisper model and word timestamps on Apple Silicon, matched against the known text. If the TTS engine reports token timestamps, those are used first. Each word records which source it came from.
5. **Loudness.** Integrated LUFS and peak for each clip and each music asset, which "Normalize" (ED-11) uses.

- **API:** `GET /api/edit/analysis/<board>` returns `{ clips: { [id]: Analysis }, music: {...}, effects: {...} }`. Entries are computed lazily, and the Editor shows a progress bar while it waits. The cache lives in `renders/voice/<board>/analysis/<clip>.<hash>.json` and is reused whenever the audio has not changed.
- **Tests:** synthetic WAVs (tones with known gaps) check silence detection, classification and stable ids, and word spreading is checked against known layouts.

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
| 1 | Explicit pauses (`StoryPause.seconds`) | 0.4 s, or 50 % of the planned length if longer |
| 2 | Scene tail (0.35 s) | 0.12 s |
| 3 | Breaths between sentences (0.18 s) | 0.08 s |
| 4 | `phrase` silences inside clips | 0.12 s |
| 5 | `word` silences inside clips | 0.04 s |
| 6 | Speed of the speech itself (pitch-preserving `atempo`/WSOLA) | up to 1.08×, **off by default** |

- Within each tier, the time is taken from every candidate in proportion to how much it can give. That keeps the rhythm natural rather than removing one pause entirely.
- If the target cannot be reached even at the floors, the solver says how far it got ("−2.1 s of −3.0 s; 0.9 s would need faster speech or cutting a sentence") and offers the next option. It never silently cuts words.
- **Lengthening** does the reverse: it adds to pauses and the tail, up to a ceiling, and the picture holds.
- **Output:** `gap.keep` values and clip piece boundaries. A cut inside a clip is made at a zero crossing with a 5 ms crossfade, so there are no clicks.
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
  - On seek or edit it reschedules a short look-ahead window rather than the whole video, so edits are heard immediately.
  - It replaces `VoicePlayer` and `SoundPlayer` in Review too, and the Audio track menu keeps working as bus mutes.
- **Export (Node `tools/mixdown.ts`):**
  - All sources are decoded to float32 at 48 kHz (ffmpeg `-ar 48000` resampling for the 24 kHz clips) and mixed sample by sample from the Program.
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
- **Ducking:** a sidechain-style envelope driven by the voice pieces lowers music by −10 dB by default, with 80 ms attack and 350 ms release. The amount can be set globally and switched per cue. It is computed, not real-time compression, so preview and export match exactly.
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

1. **Shared player + Editor shell.**
   - Extract `StoryPlayer` from `Board.tsx`.
   - Add the `editor` workspace to the rail, with its toolbar, scene strip and Inspector side panel.
   - Add `StoryEdit` types and the upgrade.
   - Add `resolveProgram` for the identity case, with tests.
2. **Audio analysis service** (ED-05 v1): peaks, silences and estimated words, with the API, the cache and tests.
3. **Read-only timeline:** zoomable ruler, Scenes, Voice (waveform, pauses, words), Beats and Notes lanes, playhead sync and click-to-seek.
4. **`ProgramPlayer`** replaces `VoicePlayer`/`SoundPlayer` in Review and Editor. Bus faders.
5. **Voice editing:** clip gain, nudge, trim, fades, pause lengths, undo/redo, persistence via `EditOp` patches, and commit back to the scenes.
6. **Scene length and condense:** the solver, scene clocks for every renderer, part-of-scene ranges, and "Fit to length".
7. **Node mixdown + export** from the Program. Remove the ffmpeg mix graph and the `kokoro.py` mix step. Retime subtitles.
8. **Music sections:** library, cues, fades, crossfades, ducking, generate-for-section. Effects lane gain and offset.
9. **AI assist:** the deterministic tools first, then "Sync with AI" proposals. Optional MLX Whisper word alignment (ED-05 v2).
10. **Polish:** the full keyboard map, markers, snapping guides, meters, performance on 10-minute boards, and a History view of edit ops.

---

**ED-15 · Decisions for the creator**

These have defaults chosen so the work can start; any of them can be changed.

1. **Longer scenes:** hold the picture at beats (default) or slow everything evenly?
2. **Faster speech in condense:** off by default, with an opt-in limit of 1.08×?
3. **Word timing:** start with estimated words (no new dependency), and add Whisper alignment later?
4. **Committing edits:** write resolved times back into `scene.start/end` (recommended, so nothing downstream changes), or keep scenes as planned and resolve only at play/export time?
5. **Music ducking:** on by default at −10 dB?
6. **Ripple:** on by default?
