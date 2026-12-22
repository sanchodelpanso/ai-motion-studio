Source of scenes/ch2.js (2026-12-21 redraw): ch2.js = code.js + the PCM block that embed.mjs writes (pcm.js).
embed.mjs reads f44.bin: the board's lullaby (renders/sound/ai-music-explained-sim/music/mxw3lullaby2.mp3, or
renders/sound/ai-music/gemini/take-2-under-iron-skies.mp3) decoded mono 44.1 kHz float32, scaled as spectrum.json's
wave (peak in meta.json). Remake it with:
  ffmpeg -i <song.mp3> -ac 1 -ar 44100 -f f32le f44.bin
f44.bin (27 MB) is not kept. Edit ch2.js directly for small changes; keep code.js in step if you do.
