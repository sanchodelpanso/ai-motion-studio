// Checked fixture: every archetype once, each doing what it is for, drawn by token skins in any look (the review of
// step 5). Generated with its plan hash; TypeScript validates its shape, and the test suite its meaning.
import type { SceneDocV1 } from '../schema-v1.ts';

export const archetypeZoo = {
  "version": 1,
  "id": "archetype-zoo",
  "title": "The archetype zoo",
  "duration": 8,
  "plan": {
    "source": "corpus",
    "ref": "fixtures/archetype-zoo",
    "hash": "8ee69a630091a0aa",
    "snapshot": {
      "title": "The archetype zoo",
      "brief": "Every archetype once, each doing what it is for, to review token skins in any look.",
      "duration": 8,
      "beats": [
        [
          0,
          "Every archetype comes on"
        ],
        [
          2,
          "Each one acts"
        ],
        [
          5,
          "The token travels from the node to the device"
        ]
      ],
      "words": [
        [
          0,
          "ARCHETYPES"
        ]
      ]
    }
  },
  "semantic": {
    "entities": [
      {
        "id": "panel",
        "is": "container@1",
        "params": {
          "title": "Container"
        }
      },
      {
        "id": "cells",
        "is": "sequence@1",
        "params": {
          "items": [
            {
              "id": "a",
              "value": "A"
            },
            {
              "id": "b",
              "value": "B"
            },
            {
              "id": "c",
              "value": "C"
            }
          ]
        }
      },
      {
        "id": "host",
        "is": "node@1",
        "params": {
          "label": "Node",
          "value": "root",
          "shape": "box"
        }
      },
      {
        "id": "cpu",
        "is": "device@1",
        "params": {
          "label": "Device",
          "zones": [
            "fetch",
            "decode",
            "ALU",
            "cache"
          ]
        }
      },
      {
        "id": "page",
        "is": "document@1",
        "params": {
          "title": "document.txt",
          "lines": [
            "line one",
            "typed on",
            "line three"
          ],
          "kind": "screen"
        }
      },
      {
        "id": "bars",
        "is": "chart@1",
        "params": {
          "kind": "bar",
          "items": [
            {
              "id": "l1",
              "value": 1,
              "label": "L1"
            },
            {
              "id": "l2",
              "value": 4,
              "label": "L2"
            },
            {
              "id": "ram",
              "value": 9,
              "label": "RAM"
            }
          ],
          "unit": "ns",
          "grow": 0
        }
      },
      {
        "id": "learner",
        "is": "character@1",
        "params": {
          "label": "Character",
          "pose": "wave",
          "expression": "happy"
        }
      },
      {
        "id": "tag",
        "is": "label@1",
        "params": {
          "text": "Label",
          "kind": "chip"
        }
      },
      {
        "id": "floor",
        "is": "layer@1",
        "params": {
          "label": "Layer"
        }
      },
      {
        "id": "packet",
        "is": "token@1",
        "params": {
          "label": "token",
          "kind": "packet"
        }
      },
      {
        "id": "city",
        "is": "world@1",
        "params": {
          "label": "World",
          "kind": "city"
        }
      }
    ],
    "relations": [
      {
        "id": "r-link",
        "kind": "connects",
        "from": "host",
        "to": "cpu",
        "label": "connector"
      }
    ],
    "beats": [
      {
        "id": "b0",
        "at": 0,
        "says": "Every archetype comes on",
        "changes": [
          {
            "op": "introduce",
            "what": [
              "panel",
              "cells",
              "host",
              "cpu",
              "page",
              "bars",
              "learner",
              "tag",
              "floor",
              "packet",
              "city"
            ],
            "order": "one-by-one"
          },
          {
            "op": "say",
            "text": "ARCHETYPES",
            "purpose": "heading"
          }
        ]
      },
      {
        "id": "b1",
        "at": 2,
        "says": "Each one acts",
        "changes": [
          {
            "op": "state",
            "what": "cpu",
            "to": "busy"
          },
          {
            "op": "state",
            "what": "cpu.zone[2]",
            "to": "active"
          },
          {
            "op": "state",
            "what": "page.line[1]",
            "to": "typed"
          },
          {
            "op": "value",
            "what": "bars",
            "param": "grow",
            "to": 1
          },
          {
            "op": "swap",
            "a": "cells.slot[0]",
            "b": "cells.slot[2]"
          },
          {
            "op": "state",
            "what": "learner",
            "to": "talking"
          },
          {
            "op": "state",
            "what": "tag",
            "to": "active"
          },
          {
            "op": "state",
            "what": "floor",
            "to": "active"
          },
          {
            "op": "emphasize",
            "what": "bars.mark[ram]",
            "how": "highlight"
          }
        ]
      },
      {
        "id": "b2",
        "at": 5,
        "says": "The token travels from the node to the device",
        "changes": [
          {
            "op": "travel",
            "what": "packet",
            "along": [
              "host",
              "cpu"
            ]
          }
        ]
      }
    ]
  },
  "staging": {
    "profile": {
      "id": "zoo/flat-balanced",
      "projection": "flat",
      "density": "dense",
      "typeScale": 1,
      "motion": "draw"
    },
    "nodes": [
      {
        "kind": "text",
        "id": "title",
        "of": "b0.1",
        "role": "title",
        "at": [
          800,
          70
        ],
        "shown": false
      },
      {
        "kind": "object",
        "id": "panel",
        "of": "panel",
        "at": [
          230,
          250
        ],
        "scale": 0.28,
        "shown": false
      },
      {
        "kind": "object",
        "id": "cells",
        "of": "cells",
        "at": [
          610,
          250
        ],
        "scale": 0.85,
        "shown": false
      },
      {
        "kind": "object",
        "id": "host",
        "of": "host",
        "at": [
          990,
          250
        ],
        "shown": false
      },
      {
        "kind": "object",
        "id": "cpu",
        "of": "cpu",
        "at": [
          1370,
          250
        ],
        "scale": 0.8,
        "shown": false
      },
      {
        "kind": "object",
        "id": "page",
        "of": "page",
        "at": [
          230,
          505
        ],
        "scale": 0.7,
        "shown": false
      },
      {
        "kind": "object",
        "id": "bars",
        "of": "bars",
        "at": [
          610,
          505
        ],
        "scale": 0.46,
        "shown": false
      },
      {
        "kind": "object",
        "id": "learner",
        "of": "learner",
        "at": [
          990,
          505
        ],
        "scale": 0.7,
        "shown": false
      },
      {
        "kind": "object",
        "id": "tag",
        "of": "tag",
        "at": [
          1370,
          505
        ],
        "shown": false
      },
      {
        "kind": "object",
        "id": "floor",
        "of": "floor",
        "at": [
          230,
          760
        ],
        "scale": 0.52,
        "shown": false
      },
      {
        "kind": "object",
        "id": "packet",
        "of": "packet",
        "at": [
          990,
          330
        ],
        "scale": 1.2,
        "shown": false
      },
      {
        "kind": "object",
        "id": "city",
        "of": "city",
        "at": [
          610,
          760
        ],
        "scale": 0.36,
        "shown": false
      },
      {
        "kind": "link",
        "id": "link",
        "of": "r-link",
        "from": "host.right",
        "to": "cpu.left",
        "shown": false
      }
    ],
    "timeline": [
      {
        "at": 0,
        "verb": "appear",
        "target": "panel",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.12,
        "verb": "appear",
        "target": "cells",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.24,
        "verb": "appear",
        "target": "host",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.36,
        "verb": "appear",
        "target": "cpu",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.48,
        "verb": "appear",
        "target": "page",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.6,
        "verb": "appear",
        "target": "bars",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.72,
        "verb": "appear",
        "target": "learner",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.84,
        "verb": "appear",
        "target": "tag",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.96,
        "verb": "appear",
        "target": "floor",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 1.08,
        "verb": "appear",
        "target": "packet",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 1.2,
        "verb": "appear",
        "target": "city",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 1.4,
        "verb": "appear",
        "target": "link",
        "realizes": [
          "b0.0"
        ]
      },
      {
        "at": 0.1,
        "verb": "appear",
        "target": "title",
        "realizes": [
          "b0.1"
        ]
      },
      {
        "at": 2,
        "verb": "set",
        "target": "cpu",
        "to": "busy",
        "realizes": [
          "b1.0"
        ]
      },
      {
        "at": 2.1,
        "verb": "set",
        "target": "cpu.zone[2]",
        "to": "active",
        "realizes": [
          "b1.1"
        ]
      },
      {
        "at": 2.2,
        "verb": "set",
        "target": "page.line[1]",
        "to": "typed",
        "dur": 1.2,
        "realizes": [
          "b1.2"
        ]
      },
      {
        "at": 2.3,
        "verb": "value",
        "target": "bars",
        "param": "grow",
        "to": 1,
        "dur": 1.4,
        "realizes": [
          "b1.3"
        ]
      },
      {
        "at": 2.4,
        "verb": "swap",
        "target": "cells.slot[0]",
        "with": "cells.slot[2]",
        "hop": true,
        "dur": 0.8,
        "realizes": [
          "b1.4"
        ]
      },
      {
        "at": 2.5,
        "verb": "set",
        "target": "learner",
        "to": "talking",
        "realizes": [
          "b1.5"
        ]
      },
      {
        "at": 2.6,
        "verb": "set",
        "target": "tag",
        "to": "active",
        "realizes": [
          "b1.6"
        ]
      },
      {
        "at": 2.7,
        "verb": "set",
        "target": "floor",
        "to": "active",
        "realizes": [
          "b1.7"
        ]
      },
      {
        "at": 3.6,
        "verb": "highlight",
        "target": "bars.mark[ram]",
        "realizes": [
          "b1.8"
        ]
      },
      {
        "at": 5,
        "verb": "move",
        "target": "packet",
        "to": "cpu.input",
        "dur": 1.2,
        "realizes": [
          "b2.0"
        ]
      }
    ]
  }
} satisfies SceneDocV1;
