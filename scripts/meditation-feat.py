"""Voice fingerprints for scripts/meditation.ts: for each WAV, the mean log-mel envelope of its loud frames (timbre,
level removed) and its median pitch, so clips of one voice can be compared. Prints a JSON list.
   python meditation-feat.py clip-001.wav clip-002.wav ..."""
import json, sys, wave
import numpy as np

BANDS, LO, HI, FFT = 40, 80.0, 8000.0, 1024

def mel(f): return 2595 * np.log10(1 + f / 700)
def imel(m): return 700 * (10 ** (m / 2595) - 1)

def filterbank(rate):
    pts = imel(np.linspace(mel(LO), mel(min(HI, rate / 2 - 1)), BANDS + 2))
    bins = np.floor((FFT + 1) * pts / rate).astype(int)
    fb = np.zeros((BANDS, FFT // 2 + 1))
    for i in range(BANDS):
        a, b, c = bins[i], bins[i + 1], bins[i + 2]
        for k in range(a, b): fb[i, k] = (k - a) / max(1, b - a)
        for k in range(b, c): fb[i, k] = (c - k) / max(1, c - b)
    return fb

def features(path):
    w = wave.open(path)
    rate, n, ch, width = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
    raw = w.readframes(n)
    x = np.frombuffer(raw, dtype=np.int16 if width == 2 else np.int32).astype(np.float64)
    if ch > 1: x = x[::ch]
    x /= 32768.0 if width == 2 else 2147483648.0
    hop, win = int(rate * 0.010), int(rate * 0.025)
    if len(x) < win * 4: return None
    frames = np.lib.stride_tricks.sliding_window_view(x, win)[::hop]
    energy = 10 * np.log10((frames ** 2).mean(axis=1) + 1e-12)
    loud = frames[energy > energy.max() - 25]
    spec = np.abs(np.fft.rfft(loud * np.hanning(win), n=FFT, axis=1)) ** 2
    logmel = np.log(spec @ filterbank(rate).T + 1e-10).mean(axis=0)
    logmel -= logmel.mean()
    # pitch: autocorrelation over 40 ms windows of the loud frames, 70-320 Hz
    f0 = []
    w40, lo, hi = int(rate * 0.04), int(rate / 320), int(rate / 70)
    for i in range(0, len(x) - w40, int(rate * 0.02)):
        s = x[i:i + w40]
        if 10 * np.log10((s ** 2).mean() + 1e-12) < energy.max() - 20: continue
        s = s - s.mean()
        ac = np.correlate(s, s, 'full')[len(s) - 1:]
        lag = lo + int(np.argmax(ac[lo:hi]))
        if ac[0] > 0 and ac[lag] > 0.6 * ac[0]: f0.append(rate / lag)
    return {'file': path, 'seconds': n / rate, 'mel': logmel.tolist(), 'f0': float(np.median(f0)) if len(f0) > 5 else None}

print(json.dumps([r for r in (features(p) for p in sys.argv[1:]) if r]))
