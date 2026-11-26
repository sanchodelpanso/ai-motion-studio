// I Scaled an AI App From 1 to 1,000,000 Users: what every take shares (docs/ai-app-million-users-plan.md). The parts'
// definitions (their code is in storyboards/motion/<board>/parts/), the tools and their real logos, the voice's words
// on a take's clock, the node and key helpers, and the writer. The look is the board's own look/patch.src.js (written
// while staging scene 1, 2026-11-19: no look step before staging). scripts/ai-app/<chapter>.mjs build on it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

export const BOARD = 'i-scaled-an-ai-app-to-a-million-users';
const num = (d, about) => ({ kind: 'number', default: d, about }), list = (d, about) => ({ kind: 'list', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
export const TYPES = {
  toolcard: {
    about: 'A tool\'s card: a small cream paper card, the tool\'s real logo and its name typed under it (or a pencil sketch, e.g. a login form).', size: [120, 84],
    params: { logo: text('', 'the logo asset'), name: text('', 'typed under the logo'), word: num(0, '1: the logo carries the name already'), sketch: text('', "'login': a pencil login form instead of a logo"), w: num(120, 'mm'), d: num(84, 'mm'), lift: num(.4, 'mm off what it lies on') },
    channels: { ring: num(0, 'a red marker ring drawn round it, 0 → 1'), scar: num(0, 'a red stitched cut along its lower edge, 0 → 1') },
  },
  roadmap: {
    about: 'The backend roadmap: a big generic printed chart, a title block, charcoal category labels, printed lines between them and to their tools, a typed count.', size: [2000, 1125],
    params: { w: num(2000, 'mm'), d: num(1125, 'mm'), title: text('', 'the title block'), sub: text('', 'under the title'), cats: list([], '[{name, x, z}] mm from the middle'), links: list([], '[{pts: [[x, z], …], dash}] mm from the middle') },
    channels: { n: num(0, 'tools counted (the count shows once over 0)'), c: num(0, 'categories counted') },
  },
  searchcard: {
    about: 'A web search as a sheet of paper: a search box with a magnifier and caret, the query typed in, result rows (title, address, snippet), one keeping room for a picture. No real engine\'s marks.', size: [1000, 640],
    params: { query: text('', 'the query'), results: list([], '[{title, url, text, thumb}]'), w: num(1000, 'mm'), d: num(640, 'mm') },
    channels: { typed: num(0, 'characters of the query shown'), caret: num(0, 'over .5: the caret shows'), results: num(0, 'rows shown, 0 → n') },
  },
  block: {
    about: 'A sand-coloured clay block: abstract matte clay, a soft bevel (the style frames\' blocks). The app\'s one server once it is named.', size: [150, 150],
    params: { w: num(150, 'mm'), h: num(150, 'mm'), d: num(150, 'mm'), color: text('', 'default the look\'s sand'), label: text('', 'engraved name'), icon: text('', 'engraved icon'), logo: text('', 'engraved logo asset'), logoCol: text('', 'the raised logo in one colour'), dir: list([], '[x, z] the way it is swept, in its own space (for smear)'), model: text('', 'a Blender GLB to play instead'), modelW: num(160, 'the GLB\'s built width mm') },
    channels: { glow: num(0, 'a warm light from inside, 0 → 1'), dim: num(0, 'switched off (greige), 0 → 1'), squash: num(0, 'pressed flat (+) or stretched tall (−) about its foot'), smear: num(0, 'ghosts trailing along params.dir, 0 → 1') },
  },
  hud: {
    about: 'The HUD card: a cream card with a pushpin, typewriter rows USERS, LATENCY and a status dot. Stands facing the camera, held top right by the take; no shadow.', size: [300, 150],
    params: { states: list([], 'the STATUS row\'s words by channel state: [[word, highlight colour?], …]'), desk: num(0, '1: a bent paper note lying on the desk, pinned, lit (placed by the take, not held)'), texts: list([], 'the card\'s own lines'), model: text('', 'the clay pill GLB (USERS: engraved)'), w: num(340, 'mm'), d: num(150, 'mm'), lines: list(['users', 'latency', 'state'], 'the rows shown (users, goal, latency, state)'), goal: text('', 'the goal row\'s words'), px: num(24, 'type size, mm') },
    channels: { pin: num(1, 'the pushpin coming down and sticking, 0 → 1 (desk)'), drop: num(1, 'the status drop falling, 0 → 1 (desk)'), flat: num(1, 'the status drop spread flat, 0 → 1 (desk)'), rows: num(0, 'rows shown, 0 → n'), users: num(1, 'users'), latency: num(35, 'ms'), state: num(0, '0 healthy, 1 down'), goal: num(0, 'the pencil goal written, 0 → 1'), served: num(1, 'the share of users answered, 0 → 1'), m1: num(0, 'the metric row m1\'s value'), m1k: num(0, 'which of params.metrics.m1 shows'), m2: num(0, 'm2\'s value'), m2k: num(0, 'which m2'), m3: num(0, 'm3\'s value'), m3k: num(0, 'which m3') },
  },
  outage: {
    about: 'A small cream paper tag on the desk, an outage typed in ink.', size: [240, 60],
    params: { text: text('', 'the words (" / " breaks a line)'), fit: text('', 'the longest line of its set: one size for all'), w: num(240, 'mm'), d: num(60, 'mm') },
    channels: { typed: num(1, 'the words typed in, 0 → 1') },
  },
  phone: {
    about: 'The phone running VibeLens (comment 33): a pencil wireframe drawn on the paper that rises into a slim black phone lying flat, its screen the same pencil drawing (title, the photo, a heart and squares, three filter pills, the bottom bar). A tap shows on the UI, never a finger.', size: [180, 360],
    params: { photo: text('', 'the photo asset'), styles: list(['Anime', 'Pixel', 'Cyberpunk'], 'the filter pills'), chatTitle: text('', 'the group chat\'s title'), link: text('vibelens.app', 'the link sent'), w: num(180, 'mm'), h: num(360, 'mm') },
    channels: { sketch: num(1, 'the pencil wireframe drawn on the paper, 0 → 1 (outline .3, photo .5, row .62, pills .78, bar .88, title 1)'), solid: num(1, 'the black body rises out of the outline, the screen whitens, 0 → 1'), noir: num(0, 'the photo turns into its CYBERPUNK NOIR result, 0 → 1'), pick: num(0, '0 none, 1–3 a filter pill filled'), tap: num(0, 'a ripple across what was tapped, 0 → 1'), chat: num(0, 'the group chat screen with the link, 0 → 1'), gen: num(0, 'a Generate pill filling, 0 → 1'), title: num(0, 'the chat title typed, 0 → 1'), replies: num(0, 'replies counted in, 0 → 10'), launch: num(0, 'a LIVE tag, 0 → 1'), ov: num(0, 'another screen over the app: which of params.overlays, 1 … n (0 none)'), ovk: num(0, 'that screen\'s own progress, 0 → 1') },
  },
  sheet: {
    about: 'A typed paper sheet on the desk: a heading and lines typed in.', size: [260, 330],
    params: { title: text('', 'the heading'), lines: list([], 'the lines'), w: num(260, 'mm'), d: num(330, 'mm') },
    channels: { typed: num(1, '0 → 1') },
  },
  plot: {
    about: 'A place a tool will land: a paper patch with a dashed ink rectangle, a solid ink padlock (opens, a sage tick disc), pencil words written in.', size: [420, 300],
    params: { w: num(420, 'mm'), d: num(300, 'mm'), label: text('', 'pencil words written into it'), centred: num(0, '1: padlock above, the words centred under it, a blue-grey wash'), bare: num(0, '1: a blueprint square only (thin dashed ink)') },
    channels: { draw: num(0, '0 → 1'), open: num(0, 'the padlock opens, 0 → 1'), done: num(0, 'a sage disc with a tick, 0 → 1'), label: num(0, 'the words written, 0 → 1'), solid: num(0, 'bare: the dashes close into one thin pencil line, 0 → 1') },
  },
  dashline: {
    about: 'A dashed ink line straight along the desk (the app\'s path), drawn from its start along +x.', size: [1500, 20],
    params: { len: num(1500, 'mm'), w: num(5, 'stroke mm'), dash: list([30, 20], '[on, off] mm') },
    channels: { draw: num(0, '0 → 1') },
  },
  mark: {
    about: 'A mark on the desk paper: a red ink starburst (a crash) or a sage disc with a white tick (saved).', size: [150, 150],
    params: { kind: text('burst', 'burst | tick | stitch'), size: num(150, 'mm across'), col: text('', 'the burst\'s fill'), text: text('', 'words in the burst'), stand: num(0, 'degrees tipped up; 0 lies flat') },
    channels: { k: num(0, '0 → 1') },
  },
  chipblock: {
    about: 'A charcoal clay block with a light chip on top: the AI model, later the GPU workers (the style frame).', size: [165, 165],
    params: { w: num(165, 'mm') },
    channels: { busy: num(0, 'the chip lifts, working, 0 → 1') },
  },
  checks: {
    about: 'A short checklist written in ink on the desk: lines with boxes that tick.', size: [360, 160],
    params: { lines: list([], 'the lines'), px: num(30, 'letter size mm'), w: num(360, 'mm'), d: num(0, 'mm (0: from the lines)') },
    channels: { n: num(0, 'lines written, 0 → count'), t: num(0, 'boxes ticked, 0 → count') },
  },
  cylinder: {
    about: 'A matte clay cylinder with a lid (the style frame\'s terracotta POSTGRESQL).', size: [160, 130],
    params: { r: num(80, 'mm'), h: num(130, 'mm'), lift: num(45, 'lid lift mm'), color: text('', 'default the look\'s clay') },
    channels: { lid: num(0, 'the lid lifts and tips back, 0 → 1') },
  },
  table: {
    about: 'A small typed paper table on the desk: title, header row, rows; one column can be outlined.', size: [230, 150],
    params: { title: text('', 'the title'), cols: list([], 'headers'), colw: list([], 'column width shares'), rows: list([], '[[cells]]'), hicol: num(-1, 'the column outlined'), w: num(230, 'mm'), d: num(150, 'mm') },
    channels: { typed: num(1, 'title, header, rows typed in, 0 → 1'), hi: num(0, 'the column outlined, 0 → 1') },
  },
  bucket: {
    about: 'A concrete bucket (the style frame\'s OBJECT STORAGE): tapered, open, matte grey; photo prints show inside.', size: [150, 120],
    params: { r: num(75, 'top radius mm'), h: num(120, 'mm') },
    channels: { fill: num(0, 'prints inside, 0 → 1') },
  },
  slab: {
    about: 'A big photo as a heavy block: the photo on a thick slab, its size stamped on its edge.', size: [220, 165],
    params: { photo: text('', 'the photo asset'), stamp: text('', 'e.g. 5 MB · JPG'), w: num(220, 'mm'), d: num(165, 'mm'), t: num(45, 'mm') },
    channels: {},
  },
  memcard: {
    about: 'A small cream card standing up with a header and short typed lines (the server\'s memory); the lines can fade or evaporate.', size: [190, 120],
    params: { title: text('', 'header'), lines: list([], 'the lines'), w: num(190, 'mm'), d: num(120, 'mm') },
    channels: { typed: num(1, '0 → 1'), fade: num(0, 'the ink drops, 0 → 1'), evap: num(0, 'the lines rise and fade, 0 → 1') },
  },
  clay: {
    about: 'A clay piece modelled in Blender (blender/models/ai-*): plays its GLB at a width; glow, dim, a lid that lifts, a chip that lights.', size: [160, 160],
    params: { model: text('', 'the GLB'), base: num(160, 'its built width mm'), w: num(160, 'this one\'s width mm'), color: text('', 'its clay colour'), tintTo: text('', 'the colour channel tint turns it to'), glowCol: text('', 'the colour of its glow') },
    channels: { glow: num(0, '0 → 1'), dim: num(0, '0 → 1'), lid: num(0, 'the lid lifts, 0 → 1'), busy: num(0, 'the chip lights, 0 → 1'), rise: num(1, 'grows up out of the paper, layer by layer, 0 → 1'), spread: num(0, 'mm of gap opened under each layer'), leds: num(0, 'a light runs down the server\'s slots, 0 → 1; past 1 they stay softly lit'), hot: num(0, 'the chip glows red, 0 → 1'), threads: num(0, 'server slots held red (busy threads), 0 → n'), tint: num(0, 'the clay turns to params.tintTo, 0 → 1') },
  },
  pcard: {
    about: 'A small photo card riding on a request bead; can turn CYBERPUNK NOIR.', size: [70, 55],
    params: { photo: text('', 'the photo asset'), w: num(70, 'mm') },
    channels: { noir: num(0, 'the noir duotone, 0 → 1') },
  },
  bead: {
    about: 'A request bead: a small matte clay sphere (teal a live request; sage a good reply or hit; red an attack or failure).', size: [22, 22],
    params: { r: num(11, 'mm'), color: text('', 'default the look\'s teal'), to: text('', 'a second colour it can turn to'), band: text('', 'a cloth band worn round it (a colour)') },
    channels: { to: num(0, 'turned to params.to, 0 → 1') },
  },
  note: {
    about: 'A short note written in ink straight on the desk paper, typed in.', size: [260, 50],
    params: { nodot: num(0, '1: an underline without its status ball'), hl: text('', 'a marker highlight behind the words (a colour)'), slant: num(0, 'letters leaned like an italic (a skew)'), under: text('', 'a marker underline colour (and a status dot at its end)'), text: text('', 'the words'), px: num(26, 'letter size, mm'), font: text('', 'a font of the look\'s (hand); default typewriter'), face: text('code', 'the face when no font: code | label | strong'), arrow: num(0, 'a hand arrow down from the words, mm'), stand: num(52, 'degrees tipped up to face the camera; 0 lies flat'), scale: num(.72, 'letter size factor'), w: num(260, 'mm'), d: num(50, 'mm') },
    channels: { typed: num(1, '0 → 1'), under: num(0, 'the marker underline drawn, 0 → 1 (params.under)'), ok: num(0, 'the status dot red → sage, 0 → 1') },
  },
  crowd: {
    about: 'A crowd drawn by hand on the paper: tiny pen figures packed in a soft oval, filling outward as n rises.', size: [600, 430],
    params: { max: num(600, 'figures at most'), r: num(300, 'mm, the oval\'s half width'), size: num(11, 'mm, a figure\'s height'), seed: num(9, 'which crowd') },
    channels: { n: num(0, 'how many show, 0 → 1') },
  },
  wrap: {
    about: 'A paper slip stuck round a cylinder\'s side (Postgres\'s notes): white paper bent to the clay, typed in the worn typewriter.', size: [70, 40],
    params: { r: num(72, 'the cylinder\'s radius mm'), a: num(0, 'its middle, degrees about the vertical (0 faces the node\'s +z)'), w: num(70, 'along the side mm'), h: num(40, 'mm high'), y: num(0, 'its foot above the node mm'), title: text('', 'typed first, ruled under'), lines: list([], 'the lines'), px: num(0, 'type size mm (0: fits)'), tilt: num(0, 'the words turned, degrees') },
    channels: { stick: num(1, 'comes in off the clay and settles, 0 → 1'), typed: num(1, '0 → 1'), hi: num(0, 'the last line outlined, 0 → 1'), flash: num(0, 'a highlighter band runs down it, 0 → 1') },
  },
  card: {
    about: 'A plain paper card lying on the desk: cut card stock, a close soft shadow, words printed on it (and a logo).', size: [160, 70],
    params: { w: num(160, 'mm'), d: num(70, 'mm'), lines: list([], '[{text, font, face, px, x, y, align, col}] ({n}: the channel n, short)'), logo: text('', 'a logo asset'), logoAt: list([], '[x, y, size] shares of the card'), tri: text('', 'a triangle after the {n} line (a colour)'), color: text('', 'its paper') },
    channels: { typed: num(1, 'the lines written in, 0 → 1'), n: num(0, 'the number shown at {n}') },
  },
  ink: {
    about: 'A marker arrow drawn on the desk: a curve through points, an open head at its end.', size: [100, 10],
    params: { pts: list([], '[[x, z], …] mm from the node'), w: num(4, 'stroke mm'), col: text('ink', 'colour'), head: num(1, '0: no head'), y: num(.3, 'mm above the ground') },
    channels: { draw: num(1, '0 → 1') },
  },
  // ── (2026-11-26) the pieces of scenes 9–47 ──
  ltag: {
    about: 'A luggage tag on a string: cut card stock with clipped corners and a punched hole, its name by hand and a small boxed number (a coat-check ticket).', size: [250, 120],
    params: { w: num(250, 'mm'), d: num(120, 'mm'), title: text('', 'its name, by hand'), box: text('', 'the boxed number'), string: list([], '[[x, z], …] the string from the hole'), color: text('', 'its card') },
    channels: { typed: num(1, '0 → 1') },
  },
  band: {
    about: 'A festival wristband lying on the paper (the JWT): off-white weave, a black end with its word, its parts printed along it, a metal clasp.', size: [430, 50],
    params: { len: num(430, 'mm'), w: num(50, 'mm'), head: text('JWT', 'the black end\'s word'), parts: list(['HEADER', 'PAYLOAD', 'SIGNATURE'], 'the cloth\'s words'), hi: num(-1, 'the part a highlight can mark') },
    channels: { roll: num(1, 'unrolled from its black end, 0 → 1'), seal: num(0, 'a stamped ink seal on its last part, 0 → 1'), lit: num(0, 'the highlight on part hi, 0 → 1') },
  },
  stamp: { about: 'A rubber stamp that moves by itself: a charcoal clay grip on a round sole.', size: [62, 62], params: { w: num(62, 'mm'), d: num(62, 'mm') }, channels: {} },
  glass: {
    about: 'A frosted glass prism lying on one face: the embedding model.', size: [130, 150],
    params: { w: num(130, 'its base mm'), h: num(110, 'mm'), len: num(150, 'mm'), color: text('', 'its glass') },
    channels: { rise: num(1, 'grows up out of the paper, 0 → 1'), glow: num(0, 'a lilac light inside, 0 → 1') },
  },
  gridmap: {
    about: 'The map of meaning: a sheet of squared paper with two named pencil axes, hand names for clusters, a dashed ring for a search.', size: [460, 330],
    params: { w: num(460, 'mm'), d: num(330, 'mm'), axes: list(['STYLE', 'MOOD'], 'the two axes\' names'), more: text('', 'a small note, e.g. + 766 more'), labels: list([], '[{ text, x, z, col }] mm from its middle'), ring: list([], '[x, z, rx, rz] mm from its middle'), walls: num(0, 'mm high: two squared-paper walls along its back and left edges (a corner of grids)'), color: text('', 'its paper') },
    channels: { walls: num(0, 'the walls raised, 0 → 1'), axes: num(0, 'the axes drawn and named, 0 → 1'), more: num(0, '0 → 1'), labels: num(0, 'cluster names shown, 0 → n'), ring: num(0, 'the ring drawn round, 0 → 1') },
  },
  worldmap: {
    about: 'A paper world map: the continents in soft pencil, places pinned and named as they are spoken.', size: [520, 250],
    params: { w: num(520, 'mm'), d: num(250, 'mm'), places: list([], '[{ name, lon, lat }]'), color: text('', 'its card') },
    channels: { pins: num(0, 'places pinned, 0 → n') },
  },
  panel: {
    about: 'A frosted glass panel standing at the back of the desk: METRICS (a line chart with a red 1% line), LOGS (rows of typed text) or TRACES (a waterfall of bars).', size: [330, 215],
    params: { w: num(330, 'mm'), h: num(215, 'mm'), kind: text('metrics', 'metrics | logs | traces'), title: text('', 'small capitals at its top left'), rows: list([], 'logs: its lines; traces: its bars\' names'), hotRow: num(-1, 'the row that went wrong / the slow bar'), hotText: text('', 'traces: written on the slow bar'), stand: num(72, 'degrees up from lying flat') },
    channels: { rise: num(1, 'grows up out of the paper, 0 → 1'), draw: num(0, 'its data drawn in, 0 → 1'), hot: num(0, 'the wrong row or the slow bar red, 0 → 1') },
  },
  farm: {
    about: 'A field of small charcoal clay cubes in rows on the paper: a hundred rented GPU servers.', size: [920, 230],
    params: { cols: num(20, 'across'), rows: num(5, 'deep'), tiers: num(1, 'stacked high'), pitch: num(46, 'mm between'), s: num(32, 'a cube, mm'), color: text('', 'its clay') },
    channels: { n: num(0, 'how many stand, 0 → 1 (they pop up row by row from the left)'), lit: num(0, 'their chips lit (running), 0 → 1') },
  },
  ticket: {
    about: 'A job ticket: a small mustard clay tile with a few typed lines on its top (it rides the message queue).', size: [84, 56],
    params: { w: num(84, 'mm'), d: num(56, 'mm'), h: num(12, 'mm'), lines: list([], 'its words (none: plain rules)'), color: text('', 'its clay') },
    channels: { hot: num(0, 'flushed red, 0 → 1') },
  },
  dial: {
    about: 'The rate limiter\'s dial: a small clay drum on its edge, a cream face with ticks and its limit, a dark needle.', size: [68, 68],
    params: { r: num(34, 'mm'), max: num(5, 'the limit'), label: text('', 'printed on the face') },
    channels: { v: num(0, 'the needle, 0 → max'), over: num(0, 'the face flushes red, 0 → 1') },
  },
};

// the tools on the roadmap and through the video: [key, name, Simple Icons slug or a source, brand colour, category]
// (logos fetched 2026-11-19: Simple Icons 14.0.0 for the marks; Qdrant from its own repository, Pinecone from its site,
// AWS copied from the RAM v2 board, where it was found earlier)
export const CATS = ['LANGUAGES', 'FRAMEWORKS', 'SQL DATABASES', 'NOSQL', 'CACHING', 'MESSAGE QUEUES', 'BACKGROUND JOBS', 'SEARCH', 'VECTOR DATABASES', 'APIS & AUTH',
  'WEB SERVERS', 'CONTAINERS', 'ORCHESTRATION', 'CLOUD', 'INFRA AS CODE', 'CI/CD', 'VERSION CONTROL', 'MONITORING', 'TRACING', 'OPERATING SYSTEMS'];
export const TOOLS = [
  ['python', 'Python', 'python', '3776AB', 0], ['go', 'Go', 'go', '00ADD8', 0], ['node', 'Node.js', 'nodedotjs', '5FA04E', 0], ['java', 'Java', 'openjdk', '000000', 0],
  ['springboot', 'Spring Boot', 'springboot', '6DB33F', 1], ['fastapi', 'FastAPI', 'fastapi', '009688', 1], ['express', 'Express', 'express', '000000', 1], ['django', 'Django', 'django', '092E20', 1], ['nestjs', 'NestJS', 'nestjs', 'E0234E', 1],
  ['postgresql', 'PostgreSQL', 'postgresql', '4169E1', 2], ['mysql', 'MySQL', 'mysql', '4479A1', 2], ['sqlite', 'SQLite', 'sqlite', '003B57', 2], ['mariadb', 'MariaDB', 'mariadb', '003545', 2],
  ['mongodb', 'MongoDB', 'mongodb', '47A248', 3], ['cassandra', 'Cassandra', 'apachecassandra', '1287B1', 3],
  ['redis', 'Redis', 'redis', 'FF4438', 4],
  ['kafka', 'Kafka', 'apachekafka', '231F20', 5], ['rabbitmq', 'RabbitMQ', 'rabbitmq', 'FF6600', 5],
  ['celery', 'Celery', 'celery', '37814A', 6],
  ['elasticsearch', 'Elasticsearch', 'elasticsearch', '005571', 7],
  ['qdrant', 'Qdrant', 'url:https://raw.githubusercontent.com/qdrant/qdrant/master/docs/logo.svg', '', 8, 1], ['pinecone', 'Pinecone', 'url:https://www.pinecone.io/images/pinecone-logo.svg', '', 8, 1],
  ['graphql', 'GraphQL', 'graphql', 'E10098', 9], ['jwt', 'JWT', 'jsonwebtokens', '000000', 9],
  ['nginx', 'NGINX', 'nginx', '009639', 10], ['traefik', 'Traefik', 'traefikproxy', '24A1C1', 10], ['envoy', 'Envoy', 'envoyproxy', 'AC6199', 10],
  ['docker', 'Docker', 'docker', '2496ED', 11],
  ['kubernetes', 'Kubernetes', 'kubernetes', '326CE5', 12], ['helm', 'Helm', 'helm', '0F1689', 12], ['istio', 'Istio', 'istio', '466BB0', 12],
  ['aws', 'AWS', 'copy:why-ai-is-eating-all-the-worlds-ram-v2:amazon-web-services-logo', '', 13, 1], ['googlecloud', 'Google Cloud', 'googlecloud', '4285F4', 13], ['cloudflare', 'Cloudflare', 'cloudflare', 'F38020', 13],
  ['terraform', 'Terraform', 'terraform', '844FBA', 14], ['ansible', 'Ansible', 'ansible', 'EE0000', 14],
  ['githubactions', 'GitHub Actions', 'githubactions', '2088FF', 15], ['gitlab', 'GitLab', 'gitlab', 'FC6D26', 15], ['jenkins', 'Jenkins', 'jenkins', 'D24939', 15], ['argo', 'Argo', 'argo', 'EF7B4D', 15],
  ['git', 'Git', 'git', 'F05032', 16], ['github', 'GitHub', 'github', '181717', 16],
  ['prometheus', 'Prometheus', 'prometheus', 'E6522C', 17], ['grafana', 'Grafana', 'grafana', 'F46800', 17], ['datadog', 'Datadog', 'datadog', '632CA6', 17], ['sentry', 'Sentry', 'sentry', '362D59', 17],
  ['opentelemetry', 'OpenTelemetry', 'opentelemetry', '000000', 18], ['jaeger', 'Jaeger', 'jaeger', '66CFE3', 18],
  ['linux', 'Linux', 'linux', 'FCC624', 19], ['ubuntu', 'Ubuntu', 'ubuntu', 'E95420', 19],
].map(([key, name, src, hex, cat, word]) => ({ key, name, src, hex, cat, word: word ?? 0 }));
// the asset id each logo is kept under on the board
export const LOGO = (t) => t.src.startsWith('copy:') ? t.src.split(':')[2] : `logo-${t.key}`;

// ── the voice: every spoken word of a scene on the take's clock (VoiceStudio leaves its word times in analysis/; Kokoro
// leaves .align.json per clip) ──
export function voiceWords(ROOT, scenes) {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), t0 = scenes[0].start, out = {};
  const ana = existsSync(path.join(dir, 'analysis')) ? readdirSync(path.join(dir, 'analysis')) : [];
  for (const s of scenes) {
    const words = out[s.id] = [], off = s.start - t0;
    for (const c of man.clips.filter(c => c.id.startsWith(`${s.id}__`))) {
      const f = ana.find(n => n.startsWith(`${c.id}.`));
      if (!f) throw new Error(`no word times for ${c.id}`);
      const a = JSON.parse(readFileSync(path.join(dir, 'analysis', f), 'utf8'));
      // the clip's start is on the board's clock; its scene's own start comes off it
      for (const w of a.words) words.push({ said: w.text.toLowerCase().replace(/[^a-z0-9'’-]+/g, ''), t: +(c.start - s.start + off + w.start).toFixed(3) });
    }
  }
  return out;
}

// ── a take's builder: its scenes, words, nodes and keys ──
export function take({ ROOT, scenes: ids }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = ids.map(id => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })());
  const L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voiceWords(ROOT, scenes);
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return w.t; };
  const S0 = id => +(scenes.find(s => s.id === id).start - scenes[0].start).toFixed(3), S1 = id => +(scenes.find(s => s.id === id).end - scenes[0].start).toFixed(3);
  const I = [], K = new Map(), X = { doc, scenes, L, V, T, S0, S1, I, K };
  X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, ...o, at: { x: 0, y: 0, z: 0, a: 1, ...o.at } }); return o.id; };
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [t, v, e] : [t, v]); };
  // a value stepped to new levels at moments ([[t, v], …], each eased over dur)
  X.steps = (id, ch, list, dur = .5, e = 'eio', v0 = 0) => { if (!K.has(`${id}|${ch}`)) X.key(id, ch, 0, v0); let last = v0; for (const [t, v] of list) { X.key(id, ch, t, last); X.key(id, ch, t + dur, v, e); last = v; } };
  X.draw = (id, ch, t, dur = .5, from = 0, to = 1) => { if (!K.has(`${id}|${ch}`)) X.key(id, ch, 0, from); X.key(id, ch, t, from); X.key(id, ch, t + dur, to, 'eio'); };
  // a channel's value at a moment from the keys laid so far, with the engine's eases (src/mg/evaluate.ts): what the
  // camera does at t, for a thing the take holds to the frame
  const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 };
  X.valueAt = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [t0, a] = pts[i - 1], [t1, b, e] = pts[i], f = EASE[e ?? 'linear'](t1 > t0 ? (t - t0) / (t1 - t0) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  return X;
}

// the tracks: one per node and channel, at moments on the take's clock (normalised to the take)
export function clipsOf(K, L) {
  let n = 0;
  return [...K.entries()].map(([k, pts]) => {
    const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    return { id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
  });
}
export const finish = (X, notes) => ({ scene: X.scenes[0].id, length: X.L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: X.I, clips: clipsOf(X.K, X.L), span: X.scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes } });
