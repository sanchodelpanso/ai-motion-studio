// What an agent run reports, shared by the tool loop (tools/mcp-agent.ts), the CLI runners
// (tools/cli-agent.ts) and the page that shows the log. Kept in src/ so the browser can import it
// without pulling in any Node-only module.
export type AgentEvent =
  | { type: 'step'; step: number; of: number }
  | { type: 'text'; text: string }
  | { type: 'tool'; name: string; arguments: Record<string, unknown> }
  | { type: 'result'; name: string; ok: boolean; summary: string; detail: string; images: number }
  | { type: 'retry'; attempt: number; message: string }
  | { type: 'done'; reason: 'answered' | 'out-of-steps' | 'stopped'; text: string };

/**
 * What the model is producing right now, between the events above: a model can think, or write out a large
 * tool call, for minutes without finishing a message. `chars` counts what it has produced of this block so far.
 */
export interface AgentProgress { phase: 'thinking' | 'writing' | 'answering'; tool?: string; chars: number }
