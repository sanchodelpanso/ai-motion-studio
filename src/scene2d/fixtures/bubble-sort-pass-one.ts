// Checked fixture for schema v1: Bubble Sort, Pass One (development set), and the barlist specialization it needs.
// TypeScript validates every command shape, reference type and the plan snapshot against schema-v1.ts. The pass is
// the real one: [5, 2, 8, 3, 7, 1, 6, 4] ends [2, 5, 3, 7, 1, 6, 4, 8], seven comparisons, six swaps, the 8 carried
// from slot 2 to slot 7 (followed as item v8 while its slot changes).
import type { ObjectDefV1, SceneDocV1 } from '../schema-v1.ts';

export const barlist = {
  "id": "barlist",
  "version": 1,
  "extends": "sequence@1",
  "role": "A row of bars whose heights are the items' values: a list being sorted or compared.",
  "params": {
    "items": {
      "type": "items",
      "default": []
    }
  },
  "states": [
    "idle"
  ],
  "parts": {
    "slot": {
      "role": "a position in the row",
      "fallback": "object",
      "indexed": {
        "kind": "slot",
        "count": "items"
      },
      "states": [
        "idle",
        "compared"
      ]
    },
    "item": {
      "role": "a value, as a bar of its height",
      "fallback": "object",
      "indexed": {
        "kind": "item",
        "from": "items"
      },
      "states": [
        "idle",
        "sorted"
      ]
    }
  },
  "anchors": [
    "center",
    "top",
    "bottom",
    "left",
    "right",
    "start",
    "end"
  ],
  "size": [
    1100,
    420
  ],
  "behaviours": [
    "swap"
  ]
} satisfies ObjectDefV1;

