// "I Scaled an AI App From 1 to 1,000,000 Users (Every Backend Tool Explained)": the storyboard, planned by hand
// (2026-11-19) on the creator's script and production bible, in the look of the creator's two style frames
// (docs/ai-app-million-users/style-queue.png, style-vector.png). Plan: docs/ai-app-million-users-plan.md.
//     node scripts/ai-app-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// One desk, one map that only grows: VibeLens, an AI photo-filter app, is built as clay and wood blocks on cream dotted
// paper, seen from the front about 35° down. Every crisis lands on that map and every tool snaps onto its own fixed
// plot; nothing already on the desk is ever moved to make room. The HUD is a pinned paper card, top right.
// The narration is the creator's, kept word for word except the fixes listed in production.openQuestions.
// The brief is final from the first import (the server refuses a changed brief): later facts go in production notes.
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'i-scaled-an-ai-app-to-a-million-users';
const CHAPTERS = [
  ['open', 'The roadmap trap', '#2B2B2B'], ['launch', 'Weekend launch', '#D9C8AE'], ['pirates', 'Free-credit pirates', '#C0392B'],
  ['queue', 'Frozen upload screen', '#E3B23C'], ['cache', 'Gallery meltdown', '#C8664A'], ['vector', 'Photos with this vibe', '#B9A6D6'],
  ['scale', 'One server hits the wall', '#8A8A8A'], ['docker', 'Works on my machine', '#3D6FB6'], ['k8s', 'The 3 AM spike', '#2F4F86'],
  ['cicd', 'Friday deploy', '#5B5FA8'], ['observe', 'Flying blind', '#7F9A7A'], ['close', 'The complete picture', '#D9C8AE'],
];
const VIEW = 'The desk from the front, about 35° down, as in the style frames';
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE ROADMAP TRAP ─────────────────────────────
S('roadmap-wall', 'Fifty logos', 'The roadmap', 'open', {
  hero: true,
  camera: ['A paper search sheet on the desk, then the printed roadmap growing out of its first result to fill the frame', 'Straight down onto the desk', 'Close on the search box, back as the roadmap grows, then a slow push from 100% to 135% while the cards crowd in', 'Opens the video'],
  say: [`If you have ever searched "how to learn backend development," you have probably seen a chart that looks like this.`, `Fifty logos. Twenty categories.`,
    `Spring Boot, Docker, Kafka, Redis, Kubernetes, Vector Databases, Prometheus, and a sinking feeling that you are supposed to memorize all of them before you are allowed to build a login page.`],
  see: [
    [0, `A paper search sheet lies on the cream desk, a caret blinking in its empty search box. "how to learn backend development" types itself word by word with the voice; three results drop in under it, the first with a small picture of a tangled chart.`],
    [0, `The chart picture grows out of the first result onto the desk while the camera pulls back: a big printed roadmap, twenty charcoal category labels joined by a tangle of thin ink lines, no cards yet.`, 'that'],
    [1, `Fifty cards with real logos (PostgreSQL, Redis, Kafka, Docker, Kubernetes, NGINX, Prometheus, Pinecone, AWS and more) flood in from every edge and pin themselves down. A typed count in the corner ticks up: 50 TOOLS · 20 CATEGORIES.`, 'Fifty'],
    [2, `Each logo lifts a few millimetres off the chart as it is named: Spring Boot, Docker, Kafka, Redis, Kubernetes, Qdrant, Prometheus.`, 'Spring'],
    [2, `The push closes in until the cards fill the frame edge to edge. One small card in the bottom corner, half buried, reads LOGIN PAGE.`, 'login'],
  ],
  onScreen: ['50 TOOLS', '20 CATEGORIES', 'LOGIN PAGE'],
  composition: 'The chart fills the frame and keeps crowding; the LOGIN PAGE card is small at the bottom right.',
  purpose: 'The hook: the roadmap every beginner has seen, and the feeling it gives.',
  assumes: [], establishes: ['Backend roadmaps list dozens of tools'],
  link: 'You do not have to learn them all first.',
  keep: ['Real logos on cream cards', 'The chart is a generic roadmap, never a copy of a real site'],
});
S('you-dont', `You don't`, 'Lights off', 'open', {
  hero: true,
  camera: ['The bare desk with one wooden cube in the middle', 'The desk view, from the front about 35° down', 'Lifts from straight down to the desk view while the chart clears; then holds with a slow drift', 'The chart clears on camera; no cut'],
  say: [`You don't.`, { pause: 'The chart clears.', seconds: 1.2 }, `Here is the secret nobody tells beginners: none of these tools were invented to make roadmaps look intimidating.`, `Every single one of them is a scar from a specific outage.`],
  see: [
    [0, `Every card flips face down in one ripple and slides off the desk at once, like a breaker thrown. The lamp dips for a moment.`],
    [1, `Bare cream dotted paper. In the middle sits one small sand-coloured wooden cube under a soft key from the left. A paper card pins itself to the top right: USERS: 1 · LATENCY: 35 ms · ● HEALTHY.`],
    [2, `Three of the vanished cards drift back faintly round the cube: Redis, Kafka, Kubernetes.`, 'invented'],
    [3, `A short red marker line is drawn across each card like a stitched cut, and a small tag settles under it: DB MELTED, SITE FROZE, 3 AM SPIKE. Then the three cards fade.`, 'scar'],
  ],
  onScreen: ['USERS: 1', 'LATENCY: 35 ms', 'HEALTHY', 'DB MELTED', 'SITE FROZE', '3 AM SPIKE'],
  composition: 'The cube is small and central on a wide empty desk: all the room the map will grow into.',
  purpose: 'The promise: every tool exists because of an outage.',
  assumes: ['The roadmap'], establishes: ['Each tool answers a specific failure', 'The HUD card'],
  link: 'So build something and let it break.',
  keep: ['The HUD card is pinned top right from here to the end', 'The scar tags return in the last scene'],
});
S('vibelens', 'VibeLens', 'The app', 'open', {
  camera: ['The phone at the left of the desk and the empty desk to its right', VIEW, 'A slow pan from the phone across the empty desk, ending on the cube', 'Stays on the desk'],
  say: [`So instead of memorizing a list of definitions, we are going to build a tiny weekend project: an AI photo filter app called VibeLens.`, `And watch it go viral, from ten users to one million.`,
    `Every time the app is about to die, we are going to unlock the exact backend tool built to save it.`, `Let's launch.`],
  see: [
    [0, `A phone, drawn in black outline as in the style frame, slides in at the left of the desk and stands up. On its screen: VibeLens, a selfie of a smiling young woman (generated, not a real person), and three style chips: 90S ANIME, RETRO PIXEL, CYBERPUNK NOIR.`, 'VibeLens'],
    [0, `The CYBERPUNK NOIR chip fills as if tapped. The selfie wipes into a neon cyberpunk portrait, then pixel art, then 90s anime.`, 'filter'],
    [1, `The HUD rolls 1 → 10. A faint dashed pencil line runs from the phone across the empty desk to the right edge.`, 'viral'],
    [2, `Along it, dotted pencil rectangles appear on the paper, empty plots waiting to be built, like sites on a city map.`, 'unlock'],
    [3, `The pan settles on the wooden cube.`],
  ],
  onScreen: ['VibeLens', '90S ANIME', 'RETRO PIXEL', 'CYBERPUNK NOIR', 'USERS: 10'],
  composition: 'The phone at the left third, standing; the empty plots run to the right, the cube left of centre.',
  purpose: 'Introduces the app and the rule of the video: one tool per crisis.',
  assumes: [], establishes: ['VibeLens turns selfies into styled art', 'The map will grow plot by plot'],
  link: 'Friday night.',
  keep: ['The same selfie and its three styles all video', 'Dotted plots are fixed places on the desk; each tool lands on its own'],
});

// ───────────────────────────── WEEKEND LAUNCH ─────────────────────────────
S('friday-night', 'Three things', 'Friday night', 'launch', {
  camera: ['The phone, the cube and the front plots', VIEW, 'Holds with a slow drift', 'Stays on the desk'],
  say: [`Friday night. You build VibeLens and share the link in a group chat with ten friends.`, `To make this work, you only need three things.`],
  see: [
    [0, `Ten small chat bubbles pop up over the phone one by one. Ten small teal clay beads roll out of it along a dashed ink path toward the cube. HUD: USERS: 10 · LATENCY: 45 ms.`, 'ten'],
    [1, `Three dotted plots ink themselves in: the cube's own, and two on the front row of the desk, in front of and to the right of the cube. A pencil 1, 2, 3 beside each.`, 'three'],
  ],
  onScreen: ['USERS: 10', 'LATENCY: 45 ms', '1', '2', '3'],
  composition: 'The phone at the left, the cube centre, the two front plots below and right of it.',
  purpose: 'Sets up the first three pieces.',
  assumes: ['VibeLens'], establishes: ['Requests are teal beads on dashed paths'],
  link: 'First, the brain.',
  keep: ['Teal round beads = live HTTP requests, all video'],
});
S('the-brain', 'The backend framework', 'Framework', 'launch', {
  camera: ['The cube, with the phone at the left edge', VIEW, 'A gentle push to the cube', 'Stays on the desk'],
  say: [`First, a Backend Framework: something like FastAPI in Python, Node with Express, Go, or Spring Boot.`, `Think of this as the brain of your app.`,
    `When a phone taps "Generate," it sends an HTTP request to your backend code, which decides what to do next: validate the photo, call an AI image model, and send the result back.`],
  see: [
    [0, `The cube settles firmly on its plot and an ink label writes itself on the paper in front of it: API SERVER. Four small logo cards flick past on its front face, one per name: FastAPI, Express, Go, Spring Boot.`, 'FastAPI'],
    [1, `A warm light comes on inside the cube.`, 'brain'],
    [2, `On the phone the GENERATE button fills. A teal bead rolls along the dashed path into the cube with a tiny tag: POST /generate.`, 'request'],
    [2, `Three ticks light on the cube's face in turn: VALIDATE, CALL MODEL, REPLY. At the far right of the desk sits a small charcoal block with a chip on top: AI MODEL. The bead runs to it and back, and returns to the phone with the cyberpunk portrait.`, 'validate'],
  ],
  onScreen: ['API SERVER', 'POST /generate', 'VALIDATE', 'CALL MODEL', 'REPLY', 'AI MODEL'],
  composition: 'The cube is the largest thing; the AI model block small at the far right.',
  purpose: 'The backend framework: the code that receives a request and decides what to do.',
  assumes: ['Requests are beads'], establishes: ['The API server receives requests', 'It calls an AI model and replies'],
  link: 'But it forgets everything when it restarts.',
  keep: ['The AI model block stands where the GPU workers will be (far right, back of the front row)'],
});
S('long-memory', 'Long-term memory', 'PostgreSQL', 'launch', {
  camera: ['The cube and plot 2', VIEW, 'Eases down and right to take in plot 2', 'Stays on the desk'],
  say: [`Second, a Relational Database. Let's use PostgreSQL.`, `Your backend code has short-term memory; if the server restarts, everything in RAM evaporates.`, `Postgres is your app's long-term memory.`,
    `It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo someone created.`],
  see: [
    [0, `A terracotta clay cylinder drops onto plot 2 and settles with a small bounce. Its logo card: the PostgreSQL elephant. Ink label: POSTGRESQL.`, 'PostgreSQL'],
    [1, `Three small values glow inside the cube: user_402, last filter, photo in progress. The cube's light blinks off and on under a tag RESTART, and the values are gone.`, 'restarts'],
    [2, `A thin ink line joins the cube to the cylinder.`, 'long-term'],
    [3, `The cylinder's lid lifts and three small paper tables fan out above it: users, filters, photos, the last with a photo_url column.`, 'tables'],
  ],
  onScreen: ['POSTGRESQL', 'RESTART', 'users', 'filters', 'photos', 'photo_url'],
  composition: 'Cube upper left of centre, cylinder lower right of it; the paper tables fan above the cylinder.',
  purpose: 'The database: memory that survives a restart.',
  assumes: ['The API server'], establishes: ['RAM is lost on restart', 'Postgres keeps structured data in tables'],
  link: 'And the photos themselves?',
  keep: ['Postgres is the terracotta cylinder, all video'],
});
S('the-bucket', 'Files go in a bucket', 'Object storage', 'launch', {
  camera: ['Postgres and plot 3', VIEW, 'A small move right to plot 3', 'Stays on the desk'],
  say: [`Third, and beginners miss this constantly: Object Storage, like Amazon S3 or Cloudflare R2.`, `You do not dump giant five-megabyte photos straight into your database.`,
    `Databases are built for fast, searchable rows of text and numbers, not raw media files.`, `So you drop the actual image file into object storage, and you only save its URL inside Postgres.`],
  see: [
    [0, `A grey concrete bucket lands on plot 3 beside the cylinder. Logo cards: Amazon S3, Cloudflare R2. Ink label: OBJECT STORAGE.`, 'Object'],
    [1, `A thick photo print, a heavy block marked 5 MB · JPG, slides at the cylinder and bounces off its lid with a small red marker X.`, 'giant'],
    [2, `The photos table above the cylinder shows short neat rows of text and numbers; the block is plainly far too big for a row.`, 'rows'],
    [3, `The photo drops into the bucket. A thin paper strip, s3://vibelens/img_99.jpg, slides into the photo_url column.`, 'drop'],
  ],
  onScreen: ['OBJECT STORAGE', '5 MB · JPG', 's3://vibelens/img_99.jpg'],
  composition: 'Cylinder and bucket side by side on the front row; the paper table above the cylinder.',
  purpose: 'Object storage: files in a bucket, only their address in the database.',
  assumes: ['Postgres tables'], establishes: ['Big files go to object storage', 'Postgres keeps only the URL'],
  link: 'That is the whole app.',
  keep: ['S3 is the grey concrete bucket, all video'],
});
S('stop-here', 'You can stop here', 'Stop here', 'launch', {
  camera: ['The phone and the three pieces', VIEW, 'Eases back to frame all four', 'Stays on the desk'],
  say: [`Look at how clean this is. One server, one database, one storage bucket.`, `And I want to be brutally honest with you: for ninety percent of side projects and early startups, you can stop right here.`, `Until Monday morning, when your link hits Reddit.`],
  see: [
    [0, `The three pieces light in turn as they are named.`, 'One'],
    [1, `A sage-green marker tick is drawn beside the trio, with a small tag: 90% OF PROJECTS.`, 'ninety'],
    [2, `A post card with the Reddit logo slides in from the left edge and pins itself beside the phone, its upvote count climbing fast. The HUD rolls 10 → 500 and its dot turns red: ABUSE DETECTED. The green tick is crossed out in red.`, 'Reddit'],
  ],
  onScreen: ['90% OF PROJECTS', 'USERS: 500', 'ABUSE DETECTED'],
  composition: 'The trio centred with the phone at the left; the post card at the left edge.',
  purpose: 'The honest beat: most projects never need more. Then the spike.',
  assumes: ['The three pieces'], establishes: ['Three pieces are enough for most projects'],
  link: 'Two nightmares at once.',
  keep: ['Sage green = healthy, red marker = fault'],
});

