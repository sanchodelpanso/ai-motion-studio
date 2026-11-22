#!/usr/bin/env python3
"""The revised script against the board, part by part: which parts keep their words, which are reworded, which are new.
   plan.py [--opening A|B|C|D] [--json out.json] [--show]   (reads the board's file; writes nothing else)"""
import json, re, sys, difflib, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doc_scenes import DOC, OPENINGS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BOARD = f'{ROOT}/storyboards/every-programming-language-explained-v3.json'
args = sys.argv[1:]
opening = args[args.index('--opening') + 1] if '--opening' in args else 'A'
out = args[args.index('--json') + 1] if '--json' in args else None

def words(t): return re.findall(r"[a-z0-9']+", t.lower().replace('’', "'"))
def sim(a, b):
    wa, wb = words(a), words(b)
    return difflib.SequenceMatcher(None, wa, wb, autojunk=False).ratio() if wa or wb else 1.0

def split_doc(text):
    """The doc's scene as items: ('s', sentence) and ('p', seconds)."""
    items = []
    for tok in re.split(r'(\[pause [\d.]+\])', text):
        tok = tok.strip()
        if not tok: continue
        m = re.fullmatch(r'\[pause ([\d.]+)\]', tok)
        if m: items.append(('p', float(m[1]))); continue
        for s in re.split(r'(?<=[.!?”])\s+(?=[A-Z“"])', tok):
            if s.strip(): items.append(('s', s.strip()))
    return items

def align(parts, sents):
    """Best way to lay `sents` over `parts` (in order): a part takes one to three sentences, a sentence may be new, a part may go."""
    INS, DEL = 0.35, 0.95
    n, m = len(parts), len(sents)
    INF = 1e9
    dp = [[INF] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]
    dp[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            c = dp[i][j]
            if c >= INF: continue
            if j < m and c + INS < dp[i][j + 1]: dp[i][j + 1] = c + INS; back[i][j + 1] = ('new', i, j)
            if i < n and c + DEL < dp[i + 1][j]: dp[i + 1][j] = c + DEL; back[i + 1][j] = ('del', i, j)
            if i < n:
                # a part takes as many sentences as it has (a part of two sentences stays two; a new sentence is a part of its own)
                for k in (len(re.split(r'(?<=[.!?”])\s+(?=[A-Z“"])', parts[i]['say'].strip())),):
                    if j + k <= m:
                        cost = c + (1 - sim(parts[i]['say'], ' '.join(sents[j:j + k])))
                        if cost < dp[i + 1][j + k]: dp[i + 1][j + k] = cost; back[i + 1][j + k] = ('match', i, j, k)
    ops, i, j = [], n, m
    while (i, j) != (0, 0):
        b = back[i][j]
        if b[0] == 'match': ops.append(('match', b[1], sents[b[2]:b[2] + b[3]])); i, j = b[1], b[2]
        elif b[0] == 'new': ops.append(('new', None, [sents[b[2]]])); i, j = b[1], b[2]
        else: ops.append(('del', b[1], [])); i, j = b[1], b[2]
    return ops[::-1]

doc = json.load(open(BOARD))
result = []
problems = []
for si, scene in enumerate(doc['scenes'], 1):
    text = OPENINGS[opening][si] if si in OPENINGS[opening] else DOC[si]
    items = split_doc(text)
    # the board's parts as segments between written pauses
    segs, pauses, cur = [], [], []
    for n in scene['narration']:
        if 'say' in n: cur.append(n)
        else: segs.append(cur); cur = []; pauses.append(n)
    segs.append(cur)
    dsegs, dpauses, dcur = [], [], []
    for kind, v in items:
        if kind == 's': dcur.append(v)
        else: dsegs.append(dcur); dcur = []; dpauses.append(v)
    dsegs.append(dcur)
    if len(pauses) != len(dpauses) or any(abs(p.get('seconds', 0) - q) > 0.001 for p, q in zip(pauses, dpauses)):
        problems.append(f"SC {si:02d} {scene['id']}: pauses differ: board {[p.get('seconds') for p in pauses]} vs script {dpauses}")
    used = {n['id'] for n in scene['narration']}
    nextnum = max([int(re.sub(r'\D', '', i) or 0) for i in used] + [si * 100]) + 1
    new_narr, changes = [], []
    for k in range(max(len(segs), len(dsegs))):
        parts = segs[k] if k < len(segs) else []
        sents = dsegs[k] if k < len(dsegs) else []
        for op, pi, ss in align(parts, sents):
            if op == 'match':
                old = parts[pi]; new = ' '.join(ss)
                new_narr.append({'id': old['id'], 'say': new})
                if new != old['say']: changes.append(('changed', old['id'], old['say'], new))
            elif op == 'new':
                pid = f"p{si:02d}{nextnum % 100:02d}" if nextnum % 100 else f"p{nextnum}"
                while pid in used: nextnum += 1; pid = f"p{si:02d}{nextnum % 100:02d}"
                used.add(pid); nextnum += 1
                new_narr.append({'id': pid, 'say': ss[0]}); changes.append(('new', pid, '', ss[0]))
            else:
                old = parts[pi]; changes.append(('removed', old['id'], old['say'], ''))
        if k < len(pauses): new_narr.append(pauses[k])
    result.append({'scene': scene['id'], 'n': si, 'narration': new_narr, 'changes': changes})

nch = sum(1 for r in result for c in r['changes'] if c[0] == 'changed')
nnew = sum(1 for r in result for c in r['changes'] if c[0] == 'new')
nrem = sum(1 for r in result for c in r['changes'] if c[0] == 'removed')
print(f"opening {opening}: {nch} parts reworded, {nnew} new, {nrem} removed; scenes touched: {sum(1 for r in result if r['changes'])} of {len(result)}")
for p in problems: print('  PROBLEM', p)
if '--show' in args:
    for r in result:
        if not r['changes']: continue
        print(f"\n== SC {r['n']:02d} {r['scene']}")
        for kind, pid, old, new in r['changes']:
            if kind == 'changed':
                a, b = words(old), words(new)
                sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
                parts = []
                for tag, i1, i2, j1, j2 in sm.get_opcodes():
                    if tag == 'equal': continue
                    parts.append(f"[{' '.join(a[i1:i2])}] → [{' '.join(b[j1:j2])}]")
                print(f"  {pid} reworded: " + '; '.join(parts))
            elif kind == 'new': print(f"  {pid} NEW: {new}")
            else: print(f"  {pid} REMOVED: {old}")
if out: json.dump(result, open(out, 'w'), indent=1, ensure_ascii=False); print('plan written to', out)
