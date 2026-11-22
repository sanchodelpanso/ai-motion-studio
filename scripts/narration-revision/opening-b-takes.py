#!/usr/bin/env python3
"""Opening B's pictures: the opening take (the-tap@ch) laid on option B's words.
   opening-b-takes.py [--dry]      (then: takes-pin.ts pin <board> --before <backup>, and opening-b-restore-intro below)

Option A's pictures sit on A's sentences: the tap lands on "Just one tap.", the labels on the first word of "Swift drew the button.",
"C and C++ carried…", "Assembly, right next to…". Option B has one sentence where A had four, and the counter ticks in scene 2:
  scene 1  p0101  Pause for a second and think about … when you tap like on a video.        (the press on "tap"; the push-in runs 7.5 s)
  scene 2  p0206  On the surface, a counter ticks from forty-one to forty-two.              (the count ticks on "forty-two.")
           p0201  Underneath, that single tap … languages—Swift on the screen, C and C++ inside the phone, assembly driving the
                  wireless radio, and Go, SQL and Python in a data centre miles away.       (the phone stands, opens, each tag on its word)
           p0205  Yet the chip at the heart of it all can't understand a single word of any of them.
Each clip is set to its word by clip id (so the script can be run again). A word is counted on spaces, "languages—Swift" is one
word that starts 0.75 s before "Swift" (the voice is aligned by word), so the Swift tag has a lead of -0.75.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BOARD = 'every-programming-language-explained-v3'
T = f'{ROOT}/storyboards/motion/{BOARD}/takes/the-tap@ch'
F1, F2 = f'{T}/clips/01-the-tap.jsonl', f'{T}/clips/02-seven-languages.jsonl'
dry = '--dry' in sys.argv
S = 'seven-languages'

def read(p): return [json.loads(l) for l in open(p).read().split('\n') if l.strip()]
def write(p, clips): open(p, 'w').write(''.join(json.dumps(c, separators=(',', ':'), ensure_ascii=False) + '\n' for c in clips))

# clip id → (part, word, said, lead, moment, length)   (None: as it was)
M = lambda part, w: f'{S}/{part}/{w}'
TARGET = {
    # the press and the count: scene 2's first sentence
    'phone-liked-35':  ('p0101', 12, 'tap', 0, 'the-tap/p0101/12', None),
    'phone-ripple-37': ('p0101', 12, 'tap', 0, 'the-tap/p0101/12', None),
    'phone-dot-1':     ('p0101', 12, 'tap', 0, 'the-tap/p0101/12', None),
    'phone-count-36':  ('p0206', 9, 'forty-two.', 0, M('p0206', 9), None),
    # the long sentence
    'phone-stand-38':   ('p0201', 0, 'Underneath,', 0, M('p0201', 0), None),
    'camera-orbit-39':  ('p0201', 0, 'Underneath,', 0, M('p0201', 0), None),
    'phone-open-40':    ('p0201', 12, 'seven', 0, M('p0201', 12), None),
    't-swift-on-41':    ('p0201', 15, 'languages—Swift', -0.75, M('p0201', 15), None),
    'phone-dotpulse-1': ('p0201', 18, 'screen,', 0, M('p0201', 18), None),
    't-c-on-43':        ('p0201', 19, 'C', 0, M('p0201', 19), None),
    'beam-draw-44':     ('p0201', 19, 'C', 0, M('p0201', 19), None),
    'phone-pulse-45':   ('p0201', 19, 'C', -1, M('p0201', 19), None),
    'phone-dot-leave':  ('p0201', 19, 'C', 0, M('p0201', 19), None),
    'beam-from-c':      ('p0201', 19, 'C', -0.35, None, None),
    'phone-pulse-46':   ('p0201', 22, 'inside', 0, M('p0201', 22), None),
    't-asm-on-47':      ('p0201', 25, 'assembly', 0, M('p0201', 25), None),
    'beam-draw-48':     ('p0201', 25, 'assembly', 0, M('p0201', 25), None),
    'dc-ata-52':        ('p0201', 25, 'assembly', 0, M('p0201', '25b'), None),
    'beam-from-asm':    ('p0201', 25, 'assembly', -0.35, None, None),
    'phone-pulseback-1': ('p0201', 25, 'assembly', -0.2, None, None),
    'camera-orbit-51':  ('p0201', 26, 'driving', 0, M('p0201', 26), None),
    'phone-radio':      ('p0201', 28, 'wireless', -0.1, None, 1.3),   # reaches the rack (radioReach 300) as "Go," lights it
    'phone-pulseback-2': ('p0201', 26, 'driving', -0.05, None, None),
    'dc-go-on-55':      ('p0201', 31, 'Go,', 0.25, M('p0201', 31), None),
    'dc-out2-go':       ('p0201', 31, 'Go,', 0.15, None, None),
    'dc-sql-on-56':     ('p0201', 32, 'SQL', 0.25, M('p0201', 32), None),
    'dc-out1-sql':      ('p0201', 32, 'SQL', 0.15, None, None),
    'dc-py-on-57':      ('p0201', 34, 'Python', 0.25, M('p0201', 34), None),
    'dc-out0-py':       ('p0201', 34, 'Python', 0.15, None, None),
}
# the chip sentence keeps its clips; their words moved: A's word number → (B's, B's word)
CHIP = {0: (0, 'Yet'), 3: (2, 'chip'), 8: (9, "can't"), 14: (17, 'them.')}
A_SAID = {0: 'And', 3: 'chip', 8: "can't", 14: 'them.'}
TAP = ['phone-liked-35', 'phone-count-36', 'phone-ripple-37', 'phone-dot-1']

c1, c2 = read(F1), read(F2)
# (comment 943, "remove aquamarine line, show longer radio signal reaching the server"): the road stays undrawn
c2 = [c for c in c2 if c['id'] not in ('road-draw-53', 'road-quiet-61')]
# the press (ring, fill, dot) is on "tap" in scene 1; the count ticks on "forty-two." in scene 2
PRESS = ['phone-liked-35', 'phone-ripple-37', 'phone-dot-1']
allc = {c['id']: c for c in c1 + c2}
c1 = [c for c in c1 if c['id'] not in TAP] + [allc[i] for i in PRESS]
c2 = [c for c in c2 if c['id'] not in TAP]
c2 = [allc['phone-count-36']] + c2
for c in c1:
    if c['id'] == 'camera-orbit-34':
        c['length'] = 7.5
        c['about'] = 'Music-only open (1.5 s): the phone whole while the feed lands, then one slow push to the like row through "Pause for a second…": the press shows on "tap"; settled in the pause.'
# "On the surface,": an iris closes on the like from the end of scene 1 (on "video."): the phone to wireframe part by part, the
# like pill alone solid; held through the tick, open again before "Underneath," (creator, 2026-11-22)
c2 = [c for c in c2 if c['id'] not in ('phone-surface', 'phone-xray')]
c1 = [c for c in c1 if c['id'] != 'phone-xray']
c1.append({'id': 'phone-xray', 'target': 'phone', 'verb': 'keys', 'channel': 'xray', 'keys': [[0, 0], [0.35, 1, 'linear'], [0.87, 1, 'linear'], [1, 0, 'linear']],
           'length': 5.4, 'by': 'hand', 'start': {'part': 'p0101', 'scene': 'the-tap', 'word': 16, 'said': 'video.', 'lead': 0, 'by': 'hand', 'at': 0},
           'about': 'On the surface: an iris closes on the like from "video.", the phone to wireframe part by part, only the like pill solid; held through the tick, open before "Underneath,".'})
n = 0
for c in c1 + c2:
    s = c['start']
    if c['id'] in TARGET:
        part, word, said, lead, moment, length = TARGET[c['id']]
        s.update({'part': part, 'scene': 'the-tap' if part.startswith('p01') else S, 'word': word, 'said': said, 'lead': lead, 'by': 'hand'})
        if moment: c['moment'] = moment
        if length: c['length'] = length
        n += 1
    elif s.get('part') == 'p0205':
        # (a second run finds the clip already on B's word)
        if A_SAID.get(s['word']) == s.get('said'): s['word'], s['said'] = CHIP[s['word']]
        if c.get('moment') == f'{S}/p0205/3': c['moment'] = f'{S}/p0205/2'
        n += 1
left = [c['id'] for c in c2 if c['start'].get('part') in ('p0202', 'p0203', 'p0204', 'p0102')]
print(f'{n} clips on their words in B; clips still on a removed part: {left or "none"}')
if left: sys.exit(1)
if not dry: write(F1, c1); write(F2, c2)
print('dry run: nothing written' if dry else 'written')
