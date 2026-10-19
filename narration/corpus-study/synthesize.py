"""Combine one channel's beat maps into a narration playbook (markdown).

Usage: python3 -I narration/corpus-study/synthesize.py <channel> [--model opus]
       python3 -I narration/corpus-study/synthesize.py all [--model opus]

Each beat map is cut down to technique before it goes in: no key_lines (the only verbatim text) and no
per-beat topic summaries, so the playbook is built from how the videos work, not what they say.
Writes playbooks/<channel>.md.
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import analyze  # noqa: E402

PROMPT = open(os.path.join(HERE, "playbook-prompt.md"), encoding="utf-8").read()
NAMES = analyze.CHANNELS
MAX_MAPS = 40


def compact(b, minutes, wpm=None):
    return {
        "title": b["title"], "minutes": round(minutes), "words_per_minute": wpm,
        "premise": b.get("premise"), "central_question": b.get("central_question"),
        "hook": {k: b.get("hook", {}).get(k) for k in ("type", "description", "seconds_to_central_question", "why_it_works")},
        "beats": [f"{x.get('start')} {x.get('role')}: {x.get('technique')}" for x in b.get("beats", [])],
        **{k: b.get(k) for k in ("curiosity_gaps", "analogies", "misconceptions", "rhetorical_moves", "voice",
                                 "visual_dependence", "numbers_and_evidence", "ending", "transferable_lessons", "weaknesses")},
    }


def synthesize(channel, model):
    index = {e["id"]: e for e in analyze.index()}
    folder = os.path.join(HERE, "beatmaps", channel)
    maps = []
    for name in sorted(os.listdir(folder)):
        b = json.load(open(os.path.join(folder, name), encoding="utf-8"))
        if b["id"] in index:  # leaves out beat maps of videos the filters now exclude
            maps.append((index[b["id"]]["views"] or 0, compact(b, index[b["id"]]["duration"] / 60, index[b["id"]]["wpm"])))
    # Enough for the patterns, small enough for one call: spread evenly down the view ranking.
    maps = [m for _, m in sorted(maps, key=lambda x: -x[0])]
    if len(maps) > MAX_MAPS:
        maps = [maps[round(i * (len(maps) - 1) / (MAX_MAPS - 1))] for i in range(MAX_MAPS)]
    corpus = "\n".join(json.dumps(m, ensure_ascii=False) for m in maps)
    prompt = (PROMPT.replace("{channel}", NAMES[channel]).replace("{count}", str(len(maps)))
              + f"\n\n<beat_maps>\n{corpus}\n</beat_maps>")
    text, usage = (analyze.ask_agy if analyze.is_agy(model) else analyze.ask_claude)(prompt, model)
    os.makedirs(os.path.join(HERE, "playbooks"), exist_ok=True)
    with open(os.path.join(HERE, "playbooks", f"{channel}.md"), "w", encoding="utf-8") as f:
        f.write(text.strip() + "\n")
    print(f"{channel}: {len(maps)} beat maps -> playbooks/{channel}.md  {usage}", flush=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    model = args[args.index("--model") + 1] if "--model" in args else "opus"
    channels = list(NAMES) if args[0] == "all" else [args[0]]
    with ThreadPoolExecutor(len(channels)) as pool:
        for fut in [pool.submit(synthesize, c, model) for c in channels]:
            fut.result()
