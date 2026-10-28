"""Speech to speech with OpenVoice v2 (coqui-tts), in the XTTS-v2 environment: recorded takes spoken again in another
voice, the narrator's reading kept (its pace, pitch, pauses and feeling). Same protocol as xtts.py: tools/voice-convert.ts
writes one JSON job to stdin and reads one JSON object per line from stdout.

  job:    {"model", "tau"?, "target": [wavs of the voice to speak in], "narrator": [wavs of the narrator],
           "clips": [{"id", "source", "out"}]}
  events: {"event": "ready"} · {"event": "clip", "id", "seconds"}

The voices are compared as averages: the target's over its samples, the narrator's over every take given, so one
short line does not throw the narrator's voice off.
"""
import json
import os
import sys
import wave

import numpy as np

os.environ.setdefault("COQUI_TOS_AGREED", "1")
import torch  # noqa: E402
from TTS.api import TTS  # noqa: E402


def emit(**event):
    print(json.dumps(event), flush=True)


def write_wav(path, audio, rate):
    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(pcm.tobytes())


def main():
    job = json.loads(sys.stdin.read())
    model = TTS(job["model"]).voice_converter.vc_model
    if job.get("tau") is not None:
        model.tau = float(job["tau"])
    rate = model.config.audio.output_sample_rate
    with torch.inference_mode():
        target = model._extract_target_se(job["target"])
        narrator = model._extract_target_se(job["narrator"]) if job.get("narrator") else None
        emit(event="ready")
        for clip in job["clips"]:
            own, spec = model.extract_se(clip["source"])
            source = own if narrator is None else (own + narrator) / 2
            audio = model.inference(spec, {"g_src": source, "g_tgt": target})["model_outputs"][0, 0].cpu().float().numpy()
            write_wav(clip["out"], audio, rate)
            emit(event="clip", id=clip["id"], seconds=round(len(audio) / rate, 3))


if __name__ == "__main__":
    main()