export const bubbleSortPassOne = {
  "version": 1,
  "id": "bubble-sort-pass-one",
  "title": "Bubble Sort, Pass One",
  "duration": 7,
  "plan": {
    "source": "library",
    "ref": "navy-pencil-chalkboard/v1/bubble-sort-pass-one",
    "hash": "27e0f3cc6083c688",
    "snapshot": {
      "title": "Bubble Sort, Pass One",
      "brief": "Front-on, eight chunky pencil bars of different heights stand on a ruled baseline inside a headed panel. The two being compared turn yellow and swap with a small hop, moving right pass by pass, until the tallest settles at the end.",
      "perspective": "flat front-on 2D",
      "duration": 7,
      "beats": [
        [
          0,
          "Eight chalk-white pencil bars stand on a ruled line in a panel headed BUBBLE SORT."
        ],
        [
          1,
          "The first two bars turn yellow; the taller hops over the shorter."
        ],
        [
          3,
          "The yellow pair moves right, comparing and swapping."
        ],
        [
          5.5,
          "The tallest bar settles at the right end and turns back to white."
        ]
      ],
      "words": [
        [
          0,
          "BUBBLE SORT"
        ],
        [
          5.5,
          "PASS 1 DONE"
        ]
      ]
    }
  },
  "semantic": {
    "entities": [
      {
        "id": "list",
        "is": "barlist@1",
        "name": "the list being sorted",
        "role": "subject",
        "params": {
          "items": [
            {
              "id": "v5",
              "value": 5
            },
            {
              "id": "v2",
              "value": 2
            },
            {
              "id": "v8",
              "value": 8
            },
            {
              "id": "v3",
              "value": 3
            },
            {
              "id": "v7",
              "value": 7
            },
            {
              "id": "v1",
              "value": 1
            },
            {
              "id": "v6",
              "value": 6
            },
            {
              "id": "v4",
              "value": 4
            }
          ]
        }
      },
      {
        "id": "panel",
        "is": "container@1",
        "role": "context"
      }
    ],
    "relations": [
      {
        "id": "r-panel-list",
        "kind": "contains",
        "from": "panel",
        "to": "list"
      }
    ],
    "beats": [
      {
        "id": "b0",
        "at": 0,
        "says": "Eight chalk-white pencil bars stand on a ruled line in a panel headed BUBBLE SORT.",
        "changes": [
          {
            "op": "introduce",
            "what": [
              "panel",
              "list"
            ],
            "order": "by-structure"
          },
          {
            "op": "say",
            "text": "BUBBLE SORT",
            "purpose": "heading",
            "about": "panel"
          }
        ]
      },
      {
        "id": "b1",
        "at": 1,
        "says": "The first two bars turn yellow; the taller hops over the shorter.",
        "changes": [
          {
            "op": "compare",
            "a": "list.slot[0]",
            "b": "list.slot[1]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[0]",
            "b": "list.slot[1]"
          }
        ]
      },
      {
        "id": "b2",
        "at": 3,
        "says": "The yellow pair moves right, comparing and swapping.",
        "changes": [
          {
            "op": "emphasize",
            "what": "list.item[v8]",
            "how": "highlight"
          },
          {
            "op": "compare",
            "a": "list.slot[1]",
            "b": "list.slot[2]",
            "result": "less"
          },
          {
            "op": "compare",
            "a": "list.slot[2]",
            "b": "list.slot[3]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[2]",
            "b": "list.slot[3]"
          },
          {
            "op": "compare",
            "a": "list.slot[3]",
            "b": "list.slot[4]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[3]",
            "b": "list.slot[4]"
          },
          {
            "op": "compare",
            "a": "list.slot[4]",
            "b": "list.slot[5]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[4]",
            "b": "list.slot[5]"
          },
          {
            "op": "compare",
            "a": "list.slot[5]",
            "b": "list.slot[6]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[5]",
            "b": "list.slot[6]"
          },
          {
            "op": "compare",
            "a": "list.slot[6]",
            "b": "list.slot[7]",
            "result": "greater"
          },
          {
            "op": "swap",
            "a": "list.slot[6]",
            "b": "list.slot[7]"
          }
        ]
      },
      {
        "id": "b3",
        "at": 5.5,
        "says": "The tallest bar settles at the right end and turns back to white.",
        "changes": [
          {
            "op": "state",
            "what": "list.item[v8]",
            "to": "sorted"
          },
          {
            "op": "say",
            "text": "PASS 1 DONE",
            "purpose": "label",
            "about": "list"
          }
        ]
      }
    ]
  },
  "staging": {
    "profile": {
      "id": "navy-pencil-chalkboard/flat-balanced",
      "projection": "flat",
      "density": "balanced",
      "typeScale": 1,
      "motion": "draw"
    },
    "nodes": [
      {
        "kind": "object",
        "id": "panel",
        "of": "panel",
        "at": [
          800,
          480
        ],
        "shown": false,
        "shows": [
          "r-panel-list"
        ],
        "children": [
          {
            "kind": "object",
            "id": "bars",
            "of": "list",
            "at": [
              0,
              40
            ],
            "shown": false
          }
        ]
      },
      {
        "kind": "text",
        "id": "title",
        "of": "b0.1",
        "role": "title",
        "at": [
          800,
          150
        ],
        "shown": false
      },
      {
        "kind": "text",
        "id": "done",
        "of": "b3.1",
        "role": "title",
        "at": [
          800,
          820
        ],
        "shown": false
      }
    ],
    "timeline": [
      {
        "at": 0,
        "verb": "appear",
        "target": "panel",
        "stagger": 0.08,
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.2,
        "verb": "appear",
        "target": "title",
        "realizes": [
          "b0.1"
        ]
      },
      {
        "at": 1.0,
        "verb": "set",
        "target": "bars.slot[0]",
        "to": "compared",
        "realizes": [
          "b1.0"
        ]
      },
      {
        "at": 1.0,
        "verb": "set",
        "target": "bars.slot[1]",
        "to": "compared",
        "realizes": [
          "b1.0"
        ]
      },
      {
        "at": 1.4,
        "verb": "swap",
        "target": "bars.slot[0]",
        "with": "bars.slot[1]",
        "hop": true,
        "dur": 0.6,
        "realizes": [
          "b1.1"
        ]
      },
      {
        "at": 2.4,
        "verb": "set",
        "target": "bars.slot[0]",
        "to": "idle",
        "realizes": [
          "b1.0"
        ]
      },
      {
        "at": 3.0,
        "verb": "highlight",
        "target": "bars.item[v8]",
        "realizes": [
          "b2.0"
        ]
      },
      {
        "at": 3.0,
        "verb": "set",
        "target": "bars.slot[2]",
        "to": "compared",
        "realizes": [
          "b2.1"
        ]
      },
      {
        "at": 3.38,
        "verb": "set",
        "target": "bars.slot[1]",
        "to": "idle",
        "realizes": [
          "b2.1"
        ]
      },
      {
        "at": 3.4,
        "verb": "set",
        "target": "bars.slot[3]",
        "to": "compared",
        "realizes": [
          "b2.2"
        ]
      },
      {
        "at": 3.48,
        "verb": "swap",
        "target": "bars.slot[2]",
        "with": "bars.slot[3]",
        "hop": true,
        "dur": 0.28,
        "realizes": [
          "b2.3"
        ]
      },
      {
        "at": 3.78,
        "verb": "set",
        "target": "bars.slot[2]",
        "to": "idle",
        "realizes": [
          "b2.2"
        ]
      },
      {
        "at": 3.8,
        "verb": "set",
        "target": "bars.slot[4]",
        "to": "compared",
        "realizes": [
          "b2.4"
        ]
      },
      {
        "at": 3.88,
        "verb": "swap",
        "target": "bars.slot[3]",
        "with": "bars.slot[4]",
        "hop": true,
        "dur": 0.28,
        "realizes": [
          "b2.5"
        ]
      },
      {
        "at": 4.18,
        "verb": "set",
        "target": "bars.slot[3]",
        "to": "idle",
        "realizes": [
          "b2.4"
        ]
      },
      {
        "at": 4.2,
        "verb": "set",
        "target": "bars.slot[5]",
        "to": "compared",
        "realizes": [
          "b2.6"
        ]
      },
      {
        "at": 4.28,
        "verb": "swap",
        "target": "bars.slot[4]",
        "with": "bars.slot[5]",
        "hop": true,
        "dur": 0.28,
        "realizes": [
          "b2.7"
        ]
      },
      {
        "at": 4.58,
        "verb": "set",
        "target": "bars.slot[4]",
        "to": "idle",
        "realizes": [
          "b2.6"
        ]
      },
      {
        "at": 4.6,
        "verb": "set",
        "target": "bars.slot[6]",
        "to": "compared",
        "realizes": [
          "b2.8"
        ]
      },
      {
        "at": 4.68,
        "verb": "swap",
        "target": "bars.slot[5]",
        "with": "bars.slot[6]",
        "hop": true,
        "dur": 0.28,
        "realizes": [
          "b2.9"
        ]
      },
      {
        "at": 4.98,
        "verb": "set",
        "target": "bars.slot[5]",
        "to": "idle",
        "realizes": [
          "b2.8"
        ]
      },
      {
        "at": 5.0,
        "verb": "set",
        "target": "bars.slot[7]",
        "to": "compared",
        "realizes": [
          "b2.10"
        ]
      },
      {
        "at": 5.08,
        "verb": "swap",
        "target": "bars.slot[6]",
        "with": "bars.slot[7]",
        "hop": true,
        "dur": 0.28,
        "realizes": [
          "b2.11"
        ]
      },
      {
        "at": 5.38,
        "verb": "set",
        "target": "bars.slot[6]",
        "to": "idle",
        "realizes": [
          "b2.10"
        ]
      },
      {
        "at": 5.5,
        "verb": "set",
        "target": "bars.slot[7]",
        "to": "idle",
        "presentation": {
          "kind": "hold",
          "why": "the comparison window closes as the pass ends"
        }
      },
      {
        "at": 5.5,
        "verb": "set",
        "target": "bars.item[v8]",
        "to": "sorted",
        "realizes": [
          "b3.0"
        ]
      },
      {
        "at": 5.5,
        "verb": "unhighlight",
        "target": "bars.item[v8]",
        "presentation": {
          "kind": "hold",
          "why": "sorted shows it now; the follow highlight is no longer needed"
        }
      },
      {
        "at": 5.6,
        "verb": "appear",
        "target": "done",
        "realizes": [
          "b3.1"
        ]
      }
    ]
  }
} satisfies SceneDocV1;
