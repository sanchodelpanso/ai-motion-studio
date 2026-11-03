"""Speaks narration clips with Coqui XTTS-v2 (coqui-tts), in its own environment beside kokoro.py's. Same protocol as
kokoro.py: tools/voice.ts writes one JSON job to stdin and reads one JSON object per line from stdout.

  job:    {"voice": a built-in XTTS speaker, or a name for the one taken from "reference", "speed", "lang"?, "fit"?: max
           speed, "reference"?: [wavs of the voice to speak in], "voice_dir"?: where that voice is kept,
           "clips": [{"id", "text", "out", "slot"?}]}
  events: {"event": "ready"} · {"event": "clip", "id", "seconds", "speed"}

Each clip's language is "lang" when given, else Russian for Cyrillic text and English otherwise. With "reference" (the
narrator's takes, tools/voice-clone.ts), the voice is taken from them once, kept as <voice_dir>/<voice>.pth, and every
clip is spoken in it.
"""
import json
import os
import re
import sys
import wave

import numpy as np

os.environ.setdefault("COQUI_TOS_AGREED", "1")
import torch  # noqa: E402
from TTS.api import TTS  # noqa: E402

MODEL = "tts_models/multilingual/multi-dataset/xtts_v2"
RATE = 24000
# XTTS speaks faster or slower than asked at the ends; past this range it starts to slur.
SPEED = (0.7, 1.4)


def emit(**event):
    print(json.dumps(event), flush=True)


def write_wav(path, audio, rate):
    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(pcm.tobytes())


def speak(tts, text, voice, speed, lang, voice_dir=None):
    lang = lang or ("ru" if re.search(r"[а-яё]", text, re.I) else "en")
    speed = min(SPEED[1], max(SPEED[0], speed))
    kept = {"voice_dir": voice_dir} if voice_dir else {}
    audio = np.array(tts.tts(text=text, speaker=voice, language=lang, speed=speed, split_sentences=True, **kept), dtype=np.float32)
    # Remove only near-silent outer padding; retain short edges so consonants and breaths are not cut.
    audible = np.flatnonzero(np.abs(audio) > 0.001)
    if not len(audible):
        raise ValueError("The voice returned silent audio; try speaking this sentence again.")
    audio = audio[max(0, audible[0] - int(RATE * 0.04)):min(len(audio), audible[-1] + int(RATE * 0.08) + 1)]
    if not np.all(np.isfinite(audio)):
        raise ValueError("The voice returned invalid audio; try this sentence again.")
    return audio


def main():
    job = json.load(sys.stdin)
    tts = None
    if job.get("clips"):
        tts = TTS(MODEL, progress_bar=False)
        tts.to("mps" if torch.backends.mps.is_available() else "cpu")
    voice_dir = job.get("voice_dir") if job.get("reference") else None
    if tts and voice_dir and not os.path.exists(os.path.join(voice_dir, f"{job['voice']}.pth")):
        # Taken with XTTS's own tuning (how much of each file and of them all it hears), as a voice it speaks in.
        model = tts.synthesizer.tts_model
        model.clone_voice(job["reference"], job["voice"], voice_dir, gpt_cond_len=model.config.gpt_cond_len, gpt_cond_chunk_len=model.config.gpt_cond_chunk_len,
                          max_ref_length=model.config.max_ref_len, sound_norm_refs=model.config.sound_norm_refs)
    emit(event="ready", rate=RATE)

    for clip in job["clips"]:
        # A sentence's own speed is relative to the run's.
        speed = job["speed"] * (clip.get("speed") or 1)
        audio = speak(tts, clip["text"], job["voice"], speed, job.get("lang"), voice_dir)
        slot = clip.get("slot")
        # As in kokoro.py: up to three retakes, each aimed 2% inside the slot.
        for _ in range(3):
            if not (job.get("fit") and slot and len(audio) / RATE > slot and speed < min(job["fit"], SPEED[1])):
                break
            speed = round(min(job["fit"], SPEED[1], speed * len(audio) / RATE / (slot * 0.98)), 3)
            audio = speak(tts, clip["text"], job["voice"], speed, job.get("lang"), voice_dir)
        write_wav(clip["out"], audio, RATE)
        emit(event="clip", id=clip["id"], seconds=round(len(audio) / RATE, 3), speed=speed)


if __name__ == "__main__":
    main()