// ───────────────────────────── FREE-CREDIT PIRATES ─────────────────────────────
S('two-nightmares', 'Two nightmares', 'The attack', 'pirates', {
  camera: ['The left half of the map: phone, path, cube, bucket', VIEW, 'Holds; a small push toward the cube as the swarm arrives', 'Stays on the desk'],
  say: [`Suddenly, two nightmares hit at once.`, `First, someone realizes your endpoint has no lock on the door. They change a user ID in the URL and start downloading other people's private photos.`,
    `Second, a script kiddie writes a ten-line bot that spams your "Generate Filter" button ten thousand times an hour.`, `Every AI image costs you real money to compute, and within forty minutes, your credit card is bleeding.`],
  see: [
    [1, `A paper URL strip lies on the path: /photos/user_12. A red cursor deletes "12" and types "89". The request reaches the bucket and pulls out someone else's selfie, which flies back to the left.`, 'change'],
    [2, `Hundreds of small red beads pour in from the left edge at the cube.`, 'bot'],
    [3, `A tag beside the AI model block counts up: $40/hr, $180/hr, $420/hr. HUD: AI BILL: $420/hr in red.`, 'money'],
  ],
  onScreen: ['/photos/user_12', '/photos/user_89', 'AI BILL: $420/hr'],
  composition: 'The URL strip on the path at the left, the swarm converging on the cube, the bill tag at the right.',
  purpose: 'Two attacks: reading other people\'s photos, and draining the AI budget with a bot.',
  assumes: ['The map'], establishes: ['No access check lets anyone read any photo', 'A bot runs up the AI bill'],
  link: 'Three tools, two questions.',
  keep: ['Red beads = attacks'],
});
S('who-are-you', 'Who are you?', 'Authentication', 'pirates', {
  camera: ['The path in front of the cube', VIEW, 'A push to the gate as it lands', 'Stays on the desk'],
  say: [`You just unlocked Authentication, Authorization, and Rate Limiting.`, `People lump these together, so let's split them cleanly.`, `Authentication answers: who are you?`,
    `You let users sign in with OAuth, "Continue with Google," so you aren't storing risky passwords yourself.`,
    `Once verified, your server hands them proof of identity: either a Session Cookie, like a coat-check ticket the server looks up in a database, or a JWT, a JSON Web Token.`],
  see: [
    [0, `A wooden gate with two arches slides onto the path just in front of the cube and locks into the desk with a click. Ink labels: WHO? on the first arch, ALLOWED? on the second.`, 'Authentication'],
    [2, `The first arch lights.`, 'who'],
    [3, `On the phone a CONTINUE WITH GOOGLE button (the Google logo) fills, and a small OK stamp lands beside it.`, 'Continue'],
    [4, `Beside the gate: a numbered coat-check ticket on a string, with a dashed line running to the Postgres cylinder.`, 'Cookie'],
    [4, `Next to it, a fabric wristband turns over to show three printed segments: HEADER · PAYLOAD · SIGNATURE.`, 'JSON'],
  ],
  onScreen: ['WHO?', 'ALLOWED?', 'CONTINUE WITH GOOGLE', 'HEADER', 'PAYLOAD', 'SIGNATURE'],
  composition: 'The gate in the middle of the frame; the phone at the left edge; the two tokens in front of the gate.',
  purpose: 'Authentication: proving who you are, by session or by token.',
  assumes: ['The attack'], establishes: ['OAuth lets Google check the password', 'A session is looked up; a JWT carries its own proof'],
  link: 'What makes the wristband trustworthy?',
  keep: ['The gate stays in front of the cube all video'],
});
S('the-wristband', 'The signed wristband', 'JWT', 'pirates', {
  camera: ['The wristband close, then the gate', `${VIEW}, pushed in`, 'Close on the wristband; eases back to the gate on "flash"', 'Stays on the desk'],
  say: [`Think of a JWT like a tamper-proof festival wristband signed with a secret stamp.`, `Every time the user sends a request, they flash that wristband, and your server instantly knows who they are without checking the database every time.`],
  see: [
    [0, `The wristband lies on the desk. A rubber stamp comes down on it by itself and lifts: an ink seal over the SIGNATURE segment.`, 'stamp'],
    [1, `On the path, every teal bead now carries a tiny green wristband and passes the first arch at once.`, 'flash'],
    [1, `The coat-check line to Postgres fades. A small tag: DATABASE LOOKUPS: 0.`, 'without'],
  ],
  onScreen: ['DATABASE LOOKUPS: 0'],
  composition: 'The wristband large in the middle, then the gate with beads passing it.',
  purpose: 'Why a JWT needs no database lookup.',
  assumes: ['Session and JWT'], establishes: ['A signed token proves identity by itself'],
  link: 'Knowing who someone is is not enough.',
  keep: ['Green wristband on a bead = authenticated'],
});
S('allowed', 'Are you allowed?', 'Authorization', 'pirates', {
  camera: ['The second arch and the bucket', VIEW, 'Holds with a slow drift', 'Stays on the desk'],
  say: [`Authorization answers: what are you allowed to touch?`, `Just because you are logged in as Alex doesn't mean you can delete Jordan's photos.`, `Your backend checks ownership before handing anything back.`],
  see: [
    [0, `The second arch lights.`, 'allowed'],
    [1, `Two photo cards stand by the bucket with name tags: ALEX and JORDAN. A bead with an ALEX wristband carries a tag: DELETE jordan/photo_7.`, 'Jordan'],
    [2, `The second arch compares the wristband with the photo's owner and the bead crumbles to red dust: 403 FORBIDDEN. The /user_89 strip from before reaches the same arch and crumbles too.`, 'checks'],
  ],
  onScreen: ['ALEX', 'JORDAN', 'DELETE jordan/photo_7', '403 FORBIDDEN'],
  composition: 'The gate at the left of centre, the two photo cards by the bucket at the right.',
  purpose: 'Authorization: checking what a known user may touch.',
  assumes: ['Authentication'], establishes: ['Ownership is checked on every request'],
  link: 'And the bots?',
  keep: ['Alex and Jordan are the only two named users'],
});
S('rate-limit', 'Five an hour', 'Rate limiter', 'pirates', {
  camera: ['The gate with the swarm arriving', VIEW, 'Holds; eases back on "burning"', 'Stays on the desk'],
  say: [`And right beside that bouncer, you add a Rate Limiter: "Free accounts get five AI renders per hour."`, `The bots slam into a wall of four-twenty-nine "Too Many Requests" errors.`, `Your wallet stops burning.`],
  see: [
    [0, `A small dial gauge clips onto the gate: 5 / HOUR, its needle stepping up with each render.`, 'Rate'],
    [1, `The red swarm hits the gate and bounces off in little paper shards stamped 429.`, 'slam'],
    [2, `The bill tag counts down to $12/hr and the HUD dot turns green: SECURED.`, 'wallet'],
    [2, `Then the HUD rolls 500 → 3,000 and a latency figure climbs past 14,000 ms in red.`, 'burning'],
  ],
  onScreen: ['5 / HOUR', '429', '$12/hr', 'SECURED', 'USERS: 3,000', 'LATENCY: 14,200 ms'],
  composition: 'The gate central; shards scatter to the left.',
  purpose: 'Rate limiting stops the bots and the bill.',
  assumes: ['The gate'], establishes: ['A rate limiter caps requests per user'],
  link: 'Now real users are stuck.',
  keep: ['The 5 / HOUR gauge stays on the gate'],
});

