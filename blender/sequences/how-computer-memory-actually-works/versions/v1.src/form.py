"""Form: machined, product-like. Soft but precise bevels; type is a bold geometric sans (Avenir Next Bold) with real
depth and a small bevel that catches the key light (no Freestyle, so the bevel is affordable); numbers, addresses
and code in Menlo."""
style(form={
    "bevel": 0.035,  # rounding of box edges, metres: machined, not toy-like
    "segments": 3,  # bevel segments
    "extrude": 0.035,  # depth of body type
    "title_extrude": 0.07,  # depth of headline type
    "text_bevel": 0.006,  # lit edge on type
    "text_resolution": 5,
    "font": "/System/Library/Fonts/Avenir Next.ttc",  # headline face (Avenir Next Bold)
    "label_font": "/System/Library/Fonts/Avenir Next.ttc",  # label face
    "mono_font": "/System/Library/Fonts/Menlo.ttc",  # code, numbers, addresses, latencies
})
