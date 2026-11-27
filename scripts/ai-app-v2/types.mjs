// The objects of the v2 board (the creator's object sheets 01–03 and the three scene pictures, 2026-11-27): each part's
// description as its part.json starts. `on` places it on the review take objects@sheet: [sheet, row, col] of the
// sheets' 3 × 3 grid (sheet 3 is the scene pictures' things), with the params it shows there and its name under it.
const num = (d, about) => ({ kind: 'number', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });
const ch = (d, about, o) => ({ kind: 'number', default: d, about, ...(o?.eased && { eased: true }) });
export const TYPES = {
  phone: {
    about: 'VibeLens Phone (sheet 01; the experiment picture; the HUD props): a porcelain phone, its screen a print. screen home (VibeLens, a teal and a coral button, a progress bar, a photo), selfie (VibeLens, the portrait, Anime · Pixel · Cyberpunk), error (the screen glows coral, Error), off. stand: on a kickstand, screen to +z (else lying flat, top to -z).',
    size: [150, 300], params: { screen: { kind: 'choice', default: 'home', about: 'home | selfie | error | off' }, next: text('', 'a second screen it wipes to (home | selfie), by the channel next'), stand: { kind: 'choice', default: false, about: 'standing, its screen to +z' }, leg: { kind: 'choice', default: false, about: 'its kickstand drawn (none by default: comment 6)' }, photo: text('', 'the home screen photo (asset id)'), portrait: text('vibelens-portrait', 'the selfie (asset id)'), styles: { kind: 'list', default: ['Anime', 'Pixel', 'Cyberpunk'], about: 'the three filters' } },
    channels: { progress: ch(.62, 'the progress bar, 0 → 1'), filter: ch(0, 'the filter chip picked, 0 none → 3'), fx: ch(0, "the portrait's look, 0 plain → 3 (a wipe between whole numbers)"), press: ch(0, 'the button tapped sinks, 0 → 1'), ripple: ch(0, 'a ring spreads from the button, 0 → 1'), result: ch(0, 'the home photo becomes the returned picture, 0 → 1'), error: ch(0, 'it fails: coral screen and glow, 0 → 1'), photo: ch(1, 'the picture comes in, 0 → 1'), glow: ch(0, 'the screen lights, warm, 0 → 1'), next: ch(0, 'wipes down to the next screen, 0 → 1') },
    poses: { home: { about: 'the sheet: lying, the home screen', params: { screen: 'home', stand: false } }, selfie: { about: 'the experiment: standing, the portrait and the filters', params: { screen: 'selfie', stand: true } }, error: { about: 'the HUD props: lying, the screen glowing Error', params: { screen: 'error', stand: false } } },
    on: [[0, 0, 0, { screen: 'home' }, 'VibeLens Phone', { sc: 1.12 }], [3, 0, 0, { screen: 'selfie', stand: true }, 'Phone · selfie', { rot: 1.2 }], [2, 2, 2, { screen: 'error' }, null, { sx: 110, sy: -30, sc: .55, id: 'err' }]],
  },
  gate: {
    about: 'Auth Gate (sheet 01) and Security Gate (the rate-limit picture): a thick porcelain arch, its opening along z. variant auth: a key on its front, the JWT wristband on a peg. variant security: wider, "Security Gate" round its top, pills Auth · Authz · 5/hr across the opening. pass lights the opening teal, deny coral.',
    size: [150, 230], params: { variant: { kind: 'choice', default: 'auth', about: 'auth | security' }, w: num(0, 'width mm (0: the variant\'s)'), h: num(0, 'height mm'), depth: num(0, 'depth mm') },
    channels: { band: ch(1, 'the wristband is there, 0 → 1'), pass: ch(0, 'the opening lights teal (let in), 0 → 1'), deny: ch(0, 'it lights coral (turned away), 0 → 1'), pill: ch(0, 'the pill lit, 0 none → 3 (security)'), glow: ch(0, 'warm light, 0 → 1') },
    poses: { auth: { about: 'the auth gate with its wristband', params: { variant: 'auth' } }, security: { about: 'the security gate with its three pills', params: { variant: 'security' } } },
    on: [[0, 0, 2, { variant: 'auth' }, 'Auth Gate'], [3, 0, 2, { variant: 'security' }, 'Security Gate']],
  },
  gauge: {
    about: 'Rate gauge (sheet 01, the rate limiter): a porcelain puck on its rim, its face to +z: a dial from teal to coral, ticks, "5/hr" (text), a coral needle. level swings the needle, alarm lights the coral end.',
    size: [156, 156], params: { r: num(78, 'radius mm'), text: text('5/hr', 'the limit printed on it') },
    channels: { level: ch(.82, 'the needle, 0 left → 1 right'), alarm: ch(0, 'the coral end lit, 0 → 1') },
    on: [0, 1, 0, { r: 96 }, null, { sx: -92, sy: -10 }],
  },
  shield: {
    about: 'The 429 shield (sheet 01, the rate limiter; the rate-limit picture): a coral shield standing, face to +z, lit from inside, "429" cut in it. in brings it up, glow its light and halo, hit a flash as something bounces off.',
    size: [120, 150], params: { text: text('429', 'what is cut in it'), w: num(120, 'width mm'), h: num(150, 'height mm') },
    channels: { in: ch(1, 'it comes up, 0 → 1', { eased: true }), glow: ch(1, 'its light, 0 → 1'), hit: ch(0, 'a flash, 0 → 1') },
    on: [0, 1, 0, { w: 148, h: 182 }, 'Rate Limiter', { sx: 92, sy: 20 }],
  },
  server: {
    about: 'API Server (sheet 01; the creator\'s reference): a soft porcelain pillow block, wider than deep, a small gear printed flat on its top. busy turns the gear, glow warms it, hot turns it coral (overloaded), dim greys it out.',
    size: [240, 150], params: { w: num(240, 'width mm (x)'), h: num(80, 'height mm'), d: num(150, 'depth mm (z)'), text: text('', 'words printed along its front face') },
    channels: { busy: ch(0, 'turns of the gear'), glow: ch(0, 'warm light from inside, 0 → 1'), hot: ch(0, 'overloaded: coral, 0 → 1'), dim: ch(0, 'switched off, 0 → 1') },
    on: [0, 1, 1, {}, 'API Server'],
  },
  balancer: {
    about: 'Load Balancer (sheet 01): a rounded porcelain cube with a padlock raised on its front face (+z). glow warms it, dim greys it, lock lifts the shackle open.',
    size: [150, 150], params: { size: num(150, 'its side mm') },
    channels: { glow: ch(0, 'warm light, 0 → 1'), dim: ch(0, 'switched off, 0 → 1'), lock: ch(0, 'the shackle lifts open, 0 → 1') },
    on: [0, 0, 1, {}, 'Load Balancer'],
  },
  postgres: {
    about: 'PostgreSQL (sheet 01): three porcelain discs stacked, a teal ring between the top two and a coral ring between the lower two, a small stack of three beside it. rise drops the discs on one after another with weight, lid lifts the top disc, glow warms it, hot turns it coral.',
    size: [190, 150], params: { r: num(70, 'radius mm'), h: num(44, 'one disc mm'), small: { kind: 'choice', default: true, about: 'the small stack beside it' } },
    channels: { rise: ch(1, 'the discs drop on one after another, 0 → 1'), lid: ch(0, 'the top disc lifts, 0 → 1'), glow: ch(0, 'warm light, 0 → 1'), hot: ch(0, 'overloaded or refusing: coral, glowing, 0 → 1'), dim: ch(0, 'switched off, 0 → 1') },
    on: [0, 1, 2, {}, 'PostgreSQL'],
  },
  glasscube: {
    about: 'Object storage, the glass box (sheet 01): a frosted glass cube with a teal and a coral thing blurred inside. fill brings the things in, glow lights it.',
    size: [150, 150], params: { size: num(150, 'its side mm') },
    channels: { fill: ch(1, 'what is stored comes in, 0 → 1'), glow: ch(0, 'light from inside, 0 → 1') },
    on: [0, 2, 0, { size: 142 }, null, { sx: -100, sy: 0 }],
  },
  bucket: {
    about: 'Object storage, the bucket (sheet 01): a porcelain pail, its bail down in front with a coral grip, a sheet standing in it, corner folded, printed raw / photo.jpg / photo_url (lines). paper lifts the sheet out.',
    size: [150, 160], params: { lines: { kind: 'list', default: ['raw', 'photo.jpg', 'photo_url'], about: 'the lines on the sheet' } },
    channels: { paper: ch(1, 'the sheet up out of it, 0 → 1') },
    on: [0, 2, 0, {}, 'Object Storage', { sx: 95, sy: 10, rot: Math.PI / 4, sc: 1.12 }],
  },
  token: {
    about: 'Traffic tokens (sheet 01): kind request (a flat teal tile printed request), bot (a coral cube printed bot), bead (a small ball, color). glow lights it, blocked turns a request coral, pop bounces it in.',
    size: [66, 40], params: { kind: { kind: 'choice', default: 'request', about: 'request | bot | bead' }, text: text('', 'what is printed on it (request / bot)'), color: text('', 'its colour (bead, request)'), size: num(0, 'a bot\'s side or a bead\'s radius mm') },
    channels: { glow: ch(0, 'lit, 0 → 1'), blocked: ch(0, 'turned coral, 0 → 1'), pop: ch(1, 'bounced in, 0 → 1') },
    poses: { request: { about: 'a request', params: { kind: 'request' } }, bot: { about: 'a bot', params: { kind: 'bot' } }, bead: { about: 'a bead', params: { kind: 'bead' } } },
    on: [
      [0, 2, 1, { kind: 'request' }, 'Traffic Tokens', { sx: 11, sy: -239 }], [0, 2, 1, { kind: 'request' }, null, { sx: -77, sy: -151, id: 'b' }], [0, 2, 1, { kind: 'request' }, null, { sx: 59, sy: -146, id: 'c' }],
      [0, 2, 1, { kind: 'request' }, null, { sx: -157, sy: -73, id: 'd' }], [0, 2, 1, { kind: 'request' }, null, { sx: -13, sy: -90, id: 'e' }], [0, 2, 1, { kind: 'request' }, null, { sx: -77, sy: 10, id: 'k' }],
      [0, 2, 1, { kind: 'bot', text: '' }, null, { sx: 158, sy: -102, id: 'f' }], [0, 2, 1, { kind: 'bot', text: '' }, null, { sx: 51, sy: 0, id: 'g' }], [0, 2, 1, { kind: 'bot' }, null, { sx: 118, sy: 47, id: 'h' }],
      [0, 2, 1, { kind: 'bead', color: '#e39279', size: 6 }, null, { sx: 102, sy: -62, id: 'i' }], [0, 2, 1, { kind: 'bead', color: '#e39279', size: 6 }, null, { sx: 34, sy: 76, id: 'j' }],
    ],
  },
  track: {
    about: 'Floor tracks (sheet 01): a flat arrow lying on the paper along points [[x, z]…] (mm from the node), turns rounded, an arrowhead, chevrons along it; color teal (requests) or coral (bots), w its width. draw runs it out, flow moves the chevrons.',
    size: [320, 120], params: { points: { kind: 'list', default: [[-160, 60], [160, -60]], about: '[[x, z]…] mm from the node' }, color: text('', 'teal by default'), w: num(26, 'width mm') },
    channels: { draw: ch(1, 'run out from its start, 0 → 1'), flow: ch(0, 'the chevrons along, in widths') },
    on: [
      [0, 2, 2, { points: [[-105, 230], [-104, -114]] }, 'Floor Tracks', { sx: -5, sy: -94 }],
      [0, 2, 2, { points: [[38, 250], [38, 92], [-50, 92]] }, null, { sx: -5, sy: -94, id: 'b' }],
      [0, 2, 2, { points: [[230, 12], [-38, 12], [-38, -236]], color: '#e39279', heads: 'both' }, null, { sx: -5, sy: -94, id: 'c' }],
      [0, 2, 2, { points: [[-8, -83], [82, -83], [82, -257]] }, null, { sx: -5, sy: -94, id: 'e' }],
    ],
  },
  // ── sheet 02 · async, cache & AI search ──
  queue: {
    about: 'Message Queue (sheet 02): a long porcelain tray, a row of cards standing in it, coral and teal by turns. count how many stand in it, shift lifts the front one out and closes the rest up, lit glows one.',
    size: [180, 70], params: { n: num(11, 'how many cards'), colors: { kind: 'list', default: ['#e39279', '#6f948f'], about: 'the cards\' colours, by turns' } },
    channels: { count: ch(11, 'cards in it, 0 → n'), shift: ch(0, 'the front card leaves, 0 → 1'), lit: ch(0, 'the card glowing, 0 none → n') },
    on: [1, 0, 0, {}, 'Message Queue', { rot: 0, sc: 1.45 }],
  },
  gpu: {
    about: 'GPU Workers (sheet 02): tall thin porcelain slabs in a row, each right of and a little behind the last, a chip drawn on each broad right face. count brings them up, busy lights the chips teal, hot coral.',
    size: [220, 150], params: { n: num(3, 'how many workers'), text: text('', 'printed in each chip (AI)') },
    channels: { count: ch(3, 'workers up, 0 → n'), busy: ch(0, 'chips lit teal, 0 → 1'), hot: ch(0, 'chips glowing coral, 0 → 1') },
    on: [1, 0, 1, {}, 'GPU Workers', { sx: -100, sy: -20, sc: 1.15 }],
  },
  redis: {
    about: 'Redis Cache (sheet 02): a porcelain board like a memory module, chips and marks on it, a yellow sticky note across it "60s TTL" (note, note2). note lands it, ttl fades it as its time runs out, hit flashes teal.',
    size: [230, 130], params: { note: text('60s', 'the note\'s first line'), note2: text('TTL', 'its second line') },
    channels: { note: ch(1, 'the note lands, 0 → 1'), ttl: ch(0, 'its time runs out (fades), 0 → 1'), hit: ch(0, 'a teal flash, 0 → 1') },
    on: [1, 0, 2, {}, 'Redis Cache', { sy: -50, sc: 1.3 }],
  },
  cdn: {
    about: 'CDN Edge Node (sheet 02): a porcelain dome on a round base, a globe\'s lines drawn on it. glow lights it, pulse sends a ring of light out across the paper.',
    size: [200, 200], params: { r: num(88, 'the dome\'s radius mm') },
    channels: { glow: ch(0, 'lit from inside, 0 → 1'), pulse: ch(0, 'a ring running out (loops)') },
    on: [1, 1, 0, {}, 'CDN Edge Node', { sc: 1.35 }],
  },
  embed: {
    about: 'Embedding Model (sheet 02): a frosted glass prism standing, a picture card leaning at its left and a column of 0s and 1s in brackets at its right. in slides the card into the glass, out brings the numbers, glow lights the glass.',
    size: [260, 160], params: { size: num(150, 'its size mm') },
    channels: { in: ch(0, 'the card into the glass, 0 → 1'), out: ch(1, 'the numbers out, 0 → 1'), glow: ch(0, 'the glass lit, 0 → 1') },
    on: [1, 1, 1, {}, 'Embedding Model', { sc: 1.2 }],
  },
  vectordb: {
    about: 'Vector Database (sheet 02): a porcelain hexagonal column, three bands round its middle, teal, coral, teal. rise builds it, glow warms it, scan runs a teal light down its bands.',
    size: [160, 170], params: { r: num(76, 'radius mm'), h: num(170, 'height mm') },
    channels: { rise: ch(1, 'built up, 0 → 1'), glow: ch(0, 'warm light, 0 → 1'), scan: ch(0, 'a search running down it, 0 → 1') },
    on: [1, 1, 2, {}, 'Vector Database', { rot: Math.PI / 4, sc: 1.15 }],
  },
  cluster: {
    about: 'Vector Cluster (sheet 02): meanings as pins (a ball on a thin stick), teal ones together and coral ones apart, and a query (a teal crystal) with lines to its nearest. query brings the crystal, links draws the lines, pick lights its nearest.',
    size: [320, 260], params: { seed: num(7, 'where the pins stand'), near: num(4, 'how many nearest'), query: { kind: 'list', default: [30, -20], about: 'where the query lands [x, z]' }, groups: { kind: 'list', default: [], about: '[{col, n, at: [x, z], spread}] (empty: teal 9 + coral 3)' } },
    channels: { query: ch(1, 'the crystal comes, 0 → 1'), links: ch(1, 'lines to the nearest, 0 → 1'), pick: ch(0, 'the nearest glow, 0 → 1') },
    on: [1, 2, 0, {}, 'Vector Cluster', { sx: -20, sy: 10, sc: 1.25 }],
  },
  scaleset: {
    about: 'Horizontal Scale (sheet 02): rounded porcelain cubes in a row running level across the picture, a gear on each front face and its number (1 … n) on its right face. count brings them in one by one, busy lights them.',
    size: [300, 62], params: { n: num(4, 'how many copies'), size: num(62, 'a cube\'s side mm') },
    channels: { count: ch(4, 'copies up, 0 → n'), busy: ch(0, 'all at work, 0 → 1') },
    on: [1, 2, 1, {}, 'Horizontal Scale', { sc: 1.3 }],
  },
  status: {
    about: 'Status marker (sheet 02; the HUD props): a round counter, kind ok (teal, a tick), warn (mustard, !), fail (coral, a cross), alert (small coral, !). in pops it up, flip turns it over, glow lights it.',
    size: [64, 64], params: { kind: { kind: 'choice', default: 'ok', about: 'ok | warn | fail | alert' }, r: num(0, 'radius mm (0: its kind\'s)') },
    channels: { in: ch(1, 'it pops up, 0 → 1', { eased: true }), flip: ch(1, 'turned face up, 0 → 1'), glow: ch(0, 'lit, 0 → 1') },
    poses: { ok: { about: 'healthy', params: { kind: 'ok' } }, warn: { about: 'a warning', params: { kind: 'warn' } }, fail: { about: 'a failure', params: { kind: 'fail' } }, alert: { about: 'a small alert', params: { kind: 'alert' } } },
    on: [[1, 2, 2, { kind: 'ok' }, null, { sx: -125, sc: 1.4 }], [1, 2, 2, { kind: 'warn' }, 'Status Markers', { sx: 0, id: 'w', sc: 1.4 }], [1, 2, 2, { kind: 'fail' }, null, { sx: 125, id: 'f', sc: 1.4 }], [2, 2, 2, { kind: 'ok' }, null, { sx: 10, sy: -110, id: 'hud' }], [2, 2, 2, { kind: 'alert' }, null, { sx: -100, sy: 40, id: 'hud2' }]],
  },
  // ── sheet 03 · DevOps, CI/CD & observability ──
  laptop: {
    about: 'Dev laptop (sheet 03): a porcelain laptop, lid open, its screen a colour with its system on it: os mac (grey, macOS), win (teal, Win), linux (coral, Linux). open opens the lid, ok puts a tick on the screen, bad a cross.',
    size: [128, 88], params: { os: { kind: 'choice', default: 'mac', about: 'mac | win | linux' }, label: text('', 'another name on the screen') },
    channels: { open: ch(1, 'the lid open, 0 → 1'), ok: ch(0, 'a tick on the screen, 0 → 1'), bad: ch(0, 'a cross on the screen, 0 → 1') },
    poses: { mac: { about: 'macOS', params: { os: 'mac' } }, win: { about: 'Windows', params: { os: 'win' } }, linux: { about: 'Linux', params: { os: 'linux' } } },
    on: [[2, 0, 0, { os: 'mac' }, null, { sx: -104, sy: 20, rot: Math.PI / 2, sc: 1.12 }], [2, 0, 0, { os: 'win' }, 'Dev Laptops', { sx: 18, sy: -95, id: 'w', sc: 1.12 }], [2, 0, 0, { os: 'linux' }, null, { sx: 138, sy: 45, id: 'l', sc: 1.12 }]],
  },
  container: {
    about: 'Docker Image (sheet 03): a porcelain shipping container, long along z, ribbed sides and roof, corner posts, two teal doors on its front end (+z), the whale on its right side (+x). open swings the doors, glow lights it.',
    size: [108, 230], params: { L: num(230, 'length mm') },
    channels: { open: ch(0, 'the doors open, 0 → 1'), glow: ch(0, 'lit from inside, 0 → 1') },
    on: [2, 0, 1, {}, 'Docker Image', { sy: -20, sc: 1.2 }],
  },
  k8s: {
    about: 'Kubernetes (sheet 03): a porcelain tower on four buttress feet, a teal band, a capstone, a ship\'s wheel lying on its top. spin turns the wheel, glow and busy light its band.',
    size: [130, 130], params: { size: num(120, 'its side mm') },
    channels: { spin: ch(0, 'turns of the wheel'), glow: ch(0, 'the band lit, 0 → 1'), busy: ch(0, 'the band pulsing, 0 → 1') },
    on: [2, 0, 2, {}, 'Kubernetes', { sy: -20, sc: 1.1 }],
  },
  cloud: {
    about: 'Cloud Platform (sheet 03): a thick porcelain tray with a raised rim, CLOUD (text) raised on its two sides facing the viewer, small blocks standing on it. fill brings the blocks up, glow lights it.',
    size: [270, 200], params: { text: text('CLOUD', 'the word on its sides'), w: num(270, 'width mm'), d: num(200, 'depth mm') },
    channels: { fill: ch(1, 'the blocks up, 0 → 1'), glow: ch(0, 'lit, 0 → 1') },
    on: [2, 1, 0, {}, 'Cloud Platform', { sy: -30, sc: 1.1 }],
  },
  pipeline: {
    about: 'CI/CD Pipeline (sheet 03): a rail running back to the right, coral then teal, stages printed along it (Build · Test · Canary), a check tile over each, a coral diamond sign with a git branch at its start. run passes the stages, fail breaks one (coral, a cross), sign lights the sign.',
    size: [100, 340], params: { stages: { kind: 'list', default: ['Build', 'Test', 'Canary'], about: 'the stages' } },
    channels: { run: ch(3, 'stages passed, 0 → n'), fail: ch(0, 'the stage that breaks, 0 none → n'), sign: ch(0, 'the sign lit, 0 → 1') },
    on: [2, 1, 1, {}, 'CI/CD Pipeline', { sx: -50, sy: 40, sc: 1.2 }],
  },
  panel: {
    about: 'Metrics / Logs / Traces slab (sheet 03): a porcelain slab with a screen sunk in its top, its name on the back rim. kind metrics (a line chart coral then teal), logs (log lines, a coral and a teal row), traces (a span bar). draw runs the chart or bar out, scroll runs the logs, alert flashes coral.',
    size: [230, 160], params: { kind: { kind: 'choice', default: 'metrics', about: 'metrics | logs | traces' }, title: text('', 'its name (default: its kind)') },
    channels: { draw: ch(1, 'the chart or bar runs out, 0 → 1'), scroll: ch(0, 'the logs run up, 0 → 1'), alert: ch(0, 'a coral flash, 0 → 1') },
    poses: { metrics: { about: 'Metrics', params: { kind: 'metrics' } }, logs: { about: 'Logs', params: { kind: 'logs' } }, traces: { about: 'Traces', params: { kind: 'traces' } } },
    on: [[2, 1, 2, { kind: 'metrics' }, 'Metrics Slab', { sy: -60, sc: 1.38 }], [2, 2, 0, { kind: 'logs' }, 'Logs Slab', { id: 'l', sy: -60, sc: 1.38 }], [2, 2, 1, { kind: 'traces' }, 'Traces Slab', { id: 't', sy: -60, sc: 1.38 }]],
  },
  pill: {
    about: 'A pill (sheet 03\'s Chapter pill; PART 1 OF 3; 10 → 1,000,000 USERS): a porcelain capsule lying on the paper, coloured (teal), its words along it (text). in brings it up, glow lights it.',
    size: [160, 40], params: { text: text('Chapter', 'its words'), color: text('', 'its colour (teal)'), px: num(13, 'capital height mm'), face: text('code', 'code | strong | label'), ink: text('', 'its words\' colour') },
    channels: { in: ch(1, 'it comes up, 0 → 1', { eased: true }), glow: ch(0, 'lit, 0 → 1') },
    on: [[2, 2, 2, { text: 'Chapter', ink: '#2b2622', px: 19 }, 'HUD & Story Props', { sx: -135, sy: -20, rot: Math.PI / 2 }], [3, 0, 1, { text: '10 → 1,000,000 USERS', px: 16, stand: true, tilt: 35.264 }, null, { sx: 0, sy: 60, rot: Math.PI / 4, id: 'u' }]],
  },
  mug: {
    about: 'A coffee mug (sheet 03\'s story props): porcelain, coffee in it, handle to the right. steam rises (loops), full how much is left.',
    size: [80, 62], params: {}, channels: { steam: ch(0, 'wisps rising (loops)'), full: ch(1, 'coffee left, 0 → 1') },
    on: [2, 2, 2, {}, null, { sx: -20, sy: 60 }],
  },
  // ── the scene pictures' things (roadmap, the experiment, the rate limit) ──
  label: {
    about: 'A label: words in JetBrains Mono (face code; strong for bold), lying on the paper reading along x, or standing facing +z (stand, tilt to face a camera looking down). px capitals mm, color, align. write types it out.',
    size: [160, 30], params: { text: text('Label', 'its words'), px: num(16, 'capital height mm'), face: text('code', 'code | strong | label'), color: text('', 'its ink'), align: text('center', 'left | center | right'), stand: { kind: 'choice', default: false, about: 'standing up' }, tilt: num(0, 'standing: leaning back, degrees') },
    channels: { write: ch(1, 'typed out, 0 → 1') },
    on: [[3, 2, 0, { text: '10K Users', px: 20 }, null, { sx: 0, sy: -90, rot: 0, id: 'u' }], [3, 1, 2, { text: 'Bots', px: 18, color: '#c4705a' }, null, { sx: -170, sy: 60, id: 'b' }], [3, 1, 1, { text: '1M', px: 22 }, null, { sx: 260, sy: -60, rot: -Math.PI / 2, id: 'm' }]],
  },
  title: {
    about: 'A title card (the scenes\' header; the sheets\' title): a pale card with a thin dark rim, its title in bold capitals (title) and a line under it (sub). Stands facing +z; tilt leans it back to face a camera looking down. in brings it.',
    size: [320, 70], params: { title: text('THE EXPERIMENT', 'its title'), sub: text('Weekend project to 1M users', 'the line under it'), px: num(22, 'title capital height mm'), tilt: num(0, 'leaning back, degrees') },
    channels: { in: ch(1, 'it comes in, 0 → 1', { eased: true }) },
    on: [3, 0, 1, { tilt: 35.264 }, 'Title card', { sx: 0, sy: -150, rot: Math.PI / 4 }],
  },
  crowd: {
    about: 'A crowd: little ink figures on the paper in an oval (rx, rz mm), kind people (dark ink) or bots (coral, an antenna each), n at most. count shows them from the middle out, walk bobs them along, scatter spreads them.',
    size: [760, 520], params: { kind: { kind: 'choice', default: 'people', about: 'people | bots | dots' }, to: { kind: 'list', default: [], about: 'dots: where they stream to [x, z] mm from the node' }, n: num(0, 'how many (0: 900 people / 14 bots)'), rx: num(0, 'oval half-width mm'), rz: num(0, 'oval half-depth mm'), seed: num(5, 'where they stand'), scale: num(1, 'their size'), color: text('', 'their colour') },
    channels: { count: ch(1, 'how many show, 0 → 1'), walk: ch(0, 'walking (loops)'), scatter: ch(0, 'spread out, 0 → 1'), stream: ch(0, 'dots flow to their target (loops)') },
    poses: { people: { about: 'a crowd of users', params: { kind: 'people' } }, bots: { about: 'a knot of bots', params: { kind: 'bots' } } },
    on: [[3, 1, 0, { n: 700, rx: 200, rz: 140 }, 'Crowd · users', { sy: -40 }], [3, 1, 2, { kind: 'bots' }, 'Crowd · bots', { sx: -60, id: 'b' }]],
  },
  path: {
    about: 'A flow: a dashed line curving over the paper through points [[x, z]…], an arrowhead at its end, beads riding it. color ink, teal or coral; beads how many; bead their colour. draw runs it out, flow moves the beads, beads how many show.',
    size: [400, 120], params: { points: { kind: 'list', default: [[-200, 60], [0, -20], [200, 40]], about: '[[x, z]…] mm from the node' }, color: text('', 'the line (ink)'), beads: num(2, 'how many beads'), bead: text('', 'their colour'), beadR: num(7, 'their radius mm'), dash: num(14, 'a dash mm') },
    channels: { draw: ch(1, 'the line runs out, 0 → 1'), flow: ch(.35, 'the beads along it (loops)'), beads: ch(1, 'how many show, 0 → 1'), glow: ch(0, 'the beads shine, 0 → 1') },
    on: [[3, 1, 1, { points: [[-200, 120], [-60, 40], [120, 20], [220, -60]], color: '#6f948f' }, 'Flow', { sx: 40, sy: -60 }], [3, 1, 1, { points: [[-200, 20], [-40, -60], [160, -100]] }, null, { sx: 40, sy: -60, id: 'b' }]],
  },
  paper: {
    about: 'A paper card lying on the paper (the experiment\'s DEFINITIONS, struck out): its word in mono capitals (text), a coral marker stroke across it. strike draws the stroke, in drops it in, fade fades it.',
    size: [200, 60], params: { text: text('DEFINITIONS', 'its word, or the sheet\'s title'), px: num(12, 'capital height mm'), lines: { kind: 'list', default: [], about: 'terms each followed by a grey rule (a sheet of definitions)' }, w: num(0, 'width mm (0: fitted)'), d: num(0, 'depth mm (0: fitted)') },
    channels: { strike: ch(1, 'the stroke drawn, 0 → 1'), in: ch(1, 'dropped in, 0 → 1'), fade: ch(0, 'faded, 0 → 1') },
    on: [3, 2, 1, {}, 'Paper card', { sx: 0, sy: -40, rot: .5 }],
  },
  search: {
    about: 'The search bar (the roadmap picture): a long porcelain pill lying on the paper, a magnifier and the query in quotes (query). type types it in, caret shows the caret.',
    size: [520, 54], params: { query: text('how to learn backend development', 'what is searched'), px: num(15, 'capital height mm'), w: num(0, 'width mm (0: fits the query)') },
    channels: { type: ch(1, 'typed, 0 → 1'), caret: ch(0, 'the caret, 0 / 1') },
    on: [4, 1, 1, { stand: true, tilt: 57, px: 22 }, null, { dz: -330, y: 14, rot: 0 }],
  },
  uicard: {
    about: 'A screen as a card (the roadmap picture\'s LOGIN PAGE): a porcelain card lying on the paper, its title printed (title), a teal button raised on it (button). in pops it up, press pushes the button, glow lights it.',
    size: [140, 104], params: { title: text('LOGIN PAGE', 'its title'), button: text('SUBMIT', 'its button'), w: num(140, 'width mm'), d: num(104, 'depth mm') },
    channels: { in: ch(1, 'it pops up, 0 → 1', { eased: true }), press: ch(0, 'the button pressed, 0 → 1'), glow: ch(0, 'lit, 0 → 1') },
    on: [4, 1, 1, { w: 104, d: 76 }, null, { rot: 0 }],
  },
  tiles: {
    about: 'The roadmap\'s tiles (the roadmap picture): hundreds of porcelain keycaps in rings round an empty middle, a line icon on each, mostly grey, some coral and teal; lines run in from the inner rings to the middle. rings, inner (the middle\'s radius mm), seed. in lands the rings outside in, pull runs the lines in, fade sinks the tiles away.',
    size: [1200, 1200], params: { rings: num(7, 'how many rings'), inner: num(150, 'the empty middle\'s radius mm'), seed: num(11, 'which icons where'), cap: num(44, 'a cap\'s side mm'), turn: num(.45, 'how far each cap turns to follow its ring'), logos: { kind: 'list', default: [], about: 'logo assets printed one a cap (repeats spread apart)' }, exclude: { kind: 'list', default: [], about: 'logos kept off ordinary caps' }, holes: { kind: 'list', default: [], about: '[[ring, index]…] caps left out' }, card: { kind: 'list', default: [104, 76], about: 'the middle card [w, d] the arrows end on' } },
    channels: { in: ch(1, 'the caps land as a ripple, 0 → 1'), prints: ch(1, 'the logos print over the icons, 0 → 1'), split: ch(0, 'the field parts into its sectors, 0 → 1'), pull: ch(1, 'arrows in to the card, 0 → 1'), fade: ch(0, 'the tiles sink away from the middle out, 0 → 1') },
    on: [4, 1, 1, { rings: 16, inner: 150, turn: .3 }, null, { id: 'f' }],
  },
  // ── (2026-11-27) for the scene flows ──
  logotile: {
    about: 'A tool\'s real logo on a tag in its brand colour (comment 14): a rounded cap in the brand\'s colour, the logo printed on its face in one ink, the tool\'s name on the paper under it; standing and floating (stand), or lying (a roadmap keycap). in pops it up, glow lights it, float bobs it.',
    size: [44, 44], params: { logo: text('', 'the logo asset'), name: text('', 'the tool (printed under it with label)'), size: num(44, 'mm across'), color: text('', 'the cap: the brand\'s colour'), mono: num(1, '1: printed in one ink; 0: the logo\'s own colours'), ink: text('', 'the logo\'s ink (cream on a brand colour)'), stand: num(0, '1: standing facing +z, floating'), tilt: num(0, 'degrees leaned back when standing'), lift: num(16, 'mm above the paper when standing'), label: num(0, '1: its name on the paper under it') },
    channels: { in: ch(1, 'it pops up, 0 → 1', { eased: true }), glow: ch(0, 'lit, 0 → 1'), float: ch(0, 'a standing tag bobs (loops)'), brand: ch(1, 'plain porcelain → its brand colour, 0 → 1') },
  },
  photocard: {
    about: 'A photo as a card (the flows\' photo, neon_night.jpg, raw photo tile, the READY portrait): a thin porcelain card, a picture inset in its top (photo, a board picture; else drawn hills and a sun), caption printed under it. stand: standing facing +z, leaned back tilt degrees. in pops it up, glow lights it, blocked turns it coral (refused), noir puts a neon filter on the picture.',
    size: [92, 70], params: { photo: text('', 'the picture asset (none: a drawn landscape)'), caption: text('', 'printed under the picture'), w: num(92, 'mm'), d: num(70, 'mm'), t: num(5, 'thickness mm'), stand: num(0, '1: standing facing +z'), tilt: num(0, 'degrees leaned back when standing'), rim: text('', 'the card round the picture (teal: a request carrying it)') },
    channels: { in: ch(1, 'it pops up, 0 → 1', { eased: true }), glow: ch(0, 'lit, 0 → 1'), blocked: ch(0, 'refused: coral, 0 → 1'), noir: ch(0, 'the neon filter on the picture, 0 → 1'), badge: ch(0, 'a check badge stamps on its corner (verified), 0 → 1') },
  },
  wristband: {
    about: 'The JWT wristband (the auth picture): a festival band lying on the paper, teal (color; coral: a forged one), a porcelain tag printed JWT (text) on its front, a silver seal with a tick pressed on the tag. in drops it in, seal stamps the seal, glow lights the band.',
    size: [130, 130], params: { color: text('', 'the band (teal by default)'), text: text('JWT', 'on the tag'), r: num(56, 'radius mm') },
    channels: { in: ch(1, 'it drops in, 0 → 1'), seal: ch(1, 'the seal stamped, 0 → 1'), glow: ch(0, 'the band lit, 0 → 1') },
  },
  slot: {
    about: 'A place to come (comment 24): a dashed rounded outline printed on the paper the size of the piece that will stand there, its number pale inside. in draws the dashes round, fill fades it as the piece arrives.',
    size: [150, 150], params: { w: num(150, 'width mm'), d: num(150, 'depth mm'), r: num(18, 'corner radius mm'), n: text('', 'its number') },
    channels: { in: ch(1, 'the dashes draw round, 0 → 1'), fill: ch(0, 'it fades as the piece arrives, 0 → 1') },
    on: [3, 2, 2, { n: '2', w: 160, d: 120 }, null, { sx: 140, sy: 20, id: 's' }],
  },
  halo: {
    about: 'Healthy, done, working (comment 32): a pool of teal light on the paper under a piece. in brings it up.',
    size: [200, 200], params: { size: num(200, 'width mm') },
    channels: { in: ch(1, 'it comes up, 0 → 1') },
  },
  table: {
    about: 'A small table (comment 30; Postgres\'s tables): a thin porcelain card, a header row and rows of short mono text and numbers. stand: standing facing +z; top: drawn over everything (an aside). in brings it up, write types its rows, scan runs a teal bar down to the hit row, add slides the last row in, bad turns it coral.',
    size: [300, 190], params: { title: text('', 'its name'), cols: { kind: 'list', default: ['id', 'name', 'value'], about: 'the header\'s cells' }, rows: { kind: 'list', default: [], about: '[[cell…]…]' }, last: { kind: 'list', default: [], about: 'a row that comes in later' }, hit: num(0, 'the row a search stops on'), w: num(300, 'mm'), h: num(190, 'mm'), stand: num(0, '1: standing facing +z'), tilt: num(0, 'degrees leaned back'), top: num(0, '1: drawn over everything') },
    channels: { in: ch(1, 'it comes up, 0 → 1', { eased: true }), write: ch(1, 'its rows type in, 0 → 1'), scan: ch(0, 'a teal bar runs down to the hit row, 0 → 1'), add: ch(0, 'the last row slides in, 0 → 1'), bad: ch(0, 'the last row turns coral, 0 → 1'), lit: ch(0, 'the last row lit teal (a new row written), 0 → 1') },
    on: [3, 2, 2, { title: 'photos', cols: ['id', 'user', 'url'], rows: [['1', 'ana', '/p/1.jpg'], ['2', 'ben', '/p/2.jpg'], ['3', 'cai', '/p/3.jpg']] }, 'Table · Slot', { sx: -90, sy: 0, id: 't', sc: .8 }],
  },
  block: {
    about: 'A porcelain block with words printed on its faces (the big API Server cube with 99% CPU on its top, the DENIED wall, a numbered tag): w × h × d, top / front (+z) / right (+x) words ("/" breaks a line), px (0: fitted), face, color, ink. in grows it up out of the paper, glow warms it, hot turns it coral and glowing, dim greys it.',
    size: [150, 150], params: { w: num(150, 'mm'), h: num(150, 'mm'), d: num(150, 'mm'), r: num(0, 'corner radius mm (0: 14% of the smaller side)'), top: text('', 'words on its top'), front: text('', 'words on its front (+z)'), right: text('', 'words on its right (+x)'), px: num(0, 'letter size mm (0: fitted)'), face: text('code', 'code | strong | label'), color: text('', 'its porcelain'), ink: text('', 'the words\' colour') },
    channels: { in: ch(1, 'it grows up, 0 → 1', { eased: true }), glow: ch(0, 'warm light, 0 → 1'), hot: ch(0, 'overloaded: coral, glowing, 0 → 1'), dim: ch(0, 'switched off, 0 → 1'), teal: ch(0, 'done, it works: teal, 0 → 1') },
  },
};
