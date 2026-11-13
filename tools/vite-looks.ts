// The look library's API, for looks.html:
//   GET  /api/library/looks                     every look, newest first
//   POST /api/library/looks                     {name, notes, refs}: a new look, its v1 a draft
//                                                {mix: [{look, version}], engine, model, effort?, ask?}: one mixed from others
//                                                {deck: {filename, pictures, text?}, engine, model, effort?}: one read
//                                                from a presentation: a few of its pictures (storyboards/sources/…)
//                                                kept as its own, its first applications taken from its words (text)
//                                                {board: {id, prefs?, assets?}, engine, model, effort?, reasoning?}: one written
//                                                for a storyboard from its plan, steered by the creator's words on its colours
//                                                and style (prefs) and copying the pictures of its assets named (assets, its
//                                                sketches: kept as the look's reference pictures) and of its scenes' stills
//                                                (stills: [scene ids]); its first applications taken from the video's scenes
//   GET  /api/library/looks/<id>                the look with every version
//   POST /api/library/looks/<id>/rename         {name}
//   POST /api/library/looks/<id>/delete
//   POST /api/library/looks/<id>/edit           {version, notes?, refs?, applications?}: change a draft in place
//   POST /api/library/looks/<id>/refs           {version, board, assets}: pictures of a storyboard's assets (its sketches) added to a
//                                                draft's reference pictures, which drawing it copies
//   POST /api/library/looks/<id>/branch         {from}: a new draft made from a version
//   POST /api/library/looks/<id>/current        {version}: the version boards take
//   POST /api/library/looks/<id>/version-delete {version}
//   POST /api/library/looks/<id>/propose        {version, engine, model, effort?, ask?, keep?, topics?, domain?, deck?, board?}: plan
//                                                the showcase; deck {filename, text, slides?, topic?, pictures?}: every
//                                                application a moment of that presentation; its pictures (the deck's
//                                                own, or refs/ copies a version kept) are read and kept with it;
//                                                board (a storyboard's id): every application a moment of its scenes
//   POST /api/library/looks/<id>/add            {version, engine, model, effort?, domain, perspective?, ask?, app?,
//                                                suggest?}: one more application (app: as given); on a drawn version,
//                                                in the next version, then drawn; suggest: only planned, handed back
//                                                as the run's last.suggestion
//   POST /api/library/looks/<id>/sketch         {version, engine, model, effort?, feedback?, notes?}: draw a draft,
//                                                or make the next version of a drawn one with this feedback;
//                                                styleOnly: true draws a draft's style alone, none of its applications
//   POST /api/library/looks/<id>/style          {version, code}: a version's style written by hand (its helpers,
//                                                P, LOOK), checked to run; its drawn applications must still run on it
//   POST /api/library/looks/<id>/palettes       {version, engine, model, effort?, ask?}: propose other palettes for a drawn
//                                                version, kept on it (palettes, newest first) for the page to preview
//   POST /api/library/looks/<id>/palette-keep   {version, palette: {name, mood?, colors}}: the next version with its
//                                                drawing recoloured in that palette, nothing drawn again
//   GET  /api/library/looks/<id>/status         the run going now, and the last one
//   POST /api/library/looks/<id>/cancel
//   POST /api/library/looks/<id>/build3d        {version, engine, model, effort?, blocking, loops, layer?, ask?, notes?,
//                                                renderOnly?, only?}: the showcase in 3D (a shot job: its progress is
//                                                /api/shots/status); on a version built in 3D, the next version
//   POST /api/library/looks/<id>/apply          {version, board}: make a version a storyboard's look
//   POST /api/library/export/start             {width, height, fps, look?, version?}: export the 2D library as a page
//                                                to share; with look, that version's clips only, as a grid with no words
//   POST /api/library/export/<id>/clip?name=   an application's frames (H.264, Annex B) → clips/<look>--<app>.webp
//   POST /api/library/export/<id>/finish       the index.html beside them
//   GET  /api/library/export/file/<id>/<path>  a file of an export
// sketch and build3d take rebuild: true for a new version made from one, its 2D or 3D made from nothing; the version it
// was made from keeps its own, as every run leaves what was made before it.
import type { Plugin } from 'vite';
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { listRefs } from './look-refs.ts';
import { normalizePalettes, paletteColors } from '../src/looks/recolor.ts';
import { MAX_FEEDBACK, MAX_LOOK_NOTES, MAX_LOOK_PREFS, MAX_LOOK_REFS, MAX_LOOPS, MIX_LOOKS, isDraft, normalizeApplications, normalizeDeck, type LibraryLook, type LookRunRequest } from '../src/looks/library.ts';
import { MAX_SEQUENCE_FRAMES, MAX_SEQUENCE_FRAME_CHARS, type ShotEngine } from '../src/storyboard/api.ts';
import type { RestyleLayer } from '../src/storyboard/types.ts';
import { cutSession, sequenceSource, srcHasWorld } from './blender-shot-store.ts';
import { runningShotJob, startShowcaseJob } from './shot-job.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { cancelLookJob, createBoardLook, createDeckLook, refsFromAssets, refsFromStills, styleByHand, lookActivity, lookBusy, lookJobStatus, startAdd, startBoardLook, startDeckLook, startMix, startPropose, startSketch, startTeach, startPalettes, keepPalette } from './look-library-job.ts';
import { branchVersion, createLibraryLook, deleteLibraryLook, listLibraryLooks, readLibraryLook, showcaseSource, updateLibraryLook, versionOf } from './look-library-store.ts';
import { fail, readBody, reply, sameOrigin } from './http.ts';
import { addClip, exportFile, finishExport, startExport } from './look-library-export.ts';
import { serveFile } from './serve-file.ts';
import { webglBusy, webglBusyUnder } from './webgl-job.ts';
import { deleteRenders } from './webgl-store.ts';

