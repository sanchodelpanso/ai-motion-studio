"""One world, a station per idea, on one endless graphite floor that falls off into the dark.
Each station's local layout runs the hierarchy along +X from the CPU outward: the CPU (or the person) at the
station, the cache right beside it, RAM (the desk) a few metres out, storage (the warehouse) far out along +X.
Cameras look roughly along +Y from -Y. Stations are 60 m apart along X so one never shows in another's frame.
- 1, 2 and 8 share the opening set: the person, desk and warehouse become the CPU, RAM and storage there (2),
  and the recap returns to it (8).
"""
shared = coll("Shared")
STATIONS = {
    1: (0.0, 0.0, 0.0),  # desk-analogy: the person, the desk, the warehouse far out on +X
    2: (0.0, 0.0, 0.0),  # tiers-mapping: the same set, mapped onto CPU, cache, RAM, storage
    3: (60.0, 0.0, 0.0),  # addresses: RAM opened into a row of byte slots
    4: (120.0, 0.0, 0.0),  # speed-gap: long trips, room along +X for the SSD trip
    5: (180.0, 0.0, 0.0),  # why-hierarchy
    6: (240.0, 0.0, 0.0),  # volatility: RAM beside storage, the cleared desk
    7: (300.0, 0.0, 0.0),  # predict: storage, RAM, CPU
    8: (0.0, 0.0, 0.0),  # recap: back on the opening set
}
for n, at in STATIONS.items():
    empty("%02d station" % n, shared, loc=at)

# The floor: one plane under every station; its material fades to the horizon with distance from the lens.
fm = bpy.data.meshes.new("Stage Floor")
fm.from_pydata([(-200, -150, 0), (500, -150, 0), (500, 150, 0), (-200, 150, 0)], [], [(0, 1, 2, 3)])
fm.validate()
obj("Stage Floor", fm, shared, (0, 0, 0), "floor")
