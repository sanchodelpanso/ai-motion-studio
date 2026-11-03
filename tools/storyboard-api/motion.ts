// The motion graph (docs/motion-graph-plan.md): a board's scenes as graphs of nodes, for the Motion graph workspace.
import { readBody, reply, type Routes } from '../http.ts';
import { componentRunning, writeComponent } from '../motion/component-agent.ts';
import { sequenceRunning, writeSequence } from '../motion/sequence-agent.ts';
import { shareTypes } from '../motion/share.ts';
import { componentsJobStatus, startComponentsJob } from '../motion/components-job.ts';
import { isWord } from '../../src/mg/time.ts';
import { applyOps, refused, type Op } from '../../src/mg/ops.ts';
import { componentsOf, logOps, motionPlay, motionSource, motionView, readMotion, sceneView, writeMotion } from '../motion/store.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { readApproach } from '../approaches.ts';
import { listLibraryLooks } from '../look-library-store.ts';
import { listLooks3d } from '../motion/looks3d.ts';
import type { MotionDoc } from '../../src/mg/types.ts';

/**
 *   POST  /api/storyboards/<name>/approach                {approach}: how the board is shown (library/approaches), until its
 *                                                         first take is written; 409 once it has one
 *   GET   /api/storyboards/<name>/motion                  the board's graphs: components, and each scene's nodes and
 *                                                         clips solved on its voice, with its problems (MotionView)
 *   GET   /api/storyboards/<name>/motion/<scene>/source   the look's components compiled for that scene, to draw it in full
 *   GET   /api/storyboards/<name>/motion/<key>/summary    a take's graph in short, for the chat: its nodes (what each is, where,
 *                                                         whether its type has code), its clips with their windows and words,
 *                                                         and its problems
 *   POST  /api/storyboards/<name>/motion/write            {scene, fresh?, take?, engine?, model?}: the sequence agent writes
 *                                                         the scene as a new take, and answers when it is saved; GET says
 *                                                         which scene it is writing, if any
 *   POST  /api/storyboards/<name>/motion/component        {type, key?}: the component job writes a type's code in the look
 *                                                         (key: the take whose own type it is), checked on its specimen
 *                                                         sheet; answers when it is saved. GET says which type it is writing
 *   POST  /api/storyboards/<name>/motion/components       {key, engine?, model?, effort?}: the code of every type the take
 *                                                         places that has none, written one after another in the background
 *                                                         (each about a minute); GET says which it is on, and how the last ended
 *   POST  /api/storyboards/<name>/motion/ops              {key, ops}: ops on a scene's graph, by hand (src/mg/ops.ts),
 *                                                         checked as a batch and logged; answers the scene solved again
 *                                                         and the ops that undo them, or 422 with where it is refused
 *   GET   /api/storyboards/<name>/motion/play             the takes chosen to play in the video, solved and with their
 *                                                         components' code, for every player (src/mg/playback.ts)
 *   POST  /api/storyboards/<name>/motion/play             {scene, key}: that take plays the scene in the video; key null:
 *                                                         the scene plays its drawing again
 *   POST  /api/storyboards/<name>/motion/share            {key, types?}: a take's own types made the board's, with their
 *                                                         code and sheets; says which stayed the take's and why
 *   GET   /api/storyboards/<name>/motion/look             the look its graphs are made in (null: the board is not a motion
 *                                                         graph yet), whether it can still change (no take written), and
 *                                                         the looks it can be made in: the board's own 2D looks, the
 *                                                         library's drawn 2D looks, and the library's 3D looks
 *   POST  /api/storyboards/<name>/motion/look             {look}: the board made a motion graph in that look ("<board look
 *                                                         id>", {library, version}, or {library, dim: "3d"}), or its look
 *                                                         changed while it has no take; 409 once it has one. {look3d}: the
 *                                                         3D world a board that mixes 2D and 3D makes its 3D scenes in
 *                                                         ({library}, or null), until one is written
 */
/** Ops on one board's graph one batch at a time, so two drags never read the same graph. */
const queues = new Map<string, Promise<unknown>>();
const inTurn = <T>(board: string, job: () => Promise<T>): Promise<T> => {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => {}).then(job);
  queues.set(board, next);
  return next;
};

