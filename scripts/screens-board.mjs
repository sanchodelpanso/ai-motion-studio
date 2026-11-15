// "Every Screen Type Explained": the storyboard, planned by hand (2026-11-15) on the creator's blueprint and imported
// through the API.     node scripts/screens-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// One test picture for the whole video: a gold crescent moon in black space, on six screens standing in an arc on a
// cream stage. Whenever black is being tested the stage dims to a darkroom. Every technology is built on one rig, a
// pixel with three slots behind it (back: the light; middle: the shutter; front: the colour glass), and each is one
// change to that rig; OLED and MicroLED throw the back two slots away. Purely technical: no prices, no buying advice.
// Pure red, green and blue belong to the subpixels and their light alone.
// The brief is final from the first import (the server refuses a changed brief): later facts go in production notes.
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'every-screen-type-explained';
const CHAPTERS = [
  ['hook', 'Lights out', '#C9A227'], ['pixel', 'Three lights', '#8E8E93'], ['lcd', 'LCD', '#6F7780'], ['led', 'LED', '#9CA3AF'],
  ['qled', 'QLED', '#B7A26A'], ['miniled', 'Mini-LED', '#5E6B7A'], ['oled', 'OLED', '#1E1E1E'], ['microled', 'MicroLED', '#3A3F47'], ['close', 'Two ideas', '#C9A227'],
];
const RIG = 'The locked rig view: 45° from above and to the side';
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── LIGHTS OUT ─────────────────────────────
S('six-screens', 'Six screens, one picture', 'Six screens', 'hook', {
  camera: ['The whole stage: six tall screens in a shallow arc', 'Slightly above eye level, straight on to the arc', 'A slow push of about 8% toward the middle of the arc', 'Opens the video'],
  say: ['Six screens. One picture.', 'In a bright room, you would struggle to tell them apart.', 'So turn the lights off.'],
  see: [
    [0, 'A wide cream stage under soft studio light. Six tall, thin screens stand in a shallow arc, each in a charcoal frame on a low silver foot. All six show the same picture: a gold crescent moon in black space.'],
    [1, 'The camera drifts along the arc. On every screen the moon is the same gold and the space round it looks black: nothing to choose between them.', 'struggle'],
    [2, 'The studio light begins to fall.', 'lights'],
  ],
  onScreen: [],
  composition: 'The arc fills the width of the frame, the six moons level with each other; the cream stage floor runs toward the camera.',
  purpose: 'Sets up the test: the same picture on six screens that look alike in a lit room.',
  assumes: [], establishes: ['Six screens show the same picture', 'In a lit room they look the same'],
  link: 'What happens in the dark?',
  keep: ['Six screens, the same moon on each', 'Fixed order left to right: LCD, LED, QLED, Mini-LED, OLED, MicroLED (not named yet)'],
});
S('lights-out', 'Two of them vanish', 'Lights out', 'hook', {
  hero: true,
  camera: ['The same arc, in the dark', 'Slightly above eye level, straight on to the arc', 'Holds; a small drift toward the two screens on the right as they vanish', 'The stage light falls to black; no cut'],
  say: [{ pause: 'The stage goes dark.', seconds: 1.5 }, 'Three of them were never showing black at all. They glow.', 'One has a ghost of light around the moon.', 'And two have vanished. Only the moon is left, hanging in the dark.', 'Same picture. Six different machines. And the whole difference is where the light comes from.'],
  see: [
    [0, 'The stage falls to near-black. The floor, the frames and the feet are gone.'],
    [1, 'The first three screens stand out as whole glowing rectangles of milky blue-grey, the moon inside each: their black was light all along.'],
    [2, 'The fourth is black at its edges, but a soft, square-cornered patch of grey sits round its moon.', 'ghost'],
    [3, 'The fifth and sixth have no rectangle at all. Two gold moons hang in the dark with nothing round them.', 'vanished'],
    [4, 'A small white name plate lights under each screen, left to right: LCD, LED, QLED, MINI-LED, OLED, MICROLED.', 'Six'],
  ],
  onScreen: ['LCD', 'LED', 'QLED', 'MINI-LED', 'OLED', 'MICROLED'],
  composition: 'The same framing as the lit stage, so the only change is the light. The two vanished screens are at the right.',
  purpose: 'The hook: in the dark the six are plainly different, and two of them show true black.',
  assumes: ['Six screens, one picture'], establishes: ['Three screens glow where they should be black', 'One has a halo round the moon', 'Two show true black', 'The six names'],
  link: 'To see why, go closer than any eye can.',
  keep: ['Screens 1–3 glow all over; 4 has a halo; 5 and 6 vanish', 'The moon is equally gold on all six'],
});

// ───────────────────────────── THREE LIGHTS ─────────────────────────────
S('into-the-moon', 'The picture falls apart', 'Pixels', 'pixel', {
  camera: ['The rim of the moon on the first screen, then its pixels', 'Square-on to the screen', 'One unbroken push into the rim of the moon until single pixels fill the frame', 'The stage light comes back up as the camera moves in on the first screen'],
  say: ['Go close enough to any of them, and the picture falls apart into dots.', 'A 4K screen has more than eight million. And each dot is really three lights: one red, one green, one blue.'],
  see: [
    [0, 'The camera closes on the bright rim of the moon on the first screen. The smooth curve becomes a staircase of small gold squares against black squares.', 'falls'],
    [1, 'A count runs up beside the grid: 8,294,400.', 'eight'],
    [1, 'Closer still: every gold square is three upright bars side by side, a bright red one, a slightly dimmer green one and a faint blue one. In the black squares all three bars are dark.', 'three'],
  ],
  onScreen: ['8,294,400 PIXELS'],
  composition: 'The rim of the moon runs diagonally through the frame: gold pixels on one side, black on the other.',
  purpose: 'A picture is a grid of pixels, and a pixel is three lights.',
  assumes: ['The moon on the screens'], establishes: ['A screen is millions of pixels', 'Each pixel is three lights: red, green, blue'],
  link: 'Take one of them out and look at it.',
  keep: ['Three bars per pixel, in the order red, green, blue', 'A gold pixel is bright red and green with a little blue'],
});
S('three-lights', 'Red, green, blue', 'Mixing', 'pixel', {
  camera: ['One pixel, lifted out of the screen onto the stage', 'Three-quarter from above', 'Follows the pixel out to the front of the stage; holds', 'The camera pulls back with the pixel as it leaves the screen'],
  say: ['They are too small for your eye to separate, so it blends them.', 'Red and green together: yellow. All three: white. All three off: black.', 'So a screen has one job: set the brightness of every one of these lights, sixty times a second.', 'And there are only two ways anyone has found to do it.'],
  see: [
    [0, 'One pixel slides forward out of the screen and grows until it stands on the stage like a small window of three glass bars. Beside it, a round swatch shows what the eye sees from far away.'],
    [1, 'Under each bar is a small dial with its value. Red and green turn up to 255, blue stays at 0: the swatch is yellow. All three at 255: white. All three at 0: the bars and the swatch go dark.', 'Red'],
    [2, "The dials set themselves to the moon's gold (255, 200, 60), then step through other values quickly, a small counter beside them ticking 60 a second.", 'brightness'],
    [3, 'The pixel settles at the front of the stage on a low charcoal rail. Behind it on the rail, three empty slots.', 'two'],
  ],
  onScreen: ['255', '0', 'R', 'G', 'B', '60 × A SECOND'],
  composition: 'The pixel left of centre, the swatch to its right at the same height, the dials in a row under the bars.',
  purpose: 'How three lights make any colour, and the one job of every screen: setting their brightness.',
  assumes: ['A pixel is three lights'], establishes: ['The eye blends the three lights', 'Yellow = red + green, white = all three, black = none', 'A screen sets each light sixty times a second', 'There are two ways to do it'],
  link: 'The first way.',
  keep: ['Dial values run 0 to 255', 'All three off = black'],
});

