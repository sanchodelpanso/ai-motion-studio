"""Write a beat map for each cleaned transcript with headless Claude Code (runs on the subscription).

Usage:
  python3 -I narration/corpus-study/analyze.py sample 5      # pick 5 videos per channel -> sample.json
  python3 -I narration/corpus-study/analyze.py sample 0.2    # or a fifth of each channel
  python3 -I narration/corpus-study/analyze.py run sample.json [--jobs 4] [--model sonnet]
  python3 -I narration/corpus-study/analyze.py run all       # every transcript in clean/index.json
  --model takes a Claude alias (sonnet) or an Antigravity model id (gemini-4-argon-low)

Beat maps land in beatmaps/<channel>/<id>.json and describe how a video works, in paraphrase.
Existing beat maps are skipped, so a run can be stopped and resumed. Token usage goes to usage.jsonl.
"""
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

HERE = os.path.dirname(os.path.abspath(__file__))
CLEAN = os.path.join(HERE, "clean")
OUT = os.path.join(HERE, "beatmaps")
PROMPT = open(os.path.join(HERE, "beatmap-prompt.md"), encoding="utf-8").read()
MIN_SECONDS = 240
# Folder -> the channel it was downloaded for; the folders also hold some videos from other channels.
CHANNELS = {"3b1b": "3Blue1Brown", "how-money-works": "How Money Works", "veritasium": "Veritasium", "welch": "Welch Labs"}


# Channel announcements, contest results and trailers: not explainers, so they would only add noise.
META = re.compile(r"SoME\d? results|Summer of Math Exposition results|channel trailer|Channel Update|"
                  r"This Video Has Made Me|We're trying something new", re.I)


def index():
    """Explainers from the channel each folder was downloaded for, at least four minutes long."""
    entries = json.load(open(os.path.join(CLEAN, "index.json"), encoding="utf-8"))
    return [e for e in entries if e.get("uploader") == CHANNELS.get(e["channel"])
            and e["duration"] >= MIN_SECONDS and e["words"] > 300 and not META.search(e["title"])]


def sample(per_channel):
    """The two most-viewed videos per channel plus the rest spread evenly down the view ranking."""
    picked = []
    by_channel = {}
    for e in index():
        by_channel.setdefault(e["channel"], []).append(e)
    for channel, entries in sorted(by_channel.items()):
        entries.sort(key=lambda e: -(e["views"] or 0))
        count = round(per_channel * len(entries)) if per_channel < 1 else int(per_channel)
        top, rest = entries[:2], entries[2:]
        n = max(count - 2, 0)
        spread = [rest[round(i * (len(rest) - 1) / max(n - 1, 1))] for i in range(n)] if rest and n else []
        picked += top + spread
    path = os.path.join(HERE, "sample.json")
    json.dump([{"channel": e["channel"], "id": e["id"], "title": e["title"]} for e in picked], open(path, "w"), indent=1)
    for e in picked:
        print(f"{e['channel']:16} {e['views'] or 0:>11,}  {e['title']}")
    print(f"{len(picked)} videos -> {path}")


def extract_json(text):
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.S)
    if fence:
        text = fence.group(1)
    start, end = text.find("{"), text.rfind("}")
    body = text[start:end + 1]
    try:
        return json.loads(body)
    except ValueError:
        pass
    body = re.sub(r",(\s*[}\]])", r"\1", body)  # the model's occasional trailing comma
    # LaTeX in math videos: \frac, \theta, \beta read as JSON escapes, and bare backslashes are invalid ones.
    body = re.sub(r"\\([bfrt][a-zA-Z])", r"\\\\\1", body)
    body = re.sub(r'\\(?!["\\/bfnrtu])', r"\\\\", body)
    return json.loads(body)


def trim_quotes(lines):
    """The only verbatim text kept: at most 3 lines of 12 words or fewer. Longer ones are dropped, not cut."""
    return [l for l in lines if isinstance(l, str) and len(l.split()) <= 12][:3]


