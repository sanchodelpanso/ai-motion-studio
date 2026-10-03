"""Form: chunky toy clay. Fat bevels with enough segments to read as rounded clay, not chamfers; titles in a
chunky rounded sans (Arial Rounded Bold) extruded deep; every label in SF Mono (JetBrains Mono-like)."""
style(form={
    "bevel": 0.1,  # fat rounding of box edges, metres (clamped to half the thinnest side)
    "segments": 6,  # smooth clay curvature
    "extrude": 0.025,  # depth of label type
    "title_extrude": 0.18,  # chunky standing title letters
    "text_bevel": 0.004,  # a soft edge on type: no Freestyle in this look
    "text_resolution": 4,
    "font": "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf",  # hero titles
    "label_font": "/System/Applications/Utilities/Terminal.app/Contents/Resources/Fonts/SF-Mono-Semibold.otf",
    "mono_font": "/System/Applications/Utilities/Terminal.app/Contents/Resources/Fonts/SF-Mono-Bold.otf",
})