// ───────────────────────────── LCD ─────────────────────────────
S('the-lamp', 'A lamp that never turns off', 'The lamp', 'lcd', {
  camera: ['The rig: one pixel with three slots behind it', RIG, 'Settles into the rig view and stays there', 'A short move round the pixel into the rig view'],
  say: ['The first way starts with a lamp that never turns off.', 'Spread its light evenly behind the whole screen, and put coloured glass in front: red, green, blue, for every pixel.', 'Now every pixel is white, all the time. To make a picture, you have to block that light. Pixel by pixel.'],
  see: [
    [0, "The rig, seen from the side: the pixel's three coloured panes stand in the front slot. Into the back slot slides a white fluorescent tube in a silver trough, and lights: warm white, steady.", 'lamp'],
    [1, 'A frosted sheet drops in front of the tube and the glare becomes one even glowing wall. Its light passes through the three panes and comes out red, green and blue.', 'Spread'],
    [2, 'The swatch beside the rig shows what this pixel gives: plain white. The middle slot of the rail stands empty, outlined, waiting.', 'white'],
  ],
  onScreen: ['LAMP', 'COLOUR GLASS'],
  composition: 'The three slots in a row along the rail, light travelling from the back slot at the upper left to the front slot at the lower right; the swatch at the far right.',
  purpose: 'Builds the rig: a lamp that is always on behind coloured glass. The picture has to come from blocking.',
  assumes: ['A screen sets the brightness of three lights'], establishes: ['An LCD starts with a lamp that is always on', 'Coloured glass in front makes red, green and blue', 'The picture is made by blocking light'],
  link: 'What goes in the middle slot?',
  keep: ['Back slot: the light. Middle slot: empty here. Front slot: the colour glass', 'The lamp never dims'],
});
S('two-fences', 'Two fences and a twist', 'The crystal', 'lcd', {
  camera: ['The middle slot of the rig, close', `${RIG}, pushed in`, 'A slow push to the middle slot; holds', 'Stays on the rig'],
  say: ['The block is made of two filters. Each works like a fence: only light lined up with its slots gets through.', 'Set the second fence at a right angle to the first, and nothing passes. Darkness.', 'Unless something turns the light in between. That something is a liquid crystal: a layer of rod-shaped molecules that twists the light a quarter turn, so it slips straight through.'],
  see: [
    [0, 'A thin dark sheet slides into the middle slot: a fence of fine upright slots. The white glow reaching it is drawn as a loose bundle of ribbons lying at every angle; only the upright ribbon comes out the other side.', 'fence'],
    [1, 'A second sheet slides in a little further on, its slots lying flat. The upright ribbon meets it and stops. The panes go dark; the swatch goes black.', 'second'],
    [2, 'Between the two fences slides a clear layer filled with small rods, each turned a little further than the one before, like a spiral stair. The ribbon enters upright, follows the rods round a quarter turn, arrives lying flat and passes the second fence. The panes light again.', 'liquid'],
  ],
  onScreen: ['FILTER 1', 'FILTER 2', 'LIQUID CRYSTAL'],
  composition: 'The three sheets of the middle slot stand far enough apart to see the ribbon between them; the lamp glows at the left edge, the panes at the right.',
  purpose: 'The real mechanism of an LCD: two crossed polarising filters and a crystal layer that twists the light between them.',
  assumes: ['Light must be blocked'], establishes: ['Two crossed filters block all light', 'A liquid crystal layer twists the light so it passes'],
  link: 'And the twist can be switched off.',
  keep: ['First fence upright, second flat', 'The ribbon turns a quarter turn inside the crystal'],
});
S('the-shutter', 'A shutter with no moving parts', 'The shutter', 'lcd', {
  camera: ['The crystal layer, then the whole rig', `${RIG}, pushed in, then eased back`, 'Holds close on the crystal; eases back to the whole rig on "three"', 'Stays on the rig'],
  say: ['Now put a voltage across the crystal. The molecules stand up straight, the twist is gone, and the light is blocked again.', 'A little voltage, a little less light. That is a shutter with no moving parts.', 'A liquid crystal display, an LCD, puts three of them in every pixel, one behind each colour.'],
  see: [
    [0, "Two fine gold contacts touch the crystal layer and a small dial beside them turns up: 5 V. The rods swing round to point straight along the light's path. The ribbon goes through untwisted, meets the flat fence and stops. The panes go dark.", 'voltage'],
    [1, 'The dial eases back: 2 V. The rods lean halfway, a thinner ribbon gets through, the panes glow at half strength. As the dial moves up and down, the panes follow.', 'little'],
    [2, "The whole rig again. The middle slot is now three shutters side by side, one behind each pane, each with its own dial. They set themselves: red open, green nearly open, blue almost shut. The swatch shows the moon's gold. A tag settles on the rig: LCD.", 'three'],
  ],
  onScreen: ['5 V', '2 V', 'LCD'],
  composition: 'Close on the crystal for the first two lines; then the whole rig, three shutters in the middle slot lined up with the three panes.',
  purpose: 'The shutter: voltage untwists the crystal and dims the light. Three per pixel make an LCD.',
  assumes: ['The twist lets light through'], establishes: ['Voltage straightens the crystal and blocks the light', 'Part voltage gives part light', 'An LCD has three shutters in every pixel'],
  link: 'So what happens when the picture should be black?',
  keep: ['More voltage = less light', 'Gold = red open, green nearly open, blue almost shut'],
});
S('grey-black', 'Black is a grey glow', 'The leak', 'lcd', {
  hero: true,
  camera: ['The whole rig, then the first screen behind it', RIG, 'Holds on the rig as the stage dims; lifts to the first screen at the back of the stage', 'Stays on the rig'],
  say: ['Now ask it for black.', 'All three shutters close. But the lamp behind them is still blazing, and no shutter is perfect. About a thousandth of the light gets through.', { pause: 'The stage light falls.', seconds: 1.2 }, 'In a lit room you would never see it. In the dark, black is a grey glow.'],
  see: [
    [0, 'All three dials go to 5 V. The panes go dark; the swatch reads black.'],
    [1, 'Behind the closed shutters the lamp burns exactly as brightly as before. A small meter beside the swatch, which read 300 NITS for white, now reads 0.3.', 'thousandth'],
    [2, 'The stage light falls to near-black.'],
    [3, 'In the dark the black pixel is not dark: an even, faint, milky blue-grey haze comes through all three panes. The camera lifts from the rig to the first screen at the back of the stage: the same haze fills its whole rectangle round the moon.', 'grey'],
  ],
  onScreen: ['300 NITS', '0.3 NITS'],
  composition: 'The rig in the lower half; when the camera lifts, the first screen fills the upper half, its glowing rectangle plain against the dark.',
  purpose: 'Why an LCD cannot show black: the lamp stays on and the shutters leak.',
  assumes: ['Three shutters per pixel', 'The lamp never turns off'], establishes: ['For black the shutters close but the lamp stays on', 'About a thousandth of the light leaks through', "In the dark an LCD's black is a grey glow"],
  link: 'The next two screens change everything except that.',
  keep: ['The lamp does not dim', 'The leak is an even haze through the whole pixel, never streaks at its edges'],
});