// ───────────────────────────── FROZEN UPLOAD SCREEN ─────────────────────────────
S('frozen-screen', 'Twelve seconds', 'Synchronous', 'queue', {
  camera: ['The phone, then the cube and the AI model block', VIEW, 'Starts close on the phone; eases back along the thread to the model block', 'Stays on the desk'],
  say: [`Here is the brutal reality of AI apps: generating a high-res stylized photo is slow.`, `It takes anywhere from eight to fifteen seconds of heavy GPU math.`, `Right now, our app is synchronous.`,
    `When a user clicks "Apply Filter," the backend server freezes that connection and sits there staring at the AI model for twelve full seconds before sending a reply.`],
  see: [
    [0, `Close on the phone: a spinner turns over the selfie, with a timer under it: 00:08… 00:12.`, 'slow'],
    [1, `The AI model block glows hot. A marker note beside it: 12 s PER IMAGE.`, 'eight'],
    [2, `The cube's front opens to show eight small slots in a row: its worker threads.`, 'synchronous'],
    [3, `A taut ink thread runs from the phone through one slot to the model block and stays stretched, a little clock on it ticking to 12.`, 'freezes'],
  ],
  onScreen: ['00:08', '00:12', '12 s PER IMAGE'],
  composition: 'The phone large at first; then the line phone → cube → model block across the frame.',
  purpose: 'Synchronous work: the server holds a connection for the whole twelve seconds.',
  assumes: ['The API server calls the model'], establishes: ['An AI image takes about 12 s', 'A synchronous server waits the whole time'],
  link: 'Now fifty people at once.',
  keep: ['The cube has eight thread slots'],
});
S('the-jam', 'The whole site times out', 'Timeouts', 'queue', {
  camera: ['The open cube', `${VIEW}, pushed in`, 'Holds close on the slots', 'Stays on the desk'],
  say: [`With fifty people doing that at once, every worker thread on your server gets jammed.`, `New users try to load the homepage, something that should take twenty milliseconds, and the entire site times out.`],
  see: [
    [0, `The eight slots fill, each holding a bead tied by a thread to the model block, and turn red one by one. Behind them a line of beads piles up along the path.`, 'jammed'],
    [1, `A small bead tagged GET / · 20 ms arrives, finds no free slot, waits, and drops off the path: 504 TIMEOUT. HUD: ● TIMEOUTS.`, 'homepage'],
  ],
  onScreen: ['GET / · 20 ms', '504 TIMEOUT', 'TIMEOUTS'],
  composition: 'The eight slots across the middle of the frame; the queue of beads at the left.',
  purpose: 'Why one slow job takes down even the fast pages.',
  assumes: ['Synchronous work'], establishes: ['Waiting threads block every other request'],
  link: 'Separate taking the work from doing it.',
  keep: ['Red slot = blocked thread'],
});
S('accept-vs-do', 'Accepting work, doing work', 'The split', 'queue', {
  camera: ['The cube and the empty plot to its right', VIEW, 'A small move right to the empty plot', 'Stays on the desk'],
  say: [`You need to separate accepting work from doing work.`, `Enter Message Queues and Background Workers: tools like RabbitMQ, Redis Streams, or Apache Kafka.`],
  see: [
    [0, `A pencil line splits the cube's job in two: ACCEPT on the cube, DO on the AI model block at the far right. Between them, a long empty dotted plot runs diagonally across the desk.`, 'accepting'],
    [1, `Three logo cards pin themselves to the empty plot: RabbitMQ, Redis, Apache Kafka.`, 'RabbitMQ'],
  ],
  onScreen: ['ACCEPT', 'DO'],
  composition: 'The cube at the left, the model block at the right, the empty diagonal plot between.',
  purpose: 'Names the idea and the tools before the metaphor.',
  assumes: ['The jam'], establishes: ['Taking a request and doing the work can be split'],
  link: 'Think of a coffee shop.',
  keep: ['The queue plot runs diagonally from the cube toward the far right, as in the style frame'],
});
S('coffee-shop', 'Take the order, hand a ticket', 'Coffee shop', 'queue', {
  camera: ['A small café diorama in front of the map, the map soft behind it', `${VIEW}, pushed in`, 'Holds; drifts from the left half to the right half', 'The diorama slides onto the desk in front of the map; no cut'],
  say: [`Think of it like a busy coffee shop.`, `The cashier doesn't make you stand at the register while they steam the milk.`, `They take your order, hand you a ticket, and stick that ticket on a rail for the baristas.`],
  see: [
    [0, `A small wooden café counter slides onto the front of the desk, split in two halves. The map behind softens out of focus.`],
    [1, `Left half, tinted faintly red: the register's light goes AWAY while a milk jug steams on the espresso machine by itself. A row of order slips waits at the register, each with a patience bar shrinking to red.`, 'stand'],
    [2, `Right half, tinted sage: the register prints a numbered mustard ticket, the ticket clips onto a rail, and the next slip is served at once (1 s). Behind, three espresso machines each pull a ticket off the rail and brew.`, 'ticket'],
  ],
  onScreen: ['AWAY', '1 s'],
  composition: 'The two halves side by side across the frame, the rail of tickets on the right half.',
  purpose: 'The everyday picture of a queue: a ticket instead of a wait.',
  assumes: ['Accept versus do'], establishes: ['A ticket on a rail lets the counter keep serving'],
  link: 'VibeLens does the same.',
  keep: ['No people: machines, slips and tickets move by themselves', 'Mustard tickets = queued jobs, the same tickets as the queue'],
});
S('the-ticket', 'A thirty-millisecond reply', 'The queue', 'queue', {
  hero: true,
  camera: ['The cube, the new conveyor and the phone', VIEW, 'Eases back as the conveyor builds itself to the right', 'The café slides off the desk; no cut'],
  say: [`In VibeLens, when a user uploads a selfie, our API server drops the raw photo into object storage,`,
    `pushes a tiny job ticket onto a Message Queue, saying "User four-oh-two wants Cyberpunk Noir on photo ninety-nine,"`, `and replies in thirty milliseconds: "Got it! Check back in a moment."`],
  see: [
    [0, `The café slides away. A bead from the phone reaches the cube; a small photo drops from the cube into the bucket.`, 'drops'],
    [1, `A rounded wooden conveyor belt builds itself along the diagonal plot from the cube toward the far right, as in the style frame; ink label MESSAGE QUEUE. A mustard ticket slides out of the cube onto the belt: USER 402 · CYBERPUNK NOIR · PHOTO 99.`, 'ticket'],
    [2, `A sage bead flies straight back to the phone, which shows "Generating…". A marker note by the phone: 30 ms. HUD: LATENCY: 32 ms, green.`, 'thirty'],
  ],
  onScreen: ['MESSAGE QUEUE', 'USER 402 · CYBERPUNK NOIR · PHOTO 99', 'Generating…', '30 ms', 'LATENCY: 32 ms'],
  composition: 'The style frame\'s layout: phone left, cube left of centre, the belt running diagonally to the right.',
  purpose: 'The queue: the server answers at once and leaves a ticket.',
  assumes: ['The coffee shop'], establishes: ['The API replies in 30 ms', 'A job ticket waits on the queue'],
  link: 'Who does the work?',
  keep: ['Mustard rectangular tickets = async jobs; round beads = live requests'],
});
S('workers', 'The queue absorbs the shock', 'GPU workers', 'queue', {
  camera: ['The far end of the belt and the workers', VIEW, 'Follows a ticket along the belt to the workers; eases back on "dam"', 'Stays on the desk'],
  say: [`Behind the scenes, separate GPU Worker servers pull tickets off that queue one by one, run the heavy AI model, save the finished image, and notify the user when it is ready.`,
    `Even if ten thousand people upload at the exact same second, the app never crashes.`, `The queue simply absorbs the shock like a dam, and the workers chew through it at a steady pace.`],
  see: [
    [0, `The AI model block becomes two charcoal cubes with a chip on top, at the end of the belt: GPU WORKERS. A worker takes a ticket into its slot and glows for 12 s; a long curved ink arrow carries the finished image back to the bucket, and the phone flips to the portrait with a soft ping.`, 'GPU'],
    [1, `Tickets flood onto the belt from the cube, packed end to end. HUD stays green.`, 'ten'],
    [2, `A marker note with a curved arrow at the belt: ABSORBS THE SPIKE. The two workers keep taking one ticket each, steady. A sage note by them: WORKER 1 · WORKER 2.`, 'dam'],
  ],
  onScreen: ['GPU WORKERS', 'ABSORBS THE SPIKE', 'WORKER 1', 'WORKER 2'],
  composition: 'Matches style-queue.png: the belt across the middle, the two black workers at the right, the curved return arrow along the bottom.',
  purpose: 'Background workers drain the queue at their own pace.',
  assumes: ['The queue'], establishes: ['GPU workers take tickets one at a time', 'The queue absorbs spikes'],
  link: 'Fixing one bottleneck reveals the next.',
  keep: ['Two GPU workers until Kubernetes adds more'],
});

// ───────────────────────────── GALLERY MELTDOWN ─────────────────────────────
S('same-question', 'The same question, fifteen thousand times', 'DB overload', 'cache', {
  camera: ['The phone and the Postgres cylinder', VIEW, 'From the phone, a push down to the cylinder', 'Stays on the desk'],
  say: [`Fixing one bottleneck almost always reveals the next one.`, `Because users now wait ten seconds for their AI portrait to finish, they spend those ten seconds scrolling your public "Trending Creations" gallery.`,
    `Suddenly, fifteen thousand people are asking PostgreSQL the exact same question every second: "Give me the top twenty filters and the fifty most popular portraits."`,
    `Every single time, Postgres digs through disk storage, sorts rows, joins tables, and hands back the exact same answer.`, `Your database CPU pins at ninety-nine percent, and everything slows to a crawl.`],
  see: [
    [1, `The phone scrolls a TRENDING CREATIONS grid of styled portraits. HUD: USERS: 15,000.`, 'scrolling'],
    [2, `Identical paper slips, each printed SELECT … LIMIT 50, stream along the path to the cylinder, faster and faster.`, 'fifteen'],
    [3, `The cylinder turns see-through: inside, a disk platter spins, rows shuffle into order, two tables slide together; out comes an answer card, then another exactly like it, and another.`, 'digs'],
    [4, `Heat shimmer rises off the cylinder and red marker rings pulse round it. HUD: DB CPU: 99%, red, flashing.`, 'ninety-nine'],
  ],
  onScreen: ['TRENDING CREATIONS', 'USERS: 15,000', 'SELECT … LIMIT 50', 'DB CPU: 99%'],
  composition: 'The cylinder large in the middle; the stream of slips coming from the left.',
  purpose: 'The database answers the same question again and again.',
  assumes: ['Postgres'], establishes: ['Repeated identical queries overload the database'],
  link: 'Keep the answer.',
  keep: ['Every answer card identical'],
});
S('redis', 'Ask the sticky note first', 'Redis', 'cache', {
  hero: true,
  camera: ['The cube, the new Redis pad and Postgres', VIEW, 'Holds; a small push to Redis on the hits', 'Stays on the desk'],
  say: [`This is why Caching exists, most famously with Redis.`, `Unlike Postgres, which prioritizes safe, permanent storage on disk, Redis keeps data directly in RAM: memory that is orders of magnitude faster.`,
    `Now, when a request asks for the Trending Gallery, the backend checks Redis first.`, `If the data is there, a cache hit, Redis hands it back in under a millisecond, and Postgres never even wakes up.`,
    `If it isn't there, a cache miss, the backend fetches it from Postgres once, copies it into Redis with a TTL, a "time to live" expiration timer of, say, sixty seconds, and serves the next ten thousand users from memory.`],
  see: [
    [0, `On the front row between the cube and the cylinder, a small wooden stand with a pad of yellow sticky notes lands on its plot. Logo card: Redis. Ink label: REDIS CACHE.`, 'Redis'],
    [1, `Two tags side by side: DISK · 0.1 ms under the cylinder, RAM · 0.0001 ms under the pad.`, 'RAM'],
    [2, `A slip from the cube goes to the pad first.`, 'first'],
    [3, `The pad has the answer: a sage bead bounces straight back to the phone. Tag: 0.3 ms. The cylinder stays still and cool.`, 'hit'],
    [4, `A second slip finds the pad empty: a dashed mustard line goes on to the cylinder, the answer comes back and is written on a new sticky note with a small ring timer counting down from 60 s.`, 'miss'],
    [4, `The next requests ricochet off the pad in sage, a count running up to 10,000. The cylinder cools to its own terracotta; HUD: DB CPU: 8%, green.`, 'serves'],
  ],
  onScreen: ['REDIS CACHE', 'DISK · 0.1 ms', 'RAM · 0.0001 ms', '0.3 ms', '60 s', '10,000', 'DB CPU: 8%'],
  composition: 'Cube, pad and cylinder in a short line across the front row; the pad is the subject, central.',
  purpose: 'The cache: answer from memory, ask the database only on a miss.',
  assumes: ['DB overload'], establishes: ['Redis keeps data in RAM', 'Hit, miss and TTL'],
  link: 'And the photos themselves?',
  keep: ['Redis is a pad of sticky notes, all video'],
});
S('cdn', 'Photos near the people', 'CDN', 'cache', {
  camera: ['The back left of the desk: a small world map card and the CDN', VIEW, 'A travel up and left across the desk', 'Stays on the desk'],
  say: [`At the same time, you put a CDN, a Content Delivery Network like Cloudflare or CloudFront, in front of your Object Storage,`,
    `so the actual JPEG files are cached on edge servers physically close to your users in Tokyo, Warsaw, or New York.`],
  see: [
    [0, `On the back left plot, a small wooden dome lands: CDN, with logo cards Cloudflare and Amazon CloudFront. A thin ink line runs from it back to the bucket.`, 'CDN'],
    [1, `A paper world map lies beside it with three pins: TOKYO, WARSAW, NEW YORK. A photo is fetched once from the bucket, copied to each pin; then the phones near each pin get it from the pin. Tags: 180 ms → 20 ms.`, 'Tokyo'],
  ],
  onScreen: ['CDN', 'TOKYO', 'WARSAW', 'NEW YORK', '180 ms', '20 ms'],
  composition: 'The dome and the map at the back left fill the frame; the bucket\'s line leaves at the right.',
  purpose: 'A CDN keeps copies of files near the people who want them.',
  assumes: ['Object storage'], establishes: ['Edge servers serve files close to users'],
  link: 'Why not keep everything in Redis?',
  keep: ['The CDN sits at the back left, by the phones'],
});
S('sticky-note', 'Never the filing cabinet', 'Cache myth', 'cache', {
  camera: ['Redis and Postgres', VIEW, 'A slow push to the pad', 'Stays on the desk'],
  say: [`One quick myth-buster before we move on: beginners often ask, "If Redis is so fast, why not ditch Postgres completely?"`, `Because RAM is volatile and expensive.`,
    `If Redis reboots or runs out of memory, cached data can vanish.`, `A cache is a sticky note on the counter, never the filing cabinet.`],
  see: [
    [0, `A dashed pencil cross is sketched over the cylinder: the guess.`, 'ditch'],
    [1, `Two price tags: RAM $3 / GB beside the pad, DISK $0.08 / GB beside the cylinder.`, 'expensive'],
    [2, `The pad's light blinks off and on and its sticky notes blow off the desk; the cylinder's tables are all still there.`, 'vanish'],
    [3, `The pencil cross is rubbed out. HUD rolls 15,000 → 50,000.`, 'never'],
  ],
  onScreen: ['RAM $3 / GB', 'DISK $0.08 / GB', 'USERS: 50,000'],
  composition: 'Pad and cylinder side by side, equal size.',
  purpose: 'A cache is a copy, never the source of truth.',
  assumes: ['Redis'], establishes: ['Cache data can vanish; the database stays'],
  link: 'Fifty thousand users want to explore.',
  keep: ['Postgres stays the source of truth'],
});

