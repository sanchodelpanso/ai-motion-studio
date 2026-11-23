"""Which direction words move a VoxCPM2 voice at all?

Each word was spoken the same text three times, once as VoiceStudio's `instruct` and once as an in-text "(word) text"
prefix (files WORDS_DIR/<route>-<word>__<take>.wav), next to eight plain takes. For each measure (length, pitch level and
movement, loudness and its movement, brightness, how much is speech) the word's mean is compared to the plain mean in units
of the takes' own spread (a t value, with the spread pooled over every group). A word "works" on a measure at |t| >= 4
(30 words x 12 measures are looked at, so a lower bar would find movers by chance).

  ~/Desktop/VoiceStudio/.venv/bin/python scripts/emotion-words.py WORDS_DIR OUT.json
"""
import json, sys, pathlib, collections
import numpy as np
exec(open(pathlib.Path(__file__).with_name('emotion-similarity.py')).read().split('def main()')[0])

MEASURES = ['dur', 'f0_med', 'f0_sd', 'f0_rng', 'rms_mean', 'rms_sd', 'centroid', 'voiced']
BAR = 4.0

def main():
    d, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    groups = collections.defaultdict(list)
    for f in sorted(d.glob('*.wav')): groups[f.stem.split('__')[0]].append(measure(f)[0])
    plain = np.array(groups.pop('plain'))
    pooled = np.sqrt(np.mean([np.var(np.array(v), axis=0, ddof=1) for v in [plain.tolist(), *groups.values()]], axis=0))
    rows = []
    for name, v in groups.items():
        v = np.array(v)
        t = (v.mean(axis=0) - plain.mean(axis=0)) / (pooled * np.sqrt(1 / len(v) + 1 / len(plain)))
        rows.append({'name': name, 'takes': len(v), 't': {m: round(float(x), 1) for m, x in zip(MEASURES, t)},
                     'delta': {m: round(float(x), 2) for m, x in zip(MEASURES, v.mean(axis=0) - plain.mean(axis=0))},
                     'moves': [m for m, x in zip(MEASURES, t) if abs(x) >= BAR]})
    rows.sort(key=lambda r: -max(abs(x) for x in r['t'].values()))
    json.dump({'plain': {m: round(float(x), 2) for m, x in zip(MEASURES, plain.mean(axis=0))}, 'spread': {m: round(float(x), 2) for m, x in zip(MEASURES, pooled)}, 'bar': BAR, 'rows': rows}, open(out, 'w'), indent=1)
    print('plain:', {m: round(float(x), 2) for m, x in zip(MEASURES, plain.mean(axis=0))}, ' take spread:', {m: round(float(x), 2) for m, x in zip(MEASURES, pooled)})
    for r in rows:
        print(f"{r['name']:26s} {'  '.join(f'{m}:{x:+.1f}' for m, x in r['t'].items() if abs(x) >= 2.5) or '-'}")

main()
