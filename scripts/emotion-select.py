"""Pick the mixes of moods that can be told apart.

Takes of each candidate mix are spoken several times (WAV_DIR/<mix>__<take>.wav, mix = moods joined by +, or "none").
Each take is described by a speech model's embedding (wav2vec2, layer 6, mean and spread over time), its log-mel band
means and spreads, and eight prosody measures; every number is divided by how much it varies between takes of one mix.
The directions in which mixes differ most are found on HALF of the takes, and how far apart two mixes are is measured on
the OTHER half (so a direction picked because of luck is not counted as a difference), in units of the takes' own
variation and with the noise of the averages taken off. Delta 2 is about 84% right in telling the two mixes apart from
one take; 3 about 93%. The set is grown from "none", each time adding the mix farthest from those already in.

  ~/Desktop/VoiceStudio/.venv/bin/python scripts/emotion-select.py WAV_DIR OUT.json [DELTA=2.0] [DIMS=8] [NULL_RUNS=0]

NULL_RUNS > 0 also repeats everything with the mix labels shuffled between takes, NULL_RUNS times: the same numbers when the
mixes do not matter at all, to read the real ones against.
"""
import json, sys, pathlib, collections
import numpy as np, librosa, torch, torchaudio
exec(open(pathlib.Path(__file__).with_name('emotion-similarity.py')).read().split('def main()')[0])

def features(files):
    model = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H.get_model().eval()
    out = []
    for f in files:
        y, _ = librosa.load(f, sr=SR, mono=True)
        y, _ = librosa.effects.trim(y, top_db=35)
        with torch.no_grad():
            feats, _ = model.extract_features(torch.from_numpy(y)[None], num_layers=6)
        h = feats[-1][0].numpy()
        mel = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=SR, n_fft=1024, hop_length=256, n_mels=64))
        sc, mf = measure(f)
        out.append(np.concatenate([h.mean(0), h.std(0), mel.mean(1), mel.std(1), sc, mf]))
    return np.array(out)

def main():
    d, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    tau = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
    k = int(sys.argv[4]) if len(sys.argv) > 4 else 8
    files = sorted(d.glob('*.wav'))
    # a take that ran away (VoiceStudio sometimes speaks for far longer than the words need) is a failure, not a mood
    secs = np.array([librosa.get_duration(path=str(f)) for f in files]); bad = secs > 1.5 * np.median(secs)
    if bad.any(): print('left out, runaway takes:', [(f.stem, round(float(x), 1)) for f, x, b in zip(files, secs, bad) if b])
    files = [f for f, b in zip(files, bad) if not b]
    label = [f.stem.split('__')[0] for f in files]; take = [int(f.stem.split('__')[1]) for f in files]
    names = sorted(set(label), key=lambda n: (n != 'none', n.count('+'), n)); idx = {n: i for i, n in enumerate(names)}
    X0 = features(files); y_real = np.array([idx[l] for l in label]); t = np.array(take)
    M = len(names)
    nulls = int(sys.argv[5]) if len(sys.argv) > 5 else 0
    def analyse(y):
        X = X0.copy()
        # divide by the takes' own spread, per number
        res = X - np.array([X[y == c].mean(0) for c in range(M)])[y]
        sd = np.sqrt((res ** 2).sum(0) / (len(X) - M)); X = X / np.maximum(sd, 1e-9)
        halves = [t % 2 == 0, t % 2 == 1]
        def fit(A):
            C = np.array([X[A & (y == c)].mean(0) for c in range(M)]); Cc = C - C.mean(0)
            W = np.linalg.svd(Cc, full_matrices=False)[2][:k].T
            Z = X[A] @ W; R = Z - (C @ W)[y[A]]
            cov = R.T @ R / max(1, A.sum() - M) + 1e-6 * np.eye(k)
            L = np.linalg.cholesky(cov)
            return lambda V: np.linalg.solve(L, (V @ W).T).T
        D = np.zeros((M, M)); acc = []
        for a, b in [(0, 1), (1, 0)]:
            A, B = halves[a], halves[b]; f = fit(A)
            CB = np.array([f(X[B & (y == c)]).mean(0) for c in range(M)]); CA = np.array([f(X[A & (y == c)]).mean(0) for c in range(M)])
            nB = np.array([(B & (y == c)).sum() for c in range(M)], float)
            for i in range(M):
                for j in range(M):
                    if i != j: D[i, j] += max(0.0, np.sum((CB[i] - CB[j]) ** 2) - k * (1 / nB[i] + 1 / nB[j])) / 2
            ZB = f(X[B]); pred = np.argmin(((ZB[:, None, :] - CA[None]) ** 2).sum(-1), axis=1); acc.append(float((pred == y[B]).mean()))
        return np.sqrt(D), float(np.mean(acc))
    Delta, accuracy = analyse(y_real); acc = [accuracy]
    iu = np.triu_indices(M, 1)
    rng = np.random.default_rng(1)
    def shuffled():
        # inside each half, so every mix keeps as many takes in each half as it had
        y = y_real.copy()
        for h in (t % 2 == 0, t % 2 == 1): y[h] = rng.permutation(y[h])
        return y
    null = [analyse(shuffled()) for _ in range(nulls)]
    if nulls:
        print(f'SHUFFLED labels ({nulls} runs): accuracy {np.mean([a for _, a in null]):.1%}, median pair delta {np.mean([np.median(d[iu]) for d, _ in null]):.2f}, pairs >= {tau}: {np.mean([(d[iu] >= tau).sum() for d, _ in null]):.0f} of {len(iu[0])}')
    chosen = [0]
    while True:
        rest = [i for i in range(M) if i not in chosen]
        if not rest: break
        far = max(rest, key=lambda i: min(Delta[i, j] for j in chosen))
        if min(Delta[far, j] for j in chosen) < tau: break
        chosen.append(far)
    json.dump({'delta': tau, 'dims': k, 'mixes': names, 'accuracy_over_all': accuracy, 'chance': 1 / M, 'takes_per_mix': float(len(X0) / M),
               'chosen': [names[i] for i in chosen], **({'null_pair_delta': {names[i]: {names[j]: round(float(np.mean([d[i, j] for d, _ in null])), 2) for j in range(M)} for i in range(M)}} if nulls else {}), 'pair_delta': {names[i]: {names[j]: round(float(Delta[i, j]), 2) for j in range(M)} for i in range(M)}}, open(out, 'w'), indent=1)
    print(f'{M} mixes, {len(X0)} takes; telling the mix of a take among all {M}: {accuracy:.1%} (chance {1 / M:.1%})')
    print(f'REAL labels: median pair delta {np.median(Delta[iu]):.2f}; pairs with delta >= {tau}: {int((Delta[iu] >= tau).sum())} of {len(iu[0])}')
    print(f'set grown from none at delta >= {tau}: {len(chosen)} mixes: {[names[i] for i in chosen]}')

main()
