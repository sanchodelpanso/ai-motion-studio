"""Combine beat maps into playbooks (markdown): a story and a narration playbook per channel, and a general one of each.

Usage: python3 -I narration/corpus-study/synthesize.py <channel> [--kind story|narration] [--model opus]
       python3 -I narration/corpus-study/synthesize.py all [--kind story|narration] [--model opus]
       python3 -I narration/corpus-study/synthesize.py general [--kind story|narration] [--model opus]

`all` writes the channel playbooks and then the general ones; `general` only the general ones, from the channel
playbooks already written. Without --kind, both kinds.

Each beat map is cut down to technique before it goes in: no key_lines (the only verbatim text) and no
per-beat topic summaries, so a playbook is built from how the videos work, not what they say. The story kind
gets the structure fields, the narration kind the voice fields. Counts and medians are measured over every beat
map of the channel and handed to the model, which sees only a sample of the maps themselves.
Writes playbooks/<kind>/<channel>.md and playbooks/<kind>/general.md.
"""
import collections
import json
import os
import statistics
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import analyze  # noqa: E402

NAMES = analyze.CHANNELS
# Fields each kind reads, and how many maps fit one call (about 75-100k tokens).
KINDS = {
    "story": (("premise", "central_question", "curiosity_gaps", "misconceptions", "ending", "transferable_lessons", "weaknesses"), 50),
    "narration": (("analogies", "misconceptions", "rhetorical_moves", "voice", "visual_dependence", "numbers_and_evidence",
                   "ending", "transferable_lessons", "weaknesses"), 45),
}
# What the general playbook of each kind leaves to the other.
SCOPE = {
    "story": "Cover the shape of a video (hooks, arcs, reveals, curiosity gaps, pacing, endings), not how sentences are worded.",
    "narration": "Cover how narration is said (voice, sentence moves, analogies, numbers, hand-offs to visuals), not the order of beats.",
}


def prompt_file(kind):
    return open(os.path.join(HERE, f"{kind}-prompt.md"), encoding="utf-8").read()


def compact(b, kind, minutes, wpm=None):
    fields, _ = KINDS[kind]
    hook = b.get("hook", {})
    out = {"title": b["title"], "minutes": round(minutes)}
    if kind == "story":
        out["hook"] = {k: hook.get(k) for k in ("type", "description", "seconds_to_central_question", "why_it_works")}
        out["beats"] = [f"{x.get('start')} {x.get('role')}: {x.get('technique')}" for x in b.get("beats", [])]
    else:
        out["words_per_minute"] = wpm
        out["hook"] = {k: hook.get(k) for k in ("type", "description")}
        out["beat_techniques"] = [x.get("technique") for x in b.get("beats", [])]
    return {**out, **{k: b.get(k) for k in fields}}


def counts(values, n):
    return ", ".join(f"{k} {v} of {n}" for k, v in collections.Counter(values).most_common())


def measure(entries):
    """The numbers a playbook's tables need, over every beat map given: (index entry, beat map) pairs."""
    n = len(entries)
    q = [b["hook"].get("seconds_to_central_question") for _, b in entries]
    q = sorted(x for x in q if isinstance(x, (int, float)))
    minutes = sorted(e["duration"] / 60 for e, _ in entries)
    roles = collections.Counter(beat.get("role") for _, b in entries for beat in b.get("beats", []))
    total = sum(roles.values())
    per = lambda field: statistics.median(len(b.get(field) or []) for _, b in entries)
    level = lambda text: str(text).split()[0].strip(",.;:").lower() if text else "?"
    return {
        "beat maps": n,
        "length (min)": f"median {statistics.median(minutes):.0f}, middle half {minutes[n // 4]:.0f}-{minutes[3 * n // 4]:.0f}, range {minutes[0]:.0f}-{minutes[-1]:.0f}",
        "words per minute": f"median {statistics.median(e['wpm'] for e, _ in entries if e.get('wpm')):.0f}",
        "seconds to central question": f"median {statistics.median(q):.0f}, middle half {q[len(q) // 4]:.0f}-{q[3 * len(q) // 4]:.0f}",
        "beats per video": f"median {statistics.median(len(b.get('beats', [])) for _, b in entries)}",
        "seconds per beat": f"median {statistics.median(e['duration'] / max(len(b.get('beats', [])), 1) for e, b in entries):.0f}",
        "analogies per video": f"median {per('analogies')}",
        "misconceptions per video": f"median {per('misconceptions')}",
        "curiosity gaps per video": f"median {per('curiosity_gaps')}",
        "hook types": counts((b["hook"].get("type") for _, b in entries), n),
        "ending types": counts((b.get("ending", {}).get("type") for _, b in entries), n),
        "share of beat roles": ", ".join(f"{k} {round(100 * v / total)}%" for k, v in roles.most_common(10)),
        "visual dependence": counts((level(b.get("visual_dependence")) for _, b in entries), n),
        "humor": counts((level(b.get("voice", {}).get("humor")) for _, b in entries), n),
    }


