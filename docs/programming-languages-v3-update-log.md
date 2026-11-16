# Programming Languages v3: update log

The unattended run of [the update plan](programming-languages-v3-update-plan.md), scheduled by the creator for
2026-11-16 04:03. Decisions taken from the plan's recommendations: scene 14 says "another part of the program: the
admin flag"; the draft length is kept; the finale's road as drafted; I rebuild chapter by chapter.

## 04:03 Start

- The app's API had stopped itself at 01:46 (it stops after 30 idle minutes and the dev server wasn't asking). Started
  it headless (`node --import tsx tools/api-server.ts`, the process the app spawns). No voice job, no chat turn on the
  board.

## Step 1: script

- Scenes 10–40 rewritten from the plan's sheets through GET / PUT of the board: narration one part per sentence
  (unchanged sentences keep their ids), beats and visual notes from the "On screen" column, the code as each scene's
  on-screen text, composition and the camera's shot. Scenes 1–9 untouched; chapter 4's script unchanged (its
  additions are in its visual notes). Voice stays Kokoro af_heart 1.0.
- The plan's eight rules added to the board's decisions (65 now).

## Step 2: voice

- Voiced in 42 s (164 clips). The video is now 13:56 at 177 words a minute (2,464 words); chapters 3–11 are 11:31,
  2,044 words. The visual notes came through the re-layout intact.

## Step 3: kit

- `srccard`, the code card for every language: a tab with the real logo and name, up to six lines in large mono
  that can type themselves, the running line (a warm band and the like's dot at its margin), values beside lines,
  struck lines (from the first character), marked spans (outlined, underlined red or green, recoloured), the
  compiler's or runtime's message strip with its word underlined on the card, leaders from a line's end to an object,
  pages of code that crossfade. Checked in a throwaway take, then removed.
- `chiplid`, the closed processor: a black package that comes down over an open CPU and hides it for good, the name
  engraved large with the maker's logo, core lamps and a busy lamp.
- Device frames are built with chapter 5 and 7, where they are used.

## Step 4: chapters 1–2 on the new voice

- 49 clips were timed in seconds on the 0.82 voice (18 in chapter 1, 1 in scene 5, 30 in chapter 2). Each was moved
  to the same place in its sentence on the new voice and anchored to the nearest word, placed by hand.
- The takes' stored lengths were the old voice's (66.7 s for chapter 1 against 58.0 s now): set to the new voice, so
  the solver no longer squeezes the in-app chat's soft clips.
- Every word clip's `at` set to its own word's time on the new voice (`at` set the order the solver keeps; old
  values made it drop words: scene 8's inserted rows and red jumps were late by several seconds). The few drops left
  are holds and pairs on one word.
- Checked with a frame after every beat of scenes 1–9: each event lands on its line.
