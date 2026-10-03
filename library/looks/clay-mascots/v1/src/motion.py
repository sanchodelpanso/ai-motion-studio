"""Motion: toy energy. Things pop in with a springy overshoot and land with a soft clay squash; groups ripple a
little slower than default; the orthographic camera only drifts and eases, shakes are rare and small."""
style(motion={
    "pop": 10,            # frames for an entrance pop
    "overshoot": 1.14,    # springy toy overshoot
    "unpop": 7,           # frames for an exit
    "land": 9,            # frames a landing squash takes to settle
    "squash": 0.8,        # soft clay squash on landing
    "move": "BACK",       # snap moves overshoot a hair and settle
    "stagger": 4,         # frames between items of a staggered group
    "camera": "BEZIER",   # interpolation of camera keys
    "shake": 0.025,       # small, rare camera shake
})
