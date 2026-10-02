"""Motion: how things move. TEMPLATE with the library's values: change what the look's energy needs, and leave
out what keeps the default."""
style(motion={
    "pop": 8,             # frames for an entrance pop
    "overshoot": 1.1,     # how far a pop overshoots (1.0 = none)
    "unpop": 6,           # frames for an exit
    "land": 7,            # frames a landing squash takes to settle
    "squash": 0.88,       # height at the bottom of a landing (1.0 = none)
    "move": "EXPO",       # interpolation of a snap move
    "stagger": 3,         # frames between items of a staggered group
    "camera": "BEZIER",   # interpolation of camera keys
    "shake": 0.05,        # camera shake strength, metres
})
