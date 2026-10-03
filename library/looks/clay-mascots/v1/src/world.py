"""Each application stands alone at its station, 30 m apart on X: no floor or set carries between them. What the
stations share is only the kind of ground: each has its own seamless clay cyclorama (26 m wide, floor from 24 m
in front to a soft cove 6 m behind the station, wall 11 m high), so a front-on orthographic camera of scale up
to ~12 sees floor, a soft curved horizon and backdrop, and a top-down or isometric one sees only warm floor.
Build each set around its station's (x, y, 0), standing on Z = 0, with the camera looking toward +Y.
"""
shared = coll("Shared")
STATIONS = {
    1: (0.0, 0.0, 0.0),  # guessing-the-next-word
    2: (30.0, 0.0, 0.0),  # the-agent-picks-a-tool
    3: (60.0, 0.0, 0.0),  # close-words-sit-together
    4: (90.0, 0.0, 0.0),  # look-it-up-then-answer
    5: (120.0, 0.0, 0.0),  # models-come-in-shapes
}
for n, at in STATIONS.items():
    empty("%02d station" % n, shared, loc=at)
    cyclorama("%02d cyclorama" % n, shared, at)
