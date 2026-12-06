#!/usr/bin/env python3
"""B-roll, full screen, for the recut "The Legal Loophole That Made Warren Buffett" (board buffett-legal-loophole).

    python3 -I scripts/buffett2/broll.py cut [id…]   each shot → renders/buffett/broll/<id>-p<n>.jpg, sheets of 960 × 540
                                                      frames at 24 a second, 8 across, 120 to a sheet (5 s), + broll.json
    node scripts/buffett2/broll-upload.mjs [id…]     puts every sheet on the board as a clip asset <id>-p<n> (Footage)
    python3 -I scripts/buffett2/broll.py sound [id…] each shot's own sound, its pieces joined as the picture is →
                                                      renders/sound/buffett-legal-loophole/footage/<id>.wav (sfx.mjs plays it)

The reel part (scripts/buffett2/parts/reel.js) plays a shot with bfShotFrame: seconds into the shot pick the sheet and
the frame. Sources are the eleven films the creator approved on 2026-12-04, in renders/buffett/broll/raw/<name>/
(not in git). A shot can join several pieces of its source with hard cuts; `cuts` in broll.json lists where.
"""
import json
import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'renders', 'buffett', 'broll', 'raw')
OUT = os.path.join(ROOT, 'renders', 'buffett', 'broll')
FPS, W, H, COLS, PER = 24, 960, 540, 8, 120
# a 16:9 window from the middle of the picture (square pixels first)
FIT = "scale=trunc(iw*sar/2)*2:ih,setsar=1,crop='min(iw,ih*16/9)':'min(ih,iw*9/16)'"

# id → (source dir, [(in, out)…] joined by hard cuts, extra filter or '', what it shows, source + licence)
SHOTS = {
    'br-traffic': ('traffic', [(26.0, 36.0)], '', 'Cars through a four-way intersection, seen from a bank above the road.',
                   'Internet Archive CEP483 (Prelinger Archives), public domain'),
    'br-crash': ('crashtest', [(421.6, 429.6)], '', 'A 1950s crash test: a sedan driven into a barrier, the dust after.',
                 'Safety Through Seat Belts (University of California, Institute of Transportation and Traffic Engineering), Internet Archive, public domain'),
    'br-francine': ('francine', [(36.5, 44.5), (60.5, 67.5)], '', 'Hurricane Francine from orbit, September 2024: a radar-coloured loop, then the natural-colour swirl.',
                    'NOAA NESDIS, "Hurricane Francine Slams Northern Gulf Coast" (Wikimedia Commons), public domain'),
    'br-harvey': ('harvey', [(8.0, 20.0)], '', 'A Coast Guard flood team pulling people into a boat on a drowned Houston street, Hurricane Harvey, 2017.',
                  'U.S. Coast Guard (Wikimedia Commons, DVIDS 546166), public domain'),
    'br-storm': ('stormhavoc', [(46.5, 52.4), (63.5, 74.8)], '', 'Newsreel, August 1955: trees bent by hurricane wind, then cars sunk to the roof in a flooded street.',
                 'Universal-International News, "Storm Havoc", 15 August 1955, Internet Archive, public domain'),
    'br-looms': ('looms', [(0.5, 12.5)], 'hue=s=0.22,colorbalance=rs=0.10:gs=0.02:bs=-0.10', 'A hall of steam-powered looms running, Queen Street Mill, Burnley.',
                 'Victuallers, "Room of steam powered looms in Queen Street Mill" (Wikimedia Commons), CC BY-SA 3.0; colour muted and warmed'),
    'br-mill48': ('textile1948', [(781.5, 787.0), (798.2, 803.8), (820.5, 829.5)], '', 'A 1948 mill: a spinner at her frame, a weaver at his loom, cloth running off the loom.',
                  'General Electric, "How Textile Mills Are Modernizing" (1948), Internet Archive, public domain'),
    'br-choc': ('chocolate', [(0.0, 8.8)], '', 'Chocolate bars riding a conveyor through a wrapping line.',
                'Deror avi, "Elite Factory in Nazareth Illit" (Wikimedia Commons), CC BY-SA 4.0'),
    'br-coke': ('cocacola', [(439.2, 445.9), (450.4, 454.6)], '', 'A bottling line: Coca-Cola bottles filled and capped, then marching past in a row.',
                'Studio Misr, Coca-Cola film (Arabic), Internet Archive, public domain'),
    'br-bnsf': ('bnsf', [(11.0, 19.0)], '', 'A BNSF freight locomotive through a snowy crossing, the train behind it.',
                'CRSWW RAIL FAN RXR, "BNSF freight train w snow on trees & ground part 2" (Wikimedia Commons), CC BY 3.0'),
    'br-floor': ('bigboard', [(46.9, 56.9), (82.4, 88.9)], '', 'The New York Stock Exchange floor from above, crowded, then down among the traders.',
                 '"The Big Board" (On Film, Inc.), Internet Archive, public domain'),
}


def run(*args):
    subprocess.run(args, check=True)


