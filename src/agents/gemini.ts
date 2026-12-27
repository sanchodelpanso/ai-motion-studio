// Gemini through the local Gemini CLI, the third subscription CLI beside Claude Code and Codex. The wire
// protocol to the dev server is the Codex one (thinking, text, done, error as NDJSON), so its reader is reused.
import { toCodexTurn, readCodexStream, type CodexStreamEvent, type CodexTurn } from './codex.ts';
import type { ChatClient, ChatRequest, ChatResult } from './ollama.ts';

export const GEMINI_DEFAULT_MODEL = 'default';
export interface GeminiModel { id: string; label: string; note: string }
/** Which models a sign-in may use depends on the plan, so "default" lets the CLI choose and is the safe pick. */
export const GEMINI_MODELS: readonly GeminiModel[] = [
  { id: GEMINI_DEFAULT_MODEL, label: 'Gemini default', note: 'the CLI chooses' },
  { id: 'gemini-4-neon-high', label: 'Gemini 4 Neon (High)', note: 'newest, most capable reasoning' },
  { id: 'gemini-4-neon-xhigh', label: 'Gemini 4 Neon (XHigh)', note: 'newest, deepest reasoning' },
  { id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)', note: 'newest, balanced' },
  { id: 'gemini-4-neon-low', label: 'Gemini 4 Neon (Low)', note: 'newest, quickest' },
  { id: 'gemini-4-carbon-high', label: 'Gemini 4 Carbon (High)', note: 'Antigravity CLI' },
  { id: 'gemini-4-carbon-medium', label: 'Gemini 4 Carbon (Medium)', note: 'Antigravity CLI' },
  { id: 'gemini-4-hydrogen-high', label: 'Gemini 4 Hydrogen (High)', note: 'Antigravity CLI' },
  { id: 'gemini-4-hydrogen-medium', label: 'Gemini 4 Hydrogen (Medium)', note: 'Antigravity CLI' },
  { id: 'gemini-pro-orchestrator', label: 'Orchestrator (Carbon)', note: 'Antigravity CLI' },
  { id: 'gemini-3.1-pro-high', label: 'Gemini 3.1 Pro (High)', note: 'most capable reasoning' },
  { id: 'gemini-3.8-flash-high', label: 'Gemini 3.8 Flash (High)', note: 'fast reasoning' },
  { id: 'gemini-3.7-flash-high', label: 'Gemini 3.7 Flash (High)', note: 'balanced, fast' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', note: 'stable, strong' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', note: 'fast, cheap' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro (Preview)', note: 'preview, most capable' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash (Preview)', note: 'preview, fast' },
];

export type GeminiTurn = CodexTurn;
export const toGeminiTurn = toCodexTurn;
export type GeminiStreamEvent = CodexStreamEvent;

export interface GeminiStatus { available: boolean; version?: string; error?: string }

export class GeminiCliClient implements ChatClient {
  constructor(private options: { base?: string } = {}) {}

  async status(): Promise<GeminiStatus> {
    const res = await fetch(`${this.options.base ?? ''}/api/gemini/status`);
    if (!res.ok) return { available: false, error: `Status check failed (${res.status})` };
    return res.json();
  }

  async chat(req: ChatRequest): Promise<ChatResult> {
    const res = await fetch(`${this.options.base ?? ''}/api/gemini/chat`, {
      method: 'POST', signal: req.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: req.model, ...toGeminiTurn(req.messages) }),
    });
    if (!res.ok || !res.body) throw new Error(`Gemini CLI request failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    return readCodexStream(res.body, req);
  }
}