// ───────────────────────────── PHOTOS WITH THIS VIBE ─────────────────────────────
S('zero-results', 'Zero results', 'Keyword search', 'vector', {
  camera: ['The phone, Postgres and the bucket', VIEW, 'Holds; a small push to the title rows', 'Stays on the desk'],
  say: [`At fifty thousand users, VibeLens has two million stylized images in the community gallery.`, `Users want to explore. Someone types "moody rainy anime city," or taps a photo they love and clicks "Find Similar Vibes."`,
    `And PostgreSQL completely whiffs.`, `Traditional relational databases are brilliant at exact matches: finding user ID four-oh-two, or photos posted after Tuesday.`, `They are terrible at meaning.`,
    `If a creator titled their rainy neon portrait "Friday Night," a keyword search for "moody anime city" returns zero results.`],
  see: [
    [0, `The bucket fills to the brim with small photo prints; a tag: 2,000,000 IMAGES.`, 'million'],
    [1, `On the phone the search bar types itself: moody rainy anime city. A FIND SIMILAR VIBES button sits under a photo.`, 'types'],
    [2, `A slip, WHERE title LIKE '%moody rainy anime city%', slides into the cylinder.`, 'whiffs'],
    [3, `Exact lookups snap to their rows at once: user_id = 402 ✓, posted > Tue ✓.`, 'exact'],
    [5, `A magnifier sweeps the title rows: Night Walk #4, Friday Night, Test 2. A grey banner: 0 RESULTS. Beside it, three neon rainy portraits sit plainly in the bucket, ringed in red marker.`, 'zero'],
  ],
  onScreen: ['2,000,000 IMAGES', 'moody rainy anime city', 'FIND SIMILAR VIBES', 'Night Walk #4', 'Friday Night', 'Test 2', '0 RESULTS'],
  composition: 'The phone at the left, the cylinder\'s title rows in the middle, the bucket with its three ringed portraits at the right.',
  purpose: 'Keyword search cannot find meaning.',
  assumes: ['Postgres tables'], establishes: ['Databases match exact values, not meaning'],
  link: 'Search by meaning instead.',
  keep: ['The three neon rainy portraits are the ones found later'],
});
S('meaning-map', 'A map of meaning', 'Embeddings', 'vector', {
  hero: true,
  camera: ['The front right of the desk: the embedding prism and the map of meaning rising beside it', VIEW, 'A travel right and down to the front right; holds as the map rises', 'Stays on the desk'],
  say: [`This is where modern AI backends branch away from the classic roadmap, and why you keep hearing about Embeddings and Vector Databases like Qdrant, Pinecone, or pgvector.`,
    `Here is how it actually works, minus the math-textbook jargon.`, `When a photo finishes rendering, one of our background workers runs it through an embedding model.`,
    `That model converts the visual vibe of the image, its colors, lighting, brushwork, mood, into a long list of numbers called a vector.`, `Think of that vector as GPS coordinates in a giant multi-dimensional map of meaning.`],
  see: [
    [0, `Logo cards slide in at the front right edge: Qdrant, Pinecone, pgvector.`, 'Embeddings'],
    [2, `A wooden triangular prism lands beside the GPU workers: EMBEDDING MODEL. A finished cyberpunk portrait, as a taped polaroid, slides from a worker into the prism.`, 'embedding'],
    [3, `Out of the prism comes a printed column of numbers in brackets: 0.82, −0.14, 0.91, …`, 'numbers'],
    [4, `A wireframe corner of three grid walls rises on the desk, axes inked STYLE, ATMOSPHERE, VIBE, and a small note: + 765 MORE. The column of numbers rolls up into a single lilac clay ball and drops into its place inside the corner.`, 'coordinates'],
  ],
  onScreen: ['EMBEDDING MODEL', '0.82', '−0.14', '0.91', 'STYLE', 'ATMOSPHERE', 'VIBE', '+ 765 MORE'],
  composition: 'Matches style-vector.png: the prism left of centre, the wireframe corner in the middle, large.',
  purpose: 'An embedding turns a picture into coordinates on a map of meaning.',
  assumes: ['GPU workers'], establishes: ['An embedding model turns an image into a vector', 'A vector is a point on a map of meaning'],
  link: 'Similar pictures land close together.',
  keep: ['Lilac = AI / vector layer, all video'],
});
S('nearest', 'Nearest neighbours', 'Similarity search', 'vector', {
  hero: true,
  camera: ['The map of meaning', `${VIEW}, pushed in`, 'A slow orbit of about 15° round the corner', 'Stays on the desk'],
  say: [`Photos with a similar aesthetic land right next to each other on that map.`, `Rainy neon Tokyo shots cluster in one neighborhood; pastel watercolors cluster in another.`,
    `When a user types "moody rainy anime city," we convert their search phrase into coordinates on the exact same map,`, `and ask our Vector Database: "Which twenty images are geographically closest to this point?"`,
    `In milliseconds, it pulls back the exact aesthetic the user meant, even if none of those words appeared in the title.`],
  see: [
    [0, `Clay balls drop into the corner and gather into clusters.`, 'aesthetic'],
    [1, `A lilac cluster with a taped neon-city polaroid: CYBERPUNK NEON. An orange cluster with a watercolour polaroid: PASTEL WATERCOLOR. A grey cluster on the floor of the corner: RETRO PIXEL.`, 'Tokyo'],
    [2, `The phrase from the phone runs through the prism and comes out as a white point with a dotted arrow, landing inside the lilac cluster.`, 'convert'],
    [3, `The twenty nearest balls light; a bracket under them: NEAREST NEIGHBORS.`, 'twenty'],
    [4, `Tag: 18 ms. On the phone, results fill in: Night Walk #4, Friday Night and the other neon portraits ringed earlier.`, 'milliseconds'],
  ],
  onScreen: ['CYBERPUNK NEON', 'PASTEL WATERCOLOR', 'RETRO PIXEL', 'NEAREST NEIGHBORS', '18 ms'],
  composition: 'The corner large in the middle; the lilac cluster upper right as in the style frame; the phone small at the left edge.',
  purpose: 'Similarity search: find the closest points to the query.',
  assumes: ['Embeddings'], establishes: ['Similar images cluster', 'A query is placed on the same map and its neighbours returned'],
  link: 'Where does this live?',
  keep: ['Clusters keep their colours and places'],
});
S('beside-postgres', 'Beside Postgres, not instead', 'Vector DB', 'vector', {
  camera: ['The front right: the vector database, Postgres and the bucket', VIEW, 'Eases back as the corner folds down', 'Stays on the desk'],
  say: [`Notice the pattern here?`, `A Vector Database does not replace Postgres.`, `Postgres holds the source of truth: who owns the photo, how many likes it has, whether it's public.`,
    `The Vector Database is a specialized search engine sitting beside it, built purely for similarity and AI retrieval.`],
  see: [
    [0, `The wireframe corner folds down into a wooden hexagonal block on the front right plot with a lilac painted label: VECTOR DATABASE.`, 'pattern'],
    [2, `Above the cylinder a row reads: owner alex · likes 1,204 · public ✓.`, 'truth'],
    [3, `A GPU worker finishes a job and three lines fork out of it: a row to the cylinder, the file to the bucket, the vector to the hexagon. HUD: SEARCH: 18 ms, green.`, 'beside'],
  ],
  onScreen: ['VECTOR DATABASE', 'owner alex', 'likes 1,204', 'public ✓', 'SEARCH: 18 ms'],
  composition: 'The hexagon, cylinder and bucket on the front row; the worker\'s three-way fork the subject.',
  purpose: 'A vector database sits beside the main database.',
  assumes: ['Similarity search'], establishes: ['Each finished image goes to three stores'],
  link: 'And yet the app freezes again.',
  keep: ['The vector database is the wooden hexagon with the lilac label'],
});

