"""Speaks narration clips with Kokoro or Qwen3-TTS on MLX (mlx-audio), or Kokoro on PyTorch (hexgrad's kokoro package:
Windows, Intel Macs, Linux). Run by tools/voice.ts, which writes one JSON job to stdin and reads one JSON object per
line from stdout.

  job:    {"model", "voice", "speed", "lang", "backend"?: "mlx" | "torch", "fit"?: max speed,
           "clips": [{"id", "text", "out", "slot"?}]}
  events: {"event": "ready"} · {"event": "clip", "id", "seconds", "speed"}

The full track is summed by tools/voice.ts.

With "fit", a clip longer than its slot is spoken once more, faster, up to that speed.
"""
import json
import sys
import os
import shutil
import subprocess
import wave

import numpy as np

# Run as a script, this folder comes first on sys.path, and this file is named kokoro.py: `from kokoro import …` would
# import it instead of hexgrad's package (the PyTorch backend). Nothing is imported from this folder.
_here = os.path.dirname(os.path.abspath(__file__))
sys.path[:] = [p for p in sys.path if os.path.abspath(p or os.curdir) != _here]


def short_espeak_data():
    """espeak-ng keeps its data path in a 160-byte buffer and silently falls back to a path that does not exist. Inside
    the desktop app the path depends on where the app was put, so a long one is copied to a short folder once. A link
    does not do: espeak-ng resolves it before it measures."""
    try:
        import espeakng_loader
        from importlib.metadata import version
    except ImportError:
        return
    data = espeakng_loader.get_data_path()
    if len(data) < 120:
        return
    short = os.path.join(os.path.expanduser("~"), ".cache", f"ems-espeak-{version('espeakng-loader')}", "espeak-ng-data")
    if len(short) >= 120:
        # Windows has no getuid; its home folder is short enough not to get here.
        short = os.path.join("/tmp", f"ems-espeak-{getattr(os, 'getuid', lambda: 0)()}-{version('espeakng-loader')}", "espeak-ng-data")
    if not os.path.isfile(os.path.join(short, "phontab")):
        staging = f"{short}.{os.getpid()}"
        shutil.copytree(data, staging, copy_function=shutil.copyfile)
        # The app's own copy can be read-only, and a folder is only renamed when it can be written.
        os.chmod(staging, 0o755)
        shutil.rmtree(short, ignore_errors=True)
        os.rename(staging, short)
    espeakng_loader.get_data_path = lambda: short


short_espeak_data()

# Kokoro's own weights and voices, for the PyTorch backend (the MLX one reads mlx-community's copy named in the job).
TORCH_REPO = "hexgrad/Kokoro-82M"


def load_mlx(model_path):
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model

    # MLX keeps freed buffers for reuse, and the cache grows with each clip: three 50-second clips peaked at 7.6 GB, too
    # much for an 8 GB Mac. Capped, they peak at 3.7 GB and speak as fast.
    mx.set_cache_limit(256 * 1024 * 1024)
    return load_model(model_path=model_path)


class TorchKokoro:
    """Kokoro on PyTorch, on the CPU: 82M parameters speak faster than real time without a GPU."""
    sample_rate = 24000

    def __init__(self, lang):
        from kokoro import KModel, KPipeline
        self.pipeline = KPipeline(lang_code=lang, repo_id=TORCH_REPO, model=KModel(repo_id=TORCH_REPO).eval())

    def generate(self, text, voice, speed, lang_code=None):
        for result in self.pipeline(text, voice=voice, speed=speed):
            if result.audio is not None:
                yield type("Part", (), {"audio": result.audio.detach().cpu().numpy()})()


def emit(**event):
    print(json.dumps(event), flush=True)


def write_wav(path, audio, rate):
    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(pcm.tobytes())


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
    elif job.get("clips") and engine == "kokoro" and job.get("backend") == "torch":
        model = TorchKokoro(job["lang"])
        rate = model.sample_rate
    elif job.get("clips"):
        model = load_mlx(job["model"])
        rate = model.sample_rate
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



if __name__ == "__main__":
    main()
