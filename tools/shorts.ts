// Shorts cut from the board. A run reads the video's YouTube retention against what is said when (the voice-over's
// lines, as the export's subtitles time them), has the studio's model pick the moments, then frames each one: the
// board's own drawing of it, made in the render page (src/storyboard/shorts-render.ts), measured for where its ink and
// motion are and laid out as sheets under a percent grid, from which the model writes the camera. Review passes then
// recut it: a reviewer watches it as a viewer would (its vertical frames through the camera) and notes what to change,
// and an editor answers the notes (and the creator's comments) by choosing again which stretches of the video play, how
// each comes in, and where the camera looks. The drawing is never touched. Runs go in the API process (so they carry on
// when the page closes) or in `npm run shorts` (scripts/shorts.ts). Everything lives in renders/shorts/<board>/.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../src/agents/ollama.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import {
  EMPTY_SETUP, MAX_FADE, MAX_PASSES, MAX_SEGMENTS, MAX_SHORTS, SHORT_AIM, SHORT_LIMITS, W_MIN, clockOf, cuesOnShort, fillWidth, mainCurve, measuredLines, momentAt, measuredPath, normalizeCamera,
  normalizePicks, normalizeSegments, retentionDrops, retentionPeaks, retentionRows, segmentStarts, shortDuration, viewersOf,
  type CameraKey, type FrameSample, type ShortComment, type ShortPass, type ShortPlan, type ShortSegment, type ShortsDone, type ShortsJob, type ShortsLoopRequest, type ShortsReframeRequest,
  type ShortsReviewRequest, type ShortsState, type ShortsStatus, type ShortsSuggestRequest,
} from '../src/storyboard/shorts.ts';
import { cuesPlayed, playedCut } from '../src/storyboard/shorts-loop.ts';
import { durationOf, isPause, type StoryboardDoc } from '../src/storyboard/types.ts';
import { isBoardPiece, piecesOf, uploadLength, type UploadPiece } from '../src/storyboard/upload.ts';
import { subtitleCues, type Cue } from '../src/voice/subtitles.ts';
import { hold } from './busy.ts';
import { currentProgram } from './cut-program.ts';
import { engineClient } from './engine-client.ts';
import { fail } from './http.ts';
import { explainFailure } from './limits.ts';
import { readyMgPage } from './motion/page.ts';
import { RENDERS_DIR } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';
import { scriptCues } from './video-export.ts';

export const SHORTS_DIR = path.join(RENDERS_DIR, 'shorts');
const boardDir = (board: string) => path.join(SHORTS_DIR, board);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---- What is kept ----

/** A Short kept before Shorts were cut from several stretches: its one stretch. */
const upgrade = (p: ShortPlan & { from?: number; to?: number }): ShortPlan => {
  if (p.segments?.length || p.from === undefined || p.to === undefined) return p;
  const { from, to, ...rest } = p;
  return { ...rest, segments: [{ from, to }] };
};

export async function readShorts(board: string): Promise<ShortsState> {
  try {
    const raw = JSON.parse(await readFile(path.join(boardDir(board), 'shorts.json'), 'utf8')) as Partial<ShortsState>;
    return { setup: { ...EMPTY_SETUP, ...raw.setup }, shorts: Array.isArray(raw.shorts) ? raw.shorts.map(upgrade) : [] };
  } catch { return { setup: { ...EMPTY_SETUP }, shorts: [] }; }
}

/** One write after another per board, each on what the last one left. */
const queues = new Map<string, Promise<unknown>>();
export function updateShorts(board: string, change: (s: ShortsState) => ShortsState): Promise<ShortsState> {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const state = change(await readShorts(board)), dir = boardDir(board), file = path.join(dir, 'shorts.json');
    await mkdir(dir, { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(state, null, 1));
    await rename(`${file}.tmp`, file);
    return state;
  });
  queues.set(board, next);
  return next;
}

/** One Short changed; when its cut or camera changes, `edited` says when (an export older than that is out of date). */
export const changeShort = (board: string, id: string, change: (p: ShortPlan) => ShortPlan) => updateShorts(board, s => {
  if (!s.shorts.some(p => p.id === id)) throw fail(404, 'That Short is gone. Reload the page.');
  return { ...s, shorts: s.shorts.map(p => {
    if (p.id !== id) return p;
    const next = change(p);
    return JSON.stringify([next.segments, next.camera, next.loop]) !== JSON.stringify([p.segments, p.camera, p.loop]) ? { ...next, edited: Date.now() } : next;
  }) };
});

export async function deleteShort(board: string, id: string): Promise<ShortsState> {
  if (jobs.get(board)?.short === id) throw fail(409, 'This Short is being worked on: stop the run first.');
  const state = await updateShorts(board, s => ({ ...s, shorts: s.shorts.filter(p => p.id !== id) }));
  await rm(path.join(boardDir(board), id), { recursive: true, force: true });
  const { loopDir } = await import('./shorts-loop.ts');
  await rm(loopDir(board, id), { recursive: true, force: true });
  return state;
}

