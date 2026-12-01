# The airport lesson's lines spoken at VoiceStudio's best: each cloned from its voice's studio reference (voice-cast.json)
# by VoxCPM2 at 64 refinement steps, as 32-bit float at its own 48 kHz with no processing, several takes of each; every
# take heard back (faster-whisper) and measured, and the best kept: every word right, the voice's own pitch and timbre, the
# pace its kind of line wants, the full band, nothing cut off. Run by voices.ts, which lists the lines (lines.json) and
# masters the takes chosen here (takes.json: each line's file, seed and measures). Lines already spoken with the same
# words and voice are kept; `--again id,id` speaks them anew.
#   HF_HUB_OFFLINE=1 ~/Desktop/VoiceStudio/.venv/bin/python -W ignore showcases/english/speak-lines.py [--takes 5] [--again id,id]
import sys, os, json, random, zlib, importlib.util
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
RUNS = os.path.join(ROOT, 'renders', 'voice', 'airport-lesson', 'studio')
spec = importlib.util.spec_from_file_location('cast_voices', os.path.join(HERE, 'cast-voices.py')); cv = importlib.util.module_from_spec(spec); spec.loader.exec_module(cv)
import requests, librosa, soundfile as sf
from faster_whisper import WhisperModel
src = open(os.path.join(HERE, 'check-voices.py')).read().split('asr = WhisperModel')[0]
ns = {'__file__': os.path.join(HERE, 'check-voices.py')}; exec(src, ns)
args = sys.argv[1:]
TAKES = int(args[args.index('--takes') + 1]) if '--takes' in args else 5
AGAIN = set(args[args.index('--again') + 1].split(',')) if '--again' in args else set()
cast = json.load(open(os.path.join(HERE, 'voice-cast.json')))
lines = json.load(open(os.path.join(RUNS, 'lines.json')))
book_file = os.path.join(RUNS, 'takes.json')
book = json.load(open(book_file)) if os.path.exists(book_file) else {}
asr = WhisperModel('small.en', device='cpu', compute_type='int8')


def speak(text, dest, seed, profile, instruct=None):
    data = {'text': text, 'engine': 'voxcpm2', 'language': 'English', 'num_step': '64', 'seed': str(seed), 'effect_preset': 'raw', 'wav_bits': '32', 'postprocess_output': 'false', 'profile_id': profile}
    if instruct: data['instruct'] = instruct
    r = requests.post(f'{cv.API}/generate', data=data, timeout=900); r.raise_for_status()
    with open(dest, 'wb') as f: f.write(r.content)


def timbre(y):
    """The voice's colour: its mean cepstrum over the loud frames, the overall level left out."""
    M = librosa.feature.mfcc(y=y, sr=16000, n_mfcc=20); e = librosa.feature.rms(y=y)[0][:M.shape[1]]
    return M[1:, e > e.max() * .15].mean(1)


refs = {}
def ref(role):
    """A voice's own pitch and timbre, from its reference."""
    if role not in refs:
        r = requests.get(f"{cv.API}/profiles/{cast['voices'][role]['profile']}/audio", timeout=60); f = os.path.join(RUNS, f'ref-{role}.wav')
        with open(f, 'wb') as o: o.write(r.content)
        y, _ = librosa.load(f, sr=16000)
        refs[role] = {**cv.measure(f), 'timbre': timbre(y)}
    return refs[role]


