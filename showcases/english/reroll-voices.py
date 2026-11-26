# Re-rolls lines of the airport lesson: each line spoken with several seeds in its voice's VoiceStudio profile, each
# take heard back (faster-whisper) and timed, and the best kept: every word right, the pace nearest the target
# (syllables a second). The chosen seed goes into voice-cast.json `seeds`; voices.ts then speaks the line with it.
# With --direction (VoxCPM2's `instruct`: "slow" is the one it reliably follows) the line keeps that direction too; a
# take whose pitch strays more than 12% from its voice's own (voice-cast.json `f0`) is not kept.
#   HF_HUB_OFFLINE=1 ~/Desktop/VoiceStudio/.venv/bin/python -I showcases/english/reroll-voices.py <line id> … [--tries 5] [--pace 3.8] [--direction slow]
import os, sys, json, random, urllib.request
import numpy as np, librosa
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
RUNS = os.path.join(ROOT, 'renders', 'voice', 'airport-lesson'); TRY = os.path.join(ROOT, '.scratch', 'airport-vox', 'reroll')
API = os.environ.get('VOICESTUDIO_URL', 'http://127.0.0.1:3900').rstrip('/')
args = sys.argv[1:]
tries = int(args[args.index('--tries') + 1]) if '--tries' in args else 5
pace_want = float(args[args.index('--pace') + 1]) if '--pace' in args else None
direction = args[args.index('--direction') + 1] if '--direction' in args else None
ids = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or not args[i - 1].startswith('--'))]
# the checker's word and syllable rules, without running its own pass
src = open(os.path.join(HERE, 'check-voices.py')).read().split('asr = WhisperModel')[0]
ns = {'__file__': os.path.join(HERE, 'check-voices.py')}; exec(src, ns)
from faster_whisper import WhisperModel
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
cast_file = os.path.join(HERE, 'voice-cast.json'); cast = json.load(open(cast_file))
lines = {}
for role in os.listdir(RUNS):
    m = os.path.join(RUNS, role, 'manifest.json')
    if os.path.exists(m):
        for c in json.load(open(m))['clips']: lines[c['id']] = (role, c['text'])
os.makedirs(TRY, exist_ok=True)
for lid in ids:
    role, text = lines[lid]
    want = pace_want or (3.8 if role == 'you' else 4.0)
    best = None
    for k in range(tries):
        seed = random.randint(100000, 999999)
        f = os.path.join(TRY, f'{lid}-{seed}.wav')
        body = json.dumps({'model': cast['model'], 'voice': cast['voices'][role]['profile'], 'input': text, 'speed': 1, 'response_format': 'wav', 'seed': seed, **({'instruct': direction} if direction else {})}).encode()
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'{API}/v1/audio/speech', data=body, headers={'Content-Type': 'application/json'}), timeout=900).read())
        heard = ' '.join(s.text for s in asr.transcribe(f, beam_size=5, language='en')[0]).strip()
        errs, n = ns['wer'](text, heard)
        y, sr = librosa.load(f, sr=16000); yt, _ = librosa.effects.trim(y, top_db=35)
        pace = sum(ns['syll'](w) for w in text.split()) / max(.1, len(yt) / sr)
        f0, _, _ = librosa.pyin(yt, fmin=65, fmax=400, sr=sr, frame_length=1024); f0 = f0[~np.isnan(f0)]
        med = float(np.median(f0)) if len(f0) else 0; own = cast['voices'][role].get('f0') or med
        print(f'  {lid} seed {seed}: {len(yt) / sr:.2f}s {pace:.2f} syl/s, {med:.0f} Hz, {errs}/{n} wrong' + (f' (heard: {heard})' if errs else ''), flush=True)
        if errs == 0 and abs(med - own) <= own * .12 and (best is None or abs(pace - want) < abs(best[1] - want)): best = (seed, pace)
    if best:
        cast.setdefault('seeds', {})[lid] = best[0]
        if direction: cast.setdefault('directions', {})[lid] = direction
        else: cast.get('directions', {}).pop(lid, None)
        print(f'{lid}: seed {best[0]} ({best[1]:.2f} syl/s)')
    else: print(f'{lid}: no take had every word right; kept as it was')
json.dump(cast, open(cast_file, 'w'), indent=1, ensure_ascii=False); open(cast_file, 'a').write('\n')