/** The creator's hand on a Short: its title, and its stretches (board seconds, each with the fade it comes in on). The camera keeps its keys, held to the new length. */
export async function editShort(board: string, id: string, patch: { title?: string; segments?: ShortSegment[]; publish?: ShortPlan['publish']; loop?: { on?: boolean; blend?: number } }): Promise<ShortsState> {
  const doc = await readStoryboard(board);
  return changeShort(board, id, p => {
    if (patch.loop && !p.loop) throw fail(409, 'This Short has no loop yet: voice it first.');
    let segments = p.segments;
    if (patch.segments) {
      segments = patch.segments.map((g, i) => ({ from: g.from, to: g.to, ...(i && g.fade && g.fade > 0 && { fade: Math.min(MAX_FADE, g.fade) }) }));
      const total = shortDuration(segments);
      if (!segments.length || segments.length > MAX_SEGMENTS || segments.some(g => !(g.from >= 0) || !(g.to > g.from) || g.to > doc.duration + 0.01) || total < SHORT_LIMITS[0] || total > SHORT_LIMITS[1])
        throw fail(400, `A Short is 1 to ${MAX_SEGMENTS} stretches inside the video, ${SHORT_LIMITS[0]}–${SHORT_LIMITS[1]} s in all.`);
    }
    return { ...p, ...(patch.title !== undefined && { title: patch.title.trim().slice(0, 100) || p.title }), ...(patch.publish && { publish: { ...patch.publish, ...(p.publish?.uploaded && { uploaded: p.publish.uploaded }) } }),
      ...(patch.loop && { loop: { ...p.loop!, ...(patch.loop.on !== undefined && { on: patch.loop.on }), ...(patch.loop.blend !== undefined && { blend: Math.min(MAX_FADE, Math.max(0, patch.loop.blend)) }) } }),
      segments, camera: patch.segments ? normalizeCamera(p.camera, shortDuration(segments)) : p.camera };
  });
}

export function addComment(board: string, id: string, at: number, text: string): Promise<ShortsState> {
  const comment: ShortComment = { id: newId(), at: Math.max(0, Math.round(at * 100) / 100), text: text.trim().slice(0, 2000), created: Date.now() };
  return changeShort(board, id, p => ({ ...p, comments: [...(p.comments ?? []), comment].sort((a, b) => a.at - b.at) }));
}

export function changeComment(board: string, id: string, comment: string, patch: { done?: boolean; text?: string } | null): Promise<ShortsState> {
  return changeShort(board, id, p => {
    if (!p.comments?.some(c => c.id === comment)) throw fail(404, 'That comment is gone. Reload the page.');
    const comments = patch === null ? p.comments.filter(c => c.id !== comment) : p.comments.map(c => {
      if (c.id !== comment) return c;
      const { done: _, ...rest } = c;
      return { ...rest, ...(patch.text !== undefined && { text: patch.text.trim().slice(0, 2000) || c.text }), ...((patch.done ?? !!c.done) && { done: c.done ?? Date.now() }) };
    });
    return { ...p, comments };
  });
}

/** A sheet the model looked at, on disk, or null. */
export function shortFile(board: string, id: string, name: string): string | null {
  if (!/^[a-z0-9]{4,24}$/.test(id) || !/^(sheet|view)-\d{1,2}\.jpg$/.test(name)) return null;
  const file = path.join(boardDir(board), id, name);
  return existsSync(file) ? file : null;
}

// ---- What a run reads ----

