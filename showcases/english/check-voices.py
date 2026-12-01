# Checks the airport lesson's recordings as the lesson plays them (the AAC files voices.ts wrote): each heard back with
# faster-whisper (small.en, offline) and compared with the words it should say, numbers normalised ("ten past ten" =
# "10 past 10", "B A five oh two" = "BA502"), its pace in syllables a second, its loudness and its peak. Its rules are
# speak-lines.py's too.
#   HF_HUB_OFFLINE=1 ~/Desktop/VoiceStudio/.venv/bin/python -W ignore showcases/english/check-voices.py
import os, re, json, sys
import numpy as np, librosa
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUNS = os.path.join(ROOT, 'renders', 'voice', 'airport-lesson', 'studio')
AUDIO = os.path.join(ROOT, 'scenes', 'assets', 'check-in-at-the-airport', 'audio')
NUM = {'zero': '0', 'oh': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10',
       'eleven': '11', 'twelve': '12', 'thirteen': '13', 'fourteen': '14', 'fifteen': '15', 'sixteen': '16', 'twenty': '20', 'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60', 'hundred': '00'}

def norm(s):
    s = s.lower().replace('£', ' pound ').replace('%', ' percent ')
    s = re.sub(r"(\d)\.(\d)", r'\1 point \2', s)
    toks = re.sub(r"[^a-z0-9' ]", ' ', s.replace('-', ' ')).split()
    out = []
    for t in toks:
        t = NUM.get(t, t)
        # "twenty four" / "24", "five oh two" / "502", "b a" / "ba": runs of digits and single letters joined
        if out and re.fullmatch(r'\d+', t) and re.fullmatch(r'\d+', out[-1]):
            if out[-1].endswith('0') and len(out[-1]) == 2 and len(t) == 1: out[-1] = out[-1][0] + t  # twenty four → 24
            else: out[-1] += t
        # a code's letters and digits joined: "b a" → "ba", "fourteen b" → "14b" ("a" and "i" stay words except after a lone letter)
        elif out and len(t) == 1 and t.isalpha() and ((len(out[-1]) == 1 and out[-1].isalpha() and out[-1] not in ('a', 'i')) or re.fullmatch(r'\d+', out[-1])): out[-1] += t
        elif out and re.fullmatch(r'\d+', t) and re.fullmatch(r'[a-z]{2}', out[-1]) and out[-1] in ('ba',): out[-1] += t
        else: out.append(t)
    # spellings and units the transcript writes its own way
    out = [{'milliliters': 'millilitres', 'millilitre': 'millilitres'}.get(t, t) for t in out]
    return [t for t in out if t not in ('pound', 'pounds', 's', 'ml', 'kilos', 'kg')]

def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    # the same letters and digits once spaces are gone: codes and numbers written apart or together ("B A 502", "BA-502")
    if ''.join(r) == ''.join(h): return 0, len(r)
    d = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1): d[i][0] = i
    for j in range(len(h) + 1): d[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1): d[i][j] = min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (r[i-1] != h[j-1]))
    return d[len(r)][len(h)], len(r)

def syll(w):
    w = re.sub(r'[^a-z]', '', w.lower()); n = len(re.findall(r'[aeiouy]+', w))
    if w.endswith('e') and not w.endswith(('le', 'ee')) and n > 1: n -= 1
    return max(1, n) if w else 0

asr = WhisperModel('small.en', device='cpu', compute_type='int8')
import subprocess, tempfile
bad, levels = [], {}
for line in json.load(open(os.path.join(RUNS, 'lines.json'))):
    wav = os.path.join(tempfile.gettempdir(), f"check-{line['id']}.wav")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(AUDIO, f"{line['id']}.m4a"), '-ac', '1', wav], check=True)
    heard = ' '.join(s.text for s in asr.transcribe(wav, beam_size=5, language='en')[0]).strip()
    errs, n = wer(line['text'], heard)
    y, sr = librosa.load(wav, sr=16000); yt, _ = librosa.effects.trim(y, top_db=35); os.remove(wav)
    pace = sum(syll(w) for w in line['text'].split()) / max(.1, len(yt) / sr)
    e = librosa.feature.rms(y=y)[0]; rms = 20 * np.log10(np.sqrt((e[e > e.max() * .12] ** 2).mean())); peak = 20 * np.log10(np.abs(y).max())
    levels[line['id']] = rms
    flag = errs > 0 or (line['role'] != 'pa' and pace > 5.6)
    print(f"{'!!' if flag else 'ok'} {line['role']:4} {line['id']:14} {len(y) / sr:5.2f}s {pace:4.2f} syl/s {rms:6.1f} dB pk {peak:5.1f}  {errs}/{n}  said: {line['text']}" + (f"\n     heard: {heard}" if errs else ''))
    if flag: bad.append(line['id'])
print(json.dumps({'again': bad, 'loudness spread dB': round(float(np.ptp(list(levels.values()))), 1)}))
