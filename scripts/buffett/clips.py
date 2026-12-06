#!/usr/bin/env python3
"""Buffett's own voice for "Why Berkshire Didn't Crash When Warren Buffett Died": five short clips, cut on his words.

    python3 scripts/buffett/clips.py fetch     downloads the source excerpts (yt-dlp) into renders/buffett/clips/
    python3 scripts/buffett/clips.py cut       cuts each clip: <id>.mp4 (picture and sound), <id>.wav (his voice, 48 kHz
                                               mono, 15 ms fades) and <id>-sheet.jpg (12 frames a second, 480 px wide,
                                               12 across: the board asset pic() plays)

The cut points were found on 2026-12-03 with the voice aligner's own wav2vec2 model (an unforced transcript with word
times) and the audio level around each edge; every cut sits in a pause. renders/ is not in git: run fetch, then cut.
"""
import json
import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'renders', 'buffett', 'clips')
FPS, WIDTH, COLS = 12, 480, 12

# source excerpts: file → (YouTube id, section). Times inside a file count from the section's start.
SOURCES = {
    'src-2017-died-tonight': ('RPtwVR60Uek', '1:05:22-1:05:44'),  # 2017 annual meeting, afternoon session
    'src-2017-teaching': ('RPtwVR60Uek', '1:50:22-1:50:50'),
    'src-2010-dumbest': ('7KhGBQGWzeY', '0:09-0:24'),             # CNBC, Becky Quick, 18 October 2010
    'src-2000-float-full': ('RS7p7i7a2r8', None),                 # 2000 annual meeting (YAPSS Archive), whole 4:34
    'src-1985-omaha': ('UUn4zZsNumM', '12:44-13:07'),             # Adam Smith's Money World, PBS, 1985
}

# the picture inside each source (w:h:x:y): the 2017 uploads have a black band below the stage, the CNBC one black sides,
# the 2000 one another channel's subtitles under the picture and its logo top right (cropped to Buffett, 4:3)
CROP = {
    'src-2017-died-tonight': '920:434:150:0', 'src-2017-teaching': '920:434:150:0', 'src-2010-dumbest': '1040:720:166:0',
    'src-2000-float-full': '680:510:0:110', 'src-1985-omaha': '954:720:0:0',
}

# each clip: id, the scene it plays in, its pieces [(source, in, out)], and what is said
CLIPS = [
    ('clip-2017-died-tonight', 'the-prediction', [('src-2017-died-tonight', 9.58, 12.30)],
     'If I died tonight, I think the stock would go up tomorrow.'),
    ('clip-2010-dumbest-stock', 'an-eighth', [('src-2010-dumbest', 2.42, 8.72)],
     'The, the dumbest stock I ever bought was, uh, drum roll here, uh, Berkshire Hathaway.'),
    ('clip-2000-float', 'the-tank', [('src-2000-float-full', 92.97, 102.95)],
     'The float in no way is limited to fixed-income securities. The float is really available for anything that we feel is the most intelligent at any given time.'),
    ('clip-1985-omaha', 'omaha', [('src-1985-omaha', 6.64, 18.16)],
     'Unlike Wall Street, you\'ll notice we don\'t have fifty people coming up and whispering in our ear that we should be doing this or that this afternoon. (Interviewer: You appreciate the lack of stimulation here?) I like the lack of stimulation. We get facts, not stimulation here.'),
    # two pieces of one answer, joined by a 0.2 s dissolve over the pause that starts the second
    ('clip-2017-teaching', 'teacher', [('src-2017-teaching', 6.08, 7.04), ('src-2017-teaching', 17.06, 20.90)],
     'I really like teaching. […] If somebody thought that I did a decent job of teaching, I\'d feel very good about that.'),
]
JOIN = 0.2
# each clip's height: its crop's own, never scaled up
HEIGHT = {'clip-2017-died-tonight': 434, 'clip-2010-dumbest-stock': 720, 'clip-2000-float': 510, 'clip-1985-omaha': 720, 'clip-2017-teaching': 434}


def run(*args):
    subprocess.run(args, check=True)


def fetch():
    os.makedirs(OUT, exist_ok=True)
    for name, (vid, section) in SOURCES.items():
        if os.path.exists(os.path.join(OUT, f'{name}.mp4')):
            continue
        cmd = ['yt-dlp', '-q', '--no-warnings', '-f', 'bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/b',
               '--merge-output-format', 'mp4', '-o', os.path.join(OUT, f'{name}.%(ext)s')]
        if section:
            cmd += ['--download-sections', f'*{section}', '--force-keyframes-at-cuts']
        run(*cmd, f'https://www.youtube.com/watch?v={vid}')


def cut():
    made = []
    for cid, scene, pieces, said in CLIPS:
        mp4, wav, sheet = (os.path.join(OUT, f'{cid}{x}') for x in ('.mp4', '.wav', '-sheet.jpg'))
        ins, parts, durs = [], [], []
        for k, (src, a, b) in enumerate(pieces):
            ins += ['-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', os.path.join(OUT, f'{src}.mp4')]
            durs.append(b - a)
            parts.append(f'[{k}:v]crop={CROP[src]},fps=30000/1001,scale=-2:{HEIGHT[cid]},setsar=1,settb=AVTB[v{k}];[{k}:a]aresample=48000,aformat=channel_layouts=mono[a{k}]')
        if len(pieces) == 1:
            graph, v, a = parts[0], '[v0]', '[a0]'
        else:
            graph = ';'.join(parts) + f';[v0][v1]xfade=transition=fade:duration={JOIN}:offset={durs[0] - JOIN:.3f}[v];[a0][a1]acrossfade=d={JOIN}[a]'
            v, a = '[v]', '[a]'
        total = sum(durs) - JOIN * (len(pieces) - 1)
        graph += f';{a}afade=t=in:d=0.015,afade=t=out:st={total - 0.015:.3f}:d=0.015[af]'
        run('ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', graph, '-map', v, '-map', '[af]',
            '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', mp4)
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', mp4, '-vn', '-ac', '1', '-ar', '48000', wav)
        frames = round(total * FPS)
        rows = -(-frames // COLS)
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', mp4, '-vf', f'fps={FPS},scale={WIDTH}:-2,tile={COLS}x{rows}',
            '-frames:v', '1', '-q:v', '4', sheet)
        made.append({'id': cid, 'scene': scene, 'seconds': round(total, 2), 'frames': frames, 'cols': COLS, 'fps': FPS,
                     'pieces': [{'source': s, 'in': a, 'out': b} for s, a, b in pieces], 'said': said,
                     'sheet_bytes': os.path.getsize(sheet)})
        print(f'{cid}: {total:.2f} s, {frames} frames, sheet {os.path.getsize(sheet) / 1e6:.1f} MB')
    with open(os.path.join(OUT, 'clips.json'), 'w') as f:
        json.dump({'sources': SOURCES, 'clips': made}, f, indent=1)


if __name__ == '__main__':
    {'fetch': fetch, 'cut': cut}[sys.argv[1] if len(sys.argv) > 1 else 'cut']()