/** What is said when, on the board's clock: the voice-over's lines as the export's subtitles time them, else the script spread over its scenes. */
async function boardCues(doc: StoryboardDoc): Promise<Cue[]> {
  try {
    const cut = await currentProgram(doc.id, doc);
    if (cut.program.clips.length) return await scriptCues(doc.id, cut, 0, doc.duration);
  } catch { /* the script below */ }
  return subtitleCues(doc.scenes.map(s => ({ start: s.start, seconds: durationOf(s), text: s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ') })));
}

interface Upload { doc: StoryboardDoc; state: ShortsState; pieces: UploadPiece[]; length: number; cues: Cue[] }
async function readUpload(board: string): Promise<Upload> {
  const doc = await readStoryboard(board), state = await readShorts(board), pieces = piecesOf(state.setup, doc.duration), length = uploadLength(pieces);
  const outside = pieces.filter(isBoardPiece).find(p => p.from < 0 || p.to > doc.duration + 1);
  if (length <= SHORT_LIMITS[0] || outside) throw fail(409, outside ? `The upload plays ${outside.from}–${outside.to} s of a ${doc.duration.toFixed(1)} s board: check its edits on the YouTube tab.` : 'The upload is too short: check its edits on the YouTube tab.');
  return { doc, state, pieces, length, cues: await boardCues(doc) };
}

/** The upload's pieces in words, on both clocks. */
function piecesText(up: Upload): string {
  let at = 0;
  return up.pieces.map(p => {
    const start = at; at += isBoardPiece(p) ? p.to - p.from : p.extra;
    return isBoardPiece(p) ? `YouTube ${clockOf(start)}–${clockOf(at)}: video ${p.from.toFixed(1)}–${p.to.toFixed(1)} s` : `YouTube ${clockOf(start)}–${clockOf(at)}: ${p.label || 'footage'} only on YouTube (not in this video)`;
  }).join('\n');
}

/**
 * The Shorts already uploaded and how they do, for the model to learn what this audience takes to: their numbers, how
 * many stayed to the end, and where most swiped away (on the Short's clock, the video's, and what is said there).
 */
function uploadedShorts(up: Upload): string {
  const said = (at: number) => up.cues.find(c => c.start <= at + 0.5 && c.end >= at - 0.5)?.text.replace(/\s+/g, ' ').slice(0, 140) ?? '';
  return up.state.shorts.filter(p => p.youtube?.stats).map(p => {
    const yt = p.youtube!, t = yt.stats!.totals, live = yt.stats!.live, r = yt.retention, len = yt.video.seconds || shortDuration(p.segments);
    let held = '';
    if (r?.some(v => v > 0)) {
      const drops = r.map((v, i) => ({ i, d: i ? v - r[i - 1] : 0 })).slice(1).sort((a, b) => a.d - b.d)[0];
      const at = drops.i / 100 * len, board = momentAt(p.segments, Math.min(at, shortDuration(p.segments) - 0.01)).at;
      held = `; ${r[0].toFixed(0)}% at its start, ${r[99].toFixed(0)}% at its end; most left at ${at.toFixed(1)} s of it (video ${board.toFixed(1)} s: "${said(board)}")`;
    }
    return `"${p.title}" (video ${p.segments.map(g => `${g.from.toFixed(0)}–${g.to.toFixed(0)}`).join(' + ')} s, ${len.toFixed(0)} s on YouTube): ${live.views} views, ${live.likes} likes${t ? `, viewed ${t.averagePercent.toFixed(0)}% on average, ${t.shares} shares, +${t.subscribersGained} subscribers` : ''}${held}`;
  }).join('\n');
}

/** The long video's numbers on YouTube in a line. */
function videoNumbers(up: Upload): string {
  const st = up.state.setup.stats, t = st?.totals;
  if (!st) return '';
  return `ON YOUTUBE: ${st.live.views} views, ${st.live.likes} likes, ${st.live.comments} comments${t ? `; ${(t.minutes / 60).toFixed(1)} h watched, average view ${clockOf(t.averageSeconds)} (${t.averagePercent.toFixed(0)}%), ${t.shares} shares, +${t.subscribersGained} subscribers` : ''}${st.through ? ` (Analytics through ${st.through})` : ''}.`;
}

/** A Short with what is said in it, and the long video it is from: what its upload is written from. */
export async function shortScript(board: string, id: string) {
  const up = await readUpload(board), plan = up.state.shorts.find(p => p.id === id);
  if (!plan) throw fail(404, 'That Short is gone. Reload the page.');
  return { doc: up.doc, plan, video: up.state.setup.video, said: cuesPlayed(up.cues, playedCut(plan)).map(c => c.text).join(' ').replace(/\s+/g, ' ').trim() };
}

/** Something the render page draws, called as text so the page runs it as written (the TypeScript loader adds helpers a page does not have); once more if the page reloaded under it. */
async function inPage<T>(call: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const page = await readyMgPage();
    try {
      return await page.evaluate(`(async () => { const m = await import('/src/storyboard/shorts-render.ts'); return m.${call}; })()`) as T;
    } catch (e) {
      if (attempt || !/context was destroyed|navigation|Target closed/i.test((e as Error).message)) throw e;
    }
  }
}
const drawTimeline = (board: string, segments: ShortSegment[], key: string) =>
  inPage<{ samples: FrameSample[]; sheets: string[]; step: number; frame: { width: number; height: number } }>(`shortFrames(${JSON.stringify(board)}, ${JSON.stringify(segments)}, ${JSON.stringify(key)})`);
const drawViews = (board: string, segments: ShortSegment[], camera: CameraKey[], key: string) =>
  inPage<{ sheets: string[]; step: number }>(`shortSheets(${JSON.stringify(board)}, ${JSON.stringify(segments)}, ${JSON.stringify(camera)}, ${JSON.stringify(key)})`);

async function keepSheets(board: string, id: string, prefix: 'sheet' | 'view', sheets: string[]) {
  const dir = path.join(boardDir(board), id);
  await mkdir(dir, { recursive: true });
  await Promise.all(Array.from({ length: 8 }, (_, i) => rm(path.join(dir, `${prefix}-${i + 1}.jpg`), { force: true })));
  return Promise.all(sheets.map(async (data, i) => { await writeFile(path.join(dir, `${prefix}-${i + 1}.jpg`), Buffer.from(data, 'base64')); return `${prefix}-${i + 1}.jpg`; }));
}

// ---- The model ----

const PICK_SYSTEM = `You pick YouTube Shorts from a long educational video, from how its audience watched it and what it says. Return one JSON object only:
{"shorts": [{"title": "...", "from": 0, "to": 0, "hook": "...", "why": "..."}]}

from, to: seconds on the VIDEO's clock (the times in the tables and the cue list), never YouTube times. from where a sentence starts, to where one ends. Each Short ${SHORT_AIM[0]}–${SHORT_AIM[1]} s (never under ${SHORT_LIMITS[0]} or over ${SHORT_LIMITS[1]}); no two overlap; none overlaps a Short already made.
Pick moments the audience proved: retention rising (viewers going back to it or jumping to it), standing above the never-rising curve (extra > 0), comparing well with YouTube's other videos. Trust runs of points over single ones: each step of the stated size is one viewer. Avoid the steepest drops.
Each Short must stand alone with no context: it opens on a line or a picture that hooks in the first two seconds (a question, a surprising number, a sharp claim; never a definition, never "This is not X"), and ends on a payoff, not mid-thought.
hook: the opening line, as said. title: the Short's title, at most 60 characters, curious and concrete, true to the clip, no clickbait, no emoji. why: the retention behind it (YouTube positions and numbers) and why it stands alone, in two or three sentences.`;

/** Added when the Shorts are to loop. */
const PICK_LOOP = `THESE SHORTS LOOP: each one's last line is spoken anew so that it runs into its first line as one sentence, and it replays without a seam. Pick moments whose payoff leads back to their opening line (a cause and its effect, a question and what it answers, a mechanism that feeds itself), opening on a line that also works as the second half of a sentence. Prefer 15–35 s, with at least three sentences, ending in a picture that can cut back to the first one.`;

const cameraRules = (fill: number, soft: number) => `t: seconds on the Short's own timeline (from its start, across all its stretches). x, y: the window's centre, as fractions of the frame's width and height.
w: the share of the frame's width the window shows. w = ${fill.toFixed(3)} fills the vertical frame top to bottom. Smaller pushes in; below ${soft.toFixed(2)} the drawing's thin lines and small text get large and soft, so go there only for a detail that must read. Larger pulls back: the frame becomes a band with the same picture, blurred, above and below it; w = 1 shows the whole frame. Pull back when what matters is wider than a ${fill.toFixed(2)}-wide slice (a row of cards, a chart, a map, two things being compared); push in when one thing carries the moment.
Between two keys the camera eases from one window to the next; two keys with the same window hold it. jump: true makes a key arrive at once instead: put one at each cut between stretches (at the cut's moment) when the next stretch needs another framing, and never elsewhere unless as a deliberate punch-in on a word. Hold most of the time and move with purpose: go to what the narration names as it appears, keep the words a moment needs whole inside the window (never cut a line of text in half), at most one move every two seconds, each move 0.5–1.5 s. Frame the hook from the first second.`;

const cameraSystem = (fill: number, soft: number) => `You are the camera operator turning a 16:9 Short into a 9:16 vertical one. The drawing is fixed: you only move a vertical window over it. Return one JSON object only:
{"camera": [{"t": 0, "x": 0.5, "y": 0.5, "w": ${fill.toFixed(3)}}], "why": "..."}

${cameraRules(fill, soft)}
The sheets are the Short's frames in order, each frame's time on its timeline in its corner (and its stretch's number when it is cut from several), faint lines every 10% of its width and height. MEASURED gives, second by second, the box most of the ink (anything not the background) and of the motion lies in, and a path that keeps the ink in view: a starting point to improve, not to copy.
Notes to answer, when given, come first: do what each asks, and say in why how you answered each.
why: in two or three sentences, what the camera does and why.`;

const REVIEW_SYSTEM = `You review a vertical YouTube Short cut from a long educational video, as a sharp short-form editor would. You see it as a viewer does: sheets of its vertical frames in order (8 to a row), each frame's time in its corner (and its stretch's number when it is cut from several stretches of the video), and the lines said at each time. Return one JSON object only:
{"verdict": "...", "ready": false, "notes": [{"at": 0, "note": "..."}]}

Judge, in this order: the first two seconds (does it hook, does the frame read at once); framing (is what the narration names in the window, is any text cut, is the window wasting the screen on blur where a closer frame would read, or too tight to read a whole chart); the camera (moves on what is said, no wandering, nothing fighting a cut); pacing and length (dead stretches to drop, a slow build to skip); structure (does it stand alone, does it end on a payoff, would a line or picture from another part of the video open or close it better); transitions (a jarring cut, a fade that drags).
notes: at most 6, each at a moment (seconds into the Short) and saying concretely what to change: "pull back to show both cards", "drop 12–16 s, it repeats the point", "open on the 600-billion line from 0:52 of the video instead". Nothing about the drawing or the voice themselves: they cannot change. ready: true only when nothing would make it clearly better; then give no notes.
verdict: one or two sentences on how it plays now.`;

const editSystem = (fill: number, soft: number) => `You are the editor of a vertical YouTube Short cut from a long educational video. The video's drawing and sound are fixed; you choose which stretches of it play, in what order, how each comes in, and where the vertical camera looks. Return one JSON object only:
{"segments": [{"from": 0, "to": 0, "fade": 0}], "camera": [{"t": 0, "x": 0.5, "y": 0.5, "w": ${fill.toFixed(3)}, "jump": false}], "title": "...", "reply": "..."}

segments: stretches on the VIDEO's clock (seconds, as in the line list), played in order, 1 to ${MAX_SEGMENTS}: each from where a sentence starts to where one ends; ${SHORT_AIM[0]}–${SHORT_AIM[1]} s in all (never under ${SHORT_LIMITS[0]} or over ${SHORT_LIMITS[1]}). A later stretch comes in on a cut (fade 0) or a crossfade of fade seconds (0.2–${MAX_FADE}); the first one's fade is ignored. Cut in a line or a picture from another part of the video when it makes the Short stronger (a hook from one place, its payoff from another, a callback), as long as what is said still follows; drop what drags. Keep what works: change only what the notes call for.
camera: ${cameraRules(fill, soft)}
The sheets: first the Short as it plays now (vertical, through its camera, 8 to a row), then its frames before the camera (16:9, 4 to a row, faint lines every 10% of width and height), each with its time on the Short's timeline and its stretch's number. When you change the stretches, write the camera for the new cut as best you can: it is looked at again on the new frames.
title: the Short's title (at most 60 characters), kept unless the edit changes what it is about. reply: one line per note, how you answered it.`;

function pickPrompt(up: Upload, count: number, note: string, loop = false) {
  const { doc, state } = up, { setup } = state, main = mainCurve(setup.curves)!, rows = retentionRows(setup.curves, up.pieces), viewers = viewersOf(main.values);
  const said = (from: number, to: number) => up.cues.filter(c => c.end > from && c.start < to).map(c => c.text).join(' ').replace(/\s+/g, ' ').slice(0, 340);
  const f1 = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1);
  const table = rows.map(r => {
    const segs = Object.entries(r.segments).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
    const where = r.off ? 'footage only on YouTube' : `video ${clockOf(r.from)}–${clockOf(r.to)} (${r.from.toFixed(1)}–${r.to.toFixed(1)})`;
    return `${r.p}% | YouTube ${clockOf(r.yt)} | ${where} | ret ${r.retention.toFixed(1)} | rise ${f1(r.rise)} | extra ${f1(r.extra)}${r.relative !== undefined ? ` | vs similar ${r.relative.toFixed(2)}` : ''}${segs ? ` | ${segs}` : ''}\n   said: ${r.off ? '(not in this video)' : said(r.from, r.to) || '(no words)'}`;
  });
  return [
    `VIDEO: ${doc.title}`,
    `The long video went up to YouTube edited from this video, ${clockOf(up.length)} long, its pieces in order:\n${piecesText(up)}\nWhat is not listed was cut before upload: no retention for it. Each retention point covers ${(up.length / 100).toFixed(1)} s of YouTube's clock.`,
    `AUDIENCE: ${setup.stats ? `${setup.stats.live.views} views; ` : ''}${viewers ? `the curve counts about ${viewers} viewers, so each step of ${(100 / viewers).toFixed(2)}% is one viewer` : 'a large audience'}. Curves: ${setup.curves.map(c => c.name).join(', ')}.`,
    `PICK ${count} SHORT${count === 1 ? '' : 'S'}.`,
    loop && PICK_LOOP,
    note && `THE CREATOR'S NOTE: ${note}`,
    state.shorts.length && `SHORTS ALREADY MADE (do not overlap them): ${state.shorts.map(p => `${p.segments.map(g => `${g.from.toFixed(1)}–${g.to.toFixed(1)}`).join(' + ')} "${p.title}"`).join('; ')}`,
    videoNumbers(up),
    setup.curves.some(c => c.name === 'Not subscribed') && 'Shorts reach mostly people who do not follow the channel: weigh where the Not subscribed curve holds or rises.',
    uploadedShorts(up) && `SHORTS ALREADY ON YOUTUBE, HOW THEY DO (learn from them: what held, where viewers swiped away):\n${uploadedShorts(up)}`,
    `SCENES (video clock):\n${scenesList(doc)}`,
    `BEST RUNS (most above the never-rising curve):\n${retentionPeaks(rows).map(p => `${p.first}–${p.last}%: video ${p.from.toFixed(1)}–${p.to.toFixed(1)} s, score ${p.score.toFixed(1)}`).join('\n') || '(none: the curve never rises)'}`,
    `STEEPEST DROPS: ${retentionDrops(rows).map(r => `${r.p}% (video ${r.from.toFixed(0)} s, ${r.rise.toFixed(1)})`).join('; ')}`,
    `RETENTION, POINT BY POINT (ret: % of viewers still watching; rise: change from the point before; extra: above the never-rising curve${main.relative ? '; vs similar: YouTube\'s relative retention, 0 to 1, 0.5 typical for videos of its length' : ''}):\n${table.join('\n')}`,
  ].filter(Boolean).join('\n\n');
}

const scenesList = (doc: StoryboardDoc) => doc.scenes.map((s, i) => `${clockOf(s.start)}–${clockOf(s.end)} (${s.start.toFixed(1)}–${s.end.toFixed(1)}) SC${String(i + 1).padStart(2, '0')} ${s.title}`).join('\n');
const structure = (segments: ShortSegment[]) => {
  const starts = segmentStarts(segments);
  return segments.map((g, i) => `${i + 1}. video ${g.from.toFixed(2)}–${g.to.toFixed(2)} s, plays ${starts[i].toFixed(1)}–${(starts[i] + g.to - g.from).toFixed(1)} s of the Short${i ? g.fade ? `, comes in on a ${g.fade} s crossfade` : ', comes in on a cut' : ''}`).join('\n');
};
const saidOnShort = (cues: Cue[], segments: ShortSegment[]) => cuesOnShort(cues, segments).map(c => `${c.start.toFixed(1)}–${c.end.toFixed(1)} ${c.text}`).join('\n') || '(no words)';

/** What a run does with the model: its client, the job's signal and what it has spent. */
export interface RunContext {
  signal: AbortSignal; spend(cost: number): void; step(text: string): void; spent(): number;
  /** How far the run is (passes or Shorts), and the Short it works on now: for the page to show where it is. */
  progress?(done: number, of: number, unit: string): void;
  on?(short: string): void;
}
interface ModelChoice { engine: string; model: string; effort?: string }

export async function askJson(ctx: RunContext, request: ModelChoice, messages: ChatMessage[], usable: (v: unknown) => boolean, what: string): Promise<unknown> {
  const client = engineClient(request.engine, { effort: request.effort });
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await client.chat({ model: request.model, messages, signal: ctx.signal, temperature: 0.6, numCtx: 65_536, numPredict: 8_000 });
    ctx.spend(reply.cost ?? 0);
    let value: unknown = null;
    try { value = extractJson(reply.content); } catch { /* asked again below */ }
    if (usable(value)) return value;
    messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `That reply has no usable ${what}. Return the whole JSON object again, as described.` }];
  }
  throw new Error(`The model returned no usable ${what}. Try again.`);
}

