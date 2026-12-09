// Roman Space Telescope explainer (board roman-telescope, look library/looks3d/deep-space-hud): the parts every take
// builds with. Their code is storyboards/motion/roman-telescope/parts/<type>/<type>.js; part.json is written from
// here (node --import tsx scripts/roman.mjs parts [type…] --force). Units: mm.
export const TYPES = {
  studio: {
    about: 'The studio itself, one in every take: the floor (its grid and the shadows on it, 0 → 1), the grid\'s major rule in mm (cell), and lift (the vignette, 0 → 1).',
    size: [10, 10],
    params: {},
    channels: {
      floor: { kind: 'number', default: 0, about: 'the floor grid and the shadows, 0 → 1' },
      cell: { kind: 'number', default: 1000, about: 'the grid\'s major rule, mm' },
      lift: { kind: 'number', default: 1, about: 'the vignette, 0 → 1' },
    },
  },
  prop: {
    about: 'One of the Blender models (blender/models/roman/latest.json), at its real size, repainted by the look; hide lists named parts left out (comma separated); hud is the name the HUD finds it by.',
    size: [2400, 2400],
    params: {
      src: { kind: 'text', default: '', about: 'models/<name>.glb' },
      skin: { kind: 'text', default: '', about: '{"mirror": "steel"}: a Blender material shown as another of the look\'s' },
      hide: { kind: 'text', default: '', about: 'named parts not shown, comma separated (ota.primary)' },
      hud: { kind: 'text', default: '', about: 'the name the HUD finds it by (its node id)' },
    },
    channels: {},
  },
  photo: {
    about: 'One of NASA\'s pictures (a board asset) on a plane w mm wide, its height from the picture, unlit, in its own colours; curve bends it toward the camera (degrees of arc); dim darkens it (1 as it is).',
    size: [16000, 9000],
    params: {
      id: { kind: 'text', default: '', about: 'the asset\'s id' },
      w: { kind: 'number', default: 10000, about: 'width, mm' },
      curve: { kind: 'number', default: 0, about: 'degrees of arc' },
      crop: { kind: 'text', default: '', about: 'u0,v0,u1,v1: the part shown (fractions, v down from the top)' },
      hud: { kind: 'text', default: '', about: 'the name the HUD finds it by (its node id)' },
    },
    channels: { dim: { kind: 'number', default: 1, about: 'brightness, 1 as it is' } },
  },
};