def judge(f, line):
    heard = ' '.join(s.text for s in asr.transcribe(f, beam_size=5, language='en')[0]).strip()
    wrong, n = ns['wer'](line['text'], heard)
    m, R = cv.measure(f), ref(line['role'])
    y, _ = librosa.load(f, sr=16000); yt, ix = librosa.effects.trim(y, top_db=38)
    secs = len(yt) / 16000
    parts = librosa.effects.split(yt, top_db=36)
    gaps = [(b[0] - a[1]) / 16000 for a, b in zip(parts[:-1], parts[1:])]
    # its pace while speaking: the pauses at its stops left out
    pace = sum(ns['syll'](w) for w in line['text'].split()) / max(.1, secs - sum(g for g in gaps if g > .16))
    tail = y[ix[1] - 480:ix[1]]; cut = len(y) - ix[1] < 400 and float(np.abs(tail).max()) > .12 * float(np.abs(yt).max())
    stops = sum(line['text'].count(c) for c in '.,!?:…') - 1
    off = abs(12 * np.log2(max(1, m['f0']) / R['f0'])) if m['f0'] else 2.
    short = len(line['text'].split()) < 3
    dist = float(np.linalg.norm(timbre(yt) - R['timbre']))
    s = 6. * wrong + max(0, off - 1.2) * (.3 if short else .7) + dist * .05 + (0 if short else abs(pace - line['pace']) * 1.1) + max(0, -22 - m['b5']) * .1 + max(0, m['floor'] + 42) * .06
    if not m['f0']: s += 3.  # (no pitch found: a creak or a whisper)
    s += 4. * cut + (2. if m['clip'] else 0) + sum(max(0, g - .75) for g in gaps) * 1.5 + (sum(1 for g in gaps if g > .3) > max(0, stops)) * 1. + (max(0, 2 - m['sd']) if not short else 0) + max(0, m['sd'] - 7) * .5
    return {'score': round(float(s), 2), 'wrong': int(wrong), 'heard': heard if wrong else '', 'pace': round(pace, 2), 'f0': m['f0'], 'sd': m['sd'], 'b5': m['b5'], 'floor': m['floor'], 'seconds': round(secs, 2), 'timbre': round(dist, 1), 'cut': bool(cut)}


for line in lines:
    role, lid = line['role'], line['id']
    profile = cast['voices'][role]['profile']
    was = book.get(lid)
    if was and lid not in AGAIN and was['text'] == line['text'] and was['profile'] == profile and os.path.exists(os.path.join(RUNS, was['file'])): continue
    rnd = random.Random(zlib.crc32(f'{lid}{profile}{"again" if lid in AGAIN else ""}{was["seed"] if was and lid in AGAIN else ""}'.encode()))
    again = lid in AGAIN and was and was['text'] == line['text'] and was['profile'] == profile and os.path.exists(os.path.join(RUNS, was['file']))
    best = {**judge(os.path.join(RUNS, was['file']), line), 'seed': was['seed'], 'file': was['file'], **({'direction': was['direction']} if was.get('direction') else {})} if again else None
    quick = again and best['pace'] > line['pace'] + .5
    for k in range(TAKES if again else TAKES * 2):
        # (a second round only where the first found nothing good; what the learner repeats is directed to go slower every
        # other take, as a short line comes out fast whatever its reference)
        if k >= TAKES and best and best['wrong'] == 0 and best['score'] < 5: break
        seed, slow = rnd.randint(100000, 999999), ['slow', 'very slow', None][k % 3] if quick else 'slow' if line.get('slow') and k % 2 else 'speaking calmly and a little slower' if k >= TAKES and not line.get('slow') and best and best['pace'] > line['pace'] + 1 else None
        f = os.path.join(RUNS, f'{lid}-{seed}.wav')
        speak(line['text'], f, seed, profile, slow)
        j = {**judge(f, line), 'seed': seed, 'file': os.path.basename(f), **({'direction': slow} if slow else {})}
        if best is None or j['score'] < best['score']:
            if best: os.remove(os.path.join(RUNS, best['file']))
            best = j
        else: os.remove(f)
    book[lid] = {**best, 'text': line['text'], 'role': role, 'profile': profile}
    json.dump(book, open(book_file, 'w'), indent=1)
    print(f"{lid:14} {best['score']:5} {best['seconds']:5}s {best['pace']:4} syl/s {best['f0']} Hz b5 {best['b5']} wrong {best['wrong']} {best['heard']}", flush=True)

