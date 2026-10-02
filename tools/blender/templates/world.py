"""{{WORLD}}
"""
shared = coll("Shared")
STATIONS = {
{{STATIONS}}
}
for n, at in STATIONS.items():
    empty("%02d station" % n, shared, loc=at)
