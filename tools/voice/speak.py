#!/usr/bin/env python3
"""VoxCPM2, the studio's one voice engine: speaks lines in a saved voice profile (tools/voice/profiles).

Runs in tools/voice/.venv (voxcpm, torch, torchaudio, soundfile) and stays up between lines, so the model loads once.
tools/voice-voicestudio.ts writes one JSON job per line to stdin and reads one JSON line back per job:

  job:    {"id", "text", "out", "ref"?: <clip path>, "ref_text"?: <its transcript>, "instruct"?, "seed"?}
  answer: {"event": "ready"} once, then {"id", "seconds"} or {"id", "error"}

Reference handling mirrors VoiceStudio's (where the profiles come from): the clip's silent edges are cut and only its
first 30 s are kept; a cut clip's whole-clip transcript no longer matches, so it is dropped and the clip is a plain
voice reference. Without a transcript or with a direction, the clip is a voice to clone; with a transcript of a clip
that fits, the line continues it.
"""
import json
import os
import re
import sys
import tempfile

REF_MAX_S = 30.0
EDGE_PAD_S = 0.1
_prepared: dict = {}


def prepare_ref(path):
    """(path to the clip to use, whether it was cut). Cached per file for the life of the process."""
    key = (path, os.stat(path).st_mtime_ns)
    if key in _prepared:
        return _prepared[key]
    import numpy as np
    import soundfile as sf

    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    voiced = np.flatnonzero(np.abs(audio).max(axis=1) > 10 ** (-50 / 20))
    result = (path, False)
    if voiced.size:
        pad = int(EDGE_PAD_S * sr)
        start, end = max(0, int(voiced[0]) - pad), min(len(audio), int(voiced[-1]) + 1 + pad)
        capped = end - start > int(REF_MAX_S * sr)
        end = min(end, start + int(REF_MAX_S * sr))
        if start + (len(audio) - end) > int(0.1 * sr) or not path.endswith(".wav"):
            fd, out = tempfile.mkstemp(prefix="voxcpm-ref-", suffix=".wav")
            os.close(fd)
            sf.write(out, audio[start:end], sr)
            result = (out, capped)
    _prepared[key] = result
    return result


def generation_kwargs(text, ref, ref_text, instruct):
    """VoxCPM's three modes: designed or plain voice, a cloned voice with a direction, or a continued reference."""
    controls = [instruct] if instruct else []
    inline = re.match(r"^\s*\(([^()]*)\)\s*(.*)$", text, re.DOTALL)  # "(whispering) text" is a direction too
    if inline:
        controls.append(inline.group(1))
        text = inline.group(2)
    control = " ".join(", ".join(c.strip() for c in controls if c.strip()).replace("(", " ").replace(")", " ").split())
    continuation = bool(ref and ref_text and not control)
    return {
        "text": f"({control}){text}" if control else text,
        "cfg_value": 2.0,
        "inference_timesteps": 10,
        # VoxCPM's own cap (4096 tokens) can run a short line for minutes; 6 a character is generous.
        "max_len": min(4096, max(256, len(text) * 6)),
        "retry_badcase": False,
        "retry_badcase_max_times": 1,
        "reference_wav_path": ref,
        "prompt_wav_path": ref if continuation else None,
        "prompt_text": ref_text if continuation else None,
    }


def main():
    # Libraries print to fd 1 (tqdm, torch); answers go down a private copy of it, and fd 1 goes to stderr.
    answers = os.fdopen(os.dup(1), "w", buffering=1)
    os.dup2(2, 1)

    def send(obj):
        answers.write(json.dumps(obj) + "\n")

    import numpy as np
    import soundfile as sf
    import torch
    from voxcpm import VoxCPM

    model = VoxCPM.from_pretrained(os.environ.get("VOXCPM_MODEL", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False)
    rate = next((r for r in (getattr(model, "sample_rate", None), getattr(getattr(model, "tts_model", None), "sample_rate", None)) if isinstance(r, int) and r > 0), 48000)
    send({"event": "ready", "rate": rate})

    for line in sys.stdin:
        if not line.strip():
            continue
        job = json.loads(line)
        try:
            ref, ref_text = job.get("ref") or None, (job.get("ref_text") or "").strip()
            if ref:
                ref, capped = prepare_ref(ref)
                if capped:
                    ref_text = ""
            if job.get("seed") is not None:
                torch.manual_seed(int(job["seed"]))
            wav = model.generate(**generation_kwargs(job["text"], ref, ref_text, job.get("instruct")))
            if hasattr(wav, "detach"):
                wav = wav.detach().float().cpu().numpy()
            wav = np.clip(np.asarray(wav, dtype=np.float32).squeeze(), -1, 1)
            sf.write(job["out"], wav, rate, subtype="PCM_16")
            send({"id": job.get("id"), "seconds": round(len(wav) / rate, 3)})
        except Exception as e:  # one line failing does not stop the engine
            send({"id": job.get("id"), "error": f"{type(e).__name__}: {e}"})


if __name__ == "__main__":
    main()
