"""Prosody transfer: the tone, stress and rhythm of a recording laid onto speech that says the words right.

  usage: python prosody.py SPOKEN.wav RECORDING.wav OUT.wav [--timing 1.0] [--pitch 1.0] [--loudness 1.0]

SPOKEN is the sentence spoken by the voice engine in the board's voice (its pronunciation is kept: every sound in OUT is
SPOKEN's). RECORDING is the creator reading the same sentence. Both are aligned in time on their speech sounds (DTW on
voice-neutral MFCCs), then, on SPOKEN:
  - its pitch follows the recording's, in semitones around its own median (the recording's range, in the voice's register);
  - its loudness follows the recording's (stressed words louder, unstressed softer), within +-9 dB;
  - its timing follows the recording's (pauses, lengthened and clipped words), slopes held to 0.6-1.8x.
Praat's PSOLA (Parselmouth) does the pitch and timing, so formants, and so the voice and the pronunciation, stay as spoken.
Each strength is 0 (that part left as spoken) to 1 (fully the recording's).
"""
import argparse
import sys

import numpy as np
import parselmouth
from parselmouth.praat import call
from scipy.ndimage import gaussian_filter1d, median_filter

STEP = 0.01


def mfcc(snd):
    m = snd.to_mfcc(number_of_coefficients=13, window_length=0.025, time_step=STEP)
    x = m.to_array()[1:].T  # frames x 12 (c0, the level, left out)
    x = (x - x.mean(0)) / (x.std(0) + 1e-6)  # per file: the speaker's colour comes off
    return x, m.xmin + m.dx * (np.arange(len(x)) + 0.5) if False else np.array([m.get_time_from_frame_number(i + 1) for i in range(len(x))])


def dtw(a, b):
    """Monotone path through two feature series (frames x dims), with a slope band: returns for each frame of a, its frame of b."""
    n, m = len(a), len(b)
    d = np.sqrt(((a[:, None, :] - b[None, :, :]) ** 2).sum(-1))
    cost = np.full((n + 1, m + 1), np.inf); cost[0, 0] = 0
    back = np.zeros((n, m), dtype=np.int8)
    for i in range(1, n + 1):
        lo, hi = max(1, int((i - 1) * m / n * 0 + 1)), m
        row = cost[i - 1]
        for j in range(1, m + 1):
            c = (row[j - 1], row[j], cost[i, j - 1])  # diagonal, from above, from left
            k = int(np.argmin(c)); cost[i, j] = d[i - 1, j - 1] + c[k]; back[i - 1, j - 1] = k
    i, j, path = n, m, []
    while i > 0 and j > 0:
        path.append((i - 1, j - 1)); k = back[i - 1, j - 1]
        if k == 0: i, j = i - 1, j - 1
        elif k == 1: i -= 1
        else: j -= 1
    path.reverse()
    out = np.zeros(n)
    for ai in range(n):
        js = [pj for pi, pj in path if pi == ai]
        out[ai] = np.median(js)
    return out


def trim(snd, floor_db=-40.0):
    """The sound without its silent edges (and their times), by loudness against the loudest part."""
    inten = snd.to_intensity(minimum_pitch=100, time_step=STEP)
    v = inten.values[0]; t = np.array([inten.get_time_from_frame_number(i + 1) for i in range(len(v))])
    ok = np.where(v > v.max() + floor_db)[0]
    a, b = max(0.0, t[ok[0]] - 0.05), min(snd.xmax, t[ok[-1]] + 0.05)
    return snd.extract_part(a, b, parselmouth.WindowShape.RECTANGULAR, 1, False)


def contour(snd, lo, hi):
    p = snd.to_pitch_ac(time_step=STEP, pitch_floor=lo, pitch_ceiling=hi, very_accurate=False)
    f = p.selected_array['frequency'].copy(); f[f == 0] = np.nan
    t = np.array([p.get_time_from_frame_number(i + 1) for i in range(len(f))])
    return t, f


