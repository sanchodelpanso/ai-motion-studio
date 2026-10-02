"""Speaks narration clips with Kokoro-82M on MLX (mlx-audio). Run by tools/voice.ts, which writes one JSON job
to stdin and reads one JSON object per line from stdout.

  job:    {"model", "voice", "speed", "lang", "fit"?: max speed,
           "clips": [{"id", "text", "out", "slot"?}],
           "mix"?: {"out", "seconds", "parts": [{"path", "start"}]}}
  events: {"event": "ready"} · {"event": "clip", "id", "seconds", "speed"} · {"event": "mix", "seconds"}

With "fit", a clip longer than its slot is spoken once more, faster, up to that speed.
"""
import json
import sys
import wave

import numpy as np
from mlx_audio.tts.utils import load_model


def emit(**event):
    print(json.dumps(event), flush=True)


def write_wav(path, audio, rate):
    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(pcm.tobytes())


def read_wav(path, rate):
    with wave.open(path, "rb") as f:
        if f.getframerate() != rate or f.getnchannels() != 1 or f.getsampwidth() != 2:
            raise ValueError(f"{path} is not {rate} Hz mono 16-bit; speak it again.")
        return np.frombuffer(f.readframes(f.getnframes()), dtype="<i2").astype(np.float32) / 32767


def speak(model, text, voice, speed, lang):
    parts = [np.array(r.audio, dtype=np.float32).reshape(-1)
             for r in model.generate(text=text, voice=voice, speed=speed, lang_code=lang)]
    return np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)


def main():
    job = json.load(sys.stdin)
    model = load_model(model_path=job["model"])
    rate = model.sample_rate
    emit(event="ready", rate=rate)

    for clip in job["clips"]:
        speed = job["speed"]
        audio = speak(model, clip["text"], job["voice"], speed, job["lang"])
        slot = clip.get("slot")
        # Duration scales roughly with 1/speed, less so for short clips where the edges are fixed silence, so
        # take up to three retakes, each aimed 2% inside the slot.
        for _ in range(3):
            if not (job.get("fit") and slot and len(audio) / rate > slot and speed < job["fit"]):
                break
            speed = round(min(job["fit"], speed * len(audio) / rate / (slot * 0.98)), 3)
            audio = speak(model, clip["text"], job["voice"], speed, job["lang"])
        write_wav(clip["out"], audio, rate)
        emit(event="clip", id=clip["id"], seconds=round(len(audio) / rate, 3), speed=speed)

    mix = job.get("mix")
    if mix:
        track = np.zeros(int(mix["seconds"] * rate), dtype=np.float32)
        for part in mix["parts"]:
            audio, at = read_wav(part["path"], rate), int(part["start"] * rate)
            if at + len(audio) > len(track):
                track = np.pad(track, (0, at + len(audio) - len(track)))
            # Summed rather than overwritten, so a clip that runs into the next one is audible as an overlap.
            track[at:at + len(audio)] += audio
        write_wav(mix["out"], track, rate)
        emit(event="mix", seconds=round(len(track) / rate, 3))


if __name__ == "__main__":
    main()
