"""Turn the downloaded .vtt captions into plain, timestamped transcripts.

Usage: python3 -I narration/corpus-study/clean.py pop-science-videos narration/corpus-study/clean

Writes <out>/<channel>/<video id>.txt: a header (title, duration, views, words per minute) then the
narration in paragraphs, each starting with an [mm:ss] marker roughly every 30 seconds. Rolling
auto-caption duplicates, inline cue tags and speaker labels are removed. Also writes <out>/index.json.
"""
import glob
import json
import os
import re
import sys

CUE = re.compile(r"(\d+):(\d\d):(\d\d)\.\d+\s+-->")
TAG = re.compile(r"<[^>]+>")
SPEAKER = re.compile(r"^-\s*(\[[^\]]+\]\s*)?|^\[[^\]]+\]\s*")
NOISE = re.compile(r"^\[(music|applause|laughter|laughs|upbeat music|dramatic music|.*music.*)\]$", re.I)
PAREN_NOISE = re.compile(r"\((?:[^)]*music[^)]*|laughs|laughing|laughter|applause|sighs|gasps)\)\s*", re.I)
PARAGRAPH_SECONDS = 30


def stamp(seconds):
    return f"[{seconds // 60:02d}:{seconds % 60:02d}]"


def parse(path):
    """Yield (start second, text) per caption line, with rolling duplicates dropped."""
    start, seen = 0, []
    for raw in open(path, encoding="utf-8", errors="ignore"):
        line = raw.strip()
        m = CUE.match(line)
        if m:
            h, mi, s = map(int, m.groups())
            start = h * 3600 + mi * 60 + s
            continue
        if not line or line.startswith(("WEBVTT", "Kind:", "Language:")) or line.isdigit():
            continue
        text = TAG.sub("", line).replace("&nbsp;", " ").replace("&amp;", "&").replace("&gt;", ">").replace("&lt;", "<")
        text = SPEAKER.sub("", PAREN_NOISE.sub("", text)).strip()
        if not text or NOISE.match(text) or text in seen[-3:]:
            continue
        seen.append(text)
        yield start, text


def clean(vtt):
    paragraphs, current, para_start = [], [], None
    for start, text in parse(vtt):
        if para_start is None:
            para_start = start
        elif start - para_start >= PARAGRAPH_SECONDS and current and current[-1][-1:] in ".?!\"":
            paragraphs.append((para_start, " ".join(current)))
            current, para_start = [], start
        current.append(text)
    if current:
        paragraphs.append((para_start, " ".join(current)))
    return paragraphs


def main(src, out):
    index = []
    for vtt in sorted(glob.glob(os.path.join(src, "*", "*", "*.vtt"))):
        video_dir = os.path.dirname(vtt)
        channel, vid = video_dir.split(os.sep)[-2:]
        try:
            info = json.load(open(os.path.join(video_dir, "video.info.json"), encoding="utf-8"))
        except (OSError, ValueError):
            info = {}
        paragraphs = clean(vtt)
        words = sum(len(p.split()) for _, p in paragraphs)
        duration = info.get("duration") or (paragraphs[-1][0] if paragraphs else 0)
        wpm = round(words / (duration / 60)) if duration else 0
        entry = {
            "channel": channel, "uploader": info.get("channel") or info.get("uploader"),
            "id": vid, "title": info.get("title", vid), "duration": duration,
            "views": info.get("view_count"), "uploaded": info.get("upload_date"), "words": words, "wpm": wpm,
        }
        index.append(entry)
        os.makedirs(os.path.join(out, channel), exist_ok=True)
        with open(os.path.join(out, channel, f"{vid}.txt"), "w", encoding="utf-8") as f:
            f.write(f"# {entry['title']}\n")
            f.write(f"channel: {channel} | duration: {duration // 60}:{duration % 60:02d} | views: {entry['views']} | "
                    f"uploaded: {entry['uploaded']} | words: {words} | wpm: {wpm}\n\n")
            for start, text in paragraphs:
                f.write(f"{stamp(start)} {text}\n\n")
    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, indent=1)
    print(f"{len(index)} transcripts, {sum(e['words'] for e in index):,} words -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
