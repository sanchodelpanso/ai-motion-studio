// The HUD of this take, drawn by the look's HUD.draw (library/looks3d/deep-space-hud/look.js) on the take's clock.
// Written by scripts/roman/sc<nn>.mjs (node --import tsx scripts/roman.mjs write <nn>): edit there, not here.
const EV = [
 {
  "kind": "tag",
  "t0": 0.191,
  "t1": 6.276,
  "dout": 0.35,
  "name": "CARINA NEBULA",
  "vt": [
   [
    0.241,
    "0 PIXELS"
   ],
   [
    0.271,
    "119,864,063 PIXELS"
   ],
   [
    0.302,
    "229,745,536 PIXELS"
   ],
   [
    0.333,
    "330,078,606 PIXELS"
   ],
   [
    0.363,
    "421,296,223 PIXELS"
   ],
   [
    0.393,
    "503,833,811 PIXELS"
   ],
   [
    0.424,
    "578,125,557 PIXELS"
   ],
   [
    0.455,
    "644,603,174 PIXELS"
   ],
   [
    0.485,
    "703,703,323 PIXELS"
   ],
   [
    0.515,
    "755,858,954 PIXELS"
   ],
   [
    0.546,
    "801,504,254 PIXELS"
   ],
   [
    0.577,
    "841,073,410 PIXELS"
   ],
   [
    0.607,
    "875,000,609 PIXELS"
   ],
   [
    0.637,
    "903,717,564 PIXELS"
   ],
   [
    0.668,
    "927,662,173 PIXELS"
   ],
   [
    0.699,
    "947,266,149 PIXELS"
   ],
   [
    0.729,
    "962,962,442 PIXELS"
   ],
   [
    0.759,
    "975,187,713 PIXELS"
   ],
   [
    0.79,
    "984,374,912 PIXELS"
   ],
   [
    0.821,
    "990,958,226 PIXELS"
   ],
   [
    0.851,
    "995,370,605 PIXELS"
   ],
   [
    0.881,
    "998,047,473 PIXELS"
   ],
   [
    0.912,
    "999,421,780 PIXELS"
   ],
   [
    0.943,
    "999,927,713 PIXELS"
   ],
   [
    0.973,
    "1,000,000,000 PIXELS"
   ]
  ],
  "at": [
   800,
   668
  ],
  "align": "center",
  "px": 46,
  "vpx": 30,
  "minW": 400
 },
 {
  "kind": "figure",
  "t0": 3.152,
  "tt": 5.175,
  "stamp": true,
  "strike": 11.453999999999999,
  "t1": 11.836,
  "dout": 0.35,
  "text": "> 1 MONTH",
  "px": 56,
  "label": "EARLIER TELESCOPES",
  "anchor": "tr",
  "at": [
   1520,
   88
  ],
  "col": "red",
  "minW": 360,
  "bar": {
   "of": 744,
   "v": 744,
   "t0": 3.5020000000000002,
   "t1": 5.175
  }
 },
 {
  "kind": "frame",
  "t0": 6.776,
  "t1": 7.127,
  "dout": 0.25,
  "corners": [
   {
    "id": "screen",
    "p": [
     -5931.695576792215,
     -3841.1786982248514,
     780.9225376128032
    ]
   },
   {
    "id": "screen",
    "p": [
     5931.695576792215,
     -3841.1786982248514,
     780.9225376128032
    ]
   },
   {
    "id": "screen",
    "p": [
     5931.695576792215,
     3841.1786982248514,
     780.9225376128032
    ]
   },
   {
    "id": "screen",
    "p": [
     -5931.695576792215,
     3841.1786982248514,
     780.9225376128032
    ]
   }
  ],
  "arm": 34,
  "out": 10
 },
 {
  "kind": "loupe",
  "t0": 7.077,
  "gt": 7.197,
  "t1": 11.554,
  "dout": 0.3,
  "src": "carina",
  "crop": [
   0.176,
   0.6046960437439691,
   0.228,
   0.6883242200064329
  ],
  "label": "HUBBLE-LEVEL RESOLUTION",
  "lpx": 22,
  "spot": [
   {
    "id": "screen",
    "p": [
     -4535.5408225048295,
     -880.3455621301783,
     453.27484890296193
    ]
   },
   {
    "id": "screen",
    "p": [
     -3809.455463392115,
     -1618.8071005917166,
     318.81922078955637
    ]
   }
  ],
  "box": [
   96,
   128,
   320,
   320
  ]
 },
 {
  "kind": "figure",
  "t0": 7.898000000000001,
  "t1": 11.836,
  "dout": 0.35,
  "text": "#",
  "roll": [
   8.098,
   11.254,
   0,
   9,
   0,
   "lin"
  ],
  "unit": "HOURS",
  "label": "ROMAN",
  "anchor": "tr",
  "at": [
   1520,
   262
  ],
  "minW": 360,
  "bar": {
   "of": 744
  }
 },
 {
  "kind": "tag",
  "t0": 13.302,
  "t1": null,
  "name": "ROMAN",
  "value": "PRIMARY MIRROR",
  "vt": [
   [
    15.168,
    "PRIMARY MIRROR · 2.4 m"
   ]
  ],
  "minW": 340,
  "near": {
   "id": "roman-m",
   "p": [
    660,
    1464,
    0
   ]
  },
  "place": "ne",
  "gap": 30,
  "to": {
   "id": "roman-m",
   "p": [
    540,
    600,
    100
   ]
  }
 },
 {
  "kind": "tag",
  "t0": 13.302,
  "t1": 16.734,
  "dout": 0.4,
  "name": "HUBBLE",
  "value": "PRIMARY MIRROR",
  "vt": [
   [
    15.168,
    "PRIMARY MIRROR · 2.4 m"
   ]
  ],
  "minW": 340,
  "col": "amber",
  "near": {
   "id": "hubble-m",
   "p": [
    -660,
    1464,
    0
   ]
  },
  "place": "nw",
  "gap": 30,
  "to": {
   "id": "hubble-m",
   "p": [
    -540,
    600,
    100
   ]
  }
 },
 {
  "kind": "figure",
  "t0": 19.025,
  "tt": 19.145,
  "stamp": true,
  "t1": null,
  "text": "NRO",
  "px": 92,
  "label": "NATIONAL RECONNAISSANCE OFFICE",
  "lpx": 26,
  "at": [
   1165,
   470
  ],
  "col": "white",
  "minW": 470
 }
];
function draw(c, s, d, x) { HUD.draw(c, s, EV); }
