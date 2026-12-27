#!/usr/bin/env python3
"""Casts D's narrator (decision 5, "a clear teacher"): VoxCPM2 designs a voice from a description, several seeds,
all reading the same ~30 s passage (script v2's S03 + S04). The pick becomes a clone profile; the rest stay for an
audition by ear. Copied from month-of-content/cast-voice.py on 2026-12-18.
Run with tools/voice/.venv/bin/python. Writes renders/voice-auditions/active-recall/<cast>-<seed>.wav + takes.json."""
import json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "renders", "voice-auditions", "active-recall")
TEXT = ("Re-reading feels like learning because every pass goes smoother than the last, the words look familiar, and soon "
        "most of the page is yellow. But that feeling is only recognition, and of course an answer looks right when it's "
        "sitting in front of you. A test doesn't put the answer in front of you, though. It gives you a question and an "
        "empty line, so what you need is a way back to the answer from memory, and re-reading never practises that.")
CASTS = {
    # round 1 (2026-12-18): teacher-f / teacher-m, "unhurried explaining pace". f-21 auditioned at 4.41 syllables a
    # second but spoke the board at a median 4.88 (11 clips at 5.0 or more, re-takes no slower), so round 2 asks for
    # a slower, more deliberate delivery.
    "teacher-f-slow": "A clear, calm female teacher in her late thirties, neutral American accent, warm and patient, speaking slowly and deliberately with small pauses between phrases, close studio microphone",
}
SEEDS = [7, 21, 42, 99]

def syllables(text):
    n = 0
    for w in re.findall(r"[a-zA-Z']+", text.lower()):
        w = w.replace("'", "")
        k = len(re.findall(r"[aeiouy]+", w))
        if w.endswith("e") and k > 1 and not w.endswith(("le", "ee")): k -= 1
        n += max(1, k)
    return n

os.makedirs(OUT, exist_ok=True)
p = subprocess.Popen([os.path.join(ROOT, "tools/voice/.venv/bin/python"), os.path.join(ROOT, "tools/voice/speak.py")],
                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=ROOT)
ready = json.loads(p.stdout.readline()); print("ready", ready, flush=True)
import numpy as np, soundfile as sf
takes = []
for cast, desc in CASTS.items():
    for seed in SEEDS:
        out = os.path.join(OUT, f"{cast}-{seed}.wav")
        p.stdin.write(json.dumps({"id": f"{cast}-{seed}", "text": f"({desc}){TEXT}", "out": out, "seed": seed}) + "\n"); p.stdin.flush()
        r = json.loads(p.stdout.readline())
        if "error" in r: print(r, flush=True); continue
        a, sr = sf.read(out, dtype="float32")
        if a.ndim > 1: a = a.mean(axis=1)
        loud = np.where(np.abs(a) > 0.02)[0]
        speech = (loud[-1] - loud[0]) / sr if len(loud) else 0
        t = {"cast": cast, "seed": seed, "file": out, "seconds": r["seconds"], "speech": round(speech, 2),
             "lead": round(loud[0] / sr, 2) if len(loud) else None, "sps": round(syllables(TEXT) / speech, 2) if speech else None}
        takes.append(t); print(t, flush=True)
p.stdin.close(); p.wait()
json.dump({"text": TEXT, "casts": CASTS, "takes": takes}, open(os.path.join(OUT, "takes-slow.json"), "w"), indent=1)