// ───────────────────────────── LED ─────────────────────────────
S('new-lamp', 'A new lamp', 'LEDs', 'led', {
  camera: ['The rig, its back slot', RIG, 'A small move toward the back slot, then back out as the rig thins', 'The stage light comes up; the camera returns to the rig'],
  say: ['The first of these were lit by fluorescent tubes.', 'Then the tubes were replaced by LEDs: smaller, cooler, and thin enough to hide along the edge of the screen, with a clear plate to spread their light.'],
  see: [
    [0, 'The rig in the light again. A clear glass bracket closes round the middle and front slots and holds them still, a small tag on it: UNCHANGED.'],
    [1, 'The fluorescent tube slides out of the back slot. A strip of small white LEDs slides in and lights: the same even white wall.', 'LEDs'],
    [1, 'The strip drops to the bottom edge of the slot and a thin clear plate rises in front of it, carrying the light up its whole face. The back slot is now a third as deep, and the rail closes up to match.', 'edge'],
  ],
  onScreen: ['UNCHANGED'],
  composition: 'The rig as before. The bracket round the shutters and the glass stays in place for the whole scene.',
  purpose: 'The only change from LCD to LED: the lamp.',
  assumes: ['The LCD rig'], establishes: ['Early LCDs were lit by fluorescent tubes', 'LEDs replaced them: thinner, cooler, often along the edge'],
  link: 'And that is the whole of the change.',
  keep: ['Only the back slot changes', 'The shutters and the colour glass are not touched'],
});
S('led-name', 'Only the lamp changed', 'The name', 'led', {
  camera: ['The rig and the second screen behind it', RIG, "Lifts from the rig to the second screen's name plate and back", 'Stays on the rig'],
  say: ['They were sold as LED TVs. But look at what changed: only the lamp.', 'Same fences. Same crystals. Same coloured glass. And in the dark, the same grey glow.', { pause: 'The second screen glows in the dark like the first.', seconds: 1 }],
  see: [
    [0, 'The name plate under the second screen, LED, turns over like a flap display and reads LED-BACKLIT LCD.', 'LED'],
    [1, 'On the rig, the two fences, the crystal and the panes light up one at a time inside their bracket as each is named.', 'fences'],
    [1, 'The stage dims for a moment. The shutters are closed, the LEDs burn on, and the same milky haze comes through; the meter reads 0.3 NITS. The second screen at the back glows as a whole rectangle, like the first.', 'dark'],
  ],
  onScreen: ['LED-BACKLIT LCD', '0.3 NITS'],
  composition: 'The rig below, the second screen above it; the name plate large enough to read as it turns.',
  purpose: 'An LED TV is an LCD with a different lamp, and the same black.',
  assumes: ['Only the lamp changed'], establishes: ['An LED TV is an LED-backlit LCD', 'Its black is the same glow'],
  link: 'But that new lamp has a flaw of its own.',
  keep: ['The plate reads LED-BACKLIT LCD', 'The same 0.3 nits as the LCD'],
});

// ───────────────────────────── QLED ─────────────────────────────
S('muddy-white', 'What white light is made of', 'The flaw', 'qled', {
  camera: ['One white LED from the strip, and the light it gives', 'Three-quarter from above', 'Follows one beam from the LED through a prism and along a strip', "The stage light returns; the camera moves from the rig's back slot along one beam"],
  say: ['That lamp has a flaw. A white LED is really a blue one under a coat of yellow phosphor.', 'Split its light into a rainbow: a sharp spike of blue, and a wide, soft hump of everything else.', "Red and green have to be carved out of that hump. Most of the light is wasted, and what survives isn't pure."],
  see: [
    [0, 'One LED lifts out of the strip and is cut open: a small blue-glowing chip under a dome of yellow material. Together they look white.', 'blue'],
    [1, 'Its beam passes through a glass prism and fans out along a white strip on the stage as a rainbow. Above the strip the strength of each colour stands up as a curve: one tall narrow spike at blue, then a low wide hump across green, yellow and red.', 'rainbow'],
    [2, 'The red and green panes from the rig come down on the strip and each keeps only its slice of the hump: wide, shallow slices. Two swatches show what they give: an orange-tinged red and a yellowish green. The rest of the hump, most of it, fades out.', 'carved'],
  ],
  onScreen: ['WHITE LED', 'BLUE CHIP', 'YELLOW PHOSPHOR'],
  composition: 'The LED at the left, the prism in the middle, the strip running to the right with the curve standing above it.',
  purpose: 'Why LED-lit colour is impure: white LED light is a blue spike and a broad hump.',
  assumes: ['LED-backlit LCD'], establishes: ['A white LED is a blue LED under yellow phosphor', 'Its light is a blue spike and a broad hump', 'The glass wastes most of it and the colours are not pure'],
  link: 'What if the light arrived already sorted?',
  keep: ['One sharp blue spike, one wide hump', 'The filtered red and green look dull'],
});
S('quantum-dots', 'Size sets the colour', 'Quantum dots', 'qled', {
  hero: true,
  camera: ['A clear sheet of quantum dots, then two dots very close', 'Three-quarter, then close and square-on', 'Pushes into the sheet until single dots fill the frame', 'A sheet slides across the frame and the camera goes into it'],
  say: ['The fix is a sheet of quantum dots: crystals a few millionths of a millimetre across.', 'Shine blue light on one, and it glows in a single exact colour, set by nothing but its size.', 'Small dots glow green. Bigger ones glow red.'],
  see: [
    [0, 'A thin clear sheet slides in across the stage, full of fine specks. The camera goes in until the specks are small faceted crystals, in two sizes.', 'quantum'],
    [1, 'A ray of blue light strikes one crystal. The crystal takes it in and gives out a different colour, a single clean one. On the strip behind, its light is one needle-thin spike.', 'glows'],
    [2, 'A small crystal, marked 3 NM, glows pure green. A larger one beside it, marked 7 NM, glows pure red. The same blue ray falls on both.', 'Small'],
  ],
  onScreen: ['3 NM', '7 NM'],
  composition: 'Two crystals side by side fill the frame, the small one left, the large one right, the blue ray coming in from the upper left.',
  purpose: 'What a quantum dot is: a crystal whose size sets the colour it gives out.',
  assumes: ['The hump of white light'], establishes: ['A quantum dot turns blue light into one exact colour', 'Its size sets the colour: small green, larger red'],
  link: 'Put that sheet in the rig.',
  keep: ['Blue light goes in', 'Small = green, large = red'],
});
S('three-spikes', 'Three clean spikes', 'QLED', 'qled', {
  camera: ['The rig with the sheet in it, the strip, then the third screen', RIG, 'Pulls back out of the sheet to the rig; a glance across to the strip; lifts to the third screen', 'Pulls back out of the sheet into the rig'],
  say: ['So light them with pure blue LEDs.', 'Now the light arrives as three clean spikes. The glass barely has to cut. The colours are purer, and the screen is brighter.', 'That is QLED. But look at what is still there: a lamp, and shutters. Its black still glows.'],
  see: [
    [0, "In the rig's back slot the white LEDs turn blue, and the dot sheet slides in just in front of them, inside the same slot. Behind the sheet the light is blue; in front of it, white again.", 'blue'],
    [1, "On the strip the curve is drawn again: three tall narrow spikes, blue, green and red, with nothing between them. The panes come down on it and keep almost all of each spike. The two swatches turn a deep clean red and a clean green; the moon's gold on the rig's swatch grows richer, and the meter climbs from 300 to 500 NITS.", 'three'],
    [2, 'A tag settles on the rig: QLED. Then the stage dims: shutters closed, the lamp still on, the same haze through the panes. The third screen at the back glows as a whole rectangle.', 'still'],
  ],
  onScreen: ['QLED', '500 NITS'],
  composition: 'The rig at the lower left, the strip with its three spikes at the right; the third screen above when the camera lifts.',
  purpose: 'QLED: blue LEDs and a quantum dot sheet give three pure colours. It is still an LCD, with the same black.',
  assumes: ['Quantum dots', 'The LCD rig'], establishes: ['QLED = blue LEDs + a quantum dot sheet', 'Three pure spikes: purer colour and more light', 'It still has a lamp and shutters, so its black still glows'],
  link: 'The next one goes after the glow.',
  keep: ['Three spikes, no hump', 'The shutters and the leak are unchanged'],
});