// ───────────────────────────── ONE SERVER HITS THE WALL ─────────────────────────────
S('freezes-again', 'One API server', 'The wall', 'scale', {
  camera: ['The whole map', VIEW, 'Pulls back to the whole map; settles on the cube', 'Stays on the desk'],
  say: [`Our database is cached. Our heavy AI jobs are queued. Our semantic search is flying.`, `And yet, at one hundred fifty thousand users, the app freezes again.`,
    `Why? Because all one hundred fifty thousand phones are still talking to one API server.`,
    `Even handling light tasks, checking JWTs, reading from Redis, pushing tickets to the queue, eventually maxes out a single machine's CPU and network card.`],
  see: [
    [0, `Sage ticks appear on Redis, the queue and the vector database as each is named.`, 'cached'],
    [1, `HUD: USERS: 150,000. A thick stream of teal beads pours into the cube from the left.`, 'freezes'],
    [2, `Every other piece stays green; only the cube shakes.`, 'one'],
    [3, `Three small icons flick on the cube's face (wristband, sticky note, ticket) and its gauge needle hits the stop: API CPU: 100%, red.`, 'light'],
  ],
  onScreen: ['USERS: 150,000', 'API CPU: 100%'],
  composition: 'The whole map; then the shaking cube in the middle with everything else calm round it.',
  purpose: 'The bottleneck is now the single API server.',
  assumes: ['Everything so far'], establishes: ['One server has a ceiling'],
  link: 'Buy a bigger one?',
  keep: ['Only the cube is red'],
});
S('one-box', 'The biggest box you can rent', 'Vertical scaling', 'scale', {
  camera: ['The cube', `${VIEW}, pushed in`, 'Tilts up as the cube grows', 'Stays on the desk'],
  say: [`At first, you try vertical scaling: renting a beefier server with more cores and more RAM.`, `That buys you a week.`,
    `Eventually, you hit the largest machine you can afford, and worse, if that single machine dies, your entire app goes dark.`],
  see: [
    [0, `The cube stretches taller in steps, a tag flipping with it: 4 CPU → 32 CPU → 128 CPU, and a price tag beside it: $9,000 / mo.`, 'vertical'],
    [1, `A small calendar tag: +1 WEEK.`, 'week'],
    [2, `At its tallest, a crack runs down the cube with red marker sparks; every bead on the map stops.`, 'dies'],
  ],
  onScreen: ['4 CPU', '32 CPU', '128 CPU', '$9,000 / mo', '+1 WEEK'],
  composition: 'The tall cube central and large.',
  purpose: 'Vertical scaling has a ceiling and a single point of failure.',
  assumes: ['The wall'], establishes: ['Bigger machines run out', 'One machine is one point of failure'],
  link: 'Many small ones instead.',
  keep: ['The crack is the only breakage in this chapter'],
});
S('four-copies', 'Four copies and a dealer', 'Load balancer', 'scale', {
  camera: ['The cube\'s column and the plot in front of it', VIEW, 'Eases back to the left half of the map', 'Stays on the desk'],
  say: [`So you switch to horizontal scaling. Instead of one giant server, you run four identical copies of your API server side by side.`,
    `Now you have a new problem: when a user types vibelens dot app, which of the four servers gets the request?`,
    `Enter the Reverse Proxy and Load Balancer: tools like NGINX, HAProxy, or cloud load balancers.`, `It sits at the very front door of your architecture.`],
  see: [
    [0, `The cracked tall cube shrinks back and splits into four identical cubes standing in a column on its plot, numbered 1 to 4.`, 'horizontal'],
    [1, `A bead tagged vibelens.app stops on the path in front of the four, with a pencil question mark.`, 'types'],
    [2, `A wooden block shaped like a card shoe drops onto the plot between the phone and the gate, with a small padlock badge: LOAD BALANCER. Logo cards: NGINX, HAProxy.`, 'Reverse'],
    [3, `The bead goes in through the load balancer.`, 'front'],
  ],
  onScreen: ['1', '2', '3', '4', 'vibelens.app', 'LOAD BALANCER'],
  composition: 'The four cubes in a column at the centre; the load balancer at the left of them, in front of the gate.',
  purpose: 'Horizontal scaling, and the problem it creates.',
  assumes: ['Vertical scaling'], establishes: ['Four identical API servers', 'A load balancer sits at the front door'],
  link: 'What does the front door do?',
  keep: ['Four API servers from here on'],
});
S('front-door', 'The front door', 'Card dealer', 'scale', {
  camera: ['The load balancer and the four servers', VIEW, 'Holds; drifts toward server 3 when it fails', 'Stays on the desk'],
  say: [`Every request hits the load balancer first.`, `It handles SSL encryption for HTTPS, blocks malformed traffic, checks which backend servers are healthy, and deals requests out evenly like a card dealer.`,
    `If server three crashes, the load balancer stops sending it traffic instantly, and users never even notice.`],
  see: [
    [0, `All the teal beads now enter the load balancer.`, 'Every'],
    [1, `Beads leave it with a tiny padlock; a crooked red bead is turned away; a heartbeat dot pulses to each server; then the beads are dealt out in turn, one lane to each server.`, 'SSL'],
    [2, `Server 3 turns red with a marker X. Its lane closes and its beads go to 1, 2 and 4; not one bead is dropped. HUD: API CPU: 28%, green.`, 'crashes'],
  ],
  onScreen: ['HTTPS', 'API CPU: 28%'],
  composition: 'The load balancer at the left, four lanes fanning out to the four servers.',
  purpose: 'What a load balancer does, and why one dead server no longer matters.',
  assumes: ['Four servers'], establishes: ['TLS, filtering, health checks, even spreading'],
  link: 'Now pause.',
  keep: ['Server 3 comes back green before the next scene'],
});
S('the-line', 'Traffic problems, people problems', 'Midpoint', 'scale', {
  hero: true,
  camera: ['The whole desk', VIEW, 'A slow pull back to show the whole desk and the empty back of it', 'Stays on the desk'],
  say: [`Now pause right here, because we just crossed an invisible line.`, `Up to one hundred fifty thousand users, every single tool we added existed to handle traffic and data.`,
    `The next four tools on the backend roadmap have almost nothing to do with user requests.`, `They exist because humans are about to start breaking your system.`],
  see: [
    [0, `A long pencil line rules itself across the desk behind the map.`, 'line'],
    [1, `Everything built so far lights in turn, from the phone to the vector database; a pencil note on the near side: TRAFFIC & DATA.`, 'traffic'],
    [2, `Behind the line, four empty dotted plots appear: round the compute blocks, under them, along the back, and round the edge of the desk.`, 'four'],
    [3, `Pencil note behind the line: PEOPLE. The beads keep flowing on the near side.`, 'humans'],
  ],
  onScreen: ['TRAFFIC & DATA', 'PEOPLE'],
  composition: 'The built map on the near half, the empty back half of the desk above it.',
  purpose: 'The midpoint: the rest of the tools answer human mistakes.',
  assumes: ['The whole map'], establishes: ['Act 2 is about people, not traffic'],
  link: 'You hire three engineers.',
  keep: ['The four back plots: containers, cloud, CI/CD belt, observability'],
});

// ───────────────────────────── WORKS ON MY MACHINE ─────────────────────────────
S('my-machine', 'It works on my machine', 'Env drift', 'docker', {
  camera: ['Four laptops at the back left and the compute blocks', VIEW, 'Holds; follows the pushes to the servers', 'Stays on the desk'],
  say: [`VibeLens is making real money now, so you hire three more engineers.`, `And within a week, you hear the six most cursed words in software engineering: "Weird... it works on my machine."`,
    `One engineer runs macOS with Python three point twelve. Another runs Windows.`,
    `Your production API servers run Ubuntu Linux, and your AI workers need a razor-specific version of image-processing libraries and GPU drivers.`,
    `Every time someone adds a feature or spins up a new server, spending three hours configuring dependencies by hand turns into a minefield.`],
  see: [
    [0, `Four small laptops slide onto the back left of the desk. HUD: USERS: 200,000 · TEAM: 4 DEVS.`, 'engineers'],
    [1, `One laptop shows a green tick and a terminal line: tests passed.`, 'machine'],
    [2, `Tags on the laptops: macOS · Python 3.12, Windows · Python 3.10.`, 'macOS'],
    [3, `Tags on the servers: Ubuntu 22.04; on the GPU workers: CUDA 12.1 · libpng 1.6.40.`, 'Ubuntu'],
    [4, `Code cards fly from the laptops to the servers and workers; three of them pop red error slips: libpng version mismatch, CUDA 11.8 not found, ModuleNotFoundError. HUD: ● BROKEN DEPLOY.`, 'minefield'],
  ],
  onScreen: ['TEAM: 4 DEVS', 'macOS · Python 3.12', 'Windows · Python 3.10', 'Ubuntu 22.04', 'libpng version mismatch', 'CUDA 11.8 not found', 'BROKEN DEPLOY'],
  composition: 'The laptops at the back left, the servers and workers across the middle with red slips over them.',
  purpose: 'Every machine is set up differently, so code breaks when it moves.',
  assumes: ['The map'], establishes: ['Environments differ between laptops and servers'],
  link: 'Shipping had this problem first.',
  keep: ['No people: laptops only'],
});
S('containers', 'Every box fits every ship', 'Shipping containers', 'docker', {
  camera: ['Two photo prints lying on the desk in front of the map', `${VIEW}, pushed in`, 'Holds; drifts from the first print to the second', 'The prints slide onto the desk; no cut'],
  say: [`You just unlocked Containers, specifically Docker.`, `Before the shipping container arrived in the nineteen-fifties, loading a cargo ship meant hand-packing loose crates, barrels, and sacks of different shapes.`,
    `Containers changed global trade because cranes didn't care what was inside: every box fit every ship and every truck.`],
  see: [
    [0, `A Docker logo card lands on the back plot round the compute blocks.`, 'Docker'],
    [1, `A real archival black-and-white photo of a dock loaded by hand, crates and sacks every shape, slides onto the desk as a taped print.`, 'loose'],
    [2, `A second real photo slides in beside it: a crane lifting a steel container onto a stacked ship. Small cut-out containers lift off the print and stack identically on a toy ship and a toy truck.`, 'cranes'],
  ],
  onScreen: [],
  composition: 'The two prints side by side, the toy ship and truck in front of the second.',
  purpose: 'The shipping container as the picture of what Docker does.',
  assumes: ['Env drift'], establishes: ['A standard box fits every carrier'],
  link: 'Docker does the same for code.',
  keep: ['Real photographs, not drawings'],
});
S('one-image', 'One sealed image', 'Docker image', 'docker', {
  camera: ['A Dockerfile card and the compute blocks', VIEW, 'From the card, eases back to the whole compute zone', 'The prints slide away; no cut'],
  say: [`Docker does the exact same thing for your backend.`, `You write a short recipe called a Dockerfile that bundles your code, the exact language runtime, and every picky system library into one sealed, immutable package called an image.`,
    `If that container runs on your laptop in Warsaw, it will run the exact same way on server one, server four, and every GPU worker in the cloud.`],
  see: [
    [1, `A paper card: Dockerfile, four lines (FROM python:3.11, RUN apt-get install libpng, COPY . /app, CMD …). Beside it, four small parts (the code, Python 3.11, libpng, CUDA) drop into a cobalt steel box that seals with a seam: DOCKER IMAGE.`, 'recipe'],
    [2, `Copies of the box stamp onto a laptop, then cobalt shells close round server 1, server 4, every server and both GPU workers, each with a sage tick. HUD: ENV DRIFT: 0% · ● HEALTHY.`, 'Warsaw'],
  ],
  onScreen: ['Dockerfile', 'FROM python:3.11', 'DOCKER IMAGE', 'ENV DRIFT: 0%'],
  composition: 'The card and box at the left; the shelled servers and workers across the middle.',
  purpose: 'A Docker image packs code and everything it needs into one box that runs the same everywhere.',
  assumes: ['Shipping containers'], establishes: ['Dockerfile → image → identical containers'],
  link: 'Three-fourteen in the morning.',
  keep: ['Cobalt shells = containers, round every server and worker from here on'],
});