const notesText = (notes: { at: number; text: string; who: string }[]) => notes.map(n => `${n.at.toFixed(1)} s (${n.who}): ${n.text}`).join('\n');

/**
 * The camera for a Short's cut: its frames drawn from the board, measured and laid out as sheets, and the camera
 * written by the model from them, answering `notes` and starting from `start` (an editor's camera) when given.
 */
async function writeCamera(ctx: RunContext, up: Upload, id: string, short: { title: string; hook: string; why: string; segments: ShortSegment[] }, request: ModelChoice, notes: { at: number; text: string; who: string }[], note: string, start?: CameraKey[]) {
  const duration = shortDuration(short.segments), cuts = segmentStarts(short.segments).slice(1);
  const drawn = await drawTimeline(up.doc.id, short.segments, `${id}:${Date.now()}`);
  if (ctx.signal.aborted) throw new Error('Stopped.');
  const fill = fillWidth(drawn.frame), measured = measuredPath(drawn.samples, duration, drawn.frame, cuts.filter((_, i) => !short.segments[i + 1].fade));
  const sheets = await keepSheets(up.doc.id, id, 'sheet', drawn.sheets);
  const content = [
    notes.length && `NOTES TO ANSWER (seconds into the Short):\n${notesText(notes)}`,
    `SHORT: "${short.title}", ${duration.toFixed(2)} s. Frame ${drawn.frame.width} × ${drawn.frame.height}.`,
    `ITS STRETCHES:\n${structure(short.segments)}`,
    short.hook && `HOOK: ${short.hook}`,
    short.why && `WHY THIS MOMENT: ${short.why}`,
    note && `THE CREATOR'S NOTE: ${note}`,
    `SHEETS: ${sheets.length}, a frame every ${drawn.step} s from 0 s, left to right, top to bottom, 16 a sheet.`,
    `SAID (seconds into the Short):\n${saidOnShort(up.cues, short.segments)}`,
    `MEASURED, second by second:\n${measuredLines(drawn.samples).join('\n')}`,
    `MEASURED PATH: ${JSON.stringify(measured)}`,
    start?.length && `THE EDITOR'S CAMERA (start from it): ${JSON.stringify(start)}`,
  ].filter(Boolean).join('\n\n');
  const value = await askJson(ctx, request, [{ role: 'system', content: cameraSystem(fill, Math.max(W_MIN, fill * 0.85)) }, { role: 'user', content, images: drawn.sheets }],
    v => normalizeCamera((v as { camera?: unknown })?.camera, duration).length > 0, 'camera keys') as { camera: unknown; why?: unknown };
  return { camera: normalizeCamera(value.camera, duration), cameraWhy: typeof value.why === 'string' ? value.why.slice(0, 1500) : '', measured, sheets, frame: drawn.frame, timeline: drawn.sheets };
}

