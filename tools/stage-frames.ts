// Pictures of a board's HTML stage (doc.stage: a 1920 × 1080 page whose window.__stage.seek(t) draws the video at t
// seconds), for the video export (src/storyboard/export-video.ts), which draws every frame on its own canvas and
// cannot draw another page into it. The take's page is opened in the API's own browser (motion/page.ts), seeked to
// each time asked for and photographed; one page per take and size, kept while frames are asked for and closed after a
// minute without. Calls on one page wait their turn, so two exports never seek each other's page.
import type { Page } from 'playwright';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { fail } from './http.ts';
import { studioPage } from './motion/page.ts';

const STAGE_W = 1920, STAGE_H = 1080, IDLE_MS = 60_000;
/** A take's src: a page of this checkout, served by the dev server (never another site). */
const SRC = /^\/(?!\/)[\w.~/-]+\.html$/;

interface Open { page: Promise<Page>; turn: Promise<unknown>; idle?: ReturnType<typeof setTimeout> }
const pages = new Map<string, Open>();

type StageWindow = Window & { __stage?: { ready?: unknown; seek(t: number): void } };

async function openStage(src: string, scale: number): Promise<Page> {
  const p = await studioPage(src, { width: STAGE_W, height: STAGE_H }, scale), errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  // a page may put its stage on its window after it loads (once its data is fetched), as the player waits for it too
  const found = await p.waitForFunction(() => !!(window as StageWindow).__stage, null, { timeout: 30_000 }).then(() => true, () => false);
  if (!found) { await p.close().catch(() => {}); throw new Error(`The stage ${src} put no window.__stage on its page. ${errors.join('; ')}`); }
  await p.evaluate(async () => { await (window as StageWindow).__stage!.ready; await document.fonts.ready; });
  return p;
}

/** The take that plays: the one asked for, else the first (as the player's "Stage take" does). */
export function stageTakeOf(doc: StoryboardDoc, take?: string) {
  const t = doc.stage?.takes.find(k => k.id === take) ?? doc.stage?.takes[0];
  if (!t) throw fail(404, `The storyboard "${doc.id}" has no HTML stage.`);
  if (!SRC.test(t.src)) throw fail(400, `The stage take "${t.id}" is not a page of this checkout (${t.src}).`);
  return t;
}

/**
 * The stage of take `src` at each of `times` (seconds on the video's clock), `width` px wide (the page is drawn at
 * that many device pixels, not scaled afterwards), as JPEG data URLs in the same order.
 */
export async function stageFrames(src: string, times: number[], width: number, quality: number): Promise<string[]> {
  const scale = width / STAGE_W, key = `${src}@${scale}`;
  let open = pages.get(key);
  if (!open) {
    open = { page: openStage(src, scale), turn: Promise.resolve() };
    pages.set(key, open);
    open.page.catch(() => { if (pages.get(key) === open) pages.delete(key); });
  }
  const o = open;
  if (o.idle) clearTimeout(o.idle);
  const run = o.turn.then(async () => {
    const page = await o.page, out: string[] = [];
    for (const t of times) {
      await page.evaluate(async t => {
        (window as StageWindow).__stage!.seek(t);
        const waiting = [...document.images].filter(i => !i.complete);
        await Promise.all(waiting.map(i => i.decode().catch(() => {})));
      }, t);
      out.push(`data:image/jpeg;base64,${(await page.screenshot({ type: 'jpeg', quality })).toString('base64')}`);
    }
    return out;
  });
  // the next call waits for this one, whether or not it worked; a page that broke is opened again next time
  o.turn = run.catch(async () => { if (pages.get(key) === o) pages.delete(key); await (await o.page.catch(() => null))?.close().catch(() => {}); });
  try { return await run; } finally {
    o.idle = setTimeout(() => {
      if (pages.get(key) !== o) return;
      pages.delete(key);
      void o.turn.then(() => o.page).then(p => p.close()).catch(() => {});
    }, IDLE_MS);
  }
}