// ───────────────────────────── THE 3 AM SPIKE ─────────────────────────────
S('three-am', '3:14 in the morning', 'The spike', 'k8s', {
  hero: true,
  camera: ['The whole map at night', VIEW, 'Holds; a small push toward the queue as it overflows', 'The lamp dims to night blue; no cut'],
  say: [`Three-fourteen in the morning. You are fast asleep.`, `A massive creator posts their VibeLens portrait to ten million followers.`, `Within four minutes, traffic multiplies tenfold.`,
    `Two of your API containers run out of memory and crash.`, `Meanwhile, fifty thousand AI image jobs pile up in your message queue: users are suddenly waiting twenty minutes for a selfie.`],
  see: [
    [0, `The desk light falls to a dim blue night. A bedside clock card flips to 03:14. In the near corner a phone lies face down.`, 'morning'],
    [1, `A post card slides in at the left edge: a styled portrait, 10M VIEWS.`, 'creator'],
    [2, `The bead stream becomes a tide. HUD: USERS: 500,000, spinning.`, 'tenfold'],
    [3, `Two cobalt-shelled servers turn red with a slip: OUT OF MEMORY.`, 'crash'],
    [4, `Tickets pile on the belt until it overflows. HUD: QUEUE: 48,000, red. A tag by the phone: WAIT 20 min. The face-down phone buzzes with no one to answer it.`, 'pile'],
  ],
  onScreen: ['03:14', '10M VIEWS', 'USERS: 500,000', 'OUT OF MEMORY', 'QUEUE: 48,000', 'WAIT 20 min'],
  composition: 'The whole map in night blue, the overflowing belt the brightest thing.',
  purpose: 'A spike nobody is awake for.',
  assumes: ['Containers'], establishes: ['Spikes come at night', 'Crashed containers and a long queue'],
  link: 'You cannot leave everything on.',
  keep: ['Night blue tint until the clock reaches 06:00'],
});
S('cant-leave-on', 'A hundred GPUs, just in case', 'Orchestration', 'k8s', {
  camera: ['The GPU workers, then the whole compute zone', VIEW, 'Eases back as the cloud tray slides in', 'Stays on the desk'],
  say: [`And here is the catch with AI apps: you cannot just leave a hundred expensive GPU servers running twenty-four hours a day "just in case."`, `You would be bankrupt by Thursday.`,
    `You need the system to automatically heal crashed containers, spin up dozens of extra API and GPU workers when the queue spikes, and then shut them back down at six AM when traffic cools off.`,
    `That is Container Orchestration, which in industry almost always means Kubernetes, running on a Cloud Provider like AWS, Google Cloud, or Azure.`],
  see: [
    [0, `A hundred pencil ghosts of GPU workers sketch themselves in a grid behind the two real ones, a bill tag beside them: $72,000 / DAY.`, 'hundred'],
    [1, `The tag gets a red cross; the ghosts are rubbed out.`, 'bankrupt'],
    [2, `Three small cards line up: HEAL, SCALE UP, SCALE DOWN.`, 'heal'],
    [3, `A large pale board slides under the whole compute zone, lifting it like a tray: CLOUD PROVIDER, logo cards AWS, Google Cloud, Azure. At the back centre a wooden control tower rises with the Kubernetes helm on top.`, 'Orchestration'],
  ],
  onScreen: ['$72,000 / DAY', 'HEAL', 'SCALE UP', 'SCALE DOWN', 'CLOUD PROVIDER', 'KUBERNETES'],
  composition: 'The compute zone on its tray in the middle, the tower behind it.',
  purpose: 'Why scaling must be automatic, and the two tools that do it.',
  assumes: ['The spike'], establishes: ['Kubernetes orchestrates containers on rented cloud hardware'],
  link: 'What each one is.',
  keep: ['The cloud tray stays under the compute zone from here on'],
});
S('port-captain', 'The port captain', 'Kubernetes', 'k8s', {
  hero: true,
  camera: ['The tower and the compute zone', VIEW, 'Holds; eases back as workers are added', 'Stays on the desk'],
  say: [`If Docker is the shipping container, the Cloud Provider is the ocean of rentable hardware: CPUs, GPUs, storage, and networking you pay for by the second instead of buying physical racks for your basement.`,
    `And Kubernetes is the automated port captain.`, `You hand Kubernetes a rulebook:`, `"Keep at least four API containers alive at all times. If CPU crosses seventy percent, spin up more.`,
    `If the AI job queue passes five hundred tickets, rent extra GPU nodes, and terminate them when the queue empties."`],
  see: [
    [0, `Small tags float over the tray: CPU, GPU, STORAGE, NETWORK, and a meter: $ / SECOND.`, 'ocean'],
    [1, `The tower's helm turns.`, 'captain'],
    [2, `A paper rulebook card pins itself to the tower.`, 'rulebook'],
    [3, `First rule highlights: MIN 4 API · CPU > 70% → MORE. A cobalt beam from the tower lifts the two dead red containers away and sets down two fresh green ones.`, 'alive'],
    [4, `Second rule highlights: QUEUE > 500 → MORE GPU. The tower stamps out twelve more GPU workers in a neat grid on the tray. The belt drains: QUEUE 48,000 → 120. The clock card fast-forwards to 06:00, the night tint lifts, and ten of the extra workers dissolve. Tag: $ SAVED.`, 'tickets'],
  ],
  onScreen: ['CPU', 'GPU', 'STORAGE', 'NETWORK', '$ / SECOND', 'MIN 4 API', 'CPU > 70%', 'QUEUE > 500', 'QUEUE: 120', '06:00', '$ SAVED', 'AUTO-SCALED'],
  composition: 'The tower at the back centre, the grid of workers growing on the tray at the right.',
  purpose: 'Kubernetes follows rules to heal and scale, on hardware rented by the second.',
  assumes: ['Orchestration'], establishes: ['Rules for healing and scaling', 'Workers added and removed automatically'],
  link: 'Do you really need it?',
  keep: ['Two extra GPU workers stay after 06:00 (four in all)'],
});
S('reality-check', 'You may not need it', 'Reality check', 'k8s', {
  camera: ['The helm and three small cards', `${VIEW}, pushed in`, 'Holds with a slow drift', 'Stays on the desk'],
  say: [`Quick reality check here, because resume-driven development ruins a lot of weekends: most small teams using Kubernetes do not actually need raw Kubernetes.`,
    `Managed services like Cloud Run, ECS, or Railway give you auto-scaling containers with a fraction of the headache.`,
    `Kubernetes shines when you are juggling dozens of services, custom GPU workloads, and massive traffic swings, like right now.`],
  see: [
    [0, `The helm on the tower, large. A small tag: SMALL TEAM.`, 'small'],
    [1, `Three small logo cards slide in beside it: Cloud Run, Amazon ECS, Railway. A marker note with a curved arrow: START HERE.`, 'Managed'],
    [2, `Back to the cluster: three ticks appear by DOZENS OF SERVICES, GPU WORKLOADS, TRAFFIC SWINGS.`, 'shines'],
  ],
  onScreen: ['SMALL TEAM', 'START HERE', 'DOZENS OF SERVICES', 'GPU WORKLOADS', 'TRAFFIC SWINGS'],
  composition: 'The helm left, the three small cards right.',
  purpose: 'Honest scope: managed services first.',
  assumes: ['Kubernetes'], establishes: ['Managed container services suit small teams'],
  link: 'So what breaks it next?',
  keep: [],
});

// ───────────────────────────── FRIDAY DEPLOY ─────────────────────────────
S('the-typo', 'Friday, 4:55 PM', 'The typo', 'cicd', {
  hero: true,
  camera: ['A laptop at the back left, then the whole map', VIEW, 'Close on the laptop; pulls back to the whole map with the ring', 'Stays on the desk'],
  say: [`Now your system is huge, automated, and running on cloud hardware. So what takes VibeLens down next?`, `Not hackers. Not traffic. A typo.`,
    `Friday at four fifty-five PM, a tired engineer tweaks a prompt template, manually builds a Docker image on their laptop, skips a test, and pushes it straight to production.`,
    `Every single container restarts with broken code at the exact same second.`, `VibeLens goes completely dark.`],
  see: [
    [1, `The gate and the load balancer get small sage ticks (not hackers, not traffic); a code card slides out on the laptop.`, 'hackers'],
    [1, `One line of the card is ringed in red marker: prompt = None.`, 'typo'],
    [2, `A calendar tag: FRI 4:55 PM. On the laptop, a SKIP TESTS box ticks and a red DEPLOY button fills.`, 'four'],
    [3, `A red ring spreads from the laptop across the whole desk; every container it passes restarts and goes grey.`, 'restarts'],
    [4, `The whole map is grey, the phone screen blank. HUD: UPTIME: 0% · ● TOTAL OUTAGE.`, 'dark'],
  ],
  onScreen: ['prompt = None', 'FRI 4:55 PM', 'SKIP TESTS', 'DEPLOY', 'UPTIME: 0%', 'TOTAL OUTAGE'],
  composition: 'The laptop at the back left; then the whole grey map.',
  purpose: 'A manual deploy takes everything down at once.',
  assumes: ['The whole system'], establishes: ['Human mistakes now cause the outages'],
  link: 'Take the human hand off production.',
  keep: ['No person: the button fills by itself'],
});
S('assembly-line', 'The belt stops cold', 'CI', 'cicd', {
  camera: ['The back of the desk, where a second belt builds itself', VIEW, 'A travel up to the back of the desk', 'Stays on the desk'],
  say: [`This is why teams build CI/CD Pipelines: Continuous Integration and Continuous Deployment, using tools like GitHub Actions, GitLab CI, or Jenkins.`,
    `Instead of humans manually touching production servers, every time an engineer pushes code to Git, an automated assembly line takes over.`,
    `First, CI, Continuous Integration, automatically runs your test suite, checks code quality, and builds a clean Docker image in a sterile environment.`, `If a single test fails, the belt stops cold.`],
  see: [
    [0, `Along the back plot a second wooden belt builds itself, feeding the cloud tray, with four stations: GIT PUSH, TESTS, BUILD IMAGE, DEPLOY. Logo cards: GitHub Actions, GitLab, Jenkins.`, 'Pipelines'],
    [1, `A commit card drops onto the belt at GIT PUSH.`, 'pushes'],
    [2, `At TESTS a row of small lamps lights green one by one; at BUILD IMAGE a cobalt box seals.`, 'runs'],
    [3, `A second commit, carrying the prompt = None line, reaches TESTS: one lamp turns red, the belt stops, and the card tips into a chute at the side.`, 'fails'],
  ],
  onScreen: ['GIT PUSH', 'TESTS', 'BUILD IMAGE', 'DEPLOY'],
  composition: 'The belt across the back of the desk, above the grey map.',
  purpose: 'CI: tests and a clean build on every push.',
  assumes: ['The typo'], establishes: ['A failing test stops the change'],
  link: 'And when it passes?',
  keep: ['The CI/CD belt stays at the back of the desk'],
});
S('canary', 'Five percent first', 'CD', 'cicd', {
  camera: ['The DEPLOY station and the four servers', VIEW, 'Follows the image from DEPLOY down to the servers', 'Stays on the desk'],
  say: [`If everything passes, CD, Continuous Deployment, rolls the new version out safely, often using a rolling deployment or canary release.`,
    `It updates just one container first, sends five percent of real users to it, and watches closely.`, `If errors spike, the pipeline automatically rolls back to the previous healthy version in seconds.`,
    `CI/CD isn't really about shipping faster. It is about making Friday afternoon deploys completely boring.`],
  see: [
    [0, `The map comes back to colour (the old version restored). A box tagged v2.4 leaves DEPLOY.`, 'passes'],
    [1, `It replaces one container, whose label turns from v2.3 to v2.4. A thin lane takes 5% of the beads to it; a small health dot beside it stays green.`, 'one'],
    [2, `A quick second run: a v2.5 box goes in, its health dot flashes red, and an arrow puts v2.4 straight back.`, 'rolls'],
    [3, `v2.4 then rolls across the other three servers one by one without a bead dropped. The calendar tag still reads FRI. HUD: DEPLOY: v2.4 LIVE · ● HEALTHY.`, 'boring'],
  ],
  onScreen: ['v2.3', 'v2.4', 'v2.5', '5%', 'DEPLOY: v2.4 LIVE'],
  composition: 'The four servers in their column, the belt\'s DEPLOY station above them.',
  purpose: 'CD: release to a few users first and roll back by itself.',
  assumes: ['CI'], establishes: ['Canary and rolling releases', 'Automatic rollback'],
  link: 'One million users.',
  keep: ['Version labels on the containers from here on'],
});

// ───────────────────────────── FLYING BLIND ─────────────────────────────
S('all-green', 'Everything is green', 'Silent failure', 'observe', {
  camera: ['The whole map', VIEW, 'A slow pull back to the whole desk', 'Stays on the desk'],
  say: [`Congratulations: you hit one million users. Every server shows green. Nothing has crashed.`, `Yet Twitter is filling up with complaints: "I uploaded my selfie ten minutes ago and got a blank screen."`,
    `Because your system is now distributed across dozens of containers, a queue, a vector database, and GPU workers, you have no idea where the failure is hiding.`,
    `Did NGINX drop the request? Did the GPU worker time out? Did the embedding model crash?`, `You are flying a passenger jet through fog with no instruments.`],
  see: [
    [0, `HUD: USERS: 1,000,000. Every piece on the map shows a sage dot.`, 'million'],
    [1, `Six complaint cards pin themselves round the edges of the desk, each a blank-screen phone with a short line.`, 'complaints'],
    [2, `HUD: SILENT ERRORS: 6% · ● UNKNOWN, amber.`, 'idea'],
    [3, `A pencil question mark appears over the load balancer, then a GPU worker, then the embedding prism.`, 'drop'],
    [4, `A frosted glass sheet slides over the whole map; the pieces blur behind it.`, 'fog'],
  ],
  onScreen: ['USERS: 1,000,000', 'SILENT ERRORS: 6%', 'UNKNOWN'],
  composition: 'The whole map, the six cards round its edge.',
  purpose: 'At scale, failures hide between the pieces.',
  assumes: ['The whole map'], establishes: ['Green boxes do not mean working requests'],
  link: 'Instruments.',
  keep: ['The complaints are generic cards: no real accounts'],
});
S('three-pillars', 'Gauges and a flight recorder', 'Metrics and logs', 'observe', {
  camera: ['The whole map with panels round its edge', VIEW, 'Holds; small pushes to the metrics panel, then the logs panel', 'Stays on the desk'],
  say: [`You unlock the final piece of the backend puzzle: Observability, built on three pillars using tools like Prometheus, Grafana, and OpenTelemetry.`,
    `Metrics, like Prometheus visualized in Grafana, are your dashboard gauges: requests per second, error percentages, GPU queue depth, and memory usage.`,
    `You set automated alerts so your phone buzzes the second error rates cross one percent, long before users complain online.`,
    `Logs are the black-box flight recorder: timestamped records of exactly what went wrong inside a specific container.`],
  see: [
    [0, `The fog lifts. Three glass panels stand up round the edge of the desk like a cockpit: METRICS, LOGS, TRACES. Logo cards: Prometheus, Grafana, OpenTelemetry.`, 'Observability'],
    [1, `The metrics panel fills with four small gauges and a line chart: REQ/S, ERRORS %, QUEUE, MEMORY.`, 'gauges'],
    [2, `The error line climbs over a dashed line at 1%; the phone in the corner flips face up and lights: ALERT · ERRORS 6%.`, 'alerts'],
    [3, `The logs panel scrolls timestamped lines; one line stops and turns red: "HEIC decode failed".`, 'Logs'],
  ],
  onScreen: ['METRICS', 'LOGS', 'TRACES', 'REQ/S', 'ERRORS %', 'QUEUE', 'MEMORY', '1%', 'ALERT · ERRORS 6%', 'HEIC decode failed'],
  composition: 'The map in the middle; the three panels at the left, top and right edges of the desk.',
  purpose: 'Metrics and logs: the gauges and the recorder.',
  assumes: ['Silent failure'], establishes: ['Metrics with alerts', 'Logs per container'],
  link: 'And the third pillar follows one request.',
  keep: ['Panels stay round the edge to the end'],
});
S('the-trace', 'Follow one request', 'Traces', 'observe', {
  hero: true,
  camera: ['The whole map with one request lit across it', VIEW, 'Follows the request across the map; then settles on the traces panel', 'Stays on the desk'],
  say: [`Distributed Traces are the GPS tracker for a single user request.`,
    `They stitch together that request's entire journey, from NGINX, to API server four, to the message queue, to GPU worker twelve, to the Vector Database, showing you to the exact millisecond which hop slowed down or failed.`,
    `Within three minutes, your trace lights up in red: a third-party image resize library is choking specifically on iPhone HEIC files.`,
    `You push a fix through your CI/CD pipeline, watch the Grafana error line drop back to zero, and finally pour yourself a coffee.`],
  see: [
    [0, `One bead on the map lights white; the others dim.`, 'single'],
    [1, `It travels load balancer → server 4 → belt → worker 12 → hexagon, leaving a glowing line. On the traces panel each hop becomes a bar in a waterfall: LB 2 ms, API 8 ms, QUEUE 40 ms, GPU WORKER 11,400 ms.`, 'journey'],
    [2, `The GPU WORKER bar turns red with a note: resize · HEIC. A small phone photo card tagged IMG_2041.HEIC.`, 'red'],
    [3, `A commit card tagged HEIC FIX rides the CI/CD belt through all four stations into the cluster; the metrics error line drops to 0.0%, red to sage. In the near corner of the desk, a coffee mug steams. HUD: ERRORS: 0.0% · ● HEALTHY.`, 'fix'],
  ],
  onScreen: ['LB 2 ms', 'API 8 ms', 'QUEUE 40 ms', 'GPU WORKER 11,400 ms', 'resize · HEIC', 'IMG_2041.HEIC', 'HEIC FIX', 'ERRORS: 0.0%'],
  composition: 'The lit path across the map; the waterfall panel large at the right at the end.',
  purpose: 'A trace shows the one hop that failed, and the fix goes out through the pipeline.',
  assumes: ['Metrics and logs', 'CI/CD'], establishes: ['Traces follow one request across services'],
  link: 'Zoom all the way out.',
  keep: ['The mug stays in the corner to the end'],
});

