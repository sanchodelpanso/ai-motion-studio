#!/usr/bin/env python3
"""Voice options for D after the creator asked for another narrator (2026-12-18): every option speaks the same
opening (S01 + S02's first line), so they can be judged side by side by ear.
Saved voices are spoken the way the board speaks them (clip + its transcript); designed voices from a description,
two seeds each. Run with tools/voice/.venv/bin/python.
Writes renders/voice-auditions/active-recall/opening-<option>.wav + opening.json (pace in syllables a second)."""
import json, os, re, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "renders", "voice-auditions", "active-recall")
PROFILES = os.path.join(ROOT, "tools", "voice", "profiles")
TEXT = ("Students who read a text fourteen times remembered less a week later than students who read it three times, "
        "and the ones who read it fourteen times were more sure they'd remember it. The three-times group read only in "
        "their first session, then spent the other three writing down everything they remembered, with the text out of sight.")
SAVED = {  # option -> profile id (the board's own way: clip + transcript)
    "1-channel-narrator": "26df0f64",
    "2-coach-from-video-a": "c0ac7e07",
    "0-current-teacher": "d5c66dcd",
}
DESIGNED = {  # option -> (description, seeds)
    "3-warm-female-us": ("A warm, friendly female narrator in her early thirties, natural conversational American accent, "
                         "bright and engaged like a popular science presenter, relaxed pace, close studio microphone", [7, 42]),
    "4-warm-male-uk": ("A warm, confident male narrator in his thirties, natural conversational British accent, curious and "
                       "engaged like a documentary presenter, relaxed pace, close studio microphone", [7, 42]),
    "5-calm-male-us": ("A calm, friendly male narrator in his forties, natural American accent, low warm voice, clear and "
                       "conversational like a favourite teacher, relaxed pace, close studio microphone", [7, 42]),
}

def syllables(text):
    n = 0
    for w in re.findall(r"[a-zA-Z']+", text.lower()):
        w = w.replace("'", "")
        k = len(re.findall(r"[aeiouy]+", w))
        if w.endswith("e") and k > 1 and not w.endswith(("le", "ee")): k -= 1
        n += max(1, k)
    return n

voices = {v["id"]: v for v in json.load(open(os.path.join(PROFILES, "profiles.json")))["voices"]}
jobs = []
for name, pid in SAVED.items():
    v = voices[pid]
    jobs.append((name, {"text": TEXT, "ref": os.path.join(PROFILES, v["file"]), "ref_text": v.get("refText") or None,
                        "seed": v.get("seed") or 7}))
for name, (desc, seeds) in DESIGNED.items():
    for s in seeds:
        jobs.append((f"{name}-{s}", {"text": f"({desc}){TEXT}", "seed": s}))

os.makedirs(OUT, exist_ok=True)
p = subprocess.Popen([os.path.join(ROOT, "tools/voice/.venv/bin/python"), os.path.join(ROOT, "tools/voice/speak.py")],
                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=ROOT)
print("ready", p.stdout.readline().strip(), flush=True)
import numpy as np, soundfile as sf
takes = []
for name, job in jobs:
    out = os.path.join(OUT, f"opening-{name}.wav")
    job = {k: v for k, v in job.items() if v is not None}
    p.stdin.write(json.dumps({"id": name, "out": out, **job}) + "\n"); p.stdin.flush()
    r = json.loads(p.stdout.readline())
    if "error" in r: print(name, r, flush=True); continue
    a, sr = sf.read(out, dtype="float32")
    if a.ndim > 1: a = a.mean(axis=1)
    loud = np.where(np.abs(a) > 0.02)[0]
    speech = (loud[-1] - loud[0]) / sr if len(loud) else 0
    t = {"option": name, "file": out, "seconds": r.get("seconds"), "speech": round(speech, 2),
         "sps": round(syllables(TEXT) / speech, 2) if speech else None}
    takes.append(t); print(t, flush=True)
p.stdin.close(); p.wait()
json.dump({"text": TEXT, "saved": SAVED, "designed": DESIGNED, "takes": takes},
          open(os.path.join(OUT, "opening.json"), "w"), indent=1)