/**
 * One review pass on a Short: the reviewer watches it through its camera and notes what to change; the editor answers
 * those notes and the creator's open comments with a new cut and camera; a cut that changed gets its camera written
 * again on its new frames. Returns false when the reviewer finds it ready (the pass changes nothing).
 */
async function reviewPass(ctx: RunContext, up: Upload, id: string, pass: number, request: ModelChoice, note: string): Promise<boolean> {
  const board = up.doc.id, plan = (await readShorts(board)).shorts.find(p => p.id === id);
  if (!plan) throw fail(404, 'That Short is gone.');
  const spent = ctx.spent(), duration = shortDuration(plan.segments);
  ctx.step(`Pass ${pass}: the reviewer watches “${plan.title}”…`);
  const views = await drawViews(board, plan.segments, plan.camera, `${id}:${pass}:${Date.now()}`);
  const viewNames = await keepSheets(board, id, 'view', views.sheets);
  const reviewed = await askJson(ctx, request, [{ role: 'system', content: REVIEW_SYSTEM }, {
    role: 'user', images: views.sheets, content: [
      `SHORT: "${plan.title}", ${duration.toFixed(1)} s, cut from ${plan.segments.length} stretch${plan.segments.length > 1 ? 'es' : ''} of "${up.doc.title}".`,
      `ITS STRETCHES:\n${structure(plan.segments)}`,
      `WHY IT WAS PICKED: ${plan.why}`,
      `SHEETS: ${viewNames.length}, a vertical frame every ${views.step} s from 0 s, 16 a sheet.`,
      `SAID (seconds into the Short):\n${saidOnShort(up.cues, plan.segments)}`,
      plan.passes?.length && `EARLIER PASSES (do not ask again for what was done):\n${plan.passes.map(p => `pass ${p.pass}: ${p.notes.map(n => n.note).join(' | ')} → ${p.reply}`).join('\n')}`,
    ].filter(Boolean).join('\n\n'),
  }], v => !!v && typeof v === 'object' && (Array.isArray((v as { notes?: unknown }).notes) || (v as { ready?: unknown }).ready === true), 'review') as { verdict?: unknown; ready?: unknown; notes?: unknown };
  const reviewNotes = (Array.isArray(reviewed.notes) ? reviewed.notes : []).flatMap((n): { at: number; note: string }[] => {
    const o = n as Record<string, unknown>, at = Number(o?.at);
    return typeof o?.note === 'string' && o.note.trim() ? [{ at: Number.isFinite(at) ? Math.min(duration, Math.max(0, at)) : 0, note: o.note.trim().slice(0, 600) }] : [];
  }).slice(0, 6);
  const verdict = typeof reviewed.verdict === 'string' ? reviewed.verdict.slice(0, 800) : '';
  const creator = (plan.comments ?? []).filter(c => !c.done && !c.by);
  const now = Date.now(), reviewerComments: ShortComment[] = reviewNotes.map(n => ({ id: newId(), at: Math.round(n.at * 100) / 100, text: n.note, created: now, by: 'reviewer', pass }));
  await changeShort(board, id, p => ({ ...p, comments: [...(p.comments ?? []), ...reviewerComments].sort((a, b) => a.at - b.at) }));
  if ((reviewed.ready === true || !reviewNotes.length) && !creator.length) {
    await changeShort(board, id, p => ({ ...p, passes: [...(p.passes ?? []), { pass, at: Date.now(), verdict, notes: [], reply: 'Ready: nothing changed.', changed: [], cost: ctx.spent() - spent }] }));
    return false;
  }

  ctx.step(`Pass ${pass}: the editor recuts “${plan.title}” (${reviewNotes.length + creator.length} note${reviewNotes.length + creator.length === 1 ? '' : 's'})…`);
  const notes = [...creator.map(c => ({ at: c.at, text: c.text, who: 'the creator' })), ...reviewNotes.map(n => ({ at: n.at, text: n.note, who: 'the reviewer' }))];
  const timeline = await drawTimeline(board, plan.segments, `${id}:${pass}:t:${Date.now()}`);
  const fill = fillWidth(timeline.frame), soft = Math.max(W_MIN, fill * 0.85);
  const rows = mainCurve(up.state.setup.curves) ? retentionRows(up.state.setup.curves, up.pieces) : [];
  const edited = await askJson(ctx, request, [{ role: 'system', content: editSystem(fill, soft) }, {
    role: 'user', images: [...views.sheets, ...timeline.sheets], content: [
      `NOTES TO ANSWER (seconds into the Short; the creator's first):\n${notesText(notes)}`,
      `THE REVIEWER'S VERDICT: ${verdict}`,
      note && `THE CREATOR'S NOTE: ${note}`,
      `SHORT NOW: "${plan.title}", ${duration.toFixed(1)} s. Hook: ${plan.hook}`,
      `ITS STRETCHES:\n${structure(plan.segments)}`,
      `ITS CAMERA: ${JSON.stringify(plan.camera)}`,
      `SAID IN IT (seconds into the Short):\n${saidOnShort(up.cues, plan.segments)}`,
      `SHEETS: ${views.sheets.length} of the Short as it plays, then ${timeline.sheets.length} of its frames before the camera; a frame every ${views.step} s.`,
      rows.length && `WHERE THE AUDIENCE HELD OR WENT BACK (video clock): ${retentionPeaks(rows).map(p => `${p.from.toFixed(0)}–${p.to.toFixed(0)} s`).join(', ')}`,
      `SCENES OF THE VIDEO:\n${scenesList(up.doc)}`,
      `EVERY LINE OF THE VIDEO (seconds on its clock), to cut from:\n${up.cues.map(c => `${c.start.toFixed(1)}–${c.end.toFixed(1)} ${c.text}`).join('\n')}`,
    ].filter(Boolean).join('\n\n'),
  }], v => normalizeSegments((v as { segments?: unknown })?.segments, { duration: up.doc.duration, cues: up.cues }).length > 0, 'cut (stretches inside the video, a Short\'s length in all)') as { segments: unknown; camera?: unknown; title?: unknown; reply?: unknown };
  const segments = normalizeSegments(edited.segments, { duration: up.doc.duration, cues: up.cues });
  const recut = JSON.stringify(segments) !== JSON.stringify(plan.segments), length = shortDuration(segments);
  let camera = normalizeCamera(edited.camera, length), cameraWhy = typeof edited.reply === 'string' ? edited.reply.slice(0, 1500) : '';
  let sheets = plan.sheets, measured = plan.measured;
  if (recut || !camera.length) {
    ctx.step(`Pass ${pass}: the camera for the new cut of “${plan.title}”…`);
    const framed = await writeCamera(ctx, up, id, { ...plan, segments }, request, notes, note, camera);
    ({ camera, sheets, measured } = framed);
    cameraWhy = `${cameraWhy}${framed.cameraWhy ? `\n${framed.cameraWhy}` : ''}`.trim();
  }
  const title = typeof edited.title === 'string' && edited.title.trim() ? edited.title.trim().slice(0, 100) : plan.title;
  const changed = [recut && 'cut', JSON.stringify(camera) !== JSON.stringify(plan.camera) && 'camera', title !== plan.title && 'title'].filter((x): x is string => !!x);
  const answered = new Set([...creator.map(c => c.id), ...reviewerComments.map(c => c.id)]), done = Date.now();
  const record: ShortPass = { pass, at: done, verdict, notes: reviewNotes, reply: typeof edited.reply === 'string' ? edited.reply.slice(0, 1500) : '', changed, cost: ctx.spent() - spent };
  await changeShort(board, id, p => ({
    ...p, title, segments, camera, cameraWhy, ...(sheets && { sheets }), ...(measured && { measured }), cost: (p.cost ?? 0) + (ctx.spent() - spent),
    engine: request.engine, model: request.model, passes: [...(p.passes ?? []), record],
    comments: (p.comments ?? []).map(c => answered.has(c.id) ? { ...c, done } : c).map(c => ({ ...c, at: Math.min(length, c.at) })),
  }));
  return true;
}

