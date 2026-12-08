// "NASA's New Telescope Did a Month's Work in 9 Hours": fast news explainer on the Roman Space Telescope's first images
// (released 2026-12-07). Planned by hand on 2026-12-08 from docs/roman-telescope/plan.md (script v2.1, facts checked
// there with sources).
//
//     node scripts/roman/board.mjs --dry   timings only
//     node scripts/roman/board.mjs         imports the board through the API (once: a re-import may drop voice timing)
import { buildScenes, importBoard } from '../hand-board.mjs';

const ID = 'roman-telescope';
const WPM = 165;
const CHAPTERS = [
  ['hook', 'Nine hours', '#F2A21E'], ['camera', 'The camera', '#C9C2AE'], ['light', 'Infrared and cold', '#9AA3A3'],
  ['survey', 'The survey', '#5B5F63'], ['close', 'Why wide', '#2A2B2D'],
];
const DARK = ['Charcoal ground with a faint grid; NASA images as taped prints; the subject large at centre', 'Straight down', 'Holds; a slow drift of a few percent toward what changes', 'Dissolve or a move; never a hard cut'];
const COMP = 'One subject, central and largest; nothing at an edge; no empty third.';
const scenes = [];
const S = (id, title, short, chapter, o) => scenes.push({ id, title, short, chapter, camera: o.camera ?? DARK, composition: o.composition ?? COMP, ...o });