export const motionRoutes: Routes = async (req, res, url) => {
  const apr = /^\/api\/storyboards\/([^/]+)\/approach$/.exec(url);
  if (apr) {
    // how the board is shown (MG-20): changeable until the first take is written in it
    const board = decodeURIComponent(apr[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { approach?: unknown };
    const approach = typeof body.approach === 'string' ? await readApproach(body.approach).catch(() => null) : null;
    if (!approach) return reply(res, 400, { error: '{approach}: an approach of the library (GET /api/storyboards-new/approaches lists them).' });
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (motion && Object.keys(motion.sequences).length) return reply(res, 409, { error: 'Its takes are written in the approach it has: a new approach is a new storyboard, or a new take of each scene.' });
      const { doc } = await updateStoryboard(board, d => { if (!d) throw Object.assign(new Error(`No storyboard "${board}".`), { status: 404 }); return { ...d, approach: approach.id }; });
      return reply(res, 200, { approach: approach.id, doc });
    });
  }
  const lk = /^\/api\/storyboards\/([^/]+)\/motion\/look$/.exec(url);
  if (lk) {
    const board = decodeURIComponent(lk[1]), doc = await readStoryboard(board);
    if (req.method === 'GET') {
      const motion = await readMotion(board), lib = await listLibraryLooks();
      return reply(res, 200, {
        look: motion?.look ?? null, look3d: motion?.look3d ?? null, open: !motion || !Object.keys(motion.sequences).length,
        board: (doc.looks2d ?? []).filter(l => l.style).map(l => ({ look: l.id, name: l.name })),
        library: lib.filter(l => l.drawnAt).map(l => ({ look: { library: l.id, version: l.version }, name: `${l.name} ${l.version}` })),
        worlds: (await listLooks3d()).map(l => ({ look: { library: l.id, version: 'v1', dim: '3d' }, name: l.name, notes: l.notes })),
      });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { look?: unknown; look3d?: unknown };
    // the 3D world the 3D scenes of a board that mixes 2D and 3D are made in, beside its 2D look
    if (body.look3d !== undefined && body.look === undefined) {
      const w = body.look3d as { library?: unknown } | null;
      if (w !== null && !(w && typeof w.library === 'string' && (await listLooks3d()).some(x => x.id === w.library))) return reply(res, 400, { error: '{look3d}: a 3D look {library} (GET lists them), or null.' });
      return inTurn(board, async () => {
        const motion = await readMotion(board);
        if (!motion) return reply(res, 409, { error: 'Pick the board\'s look first.' });
        if (Object.values(motion.sequences).some(q => q.dim === '3d')) return reply(res, 409, { error: 'Its 3D scenes are written in the world they have.' });
        if (w === null) delete motion.look3d; else motion.look3d = { library: w.library as string, version: 'v1', dim: '3d' };
        await writeMotion(board, motion);
        return reply(res, 200, { look: motion.look, look3d: motion.look3d ?? null });
      });
    }
    const l = body.look as MotionDoc['look'] | undefined;
    const ok = typeof l === 'string' ? !!doc.looks2d?.some(x => x.id === l && x.style)
      : !!l && typeof l === 'object' && typeof l.library === 'string' && (l.dim === '3d' ? (await listLooks3d()).some(x => x.id === l.library) : typeof l.version === 'string' && (await listLibraryLooks()).some(x => x.id === l.library));
    if (!ok) return reply(res, 400, { error: '{look}: one of the board\'s drawn 2D looks by id, a library look {library, version}, or a 3D look {library, dim: "3d"} (GET lists them).' });
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (motion && Object.keys(motion.sequences).length) return reply(res, 409, { error: 'Its graphs are written in the look it has: a new look is a new storyboard.' });
      const look = typeof l === 'string' ? l : l!.dim === '3d' ? { library: l!.library, version: l!.version || 'v1', dim: '3d' as const } : { library: l!.library, version: l!.version };
      await writeMotion(board, { ...(motion ?? { version: 1, components: {}, sequences: {} }), look } as MotionDoc);
      return reply(res, 200, { look });
    });
  }
  const pl = /^\/api\/storyboards\/([^/]+)\/motion\/play$/.exec(url);
  if (pl) {
    const board = decodeURIComponent(pl[1]);
    // (asked for by anything the video's drawing draws, a look's preview of a stand-in board too: none chosen there)
    if (req.method === 'GET') {
      // a board planned as a graph plays its drafts before it has a motion graph; a stand-in board has neither
      const doc = await readStoryboard(board).catch(() => null);
      return reply(res, 200, doc && (doc.plan === 'graph' || await readMotion(board)) ? await motionPlay(doc) : { scenes: [], left: [] });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; key?: unknown };
    if (typeof body.scene !== 'string' || !(typeof body.key === 'string' || body.key === null)) return reply(res, 400, { error: '{scene, key}: the scene, and the take it plays (null: its drawing).' });
    const { scene, key } = body as { scene: string; key: string | null };
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (!motion) return reply(res, 404, { error: 'This storyboard has no motion graph.' });
      if (key !== null && motion.sequences[key]?.scene !== scene) return reply(res, 400, { error: `"${key}" is not a take of ${scene}.` });
      const play = { ...motion.play };
      if (key === null) delete play[scene]; else play[scene] = key;
      motion.play = play;
      if (!Object.keys(play).length) delete motion.play;
      await writeMotion(board, motion);
      return reply(res, 200, { play });
    });
  }
  const o = /^\/api\/storyboards\/([^/]+)\/motion\/ops$/.exec(url);
  if (o) {
    const board = decodeURIComponent(o[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; ops?: unknown };
    if (typeof body.key !== 'string' || !Array.isArray(body.ops)) return reply(res, 400, { error: '{key, ops}: the sequence and its ops.' });
    const { key } = body, ops = body.ops as Op[];
    return inTurn(board, async () => {
      const doc = await readStoryboard(board), motion = await readMotion(board), seq = motion?.sequences[key];
      if (!motion || !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
      const { defs, codes } = await componentsOf(board, motion), r = applyOps(seq, ops, { by: 'hand', defs });
      if (refused(r)) return reply(res, 422, r);
      motion.sequences[key] = r.seq;
      await writeMotion(board, motion);
      await logOps(board, { key, by: 'hand', ops, inverse: r.inverse });
      return reply(res, 200, { view: sceneView(doc, motion, key, defs, codes), inverse: r.inverse });
    });
  }
  const w = /^\/api\/storyboards\/([^/]+)\/motion\/write$/.exec(url);
  if (w) {
    const board = decodeURIComponent(w[1]);
    if (req.method === 'GET') return reply(res, 200, { running: sequenceRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; fresh?: unknown; take?: unknown; engine?: unknown; model?: unknown; effort?: unknown };
    if (typeof body.scene !== 'string') return reply(res, 400, { error: '{scene}: the id of the scene to write.' });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    return reply(res, 200, await writeSequence({ board, scene: body.scene, fresh: body.fresh === true, take: str(body.take), engine: str(body.engine), model: str(body.model), effort: str(body.effort) }));
  }
  const k = /^\/api\/storyboards\/([^/]+)\/motion\/component$/.exec(url);
  if (k) {
    const board = decodeURIComponent(k[1]);
    if (req.method === 'GET') return reply(res, 200, { running: componentRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { type?: unknown; key?: unknown };
    if (typeof body.type !== 'string') return reply(res, 400, { error: '{type, key?}: the component type to write.' });
    return reply(res, 200, await writeComponent({ board, type: body.type, key: typeof body.key === 'string' && body.key ? body.key : undefined }));
  }
  const cj = /^\/api\/storyboards\/([^/]+)\/motion\/components$/.exec(url);
  if (cj) {
    const board = decodeURIComponent(cj[1]);
    if (req.method === 'GET') return reply(res, 200, componentsJobStatus(board));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; engine?: unknown; model?: unknown; effort?: unknown };
    if (typeof body.key !== 'string') return reply(res, 400, { error: '{key}: the take ("<scene>@<take>") whose types to write.' });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    return reply(res, 200, await startComponentsJob(board, body.key, { engine: str(body.engine), model: str(body.model), effort: str(body.effort) }));
  }
  const sm = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/summary$/.exec(url);
  if (sm) {
    if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
    const view = await motionView(await readStoryboard(decodeURIComponent(sm[1]))), key = decodeURIComponent(sm[2]), sv = view.scenes.find(x => x.key === key);
    if (!sv) return reply(res, 404, { error: `No motion graph "${key}". Takes: ${view.scenes.map(x => x.key).join(', ')}.` });
    const solved = new Map(sv.solved), cut = (t: string, n: number) => t.length > n ? `${t.slice(0, n - 1)}…` : t;
    return reply(res, 200, {
      key, scene: sv.scene, title: sv.title, seconds: sv.duration, look: view.look, playsInTheVideo: view.play?.[sv.scene] === key,
      problems: sv.problems.map(p => `${p.level} · ${p.where}: ${p.message}`),
      nodes: sv.seq.instances.map(n => ({ id: n.id, type: n.type, ...(n.parent && { in: n.parent }), at: [n.at.x, n.at.y], about: cut(n.about, 220), code: n.type === 'camera' || n.type === 'group' || sv.coded.includes(n.type) })),
      clips: sv.seq.clips.map(c => ({ id: c.id, node: c.target, does: c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} → ${c.to ?? 1}` : c.verb, plays: solved.get(c.id), ...(isWord(c.start) && { on: c.start.said }), ...(c.moment && { moment: c.moment }), ...(c.by === 'hand' && { byHand: true }) })),
      types: [...new Set(sv.seq.instances.map(n => n.type))].filter(t => t !== 'camera' && t !== 'group').map(t => ({ type: t, code: sv.coded.includes(t), about: cut(view.defs[t]?.about ?? sv.seq.components?.[t]?.about ?? '', 160) })),
      ...(sv.seq.transition && { transition: sv.seq.transition }),
    });
  }
  const s = /^\/api\/storyboards\/([^/]+)\/motion\/share$/.exec(url);
  if (s) {
    const board = decodeURIComponent(s[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (componentRunning(board)) return reply(res, 409, { error: `The component job is writing ${componentRunning(board)}: share types once it is done.` });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; types?: unknown };
    if (typeof body.key !== 'string') return reply(res, 400, { error: '{key, types?}: the take whose types become the board\'s.' });
    const types = Array.isArray(body.types) ? body.types.filter((t): t is string => typeof t === 'string') : undefined;
    return reply(res, 200, await shareTypes(board, body.key, types));
  }
  const m = /^\/api\/storyboards\/([^/]+)\/motion(?:\/([^/]+)\/source)?$/.exec(url);
  if (!m) return false;
  if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
  const doc = await readStoryboard(decodeURIComponent(m[1]));
  return reply(res, 200, m[2] ? await motionSource(doc, decodeURIComponent(m[2])) : await motionView(doc));
};
