// Stands in for an MCP server an agent drives (tests/agent.test.ts): a guide, notes written and read in memory, and a
// picture of them, so the agent loop can be tested without Blender.
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';

/** A 1 × 1 PNG: the picture only has to arrive, not be looked at. */
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const notes = new Map<string, string>();
const text = (t: string) => ({ type: 'text' as const, text: t });
const fail = (t: string) => ({ content: [text(t)], isError: true });

function createServer() {
  const server = new McpServer({ name: 'notes', version: '0.1.0' }, { capabilities: { tools: {} } });
  server.registerTool('guide', { description: 'How notes are written. Read it first.', inputSchema: z.object({}) },
    async () => ({ content: [text('### Notes\nA note has a lowercase name and a line of text.')] }));
  server.registerTool('write_note', { description: 'Write a note.', inputSchema: z.object({ name: z.string(), text: z.string() }) }, async ({ name, text: line }) => {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) return fail(`Not written: "${name}" is not a lowercase name.`);
    notes.set(name, line);
    return { content: [text(`Saved the note "${name}".`)] };
  });
  server.registerTool('read_note', { description: 'Read a note.', inputSchema: z.object({ name: z.string() }) },
    async ({ name }) => notes.has(name) ? { content: [text(notes.get(name)!)] } : fail(`No note "${name}".`));
  server.registerTool('look', { description: 'A picture of the notes.', inputSchema: z.object({}) },
    async () => ({ content: [text(`${notes.size} notes.`), { type: 'image' as const, data: PIXEL, mimeType: 'image/png' }] }));
  return server;
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[notes]', e) });
process.stdin.on('end', () => { void handle.close().finally(() => process.exit(0)); });
