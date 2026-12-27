# The sorting video's sound effects, synthesised: one stem per scene from its events (events.mjs), 48 kHz stereo.
# Everything is made here from sines and shaped noise, to match the look's paper and wood: a pitched woodblock tick per
# comparison (C major pentatonic by the bigger value compared), a soft paper brush when something moves (moving is
# free: no tick of its own), a marimba run up the staircase when a row is sorted, a two-note glass chime for the "?".
#   python3 scripts/sorting/sound/render.py [scene…]   (numpy; VoiceStudio's venv has it)
#   → renders/sound/every-sorting-algorithm-raced/music/sfx-<scene>.wav and a spectrogram-free level report
import json, math, os, sys, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
BOARD = 'every-sorting-algorithm-raced'
SRC = os.path.join(ROOT, 'renders/sound-src', BOARD)
OUT = os.path.join(ROOT, 'renders/sound', BOARD, 'music')
R = 48000
rng = np.random.default_rng(5)
PENTA = [0, 2, 4, 7, 9]

def db(x): return 10 ** (x / 20)
def note(d, base=261.63):
    """the d-th note of C major pentatonic from base (C4)"""
    o, k = divmod(int(d), 5)
    return base * 2 ** (o + PENTA[k] / 12)
def pitch_of(v, n, lo=0, span=14):
    return note(lo + round((v - 1) / max(1, n - 1) * span))
def t_(dur): return np.arange(int(dur * R)) / R
def env_exp(dur, tau, attack=0.0015):
    t = t_(dur); e = np.exp(-t / tau)
    if attack > 0: e *= np.minimum(1, t / attack)
    return e
def band(x, lo, hi):
    """noise (or anything) band-passed by FFT, with soft edges"""
    n = len(x); f = np.fft.rfftfreq(n, 1 / R); X = np.fft.rfft(x)
    w = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * w, n)
def noise(dur): return rng.standard_normal(int(dur * R))
def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1
    return x / m * peak

# ---------- voices ----------
_cache = {}
def cached(key, make):
    if key not in _cache: _cache[key] = make()
    return _cache[key]

def woodblock(f, dur=0.09):
    t = t_(dur)
    body = np.sin(2 * np.pi * f * t) * env_exp(dur, 0.022) + 0.45 * np.sin(2 * np.pi * f * 2.57 * t) * env_exp(dur, 0.009) + 0.2 * np.sin(2 * np.pi * f * 4.1 * t) * env_exp(dur, 0.004)
    click = np.zeros_like(t); c = band(noise(0.004), 1500, 9000) * np.hanning(int(0.004 * R)); click[:len(c)] += c * 0.5
    return norm(body + click)
def marimba(f, dur=0.7):
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) * env_exp(dur, 0.28, 0.002) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * env_exp(dur, 0.045) + 0.12 * np.sin(2 * np.pi * f * 9.9 * t) * env_exp(dur, 0.012)
    m = band(noise(0.006), 800, 6000) * np.hanning(int(0.006 * R)); x[:len(m)] += 0.15 * m
    return norm(x)
def glass(f, dur=1.8):
    t = t_(dur); x = 0
    for k, (r, tau, a) in enumerate([(1, 1.1, 1), (2.756, 0.55, 0.45), (5.404, 0.28, 0.25), (8.933, 0.14, 0.12)]):
        x = x + a * np.sin(2 * np.pi * f * r * t + k) * env_exp(dur, tau, 0.004)
    return norm(x * (1 + 0.04 * np.sin(2 * np.pi * 5.5 * t)))
def brush(dur=0.14, lo=900, hi=5200):
    x = band(noise(dur), lo, hi); n = len(x); w = np.sin(np.pi * np.arange(n) / n) ** 2
    return norm(x * w)
def whoosh(dur=0.7, lo=300, hi=2600):
    n = int(dur * R); x = noise(dur); out = np.zeros(n)
    # three bands handed over in turn: a sweep up through the paper
    for k, (a, b) in enumerate([(lo, lo * 3), (lo * 2, hi * 0.6), (lo * 4, hi)]):
        y = band(x, a, b); c = (k + 0.5) / 3; w = np.exp(-((np.arange(n) / n - c) / 0.22) ** 2); out += y * w
    return norm(out * np.sin(np.pi * np.arange(n) / n))