def src_path(name):
    d = os.path.join(RAW, name)
    return os.path.join(d, sorted(os.listdir(d))[0])


def cut(only):
    os.makedirs(OUT, exist_ok=True)
    jp = os.path.join(OUT, 'broll.json')
    index = json.load(open(jp)) if os.path.exists(jp) else {}
    for sid, (src, pieces, extra, about, credit) in SHOTS.items():
        if only and sid not in only: continue
        path = src_path(src)
        tmp = os.path.join(OUT, sid + '-%05d.jpg')
        for f in os.listdir(OUT):
            if f.startswith(sid + '-') and f.endswith('.jpg'): os.remove(os.path.join(OUT, f))
        look = f'{FIT},scale={W}:{H}:flags=lanczos,unsharp=5:5:0.35,fps={FPS}' + (',' + extra if extra else '')
        legs = ''.join(f'[0:v]trim={a}:{b},setpts=PTS-STARTPTS,{look}[v{i}];' for i, (a, b) in enumerate(pieces))
        fc = legs + ''.join(f'[v{i}]' for i in range(len(pieces))) + f'concat=n={len(pieces)}:v=1:a=0[o]'
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-filter_complex', fc, '-map', '[o]', '-q:v', '2', tmp)
        frames = sorted(f for f in os.listdir(OUT) if f.startswith(sid + '-') and f[len(sid) + 1:-4].isdigit())
        # a last sheet of fewer frames than a row is refused by the upload: drop those frames
        if len(frames) % PER and len(frames) % PER < COLS:
            for f in frames[len(frames) - len(frames) % PER:]: os.remove(os.path.join(OUT, f))
            frames = frames[:len(frames) - len(frames) % PER]
        pages = []
        for p in range(0, len(frames), PER):
            chunk = [os.path.join(OUT, f) for f in frames[p:p + PER]]
            rows = (len(chunk) + COLS - 1) // COLS
            sheet = os.path.join(OUT, f'{sid}-p{p // PER}.jpg')
            lst = os.path.join(OUT, f'{sid}.txt')
            with open(lst, 'w') as fh:
                for c in chunk: fh.write(f"file '{c}'\n")
            # the board takes uploads up to 8 MB: coarser JPEG until the sheet fits
            for q in (5, 7, 9, 11, 14):
                run('ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', f'tile={COLS}x{rows}', '-frames:v', '1', '-q:v', str(q), sheet)
                if os.path.getsize(sheet) < 7.6e6: break
            os.remove(lst)
            pages.append({'asset': f'{sid}-p{p // PER}', 'frames': len(chunk), 'cols': COLS, 'bytes': os.path.getsize(sheet)})
        for f in frames: os.remove(os.path.join(OUT, f))
        cuts, at = [], 0.0
        for a, b in pieces[:-1]:
            at += b - a; cuts.append(round(at, 3))
        index[sid] = {'source': src, 'pieces': pieces, 'cuts': cuts, 'about': about, 'credit': credit, 'seconds': round(len(frames) / FPS, 3),
                      'fps': FPS, 'size': [W, H], 'per': PER, 'pages': pages}
        print(f'{sid}: {len(frames)} frames ({len(frames) / FPS:.1f} s), {len(pages)} sheets, {sum(p["bytes"] for p in pages) / 1e6:.1f} MB, cuts {cuts}')
    with open(jp, 'w') as fh: json.dump(index, fh, indent=1)


SOUND = os.path.join(ROOT, 'renders', 'sound', 'buffett-legal-loophole', 'footage')
def sound(only):
    """The shot's own track, cut at the picture's pieces (atrim keeps the source's timestamps, as trim does), 15 ms fades
    at each join; a source with no audio, or a silent one, makes no file."""
    os.makedirs(SOUND, exist_ok=True)
    for sid, (src, pieces, *_rest) in SHOTS.items():
        if only and sid not in only: continue
        path = src_path(src)
        has = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip()
        if not has: print(f'{sid}: no audio'); continue
        legs = ''.join(f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,'
                       f'afade=t=in:d=0.015,afade=t=out:st={b - a - 0.015:.3f}:d=0.015[a{i}];' for i, (a, b) in enumerate(pieces))
        fc = legs + ''.join(f'[a{i}]' for i in range(len(pieces))) + f'concat=n={len(pieces)}:v=0:a=1[o]'
        out = os.path.join(SOUND, sid + '.wav')
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-filter_complex', fc, '-map', '[o]', '-c:a', 'pcm_s16le', out)
        vol = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', out, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        peak = float(vol.split('max_volume:')[1].split('dB')[0]) if 'max_volume:' in vol else -99
        if peak < -60: os.remove(out); print(f'{sid}: silent track'); continue
        print(f'{sid}: {out} (peak {peak} dB)')
if __name__ == '__main__':
    if sys.argv[1:2] == ['cut']: cut(sys.argv[2:])
    elif sys.argv[1:2] == ['sound']: sound(sys.argv[2:])
    else: print(__doc__)
