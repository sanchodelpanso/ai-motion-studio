# The airport lesson's three voices, designed with VoxCPM2 in VoiceStudio and saved there as voice profiles, so that
# voices.ts can clone every line from one fixed reference (a designed voice drifts from line to line; a cloned one
# does not). A cloned voice is never clearer than its reference, so the reference is chosen for its sound as much as its
# character: VoxCPM2 gives some designed voices almost nothing above 5 kHz (the first cast, 2026-11-26: muffled), others a
# studio's full band.
#   audition: each role's descriptions read with many seeds, at the most refinement steps;
#     each take heard back (faster-whisper) and measured (its band above 5 kHz, its floor, its pitch and pace,
#     its median pitch's steadiness). Takes and takes.json in .scratch/airport-vox/cast2/
#   save: a role's chosen take saved as a VoiceStudio profile with its words as the transcript; voice-cast.json records it
# HF_HUB_OFFLINE=1 ~/Desktop/VoiceStudio/.venv/bin/python -I showcases/english/cast-voices.py audition amy you pa [--seeds 8] [--steps 12]
#     (a voice is the seed's and the step count's together: `final` reads a draft again at 64, but it is then another
#     reading, not the same one better; the cast of 2026-12-01 are drafts of 10, and their lines cloned at 64)
# ~/Desktop/VoiceStudio/.venv/bin/python -I showcases/english/cast-voices.py save amy=a-1207 you=b-4411 pa=a-31
import sys, os, json, subprocess
import numpy as np
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
API = os.environ.get('VOICESTUDIO_URL', 'http://127.0.0.1:3900').rstrip('/')
TAKES = os.path.join(ROOT, '.scratch', 'airport-vox', 'cast2')
CAST = os.path.join(HERE, 'voice-cast.json')
STEPS = 64
ROLES = {
    'amy': {
        'name': 'Airport lesson · Amy, studio',
        'descriptions': {
            'a': 'Young woman, standard southern British English accent, warm, friendly, studio quality.',
            'b': 'Woman in her thirties, modern RP British accent, friendly customer service, natural, clear studio recording.',
        },
        'f0': (175, 245),
        'text': "Good morning! Could I see your passport, please? Thanks so much. You're after a window seat, so I'll ask for you, but I can't promise anything. There we are: it's all yours. Have a lovely flight!",
    },
    'you': {
        'name': 'Airport lesson · Traveller, studio',
        'descriptions': {
            'a': 'Young man, standard southern British English accent, warm, friendly, studio quality.',
            'b': 'Man in his late twenties, modern RP British accent, polite and relaxed, natural, clear studio recording.',
        },
        'f0': (95, 145),
        'text': "Good morning. Here's my passport. I'm after a window seat, if that's possible; I can't sleep on the aisle. And could I ask you one more thing, please? What time does boarding start? Great, thanks very much.",
    },
    'pa': {
        'name': 'Airport lesson · Announcer, studio',
        'descriptions': {
            'a': 'Woman, British accent, formal airport announcer, calm, clear, studio quality.',
            'b': 'Man, British accent, formal airport announcer, calm, clear, studio quality.',
        },
        'f0': (90, 230),
        'text': 'Good morning, ladies and gentlemen. This is an announcement for passengers on flight B A four seven two to Madrid. Please have your passport ready after security, and make your way to gate twelve. Thank you.',
    },
}


def design(text, dest, seed, steps, description):
    """One take of a voice designed from its description (the speech route reads it; /generate does not)."""
    r = requests.post(f'{API}/v1/audio/speech', json={'model': 'voxcpm2', 'voice': 'default', 'input': text, 'description': description, 'seed': seed, 'num_step': steps, 'response_format': 'wav', 'language': 'en'}, timeout=900)
    r.raise_for_status()
    with open(dest, 'wb') as f: f.write(r.content)
    return dest


def measure(f):
    """What a take sounds like, in numbers: its band, floor, pitch and how much it moves (48 kHz, dB against the whole voice)."""
    import librosa, soundfile as sf
    y, sr = sf.read(f, dtype='float32', always_2d=True); y = y.mean(1)
    if sr != 48000: y = librosa.resample(y, orig_sr=sr, target_sr=48000)
    yt, _ = librosa.effects.trim(y, top_db=40)
    S = np.abs(librosa.stft(yt, n_fft=4096, hop_length=1024)) ** 2
    fr = librosa.fft_frequencies(sr=48000, n_fft=4096)
    e = S.sum(0); loud = e > np.percentile(e, 60); quiet = e < np.percentile(e, 6)
    P = S[:, loud].mean(1); tot = P.sum()
    band = lambda a, b: float(10 * np.log10(P[(fr >= a) & (fr < b)].sum() / tot + 1e-14))
    floor = float(10 * np.log10(S[:, quiet].mean(1).sum() + 1e-14) - 10 * np.log10(S[:, loud].mean(1).sum() + 1e-14))
    f0, _, _ = librosa.pyin(librosa.resample(yt, orig_sr=48000, target_sr=16000), fmin=65, fmax=450, sr=16000, frame_length=1024)
    f0 = f0[~np.isnan(f0)]
    med = float(np.median(f0)) if len(f0) else 0.
    return {'seconds': round(len(yt) / 48000, 2), 'b5': round(band(5000, 8000), 1), 'b8': round(band(8000, 12000), 1), 'b12': round(band(12000, 16000), 1), 'floor': round(floor, 1),
            'f0': round(med), 'sd': round(float(np.std(12 * np.log2(f0 / med))) if med else 0., 2), 'clip': int((np.abs(y) > .995).sum())}