def pencil(dur=0.5):
    n = int(dur * R); x = band(noise(dur), 2200, 7500)
    grain = np.repeat(rng.uniform(0.3, 1, int(dur * 40) + 2), R // 40)[:n]
    return norm(x * grain * np.sin(np.pi * np.arange(n) / n) ** 0.5)
def tap(dur=0.06, f=180):
    t = t_(dur); x = np.sin(2 * np.pi * f * t) * env_exp(dur, 0.012) + 0.6 * band(noise(dur), 300, 2500) * env_exp(dur, 0.006)
    return norm(x)
def click(f=3200, dur=0.03):
    t = t_(dur); x = band(noise(dur), 2000, 10000) * env_exp(dur, 0.0018, 0.0002) + 0.35 * np.sin(2 * np.pi * f * t) * env_exp(dur, 0.006)
    return norm(x)
def thock(f=320, dur=0.12):
    t = t_(dur); ff = f * (1 + 0.6 * np.exp(-t / 0.01)); ph = 2 * np.pi * np.cumsum(ff) / R
    return norm(np.sin(ph) * env_exp(dur, 0.03) + 0.5 * band(noise(dur), 1200, 7000) * env_exp(dur, 0.002, 0.0002))
def thud(f=85, dur=0.3):
    t = t_(dur); ff = f * (1 + 0.5 * np.exp(-t / 0.03)); ph = 2 * np.pi * np.cumsum(ff) / R
    return norm(np.sin(ph) * env_exp(dur, 0.08, 0.003) + 0.25 * band(noise(dur), 80, 600) * env_exp(dur, 0.02))
def plop(f=700, dur=0.15):
    t = t_(dur); ff = f * (0.5 + 0.5 * np.exp(-t / 0.018)); ph = 2 * np.pi * np.cumsum(ff) / R
    return norm(np.sin(ph) * env_exp(dur, 0.04, 0.001))
def chop(f, dur=0.16):
    t = t_(dur); x = band(noise(dur), 2500, 12000) * env_exp(dur, 0.012, 0.0003)
    x += 0.4 * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.4 * t)) * env_exp(dur, 0.05)
    return norm(x)
def subdrop(dur=1.6):
    t = t_(dur); ff = 34 + 90 * np.exp(-t / 0.35); ph = 2 * np.pi * np.cumsum(ff) / R
    x = np.sin(ph) * np.minimum(1, t / 0.02) * np.exp(-t / 0.9) + 0.15 * band(noise(dur), 30, 200) * np.exp(-t / 0.5)
    return norm(x)
def hum(dur, f=55):
    t = t_(dur); x = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.5), (3, 0.3), (4, 0.15)])
    x *= 1 + 0.15 * np.sin(2 * np.pi * 3 * t); n = len(t); fade = np.minimum(1, np.minimum(t / 0.25, (dur - t) / 0.4))
    return norm(x * fade)
def gliss(dur, f0=180, f1=1200):
    t = t_(dur); ff = f0 * (f1 / f0) ** (t / dur) * (1 + 0.006 * np.sin(2 * np.pi * 5 * t)); ph = 2 * np.pi * np.cumsum(ff) / R
    x = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)
    return norm(x * np.minimum(1, np.minimum(t / 0.15, (dur - t) / 0.3)))

# ---------- the mix ----------
class Stem:
    def __init__(self, length):
        self.n = int(length * R); self.L = np.zeros(self.n); self.Rr = np.zeros(self.n)
    def put(self, t, x, gain_db=0.0, pan=0.0):
        i = int(round(t * R));
        if i >= self.n or i + len(x) <= 0: return
        if i < 0: x = x[-i:]; i = 0
        x = x[: self.n - i] * db(gain_db); a = (max(-1, min(1, pan)) + 1) * math.pi / 4
        self.L[i:i + len(x)] += x * math.cos(a); self.Rr[i:i + len(x)] += x * math.sin(a)

def local_rate(times, i, win=0.2):
    t = times[i]; lo = np.searchsorted(times, t - win); hi = np.searchsorted(times, t + win)
    return (hi - lo) / (2 * win)

