#!/usr/bin/env node
// The tools of an agent drawing a 2D look's scenes (tools/look2d/agent.ts), started by its CLI for one session of a
// run (CS_MOTION_SCENE_AGENT = board/run/session). Every call goes to the run in the API process, which holds the
// drafts and saves them; the frames a call asks for are drawn here, in the render page.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import type { AgentReply } from '../tools/look2d/agent.ts';
import { closeFrames, renderStill } from '../tools/sg/frames.ts';
import { ensureStudio } from '../tools/studio-server.ts';

const [BOARD = '', RUN = '', SESSION = ''] = (process.env.CS_MOTION_SCENE_AGENT ?? '').split('/');

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const text = (t: string): Content => ({ type: 'text', text: t });

/** One call to the run, and its answer as the agent sees it: words, pictures, and the frames it asked for. */
async function call(tool: string, args: Record<string, unknown>) {
  try {
    const base = await ensureStudio();
    const res = await fetch(`${base}/api/storyboards/${encodeURIComponent(BOARD)}/look2d/agent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ run: RUN, session: SESSION, tool, args }), signal: AbortSignal.timeout(120_000),
    });
    const json = await res.json().catch(() => null) as (Omit<AgentReply, 'error'> & { error?: boolean | string }) | null;
    if (!res.ok || typeof json?.text !== 'string') throw new Error(typeof json?.error === 'string' ? json.error : `The run answered ${res.status}.`);
    const content: Content[] = json.text ? [text(json.text)] : [];
    for (const i of json.images ?? []) content.push({ type: 'image', data: i.data, mimeType: i.mime });
    for (const r of json.renders ?? []) {
      const frames = await renderStill(r.source, r.d, r.times, r.assets);
      const errors = frames.flatMap(f => f.error ?? []);
      content.push(text(`${r.caption}, at ${r.times.map(t => `${t} s`).join(', ')}${errors.length ? `. It failed to draw: ${errors.join('; ')}` : ''}:`));
      for (const f of frames) if (f.jpeg) content.push({ type: 'image', data: f.jpeg, mimeType: 'image/jpeg' });
    }
    return { content: content.length ? content : [text('Done.')], ...(json.error === true && { isError: true }) };
  } catch (e) { return { content: [text((e as Error).message)], isError: true }; }
}

const scene = z.string().min(1).max(80).describe('A scene id, as the task lists it.');
const times = z.array(z.number().min(0).max(600)).max(4).optional().describe('Seconds into the scene to see it at, at most 4. Left out: three across it.');

function createServer() {
  const server = new McpServer({ name: 'scenes', version: '0.1.0' }, { capabilities: { tools: {} } });
  server.registerTool('brief', {
    title: 'A scene\'s brief',
    description: 'What the scene explains, says and shows when, its look, the style\'s helpers, and the pictures to match: its stills, look references, pictures attached to comments, and the scene before as it ends. Read it before drafting the scene.',
    inputSchema: z.object({ scene }), annotations: { readOnlyHint: true },
  }, a => call('brief', a));
  server.registerTool('helper', {
    title: 'The style\'s helpers, in code',
    description: 'The code of the style\'s helpers (or any of its top-level definitions) by name, to know their options. Ask only for those the scene calls.',
    inputSchema: z.object({ names: z.array(z.string().min(1).max(80)).min(1).max(12) }), annotations: { readOnlyHint: true },
  }, a => call('helper', a));
  server.registerTool('draft', {
    title: 'Draft a scene',
    description: 'The scene\'s whole code (function draw(c, s, d) and any helpers only it needs), run on the style and drawn at the moments asked. It says what fails or warns; a draft that runs is the one save keeps.',
    inputSchema: z.object({ scene, code: z.string().min(20).max(120_000), times }),
  }, a => call('draft', a));
  server.registerTool('edit', {
    title: 'Edit a draft',
    description: 'Change your last draft of a scene (fixing comments, the scene as drawn when you have no draft yet) by replacing snippets: each find copied exactly from the code and found there once, replaced in order. Run and drawn at the moments asked, as draft is. Far shorter than drafting the whole scene again.',
    inputSchema: z.object({ scene, edits: z.array(z.object({ find: z.string().min(1).max(20_000), replace: z.string().max(40_000) })).min(1).max(20), times }),
  }, a => call('edit', a));
  server.registerTool('render', {
    title: 'See a scene',
    description: 'Any scene of the video drawn at moments into it: your draft of one of your scenes, or every other scene as it is drawn in the video now (and, fixing comments, yours as drawn now, with drawn: true).',
    inputSchema: z.object({ scene, times, drawn: z.boolean().optional() }), annotations: { readOnlyHint: true },
  }, a => call('render', a));
  server.registerTool('save', {
    title: 'Save a scene',
    description: 'Make the scene\'s last draft that runs its drawing in the video. Only once you have looked at its frames and they read.',
    inputSchema: z.object({ scene }),
  }, a => call('save', a));
  server.registerTool('decline_note', {
    title: 'Decline a comment',
    description: 'A comment you cannot make (or that changes the look rather than the scene) stays open, with why, in one plain sentence.',
    inputSchema: z.object({ n: z.number().int().min(1), why: z.string().min(1).max(600) }),
  }, a => call('decline_note', a));
  server.registerTool('edit_beat', {
    title: 'Rewrite a beat',
    description: 'A beat of the scene\'s plan your change made untrue, by its seconds: its words changed only so it says what the scene draws now (staged: true for its "staged:" line). Applied when the run ends.',
    inputSchema: z.object({ scene, at: z.number().min(0).max(600), words: z.string().min(1).max(600), staged: z.boolean().optional() }),
  }, a => call('edit_beat', a));
  return server;
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[scenes]', e) });
const stop = async () => { await closeFrames().catch(() => undefined); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