// ───────────────────────────── MINI-LED ─────────────────────────────
S('zones', 'A lamp in two thousand pieces', 'Zones', 'miniled', {
  camera: ['The fourth screen, opened to show its backlight', 'Three-quarter from above', 'Travels from the rig to the fourth screen; holds as its front layers swing open', 'The stage light returns; the camera travels from the rig to the fourth screen'],
  say: ['Mini-LED goes after the glow itself.', 'Shrink the LEDs until thousands of them fit behind the screen, and wire them into zones that dim on their own.'],
  see: [
    [0, 'The fourth screen. Its shutter and colour layers swing aside in one piece, like a door, and behind them is the lamp: a board with a few dozen LEDs, all lit.'],
    [1, 'Each LED splits into many, and again, until the board is a field of pinpoint lights. Fine lines divide the field into a grid of small squares; a count beside it: 2,000 ZONES. The squares dim and brighten one after another in a ripple: each is its own.', 'thousands'],
  ],
  onScreen: ['2,000 ZONES'],
  composition: 'The backlight board square to the camera and filling the frame; the swung-open front layers stand at its right edge.',
  purpose: 'Mini-LED: the lamp becomes thousands of tiny LEDs in zones that dim separately.',
  assumes: ['The glow comes from a lamp that is always on'], establishes: ['Mini-LED has thousands of tiny LEDs behind the screen', 'They are grouped into zones that dim on their own'],
  link: 'Show it the moon.',
  keep: ['A regular grid of zones', 'Each zone dims by itself'],
});
S('moon-zones', 'Nothing to leak', 'True black, in places', 'miniled', {
  hero: true,
  camera: ['The backlight, then the picture in front of it', 'Three-quarter from above', 'Holds as the front layers swing shut and the stage dims', 'Stays on the fourth screen'],
  say: ['Behind the moon, the zones light up. Behind the sky, they switch off.', 'And a shutter with no light behind it has nothing to leak. That part of the picture is truly black.'],
  see: [
    [0, 'The picture is laid faintly over the backlight. The zones under the crescent stay lit; every zone under the sky goes dark. What is left lit is a blocky, stepped copy of the moon.', 'moon'],
    [1, 'The front layers swing shut and the stage dims. From the front, the sky far from the moon is black: no rectangle, no haze. A meter over that part reads 0 NITS.', 'nothing'],
  ],
  onScreen: ['0 NITS'],
  composition: 'The lit zones make a rough crescent in the middle of the dark board.',
  purpose: 'Why zones give real black: no light behind the shutters, so nothing leaks.',
  assumes: ['Zones dim on their own', 'Shutters leak'], establishes: ['Zones behind dark parts of the picture switch off', 'Where a zone is off, black is true black'],
  link: 'But look at the edge of the moon.',
  keep: ['Only the zones under the moon are lit', '0 nits far from the moon'],
});
S('halo', 'A zone is not a pixel', 'The halo', 'miniled', {
  camera: ['The tip of the crescent, very close', 'Square-on to the screen', 'Pushes into the tip of the moon until both the zone grid and the pixel grid read', 'Pushes in on the moon without a cut'],
  say: ['But a zone is not a pixel. This screen has eight million pixels and two thousand zones, so every zone sits behind about four thousand pixels.', 'Light one for the edge of the moon, and it lights the sky beside it too. The shutters leak, and the moon wears a halo.'],
  see: [
    [0, 'Close on the tip of the crescent. Two grids show at once: the fine grid of pixels and, behind it, the far coarser squares of the zones. One zone is outlined and counted: 4,147 PIXELS.', 'four'],
    [1, "That zone is lit because the moon's tip crosses one corner of it. Across the rest of the square the pixels are sky, their shutters shut, and the milky haze comes through: a faint grey square hanging off the tip of the moon. Along the whole edge the squares join into a stepped halo. The name plate under the screen: MINI-LED.", 'halo'],
  ],
  onScreen: ['4,147 PIXELS', 'MINI-LED'],
  composition: "The moon's tip enters from the lower left; the outlined zone sits half over the moon and half over the sky.",
  purpose: 'The limit of zones: each is far bigger than a pixel, so bright edges get a halo.',
  assumes: ['Zones', 'The leak'], establishes: ['A zone covers about four thousand pixels', 'A lit zone leaks through the dark pixels beside a bright one: a halo'],
  link: 'Four screens now. Look at what they share.',
  keep: ['The halo is square-stepped, following the zones', 'The haze is the same leak as before'],
});