// ───────────────────────────── THE COMPLETE PICTURE ─────────────────────────────
S('whole-picture', 'The whole picture', 'Recap', 'close', {
  hero: true,
  camera: ['The whole desk', VIEW, 'A slow ten-second pull back to the whole desk', 'Stays on the desk'],
  say: [`Zoom all the way out, and look at what is on the screen.`, `Without memorizing a single textbook chapter, you just built the entire modern backend ecosystem:`,
    `Frameworks, Relational Databases, Object Storage, Auth and Rate Limiting, Message Queues, Redis Caching, CDNs, Embeddings and Vector Databases, Reverse Proxies, Docker, Kubernetes, Cloud Infrastructure, CI/CD, and Observability.`],
  see: [
    [0, `The whole map running at once: teal beads, sage cache hits, mustard tickets on the belt, a lilac search, cobalt shells, live lines on the panels. HUD: USERS: 1,000,000 · LATENCY: 38 ms · ● ALL SYSTEMS GO.`, 'Zoom'],
    [2, `Each piece lifts a few millimetres and its ink label darkens as it is named, in the order it arrived.`, 'Frameworks'],
  ],
  onScreen: ['USERS: 1,000,000', 'LATENCY: 38 ms', 'ALL SYSTEMS GO'],
  composition: 'The whole desk, every piece in its plot, nothing red.',
  purpose: 'The recap: the whole ecosystem, built one failure at a time.',
  assumes: ['Everything'], establishes: ['The full backend map'],
  link: 'Now take it away again.',
  keep: ['Every piece in the plot it landed on'],
});
S('back-to-one', 'Do you have that problem yet?', 'Start here', 'close', {
  hero: true,
  camera: ['The whole desk, then the trio', VIEW, 'Pushes in as pieces leave, ending on the three starter pieces and the phone', 'Stays on the desk'],
  say: [`Now here is the mindset shift I want you to leave with.`, `The next time you open a backend roadmap, stop asking: "How do I learn all fifty of these?"`,
    `Start asking two much better questions: "What problem breaks without this tool?" and "Do I actually have that problem yet?"`],
  see: [
    [1, `The roadmap chart from the opening slides faintly under the desk for a moment, then fades.`, 'roadmap'],
    [2, `The pieces leave in the reverse of the order they came: panels, belt, tower and tray, shells, hexagon and prism, load balancer and three servers, Redis and the CDN, belt and workers, gate. As each lifts away, its scar tag shows for a beat: SILENT ERRORS, FRIDAY OUTAGE, 3 AM SPIKE, WORKS ON MY MACHINE, ONE SERVER, ZERO RESULTS, DB MELTED, SITE FROZE, BOT BILL.`, 'breaks'],
    [2, `Only the cube, the cylinder, the bucket and the phone remain, lit warm in the middle of the bare desk. The HUD rolls back to USERS: 1 · START HERE.`, 'yet'],
  ],
  onScreen: ['SILENT ERRORS', 'FRIDAY OUTAGE', '3 AM SPIKE', 'WORKS ON MY MACHINE', 'ONE SERVER', 'ZERO RESULTS', 'DB MELTED', 'SITE FROZE', 'BOT BILL', 'USERS: 1', 'START HERE'],
  composition: 'Ends on the trio and the phone, small and central on the wide desk: the framing of the opening cube.',
  purpose: 'The lesson: add a tool only when you have its problem.',
  assumes: ['The whole map'], establishes: ['Start with three pieces'],
  link: 'Ends the video on the three pieces it started with.',
  keep: ['The last frame echoes "you-dont": a small lit build in the middle of a wide desk'],
});

// ───────────────────────────── the board ─────────────────────────────
// the narration is written as read; these spell what the voice must say (Kokoro reads digits and some names badly)
const SPOKEN = [[/\bNGINX\b/g, 'engine-X'], [/\bHAProxy\b/g, 'H-A-Proxy'], [/\bJWTs\b/g, 'J-W-Ts'], [/\bJWT\b/g, 'J-W-T'], [/\bS3\b/g, 'S-three'], [/\bR2\b/g, 'R-two'],
  [/\bpgvector\b/g, 'P-G-vector'], [/\bQdrant\b/g, 'Quadrant'], [/\bOAuth\b/g, 'Oh-Auth'], [/\bHEIC\b/g, 'H-E-I-C'], [/\bCI\/CD\b/g, 'C-I C-D'], [/\bGitLab CI\b/g, 'GitLab C-I'],
  [/\bCI, Continuous/g, 'C-I, Continuous'], [/\bCD, Continuous/g, 'C-D, Continuous'], [/\bECS\b/g, 'E-C-S'], [/\bTTL\b/g, 'T-T-L']];
