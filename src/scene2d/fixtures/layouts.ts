// Checked fixture: the grid, radial, stack, path and exploded layouts and the write and explode verbs, each in use, in
// two pages that draw with no warnings in any look. Generated with each plan hash; the test suite checks the meaning,
// where the layouts put things and the frame warnings.
import type { SceneDocV1 } from '../schema-v1.ts';

export const layoutPages = [
  {
    "version": 1,
    "id": "layouts-a",
    "title": "Layouts: grids, rings and stacks",
    "duration": 7,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/layouts-a",
      "hash": "cd45f6ca808df63e",
      "snapshot": {
        "title": "Layouts: grids, rings and stacks",
        "brief": "The layouts and the write and explode verbs, each in use, to review them in any look.",
        "duration": 7,
        "beats": [
          [
            0,
            "Six cells in a grid, five peers round a hub, three versions in a stack"
          ],
          [
            3.2,
            "One cell is worked on; the hub is busy; the newest version comes forward"
          ]
        ],
        "words": [
          [
            0,
            "Grids, rings and stacks"
          ]
        ]
      }
    },
    "semantic": {
      "entities": [
        {
          "id": "cell1",
          "is": "node@1",
          "params": {
            "label": "cell 1"
          }
        },
        {
          "id": "cell2",
          "is": "node@1",
          "params": {
            "label": "cell 2"
          }
        },
        {
          "id": "cell3",
          "is": "node@1",
          "params": {
            "label": "cell 3"
          }
        },
        {
          "id": "cell4",
          "is": "node@1",
          "params": {
            "label": "cell 4"
          }
        },
        {
          "id": "cell5",
          "is": "node@1",
          "params": {
            "label": "cell 5"
          }
        },
        {
          "id": "cell6",
          "is": "node@1",
          "params": {
            "label": "cell 6"
          }
        },
        {
          "id": "hub",
          "is": "node@1",
          "params": {
            "label": "hub",
            "shape": "circle"
          }
        },
        {
          "id": "peer1",
          "is": "node@1",
          "params": {
            "label": "P1",
            "shape": "circle"
          }
        },
        {
          "id": "peer2",
          "is": "node@1",
          "params": {
            "label": "P2",
            "shape": "circle"
          }
        },
        {
          "id": "peer3",
          "is": "node@1",
          "params": {
            "label": "P3",
            "shape": "circle"
          }
        },
        {
          "id": "peer4",
          "is": "node@1",
          "params": {
            "label": "P4",
            "shape": "circle"
          }
        },
        {
          "id": "peer5",
          "is": "node@1",
          "params": {
            "label": "P5",
            "shape": "circle"
          }
        },
        {
          "id": "card1",
          "is": "document@1",
          "params": {
            "title": "version 1",
            "lines": [
              "first draft"
            ]
          }
        },
        {
          "id": "card2",
          "is": "document@1",
          "params": {
            "title": "version 2",
            "lines": [
              "edited"
            ]
          }
        },
        {
          "id": "card3",
          "is": "document@1",
          "params": {
            "title": "version 3",
            "lines": [
              "final"
            ]
          }
        }
      ],
      "relations": [],
      "beats": [
        {
          "id": "b0",
          "at": 0,
          "says": "Six cells in a grid, five peers round a hub, three versions in a stack",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "cell1",
                "cell2",
                "cell3",
                "cell4",
                "cell5",
                "cell6",
                "hub",
                "peer1",
                "peer2",
                "peer3",
                "peer4",
                "peer5",
                "card1",
                "card2",
                "card3"
              ],
              "order": "by-structure"
            },
            {
              "op": "say",
              "text": "Grids, rings and stacks",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 3.2,
          "says": "One cell is worked on; the hub is busy; the newest version comes forward",
          "changes": [
            {
              "op": "state",
              "what": "cell5",
              "to": "active"
            },
            {
              "op": "state",
              "what": "hub",
              "to": "visited"
            },
            {
              "op": "emphasize",
              "what": "card3",
              "how": "highlight"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "fixtures/flat-balanced",
        "projection": "flat",
        "density": "balanced",
        "typeScale": 1,
        "motion": "draw"
      },
      "nodes": [
        {
          "kind": "text",
          "id": "heading",
          "of": "b0.1",
          "role": "title",
          "at": [
            800,
            80
          ],
          "shown": false
        },
        {
          "kind": "group",
          "id": "grid",
          "at": [
            420,
            330
          ],
          "layout": {
            "type": "grid",
            "columns": 3,
            "gap": 24
          },
          "shown": false,
          "children": [
            {
              "kind": "object",
              "id": "cell1",
              "of": "cell1",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "cell2",
              "of": "cell2",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "cell3",
              "of": "cell3",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "cell4",
              "of": "cell4",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "cell5",
              "of": "cell5",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "cell6",
              "of": "cell6",
              "at": [
                0,
                0
              ],
              "shown": false
            }
          ]
        },
        {
          "kind": "object",
          "id": "hub",
          "of": "hub",
          "at": [
            1150,
            480
          ],
          "shown": false
        },
        {
          "kind": "group",
          "id": "ring",
          "at": [
            1150,
            480
          ],
          "layout": {
            "type": "radial",
            "radius": 190
          },
          "shown": false,
          "children": [
            {
              "kind": "object",
              "id": "peer1",
              "of": "peer1",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "peer2",
              "of": "peer2",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "peer3",
              "of": "peer3",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "peer4",
              "of": "peer4",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "peer5",
              "of": "peer5",
              "at": [
                0,
                0
              ],
              "shown": false
            }
          ]
        },
        {
          "kind": "group",
          "id": "pile",
          "at": [
            400,
            680
          ],
          "layout": {
            "type": "stack",
            "offset": [
              34,
              30
            ]
          },
          "shown": false,
          "children": [
            {
              "kind": "object",
              "id": "card1",
              "of": "card1",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "card2",
              "of": "card2",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "card3",
              "of": "card3",
              "at": [
                0,
                0
              ],
              "shown": false
            }
          ]
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "write",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "grid",
          "stagger": 0.08,
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.4,
          "verb": "appear",
          "target": "hub",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.6,
          "verb": "appear",
          "target": "ring",
          "stagger": 0.1,
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 2.2,
          "verb": "appear",
          "target": "pile",
          "stagger": 0.15,
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 3.2,
          "verb": "set",
          "target": "cell5",
          "to": "active",
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 3.6,
          "verb": "set",
          "target": "hub",
          "to": "visited",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 4.2,
          "verb": "highlight",
          "target": "card3",
          "realizes": [
            "b1.2"
          ]
        }
      ]
    }
  },
  {
    "version": 1,
    "id": "layouts-b",
    "title": "Layouts: paths and exploded stacks",
    "duration": 7,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/layouts-b",
      "hash": "7d5c589d6d993d89",
      "snapshot": {
        "title": "Layouts: paths and exploded stacks",
        "brief": "The layouts and the write and explode verbs, each in use, to review them in any look.",
        "duration": 7,
        "beats": [
          [
            0,
            "Packets wait on the wire between a client and a server; the system is a closed stack"
          ],
          [
            3,
            "The stack comes apart to show the kernel between applications and hardware"
          ]
        ],
        "words": [
          [
            0,
            "Paths and exploded stacks"
          ]
        ]
      }
    },
    "semantic": {
      "entities": [
        {
          "id": "client",
          "is": "node@1",
          "params": {
            "label": "Client"
          }
        },
        {
          "id": "server",
          "is": "node@1",
          "params": {
            "label": "Server"
          }
        },
        {
          "id": "pkt1",
          "is": "token@1",
          "params": {
            "label": "#1",
            "kind": "packet"
          }
        },
        {
          "id": "pkt2",
          "is": "token@1",
          "params": {
            "label": "#2",
            "kind": "packet"
          }
        },
        {
          "id": "pkt3",
          "is": "token@1",
          "params": {
            "label": "#3",
            "kind": "packet"
          }
        },
        {
          "id": "pkt4",
          "is": "token@1",
          "params": {
            "label": "#4",
            "kind": "packet"
          }
        },
        {
          "id": "apps",
          "is": "layer@1",
          "params": {
            "label": "Applications"
          }
        },
        {
          "id": "kernel",
          "is": "layer@1",
          "params": {
            "label": "Kernel"
          }
        },
        {
          "id": "metal",
          "is": "layer@1",
          "params": {
            "label": "Hardware"
          }
        }
      ],
      "relations": [
        {
          "id": "r-wire",
          "kind": "connects",
          "from": "client",
          "to": "server"
        }
      ],
      "beats": [
        {
          "id": "b0",
          "at": 0,
          "says": "Packets wait on the wire between a client and a server; the system is a closed stack",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "client",
                "server",
                "pkt1",
                "pkt2",
                "pkt3",
                "pkt4",
                "apps",
                "kernel",
                "metal"
              ],
              "order": "one-by-one"
            },
            {
              "op": "say",
              "text": "Paths and exploded stacks",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 3,
          "says": "The stack comes apart to show the kernel between applications and hardware",
          "changes": [
            {
              "op": "reveal",
              "what": "kernel"
            },
            {
              "op": "emphasize",
              "what": "kernel",
              "how": "highlight"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "fixtures/flat-balanced",
        "projection": "flat",
        "density": "balanced",
        "typeScale": 1,
        "motion": "draw"
      },
      "nodes": [
        {
          "kind": "text",
          "id": "heading",
          "of": "b0.1",
          "role": "title",
          "at": [
            800,
            80
          ],
          "shown": false
        },
        {
          "kind": "object",
          "id": "client",
          "of": "client",
          "at": [
            230,
            290
          ],
          "shown": false
        },
        {
          "kind": "object",
          "id": "server",
          "of": "server",
          "at": [
            1370,
            290
          ],
          "shown": false
        },
        {
          "kind": "link",
          "id": "wire",
          "of": "r-wire",
          "from": "client.right",
          "to": "server.left",
          "shown": false
        },
        {
          "kind": "group",
          "id": "stream",
          "at": [
            0,
            0
          ],
          "layout": {
            "type": "path",
            "through": [
              "client.right",
              "server.left"
            ]
          },
          "shown": false,
          "children": [
            {
              "kind": "object",
              "id": "pkt1",
              "of": "pkt1",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "pkt2",
              "of": "pkt2",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "pkt3",
              "of": "pkt3",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "pkt4",
              "of": "pkt4",
              "at": [
                0,
                0
              ],
              "shown": false
            }
          ]
        },
        {
          "kind": "group",
          "id": "system",
          "at": [
            800,
            640
          ],
          "scale": 0.85,
          "layout": {
            "type": "exploded",
            "axis": [
              0,
              1
            ],
            "spread": 30
          },
          "shown": false,
          "children": [
            {
              "kind": "object",
              "id": "apps",
              "of": "apps",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "kernel",
              "of": "kernel",
              "at": [
                0,
                0
              ],
              "shown": false
            },
            {
              "kind": "object",
              "id": "metal",
              "of": "metal",
              "at": [
                0,
                0
              ],
              "shown": false
            }
          ]
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "write",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "client",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1,
          "verb": "appear",
          "target": "server",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.2,
          "verb": "appear",
          "target": "wire",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.4,
          "verb": "appear",
          "target": "stream",
          "stagger": 0.12,
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.9,
          "verb": "appear",
          "target": "system",
          "stagger": 0.1,
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 3,
          "verb": "explode",
          "target": "system",
          "spread": 120,
          "dur": 1.2,
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 4.4,
          "verb": "highlight",
          "target": "kernel",
          "realizes": [
            "b1.1"
          ]
        }
      ]
    }
  }
] satisfies SceneDocV1[];
