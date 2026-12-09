// The HUD of this take, drawn by the look's HUD.draw (library/looks3d/deep-space-hud/look.js) on the take's clock.
// Written by scripts/roman/sc<nn>.mjs (node --import tsx scripts/roman.mjs write <nn>): edit there, not here.
const EV = [
 {
  "kind": "tag",
  "t0": 0.131,
  "t1": 7.344,
  "dout": 0.35,
  "name": "CARINA NEBULA",
  "vt": [
   [
    0.281,
    "0 PIXELS"
   ],
   [
    0.314,
    "119,864,063 PIXELS"
   ],
   [
    0.348,
    "229,745,536 PIXELS"
   ],
   [
    0.381,
    "330,078,606 PIXELS"
   ],
   [
    0.414,
    "421,296,223 PIXELS"
   ],
   [
    0.448,
    "503,833,811 PIXELS"
   ],
   [
    0.481,
    "578,125,557 PIXELS"
   ],
   [
    0.514,
    "644,603,174 PIXELS"
   ],
   [
    0.548,
    "703,703,323 PIXELS"
   ],
   [
    0.581,
    "755,858,954 PIXELS"
   ],
   [
    0.614,
    "801,504,254 PIXELS"
   ],
   [
    0.648,
    "841,073,410 PIXELS"
   ],
   [
    0.681,
    "875,000,609 PIXELS"
   ],
   [
    0.714,
    "903,717,564 PIXELS"
   ],
   [
    0.748,
    "927,662,173 PIXELS"
   ],
   [
    0.781,
    "947,266,149 PIXELS"
   ],
   [
    0.814,
    "962,962,442 PIXELS"
   ],
   [
    0.848,
    "975,187,713 PIXELS"
   ],
   [
    0.881,
    "984,374,912 PIXELS"
   ],
   [
    0.914,
    "990,958,226 PIXELS"
   ],
   [
    0.948,
    "995,370,605 PIXELS"
   ],
   [
    0.981,
    "998,047,473 PIXELS"
   ],
   [
    1.014,
    "999,421,780 PIXELS"
   ],
   [
    1.048,
    "999,927,713 PIXELS"
   ],
   [
    1.081,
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
  "t0": 2.1,
  "t1": 7.5,
  "dout": 0.45,
  "text": "#",
  "roll": [
   2.2,
   3.056,
   0,
   9,
   0
  ],
  "unit": "HOURS",
  "label": "ROMAN",
  "anchor": "tr",
  "at": [
   1500,
   225
  ],
  "minW": 380,
  "bar": {
   "of": 744
  }
 },
 {
  "kind": "figure",
  "t0": 4.22,
  "tt": 6.243,
  "stamp": true,
  "strike": 6.9430000000000005,
  "t1": 7.5,
  "dout": 0.45,
  "text": "> 1 MONTH",
  "px": 56,
  "label": "EARLIER TELESCOPES",
  "anchor": "tr",
  "at": [
   1500,
   432
  ],
  "col": "red",
  "minW": 380,
  "bar": {
   "of": 744,
   "v": 744,
   "t0": 4.569999999999999,
   "t1": 6.243
  }
 },
 {
  "kind": "frame",
  "t0": 7.844,
  "t1": 9.087,
  "dout": 0.3,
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
  "t0": 8.145,
  "gt": 8.264999999999999,
  "t1": 10.085,
  "dout": 0.3,
  "src": "carina",
  "crop": [
   0.662,
   0.3859761981344484,
   0.714,
   0.4696043743969122
  ],
  "label": "HUBBLE-LEVEL RESOLUTION",
  "lpx": 22,
  "spot": [
   {
    "id": "screen",
    "p": [
     2332.051437531841,
     1051.015384615384,
     118.95760177828936
    ]
   },
   {
    "id": "screen",
    "p": [
     3065.3423869923868,
     312.5538461538453,
     205.9210888775325
    ]
   }
  ],
  "box": [
   1130,
   84,
   330,
   330
  ]
 },
 {
  "kind": "tag",
  "t0": 9.209000000000001,
  "din": 0.2,
  "t1": 10.435,
  "dout": 0.25,
  "name": "ROMAN",
  "value": "PRIMARY MIRROR · 2.4 m",
  "near": {
   "id": "roman-m",
   "p": [
    -1224,
    -240,
    0
   ]
  },
  "place": "left",
  "gap": 34,
  "to": {
   "id": "roman-m",
   "p": [
    -660,
    -120,
    100
   ]
  }
 },
 {
  "kind": "tag",
  "t0": 11.001,
  "t1": null,
  "name": "ROMAN",
  "value": "PRIMARY MIRROR · 2.4 m",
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
  "t0": 11.001,
  "t1": null,
  "name": "HUBBLE",
  "value": "PRIMARY MIRROR · 2.4 m",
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
  "kind": "tag",
  "t0": 11.770999999999999,
  "din": 0.12,
  "t1": null,
  "name": "200× MORE SKY PER SHOT",
  "value": "VS HUBBLE IR CAMERA",
  "at": [
   800,
   786
  ],
  "align": "center",
  "px": 44,
  "vpx": 26
 }
];
function draw(c, s, d, x) { HUD.draw(c, s, EV); }