const ENGINES = ['claude', 'codex', 'gemini', 'ollama'];
const PICTURE = /^data:image\/(png|jpeg);base64,/;
const LAYERS: RestyleLayer[] = ['surface', 'form', 'motion'];
/** The look's layers a storyboard's sequence starts from, when it takes a look built in 3D. */
const SEEDED = ['surface.py', 'form.py', 'motion.py', 'lib.py'];
const REF = /^refs\/[\w.-]{1,200}\.(png|jpe?g|webp)$/i;

const text = (v: unknown, max: number, what: string) => {
  if (typeof v !== 'string') throw fail(400, `${what} must be text.`);
  return v.slice(0, max);
};
const refsOf = (v: unknown) => {
  if (!Array.isArray(v) || !v.every(r => typeof r === 'string' && REF.test(r))) throw fail(400, 'refs must be pictures under refs/.');
  return v.slice(0, MAX_LOOK_REFS) as string[];
};
const runOf = (b: Record<string, unknown>): LookRunRequest => {
  if (!ENGINES.includes(b.engine as string)) throw fail(400, 'Choose an engine: claude, codex, gemini or ollama.');
  if (typeof b.model !== 'string' || !b.model) throw fail(400, 'Choose a model.');
  if (b.reasoning !== undefined && b.reasoning !== 'compact') throw fail(400, 'Reasoning must be compact when provided.');
  return {
    engine: b.engine as string, model: b.model, ...(typeof b.effort === 'string' && { effort: b.effort }),
    ...(b.reasoning === 'compact' && { reasoning: 'compact' as const }),
  };
};
/** The look as served: each version with the applications a 3D session was cut off part way through. */
async function withCut(look: LibraryLook): Promise<LibraryLook> {
  return {
    ...look, versions: await Promise.all(look.versions.map(async v => {
      const cut = await cutSession(showcaseSource(look.id, v.id));
      const ids = cut?.kind === 'shot' ? (cut.indices ?? []).flatMap(i => v.applications[i] ? [v.applications[i].id] : []) : [];
      return ids.length ? { ...v, cut: ids } : v;
    })),
  };
}
/** A storyboard a look is written or proposed from, or a 404. */
const boardOf = (id: string) => readStoryboard(id).catch(e => {
  throw (e as NodeJS.ErrnoException).code === 'ENOENT' ? fail(404, `No storyboard "${id}".`) : e;
});
/** A look being worked on is not changed under its run. */
const idle = (id: string) => { if (lookBusy(id)) throw fail(409, 'A run is working on this look. Wait for it or stop it.'); };