def render(scene):
    data = json.load(open(os.path.join(SRC, f'{scene}.json'))); L = data['length']; S = Stem(L); E = data['events']
    # comparisons, per node: thinned when fast, so a fast-forward is a melodic flutter rather than a buzz
    by = {}
    for e in E:
        if e['kind'] == 'cmp': by.setdefault((e['node'], e.get('lane', -1) if not e.get('race') else 'race'), []).append(e)
    for key, es in by.items():
        times = np.array([e['t'] for e in es]); race = key[1] == 'race'; cap = 46 if race else 22
        for i, e in enumerate(es):
            r = local_rate(times, i); keep = min(1, cap / max(r, 1e-9))
            if keep < 1 and rng.random() > keep: continue
            g = -16 - (0 if r < 6 else 7 * math.log2(min(r, 400) / 6) ** 0.8) - (5 if e.get('small') else 0) - (2 if race else 0)
            f = pitch_of(e['v'], e['n'], lo=0 if not race else 2, span=14)
            if race: S.put(e['t'], cached(('mar', round(f, 1)), lambda: marimba(f, 0.35)), g - 1, e['pan'])
            else: S.put(e['t'], cached(('wb', round(f, 1)), lambda: woodblock(f)), g, e['pan'] * 0.7)
            if e.get('moved') and r < 30:
                if e.get('algo') == 'selection': S.put(e['t'] + 0.05, cached('clack', lambda: thock(240, 0.14)), g - 2, e['pan'])
                elif e.get('algo') == 'shell' and e.get('span', 1) > 1:
                    sp = e['span']; S.put(e['t'] + 0.03, cached(('zip', sp), lambda: gliss(0.09, 500, 500 + 60 * sp)), g - 8, e['pan'])
                else: S.put(e['t'] + 0.03, cached('brush', lambda: brush()), g - 9, e['pan'])
            if e.get('hop') and r < 30: S.put(e['t'] + 0.02, cached('radar', lambda: click(2600, 0.05)), g - 10, e['pan'])
    # one run up the staircase per row: the hero wash and the last comparison are the same moment
    seen = {}; keep = []
    for e in E:
        if e['kind'] == 'finish':
            if e['t'] - seen.get(e['node'], -9) < 1.5: continue
            seen[e['node']] = e['t']
        keep.append(e)
    for e in keep:
        k, t = e['kind'], e['t']; soft = e.get('soft')
        if k == 'cmp': continue
        if k == 'finish':
            n = 32 if not soft else 16
            for j in range(n):
                f = note(j * 15 / n); S.put(t + j * (0.42 / n), cached(('mar', round(f, 1)), lambda: marimba(f, 0.6)), -24 - (5 if soft else 0) + j * 0.1, -0.6 + 1.2 * j / n)
        elif k == 'done':
            if e.get('mystery') and e['place'] == 1:
                for j, f in enumerate([note(10), note(12), note(13), note(15)]): S.put(t + j * 0.012, cached(('glass', round(f, 1)), lambda: glass(f)), -20)
            else:
                f = note(max(4, 14 - e['place'] * 1.2)); S.put(t, cached(('glass', round(f, 1)), lambda: glass(f, 1.2)), -24 - e['place'] * 0.6, ((e['lane'] - 3.5) / 7) * 0.4)
        elif k == 'chord':
            for j, f in enumerate([note(5), note(7), note(8), note(10)]):
                S.put(t + j * 0.02, cached(('mar', round(f, 1)), lambda: marimba(f, 1.0)), -19)
                S.put(t + j * 0.02, cached(('glass', round(f * 2, 1)), lambda: glass(f * 2, 1.6)), -27)
        elif k == 'motif':
            S.put(t, cached(('glass', 987.8), lambda: glass(987.77)), -24 if e.get('said') else -22, -0.1)
            S.put(t + 0.16, cached(('glass', 1318.5), lambda: glass(1318.51)), -25 if e.get('said') else -23, 0.1)
        elif k == 'circle': S.put(t, cached('pencil5', lambda: pencil(0.55)), -30)
        elif k == 'scratch':
            for j in range(int(e['dur'] / 0.18)): S.put(t + j * 0.18 + rng.uniform(0, 0.05), pencil(0.22), -33, rng.uniform(-0.5, 0.5))
        elif k == 'latch': S.put(t, cached('latch', lambda: click(4200, 0.03)), -26)
        elif k == 'tap': S.put(t, cached('tap', lambda: tap()), -30 if soft else -27)
        elif k == 'appear': S.put(t, cached('appear', lambda: whoosh(0.4, 500, 3500)), -34)
        elif k == 'whoosh': S.put(max(0, t - (0.15 if t > 0 else 0)), cached(('whoosh', soft), lambda: whoosh(0.8 if soft else 0.6)), -33 if soft else -28)
        elif k == 'flip':
            S.put(t, cached('tap', lambda: tap()), -25); S.put(t + 0.07, cached('tap2', lambda: tap(0.05, 260)), -26); S.put(t, cached('flipw', lambda: whoosh(0.25, 800, 4000)), -30)
        elif k == 'stack': S.put(t, cached(('mar', 'st'), lambda: marimba(note(9), 0.25)), -25)
        elif k == 'pop': S.put(t, cached('pop', lambda: thock(300)), -24)
        elif k == 'click':
            S.put(t - 0.03, cached('mdown', lambda: click(2400, 0.025)), -18); S.put(t + 0.06, cached('mup', lambda: click(3000, 0.02)), -22)
        elif k == 'snap':
            for j in range(14): S.put(t + j * 0.011, cached(('snp', j % 4), lambda: click(1800 + 300 * (j % 4), 0.015)), -27 - j * 0.3, -0.4 + j * 0.06)
            S.put(t, cached('snapw', lambda: whoosh(0.3, 700, 5000)), -28)
        elif k == 'watch':
            S.put(t, cached('w1', lambda: click(3600, 0.04)), -19); S.put(t + 0.045, cached('w2', lambda: click(4400, 0.03)), -24)
        elif k == 'spinner':
            d = e['dur'] + 0.3; S.put(t, hum(d, 55), -27)
            for j in range(int(d * 6)): S.put(t + j / 6, cached('stick', lambda: click(1500, 0.02)), -31)
        elif k == 'ticking':
            for j in range(int(e['dur'] * 5)): S.put(t + j / 5, cached('wtick', lambda: click(5200, 0.012)), -34)
        elif k == 'keys':
            for j in range(8): S.put(t + j * 0.075 + rng.uniform(0, 0.02), cached(('key', j % 3), lambda: thock(340 + 40 * (j % 3), 0.07)), -24, -0.2 + j * 0.05)
        elif k == 'cascade':
            for j in range(24): S.put(t + j * 0.035 + rng.uniform(0, 0.01), cached(('ctap', j % 5), lambda: tap(0.05, 150 + 25 * (j % 5))), -31, rng.uniform(-0.6, 0.6))
        elif k == 'fold': S.put(t, brush(0.12, 600 + 300 * e['level'], 6000), -23, 0)
        elif k == 'thud': S.put(t, cached(('thud', e['depth']), lambda: thud(110 - 9 * e['depth'])), -27)
        elif k == 'sweep':
            for j in range(12): f = note(j * 0.8, 130.8); S.put(t + j * e['dur'] / 12, cached(('mar', round(f, 1)), lambda: marimba(f, 0.6)), -22 + j * 0.2, -0.5 + j / 12)
        elif k == 'grain':
            hi = e['algo'] == 'tim'; f = pitch_of(e['v'], e['n'], lo=5 if hi else 0, span=12)
            S.put(t, cached(('gr', hi, round(f, 1)), lambda: marimba(f, 0.18) if hi else woodblock(f * 0.5, 0.06)), -27 if hi else -29, e['pan'])
        elif k == 'rise': S.put(t, gliss(e['dur'] + 0.3, 160, 900), -30 if soft else -27)
        elif k == 'hum': S.put(t, hum(e['dur'] + 0.4, 110), -33)
        elif k == 'chop':
            frac = e['k'] / e['of']
            if e.get('search'): S.put(t, cached(('bs', e['k']), lambda: click(2200 + 90 * e['k'], 0.03)), -22, (1 - frac) * (1 if e['k'] % 2 else -1) * 0.8)
            else: S.put(t, cached(('chop', e['k'] // 4), lambda: chop(500 * 2 ** (2 * frac))), -24 - 4 * (1 - frac))
        elif k == 'drop': S.put(t, cached('sub', lambda: subdrop()), -14)
        elif k == 'patter': S.put(t, cached(('pat', int(rng.integers(0, 6))), lambda: tap(0.03, 700 + 150 * int(rng.integers(0, 6)))), -38, rng.uniform(-0.7, 0.7))
        elif k == 'ding': S.put(t, cached(('glass', 1568), lambda: glass(1567.98)), -23)
        elif k == 'plop': S.put(t, cached(('plop', e['k'] % 6), lambda: plop(520 + 70 * (e['k'] % 6))), -25, -0.5 + e['k'] / 32)
        elif k == 'shuffle':
            for j in range(10): S.put(t + j * 0.012, cached(('sh', j % 3), lambda: click(1200 + 400 * (j % 3), 0.01)), -33, rng.uniform(-0.4, 0.4))
            S.put(t, cached('shw', lambda: brush(0.12, 1500, 7000)), -31)
    # end each stem with a short fade, so a cut never clicks
    f = int(0.05 * R); S.L[-f:] *= np.linspace(1, 0, f); S.Rr[-f:] *= np.linspace(1, 0, f)
    os.makedirs(OUT, exist_ok=True)
    pcm = np.stack([S.L, S.Rr], 1); peak = float(np.max(np.abs(pcm)))
    if peak > 0.89: pcm *= 0.89 / peak
    out = os.path.join(OUT, f'sfx-{scene}.wav')
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(pcm, -1, 1) * 32767).astype('<i2').tobytes())
    rms = float(np.sqrt(np.mean(pcm ** 2))) or 1e-9
    print(f'{scene}: {L:.1f} s · peak {20 * math.log10(max(peak, 1e-9)):.1f} dBFS · rms {20 * math.log10(rms):.1f} dBFS')

scenes = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.json') and f not in ('music.json', 'cues.json'))
for s in scenes: render(s)