// ---- Runs ----

/** Pick `count` Shorts from the retention, frame each one and give it its review passes; each is kept as soon as it is framed. */
export async function suggestShorts(board: string, request: ShortsSuggestRequest, ctx: RunContext): Promise<number> {
  // The numbers are read from YouTube again first, the Shorts on it too, so the picks go by how the audience watches now.
  if ((await readShorts(board)).setup.video) {
    ctx.step('Reading the video and its Shorts from YouTube…');
    const { refreshYoutube } = await import('./shorts-youtube.ts');
    await refreshYoutube(board).catch(e => ctx.step(`YouTube could not be read (${(e as Error).message}): going by its numbers as last read.`));
  }
  const up = await readUpload(board);
  if (!mainCurve(up.state.setup.curves)) throw fail(409, 'Link the video on the YouTube tab first: its retention is read from YouTube.');
  const count = Math.min(MAX_SHORTS, Math.max(1, Math.round(request.count ?? 3))), note = (request.note ?? '').trim(), passes = Math.min(MAX_PASSES, Math.max(0, Math.round(request.passes ?? 0)));
  ctx.step('Choosing the moments…');
  const kept = up.pieces.filter(isBoardPiece), bounds = { start: Math.min(...kept.map(p => p.from)), end: Math.max(...kept.map(p => p.to)), cues: up.cues };
  const value = await askJson(ctx, request, [{ role: 'system', content: PICK_SYSTEM }, { role: 'user', content: pickPrompt(up, count, note, request.loop) }],
    v => normalizePicks(v, bounds).length > 0, 'Shorts (each needs from and to inside the uploaded video)');
  const picks = normalizePicks(value, bounds).slice(0, count);
  let made = 0;
  const unlooped: string[] = [];
  for (const [i, pick] of picks.entries()) {
    ctx.progress?.(i, picks.length, 'Shorts');
    ctx.step(`Framing ${i + 1} of ${picks.length}: ${pick.title}`);
    const id = newId(), spent = ctx.spent(), segments = [{ from: pick.from, to: pick.to }];
    ctx.on?.(id);
    const framed = await writeCamera(ctx, up, id, { ...pick, segments }, request, [], note);
    const plan: ShortPlan = { id, title: pick.title, hook: pick.hook, why: pick.why, segments, camera: framed.camera, cameraWhy: framed.cameraWhy, measured: framed.measured, sheets: framed.sheets,
      created: Date.now(), engine: request.engine, model: request.model, cost: ctx.spent() - spent };
    await updateShorts(board, s => ({ ...s, shorts: [plan, ...s.shorts] }));
    made++;
    for (let pass = 1; pass <= passes; pass++) if (!await reviewPass(ctx, { ...up, state: await readShorts(board) }, id, pass, request, note)) break;
    if (request.loop) {
      const { makeLoop } = await import('./shorts-loop.ts');
      // One that will not loop is kept as it is; the rest are still made, and the run says which at its end.
      await makeLoop(board, { ...request, id }, ctx).catch(e => { if (ctx.signal.aborted) throw e; unlooped.push(`“${pick.title}”: ${(e as Error).message}`); });
    }
  }
  if (unlooped.length) throw new Error(`${made} made, ${unlooped.length} without a loop. ${unlooped.join(' ')}`);
  return made;
}