export function looksApi(): Plugin {
  return {
    name: 'cs-motion-looks',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (url.startsWith('/api/library/export/')) {
          try {
            const file = /^\/api\/library\/export\/file\/([^/]+)\/(.+)$/.exec(url);
            if (file && (req.method === 'GET' || req.method === 'HEAD')) {
              const f = exportFile(file[1], decodeURIComponent(file[2]));
              return f ? await serveFile(req, res, f.file, f.type) : reply(res, 404, { error: 'No such file.' });
            }
            if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
            if (req.method !== 'POST') return reply(res, 405, { error: 'POST only.' });
            if (url === '/api/library/export/start') return reply(res, 200, await startExport(JSON.parse(await readBody(req))));
            const m = /^\/api\/library\/export\/([^/]+)\/(clip|finish)$/.exec(url);
            if (!m) return reply(res, 404, { error: 'No such export route.' });
            if (m[2] === 'finish') return reply(res, 200, await finishExport(m[1]));
            const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
            return reply(res, 200, await addClip(m[1], name, req));
          } catch (e) {
            const err = e as Error & { status?: number };
            return reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
          }
        }
        if (url === '/api/library/refs' && req.method === 'GET') return reply(res, 200, await listRefs());
        if (url === '/api/library/jobs' && req.method === 'GET') return reply(res, 200, lookActivity(new Map((await listLibraryLooks()).map(l => [l.id, l.name]))));
        if (!url.startsWith('/api/library/looks')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/library/looks') {
            if (req.method === 'GET') return reply(res, 200, await listLibraryLooks());
            if (req.method === 'POST') {
              const b = JSON.parse(await readBody(req)) as Record<string, unknown>;
              // A mix: made now with the parents' names, its words and parts written by a run on it.
              if (Array.isArray(b.mix)) {
                const run = runOf(b);
                if (b.mix.length < MIX_LOOKS.min || b.mix.length > MIX_LOOKS.max) throw fail(400, `Pick ${MIX_LOOKS.min} or ${MIX_LOOKS.max} looks to mix.`);
                const parents = await Promise.all(b.mix.map(async (m: { look?: unknown; version?: unknown }) => {
                  const look = await readLibraryLook(String(m?.look));
                  return { look, version: versionOf(look, String(m?.version)) };
                }));
                if (new Set(parents.map(p => p.look.id)).size < parents.length) throw fail(400, 'Pick each look once.');
                const names = parents.map(p => p.look.name).join(' × ');
                const look = await createLibraryLook(names.slice(0, 80), `Mix: ${names}.`, []);
                const ask = typeof b.ask === 'string' ? b.ask.slice(0, MAX_FEEDBACK).trim() : '';
                return reply(res, 202, { look, job: startMix({ ...run, look, parents, ...(ask && { ask }) }) });
              }
              // From a presentation: made now with a few of the deck's pictures as its own, its words and parts written by a run reading them.
              if (b.deck !== undefined) {
                const run = runOf(b), deck = normalizeDeck(b.deck);
                const look = deck?.pictures?.length ? await createDeckLook(deck) : null;
                if (!look) throw fail(400, 'None of the presentation\'s pictures can be read. Attach the presentation again.');
                return reply(res, 202, { look, job: startDeckLook({ ...run, look }) });
              }
              // For a storyboard: made now with the video it is for and what the creator asked of its colours and
              // style, its words, parts and first applications written by a run reading the storyboard's plan.
              if (b.board !== undefined) {
                const run = runOf(b), from = (b.board ?? {}) as Record<string, unknown>;
                if (typeof from.id !== 'string' || !from.id) throw fail(400, 'Choose the storyboard to make the look for.');
                const doc = await boardOf(from.id);
                const prefs = typeof from.prefs === 'string' ? from.prefs.slice(0, MAX_LOOK_PREFS).trim() : '';
                if (from.assets !== undefined && !(Array.isArray(from.assets) && from.assets.every(a => typeof a === 'string'))) throw fail(400, 'board.assets is a list of the storyboard\'s asset ids.');
                if (from.stills !== undefined && !(Array.isArray(from.stills) && from.stills.every(a => typeof a === 'string'))) throw fail(400, 'board.stills is a list of the storyboard\'s scene ids.');
                const refs = [...await refsFromAssets(doc, (from.assets as string[] | undefined) ?? []), ...await refsFromStills(doc, (from.stills as string[] | undefined) ?? [])].slice(0, MAX_LOOK_REFS);
                const look = await createBoardLook(doc, prefs, refs);
                return reply(res, 202, { look, job: startBoardLook({ ...run, look, doc }) });
              }
              const name = text(b.name, 80, 'name').trim();
              if (!name) throw fail(400, 'Give the look a name.');
              return reply(res, 200, await createLibraryLook(name, text(b.notes ?? '', MAX_LOOK_NOTES, 'notes'), refsOf(b.refs ?? [])));
            }
          }
          const m = /^\/api\/library\/looks\/([^/]+)(?:\/([a-z0-9-]+))?$/.exec(url);
          if (!m) return reply(res, 404, { error: 'No such look route.' });
          const id = decodeURIComponent(m[1]), action = m[2] ?? '';
          if (req.method === 'GET') {
            if (!action) return reply(res, 200, await withCut(await readLibraryLook(id)));
            if (action === 'status') return reply(res, 200, lookJobStatus(id));
            return reply(res, 404, { error: 'No such look route.' });
          }
          if (req.method !== 'POST') return reply(res, 405, { error: 'POST only.' });
          const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;

          if (action === 'cancel') return reply(res, 200, { ok: await cancelLookJob(id) });
          if (action === 'delete') {
            idle(id);
            if (webglBusyUnder({ look: id })) throw fail(409, 'A WebGL rerender is running on this look. Wait for it or stop it.');
            await readLibraryLook(id); await deleteLibraryLook(id); return reply(res, 200, { ok: true });
          }
          if (action === 'rename') {
            const name = text(b.name, 80, 'name').trim();
            if (!name) throw fail(400, 'Give the look a name.');
            return reply(res, 200, await updateLibraryLook(id, l => ({ ...l, name })));
          }
          // Pictures of a storyboard's assets (its sketches) added to a draft's reference pictures, for its drawing to copy.
          if (action === 'refs') {
            idle(id);
            if (typeof b.board !== 'string' || !Array.isArray(b.assets) || !b.assets.length || !b.assets.every(a => typeof a === 'string')) throw fail(400, 'Refs from assets are {version, board, assets: [asset ids]}.');
            const look = await readLibraryLook(id), v = versionOf(look, String(b.version));
            if (!isDraft(v)) throw fail(409, `${v.id} is drawn and kept as it is: make a new version from it to change its pictures.`);
            const added = await refsFromAssets(await boardOf(b.board), b.assets as string[]);
            if (!added.length) throw fail(400, 'None of those assets has a PNG, JPEG or WebP picture.');
            return reply(res, 200, await updateLibraryLook(id, l => ({ ...l, versions: l.versions.map(x => x.id === v.id ? { ...x, refs: [...new Set([...x.refs, ...added])].slice(-MAX_LOOK_REFS) } : x) })));
          }
          if (action === 'edit') {
            idle(id);
            return reply(res, 200, await updateLibraryLook(id, l => {
              const v = versionOf(l, String(b.version));
              if (!isDraft(v)) throw fail(409, `${v.id} is drawn and kept as it is: make a new version from it to change it.`);
              const next = {
                ...v,
                ...(b.notes !== undefined && { notes: text(b.notes, MAX_LOOK_NOTES, 'notes') }),
                ...(b.refs !== undefined && { refs: refsOf(b.refs) }),
                ...(b.applications !== undefined && { applications: normalizeApplications(b.applications) }),
              };
              return { ...l, versions: l.versions.map(x => x.id === v.id ? next : x) };
            }));
          }
          if (action === 'branch') {
            idle(id);
            return reply(res, 200, await updateLibraryLook(id, l => branchVersion(l, versionOf(l, String(b.from))).look));
          }
          if (action === 'current') {
            return reply(res, 200, await updateLibraryLook(id, l => ({ ...l, current: versionOf(l, String(b.version)).id })));
          }
          if (action === 'version-delete') {
            idle(id);
            const version = String(b.version);
            if (webglBusy({ kind: 'library', look: id, version })) throw fail(409, 'A WebGL rerender is running on this version. Wait for it or stop it.');
            const look = await updateLibraryLook(id, l => {
              const v = versionOf(l, version);
              if (l.versions.length === 1) throw fail(409, 'A look keeps at least one version: delete the look instead.');
              return { ...l, versions: l.versions.filter(x => x !== v), ...(l.current === v.id && { current: undefined }) };
            });
            await deleteRenders({ kind: 'library', look: id, version });
            return reply(res, 200, look);
          }
          if (action === 'propose') {
            const run = runOf(b), look = await readLibraryLook(id);
            const keep = Array.isArray(b.keep) ? b.keep.filter((k): k is string => typeof k === 'string') : [];
            const domain = typeof b.domain === 'string' ? b.domain.slice(0, 120).trim() : '', deck = b.deck === undefined ? null : normalizeDeck(b.deck);
            if (b.deck !== undefined && !deck) throw fail(400, 'The presentation has no words or pictures to take the applications from.');
            if (b.board !== undefined && (typeof b.board !== 'string' || !b.board)) throw fail(400, 'Choose the storyboard to take the applications from.');
            if (deck && b.board !== undefined) throw fail(400, 'Take the applications from a presentation or a storyboard, not both.');
            const board = typeof b.board === 'string' ? await boardOf(b.board) : null;
            return reply(res, 202, startPropose({ ...run, look, version: String(b.version), ...(typeof b.ask === 'string' && { ask: b.ask.slice(0, MAX_FEEDBACK) }), keep, topics: b.topics === true, ...(domain && { domain }), ...(deck && { deck }), ...(board && { board }) }));
          }
          if (action === 'add') {
            const run = runOf(b), domain = text(b.domain, 120, 'domain').trim();
            if (!domain) throw fail(400, 'Choose the domain it comes from.');
            idle(id);
            let look = await readLibraryLook(id), version = versionOf(look, String(b.version)).id;
            const perspective = typeof b.perspective === 'string' ? b.perspective.slice(0, 60).trim() : '';
            const ask = typeof b.ask === 'string' ? b.ask.slice(0, MAX_FEEDBACK).trim() : '';
            const suggest = b.suggest === true, [app] = b.app !== undefined ? normalizeApplications([b.app]) : [];
            if (b.app !== undefined && !app) throw fail(400, 'The application needs a title and a brief.');
            // A drawn version is kept as it is: the application goes into the next version, its drawing kept.
            const v = versionOf(look, version), branched = !suggest && !isDraft(v);
            if (branched) {
              look = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, version), { keepSketch: true }).look);
              version = look.versions[0].id;
            }
            return reply(res, 202, startAdd({ ...run, look, version, domain, ...(perspective && { perspective }), ...(ask && { ask }), ...(app && { app }), suggest, branched }));
          }
          if (action === 'sketch') {
            const run = runOf(b);
            let look = await readLibraryLook(id), version = String(b.version);
            const v = versionOf(look, version);
            const feedback = typeof b.feedback === 'string' ? b.feedback.slice(0, MAX_FEEDBACK) : '';
            const notes = b.notes && typeof b.notes === 'object' ? Object.fromEntries(Object.entries(b.notes as Record<string, unknown>)
              .filter(([, t]) => typeof t === 'string' && t.trim()).map(([k, t]) => [k, (t as string).slice(0, 600)])) : {};
            // Redrawing from scratch: a new version made from this one, drawn from nothing with the engine asked for.
            // This one keeps its drawing: nothing is replaced, so the two compare.
            if (b.rebuild === true && v.sketch) {
              idle(id);
              look = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, version)).look);
              return reply(res, 202, startSketch({ ...run, look, version: look.versions[0].id, fresh: true }));
            }
            // Redrawing on its style: a new version with this one's style kept as it is (a taught recipe too), every
            // application drawn anew with the engine asked for. This one keeps its drawing, so the two compare.
            if (b.redraw === true && v.sketch) {
              idle(id);
              look = await updateLibraryLook(id, l => {
                const made = branchVersion(l, versionOf(l, version), { keepSketch: true });
                return { ...made.look, versions: made.look.versions.map(x => x.id !== made.version.id || !x.sketch ? x : {
                  ...x, sketch: { ...x.sketch, scenes: {}, failed: [], at: Date.now(), engine: run.engine, model: run.model, cost: 0 } }) };
              });
              return reply(res, 202, startSketch({ ...run, look, version: look.versions[0].id, redraw: true }));
            }
            // Iterating on a drawn version, complete or not, with something asked: the next version, made from it.
            const complete = !!v.sketch && v.applications.every(a => v.sketch!.scenes[a.id]);
            if (v.sketch && (complete || feedback.trim() || Object.keys(notes).length)) {
              if (!feedback.trim() && !Object.keys(notes).length) throw fail(400, 'Say what to change: for the whole look, or on an application.');
              idle(id);
              const made = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, version), { ask: feedback, notes }).look);
              look = made;
              version = made.versions[0].id;
            }
            return reply(res, 202, startSketch({ ...run, look, version, styleOnly: b.styleOnly === true }));
          }
          if (action === 'style') {
            if (typeof b.code !== 'string' || b.code.trim().length < 20) throw fail(400, 'A style by hand is {version, code}.');
            idle(id);
            return reply(res, 200, await styleByHand(await readLibraryLook(id), String(b.version), b.code));
          }
          if (action === 'palettes') {
            const run = runOf(b);
            idle(id);
            const look = await readLibraryLook(id), version = versionOf(look, String(b.version)).id;
            return reply(res, 202, startPalettes({ ...run, look, version, ...(typeof b.ask === 'string' && b.ask.trim() && { ask: b.ask.slice(0, MAX_FEEDBACK) }) }));
          }
          if (action === 'palette-keep') {
            idle(id);
            const look = await readLibraryLook(id), v = versionOf(look, String(b.version));
            if (!v.sketch) throw fail(400, `${v.id} is not drawn yet: draw it in 2D first.`);
            const [palette] = normalizePalettes([b.palette], paletteColors(v.sketch.style));
            if (!palette) throw fail(400, 'The palette needs a name and a new colour for most of the look\'s colours.');
            return reply(res, 200, await keepPalette(look, v.id, palette));
          }
          if (action === 'teach') {
            // The next version, made from a drawn one with its drawing: its style extended, its scenes kept.
            const run = runOf(b), v = versionOf(await readLibraryLook(id), String(b.version));
            if (!v.sketch || !v.applications.every(a => v.sketch!.scenes[a.id])) throw fail(400, 'Draw every application first: a style is taught from them.');
            idle(id);
            const look = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, v.id), { keepSketch: true }).look);
            return reply(res, 202, startTeach({ ...run, look, version: look.versions[0].id }));
          }
          if (action === 'build3d') {
            const run = runOf(b);
            let look = await readLibraryLook(id), version = String(b.version);
            const v = versionOf(look, version), ids = new Set(v.applications.map(a => a.id));
            if (lookBusy(id)) throw fail(409, 'The look is being drawn in 2D. Wait for it or stop it.');
            const blocking = (b.blocking ?? {}) as Record<string, { at?: unknown; frames?: unknown }>;
            if (typeof blocking !== 'object' || Array.isArray(blocking)) throw fail(400, 'blocking must map applications to their frames.');
            for (const [app, f] of Object.entries(blocking)) {
              if (!ids.has(app) || !Array.isArray(f.at) || f.at.length > MAX_SEQUENCE_FRAMES || !f.at.every(t => typeof t === 'number' && t >= 0 && t <= 1)
                || !Array.isArray(f.frames) || f.frames.length > f.at.length || !f.frames.every(x => typeof x === 'string' && PICTURE.test(x) && x.length <= MAX_SEQUENCE_FRAME_CHARS)) {
                throw fail(400, `Send at most ${MAX_SEQUENCE_FRAMES} frames per application, as PNG or JPEG data URLs, each with its fraction of it.`);
              }
            }
            const layer = LAYERS.includes(b.layer as RestyleLayer) ? b.layer as RestyleLayer : undefined;
            const ask = typeof b.ask === 'string' ? b.ask.slice(0, MAX_FEEDBACK).trim() : '';
            const notes = b.notes && typeof b.notes === 'object' ? Object.fromEntries(Object.entries(b.notes as Record<string, unknown>)
              .filter(([k, t]) => ids.has(k) && typeof t === 'string' && t.trim()).map(([k, t]) => [k, (t as string).slice(0, 600)])) : {};
            const renderOnly = b.renderOnly === true, rebuild = b.rebuild === true;
            const only = (Array.isArray(b.only) ? b.only : []).filter((x): x is string => typeof x === 'string' && ids.has(x));
            // One cut off part way is finished on its own even when an earlier render of it is kept.
            const cut = (await withCut(look)).versions.find(x => x.id === v.id)?.cut ?? [];
            if (only.length && only.some(a => v.blender?.stills[a] && !cut.includes(a))) throw fail(400, 'Only an application not built in 3D yet, or cut off part way, can be built on its own.');
            if (renderOnly && !v.blender) throw fail(400, `${v.id} is not built in 3D yet.`);
            // Rebuilding from scratch: a new version made from this one (its 2D drawing kept), built from nothing.
            // This one keeps its 3D (source, file and renders): nothing is replaced, so the two compare.
            if (rebuild) {
              if (runningShotJob()) throw fail(409, 'Blender is busy with another run. Wait for it or stop it.');
              if (only.length || renderOnly) throw fail(400, 'A rebuild from scratch builds every application.');
              if (v.blender) {
                look = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, version), { keepSketch: true }).look);
                version = look.versions[0].id;
              }
            }
            // A version built in 3D is kept as it is: what is asked of it makes the next version, its 2D drawing
            // kept. A build that failed carries on in its own version.
            if (v.blender?.ok && !v.blender.unbuilt?.length && !renderOnly && !rebuild && !only.length) {
              if (!layer && !ask && !Object.keys(notes).length) throw fail(400, 'Say what to change: a layer of the look, the whole showcase, or an application.');
              const made = await updateLibraryLook(id, l => branchVersion(l, versionOf(l, version), { ask, notes, keepSketch: true }).look);
              look = made;
              version = made.versions[0].id;
            }
            const loops = (Array.isArray(b.loops) ? b.loops : []).filter((x): x is string => typeof x === 'string' && ids.has(x)).slice(0, MAX_LOOPS);
            const picture = (d: string) => Buffer.from(d.replace(PICTURE, ''), 'base64');
            const job = startShowcaseJob({
              look, version, engine: run.engine as ShotEngine, model: run.model, ...(run.effort && { effort: run.effort }), loops,
              blocking: Object.fromEntries(Object.entries(blocking).map(([k, f]) => [k, (f.frames as string[]).map((x, i) => ({ at: (f.at as number[])[i], image: picture(x) }))])),
              ...(layer && { layer }), ...(ask && { ask }), ...(Object.keys(notes).length && { notes }), ...(renderOnly && { renderOnly }), ...(rebuild && { fresh: true }), ...(only.length && { only }),
            });
            return reply(res, 202, { ...job, version });
          }
          if (action === 'apply') {
            const look = await readLibraryLook(id), v = versionOf(look, String(b.version));
            const doc = await readStoryboard(String(b.board));
            if (runningShotJob()?.board === doc.id) throw fail(409, 'A run is building this storyboard. Wait for it or stop it.');
            await updateStoryboard(doc.id, d => {
              if (!d) throw fail(404, `No storyboard "${doc.id}".`);
              const { kit: _, spec: __, ...was } = d.look ?? { notes: '', refs: [] };
              return { ...d, look: { ...was, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), library: { look: look.id, version: v.id, name: look.name, at: Date.now() } } };
            });
            // A sequence not built yet starts from the look's 3D layers: its setup revises them instead of starting from nothing.
            const seeded: string[] = [], from = showcaseSource(look.id, v.id), to = sequenceSource(doc.id);
            // Not with the 3D features turned off in the studio: nothing of 3D is written then.
            if (v.blender?.ok && b.no3d !== true && !await srcHasWorld(to)) {
              await mkdir(to, { recursive: true });
              for (const f of SEEDED) {
                if (await cp(path.join(from, f), path.join(to, f), { force: false, errorOnExist: false }).then(() => true, () => false)) seeded.push(f);
              }
            }
            return reply(res, 200, { ok: true, seeded });
          }
          return reply(res, 404, { error: 'No such look route.' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
