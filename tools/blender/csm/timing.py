# Time as frames of this file. When the file opens, the storyboard sets every shot's first frame and length
# and its named moments: its beats, sound effects and on-screen type, already as frames of this timeline.
# Key to those moments rather than to numbers, so a re-timed storyboard re-times the shot when it is rebuilt.

FPS = 30
SHOT_LIST = []


class Shot:
    """One shot of the file: shot(3) or shot("direct-access"). sh.start and sh.end are its first and last
    frames; sh.t(2.5) is 2.5 s into it; sh.beat(2), sh.sfx("tick", 3) and sh.typed(1) are its named moments;
    sh.coll is its collection and sh.label its marker's name ("03 direct-access")."""

    def __init__(self, d):
        self.n = int(d.get("n", 1))
        self.id = d.get("id") or ""
        self.title = d.get("title") or ""
        self.start = int(d.get("start", 1))
        self.frames = int(d.get("frames", 1))
        self.end = self.start + self.frames - 1
        self.sequence = bool(d.get("sequence"))
        cues = d.get("cues") or {}
        self._beats = [tuple(x) for x in cues.get("beats", [])]
        self._sfx = [tuple(x) for x in cues.get("sfx", [])]
        self._type = [tuple(x) for x in cues.get("type", [])]

    @property
    def label(self):
        return "%02d %s" % (self.n, self.id) if self.sequence else (self.id or "Shot")

    @property
    def coll(self):
        return coll(self.label)

    @property
    def cam(self):
        """The camera the shot cuts to (bound to its marker), or the scene's: in a sequence, scene.camera may be none."""
        scene = bpy.context.scene
        marker = scene.timeline_markers.get(self.label)
        return marker.camera if marker is not None and marker.camera is not None else scene.camera

    def t(self, seconds):
        """The frame `seconds` into the shot, kept inside it."""
        return self.start + min(self.frames - 1, max(0, round(seconds * FPS)))

    def _pick(self, items, k, what):
        if not 1 <= k <= len(items):
            listed = "; ".join("%d: %s @%d" % (i + 1, text, f) for i, (f, text) in enumerate(items)) or "none"
            raise IndexError("Shot %s has no %s %d. It has: %s" % (self.label, what, k, listed))
        return items[k - 1][0]

    def beat(self, k):
        """The frame beat k (from 1) of the storyboard starts on."""
        return self._pick(self._beats, k, "beat")

    def sfx(self, name, k=1):
        """The frame of the k-th sound effect whose name has `name` in it: sh.sfx("tick", 2)."""
        hits = [x for x in self._sfx if name.lower() in x[1].lower()]
        return self._pick(hits, k, 'sound "%s"' % name)

    def typed(self, k=1):
        """The frame the k-th on-screen type of the storyboard appears on."""
        return self._pick(self._type, k, "on-screen type")

    def cues(self):
        """Every named moment of the shot, as text."""
        rows = [("beat %d" % (i + 1), f, t) for i, (f, t) in enumerate(self._beats)]
        rows += [("sfx", f, t) for f, t in self._sfx] + [("type %d" % (i + 1), f, t) for i, (f, t) in enumerate(self._type)]
        return "\n".join("%5d  %-8s %s" % (f, kind, t) for kind, f, t in sorted(rows, key=lambda r: r[1]))

    def __repr__(self):
        return "Shot(%s, frames %d-%d)" % (self.label, self.start, self.end)


def shot(key=None):
    """A shot by its number, id or marker name; with nothing, the only shot of a single-shot file."""
    if key is None and len(SHOT_LIST) == 1:
        return SHOT_LIST[0]
    for s in SHOT_LIST:
        if key in (s.n, s.id, s.label):
            return s
    raise KeyError("No shot %r. Shots: %s" % (key, ", ".join(s.label for s in SHOT_LIST) or "none"))


def at(start, seconds):
    """The frame `seconds` after frame `start`."""
    return start + round(seconds * FPS)


def _configure(setup):
    """Called by the bridge when the file opens, with the storyboard's shot map."""
    global FPS, SHOT_LIST
    FPS = bpy.context.scene.render.fps
    shots = setup.get("shots") or []
    if shots and not setup.get("still"):
        SHOT_LIST = [Shot({**s, "sequence": True}) for s in shots]
    else:
        scene = bpy.context.scene
        SHOT_LIST = [Shot({"n": 1, "id": setup.get("name") or "", "title": setup.get("name") or "", "start": scene.frame_start,
                           "frames": scene.frame_end - scene.frame_start + 1, "cues": setup.get("cues")})]