/** Review passes on one Short, until the reviewer finds it ready or the passes run out. */
export async function reviewShort(board: string, request: ShortsReviewRequest, ctx: RunContext): Promise<number> {
  const up = await readUpload(board), plan = up.state.shorts.find(p => p.id === request.id);
  if (!plan) throw fail(404, 'That Short is gone. Reload the page.');
  const first = (plan.passes?.at(-1)?.pass ?? 0) + 1, passes = Math.min(MAX_PASSES, Math.max(1, Math.round(request.passes)));
  let made = 0;
  for (let pass = first; pass < first + passes; pass++) {
    ctx.progress?.(made, passes, passes === 1 ? 'pass' : 'passes');
    if (!await reviewPass(ctx, { ...up, state: await readShorts(board) }, plan.id, pass, request, (request.note ?? '').trim())) break;
    made++;
  }
  // A loop lies on the cut it was voiced for: a cut the editor changed is voiced again.
  if (plan.loop) {
    const { makeLoop, loopStale } = await import('./shorts-loop.ts'), now = (await readShorts(board)).shorts.find(p => p.id === plan.id);
    if (now && loopStale(plan, now)) await makeLoop(board, { ...request, note: undefined }, ctx);
  }
  return made;
}

/** A new camera for one Short by its open comments; its cut stays. */
export async function reframeShort(board: string, request: ShortsReframeRequest, ctx: RunContext): Promise<number> {
  const up = await readUpload(board), plan = up.state.shorts.find(p => p.id === request.id);
  if (!plan) throw fail(404, 'That Short is gone. Reload the page.');
  const open = (plan.comments ?? []).filter(c => !c.done), spent = ctx.spent();
  ctx.step(`Framing “${plan.title}” again${open.length ? ` by ${open.length} comment${open.length > 1 ? 's' : ''}` : ''}…`);
  const framed = await writeCamera(ctx, up, plan.id, plan, request, open.map(c => ({ at: c.at, text: c.text, who: c.by === 'reviewer' ? 'the reviewer' : 'the creator' })), (request.note ?? '').trim(), plan.camera);
  const answered = new Set(open.map(c => c.id)), now = Date.now();
  await changeShort(board, plan.id, p => ({
    ...p, camera: framed.camera, cameraWhy: framed.cameraWhy, measured: framed.measured, sheets: framed.sheets, engine: request.engine, model: request.model, cost: (p.cost ?? 0) + ctx.spent() - spent,
    comments: (p.comments ?? []).map(c => answered.has(c.id) ? { ...c, done: now } : c),
  }));
  return 1;
}

