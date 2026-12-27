#!/usr/bin/env python3
"""Casts A's narrator (decision 5, "a friendly coach"): VoxCPM2 designs a voice from a description, several seeds,
all reading the same ~22 s passage (S03 + S04). The pick becomes a clone profile; the rest stay for an audition by ear.
Run with tools/voice/.venv/bin/python. Writes renders/voice-auditions/month-of-content/<cast>-<seed>.wav + takes.json."""
import json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "renders", "voice-auditions", "month-of-content")
TEXT = ("Station one: don't start from a blank prompt. Start from four things that really happened this month. "
        "A hinge that snapped in testing. A client's lamp, now in forty stores. The foam models on the bench. "
        "And one opinion the founder can't stop arguing about. AI posts sound fake when they start from nothing. "
        "These start from something: every post gets a real detail to stand on.")
CASTS = {
    "coach-m": "A warm, friendly male coach in his thirties, clear neutral American accent, confident and encouraging, relaxed conversational pace, close studio microphone",
    "coach-f": "A warm, friendly female coach in her thirties, clear neutral American accent, confident and encouraging, relaxed conversational pace, close studio microphone",
}
SEEDS = [7, 21, 42]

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
json.dump({"text": TEXT, "casts": CASTS, "takes": takes}, open(os.path.join(OUT, "takes.json"), "w"), indent=1)
