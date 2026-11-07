# Motion taken from a video of characters, for the motion library (library/motions): the video split into its shots,
# each shot's camera solved and taken out, then each character's channels (library/motions/channels.json) measured
# frame by frame from a spec of where its parts are, and fitted into keys a scene can play (the engine's own eases:
# src/mg/evaluate.ts), so the motion is the video's and the drawing is the rig's.
#   video_motion.py '<json: {mode: "shots", video, out}>'
#     Every frame to out/frames, the cuts (a jump in the picture between two frames), per shot its camera (a similarity
#     from each frame to the shot's first, fitted to what does not move) and its frames steadied onto the first (out/
#     shot-NN/), its first frame under a grid of 50 px, and a heat map of what moves once the camera is out. Writes
#     out/shots.json.
#   video_motion.py '<json: {mode: "track", out, shot, spec, picture?, name?}>'
#     A shot's channels from a spec (below), relative to the picture the characters' rigs are drawn from (laid onto the
#     shot's first frame by what the two share), or to the shot's first frame when no picture is given. Writes
#     out/shot-NN/<name or track>.json: per character, per channel, a value per frame and its keys; the camera's view.
#   video_motion.py '<json: {mode: "clips", track, map: {characters: {<name>: <node>}, fx?: {<name>: {node, k}},
#    camera?: {view0: [cx, cy, zoom], k}}}>'
#     A track as a scene's clips: keys on each character's channels (its rig takes the same channels), on an fx's pop,
#     dx, dy (its px times k), and on the camera's view: view0 frames the shot's first frame in the scene's px (k of
#     them to a video px), and the shot's camera moves it.
#   video_motion.py '<json: {mode: "library", out, name, source, tracks: [<track file>…]}>'
#     The tracks cut into actions, for the motion library: each reliable channel where it moves (a run of frames that
#     change by more than a step, its ends a frame wider, at least a set amount far), its curve as keys from where it
#     starts, its kind by shape (a dip that comes back, a shift to somewhere new, a sway back and forth) and name, and
#     the actions it moves with (the same character's, and the others' as reactions) and how many frames apart; then
#     each kind's template: its typical length and amount and the keys of its most typical occurrence. Writes
#     out/<name>.json.
#   video_motion.py '<json: {mode: "moves", source, moves: [{name, about, track, character, frames: [a, b], only?, skip?,
#    loop?, absolute?}…]}>'
#     A character's moves (src/mg/types.ts Move) cut from its tracks: each a window of frames a..b of one track, every
#     reliable channel that moves in it (or only those named) counted from the window's first frame and fitted into keys;
#     absolute channels keep where they are (a hand on a track laid onto the rig's own picture); a loop ends where it
#     starts, so it repeats seamlessly.
#   video_motion.py '<json: {mode: "compare", a, b}>'
#     Two tracks of one spec (the video's and a replay's), each channel taken relative to its first frame: how far apart
#     they are, as a share of how far the video's moves (100 = the same). Rigid parts are steadied: a frame far off its
#     neighbours set to their median, then smoothed over 5 frames (steady: false in a part keeps it raw).
# A spec, in the shot's first frame's px:
#   {characters: {<name>: {height: <px tall>, head?: {box, pivot}, body?: {box, pivot}, eyes?: {box, kind: "white" | "glow"},
#    mouth?: {box, kind: "dark" | "glow"}, handL? / handR?: {search, color: [h0, h1, s0, s1, v0, v1], hidden?: [x, y]}}},
#    fx?: {<name>: {search, color}}}
#   head/body: a rigid part (the head's channels its own on the body, the body's on the ground), its features tracked inside box (exclude "glow": none on a glowing face) and a similarity fitted: tilt (degrees, + clockwise) and the
#     pivot's move (% of height, + right / down). eyes/mouth: measured with the head held still: how much white of the
#     eyes shows, how much of the mouth is open (dark), or for a glowing face the glow's area and, for a mouth, how round
#     it is (wide smile 0, round "O" 1). hands: a blob of the hand's colour (OpenCV HSV ranges) found in search, its
#     move from where it rests (% of height; rest [x, y] and area name it when it is out of sight there); a blob under
#     minShare (.4) of the hand's size at rest is not the hand;
#     hidden: its offset when it is out of sight. fx: a thing's size (its width
#     over its width at rest) and its move in px.
import glob, json, math, os, subprocess, sys
import cv2
import numpy as np

EASES = {
    'linear': lambda p: p,
    'ein': lambda p: p ** 3,
    'eout': lambda p: 1 - (1 - p) ** 3,
    'eio': lambda p: 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2,
    'expo': lambda p: 1 if p >= 1 else 1 - 2 ** (-10 * p),
    'bout': lambda p: 0 if p <= 0 else 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2,
}
# how near a fitted curve keeps to a channel's values, in its own units
TOL = {'deg': .5, 'pct': .3, 'ratio': .04, 'round': .05, 'scale': .01, 'px': 1.0}


def frames_of(video, out):
    os.makedirs(f'{out}/frames', exist_ok=True)
    if not glob.glob(f'{out}/frames/*.png'):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, f'{out}/frames/%04d.png'], check=True)
    return sorted(glob.glob(f'{out}/frames/*.png'))