S('nine-hours', 'A month in nine hours', 'Nine hours', 'hook', {
  hero: true,
  say: [
    'A billion pixels of the Carina Nebula. Nine hours to shoot.',
    'Earlier telescopes would have needed more than a month for a patch this size, this sharp.',
    "And the mirror that did it is no bigger than Hubble's.",
  ],
  see: [
    [0, "NASA's Roman image of the Carina Nebula fills the frame as a taped print."],
    [0, 'An amber counter top right lands 9 h.', 'Nine'],
    [1, 'Under it a second value, > 1 month, struck through.', 'month'],
    [2, 'The print slides back a little; a mirror disc outline begins to draw at centre.', 'mirror'],
  ],
  onScreen: ['9 h', '> 1 month'],
  purpose: 'The result and the time contrast in the first five seconds (title T1), then the tension: a Hubble-sized mirror.',
  establishes: ['Roman shot a billion-pixel Carina image in 9 hours', 'Its mirror is Hubble-sized'],
  link: 'How can the same mirror do that?',
  keep: ['The amber counter sits top right'],
});
S('the-spy-mirror', 'A second-hand spy mirror', 'Spy mirror', 'hook', {
  say: [
    "Two point four metres across, exactly like Hubble's. And it isn't even new.",
    "In twenty twelve, America's spy-satellite agency, the National Reconnaissance Office, told NASA it had two telescopes it no longer needed.",
    'NASA used one of them, had the mirror reshaped and resurfaced, and built Roman around it.',
    'So how does a second-hand mirror see two hundred times more sky in one shot? Mostly, a camera made of eighteen chips. And then a link that can carry the flood home.',
  ],
  see: [
    [0, 'Two mirror discs of equal size side by side, tagged Hubble 2.4 m and Roman 2.4 m; held.'],
    [1, "The discs clear; NASA's photo of Roman's primary mirror lands as a print; an NRO · 2012 tag stamps on it.", 'Reconnaissance'],
    [3, 'The goal note pins top centre; three figures land on it one by one: ×200 sky, 300 MP, 1.4 TB/day.', 'two'],
  ],
  onScreen: ['2.4 m', 'NRO · 2012', '×200 sky', '300 MP', '1.4 TB/day'],
  purpose: 'The spy-mirror twist (title T2) and the promise before 0:45: 200× from eighteen chips, and the data link.',
  assumes: ['Its mirror is Hubble-sized'], establishes: ['The mirror came from the NRO in 2012', 'The goal note: ×200 sky, 300 MP, 1.4 TB/day'],
  link: 'Start with what Hubble has.',
  keep: ['Goal note top centre with three figures; it returns at the end'],
});
S('one-chip', "Hubble's one chip", 'One chip', 'camera', {
  say: [
    "Here is Hubble's infrared camera, the one it uses to see through dust.",
    "One chip, a thousand pixels by a thousand: about one megapixel, half the camera of the first iPhone. Its whole view of the sky is a square about a fourteenth of the Moon's width.",
  ],
  see: [
    [0, 'One square detector tile lands centre, tagged Hubble WFC3/IR.'],
    [1, 'The tag adds 1024 × 1024 · 1 MP.', 'megapixel'],
    [1, "The tile's sky footprint: a small bright square beside a full-Moon disc, about a fourteenth of its width.", 'view'],
  ],
  onScreen: ['Hubble WFC3/IR', '1024 × 1024', '1 MP'],
  purpose: "The baseline: Hubble's infrared camera is one 1-megapixel chip with a tiny view.",
  establishes: ["Hubble's IR camera is one 1 MP chip", 'Its view is a fourteenth of the Moon wide'],
  link: "Now Roman's.",
});
S('eighteen-chips', 'Eighteen chips', '18 chips', 'camera', {
  hero: true,
  say: [
    "Roman's camera puts eighteen chips side by side in an arch.",
    'Each one is four thousand pixels by four thousand, almost seventeen megapixels, with pixels just ten micrometres across. Together: three hundred million pixels.',
    "Each pixel sees a slightly smaller sliver of sky than Hubble's, so the picture is at least as sharp; there are just three hundred times more of them.",
    "One shot covers more sky than the full Moon. Hubble's infrared camera would need about two hundred shots for the same patch.",
  ],
  see: [
    [0, "NASA's photo of the Wide Field Instrument's focal plane: eighteen chips in an arch."],
    [1, 'One chip is tagged 16.7 MP · 10 µm; the counter runs to 300 MP.', 'Together'],
    [2, "The photo clears to the drawn arch of eighteen tiles; Hubble's one-chip square sits on it for scale.", 'sliver'],
    [3, "The Moon disc appears behind; the arch's sky footprint is bigger than it.", 'Moon'],
    [3, 'The Hubble square tiles across the arch as one grid fill while × 217 counts up.', 'two'],
  ],
  onScreen: ['16.7 MP', '10 µm', '300 MP', '× 217'],
  composition: 'Three held beats, each cleared before the next: the photo, the arch with the Hubble square and the Moon, the grid fill.',
  purpose: 'The core mechanism: same sharpness per pixel, 300× the pixels, so ~200× the sky per shot.',
  assumes: ["Hubble's IR camera is one 1 MP chip"], establishes: ['300 MP from 18 chips', 'One shot covers more sky than the Moon, ~200 Hubble shots'],
  link: 'And they all see in infrared.',
});
S('infrared', 'Why infrared', 'Infrared', 'light', {
  say: [
    'And all three hundred million of those pixels see in infrared, not visible light. Why? Two reasons.',
    'Dust: clouds like Carina\'s block visible light, and infrared slips through.',
    'And distance: as the universe expands, light from far galaxies is stretched on its way, so their visible light arrives as infrared.',
  ],
  see: [
    [1, "A visible-light view of a Carina region beside Roman's infrared one: dark dust on the left, stars behind it on the right."],
    [2, "A far galaxy's light drawn as a wave crossing the frame, its waves stretching from blue to red as it travels.", 'stretched'],
  ],
  purpose: 'Two reasons for infrared, each shown: dust, and light stretched by expansion.',
  establishes: ['Infrared sees through dust', 'Far galaxies arrive in infrared'],
  link: 'But infrared has a catch.',
});
S('cold', 'Kept cold', 'Cold', 'light', {
  say: [
    'But anything warm glows in infrared, the chips included.',
    "So they run at about minus one seventy-eight Celsius, so their own warmth doesn't drown out the stars.",
  ],
  see: [
    [0, "NASA's photo of one H4RG-10 detector chip, a warm haze glowing over it."],
    [1, '−178 °C lands; the haze fades and faint stars come up through it.', 'minus'],
  ],
  onScreen: ['H4RG-10', '−178 °C'],
  purpose: 'Why the camera is so cold.',
  establishes: ['The chips run at about −178 °C'],
  link: 'One shot is wide; then it repeats.',
});
S('mosaic', 'Shot after shot', 'Mosaic', 'survey', {
  say: [
    "One shot is wide. Roman's real trick is taking it again and again.",
    "The picture of our galaxy's core is a mosaic of twenty-eight fields: three hundred million stars.",
    'The Large Magellanic Cloud took more than a full day through eight filters and filled two and a half terabytes.',
    'Wide shots, one after another: NASA says that lets Roman survey the sky up to a thousand times faster than Hubble.',
  ],
  see: [
    [1, "NASA's Milky Way core mosaic full frame; the 28 field outlines draw on over it one after another; 28 fields and 300,000,000 stars land."],
    [2, 'It clears to the Large Magellanic Cloud print; 28 h · 8 filters · 2.5 TB land.', 'Large'],
    [3, 'It clears; one value lands centre: up to ×1,000 survey speed vs Hubble.', 'thousand'],
  ],
  onScreen: ['28 fields', '300,000,000 stars', '28 h · 8 filters · 2.5 TB', '×1,000'],
  purpose: 'Survey speed: wide shots repeated, and the 1,000× set up before the close.',
  establishes: ['Mosaics of many shots', 'Up to 1,000× faster surveys than Hubble (NASA)'],
  link: 'All of it has to come home.',
});
S('the-link', 'The link home', 'Link', 'survey', {
  say: [
    'All of that has to come home.',
    'Every day Roman sends down about one point four terabytes to dishes in New Mexico, Australia and Japan. More than any NASA astrophysics mission before it.',
  ],
  see: [
    [0, "NASA's artwork of Roman; a beam runs from it to a large Earth at centre."],
    [1, 'Three pins land on Earth: New Mexico, Australia, Japan; 1.4 TB/day and 500 Mb/s land.', 'Mexico'],
  ],
  onScreen: ['1.4 TB/day', '500 Mb/s', 'New Mexico', 'Australia', 'Japan'],
  purpose: 'The third figure of the goal note: the data link.',
  establishes: ['1.4 TB a day to three ground stations'],
  link: 'Why build it this way?',
});
S('why-wide', 'Why wide', 'Why wide', 'close', {
  say: [
    "Why build a survey machine instead of a sharper eye? Because what it's hunting is rare.",
    "In the galaxy's core it will monitor hundreds of millions of stars, watching for the tell-tale flicker that gives away a planet.",
    'And far out, it will map so much of the universe that one survey, at full resolution, would fill more than half a million four-K TVs.',
  ],
  see: [
    [1, 'The galaxy-core print; one star brightens and fades while a light curve rises and falls under it.', 'flicker'],
    [2, 'It clears to the Abell 3128 image, which zooms out into a wall of 4K screens; a counter runs to 500,000.', 'half'],
  ],
  onScreen: ['500,000 × 4K'],
  purpose: 'The payoff: what a wide eye is for.',
  link: 'Back to the mirror.',
});
S('callback', 'Same eye, more sky', 'Callback', 'close', {
  say: [
    "The same size of mirror as Hubble, handed down by a spy agency. Three hundred times the pixels, kept cold, and a link that brings a terabyte and a half home every day.",
    "Surveys up to a thousand times faster than Hubble's, with the same sharp eye.",
  ],
  see: [
    [0, "The two equal mirror discs return; the goal note's three figures light one by one."],
    [1, 'The Roman side opens into the full Carina picture, the last frame.', 'Surveys'],
  ],
  purpose: 'Close on the opening picture with the three figures paid off.',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: WPM });

