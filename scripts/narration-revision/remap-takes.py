#!/usr/bin/env python3
"""The word anchors of the played takes moved to where their words went in the reworded sentences (anchors.json from
   remap.py). Only the lines of clips that move are rewritten; every other line stays byte for byte.
   remap-takes.py anchors.json [--dry]"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BOARD = 'every-programming-language-explained-v3'
D = f'{ROOT}/storyboards/motion/{BOARD}'
anchors = json.load(open(sys.argv[1]))
dry = '--dry' in sys.argv
proj = json.load(open(f'{D}/project.json'))
played = list(dict.fromkeys(proj['play'].values()))
moved = skipped = 0
for key in played:
    take = json.load(open(f'{D}/takes/{key}/take.json'))
    c = take['clips']
    files = [s['file'] for s in c['$scenes']] if '$scenes' in c else [c['$lines']]
    for f in files:
        path = f'{D}/takes/{key}/{f}'
        out, changed = [], 0
        for line in open(path).read().split('\n'):
            if not line.strip(): out.append(line); continue
            clip = json.loads(line)
            s = clip.get('start', {})
            scene = s.get('scene') or take.get('scene')
            a = anchors.get(scene, {}).get(s.get('part')) if 'part' in s else None
            if a:
                old = s['word']
                new = a['map'].get(str(old))
                if new is None:
                    # a word beyond the old sentence: keep its distance from the end
                    new = max(0, len(a['new']) - (len(a['old']) - old)) if old >= len(a['old']) else min(old, len(a['new']) - 1)
                if new != old or s.get('said') != a['new'][min(new, len(a['new']) - 1)]:
                    s['word'] = new
                    s['said'] = a['new'][min(new, len(a['new']) - 1)]
                    line = json.dumps(clip, separators=(',', ':'), ensure_ascii=False)
                    changed += 1
            out.append(line)
        if changed and not dry: open(path, 'w').write('\n'.join(out))
        moved += changed
print(f"{moved} word anchors moved in {len(played)} takes" + (' (dry run: nothing written)' if dry else ''))