def fps_of(video):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip().split('\n')[0].strip(', ')
    a, b = (r.split('/') + ['1'])[:2]
    return float(a) / float(b)


def similarity(a, b, orb, bf, ka=None):
    """The similarity taking picture b onto picture a (features of both, RANSAC): a 2×3 matrix and how many agreed."""
    ga, gb = [cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) if x.ndim == 3 else x for x in (a, b)]
    k0, d0 = ka or orb.detectAndCompute(ga, None)
    k1, d1 = orb.detectAndCompute(gb, None)
    if d0 is None or d1 is None: return np.float32([[1, 0, 0], [0, 1, 0]]), 0
    m = sorted(bf.match(d0, d1), key=lambda x: x.distance)[:800]
    src = np.float32([k0[x.queryIdx].pt for x in m]); dst = np.float32([k1[x.trainIdx].pt for x in m])
    M, inl = cv2.estimateAffinePartial2D(dst, src, method=cv2.RANSAC, ransacReprojThreshold=1.5)
    return (M if M is not None else np.float32([[1, 0, 0], [0, 1, 0]])), int(inl.sum()) if inl is not None else 0


def shots(req):
    out, video = req['out'], req['video']
    fs = frames_of(video, out)
    fps = fps_of(video)
    small = [cv2.cvtColor(cv2.resize(cv2.imread(f), (320, 180)), cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fs]
    d = np.array([np.abs(small[i] - small[i - 1]).mean() for i in range(1, len(small))])
    cuts = [i + 1 for i, v in enumerate(d) if v > max(12, np.median(d) * 6)]
    bounds = [0] + cuts + [len(fs)]
    orb, bf = cv2.ORB_create(4000), cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    info = []
    for n, (a, b) in enumerate(zip(bounds, bounds[1:])):
        sd = f'{out}/shot-{n + 1:02d}'; os.makedirs(sd, exist_ok=True)
        f0 = cv2.imread(fs[a]); ka = orb.detectAndCompute(cv2.cvtColor(f0, cv2.COLOR_BGR2GRAY), None)
        cams, heat, prev = [], np.zeros(f0.shape[:2], np.float32), None
        for i in range(a, b):
            f = cv2.imread(fs[i])
            M, _ = similarity(f0, f, orb, bf, ka) if i > a else (np.float32([[1, 0, 0], [0, 1, 0]]), 0)
            st = cv2.warpAffine(f, M, (f.shape[1], f.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            cv2.imwrite(f'{sd}/{i - a:03d}.png', st)
            g = cv2.cvtColor(st, cv2.COLOR_BGR2GRAY).astype(np.float32)
            if prev is not None: heat += np.abs(g - prev)
            prev = g
            # the camera: frame i is frame 0 scaled by 1/s about the origin and moved; s and t of the map back
            s = float(np.hypot(M[0, 0], M[1, 0]))
            cams.append({'s': round(s, 5), 'deg': round(math.degrees(math.atan2(M[1, 0], M[0, 0])), 3), 'tx': round(float(M[0, 2]), 2), 'ty': round(float(M[1, 2]), 2)})
        grid(f0, f'{sd}/grid.jpg')
        heat = cv2.GaussianBlur(heat, (0, 0), 6); heat = np.clip(heat / (np.percentile(heat, 99.7) + 1e-3), 0, 1)
        col = cv2.applyColorMap((heat * 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
        cv2.imwrite(f'{sd}/heat.jpg', (f0 * (1 - .55 * heat[..., None]) + col * .55 * heat[..., None]).astype(np.uint8))
        info.append({'shot': n + 1, 'frames': [a, b - 1], 'seconds': round((b - a) / fps, 3), 'camera': cams})
    data = {'video': os.path.abspath(video), 'fps': fps, 'size': list(cv2.imread(fs[0]).shape[1::-1]), 'cuts': cuts, 'shots': info}
    json.dump(data, open(f'{out}/shots.json', 'w'), indent=1)
    return {'fps': fps, 'frames': len(fs), 'shots': [{'shot': s['shot'], 'frames': s['frames'], 'zoom': round(1 / s['camera'][-1]['s'], 4)} for s in info]}


def grid(img, path):
    v = img.copy(); h, w = v.shape[:2]
    for x in range(0, w, 50):
        cv2.line(v, (x, 0), (x, h), (255, 255, 255) if x % 100 == 0 else (170, 170, 170), 1)
        if x % 100 == 0: cv2.putText(v, str(x), (x + 2, 13), cv2.FONT_HERSHEY_SIMPLEX, .4, (0, 0, 0), 1, cv2.LINE_AA)
    for y in range(0, h, 50):
        cv2.line(v, (0, y), (w, y), (255, 255, 255) if y % 100 == 0 else (170, 170, 170), 1)
        if y % 100 == 0: cv2.putText(v, str(y), (2, y - 2), cv2.FONT_HERSHEY_SIMPLEX, .4, (0, 0, 0), 1, cv2.LINE_AA)
    cv2.imwrite(path, v)


# ---- tracking ----

def part_match(ref, f0, box, mask):
    """The similarity taking a part in ref onto the same part in f0, by features matched inside its box (ref's) and
    round it (f0's, where it may have moved), RANSAC; None when too few agree."""
    x0, y0, x1, y1 = box; pad = 60
    orb = cv2.ORB_create(1500, fastThreshold=8)
    g0, g1 = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY), cv2.cvtColor(f0, cv2.COLOR_BGR2GRAY)
    m1 = np.zeros_like(g1); m1[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad] = 255
    k0, d0 = orb.detectAndCompute(g0, mask); k1, d1 = orb.detectAndCompute(g1, m1)
    if d0 is None or d1 is None or len(k0) < 8 or len(k1) < 8: return None
    ms = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d0, d1)
    if len(ms) < 8: return None
    src = np.float32([k0[x.queryIdx].pt for x in ms]); dst = np.float32([k1[x.trainIdx].pt for x in ms])
    M, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=2.0)
    return M if M is not None and inl is not None and inl.sum() >= 8 else None


def rigid(frames, ref, box, pivot, exclude=None, refine=True):
    """A rigid part's similarity from ref to each frame: ref onto the first frame once, by features matched in the part
    (part_match), then the part tracked through the shot from its first frame (features inside it, frame to frame,
    checked backwards, RANSAC), the two composed: so the picture's offset is one constant and the motion is the
    shot's own. Per frame its tilt in degrees and its pivot's move in px."""
    x0, y0, x1, y1 = box
    G = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    m = np.zeros_like(G[0]); m[y0:y1, x0:x1] = 255
    if exclude == 'glow':
        # a glowing face changes on its own: its features would pull the fit, so none are taken there
        m[cv2.dilate(in_range(cv2.cvtColor(frames[0], cv2.COLOR_BGR2HSV), GLOW).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = 0
    first = np.float32([[1, 0, 0], [0, 1, 0]]) if ref is frames[0] else part_match(ref, frames[0], box, m)
    if first is None:
        # too few features agree: follow the part from ref to the first frame instead
        gr = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY); q0 = cv2.goodFeaturesToTrack(gr, 400, .01, 5, mask=m)
        q1, st, _ = cv2.calcOpticalFlowPyrLK(gr, G[0], q0, None, winSize=(31, 31), maxLevel=5)
        ok = st.ravel() == 1
        first = cv2.estimateAffinePartial2D(q0[ok], q1[ok], method=cv2.RANSAC, ransacReprojThreshold=2.0)[0] if ok.sum() >= 4 else None
        if first is None: first = np.float32([[1, 0, 0], [0, 1, 0]])
    p0 = cv2.goodFeaturesToTrack(G[0], 400, .01, 5, mask=m)
    Gf = [g.astype(np.float32) for g in G]
    pts, start, out, Ms = p0, p0, [], []
    I3 = lambda M: np.vstack([M, [0, 0, 1]])
    for i in range(len(G)):
        if i:
            nxt, st, _ = cv2.calcOpticalFlowPyrLK(G[i - 1], G[i], pts, None, winSize=(21, 21), maxLevel=4)
            back, st2, _ = cv2.calcOpticalFlowPyrLK(G[i], G[i - 1], nxt, None, winSize=(21, 21), maxLevel=4)
            ok = (st.ravel() == 1) & (st2.ravel() == 1) & (np.linalg.norm(back - pts, axis=2).ravel() < 1.2)
            pts, start = nxt[ok], start[ok]
            within, _ = cv2.estimateAffinePartial2D(start, pts, method=cv2.RANSAC, ransacReprojThreshold=1.5) if len(pts) >= 4 else (None, None)
            if within is None: within = prev
        else:
            within = np.float32([[1, 0, 0], [0, 1, 0]])
        prev = within
        if i and refine:
            # every pixel of the part against the first frame (ECC on its edges, starting from the features' fit): a
            # flat-coloured part with few corners, or one a passing hand covers in part, keeps its fit
            try:
                # (ECC's warp takes the first frame's px to frame i's, as within does)
                _, W = cv2.findTransformECC(Gf[0], Gf[i], within.astype(np.float32).copy(), cv2.MOTION_EUCLIDEAN, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 60, 1e-5), m, 5)
                within = W.astype(np.float32)
            except cv2.error:
                pass
        M = (I3(within) @ I3(first))[:2].astype(np.float32)
        Ms.append(M)
        px, py = pivot
        out.append({'deg': math.degrees(math.atan2(M[1, 0], M[0, 0])), 'dx': M[0, 0] * px + M[0, 1] * py + M[0, 2] - px, 'dy': M[1, 0] * px + M[1, 1] * py + M[1, 2] - py, 'n': int(len(pts))})
    return out, Ms


def steady(Ms):
    """A rigid part's similarities with their glitches taken out: each of angle, scale and shift, a frame far from its
    neighbours' median (over 3 of their median deviations) set to that median, then smoothed over 5 frames (a
    quadratic fitted round each, so eases and turns keep their shape)."""
    if len(Ms) < 5: return Ms
    P = np.array([[math.atan2(M[1, 0], M[0, 0]), math.log(math.hypot(M[0, 0], M[1, 0])), M[0, 2], M[1, 2]] for M in Ms])
    n = len(P)
    for j in range(4):
        v = P[:, j].copy()
        for i in range(n):
            w = v[max(0, i - 2):i + 3]; med = np.median(w); mad = np.median(np.abs(w - med)) + 1e-9
            if abs(v[i] - med) > 3 * 1.4826 * mad and abs(v[i] - med) > [.004, .002, .6, .6][j]: P[i, j] = med
        q = P[:, j].copy()
        for i in range(n):
            a, b = max(0, i - 2), min(n, i + 3); x = np.arange(a, b) - i
            P[i, j] = np.polyval(np.polyfit(x, q[a:b], min(2, b - a - 1)), 0)
    return [np.float32([[math.exp(sc) * math.cos(a), -math.exp(sc) * math.sin(a), tx], [math.exp(sc) * math.sin(a), math.exp(sc) * math.cos(a), ty]]) for a, sc, tx, ty in P]


def in_range(hsv, c):
    h0, h1, s0, s1, v0, v1 = c
    hh = hsv[..., 0]
    hue = (hh >= h0) & (hh <= h1) if h0 <= h1 else (hh >= h0) | (hh <= h1)
    return hue & (hsv[..., 1] >= s0) & (hsv[..., 1] <= s1) & (hsv[..., 2] >= v0) & (hsv[..., 2] <= v1)


def blob(img, box, color, min_area=60):
    x0, y0, x1, y1 = box
    m = in_range(cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV), color).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    if n < 2: return None
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    if st[k, cv2.CC_STAT_AREA] < min_area: return None
    x, y, w, h, a = st[k]
    return {'x': float(cen[k][0] + x0), 'y': float(cen[k][1] + y0), 'w': int(w), 'h': int(h), 'area': int(a)}


WHITE = (0, 179, 0, 45, 205, 255)
GLOW = (18, 42, 80, 255, 165, 255)
DARK_MOUTH = (165, 5, 90, 255, 55, 135)
TONGUE = (160, 4, 60, 175, 150, 255)


def face_value(img, box, kind):
    x0, y0, x1, y1 = box
    hsv = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    if kind == 'white': return float(in_range(hsv, WHITE).sum())
    if kind == 'dark':
        # only what lies inside the box: hair or a shadow running in from its edge is not the mouth
        m = (in_range(hsv, DARK_MOUTH) | in_range(hsv, TONGUE)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
        h, w = m.shape
        inner = [k for k in range(1, n) if st[k, 0] > 0 and st[k, 1] > 0 and st[k, 0] + st[k, 2] < w and st[k, 1] + st[k, 3] < h]
        return float(sum(st[k, cv2.CC_STAT_AREA] for k in inner))
    if kind == 'glow': return float(in_range(hsv, GLOW).sum())
    raise ValueError(kind)


def glow_aspect(img, box):
    b = blob(img, box, GLOW, 8)
    return None if b is None else b['w'] / max(1, b['h'])


def fill(vals):
    """Gaps (None) filled from their neighbours, straight across."""
    v = np.array([np.nan if x is None else x for x in vals], float)
    if np.isnan(v).all(): return [0.0] * len(v)
    idx = np.arange(len(v)); ok = ~np.isnan(v)
    return list(np.interp(idx, idx[ok], v[ok]))


def fit_keys(vals, tol):
    """Keys [[fraction, value, ease], …] through a channel's values, a frame apart, as few as keep within tol of every
    value: the frames where it turns (Ramer–Douglas–Peucker on time and value), each stretch eased by whichever of the
    engine's eases fits it best; more keys added at the worst frame until all are near. The tolerance shrinks to 2% of
    how far the channel moves, so a small move is kept as closely as a big one."""
    v = np.array(vals, float); n = len(v)
    if n < 2: return [[0, round(float(v[0]), 3)]]
    t = np.linspace(0, 1, n)
    if np.ptp(v) <= tol * .25: return [[0, round(float(v.mean()), 3)], [1, round(float(v.mean()), 3)]]
    tol = min(tol, max(np.ptp(v) * .02, tol * .1))

    def rdp(a, b, out):
        if b - a < 2: return
        line = v[a] + (v[b] - v[a]) * (t[a + 1:b] - t[a]) / (t[b] - t[a])
        k = int(np.argmax(np.abs(v[a + 1:b] - line))) + a + 1
        if abs(v[k] - line[k - a - 1]) > tol:
            rdp(a, k, out); out.append(k); rdp(k, b, out)
    keys = [0]; rdp(0, n - 1, keys); keys.append(n - 1); keys = sorted(set(keys))

    def curve(keys):
        eases, model = [], np.zeros(n)
        model[keys[0]] = v[keys[0]]
        for a, b in zip(keys, keys[1:]):
            seg = np.arange(a, b + 1); p = (seg - a) / (b - a)
            best = min(EASES, key=lambda e: float(((v[a] + (v[b] - v[a]) * np.vectorize(EASES[e])(p) - v[seg]) ** 2).sum()))
            eases.append(best); model[seg] = v[a] + (v[b] - v[a]) * np.vectorize(EASES[best])(p)
        return eases, model
    for _ in range(n):
        eases, model = curve(keys)
        err = np.abs(model - v)
        if err.max() <= tol: break
        keys = sorted(set(keys + [int(np.argmax(err))]))
    out = [[0.0, round(float(v[keys[0]]), 3)]]
    for k, e in zip(keys[1:], eases):
        out.append([round(float(t[k]), 4), round(float(v[k]), 3)] + ([e] if e != 'linear' else []))
    return out


# how far a part can plausibly move within one shot (degrees, % of height): past it a fit has followed something else
LIMIT = {'bodyTilt': 10, 'bodyX': 8, 'bodyBob': 8, 'headTilt': 20, 'headX': 8, 'headBob': 8}


def doubt(k, v, raw):
    """Why a channel's values are not to be trusted, or None: a part tracked on too few features, moved further than a
    body can within a shot, or jittering (frame to frame it jumps more than it moves overall)."""
    part = 'head' if k.startswith('head') else 'body' if k.startswith('body') else None
    if part and part in raw and min(raw[part]['features']) < 12: return f'{part} tracked on {min(raw[part]["features"])} features'
    if k in LIMIT and max(abs(x) for x in v) > LIMIT[k]: return f'moves {max(abs(x) for x in v):.1f} (over {LIMIT[k]})'
    d2 = np.abs(np.diff(np.array(v, float), 2))
    if k in LIMIT and len(d2) and np.median(d2) > max(.25, .2 * np.ptp(v)): return 'jitters'
    return None


def track(req):
    out, shot, spec = req['out'], int(req['shot']), req['spec']
    sd = f'{out}/shot-{shot:02d}'
    shots_info = json.load(open(f'{out}/shots.json'))
    si = shots_info['shots'][shot - 1]
    frames = [cv2.imread(f) for f in sorted(glob.glob(f'{sd}/[0-9][0-9][0-9].png'))]
    f0 = frames[0]; H, W = f0.shape[:2]
    orb, bf = cv2.ORB_create(5000), cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    # the rest pose: the characters' picture laid onto the first frame (or the first frame itself)
    reg = None
    if req.get('picture'):
        pic = cv2.imread(req['picture'])
        k = W / pic.shape[1]; pic = cv2.resize(pic, (W, round(pic.shape[0] * k)), interpolation=cv2.INTER_AREA)
        M, agreed = similarity(f0, pic, orb, bf)
        ref = cv2.warpAffine(pic, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        sp = float(np.hypot(M[0, 0], M[1, 0])) * k
        reg = {'scale': round(sp, 5), 'tx': round(float(M[0, 2]), 2), 'ty': round(float(M[1, 2]), 2), 'deg': round(math.degrees(math.atan2(M[1, 0], M[0, 0])), 3), 'agreed': agreed}
        cv2.imwrite(f'{sd}/rest.png', ref)
    else:
        ref = f0
    n = len(frames)
    result = {'shot': shot, 'fps': shots_info['fps'], 'frames': n, 'length': round((n - 1) / shots_info['fps'], 4), 'registration': reg, 'characters': {}, 'fx': {}}
    for name, c in spec.get('characters', {}).items():
        hpx = float(c['height']); ch, raw = {}, {}
        head_M = body_M = None
        I3 = lambda M: np.vstack([M, [0, 0, 1]])
        # the body on the ground, then the head on the body (a rig hangs the head from the body: its tilt and its
        # pivot's move are the head's own, the body's taken out)
        for part in ('body', 'head'):
            if part not in c: continue
            tr, Ms = rigid(frames, ref, c[part]['box'], c[part]['pivot'], c[part].get('exclude'), c[part].get('refine', True))
            raw[part] = {'features': [x['n'] for x in tr]}
            if c[part].get('steady', True): Ms = steady(Ms)
            if part == 'body': body_M = Ms
            else: head_M = Ms
            own = Ms if part == 'body' or body_M is None else [(np.linalg.inv(I3(B)) @ I3(M))[:2] for B, M in zip(body_M, Ms)]
            px, py = c[part]['pivot']
            ch[f'{part}Tilt'] = ([math.degrees(math.atan2(M[1, 0], M[0, 0])) for M in own], 'deg')
            ch[f'{part}X'] = ([(M[0, 0] * px + M[0, 1] * py + M[0, 2] - px) / hpx * 100 for M in own], 'pct')
            ch[f'{part}Bob'] = ([(M[1, 0] * px + M[1, 1] * py + M[1, 2] - py) / hpx * 100 for M in own], 'pct')
        # the face, measured with the head held where it rests
        held = [cv2.warpAffine(f, cv2.invertAffineTransform(Mh), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for f, Mh in zip(frames, head_M)] if head_M else frames
        # eyes and mouths against the rest picture's, or with no picture against their widest in the shot (a mouth shut
        # in the first frame would make every other frame's share meaningless)
        norm = lambda vals, r: [v / max(1.0, r if req.get('picture') else max(vals)) for v in vals]
        if 'eyes' in c:
            e = c['eyes']; vals = [face_value(f, e['box'], e['kind']) for f in held]
            ch['eyesOpen'] = (norm(vals, face_value(ref, e['box'], e['kind'])), 'ratio')
        if 'mouth' in c:
            mth = c['mouth']
            if mth['kind'] == 'glow':
                a0 = glow_aspect(ref, mth['box']) or 2.3
                asp = fill([glow_aspect(f, mth['box']) for f in held])
                # (wider than at rest, a grin, is below 0)
                ch['mouthRound'] = ([min(1, max(-1, (a0 - a) / max(.3, a0 - 1))) for a in asp], 'round')
                raw['mouthAspect'] = [round(a, 2) for a in asp]
            else:
                vals = [face_value(f, mth['box'], 'dark') for f in held]
                ch['mouthOpen'] = (norm(vals, face_value(ref, mth['box'], 'dark')), 'ratio')
        for side in ('handL', 'handR'):
            if side not in c: continue
            hs = c[side]; rest = blob(ref, hs['search'], hs['color']) if not hs.get('rest') else {'x': hs['rest'][0], 'y': hs['rest'][1], 'area': hs.get('area', 0)}
            if rest is None: raise SystemExit(json.dumps({'error': f'{name}.{side}: no hand of that colour where it rests'}))
            # a hand only partly in sight (or something else of its colour, a joint) is under minShare of its size at rest
            least = rest.get('area', 0) * hs.get('minShare', .4)
            got = [(lambda g: g if g and g['area'] >= least else None)(blob(f, hs['search'], hs['color'])) for f in frames]
            hid = hs.get('hidden')
            # where the hand is on the body (the body's own move taken out), from where it rests
            on_body = lambda g, i: (g['x'], g['y']) if body_M is None else tuple(cv2.invertAffineTransform(body_M[i]) @ np.array([g['x'], g['y'], 1.0]))
            xs = [None if g is None else (on_body(g, i)[0] - rest['x']) / hpx * 100 for i, g in enumerate(got)]
            ys = [None if g is None else (on_body(g, i)[1] - rest['y']) / hpx * 100 for i, g in enumerate(got)]
            if hid is not None:
                xs = [hid[0] if x is None else x for x in xs]; ys = [hid[1] if y is None else y for y in ys]
            ch[f'{side}X'] = (fill(xs), 'pct'); ch[f'{side}Y'] = (fill(ys), 'pct')
            raw[side] = {'seen': [g is not None for g in got]}
        result['characters'][name] = {'height': hpx, 'channels': {k: {'unit': u, 'values': [round(float(x), 3) for x in v], 'keys': fit_keys(v, TOL[u]), **({'unreliable': why} if (why := doubt(k, v, raw)) else {})} for k, (v, u) in ch.items()}, 'raw': raw}
    for name, fx in spec.get('fx', {}).items():
        rest = blob(ref, fx['search'], fx['color'], 150)
        got = [blob(f, fx['search'], fx['color'], 150) for f in frames]
        w0 = rest['w'] if rest else max(g['w'] for g in got if g)
        x0, y0 = (rest['x'], rest['y']) if rest else (got[-1]['x'], got[-1]['y'])
        sc = [0.0 if g is None else g['w'] / w0 for g in got]
        dx = fill([None if g is None else g['x'] - x0 for g in got]); dy = fill([None if g is None else g['y'] - y0 for g in got])
        result['fx'][name] = {'channels': {'scale': {'unit': 'scale', 'values': [round(v, 3) for v in sc], 'keys': fit_keys(sc, TOL['scale'])},
                                           'dx': {'unit': 'px', 'values': [round(v, 1) for v in dx], 'keys': fit_keys(dx, TOL['px'])},
                                           'dy': {'unit': 'px', 'values': [round(v, 1) for v in dy], 'keys': fit_keys(dy, TOL['px'])}}}
    cams = si['camera']
    result['camera'] = {'s': [c['s'] for c in cams], 'tx': [c['tx'] for c in cams], 'ty': [c['ty'] for c in cams],
                        'keys': {'zoom': fit_keys([1 / c['s'] for c in cams], .002)}}
    json.dump(result, open(f"{sd}/{req.get('name', 'track')}.json", 'w'), indent=1)
    return {name: {k: {'range': [round(min(v['values']), 2), round(max(v['values']), 2)], 'keys': len(v['keys'])} for k, v in c['channels'].items()} for name, c in result['characters'].items()} | {'fx': {k: len(v['channels']['scale']['keys']) for k, v in result['fx'].items()}, 'registration': reg}


def compare(req):
    A, B = json.load(open(req['a'])), json.load(open(req['b']))
    out = {}
    for name, ca in A['characters'].items():
        cb = B['characters'].get(name)
        if not cb: continue
        for k, va in ca['channels'].items():
            if k not in cb['channels']: continue
            a = np.array(va['values']); b = np.array(cb['channels'][k]['values'])[:len(a)]
            a, b = a - a[0], b - b[0]
            span = max(np.ptp(a), TOL[va['unit']] * 4)
            out[f'{name}.{k}'] = {'match': round(float(100 * (1 - np.abs(a - b).mean() / span)), 1), 'span': round(float(np.ptp(a)), 2), 'unit': va['unit']}
    return out


def clips(req):
    T = json.load(open(req['track'])); m = req['map']; L = T['length']; out = []
    clip = lambda node, ch, keys: {'id': f'{node}-{ch}', 'target': node, 'verb': 'keys', 'channel': ch, 'start': {'at': 0}, 'length': L, 'keys': keys, 'by': 'hand'}
    for name, node in m.get('characters', {}).items():
        for ch, v in T['characters'][name]['channels'].items():
            out.append(clip(node, ch, v['keys']))
    for name, f in m.get('fx', {}).items():
        chs = T['fx'][name]['channels']
        out.append(clip(f['node'], 'pop', chs['scale']['keys']))
        for k in ('dx', 'dy'):
            out.append(clip(f['node'], k, [[q[0], round(q[1] * f.get('k', 1), 2)] + q[2:] for q in chs[k]['keys']]))
    cam = m.get('camera')
    if cam:
        (cx0, cy0, z0), k, C = cam['view0'], cam.get('k', 1), (800, 450)
        n, cs = T['frames'], T['camera']
        def view(f):
            i = min(n - 1, round(f * (n - 1))); s = cs['s'][i]; tx, ty = cs['tx'][i] * k, cs['ty'][i] * k
            return [round(cx0 + (tx + C[0] * (s - 1)) / z0, 2), round(cy0 + (ty + C[1] * (s - 1)) / z0, 2), round(z0 / s, 5)]
        out.append({'id': 'camera-view', 'target': 'camera', 'verb': 'keys', 'channel': 'view', 'start': {'at': 0}, 'length': L,
                    'keys': [[q[0], view(q[0])] + q[2:] for q in cs['keys']['zoom']], 'by': 'hand'})
    return {'length': L, 'clips': out}


# a channel's frame-to-frame step that counts as moving, and the least an action moves, by unit
STEP = {'deg': .3, 'pct': .15, 'ratio': .035, 'round': .08}
LEAST = {'deg': 1.2, 'pct': .6, 'ratio': .15, 'round': .3}
NAMES = {
    ('headTilt', 'dip'): 'head tilt and back', ('headTilt', 'shift'): 'head tilt', ('headTilt', 'sway'): 'head wobble',
    ('headBob', 'dip'): 'nod', ('headBob', 'shift'): 'head lift or drop', ('headBob', 'sway'): 'nodding',
    ('headX', 'dip'): 'head lean and back', ('headX', 'shift'): 'head lean', ('headX', 'sway'): 'head sway',
    ('bodyTilt', 'dip'): 'body rock', ('bodyTilt', 'shift'): 'body lean', ('bodyTilt', 'sway'): 'body sway',
    ('bodyBob', 'dip'): 'bounce', ('bodyBob', 'shift'): 'rise or sink', ('bodyBob', 'sway'): 'bouncing',
    ('bodyX', 'dip'): 'shuffle and back', ('bodyX', 'shift'): 'shuffle', ('bodyX', 'sway'): 'sway side to side',
    ('eyesOpen', 'dip'): 'blink', ('eyesOpen', 'shift'): 'eyes open or close', ('eyesOpen', 'sway'): 'blinking',
    ('mouthOpen', 'dip'): 'mouth close and open', ('mouthOpen', 'shift'): 'mouth open or close', ('mouthOpen', 'sway'): 'talk',
    ('mouthRound', 'dip'): 'mouth O and back', ('mouthRound', 'shift'): 'mouth to O or smile', ('mouthRound', 'sway'): 'talk',
    ('handX', 'dip'): 'hand out and back', ('handX', 'shift'): 'hand across', ('handX', 'sway'): 'wave',
    ('handY', 'dip'): 'hand up and down', ('handY', 'shift'): 'hand raise or drop', ('handY', 'sway'): 'hand bob',
}


def library(req):
    actions, shots = [], []
    for tf in req['tracks']:
        T = json.load(open(tf)); fps = T['fps']; shot = T['shot']; shots.append({'shot': shot, 'length': T['length'], 'characters': list(T['characters'])})
        for name, c in T['characters'].items():
            for k, v in c['channels'].items():
                if v.get('unreliable'): continue
                vals = np.array(v['values'], float); u = v['unit']; n = len(vals)
                # a hidden hand's stand-in value is not a move
                moving = np.abs(np.diff(vals)) > STEP[u]
                runs, i = [], 0
                while i < n - 1:
                    if moving[i]:
                        j = i
                        while j + 1 < n - 1 and (moving[j + 1] or (j + 2 < n - 1 and moving[j + 2]) or (j + 3 < n - 1 and moving[j + 3])): j += 1
                        runs.append((max(0, i - 1), min(n - 1, j + 2))); i = j + 1
                    else: i += 1
                for a, b in runs:
                    seg = vals[a:b + 1]
                    if b - a < 2 or np.ptp(seg) < LEAST[u]: continue
                    rel = seg - seg[0]; amp = float(np.ptp(seg)); net = float(seg[-1] - seg[0])
                    turns = int(np.sum(np.diff(np.sign(np.diff(seg)[np.abs(np.diff(seg)) > STEP[u] * .5])) != 0)) if len(seg) > 2 else 0
                    kind = 'sway' if turns >= 2 else 'dip' if abs(net) < .35 * amp else 'shift'
                    fam = 'handX' if k in ('handLX', 'handRX') else 'handY' if k in ('handLY', 'handRY') else k
                    label = NAMES.get((fam, kind), f'{k} {kind}')
                    if fam == 'eyesOpen' and kind == 'dip' and (b - a) / fps > .3: label = 'eyes shut a while (laugh, squint)'
                    if fam == 'handY' and net < -.5 * amp: label = 'hand raise into a wave' if turns >= 2 else 'hand raise'
                    elif fam == 'handY' and kind == 'shift': label = 'hand drop'
                    talk = fam in ('mouthOpen', 'mouthRound') and kind == 'sway'
                    if talk: label = 'talk'
                    actions.append({**({'syllables': turns // 2 + 1, 'rate': round((turns // 2 + 1) / max((b - a) / fps, 1e-3), 1)} if talk else {}),'id': f's{shot:02d}-{name}-{k}-{a}', 'character': name, 'shot': shot, 'start': round(a / fps, 3), 'length': round((b - a) / fps, 3),
                                    'frames': [a, b], 'channel': k, 'unit': u, 'kind': kind, 'name': label, 'amount': round(amp, 2), 'net': round(net, 2),
                                    'turns': turns, 'keys': fit_keys(list(rel), TOL[u])})
    # what moves together: overlapping actions of the same character (with) and of the others (reactions), frames apart
    for x in actions:
        x['with'], x['reactions'] = [], []
        for y in actions:
            if y is x or y['shot'] != x['shot']: continue
            ov = min(x['frames'][1], y['frames'][1]) - max(x['frames'][0], y['frames'][0])
            if ov < 1: continue
            entry = {'id': y['id'], 'name': y['name'], 'after': y['frames'][0] - x['frames'][0]}
            (x['with'] if y['character'] == x['character'] else x['reactions']).append(entry)
    # each kind's template: typical length and amount, and the keys of its most typical occurrence
    groups = {}
    for x in actions:
        fam = 'handX' if x['channel'] in ('handLX', 'handRX') else 'handY' if x['channel'] in ('handLY', 'handRY') else x['channel']
        groups.setdefault((fam, x['name']), []).append(x)
    templates = []
    for (fam, label), xs in sorted(groups.items(), key=lambda g: -len(g[1])):
        L = float(np.median([x['length'] for x in xs])); A = float(np.median([x['amount'] for x in xs]))
        # the most typical occurrence: near the median length and amount, and smooth (a jittery track needs many keys)
        typical = min(xs, key=lambda x: abs(x['length'] - L) / max(L, 1e-3) + abs(x['amount'] - A) / max(A, 1e-3) + .05 * len(x['keys']))
        templates.append({**({'rate': float(np.median([x['rate'] for x in xs]))} if label == 'talk' else {}), 'name': label, 'channel': fam, 'unit': xs[0]['unit'], 'count': len(xs), 'length': round(L, 3), 'lengths': [round(min(x['length'] for x in xs), 3), round(max(x['length'] for x in xs), 3)],
                          'amount': round(A, 2), 'amounts': [round(min(x['amount'] for x in xs), 2), round(max(x['amount'] for x in xs), 2)], 'keys': typical['keys'], 'from': typical['id'],
                          'characters': sorted({x['character'] for x in xs})})
    data = {'source': req.get('source'), 'channels': 'library/motions/channels.json', 'shots': shots, 'templates': templates, 'actions': actions}
    json.dump(data, open(f"{req['out']}/{req['name']}.json", 'w'), indent=1)
    return {'actions': len(actions), 'templates': [(t['name'] + (f" on {t['channel']}" if t['name'] == 'talk' else ''), t['count'], t['length'], t['amount'], t['unit']) for t in templates]}


def moves(req):
    out = {}
    for m in req['moves']:
        T = json.load(open(m['track'])); c = T['characters'][m['character']]; fps = T['fps']; a, b = m['frames']
        absolute, keys = set(m.get('absolute', [])), {}
        for k, v in c['channels'].items():
            if v.get('unreliable') or k in m.get('skip', []) or (m.get('only') and k not in m['only']): continue
            seg = np.array(v['values'][a:b + 1], float); u = v['unit']
            if np.ptp(seg) < LEAST.get(u, 0) * .5: continue
            rel = seg if k in absolute else seg - seg[0]
            if m.get('loop'): rel = rel - (rel[-1] - rel[0]) * np.linspace(0, 1, len(rel))
            keys[k] = fit_keys(list(rel), TOL[u])
        out[m['name']] = {'about': m['about'], 'length': round((b - a) / fps, 3), 'keys': keys, **({'loop': True} if m.get('loop') else {}),
                          **({'absolute': sorted(absolute & set(keys))} if absolute & set(keys) else {}), 'from': f"{req.get('source', 'a video')}, shot {T['shot']}, frames {a}-{b}"}
    return {'moves': out}


def main():
    req = json.loads(sys.argv[1])
    got = {'shots': shots, 'track': track, 'clips': clips, 'compare': compare, 'library': library, 'moves': moves}[req.get('mode', 'shots')](req)
    print(json.dumps(got))


if __name__ == '__main__':
    main()