def load(channel):
    """(index entry, beat map) for every beat map of the channel whose video the filters still include."""
    index = {e["id"]: e for e in analyze.index()}
    folder = os.path.join(HERE, "beatmaps", channel)
    maps = [json.load(open(os.path.join(folder, name), encoding="utf-8")) for name in sorted(os.listdir(folder))]
    return [(index[b["id"]], b) for b in maps if b["id"] in index]


def ask(prompt, model):
    return (analyze.ask_agy if analyze.is_agy(model) else analyze.ask_claude)(prompt, model)


def write(kind, name, text):
    os.makedirs(os.path.join(HERE, "playbooks", kind), exist_ok=True)
    path = os.path.join(HERE, "playbooks", kind, f"{name}.md")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text.strip() + "\n")
    return os.path.relpath(path, HERE)


def synthesize(channel, kind, model):
    entries = load(channel)
    measured = measure(entries)
    _, max_maps = KINDS[kind]
    # Enough for the patterns, small enough for one call: spread evenly down the view ranking.
    entries.sort(key=lambda x: -(x[0]["views"] or 0))
    if len(entries) > max_maps:
        entries = [entries[round(i * (len(entries) - 1) / (max_maps - 1))] for i in range(max_maps)]
    corpus = "\n".join(json.dumps(compact(b, kind, e["duration"] / 60, e["wpm"]), ensure_ascii=False) for e, b in entries)
    prompt = (prompt_file(kind).replace("{channel}", NAMES[channel]).replace("{count}", str(len(entries)))
              .replace("{total}", str(measured["beat maps"]))
              + f"\n\n<measured>\n{json.dumps(measured, indent=1, ensure_ascii=False)}\n</measured>"
              + f"\n\n<beat_maps>\n{corpus}\n</beat_maps>")
    text, usage = ask(prompt, model)
    print(f"{kind}/{channel}: {len(entries)} of {measured['beat maps']} beat maps -> {write(kind, channel, text)}  {usage}", flush=True)


def general(kind, model):
    parts = []
    for channel, name in NAMES.items():
        playbook = open(os.path.join(HERE, "playbooks", kind, f"{channel}.md"), encoding="utf-8").read()
        measured = json.dumps(measure(load(channel)), indent=1, ensure_ascii=False)
        parts.append(f'<channel name="{name}">\n<measured>\n{measured}\n</measured>\n<playbook>\n{playbook}\n</playbook>\n</channel>')
    prompt = prompt_file("general").replace("{kind}", kind).replace("{scope}", SCOPE[kind]) + "\n\n" + "\n\n".join(parts)
    text, usage = ask(prompt, model)
    print(f"{kind}/general -> {write(kind, 'general', text)}  {usage}", flush=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    opt = lambda name, default: args[args.index(name) + 1] if name in args else default
    model = opt("--model", "opus")
    kinds = [opt("--kind", None)] if "--kind" in args else list(KINDS)
    channels = [] if args[0] == "general" else list(NAMES) if args[0] == "all" else [args[0]]
    with ThreadPoolExecutor(8) as pool:
        for fut in [pool.submit(synthesize, c, k, model) for c in channels for k in kinds]:
            fut.result()
        if args[0] in ("all", "general"):
            for fut in [pool.submit(general, k, model) for k in kinds]:
                fut.result()
