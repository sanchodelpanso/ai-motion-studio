#!/usr/bin/env python3
"""Real footage, full screen, for "Why Berkshire Didn't Crash When Warren Buffett Died" (the creator, 2026-12-04:
"place real footage not embedded but full screen like in vox videos").

    python3 scripts/buffett/footage.py cut      each shot → renders/buffett/footage/<id>-p<n>.jpg, sheets of 960 × 540
                                                 frames at 24 a second, 8 across, 120 to a sheet (5 s), and footage.json
    node scripts/buffett/footage-upload.mjs     puts every sheet on the board as a clip asset <id>-p<n> (Footage folder)

The look plays a shot with bfFootage (scripts/buffett/look.tail.js): seconds into the shot pick the sheet and the frame.
Shots are cut from the sources scripts/buffett/clips.py fetched (renders/buffett/clips/src-*.mp4); nothing new is
downloaded. Where a shot carries one of his voice clips, CLIP_AT gives the second in the shot where that clip starts, so
the picture and his voice (placed by scripts/buffett/place-clips.ts) stay in step.
"""
import json
import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'renders', 'buffett', 'clips')
OUT = os.path.join(ROOT, 'renders', 'buffett', 'footage')
FPS, W, H, COLS, PER = 24, 960, 540, 8, 120

# id → (source, [(in, out)…] (two pieces join with a 0.2 s dissolve), crop w:h:x:y (16:9, inside the picture), what it shows)
SHOTS = {
    # the 2017 meeting: Buffett alone (the stage is 1280 × 434; Munger sits right of x 790)
    'ft-2017-died': ('src-2017-died-tonight', [(0.0, 12.30)], '772:434:0:0',
                     'Buffett at the 2017 annual meeting, Omaha, 6 May 2017; from 9.58 s: "If I died tonight, I think the stock would go up tomorrow."'),
    'ft-2017-munger': ('src-2017-died-tonight', [(12.40, 20.00)], '772:434:508:0', 'Charlie Munger beside him at the 2017 meeting'),
    'ft-2017-teach': ('src-2017-teaching', [(0.0, 7.04), (17.06, 20.90)], '772:434:0:0',
                      'Buffett at the 2017 meeting; from 6.08 s: "I really like teaching. […] If somebody thought that I did a decent job of teaching, I\'d feel very good about that."'),
    # CNBC, 18 October 2010 (the upload has black sides: the picture runs from x 166 to 1119)
    'ft-2010-cnbc': ('src-2010-dumbest', [(0.0, 8.72)], '944:531:170:0',
                     'Buffett on CNBC, 18 October 2010; from 2.42 s: "The dumbest stock I ever bought was, drum roll here, Berkshire Hathaway."'),
    # the 2000 meeting (YAPSS Archive upload): below its logo (top right), above its subtitles (y 640+)
    'ft-2000-float': ('src-2000-float-full', [(88.00, 102.95)], '680:383:30:150',
                      'Buffett at the 2000 annual meeting; from 4.97 s: "The float in no way is limited to fixed-income securities…"'),
    # Adam Smith's Money World, PBS 1985: walking in Omaha, then his office (its burned-in name caption is cut off below)
    'ft-1985-omaha': ('src-1985-omaha', [(0.0, 23.0)], '960:540:0:50',
                      'Buffett walking in Omaha with Adam Smith, then in his office (PBS, 1985); from 6.64 s: "Unlike Wall Street…"'),
}
# where a voice clip starts inside its shot (seconds); the clip's own length is in renders/buffett/clips/clips.json
CLIP_AT = {'ft-2017-died': 9.58, 'ft-2017-teach': 7.04 - 0.96, 'ft-2010-cnbc': 2.42, 'ft-2000-float': 4.97, 'ft-1985-omaha': 6.64}


def run(*args):
    subprocess.run(args, check=True)


def cut():
    os.makedirs(OUT, exist_ok=True)
    index = {}
    for sid, (src, pieces, crop, about) in SHOTS.items():
        path = os.path.join(SRC, src + '.mp4')
        tmp = os.path.join(OUT, sid + '-%05d.jpg')
        for f in os.listdir(OUT):
            if f.startswith(sid + '-') and f.endswith('.jpg'): os.remove(os.path.join(OUT, f))
        look = f'crop={crop},scale={W}:{H}:flags=lanczos,unsharp=5:5:0.45,fps={FPS}'
        if len(pieces) == 1:
            a, b = pieces[0]
            run('ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', path, '-vf', look, '-q:v', '2', tmp)
        else:
            (a0, b0), (a1, b1) = pieces
            off = (b0 - a0) - 0.2
            fc = (f'[0:v]trim={a0}:{b0},setpts=PTS-STARTPTS,fps=30000/1001[a];[0:v]trim={a1}:{b1},setpts=PTS-STARTPTS,fps=30000/1001[b];'
                  f'[a][b]xfade=transition=fade:duration=0.2:offset={off:.3f},{look}[o]')
            run('ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-filter_complex', fc, '-map', '[o]', '-q:v', '2', tmp)
        frames = sorted(f for f in os.listdir(OUT) if f.startswith(sid + '-') and f[len(sid) + 1:-4].isdigit())
        pages = []
        for p in range(0, len(frames), PER):
            chunk = [os.path.join(OUT, f) for f in frames[p:p + PER]]
            rows = (len(chunk) + COLS - 1) // COLS
            sheet = os.path.join(OUT, f'{sid}-p{p // PER}.jpg')
            lst = os.path.join(OUT, f'{sid}.txt')
            with open(lst, 'w') as fh:
                for c in chunk: fh.write(f"file '{c}'\n")
            run('ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', f'tile={COLS}x{rows}', '-frames:v', '1', '-q:v', '3', sheet)
            os.remove(lst)
            pages.append({'asset': f'{sid}-p{p // PER}', 'frames': len(chunk), 'cols': COLS, 'bytes': os.path.getsize(sheet)})
        for f in frames: os.remove(os.path.join(OUT, f))
        index[sid] = {'source': src, 'pieces': pieces, 'crop': crop, 'about': about, 'seconds': round(len(frames) / FPS, 3),
                      'fps': FPS, 'size': [W, H], 'per': PER, 'pages': pages, **({'clipAt': CLIP_AT[sid]} if sid in CLIP_AT else {})}
        print(f'{sid}: {len(frames)} frames, {len(pages)} sheets, {sum(p["bytes"] for p in pages) / 1e6:.1f} MB')
    with open(os.path.join(OUT, 'footage.json'), 'w') as fh: json.dump(index, fh, indent=1)


if __name__ == '__main__':
    if sys.argv[1:] == ['cut']: cut()
    else: print(__doc__)