// ───────────────────────────── OLED ─────────────────────────────
S('throw-it-away', 'Stop blocking', 'The turn', 'oled', {
  hero: true,
  camera: ['Four small rigs in a row, then the main rig', `${RIG}, wider`, 'Pulls back to the four small rigs; then closes on the main rig as its slots fall away', 'The camera pulls back from the fourth screen to the front of the stage as the light returns'],
  say: ['Four screens, one idea: a lamp, and something to block it.', 'And all four share one weakness, because blocking is never perfect.', 'So stop blocking. Throw away the lamp. Throw away the shutters.', { pause: 'The back and middle slots slide out and fall away.', seconds: 1.2 }, 'And make the pixel itself the light.'],
  see: [
    [0, 'The stage in the light. Four small copies of the rig stand in a row, tagged LCD, LED, QLED, MINI-LED: a tube, a strip, a blue strip with its dot sheet, a grid of tiny lights. Behind each one, the same shutters and the same glass.'],
    [1, 'A faint haze shows in front of all four at once.', 'weakness'],
    [2, 'On the main rig the back slot slides out with its lamp and drops off the end of the rail. The middle slot follows, with its fences and its crystal.', 'Throw'],
    [3, 'The rail closes up. Only the front slot is left: three panes, dark, with nothing behind them.'],
    [4, 'The three panes begin to glow by themselves: red, green, blue.', 'pixel'],
  ],
  onScreen: ['LCD', 'LED', 'QLED', 'MINI-LED'],
  composition: 'The four small rigs along the back of the frame, the main rig in front. After the slots fall, the three panes stand alone in the middle of the frame.',
  purpose: 'The turn of the video: four screens are one idea (block a lamp). The other idea is a pixel that makes its own light.',
  assumes: ['The four rigs so far'], establishes: ['LCD, LED, QLED and Mini-LED all block a lamp', 'Blocking is never perfect', 'The other way: the pixel is the light'],
  link: 'What can glow by itself?',
  keep: ['The back and middle slots both leave', 'The panes glow with nothing behind them'],
});
S('organic', 'A film that glows', 'OLED', 'oled', {
  camera: ['The three self-lit pads, then inside the red one', `${RIG}, then close and square-on`, 'Pushes into the edge of the red pad; holds inside its film', 'Pushes into the glowing panes'],
  say: ['This is OLED. Each subpixel is a film of carbon-based molecules, hundreds of times thinner than a hair, that glows when a current runs through it.', { pause: 'The film glows red where the current passes.', seconds: 1 }, 'More current, more light.'],
  see: [
    [0, 'A tag settles on the rig: OLED. The three thick panes press flat into three paper-thin pads on a sheet of glass, a fine gold trace running to each. The camera goes into the edge of the red pad: between two thin contact layers lies a film of small ring-shaped molecules. A single hair lies beside it for scale, enormous. Current enters from one side, and where it passes the molecules give off red light.', 'film'],
    [2, 'A dial on the gold trace turns up and down; the pad brightens and dims with it. The meter follows: 100, 400, 800 NITS.', 'current'],
  ],
  onScreen: ['OLED', '800 NITS'],
  composition: 'The three flat pads in a row on their glass; in the close view the film is a thin bright line between two dark layers, the hair a huge curve behind it.',
  purpose: 'What OLED is: a thin organic film that gives light when current flows.',
  assumes: ['The pixel is the light'], establishes: ['An OLED subpixel is a thin film of carbon-based molecules', 'It glows when current flows: more current, more light'],
  link: 'And with no current?',
  keep: ['No lamp and no shutter anywhere in the frame', 'Brightness follows the current'],
});
S('true-black', 'Off means off', 'True black', 'oled', {
  hero: true,
  camera: ['The pads, then the rim of the moon on the fifth screen', `${RIG}, then square-on to the fifth screen`, 'Holds as the stage dims; travels to the fifth screen and closes on the rim of its moon; pulls back', 'Pulls back out of the film'],
  say: ['And no current, no light.', { pause: 'The stage light falls.', seconds: 1 }, 'Not a closed shutter in front of a lamp. Nothing.', 'Every one of those eight million pixels can be completely off, right beside one that is fully on. No glow. No halo.'],
  see: [
    [0, 'The dial goes to zero. The pads go dark; the meter reads 0 NITS.'],
    [1, 'The stage dims to near-black.'],
    [2, 'In the dark the pads cannot be seen at all. Nothing comes through them, because nothing is behind them.', 'Nothing'],
    [3, "The camera travels to the fifth screen and closes on the rim of its moon: gold pixels, each three lit pads, and hard against them pixels that are simply absent. The edge is a clean staircase with black beyond it. Pulling back, the moon hangs in the dark, the screen's own outline invisible.", 'beside'],
  ],
  onScreen: ['0 NITS'],
  composition: 'The rim of the moon runs diagonally through the frame exactly as in "into-the-moon": the same shot, now with nothing at all on the dark side.',
  purpose: 'Why OLED black is true black: an off pixel gives no light, and every pixel is set by itself.',
  assumes: ['OLED glows with current'], establishes: ['An OLED pixel with no current gives no light', 'Every pixel dims by itself: no glow and no halo'],
  link: 'It has a price.',
  keep: ['0 nits when off', 'No rectangle round the screen in the dark'],
});
S('wear', 'The ghost', 'Wear', 'oled', {
  camera: ['Inside the three films, then the fifth screen', 'Close and square-on, then square-on to the screen', 'Holds on the molecules as the clock runs; pulls back to the whole fifth screen', 'Pushes back into the films as the stage light returns'],
  say: ['The price is in the word organic. These molecules wear out as they shine, and the blue ones go first.', 'Hold the same bright shape on screen for thousands of hours, and those pixels fade before their neighbours. The shape stays behind as a ghost.'],
  see: [
    [0, 'Inside the three films, side by side. A clock tag beside them runs fast: 1,000 HOURS, 2,000, 3,000. One by one, molecules stop giving light and stay dark; in the blue film, far more of them than in the red or the green.', 'wear'],
    [1, 'The fifth screen, the moon where it has been all along, while the clock runs on. Then the screen is asked for plain, even grey: where the moon was, a faint darker crescent remains.', 'ghost'],
  ],
  onScreen: ['3,000 HOURS'],
  composition: 'The three films in a row with the clock above them; then the fifth screen square-on, the ghost crescent exactly where the moon has been for the whole video.',
  purpose: 'The cost of OLED: the organic film wears with use, unevenly, and leaves burn-in.',
  assumes: ['OLED is an organic film'], establishes: ['OLED molecules wear as they give light, blue fastest', 'A bright shape held for thousands of hours leaves a ghost'],
  link: 'One more kind of OLED, made from something already seen.',
  keep: ['Blue wears fastest', "The ghost is the moon's own shape"],
});
S('qd-oled', 'Blue pixels and quantum dots', 'QD-OLED', 'oled', {
  camera: ['The three pads on the rig', RIG, 'Holds', 'Returns to the rig'],
  say: ['The newest OLEDs borrow a trick you have already seen: make every pixel blue, and let quantum dots turn that blue into red and green.'],
  see: [
    [0, 'On the rig, all three pads turn blue.', 'blue'],
    [0, 'Two small patches of the dot sheet from the QLED rig slide over the first two pads: through them the blue comes out pure red and pure green. The third pad stays blue. A second tag beside OLED: QD-OLED.', 'quantum'],
  ],
  onScreen: ['QD-OLED'],
  composition: 'The three pads in a row; the two dot patches arrive from the direction of the small QLED rig at the back.',
  purpose: 'QD-OLED: blue OLED pixels with quantum dots for red and green. Ties two chapters together.',
  assumes: ['OLED', 'Quantum dots'], establishes: ['QD-OLED = blue OLED pixels + quantum dots'],
  link: 'What if the light did not wear out at all?',
  keep: ['The dot patches are the same dots as in the QLED chapter'],
});