const spoken = (s) => { const out = SPOKEN.reduce((a, [re, w]) => a.replace(re, w), s); if (/\d/.test(out)) throw new Error(`a figure is left for the voice: ${out}`); return out; };
for (const s of scenes) s.say = s.say.map(p => typeof p === 'string' ? spoken(p) : p);

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 174 });
const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'full-3d',
  title: 'I Scaled an AI App From 1 to 1,000,000 Users',
  kicker: '16 minutes · one app, one desk, and every backend tool unlocked by the outage it fixes',
  lede: 'VibeLens, an AI photo-filter app, goes from ten friends to a million users on one desk. Every time it is about to die, the exact backend tool built to save it snaps onto the map: a framework, Postgres and object storage; auth and rate limits; a queue and GPU workers; Redis and a CDN; embeddings and a vector database; a load balancer; then, once people start breaking it, Docker, Kubernetes on a cloud, CI/CD and observability. At the end everything leaves again, and three pieces remain.',
  source: "Planned by hand on 2026-11-19 from the creator's script and production bible, in the look of the creator's two style frames (cream dotted paper, clay and wood blocks, ink notes), on one persistent desk map.",
  duration,
  legend: [
    { color: '#5FA3B8', label: 'Teal round beads: live HTTP requests' },
    { color: '#E3B23C', label: 'Mustard rectangular tickets: queued jobs' },
    { color: '#B9A6D6', label: 'Lilac: embeddings and vector search' },
    { color: '#3D6FB6', label: 'Cobalt: containers, Kubernetes, CI/CD' },
    { color: '#9DB58F', label: 'Sage: healthy, cache hit, fixed' },
    { color: '#C0392B', label: 'Red marker: attack, crash, bottleneck' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'desk', name: 'The desk', means: 'one wide desk of cream dotted paper under a soft warm key from the left, seen from the front about 35° down (the style frames); every piece of the app stands on it in its own fixed plot, and nothing is moved to make room', states: ['day', 'night blue (3 AM)', 'fogged (flying blind)'] },
    { id: 'plots', name: 'Plots', means: 'dotted pencil rectangles on the paper where a piece will land; they ink in when it does. Front row: Redis, Postgres, bucket, embedding prism, vector database. Middle: phone → load balancer → gate → API servers → queue belt → GPU workers. Back: CDN (left), laptops (left), Kubernetes tower (centre), CI/CD belt (along the back). Edges: observability panels' },
    { id: 'hud', name: 'HUD card', means: 'a pinned paper card fixed at the top right of the frame (as "USERS: 3,000" in the style frame), typewriter type in three rows: USERS (rolls like an odometer), one changing metric (LATENCY, AI BILL, DB CPU, SEARCH, API CPU, TEAM, QUEUE, UPTIME, ERRORS), and STATUS with a coloured dot' },
    { id: 'phone', name: 'The phone', means: 'a phone drawn in black outline standing at the left of the desk, running VibeLens: the same generated selfie (not a real person) and its three styles, 90s anime, retro pixel, cyberpunk noir; taps show on the UI itself, never a finger' },
    { id: 'beads', name: 'Request beads', means: 'small teal clay beads rolling along dashed ink paths: live HTTP requests. Sage when a reply is good or a cache hits, red for attacks and failures, white for the one traced request' },
    { id: 'tickets', name: 'Job tickets', means: 'small mustard rectangular tickets with typed lines (USER 402 · CYBERPUNK NOIR · PHOTO 99): queued async jobs, as in the style frame' },
    { id: 'api', name: 'API server(s)', means: 'a sand-coloured wooden cube, one at first, with eight thread slots behind its front face; later four identical cubes in a column, numbered 1–4; later in cobalt container shells with version labels' },
    { id: 'ai-model', name: 'AI model / GPU workers', means: 'at first one small charcoal block with a chip on top at the far right (AI MODEL); from the queue chapter, two charcoal cubes with chips at the end of the belt (GPU WORKERS); Kubernetes adds more on the cloud tray' },
    { id: 'postgres', name: 'PostgreSQL', means: 'a terracotta clay cylinder on the front row whose lid lifts to show small paper tables (users, filters, photos)' },
    { id: 'bucket', name: 'Object storage', means: 'a grey concrete bucket on the front row beside Postgres, holding photo prints' },
    { id: 'gate', name: 'The gate', means: 'a wooden gate with two arches on the path in front of the API servers: WHO? (authentication) and ALLOWED? (authorization), with a 5 / HOUR dial gauge (rate limiter)' },
    { id: 'wristband', name: 'Wristband', means: 'the JWT: a fabric wristband printed HEADER · PAYLOAD · SIGNATURE with an ink seal; beads that carry one have authenticated' },
    { id: 'queue', name: 'Message queue', means: 'a rounded wooden conveyor belt running diagonally from the API servers to the GPU workers, as in the style frame' },
    { id: 'redis', name: 'Redis cache', means: 'a small wooden stand holding a pad of yellow sticky notes, on the front row between the API servers and Postgres; each note can carry a ring timer (TTL)' },
    { id: 'cdn', name: 'CDN', means: 'a small wooden dome at the back left with a paper world map and three pins: Tokyo, Warsaw, New York' },
    { id: 'prism', name: 'Embedding model', means: 'a wooden triangular prism on the front right (as in style-vector.png): a picture or phrase goes in, a bracketed column of numbers comes out' },
    { id: 'meaning-map', name: 'Map of meaning', means: 'a wireframe corner of three grid walls (axes STYLE, ATMOSPHERE, VIBE) with clusters of clay balls: lilac CYBERPUNK NEON, orange PASTEL WATERCOLOR, grey RETRO PIXEL, each with a taped polaroid; it folds down into the vector database' },
    { id: 'vector-db', name: 'Vector database', means: 'a wooden hexagonal block with a lilac painted label on the front right, beside the bucket' },
    { id: 'load-balancer', name: 'Load balancer', means: 'a wooden block shaped like a card shoe with a padlock badge, on the path between the phone and the gate; deals beads into one lane per server' },
    { id: 'laptops', name: 'Laptops', means: 'four small laptops at the back left with OS tags; no people' },
    { id: 'containers', name: 'Containers', means: 'cobalt steel shells with a seam that close round each API server and GPU worker; the Docker image is the same cobalt box, sealed' },
    { id: 'cloud', name: 'Cloud tray', means: 'a large pale board slid under the whole compute zone, lifting it like a tray, with AWS, Google Cloud and Azure logo cards' },
    { id: 'tower', name: 'Kubernetes tower', means: 'a wooden control tower at the back centre with the Kubernetes helm on top and a pinned rulebook card; it acts by cobalt beams' },
    { id: 'cicd', name: 'CI/CD belt', means: 'a second wooden belt along the back of the desk feeding the cloud tray, with four stations: GIT PUSH, TESTS (a row of small lamps), BUILD IMAGE, DEPLOY; a chute at the side for rejected commits' },
    { id: 'panels', name: 'Observability panels', means: 'three standing glass panels round the edge of the desk like a cockpit: METRICS (gauges and an error line with a 1% alert line), LOGS (timestamped lines), TRACES (a waterfall of bars)' },
    { id: 'notes', name: 'Ink notes and tags', means: 'handwritten marker notes of two to four words with curved arrows, typed paper tags for values, red marker for faults, sage marker for fixes, dashed pencil for a guess (rubbed out after)' },
    { id: 'logo-cards', name: 'Logo cards', means: 'the real logo of each named tool or company on a small cream card beside its piece' },
    { id: 'scar-tags', name: 'Scar tags', means: 'small tags naming the outage each tool answers (DB MELTED, SITE FROZE, 3 AM SPIKE…), seen in the opening and again as each piece leaves at the end' },
  ],
  production: {
    styleFrames: ['docs/ai-app-million-users/style-queue.png (Stage 3)', 'docs/ai-app-million-users/style-vector.png (Stage 5)'],
    heroShots: [
      { title: 'The roadmap trap', text: 'roadmap-wall → you-dont: fifty logo cards crowding the frame, then one ripple and a bare desk with one wooden cube.' },
      { title: 'The thirty-millisecond reply', text: 'the-ticket → workers: the style-queue frame: phone, cube, the diagonal belt of mustard tickets, two black GPU workers, the curved return arrow.' },
      { title: 'The sticky note', text: 'redis: hits ricocheting off the sticky-note pad while Postgres cools.' },
      { title: 'The map of meaning', text: 'meaning-map → nearest: the style-vector frame: prism, wireframe corner, clay clusters with polaroids, the query landing among its neighbours.' },
      { title: 'The line', text: 'the-line: the whole built map on the near half of the desk, the empty back half ruled off for the people problems.' },
      { title: '3:14 AM', text: 'three-am → port-captain: the map in night blue, the overflowing belt, the tower stamping out GPU workers, the clock fast-forwarding to dawn.' },
      { title: 'Total outage', text: 'the-typo: a red ring crossing the desk and greying every container.' },
      { title: 'Back to three', text: 'back-to-one: every piece leaving in reverse with its scar tag, until only the cube, cylinder, bucket and phone are left.' },
    ],
    continuity: [
      'One desk, one view family (front, about 35° down). The map only grows: every piece lands on its own plot and keeps it to the end. Nothing is moved to make room; the only things that change place are beads, tickets, tags and the cracked cube splitting into four.',
      'Fixed plots: front row Redis, Postgres, bucket, embedding prism, vector database; middle phone → load balancer → gate → API column → diagonal belt → GPU workers; back CDN and laptops (left), Kubernetes tower (centre), CI/CD belt (along the back); panels round the edge.',
      'Teal round beads are live requests; mustard rectangular tickets are queued jobs; lilac is the AI layer; cobalt is containers and DevOps; sage is healthy; red marker is a fault. Postgres stays terracotta even when it overheats (heat shimmer and red marker rings show it).',
      'Colour as in the style frames: mean saturation about .08–.10 and strong colour on under about 2.5% of the frame (scripts/palette.py on the two frames). Logos may carry their own colours.',
      'The HUD card is fixed at the top right of the frame and is the only frame-fixed thing. Its numbers: 1 → 10 → 500 → 3,000 → 15,000 → 50,000 → 150,000 → 200,000 → 500,000 → 750,000 (the deploy) → 1,000,000 → 1.',
      'Metaphors (café, shipping photos, wristband) arrive as dioramas or prints that slide onto the front of the desk while the map softens behind, and slide off again. No cuts anywhere: travel, push, slide.',
      'No people and no hands: the phone is tapped on its own UI, stamps and buttons move by themselves, laptops have no one at them, the 3 AM phone lies face down. Only the archival shipping photos show people, as real photographs.',
      'No chapter labels (the style frames\' "Stage 3: Message Queue" caption is left out) and no wordmark. Text on screen is names and values; marker notes are two to four words, never the narration.',
      'Four API servers from the scale chapter on; two GPU workers until Kubernetes, four after 06:00.',
    ],
    openQuestions: [
      'LOOK: the production bible asks for a dark slate canvas with neon packets; the two style frames are cream paper with clay and wood blocks. This plan follows the style frames and keeps the bible\'s colour meanings, packet shapes and persistent map.',
      'HOST A-ROLL: the bible has the host on camera in seven places (0B, 1C, 4C, 6C, 8C, 11B and the end CTA). The studio has no host footage, so every A-roll line is played over the desk instead.',
      'NARRATION CHANGES (word for word otherwise): "five identical copies"/"which of the five servers" → four (the bible\'s map has four); "Server #1, Server #5" → server one, server four; "standardized in the 1950s" → "arrived in the nineteen-fifties" (McLean\'s first container ship was 1956; ISO sizes came in the late 1960s); "orders placed after Tuesday" → "photos posted after Tuesday"; "pastel oil paintings" → "pastel watercolors" (the style frame\'s cluster); "(like Prometheus visualized in Grafana)" moved into the sentence.',
      'MAP LAYOUT: the bible\'s five columns are adapted to the style frames, which put Postgres and object storage on the front row below the API and queue, and the vector database at the front right. Same rule: nothing is ever rearranged.',
      'LENGTH: the script counts about 2,820 spoken words (not the ~2,450 it states). At the creator\'s 174 wpm that is about 16 minutes of voice (planning estimate with gaps 17:28), on the 16-minute target. Nothing was trimmed.',
      'PRONUNCIATION: the voice reads NGINX as "engine-X", Qdrant as "Quadrant", OAuth as "Oh-Auth", HEIC as "H-E-I-C"; check these on the first voice run.',
      'The end-screen lower third ("Comment Stage #1–10 for the next deep dive") is left out as on-screen text; it can go in the YouTube end screen or description.',
      'Sound: the bible\'s three motifs (spike alert, tool-unlock click + thump, recovery chime) are kept as cues for the sound pass; nothing is generated yet.',
      'Figures are illustrative and round: AI bill $420/hr, 14,200 ms, DB CPU 99% → 8%, RAM $3/GB vs disk $0.08/GB, $72,000/day for a hundred GPUs, 48,000 queued jobs, 6% silent errors, the trace timings.',
    ],
    sound: [
      'Traffic spike alert (rising fan hum + two-tone sonar ping) at the start of each crisis.',
      'Tool unlock (mechanical click + low thump) as each new piece lands on its plot.',
      'Recovery chime (soft rising chord) when the HUD goes from red back to green.',
    ],
  },
  brief: {
    topic: 'Every backend tool explained by building one AI app, VibeLens, from ten users to a million: each tool arrives at the moment the app is about to break without it.',
    objective: 'The viewer can name what each common backend tool is for, the failure it answers, and the order teams usually need them in, and knows to add a tool only when they have its problem.',
    minutes: 16, language: 'English',
    hook: { mode: 'supplied', text: 'If you have ever searched "how to learn backend development," you have probably seen a chart that looks like this. Fifty logos. Twenty categories. You don\'t. None of these tools were invented to make roadmaps look intimidating. Every single one of them is a scar from a specific outage.' },
    notes: [
      'THE LOOK: the creator\'s two style frames (docs/ai-app-million-users/style-queue.png and style-vector.png): cream dotted paper, sand wooden blocks, a terracotta clay cylinder, a concrete bucket, black GPU cubes with chips, a wooden conveyor of mustard tickets, a wooden prism and hexagon, clay ball clusters with taped polaroids, handwritten ink notes with curved arrows, a pinned paper HUD card. Not the dark slate of the written bible.',
      'ONE DESK, ONE MAP THAT ONLY GROWS: every tool lands on its own fixed plot; nothing already there is moved. The camera travels and pushes; it never cuts.',
      'PACKET LANGUAGE: teal round beads are live requests, mustard rectangular tickets are queued jobs, lilac is the AI layer, cobalt is containers and DevOps, sage is healthy, red marker is a fault.',
      'THE HUD: a pinned paper card at the top right with USERS, one changing metric and STATUS. It is the only frame-fixed thing.',
      'NO HOST, NO PEOPLE, NO HANDS: A-roll lines play over the desk; taps show on the phone\'s UI; stamps and buttons move by themselves. Real photographs only for the shipping history.',
      'REAL LOGOS for every named tool and company, on small cream cards.',
      'READS WITH THE SOUND OFF: user counts, latencies, bills, CPU, queue depth and error rates on tags and the HUD; one crisis at a time.',
      'No chapter labels, no wordmark; text on screen names things and gives values, never the narration. Marker notes two to four words.',
      'Opens on the roadmap chart, never a definition. Ends on the three starter pieces.',
    ],
    facts: [
      { statement: 'Relational databases store structured rows; large media files belong in object storage (S3, R2) with only their URL in the database.', status: 'supplied' },
      { statement: 'Authentication establishes identity (OAuth sign-in, sessions or JWTs); authorization checks what that identity may access; rate limiting rejects excess requests with HTTP 429.', status: 'supplied' },
      { statement: 'A JWT is a signed token (header, payload, signature) that the server can verify without a database lookup.', status: 'supplied' },
      { statement: 'An AI image generation takes roughly 8–15 s of GPU time; serving it synchronously holds a server thread for the whole time.', status: 'supplied' },
      { statement: 'A message queue (RabbitMQ, Redis Streams, Kafka) lets the API accept a job instantly while background workers process it.', status: 'supplied' },
      { statement: 'Redis keeps data in RAM, orders of magnitude faster than disk; cached entries expire after a TTL and can be lost on restart.', status: 'supplied' },
      { statement: 'A CDN (Cloudflare, CloudFront) caches files on edge servers near users.', status: 'supplied' },
      { statement: 'An embedding model maps images (and, with a joint text-image model such as CLIP, text) to vectors; a vector database (Qdrant, Pinecone, pgvector) finds nearest neighbours.', status: 'supplied' },
      { statement: 'A reverse proxy / load balancer (NGINX, HAProxy) terminates TLS, filters bad traffic, health-checks backends and spreads requests across them.', status: 'supplied' },
      { statement: 'A Docker image bundles code, runtime and system libraries so a container runs the same on any host.', status: 'supplied' },
      { statement: 'The intermodal shipping container came into use in 1956 (Malcom McLean); ISO standard sizes followed in the late 1960s.', status: 'supplied' },
      { statement: 'Kubernetes restarts failed containers and scales workloads by rules (e.g. CPU, or queue length via an autoscaler), on cloud hardware billed by the second; managed services (Cloud Run, ECS, Railway) cover most small teams.', status: 'supplied' },
      { statement: 'CI runs tests and builds an image on every push; CD releases it gradually (rolling or canary) and can roll back automatically.', status: 'supplied' },
      { statement: 'Observability rests on metrics (Prometheus, Grafana), logs and distributed traces (OpenTelemetry).', status: 'supplied' },
    ],
  },
  voice: { engine: 'kokoro', source: 'narration', script: '', voice: 'af_heart', speed: 1.0 },
};

await importBoard(doc, CHAPTERS, words);
