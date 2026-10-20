// The training log (tools/training-log.ts) read back as samples: each time an agent wrote drawing code (a chat's
// sketch, stills drawn from sketch code), what it was asked, the code, the pictures it drew, and what became of it.
import type { TrainingOutcome, TrainingRecord } from './training-log.ts';
import { codeHash } from './training-log.ts';

export interface CodeSample {
  /** <record id>:<tool call id>: the record holds the whole conversation up to it. */
  id: string; record: string; at: number; engine: string; model: string; source: string; board?: string;
  tool: string;
  /** What the creator said in the turn, with where they were. */
  prompt: string;
  /** The call's other arguments: title, about, scenes, look, the moment drawn… */
  args: Record<string, unknown>;
  code: string; codeHash: string;
  ok: boolean; error?: string;
  /** Pictures the code drew, as files under renders/training/. */
  images: string[];
  asset?: string;
  /**
   * approved: made a scene's drawing as it is; undone: that taken back; replaced: drawn again (replace) after it;
   * failed: it did not draw (error says why); none: nothing known, or it was not drawn for another reason (error).
   */
  verdict: 'approved' | 'undone' | 'replaced' | 'failed' | 'none';
}

type Block = { type?: string; id?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; is_error?: boolean; content?: unknown };
type Message = { type?: string; message?: { content?: Block[] } };

/** A record recorded before events were: its text log, each event pretty-printed after a timestamp line. */
export function eventsFromLogs(logs: string): unknown[] {
  const out: unknown[] = [];
  for (const part of logs.split(/\n\[\d{4}-\d\d-\d\dT[^\]\n]+\]\n/)) {
    const end = part.indexOf('\n}');
    if (!part.startsWith('{') || end < 0) continue;
    try { out.push(JSON.parse(part.slice(0, end + 2))); } catch { /* not a whole event */ }
  }
  return out;
}

const picturesIn = (content: unknown): string[] => !Array.isArray(content) ? [] : content.flatMap((c: { type?: string; data?: unknown; source?: { data?: unknown } }) => {
  const data = c?.type === 'image' ? c.source?.data ?? c.data : undefined;
  return typeof data === 'string' && data.startsWith('images/') ? [data] : [];
});
const textIn = (content: unknown) => typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((c: { text?: unknown }) => (typeof c?.text === 'string' ? c.text : '')).join('\n') : '';

export function codeSamples(records: TrainingRecord[], outcomes: TrainingOutcome[], assetImage?: (board: string, asset: string, code: string) => string | undefined): CodeSample[] {
  const samples: CodeSample[] = [];
  for (const r of [...records].sort((a, b) => a.started - b.started)) {
    const events = (r.events ?? (r.logs ? eventsFromLogs(r.logs) : [])) as Message[];
    const prompt = typeof (r.input as { prompt?: unknown })?.prompt === 'string' ? (r.input as { prompt: string }).prompt : '';
    const results = new Map<string, Block>();
    for (const e of events) if (e.type === 'user') for (const b of e.message?.content ?? []) if (b.type === 'tool_result' && b.tool_use_id) results.set(b.tool_use_id, b);
    const seen = new Set<string>();
    for (const e of events) {
      if (e.type !== 'assistant') continue;
      for (const b of e.message?.content ?? []) {
        if (b.type !== 'tool_use' || !b.id || seen.has(b.id) || typeof b.input?.code !== 'string') continue;
        seen.add(b.id);
        const { code, ...args } = b.input as { code: string } & Record<string, unknown>, res = results.get(b.id), said = textIn(res?.content);
        const ok = !!res && !res.is_error, board = typeof args.board === 'string' ? args.board : r.board;
        const asset = typeof args.replace === 'string' ? args.replace : /saved as asset ([\w-]+)/.exec(said)?.[1];
        const images = picturesIn(res?.content);
        const known = !images.length && ok && board && asset ? assetImage?.(board, asset, code) : undefined;
        samples.push({
          id: `${r.id}:${b.id}`, record: r.id, at: r.started, engine: r.engine, model: r.model, source: r.source, ...(board && { board }),
          tool: (b.name ?? '').split('__').pop()!, prompt, args, code, codeHash: codeHash(code), ok, ...(!ok && { error: res ? said : 'No answer from the tool.' }),
          // Only code that did not draw failed: one the app could not save (a full board) or the tool refused is not judged.
          images: known ? [known] : images, ...(asset && { asset }), verdict: !ok && /did not draw/i.test(said) ? 'failed' : 'none',
        });
      }
    }
  }
  // What the creator did with it, the latest word on each code; else a sketch drawn again after it was replaced.
  const last = new Map<string, TrainingOutcome>();
  for (const o of [...outcomes].sort((a, b) => a.at - b.at)) last.set(o.code, o);
  for (const [k, s] of samples.entries()) {
    if (!s.ok) continue;
    const o = last.get(s.codeHash);
    if (o) s.verdict = o.verdict;
    else if (s.asset && samples.slice(k + 1).some(n => n.ok && n.asset === s.asset && n.board === s.board && n.tool === 'sketch')) s.verdict = 'replaced';
  }
  return samples;
}