// ───────────────────────────── MICROLED ─────────────────────────────
S('crystal', 'A crystal in place of the film', 'MicroLED', 'microled', {
  camera: ['Inside one pad', 'Close and square-on', 'Holds inside the pad as the film is replaced; pulls back to the pads as the stage dims', 'Pushes into one pad'],
  say: ['So what if a pixel could be its own light, and never wear out?', 'Swap the organic film for a crystal: the same hard stuff as an LED bulb, shrunk to less than the width of a hair.', "That is MicroLED. As black as OLED, able to shine far brighter, and it doesn't fade."],
  see: [
    [0, 'Inside the worn film: dark molecules among the lit ones.'],
    [1, 'The film is lifted out and a small solid block of crystal is set in its place, clear and hard-edged, on the same gold trace. The hair lies beside it again: the block is a third of its width, marked 0.03 MM. Current runs, and the whole block glows.', 'crystal'],
    [2, "The meter climbs past OLED's 800 to 2,000 NITS. The clock runs on: 3,000 HOURS, 30,000, and the glow does not change. Then the stage dims and the current stops: 0 NITS, nothing to see. A tag: MICROLED.", 'black'],
  ],
  onScreen: ['0.03 MM', '2,000 NITS', '30,000 HOURS', '0 NITS', 'MICROLED'],
  composition: 'The crystal block centred, the hair behind it for scale, the clock and the meter to the right.',
  purpose: 'MicroLED: the same self-lit pixel, made of an inorganic crystal that is brighter and does not wear.',
  assumes: ['OLED wears'], establishes: ['MicroLED replaces the organic film with a tiny LED crystal', 'It is as black as OLED, brighter, and does not fade'],
  link: 'So why is it not in every screen?',
  keep: ['The block is smaller than a hair', 'Nothing changes as the clock runs'],
});
S('twenty-five-million', 'Twenty-five million crystals', 'Building one', 'microled', {
  hero: true,
  camera: ['A wafer of crystals, a stamp, a bare screen panel', 'Three-quarter from above', 'Follows the stamp from the wafer to the panel and back; rises as the tiles join', 'Pulls back from one crystal to the wafer it came from as the stage light returns'],
  say: ['The problem is building one. A 4K screen needs twenty-five million of these crystals, each one grown on a wafer, lifted off, and set down in exactly the right place.', 'Get ninety-nine point nine nine percent of them right, and you still have twenty-five hundred dead dots.', 'So for now, MicroLED is built as small tiles, joined into screens the size of a wall.'],
  see: [
    [0, 'A round wafer covered in rows of the tiny crystals. A flat stamp comes down, lifts a patch of them, crosses to a bare panel of gold traces and presses them into place, row after row. A counter runs up to 24,883,200.', 'wafer'],
    [1, 'The finished panel lights white. A tag: 99.99%. Scattered across the panel are pinpoint dark spots; a second counter stops at 2,488.', 'ninety-nine'],
    [2, 'The panel is one small square tile. More tiles slide in from every side and lock edge to edge into a screen as tall as the stage, and the moon comes up on it: it is the sixth screen of the arc.', 'tiles'],
  ],
  onScreen: ['24,883,200', '99.99%', '2,488'],
  composition: 'The wafer at the left, the panel at the right, the stamp travelling between them; then the wall of tiles filling the frame.',
  purpose: 'Why MicroLED is rare: twenty-five million crystals must each be placed, almost without error.',
  assumes: ['A 4K screen has 8,294,400 pixels of three lights each'], establishes: ['A 4K MicroLED screen needs about 25 million crystals', 'At 99.99% success, about 2,500 are still dead', 'MicroLED is built as tiles joined into very large screens'],
  link: 'That is all six.',
  keep: ['24,883,200 = 8,294,400 × 3', 'The tiles become the sixth screen'],
});

// ───────────────────────────── TWO IDEAS ─────────────────────────────
S('two-ideas', 'Six names, two ideas', 'Two ideas', 'close', {
  camera: ['The whole arc, each screen with its small rig in front', 'Slightly above eye level, straight on to the arc', 'A slow move along the arc from left to right', 'Pulls back to the whole stage'],
  say: ['Six names. Two ideas.', 'Keep a lamp on, and block it. LCD. LED: a better lamp. QLED: a purer one. Mini-LED: a lamp in pieces.', 'Or make every pixel its own light. OLED. And MicroLED.', 'Each one trades something: how dark, how bright, how long it lasts.'],
  see: [
    [0, 'The stage in full light. The six screens in their arc, each with its name plate, and in front of each its own small rig on a low pedestal.'],
    [1, 'The first four rigs light in turn as they are named: the tube, the LED strip, the blue strip with its dot sheet, the grid of tiny LEDs. A thin silver band joins the four: every one has the lamp slot and the shutter slot.', 'LCD'],
    [2, 'The last two rigs light: only glowing pads, one with its film, one with its crystal. A second band joins them: no lamp, no shutter.', 'OLED'],
    [3, 'A frosted glass board rises over each screen with three bars: BLACK, BRIGHTNESS, LIFE. They fill. LCD and LED: weak black. QLED: the same black, more brightness. Mini-LED: far better black. OLED: full black, shorter life. MicroLED: full on all three.', 'trades'],
  ],
  onScreen: ['BLACK', 'BRIGHTNESS', 'LIFE', 'LCD', 'LED-BACKLIT LCD', 'QLED', 'MINI-LED', 'OLED', 'MICROLED'],
  composition: 'The arc as in the opening; the small rigs in a row in front of it, the boards in a row above.',
  purpose: 'The summary: six names are two ideas, compared by black, brightness and lifespan.',
  assumes: ['All six rigs'], establishes: ['LCD, LED, QLED and Mini-LED block a lamp', 'OLED and MicroLED make every pixel a light', 'They differ in black level, brightness and lifespan'],
  link: 'One last test.',
  keep: ['Four rigs with a lamp and shutters, two without', 'No prices and no advice on the boards'],
});
S('lights-out-again', 'Why two of them disappear', 'Lights out, again', 'close', {
  hero: true,
  camera: ['The arc in the dark, as in the opening', 'Slightly above eye level, straight on to the arc', 'Holds; the smallest drift toward the two moons on the right', 'The stage light falls to black; no cut'],
  say: ['Turn the lights off one more time.', { pause: 'The stage goes dark.', seconds: 2 }, 'Now you know why two of them disappear.'],
  see: [
    [0, 'The studio light falls, exactly as in the opening.'],
    [1, 'The same sight as the opening: three glowing rectangles, one moon with a square-stepped halo, and two moons alone in the dark. This time each small rig still shows faintly in its own light in front of its screen: three lamps burning behind shut shutters, one grid lit only under the moon, and two with nothing behind the pads.'],
    [2, 'Hold on the two moons at the right.'],
  ],
  onScreen: [],
  composition: 'The framing of "lights-out", unchanged.',
  purpose: 'The close: the opening picture again, now understood.',
  assumes: ['Everything'], establishes: ['The opening picture is explained'],
  link: 'Ends the video on the picture it began with.',
  keep: ["Exactly the opening's picture: three glow, one has a halo, two vanish"],
});

