// The Blender round trip, step 3: a take rendered in Blender, animated. The take is recorded frame by frame as the
// players draw it (the camera; each node's root and fade; a model's named parts; a code node's objects by id: their
// matrices, which meshes show, each mesh's materials as drawn), Blender builds the same world (a model
// polished in Blender from its .blend, a part drawn by code from its glTF) in the Cream Studio, keys every frame and
// renders it in Cycles; --webgl draws the same frames in the app's renderer too and lays the two side by side.
// --engine eevee (or both) renders in EEVEE too; --world desk builds the Archive Desk (the scanned desk under the lamp
// node's light) instead of the Cream Studio. A canvas that redraws (a page scrolling) is recorded each time it changes
// and played in Blender as an image sequence.
//   node --import tsx scripts/model-trip/render-take.ts <board> <take> --from 0 --to 4 [--fps 30] [--samples 48] [--width 1920] [--engine cycles|eevee|both] [--world studio|desk] [--exposure ev] [--noise .01] [--no-denoise] [--motion-blur] [--out dir] [--webgl] [--input file] [--input file]
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR, ROOT } from '../../tools/paths.ts';
import { bakeInput, bakePage } from '../world/probe3d.ts';
import { lookKnobs } from '../../tools/motion/edits.ts';

const args = process.argv.slice(2);
const flag = (name: string, d?: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : d; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const from = Number(flag('--from', '0')), to = Number(flag('--to', '4')), fps = Number(flag('--fps', '30'));
const samples = flag('--samples', '48')!, width = Number(flag('--width', '1920')), webgl = bool('--webgl'), skipBlender = bool('--no-blender');
// --jobs n runs n Blenders side by side, each on its own stretch of the frames (a small frame leaves the GPU idle
// while one Blender does its CPU work; each costs a few GB of memory)
// --noise: Cycles' adaptive sampling stops a pixel once its noise is under this (.01 final, .05 draft, .1 preview);
// --no-denoise leaves the noise in (to judge how many samples a shot needs)
const noise = flag('--noise', '0.01')!, denoise = !bool('--no-denoise');
// --motion-blur: Blender's own, over half a frame (the app's 180° shutter), along the keyed motion
const motionBlur = bool('--motion-blur');
const exposure = flag('--exposure', '0')!, jobs = Math.max(1, Number(flag('--jobs', '1'))), engineFlag = flag('--engine', 'cycles')!, world = flag('--world', 'studio')!, engines = engineFlag === 'both' ? ['cycles', 'eevee'] : [engineFlag];
// --resume: carry on an interrupted render in its folder: the recording is kept (record.json, the glTFs), the frames Blender
// finished are kept, and Blender renders from the first missing one (the stream to ffmpeg starts from frame 1 again, with
// the kept frames fed first). One engine only; with no whole frame yet there is nothing worth keeping, so it records anew.
const resumeFlag = bool('--resume');
const [board, key] = args;
if (!board || !key) { console.log('render-take.ts <board> <take> --from s --to s [--fps 30] [--samples 48] [--width 1920] [--webgl] [--no-blender]'); process.exit(1); }
// --out: a folder of its own (one frame rendered from the app must not touch a whole take's render)
const out = flag('--out'), dir = out ? path.resolve(ROOT, out) : path.join(RENDERS_DIR, 'model-trip', board, key.replace(/[@/]/g, '_'));
// --input <file>: the baked take (its timing, look and codes as the board has them now) kept in a file, written by the first run
// and read by the next ones, so runs of one take that are to be compared (a frame alone against the same frame in a long
// range) see one board: a board being worked on (its voice re-timed) moves between runs
const inputFile = flag('--input');
const times = Array.from({ length: Math.round((to - from) * fps) }, (_, i) => +(from + i / fps).toFixed(4));
const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender';
// the Blenders this run starts, ended with it: the app stops an export with SIGTERM to this script, and its Blenders
// (--jobs 2) kept rendering on their own, holding the GPU (2026-11-20)
const blenders = new Set<import('node:child_process').ChildProcess>();
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.on(sig, () => { for (const b of blenders) b.kill('SIGKILL'); process.exit(130); });
process.on('exit', () => { for (const b of blenders) b.kill('SIGKILL'); });
// (2026-11-24) the frames as Blender writes them, fed one by one to an ffmpeg that writes <engine>-live.mp4 as it goes: a
// fragmented MP4 (a fragment every .4 s, no B-frames, a short lookahead), complete at every fragment, so the app plays the
// part already rendered while the rest renders. A frame is fed once its PNG is whole (it ends in IEND) and every frame before
// it is in; with --jobs the stretches fill in side by side, so the part that plays is the first stretch's until it is done.
// `[stream] frame k/N` says how many frames are in. Blender's own motion blur is in the frames themselves.
// a PNG Blender has finished writing ends in its IEND chunk
const pngWhole = (f: string) => {
  try {
    const fd = openSync(f, 'r');
    try { const size = fstatSync(fd).size, b = Buffer.alloc(12); if (size < 20) return false; readSync(fd, b, 0, 12, size - 12); return b.subarray(4, 8).toString() === 'IEND'; } finally { closeSync(fd); }
  } catch { return false; }
};
const ffmpegs = new Set<import('node:child_process').ChildProcess>();
function startStream(engine: string, total: number) {
  const png = (i: number) => path.join(dir, engine, `${String(i).padStart(4, '0')}.png`), live = path.join(dir, `${engine}-live.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-profile:v', 'high', '-level', '5.1', '-bf', '0', '-g', String(Math.round(fps)), '-tune', 'zerolatency',
    '-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-frag_duration', '300000', '-flush_packets', '1', '-f', 'mp4', live], { stdio: ['pipe', 'ignore', 'pipe'] });
  ffmpegs.add(ff);
  let err = '', next = 1, pumping: Promise<void> | null = null, dead: Error | null = null;
  ff.stderr.on('data', d => { err += d; });
  const closed = new Promise<number | null>(ok => ff.on('close', code => { ffmpegs.delete(ff); ok(code); }));
  ff.stdin.on('error', e => { dead ??= e; });
  const feed = async () => {
    while (next <= total && !dead) {
      const f = png(next);
      if (!existsSync(f) || !pngWhole(f)) break;
      if (!ff.stdin.write(await readFile(f))) await new Promise<void>(ok => ff.stdin.once('drain', () => ok()));
      console.log(`[stream] frame ${next}/${total}`); next++;
    }
  };
  // one feeder at a time (the timer's and finish()'s calls share it)
  const pump = () => { const go = (pumping ?? Promise.resolve()).then(feed); pumping = go.catch(() => undefined); return go; };
  const timer = setInterval(() => void pump().catch(() => undefined), 250);
  return {
    /** Blender is done: the last frames in, the file closed, and a plain copy of it (index first) as <engine>.mp4. */
    async finish() {
      clearInterval(timer);
      for (let wait = 0; next <= total && !dead; wait++) {
        await pump();
        if (next > total) break;
        if (wait > 100) throw new Error(`frame ${next} of ${total} never came whole from Blender`);
        await new Promise(ok => setTimeout(ok, 100));
      }
      ff.stdin.end();
      const code = await closed;
      if (dead || code !== 0) throw new Error(`ffmpeg failed to stream the frames: ${(dead as Error | null)?.message ?? err.slice(-1500)}`);
      run('ffmpeg', ['-y', '-loglevel', 'error', '-i', live, '-c', 'copy', '-movflags', '+faststart', path.join(dir, `${engine}.mp4`)]);
    },
    abort() { clearInterval(timer); ff.kill('SIGKILL'); },
  };
}
process.on('exit', () => { for (const f of ffmpegs) f.kill('SIGKILL'); });
const run = (cmd: string, a: string[]) => { const r = spawnSync(cmd, a, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${path.basename(cmd)} failed: ${(r.stderr || r.stdout).slice(-2000)}`); return r.stdout; };

// the frames of a render to carry on: those whole on disk (kept, counted anywhere in the stretch), if the recording of the same stretch is there
const png4 = (e: string, i: number) => path.join(dir, e, `${String(i).padStart(4, '0')}.png`);
const whole: boolean[] = [];   // (frame i + 1 is whole on disk)
let kept = 0;
if (resumeFlag && engines.length === 1 && !skipBlender && existsSync(path.join(dir, 'record.json'))) {
  const had = JSON.parse(readFileSync(path.join(dir, 'record.json'), 'utf8')) as { times?: number[]; fps?: number };
  if (had.fps === fps && had.times?.length === times.length && had.times.every((t, i) => Math.abs(t - times[i]) < 1e-3)) for (let i = 0; i < times.length; i++) { whole.push(pngWhole(png4(engines[0], i + 1))); if (whole[i]) kept++; }
}
const resuming = kept > 0;
if (resumeFlag) console.log(resuming ? `[resume] ${kept} of ${times.length} frames are done: Blender renders the ${times.length - kept} missing` : '[resume] no finished frame of this stretch to carry on from: rendering it anew');
await mkdir(path.join(dir, 'nodes'), { recursive: true });
if (!resuming) {   // (a resumed render keeps its recording)
console.log(`[phase] recording ${times.length} frame${times.length === 1 ? '' : 's'}`);
const t0 = Date.now(), input = inputFile && existsSync(inputFile) ? JSON.parse(readFileSync(inputFile, 'utf8')) as Awaited<ReturnType<typeof bakeInput>> : await bakeInput(board, key), { page, browser, errors } = await bakePage();
if (inputFile && !existsSync(inputFile)) await writeFile(inputFile, JSON.stringify(input));
type Caps = Record<string, { i: number; ext: string }[]>;
type Rec = { camera: unknown[]; stat?: unknown; nodes: Record<string, { type: string; model?: string; root?: string; glb?: boolean; blend?: string; frames: unknown[]; canvases?: Caps; sequences?: Record<string, string>; gids?: string[]; used?: string[]; fps?: Record<string, string>; warn?: string[] }>; times: number[] };
type PageRec = { nodes: Record<string, { glb?: string; canvases?: Record<string, { i: number; url: string }[]> }> };
type Page = typeof page;
// (2026-11-20) the frames recorded in several pages at once, each its own renderer process on a core of its own, each
// a stretch of the take: one page used one core for minutes (a canvas redrawn each frame is encoded each frame).
// --pages n (default: one per 60 frames, at most the performance cores less two, 10 at most; a page records ~10 frames
// a second once the per-frame copy was gone, and costs ~10 s to start)
const cores = Number(spawnSync('sysctl', ['-n', 'hw.perflevel0.physicalcpu'], { encoding: 'utf8' }).stdout.trim()) || 8;
const pagesN = Math.max(1, Math.min(Number(flag('--pages', '0')) || Math.min(10, Math.max(1, cores - 2)), Math.ceil(times.length / 60)));
const per = Math.ceil(times.length / pagesN), chunks = Array.from({ length: pagesN }, (_, c) => times.slice(c * per, (c + 1) * per)).filter(c => c.length);
let rec: Rec;
try {
  const url = new URL(page.url()), pages: Page[] = [page];
  pages.push(...await Promise.all(chunks.slice(1).map(async () => {
    const p = await browser.newPage({ viewport: { width: 800, height: 600 } });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(url.href);
    await p.waitForFunction(() => window.__world?.ready === true, null, { timeout: 60_000 });
    return p;
  })));
  // how far each page has got (window.__recAt [frame, of]), said every 2 s as [record] frame d/N
  let asking = false;
  const ticker = setInterval(() => {
    if (asking) return;
    asking = true;
    void Promise.all(pages.map(p => p.evaluate(() => (window as unknown as { __recAt?: [number, number] }).__recAt?.[0] ?? 0).catch(() => 0)))
      .then(done => console.log(`[record] frame ${done.reduce((a, b) => a + b, 0)}/${times.length}`)).finally(() => { asking = false; });
  }, 2000);
  // the recording stays in each page and comes over a piece at a time: every glTF and canvas capture in one message
  // went past the longest string Node can hold (a collage of 82 sheets came to 676 MB; the limit is 536 MB)
  const parts = await Promise.all(pages.map((p, c) => p.evaluate(async ([i, ts]) => {
    const r = await window.__world!.record(JSON.parse(i), ts) as PageRec & Omit<Rec, 'nodes'>;
    (window as unknown as { __rec: PageRec }).__rec = r;
    return { ...r, stat: (window as unknown as { __recStat?: unknown }).__recStat, nodes: Object.fromEntries(Object.entries(r.nodes).map(([id, n]) => [id, { ...n, glb: !!n.glb, canvases: n.canvases && Object.fromEntries(Object.entries(n.canvases).map(([m, caps]) => [m, caps.map(c => ({ i: c.i, ext: c.url.startsWith('data:image/png') ? 'png' : 'jpg' }))])) }])) };
  }, [JSON.stringify(input), chunks[c]] as const) as Promise<Rec>)).finally(() => clearInterval(ticker));
  console.log(`[record] frame ${times.length}/${times.length}`);
  // where the pages' time went (summed over the pages that ran side by side)
  const spent = parts.reduce((t, p) => { const x = (p as unknown as { stat?: { at: number; walk: number; glb: number } }).stat; return x ? { at: t.at + x.at, walk: t.walk + x.walk, glb: t.glb + x.glb } : t; }, { at: 0, walk: 0, glb: 0 });
  console.log(`[record] pages' time: world ${(spent.at / 1000).toFixed(1)} s, objects ${(spent.walk / 1000).toFixed(1)} s, glTF ${(spent.glb / 1000).toFixed(1)} s`);
  // the stretches joined: frames one after another (a node a stretch never showed is hidden through it), its glTF from
  // the last stretch it shows in, canvas captures numbered on the whole take's frames
  const HIDDEN = { m: null, a: 0, parts: {}, ch: {} };
  const from: Record<string, { page: number; caps: Record<string, { page: number; k: number }[]> }> = {};
  // (2026-11-23) what each page's glTF holds, to choose from: a code node's objects are said in every page by id (its path
  // of child positions), a mesh a stretch never made is just not said there, so the glTF to import is the one with most
  // meshes, and the join checks it holds every mesh any frame shows, and that an id is the same shape in every page
  const cover: Record<string, { page: number; n: number; pages: { c: number; gids: Set<string>; fps: Record<string, string> }[]; used: Set<string> }> = {};
  rec = { camera: [], nodes: {}, times };
  let off = 0;
  for (const [c, part] of parts.entries()) {
    rec.camera.push(...part.camera);
    for (const [id, n] of Object.entries(part.nodes)) {
      let e = rec.nodes[id];
      const meshes = n.gids?.length ?? 0;
      if (!e) { e = rec.nodes[id] = { ...n, frames: [], canvases: undefined, glb: n.glb }; from[id] = { page: c, caps: {} }; cover[id] = { page: c, n: meshes, pages: [], used: new Set() }; }
      else if (n.glb && meshes >= cover[id].n) { e.glb = true; from[id].page = c; cover[id].page = c; cover[id].n = meshes; }   // (its glTF: the stretch that saw the most meshes, the last of them)
      if (n.gids) { cover[id].pages.push({ c, gids: new Set(n.gids), fps: n.fps ?? {} }); for (const u of n.used ?? []) cover[id].used.add(u); }
      while (e.frames.length < off) e.frames.push(HIDDEN);
      e.frames.push(...n.frames);
      for (const [mesh, caps] of Object.entries(n.canvases ?? {})) {
        caps.forEach((cap, k) => { ((e.canvases ??= {})[mesh] ??= []).push({ i: cap.i + off, ext: cap.ext }); (from[id].caps[mesh] ??= []).push({ page: c, k }); });
      }
    }
    off += chunks[c].length;
  }
  for (const e of Object.values(rec.nodes)) while (e.frames.length < times.length) e.frames.push(HIDDEN);
  for (const [id, cv] of Object.entries(cover)) {
    const own = cv.pages.find(p => p.c === cv.page);
    if (!own) continue;
    const lacking = [...cv.used].filter(x => !own.gids.has(x));
    const clash = [...own.gids].filter(x => cv.pages.some(p => p.fps[x] !== undefined && own.fps[x] !== undefined && p.fps[x] !== own.fps[x]));
    if (lacking.length) console.log(`warning: ${id}: ${lacking.length} meshes a frame shows are not in its glTF (${lacking.slice(0, 3).join(', ')}): they are not drawn`);
    for (const w of [...new Set(cv.pages.length ? parts.flatMap(p => p.nodes[id]?.warn ?? []) : [])]) console.log(`warning: ${id}: ${w}`);
    if (clash.length) console.log(`warning: ${id}: ${clash.length} meshes are not the same shape in every page (${clash.slice(0, 3).join(', ')}): a frame may hide the wrong ones`);
  }
  // one base64 string out of a page as bytes, in slices of 64 M characters (a multiple of 4, so each decodes alone)
  const pull = async (p: Page, at: [string, string?, number?]) => {
    const SLICE = 1 << 26, bufs: Buffer[] = [];
    for (let o = 0; ; o += SLICE) {
      const s = await p.evaluate(([[id, mesh, k], o, n]) => {
        const node = (window as unknown as { __rec: PageRec }).__rec.nodes[id];
        const v = mesh === undefined ? node.glb! : node.canvases![mesh][k!].url.replace(/^data:image\/\w+;base64,/, '');
        return v.slice(o, o + n);
      }, [at, o, SLICE] as const);
      if (s) bufs.push(Buffer.from(s, 'base64'));
      if (s.length < SLICE) return Buffer.concat(bufs);
    }
  };
  await rm(path.join(dir, 'canvas'), { recursive: true, force: true });
  // every file to bring out, by the page that holds it: the pages give theirs up side by side
  const work: { page: number; at: [string, string?, number?]; file: string }[][] = pages.map(() => []);
  for (const [id, n] of Object.entries(rec.nodes)) {
    for (const [mesh, caps] of Object.entries(n.canvases ?? {})) {
      const d = path.join(dir, 'canvas', id, mesh);
      await mkdir(d, { recursive: true });
      caps.forEach((c, k) => { const src = from[id].caps[mesh][k]; work[src.page].push({ page: src.page, at: [id, mesh, src.k], file: path.join(d, `cap-${c.i}.${c.ext}`) }); });
    }
    if (n.glb) work[from[id].page].push({ page: from[id].page, at: [id], file: path.join(dir, 'nodes', `${id}.glb`) });
  }
  await Promise.all(work.map(async list => { for (const w of list) await writeFile(w.file, await pull(pages[w.page], w.at)); }));
  for (const [id, n] of Object.entries(rec.nodes)) {
    // each redrawing canvas as an image sequence, one file a frame (a link to the last capture where it did not change)
    for (const [mesh, caps] of Object.entries(n.canvases ?? {})) {
      const d = path.join(dir, 'canvas', id, mesh), shots: string[] = [];
      for (const c of caps) shots[c.i] = path.join(d, `cap-${c.i}.${c.ext}`);
      const ext = path.extname(shots.find(Boolean)!);
      let last = shots.find(Boolean)!;
      const links: Promise<void>[] = [];
      for (let i = 0; i < times.length; i++) { if (shots[i]) last = shots[i]; links.push(symlink(path.basename(last), path.join(d, `${String(i + 1).padStart(4, '0')}${ext}`))); }
      // a frame before the first and one past the last, holding them: motion blur samples half a frame either side, and
      // a sequence asked for frame 0 drew Blender's missing-image magenta over the first frame (2026-11-20)
      links.push(symlink(path.basename(shots.find(Boolean)!), path.join(d, `0000${ext}`)), symlink(path.basename(last), path.join(d, `${String(times.length + 1).padStart(4, '0')}${ext}`)));
      await Promise.all(links);
      (n.sequences ??= {})[mesh] = path.relative(dir, path.join(d, `0001${ext}`));
    }
    delete n.canvases;
    delete n.glb;
    delete n.gids; delete n.used; delete n.fps; delete n.warn;
    if (n.model) {
      const side = path.join(ROOT, n.model.replace(/^\//, '').replace(/\.glb$/, '.json'));
      n.blend = existsSync(side) ? JSON.parse(readFileSync(side, 'utf8')).blend : undefined;
      if (!n.blend) console.log(`${id}: ${n.model} has no .blend beside it; Blender imports the GLB`);
    }
  }
} finally { await browser.close(); }
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
// the look's knobs as the board draws them (its code's layers and the knobs set by hand): blender_take lights the take by them
const knobs = await lookKnobs(board).then(k => ({ look: k.look, values: k.values, live: k.live, base: k.base }), e => { console.log(`no look knobs for Blender: ${(e as Error).message}`); return null; });
await writeFile(path.join(dir, 'record.json'), JSON.stringify({ ...rec, fps, board, key, ...(knobs && { knobs }) }));
console.log(`recorded ${times.length} frames of ${key} (${Object.keys(rec.nodes).length} nodes) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

if (!skipBlender) {
  for (const engine of engines) {
    if (!resuming) await rm(path.join(dir, engine), { recursive: true, force: true });
    await rm(path.join(dir, `${engine}-live.mp4`), { force: true });
    const t1 = Date.now();
    const stream = startStream(engine, times.length);   // a Blender that fails ends this script, which ends the ffmpeg with it
    const base = ['-b', '--factory-startup', '--python-exit-code', '1', '--python', path.join(ROOT, 'scripts/model-trip/blender_take.py'), '--', dir, '--samples', samples, '--width', String(width), '--engine', engine, '--world', world, '--exposure', exposure, '--noise', noise, '--denoise', denoise ? '1' : '0', '--motion-blur', motionBlur ? '1' : '0'];
    // the stretches to render: all of it; or, resuming, each run of missing frames (a Blender each: the stretches of --jobs left in
    // different places), the longest split to give every Blender one, or, with more runs than Blenders, from the first missing frame on
    const N = times.length, left = N - kept;
    const split = (a: number, b: number, n: number): [number, number][] => { const per = Math.ceil((b - a + 1) / n); return Array.from({ length: n }, (_, j) => [a + j * per, Math.min(b, a + (j + 1) * per - 1)] as [number, number]).filter(r => r[0] <= r[1]); };
    let ranges: [number, number][];
    if (!resuming) ranges = jobs > 1 && N >= 2 ? split(1, N, jobs) : [[1, N]];
    else {
      const runs: [number, number][] = [];
      for (let i = 0; i < N; i++) if (!whole[i]) { const last = runs[runs.length - 1]; if (last && last[1] === i) last[1] = i + 1; else runs.push([i + 1, i + 1]); }
      ranges = runs;
      if (runs.length > jobs) ranges = split(runs[0][0], N, jobs);
      else while (ranges.length < jobs) { const big = ranges.reduce((m, r) => r[1] - r[0] > m[1] - m[0] ? r : m, ranges[0]); if (!big || big[1] - big[0] < 1) break; ranges.splice(ranges.indexOf(big), 1, ...split(big[0], big[1], 2)); }
      ranges.sort((a, b) => a[0] - b[0]);
    }
    if (resuming && left <= 0) console.log('[resume] every frame was already rendered');
    else if (ranges.length === 1) {
      // Blender's lines as they come: its [model-trip] lines, and its samples as [progress] frame f/F sample s/S
      // (what the app's status bar shows while one frame renders)
      const { spawn } = await import('node:child_process');
      await new Promise<void>((ok, bad) => {
        const p = spawn(BLENDER, resuming ? [...base, '--start', String(ranges[0][0]), '--end', String(ranges[0][1])] : base, { stdio: ['ignore', 'pipe', 'pipe'] }); blenders.add(p); p.on('close', () => blenders.delete(p));
        let log = '', part = '';
        p.stdout.on('data', d => {
          log += d; const lines = (part + d).split('\n'); part = lines.pop() ?? '';
          for (const l of lines) {
            if (l.startsWith('[model-trip]')) console.log(l);
            const g = /^\[progress\] frame (\d+) sample (\d+)\/(\d+)/.exec(l);   // from blender_take's render_stats hook
            if (g) console.log(`[progress] frame ${g[1]}/${times.length} sample ${g[2]}/${g[3]}`);
          }
        });
        p.stderr.on('data', d => { log += d; });
        p.on('close', code => code === 0 ? ok() : bad(new Error(`Blender failed: ${log.split('\n').filter(l => !l.startsWith('[progress]')).join('\n').slice(-2000)}`)));
      });
    } else {
      const { spawn } = await import('node:child_process');
      // each Blender's frames done (the frame it is on, less its first), summed into one [progress] line as they come
      const done = new Array<number>(ranges.length).fill(0);
      await Promise.all(ranges.map(([s, e], j) => new Promise<void>((ok, bad) => {
        const p = spawn(BLENDER, [...base, '--start', String(s), '--end', String(e)], { stdio: ['ignore', 'pipe', 'pipe'] }); blenders.add(p); p.on('close', () => blenders.delete(p));
        let log = '', part = '';
        p.stdout.on('data', d => {
          log += d; if (log.length > 1e6) log = log.slice(-2e5);
          const lines = (part + d).split('\n'); part = lines.pop() ?? '';
          for (const l of lines) {
            const g = /^\[progress\] frame (\d+) sample (\d+)\/(\d+)/.exec(l);
            if (g) { done[j] = Number(g[1]) - s; console.log(`[progress] frame ${kept + done.reduce((a, b) => a + b, 0) + 1}/${times.length} sample ${g[2]}/${g[3]}`); }
          }
        });
        p.stderr.on('data', d => { log += d; });
        p.on('close', code => { if (code === 0) { console.log(log.split('\n').filter(l => l.startsWith('[model-trip]') && l.includes('rendered')).map(l => `${l} (job ${j + 1}: ${s}–${e})`).join('\n')); ok(); } else bad(new Error(`Blender job ${j + 1} failed: ${log.slice(-1500)}`)); });
      })));
    }
    await stream.finish();
    console.log(`${engine}: ${times.length} frames in ${((Date.now() - t1) / 1000).toFixed(0)} s → ${path.relative(ROOT, dir)}/${engine}.mp4`);
  }
  if (engines.length > 1) {
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'eevee.mp4'), '-i', path.join(dir, 'cycles.mp4'), '-filter_complex', '[0][1]hstack', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(dir, 'eevee-vs-cycles.mp4')]);
    console.log(`→ ${path.relative(ROOT, dir)}/eevee-vs-cycles.mp4 (EEVEE left, Cycles right)`);
  }
}
if (webgl) {
  const api = process.env.API ?? 'http://127.0.0.1:5845';
  await rm(path.join(dir, 'webgl'), { recursive: true, force: true }); await mkdir(path.join(dir, 'webgl'));
  // (the frames route draws at most 12 a request; each frame is numbered by its own time, so none is misplaced)
  const index = new Map(times.map((t, i) => [t.toFixed(3), i + 1]));
  for (let i = 0; i < times.length; i += 12) {
    const r = await fetch(`${api}/api/storyboards/${board}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: times.slice(i, i + 12), width: 1600 }) });
    const body = await r.json() as { frames: { t: number; jpeg?: string; error?: string }[] };
    for (const f of body.frames) { const n = index.get(f.t.toFixed(3)); if (f.jpeg && n) await writeFile(path.join(dir, 'webgl', `${String(n).padStart(4, '0')}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); }
  }
  const got = (await import('node:fs')).readdirSync(path.join(dir, 'webgl')).length;
  if (got !== times.length) throw new Error(`WebGL drew ${got} of ${times.length} frames.`);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'webgl', '%04d.jpg'), '-vf', `scale=${width}:-2`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', path.join(dir, 'webgl.mp4')]);
  if (existsSync(path.join(dir, 'cycles.mp4'))) run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'webgl.mp4'), '-i', path.join(dir, 'cycles.mp4'), '-filter_complex', `[0]scale=${width}:-2[a];[1]scale=${width}:-2[b];[a][b]vstack`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(dir, 'webgl-vs-cycles.mp4')]);
  console.log(`WebGL: → ${path.relative(ROOT, dir)}/webgl.mp4${existsSync(path.join(dir, 'cycles.mp4')) ? ' and webgl-vs-cycles.mp4 (WebGL above, Cycles below)' : ''}`);
}
process.exit(0);