# ---- mastering: the takes chosen, made into what the lesson plays (master/<id>.wav, 48 kHz 24-bit) ----
from pedalboard import Pedalboard, HighpassFilter, LowpassFilter, HighShelfFilter, PeakFilter
SR = 48000
OUT = os.path.join(RUNS, 'master'); os.makedirs(OUT, exist_ok=True)
#: A studio voice's 5–8 kHz against its whole over a set of lines, dB (measured on two real recordings: −18 and −13; this
#: is their dull side, so nothing hisses): a voice short of it is given a little air, one past it is softened.
BRIGHT = -17.5


def speech_rms(y):
    e = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
    return float(np.sqrt((e[e > e.max() * .12] ** 2).mean()))


def trimmed(f, pre=.09, post=.2, most=.65):
    """A take cut to its words with a breath either side (a lone tick after them does not count as one), its long pauses shortened."""
    y, sr = sf.read(f, dtype='float32', always_2d=True); y = y.mean(1)
    if sr != SR: y = librosa.resample(y, orig_sr=sr, target_sr=SR)
    hop = 240; e = librosa.feature.rms(y=y, frame_length=960, hop_length=hop)[0]; on = 20 * np.log10(e / e.max() + 1e-9) > -40
    # runs of sound, a tick of under 45 ms left out unless it is close to another
    ix = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); runs = [(a, b) for a, b in zip(ix[::2], ix[1::2])]
    runs = [(a, b) for k, (a, b) in enumerate(runs) if (b - a) * hop / SR > .045 or (k and a - runs[k - 1][1] < 60) or (k + 1 < len(runs) and runs[k + 1][0] - b < 60)]
    parts, at = [], max(0, runs[0][0] * hop - int(pre * SR))
    fade = int(.02 * SR); ramp = np.linspace(0, 1, fade, dtype='float32')
    for (_, b), (c, _) in zip(runs[:-1], runs[1:]):
        gap = (c - b) * hop / SR
        if gap > most:
            cut, to = b * hop + int((most / 2 + .04) * SR), c * hop - int((most / 2 - .04) * SR)
            seg = y[at:cut].copy(); seg[-fade:] *= ramp[::-1]; parts.append(seg); at = to
            y[at:at + fade] *= ramp
    end = min(len(y), runs[-1][1] * hop + int(post * SR))
    parts.append(y[at:end]); out = np.concatenate(parts)
    n = int(.012 * SR); out[:n] *= np.linspace(0, 1, n) ** 2; out[-n * 6:] *= np.linspace(1, 0, n * 6) ** 2
    return np.concatenate([out, np.zeros(int(.06 * SR), dtype='float32')])


def limit(y, db=-2.5):
    """Peaks held under a ceiling by a gain that looks ahead 3 ms and lets go over 60 (no gain of its own added)."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    x = np.atleast_2d(y); top = 10 ** (db / 20)
    env = maximum_filter1d(np.abs(x).max(0), int(.006 * SR) | 1)
    g = np.minimum(1, top / np.maximum(env, 1e-9))
    from scipy.ndimage import minimum_filter1d
    g = uniform_filter1d(minimum_filter1d(g, int(.02 * SR) | 1), int(.02 * SR) | 1)
    out = np.clip(x * np.minimum(g, 1), -top, top).astype('float32')
    return out if y.ndim > 1 else out[0]


def level(y, db=-19.):
    return limit(y * (10 ** (db / 20) / speech_rms(y)))


def tone(role):
    """The shelf above 5 kHz a voice's whole set of lines wants (the same for each): up where it is dull, down where it hisses."""
    ys = [y / np.sqrt((y ** 2).mean()) for y in (trimmed(os.path.join(RUNS, t['file'])) for t in book.values() if t['role'] == role and t['seconds'] > 1.5)]
    P = (np.abs(librosa.stft(np.concatenate(ys), n_fft=4096, hop_length=1024)) ** 2).mean(1); fr = librosa.fft_frequencies(sr=SR, n_fft=4096)
    b = 10 * np.log10(P[(fr >= 5000) & (fr < 8000)].sum() / P.sum())
    return float(np.clip((BRIGHT - b) * .9, -5.5, 3))


