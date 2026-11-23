"""Which mixes of the emotion library sound the same?

Deterministic: every sample is measured (length, pitch level / movement / range, loudness and its movement, brightness,
how much of it is speech, voice colour as MFCCs) and each measure is divided by how much it moves between TAKES of the same
mix (the noise: VoiceStudio's takes differ every time). Two mixes closer than the takes of one mix are of one another
are treated as the same sound; those are grouped (average linkage) and each group is shown by one mix, the one with the
fewest moods. Run with VoiceStudio's Python (it has librosa):

  ~/Desktop/VoiceStudio/.venv/bin/python scripts/emotion-similarity.py LIBRARY.json NOISE_DIR OUT.json [PREVIEWS_DIR]

LIBRARY.json is renders/voice-previews/emotion-library/<key>.json; NOISE_DIR holds <mix>__<take>.wav (the same text
spoken several times per mix); PREVIEWS_DIR is renders/voice-previews (default).
"""
import json, sys, pathlib, collections
import numpy as np, librosa
from scipy.cluster.hierarchy import linkage, fcluster
from scipy.spatial.distance import squareform

SR = 16000
SCALARS = ['dur', 'f0_med', 'f0_sd', 'f0_rng', 'rms_mean', 'rms_sd', 'centroid', 'voiced']

def measure(path):
    y, _ = librosa.load(path, sr=SR, mono=True)
    y, _ = librosa.effects.trim(y, top_db=35)
    f0, voiced, _ = librosa.pyin(y, fmin=65, fmax=350, sr=SR, frame_length=1024, hop_length=256)
    v = f0[~np.isnan(f0)]
    st = 12 * np.log2(v / 100.0) if len(v) > 5 else np.array([0.0])
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    db = 20 * np.log10(np.maximum(rms, 1e-6))
    speech = db > (db.max() - 40)
    cen = librosa.feature.spectral_centroid(y=y, sr=SR, n_fft=1024, hop_length=256)[0]
    mfcc = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=13, n_fft=1024, hop_length=256)[1:]
    sc = [len(y) / SR, np.median(st), np.std(st), np.percentile(st, 90) - np.percentile(st, 10),
          db[speech].mean(), db[speech].std(), cen[speech].mean(), float(np.mean(~np.isnan(f0)))]
    return np.array(sc), mfcc[:, speech].mean(axis=1)

def main():
    lib, noise_dir, out = map(pathlib.Path, sys.argv[1:4])
    previews = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else pathlib.Path('renders/voice-previews')
    entries = json.load(open(lib))
    items = [(e, *measure(previews / e['key'] / 'preview.wav')) for e in entries]
    # the noise: the same mix spoken again and again
    takes = collections.defaultdict(list)
    for f in sorted(noise_dir.glob('*.wav')): takes[f.stem.split('__')[0]].append(measure(f))
    def within(i):
        return np.sqrt(np.mean([np.var([t[i] for t in ts], axis=0, ddof=1) for ts in takes.values()], axis=0))
    s_sd, m_sd = within(0), within(1)
    z = lambda sc, mf: (sc / s_sd, mf / m_sd)
    def dist(a, b):
        return float(np.sqrt((np.mean((a[0] - b[0]) ** 2) + np.mean((a[1] - b[1]) ** 2)) / 2))
    zs = [z(sc, mf) for _, sc, mf in items]
    # how far apart two takes of one mix are: what "the same" means
    noise = [dist(z(*a), z(*b)) for ts in takes.values() for i, a in enumerate(ts) for b in ts[i + 1:]]
    t95, tmax = float(np.percentile(noise, 95)), float(max(noise))
    n = len(items)
    D = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n): D[i, j] = D[j, i] = dist(zs[i], zs[j])
    labels = fcluster(linkage(squareform(D), 'average'), t=tmax, criterion='distance')
    groups = collections.defaultdict(list)
    for i, c in enumerate(labels): groups[c].append(i)
    clusters = []
    for idx in groups.values():
        # shown by the mix with the fewest moods, then the one closest to the rest of its group
        rep = min(idx, key=lambda i: (len(items[i][0]['emotions']), D[i, idx].mean()))
        clusters.append({'rep': items[rep][0]['key'], 'members': [items[i][0]['key'] for i in idx if i != rep], 'spread': float(D[rep, idx].max())})
    clusters.sort(key=lambda c: (len(next(e for e in entries if e['key'] == c['rep'])['emotions']), c['rep']))
    # which measures move with the mix at all (between-mix spread against the takes' own)
    names = SCALARS + [f'mfcc{k + 1}' for k in range(12)]
    allv = np.array([np.concatenate([sc, mf]) for _, sc, mf in items])
    ratio = allv.std(axis=0) / np.concatenate([s_sd, m_sd])
    json.dump({'noise': {'mean': float(np.mean(noise)), 'p95': t95, 'max': tmax, 'pairs': len(noise)}, 'threshold': tmax, 'samples': n,
               'distinct': len(clusters), 'clusters': clusters, 'measures': {k: round(float(r), 2) for k, r in zip(names, ratio)}}, open(out, 'w'), indent=1)
    print(f'{n} samples; noise between takes of one mix: mean {np.mean(noise):.2f}, 95% {t95:.2f}, max {tmax:.2f} (n={len(noise)})')
    print(f'between-mix distance: median {np.median(D[np.triu_indices(n, 1)]):.2f}, median nearest neighbour {np.median(np.where(D == 0, 9, D).min(axis=1)):.2f}')
    print(f'distinct groups at the noise limit ({tmax:.2f}): {len(clusters)} of {n}; at the 95% limit: ', end='')
    print(len(set(fcluster(linkage(squareform(D), "average"), t=t95, criterion="distance"))))
    print('measure spread vs take noise:', {k: round(float(r), 2) for k, r in zip(names, ratio)})

main()
