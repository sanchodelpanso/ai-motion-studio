// The board's long video published to YouTube from the studio: a whole-board export sent up with the title,
// description (chapters and hashtags in it) and tags written on the YouTube tab, and a custom thumbnail if one is
// given. A job in the API process like a Short's upload (tools/shorts-publish.ts), so it carries on when the page
// closes: the file sent in pieces, YouTube's processing followed, the thumbnail set, then the board linked to its new
// video (its edits back to the whole board, since the whole board is what went up) and the video's numbers read.
import { existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Privacy, UploadJob, UploadStep } from '../src/storyboard/shorts.ts';
import { tagsWithinLimit } from '../src/storyboard/tag-explorer.ts';
import { wholeBoardExport } from '../src/storyboard/youtube.ts';
import { hold } from './busy.ts';
import { fail } from './http.ts';
import { RENDERS_DIR } from './paths.ts';
import { PRIVACIES } from './shorts-publish.ts';
import { linkVideo } from './shorts-youtube.ts';
import { updateShorts } from './shorts.ts';
import { readStoryboard } from './storyboard-store.ts';
import { VIDEO_DIR } from './video-export.ts';
import { setThumbnail, uploadVideo, videoState } from './youtube-api.ts';

const THUMB_DIR = path.join(RENDERS_DIR, 'youtube');
/** YouTube refuses a title or description with angle brackets in it. */
const plain = (s: string) => s.replace(/[<>]/g, '');

interface LiveUpload extends UploadJob { controller: AbortController }
const uploads = new Map<string, LiveUpload>();
const lastUploads = new Map<string, UploadJob>();
const publicUpload = ({ controller: _, ...j }: LiveUpload): UploadJob => j;

export const videoUploadStatus = (board: string) => {
  const job = uploads.get(board);
  return { job: job ? publicUpload(job) : null, last: lastUploads.get(board) ?? null };
};