def analyze(entry, model):
    out = os.path.join(OUT, entry["channel"], f"{entry['id']}.json")
    if os.path.exists(out):
        return entry, "skipped", None
    transcript = open(os.path.join(CLEAN, entry["channel"], f"{entry['id']}.txt"), encoding="utf-8").read()
    prompt = f"{PROMPT}\n\n<transcript>\n{transcript}\n</transcript>"
    started = time.time()
    for attempt in range(2):  # one retry: a malformed reply (e.g. an unescaped quote) rarely repeats
        try:
            text, usage = (ask_agy if is_agy(model) else ask_claude)(prompt, model)
        except RuntimeError as err:
            return entry, "failed", str(err)[-500:]
        try:
            beatmap = extract_json(text)
            break
        except ValueError as err:
            if attempt:
                return entry, "failed", f"unparseable reply: {err}: {text[:300]}"
    beatmap = {"id": entry["id"], "channel": entry["channel"], "title": entry["title"], **beatmap}
    beatmap["key_lines"] = trim_quotes(beatmap.get("key_lines", []))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(beatmap, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    with open(os.path.join(HERE, "usage.jsonl"), "a") as f:
        f.write(json.dumps({"id": entry["id"], "model": model, "seconds": round(time.time() - started), **usage}) + "\n")
    return entry, "done", None


def is_agy(model):
    """Gemini (and the other Antigravity models) go through the Antigravity CLI; Claude aliases through claude."""
    return model.startswith(("gemini-", "gpt-oss-"))


def ask_claude(prompt, model):
    proc = subprocess.run(
        ["claude", "-p", "--output-format", "json", "--model", model, "--tools", "", "--strict-mcp-config",
         "--disable-slash-commands", "--no-session-persistence", "--setting-sources", ""],
        input=prompt, capture_output=True, text=True, timeout=900, cwd=HERE,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr or proc.stdout)
    reply = json.loads(proc.stdout)
    usage = reply.get("usage", {})
    return reply.get("result", ""), {"cost_usd": reply.get("total_cost_usd"), **{k: usage.get(k) for k in (
        "input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")}}


def ask_agy(prompt, model):
    """Runs from agy-workspace, whose settings leave the model no file, shell or web tools and no context file."""
    proc = subprocess.run(
        ["agy", "-p", prompt, "--output-format", "json", "--model", model, "--disable-slash-commands",
         "--print-timeout", "900s"],
        capture_output=True, text=True, timeout=960, cwd=os.path.join(HERE, "agy-workspace"),
    )
    try:
        reply = json.loads(proc.stdout)
    except ValueError:
        raise RuntimeError(proc.stderr or proc.stdout or f"exit {proc.returncode}")
    if reply.get("status") != "SUCCESS":
        raise RuntimeError(json.dumps(reply.get("error") or reply)[:500])
    usage = reply.get("usage", {})
    return reply.get("response", ""), {k: usage.get(k) for k in (
        "input_tokens", "output_tokens", "thinking_tokens", "cache_read_tokens")}


def run(which, jobs, model):
    entries = index() if which == "all" else json.load(open(os.path.join(HERE, which) if not os.path.isabs(which) else which))
    failures = 0
    with ThreadPoolExecutor(jobs) as pool:
        futures = [pool.submit(analyze, e, model) for e in entries]
        for i, fut in enumerate(as_completed(futures), 1):
            try:
                entry, status, detail = fut.result()
            except subprocess.TimeoutExpired as err:  # its message carries the whole prompt
                failures += 1
                print(f"[{i}/{len(entries)}] error: timed out after {err.timeout:.0f} s", flush=True)
                continue
            except Exception as err:  # a crash in one job should not stop the rest
                failures += 1
                print(f"[{i}/{len(entries)}] error: {str(err)[:300]}", flush=True)
                continue
            failures += status == "failed"
            print(f"[{i}/{len(entries)}] {status:7} {entry['channel']}/{entry['id']} {entry['title']}"
                  + (f"\n    {detail}" if detail else ""), flush=True)
    print(f"finished, {failures} failed")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[0] == "sample":
        sample(float(args[1]) if len(args) > 1 else 5)  # a count per channel, or a fraction of each channel below 1
    else:
        opt = lambda name, default: args[args.index(name) + 1] if name in args else default
        run(args[1], int(opt("--jobs", 4)), opt("--model", "sonnet"))