// ───────────────────────────── the board ─────────────────────────────
const { scenes: built, words, duration } = buildScenes(scenes);
const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'full-3d',
  title: 'Every Screen Type Explained',
  kicker: '8 minutes · one moon, six screens, and the two ways a pixel can make light',
  lede: 'Six screens show the same picture: a gold moon in black space. In a bright room they look alike. Turn the lights off and three of them glow grey, one puts a halo round the moon, and two vanish into the dark. Each technology is built on one rig, a pixel with a light behind it, a shutter in the middle and coloured glass in front, and each is one change to that rig: LCD, LED, QLED and Mini-LED block a lamp; OLED and MicroLED throw the lamp away and make the pixel the light.',
  source: "Planned by hand on 2026-11-15 on the creator's blueprint (one test frame, the studio dimming to a darkroom, the exploded pixel sandwich), with the LCD shown as two crossed filters and a twisting crystal, and no buying advice.",
  duration,
  legend: [
    { color: '#FFF8E7', label: 'Warm white: raw light from a lamp' },
    { color: '#2A303C', label: 'Milky blue-grey: light leaking where the picture should be black' },
    { color: '#FF2A2A', label: 'Red, green and blue: the three lights of a pixel and nothing else' },
    { color: '#1E1E1E', label: 'Charcoal, silver and frosted glass: every piece of hardware' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'stage', name: 'The stage', means: 'one wide cream stage under soft studio light where everything in the video stands; it dims to a near-black darkroom whenever black is being tested, and comes back up after', states: ['lit', 'dark'] },
    { id: 'moon', name: 'The moon', means: 'the one test picture: a gold crescent moon in black space, in the same place on every screen for the whole video' },
    { id: 'screens', name: 'The six screens', means: 'six tall thin screens in a shallow arc at the back of the stage, charcoal frames on low silver feet, always in this order from the left: LCD, LED, QLED, Mini-LED, OLED, MicroLED', states: ['lit room: alike', 'dark: 1–3 glow, 4 has a halo, 5–6 vanish'] },
    { id: 'name-plate', name: 'Name plate', means: "the small white plate under each screen with its name; it turns over like a flap display when the name is corrected (LED → LED-BACKLIT LCD)" },
    { id: 'pixel', name: 'The pixel', means: 'one pixel taken out of the first screen and enlarged: three upright bars, red, green and blue, each with a small dial showing its value from 0 to 255' },
    { id: 'swatch', name: 'Swatch', means: 'a round patch beside the pixel or the rig showing the colour the eye sees from far away' },
    { id: 'rig', name: 'The rig', means: 'the pixel on a low charcoal rail with three slots behind it, seen from one locked 45° view: the back slot holds the light, the middle slot the shutter, the front slot the colour glass; light travels from back to front', states: ['lamp only', 'LCD', 'LED', 'QLED', 'two slots gone: OLED', 'MicroLED'] },
    { id: 'small-rigs', name: 'Small rigs', means: 'a small copy of the rig for each finished technology, kept on the stage and later standing on a pedestal in front of its screen' },
    { id: 'tube', name: 'Fluorescent tube', means: 'the first lamp: a white fluorescent tube in a silver trough, always on' },
    { id: 'diffuser', name: 'Frosted sheet', means: "the sheet in front of the lamp that spreads its glare into one even glowing wall" },
    { id: 'led-strip', name: 'LED strip', means: 'a strip of small white LEDs (later pure blue ones) in the back slot, often at its bottom edge under a thin clear plate that carries the light up' },
    { id: 'fence', name: 'Filter (fence)', means: 'a polarising filter drawn as a thin dark sheet of fine slots: the first upright, the second lying flat' },
    { id: 'ribbon', name: 'Ribbon of light', means: 'light drawn as a flat ribbon whose angle shows which way it is lined up; it passes a fence only when it lies along the slots' },
    { id: 'crystal-layer', name: 'Liquid crystal', means: 'a clear layer of small rods between the two fences; at rest each rod is turned a little further than the last and the ribbon follows them round a quarter turn', states: ['twisting: light passes', 'half voltage: half light', 'straight: light blocked'] },
    { id: 'shutter', name: 'Shutter', means: 'fence, crystal, fence: one behind each colour pane, each with its own voltage dial' },
    { id: 'colour-glass', name: 'Colour glass', means: 'the three panes of red, green and blue glass in the front slot' },
    { id: 'haze', name: 'The leak', means: 'the even, faint, milky blue-grey light that comes through a shut shutter; seen only when the stage is dark' },
    { id: 'meter', name: 'Meter', means: 'a small white tag giving brightness in nits: 300 for white on LCD and LED, 500 on QLED, 0.3 for their black, 0 for an off zone or an off OLED or MicroLED pixel, 800 for OLED, 2,000 for MicroLED' },
    { id: 'spectrum', name: 'Spectrum strip', means: 'a prism and a long white strip on the stage: a beam fans out along it as a rainbow, with the strength of each colour standing above it as a curve', states: ['blue spike and wide hump', 'three clean spikes'] },
    { id: 'dot-sheet', name: 'Quantum dot sheet', means: 'a thin clear sheet full of tiny faceted crystals in two sizes; lit by blue light, the small ones (3 nm) glow pure green and the larger (7 nm) pure red' },
    { id: 'backlight-board', name: 'Mini-LED backlight', means: 'the board behind the fourth screen: thousands of pinpoint LEDs divided into a grid of 2,000 zones that dim separately' },
    { id: 'halo', name: 'Halo', means: 'the faint square-stepped grey patch round the moon on the fourth screen, where lit zones leak through dark pixels' },
    { id: 'pad', name: 'OLED pad', means: 'a paper-thin self-lit subpixel on glass with a gold trace: between two contact layers, a film of ring-shaped carbon-based molecules that give light when current passes', states: ['lit', 'off: nothing', 'worn'] },
    { id: 'hair', name: 'Hair', means: 'one human hair laid beside something tiny for scale' },
    { id: 'clock', name: 'Hours clock', means: 'a white tag counting hours of use, run fast to show wear' },
    { id: 'led-crystal', name: 'MicroLED crystal', means: 'a small clear hard-edged block of inorganic crystal, a third of a hair wide, glowing on a gold trace' },
    { id: 'wafer', name: 'Wafer and stamp', means: 'a round wafer covered in rows of crystals, and the flat stamp that lifts patches of them onto a panel of gold traces' },
    { id: 'tile', name: 'Tile', means: 'one small square MicroLED panel; tiles lock edge to edge into the wall-sized sixth screen' },
    { id: 'score-board', name: 'Score board', means: 'a frosted glass board over each screen with three bars: BLACK, BRIGHTNESS, LIFE' },
  ],
  production: {
    heroShots: [
      { title: 'Lights out', text: 'lights-out: the six screens in the dark: three glowing rectangles, one moon with a halo, two moons alone. Returns as the last shot.' },
      { title: 'Black is a grey glow', text: 'grey-black: the LCD rig in the dark, shutters shut, the lamp still on, haze through the panes; then the first screen.' },
      { title: 'Quantum dots', text: 'quantum-dots: two crystals side by side under one blue ray, the small one green, the large one red.' },
      { title: 'Nothing to leak', text: 'moon-zones: the backlight lit only in a blocky crescent under the moon.' },
      { title: 'Stop blocking', text: 'throw-it-away: the back and middle slots fall off the rail and the panes light by themselves.' },
      { title: 'Off means off', text: "true-black: the rim of the moon at pixel scale, lit pixels hard against absent ones; the framing of into-the-moon." },
      { title: 'Twenty-five million', text: 'twenty-five-million: the stamp carrying crystals from the wafer to the panel; the dead dots; the tiles joining into a wall.' },
    ],
    continuity: [
      'The six screens keep their order all video: LCD, LED, QLED, Mini-LED, OLED, MicroLED. The moon never moves on any of them (that is what leaves the ghost on the fifth).',
      'The stage is lit whenever hardware is being built or explained and dims to a darkroom only to test black; it always comes back up before the next thing is built.',
      'The rig is always seen from the same locked view, light travelling from the back slot to the front slot. Each technology is one change to it; OLED and MicroLED remove the back and middle slots.',
      'Pure red, green and blue are used only for subpixels and coloured light. No coral and no cobalt in this video. Hardware is charcoal, silver and frosted glass; raw lamp light is warm white; the leak is milky blue-grey.',
      'Meter values: white 300 nits on LCD and LED, 500 on QLED; black 0.3 on all three; 0 for an off Mini-LED zone, an off OLED pixel and an off MicroLED pixel; OLED up to 800; MicroLED 2,000.',
      'Every change of place is a camera move across the one stage or a push through scale: no instant cuts.',
      'Parts move by themselves (slide, swing, drop); the only machine is the MicroLED stamp. No hands, no robot arms.',
      'No chapter headings and no wordmark. Text on screen is names and values only, never the narration.',
      'Purely technical: no prices, no "which to buy", no advice by room or use.',
    ],
    openQuestions: [
      'The LCD shown is the twisted kind that passes light with no voltage. Most TVs and monitors use IPS or VA panels, which are dark with no voltage; the two filters and the leak are the same.',
      '"About a thousandth leaks" is right for IPS panels (about 1,000:1); VA panels leak three to five times less.',
      'OLED is shown as separate red, green and blue pads, as in phones. Most OLED TVs use white OLED with colour glass; QD-OLED is shown in its own scene.',
      'MicroLED "able to shine far brighter" is what the technology allows; 2,000 nits against OLED\'s 800 is illustrative.',
      'Quantum dot sizes (3 nm, 7 nm), the nits figures, 2,000 zones and "thousands of hours" to burn-in are round, plausible figures.',
    ],
  },
  brief: {
    topic: 'Every screen type explained on one test picture and one rig: LCD, LED, QLED, Mini-LED, OLED (and QD-OLED) and MicroLED, each shown by where its light comes from and what happens to that light before it reaches the eye.',
    objective: 'The viewer can say how each of the six screens makes a pixel, why four of them cannot show true black, and that the six are two ideas: block a lamp, or make the pixel the light.',
    minutes: 8, language: 'English',
    hook: { mode: 'supplied', text: 'Six screens. One picture. In a bright room, you would struggle to tell them apart. So turn the lights off. Three of them were never showing black at all. One has a ghost of light around the moon. And two have vanished.' },
    notes: [
      'PURELY TECHNICAL: how each screen works. No prices, no "which one to buy", no advice by room or use.',
      'ONE TEST PICTURE for the whole video: a gold crescent moon in black space, on six screens in an arc. It shows both things that matter: leaking black and colour.',
      'THE DARKROOM: the cream stage dims to near-black whenever black, the leak or the halo is being shown, and comes back up after.',
      'THE RIG: one pixel with three slots behind it (back: the light; middle: the shutter; front: the colour glass), always from one locked view. Every technology is one change to it; OLED and MicroLED throw away the back and middle slots.',
      'THE LCD IS SHOWN CORRECTLY: two crossed polarising filters (fences) and a liquid crystal that twists the light between them. The leak is an even haze through a shut pixel, never streaks at its edges.',
      'THE TURN: after Mini-LED, four screens are named as one idea (block a lamp) and the lamp and shutters are thrown away. The close: six names, two ideas; then the lights go out again.',
      'COLOUR: pure red, green and blue are for subpixels and coloured light only. Hardware is charcoal, silver and frosted glass; lamp light is warm white; the leak is milky blue-grey. No coral or cobalt.',
      'READS WITH THE SOUND OFF: values on screen (nits, 0–255, volts, zone and pixel counts, sizes, hours), one big event at a time.',
      'No instant cuts: the camera travels across the one stage or pushes through scale.',
      'No chapter headings, no wordmark, no hands or robot arms; text on screen names things and gives values, never repeats the narration.',
      'Opens on a picture, never a definition.',
    ],
    facts: [
      { statement: 'A 4K screen has 3,840 × 2,160 = 8,294,400 pixels, each of three subpixels: 24,883,200 in all.', status: 'supplied' },
      { statement: 'An LCD pixel is a liquid crystal layer between two crossed polarisers; voltage changes how much the crystal rotates the light and so how much passes the second polariser.', status: 'supplied' },
      { statement: 'A typical LCD has a contrast of about 1,000:1 (IPS) to 5,000:1 (VA): its black is never fully dark.', status: 'supplied' },
      { statement: 'Early LCDs were lit by cold-cathode fluorescent tubes; "LED TVs" are LCDs lit by LEDs, often along the edge behind a light guide plate.', status: 'supplied' },
      { statement: 'A white LED is a blue LED under yellow phosphor: a narrow blue peak and a broad yellow band.', status: 'supplied' },
      { statement: "Quantum dots absorb blue light and emit a narrow band whose colour is set by the dot's size: about 3 nm for green, about 7 nm for red.", status: 'supplied' },
      { statement: 'Mini-LED backlights have thousands of LEDs in hundreds to thousands of dimming zones; a lit zone behind dark pixels causes blooming.', status: 'supplied' },
      { statement: 'An OLED subpixel is an organic film a few hundred nanometres thick that emits light when current flows; blue emitters age fastest, and uneven ageing shows as burn-in.', status: 'supplied' },
      { statement: 'QD-OLED uses blue OLED emitters with quantum dots converting part of the light to red and green.', status: 'supplied' },
      { statement: 'MicroLED uses inorganic LED crystals under 50 micrometres across as subpixels; placing tens of millions of them with almost no defects (mass transfer) is what limits it, so it is built as tiles for very large screens.', status: 'supplied' },
    ],
  },
  voice: { engine: 'kokoro', source: 'narration', script: '', voice: 'af_heart', speed: 0.82 },
};

await importBoard(doc, CHAPTERS, words);
