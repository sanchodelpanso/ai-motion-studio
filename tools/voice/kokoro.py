"""Speaks narration clips with Kokoro or Qwen3-TTS on MLX (mlx-audio). Run by tools/voice.ts, which writes one JSON job
to stdin and reads one JSON object per line from stdout.

  job:    {"model", "voice", "speed", "lang", "fit"?: max speed,
           "clips": [{"id", "text", "out", "slot"?}],
           "mix"?: {"out", "seconds", "parts": [{"path", "start"}]}}
  events: {"event": "ready"} · {"event": "clip", "id", "seconds", "speed"} · {"event": "mix", "seconds"}

With "fit", a clip longer than its slot is spoken once more, faster, up to that speed.
"""
import json
import sys
import os
import shutil
import subprocess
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


SILERO_MODELS = {}


def get_silero_dir():
    d = os.environ.get("SILERO_MODELS_DIR") or os.path.join(os.path.expanduser("~"), ".cache", "silero")
    os.makedirs(d, exist_ok=True)
    return d


def load_silero_model(voice):
    import torch
    is_en = voice.startswith("en_")
    model_name = "v3_en.pt" if is_en else "v4_ua.pt"
    if model_name in SILERO_MODELS:
        return SILERO_MODELS[model_name]

    silero_dir = get_silero_dir()
    local_path = os.path.join(silero_dir, model_name)
    if not os.path.isfile(local_path):
        url = f"https://models.silero.ai/models/tts/{'en' if is_en else 'ua'}/{model_name}"
        torch.hub.download_url_to_file(url, local_path)

    importer = torch.package.PackageImporter(local_path)
    model = importer.load_pickle("tts_models", "model")
    model.to(torch.device("cpu"))
    setattr(model, "sample_rate", 24000)
    SILERO_MODELS[model_name] = model
    return model


def speak(model, text, voice, speed, lang, engine="kokoro", instructions=""):
    if engine == "qwen":
        generated = model.generate_custom_voice(text=text, speaker=voice, language="English",
                                                instruct=instructions or None, max_tokens=2048,
                                                temperature=0.7, verbose=False)
        parts = [np.array(r.audio, dtype=np.float32).reshape(-1) for r in generated]
        audio = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)
        rate = model.sample_rate
    elif engine == "silero":
        speakers = getattr(model, "speakers", [])
        speaker = voice if voice in speakers else ("mykyta" if not voice.startswith("en_") else "en_0")
        audio_tensor = model.apply_tts(text=text, speaker=speaker, sample_rate=24000, put_accent=True)
        audio = audio_tensor.cpu().numpy().astype(np.float32)
        rate = 24000
    else:
        generated = model.generate(text=text, voice=voice, speed=speed, lang_code=lang)
        parts = [np.array(r.audio, dtype=np.float32).reshape(-1) for r in generated]
        audio = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)
        rate = model.sample_rate
    # Remove only near-silent outer padding; retain short edges so consonants and breaths are not cut.
    audible = np.flatnonzero(np.abs(audio) > 0.001)
    if not len(audible):
        raise ValueError("The voice returned silent audio; try speaking this sentence again.")
    audio = audio[max(0, audible[0] - int(rate * 0.04)):min(len(audio), audible[-1] + int(rate * 0.08) + 1)]
    if (engine == "qwen" or engine == "silero") and abs(speed - 1.0) > 0.001:
        # Time-stretch without shifting the voice's pitch.
        ffmpeg = os.environ.get("FFMPEG_PATH") or shutil.which("ffmpeg")
        if not ffmpeg:
            raise ValueError(f"Changing {engine} playback pace needs ffmpeg. Install it with brew install ffmpeg, or use pace 1.0.")
        adjusted = subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(rate),
                                   "-ac", "1", "-i", "pipe:0", "-af", f"atempo={speed}", "-f", "f32le", "pipe:1"],
                                  input=audio.astype("<f4").tobytes(), capture_output=True, check=True)
        audio = np.frombuffer(adjusted.stdout, dtype="<f4")
    if not len(audio) or not np.all(np.isfinite(audio)):
        raise ValueError("The voice returned invalid audio; try this sentence again.")
    return audio


def main():
    job = json.load(sys.stdin)
    engine = job.get("engine", "kokoro")
    if engine == "silero":
        model = load_silero_model(job.get("voice", "mykyta")) if job.get("clips") else None
        rate = 24000
    elif job.get("clips"):
        model = load_model(model_path=job["model"])
        rate = model.sample_rate
    elif job.get("mix", {}).get("parts"):
        with wave.open(job["mix"]["parts"][0]["path"], "rb") as f:
            rate = f.getframerate()
    else:
        rate = 24000
    emit(event="ready", rate=rate)

    for clip in job["clips"]:
        # A sentence's own speed is relative to the run's.
        speed = job["speed"] * (clip.get("speed") or 1)
        audio = speak(model, clip["text"], job["voice"], speed, job["lang"], job.get("engine", "kokoro"), job.get("instructions", ""))
        slot = clip.get("slot")
        # Duration scales roughly with 1/speed, less so for short clips where the edges are fixed silence, so
        # take up to three retakes, each aimed 2% inside the slot.
        for _ in range(3):
            if not (job.get("fit") and slot and len(audio) / rate > slot and speed < job["fit"]):
                break
            speed = round(min(job["fit"], speed * len(audio) / rate / (slot * 0.98)), 3)
            audio = speak(model, clip["text"], job["voice"], speed, job["lang"], job.get("engine", "kokoro"), job.get("instructions", ""))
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