def interp_nan(x):
    ok = ~np.isnan(x)
    if ok.sum() < 2: return x
    return np.interp(np.arange(len(x)), np.where(ok)[0], x[ok])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spoken'); ap.add_argument('recording'); ap.add_argument('out')
    ap.add_argument('--timing', type=float, default=1.0); ap.add_argument('--pitch', type=float, default=1.0); ap.add_argument('--loudness', type=float, default=1.0)
    a = ap.parse_args()
    spoken = trim(parselmouth.Sound(a.spoken).convert_to_mono()); rec = trim(parselmouth.Sound(a.recording).convert_to_mono())
    xs, ts = mfcc(spoken); xr, tr = mfcc(rec)
    # for each frame of the spoken sentence, where that sound is in the recording (seconds), smoothed so one slip is not a jump
    at_rec = np.interp(np.arange(len(xs)), np.arange(len(xs)), tr[dtw(xs, xr).astype(int)])
    at_rec = np.maximum.accumulate(gaussian_filter1d(at_rec, 4))
    at_rec = at_rec - at_rec[0] + 0  # starts where the speech starts
    # --- pitch, in semitones around each one's median
    tsf, fs = contour(spoken, 75, 400); trf, fr = contour(rec, 60, 500)
    st_s = 12 * np.log2(fs); st_r = 12 * np.log2(fr)
    med_s, med_r = np.nanmedian(st_s), np.nanmedian(st_r)
    rf = interp_nan(median_filter(np.where(np.isnan(st_r), np.nan, st_r), 3, mode='nearest'))
    dev_r = np.interp(np.clip(np.interp(tsf, ts, at_rec), trf[0], trf[-1]), trf, rf) - med_r  # the recording's pitch where this sound is
    voiced = ~np.isnan(st_s)
    new_st = med_s + a.pitch * dev_r + (1 - a.pitch) * (np.where(voiced, st_s, med_s) - med_s)
    new_st = np.clip(new_st, med_s - 12, med_s + 12)
    # --- loudness
    inten_s = spoken.to_intensity(minimum_pitch=100, time_step=STEP); inten_r = rec.to_intensity(minimum_pitch=100, time_step=STEP)
    ti_s = np.array([inten_s.get_time_from_frame_number(i + 1) for i in range(inten_s.get_number_of_frames())]); ti_r = np.array([inten_r.get_time_from_frame_number(i + 1) for i in range(inten_r.get_number_of_frames())])
    vs, vr = inten_s.values[0], inten_r.values[0]
    speech_s, speech_r = vs > vs.max() - 25, vr > vr.max() - 25
    rel_r = np.interp(np.clip(np.interp(ti_s, ts, at_rec), ti_r[0], ti_r[-1]), ti_r, vr - np.median(vr[speech_r]))
    rel_s = vs - np.median(vs[speech_s])
    gain_db = np.clip(gaussian_filter1d(a.loudness * (rel_r - rel_s), 3), -9, 9) * speech_s
    samples = spoken.values[0].copy(); tt = spoken.xmin + np.arange(len(samples)) / spoken.sampling_frequency
    samples *= 10 ** (np.interp(tt, ti_s, gain_db) / 20)
    shaped = parselmouth.Sound(samples, sampling_frequency=spoken.sampling_frequency)
    # --- PSOLA: new pitch and timing
    man = call(shaped, 'To Manipulation', STEP, 75, 400)
    tier = call('Create PitchTier', 'p', 0, shaped.xmax)
    for t, st, v in zip(tsf, new_st, voiced):
        if v: call(tier, 'Add point', float(t), float(2 ** (st / 12)))
    call([tier, man], 'Replace pitch tier')
    # timing: how long each stretch of the spoken sentence runs in the recording (seconds per second), held to a range
    slope = np.gradient(at_rec, ts)
    slope = np.clip(gaussian_filter1d(slope, 5), 0.6, 1.8); slope = 1 + a.timing * (slope - 1)
    dur = call('Create DurationTier', 'd', 0, shaped.xmax)
    for t, s in zip(ts, slope): call(dur, 'Add point', float(t), float(s))
    call([dur, man], 'Replace duration tier')
    out = call(man, 'Get resynthesis (overlap-add)')
    out.save(a.out, 'WAV')


if __name__ == '__main__':
    main()