export function cancelVideoUpload(board: string) {
  const job = uploads.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export interface VideoUploadRequest {
  file: string; title: string; description: string; tags: string[]; privacy: Privacy;
  /** A JPG or PNG of at most 2 MB, base64. */
  thumbnail?: { type: 'image/jpeg' | 'image/png'; data: string };
}

/** What the page sent, checked: the field that is wrong is said. */
export function videoUploadErrors(b: Record<string, unknown>): string[] {
  const out: string[] = [];
  const extra = Object.keys(b).filter(k => !['file', 'title', 'description', 'tags', 'privacy', 'thumbnail'].includes(k));
  if (extra.length) out.push(`Unknown fields: ${extra.join(', ')}.`);
  if (typeof b.file !== 'string') out.push('file is one of the board\'s exports.');
  if (typeof b.title !== 'string' || !b.title.trim()) out.push('Give the video a title.');
  if (typeof b.description !== 'string') out.push('description is text (it can be empty).');
  if (!Array.isArray(b.tags) || b.tags.some(t => typeof t !== 'string')) out.push('tags is a list of strings.');
  if (!PRIVACIES.includes(b.privacy as Privacy)) out.push('privacy is private, unlisted or public.');
  if (b.thumbnail !== undefined) {
    const t = b.thumbnail as Record<string, unknown> | null;
    if (!t || (t.type !== 'image/jpeg' && t.type !== 'image/png') || typeof t.data !== 'string') out.push('thumbnail is {type: image/jpeg or image/png, data: base64}.');
  }
  return out;
}

/** Sends the board's export to YouTube as a new video; one long-video upload at a time per board. */
export async function startVideoUpload(board: string, request: VideoUploadRequest): Promise<UploadJob> {
  if (uploads.has(board)) throw fail(409, 'This video is already uploading: wait for it or stop it.');
  const doc = await readStoryboard(board);
  if (!/^[\w.@-]+\.mp4$/.test(request.file) || !wholeBoardExport(board, request.file, (doc.dubs ?? []).map(d => d.id)))
    throw fail(400, 'Pick an export of the whole board (not a scene, a chapter or a review copy).');
  const file = path.join(VIDEO_DIR, request.file);
  if (!existsSync(file)) throw fail(404, 'That export is gone: export the video again.');
  const title = plain(request.title).trim().slice(0, 100);
  if (!title) throw fail(400, 'Give the video a title.');
  const tags = tagsWithinLimit(request.tags.map(t => t.replace(/[<>,]/g, ' ').replace(/\s+/g, ' ').trim()).filter(t => t.length >= 2 && t.length <= 70));

  let thumb: string | undefined;
  if (request.thumbnail) {
    const bytes = Buffer.from(request.thumbnail.data, 'base64');
    if (!bytes.length) throw fail(400, 'The thumbnail is empty.');
    if (bytes.length > 2 * 1024 * 1024) throw fail(400, 'YouTube takes thumbnails of at most 2 MB.');
    await mkdir(THUMB_DIR, { recursive: true });
    thumb = path.join(THUMB_DIR, `${board}-thumbnail.${request.thumbnail.type === 'image/png' ? 'png' : 'jpg'}`);
    await writeFile(thumb, bytes);
  }

  const step = (s: UploadStep['id']): UploadStep => ({ id: s, state: 'pending' });
  const job: LiveUpload = {
    id: Date.now().toString(36), title, file: request.file, bytes: statSync(file).size, sent: 0, started: Date.now(),
    steps: [step('upload'), step('process'), ...(thumb ? [step('thumbnail')] : []), step('link')], requested: request.privacy, controller: new AbortController(),
  };
  uploads.set(board, job);
  lastUploads.delete(board);
  const at = (s: UploadStep['id']) => job.steps.find(x => x.id === s)!;
  const begin = (s: UploadStep['id'], detail: string) => Object.assign(at(s), { state: 'active', detail, started: Date.now() });
  const done = (s: UploadStep['id'], detail: string, state: UploadStep['state'] = 'done') => Object.assign(at(s), { state, detail, ended: Date.now() });
  const sleep = (ms: number) => new Promise<void>((r, j) => { const t = setTimeout(r, ms); job.controller.signal.addEventListener('abort', () => { clearTimeout(t); j(new Error('Stopped.')); }, { once: true }); });

  const work = (async () => {
    begin('upload', 'Starting the upload…');
    const sent = await uploadVideo(file, { title, description: plain(request.description).slice(0, 5000), tags, privacy: request.privacy }, (n, total) => {
      job.sent = n;
      at('upload').detail = `${(n / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`;
    }, job.controller.signal);
    job.videoId = sent.id;
    job.privacy = sent.privacy;
    done('upload', `${(job.bytes / 1e6).toFixed(1)} MB sent · video ${sent.id}`);

    // A long video takes YouTube a few minutes to tens of minutes; past ~20 minutes it carries on there by itself.
    begin('process', 'YouTube is processing it…');
    for (let i = 0; ; i++) {
      const s = await videoState(sent.id);
      job.privacy = s.privacy;
      if (s.uploadStatus === 'processed' || s.processing === 'succeeded') break;
      if (s.uploadStatus === 'rejected' || s.uploadStatus === 'failed' || s.processing === 'failed' || s.processing === 'terminated')
        throw new Error(`YouTube did not take it: ${s.rejectionReason ?? s.failureReason ?? s.processing ?? s.uploadStatus}.`);
      if (i > 240) { at('process').detail = 'Still processing on YouTube: it carries on there.'; break; }
      at('process').detail = `YouTube is processing it${s.processing ? ` (${s.processing})` : ''}…`;
      await sleep(5000);
    }
    done('process', job.privacy && job.privacy !== request.privacy ? `Processed · YouTube set it to ${job.privacy}` : `Processed · ${job.privacy ?? request.privacy}`);

    // A thumbnail YouTube refuses (an unverified channel cannot set custom ones) does not undo the upload.
    if (thumb) {
      begin('thumbnail', 'Setting the thumbnail…');
      try { await setThumbnail(sent.id, thumb); done('thumbnail', 'Thumbnail set'); }
      catch (e) { done('thumbnail', `Not set: ${(e as Error).message} Set it in Studio.`, 'failed'); }
    }

    begin('link', 'Linking it to the board and reading its numbers…');
    try {
      await linkVideo(board, sent.id);
      await updateShorts(board, s => { const { pieces: _, length: __, ...setup } = s.setup; return { ...s, setup: { ...setup, offset: 0, updated: Date.now() } }; });
      done('link', 'Linked: its numbers and retention show on On YouTube');
    } catch (e) { done('link', `Not linked: ${(e as Error).message} Pick it on On YouTube.`, 'failed'); }
  })();

  hold(work.then(() => {
    job.ok = true;
  }, e => {
    job.ok = false;
    job.error = job.controller.signal.aborted ? 'Stopped.' : (e as Error).message;
    const active = job.steps.find(s => s.state === 'active');
    if (active) Object.assign(active, { state: 'failed', detail: job.error, ended: Date.now() });
  }).finally(() => {
    job.finished = Date.now();
    lastUploads.set(board, publicUpload(job));
    uploads.delete(board);
  }));
  return publicUpload(job);
}
