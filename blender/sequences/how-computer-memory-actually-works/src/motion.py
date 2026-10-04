"""Motion: calm and weighty, an explainer for coders, not a hype reel. Entrances settle with a small overshoot;
moves are fast-out, long-settle (EXPO); the camera drifts on smooth Bezier keys and shakes rarely and lightly."""
style(motion={
    "pop": 10,            # frames for an entrance pop
    "overshoot": 1.07,    # a small overshoot: weight, not bounce
    "unpop": 7,           # frames for an exit
    "land": 8,            # frames a landing squash takes to settle
    "squash": 0.9,        # height at the bottom of a landing
    "move": "EXPO",       # interpolation of a snap move
    "stagger": 3,         # frames between items of a staggered group
    "camera": "BEZIER",   # interpolation of camera keys
    "shake": 0.03,        # camera shake strength, metres
})