def bath(f, asr):
    """The vowel of "pass(port)": F1 and F2 (Hz). Southern British English says it long and back (F2 near 1,100–1,400), American as in "cat" (1,600 up)."""
    import librosa
    words = [w for seg in asr.transcribe(f, beam_size=5, language='en', word_timestamps=True)[0] for w in seg.words]
    w = next((w for w in words if 'passport' in w.word.lower()), None)
    if not w: return None
    sr = 10000
    y, _ = librosa.load(f, sr=sr)
    seg = y[int(w.start * sr):int((w.start + (w.end - w.start) * .55) * sr)]
    if len(seg) < 600: return None
    frames, f1, f2 = librosa.util.frame(seg, frame_length=256, hop_length=64).T, [], []
    e = (frames ** 2).mean(1)
    for fr in frames[e > e.max() * .25]:
        a = librosa.lpc(librosa.effects.preemphasis(fr * np.hamming(256), coef=.94), order=12)
        r = np.roots(a); r = r[np.imag(r) > .01]
        hz = np.angle(r) * sr / (2 * np.pi); bw = -.5 * (sr / (2 * np.pi)) * np.log(np.abs(r) + 1e-9)
        k = np.sort(hz[(hz > 250) & (bw < 500)])
        if len(k) >= 2: f1.append(k[0]); f2.append(k[1])
    return [round(float(np.median(f1))), round(float(np.median(f2)))] if f1 else None


def audition(roles, seeds, steps):
    from faster_whisper import WhisperModel
    src = open(os.path.join(HERE, 'check-voices.py')).read().split('asr = WhisperModel')[0]
    ns = {'__file__': os.path.join(HERE, 'check-voices.py')}; exec(src, ns)
    asr = WhisperModel('small.en', device='cpu', compute_type='int8')
    os.makedirs(TAKES, exist_ok=True)
    out = os.path.join(TAKES, 'takes.json')
    takes = json.load(open(out)) if os.path.exists(out) else {}
    for role in roles:
        r = ROLES[role]
        for k in range(seeds):
            for d, desc in r['descriptions'].items():
                seed = 1000 + 137 * k + ord(d)
                key = f'{role}-{d}-{seed}'
                f = os.path.join(TAKES, key + '.wav')
                if key in takes and os.path.exists(f) and takes[key].get('steps', 64) >= steps: continue
                design(r['text'], f, seed, steps, desc)
                m = measure(f)
                # (only a voice of the right register is worth hearing back)
                if r['f0'][0] <= m['f0'] <= r['f0'][1]:
                    heard = ' '.join(s.text for s in asr.transcribe(f, beam_size=5, language='en')[0]).strip()
                    errs, n = ns['wer'](r['text'], heard)
                    m.update({'wrong': errs, 'heard': heard if errs else '', 'bath': bath(f, asr)})
                m['pace'] = round(sum(ns['syll'](w) for w in r['text'].split()) / max(.1, m['seconds']), 2)
                takes[key] = {**m, 'steps': steps}
                print(key, {a: b for a, b in takes[key].items() if a != 'heard'}, flush=True)
                json.dump(takes, open(out, 'w'), indent=1)


def final(choices):
    """The chosen drafts read again at the most steps (their character is the seed's), measured again."""
    out = os.path.join(TAKES, 'takes.json'); takes = json.load(open(out))
    for arg in choices:
        role, pick = arg.split('='); d, seed = pick.split('-')
        f = os.path.join(TAKES, f'{role}-{pick}.wav')
        design(ROLES[role]['text'], f, int(seed), STEPS, ROLES[role]['descriptions'][d])
        takes[f'{role}-{pick}'] = {**takes.get(f'{role}-{pick}', {}), **measure(f), 'steps': STEPS}
        print(role, pick, takes[f'{role}-{pick}'], flush=True)
    json.dump(takes, open(out, 'w'), indent=1)


def save(choices):
    cast = json.load(open(CAST)) if os.path.exists(CAST) else {}
    cast.setdefault('model', 'voxcpm2'); cast.setdefault('voices', {})
    for arg in choices:
        role, pick = arg.split('=')
        r, f = ROLES[role], os.path.join(TAKES, f'{role}-{pick}.wav')
        # the take's silent ends cut, its peak brought to −1 dB: a clean reference, its words the transcript
        ref = os.path.join(TAKES, f'ref-{role}.wav')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse', '-c:a', 'pcm_f32le', ref], check=True)
        with open(ref, 'rb') as audio:
            res = requests.post(f'{API}/profiles', data={'name': r['name'], 'ref_text': r['text'], 'language': 'English', 'kind': 'clone'}, files={'ref_audio': (os.path.basename(ref), audio, 'audio/wav')}, timeout=120)
        res.raise_for_status()
        old = cast['voices'].get(role)
        cast['voices'][role] = {'profile': res.json()['id'], 'name': r['name'], 'seed': int(pick.split('-')[1]), 'description': r['descriptions'][pick.split('-')[0]], 'f0': measure(ref)['f0']}
        print(f'{role}: profile {res.json()["id"]} ({r["name"]}) from {pick}' + (f', replacing {old["profile"]}' if old else ''))
    json.dump(cast, open(CAST, 'w'), indent=1, ensure_ascii=False)
    open(CAST, 'a').write('\n')


if __name__ == '__main__':
    what, args = sys.argv[1], sys.argv[2:]
    if what == 'audition':
        n = int(args[args.index('--seeds') + 1]) if '--seeds' in args else 8
        audition([a for a in args if a in ROLES], n, int(args[args.index('--steps') + 1]) if '--steps' in args else STEPS)
    elif what == 'final': final(args)
    elif what == 'save': save(args)
    else: sys.exit('audition <role> … | save <role>=<description>-<seed> …')
