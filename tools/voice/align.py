#!/usr/bin/env python3
"""Forced alignment of voice clips to the text they speak (docs/vo-sync-plan.md, VS-03).

Run by tools/voice-align.ts in the VoxCPM2 environment (tools/voice/.venv), which has torch and torchaudio. The text is known, so nothing is
transcribed: wav2vec2's letter probabilities for the clip are CTC-aligned to the clip's own words, which gives each
word's start and end to a frame (20 ms).

The job comes on stdin as JSON (tools/voice-python.ts):
  {"items": [{"id": "...", "wav": "<path>", "words": ["two thousand twenty five", ...]}]}
Each word is one of the clip's words (its runs between spaces) as it is spoken, in plain letters (tools/voice-align.ts
spells numbers out); a word with no letters is not aligned and comes back as null.
Each clip's result is printed as one line: {"id": "...", "words": [[start, end] | null, ...]} or {"id": "...", "error": "..."}
"""
import json
import sys

import soundfile as sf
import torch
import torchaudio
import torchaudio.functional as F


def align(model, bundle, index, wav_path, words):
    audio, rate = sf.read(wav_path, dtype="float32", always_2d=True)
    wave = torch.from_numpy(audio.mean(axis=1)).unsqueeze(0)
    if rate != bundle.sample_rate:
        wave = F.resample(wave, rate, bundle.sample_rate)
    with torch.inference_mode():
        emission, _ = model(wave)
        emission = torch.log_softmax(emission, dim=-1)
    # The letters of every word, a word boundary ("|") between words and between the parts of a spelled-out one.
    targets, owner = [], []
    for k, word in enumerate(words):
        for part in word.upper().split():
            letters = [c for c in part if c in index and c not in "-|"]
            if not letters:
                continue
            if targets:
                targets.append(index["|"])
                owner.append(-1)
            for c in letters:
                targets.append(index[c])
                owner.append(k)
    frames = emission.size(1)
    if not targets:
        raise ValueError("nothing in the text to align")
    if len(targets) > frames:
        raise ValueError("the text is longer than the audio can hold")
    aligned, scores = F.forced_align(emission, torch.tensor([targets], dtype=torch.int32), blank=0)
    spans = F.merge_tokens(aligned[0], scores[0].exp())
    if len(spans) != len(targets):
        raise ValueError(f"aligned {len(spans)} of {len(targets)} letters")
    seconds = wave.size(1) / frames / bundle.sample_rate
    times = [None] * len(words)
    for span, k in zip(spans, owner):
        if k < 0:
            continue
        start, end = round(span.start * seconds, 3), round(span.end * seconds, 3)
        if times[k] is None:
            times[k] = [start, end]
        else:
            times[k][1] = end
    return times


def main():
    job = json.load(sys.stdin)
    bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
    model = bundle.get_model().eval()
    index = {c: i for i, c in enumerate(bundle.get_labels())}
    for item in job["items"]:
        try:
            result = {"id": item["id"], "words": align(model, bundle, index, item["wav"], item["words"])}
        except Exception as e:  # one clip that cannot be aligned keeps its estimated words; the rest go on
            result = {"id": item["id"], "error": str(e)}
        print(json.dumps(result), flush=True)


if __name__ == "__main__":
    main()
