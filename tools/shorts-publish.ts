// A Short published to YouTube from the studio: what it goes up with (the model drafts a title, a description, tags and
// hashtags from what is said in it; TubeBuddy scores the tags, in the page), and the upload itself, a job in the API
// process so it carries on when the page closes: the export's MP4 sent to YouTube in pieces, YouTube's processing
// followed, then the Short linked to its new video and its numbers read (tools/youtube-api.ts, shorts-youtube.ts).
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { ChatMessage } from '../src/agents/ollama.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { shortDuration, shortLabel, type Privacy, type PublishTag, type ShortPublish, type UploadJob, type UploadStep } from '../src/storyboard/shorts.ts';
import { normalizeTags, tagsWithinLimit } from '../src/storyboard/tag-explorer.ts';
import { cleanHashtag } from '../src/storyboard/youtube.ts';
import { hold } from './busy.ts';
import { engineClient } from './engine-client.ts';
import { fail } from './http.ts';
import { linkShort } from './shorts-youtube.ts';
import { shortScript, updateShorts } from './shorts.ts';
import { VIDEO_DIR } from './video-export.ts';
import { uploadVideo, videoState } from './youtube-api.ts';

export const PRIVACIES: Privacy[] = ['private', 'unlisted', 'public'];
/** YouTube refuses a title or description with angle brackets in it. */
const plain = (s: string) => s.replace(/[<>]/g, '');

/** A publish draft as sent: title and description within YouTube's limits, tags of 2–70 characters, a known privacy. */
export function cleanPublish(raw: unknown): ShortPublish {
  const o = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null;
  const tags: PublishTag[] = (Array.isArray(o.tags) ? o.tags : []).slice(0, 60).flatMap(t => {
    const r = t && typeof t === 'object' ? t as Record<string, unknown> : {};
    const tag = typeof r.tag === 'string' ? r.tag.replace(/[<>,]/g, ' ').replace(/\s+/g, ' ').trim() : '';
    if (tag.length < 2 || tag.length > 70) return [];
    return [{ tag, on: r.on !== false, ...(r.weighted !== undefined && { weighted: num(r.weighted) }), ...(typeof r.rating === 'string' && { rating: r.rating.slice(0, 40) }),
      ...(r.volume !== undefined && { volume: num(r.volume) }), ...(r.competition !== undefined && { competition: num(r.competition) }), ...(typeof r.error === 'string' && { error: r.error.slice(0, 200) }) }];
  });
  const seen = new Set<string>();
  return {
    title: typeof o.title === 'string' ? plain(o.title).slice(0, 100) : '',
    description: typeof o.description === 'string' ? plain(o.description).slice(0, 5000) : '',
    tags: tags.filter(t => { const k = t.tag.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }),
    ...(Array.isArray(o.titles) && { titles: o.titles.filter((t): t is string => typeof t === 'string').map(t => plain(t).slice(0, 100)).slice(0, 5) }),
    privacy: PRIVACIES.includes(o.privacy as Privacy) ? o.privacy as Privacy : 'public',
    ...(typeof o.file === 'string' && /^[\w.@-]+\.mp4$/.test(o.file) && { file: o.file }),
    updated: Date.now(),
  };
}

const WRITE_SYSTEM = `You write what a YouTube Short goes up with, from what is said in it. Return one JSON object only:
{"titles": ["...", "...", "..."], "description": "...", "tags": ["...", ...], "hashtags": ["#...", "#...", "#..."]}
titles: three, each at most 60 characters, curious and concrete, true to the clip; the first your best. A question or a surprising claim beats a label; no clickbait, no emoji, no hashtags in titles.
description: two or three short lines. The first line hooks (it shows under the Short); then one line saying it is from the full video, ending with the full video's link exactly as given. No hashtags (they come after).
tags: 15 to 20 search phrases a viewer would type to find this topic (2–6 words each, under 70 characters): exact topic phrases, beginner questions, the concepts it explains, names it says. No hashtags, no duplicates, nothing it does not say.
hashtags: three, one word each, the topic first.`;

export interface PublishWriteRequest { engine: string; model: string; effort?: string }
export interface PublishWriting { titles: string[]; description: string; tags: string[]; hashtags: string[]; engine: string; model: string; cost?: number; seconds: number }

