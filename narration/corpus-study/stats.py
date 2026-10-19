"""Tally beat maps per channel: hook and ending types, time to the central question, beat roles, voice.

Usage: python3 -I narration/corpus-study/stats.py [fifth.json]   # a sample list, or every beat map
"""
import collections
import glob
import json
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def load(which):
    if which:
        entries = json.load(open(os.path.join(HERE, which)))
        paths = [os.path.join(HERE, "beatmaps", e["channel"], f"{e['id']}.json") for e in entries]
    else:
        paths = sorted(glob.glob(os.path.join(HERE, "beatmaps", "*", "*.json")))
    models = {}
    for line in open(os.path.join(HERE, "usage.jsonl")):
        u = json.loads(line)
        models[u["id"]] = u["model"]
    index = {e["id"]: e for e in json.load(open(os.path.join(HERE, "clean", "index.json")))}
    maps = []
    for p in paths:
        if os.path.exists(p):
            b = json.load(open(p, encoding="utf-8"))
            b["_model"] = models.get(b["id"], "?")
            b["_wpm"] = index.get(b["id"], {}).get("wpm")
            b["_minutes"] = index.get(b["id"], {}).get("duration", 0) / 60
            maps.append(b)
    return maps


def share(counter, total, top=4):
    return ", ".join(f"{k} {round(100 * v / total)}%" for k, v in counter.most_common(top))


def level(text):
    return str(text).split()[0].strip(",.;:").lower() if text else "?"


def report(maps):
    by_channel = collections.defaultdict(list)
    for b in maps:
        by_channel[b["channel"]].append(b)
    for channel, group in sorted(by_channel.items()):
        n = len(group)
        q = [b["hook"].get("seconds_to_central_question") for b in group]
        q = [x for x in q if isinstance(x, (int, float))]
        roles = collections.Counter(beat.get("role") for b in group for beat in b.get("beats", []))
        total_beats = sum(roles.values())
        print(f"\n== {channel}  ({n} videos, {collections.Counter(b['_model'] for b in group)})")
        print(f"  length        median {statistics.median(b['_minutes'] for b in group):.0f} min, "
              f"{statistics.median(b['_wpm'] for b in group if b['_wpm'])} wpm")
        print(f"  hook          {share(collections.Counter(b['hook'].get('type') for b in group), n)}")
        print(f"  to question   median {statistics.median(q):.0f} s, middle half {sorted(q)[len(q) // 4]}-{sorted(q)[3 * len(q) // 4]} s")
        print(f"  ending        {share(collections.Counter(b['ending'].get('type') for b in group), n)}")
        print(f"  beats         median {statistics.median(len(b['beats']) for b in group)}, "
              f"one every {statistics.median(b['_minutes'] * 60 / max(len(b['beats']), 1) for b in group):.0f} s")
        print(f"  beat roles    {share(roles, total_beats, 7)}")
        print(f"  analogies     median {statistics.median(len(b.get('analogies', [])) for b in group)} per video, "
              f"misconceptions {statistics.median(len(b.get('misconceptions', [])) for b in group)}, "
              f"curiosity gaps {statistics.median(len(b.get('curiosity_gaps', [])) for b in group)}")
        print(f"  visuals       {share(collections.Counter(level(b.get('visual_dependence')) for b in group), n, 3)}")
        print(f"  humor         {share(collections.Counter(level(b['voice'].get('humor')) for b in group), n, 3)}")
    by_model = collections.defaultdict(list)
    for b in maps:
        by_model[b["_model"]].append(b)
    print("\n== by model")
    for model, group in sorted(by_model.items()):
        words = [sum(len(l.split()) for l in b.get("transferable_lessons", [])) / max(len(b.get("transferable_lessons", [])), 1) for b in group]
        other = sum(b["hook"].get("type") == "other" for b in group)
        print(f"  {model:20} {len(group):3} maps, beats median {statistics.median(len(b['beats']) for b in group)}, "
              f"lesson length {statistics.median(words):.0f} words, hook 'other' {other}")


if __name__ == "__main__":
    report(load(sys.argv[1] if len(sys.argv) > 1 else None))
