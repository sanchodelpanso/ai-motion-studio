#!/usr/bin/env python3
"""From the plan (plan.py --json): the edits to send to the board (narration, and the visual notes with the words they
quote kept up to date) and, for each reworded sentence, where each old word went, for the takes' word anchors.
   remap.py plan.json edits.json anchors.json"""
import json, os, re, sys, difflib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
plan = json.load(open(sys.argv[1]))
board = json.load(open(f'{ROOT}/storyboards/every-programming-language-explained-v3.json'))
scenes = {s['id']: s for s in board['scenes']}

def norm(t): return re.sub(r'[^a-z0-9]+', '', t.lower())
def index_map(old, new):
    """Old word number → new word number. Words both sentences have stay together (a word joined by a dash, "value—it",
    counts as its parts); the first and the last word of a sentence stay its first and last (a clip on a sentence's start
    is on the start of what replaces it); a changed stretch maps in proportion; a word that went maps to the one that
    stands where it was."""
    a = [norm(t) for t in old.split()]
    frag, parent = [], []   # the new words cut at dashes, each remembering the word it is part of
    for j, w in enumerate(new.split()):
        for f in re.split(r'[—–]+', w):
            if norm(f): frag.append(norm(f)); parent.append(j)
    nb = len(new.split())
    m = {}
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, frag, autojunk=False).get_opcodes():
        if tag == 'equal':
            for k in range(i2 - i1): m[i1 + k] = parent[j1 + k]
        elif tag == 'replace':
            for k in range(i2 - i1): m[i1 + k] = parent[min(j2 - 1, j1 + (k * (j2 - j1)) // (i2 - i1))]
        elif tag == 'delete':
            for k in range(i2 - i1): m[i1 + k] = parent[min(len(frag) - 1, j1)]
    if a and nb: m[0] = 0; m[len(a) - 1] = nb - 1
    return m

edits, anchors, quoted = [], {}, []
for r in plan:
    if not r['changes']: continue
    sc = scenes[r['scene']]
    changed = {pid: (old, new) for kind, pid, old, new in r['changes'] if kind == 'changed'}
    for pid, (old, new) in changed.items():
        anchors.setdefault(r['scene'], {})[pid] = {'old': old.split(), 'new': new.split(), 'map': {str(k): v for k, v in index_map(old, new).items()}}
    # visual notes anchored to a reworded sentence that quote a word it no longer has: the word that stands there now
    beats, touched = [], False
    for b in sc.get('beats') or []:
        text = b[1]
        part = b[2].get('part') if len(b) > 2 and b[2] else None
        if part in changed:
            old, new = changed[part]
            ow, nw = old.split(), new.split()
            mp = index_map(old, new)
            def fix(m):
                global touched
                w = m.group(1)
                if norm(w) in [norm(t) for t in nw] or norm(w) not in [norm(t) for t in ow]: return m.group(0)
                k = [norm(t) for t in ow].index(norm(w))
                to = re.sub(r'[^\w\']+$', '', nw[mp[k]]) if k in mp else w
                quoted.append(f"SC {r['n']:02d} {part}: On \"{w}\" → On \"{to}\"")
                return f'On "{to}"'
            new_text = re.sub(r'On "([^"]+)"', fix, text)
            if new_text != text: touched = True
            beats.append([b[0], new_text] + list(b[2:]))
        else: beats.append(b)
    narration = []
    for n in r['narration']:
        narration.append(n)
    note = f"Revised narration (the creator's script, 2026-11-22): {len(changed)} sentence{'s' if len(changed) != 1 else ''} reworded" + (f", {sum(1 for k, *_ in r['changes'] if k == 'new')} new" if any(k == 'new' for k, *_ in r['changes']) else '') + '.'
    edits.append({'scene': r['scene'], 'n': r['n'], 'narration': narration, 'beats': beats if touched else None, 'note': note})

json.dump(edits, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
json.dump(anchors, open(sys.argv[3], 'w'), indent=1, ensure_ascii=False)
print(f"{len(edits)} scene edits, {sum(len(v) for v in anchors.values())} reworded sentences mapped, {sum(1 for e in edits if e['beats'])} scenes with visual notes updated")
for q in quoted: print('  note:', q)
