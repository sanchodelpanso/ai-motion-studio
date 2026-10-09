// Checked fixture: every archetype, each doing what it is for and showing its states, drawn by token skins in any look
// (the review of step 5). Four pages, so each object is drawn at a size that reads. Generated with each plan hash;
// TypeScript validates the shape, and the test suite the meaning, the skins chosen, the states and the frame warnings.
import type { SceneDocV1 } from '../schema-v1.ts';

export const archetypeZoo = [
  {
    "version": 1,
    "id": "archetype-zoo-a",
    "title": "The archetype zoo: holding things",
    "duration": 8,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/archetype-zoo-a",
      "hash": "6e8e1a6d04bcb76d",
      "snapshot": {
        "title": "The archetype zoo: holding things",
        "brief": "Archetypes doing what they are for, each state shown, to review token skins in any look.",
        "duration": 8,
        "beats": [
          [
            0,
            "A container, a sequence and a document come on"
          ],
          [
            2,
            "The container opens; two slots are compared and swapped"
          ],
          [
            4.5,
            "The container fills; the document is worked on, a line typed and one highlighted"
          ]
        ],
        "words": [
          [
            0,
            "Holding things"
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
                "value": 5
              },
              {
                "id": "b",
                "value": 2
              },
              {
                "id": "c",
                "value": 1
              }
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
        }
      ],
      "relations": [],
      "beats": [
        {
          "id": "b0",
          "at": 0,
          "says": "A container, a sequence and a document come on",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "panel",
                "cells",
                "page"
              ],
              "order": "one-by-one"
            },
            {
              "op": "say",
              "text": "Holding things",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 2,
          "says": "The container opens; two slots are compared and swapped",
          "changes": [
            {
              "op": "state",
              "what": "panel",
              "to": "open"
            },
            {
              "op": "compare",
              "a": "cells.slot[0]",
              "b": "cells.slot[2]",
              "result": "greater"
            },
            {
              "op": "swap",
              "a": "cells.slot[0]",
              "b": "cells.slot[2]"
            }
          ]
        },
        {
          "id": "b2",
          "at": 4.5,
          "says": "The container fills; the document is worked on, a line typed and one highlighted",
          "changes": [
            {
              "op": "state",
              "what": "panel",
              "to": "full"
            },
            {
              "op": "state",
              "what": "page",
              "to": "active"
            },
            {
              "op": "state",
              "what": "page.line[1]",
              "to": "typed"
            },
            {
              "op": "state",
              "what": "page.line[2]",
              "to": "highlighted"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "zoo/flat-balanced",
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
          "id": "panel",
          "of": "panel",
          "at": [
            500,
            500
          ],
          "scale": 0.7,
          "shown": false
        },
        {
          "kind": "object",
          "id": "cells",
          "of": "cells",
          "at": [
            1260,
            330
          ],
          "shown": false
        },
        {
          "kind": "object",
          "id": "page",
          "of": "page",
          "at": [
            1260,
            640
          ],
          "shown": false
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "appear",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.3,
          "verb": "appear",
          "target": "panel",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.55,
          "verb": "appear",
          "target": "cells",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "page",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 2,
          "verb": "set",
          "target": "panel",
          "to": "open",
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 2.3,
          "verb": "set",
          "target": "cells.slot[0]",
          "to": "compared",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 2.3,
          "verb": "set",
          "target": "cells.slot[2]",
          "to": "compared",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 2.9,
          "verb": "swap",
          "target": "cells.slot[0]",
          "with": "cells.slot[2]",
          "hop": true,
          "dur": 0.8,
          "realizes": [
            "b1.2"
          ]
        },
        {
          "at": 4.5,
          "verb": "set",
          "target": "panel",
          "to": "full",
          "realizes": [
            "b2.0"
          ]
        },
        {
          "at": 4.8,
          "verb": "set",
          "target": "page",
          "to": "active",
          "realizes": [
            "b2.1"
          ]
        },
        {
          "at": 5.1,
          "verb": "set",
          "target": "page.line[1]",
          "to": "typed",
          "dur": 1.2,
          "realizes": [
            "b2.2"
          ]
        },
        {
          "at": 6.5,
          "verb": "set",
          "target": "page.line[2]",
          "to": "highlighted",
          "realizes": [
            "b2.3"
          ]
        }
      ]
    }
  },
  {
    "version": 1,
    "id": "archetype-zoo-b",
    "title": "The archetype zoo: things that connect",
    "duration": 9,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/archetype-zoo-b",
      "hash": "10129c888ad2022f",
      "snapshot": {
        "title": "The archetype zoo: things that connect",
        "brief": "Archetypes doing what they are for, each state shown, to review token skins in any look.",
        "duration": 9,
        "beats": [
          [
            0,
            "Two nodes and a device come on, joined by a connector"
          ],
          [
            2.2,
            "The node is worked on and the spare is dimmed; the connector is live"
          ],
          [
            4,
            "A token travels down the connector to the device, which goes busy in its ALU"
          ],
          [
            6.6,
            "The node is done; the device fails"
          ]
        ],
        "words": [
          [
            0,
            "Things that connect"
          ]
        ]
      }
    },
    "semantic": {
      "entities": [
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
          "id": "spare",
          "is": "node@1",
          "params": {
            "label": "Spare",
            "shape": "circle"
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
          "id": "wire",
          "is": "connector@1",
          "params": {
            "label": "connector"
          }
        },
        {
          "id": "packet",
          "is": "token@1",
          "params": {
            "label": "token",
            "kind": "packet"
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
          "says": "Two nodes and a device come on, joined by a connector",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "host",
                "spare",
                "cpu",
                "wire",
                "packet"
              ],
              "order": "one-by-one"
            },
            {
              "op": "say",
              "text": "Things that connect",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 2.2,
          "says": "The node is worked on and the spare is dimmed; the connector is live",
          "changes": [
            {
              "op": "state",
              "what": "host",
              "to": "active"
            },
            {
              "op": "state",
              "what": "spare",
              "to": "dim"
            },
            {
              "op": "state",
              "what": "wire",
              "to": "active"
            }
          ]
        },
        {
          "id": "b2",
          "at": 4,
          "says": "A token travels down the connector to the device, which goes busy in its ALU",
          "changes": [
            {
              "op": "travel",
              "what": "packet",
              "along": [
                "host",
                "cpu"
              ]
            },
            {
              "op": "state",
              "what": "packet",
              "to": "active"
            },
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
              "what": "cpu.zone[3]",
              "to": "dim"
            }
          ]
        },
        {
          "id": "b3",
          "at": 6.6,
          "says": "The node is done; the device fails",
          "changes": [
            {
              "op": "state",
              "what": "host",
              "to": "visited"
            },
            {
              "op": "state",
              "what": "cpu",
              "to": "failed"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "zoo/flat-balanced",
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
          "id": "host",
          "of": "host",
          "at": [
            330,
            400
          ],
          "shown": false
        },
        {
          "kind": "object",
          "id": "spare",
          "of": "spare",
          "at": [
            330,
            660
          ],
          "shown": false
        },
        {
          "kind": "object",
          "id": "cpu",
          "of": "cpu",
          "at": [
            1180,
            460
          ],
          "shown": false
        },
        {
          "kind": "link",
          "id": "link",
          "of": "r-link",
          "as": "wire",
          "from": "host.right",
          "to": "cpu.input",
          "shown": false
        },
        {
          "kind": "object",
          "id": "packet",
          "of": "packet",
          "at": [
            500,
            330
          ],
          "shown": false
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "appear",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.3,
          "verb": "appear",
          "target": "host",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.55,
          "verb": "appear",
          "target": "spare",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "cpu",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.05,
          "verb": "appear",
          "target": "link",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.3,
          "verb": "appear",
          "target": "packet",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 2.2,
          "verb": "set",
          "target": "host",
          "to": "active",
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 2.5,
          "verb": "set",
          "target": "spare",
          "to": "dim",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 2.8,
          "verb": "set",
          "target": "link",
          "to": "active",
          "realizes": [
            "b1.2"
          ]
        },
        {
          "at": 4,
          "verb": "set",
          "target": "packet",
          "to": "active",
          "realizes": [
            "b2.1"
          ]
        },
        {
          "at": 4.1,
          "verb": "move",
          "target": "packet",
          "to": [
            930,
            400
          ],
          "dur": 1.4,
          "realizes": [
            "b2.0"
          ]
        },
        {
          "at": 5.5,
          "verb": "set",
          "target": "cpu",
          "to": "busy",
          "realizes": [
            "b2.2"
          ]
        },
        {
          "at": 5.6,
          "verb": "set",
          "target": "cpu.zone[2]",
          "to": "active",
          "realizes": [
            "b2.3"
          ]
        },
        {
          "at": 5.7,
          "verb": "set",
          "target": "cpu.zone[3]",
          "to": "dim",
          "realizes": [
            "b2.4"
          ]
        },
        {
          "at": 6.6,
          "verb": "set",
          "target": "host",
          "to": "visited",
          "realizes": [
            "b3.0"
          ]
        },
        {
          "at": 7.4,
          "verb": "set",
          "target": "cpu",
          "to": "failed",
          "realizes": [
            "b3.1"
          ]
        }
      ]
    }
  },
  {
    "version": 1,
    "id": "archetype-zoo-c",
    "title": "The archetype zoo: showing and telling",
    "duration": 8,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/archetype-zoo-c",
      "hash": "27b8d3573d11745d",
      "snapshot": {
        "title": "The archetype zoo: showing and telling",
        "brief": "Archetypes doing what they are for, each state shown, to review token skins in any look.",
        "duration": 8,
        "beats": [
          [
            0,
            "A chart, a character and a label come on"
          ],
          [
            1.8,
            "The bars grow; the slowest is highlighted, the fastest dimmed"
          ],
          [
            4.2,
            "The character talks, then thinks; the label lights up"
          ]
        ],
        "words": [
          [
            0,
            "Showing and telling"
          ]
        ]
      }
    },
    "semantic": {
      "entities": [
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
        }
      ],
      "relations": [],
      "beats": [
        {
          "id": "b0",
          "at": 0,
          "says": "A chart, a character and a label come on",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "bars",
                "learner",
                "tag"
              ],
              "order": "one-by-one"
            },
            {
              "op": "say",
              "text": "Showing and telling",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 1.8,
          "says": "The bars grow; the slowest is highlighted, the fastest dimmed",
          "changes": [
            {
              "op": "value",
              "what": "bars",
              "param": "grow",
              "to": 1
            },
            {
              "op": "state",
              "what": "bars.mark[ram]",
              "to": "highlighted"
            },
            {
              "op": "state",
              "what": "bars.mark[l1]",
              "to": "dim"
            }
          ]
        },
        {
          "id": "b2",
          "at": 4.2,
          "says": "The character talks, then thinks; the label lights up",
          "changes": [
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
              "what": "learner",
              "to": "thinking"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "zoo/flat-balanced",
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
          "id": "bars",
          "of": "bars",
          "at": [
            500,
            480
          ],
          "scale": 0.9,
          "shown": false
        },
        {
          "kind": "object",
          "id": "learner",
          "of": "learner",
          "at": [
            1180,
            540
          ],
          "scale": 0.85,
          "shown": false
        },
        {
          "kind": "object",
          "id": "tag",
          "of": "tag",
          "at": [
            1180,
            800
          ],
          "shown": false
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "appear",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.3,
          "verb": "appear",
          "target": "bars",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.55,
          "verb": "appear",
          "target": "learner",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "tag",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.8,
          "verb": "value",
          "target": "bars",
          "param": "grow",
          "to": 1,
          "dur": 1.4,
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 3.3,
          "verb": "set",
          "target": "bars.mark[ram]",
          "to": "highlighted",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 3.5,
          "verb": "set",
          "target": "bars.mark[l1]",
          "to": "dim",
          "realizes": [
            "b1.2"
          ]
        },
        {
          "at": 4.2,
          "verb": "set",
          "target": "learner",
          "to": "talking",
          "realizes": [
            "b2.0"
          ]
        },
        {
          "at": 4.6,
          "verb": "set",
          "target": "tag",
          "to": "active",
          "realizes": [
            "b2.1"
          ]
        },
        {
          "at": 6,
          "verb": "set",
          "target": "learner",
          "to": "thinking",
          "realizes": [
            "b2.2"
          ]
        }
      ]
    }
  },
  {
    "version": 1,
    "id": "archetype-zoo-d",
    "title": "The archetype zoo: layers and places",
    "duration": 7,
    "plan": {
      "source": "corpus",
      "ref": "fixtures/archetype-zoo-d",
      "hash": "2c9ff8c1244ae440",
      "snapshot": {
        "title": "The archetype zoo: layers and places",
        "brief": "Archetypes doing what they are for, each state shown, to review token skins in any look.",
        "duration": 7,
        "beats": [
          [
            0,
            "Two layers and a world come on"
          ],
          [
            1.8,
            "The top layer is the one in use; the one below dims"
          ],
          [
            3.6,
            "Day comes, then night"
          ]
        ],
        "words": [
          [
            0,
            "Layers and places"
          ]
        ]
      }
    },
    "semantic": {
      "entities": [
        {
          "id": "top",
          "is": "layer@1",
          "params": {
            "label": "Layer"
          }
        },
        {
          "id": "under",
          "is": "layer@1",
          "params": {
            "label": "Layer below"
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
      "relations": [],
      "beats": [
        {
          "id": "b0",
          "at": 0,
          "says": "Two layers and a world come on",
          "changes": [
            {
              "op": "introduce",
              "what": [
                "top",
                "under",
                "city"
              ],
              "order": "one-by-one"
            },
            {
              "op": "say",
              "text": "Layers and places",
              "purpose": "heading"
            }
          ]
        },
        {
          "id": "b1",
          "at": 1.8,
          "says": "The top layer is the one in use; the one below dims",
          "changes": [
            {
              "op": "state",
              "what": "top",
              "to": "active"
            },
            {
              "op": "state",
              "what": "under",
              "to": "dim"
            }
          ]
        },
        {
          "id": "b2",
          "at": 3.6,
          "says": "Day comes, then night",
          "changes": [
            {
              "op": "state",
              "what": "city",
              "to": "day"
            },
            {
              "op": "state",
              "what": "city",
              "to": "night"
            }
          ]
        }
      ]
    },
    "staging": {
      "profile": {
        "id": "zoo/flat-balanced",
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
          "id": "top",
          "of": "top",
          "at": [
            430,
            360
          ],
          "scale": 0.85,
          "shown": false
        },
        {
          "kind": "object",
          "id": "under",
          "of": "under",
          "at": [
            430,
            520
          ],
          "scale": 0.85,
          "shown": false
        },
        {
          "kind": "object",
          "id": "city",
          "of": "city",
          "at": [
            1130,
            470
          ],
          "scale": 0.66,
          "shown": false
        }
      ],
      "timeline": [
        {
          "at": 0.1,
          "verb": "appear",
          "target": "heading",
          "realizes": [
            "b0.1"
          ]
        },
        {
          "at": 0.3,
          "verb": "appear",
          "target": "top",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.55,
          "verb": "appear",
          "target": "under",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 0.8,
          "verb": "appear",
          "target": "city",
          "realizes": [
            "b0.0"
          ]
        },
        {
          "at": 1.8,
          "verb": "set",
          "target": "top",
          "to": "active",
          "realizes": [
            "b1.0"
          ]
        },
        {
          "at": 2.2,
          "verb": "set",
          "target": "under",
          "to": "dim",
          "realizes": [
            "b1.1"
          ]
        },
        {
          "at": 3.6,
          "verb": "set",
          "target": "city",
          "to": "day",
          "realizes": [
            "b2.0"
          ]
        },
        {
          "at": 5.2,
          "verb": "set",
          "target": "city",
          "to": "night",
          "realizes": [
            "b2.1"
          ]
        }
      ]
    }
  }
] satisfies SceneDocV1[];