interface Live extends ShortsJob { controller: AbortController; cost: number }
const jobs = new Map<string, Live>();
const lasts = new Map<string, ShortsDone>();
const publicJob = ({ controller: _, cost, ...j }: Live): ShortsJob => ({ ...j, ...(cost && { cost: Math.round(cost * 100) / 100 }) });

export const shortsStatus = (board: string): ShortsStatus => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};

export function cancelShorts(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

/** A run in the API process, one per board, followed by the page through …/shorts/status. */
function begin(board: string, kind: ShortsJob['kind'], title: string, work: (ctx: RunContext) => Promise<number>, short?: string): ShortsJob {
  if (jobs.has(board)) throw fail(409, 'A Shorts run is already going for this storyboard. Wait for it or stop it.');
  const job: Live = { id: newId(), kind, title, step: 'Starting…', started: Date.now(), ...(short && { short }), controller: new AbortController(), cost: 0 };
  jobs.set(board, job);
  lasts.delete(board);
  const ctx: RunContext = {
    signal: job.controller.signal, spend: c => { job.cost += c; }, step: s => { job.step = s; }, spent: () => job.cost,
    progress: (done, of, unit) => { job.progress = { done, of, unit }; }, on: id => { job.short = id; },
  };
  const finish = (ok: boolean, made: number, error?: string) => {
    lasts.set(board, { id: job.id, kind, ok, ...(error && { error }), finished: Date.now(), seconds: (Date.now() - job.started) / 1000, ...(job.cost && { cost: job.cost }), ...(made && { made }) });
    jobs.delete(board);
  };
  hold(work(ctx).then(made => finish(true, made), e => finish(false, 0, job.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message))));
  return publicJob(job);
}

const titleOf = async (board: string, id: string) => (await readShorts(board)).shorts.find(p => p.id === id)?.title ?? 'a Short';
export const startSuggest = async (board: string, request: ShortsSuggestRequest) => {
  await readStoryboard(board);
  const n = Math.min(MAX_SHORTS, Math.max(1, Math.round(request.count ?? 3)));
  return begin(board, 'suggest', `Suggesting ${n} Short${n === 1 ? '' : 's'}`, ctx => suggestShorts(board, request, ctx));
};
export const startReview = async (board: string, request: ShortsReviewRequest) => { await readStoryboard(board); return begin(board, 'review', `Reviewing and editing “${await titleOf(board, request.id)}”`, ctx => reviewShort(board, request, ctx), request.id); };
export const startReframe = async (board: string, request: ShortsReframeRequest) => { await readStoryboard(board); return begin(board, 'reframe', `Framing “${await titleOf(board, request.id)}” again`, ctx => reframeShort(board, request, ctx), request.id); };
export const startLoop = async (board: string, request: ShortsLoopRequest) => {
  await readStoryboard(board);
  const { makeLoop } = await import('./shorts-loop.ts');
  return begin(board, 'loop', `Voicing the loop of “${await titleOf(board, request.id)}”`, ctx => makeLoop(board, request, ctx), request.id);
};