const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'mixed',
  title: "NASA's New Telescope Did a Month's Work in 9 Hours",
  kicker: '5 minutes · how the Roman Space Telescope sees 200 times more sky than Hubble with the same size of mirror',
  lede: "NASA's Roman Space Telescope shot a billion-pixel Carina Nebula in nine hours, with a mirror the size of Hubble's, handed down by a spy agency. The answer is a 300-megapixel infrared camera of eighteen chips, kept at −178 °C, shot after shot, with 1.4 TB a day sent home.",
  source: 'Planned by hand on 2026-12-08 from docs/roman-telescope/plan.md (script v2.1, facts with sources). Source: scripts/roman/board.mjs.',
  duration,
  legend: [
    { color: '#171917', label: 'Charcoal with a faint grid: the ground' },
    { color: '#F1EBDC', label: 'Off-white paper: prints of NASA images, tags, tiles' },
    { color: '#F2A21E', label: 'Amber, the accent: counters, outlines, the goal note figures' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'print', name: 'NASA print', means: 'a real NASA image (public domain) as a taped paper print' },
    { id: 'counter', name: 'Counter', means: 'amber monospaced values top right' },
    { id: 'goal-note', name: 'Goal note', means: 'a small note pinned top centre with three figures: ×200 sky, 300 MP, 1.4 TB/day' },
    { id: 'tile', name: 'Detector tile', means: 'a square chip tile with a soft shadow; Hubble has one, Roman eighteen in an arch' },
    { id: 'moon', name: 'Moon disc', means: 'a pale full-Moon disc used as the size of sky' },
  ],
  production: {
    heroShots: [
      { title: 'Nine hours', text: 'nine-hours: the Carina print full frame with 9 h; also the thumbnail (a Hubble square inside it, at least 1/12 of the frame wide).' },
      { title: 'Eighteen chips', text: 'eighteen-chips: the arch with the Hubble square tiled across it, × 217.' },
    ],
    continuity: [
      "One ground: charcoal with a faint grid (the compression video's machine). NASA images as taped prints; real photos over drawings.",
      'Text on screen is values and names only; no caption repeats the narration. No chapter headings, no wordmark.',
      'Nothing on screen under 3 s. One event at a time, subject central and largest; leftovers cleared.',
      'No people, no hands.',
    ],
    openQuestions: ["Find NASA's photos: WFI focal plane, H4RG-10 detector, primary mirror, Roman artwork; a matched visible/infrared Carina pair if one exists."],
  },
  brief: {
    topic: "How NASA's Roman Space Telescope sees about 200 times more sky than Hubble per shot with a mirror the same size: an eighteen-chip, 300-megapixel infrared camera kept cold, shot after shot, and a 1.4 TB-a-day link home.",
    objective: "The viewer can say where Roman's mirror came from, why one Roman shot covers ~200 Hubble infrared shots (pixel count, not mirror size), why the camera is infrared and cold, and what a wide survey is for.",
    minutes: 4, language: 'English',
    audience: {
      profile: 'curious-about-how-computers-work', name: 'Curious about how computers work',
      knows: ['What a camera sensor and megapixels are', 'Hubble, roughly'],
      newTo: ['Field of view against sharpness', 'Infrared detectors and cooling', 'Survey telescopes'],
    },
    notes: [
      'FAST NEWS EXPLAINER (docs/youtube-research/2026-12-08-boosted-48h.md): publish by 2026-12-10/11. Numbers only from docs/roman-telescope/plan.md Facts.',
      'Do not credit the 200× to focal length: it comes from the chips (300× pixels × (0.11/0.13)²).',
    ],
    facts: [
      { statement: 'All numbers: docs/roman-telescope/plan.md Facts table (NASA, STScI, Planetary Society; checked 2026-12-08).', status: 'checked' },
    ],
  },
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
