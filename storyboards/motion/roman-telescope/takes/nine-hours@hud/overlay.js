// The HUD of this take, drawn by the look's HUD.draw (library/looks3d/deep-space-hud/look.js) on the take's clock.
// Written by scripts/roman/sc<nn>.mjs (node --import tsx scripts/roman.mjs write <nn>): edit there, not here.
const EV = [
 {
  "kind": "tag",
  "t0": 1.347,
  "t1": 9.087,
  "dout": 0.3,
  "name": "CARINA NEBULA",
  "value": "1,000,000,000 PIXELS",
  "near": {
   "id": "screen",
   "p": [
    -4471.1408301489255,
    -1536.4714792899401,
    440.36893496888456
   ]
  },
  "place": "right",
  "gap": 0
 },
 {
  "kind": "figure",
  "t0": 2.3,
  "t1": 7.5,
  "dout": 0.45,
  "text": "#",
  "roll": [
   2.6,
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
  "col": "old",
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
  "t1": 9.459000000000001,
  "dout": 0.3,
  "src": "carina",
  "crop": [
   0.749,
   0.7664844001286587,
   0.797,
   0.8436796397555484
  ],
  "spot": [
   {
    "id": "screen",
    "p": [
     3557.158414317344,
     -2308.9846153846156,
     277.73672381482567
    ]
   },
   {
    "id": "screen",
    "p": [
     4228.881960086408,
     -2990.641420118343,
     393.534927990954
    ]
   }
  ],
  "box": [
   1160,
   180,
   290,
   290
  ]
 },
 {
  "kind": "tag",
  "t0": 9.959000000000001,
  "t1": null,
  "name": "ROMAN",
  "value": "PRIMARY MIRROR",
  "near": {
   "id": "roman-m",
   "p": [
    0,
    1200,
    0
   ]
  },
  "place": "above",
  "gap": 24
 },
 {
  "kind": "tag",
  "t0": 11.221,
  "t1": null,
  "name": "HUBBLE",
  "value": "PRIMARY MIRROR",
  "near": {
   "id": "hubble-m",
   "p": [
    0,
    1200,
    0
   ]
  },
  "place": "above",
  "gap": 24,
  "col": "amber"
 }
];
function draw(c, s, d, x) { HUD.draw(c, s, EV); }