/** The model's draft for a Short's upload, from its lines, its title and hook, and the long video it comes from. */
export async function writePublish(board: string, id: string, request: PublishWriteRequest): Promise<PublishWriting> {
  const { doc, plan, video, said } = await shortScript(board, id), started = Date.now();
  const link = video ? `https://youtu.be/${video.id}` : '';
  const messages: ChatMessage[] = [{ role: 'system', content: WRITE_SYSTEM }, { role: 'user', content: [
    `SHORT: "${plan.title}", ${shortDuration(plan.segments).toFixed(0)} s. Hook: ${plan.hook}`,
    `WHAT IS SAID IN IT:\n${said || '(no words)'}`,
    `THE FULL VIDEO: "${video?.title ?? doc.title}"${link ? ` ${link}` : ''}`,
    `THE VIDEO'S CHAPTERS: ${doc.chapters.map(c => c.title).join('; ')}`,
  ].join('\n\n') }];
  const client = engineClient(request.engine, { effort: request.effort });
  const reply = await client.chat({ model: request.model, messages, temperature: 0.7, numCtx: 32_768, numPredict: 3_000 });
  const v = (extractJson(reply.content) ?? {}) as Record<string, unknown>;
  const titles = (Array.isArray(v.titles) ? v.titles : []).filter((t): t is string => typeof t === 'string').map(t => plain(t).trim().slice(0, 100)).filter(Boolean).slice(0, 3);
  const description = typeof v.description === 'string' ? plain(v.description).trim().slice(0, 4500) : '';
  const tags = normalizeTags({ tags: v.tags }, 25);
  const hashtags = (Array.isArray(v.hashtags) ? v.hashtags : []).map(cleanHashtag).filter(Boolean).slice(0, 3);
  if (!titles.length || !tags.length) throw fail(422, 'The model\'s draft had no titles or tags. Try again.');
  return { titles, description, tags, hashtags, engine: request.engine, model: request.model, ...(reply.cost && { cost: reply.cost }), seconds: (Date.now() - started) / 1000 };
}

// ---- The upload ----

interface LiveUpload extends UploadJob { controller: AbortController }
const uploads = new Map<string, LiveUpload>();
const lastUploads = new Map<string, UploadJob>();
const publicUpload = ({ controller: _, ...j }: LiveUpload): UploadJob => j;

export const uploadStatus = (board: string) => {
  const job = uploads.get(board);
  return { job: job ? publicUpload(job) : null, last: lastUploads.get(board) ?? null };
};

export function cancelUpload(board: string) {
  const job = uploads.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export interface UploadRequest { file: string; title: string; description: string; tags: string[]; privacy: Privacy }

/** Sends a Short's export to YouTube as a new video; one upload at a time per board. */
export async function startUpload(board: string, id: string, request: UploadRequest): Promise<UploadJob> {
  if (uploads.has(board)) throw fail(409, 'An upload is already going for this storyboard: wait for it or stop it.');
  const { plan } = await shortScript(board, id);
  if (!/^[\w.@-]+\.mp4$/.test(request.file) || !request.file.startsWith(shortLabel(board, id))) throw fail(400, 'Pick one of this Short\'s exports.');
  const file = path.join(VIDEO_DIR, request.file);
  if (!existsSync(file)) throw fail(404, 'That export is gone: export the Short again.');
  const title = plain(request.title).trim().slice(0, 100);
  if (!title) throw fail(400, 'Give the Short a title.');
  if (!PRIVACIES.includes(request.privacy)) throw fail(400, 'privacy is private, unlisted or public.');
  const tags = tagsWithinLimit(request.tags.map(t => t.replace(/[<>,]/g, ' ').trim()).filter(t => t.length >= 2 && t.length <= 70));
  const step = (s: UploadStep['id']): UploadStep => ({ id: s, state: 'pending' });
  const job: LiveUpload = {
    id: Date.now().toString(36), short: id, title, file: request.file, bytes: statSync(file).size, sent: 0, started: Date.now(),
    steps: [step('upload'), step('process'), step('link')], requested: request.privacy, controller: new AbortController(),
  };
  uploads.set(board, job);
  lastUploads.delete(board);
  const at = (s: UploadStep['id']) => job.steps.find(x => x.id === s)!;
  const begin = (s: UploadStep['id'], detail: string) => Object.assign(at(s), { state: 'active', detail, started: Date.now() });
  const done = (s: UploadStep['id'], detail: string) => Object.assign(at(s), { state: 'done', detail, ended: Date.now() });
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

    // YouTube processes a Short in seconds to a few minutes; it says when, or why it would not.
    begin('process', 'YouTube is processing it…');
    for (let i = 0; ; i++) {
      const s = await videoState(sent.id);
      job.privacy = s.privacy;
      if (s.uploadStatus === 'processed' || s.processing === 'succeeded') break;
      if (s.uploadStatus === 'rejected' || s.uploadStatus === 'failed' || s.processing === 'failed' || s.processing === 'terminated')
        throw new Error(`YouTube did not take it: ${s.rejectionReason ?? s.failureReason ?? s.processing ?? s.uploadStatus}.`);
      if (i > 120) { at('process').detail = 'Still processing on YouTube: it carries on there.'; break; }
      at('process').detail = `YouTube is processing it${s.processing ? ` (${s.processing})` : ''}…`;
      await sleep(5000);
    }
    done('process', job.privacy && job.privacy !== request.privacy ? `Processed · YouTube set it to ${job.privacy}` : `Processed · ${job.privacy ?? request.privacy}`);

    begin('link', 'Linking it to the Short and reading its numbers…');
    await linkShort(board, id, sent.id);
    await updateShorts(board, st => ({ ...st, shorts: st.shorts.map(p => p.id === id ? { ...p, publish: { ...(p.publish ?? cleanPublish({})), title, privacy: request.privacy, file: request.file, updated: Date.now(), uploaded: { videoId: sent.id, at: Date.now(), requested: request.privacy, privacy: job.privacy ?? request.privacy } } } : p) }));
    done('link', 'Linked: its numbers show in the Shorts list');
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
  void plan;
  return publicUpload(job);
}