def chime():
    """Three struck notes, each a bar's own partials dying away at their own rates."""
    t = np.arange(int(3.2 * SR)) / SR; out = np.zeros(len(t))
    for k, f in enumerate([783.99, 659.26, 523.25]):
        t0 = .5 * k; u = np.maximum(0, t - t0); on = (t >= t0) * (1 - np.exp(-u * 420))
        for m, a, d in [(1, 1, 1.15), (2.0, .3, .75), (2.99, .14, .5), (4.07, .07, .34), (5.43, .03, .22)]: out += on * a * np.exp(-u / d * 2.2) * np.sin(2 * np.pi * f * m * u)
    return (out * .16).astype('float32')


def hall(seed):
    """A terminal's echo: early slaps off its walls, then a second and a half dying away, its top first."""
    g = np.random.default_rng(seed); n = int(1.7 * SR); t = np.arange(n) / SR
    low = Pedalboard([LowpassFilter(1800)])(g.standard_normal(n).astype('float32'), SR) * np.exp(-t * 6.91 / 1.55) * 1.6
    high = Pedalboard([HighpassFilter(1800), LowpassFilter(5200)])(g.standard_normal(n).astype('float32'), SR) * np.exp(-t * 6.91 / .85)
    ir = (low + high) * (1 - np.exp(-t * 60))
    for ms in g.uniform(14, 95, 9): ir[int(ms / 1000 * SR)] += g.choice([-1, 1]) * 5.5 * np.exp(-ms / 70)
    return np.concatenate([np.zeros(int(.018 * SR)), ir / np.sqrt((ir ** 2).sum())]).astype('float32')


VOICE_AT = 2.05
def announce(y):
    """A voice as the terminal's speakers have it: a horn's band, a little grain, the hall on both sides, the chime before it."""
    v = Pedalboard([HighpassFilter(230), HighpassFilter(230), PeakFilter(2600, 4, .8), LowpassFilter(6800)])(y, SR)
    v = level(np.tanh(v / np.abs(v).max() * 1.2), -20.5)
    dry = np.concatenate([np.zeros(int(VOICE_AT * SR)), v, np.zeros(int(1.6 * SR))]).astype('float32')
    c = chime(); dry[:len(c)] += c * .9
    sides = []
    for s in (7, 19): w = np.convolve(dry, hall(s), mode='full')[:len(dry)] if len(dry) < 4000 else librosa.util.fix_length(np.fft.irfft(np.fft.rfft(dry, 2 * len(dry)) * np.fft.rfft(hall(s), 2 * len(dry))), size=len(dry)); sides.append(dry * .95 + w * .2)
    out = np.stack(sides).astype('float32')
    return limit(out)


shelf = {role: tone(role) for role in {l['role'] for l in lines}}
print('shelf above 5 kHz (dB):', {k: round(v, 1) for k, v in shelf.items()})
for line in lines:
    y = trimmed(os.path.join(RUNS, book[line['id']]['file']))
    g = shelf[line['role']]
    y = Pedalboard([HighpassFilter(70)] + ([HighShelfFilter(5000, g, .7)] if abs(g) > .4 else []))(y, SR)
    y = level(y)
    sf.write(os.path.join(OUT, f"{line['id']}-dry.wav"), y, SR, subtype='PCM_24')
    sf.write(os.path.join(OUT, f"{line['id']}.wav"), announce(y).T if line['role'] == 'pa' else y, SR, subtype='PCM_24')
json.dump({'voiceAt': VOICE_AT}, open(os.path.join(OUT, 'master.json'), 'w'))
