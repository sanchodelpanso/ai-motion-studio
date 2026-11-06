// What an agent run reports, shared by the tool loop (tools/mcp-agent.ts), the CLI runners
// (tools/cli-agent.ts) and the page that shows the log. Kept in src/ so the browser can import it
// without pulling in any Node-only module.
export type AgentEvent =
  | { type: 'step'; step: number; of: number }
  | { type: 'text'; text: string }
  // (id: the call's, where the runner's stream gives one, so a result finds its call when calls run side by side)
  | { type: 'tool'; name: string; arguments: Record<string, unknown>; id?: string }
  | { type: 'result'; name: string; ok: boolean; summary: string; detail: string; images: number; id?: string }
  | { type: 'retry'; attempt: number; message: string }
  | { type: 'done'; reason: 'answered' | 'out-of-steps' | 'stopped'; text: string };

/**
 * What the model is producing right now, between the events above: a model can think, or write out a large
 * tool call, for minutes without finishing a message. `chars` counts what it has produced of this block so far.
 */
export interface AgentProgress { phase: 'thinking' | 'writing' | 'answering'; tool?: string; chars: number }

/**
 * What a Blender script call was about, for a one-line log: its first comment, else its first line of code.
 * Agents open a step with a comment ("# Phone body: rounded slab with a bevel"), which says it best.
 */
export function scriptHeadline(code: string, max = 90): string {
  const lines = code.split('\n').map(l => l.trim()).filter(Boolean);
  const line = (lines.find(l => l.startsWith('#') && l.replace(/^#+/, '').trim()) ?? lines[0] ?? '').replace(/^#+\s*/, '');
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/** Where a look at a shot was taken: "at 2.5, 8 s · frames 1, 76". */
export function viewedAt(a: Record<string, unknown>): string {
  const times = Array.isArray(a.times) ? `${(a.times as number[]).join(', ')} s` : '', frames = Array.isArray(a.frames) ? `frames ${(a.frames as number[]).join(', ')}` : '';
  return times || frames ? `at ${[times, frames].filter(Boolean).join(' · ')}` : '';
}
